// Đo động tác nhân vật theo docs/QUY_TAC_ANIMATION.md (mục 2, 3, 5). Chạy trong trang xem-nhan-vat.html của máy chủ dev:
//   const { doMon } = await import('/tools/do_quy_tac_animation.js'); doMon(window.__nv, 'ds_rx', false)
// Mọi góc tính trong hệ trục nhân vật (x: bên trái người, y: lên, z: ra trước), từ ma trận dáng gốc của bộ xương.
// Không nới ngưỡng ở đây: ngưỡng chép nguyên từ mục 2 của file quy tắc.
import * as THREE from 'three';

export const NGUONG = {
  coTayGap: 44, coTayNgonCai: 20, coTayNgonUt: 30, cangTayXoay: 78, khuyuGap: 142, khuyuNguoc: 0, khuyuNgang: 0,
  vaiCao: 170, vaiSau: 45, bapTayXoay: 80, xuongDon: 26,
  coQuay: 60, coCui: 40, coNgua: 40, coNghieng: 30,
  thanQuay: 40, thatLungQuay: 10, thanNgua: 20, thanNghieng: 25, thanCui: 45,
  hongTruoc: 115, hongSau: 25, hongDang: 40, hongKhep: 20, hongXoayTrong: 35, hongXoayNgoai: 45,
  goiGap: 145, goiNguoc: 0, goiNgang: 0, coChanLen: 20, coChanDuoi: 40, ngon1: 90, ngon2: 100, ngon3: 70,
};
const DO = 180 / Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const kep = (x) => Math.max(-1, Math.min(1, x));
const xoayQuanh = (q, truc) => { let a = 2 * Math.atan2(q.x * truc.x + q.y * truc.y + q.z * truc.z, q.w) * DO; if (a > 180) a -= 360; if (a < -180) a += 360; return a; };

// Trục bản lề thật của khuỷu và gối: khớp một trục thì hướng cẳng tay (cẳng chân) vạch một vòng tròn quanh trục đó.
// Tìm trục từ mọi clip người thật trong bộ xương, rồi mới lấy phần lệch khỏi vòng ấy làm "gập ngang".
const BAN_LE = {};
export function timBanLe(hero) {
  const x = bo(hero); const gom = { khuyuP: [], khuyuT: [], goiP: [], goiT: [] };
  for (const [ten, dai] of Object.entries(hero.xemClip('?'))) for (let t = 0; t < dai; t += 0.05) {
    hero.xemClip(ten, t); x.doc();
    for (const [S, b] of [['Right', 'P'], ['Left', 'T']]) {
      gom['khuyu' + b].push(x.trong(`${S}Arm`, x.P[`${S}Hand`].clone().sub(x.P[`${S}ForeArm`]).normalize()));
      gom['goi' + b].push(x.trong(`${S}UpLeg`, x.P[`${S}Foot`].clone().sub(x.P[`${S}Leg`]).normalize()));
    }
  }
  const ra = {};
  for (const [k, ds] of Object.entries(gom)) {
    // trục bản lề phải vuông góc với bắp tay (đùi); quét góc quanh bắp tay để tìm trục khớp với người thật nhất
    const S = k.endsWith('P') ? 'Right' : 'Left'; const u = k.startsWith('khuyu') ? x.huong0(`${S}Arm`, `${S}ForeArm`) : x.huong0(`${S}UpLeg`, `${S}Leg`);
    const e1 = V(1, 0, 0).addScaledVector(u, -u.x).normalize(); const e2 = u.clone().cross(e1);
    let n = e1; let it = Infinity;
    for (let i = 0; i < 180; i++) { const v = e1.clone().multiplyScalar(Math.cos(i / DO)).addScaledVector(e2, Math.sin(i / DO)); let m = 0; for (const d of ds) m += Math.abs(d.dot(v)); if (m < it) { it = m; n = v; } }
    const c = 0; const lech = ds.map((d) => Math.abs(Math.asin(kep(d.dot(n))) * DO - c)).sort((a, b) => a - b);
    ra[k] = { n, c, nguoiThat: +lech.at(-1).toFixed(1), p95: +lech[Math.floor(lech.length * 0.95)].toFixed(1) };
  }
  BAN_LE[hero.gender] = ra; return ra;
}

