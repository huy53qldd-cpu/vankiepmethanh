import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import bossUrl from '../assets/do-vat/boss_dong_nhan.glb?url';
import swordUrl from '../assets/vu-khi/dai_kiem_dong.glb?url';

// Boss Chiến Thần Trống Đồng Ngọc Lũ (Chặng 2 - việc 3.5):
// - Kích thước cự tượng uy áp: cao 4.65 m (vai và ngực trống đồng cao ~3.75 m, gấp gần đôi nhân vật chính),
//   cầm Đại Kiếm Đồng Đông Sơn dài ~3.08 m.
// - Máy hoạt cảnh mocap trực tiếp (cùng kiến trúc Pose interpolant + aimClear của hero.js):
//   * Đứng thủ: clip Alert (xuống tấn nhà võ, tay trái thu quyền hộ sườn, tuyệt đối không dang tay chữ A).
//   * Truy kích: clip Running chúi người lao mạnh, tay trái đánh nhịp, tay phải kéo đại kiếm sau sườn.
//   * Chém đại kiếm: xoay vòng 3 đòn mocap liên hoàn (Chém chéo thuận, Chém vớt ngược, Xoay người 360 độ quét ngang)
//     với pha lấy đà nén lò xo và pha quất kiếm 0.19s cực nhanh trúng đúng khung sát thương.
//   * Dậm đất chấn địa: clip Skill_01 nhổm cao nén lực rồi sập người dậm sầm xuống mặt đá.
//   * Ngã gục: clip Dead đổ sập thân tượng xuống sàn.

const BOSS_VISUAL_SCALE = 1.44; // kết hợp scale 1.30 trong bosses.json -> Cự Thần sừng sững 5.46 m, Đại Kiếm 3.64 m!
const RUN_REF_SPEED = 4.2;
const RUN_LEAN = 0.18;

// Các lát cắt mocap chiến đấu sắc gọn, dứt khoát
const BOSS_MOVES = {
  chem_1: { clip: 'Triple_Combo_Attack', ready: 0.42, from: 0.56, to: 0.84, end: 0.98, strike: 0.18, pin: 0.70, step: 0.85, rise: 0.75, turn: false },
  chem_2: { clip: 'Triple_Combo_Attack', ready: 1.28, from: 1.38, to: 1.67, end: 1.78, strike: 0.18, pin: 1.50, step: 0.85, rise: 0.75, turn: false },
  chem_3: { clip: 'Skill_03', ready: 0.64, from: 0.76, to: 1.25, end: 1.42, strike: 0.24, pin: 1.10, step: 0.55, rise: 0.16, turn: true },
  dam_dat: { clip: 'Skill_01', ready: 0.08, from: 0.28, to: 0.62, end: 0.92, strike: 0.17, pin: 0.48, step: 0.45, rise: 0.85, turn: false },
  mua_dong: { clip: 'Attack', ready: 0.32, from: 0.52, to: 0.88, end: 1.18, strike: 0.22, pin: 0.70, step: 0.35, rise: 1.0, turn: false, skyward: true },
};
const SLASH_CYCLE = ['chem_1', 'chem_2', 'chem_3'];

const X_AXIS = new THREE.Vector3(1, 0, 0);
const HOLD_SLEEP = new THREE.Vector3(-0.22, -0.68, 0.70).normalize();
const HOLD_GUARD = new THREE.Vector3(0.18, 0.44, 0.88).normalize();
const HOLD_RUN = new THREE.Vector3(-0.38, -0.26, -0.88).normalize();
const HOLD_SKY = new THREE.Vector3(0.06, 0.94, 0.33).normalize();
const RUN_ARM_DIR = new THREE.Vector3(-0.48, -0.72, -0.50).normalize();
const RUN_FORE_DIR = new THREE.Vector3(-0.40, -0.72, -0.56).normalize();

