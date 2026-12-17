import * as THREE from 'three';
import { bodyIk } from '../bodyIk.js';

// Ba vũ khí nghề chuyên biệt (không còn mượn hình cung gỗ hay mảnh ngọc):
// 1. ps_ql — Quạt Lông Chim Lạc (Pháp sư): Quạt 9 lông vũ Chim Lạc cán đồng Đông Sơn cầm tay phải, múa quạt Mocap Mixamo.
// 2. xt_no — Nỏ Liên Châu Đông Sơn / Thần Nỏ Cổ Loa (Xạ tiễn): Báng gỗ lim, hộp tên liên châu, cánh nỏ đồng 2 bên, ngắm bắn Mocap Rifle/Crossbow.
// 3. xt_pc — Chùm Phi Châm Bạc Lạc Việt (Xạ tiễn): 3 mũi ngân châm kẹp giữa các ngón tay phải, vung ném Mocap Throw Object & Magic Flick.

const FIST = { fingers: [1.02, 1.25, 0.88], thumb: 0.48, back: -0.012 };
const PINCH = { fingers: [0.55, 0.72, 0.45], thumb: 0.62, back: -0.008 };
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const BEND_MAX = 0.73;
const HOLD_AFTER = 0.13;
const BACK_BLEND = 0.22;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

// 1. Dựng mô hình 3D Quạt Lông Chim Lạc (gốc nắm tay tại (0,0,0), trục cán dọc +Y, mặt quạt mở trong mặt phẳng Y-Z)
export function buildFeatherFanModel() {
  const group = new THREE.Group();
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd8a243,
    emissive: 0x3b2608,
    metalness: 0.52,
    roughness: 0.36,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x352216,
    emissive: 0x120a05,
    roughness: 0.65,
  });
  const vaneMat = new THREE.MeshStandardMaterial({
    color: 0xe9dfd0,
    emissive: 0x2c251c,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const glowTipMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9a,
    emissive: 0xd9a441,
    emissiveIntensity: 0.85,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  // Chuôi quạt đồng Đông Sơn dọc trục +Y qua đúng tâm lòng bàn tay (0,0,0)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.22, 10), darkWoodMat);
  handle.position.y = 0.01;
  handle.castShadow = true;
  group.add(handle);

  const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 8, 16), bronzeMat);
  pommel.position.y = -0.105;
  pommel.rotation.y = Math.PI * 0.5;
  group.add(pommel);

  // Đinh tán mặt trời Đông Sơn tại khớp xòe quạt (y = 0.12), xoay mặt quạt mở rộng theo mặt phẳng lòng bàn tay (X-Y) như quạt lông thật
  const pivotY = 0.12;
  const fanHead = new THREE.Group();
  fanHead.rotation.y = Math.PI * 0.46;
  group.add(fanHead);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 14), bronzeMat);
  hub.rotation.z = Math.PI * 0.5;
  hub.position.y = pivotY;
  fanHead.add(hub);

  // 9 nan quạt đồng + 9 lông vũ Chim Lạc xòe cung 116 độ
  const count = 9;
  const spanRad = THREE.MathUtils.degToRad(116);
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1) - 0.5;
    const ang = u * spanRad;
    const len = 0.44 - Math.abs(u) * 0.075;
    const featherGroup = new THREE.Group();
    featherGroup.position.set(u * 0.008, pivotY, 0);
    featherGroup.rotation.x = ang;

    // Sống nan đồng
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.005, len * 0.88, 6), bronzeMat);
    rib.position.y = len * 0.44;
    featherGroup.add(rib);

    // Phiến lông trong (trắng ngà viền tro)
    const vaneGeo = new THREE.ConeGeometry(0.042, len * 0.68, 4);
    vaneGeo.scale(0.16, 1, 1);
    const vane = new THREE.Mesh(vaneGeo, vaneMat);
    vane.position.y = len * 0.5;
    vane.castShadow = true;
    featherGroup.add(vane);

    // Chóp mắt lông Chim Lạc phát quang Ngũ Hành
    const tipGeo = new THREE.ConeGeometry(0.034, len * 0.34, 4);
    tipGeo.scale(0.15, 1, 0.95);
    const tip = new THREE.Mesh(tipGeo, glowTipMat);
    tip.position.y = len * 0.86;
    featherGroup.add(tip);

    fanHead.add(featherGroup);
  }

  return { group, glowMat: glowTipMat };
}