export function bo(hero) {
  let sk = null;
  hero.root.traverse((o) => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.some((b) => b.name.endsWith('Spine2'))) sk = o; });
  const B = {};
  sk.skeleton.bones.forEach((b, i) => {
    const m = sk.skeleton.boneInverses[i].clone().invert();
    const q = Q(); const p = V(); m.decompose(p, q, V());
    B[b.name.replace('mixamorig', '')] = { b, q0i: q.invert(), p0: p };
  });
  const huong0 = (a, b) => B[b].p0.clone().sub(B[a].p0).normalize();
  const rootQ = Q();
  const W = {}; const P = {};
  const doc = () => {
    hero.root.updateMatrixWorld(true);
    hero.root.getWorldQuaternion(rootQ).invert();
    for (const [n, o] of Object.entries(B)) {
      const q = o.b.getWorldQuaternion(Q());
      W[n] = rootQ.clone().multiply(q).multiply(o.q0i);
      P[n] = hero.root.worldToLocal(o.b.getWorldPosition(V()));
    }
  };
  const rel = (cha, con) => W[cha].clone().invert().multiply(W[con]);
  const huong = (a, b) => P[b].clone().sub(P[a]).normalize();
  const trong = (n, v) => v.clone().applyQuaternion(W[n].clone().invert());
  const xuong = V(0, -1, 0);
  const euler = (q) => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return [e.y * DO, e.x * DO, e.z * DO]; };
  const ngang = (kh, S, d) => { const L = BAN_LE[hero.gender]?.[kh + (S === 'Right' ? 'P' : 'T')]; return L ? Math.asin(kep(d.dot(L.n))) * DO - L.c : 0; };
  const goc = () => {
    const r = {};
    const ghi = (k, v) => { r[k] = v; };
    for (const [S, s] of [['Right', -1], ['Left', 1]]) {
      const k = (n) => n + (S === 'Right' ? 'P' : 'T');
      const [cl, ua, fa, ha] = [`${S}Shoulder`, `${S}Arm`, `${S}ForeArm`, `${S}Hand`];
      const u0 = huong0(ua, fa); const f0 = huong0(fa, ha);
      const banLe = u0.clone().cross(f0).normalize();
      const vuong = banLe.clone().cross(u0).normalize();
      const d = trong(ua, huong(fa, ha));
      ghi(k('khuyuGap'), Math.atan2(d.dot(vuong), d.dot(u0)) * DO);
      ghi(k('khuyuNgang'), ngang('khuyu', S, d));
      // cẳng tay xoay = phần xoay quanh trục của xương cẳng tay + của bàn tay
      const tach = (D, truc) => { const swing = Q().setFromUnitVectors(truc, truc.clone().applyQuaternion(D)); return xoayQuanh(swing.invert().multiply(D), truc); };
      const xF = tach(rel(ua, fa), f0); const xH = tach(rel(fa, ha), f0);
      ghi(k('cangTayXoay'), xF + xH);
      ghi(k('banTayTuXoay'), xH);
      const h0 = huong0(ha, `${S}HandMiddle1`);
      const cai = huong0(`${S}HandMiddle1`, `${S}HandIndex1`); cai.addScaledVector(h0, -cai.dot(h0)).normalize();
      const long = cai.clone().cross(h0).multiplyScalar(s).normalize();
      const f = trong(ha, huong(fa, ha));
      ghi(k('coTayGap'), Math.atan2(-f.dot(long), f.dot(h0)) * DO);
      ghi(k('coTayCai'), Math.asin(kep(-f.dot(cai))) * DO);
      const a = trong('Spine2', huong(ua, fa));
      const cao = Math.acos(kep(-a.y)) * DO;
      ghi(k('vaiCao'), cao);
      ghi(k('vaiSau'), Math.asin(kep(-a.z)) * DO);
      const D = rel('Spine2', ua).multiply(Q().setFromUnitVectors(u0, xuong).invert());
      if (cao < 120) ghi(k('bapTayXoay'), tach(D, xuong));
      const c0 = huong0(cl, ua); const c1 = trong('Spine2', huong(cl, ua));
      ghi(k('xuongDon'), c0.angleTo(c1) * DO);
      ghi(k('_donNang'), (Math.asin(kep(c1.y)) - Math.asin(kep(c0.y))) * DO);
      const [ul, ll, ft, tb] = [`${S}UpLeg`, `${S}Leg`, `${S}Foot`, `${S}ToeBase`];
      const t = trong('Hips', huong(ul, ll));
      ghi(k('hongTruoc'), Math.atan2(t.z, -t.y) * DO);
      ghi(k('hongDang'), Math.asin(kep(s * t.x)) * DO);
      const t0 = huong0(ul, ll);
      const Dh = rel('Hips', ul).multiply(Q().setFromUnitVectors(t0, xuong).invert());
      ghi(k('hongXoayNgoai'), s * -tach(Dh, xuong));
      const g = trong(ul, huong(ll, ft)); 
      ghi(k('goiGap'), (Math.atan2(-g.z, -g.y) - Math.atan2(-t0.z, -t0.y)) * DO);
      ghi(k('goiNgang'), ngang('goi', S, g));
      // góc gập thật (không phụ thuộc trục bản lề) và cẳng chân có quay cùng hướng bàn chân không
      ghi(k('_khuyuThat'), huong(ua, fa).angleTo(huong(fa, ha)) * DO);
      ghi(k('_goiThat'), huong(ul, ll).angleTo(huong(ll, ft)) * DO);
      const bang = (n) => { const w = V(0, 0, 1).applyQuaternion(W[n]); w.y = 0; return w; };
      if (Math.abs(huong(ll, ft).y) > 0.5) ghi(k('_cangLechBan'), bang(ll).angleTo(bang(ft)) * DO);
      const m = V(0, 0, 1).applyQuaternion(rel(ll, ft));
      ghi(k('coChanLen'), Math.atan2(m.y, Math.hypot(m.x, m.z) * (m.z < 0 ? -1 : 1)) * DO);
      for (const ng of ['Index', 'Middle']) {
        const x = [ha, `${S}Hand${ng}1`, `${S}Hand${ng}2`, `${S}Hand${ng}3`];
        for (let i = 1; i < 4; i++) { const q = rel(x[i - 1], x[i]); const v = 2 * Math.acos(kep(Math.abs(q.w))) * DO; const kk = k(`ngon${i}`); ghi(kk, Math.max(r[kk] || 0, v)); }
      }
    }
    const [cy, cx, cz] = euler(rel('Spine2', 'Head'));
    ghi('coQuay', cy); ghi('coCui', cx); ghi('coNghieng', cz);
    const [ty, tx, tz] = euler(rel('Hips', 'Spine2'));
    ghi('thanQuay', ty); ghi('thanCui', tx); ghi('thanNghieng', tz);
    ghi('thatLungQuay', euler(rel('Hips', 'Spine'))[0]);
    return r;
  };
  return { B, P, W, doc, goc, huong0, trong };
}

