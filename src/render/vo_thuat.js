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
//   wl: như w, vũ khí tay trái (song đao). dn: tâm thùng đàn [góc, tầm, cao]   dh, dm: cần đàn, mặt đàn chỉ hướng nào [góc, ngẩng]
//   gay: đầu ngón tay phải trên mặt đàn [dọc cần, ngang dây (dương là phía dưới), nhấc khỏi dây]
//   can: cung, nỏ nghiêng quanh trục bắn   keo: dây kéo 0..1   moc: tay kia bám dây hoặc bám báng 0..1
//   canh: hướng lưỡi rìu. Góc quanh thân: 0 trước mặt, dương bên trái, âm bên phải.
// Kênh nào không ghi ở một khung thì chạy mượt qua khung đó.
const RAD = Math.PI / 180;
const MAC_DINH = {
  h: [0, 0, 0], hy: 0, hx: 0, hz: 0, sy: 0, sx: 0, sz: 0, ly: 0, lx: 0, fy: 0,
  l: [0.12, 0.1, 12, 0, 0], r: [-0.13, -0.1, -28, 0, 0],
  t: [-30, 0.36, 0.2], tl: [30, 0.36, 0.2], w: [0, 20], nam: 0.24, hai: 1, span: 0.3,
  br: [0, 50, 0, -20], bl: [0, 50, 0, -20], ng: [0, 0.5, 0.36], nt: 1, nx: 0,
  wl: [0, 20], dn: [0, 0.3, 0.2], dh: [80, 40], dm: [0, 10], gay: [0, 0, 0],
  can: 0, keo: 0, moc: 0,
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

// Mọi kênh trải thành một dãy số để nối nhịp cho nhanh. goc: kênh góc, luôn đi đường ngắn nhất khi sang nhịp mới
const LA_GOC = { hy: [0], sy: [0], ly: [0], fy: [0], t: [0], tl: [0], w: [0], wl: [0], dn: [0], dh: [0], dm: [0], br: [0, 2], bl: [0, 2], l: [2], r: [2], ng: [0] };
const PHANG = Object.entries(MAC_DINH).flatMap(([k, md]) => [md].flat().map((_, i) => ({ k, i, mang: Array.isArray(md), goc: !!LA_GOC[k]?.includes(i) })));
const N = PHANG.length;

// thu: đoạn thu chiêu (mốc 2 tới 3) ngắn nhất bao nhiêu giây; hết nhịp mà chưa thu xong thì nhịp sau nối thẳng từ chỗ đang dở
export function bienDao(khung, thu = 0.07) {
  const kenh = {};
  for (const [k, md] of Object.entries(MAC_DINH)) {
    const nut = khung.filter((f) => f[k] !== undefined).map((f) => ({ p: f.p, v: [f[k]].flat() }));
    if (!nut.length) nut.push({ p: 0, v: [md].flat() });
    kenh[k] = nut;
  }
  return { thu, canh: khung.filter((f) => f.canh !== undefined), phang: PHANG.map(({ k, i }) => ({ p: kenh[k].map((n) => n.p), v: kenh[k].map((n) => n.v[i]) })) };
}

// Đổi mốc nhịp p ra giây theo tốc đánh hiện tại
export function mocGiay(s, quet, thu = 0.07) {
  const cham = s.release > 0 ? s.release : 0.2;
  const het = cham + quet;
  const nghi = Math.max(het + thu, s.until || het + 0.3);
  return (p) => (p <= 1 ? p * cham : p <= 2 ? cham + (p - 1) * quet : het + (p - 2) * (nghi - het));
}

// Trộn hai bộ kênh, góc luôn đi đường ngắn nhất (đòn xoay nhiều vòng vẫn về đúng thế nghỉ mà không quay ngược lại)
const tronMot = (a, b, u, goc) => a + (goc ? ((((b - a) % 360) + 540) % 360) - 180 : b - a) * u;
function tronKenh(a, b, u, out) {
  for (const k in MAC_DINH) {
    const goc = LA_GOC[k];
    if (typeof a[k] === 'number') out[k] = tronMot(a[k], b[k], u, !!goc);
    else {
      out[k] ||= [];
      for (let i = 0; i < a[k].length; i++) out[k][i] = tronMot(a[k][i], b[k][i], u, !!goc?.includes(i));
    }
  }
  return out;
}

// ---------------------------------------------------------------- NGƯỜI DIỄN: nối mọi nhịp thành một dòng chảy
// Hông và chân đi trước, lưng theo sau, vũ khí tới đúng giờ, tay rảnh tới muộn. Số giây kênh đi trước vũ khí:
export const DAN_TRUOC = { h: 0.03, hy: 0.036, hx: 0.026, hz: 0.026, sy: 0.018, sx: 0.016, sz: 0.016, ly: 0.05, lx: 0.03, fy: 0.036, l: 0.05, r: 0.05 };

// Đường cong đơn điệu qua các nút (Fritsch - Carlson): mượt, không văng quá nút.
// Tính sẵn giây và độ dốc của từng nút cho một nhịp, chỉ làm lại khi tốc đánh đổi
function soan(bd, cham, quet, het) {
  const ma = `${cham.toFixed(4)}|${quet.toFixed(4)}|${het.toFixed(4)}`;
  if (bd.ma === ma) return bd.nut;
  const giay = mocGiay({ release: cham, until: het }, quet, bd.thu);
  bd.ma = ma;
  bd.nut = bd.phang.map(({ p, v }) => {
    const n = p.length;
    const T = p.map(giay);
    const doc = [];
    for (let k = 0; k < n - 1; k++) doc.push((v[k + 1] - v[k]) / Math.max(1e-4, T[k + 1] - T[k]));
    const M = v.map((_, k) => {
      if (n === 1) return 0;
      if (k === 0) return doc[0] * 0.7;
      if (k === n - 1) return doc[n - 2] * 0.7;
      const d0 = doc[k - 1];
      const d1 = doc[k];
      if (d0 * d1 <= 0) return 0;
      const h0 = T[k] - T[k - 1];
      const h1 = T[k + 1] - T[k];
      const w1 = 2 * h1 + h0;
      const w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / d0 + w2 / d1);
    });
    return { T, V: v, M };
  });
  return bd.nut;
}
function docNut({ T, V, M }, t) {
  const n = T.length;
  if (n === 1 || t <= T[0]) return V[0];
  if (t >= T[n - 1]) return V[n - 1];
  let k = 0;
  while (k < n - 2 && t >= T[k + 1]) k++;
  const h = T[k + 1] - T[k];
  if (h < 1e-5) return V[k + 1];
  const u = (t - T[k]) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * V[k] + (u3 - 2 * u2 + u) * h * M[k] + (3 * u2 - 2 * u3) * V[k + 1] + (u3 - u2) * h * M[k + 1];
}
const quan = (d) => ((((d % 360) + 540) % 360) - 180);
// Cặp [góc, ngẩng]: (a, e) và (a + 180, 180 - e) là cùng một hướng
const CAP_HUONG = PHANG.flatMap(({ k, i }, c) => ((['w', 'wl', 'dh', 'dm'].includes(k) && i === 0) || (['br', 'bl'].includes(k) && i % 2 === 0) ? [c] : []));