// 2. Dựng mô hình 3D Nỏ Liên Châu Đông Sơn (gốc (0,0,0) tại tay cầm cò nỏ dọc +Y, thân nỏ chĩa về +Z)
export function buildCrossbowModel() {
  const group = new THREE.Group();
  const ironwood = new THREE.MeshStandardMaterial({
    color: 0x3b2314,
    emissive: 0x140a04,
    roughness: 0.62,
    metalness: 0.12,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0xd8a03e,
    emissive: 0x3d2808,
    metalness: 0.58,
    roughness: 0.34,
  });
  const hemp = new THREE.MeshStandardMaterial({
    color: 0xe6dac0,
    emissive: 0x5c5240,
    roughness: 0.9,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xd9a441,
    emissiveIntensity: 0.95,
    roughness: 0.28,
  });

  // Tay cầm cò nỏ sau (RightHand nắm tại (0,0,0), trục dọc +Y để khớp chuẩn lòng bàn tay <= 1.1 cm!)
  const rearGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.18, 10), ironwood);
  rearGrip.position.set(0, 0, 0);
  rearGrip.castShadow = true;
  group.add(rearGrip);

  // Lẫy đồng Cổ Loa
  const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 12, Math.PI), bronze);
  triggerGuard.rotation.y = Math.PI * 0.5;
  triggerGuard.position.set(0, 0.03, 0.035);
  group.add(triggerGuard);

  // Thân báng nỏ gỗ lim chạy từ báng tỳ vai (-0.16) ra đầu cánh nỏ (+0.52)
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.68), ironwood);
  stock.position.set(0, 0.095, 0.18);
  stock.castShadow = true;
  group.add(stock);

  // Báng tỳ vai bọc đồng phía sau
  const butt = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.08), bronze);
  butt.position.set(0, 0.075, -0.16);
  group.add(butt);

  // Tay nắm đỡ trước (LeftHand nắm tại foreGripSpot = (0, 0.03, 0.27))
  const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.13, 10), ironwood);
  foreGrip.position.set(0, 0.032, 0.27);
  foreGrip.rotation.x = 0.22;
  group.add(foreGrip);

  // Hộp tên Liên Châu bằng gỗ lim nẹp đồng đặt trên rãnh nỏ
  const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.085, 0.27), ironwood);
  magBox.position.set(0, 0.165, 0.19);
  magBox.castShadow = true;
  group.add(magBox);

  for (const zBand of [0.08, 0.19, 0.3]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.091, 0.018), bronze);
    band.position.set(0, 0.165, zBand);
    group.add(band);
  }

  // Đầu nỏ khắc đồng + Hai cánh nỏ đồng uốn cong ngang sang hai bên (sải rộng 0.66m)
  const prodMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.064, 0.065), bronze);
  prodMount.position.set(0, 0.098, 0.49);
  group.add(prodMount);

  const limbs = new THREE.Group();
  limbs.position.set(0, 0.1, 0.5);
  for (const sx of [-1, 1]) {
    const innerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.034), bronze);
    innerLimb.position.set(sx * 0.1, 0, -0.025);
    innerLimb.rotation.y = sx * -0.28;
    innerLimb.castShadow = true;
    limbs.add(innerLimb);

    const outerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.026), bronze);
    outerLimb.position.set(sx * 0.255, 0, -0.088);
    outerLimb.rotation.y = sx * -0.56;
    outerLimb.castShadow = true;
    limbs.add(outerLimb);
  }
  group.add(limbs);

  // Dây nỏ co giãn thật + Mũi tên đồng phát sáng Ngũ Hành nằm trên rãnh
  const strandGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 1, 5);
  const strL = new THREE.Mesh(strandGeo, hemp);
  const strR = new THREE.Mesh(strandGeo, hemp);
  group.add(strL, strR);

  const boltGroup = new THREE.Group();
  boltGroup.position.set(0, 0.132, 0.36);
  const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 6).rotateX(Math.PI * 0.5), bronze);
  const boltHead = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.075, 4).rotateX(Math.PI * 0.5), glowMat);
  boltHead.position.z = 0.21;
  boltGroup.add(boltShaft, boltHead);
  group.add(boltGroup);

  const tipL = new THREE.Vector3(0.325, 0.1, 0.365);
  const tipR = new THREE.Vector3(-0.325, 0.1, 0.365);
  function updateString(drawZ, ring = 0) {
    limbs.scale.set(1 - Math.abs(drawZ) * 0.08, 1, 1 + drawZ * 0.25);
    const nock = new THREE.Vector3(0, 0.105, 0.35 - drawZ + ring * 0.04);
    for (const [mesh, tip] of [
      [strL, tipL],
      [strR, tipR],
    ]) {
      const tScaled = new THREE.Vector3(tip.x * limbs.scale.x, tip.y, 0.5 + (tip.z - 0.5) * limbs.scale.z);
      const seg = tScaled.clone().sub(nock);
      mesh.scale.y = seg.length();
      mesh.position.copy(nock).addScaledVector(seg, 0.5);
      mesh.quaternion.setFromUnitVectors(Y, seg.normalize());
    }
    boltGroup.position.z = 0.34 - drawZ * 0.65;
  }
  updateString(0.16, 0);

  return { group, glowMat, boltGroup, updateString };
}