// [tên góc, phía âm (hay phía dương), ngưỡng, dấu, tên ngưỡng]
const HAI = [
  ['khuyuGap', 1, 'khuyuGap'], ['khuyuGap', -1, 'khuyuNguoc'], ['khuyuNgang', 0, 'khuyuNgang'], ['cangTayXoay', 0, 'cangTayXoay'],
  ['coTayGap', 0, 'coTayGap'], ['coTayCai', 1, 'coTayNgonCai'], ['coTayCai', -1, 'coTayNgonUt'],
  ['vaiCao', 1, 'vaiCao'], ['vaiSau', 1, 'vaiSau'], ['bapTayXoay', 0, 'bapTayXoay'], ['xuongDon', 1, 'xuongDon'],
  ['hongTruoc', 1, 'hongTruoc'], ['hongTruoc', -1, 'hongSau'], ['hongDang', 1, 'hongDang'], ['hongDang', -1, 'hongKhep'],
  ['hongXoayNgoai', 1, 'hongXoayNgoai'], ['hongXoayNgoai', -1, 'hongXoayTrong'],
  ['goiGap', 1, 'goiGap'], ['goiGap', -1, 'goiNguoc'], ['goiNgang', 0, 'goiNgang'], ['coChanLen', 1, 'coChanLen'], ['coChanLen', -1, 'coChanDuoi'],
  ['ngon1', 1, 'ngon1'], ['ngon2', 1, 'ngon2'], ['ngon3', 1, 'ngon3'],
];
const MOT = [
  ['coQuay', 0, 'coQuay'], ['coCui', 1, 'coCui'], ['coCui', -1, 'coNgua'], ['coNghieng', 0, 'coNghieng'],
  ['thanQuay', 0, 'thanQuay'], ['thanCui', 1, 'thanCui'], ['thanCui', -1, 'thanNgua'], ['thanNghieng', 0, 'thanNghieng'], ['thatLungQuay', 0, 'thatLungQuay'],
];
export const PHEP = [...HAI.flatMap(([a, d, n]) => [[a + 'P', d, n, 'P'], [a + 'T', d, n, 'T']]), ...MOT.map(([a, d, n]) => [a, d, n, ''])];

