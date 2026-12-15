import * as THREE from 'three';
import { RIU, GIAO } from './do_tay_can.js';
// Dò thế tay của rìu (hoặc giáo: khoi(__nv, C, 'ds_gi'), dò các thế pull / push)
// Dò thế tay của rìu (can_dai.js: AXE.beats, mỗi nhịp nhiều mốc keys) cho cổ tay gập ít nhất, tay không xuyên người,
// mà vẫn gần dáng trong tranh HUY duyệt (docs/hinh-dich/dong-tac/). Cả nam lẫn nữ.
// Cách chạy (trang xem-nhan-vat.html), C là module can_dai.js ĐANG dùng (xem performance.getEntriesByType('resource')):
//   const D = await import('/tools/do_the_riu.js'); D.khoi(__nv, C); D.do_(20000); D.gop(); D.the()
let nv, C, ps, goc, best, id = 'ds_rx', list = RIU;
const FING = ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'];
// Biên độ được phép lệch khỏi dáng gốc: r (m), hướng cán, span, yaw, bend, roll
const BIEN = { 0: 0.1, 1: 0.07, 2: 0.1, 3: 0.25, 4: 0.1, 5: 0.25, 6: 0.04, 7: 0.3, 12: 0.1 };

// Mỗi khung: nhịp, giây, tay phải cm, cổ tay phải độ, tay trái cm, cổ tay trái độ, tay lún vào thân (m)
export function dem(opt = {}, cyc = 1) {
  const h = nv.hero;
  h.setWeapon('tt_dk', id);
  nv.stop();
  h.stop();
  const bs = {};
  for (const b of h.bones) bs[b.name.replace('mixamorig', '')] = b;
  const g = (n) => new THREE.Vector3().setFromMatrixPosition(bs[n].matrixWorld);
  for (let k = 0; k < 20; k++) h.update(1 / 60, opt);
  const rows = [];
  const seg = new THREE.Line3();
  const near = new THREE.Vector3();
  let [t, i, next, st] = [0, 0, 0, 0];
  const per = Math.round(list.reduce((s, b) => s + b[2], 0) * 60); // số khung của một chuỗi 3 nhịp
  for (let f = 0; f < per * (1 + cyc); f++) {
    if (t >= next - 1e-6) {
      const [n, w, u, r] = list[i % 3];
      h.play(n, w, u, list[(i + 1) % 3][0], r);
      st = t;
      next = t + u;
      i++;
    }
    h.update(1 / 60, opt);
    t += 1 / 60;
    if (f < per) continue;
    h.root.updateMatrixWorld(true);
    const rod = h.root.getObjectByName(`can_${id}`);
    const a = rod.getWorldPosition(new THREE.Vector3());
    const d = new THREE.Vector3(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion()));
    const r = [((i - 1) % 3) + 1, t - st];
    let lun = 0;
    seg.set(g('Hips'), g('Neck'));
    const cham = (p, R) => (lun = Math.max(lun, R - seg.closestPointToPoint(p, true, near).distanceTo(p)));
    for (const s of ['Right', 'Left']) {
      const c = new THREE.Vector3();
      for (const n of FING) c.add(g(`${s}Hand${n}`));
      c.divideScalar(6).sub(a);
      const w = g(`${s}Hand`);
      const e = g(`${s}ForeArm`);
      r.push(c.addScaledVector(d, -c.dot(d)).length() * 100, w.clone().sub(e).angleTo(g(`${s}HandMiddle1`).sub(w)) * 57.3);
      for (const k of [0, 0.33, 0.66, 1]) cham(e.clone().lerp(w, k), 0.2);
    }
    for (const k of [-0.45, -0.3, 0, 0.3]) cham(a.clone().addScaledVector(d, k), 0.17);
    rows.push([...r, lun]);
  }
  return rows;
}
export function cost() {
  let c = 0;
  for (const s of ['nam', 'nu']) {
    nv.hero.setGender(s);
    for (const [, , pc, pa, tc, ta, lun] of [...dem(), ...dem({ run: 1, speed: 5 })]) {
      for (const x of [pa, ta]) c += Math.max(0, x - 28) ** 2 / 100 + Math.max(0, x - 45) ** 2 / 10;
      c += (Math.max(0, tc - 1.8) ** 2 + Math.max(0, pc - 1.8) ** 2) * 4 + (lun * 100) ** 2 / 4;
    }
  }
  ps.forEach((p, i) => {
    for (const k in BIEN) c += ((p[k] - goc[i][k]) / BIEN[k]) ** 2 * 1.5;
  });
  return c;
}
export function khoi(n, c, weapon = 'ds_rx') {
  nv = n;
  C = c;
  id = weapon;
  list = weapon === 'ds_gi' ? GIAO : RIU;
  // Giáo: thế kéo về dễ bẻ cổ tay, cho nắm tay dời nhiều hơn; hướng đâm giữ chặt
  if (weapon === 'ds_gi') Object.assign(BIEN, { 0: 0.12, 1: 0.1, 2: 0.14, 3: 0.3, 4: 0.16, 5: 0.3, 6: 0.1, 7: 0.4 });
  ps = Object.values(C.SETS[id].beats).flatMap((b) => (b.keys ? [...b.keys.map((k) => k[1]), b.settle] : [b.pull, b.push])).filter(Boolean);
  goc = ps.map((p) => [...p]);
  return (best = cost());
}
export function do_(ms) {
  const e = performance.now() + ms;
  let n = 0;
  while (performance.now() < e) {
    const i = Math.floor(Math.random() * ps.length);
    const old = [...ps[i]];
    const s = Math.random() < 0.3 ? 0.8 : 0.25;
    for (const k in BIEN) {
      if (Math.random() > 0.4) continue;
      const v = ps[i][k] + (Math.random() * 2 - 1) * BIEN[k] * s;
      ps[i][k] = Math.min(goc[i][k] + BIEN[k], Math.max(goc[i][k] - BIEN[k], v));
    }
    C.aimSpins();
    const c = cost();
    if (c < best) best = c;
    else {
      ps[i].splice(0, old.length, ...old);
      C.aimSpins();
    }
    n++;
  }
  return [n, best];
}
// Lớn nhất mỗi nhịp: tay phải cm, cổ tay phải độ, tay trái cm, cổ tay trái độ, lún cm
export function gop(opts = { dung: {}, chay: { run: 1, speed: 5 } }) {
  const out = {};
  for (const s of ['nam', 'nu'])
    for (const [ten, o] of Object.entries(opts)) {
      nv.hero.setGender(s);
      const by = {};
      for (const r of dem(o, 3)) {
        const b = (by[r[0]] ||= [0, 0, 0, 0, 0]);
        for (let i = 0; i < 5; i++) b[i] = Math.max(b[i], r[i + 2] * (i === 4 ? 100 : 1));
      }
      out[`${s} ${ten}`] = Object.values(by).map((v) => v.map((x) => +x.toFixed(1)).join(' '));
    }
  return out;
}
export const the = () => ps.map((a) => a.map((x) => +x.toFixed(2)).join(', '));
