import * as THREE from 'three';

// Bộ biên đạo võ thuật: cả người chuyển động theo khung then chốt tự viết (không mượn clip quay sẵn).
// - Hông dẫn lực trước, lưng xoay theo, tay và vũ khí tới sau; đầu luôn nhìn mục tiêu.
// - Hai bàn chân bám đất thật: đặt đâu đứng đó, bước thì nhấc lên, xoay gót theo hông.
// - Vũ khí đi theo cung tròn quanh thân (góc, tầm, độ cao), không trượt thẳng xuyên người.
//
// Mỗi khung: p là mốc nhịp (0 bắt đầu, 1 đúng lúc trúng, 2 hết đường quét hoặc hết lúc găm, 3 về thế nghỉ). Các kênh, đơn vị độ và mét:
//   h: [ngang, cao, trước] hông lệch khỏi thế đứng   hy, hx, hz: hông xoay, cúi, nghiêng
//   sy, sx, sz: lưng xoay, cúi, nghiêng thêm so với hông   ly, lx: mặt nhìn hướng nào (0 là nhìn mục tiêu)
//   l, r: [ngang, trước, xoay mũi chân, nhấc cao, nhón gót 0..1] chân trái, chân phải   fy: xoay cả hai chân quanh trục người
//   t: [góc quanh thân, tầm, cao hơn hông] tay phải   tl: như t, tay trái (chỉ dùng cho tay không)
//   w: [góc quanh thân, góc ngẩng] hướng mũi vũ khí; ngẩng quá 90 là ngả ra sau lưng   nam: chỗ nắm trên cán   hai: tay trái nắm cán 0..1
//   br, bl: bàn tay phải, trái [ngón tay chỉ: góc, ngẩng, lòng bàn tay hướng: góc, ngẩng]   ng, nt, nx: chuỗi hạt ở đâu, to mấy lần, quay mặt về trước 0..1
//   canh: hướng lưỡi rìu. Góc quanh thân: 0 trước mặt, dương bên trái, âm bên phải.
// Kênh nào không ghi ở một khung thì chạy mượt qua khung đó.
const RAD = Math.PI / 180;
const MAC_DINH = {
  h: [0, 0, 0], hy: 0, hx: 0, hz: 0, sy: 0, sx: 0, sz: 0, ly: 0, lx: 0, fy: 0,
  l: [0.12, 0.1, 12, 0, 0], r: [-0.13, -0.1, -28, 0, 0],
  t: [-30, 0.36, 0.2], tl: [30, 0.36, 0.2], w: [0, 20], nam: 0.24, hai: 1, span: 0.3,
  br: [0, 50, 0, -20], bl: [0, 50, 0, -20], ng: [0, 0.5, 0.36], nt: 1, nx: 0,
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

export function bienDao(khung) {
  const kenh = {};
  for (const [k, md] of Object.entries(MAC_DINH)) {
    const nut = khung.filter((f) => f[k] !== undefined).map((f) => ({ p: f.p, v: [f[k]].flat() }));
    if (!nut.length) nut.push({ p: 0, v: [md].flat() });
    kenh[k] = nut;
  }
  return { kenh, canh: khung.filter((f) => f.canh !== undefined) };
}

// Đường cong đơn điệu qua các nút (Fritsch - Carlson): mượt, không văng quá nút
function noi(nut, giay, t, i, out) {
  const n = nut.length;
  const T = (k) => giay(nut[k].p);
  if (n === 1 || t <= T(0)) return nut[0].v[i];
  if (t >= T(n - 1)) return nut[n - 1].v[i];
  let k = 0;
  while (k < n - 2 && t >= T(k + 1)) k++;
  const doc = (a) => {
    const h = T(a + 1) - T(a);
    return h < 1e-5 ? 0 : (nut[a + 1].v[i] - nut[a].v[i]) / h;
  };
  const tiep = (a) => {
    if (a === 0) return doc(0) * 0.6;
    if (a === n - 1) return 0;
    const d0 = doc(a - 1);
    const d1 = doc(a);
    if (d0 * d1 <= 0) return 0;
    const h0 = T(a) - T(a - 1);
    const h1 = T(a + 1) - T(a);
    const w1 = 2 * h1 + h0;
    const w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / d0 + w2 / d1);
  };
  const h = T(k + 1) - T(k);
  if (h < 1e-5) return nut[k + 1].v[i];
  const u = (t - T(k)) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * nut[k].v[i] + (u3 - 2 * u2 + u) * h * tiep(k) + (3 * u2 - 2 * u3) * nut[k + 1].v[i] + (u3 - u2) * h * tiep(k + 1);
}

// Đổi mốc nhịp p ra giây theo tốc đánh hiện tại
export function mocGiay(s, quet) {
  const cham = s.release > 0 ? s.release : 0.2;
  const het = cham + quet;
  const nghi = Math.max(het + 0.16, s.until || het + 0.3);
  return (p) => (p <= 1 ? p * cham : p <= 2 ? cham + (p - 1) * quet : het + (p - 2) * (nghi - het));
}