// khung: danh sách { t, g } → góc lớn nhất từng khớp và tỉ lệ khung vượt
export function tongHop(khung) {
  const kq = {};
  for (const [a, d, n, ben] of PHEP) {
    let max = -999; let luc = 0; let vuot = 0;
    for (const { t, g } of khung) {
      if (g[a] == null) continue;
      const v = d ? g[a] * d : Math.abs(g[a]);
      if (v > max) { max = v; luc = t; }
      if (v > NGUONG[n] + 0.5) vuot++;
    }
    kq[n + ben] = [+max.toFixed(1), +luc.toFixed(2), Math.round((vuot / khung.length) * 100)];
  }
  for (const a of ['_khuyuThat', '_goiThat', '_cangLechBan']) for (const b of ['P', 'T']) kq[a + b] = [+Math.max(0, ...khung.map((x) => x.g[a + b] || 0)).toFixed(1), 0, 0];
  return kq;
}

const DOAN = [['Hips', 'Spine2', 0.43], ['Neck', 'Head', 0.08], ['RightArm', 'RightForeArm', 0.028], ['LeftArm', 'LeftForeArm', 0.028], ['RightForeArm', 'RightHand', 0.022], ['LeftForeArm', 'LeftHand', 0.022],
  ['RightUpLeg', 'RightLeg', 0.1], ['LeftUpLeg', 'LeftLeg', 0.1], ['RightLeg', 'RightFoot', 0.061], ['LeftLeg', 'LeftFoot', 0.061]];
function ngoaiChan(c, P, san) {
  // khoảng cách trọng tâm (nhìn từ trên) tới vùng bàn chân chạm đất, mét; 0 là nằm trong
  const pt = [];
  for (const S of ['Right', 'Left']) {
    const [f, t] = [P[`${S}Foot`], P[`${S}ToeBase`]];
    if (t.y > san[S] + 0.05) continue;
    const dir = V(t.x - f.x, 0, t.z - f.z).normalize();
    for (const [o, w] of [[f.clone().addScaledVector(dir, -0.07), 0.04], [t.clone().addScaledVector(dir, 0.08), 0.05]]) for (const s of [-1, 1]) pt.push([o.x + dir.z * w * s, o.z - dir.x * w * s]);
  }
  if (!pt.length) return null;
  let xa = -Infinity;
  for (let i = 0; i < 72; i++) { const [x, z] = [Math.cos(i * Math.PI / 36), Math.sin(i * Math.PI / 36)]; let m = -Infinity; for (const p of pt) m = Math.max(m, p[0] * x + p[1] * z); xa = Math.max(xa, c.x * x + c.z * z - m); }
  return Math.max(0, xa);
}

