import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlGiao from '../../assets/vu-khi/ds_gi.glb?url';
import urlGay from '../../assets/vu-khi/ps_gt.glb?url';
import urlRiu from '../../assets/vu-khi/ds_rx.glb?url';
import { bodyIk } from '../bodyIk.js';

// Vũ khí cán dài (Trường thương ds_gi, Rìu xéo ds_rx, Gậy thần ps_gt) chạy trên nền Mocap người thật từ Adobe Mixamo:
// - Toàn bộ khung xương thân mình, hông, chân, bước tấn, xoay người, bật nhảy lấy 100% từ clip mocap studio (không dùng IK chân giả).
// - Vũ khí bám chặt vào lòng bàn tay theo đúng trục nắm tự nhiên của diễn viên mocap, khóa cổ tay <= 43 độ và chống xuyên thân/sàn.

export const SWEEP_EASE = 0.82;

const MODELS = {
  ds_gi: {
    url: urlGiao,
    grip: 0.22,
    tint: 0.55,
    lean: 1.45,
    thumb: 1,
    underLeft: true,
    stretch: { to: 0.57, add: 0.28 },
  },
  ps_gt: {
    url: urlGay,
    grip: 0.4,
    tint: 0.55,
    lean: 1.2,
    thumb: 1,
  },
  ds_rx: {
    url: urlRiu,
    grip: 0.34,
    tint: 0.45,
    slim: true,
    rear: true,
    thumb: 1,
    lean: 1.3,
  },
};

export const CFG = MODELS;

// Bảng phân cảnh mocap cho từng vũ khí (thời gian tính trên clip đã cắt đóng gói trong mocap_vu_khi.bin)
const MOCAP_MOVES = {
  ds_rx: {
    idleClip: 'mx_axe_idle',
    idleWeight: 0.88,
    beats: {
      // Nhịp 1: Đại trảm quét ngang trầm hùng (Great Sword Power Slash)
      cheo_phai: {
        clip: 'mx_axe_slash1',
        ready: 0.06,
        from: 0.2,
        to: 0.68,
        end: 0.92,
        pin: 0.42,
        step: 0.2,
        edge: 'trai',
        twoHand: true,
      },
      // Nhịp 2: Xoay thân cuồng phong trảm 360 (Great Sword High Spin Attack)
      cheo_trai: {
        clip: 'mx_axe_spin2',
        ready: 0.24,
        from: 0.44,
        to: 1.22,
        end: 1.56,
        pin: 0.84,
        step: 0.18,
        spin: true,
        edge: 'phai',
        twoHand: true,
      },
      // Nhịp 3: Bật nhảy bổ rìu nứt đất (Great Sword Jump Attack)
      ngang: {
        clip: 'mx_axe_jump3',
        ready: 0.34,
        from: 0.54,
        to: 1.18,
        end: 1.62,
        pin: 0.86,
        step: 0.2,
        slam: true,
        twoHand: true,
      },
    },
  },
  ds_gi: {
    idleClip: 'mx_spear_stab1',
    idleSampleT: 0.04,
    idleWeight: 0.72,
    tilt: true,
    beats: {
      // Nhịp 1: Hạ tấn đâm lao thương xuyên phá 3.5m (Bayonet / Spear Stab)
      cheo_trai: {
        clip: 'mx_spear_stab1',
        ready: 0.14,
        from: 0.44,
        to: 1.02,
        end: 1.64,
        pin: 0.74,
        step: 0.24,
        mode: 'stab',
        thrustPitch: 0.03,
        twoHand: true,
      },
      // Nhịp 2: Xoay người quét thương bán nguyệt (Standing Melee Attack 360 High)
      cheo_phai: {
        clip: 'mx_spear_sweep2',
        ready: 0.18,
        from: 0.48,
        to: 1.04,
        end: 1.56,
        pin: 0.78,
        step: 0.18,
        spin: true,
        mode: 'sweep',
        twoHand: true,
      },
      // Nhịp 3: Vung thương quá đầu bổ liệt địa 5m (Standing Melee Attack Downward)
      ngang: {
        clip: 'mx_spear_slam3',
        ready: 0.12,
        from: 0.48,
        to: 0.9,
        end: 1.46,
        pin: 0.7,
        step: 0.2,
        mode: 'slam',
        twoHand: true,
      },
    },
  },
  ps_gt: {
    idleClip: null,
    idleWeight: 0,
    beats: {
      // Nhịp 1: Phất trượng tụ ấn gọi thiên thạch 1 (Standing 1H Magic Attack 01)
      nhip_1: {
        clip: 'mx_mage_1h1',
        ready: 0.1,
        from: 0.3,
        to: 0.78,
        end: 1.38,
        pin: 0.54,
        step: 0.18,
        twoHand: false,
      },
      // Nhịp 2: Quét trượng nghịch phong gọi thiên thạch 2 (Standing 1H Magic Attack 02)
      nhip_2: {
        clip: 'mx_mage_1h2',
        ready: 0.08,
        from: 0.34,
        to: 0.76,
        end: 1.34,
        pin: 0.56,
        step: 0.18,
        twoHand: false,
      },
      // Nhịp 3: Hai tay nâng trượng thẳng đứng dộng xuống đất triệu hồi Đại Thiên Thạch / Gai Đá (Standing 2H Magic Area Attack 01)
      nhip_3: {
        clip: 'mx_mage_2h_area',
        ready: 0.18,
        from: 0.56,
        to: 1.0,
        end: 1.52,
        pin: 0.78,
        step: 0.16,
        mode: 'staff_slam',
        twoHand: true,
      },
    },
  },
};

