import * as THREE from 'three';
import { RIU } from './do_tay_can.js';
// Dò thế tay của rìu (can_dai.js: AXE) cho cổ tay gập ít nhất, tay không rời cán, cả nam lẫn nữ, đứng và chạy.
// Cách chạy (trang xem-nhan-vat.html): const D = await import('/tools/do_the_riu.js'); D.khoi(__nv, AXE.beats); D.do_(20000); D.gop()
let nv, A, L, J, K, BD, beats;
let best = Infinity;

export function dem(opt = {}, cyc = 1) {
  const h = nv.hero;
  h.setWeapon('tt_dk', 'ds_rx');
  nv.stop();
  h.stop();
  const bs = {};
  for (const b of h.bones) bs[b.name.replace('mixamorig', '')] = b;
  const g = (n) => new THREE.Vector3().setFromMatrixPosition(bs[n].matrixWorld);
  for (let k = 0; k < 20; k++) h.update(1 / 60, opt);
  const rows = [];
  let [t, i, next, st] = [0, 0, 0, 0];
  for (let f = 0; f < 57 + 113 * cyc; f++) {
    if (t >= next - 1e-6) {
      const [n, w, u, r] = RIU[i % 3];
      h.play(n, w, u, RIU[(i + 1) % 3][0], r);
      st = t;
      next = t + u;
      i++;
    }
    h.update(1 / 60, opt);
    t += 1 / 60;
    if (f < 57) continue;
    h.root.updateMatrixWorld(true);
    const rod = h.root.getObjectByName('can_ds_rx');
    const a = rod.getWorldPosition(new THREE.Vector3());
    const d = new THREE.Vector3(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion()));
    const r = [((i - 1) % 3) + 1, t - st];
    for (const s of ['Right', 'Left']) {
      const c = new THREE.Vector3();
      for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) c.add(g(`${s}Hand${n}`));
      c.divideScalar(6).sub(a);
      const al = c.dot(d);
      const w = g(`${s}Hand`);
      r.push(c.addScaledVector(d, -al).length() * 100, w.clone().sub(g(`${s}ForeArm`)).angleTo(g(`${s}HandMiddle1`).sub(w)) * 57.3);
      if (s === 'Left') r.push(al);
    }
    rows.push(r); // nhịp, giây, tay phải cm, cổ tay phải độ, tay trái cm, cổ tay trái độ, khoảng hai tay m
  }
  return rows;
}
function diem(o) {
  let c = 0;
  for (const [, , pc, pa, tc, ta, al] of dem(o)) {
    for (const x of [pa, ta]) c += Math.max(0, x - 28) ** 2 / 100;
    c += (Math.max(0, tc - 1.7) ** 2 + Math.max(0, pc - 1.7) ** 2) * 4 + Math.max(0, 0.2 - al) * 30;
  }
  return c;
}
export function cost() {
  let c = 0;
  for (const g of ['nam', 'nu']) {
    nv.hero.setGender(g);
    c += diem({}) + diem({ run: 1, speed: 5 }) * 0.5;
  }
  return c;
}
function dong() {
  const d150 = (150 * Math.PI) / 180;
  A[19] = -d150 - Math.atan2(A[3], A[5]);
  L[19] = d150 - Math.atan2(L[3], L[5]);
}
export function khoi(n, b) {
  nv = n;
  beats = b;
  L = b.cheo_trai.pull;
  A = b.cheo_trai.push;
  J = b.ngang.pull;
  K = b.ngang.push;
  BD = [
    [A, { 0: [-0.2, 0.2], 1: [0.85, 1.2], 2: [0.28, 0.5], 3: [-1, -0.3], 4: [-0.1, 0.25], 5: [0.2, 1], 6: [0.24, 0.45], 7: [-0.8, 0.6], 12: [-0.15, 0.15] }],
    [L, { 0: [-0.3, 0.15], 1: [0.85, 1.2], 2: [0.28, 0.5], 3: [0.3, 1], 4: [-0.1, 0.25], 5: [0.2, 1], 6: [0.24, 0.45], 7: [-0.6, 0.8], 12: [-0.15, 0.15] }],
    [J, { 0: [-0.25, 0.1], 1: [1.4, 1.8], 2: [0.1, 0.4], 3: [-0.15, 0.3], 4: [0.3, 1], 5: [-0.9, -0.3], 6: [0.24, 0.4], 7: [-0.4, 0.4] }],
    [K, { 0: [-0.25, 0.1], 1: [0.55, 0.9], 2: [0.35, 0.62], 3: [-0.15, 0.15], 4: [-0.8, -0.4], 5: [0.8, 1], 6: [0.24, 0.45], 7: [-0.6, 0.4], 8: [0.35, 0.6] }],
  ];
  return (best = cost());
}
export function do_(ms) {
  const e = performance.now() + ms;
  let n = 0;
  while (performance.now() < e) {
    const [p, b] = BD[Math.floor(Math.random() * 4)];
    const old = [...p];
    const s = Math.random() < 0.3 ? 0.4 : 0.12;
    for (const k in b) {
      if (Math.random() > 0.4) continue;
      const [l, h] = b[k];
      p[k] = Math.min(h, Math.max(l, p[k] + (Math.random() * 2 - 1) * (h - l) * s));
    }
    dong();
    const c = cost();
    if (c < best) best = c;
    else p.splice(0, 20, ...old);
    n++;
  }
  dong();
  return [n, best];
}
export function gop() {
  const out = {};
  for (const g of ['nam', 'nu'])
    for (const [ten, o] of [['dung', {}], ['chay', { run: 1, speed: 5 }]]) {
      nv.hero.setGender(g);
      const by = {};
      for (const r of dem(o, 3)) {
        const b = (by[r[0]] ||= [0, 0, 0, 0, 9]);
        [2, 3, 4, 5].forEach((k, i) => (b[i] = Math.max(b[i], r[k])));
        b[4] = Math.min(b[4], r[6]);
      }
      out[`${g} ${ten}`] = Object.values(by).map((v) => v.map((x) => +x.toFixed(2)).join(' '));
    }
  return out;
}
export const the = () => [L, A, J, K].map((a) => a.map((x) => +x.toFixed(2)).join(', '));
