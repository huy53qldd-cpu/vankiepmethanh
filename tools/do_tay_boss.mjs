// Công cụ đo Quy tắc vàng cho Boss Chiến Thần Trống Đồng Ngọc Lũ (tools/do_tay_boss.mjs):
// Đo qua toàn bộ 8 trạng thái (tượng ngủ, thức tỉnh, đứng thủ, bước đi, chém thuận, chém ngược, dậm đất, mưa đồng chảy):
// 1) Khoảng cách tâm lòng bàn tay & điểm kẹp ngón cái - ngón giữa tới trục cán Đại Kiếm Đồng (cm).
// 2) Góc gập cổ tay phải (độ, giữa cẳng tay và bàn tay).
// 3) Biên độ xoay hướng lưỡi kiếm theo bàn tay (độ).
// 4) Kiểm tra va chạm lưỡi kiếm với thân giáp / chân Boss và mặt đất.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import * as THREE from 'three';

const ROOT = path.resolve(import.meta.dirname, '..').replace(/\\/g, '/');

globalThis.self = globalThis;
globalThis.window = globalThis;
globalThis.document = {
  createElementNS: (_ns, tag) => {
    if (tag === 'img') return { addEventListener() {}, removeEventListener() {} };
    return {};
  },
};
globalThis.URL.createObjectURL = () => 'blob:stub';
globalThis.URL.revokeObjectURL = () => {};
THREE.ImageLoader.prototype.load = function (_url, onLoad) {
  const img = { width: 16, height: 16 };
  if (onLoad) setTimeout(() => onLoad(img), 0);
  return img;
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('?url')) {
      const clean = specifier.slice(0, -4);
      const parentPath = context.parentURL ? new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, '$1') : ROOT;
      const abs = path.resolve(path.dirname(parentPath), clean).replace(/\\/g, '/');
      return { url: 'data:text/javascript,export default ' + JSON.stringify(abs) + ';', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

THREE.FileLoader.prototype.load = function (url, onLoad, _onProg, onErr) {
  try {
    const buf = fs.readFileSync(url);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    setTimeout(() => onLoad(this.responseType === 'arraybuffer' ? ab : buf.toString('utf8')), 0);
  } catch (e) {
    if (onErr) setTimeout(() => onErr(e), 0);
  }
};

const { loadBronzeBoss, makeBronzeColossus } = await import('../src/render/bronzeBoss.js');
await loadBronzeBoss();

const boss = makeBronzeColossus(1.3);
const scene = new THREE.Scene();
scene.add(boss.root);

const { bones, swordMesh, gripAnchor } = boss;

function distToSegment(p, a, b) {
  const ab = b.clone().sub(a);
  const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq())));
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

function segSegDist(p1, q1, p2, q2) {
  const u = q1.clone().sub(p1);
  const v = q2.clone().sub(p2);
  const w = p1.clone().sub(p2);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w);
  const D = a * c - b * b;
  let sN, sD = D, tN, tD = D;
  if (D < 1e-8) { sN = 0; sD = 1; tN = e; tD = c; }
  else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) { sN = 0; tN = e; tD = c; }
    else if (sN > sD) { sN = sD; tN = e + b; tD = c; }
  }
  if (tN < 0) {
    tN = 0;
    if (-d < 0) sN = 0;
    else if (-d > a) sN = sD;
    else { sN = -d; sD = a; }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) sN = 0;
    else if (-d + b > a) sN = sD;
    else { sN = -d + b; sD = a; }
  }
  const sc = Math.abs(sN) < 1e-8 ? 0 : sN / sD;
  const tc = Math.abs(tN) < 1e-8 ? 0 : tN / tD;
  return w.addScaledVector(u, sc).addScaledVector(v, -tc).length();
}