// Chạy một trạng thái: buoc(i) đẩy động tác đi một khung; trả về số đo khớp + chuyển động
export function chay(hero, n, buoc, { dt = 1 / 60, boQua = 0, kg = 1 } = {}) {
  const x = bo(hero); const khung = []; const vet = [];
  const tip = V(); const goc_ = V();
  for (let i = 0; i < n; i++) {
    buoc(dt, i);
    if (i < boQua) continue;
    x.doc();
    const P = {}; for (const k in x.P) P[k] = x.P[k].clone();
    const W = { Hips: x.W.Hips.clone(), Spine2: x.W.Spine2.clone() };
    let mui = hero.bladeSegment(goc_, tip) !== false ? tip.clone() : hero.muzzle(V());
    mui = hero.root.worldToLocal(mui.clone());
    const t = (i + 1 - boQua) * dt;
    khung.push({ t, g: x.goc() }); vet.push({ t, P, W, mui });
  }
  const kq = { goc: tongHop(khung) };
  // chiều dài xương
  let daiMax = 0; let daiTen = '';
  for (const [a, b] of [...DOAN.slice(2).map((d) => d.slice(0, 2)), ['RightShoulder', 'RightArm'], ['LeftShoulder', 'LeftArm'], ['Spine2', 'Neck'], ['Hips', 'Spine']]) {
    const L = vet.map((v) => v.P[a].distanceTo(v.P[b])); const l = Math.max(...L) / Math.min(...L) - 1;
    if (l > daiMax) { daiMax = l; daiTen = b; }
  }
  kq.xuongDai = [+(daiMax * 100).toFixed(2), daiTen];
  // khuỷu, gối lật hướng giữa hai khung
  let lat = [0, '', 0];
  for (const [a, b, c] of [['RightArm', 'RightForeArm', 'RightHand'], ['LeftArm', 'LeftForeArm', 'LeftHand'], ['RightUpLeg', 'RightLeg', 'RightFoot'], ['LeftUpLeg', 'LeftLeg', 'LeftFoot']]) {
    let cu = null;
    for (const v of vet) {
      const p = v.P[b].clone().sub(v.P[a]).normalize(); const q = v.P[c].clone().sub(v.P[b]).normalize();
      const no = p.cross(q); const du = no.length() > 0.34; no.normalize();
      if (cu && du) { const g = cu.angleTo(no) * DO; if (g > lat[0]) lat = [+g.toFixed(0), b, +v.t.toFixed(2)]; }
      cu = du ? no : null;
    }
  }
  kq.lat = lat;
  // chân trụ trượt: từ lúc đặt xuống tới lúc nhấc lên
  const san = {}; for (const S of ['Right', 'Left']) san[S] = Math.min(...vet.map((v) => v.P[`${S}ToeBase`].y));
  let truot = [0, '', 0];
  for (const S of ['Right', 'Left']) { let dau = null; for (const v of vet) { const p = v.P[`${S}ToeBase`]; if (p.y < san[S] + 0.012) { dau ||= p; const d = Math.hypot(p.x - dau.x, p.z - dau.z); if (d > truot[0]) truot = [d, S, +v.t.toFixed(2)]; } else dau = null; } }
  kq.truotCm = [+(truot[0] * 100).toFixed(1), truot[1], truot[2]];
  // trọng tâm người + vũ khí
  let ngoai = [0, 0]; let lech = 0; let co = 0;
  for (const v of vet) {
    const c = V(); let m = 0;
    for (const [a, b, w] of DOAN) { c.addScaledVector(v.P[a].clone().add(v.P[b]).multiplyScalar(0.5), w * 65); m += w * 65; }
    c.addScaledVector(v.mui.clone().add(v.P.RightHand).multiplyScalar(0.5), kg); c.divideScalar(m + kg);
    const d = ngoaiChan(c, v.P, san); if (d == null) continue; co++;
    if (d > 0.05) lech++; if (d > ngoai[0]) ngoai = [d, v.t];
  }
  kq.trongTamNgoaiCm = [+(ngoai[0] * 100).toFixed(0), +ngoai[1].toFixed(2), Math.round((lech / Math.max(1, co)) * 100)];
  kq.vet = vet; kq.khung = khung;
  return kq;
}

