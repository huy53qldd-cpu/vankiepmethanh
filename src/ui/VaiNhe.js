import * as THREE from 'three';

// Váy lụa mỏng của Nữ ở màn chọn tướng (HUY 2026-12-21: phải bay như rất mỏng và nhẹ).
// Chia váy thành DAI dải dọc, mỗi dải DOT đốt xương; các nút giữa hai đốt là hạt vải: có quán tính, trọng lực nhẹ,
// sức cản không khí, gió, nối nhau theo dọc và ngang, trượt trên hai chân. Lưới váy đi theo các đốt này.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
const DAI = 16;
const DOT = 5;
const TREN = 0.98, DUOI = 0.1; // độ cao đầu váy, gấu váy trên lưới gốc
const BUOC = 1 / 80; // giây mỗi bước tính
const VAI = {
  nang: 1.7, // trọng lực (m/s2), nhỏ là vải nhẹ
  can: 2.6, // sức cản không khí: lớn thì vải bồng bềnh, bay trễ
  nho: 4.5, // kéo về dáng váy gốc, nhỏ là mềm
  gio: 0.8, // sức gió (m/s)
  theo: 0.92, // phần xoay theo hông ngay lập tức, phần còn lại bay trễ
  ho: 0.055, // khoảng hở giữa vải và chân (m)
  bung: 0.5, // xoay nhanh thì bung ra bao nhiêu
  xoe: 1.75, // gấu váy được xòe rộng tối đa bao nhiêu lần
};

// Bỏ mảnh vải vụn (dưới 30 mặt) rời khỏi người
function boVun(P, mat) {
  const id = [], cha = [], o = new Map();
  for (let i = 0; i < P.count; i++) {
    const k = (Math.round(P.getX(i) * 2000) + 4096) * 8192 * 8192 + (Math.round(P.getY(i) * 2000) + 1024) * 8192 + Math.round(P.getZ(i) * 2000) + 4096; // số nhanh hơn chữ nhiều lần
    if (!o.has(k)) o.set(k, cha.push(cha.length) - 1);
    id.push(o.get(k));
  }
  const tim = (x) => {
    while (cha[x] !== x) x = cha[x] = cha[cha[x]];
    return x;
  };
  for (let i = 0; i < mat.length; i += 3) for (const j of [1, 2]) cha[tim(id[mat[i + j]])] = tim(id[mat[i]]);
  const dem = new Uint32Array(cha.length);
  for (let i = 0; i < mat.length; i += 3) dem[tim(id[mat[i]])]++;
  return mat.filter((_, i) => dem[tim(id[mat[i - (i % 3)]])] >= 30);
}