// Giới hạn gập cổ tay vừa phải (<= 38 độ mọi khung) để găng đồng luôn thẳng khỏe theo Quy tắc vàng
const WRIST_MAX = 0.32;
const SLANT_MAX = 0.65;
const BLADE_SPAN = [0.22, 1.62]; // m trong không gian modelRoot (nhân tổng scale ~1.586 -> dài ~3.08 m)
const SOLIDS = [
  ['RightUpLeg', 'RightLeg', 0.24],
  ['RightLeg', 'RightFoot', 0.19],
  ['LeftUpLeg', 'LeftLeg', 0.24],
  ['LeftLeg', 'LeftFoot', 0.19],
  ['Hips', 'Spine2', 0.34],
];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const around = (v) => {
  const a = Math.atan2(-v.x, v.z);
  return a < -2.4 ? a + Math.PI * 2 : a;
};
function swingTo(v, to, k) {
  const az = around(v) + (around(to) - around(v)) * k;
  const e0 = Math.asin(Math.max(-1, Math.min(1, v.y)));
  const el = e0 + (Math.asin(Math.max(-1, Math.min(1, to.y))) - e0) * k;
  return v.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}

class Pose {
  constructor(n) {
    this.q = Array.from({ length: n }, () => new THREE.Quaternion());
    this.p = new THREE.Vector3();
  }
  copy(o) {
    for (let i = 0; i < this.q.length; i++) this.q[i].copy(o.q[i]);
    this.p.copy(o.p);
    return this;
  }
  mix(o, k) {
    for (let i = 0; i < this.q.length; i++) this.q[i].slerp(o.q[i], k);
    this.p.lerp(o.p, k);
    return this;
  }
}

let bossGltf = null;
let swordProto = null;

// Chuẩn hóa Đại Kiếm Đồng Đông Sơn: tâm chuôi ở (0,0,0), thân lưỡi dọc +Z, cạnh sắc ±Y, mặt phẳng ±X (cùng hệ trục với hero.js)
function prepareBossSword(scene) {
  let srcMesh = null;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isMesh && !srcMesh) srcMesh = o;
  });
  if (!srcMesh) return null;

  const geo = srcMesh.geometry.clone().applyMatrix4(srcMesh.matrixWorld);
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const H = max.y - min.y;
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;
  const gripY = min.y + H * 0.17;
  const targetLen = 1.94; // nhân BOSS_VISUAL_SCALE (1.22) * bosses.json scale (1.30) = 3.08 m đại kiếm khổng lồ
  const s = targetLen / H;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const yRaw = pos.getY(i);
    const h = (yRaw - min.y) / H;
    const waist = h > 0.08 && h < 0.24 ? 1 - 0.28 * Math.sin(((h - 0.08) / 0.16) * Math.PI) : 1;
    const x = (pos.getX(i) - cx) * s * waist;
    const y = (yRaw - gripY) * s;
    const z = (pos.getZ(i) - cz) * s * waist;
    // X gốc (bề rộng lưỡi) -> +Y, Y gốc (chiều dài kiếm) -> +Z, Z gốc (bề dày) -> +X (det = +1)
    pos.setXYZ(i, z, x, y);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return { geo, baseMat: srcMesh.material };
}

export async function loadBronzeBoss() {
  if (bossGltf && swordProto) return;
  const loader = new GLTFLoader();
  const [bGltf, sGltf] = await Promise.all([
    bossGltf || loader.loadAsync(bossUrl),
    swordProto ? null : loader.loadAsync(swordUrl),
  ]);
  bossGltf = bGltf;
  if (sGltf) swordProto = prepareBossSword(sGltf.scene);
}

export function bronzeBossReady() {
  return !!(bossGltf && swordProto);
}