export function doc(bd, giay, t, out) {
  for (const k in bd.kenh) {
    const nut = bd.kenh[k];
    const n = nut[0].v.length;
    if (n === 1) out[k] = noi(nut, giay, t, 0);
    else {
      out[k] ||= [];
      for (let i = 0; i < n; i++) out[k][i] = noi(nut, giay, t, i);
    }
  }
  out.canh = null;
  for (const f of bd.canh) if (t >= giay(f.p) - 1e-6) out.canh = f.canh;
  return out;
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const e = new THREE.Euler(0, 0, 0, 'YXZ');

// Gọi lúc dựng nhân vật, thân đang ở dáng gốc
export function taoThan({ root, bones, bone, mocap, ik }) {
  const inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  const trongRoot = (o) => inv.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
  const xuong = (n) => {
    const b = bone(n);
    const P = trongRoot(b.parent);
    return { b, i: bones.indexOf(b), goc: b.quaternion.clone(), P, Pi: P.clone().invert(), G: trongRoot(b) };
  };
  const hong = xuong('Hips');
  const lung = [['Spine', 0.28], ['Spine1', 0.34], ['Spine2', 0.38]].map(([n, k]) => ({ ...xuong(n), k }));
  const co = xuong('Neck');
  const dau = xuong('Head');
  const chan = [['Left', 1], ['Right', -1]].map(([n, dau_]) => {
    const f = xuong(`${n}Foot`);
    return { ten: n === 'Left' ? 'l' : 'r', dau: dau_, day: ['UpLeg', 'Leg', 'Foot'].map((x) => bone(n + x)), ...f, cao: ik.here(f.b, new THREE.Vector3()).y, nay: new THREE.Vector3(), cu: new THREE.Vector3(), quay: new THREE.Quaternion(), cuQ: new THREE.Quaternion() };
  });
  const [q, q1, q2, R, Rn, Rd] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Quaternion());
  const [goal, pole, n, v] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const muon = new THREE.Vector3();
  const day = mocap.makePose(); // dáng đang hiện ở khung trước, để nhịp sau nối thẳng vào
  const chup = mocap.makePose();
  const dang = mocap.makePose();
  let dangChay = false;

  const datXuong = (o, quay, out) => out.q[o.i].copy(o.Pi).multiply(quay).multiply(o.P).multiply(o.goc);

  // Dựng dáng thân từ các kênh vào out (tay chân lấy theo base, sau đó mới kéo bằng khớp)
  function than(k, base, out) {
    out.copy(base);
    out.p.set(mocap.hipY.x + k.h[0], mocap.hipY.y + k.h[1], mocap.hipY.z + k.h[2]);
    R.setFromEuler(e.set(k.hx * RAD, k.hy * RAD, k.hz * RAD));
    datXuong(hong, R, out);
    Rn.copy(R);
    for (const o of lung) {
      q.setFromEuler(e.set(k.sx * o.k * RAD, k.sy * o.k * RAD, k.sz * o.k * RAD));
      datXuong(o, q, out);
      Rn.multiply(q);
    }
    // Đầu: nhìn hướng (ly, lx) dù thân xoay thế nào, cổ gánh một nửa, tối đa 72 độ
    Rd.setFromEuler(e.set(k.lx * RAD, k.ly * RAD, 0));
    q1.copy(Rn).invert().multiply(Rd);
    if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w);
    const goc = 2 * Math.acos(Math.min(1, q1.w));
    q2.identity().slerp(q1, Math.min(1, 1.26 / Math.max(goc, 1e-4)) * 0.5);
    datXuong(co, q2, out);
    datXuong(dau, q2, out);
    return out;
  }

  return {
    // Trả về phần thân đang theo biên đạo (0..1). moi: vừa vào nhịp mới
    ap(cur, base, k, { moi, t, vao, w, run }) {
      if (moi) {
        if (dangChay) chup.copy(day);
        else chup.copy(cur);
        for (const c of chan) {
          if (dangChay) {
            c.cu.copy(c.nay);
            c.cuQ.copy(c.quay);
          } else c.cu.set(NaN, 0, 0);
        }
      }
      than(k, base, dang);
      if (run > 0.01) mocap.keepLegs(dang, base, run, false);
      if (t < vao) {
        const u = smooth(clamp01(t / vao));
        cur.copy(chup);
        cur.mix(dang, u);
      } else cur.mix(dang, w);
      day.copy(cur);
      muon.copy(cur.p);
      dangChay = true;
      return t < vao ? 1 : w;
    },
    thoi() {
      dangChay = false;
    },
    // Sau khi xương đã đặt xong: trả hông về đúng độ thấp mình muốn, rồi kéo hai chân xuống đất
    chanDat(k, { t, vao, w, run, groundN }) {
      hong.b.position.copy(muon);
      root.updateMatrixWorld(true);
      const W = w * (1 - run);
      if (W < 0.01) return;
      if (groundN) n.copy(groundN).applyQuaternion(root.getWorldQuaternion(q).invert());
      else n.set(0, 1, 0);
      const c0 = Math.cos(k.fy * RAD);
      const s0 = Math.sin(k.fy * RAD);
      for (const c of chan) {
        const [x, z, yaw, nhac, got] = k[c.ten];
        const g = clamp01(got) * 0.95;
        goal.set(x * c0 + z * s0, 0, -x * s0 + z * c0);
        goal.y = c.cao + nhac + Math.sin(g) * 0.15 - (n.x * goal.x + n.z * goal.z) / Math.max(0.5, n.y);
        const huong = (yaw + k.fy) * RAD;
        q1.setFromEuler(e.set(g, huong, 0)).multiply(c.G);
        if (t < vao) {
          if (Number.isNaN(c.cu.x)) {
            ik.here(c.b, c.cu);
            c.cuQ.copy(root.getWorldQuaternion(q).invert()).multiply(c.b.getWorldQuaternion(q2));
          }
          const u = smooth(clamp01(t / vao));
          goal.lerpVectors(c.cu, goal, u);
          goal.y += Math.sin(u * Math.PI) * Math.min(0.09, Math.hypot(c.cu.x - goal.x, c.cu.z - goal.z) * 0.4);
          q1.copy(c.cuQ).slerp(v.lengthSq() >= 0 ? q2.setFromEuler(e.set(g, huong, 0)).multiply(c.G) : q1, u);
        }
        c.nay.copy(goal);
        c.quay.copy(q1);
        pole.set(Math.sin(huong) * 0.9 + c.dau * 0.16, 0.12, Math.cos(huong) * 0.9 + 0.12).normalize();
        ik.reach(c.day, goal, pole, W, 0.998);
        q.copy(root.getWorldQuaternion(q)).multiply(q1);
        c.b.getWorldQuaternion(q2).slerp(q, W);
        c.b.quaternion.copy(c.b.parent.getWorldQuaternion(q).invert().multiply(q2));
        c.b.updateMatrixWorld(true);
      }
    },
    // Điểm quanh thân theo (góc, tầm, cao hơn hông) ra tọa độ nhân vật
    quanhThan([goc, tam, cao], out) {
      const a = goc * RAD;
      return out.set(muon.x + Math.sin(a) * tam, muon.y + cao, muon.z + Math.cos(a) * tam);
    },
    huong([goc, ngang], out) {
      const a = goc * RAD;
      const b = ngang * RAD;
      return out.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    },
    dai: X,
    len: Y,
  };
}