// 3. Dựng mô hình 3D Chùm Phi Châm Bạc (3 mũi ngân châm xòe quạt qua tâm lòng bàn tay phải (0,0,0))
export function buildSilverNeedlesModel() {
  const group = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xeef4ff,
    emissive: 0x354052,
    metalness: 0.72,
    roughness: 0.22,
  });
  const bronzeRingMat = new THREE.MeshStandardMaterial({
    color: 0xd8a243,
    emissive: 0x3b2608,
    metalness: 0.55,
    roughness: 0.34,
  });
  const glowTipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xd9a441,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const tasselMat = new THREE.MeshStandardMaterial({
    color: 0xb82920,
    emissive: 0x3a0906,
    roughness: 0.75,
  });

  // 3 mũi ngân châm xòe -14, 0, +14 độ; thân châm chính chạy dọc trục +Y của nắm tay phải
  for (const deg of [-14, 0, 14]) {
    const needle = new THREE.Group();
    needle.rotation.x = THREE.MathUtils.degToRad(deg);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0065, 0.2, 6), silverMat);
    body.position.y = 0.04;
    body.castShadow = true;
    needle.add(body);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.045, 8), bronzeRingMat);
    ring.position.y = -0.01;
    needle.add(ring);

    const point = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.085, 5), glowTipMat);
    point.position.y = 0.18;
    needle.add(point);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.055, 5).rotateX(Math.PI), tasselMat);
    tassel.position.y = -0.085;
    needle.add(tassel);

    group.add(needle);
  }

  return { group, glowMat: glowTipMat };
}