export class VaiNhe {
  // skin: lưới người; k: Khung; tenXuong: các xương váy cũ trong file, được thay bằng các dải này
  constructor(skin, k, tenXuong) {
    this.k = k;
    this.goc = new THREE.Group();
    k.root.add(this.goc);
    const geo = skin.geometry;
    const P = geo.attributes.position, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight;
    const ds = skin.skeleton.bones;
    const cu = new Set(tenXuong.map((n) => ds.indexOf(k.b[n])));
    const iHong = ds.indexOf(k.b.Hips);
    const day = (TREN - DUOI) / DOT;
    // Đỉnh thuộc váy
    const vay = [];
    for (let i = 0; i < P.count; i++) {
      let w = 0;
      for (let c = 0; c < 4; c++) if (cu.has(I.getComponent(i, c))) w += W.getComponent(i, c);
      if (w > 0.02) vay.push(i);
    }
    const goc = (x, z) => ((Math.atan2(x, z + 0.03) / (Math.PI * 2)) * DAI + DAI) % DAI;
    // Dáng gốc: bán kính trung bình của váy ở từng dải, từng tầng
    const tong = Array.from({ length: DAI * (DOT + 1) }, () => [0, 0]);
    for (const i of vay) {
      const x = P.getX(i), z = P.getZ(i);
      const d = Math.round(goc(x, z)) % DAI;
      const r = Math.round((TREN - P.getY(i)) / day);
      if (r < 0 || r > DOT) continue;
      const o = tong[d * (DOT + 1) + r];
      o[0] += Math.hypot(x, z + 0.03);
      o[1]++;
    }
    this.nghi = [];
    for (let d = 0; d < DAI; d++) {
      for (let r = 0; r <= DOT; r++) {
        let [s, n] = tong[d * (DOT + 1) + r];
        for (let q = 1; !n && q < DAI / 2; q++) {
          for (const e of [d + q, d - q + DAI]) {
            const o = tong[(e % DAI) * (DOT + 1) + r];
            s += o[0];
            n += o[1];
          }
        }
        const R = n ? s / n : 0.14 + r * 0.05;
        const a = (d / DAI) * Math.PI * 2;
        this.nghi.push(V(Math.sin(a) * R, TREN - r * day, Math.cos(a) * R - 0.03));
      }
    }
    this.hat = this.nghi.map((p) => ({ p: p.clone(), c: p.clone() }));
    this.moc = this.nghi.map(() => V());
    this.dai = this.nghi.map((p, i) => (i % (DOT + 1) ? p.distanceTo(this.nghi[i - 1]) : 0));
    this.ngang = this.nghi.map((p, i) => p.distanceTo(this.nghi[(i + DOT + 1) % this.nghi.length]));
    // Xương mới
    this.xuong = [];
    this.dao = [];
    this.qNghi = [];
    for (let d = 0; d < DAI; d++) {
      for (let j = 0; j < DOT; j++) {
        const b = new THREE.Bone();
        b.name = `vai_${d}_${j}`;
        b.matrixAutoUpdate = true;
        this.goc.add(b);
        this.xuong.push(b);
        this.dao.push(new THREE.Matrix4().makeTranslation(...this.nghi[d * (DOT + 1) + j].clone().negate().toArray()));
        this.qNghi.push(this._khung(this.nghi, d, j, new THREE.Quaternion()).invert());
      }
    }
    // Gắn lại đỉnh váy: hai dải kề nhau x hai đốt kề nhau
    const n0 = ds.length;
    const nI = new Uint16Array(P.count * 4), nW = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count * 4; i++) {
      nI[i] = I.getComponent(i >> 2, i & 3);
      nW[i] = W.getComponent(i >> 2, i & 3);
    }
    for (const i of vay) {
      const g = goc(P.getX(i), P.getZ(i));
      const a = Math.floor(g) % DAI, b = (a + 1) % DAI, f = g - Math.floor(g);
      const y = P.getY(i);
      const t = smooth((TREN + 0.02 - y) / 0.12);
      let ds4;
      if (t < 1) ds4 = [[iHong, 1 - t], [n0 + a * DOT, t * (1 - f)], [n0 + b * DOT, t * f], [0, 0]];
      else {
        const u = Math.min(DOT - 1, Math.max(0, (TREN - y) / day - 0.5));
        const j = Math.min(DOT - 2, Math.floor(u)), e = u - j;
        ds4 = [[n0 + a * DOT + j, (1 - f) * (1 - e)], [n0 + b * DOT + j, f * (1 - e)], [n0 + a * DOT + j + 1, (1 - f) * e], [n0 + b * DOT + j + 1, f * e]];
      }
      ds4.forEach(([x, w], c) => {
        nI[i * 4 + c] = x;
        nW[i * 4 + c] = w;
      });
    }
    // Lưới gốc liền một khối: cắt các mặt nối giày với váy và nối hai giày với nhau, không thì co chân là kéo rách
    const giay = new Int8Array(P.count);
    for (let i = 0; i < P.count; i++) {
      for (let c = 0; c < 4; c++) {
        const n = nW[i * 4 + c] > 0.3 && nI[i * 4 + c] < n0 ? ds[nI[i * 4 + c]].name : '';
        if (/(Foot|ToeBase)$/.test(n)) giay[i] = /Left/.test(n) ? 1 : 2;
      }
    }
    const ix = Array.from(geo.index.array);
    const giu = [];
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [giay[ix[i]], giay[ix[i + 1]], giay[ix[i + 2]]];
      if (a === b && b === c) giu.push(ix[i], ix[i + 1], ix[i + 2]);
    }
    geo.setIndex(boVun(P, giu));
    this._tachLop(P, vay, giu);
    P.needsUpdate = true;
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(nI, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(nW, 4));
    skin.bind(new THREE.Skeleton([...ds, ...this.xuong], [...skin.skeleton.boneInverses, ...this.dao]), skin.bindMatrix);
    this.du = 0;
    this.gio = 0;
    this.lanh = true;
  }

  // Vạt thêu phía trước nằm đè lên váy lót: ép lớp trong lùi vào để khi đội đùi không đâm thủng vạt ngoài
  _tachLop(P, vay, mat) {
    const O = 0.01;
    const xa = new Map();
    const truoc = vay.filter((i) => P.getZ(i) > 0.02 && Math.abs(P.getX(i)) < 0.17 && P.getY(i) < 0.95);
    const co = new Set(truoc);
    const o = (x, y) => Math.round(x / O) * 4096 + Math.round(y / O);
    // Rải điểm trên từng mặt lưới (mặt của vạt rất to, chỉ xét đỉnh thì sót phần giữa)
    const a = V(), b = V(), c = V(), q = V();
    for (let f = 0; f < mat.length; f += 3) {
      if (!co.has(mat[f]) || !co.has(mat[f + 1]) || !co.has(mat[f + 2])) continue;
      a.fromBufferAttribute(P, mat[f]);
      b.fromBufferAttribute(P, mat[f + 1]).sub(a);
      c.fromBufferAttribute(P, mat[f + 2]).sub(a);
      const n = Math.ceil(Math.max(b.length(), c.length(), q.subVectors(b, c).length()) / (O * 0.7));
      for (let u = 0; u <= n; u++) {
        for (let w = 0; w <= n - u; w++) {
          q.copy(a).addScaledVector(b, u / n).addScaledVector(c, w / n);
          const k = o(q.x, q.y);
          if (!(xa.get(k) >= q.z)) xa.set(k, q.z);
        }
      }
    }
    const lui = truoc.map((i) => {
      const h = (xa.get(o(P.getX(i), P.getY(i))) ?? -1) - P.getZ(i);
      return 0.04 * smooth((h - 0.006) / 0.008);
    });
    truoc.forEach((i, n) => P.setZ(i, P.getZ(i) - lui[n]));
  }

  // Hướng của một đốt: dọc theo dải, mặt ngoài vuông góc với hai dải kề
  _khung(p, d, j, out) {
    const T = DOT + 1;
    const a = p[d * T + j], b = p[d * T + j + 1];
    const y = V().subVectors(a, b).normalize();
    const x = V().subVectors(p[((d + 1) % DAI) * T + j + 1], p[((d + DAI - 1) % DAI) * T + j + 1]).add(V().subVectors(p[((d + 1) % DAI) * T + j], p[((d + DAI - 1) % DAI) * T + j]));
    x.addScaledVector(y, -x.dot(y)).normalize();
    return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)));
  }

  // san: hệ tọa độ đứng yên của sân khấu; k: 0 giữ dáng gốc (tượng), 1 thả bay
  update(dt, san, k) {
    const { root, b } = this.k;
    root.updateWorldMatrix(true, true);
    const raSan = new THREE.Matrix4().copy(san.matrixWorld).invert().multiply(root.matrixWorld);
    const veNguoi = raSan.clone().invert();
    const H = b.Hips;
    const mHong = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(H.matrixWorld).multiply(new THREE.Matrix4().compose(H.g.p, H.g.w, V(1, 1, 1)).invert());
    // Dáng gốc đi theo hông nhưng luôn buông thẳng xuống (chỉ lấy hướng xoay ngang của hông)
    const qh = new THREE.Quaternion().setFromRotationMatrix(mHong);
    const qy = new THREE.Quaternion(0, qh.y, 0, qh.w).normalize();
    const ph = H.g.p.clone().applyMatrix4(mHong);
    const T = DOT + 1;
    this.nghi.forEach((p, i) => {
      const r = i % T;
      this.moc[i].copy(p).applyMatrix4(mHong);
      if (r) this.moc[i].lerp(p.clone().sub(H.g.p).applyQuaternion(qy).add(ph), Math.min(1, r / 2.5));
      this.moc[i].applyMatrix4(raSan);
    });
    if (k <= 0.001 || this.lanh) {
      this.hat.forEach((h, i) => {
        h.p.copy(this.moc[i]);
        h.c.copy(h.p);
      });
      this.mocCu = this.moc.map((p) => p.clone());
      this.du = 0;
      this.lanh = false;
      this.yaw = undefined;
    } else {
      // Hai chân là hai chuỗi ống tròn cho vải trượt lên
      const chan = [];
      for (const s of ['Left', 'Right']) {
        const q = ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => b[s + n].getWorldPosition(V()).applyMatrix4(new THREE.Matrix4().copy(san.matrixWorld).invert()));
        for (const [a, b, r1, r2, n] of [[0, 1, 0.085, 0.07, 8], [1, 2, 0.07, 0.045, 8], [2, 3, 0.045, 0.04, 3]]) {
          for (let j = 0; j < n; j++) {
            const m = q[a].clone().lerp(q[b], j / n);
            m.r = r1 + ((r2 - r1) * j) / n;
            chan.push(m);
          }
        }
      }
      this.du = Math.min(this.du + dt, BUOC * 6);
      const so = Math.floor(this.du / BUOC);
      const nhin = V(0, 0, 1).applyQuaternion(qy).transformDirection(raSan);
      const yaw = Math.atan2(nhin.x, nhin.z);
      if (so) {
        const dy = Math.atan2(Math.sin(yaw - (this.yaw ?? yaw)), Math.cos(yaw - (this.yaw ?? yaw)));
        this.quay = Math.max(-0.12, Math.min(0.12, dy / so));
        this.yaw = yaw;
        this.tam = ph.clone().applyMatrix4(raSan);
        this.sau = nhin.negate();
        for (const m of chan) {
          m.x -= this.tam.x;
          m.z -= this.tam.z;
        }
        this.huongDai = Array.from({ length: DAI }, (_, d) => V(Math.sin((d / DAI) * Math.PI * 2 + yaw), 0, Math.cos((d / DAI) * Math.PI * 2 + yaw)));
      }
      this.du -= so * BUOC;
      for (let n = 1; n <= so; n++) this._buoc(n / so, chan, k);
      if (so) this.moc.forEach((p, i) => this.mocCu[i].copy(p));
    }
    // Đặt xương theo hạt vải
    const p = this.hat.map((h, i) => h.p.clone().lerp(this.moc[i], 1 - k).applyMatrix4(veNguoi));
    for (let d = 0; d < DAI; d++) {
      for (let j = 0; j < DOT; j++) {
        const x = this.xuong[d * DOT + j];
        x.position.copy(p[d * T + j]);
        this._khung(p, d, j, x.quaternion).multiply(this.qNghi[d * DOT + j]);
      }
    }
    this.goc.updateMatrixWorld(true);
  }

  _buoc(u, chan, k) {
    const T = DOT + 1;
    const h = this.hat;
    this.gio += BUOC;
    const g = this.gio;
    const can = Math.exp(-VAI.can * BUOC);
    const t = V(), s = V(), m = V();
    this.omega = (this.omega || 0) + (Math.abs(this.quay) / BUOC - (this.omega || 0)) * 0.08;
    const bung = Math.min(9, this.omega) ** 1.5 * VAI.bung;
    const quayTheo = (q, g) => {
      const x = q.x - this.tam.x, z = q.z - this.tam.z, c = Math.cos(g), n = Math.sin(g);
      q.x = this.tam.x + x * c + z * n;
      q.z = this.tam.z - x * n + z * c;
    };
    for (let i = 0; i < h.length; i++) {
      const r = i % T, d = (i - r) / T;
      const { p, c } = h[i];
      m.copy(this.mocCu[i]).lerp(this.moc[i], u);
      if (!r) {
        p.copy(m);
        c.copy(m);
        continue;
      }
      const f = r / DOT;
      const a = (d / DAI) * Math.PI * 2;
      const theo = this.quay * (1 - (1 - VAI.theo) * f);
      quayTheo(p, theo);
      quayTheo(c, theo);
      t.subVectors(p, c); // quãng đường bước trước
      // Gió: làn sóng chạy quanh gấu váy, hơi nâng lên cho bồng bềnh
      s.set(
        Math.sin(g * 1.3 + a * 2) * 0.7 + Math.sin(g * 2.9 + a * 3 + r) * 0.45,
        0.35 + 0.5 * Math.sin(g * 1.9 + a * 2 - r * 0.9),
        Math.cos(g * 1.1 + a * 2) * 0.6,
      ).addScaledVector(this.sau, 0.75).multiplyScalar(VAI.gio * f * BUOC);
      c.copy(p);
      p.add(s.add(t.sub(s).multiplyScalar(can)));
      s.set(p.x - this.tam.x, 0, p.z - this.tam.z).normalize();
      p.addScaledVector(s, bung * f * BUOC * BUOC);
      p.y -= VAI.nang * BUOC * BUOC;
      p.addScaledVector(m.sub(p), VAI.nho * (1.7 - 1.25 * f) * BUOC * BUOC * 12);
    }
    for (let lap = 0; lap < 3; lap++) {
      // Chống gãy khúc: nút giữa được kéo về đường nối hai nút kề, nếp váy cong mềm
      for (let i = 0; i < h.length; i++) {
        const r = i % T;
        if (!r || r === DOT) continue;
        m.addVectors(h[i - 1].p, h[i + 1].p).multiplyScalar(0.5).sub(h[i].p);
        h[i].p.addScaledVector(m, 0.22);
        if (r > 1) h[i - 1].p.addScaledVector(m, -0.11);
        h[i + 1].p.addScaledVector(m, -0.11);
      }
      for (let i = 0; i < h.length; i++) {
        const r = i % T;
        if (!r) continue;
        // Dọc: vải không giãn
        const a = h[i - 1].p, b = h[i].p;
        t.subVectors(b, a);
        let l = t.length() || 1e-6;
        let e = (l - this.dai[i]) / l;
        if (r === 1) b.addScaledVector(t, -e);
        else {
          a.addScaledVector(t, e * 0.4);
          b.addScaledVector(t, -e * 0.6);
        }
        // Ngang: xếp ly nên co, xòe được trong khoảng
        const o = h[(i + T) % h.length].p;
        t.subVectors(o, b);
        l = t.length() || 1e-6;
        const L = this.ngang[i];
        const max = L * (1.05 + (VAI.xoe - 1) * (r / DOT)), min = L * (0.8 - 0.35 * (r / DOT));
        if (l > max || l < min) {
          e = ((l > max ? max : min) - l) / l / 2;
          b.addScaledVector(t, -e * 0.8);
          o.addScaledVector(t, e * 0.8);
        }
      }
      for (let i = 0; i < h.length; i++) {
        if (!(i % T)) continue;
        const { p } = h[i];
        // Vải luôn nằm ngoài chân: mỗi dải tính theo hướng của nó, chân nhô tới đâu thì đội vải ra tới đó
        const u = this.huongDai[(i / T) | 0];
        const px = p.x - this.tam.x, pz = p.z - this.tam.z;
        const ra = px * u.x + pz * u.z;
        let can = -1;
        for (const q of chan) {
          const dy = q.y - p.y;
          const R = q.r + VAI.ho;
          if (Math.abs(dy) > R) continue;
          const lech = Math.abs(q.x * u.z - q.z * u.x);
          const rong = R + 0.02;
          if (lech > rong) continue;
          can = Math.max(can, q.x * u.x + q.z * u.z + Math.sqrt(Math.max(0, R * R - dy * dy)) * Math.sqrt(1 - (lech / rong) ** 2));
        }
        if (can > 0 && ra < can) {
          p.x += u.x * (can - ra);
          p.z += u.z * (can - ra);
        }
        if (p.y < 0.015) p.y = 0.015;
      }
    }
  }
}