const CAPSULES = [
  ['Torso', 'Hips', 'Spine2', 0.34 * 1.586],
  ['RightThigh', 'RightUpLeg', 'RightLeg', 0.23 * 1.586],
  ['RightShin', 'RightLeg', 'RightFoot', 0.18 * 1.586],
  ['LeftThigh', 'LeftUpLeg', 'LeftLeg', 0.23 * 1.586],
  ['LeftShin', 'LeftLeg', 'LeftFoot', 0.18 * 1.586],
];

function sampleFrame(label, stats) {
  boss.root.updateMatrixWorld(true);

  const hiltA = swordMesh.localToWorld(new THREE.Vector3(0, 0, -0.22));
  const hiltB = swordMesh.localToWorld(new THREE.Vector3(0, 0, 0.22));
  const bladeBase = swordMesh.localToWorld(new THREE.Vector3(0, 0, 0.32));
  const bladeTip = swordMesh.localToWorld(new THREE.Vector3(0, 0, 1.62));
  const bladeDir = bladeTip.clone().sub(bladeBase).normalize();

  const palmCenter = gripAnchor.getWorldPosition(new THREE.Vector3());
  const thumb2 = bones.RightHandThumb2.getWorldPosition(new THREE.Vector3());
  const mid2 = bones.RightHandMiddle2.getWorldPosition(new THREE.Vector3());
  const pinchMid = thumb2.clone().add(mid2).multiplyScalar(0.5);

  const dAnchorCm = distToSegment(palmCenter, hiltA, hiltB) * 100;
  const dPinchCm = distToSegment(pinchMid, hiltA, hiltB) * 100;

  const pFore = bones.RightForeArm.getWorldPosition(new THREE.Vector3());
  const pHand = bones.RightHand.getWorldPosition(new THREE.Vector3());
  const pIdx1 = bones.RightHandIndex1.getWorldPosition(new THREE.Vector3());
  const pMid1 = bones.RightHandMiddle1.getWorldPosition(new THREE.Vector3());
  const vFore = pHand.clone().sub(pFore).normalize();
  const vHand = pIdx1.clone().add(pMid1).multiplyScalar(0.5).sub(pHand).normalize();
  const wristDeg = (Math.acos(Math.max(-1, Math.min(1, vFore.dot(vHand)))) * 180) / Math.PI;

  const minY = Math.min(bladeBase.y, bladeTip.y, hiltA.y);
  for (const [cname, ba, bb, rad] of CAPSULES) {
    const pa = bones[ba].getWorldPosition(new THREE.Vector3());
    const pb = bones[bb].getWorldPosition(new THREE.Vector3());
    const d = segSegDist(bladeBase, bladeTip, pa, pb);
    if (d < rad) {
      stats.bodyHits++;
      stats.worstClip = Math.min(stats.worstClip, d - rad);
      stats.clipWhere.add(`${label}:${cname}`);
    }
  }
  if (minY < -0.02) stats.floorHits++;

  stats.frames++;
  stats.maxAnchorCm = Math.max(stats.maxAnchorCm, dAnchorCm);
  stats.maxPinchCm = Math.max(stats.maxPinchCm, dPinchCm);
  stats.maxWristDeg = Math.max(stats.maxWristDeg, wristDeg);
  stats.minSwordY = Math.min(stats.minSwordY, minY);
  stats.dirs.push(bladeDir);
}

const total = {
  frames: 0,
  maxAnchorCm: 0,
  maxPinchCm: 0,
  maxWristDeg: 0,
  minSwordY: Infinity,
  bodyHits: 0,
  floorHits: 0,
  worstClip: 0,
  clipWhere: new Set(),
  dirs: [],
};