// ---------------------------------------------------------------- RÌU XÉO: nặng, thấp, lấy hông quật rìu; tay phải gần lưỡi, tay trái giữ đuôi cán
export const RIU = {
  // Nhịp 1 "Khai Sơn": kéo rìu ra sau hông phải, chân phải bước tới, hông văng rìu ngang bụng từ phải sang trái
  cheo_phai: bienDao([
    { p: 0, h: [-0.02, -0.06, 0], hy: -22, hx: 3, sy: -14, sx: 6, l: [0.14, 0.2, 8, 0, 0], r: [-0.18, -0.2, -45, 0, 0], t: [-52, 0.36, 0.24], w: [-112, 34], nam: 0.50, canh: 'trai' },
    { p: 0.55, h: [-0.12, -0.17, -0.15], hy: -64, hx: 7, hz: -5, sy: -40, sx: 10, l: [0.16, 0.34, -6, 0, 0.15], r: [-0.26, -0.3, -72, 0, 0], t: [-92, 0.4, 0.12], w: [-174, 6], nam: 0.44 },
    { p: 1, h: [-0.05, -0.23, -0.04], hy: -42, hx: 9, hz: -3, sy: -44, sx: 12, l: [0.16, 0.36, 14, 0, 0], r: [-0.26, -0.24, -50, 0.02, 0.5], t: [-84, 0.46, 0.04], w: [-136, -7] },
    { p: 1.45, h: [0.02, -0.27, 0.2], hy: 22, hx: 10, sy: 2, sx: 13, l: [0.18, 0.36, 40, 0, 0.1], r: [-0.18, 0.26, -14, 0.1, 0.35], t: [-16, 0.52, 0.02], w: [-14, -5], nam: 0.40 },
    { p: 2, h: [0.07, -0.25, 0.36], hy: 56, hx: 8, hz: 5, sy: 20, sx: 12, l: [0.2, 0.34, 66, 0, 0.55], r: [-0.12, 0.68, 6, 0, 0], t: [58, 0.57, 0.12], w: [128, 6] },
    { p: 2.3, h: [0.1, -0.23, 0.36], hy: 64, hx: 7, hz: 6, sy: 24, sx: 10, l: [0.2, 0.34, 72, 0, 0.6], r: [-0.12, 0.68, 10, 0, 0], t: [74, 0.49, 0.18], w: [160, 12], nam: 0.42 },
    { p: 3, h: [0.06, -0.16, 0.32], hy: 56, hx: 6, sy: 22, sx: 8, l: [0.2, 0.34, 64, 0, 0.4], r: [-0.12, 0.68, 8, 0, 0], t: [66, 0.47, 0.12], w: [146, 0], nam: 0.44 },
  ]),
  // Nhịp 2 "Hồi Phong": rìu đang vòng sau lưng trái, hạ thấp sát đất rồi hất chéo lên vai phải, chân trái bước tới
  cheo_trai: bienDao([
    { p: 0, h: [0.06, -0.18, 0.32], hy: 58, hx: 7, sy: 22, sx: 10, l: [0.2, 0.3, 64, 0, 0.4], r: [-0.12, 0.66, 8, 0, 0], t: [68, 0.47, 0.08], w: [148, -4], nam: 0.44, canh: 'phai' },
    { p: 0.55, h: [0.12, -0.32, 0.3], hy: 72, hx: 12, hz: 7, sy: 28, sx: 18, l: [0.24, 0.24, 78, 0, 0.45], r: [-0.12, 0.66, 22, 0, 0], t: [82, 0.46, 0], w: [164, -16] },
    { p: 1, h: [0.08, -0.34, 0.32], hy: 52, hx: 13, hz: 5, sy: 26, sx: 18, l: [0.24, 0.3, 50, 0.03, 0.7], r: [-0.13, 0.66, 4, 0, 0], t: [58, 0.5, -0.05], w: [128, -20], nam: 0.42 },
    { p: 1.45, h: [0, -0.2, 0.5], hy: -8, hx: 4, sy: -4, sx: 6, l: [0.2, 0.74, 12, 0.12, 0.3], r: [-0.16, 0.62, -24, 0, 0], t: [8, 0.59, 0.08], w: [6, 4], nam: 0.39 },
    { p: 2, h: [-0.07, -0.06, 0.62], hy: -60, hx: -4, hz: -6, sy: -36, sx: -8, l: [0.16, 1.0, -8, 0, 0], r: [-0.2, 0.58, -58, 0, 0.45], t: [-52, 0.45, 0.44], w: [-104, 38] },
    { p: 2.3, h: [-0.08, -0.04, 0.6], hy: -72, hx: -5, hz: -6, sy: -44, sx: -10, l: [0.16, 1.0, -10, 0, 0], r: [-0.2, 0.58, -64, 0, 0.5], t: [-62, 0.36, 0.54], w: [-138, 58], nam: 0.44 },
    { p: 3, h: [-0.03, -0.1, 0.42], hy: -46, hx: 0, sy: -26, sx: 0, l: [0.15, 0.8, 2, 0, 0], r: [-0.18, 0.3, -42, 0, 0.2], t: [-46, 0.28, 0.58], w: [-164, 66] },
  ]),
  // Nhịp 3 "Trảm Long Mạch": thu người thật thấp, bật lên, ưỡn cong như cung, bổ rìu qua đầu cắm xuống đất
  ngang: bienDao([
    { p: 0, h: [-0.02, -0.12, 0.34], hy: -38, hx: 2, sy: -20, sx: 4, l: [0.15, 0.7, 2, 0, 0], r: [-0.18, 0.16, -40, 0, 0.2], t: [-34, 0.24, 0.56], w: [20, 118], nam: 0.44, canh: 'xuoi' },
    { p: 0.26, h: [0, -0.4, 0.2], hy: -22, hx: 22, sy: -14, sx: 26, l: [0.17, 0.42, 10, 0, 0], r: [-0.2, 0.0, -30, 0, 0.3], t: [-34, 0.2, 0.42], w: [6, 196], lx: 4 },
    { p: 0.5, h: [0, 0.26, 0.34], hy: -8, hx: -8, sy: -4, sx: -20, l: [0.14, 0.3, 6, 0.3, 0.9], r: [-0.16, -0.1, -16, 0.26, 1], t: [-10, 0.16, 0.86], w: [0, 172], lx: 10 },
    { p: 0.74, h: [0, 0.56, 0.5], hy: 0, hx: -12, sy: 0, sx: -34, l: [0.16, 0.24, 4, 0.72, 0.9], r: [-0.18, -0.2, -12, 0.74, 1], t: [0, 0.14, 0.94], w: [0, 158], lx: 22, nam: 0.40 },
    { p: 0.9, h: [0, 0.3, 0.68], hy: 2, hx: 16, sy: 0, sx: 16, l: [0.2, 0.96, 6, 0.34, 0], r: [-0.2, 0.2, -18, 0.42, 0.9], t: [0, 0.5, 0.58], w: [0, 66], lx: 24 },
    { p: 1, h: [0.02, -0.44, 0.74], hy: 4, hx: 30, sy: 4, sx: 36, l: [0.24, 1.2, 8, 0, 0], r: [-0.22, 0.3, -24, 0, 0.85], t: [2, 0.62, -0.08], w: [2, -27], lx: 20, nam: 0.32 },
    { p: 1.35, h: [0.02, -0.49, 0.76], hx: 33, sx: 40, l: [0.24, 1.2, 8, 0, 0], r: [-0.22, 0.3, -24, 0, 0.85], t: [2, 0.62, -0.12], w: [2, -29] },
    { p: 2, h: [0.02, -0.46, 0.74], hy: 4, hx: 31, sy: 4, sx: 37, l: [0.24, 1.2, 8, 0, 0], r: [-0.22, 0.3, -24, 0, 0.8], t: [2, 0.61, -0.09], w: [2, -27], lx: 14 },
    { p: 2.45, h: [0, -0.3, 0.52], hy: -10, hx: 12, sy: -8, sx: 14, l: [0.2, 0.96, 8, 0.05, 0.2], r: [-0.2, 0.2, -30, 0, 0.5], t: [-14, 0.46, 0.18], w: [-8, 30], nam: 0.44 },
    { p: 3, h: [0, -0.1, 0.16], hy: -20, hx: 4, sy: -12, sx: 5, l: [0.14, 0.36, 8, 0, 0], r: [-0.18, -0.1, -40, 0, 0], t: [-46, 0.34, 0.3], w: [-70, 60], nam: 0.50, lx: 0 },
  ]),
};