// Hướng lưỡi rìu ở giây t (chỉ đổi ở những khung có ghi canh)
export function canhLuc(bd, s, quet) {
  const giay = mocGiay(s, quet, bd.thu);
  let c = null;
  for (const f of bd.canh) if (s.t >= giay(f.p) - 1e-6) c = f.canh;
  return c;
}

// Bộ kênh đầy đủ từ một khung, chỗ nào không ghi thì lấy mặc định
export function mauThe(f) {
  const out = {};
  for (const [k, md] of Object.entries(MAC_DINH)) {
    const v = f[k] ?? md;
    out[k] = Array.isArray(v) ? [...v] : v;
  }
  return out;
}

// Thế đứng sống: trộn thế thủ với thế nghỉ theo độ bình yên, thở, dồn trọng tâm qua lại, vũ khí nhấp nhô chậm hơn thân
export function taoNghi(layBang) {
  let cu = null;
  let thu;
  let nghi;
  const k = mauThe({});
  return (s) => {
    const bang = layBang();
    if (cu !== bang) {
      cu = bang;
      thu = mauThe(bang.thu);
      nghi = mauThe(bang.nghi || bang.thu);
    }
    tronKenh(thu, nghi, smooth(clamp01(s.calm || 0)), k);
    const t = s.idleT || 0;
    const tho = Math.sin(t * 1.9);
    const lac = Math.sin(t * 0.95);
    k.h[0] += lac * 0.012;
    k.h[1] += tho * 0.01;
    k.hy += lac * 2.2;
    k.sy -= lac * 1.6;
    k.sx += tho * 1.4;
    k.t[2] += Math.sin(t * 1.9 - 0.6) * 0.014;
    k.tl[2] += Math.sin(t * 1.9 - 0.9) * 0.014;
    k.w[1] += Math.sin(t * 1.9 - 1.1) * 2.6;
    k.wl[1] += Math.sin(t * 1.9 - 0.4) * 2.6;
    k.ng[2] += Math.sin(t * 1.9 - 1.2) * 0.02;
    return k;
  };
}