const perState = {};
function runScenario(name, steps, fn) {
  const s = {
    frames: 0,
    maxAnchorCm: 0,
    maxPinchCm: 0,
    maxWristDeg: 0,
    minSwordY: Infinity,
    bodyHits: 0,
    floorHits: 0,
    worstClip: 0,
    clipWhere: new Set(),
    dirs: [],
  };
  for (let i = 0; i < steps; i++) {
    fn(i, steps);
    sampleFrame(name, s);
    sampleFrame(name, total);
  }
  let maxAngle = 0;
  for (let i = 0; i < s.dirs.length; i++) {
    for (let j = i + 1; j < s.dirs.length; j += 4) {
      const ang = (Math.acos(Math.max(-1, Math.min(1, s.dirs[i].dot(s.dirs[j])))) * 180) / Math.PI;
      if (ang > maxAngle) maxAngle = ang;
    }
  }
  perState[name] = {
    frames: s.frames,
    palmToHiltCm: Number(s.maxAnchorCm.toFixed(2)),
    pinchToHiltCm: Number(s.maxPinchCm.toFixed(2)),
    maxWristDeg: Number(s.maxWristDeg.toFixed(1)),
    swordArcDeg: Number(maxAngle.toFixed(1)),
    minSwordY: Number(s.minSwordY.toFixed(3)),
    bodyHits: s.bodyHits,
    floorHits: s.floorHits,
  };
}

const dt = 1 / 60;
let walkT = 0;

runScenario('1_tuong_ngu', 60, () => boss.animate(0, 0, 0, 0, { dt, state: 'sleep', stateT: 0 }));
runScenario('2_thuc_tinh', 84, (i) => boss.animate(0, 0, 0, 0, { dt, state: 'wake', stateT: i * dt }));
runScenario('3_dung_thu_alert', 150, (i) => boss.animate(0, 0, 0, 0, { dt, state: 'chase', speed: 0, stateT: i * dt }));
runScenario('4_lao_chay_running', 180, (i) => {
  walkT += dt * 4.1 * 2;
  boss.animate(0, 0, walkT, 1.0, { dt, state: 'chase', speed: 4.1, stateT: i * dt });
});

for (const [idx, label] of [[1, '5a_chem_cheo_1'], [2, '5b_chem_nguoc_2'], [3, '5c_xoay_360_3']]) {
  boss.animate(0, 0, 0, 0, { dt, state: 'chase', speed: 0 });
  runScenario(label, 72, (i) => {
    const t = i * dt;
    const inW = t < 0.8;
    boss.animate(0, 0, walkT, 0, {
      dt,
      state: inW ? 'windup' : 'recover',
      stateT: inW ? t : t - 0.8,
      attackId: 'dong_nhan_chem',
      warningTime: 0.8,
      recoverTime: 0.28,
      swing: idx % 2 ? 1 : -1,
    });
  });
}

boss.animate(0, 0, 0, 0, { dt, state: 'chase', speed: 0 });
runScenario('6_dam_dat_slam', 75, (i) => {
  const t = i * dt;
  const inW = t < 0.82;
  boss.animate(0, 0, walkT, 0, {
    dt,
    state: inW ? 'windup' : 'recover',
    stateT: inW ? t : t - 0.82,
    attackId: 'dong_nhan_dam_dat',
    warningTime: 0.82,
    recoverTime: 0.34,
  });
});

boss.animate(0, 0, 0, 0, { dt, state: 'chase', speed: 0 });
runScenario('7_mua_dong_chay', 60, (i) => {
  const t = i * dt;
  boss.animate(0, 0, walkT, 0, { dt, state: 'cast', stateT: t, attackId: 'dong_nhan_mua_dong', castTime: 0.5 });
});

console.table(perState);
console.log('SUMMARY:', {
  totalFrames: total.frames,
  maxPalmToHiltCm: Number(total.maxAnchorCm.toFixed(3)),
  maxPinchToHiltCm: Number(total.maxPinchCm.toFixed(3)),
  maxWristBendDeg: Number(total.maxWristDeg.toFixed(2)),
  minSwordY: Number(total.minSwordY.toFixed(3)),
  bodyCollisions: total.bodyHits,
  floorCollisions: total.floorHits,
  clips: [...total.clipWhere],
});