// ---------------------------------------------------------------- TRƯỜNG GIÁO: dài, nhanh, thân nghiêng, mũi đi trước
export const GIAO = {
  // Nhịp 1 "Độc Long Xuất Động": thu giáo sát hông, chân trái phóng dài, cả người lao thành một đường thẳng sau mũi giáo
  cheo_trai: bienDao([
    { p: 0, h: [0, -0.1, -0.02], hy: -52, sy: -12, sx: 5, l: [0.08, 0.3, 4, 0, 0], r: [-0.12, -0.26, -74, 0, 0], t: [-78, 0.34, 0.14], w: [4, 4], nam: 0.24, span: 0.34 },
    { p: 0.5, h: [-0.03, -0.18, -0.18], hy: -70, hx: 2, sy: -20, sx: 4, l: [0.08, 0.4, 0, 0.09, 0.1], r: [-0.12, -0.32, -84, 0, 0], t: [-112, 0.34, 0.12], w: [2, 1], span: 0.38 },
    { p: 1, h: [0, -0.34, 0.5], hy: -34, hx: 9, sy: -4, sx: 13, l: [0.08, 1.06, 2, 0, 0], r: [-0.12, -0.34, -70, 0, 0.25], t: [-14, 0.5, 0.2], w: [0, 0], nam: 0.16, span: 0.28, lx: 2 },
    { p: 1.5, h: [0, -0.37, 0.56], hy: -26, hx: 11, sy: 4, sx: 14, l: [0.08, 1.06, 2, 0, 0], r: [-0.12, -0.32, -64, 0, 0.5], t: [-8, 0.54, 0.2], w: [0, -1], nam: 0.14 },
    { p: 2, h: [0, -0.35, 0.52], hy: -32, hx: 9, sy: 0, sx: 12, l: [0.08, 1.04, 2, 0, 0], r: [-0.12, -0.32, -68, 0, 0.35], t: [-16, 0.48, 0.18], w: [0, 0], nam: 0.16 },
    { p: 3, h: [0.02, -0.16, 0.22], hy: 14, hx: 4, sy: 18, sx: 6, l: [0.12, 0.62, 20, 0, 0], r: [-0.16, -0.14, -40, 0, 0], t: [30, 0.34, 0.2], w: [70, 8], nam: 0.2, span: 0.28 },
  ]),
  // Nhịp 2 "Hoành Tảo Thiên Quân": rút giáo vòng ra sau trái, sụp thấp rồi quét sát đất qua phải, chân phải lùi theo hông
  cheo_phai: bienDao([
    { p: 0, h: [0.02, -0.14, 0.18], hy: 20, hx: 4, sy: 20, sx: 6, l: [0.12, 0.56, 22, 0, 0], r: [-0.16, -0.12, -38, 0, 0], t: [36, 0.34, 0.24], w: [84, 10], nam: 0.22, span: 0.3 },
    { p: 0.6, h: [0.08, -0.2, 0.08], hy: 58, hx: 5, hz: 4, sy: 36, sx: 8, l: [0.2, 0.42, 60, 0, 0], r: [-0.12, 0.02, 10, 0, 0.6], t: [74, 0.36, 0.22], w: [148, 14], nam: 0.2 },
    { p: 1, h: [0.06, -0.32, 0.1], hy: 48, hx: 8, sy: 34, sx: 12, l: [0.22, 0.44, 46, 0, 0], r: [-0.14, 0.08, 8, 0.03, 0.6], t: [66, 0.44, 0.1], w: [130, 2], nam: 0.16, span: 0.26 },
    { p: 1.45, h: [0, -0.42, 0.14], hy: -14, hx: 11, sy: -4, sx: 16, l: [0.2, 0.52, 4, 0, 0], r: [-0.26, -0.06, -40, 0.06, 0.4], t: [0, 0.54, 0.04], w: [2, -7], nam: 0.12 },
    { p: 2, h: [-0.04, -0.34, 0.1], hy: -76, hx: 8, hz: -4, sy: -34, sx: 12, l: [0.16, 0.56, -36, 0, 0.3], r: [-0.34, -0.34, -96, 0, 0], t: [-66, 0.44, 0.1], w: [-128, -2] },
    { p: 2.35, h: [-0.06, -0.3, 0.08], hy: -88, hx: 6, hz: -5, sy: -44, sx: 10, l: [0.16, 0.56, -44, 0, 0.35], r: [-0.34, -0.34, -104, 0, 0], t: [-80, 0.4, 0.16], w: [-164, 4], nam: 0.16 },
    { p: 3, h: [-0.03, -0.18, 0.06], hy: -70, hx: 4, sy: -34, sx: 7, l: [0.14, 0.44, -28, 0, 0], r: [-0.26, -0.24, -84, 0, 0], t: [-84, 0.36, 0.2], w: [-160, 14], nam: 0.2, span: 0.3 },
  ]),
  // Nhịp 3 "Phi Long Tại Thiên": mượn đà quét, xoay trọn một vòng bật khỏi đất, giáo vẽ vòng tròn quanh thân rồi lao xuống đâm xuyên
  ngang: bienDao([
    { p: 0, h: [-0.03, -0.18, 0.06], hy: -72, hx: 4, sy: -34, sx: 7, l: [0.14, 0.4, -28, 0, 0], r: [-0.24, -0.22, -84, 0, 0], fy: 0, t: [-86, 0.36, 0.2], w: [-160, 14], nam: 0.2, span: 0.28, ly: 0 },
    { p: 0.22, h: [0, -0.32, 0.08], hy: -120, hx: 8, sy: -40, sx: 14, fy: -50, l: [0.16, 0.24, -30, 0, 0.5], r: [-0.2, -0.16, -60, 0, 0.6], t: [-140, 0.4, 0.14], w: [-232, 6], ly: -60 },
    { p: 0.46, h: [0, 0.24, 0.22], hy: -250, hx: -4, hz: 10, sy: -24, sx: -4, fy: -230, l: [0.12, 0.16, 0, 0.36, 1], r: [-0.14, -0.2, 0, 0.5, 1], t: [-262, 0.44, 0.3], w: [-330, 12], ly: -240, nam: 0.16 },
    { p: 0.72, h: [0, 0.46, 0.4], hy: -412, hx: -8, sy: -26, sx: -14, fy: -360, l: [0.1, 0.42, 0, 0.8, 0.4], r: [-0.14, -0.3, -20, 0.78, 1], t: [-462, 0.34, 0.42], w: [-366, -4], ly: -360, lx: 22, nam: 0.22, span: 0.34 },
    { p: 0.88, h: [0, 0.2, 0.66], hy: -400, hx: 14, sy: -10, sx: 12, l: [0.1, 1.04, 2, 0.4, 0], r: [-0.14, -0.1, -40, 0.44, 1], t: [-398, 0.44, 0.34], w: [-360, -14], lx: 16 },
    { p: 1, h: [0, -0.36, 0.86], hy: -386, hx: 20, sy: 4, sx: 20, l: [0.1, 1.4, 2, 0, 0], r: [-0.14, 0.02, -60, 0, 0.6], t: [-368, 0.56, 0.2], w: [-360, -8], nam: 0.14, span: 0.28, lx: 10 },
    { p: 1.5, h: [0, -0.41, 0.9], hy: -382, hx: 22, sy: 8, sx: 21, l: [0.1, 1.4, 2, 0, 0], r: [-0.14, 0.02, -58, 0, 0.7], t: [-366, 0.57, 0.18], w: [-360, -8] },
    { p: 2, h: [0, -0.38, 0.86], hy: -386, hx: 19, sy: 4, sx: 18, l: [0.1, 1.38, 2, 0, 0], r: [-0.14, 0.02, -60, 0, 0.6], t: [-372, 0.52, 0.18], w: [-360, -6], nam: 0.16 },
    { p: 2.5, h: [0, -0.2, 0.4], hy: -404, hx: 6, sy: -8, sx: 8, l: [0.1, 0.8, 4, 0.05, 0.2], r: [-0.14, -0.14, -66, 0, 0.2], t: [-418, 0.38, 0.16], w: [-358, 4], nam: 0.2 },
    { p: 3, h: [0, -0.1, 0.02], hy: -410, hx: 2, sy: -12, sx: 5, fy: -360, l: [0.1, 0.32, 6, 0, 0], r: [-0.14, -0.24, -70, 0, 0], t: [-436, 0.34, 0.14], w: [-356, 6], nam: 0.24, span: 0.32, ly: -360, lx: 0 },
  ]),
};