export function taoDien(truoc = DAN_TRUOC) {
  const dan = PHANG.map(({ k }) => truoc[k] || 0);
  const [x, v, o, ov, y, y0, y1] = [0, 0, 0, 0, 0, 0, 0].map(() => new Float64Array(N));
  const hien = {};
  for (const [k, md] of Object.entries(MAC_DINH)) hien[k] = Array.isArray(md) ? [...md] : md;
  let co = false;
  let tau = 9;
  let om = 30;
  return {
    hien,
    // Nguồn là một nhịp đánh: trả hàm (giây, dãy số)
    don: (bd, cham, quet, het) => {
      const nut = soan(bd, cham, quet, het);
      return (t, out) => {
        for (let c = 0; c < N; c++) out[c] = docNut(nut[c], t + dan[c]);
      };
    },
    // Nguồn là một thế đứng yên (bộ kênh có sẵn)
    the: (k) => (t, out) => {
      for (let c = 0; c < N; c++) out[c] = PHANG[c].mang ? k[PHANG[c].k][PHANG[c].i] : k[PHANG[c].k];
    },
    quen() {
      co = false;
    },
    // moi: vừa đổi nguồn. Chỗ lệch và tốc độ cũ được giữ lại rồi tắt dần, nên không bao giờ khựng hay giật. nhanh: tắt nhanh cỡ nào
    buoc(dt, nguon, t, moi, nhanh = 30) {
      if (!co) {
        nguon(t, x);
        v.fill(0);
        o.fill(0);
        ov.fill(0);
        tau = 9;
        co = true;
      } else {
        if (moi) {
          const t0 = Math.max(0, t - dt);
          nguon(t0, y0);
          nguon(t0 + 0.012, y1);
          for (const c of CAP_HUONG) {
            const lech = Math.abs(quan(x[c] - y0[c])) + Math.abs(x[c + 1] - y0[c + 1]);
            if (Math.abs(quan(x[c] + 180 - y0[c])) + Math.abs(180 - x[c + 1] - y0[c + 1]) < lech - 1) {
              x[c] += 180;
              x[c + 1] = 180 - x[c + 1];
              v[c + 1] = -v[c + 1];
            }
          }
          for (let c = 0; c < N; c++) {
            const g = PHANG[c].goc;
            o[c] = g ? quan(x[c] - y0[c]) : x[c] - y0[c];
            x[c] = y0[c] + o[c];
            const tran = g || Math.abs(y0[c]) > 5 ? 1400 : 7;
            ov[c] = Math.max(-tran, Math.min(tran, v[c] - (y1[c] - y0[c]) / 0.012)) * 0.8;
          }
          tau = 0;
          om = nhanh;
        }
        tau += dt;
        nguon(t, y);
        const e_ = Math.exp(-om * tau);
        for (let c = 0; c < N; c++) {
          const moiX = y[c] + (o[c] + (ov[c] + om * o[c]) * tau) * e_;
          if (dt > 0.003) v[c] = (moiX - x[c]) / dt;
          x[c] = moiX;
        }
      }
      for (let c = 0; c < N; c++) {
        const { k, i, mang } = PHANG[c];
        if (mang) hien[k][i] = x[c];
        else hien[k] = x[c];
      }
      return hien;
    },
  };
}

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
    return { ten: n === 'Left' ? 'l' : 'r', dau: dau_, day: ['UpLeg', 'Leg', 'Foot'].map((x) => bone(n + x)), ...f, cao: ik.here(f.b, new THREE.Vector3()).y, nay: new THREE.Vector3() };
  });
  const [q, q1, q2, R, Rn, Rd] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Quaternion());
  const [goal, pole, n, v] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const muon = new THREE.Vector3();
  const dang = mocap.makePose();
  let coChan = false;
  for (const c of chan) {
    const [a, b, d] = c.day.map((o) => ik.here(o, new THREE.Vector3()));
    Object.assign(c, { dai: a.distanceTo(b) + b.distanceTo(d), tuNhac: 0, g: 0, huong: 0, dat: 0 });
  }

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
    thoi() {
      coChan = false;
    },
    // Kênh của người diễn đã liền mạch nên chỉ trộn theo w. Trả về phần thân đang theo biên đạo (0..1)
    dien(cur, base, k, { w, run }) {
      than(k, base, dang);
      if (run > 0.01) mocap.keepLegs(dang, base, run, false);
      cur.mix(dang, w);
      muon.copy(cur.p);
      return w;
    },
    // Hai chân bám đất: bước xa thì tự nhấc, chân sau với không tới thì tự kiễng gót, vẫn không tới thì hông tự hạ
    datChan(k, { w, run, groundN, dt = 1 / 60 }) {
      hong.b.position.copy(muon);
      root.updateMatrixWorld(true);
      const W = w * (1 - run);
      if (W < 0.01) {
        coChan = false;
        return;
      }
      if (groundN) n.copy(groundN).applyQuaternion(root.getWorldQuaternion(q).invert());
      else n.set(0, 1, 0);
      const c0 = Math.cos(k.fy * RAD);
      const s0 = Math.sin(k.fy * RAD);
      let ha = 0;
      for (const c of chan) {
        const [x, z, yaw, nhac, got] = k[c.ten];
        const gx = x * c0 + z * s0;
        const gz = -x * s0 + z * c0;
        const toc = coChan && dt > 0.003 ? Math.min(9, Math.hypot(gx - c.nay.x, gz - c.nay.z) / dt) : 0;
        c.tuNhac += (Math.max(0, Math.min(0.15, toc * 0.042 - 0.02)) - c.tuNhac) * (1 - Math.exp(-dt * 30));
        const len_ = Math.max(nhac, c.tuNhac);
        c.huong = (yaw + k.fy) * RAD;
        c.g = clamp01(got) * 0.95;
        c.nay.set(gx, 0, gz);
        c.dat = c.cao + len_ - (n.x * gx + n.z * gz) / Math.max(0.5, n.y);
        ik.here(c.day[0], v);
        const voi = (y_) => Math.hypot(gx - v.x, y_ - v.y, gz - v.z) - c.dai * 0.985;
        let du = voi(c.dat + Math.sin(c.g) * 0.15);
        const sau = (gx - v.x) * Math.sin(c.huong) + (gz - v.z) * Math.cos(c.huong) < 0.02;
        for (let i = 0; i < 6 && du > 0 && sau && c.g < 0.95; i++) {
          c.g = Math.min(0.95, c.g + 0.16);
          du = voi(c.dat + Math.sin(c.g) * 0.15);
        }
        if (len_ < 0.06) ha = Math.max(ha, du);
      }
      coChan = true;
      if (ha > 0) {
        muon.y -= Math.min(0.2, ha * 1.15) * W;
        hong.b.position.copy(muon);
        root.updateMatrixWorld(true);
      }
      for (const c of chan) {
        goal.set(c.nay.x, c.dat + Math.sin(c.g) * 0.15, c.nay.z);
        q1.setFromEuler(e.set(c.g, c.huong, 0)).multiply(c.G);
        pole.set(Math.sin(c.huong) * 0.9 + c.dau * 0.16, 0.12, Math.cos(c.huong) * 0.9 + 0.12).normalize();
        ik.reach(c.day, goal, pole, W, 0.998);
        q.copy(root.getWorldQuaternion(q)).multiply(q1);
        c.b.getWorldQuaternion(q2).slerp(q, W);
        c.b.quaternion.copy(c.b.parent.getWorldQuaternion(q).invert().multiply(q2));
        c.b.updateMatrixWorld(true);
      }
    },
    // Không theo biên đạo (đang chạy): lấy chỗ hông thật để tính điểm quanh thân
    hongTai(v) {
      muon.copy(v);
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
  };
}