function makeBossBronzeMaterial(srcMat, uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    map: srcMat.map || null,
    normalMap: srcMat.normalMap || null,
    color: new THREE.Color(1, 1, 1),
    emissive: new THREE.Color(0x000000),
    roughness: 0.52,
    metalness: 0.38,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStone = uniforms.uStone;
    shader.uniforms.uMolten = uniforms.uMolten;
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBossPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBossPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vBossPos;\nuniform float uStone;\nuniform float uMolten;\nuniform float uTime;',
      )
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          'float bossLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
          'vec3 stoneTint = vec3(bossLuma * 0.44 + 0.015, bossLuma * 0.48 + 0.022, bossLuma * 0.41 + 0.018);',
          'vec3 awakeTint = diffuseColor.rgb * vec3(1.12, 1.04, 0.94);',
          'vec3 hotBronze = diffuseColor.rgb * vec3(0.86, 0.48, 0.34);',
          'vec3 baseMix = mix(awakeTint, stoneTint, clamp(uStone, 0.0, 1.0));',
          'diffuseColor.rgb = mix(baseMix, hotBronze, clamp(uMolten, 0.0, 1.0) * 0.82);',
        ].join('\n'),
      )
      .replace(
        '#include <emissivemap_fragment>',
        [
          '#include <emissivemap_fragment>',
          '{',
          '  vec3 bp = vBossPos * 7.2;',
          '  bp += 0.82 * sin(bp.yzx * 1.8);',
          '  float crack = 1.0 - smoothstep(0.018, 0.085, abs(sin(bp.x + bp.y * 0.65) * cos(bp.z - bp.y * 0.8) + 0.22 * sin(bp.y * 2.2)));',
          '  float deepSeam = 1.0 - smoothstep(0.02, 0.11, bossLuma);',
          '  float dormPulse = pow(0.5 + 0.5 * sin(uTime * 2.2 + vBossPos.y * 1.4), 2.2);',
          '  float sealedGlow = clamp(uStone, 0.0, 1.0) * 0.34 * dormPulse;',
          '  float activeMolten = clamp(uMolten, 0.0, 1.0) * (0.82 + 0.18 * sin(uTime * 5.2 + vBossPos.y * 3.0));',
          '  float awakeSeam = (1.0 - clamp(uStone, 0.0, 1.0)) * 0.22;',
          '  float totalHeat = max(sealedGlow + awakeSeam, activeMolten);',
          '  vec3 magma = mix(vec3(0.76, 0.09, 0.02), vec3(1.0, 0.48, 0.08), crack * 0.65);',
          '  totalEmissiveRadiance += magma * clamp(crack * 0.85 + deepSeam * 0.38, 0.0, 0.94) * totalHeat;',
          '}',
        ].join('\n'),
      );
  };
  return mat;
}