// Chuỗi lực trong một nhịp: vet từ dau tới cuoi, chạm lúc cham
export function chuoi(vet, dau, cham, cuoi, dt = 1 / 60) {
  const tt = [];
  for (let i = 1; i < vet.length; i++) {
    const [a, b] = [vet[i - 1], vet[i]]; if (b.t < dau || b.t > cuoi) continue;
    const v = (k) => b.P[k].distanceTo(a.P[k]) / dt; const w = (k) => (a.W[k].angleTo(b.W[k]) / dt) * DO;
    tt.push({ t: b.t, hong: w('Hips'), nguc: w('Spine2'), kP: v('RightForeArm'), kT: v('LeftForeArm'), tP: v('RightHand'), tT: v('LeftHand'), mui: b.mui.distanceTo(a.mui) / dt, my: b.mui.y, vy: (b.mui.y - a.mui.y) / dt, hy: b.P.Hips.y, hx: b.P.Hips.x, dir: b.mui.clone().sub(a.mui).normalize() });
  }
  const gan = tt.filter((x) => x.t <= cham + 0.12 && x.t >= Math.max(dau, cham - 0.35));
  const dinh = (k) => gan.reduce((m, x) => (x[k] > m[k] ? x : m), gan[0]);
  const ben = dinh('tP').tP >= dinh('tT').tT ? 'P' : 'T';
  const ds = ['hong', 'nguc', 'k' + ben, 't' + ben, 'mui'].map((k) => { const x = dinh(k); return [+(x.t - cham).toFixed(3), +x[k].toFixed(k.length > 3 ? 0 : 1)]; });
  const tre = ds.slice(1).map((d, i) => +(d[0] - ds[i][0]).toFixed(3));
  const xuong = tt.filter((x) => x.t <= cham + 0.05); const mu = xuong.reduce((m, x) => (x.my > m.my ? x : m), xuong[0]);
  const treo = tt.filter((x) => x.t <= cham && x.my > mu.my - 0.08 && x.mui < 1.5).length * dt;
  const len = Math.max(0, ...xuong.filter((x) => x.t <= mu.t).map((x) => x.vy)); const roi = Math.max(0, ...xuong.filter((x) => x.t > mu.t).map((x) => -x.vy));
  let dao = 9; // thời gian ngắn nhất để đầu vũ khí đảo chiều
  for (let i = 0; i < tt.length; i++) if (tt[i].mui > 1.5) for (let j = i + 1; j < Math.min(tt.length, i + 25); j++) if (tt[j].mui > 1.5 && tt[i].dir.angleTo(tt[j].dir) > 2.6) { dao = Math.min(dao, tt[j].t - tt[i].t); break; }
  const sau = tt.filter((x) => x.t > cham && x.t < cham + 0.15); const vCham = tt.filter((x) => x.t > cham - 0.05 && x.t <= cham + 0.02);
  return { ben, dinh: ds, tre, dung: tre.every((x) => x >= -0.001), muiNhanh: ds[4][1], lenMs: +len.toFixed(1), roiMs: +roi.toFixed(1), treo: +treo.toFixed(2), dao: dao === 9 ? null : +dao.toFixed(3),
    muiCham: +Math.max(0, ...vCham.map((x) => x.mui)).toFixed(1), muiSau: +Math.min(99, ...sau.map((x) => x.mui)).toFixed(1), hongThap: Math.min(...tt.map((x) => x.hy)), hongLech: +((Math.max(...tt.map((x) => x.hx)) - Math.min(...tt.map((x) => x.hx))) * 100).toFixed(0) };
}