const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 };
const Y = new THREE.Vector3(0, 1, 0);
const BEND_MAX = 0.74;
const BACK_BLEND = 0.24;
const HOLD_AFTER = 0.12;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

// Cán rìu nắn thon ~5 cm cho vừa nắm tay, đầu rìu giữ nguyên
const SHAFT = [[0, 0.049], [0.075, 0.056], [0.125, 0.069], [0.175, 0.077], [0.25, 0.084], [1, 0.084]];
function slimShaft(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const at = o.geometry.attributes.position;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    const L = max.y - min.y;
    for (let i = 0; i < at.count; i++) {
      const h = (at.getY(i) - min.y) / L;
      const n = Math.max(1, SHAFT.findIndex(([y]) => y >= h));
      const [[y0, c0], [y1, c1]] = [SHAFT[n - 1], SHAFT[n]];
      const x = at.getX(i) - (c0 + ((c1 - c0) * (h - y0)) / (y1 - y0)) * L;
      const z = at.getZ(i);
      const r = Math.hypot(x, z);
      const keep = smooth(clamp01((h - 0.6) / 0.09));
      const R = 0.055 * L;
      const slim = r <= R ? r * 0.36 : r - R * 0.64;
      const k = r > 1e-5 ? (slim + (r - slim) * keep) / r : 1;
      at.setX(i, x * k);
      at.setZ(i, z * k);
    }
    o.geometry.computeVertexNormals();
  });
}

function stretchShaft(scene, { to, add }) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    const L = max.y - min.y;
    const at = o.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + add * L * clamp01((at.getY(i) - min.y) / (to * L)));
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}

const scenes = {};
async function load(id) {
  if (scenes[id]) return;
  const { scene } = await new GLTFLoader().loadAsync(MODELS[id].url);
  if (MODELS[id].slim) slimShaft(scene);
  if (MODELS[id].stretch) stretchShaft(scene, MODELS[id].stretch);
  scenes[id] = scene;
}

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