const MOCAP_CONFIG = {
  ps_ql: {
    beats: {
      nhip_1: { clip: 'mx_mage_1h1', ready: 0.1, from: 0.3, to: 0.78, end: 1.36, pin: 0.54, step: 0.18 },
      nhip_2: { clip: 'mx_mage_1h2', ready: 0.08, from: 0.34, to: 0.78, end: 1.34, pin: 0.56, step: 0.18 },
      nhip_3: { clip: 'mx_mage_2h_beam', ready: 0.16, from: 0.42, to: 1.04, end: 1.54, pin: 0.85, step: 0.16 },
    },
  },
  xt_no: {
    idleClip: 'mx_xbow_idle',
    idleWeight: 0.82,
    beats: {
      nhip_1: { clip: 'mx_xbow_fire', recoil: 1.0 },
      nhip_2: { clip: 'mx_xbow_fire', recoil: 1.0 },
      nhip_3: { clip: 'mx_xbow_fire', recoil: 1.45 },
    },
  },
  xt_pc: {
    beats: {
      // Throw_Object đã cắt đúng khúc đứng vung tay ném phi châm (bỏ hoàn toàn khúc cúi nhặt đồ)
      nhip_1: { clip: 'mx_throw', ready: 0.1, from: 0.34, to: 0.68, end: 1.08, pin: 0.5, step: 0.18 },
      nhip_2: { clip: 'mx_mage_1h2', ready: 0.08, from: 0.34, to: 0.76, end: 1.28, pin: 0.56, step: 0.16 },
      nhip_3: { clip: 'mx_mage_1h1', ready: 0.1, from: 0.3, to: 0.78, end: 1.32, pin: 0.54, step: 0.18 },
    },
  },
};