const KG = { tt_dk: 0.5, ds_kd: 1.5, ds_gi: 2.5, ds_rx: 8, ds_sd: 2, ps_gt: 2, xt_no: 4, xt_cu: 1, tt_cg: 1, ps_nd: 3 };
export function doMon(nv, vk, nu, nhip) {
  const { hero } = nv; nv.stop();
  if (nu !== (hero.gender === 'nu')) hero.setGender(nu ? 'nu' : 'nam');
  if (!BAN_LE[hero.gender]) timBanLe(hero);
  const kg = KG[vk] || 0.3; const ra = { vk, nu };
  const dat = () => { nv.setWep(vk); hero.stop(); Object.assign(hero.st, { run: 0, back: 0, dash: 0, calm: 0, phase: 0, idle: 0, w: 0 }); };
  const o = { boQua: 40, kg };
  const tt = {
    thu: () => chay(hero, 200, (dt) => hero.update(dt, {}), o),
    nghi: () => chay(hero, 340, (dt) => hero.update(dt, { calm: true }), { ...o, boQua: 100 }),
    chay: () => chay(hero, 160, (dt) => hero.update(dt, { run: 1, speed: 5 }), o),
    lui: () => chay(hero, 160, (dt) => hero.update(dt, { run: 1, speed: 3.4, backpedal: true }), o),
    luot: () => chay(hero, 60, (dt) => hero.update(dt, { run: 1, speed: 12, dashing: 1 }), { ...o, boQua: 25 }),
  };
  for (const [k, f] of Object.entries(tt)) { dat(); ra[k] = f(); }
  dat(); for (let i = 0; i < 40; i++) hero.update(1 / 60, {});
  const dung = ra.thu.vet.at(-1).P.Hips.y;
  nv.mode(true, 0); nv.restart();
  const tong = nhip.reduce((s, b) => s + b.until, 0);
  ra.danh = chay(hero, Math.round((tong + 0.6) * 60), (dt) => nv.advance(dt), { kg });
  let t0 = 0; ra.nhip = nhip.map((b) => { const c = chuoi(ra.danh.vet, t0, t0 + b.release, t0 + b.until); c.bamToiCham = +b.release.toFixed(2); c.sauCham = +(b.until - b.release).toFixed(2); c.hongHaCm = +((dung - c.hongThap) * 100).toFixed(0); delete c.hongThap; t0 += b.until; return c; });
  nv.mode(false, 0);
  // chân lúc chạy phải lùi đúng bằng tốc độ đi (5 m/giây)
  const v = ra.chay.vet; const lui = []; const cao = Math.min(...v.map((x) => Math.min(x.P.RightToeBase.y, x.P.LeftToeBase.y)));
  for (let i = 1; i < v.length; i++) for (const S of ['RightToeBase', 'LeftToeBase']) if (v[i].P[S].y < cao + 0.02 && v[i - 1].P[S].y < cao + 0.02) lui.push((v[i - 1].P[S].z - v[i].P[S].z) * 60);
  ra.chanChay = +(lui.reduce((a, b) => a + b, 0) / Math.max(1, lui.length)).toFixed(2);
  for (const k of ['thu', 'nghi', 'chay', 'lui', 'luot', 'danh']) { delete ra[k].vet; delete ra[k].khung; }
  return ra;
}

// Chiêu vũ khí phụ: động tác người thật trộn lên thế thủ
export function doPhu(nv, vk, clip, o) {
  const { hero } = nv; nv.stop(); nv.mode(false, 0); nv.setWep(vk); hero.stop(); Object.assign(hero.st, { run: 0, calm: 0, idle: 0 });
  for (let i = 0; i < 40; i++) hero.update(1 / 60, {});
  hero.playSub(clip, o); const kq = chay(hero, Math.ceil(o.dur * 60) + 6, (dt) => hero.update(dt, {})); delete kq.vet; delete kq.khung; return kq;
}

// Clip gốc của người thật, đo để kiểm tra chính cách đo
export function doClip(nv, ten, nu) {
  const { hero } = nv; nv.stop();
  if (nu !== (hero.gender === 'nu')) hero.setGender(nu ? 'nu' : 'nam');
  nv.setWep('tt_nt'); if (!BAN_LE[hero.gender]) timBanLe(hero);
  const dai = hero.xemClip('?')[ten]; if (!dai) return null;
  const n = Math.min(400, Math.floor(dai * 60));
  const kq = chay(hero, n, (dt, i) => hero.xemClip(ten, i * dt));
  delete kq.vet; delete kq.khung; return { ten, dai, ...kq };
}