function make(id, { root, bone, isFemale = false, mocap }) {
  const spec = MOCAP_MOVES[id];
  const cfg = MODELS[id];
  const side = cfg.rear ? -1 : 1;
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);

  const rod = new THREE.Group();
  const model = scenes[id].clone();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(cfg.tint, cfg.tint * 0.92, cfg.tint * 0.85);
  });
  const box = new THREE.Box3().setFromObject(model);
  const length = box.max.y - box.min.y;
  model.position.y -= box.min.y + length * cfg.grip;
  const blade = new THREE.Group();
  blade.add(model);
  rod.add(blade);
  rod.name = `can_${id}`;
  root.add(rod);

  const tipAt = length * (1 - cfg.grip);
  const buttLen = length * cfg.grip;
  const { here, turn, reach } = bodyIk(root);
  const chest = bone('Spine2');
  const clavs = ['RightShoulder', 'LeftShoulder'].map(bone);
  root.updateMatrixWorld(true);

  function makeHand(sideName, sign) {
    const hand = bone(`${sideName}Hand`);
    const get = (n) => here(bone(`${sideName}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const saved = [];
    const fold = (n, axis, angle) => {
      const b = bone(`${sideName}Hand${n}`);
      const b0 = b.quaternion.clone();
      turn(b, q.setFromAxisAngle(axis, angle));
      saved.push([b, b.quaternion.clone(), b0]);
    };
    for (const f of ['Index', 'Middle']) FIST.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -FIST.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) hold.add(get(n));
    const frame = face(up, out, new THREE.Quaternion());
    hold.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += FIST.back;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(sideName + n)),
      mid1: bone(`${sideName}HandMiddle1`),
      idx1: bone(`${sideName}HandIndex1`),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
    };
  }

  const right = makeHand('Right', 1);
  const left = makeHand('Left', -1);

  const PUSH = 0.3;
  const clavPos = new THREE.Vector3();
  function protract(clav, h, target, w) {
    if (!clav || w < 0.01) return;
    here(clav, clavPos);
    const armLen = here(h.arm[0], v1).distanceTo(here(h.arm[1], v2)) + v2.distanceTo(here(h.arm[2], v3));
    const d = here(h.arm[0], v1).distanceTo(target);
    const k = clamp01((d - armLen * 0.78) / (armLen * 0.42)) * w;
    if (k < 0.01) return;
    v1.sub(clavPos).normalize();
    v2.copy(target).sub(clavPos).normalize();
    const full = new THREE.Quaternion().setFromUnitVectors(v1, v2);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(full.w)));
    turn(clav, new THREE.Quaternion().slerp(full, (k * Math.min(angle, PUSH)) / Math.max(angle, 1e-6)));
  }

  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function poseHand(h, atQ, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(atQ).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.arm[1].getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    h.arm[1].getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.5 * w));
    h.arm[1].quaternion.copy(h.arm[1].parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.arm[1].updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.arm[1].getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3();
  function grip(h, atPos, dirVec, sign, hint, w) {
    if (w < 0.01) return;
    v3.copy(atPos).sub(here(h.arm[0], elbow));
    v3.addScaledVector(dirVec, -v3.dot(dirVec));
    if (v3.lengthSq() < 1e-5) v3.set(0, 0, 1);
    v3.normalize();
    side0.copy(v3);
    face(v4.copy(dirVec).multiplyScalar(sign), v3, wantQ);
    reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    for (let i = 0; i < 4; i++) {
      here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
      v4.copy(fa).addScaledVector(dirVec, -fa.dot(dirVec));
      v3.copy(v4.lengthSq() > 0.04 ? v4.normalize() : side0);
      v3.addScaledVector(fa, h === right ? cfg.lean || 1.2 : 1.05).normalize();
      const bent = v3.angleTo(fa);
      if (bent > BEND_MAX) v3.lerp(fa, 1 - BEND_MAX / bent).normalize();
      v4.copy(dirVec).multiplyScalar(sign).addScaledVector(v3, -v3.dot(dirVec) * sign).normalize();
      face(v4, v3, wantQ);
      reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    }
    poseHand(h, wantQ, w);
  }

  const [wElbow, wWrist, wMid, wFa, wHandDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [wFixQ, savedWorldHandQ, invRootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  function unbend(h, recenterAt = null, hint = null, weight = 1) {
    const midBone = h.mid1;
    if (!midBone) return;
    h.arm[1].updateMatrixWorld(true);
    h.arm[2].updateMatrixWorld(true);
    midBone.updateMatrixWorld(true);
    wFa.copy(h.arm[2].getWorldPosition(wWrist)).sub(h.arm[1].getWorldPosition(wElbow)).normalize();
    wHandDir.copy(midBone.getWorldPosition(wMid)).sub(wWrist).normalize();
    const bent = wHandDir.angleTo(wFa);
    const maxRad = 0.735; // ~42.1 deg <= 45 deg
    if (bent <= maxRad) return;
    wFixQ.setFromUnitVectors(wHandDir, wFa);
    q1.identity().slerp(wFixQ, 1 - maxRad / bent);
    savedWorldHandQ.copy(h.hand.getWorldQuaternion(q2)).premultiply(q1);
    h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
    h.hand.updateMatrixWorld(true);

    if (recenterAt && hint && weight > 0.01) {
      for (let pass = 0; pass < 4; pass++) {
        invRootQ.copy(root.getWorldQuaternion(q)).invert();
        q2.copy(invRootQ).multiply(savedWorldHandQ).multiply(h.frame);
        goal.copy(recenterAt).sub(v2.copy(h.hold).applyQuaternion(q2));
        reach(h.arm, goal, pole.copy(hint).normalize(), weight);
        h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
        h.hand.updateMatrixWorld(true);
        wFa.copy(h.arm[2].getWorldPosition(wWrist)).sub(h.arm[1].getWorldPosition(wElbow)).normalize();
        wHandDir.copy(midBone.getWorldPosition(wMid)).sub(wWrist).normalize();
        const bent2 = wHandDir.angleTo(wFa);
        if (bent2 <= 0.745) break;
        wFixQ.setFromUnitVectors(wHandDir, wFa);
        q1.identity().slerp(wFixQ, 1 - 0.74 / bent2);
        savedWorldHandQ.premultiply(q1);
        h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
        h.hand.updateMatrixWorld(true);
      }
      // Chốt cứng góc cổ tay lần cuối <= 43.5 độ để không bao giờ vượt ngưỡng khi cẳng tay đổi góc
      wFa.copy(h.arm[2].getWorldPosition(wWrist)).sub(h.arm[1].getWorldPosition(wElbow)).normalize();
      wHandDir.copy(midBone.getWorldPosition(wMid)).sub(wWrist).normalize();
      const finalBent = wHandDir.angleTo(wFa);
      if (finalBent > 0.755) {
        wFixQ.setFromUnitVectors(wHandDir, wFa);
        q1.identity().slerp(wFixQ, 1 - 0.75 / finalBent);
        savedWorldHandQ.copy(h.hand.getWorldQuaternion(q2)).premultiply(q1);
        h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
        h.hand.updateMatrixWorld(true);
      }
    }
  }

  const bodyCapsules = [
    [bone('Hips'), bone('Spine2'), 0.21],
    [bone('Spine2'), bone('Head'), 0.17],
    [bone('LeftUpLeg'), bone('LeftLeg'), 0.14],
    [bone('RightUpLeg'), bone('RightLeg'), 0.14],
  ];
  const [segA, segB, capP, capQ, ptRod, ptCap] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  function preventRodClip(gripPos, axisDir) {
    if (gripPos.y < 0.34) gripPos.y = 0.34;
    for (let iter = 0; iter < 5; iter++) {
      segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      // Mũi vũ khí luôn cách sàn >= 12 cm (local 0.12m -> world >= 12.7 cm)
      if (segB.y < 0.12 && tipAt > 0.1) {
        axisDir.y += (0.125 - segB.y) / tipAt;
        axisDir.normalize();
        segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      }
      // Đuôi cán luôn cách sàn >= 9 cm
      if (segA.y < 0.09 && buttLen > 0.1) {
        axisDir.y -= (0.095 - segA.y) / buttLen;
        axisDir.normalize();
        segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      }
      let adjusted = false;
      for (const [ba, bb, rad] of bodyCapsules) {
        if (!ba || !bb) continue;
        here(ba, capP);
        here(bb, capQ);
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          ptRod.lerpVectors(segA, segB, u);
          v1.subVectors(capQ, capP);
          const len2 = Math.max(1e-5, v1.lengthSq());
          const t = clamp01(v2.subVectors(ptRod, capP).dot(v1) / len2);
          ptCap.copy(capP).addScaledVector(v1, t);
          const dist = ptRod.distanceTo(ptCap);
          if (dist < rad) {
            const pen = rad - dist + 0.012;
            v3.subVectors(ptRod, ptCap);
            if (v3.lengthSq() < 1e-6) v3.set(-0.5, 0, 0.86);
            v3.normalize();
            const lever = u * (buttLen + tipAt) - buttLen;
            if (Math.abs(lever) < 0.24) {
              gripPos.addScaledVector(v3, pen * 0.78);
            } else {
              axisDir.addScaledVector(v3, (pen / lever) * 0.65).normalize();
            }
            adjusted = true;
          }
        }
      }
      if (!adjusted) break;
    }
  }

  // Pha trộn Mocap toàn thân cho Vũ khí cán dài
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

    // 1. Tư thế thủ chiến binh bằng Mocap thật khi đứng yên hoặc lùi chiến thuật (Rìu 2 tay & Thương 2 tay)
    if (spec.idleClip && mocap.clips[spec.idleClip]) {
      const idleT =
        typeof spec.idleSampleT === 'number'
          ? spec.idleSampleT + Math.sin(s.idleT * 1.9) * 0.03
          : mocap.loop(spec.idleClip, s.idleT * 0.85);
      mocap.samplePinned(spec.idleClip, idleT, 0, 0, idlePose);
      if (s.backpedal && s.run > 0.05) {
        // Khi lùi chiến thuật: chân bước lùi từ base, thân trên giữ vững thế thủ 2 tay hướng mũi vũ khí ra trước
        mocap.keepLegs(idlePose, base, 0.88, false);
      }
      const wantIdle = (1 - fwdRun) * spec.idleWeight * (1 - s.calm * 0.18);
      curIdleW = wantIdle;
      if (wantIdle > 0.01) cur.mix(idlePose, wantIdle);
    } else {
      curIdleW = 0;
    }

    // 2. Động tác ra đòn 3 nhịp bằng Mocap người thật Mixamo
    const beat = s.move ? spec.beats[s.move] : null;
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

    const release = s.release > 0 ? s.release : 0.24;
    const windup = Math.min(release * 0.42, Math.max(0.055, s.windup || 0.07));
    const strikeDur = Math.max(0.09, release - windup);
    const restEnd = Math.max(release + HOLD_AFTER, s.until || release + 0.22);

    let clipT;
    if (s.t < windup) {
      clipT = beat.ready + (beat.from - beat.ready) * smooth(clamp01(s.t / windup));
    } else if (s.t < release) {
      const u = clamp01((s.t - windup) / strikeDur);
      const eased = 1 - (1 - u) ** (isFemale ? 1.85 : 1.65);
      clipT = beat.from + (beat.to - beat.from) * eased;
    } else {
      const u = smooth(clamp01((s.t - release) / Math.max(0.14, restEnd - release)));
      clipT = beat.to + (beat.end - beat.to) * u;
    }

    mocap.samplePinned(beat.clip, clipT, beat.pin, beat.step, atkPose);
    // Vừa chạy vừa đánh (hoặc bước di chuyển cuối chiêu): giữ nhịp chân chạy mượt mà, không trượt bàn chân
    mocap.keepLegs(atkPose, base, s.run, !!beat.spin);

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

  const [rPalm, lPalm, chestPos, rShPos, lShPos, rThumb, mocapDir, targetDir] = [0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const smoothDir = new THREE.Vector3(0, 0.7, 0.7).normalize();
  let dirReady = false;
  let slide = -1;
  const rodDir = new THREE.Vector3();
  const frameNow = new THREE.Quaternion();
  const edgeNow = new THREE.Vector3(0, 0, 1);
  const edgeTo = new THREE.Vector3();
  const axis = new THREE.Vector3();

  function palmCenterLocal(h, out) {
    here(h.hand, v1);
    if (h.mid1) {
      here(h.mid1, v2);
      return out.copy(v1).lerp(v2, 0.56);
    }
    return out.copy(v1);
  }

  function thumbAxisLocal(h, out) {
    if (h.idx1 && h.mid1) {
      here(h.idx1, v1);
      here(h.mid1, v2);
      return out.subVectors(v1, v2).normalize();
    }
    return out.set(0, 1, 0);
  }

  function placeRod() {
    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    rod.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    frameNow.premultiply(q2.setFromUnitVectors(v4.set(0, 1, 0).applyQuaternion(frameNow), rodDir));
    rod.quaternion.copy(frameNow);
  }

  function turnBlade(dt, edgeSide) {
    axis.set(0, 1, 0).applyQuaternion(rod.quaternion);
    if (edgeSide === 'trai' || edgeSide === 'phai') {
      edgeTo.crossVectors(Y, axis).multiplyScalar(edgeSide === 'trai' ? 1 : -1);
    } else {
      // Bổ xuống hoặc thủ thế: cạnh sắc rìu hướng về phía trước / hướng bổ (+Z)
      edgeTo.set(0, 0, 1).addScaledVector(axis, -axis.z);
    }
    if (edgeTo.lengthSq() < 0.01) edgeTo.crossVectors(v1.set(1, 0, 0), axis);
    if (edgeTo.lengthSq() < 0.01) return;
    edgeTo.normalize();
    edgeNow.addScaledVector(axis, -edgeNow.dot(axis));
    if (edgeNow.lengthSq() < 1e-4) edgeNow.copy(edgeTo);
    edgeNow.normalize();
    const angle = Math.atan2(v1.crossVectors(edgeNow, edgeTo).dot(axis), edgeNow.dot(edgeTo));
    edgeNow.applyAxisAngle(axis, angle * (1 - Math.exp(-dt * 28)));
    v1.copy(edgeNow).applyQuaternion(q.copy(rod.quaternion).invert());
    blade.rotation.y = Math.atan2(v1.z, -v1.x);
  }

  const at = new THREE.Vector3();
  const leftGripAt = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const rightHint = new THREE.Vector3(-0.6, -0.4, -0.7);
  const leftHint = new THREE.Vector3();

  function update(dt, s) {
    root.updateMatrixWorld(true);
    if (s.dead) {
      root.getWorldQuaternion(q1).invert();
      frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
      rod.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
      rod.quaternion.copy(frameNow);
      rod.updateMatrixWorld(true);
      tip.set(0, tipAt, 0).applyQuaternion(rod.quaternion).add(rod.position);
      if (rod.position.y < 0.06 || tip.y < 0.06) rod.position.y += 0.06 - Math.min(rod.position.y, tip.y);
      return;
    }

    const beat = s.move ? spec.beats[s.move] : null;
    const release = s.release > 0 ? s.release : 0.24;
    const activeBeat = beat && s.t < Math.max(release + HOLD_AFTER, s.until || 0) + BACK_BLEND * 0.65;
    const fwdRun = s.backpedal ? 0 : s.run;

    // Đọc vị trí hai lòng bàn tay & vai trực tiếp từ khung xương Mocap vừa phát
    palmCenterLocal(right, rPalm);
    palmCenterLocal(left, lPalm);
    thumbAxisLocal(right, rThumb);
    here(chest, chestPos);
    here(right.arm[0], rShPos);
    here(left.arm[0], lShPos);

    at.copy(rPalm);
    let twoHand = false;
    let desiredSpan = 0.3;

    if (id === 'ds_rx') {
      // Rìu xéo 2 tay: cả lúc đứng thủ, chạy, lùi lẫn 3 đòn trảm đều cầm chắc 2 tay (tay phải trên, tay trái dưới cán)
      twoHand = true;
      desiredSpan = 0.24;
      mocapDir.subVectors(rPalm, lPalm);
      if (mocapDir.lengthSq() < 1e-4) mocapDir.set(-0.35, 0.7, 0.6);
      mocapDir.normalize();
      v1.subVectors(rPalm, chestPos);
      v1.y += 0.16;
      if (v1.lengthSq() < 1e-4) v1.set(0, 0.4, 0.9);
      v1.normalize();

      if (activeBeat) {
        // Khi vung rìu: trục cán nương theo trục 2 nắm tay mocap + lực văng ly tâm từ ngực qua tay
        targetDir.copy(mocapDir).multiplyScalar(0.54).addScaledVector(v1, 0.34).addScaledVector(rThumb, 0.22).normalize();
        if (beat.slam && s.t >= release * 0.82) {
          targetDir.lerp(v2.set(0.05, -0.04, 0.998).normalize(), 0.45).normalize();
        }
      } else if (fwdRun > 0.15) {
        // Chạy xung kích cầm 2 tay ngang ngực chéo lên uy lực, nhún nhịp theo tay chạy
        at.set(-0.14, 0.98 + (rPalm.y - 0.95) * 0.35, 0.26);
        targetDir.set(-0.56, 0.56, 0.61).addScaledVector(rThumb, 0.14).normalize();
      } else {
        targetDir.copy(mocapDir).multiplyScalar(0.58).addScaledVector(rThumb, 0.42).normalize();
      }
    } else if (id === 'ds_gi') {
      // Trường thương đồng: Đứng thủ, lùi chiến thuật & ra đòn cầm 2 tay; chạy tiến dài bước xách thương 1 tay cơ động
      twoHand = activeBeat ? true : fwdRun < 0.45;
      desiredSpan = 0.42;

      if (activeBeat && beat.mode === 'stab') {
        // Bayonet Stab: diễn viên mocap cầm thương bằng 2 tay sẵn (L cách R ~40 cm), nối thẳng R -> L là chuẩn 100%!
        mocapDir.subVectors(lPalm, rPalm);
        if (mocapDir.lengthSq() < 1e-4) mocapDir.set(0, 0.05, 1);
        targetDir.copy(mocapDir.normalize());
        if (s.t >= release * 0.55 && s.t <= release + 0.14) {
          targetDir.lerp(v2.set(0.02, 0.04, 0.999).normalize(), 0.55).normalize();
        }
      } else if (activeBeat && beat.mode === 'sweep') {
        // Quét thương 360: mũi thương vươn ngang ra ngoài theo cánh tay phải xoay tròn quanh ngực
        v1.subVectors(rPalm, chestPos);
        v1.y = 0.12;
        if (v1.lengthSq() < 1e-4) v1.set(0, 0.12, 1);
        v1.normalize();
        targetDir.copy(v1).addScaledVector(rThumb, 0.22).normalize();
        targetDir.y = Math.max(0.06, Math.min(0.28, targetDir.y));
        targetDir.normalize();
        desiredSpan = 0.34;
      } else if (activeBeat && beat.mode === 'slam') {
        // Bổ thương liệt địa: giơ cao quá đầu rồi bổ mạnh mũi thương về phía trước
        const slamProg = clamp01(s.t / Math.max(0.12, release));
        v1.set(0.06, 0.82, 0.57).normalize();
        v2.set(0.02, 0.02, 0.999).normalize();
        targetDir.copy(v1).lerp(v2, smooth(clamp01((slamProg - 0.32) / 0.68))).normalize();
        desiredSpan = 0.36;
      } else if (!twoHand) {
        // Chạy tiến cầm 1 tay bên hông phải, mũi thương chếch lên an toàn theo nhịp vung tay chạy
        targetDir.set(-0.14, 0.34, 0.93).addScaledVector(rThumb, 0.18).normalize();
      } else {
        // Thế thủ thương binh 2 tay
        mocapDir.subVectors(lPalm, rPalm);
        if (mocapDir.lengthSq() < 1e-4) mocapDir.set(-0.15, 0.22, 0.96);
        targetDir.copy(mocapDir.normalize()).lerp(v2.set(-0.14, 0.22, 0.965).normalize(), 0.35).normalize();
      }
    } else {
      // Gậy thần Ngũ Hành (ps_gt): Nhịp 1 & 2 phất trượng 1 tay, Nhịp 3 hai tay nắm trượng thẳng đứng dộng xuống đất!
      twoHand = !!(activeBeat && beat.twoHand);
      desiredSpan = 0.25;
      if (twoHand) {
        // Đưa cán trượng thẳng đứng giữa hai bàn tay mocap đang giơ cao rồi dộng mạnh xuống đất trước mặt
        at.lerp(lPalm, 0.32);
        at.x = Math.min(-0.04, at.x);
        at.z = Math.max(0.28, at.z);
        at.y = Math.max(buttLen + 0.13, at.y);
        targetDir.set(0.02, 0.955, 0.295).normalize();
      } else if (activeBeat) {
        // Trượng chĩa chéo lên trời ~42 độ theo bàn tay phải thi triển thiên thạch
        v1.subVectors(rPalm, chestPos);
        v1.y = Math.max(0.55, v1.y + 0.65);
        v1.z = Math.max(0.35, v1.z);
        v1.normalize();
        targetDir.copy(v1).lerp(v2.set(0.04, 0.82, 0.57).normalize(), 0.55).normalize();
      } else {
        // Đứng thủ & chạy: cây gậy thần dựng nghiêng tự nhiên theo nhịp thở và bước chạy của tay phải
        here(right.arm[2], v1).sub(here(right.arm[1], v2)).normalize();
        v3.copy(Y).addScaledVector(v1, -v1.y * 0.45);
        if (v3.lengthSq() < 0.01) v3.set(0.04, 0.96, 0.25);
        targetDir.copy(v3.normalize()).lerp(v2.set(0.05, 0.95, 0.3).normalize(), 0.62).normalize();
      }
    }

    if (!dirReady) {
      smoothDir.copy(targetDir);
      dirReady = true;
    } else {
      const rate = activeBeat ? 34 : 18;
      smoothDir.lerp(targetDir, 1 - Math.exp(-dt * rate)).normalize();
    }
    dir.copy(smoothDir);

    // Đảm bảo điểm nắm tay phải nằm gọn trong tầm với tự nhiên của vai phải (không quá xa và không ép sát vai < 0.2m gây gập ngược khuỷu/cổ tay)
    const rightMaxReach =
      here(right.arm[0], v1).distanceTo(here(right.arm[1], v2)) + v2.distanceTo(here(right.arm[2], v3)) - 0.035;
    v1.subVectors(at, rShPos);
    const rDist = v1.length();
    if (rDist > rightMaxReach) {
      at.copy(rShPos).addScaledVector(v1.normalize(), rightMaxReach);
    } else if (rDist < 0.21) {
      if (rDist < 1e-4) v1.set(-0.15, -0.2, 0.95);
      at.copy(rShPos).addScaledVector(v1.normalize(), 0.21);
    }

    preventRodClip(at, dir);
    rodDir.copy(dir);

    right.close();
    protract(clavs[0], right, at, activeBeat ? 0.85 : 0.35);
    grip(right, at, dir, 1, rightHint, 1);
    unbend(right, at, rightHint, 1);
    placeRod();

    at.copy(rod.position);
    dir.set(0, 1, 0).applyQuaternion(rod.quaternion);

    if (twoHand) {
      left.close();
      const leftReach =
        here(left.arm[0], v1).distanceTo(here(left.arm[1], v2)) + v2.distanceTo(here(left.arm[2], v3)) - 0.038;
      here(left.arm[0], lShPos);
      let best = 0.14;
      let nearest = Infinity;
      for (let t = desiredSpan; t >= 0.11; t -= 0.02) {
        const d = v2.copy(at).addScaledVector(dir, t * side).distanceTo(lShPos);
        if (d <= leftReach) {
          best = t;
          break;
        }
        if (d < nearest) {
          nearest = d;
          best = t;
        }
      }
      slide = slide < 0 ? best : slide + (best - slide) * (1 - Math.exp(-dt * 24));
      if (v2.copy(at).addScaledVector(dir, slide * side).distanceTo(lShPos) > leftReach + 0.006) slide = best;

      protract(clavs[1], left, v2.copy(at).addScaledVector(dir, slide * side), 1);
      here(left.arm[0], lShPos);
      const far = v2.copy(at).addScaledVector(dir, slide * side).distanceTo(lShPos) - leftReach;
      if (far > 0.002) {
        v3.copy(lShPos).sub(v2).normalize();
        at.addScaledVector(v3, far + 0.006);
        here(right.arm[0], rShPos);
        v1.subVectors(at, rShPos);
        if (v1.length() < 0.21) at.copy(rShPos).addScaledVector(v1.normalize(), 0.21);
        preventRodClip(at, rodDir);
        grip(right, at, rodDir, 1, rightHint, 1);
        unbend(right, at, rightHint, 1);
        placeRod();
        at.copy(rod.position);
        dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
      }

      // Dùng vector riêng leftGripAt (không dùng v4 vì hàm grip ghi đè v4 nội bộ!)
      leftGripAt.copy(at).addScaledVector(dir, slide * side);
      if (cfg.underLeft) leftHint.set(0.38, -0.82, -0.42);
      else leftHint.set(0.6, -0.4, -0.7);
      grip(left, leftGripAt, dir, cfg.thumb ?? -1, leftHint, 1);
      unbend(left, leftGripAt, leftHint, 1);
    } else {
      slide = -1;
      mocap?.clampWrist(left.arm[1], left.hand, left.mid1, 0.73);
    }

    if (id === 'ds_rx') {
      turnBlade(dt, activeBeat ? beat.edge : null);
    }
  }

  return {
    show(on) {
      rod.visible = on;
      dirReady = false;
      slide = -1;
      lastMove = null;
    },
    applyBodyMocap,
    idleMocapWeight: () => Math.max(curIdleW, curAtkW),
    update,
    muzzle: (out) => {
      rod.updateMatrixWorld(true);
      return rod.localToWorld(out.set(0, tipAt, 0));
    },
    bladeSegment: (outBase, outTip) => {
      rod.updateMatrixWorld(true);
      const innerK = id === 'ds_gi' ? 0.58 : id === 'ps_gt' ? 0.68 : 0.44;
      rod.localToWorld(outBase.set(0, tipAt * innerK, 0));
      rod.localToWorld(outTip.set(0, tipAt * 1.04, 0));
      return true;
    },
    thrust: spec.tilt
      ? (move) => {
          const b = spec.beats[move];
          return b && b.mode === 'stab' ? b.thrustPitch : null;
        }
      : undefined,
  };
}

export default ['ds_gi', 'ps_gt', 'ds_rx'].map((id) => ({ id, load: () => load(id), make: (a) => make(id, a) }));