function make(id, { root, bone, isFemale = false, mocap }) {
  const cfg = MOCAP_CONFIG[id];
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);
  const { here, turn, reach } = bodyIk(root);

  const built =
    id === 'ps_ql' ? buildFeatherFanModel() : id === 'xt_no' ? buildCrossbowModel() : buildSilverNeedlesModel();
  const prop = built.group;
  prop.name = `vk_${id}`;
  root.add(prop);
  root.updateMatrixWorld(true);

  function makeHand(sideName, sign, curlSpec) {
    const hand = bone(`${sideName}Hand`);
    const get = (n) => here(bone(`${sideName}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const saved = [];
    const fold = (n, axis, angle) => {
      const b = bone(`${sideName}Hand${n}`);
      turn(b, q.setFromAxisAngle(axis, angle));
      saved.push([b, b.quaternion.clone()]);
    };
    for (const f of ['Index', 'Middle']) curlSpec.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -curlSpec.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) hold.add(get(n));
    const frame = face(up, out, new THREE.Quaternion());
    hold.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += curlSpec.back || 0;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(sideName + n)),
      fore: bone(`${sideName}ForeArm`),
      mid1: bone(`${sideName}HandMiddle1`),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
    };
  }

  const right = makeHand('Right', 1, id === 'xt_pc' ? PINCH : FIST);
  const left = makeHand('Left', -1, FIST);
  const head = bone('Head');
  const aheadHead = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(head.getWorldQuaternion(new THREE.Quaternion()));

  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function poseHand(h, atQ, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(atQ).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.fore.getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    h.fore.getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.5 * w));
    h.fore.quaternion.copy(h.fore.parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.fore.updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.fore.getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3();
  function gripTo(h, atPos, upAxis, fwdHint, poleHint, w) {
    if (w < 0.01) return;
    v3.copy(fwdHint).addScaledVector(upAxis, -fwdHint.dot(upAxis));
    if (v3.lengthSq() < 1e-4) v3.set(0, 0, 1);
    v3.normalize();
    side0.copy(v3);
    face(upAxis, v3, wantQ);
    reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(poleHint).normalize(), w);
    for (let i = 0; i < 3; i++) {
      here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
      v4.copy(fa).addScaledVector(upAxis, -fa.dot(upAxis));
      v3.copy(v4.lengthSq() > 0.04 ? v4.normalize() : side0).addScaledVector(fa, 1.15).normalize();
      const bent = v3.angleTo(fa);
      if (bent > BEND_MAX) v3.lerp(fa, 1 - BEND_MAX / bent).normalize();
      v4.copy(upAxis).addScaledVector(v3, -v3.dot(upAxis)).normalize();
      face(v4, v3, wantQ);
      reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(poleHint).normalize(), w);
    }
    poseHand(h, wantQ, w);
  }

  const idlePose = mocap ? mocap.makePose() : null;
  const atkPose = mocap ? mocap.makePose() : null;
  const snapPose = mocap ? mocap.makePose() : null;
  let lastMove = null;
  let lastT = 999;
  let curIdleW = 0;
  let curAtkW = 0;

  function applyBodyMocap(cur, base, s) {
    if (!mocap) return;
    const fwdRun = s.backpedal ? 0 : s.run;

    if (id === 'xt_no') {
      // Nỏ Liên Châu: Tư thế giương nỏ ngang vai chuẩn Rifle Aiming Idle + giật nẩy Firing Rifle khi bắn loạt tên
      if (mocap.clips.mx_xbow_idle) {
        const tIdle = mocap.loop('mx_xbow_idle', s.idleT * 0.8);
        mocap.samplePinned('mx_xbow_idle', tIdle, 0, 0, idlePose);
        const beat = s.move ? cfg.beats[s.move] : null;
        const release = s.release > 0 ? s.release : 0.22;
        const busy = beat && s.t < Math.max(release + 0.22, s.until || 0);
        if (busy && s.t >= release && mocap.clips.mx_xbow_fire) {
          const fireT = Math.min(mocap.clips.mx_xbow_fire.duration - 1e-4, (s.t - release) * 1.1);
          mocap.samplePinned('mx_xbow_fire', fireT, 0, 0, atkPose);
          idlePose.mix(atkPose, Math.min(1, 0.85 * (beat.recoil || 1)));
        }
        // Khi đang chạy bắn hoặc lùi chiến thuật: giữ hoàn toàn chân chạy mượt, thân trên kẹp nỏ ngắm bắn!
        const legKeep = busy ? s.run : s.backpedal ? 0.88 : fwdRun;
        mocap.keepLegs(idlePose, base, legKeep, false);
        const w = busy ? 0.94 : (1 - fwdRun * 0.55) * cfg.idleWeight;
        curIdleW = w;
        curAtkW = busy ? 0.94 : 0;
        if (w > 0.01) cur.mix(idlePose, w);
      }
      return;
    }

    // Quạt Lông (ps_ql) và Phi Châm (xt_pc)
    const beat = s.move ? cfg.beats[s.move] : null;
    if (!beat || !mocap.clips[beat.clip]) {
      curAtkW = 0;
      lastMove = null;
      return;
    }

    if (s.move !== lastMove || s.t < lastT) {
      snapPose.copy(cur);
    }
    lastMove = s.move;
    lastT = s.t;

    const release = s.release > 0 ? s.release : 0.18;
    const windup = Math.min(release * 0.36, 0.065);
    const strikeDur = Math.max(0.075, release - windup);
    const restEnd = Math.max(release + HOLD_AFTER, s.until || release + 0.18);

    let clipT;
    if (s.t < windup) {
      clipT = beat.ready + (beat.from - beat.ready) * smooth(clamp01(s.t / windup));
    } else if (s.t < release) {
      const u = clamp01((s.t - windup) / strikeDur);
      clipT = beat.from + (beat.to - beat.from) * (1 - (1 - u) ** (isFemale ? 1.85 : 1.65));
    } else {
      const u = smooth(clamp01((s.t - release) / Math.max(0.12, restEnd - release)));
      clipT = beat.to + (beat.end - beat.to) * u;
    }

    mocap.samplePinned(beat.clip, clipT, beat.pin, beat.step, atkPose);
    mocap.keepLegs(atkPose, base, s.run, false);

    if (s.t < windup) {
      const k = smooth(clamp01(s.t / windup));
      cur.copy(snapPose);
      cur.mix(atkPose, k);
      curAtkW = k;
    } else {
      const w = 1 - smooth(clamp01((s.t - restEnd) / BACK_BLEND));
      cur.mix(atkPose, w);
      curAtkW = w;
    }
  }

  const frameNow = new THREE.Quaternion();
  const xbowGripPos = new THREE.Vector3();
  const xbowForePos = new THREE.Vector3();
  const xbowUp = new THREE.Vector3();
  const xbowFwd = new THREE.Vector3();
  const xbowPoleR = new THREE.Vector3(-0.55, -0.45, -0.7);
  const xbowPoleL = new THREE.Vector3(0.55, -0.5, -0.65);
  const [wElbow, wWrist, wMid, wFa, wHandDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [wFixQ, savedWorldHandQ, invRootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  const muzzleLocal = new THREE.Vector3(0, 1.2, 0.6);
  let kick = 0;

  function unbendRecenter(h, recenterAt, poleVec) {
    if (!h.mid1) return;
    h.fore.updateMatrixWorld(true);
    h.hand.updateMatrixWorld(true);
    h.mid1.updateMatrixWorld(true);
    wFa.copy(h.hand.getWorldPosition(wWrist)).sub(h.fore.getWorldPosition(wElbow)).normalize();
    wHandDir.copy(h.mid1.getWorldPosition(wMid)).sub(wWrist).normalize();
    const bent = wHandDir.angleTo(wFa);
    const maxRad = 0.725;
    if (bent <= maxRad) return;
    wFixQ.setFromUnitVectors(wHandDir, wFa);
    q1.identity().slerp(wFixQ, 1 - maxRad / bent);
    savedWorldHandQ.copy(h.hand.getWorldQuaternion(q2)).premultiply(q1);
    for (let pass = 0; pass < 3; pass++) {
      invRootQ.copy(root.getWorldQuaternion(q)).invert();
      q2.copy(invRootQ).multiply(savedWorldHandQ).multiply(h.frame);
      goal.copy(recenterAt).sub(v2.copy(h.hold).applyQuaternion(q2));
      reach(h.arm, goal, pole.copy(poleVec).normalize(), 1);
      h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
      h.hand.updateMatrixWorld(true);
      wFa.copy(h.hand.getWorldPosition(wWrist)).sub(h.fore.getWorldPosition(wElbow)).normalize();
      wHandDir.copy(h.mid1.getWorldPosition(wMid)).sub(wWrist).normalize();
      const b2 = wHandDir.angleTo(wFa);
      if (b2 <= 0.74) break;
      wFixQ.setFromUnitVectors(wHandDir, wFa);
      q1.identity().slerp(wFixQ, 1 - 0.735 / b2);
      savedWorldHandQ.premultiply(q1);
      h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
      h.hand.updateMatrixWorld(true);
    }
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const glowHex = s.glow || '#d9a441';
    built.glowMat.emissive.set(glowHex);

    if (id === 'xt_no') {
      right.close();
      left.close();
      if (s.dead) {
        root.getWorldQuaternion(q1).invert();
        frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
        prop.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
        prop.quaternion.copy(frameNow);
        if (prop.position.y < 0.08) prop.position.y = 0.08;
        return;
      }

      const release = s.release > 0 ? s.release : 0.22;
      const beat = s.move ? cfg.beats[s.move] : null;
      const busy = beat && s.t < Math.max(release + 0.22, s.until || 0);
      const flying = beat && s.t >= release;
      if (flying && s.t - dt < release) kick = beat.recoil || 1;
      kick += (0 - kick) * (1 - Math.exp(-dt * 12));

      const fwdRun = s.backpedal ? 0 : s.run;
      const aimW = busy ? 1 : 1 - fwdRun * 0.65;

      // Giữ đầu nhìn thẳng mục tiêu khi giương nỏ ngắm bắn
      q.copy(head.parent.getWorldQuaternion(q2)).invert().multiply(root.getWorldQuaternion(q1)).multiply(aheadHead);
      head.quaternion.slerp(q, aimW * 0.85);

      // Đặt báng cò nỏ ngang ngực-vai phải, nòng nỏ hướng thẳng về mục tiêu (+Z) kèm độ giật kick khi nhả cò
      const runBob = fwdRun > 0.05 ? Math.sin((s.t || 0) * 10) * 0.015 * fwdRun : 0;
      xbowGripPos.set(
        isFemale ? -0.14 : -0.17,
        (isFemale ? 1.15 : 1.19) - 0.1 * fwdRun * (1 - (busy ? 1 : 0)) + runBob,
        0.24 - kick * 0.065,
      );
      const pitchUp = kick * 0.09 - fwdRun * (busy ? 0 : 0.16);
      const yawCarry = fwdRun * (busy ? 0 : 0.32);
      const xbowQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitchUp, yawCarry, 0, 'YXZ'));

      xbowUp.set(0, 1, 0).applyQuaternion(xbowQ);
      xbowFwd.set(0, 0, 1).applyQuaternion(xbowQ);

      // Khóa tay phải vào tay cầm cò nỏ (0,0,0) và khóa cổ tay <= 42 độ kèm recenter
      gripTo(right, xbowGripPos, xbowUp, xbowFwd, xbowPoleR, 1);
      unbendRecenter(right, xbowGripPos, xbowPoleR);

      // Đặt thân nỏ bám khít tâm lòng bàn tay phải (0.0 cm trôi cán!)
      root.getWorldQuaternion(q1).invert();
      frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
      prop.position.copy(here(right.hand, v3)).add(v4.copy(right.hold).applyQuaternion(frameNow));
      prop.quaternion.copy(xbowQ);

      // Khóa tay trái đỡ dưới thân nỏ phía trước (foreGrip tại (0, 0.032, 0.27) trong khung nỏ) bằng vector riêng xbowUp/xbowFwd không bị ghi đè!
      xbowForePos.set(0, 0.032, 0.27).applyQuaternion(prop.quaternion).add(prop.position);
      gripTo(left, xbowForePos, xbowUp, xbowFwd, xbowPoleL, 1);
      unbendRecenter(left, xbowForePos, xbowPoleL);

      // Co giãn dây nỏ & hiện mũi tên đồng
      const after = flying ? s.t - release : 0;
      const drawAmt = busy && !flying ? 0.16 * clamp01(s.t / Math.max(0.06, release * 0.75)) : !busy ? 0.14 : 0;
      const ring = flying ? Math.exp(-after * 16) * Math.cos(after * 90) : 0;
      built.updateString(drawAmt, ring);
      built.boltGroup.visible = !flying || after > 0.18;

      muzzleLocal.set(0, 0.13, 0.58).applyQuaternion(prop.quaternion).add(prop.position);
      return;
    }

    // Quạt Lông Chim Lạc (ps_ql) & Chùm Phi Châm Bạc (xt_pc): gắn trực tiếp vào lòng bàn tay phải Mocap
    right.close();
    if (!s.dead && mocap) {
      mocap.clampWrist(right.fore, right.hand, right.mid1, 0.72);
      mocap.clampWrist(left.fore, left.hand, left.mid1, 0.72);
    }

    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    prop.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    prop.quaternion.copy(frameNow);

    if (!s.dead && prop.position.y < 0.22) prop.position.y = 0.22;
    if (s.dead && prop.position.y < 0.06) prop.position.y = 0.06;

    const release = s.release > 0 ? s.release : 0.18;
    const charge = s.move && s.t < release ? clamp01(s.t / release) : 0;
    built.glowMat.emissiveIntensity = 0.75 + charge * 0.85;

    muzzleLocal.set(0, id === 'ps_ql' ? 0.36 : 0.22, 0.12).applyQuaternion(prop.quaternion).add(prop.position);
    if (muzzleLocal.y < 0.28) muzzleLocal.y = 0.28;
  }

  return {
    show(on) {
      prop.visible = on;
      lastMove = null;
      curIdleW = 0;
      curAtkW = 0;
      kick = 0;
    },
    applyBodyMocap,
    idleMocapWeight: () => Math.max(curIdleW, curAtkW),
    update,
    muzzle: (out) => {
      root.updateMatrixWorld(true);
      return root.localToWorld(out.copy(muzzleLocal));
    },
    bladeSegment:
      id === 'ps_ql'
        ? (outBase, outTip) => {
            prop.updateMatrixWorld(true);
            prop.localToWorld(outBase.set(0, 0.14, 0));
            prop.localToWorld(outTip.set(0, 0.54, 0));
            return true;
          }
        : undefined,
  };
}

export default ['ps_ql', 'xt_no', 'xt_pc'].map((id) => ({
  id,
  load: async () => {},
  make: (a) => make(id, a),
}));