export function makeBronzeColossus(scale = 1) {
  const root = new THREE.Group();
  const totalScale = scale * BOSS_VISUAL_SCALE;
  root.scale.setScalar(totalScale);

  const body = cloneSkeleton(bossGltf.scene);
  root.add(body);

  const uniforms = {
    uStone: { value: 1.0 },
    uMolten: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const bonesList = [];
  const bonesMap = {};
  let bodyMesh = null;
  body.traverse((o) => {
    if (o.isBone) {
      bonesList.push(o);
      bonesMap[o.name.replace(/^mixamorig:?/, '')] = o;
    }
    if (o.isMesh && !bodyMesh) bodyMesh = o;
  });

  const bodyMat = makeBossBronzeMaterial(bodyMesh.material, uniforms);
  bodyMesh.material = bodyMat;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.frustumCulled = false;

  const swordMat = makeBossBronzeMaterial(swordProto.baseMat, uniforms);
  const swordMesh = new THREE.Mesh(swordProto.geo, swordMat);
  swordMesh.castShadow = true;
  swordMesh.frustumCulled = false;
  const swordGroup = new THREE.Group();
  swordGroup.add(swordMesh);

  const bone = (n) => bonesMap[n];
  const hips = bone('Hips');
  const hipBase = hips.position.clone();

  // Biên dịch bảng nội suy trực tiếp cho cả 9 clip mocap (nhanh và chủ động hoàn toàn từng mili-giây như hero.js)
  const clips = {};
  for (const c of bossGltf.animations) {
    const tracks = [];
    for (const t of c.tracks) {
      const [bName, prop] = t.name.split('.');
      const i = bonesList.findIndex((b) => b.name === bName);
      if (i >= 0) tracks.push({ i, move: prop === 'position', at: t.createInterpolant() });
    }
    clips[c.name] = { tracks, duration: c.duration };
  }

  const makePose = () => {
    const p = new Pose(bonesList.length);
    bonesList.forEach((b, i) => p.q[i].copy(b.quaternion));
    p.p.copy(hipBase);
    return p;
  };

  function sample(name, t, out) {
    const cl = clips[name] || clips.Idle;
    for (const k of cl.tracks) {
      const v = k.at.evaluate(t);
      if (k.move) out.p.fromArray(v);
      else out.q[k.i].fromArray(v).normalize();
    }
    return out;
  }
  const loop = (name, t) => {
    const d = (clips[name] || clips.Idle).duration;
    return ((t % d) + d) % d;
  };

  const bind = makePose();
  // Bóp bàn tay phải thành nắm đấm chiến đấu chuẩn của clip Alert rồi gắn cứng Đại Kiếm Đồng qua tâm 6 đốt ngón tay
  const fistPose = sample('Alert', 0, makePose());
  const rightFingers = bonesList.flatMap((b, i) => (/RightHand(Index|Middle|Thumb)/.test(b.name) ? [i] : []));
  for (const i of rightFingers) bonesList[i].quaternion.copy(fistPose.q[i]);
  root.updateMatrixWorld(true);

  const fist = bone('RightHand');
  const chest = bone('Spine2');
  const atWorld = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const knuckles = ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'].map((n) => atWorld(`RightHand${n}`));
  const tipAxis = knuckles[0].clone().sub(knuckles[3]).normalize();
  const alongAxis = knuckles[3].clone().sub(atWorld('RightHand'));
  alongAxis.addScaledVector(tipAxis, -alongAxis.dot(tipAxis)).normalize();
  const palmMid = atWorld('RightHandThumb2').add(atWorld('RightHandMiddle2')).multiplyScalar(0.5);

  swordGroup.position.copy(root.worldToLocal(palmMid));
  swordGroup.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(alongAxis, tipAxis), alongAxis, tipAxis),
  );
  root.add(swordGroup);
  root.updateMatrixWorld(true);
  fist.attach(swordGroup);
  const heldQuat = swordGroup.quaternion.clone();

  const gripAnchor = new THREE.Object3D();
  gripAnchor.name = 'BossGripCenter';
  gripAnchor.position.copy(swordGroup.position);
  fist.add(gripAnchor);

  // Ghi tư thế cánh tay phải kéo đại kiếm ra sau sườn khi lao chạy truy kích
  const [v1, v2, v3] = [0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const runArm = [];
  for (const [from, to, dir] of [
    ['RightArm', 'RightForeArm', RUN_ARM_DIR],
    ['RightForeArm', 'RightHand', RUN_FORE_DIR],
  ]) {
    const b = bone(from);
    const curDir = atWorld(to).sub(atWorld(from)).normalize();
    const targetWorldDir = dir.clone().applyQuaternion(root.getWorldQuaternion(q1)).normalize();
    q.setFromUnitVectors(curDir, targetWorldDir).multiply(b.getWorldQuaternion(q2));
    b.quaternion.copy(b.parent.getWorldQuaternion(q1).invert().multiply(q));
    b.updateMatrixWorld(true);
    runArm.push([bonesList.indexOf(b), b.quaternion.clone()]);
  }
  for (const n of ['RightShoulder', 'RightHand']) runArm.push([bonesList.indexOf(bone(n)), bone(n).quaternion.clone()]);
  bonesList.forEach((b, i) => b.quaternion.copy(bind.q[i]));

  // Hai khe mắt cháy sáng 3D gắn cứng vào hốc mắt mặt nạ đồng trên xương Head
  const eyes = new THREE.Group();
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffe694,
    emissive: 0xffaa18,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  const eyeGeo = new THREE.BoxGeometry(0.054, 0.019, 0.028);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeW = body.localToWorld(new THREE.Vector3(s * 0.071, 2.348, 0.172));
    bone('Head').worldToLocal(eyeW);
    e.position.copy(eyeW);
    e.rotation.z = -s * 0.10;
    eyes.add(e);
  }
  bone('Head').add(eyes);
  eyes.visible = false;

  // Hướng mũi Đại Kiếm Đồng mượt theo tay + tự đẩy tránh mọi va chạm với đùi, thân giáp và mặt sàn (aimClear)
  const solids = SOLIDS.map(([a, b, r]) => ({
    a: bone(a),
    b: bone(b),
    r,
    p: new THREE.Vector3(),
    q: new THREE.Vector3(),
  }));
  const seg = new THREE.Line3();
  const [g0, g1, c1, c2, push] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const savedWrist = new THREE.Quaternion();

  function aimSword(dir) {
    swordGroup.quaternion.copy(heldQuat);
    root.updateMatrixWorld(true);
    v1.set(0, 0, 1).applyQuaternion(swordGroup.getWorldQuaternion(q));
    v2.copy(dir).applyQuaternion(root.getWorldQuaternion(q1)).normalize();
    const angle = v1.angleTo(v2);
    if (angle < 0.01) return;
    v3.crossVectors(v1, v2).normalize();
    const bend = Math.min(angle * 0.42, WRIST_MAX);
    const turnObj = (o, by) => {
      o.getWorldQuaternion(q).premultiply(q1.setFromAxisAngle(v3, by));
      o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(q));
      o.updateMatrixWorld(true);
    };
    turnObj(fist, bend);
    turnObj(swordGroup, Math.min(angle - bend, SLANT_MAX));
  }

  function aimClear(dir) {
    savedWrist.copy(fist.quaternion);
    aimSword(dir);
    for (const s of solids) {
      root.worldToLocal(s.a.getWorldPosition(s.p));
      root.worldToLocal(s.b.getWorldPosition(s.q));
    }
    for (let iter = 0; iter < 8; iter++) {
      root.worldToLocal(swordGroup.localToWorld(g0.set(0, 0, BLADE_SPAN[0])));
      root.worldToLocal(swordGroup.localToWorld(g1.set(0, 0, BLADE_SPAN[1])));
      seg.set(g0, g1);
      let deep = 0;
      let reach = 1;
      for (const s of solids) {
        for (let i = 0; i <= 8; i++) {
          seg.at(i / 8, c1);
          const t = clamp01(v1.subVectors(c1, s.p).dot(v2.subVectors(s.q, s.p)) / Math.max(1e-6, v2.lengthSq()));
          c2.copy(s.p).addScaledVector(v2, t);
          const d = s.r - c1.distanceTo(c2);
          if (d <= deep) continue;
          deep = d;
          reach = BLADE_SPAN[0] + (i / 8) * (BLADE_SPAN[1] - BLADE_SPAN[0]);
          push.subVectors(c1, c2).normalize();
        }
      }
      // Không cho mũi đại kiếm đâm xuống dưới mặt sàn đá (y < 0.08 m)
      if (g1.y < 0.08 && 0.08 - g1.y > deep) {
        deep = 0.08 - g1.y;
        reach = BLADE_SPAN[1];
        push.set(0, 1, 0);
      }
      if (deep < 0.005) return;
      push.x -= 0.75;
      push.addScaledVector(dir, -push.dot(dir)).normalize();
      dir.addScaledVector(push, (deep + 0.012) / Math.max(0.35, reach)).normalize();
      fist.quaternion.copy(savedWrist);
      aimSword(dir);
    }
  }

  const iHips = bonesList.indexOf(hips);
  const iSpine = bonesList.indexOf(bone('Spine'));
  const iHead = bonesList.indexOf(bone('Head'));
  const iRightHand = bonesList.indexOf(fist);
  const base = makePose();
  const alt = makePose();
  const cut = makePose();
  const cur = makePose();
  const snap = makePose();
  const pin = makePose();

  function cutPose(m, t, out) {
    sample(m.clip, m.pin, pin);
    sample(m.clip, t, out);
    out.p.x = hipBase.x + (out.p.x - pin.p.x) * m.step;
    out.p.z = hipBase.z + (out.p.z - pin.p.z) * m.step;
    return out;
  }

  let idleT = 0;
  let runPhase = 0;
  let runBlend = 0;
  let deadT = 0;
  let slashIdx = 0;
  let activeMove = null; // { m, t, windup, recover, finished }
  let prevState = 'sleep';
  const pointDir = HOLD_SLEEP.clone();
  const wantDir = new THREE.Vector3();
  const runSwordDir = new THREE.Vector3();

  function setPhaseLook(mode, nextMode = mode, k = 1) {
    const stoneA = mode === 'stone' ? 1 : 0;
    const stoneB = nextMode === 'stone' ? 1 : 0;
    const moltA = mode === 'hoa' ? 1 : 0;
    const moltB = nextMode === 'hoa' ? 1 : 0;
    uniforms.uStone.value = stoneA + (stoneB - stoneA) * k;
    uniforms.uMolten.value = moltA + (moltB - moltA) * k;
    if (uniforms.uMolten.value > 0.35) {
      eyeMat.color.setHex(0xffb870);
      eyeMat.emissive.setHex(0xff3b08);
      eyeMat.emissiveIntensity = 3.2;
    } else {
      eyeMat.color.setHex(0xffe694);
      eyeMat.emissive.setHex(0xffaa18);
      eyeMat.emissiveIntensity = 2.6;
    }
  }

  function startMove(moveKey, windupSec, recoverSec) {
    snap.copy(cur);
    activeMove = {
      m: BOSS_MOVES[moveKey],
      t: 0,
      windup: Math.max(0.22, windupSec),
      recover: Math.max(0.22, recoverSec),
    };
  }

  // info: { dt, state, stateT, speed, attackId, warningTime, recoverTime, castTime, dead }
  function animate(_arm, _leg, _phase, walkK, info = {}) {
    const dt = Math.min(info.dt ?? 0.016, 0.1);
    const state = info.state || 'chase';
    const speed = info.speed ?? walkK * RUN_REF_SPEED;
    uniforms.uTime.value += dt;

    // 0) Ngã gục thật bằng clip Dead khi Boss bị hạ
    if (info.dead || state === 'dead') {
      deadT += dt * 1.65;
      const dClip = clips.Dead;
      if (dClip) {
        sample('Dead', Math.min(deadT, dClip.duration - 0.02), cur);
        cur.mix(base, 1 - smooth(clamp01(deadT / 0.18)));
        for (const i of rightFingers) cur.q[i].copy(fistPose.q[i]);
        bonesList.forEach((b, i) => b.quaternion.copy(cur.q[i]));
        hips.position.copy(cur.p);
      }
      swordGroup.quaternion.copy(heldQuat);
      return;
    }
    deadT = 0;

    // 1) Trạng thái bị phong ấn trước khi giao tranh: Cự Thần gồng thở nặng nề trong xiềng xích, ngực trống đồng phập phồng sát khí,
    // thỉnh thoảng gồng giật vai gườm xuống cổng (không còn đứng đơ xám xịt như tượng chết!)
    if (state === 'sleep') {
      prevState = 'sleep';
      activeMove = null;
      idleT += dt * 0.62;
      sample('Alert', loop('Alert', idleT), cur);
      cur.p.x = hipBase.x;
      cur.p.z = hipBase.z;
      const strain = Math.pow(Math.max(0, Math.sin(uniforms.uTime.value * 1.45)), 6.0);
      if (iSpine >= 0) cur.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, 0.08 + strain * 0.11));
      if (iHead >= 0) cur.q[iHead].multiply(q.setFromAxisAngle(X_AXIS, -0.05 - strain * 0.09));
      for (const i of rightFingers) cur.q[i].copy(fistPose.q[i]);
      cur.q[iRightHand].slerp(bind.q[iRightHand], 0.78);
      bonesList.forEach((b, i) => b.quaternion.copy(cur.q[i]));
      hips.position.copy(cur.p);
      wantDir.copy(HOLD_SLEEP);
      wantDir.y += strain * 0.14;
      wantDir.normalize();
      swingTo(pointDir, wantDir, dt > 0 ? 1 - Math.exp(-dt * 10) : 1);
      aimClear(wantDir.copy(pointDir));
      return;
    }

    // 2) Kích hoạt clip mocap ra chiêu ngay khi Boss bước vào trạng thái lấy đà / niệm chiêu / gầm thức tỉnh
    if (state !== prevState) {
      if (state === 'windup') {
        if (info.attackId === 'dong_nhan_dam_dat') {
          startMove('dam_dat', (info.warningTime || 0.82) - 0.10, info.recoverTime || 0.34);
        } else {
          const key = SLASH_CYCLE[slashIdx % SLASH_CYCLE.length];
          slashIdx++;
          startMove(key, (info.warningTime || 0.80) - 0.11, info.recoverTime || 0.28);
        }
      } else if (state === 'cast' || state === 'shift' || state === 'wake') {
        const dur = state === 'wake' ? 1.15 : state === 'shift' ? 1.15 : info.castTime || 0.50;
        startMove('mua_dong', dur * 0.45, dur * 0.55);
      }
      prevState = state;
    }

    // 3) Nền thế thủ Alert sống động + chuyển mượt sang lao chạy Running chúi người dữ dội khi truy kích
    idleT += dt * 1.25;
    const wantRun = state === 'chase' && speed > 0.25 ? Math.min(1, speed / (RUN_REF_SPEED * 0.72)) : 0;
    runBlend += (wantRun - runBlend) * (1 - Math.exp(-dt * 14));
    runPhase += (dt * Math.max(speed, 0.5)) / RUN_REF_SPEED;

    sample('Alert', loop('Alert', idleT), base);
    base.p.x = hipBase.x;
    base.p.z = hipBase.z;

    const rK = smooth(clamp01(runBlend));
    if (rK > 0.01 && clips.Running) {
      sample('Running', loop('Running', runPhase * clips.Running.duration), alt);
      alt.p.x = hipBase.x;
      alt.p.z = hipBase.z;
      for (const [bi, aq] of runArm) alt.q[bi].copy(aq);
      alt.q[iHips].multiply(q.setFromAxisAngle(X_AXIS, RUN_LEAN * 0.42));
      alt.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, RUN_LEAN * 0.82));
      alt.q[iHead].multiply(q.setFromAxisAngle(X_AXIS, -RUN_LEAN * 0.75));
      base.mix(alt, rK);
    }
    cur.copy(base);

    // 4) Trộn lát cắt mocap ra chiêu: nén lực lấy đà -> QUẤT ĐÒN TỐC ĐỘ CAO (mũ 2.35) -> thu thế gọn gàng
    let actionW = 0;
    let curMoveDef = null;
    if (activeMove) {
      const am = activeMove;
      const m = am.m;
      curMoveDef = m;
      const t = (am.t += dt);
      const hitEnd = am.windup + m.strike;
      const totalEnd = hitEnd + am.recover;
      let clipT;
      if (t < am.windup) {
        // Nén người lấy đà dứt khoát
        const u = Math.pow(t / am.windup, 0.82);
        clipT = m.ready + (m.from - m.ready) * u;
      } else if (t < hitEnd) {
        // Pha bùng nổ quất đại kiếm / dậm chân cực gắt!
        const u = (t - am.windup) / m.strike;
        clipT = m.from + (m.to - m.from) * (1 - Math.pow(1 - u, 2.35));
      } else {
        const u = smooth(clamp01((t - hitEnd) / am.recover));
        clipT = m.to + (m.end - m.to) * u;
      }
      cutPose(m, clipT, cut);

      if (t < am.windup) {
        actionW = smooth(clamp01(t / Math.min(0.24, am.windup * 0.6)));
        cur.copy(snap).mix(cut, actionW);
      } else if (t < totalEnd) {
        const backK = t > hitEnd ? smooth(clamp01((t - hitEnd) / am.recover)) * 0.45 : 0;
        actionW = 1 - backK;
        cur.mix(cut, actionW);
      } else {
        activeMove = null;
      }
    }

    for (const i of rightFingers) cur.q[i].copy(fistPose.q[i]);
    // Nắn cổ tay phải thẳng trục với cẳng tay trước khi aimClear để clip gốc không bẻ gập cổ tay quá 40 độ
    cur.q[iRightHand].slerp(bind.q[iRightHand], 0.78);
    bonesList.forEach((b, i) => b.quaternion.copy(cur.q[i]));
    hips.position.copy(cur.p);

    // 5) Điều hướng lưỡi Đại Kiếm Đồng theo nhịp bước chạy / thế thủ / đường chém của bàn tay rồi lọc qua aimClear
    const stride = rK > 0.02 && clips.Running ? Math.sin(runPhase * Math.PI * 2) * rK * (1 - actionW) : 0;
    runSwordDir.copy(HOLD_RUN);
    runSwordDir.y += stride * 0.11;
    runSwordDir.x += stride * 0.07;
    runSwordDir.normalize();

    swingTo(wantDir.copy(HOLD_GUARD), runSwordDir, rK);
    swingTo(pointDir, wantDir, 1 - Math.exp(-dt * 16));
    v1.copy(pointDir);

    if (curMoveDef && actionW > 0.01) {
      if (curMoveDef.skyward) {
        v1.lerp(HOLD_SKY, actionW).normalize();
      } else {
        root.updateMatrixWorld(true);
        root.worldToLocal(swordGroup.getWorldPosition(v2)).sub(root.worldToLocal(chest.getWorldPosition(v3)));
        v2.y *= curMoveDef.rise;
        if (v2.lengthSq() > 1e-5) {
          v1.lerp(v2.normalize(), actionW).normalize();
          if (actionW > 0.85) pointDir.copy(v1);
        }
      }
    }
    aimClear(wantDir.copy(v1));
  }

  setPhaseLook('stone');
  animate(0, 0, 0, 0, { state: 'sleep', dt: 0 });

  return {
    root,
    modelRoot: body,
    bones: bonesMap,
    swordMesh,
    swordGroup,
    gripAnchor,
    animate,
    setPhaseLook,
    eyes,
    flashMats: [bodyMat, swordMat],
    height: 2.92 * totalScale,
  };
}