// ---------------------------------------------------------------- CHUỖI HẠT CƯỜM: mềm, tròn, hông đi trước tay; đứng thẳng lưng, bước chân thật
const ON_CAU = { br: [60, 5, 0, 88], bl: [-60, 5, 0, -88] }; // hai tay ôm quả cầu khí: tay phải ngửa dưới, tay trái úp trên
export const CHAU = {
  // Nhịp 1 "Vân Thủ Thôi Sơn": ôm cầu, ngồi về chân sau, rồi bước chân trái đẩy một chưởng
  nhip_1: bienDao([
    { p: 0, h: [-0.01, -0.05, 0.02], hy: -8, sy: -4, l: [0.11, 0.14, 8, 0, 0], r: [-0.12, -0.08, -34, 0, 0], t: [-12, 0.34, 0.12], tl: [16, 0.36, 0.38], ...ON_CAU, ng: [2, 0.38, 0.27], nt: 1, nx: 0 },
    { p: 0.5, h: [-0.07, -0.13, -0.1], hy: -42, hx: 1, sy: -20, sx: 3, l: [0.08, 0.2, 2, 0.02, 0.55], r: [-0.13, -0.14, -58, 0, 0], t: [-78, 0.36, 0.14], br: [-10, 5, 0, 85], tl: [6, 0.42, 0.44], bl: [-45, 40, 10, -10], ng: [-24, 0.42, 0.34], nt: 1.15, nx: 0.2 },
    { p: 0.76, h: [-0.03, -0.1, 0.06], hy: -30, sy: -22, l: [0.12, 0.46, 2, 0.1, 0], r: [-0.14, -0.16, -56, 0, 0.1], t: [-54, 0.34, 0.28] },
    { p: 1, h: [0.03, -0.2, 0.27], hy: 12, hx: 3, sy: 18, sx: 5, l: [0.13, 0.64, 6, 0, 0], r: [-0.16, -0.2, -50, 0, 0.35], t: [-3, 0.57, 0.42], br: [4, 62, 0, -14], tl: [66, 0.36, 0.02], bl: [20, -5, 0, -88], ng: [0, 0.92, 0.44], nt: 1.75, nx: 1 },
    { p: 2, h: [0.03, -0.21, 0.31], hy: 15, sy: 21, sx: 6, l: [0.13, 0.64, 6, 0, 0], r: [-0.16, -0.2, -48, 0, 0.45], t: [-1, 0.59, 0.42], br: [4, 62, 0, -14], tl: [72, 0.36, 0.0], ng: [0, 0.96, 0.44], nt: 1.6, nx: 1 },
    { p: 3, h: [0.02, -0.11, 0.2], hy: 16, hx: 1, sy: 10, sx: 2, l: [0.13, 0.58, 10, 0, 0], r: [-0.15, -0.12, -40, 0, 0.15], t: [14, 0.42, 0.26], br: [50, 15, 20, -60], tl: [40, 0.38, 0.26], bl: [-50, 10, 0, 80], ng: [20, 0.5, 0.34], nt: 1.1, nx: 0.2 },
  ]),
  // Nhịp 2 "Loan Phượng Triển Dực": cuộn người sang trái, bước chân phải, phất tay áo mở cánh
  nhip_2: bienDao([
    { p: 0, h: [0.02, -0.11, 0.2], hy: 18, sy: 12, sx: 2, l: [0.13, 0.56, 12, 0, 0], r: [-0.15, -0.1, -38, 0, 0.2], t: [18, 0.42, 0.24], br: [55, 10, 20, -60], tl: [38, 0.38, 0.28], bl: [-50, 10, 0, 80], ng: [22, 0.48, 0.32], nt: 1.1, nx: 0.2 },
    { p: 0.5, h: [0.08, -0.15, 0.24], hy: 50, hx: 2, hz: 3, sy: 28, sx: 4, l: [0.15, 0.52, 44, 0, 0], r: [-0.03, 0.34, 8, 0.05, 0.6], t: [70, 0.36, 0.12], br: [96, -10, 0, -80], tl: [26, 0.36, 0.46], bl: [-60, 45, 180, -10], ng: [44, 0.46, 0.3], nt: 1.15, nx: 0.3 },
    { p: 0.76, h: [0.04, -0.09, 0.36], hy: 26, sy: 26, l: [0.15, 0.5, 40, 0, 0.2], r: [-0.1, 0.72, 0, 0.12, 0], t: [44, 0.46, 0.26], br: [50, 10, 0, -50] },
    { p: 1, h: [-0.03, -0.21, 0.52], hy: -18, hx: 2, sy: -20, sx: 3, l: [0.17, 0.32, 50, 0, 0.4], r: [-0.13, 0.94, -6, 0, 0], t: [-5, 0.58, 0.46], br: [-14, 50, 0, -12], tl: [104, 0.44, 0.16], bl: [112, -12, 0, -88], ng: [-2, 0.94, 0.44], nt: 1.75, nx: 1 },
    { p: 2, h: [-0.03, -0.22, 0.55], hy: -23, sy: -24, sx: 3, l: [0.17, 0.32, 52, 0, 0.5], r: [-0.13, 0.94, -6, 0, 0], t: [-10, 0.59, 0.48], br: [-18, 48, 0, -12], tl: [112, 0.46, 0.2], ng: [-2, 0.98, 0.44], nt: 1.6, nx: 1 },
    { p: 3, h: [0, -0.08, 0.24], hy: -8, hx: 0, sy: -6, sx: 0, l: [0.15, 0.24, 20, 0, 0], r: [-0.14, 0.4, -20, 0, 0], t: [-26, 0.42, 0.16], br: [10, 0, 0, 80], tl: [34, 0.42, 0.16], bl: [-10, 0, 0, 80], ng: [0, 0.48, 0.3], nt: 1.1, nx: 0.2 },
  ]),
  // Nhịp 3 "Bách Châu Quy Tông": vớt khí từ đất, đứng một chân nâng chuỗi hạt qua đầu, thu về ngực rồi dậm bước đẩy song chưởng
  nhip_3: bienDao([
    { p: 0, h: [0, -0.08, 0.2], hy: -6, sy: -4, l: [0.15, 0.22, 20, 0, 0], r: [-0.14, 0.34, -20, 0, 0], t: [-30, 0.42, 0.14], br: [10, 0, 0, 80], tl: [34, 0.42, 0.14], bl: [-10, 0, 0, 80], ng: [0, 0.48, 0.28], nt: 1.1, nx: 0, lx: 0 },
    { p: 0.24, h: [0, -0.29, 0.1], hy: 0, hx: 6, sy: 0, sx: 16, l: [0.24, 0.16, 28, 0, 0], r: [-0.24, 0.06, -34, 0, 0], t: [-46, 0.48, -0.1], br: [-50, -15, 0, 80], tl: [46, 0.48, -0.1], bl: [50, -15, 0, 80], ng: [0, 0.46, 0.02], nt: 1.3, lx: 12 },
    { p: 0.52, h: [-0.05, 0.04, 0.06], hx: -4, sx: -16, l: [0.1, 0.3, 4, 0.46, 0.7], r: [-0.08, 0.04, -24, 0, 0.12], t: [-34, 0.24, 0.98], br: [-10, 78, 60, 10], tl: [34, 0.24, 0.98], bl: [10, 78, -60, 10], ng: [0, 0.06, 1.34], nt: 2.3, nx: 0, lx: -20 },
    { p: 0.68, h: [-0.05, 0.05, 0.05], hx: -5, sx: -18, l: [0.1, 0.32, 4, 0.48, 0.6], r: [-0.08, 0.04, -24, 0, 0.2], t: [-30, 0.22, 1.0], tl: [30, 0.22, 1.0], ng: [0, 0.05, 1.38], nt: 2.6 },
    { p: 0.86, h: [-0.02, -0.12, 0.02], hx: 2, sx: 2, l: [0.13, 0.54, 4, 0.2, 0], r: [-0.13, -0.02, -46, 0, 0], t: [-42, 0.26, 0.34], br: [0, 66, 0, -10], tl: [42, 0.26, 0.34], bl: [0, 66, 0, -10], ng: [0, 0.46, 0.4], nt: 1.6, nx: 0.7, lx: 0 },
    { p: 1, h: [0, -0.31, 0.46], hy: 4, hx: 5, sy: 0, sx: 10, l: [0.16, 0.94, 4, 0, 0], r: [-0.18, -0.2, -54, 0, 0.4], t: [-13, 0.6, 0.4], br: [6, 62, 0, -14], tl: [13, 0.6, 0.4], bl: [-6, 62, 0, -14], ng: [0, 1.0, 0.42], nt: 2.7, nx: 1 },
    { p: 2, h: [0, -0.33, 0.5], hx: 6, sx: 11, l: [0.16, 0.94, 4, 0, 0], r: [-0.18, -0.2, -52, 0, 0.5], t: [-12, 0.61, 0.4], tl: [12, 0.61, 0.4], ng: [0, 1.04, 0.42], nt: 2.4, nx: 1 },
    { p: 3, h: [0, -0.07, 0.08], hy: -4, hx: 0, sy: -2, sx: 0, l: [0.12, 0.34, 8, 0, 0], r: [-0.13, -0.08, -34, 0, 0], t: [-14, 0.36, 0.14], tl: [16, 0.36, 0.36], ...ON_CAU, ng: [2, 0.4, 0.27], nt: 1, nx: 0 },
  ]),
};
