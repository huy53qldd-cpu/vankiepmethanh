import { layMau, dungMau } from '../dong_tac_mau.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlGiao from '../../assets/vu-khi/ds_gi.glb?url';
import urlGay from '../../assets/vu-khi/ps_gt.glb?url';
import urlKich from '../../assets/thien-than-binh/ttb_do_than_kich.glb?url';
import urlRiu from '../../assets/vu-khi/ds_rx.glb?url';
import { bodyIk } from '../bodyIk.js';
import { VO } from '../bien_dao.js';
import { canhLuc, taoDien, taoNghi, taoThan } from '../vo_thuat.js';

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
    // Tỉ lệ theo ảnh mẫu HUY gửi (docs/hinh-dich/giao_dang_cam_mau.png): co giãn phần cán, giữ nguyên lưỡi
    stretch: globalThis.__GIAO?.stretch || { to: 0.57, add: 0.18 },
  },
  // Đồ Thần Kích của Nam ở màn chọn tướng: hình riêng, đánh đúng bộ nhịp của Thương ds_gi
  ttb_kich: { url: urlKich, kieu: 'ds_gi', grip: 0.22, tint: 0, co: 0.85, lean: 1.45, thumb: 1, underLeft: true },
  ps_gt: {
    url: urlGay,
    grip: 0.4,
    tint: 0.55,
    lean: 1.2,
    thumb: 1,
  },
  ds_rx: {
    url: urlRiu,
    grip: 0.24,
    tint: 0.45,
    slim: true,
    rear: true,
    thumb: 1,
    lean: 1.3,
  },
};

export const CFG = MODELS;

// Dáng cầm giáo khi đứng và chạy, theo ảnh mẫu HUY gửi 2026-12-20: mũi chúc chéo xuống đất bên phải, cán luồn sau lưng, đốc nhô lên sau vai trái.
// tay: chỗ nắm tính từ khớp vai phải; ngang: hướng mũi giáo (rad, âm là sang phải, -PI/2 là ngang hẳn); ho: mũi cách đất (đơn vị xương);
// nam: đoạn từ đốc tới tay chia cả cây; lung: hệ số bán kính thân khi tì lưng; voi: lòng bàn tay với xa hơn cổ tay bao nhiêu; vao: giây chuyển vào dáng; ra: giây rút giáo từ sau lưng ra trước khi vào đòn (lúc đó mới cầm một tay).
const CARRY = { tay: [-0.17, -0.5, -0.05], ngang: -1.22, ho: 0.1, nam: 0.43, lung: 0.95, voi: 0.07, bend: 0.2, khuyu: [-0.5, 0.1, -0.85], vao: 0.26, ra: 0.07 };
if (globalThis.__GIAO) Object.assign(CARRY, globalThis.__GIAO);

// Bảng phân cảnh mocap cho từng vũ khí (thời gian tính trên clip đã cắt đóng gói trong mocap_vu_khi.bin)
const MOCAP_MOVES = {
  ds_rx: {
    idleClip: null,
    idleWeight: 0,
    beats: {
      cheo_phai: {
        clip: 'mx_axe_spin2',
        ready: 0.96,
        from: 0.9,
        to: 1.4,
        end: 1.583,
        pin: 1.083,
        step: 0.95,
        swing: 1,
        sweepDur: 0.2,
        arcDeg: 210,
        edge: 'trai',
        twoHand: true,
      },
      cheo_trai: {
        clip: 'mx_axe_slash1',
        ready: 0.6,
        from: 0.542,
        to: 1.14,
        end: 1.375,
        pin: 0.75,
        step: 0.88,
        swing: -1,
        sweepDur: 0.2,
        arcDeg: 210,
        edge: 'phai',
        twoHand: true,
      },
      ngang: {
        clip: 'mx_axe_jump3',
        ready: 0.81,
        from: 0.833,
        apex: 0.92,
        to: 1.145,
        end: 1.5,
        pin: 0.958,
        step: 0.82,
        slam: true,
        jumpBoost: 0.36,
        stickDur: 0.28,
        twoHand: true,
      },
    },
  },
  ds_gi: {
    idleClip: null,
    idleWeight: 0,
    tilt: true,
    beats: {
      cheo_trai: {
        clip: 'mx_spear_stab1',
        ready: 0.36,
        from: 0.48,
        to: 1.05,
        end: 1.625,
        pin: 0.667,
        step: 1.38,
        mode: 'stab',
        thrustPitch: 0.015,
        twoHand: true,
      },
      cheo_phai: {
        clip: 'mx_spear_sweep2',
        ready: 0.64,
        from: 0.56,
        to: 1.12,
        end: 1.36,
        pin: 0.833,
        step: 1.15,
        swing: -1,
        sweepDur: 0.21,
        arcDeg: 260,
        mode: 'pole_sweep',
        twoHand: true,
      },
      ngang: {
        clip: 'mx_spear_stab1',
        ready: 0.35,
        from: 0.45,
        apex: 0.64,
        to: 1.05,
        end: 1.625,
        pin: 0.68,
        step: 1.4,
        mode: 'spiral_lunge',
        jumpBoost: 0.52,
        thrustPitch: 0.015,
        stickDur: 0.2,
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
  if (MODELS[id].co) scene.traverse((o) => o.isMesh && o.geometry.scale(MODELS[id].co, MODELS[id].co, MODELS[id].co)); // co: thu phóng cả cây
  if (MODELS[id].stretch) stretchShaft(scene, MODELS[id].stretch);
  scenes[id] = scene;
}

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

function make(ten, { root, bones = [], bone, isFemale = false, mocap }) {
  const cfg = MODELS[ten];
  const id = cfg.kieu || ten;
  const spec = MOCAP_MOVES[id];
  const side = cfg.rear || id === 'ds_rx' ? -1 : 1; // rìu: tay trái giữ đuôi cán, tay phải gần lưỡi
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);
  const X_AXIS = new THREE.Vector3(1, 0, 0);
  const Z_AXIS = new THREE.Vector3(0, 0, 1);
  const bIdx = (n) => {
    const b = bone(n);
    return b ? bones.indexOf(b) : -1;
  };
  const iHips = bIdx('Hips');
  const iSpine = bIdx('Spine');
  const iSpine1 = bIdx('Spine1');
  const iSpine2 = bIdx('Spine2');
  const iNeck = bIdx('Neck');
  const iHead = bIdx('Head');
  const iLSh = bIdx('LeftShoulder');
  const iLArm = bIdx('LeftArm');
  const iLFore = bIdx('LeftForeArm');
  const iLHand = bIdx('LeftHand');
  const iRSh = bIdx('RightShoulder');
  const iLUpLeg = bIdx('LeftUpLeg');
  const iLFoot = bIdx('LeftFoot');
  const iRUpLeg = bIdx('RightUpLeg');
  const iRFoot = bIdx('RightFoot');

  const rod = new THREE.Group();
  const model = scenes[ten].clone();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(cfg.tint, cfg.tint * 0.92, cfg.tint * 0.85);
  });
  const box = new THREE.Box3().setFromObject(model);
  const length = box.max.y - box.min.y;
  const boxMinY = box.min.y;
  let curGripFrac = cfg.grip;
  let tipAt = length * (1 - curGripFrac);
  let buttLen = length * curGripFrac;
  const blade = new THREE.Group();
  blade.add(model);
  rod.add(blade);
  rod.name = `can_${ten}`;
  root.add(rod);

  rod.userData = { tipAt, buttLen, length, twoHandActive: false };
  function setDynamicGripFrac(wantFrac, dt, rate = 26) {
    const next = dt <= 0 ? wantFrac : curGripFrac + (wantFrac - curGripFrac) * (1 - Math.exp(-dt * rate));
    curGripFrac = next;
    model.position.y = -boxMinY - length * next;
    tipAt = length * (1 - next);
    buttLen = length * next;
    rod.userData.tipAt = tipAt;
    rod.userData.buttLen = buttLen;
  }
  setDynamicGripFrac(cfg.grip, 0);
  const ikThan = bodyIk(root);
  const { here, turn, reach } = ikThan;
  // Rìu và giáo đánh theo bộ biên đạo riêng (vo_thuat.js); quet: giây lưỡi đi hết đường, hoặc giây găm lại sau khi trúng
  const bo = VO.don[id];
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

  const PUSH = 0.09; // Giới hạn xương đòn <= 5.2 độ để lưới vai không bao giờ bị nhăn/xoắn kẹo vừng!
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
    if (part.w < 0) {
      part.x = -part.x;
      part.y = -part.y;
      part.z = -part.z;
      part.w = -part.w;
    }
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(roll), Math.cos(roll))));
    h.arm[1].getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.42 * w));
    h.arm[1].quaternion.copy(h.arm[1].parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.arm[1].updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.arm[1].getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  // Tâm lòng bàn tay (tọa độ nhân vật): giữa các đốt ngón trỏ và ngón giữa
  const palmAt = (h, out) => {
    out.set(0, 0, 0);
    h.dotNam ||= ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'].map((n) => bone(`${h === right ? 'Right' : 'Left'}Hand${n}`)).filter(Boolean);
    for (const b of h.dotNam) out.add(here(b, v2));
    return out.divideScalar(h.dotNam.length || 1);
  };

  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3();
  function grip(h, atPos, dirVec, sign, hint, w, knuckleHint = null) {
    if (w < 0.01) return;
    if (knuckleHint) {
      v3.copy(knuckleHint);
    } else {
      v3.copy(atPos).sub(here(h.arm[0], elbow));
    }
    v3.addScaledVector(dirVec, -v3.dot(dirVec));
    if (v3.lengthSq() < 1e-5) v3.set(0, 0, 1);
    v3.normalize();
    side0.copy(v3);
    face(v4.copy(dirVec).multiplyScalar(sign), v3, wantQ);
    reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    for (let i = 0; i < 4; i++) {
      here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
      v4.copy(fa).addScaledVector(dirVec, -fa.dot(dirVec));
      if (v4.lengthSq() > 0.09 && v4.dot(side0) > -0.15) {
        v3.copy(v4).normalize();
      } else {
        v3.copy(side0);
      }
      v3.addScaledVector(fa, h === right ? cfg.lean || 1.2 : 1.05).normalize();
      const bent = v3.angleTo(fa);
      if (bent > BEND_MAX) v3.lerp(fa, 1 - BEND_MAX / bent).normalize();
      v4.copy(dirVec).multiplyScalar(sign).addScaledVector(v3, -v3.dot(dirVec) * sign).normalize();
      face(v4, v3, wantQ);
      reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    }
    poseHand(h, wantQ, w);
  }

  // Dáng vắt giáo sau lưng khi chạy (HUY chốt 2026-12-20): tay phải duỗi chếch ra sau xuống đất, cổ tay thẳng theo cẳng tay,
  // nắm tay xoay sao cho cán nằm trong lòng bàn tay, đầu mũi về phía ngón cái. bend: độ nghiêng cổ tay cho phép (rad).
  function gripTrailArm(h, atPos, dirVec, hint, bend) {
    v3.copy(atPos).sub(here(h.arm[0], elbow)).normalize();
    for (let i = 0; i < 5; i++) {
      if (i) here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
      else fa.copy(v3);
      // Hướng bàn tay: theo cẳng tay, chỉ nghiêng tối đa bend về phía vuông góc với cán
      v3.copy(fa).addScaledVector(dirVec, -fa.dot(dirVec));
      if (v3.lengthSq() < 1e-5) v3.set(0, 0, -1).addScaledVector(dirVec, dirVec.z);
      v3.normalize();
      const off = v3.angleTo(fa);
      v3.lerp(fa, off > bend ? 1 - Math.sin(bend) / (Math.sin(bend) + Math.sin(off - bend)) : 0).normalize();
      v4.copy(dirVec).addScaledVector(v3, -v3.dot(dirVec)).normalize();
      face(v4, v3, wantQ);
      reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), 1);
    }
    poseHand(h, wantQ, 1);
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
    [bone('Hips'), bone('Spine2'), 0.235],
    [bone('Spine2'), bone('Head'), 0.205],
    [bone('LeftUpLeg'), bone('LeftLeg'), 0.15],
    [bone('RightUpLeg'), bone('RightLeg'), 0.15],
  ];
  const headBone = bone('Head');
  const [segA, segB, capP, capQ, ptRod, ptCap, headLocalPos, chestFwdRoot] = [0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  let tipFloor = 0; // cao độ mặt đất dưới mũi giáo so với chân nhân vật (chạy trên dốc)
  function preventRodClip(gripPos, axisDir, keep3DChestNormal = false, allowBehindBack = false) {
    if (gripPos.y < 0.36) gripPos.y = 0.36;
    // Lấy vector hướng trước ngực thực tế (Spine2 +Z trong root space) để mọi lực đẩy chống xuyên đều đẩy RA TRƯỚC NGỰC!
    root.getWorldQuaternion(q1).invert().multiply(chest.getWorldQuaternion(q2));
    chestFwdRoot.set(0, 0, 1).applyQuaternion(q1);
    if (!keep3DChestNormal) chestFwdRoot.y = 0;
    if (chestFwdRoot.lengthSq() < 1e-4) chestFwdRoot.set(0, 0, 1);
    chestFwdRoot.normalize();

    for (let iter = 0; iter < 6; iter++) {
      segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      if (segB.y < 0.135 + tipFloor - (allowBehindBack ? 0.08 : 0) && tipAt > 0.1) {
        const wantY = Math.min(0.95, Math.max(-0.95, (0.145 + tipFloor - (allowBehindBack ? 0.08 : 0) - gripPos.y) / tipAt));
        const hLen = Math.hypot(axisDir.x, axisDir.z);
        const hScale = Math.sqrt(Math.max(0, 1 - wantY * wantY)) / Math.max(1e-5, hLen);
        axisDir.set(axisDir.x * hScale, wantY, axisDir.z * hScale).normalize();
        segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      }
      if (segA.y < 0.105 && buttLen > 0.1) {
        const maxNegY = Math.min(0.95, Math.max(-0.95, (gripPos.y - 0.115) / buttLen));
        if (-axisDir.y < -maxNegY) {
          const wantY = maxNegY;
          const hLen = Math.hypot(axisDir.x, axisDir.z);
          const hScale = Math.sqrt(Math.max(0, 1 - wantY * wantY)) / Math.max(1e-5, hLen);
          axisDir.set(axisDir.x * hScale, wantY, axisDir.z * hScale).normalize();
          segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
        }
      }
      let adjusted = false;
      for (const [ba, bb, rad] of bodyCapsules) {
        if (!ba || !bb) continue;
        here(ba, capP);
        here(bb, capQ);
        for (let k = 0; k <= 10; k++) {
          const u = k / 10;
          ptRod.lerpVectors(segA, segB, u);
          // Đầu rìu xéo (u > 0.72) có bản lưỡi rộng ~28 cm nên cộng thêm bán kính bảo vệ để không bao giờ lún vào bụng/ngực!
          const extraR = id === 'ds_rx' && u > 0.72 ? 0.11 : 0.015;
          const effRad = (allowBehindBack ? rad * CARRY.lung : rad) + extraR;
          v1.subVectors(capQ, capP);
          const len2 = Math.max(1e-5, v1.lengthSq());
          const t = clamp01(v2.subVectors(ptRod, capP).dot(v1) / len2);
          ptCap.copy(capP).addScaledVector(v1, t);
          const dist = ptRod.distanceTo(ptCap);
          if (dist < effRad) {
            const pen = effRad - dist + 0.015;
            v3.subVectors(ptRod, ptCap);
            // Khi không ở thế vác sau lưng thì ưu tiên đẩy ra mặt trước ngực; khi vác sau lưng thì đẩy lùi ra sau lưng (-chestFwdRoot)!
            if (!allowBehindBack && v3.dot(chestFwdRoot) < 0.05) v3.addScaledVector(chestFwdRoot, 0.35);
            else if (allowBehindBack && v3.dot(chestFwdRoot) > -0.05) v3.addScaledVector(chestFwdRoot, -0.35);
            if (v3.lengthSq() < 1e-6) v3.copy(chestFwdRoot);
            v3.normalize();
            gripPos.addScaledVector(v3, pen * 0.85);
            adjusted = true;
          }
        }
      }
      // Bảo vệ tuyệt đối quả cầu Đầu + Búi tóc (Head + 8cm Y, bán kính 21cm) cho cả Rìu, Thương và Gậy Thần!
      if (headBone) {
        here(headBone, headLocalPos);
        headLocalPos.y += 0.075;
        v1.subVectors(segB, segA);
        const len2 = Math.max(1e-5, v1.lengthSq());
        const t = clamp01(v2.subVectors(headLocalPos, segA).dot(v1) / len2);
        ptRod.copy(segA).addScaledVector(v1, t);
        const dHead = ptRod.distanceTo(headLocalPos);
        const headRad = 0.215;
        if (dHead < headRad) {
          const pen = headRad - dHead + 0.018;
          v3.subVectors(ptRod, headLocalPos);
          if (v3.dot(chestFwdRoot) < 0.1) v3.addScaledVector(chestFwdRoot, 0.45);
          v3.normalize();
          gripPos.addScaledVector(v3, pen);
          adjusted = true;
        }
      }
      if (!adjusted) break;
    }
  }

  // Khoảng hở (theo trục trước-sau) giữa phần giáo trên tay với lưng: dương là còn hở, âm là lún vào lưng
  const carryAt = new THREE.Vector3();
  const carryDir = new THREE.Vector3();
  function backGap(from, along, up) {
    let gap = Infinity;
    for (const [ba, bb, rad] of bodyCapsules.slice(0, 2)) {
      here(ba, capP);
      here(bb, capQ);
      const need = rad * CARRY.lung + 0.015;
      for (let k = 0; k <= 12; k++) {
        ptRod.copy(from).addScaledVector(along, (up * k) / 12);
        for (let j = 0; j <= 8; j++) {
          ptCap.lerpVectors(capP, capQ, j / 8);
          const side2 = (ptRod.x - ptCap.x) ** 2 + (ptRod.y - ptCap.y) ** 2;
          if (side2 < need * need) gap = Math.min(gap, ptCap.z - Math.sqrt(need * need - side2) - ptRod.z);
        }
      }
    }
    return gap === Infinity ? 0 : gap;
  }

  // Pha trộn Mocap toàn thân cho Vũ khí cán dài
  const idlePose = mocap ? mocap.makePose() : null;
  const atkPose = mocap ? mocap.makePose() : null;
  const snapPose = mocap ? mocap.makePose() : null;
  const jumpLegPose = mocap ? mocap.makePose() : null;
  const slamPose = mocap ? mocap.makePose() : null;
  const than = bo && mocap ? taoThan({ root, bones, bone, mocap, ik: ikThan }) : null;
  const dien = than ? taoDien(VO.truoc?.[id]) : null;
  let kenh = null; // kênh đang diễn
  const kenhMau = {};
  // Nhịp chép từ người thật: nối mượt từ dáng đang có vào nhịp và từ nhịp về thế thủ
  const cuoiPose = mocap ? mocap.makePose() : null;
  const noiPose = mocap ? mocap.makePose() : null;
  const dichPose = mocap ? mocap.makePose() : null;
  let trongMau = false;
  let boMau = false; // người chơi chạy hoặc lướt lúc đòn đã xong thì thôi diễn nốt
  let noiMau = 9;
  // Giáo giữ thế vác riêng HUY đã duyệt (2026-12-20); rìu và gậy đứng theo bảng
  const theNghi = than && id !== 'ds_gi' ? taoNghi(() => VO.dung[id]) : null;
  const theVe = than ? taoNghi(() => VO.dung[id]) : null;
  let dangThe = false;
  let dangVo = false;
  let voW = 0; // phần thân đang theo biên đạo
  const voVao = 0.07;
  let voT = 0;
  let clavRefReady = false;
  let lastMove = null;
  let lastT = 999;
  let curIdleW = 0;
  let curAtkW = 0;

  function applyBodyMocap(cur, base, s) {
    if (id !== 'ds_rx' || !mocap) return dungThan(cur, base, s);
    const truoc = trongMau;
    trongMau = false;
    dungThan(cur, base, s);
    if (truoc !== trongMau) {
      noiPose.copy(cuoiPose);
      noiMau = 0;
    }
    noiMau += s.dt || 1 / 60;
    const dai = trongMau ? 0.1 : 0.26;
    if (noiMau < dai) {
      dichPose.copy(cur);
      cur.copy(noiPose);
      cur.mix(dichPose, smooth(noiMau / dai));
    }
    cuoiPose.copy(cur);
  }

  function dungThan(cur, base, s) {
    if (!mocap) return;
    if (!clavRefReady && idlePose && mocap.clips.mx_spear_stab1) {
      mocap.samplePinned('mx_spear_stab1', 0.04, 0, 0, idlePose);
      clavRefReady = true;
    }

    // 1. Thế đứng chữ A rộng (Wide A-Frame Martial Stance) & Chạy cắp vũ khí 1 tay theo chuẩn Clip Rìu Mẫu 1 (00:00) & Clip Giáo Mẫu 2 (00:02, 00:28)!
    if ((id === 'ds_gi' || (id === 'ds_rx' && !theNghi)) && !s.move) {
      const standK = 1 - smooth(clamp01(s.run));
      curIdleW = standK * 0.85;
      if (standK > 0.01) {
        const spread = (id === 'ds_rx' ? 0.125 : 0.115) * standK;
        cur.p.y -= (id === 'ds_rx' ? 0.048 : 0.032) * standK;
        const hipYaw = (id === 'ds_rx' ? -0.18 : -0.24) * standK;
        if (iHips >= 0) cur.q[iHips].multiply(q.setFromAxisAngle(Y, hipYaw));
        if (iSpine >= 0) cur.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, (id === 'ds_rx' ? 0.04 : -0.03) * standK));
        if (iNeck >= 0) cur.q[iNeck].multiply(q.setFromAxisAngle(Y, -hipYaw * 0.42));
        if (iHead >= 0) cur.q[iHead].multiply(q.setFromAxisAngle(Y, -hipYaw * 0.58));
        if (iLUpLeg >= 0) cur.q[iLUpLeg].multiply(q.setFromAxisAngle(Z_AXIS, spread));
        if (iRUpLeg >= 0) cur.q[iRUpLeg].multiply(q.setFromAxisAngle(Z_AXIS, -spread));
        if (iLFoot >= 0) cur.q[iLFoot].multiply(q.setFromAxisAngle(Z_AXIS, -spread * 0.82));
        if (iRFoot >= 0) cur.q[iRFoot].multiply(q.setFromAxisAngle(Z_AXIS, spread * 0.82));
      }
    } else {
      curIdleW = 0;
    }

    // 2. Động tác ra đòn 3 nhịp bằng Mocap người thật Mixamo + gia lực quán tính vật lý hạng nặng
    const beat = s.move ? spec.beats[s.move] : null;
    if (!beat || !mocap.clips[beat.clip]) {
      curAtkW = 0;
      lastMove = null;
      if (theNghi && !s.dead) {
        const dt = s.dt || 1 / 60;
        if (kenh?.mau || (voW < 0.05 && !dangThe)) dien.quen();
        kenh = dien.buoc(dt, dien.the(theNghi(s)), 0, dangVo, 9.5);
        dangThe = true;
        dangVo = false;
        voW = clamp01(voW + Math.max(-dt / 0.13, Math.min(dt / 0.16, 1 - s.run - voW)));
        than.dien(cur, base, kenh, { w: smooth(voW), run: s.run });
        return;
      }
      voW = 0;
      dangVo = false;
      than?.thoi();
      return;
    }

    const mau = layMau(id, s.move, isFemale);
    const phan = s.t / (s.until || 0.5);
    if (s.move !== lastMove || s.t < lastT) boMau = false;
    if (s.dashing > 0.3 || (s.run > 0.35 && phan > 0.6)) boMau = true;
    if (mau && !boMau && s.t <= (s.until || 0.5) + 0.05) { // dư 0,05 giây để khung hình lẻ không rơi về thế thủ giữa hai nhịp
      // Nhịp chép từ người thật: giữ nguyên thân và chân bản mẫu
      lastMove = s.move;
      lastT = s.t;
      atkPose.copy(base);
      kenh = dungMau(mau, phan, atkPose, bones, kenhMau);
      voW = 1;
      trongMau = true;
      cur.copy(atkPose);
      dangVo = false;
      dangThe = false;
      return;
    }

    if (than) {
      if (kenh?.mau) dien.quen();
      const moi = s.move !== lastMove || s.t < lastT;
      lastMove = s.move;
      lastT = s.t;
      voT = s.t;
      const dt = s.dt || 1 / 60;
      const cham = s.release > 0 ? s.release : 0.2;
      const het = s.until || 0.5;
      const trong = !mau && s.t <= het + dt * 0.5;
      const quet = VO.quet[id][s.move];
      if (trong && !dangVo && voW < 0.05) dien.quen();
      if (trong) {
        const bang = VO.don[id][s.move];
        kenh = dien.buoc(dt, dien.don(bang, cham, quet, het), s.t, moi || !dangVo, Math.max(20, Math.min(48, 4.6 / cham)));
        kenh.canh = canhLuc(bang, { ...s, release: cham, until: het }, quet);
      } else kenh = dien.buoc(dt, dien.the((theNghi || theVe)(s)), 0, dangVo, 9.5);
      dangThe = false;
      dangVo = trong;
      voW = clamp01(voW + (trong ? dt / voVao : -dt / BACK_BLEND));
      curAtkW = than.dien(cur, base, kenh, { w: smooth(voW), run: s.run });
      return;
    }

    if (s.move !== lastMove || s.t < lastT) {
      snapPose.copy(cur);
    }
    lastMove = s.move;
    lastT = s.t;

    const release = s.release > 0 ? s.release : 0.2;
    const isSweepBeat = (beat.sweepDur || 0) > 0;
    const isSlamBeat = !!(beat.slam || beat.mode === 'slam');
    const isSpiralLunge = beat.mode === 'spiral_lunge';
    const sweepDur = beat.sweepDur || 0;
    const stickDur = beat.stickDur || 0;

    let clipT;
    let strikeEndT;
    let restEnd;
    let windup;

    if (isSweepBeat) {
      windup = Math.max(0.05, release);
      strikeEndT = release + sweepDur;
      const holdImpact = id === 'ds_rx' ? 0.11 : 0.09;
      restEnd = Math.max(strikeEndT + holdImpact + 0.2, s.until || strikeEndT + 0.24);
      if (s.t < release) {
        const u = 1 - (1 - clamp01(s.t / windup)) ** 2.4;
        clipT = beat.ready + (beat.from - beat.ready) * u;
      } else if (s.t < strikeEndT) {
        const pB = clamp01((s.t - release) / sweepDur);
        const whipU = 1 - (1 - pB) ** 2.65;
        clipT = beat.from + (beat.to - beat.from) * whipU;
      } else if (s.t < strikeEndT + holdImpact) {
        clipT = beat.to;
      } else {
        const u = smooth(clamp01((s.t - strikeEndT - holdImpact) / Math.max(0.14, restEnd - strikeEndT - holdImpact)));
        clipT = beat.to + (beat.end - beat.to) * u;
      }
    } else if (isSlamBeat) {
      windup = Math.max(0.055, release * 0.16);
      strikeEndT = release;
      restEnd = Math.max(release + stickDur + 0.34, s.until || release + 0.42);
      const apexClipT = beat.apex || 0.92;
      if (s.t < windup) {
        const u = smooth(clamp01(s.t / windup));
        clipT = THREE.MathUtils.lerp(beat.ready, beat.from, u);
      } else if (s.t < release) {
        const u = clamp01((s.t - windup) / Math.max(0.08, release - windup));
        if (u < 0.58) {
          const riseK = 1 - (1 - u / 0.58) ** 2.0;
          clipT = THREE.MathUtils.lerp(beat.from, apexClipT, riseK);
        } else {
          const smashK = ((u - 0.58) / 0.42) ** 2.15;
          clipT = THREE.MathUtils.lerp(apexClipT, beat.to, smashK);
        }
      } else {
        clipT = beat.to;
      }
    } else if (isSpiralLunge) {
      windup = Math.max(0.15, release * 0.72);
      strikeEndT = release;
      restEnd = Math.max(release + stickDur + 0.3, s.until || release + 0.36);
      clipT = beat.to;
    } else {
      windup = Math.min(release * 0.44, Math.max(0.05, s.windup || 0.065));
      strikeEndT = release;
      const holdStab = beat.mode === 'stab' ? 0.085 : 0;
      restEnd = Math.max(release + holdStab + HOLD_AFTER, s.until || release + 0.22);
      if (s.t < windup) {
        const u = 1 - (1 - clamp01(s.t / windup)) ** 2.1;
        clipT = beat.ready + (beat.from - beat.ready) * u;
      } else if (s.t < release) {
        const u = clamp01((s.t - windup) / Math.max(0.05, release - windup));
        const eased = beat.mode === 'stab' ? 1 - (1 - u) ** 3.6 : 1 - (1 - u) ** (isFemale ? 1.85 : 1.65);
        clipT = beat.from + (beat.to - beat.from) * eased;
      } else if (s.t < release + holdStab) {
        clipT = beat.to;
      } else {
        const u = smooth(clamp01((s.t - release - holdStab) / Math.max(0.14, restEnd - release - holdStab)));
        clipT = beat.to + (beat.end - beat.to) * u;
      }
    }

    if (isSlamBeat && slamPose && mocap.clips.mx_mage_2h_area) {
      // Pha trộn từ cú nhảy cao mx_axe_jump3 sang dáng sụp gối gập lưng sát đất mx_mage_2h_area (t=1.05s: hipY=0.64m, fwdBend=71°, yaw=0°!)
      if (s.t < release) {
        mocap.samplePinned(beat.clip, clipT, beat.pin, beat.step, atkPose);
        const u = s.t < windup ? 0 : clamp01((s.t - windup) / Math.max(0.08, release - windup));
        if (u > 0.54) {
          const crouchK = smooth((u - 0.54) / 0.46);
          mocap.samplePinned('mx_mage_2h_area', THREE.MathUtils.lerp(0.86, 1.05, crouchK), 0.78, 0.75, slamPose);
          atkPose.mix(slamPose, crouchK);
        }
      } else if (s.t < release + stickDur) {
        mocap.samplePinned('mx_mage_2h_area', 1.05, 0.78, 0.75, atkPose);
      } else {
        const heaveU = smooth(clamp01((s.t - release - stickDur) / Math.max(0.18, restEnd - release - stickDur)));
        mocap.samplePinned('mx_mage_2h_area', THREE.MathUtils.lerp(1.05, 1.52, heaveU), 0.78, 0.75, atkPose);
        // Khi gồng người nhấc rìu bằng 1 tay phải gác lên vai (Clip 1 00:06->00:07), trả tay trái về thế quyền hộ thủ ngoài sườn để không vung xuyên bụng!
        const freeLK = smooth(clamp01((heaveU - 0.12) / 0.38));
        if (freeLK > 0.01) {
          for (const bi of [iLSh, iLArm, iLFore, iLHand]) {
            if (bi >= 0) atkPose.q[bi].slerp(base.q[bi], freeLK);
          }
        }
      }
    } else if (isSpiralLunge && mocap.clips.mx_axe_jump3) {
      if (s.t < windup) {
        const u = clamp01(s.t / windup);
        const riseK = 1 - (1 - u) ** 1.85;
        mocap.samplePinned('mx_axe_jump3', THREE.MathUtils.lerp(0.81, 0.925, riseK), 0.958, 0.72, atkPose);
      } else if (s.t < release) {
        const u = clamp01((s.t - windup) / Math.max(0.05, release - windup));
        const dive = 1 - (1 - u) ** 2.85;
        mocap.samplePinned('mx_axe_jump3', 0.925, 0.958, 0.72, jumpLegPose);
        mocap.samplePinned(beat.clip, THREE.MathUtils.lerp(0.68, beat.to, dive), beat.pin, beat.step, atkPose);
        jumpLegPose.mix(atkPose, dive);
        atkPose.copy(jumpLegPose);
      } else if (s.t < release + stickDur) {
        mocap.samplePinned(beat.clip, beat.to, beat.pin, beat.step, atkPose);
      } else {
        const flU = smooth(clamp01((s.t - release - stickDur) / Math.max(0.18, restEnd - release - stickDur)));
        mocap.samplePinned(beat.clip, THREE.MathUtils.lerp(beat.to, beat.end, flU), beat.pin, beat.step * (1 - flU * 0.5), atkPose);
      }
    } else {
      mocap.samplePinned(beat.clip, clipT, beat.pin, beat.step, atkPose);
    }

    if (id === 'ds_gi' && clavRefReady && idlePose) {
      if (iLSh >= 0) atkPose.q[iLSh].slerp(idlePose.q[iLSh], 0.88);
      if (iRSh >= 0) atkPose.q[iRSh].slerp(idlePose.q[iRSh], 0.72);
    }

    // Gia cố động lực học chiến binh theo chuẩn Clip 1 (Rìu) & Clip 2 (Giáo):
    if (isSweepBeat) {
      const sw = beat.swing || 1;
      const holdImpact = id === 'ds_rx' ? 0.11 : 0.09;
      if (id === 'ds_rx') {
        let extraYaw = 0;
        let crunch = 0;
        if (s.t < release) {
          const k = 1 - (1 - clamp01(s.t / Math.max(0.04, release))) ** 2.2;
          extraYaw = -sw * 0.18 * k;
          crunch = 0.09 * k;
          atkPose.p.y -= 0.08 * k;
          atkPose.p.z -= 0.09 * k;
        } else if (s.t < strikeEndT) {
          const pB = clamp01((s.t - release) / sweepDur);
          const whip = 1 - (1 - pB) ** 2.65;
          const over = Math.sin(pB * Math.PI) * 0.09;
          extraYaw = sw * (-0.18 + 0.38 * whip + over);
          crunch = 0.12 + 0.08 * Math.sin(pB * Math.PI);
          atkPose.p.y -= 0.11 * Math.sin(pB * Math.PI * 0.85);
          atkPose.p.z += 0.38 * whip;
        } else {
          const after = s.t - strikeEndT;
          const recoil = after < holdImpact ? Math.sin((after / holdImpact) * Math.PI) * 0.065 : 0;
          const settle = after < holdImpact ? 1 : 1 - smooth(clamp01((after - holdImpact) / Math.max(0.14, restEnd - strikeEndT - holdImpact)));
          extraYaw = sw * (0.2 * settle + recoil);
          crunch = 0.11 * settle;
          atkPose.p.y -= 0.075 * settle;
          atkPose.p.z += 0.38 * settle;
        }
        if (iHips >= 0) atkPose.q[iHips].multiply(q.setFromAxisAngle(Y, extraYaw * 0.55));
        if (iSpine >= 0) {
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(Y, extraYaw * 0.45));
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, crunch * 0.52));
        }
        if (iHead >= 0) atkPose.q[iHead].multiply(q.setFromAxisAngle(Y, -extraYaw * 0.45));
      } else {
        let unbow = 0;
        let extraYaw = 0;
        if (s.t < release) {
          const k = smooth(clamp01(s.t / Math.max(0.04, release)));
          extraYaw = 0.68 * k;
          atkPose.p.y += 0.03 * k;
        } else if (s.t < strikeEndT) {
          const pB = clamp01((s.t - release) / sweepDur);
          const whip = 1 - (1 - pB) ** 2.55;
          extraYaw = 0.68 - 1.66 * whip;
          unbow = smooth(clamp01((pB - 0.3) / 0.7)) * 0.24;
          atkPose.p.y -= 0.135 * whip;
          atkPose.p.z += 0.34 * whip;
        } else {
          const after = Math.max(0, s.t - strikeEndT - holdImpact);
          const settle = 1 - smooth(clamp01(after / Math.max(0.14, restEnd - strikeEndT - holdImpact)));
          extraYaw = -0.98 * settle;
          unbow = 0.24 * settle;
          atkPose.p.y -= 0.135 * settle;
          atkPose.p.z += 0.34 * settle;
        }
        if (iHips >= 0) atkPose.q[iHips].multiply(q.setFromAxisAngle(Y, extraYaw * 0.52));
        if (iSpine >= 0) {
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(Y, extraYaw * 0.3));
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, -unbow * 0.5));
        }
        if (iSpine1 >= 0) {
          atkPose.q[iSpine1].multiply(q.setFromAxisAngle(Y, extraYaw * 0.2));
          atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, -unbow * 0.45));
        }
        if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -unbow * 0.32));
      }
    } else if (isSlamBeat) {
      const jb = beat.jumpBoost || 0.36;
      if (s.t < windup) {
        const k = smooth(clamp01(s.t / windup));
        atkPose.p.y -= 0.13 * k;
        if (iSpine >= 0) atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, 0.18 * k));
      } else if (s.t < release) {
        const u = clamp01((s.t - windup) / Math.max(0.08, release - windup));
        const airArc = u < 0.56 ? Math.sin((u / 0.56) * Math.PI * 0.5) : Math.cos(((u - 0.56) / 0.44) * Math.PI * 0.5) ** 0.72;
        const slamFold = u > 0.52 ? smooth((u - 0.52) / 0.48) : 0;
        const counterKick = u > 0.5 && u < 0.96 ? Math.sin(((u - 0.5) / 0.46) * Math.PI) : 0;
        atkPose.p.y += jb * airArc - 0.06 * slamFold;
        atkPose.p.z += 0.48 * smooth(u);
        const foldExtra = -0.18 * Math.sin(clamp01(u / 0.54) * Math.PI) - 0.22 * slamFold;
        if (iSpine >= 0) atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, foldExtra * 0.55));
        if (iSpine1 >= 0) atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, foldExtra * 0.45));
        if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.22 * slamFold));
        if (iRUpLeg >= 0 && counterKick > 0.01) {
          atkPose.q[iRUpLeg].multiply(q.setFromAxisAngle(X_AXIS, 0.42 * counterKick));
        }
      } else {
        const afterStick = Math.max(0, s.t - release);
        const holdK = afterStick < stickDur ? 1 : 1 - smooth(clamp01((afterStick - stickDur) / Math.max(0.18, restEnd - release - stickDur)));
        atkPose.p.y -= 0.06 * holdK;
        atkPose.p.z += 0.48 * holdK;
        if (iSpine >= 0) atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, -0.13 * holdK));
        if (iSpine1 >= 0) atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, -0.11 * holdK));
        if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.22 * holdK));
      }
    } else if (isSpiralLunge) {
      const jb = beat.jumpBoost || 0.52;
      let fwdDrive = 0;
      let thrustYaw = 0;
      if (s.t < windup) {
        const u = clamp01(s.t / windup);
        const vaultArc = Math.sin(u * Math.PI * 0.92);
        const twistYaw = smooth(u) * Math.PI * 2;
        const butterflyTilt = Math.sin(u * Math.PI) * 0.88;
        atkPose.p.y += jb * vaultArc;
        atkPose.p.z += 0.22 * smooth(u);
        if (iHips >= 0) {
          atkPose.q[iHips].premultiply(q.setFromAxisAngle(Y, twistYaw));
          atkPose.q[iHips].multiply(q1.setFromAxisAngle(X_AXIS, butterflyTilt));
        }
      } else if (s.t < release) {
        const u = clamp01((s.t - windup) / Math.max(0.05, release - windup));
        const dive = 1 - (1 - u) ** 2.9;
        const remAir = (1 - dive) * jb * Math.sin(0.92 * Math.PI);
        atkPose.p.y += remAir - 0.11 * dive;
        atkPose.p.z += THREE.MathUtils.lerp(0.22, 0.5, dive);
        thrustYaw = THREE.MathUtils.lerp(-0.14, -0.04, dive);
        fwdDrive = dive;
      } else {
        const after = Math.max(0, s.t - release);
        const flU = after < stickDur ? 0 : smooth(clamp01((after - stickDur) / Math.max(0.18, restEnd - release - stickDur)));
        const holdK = 1 - flU;
        atkPose.p.y -= 0.11 * holdK;
        atkPose.p.z += 0.5 * holdK;
        thrustYaw = -0.04 * holdK - 0.34 * Math.sin(flU * Math.PI) - 0.2 * flU;
        fwdDrive = holdK;
      }
      if (s.t >= windup) {
        if (iHips >= 0) atkPose.q[iHips].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.52));
        if (iSpine >= 0) {
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.28));
          atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, -0.14 * fwdDrive));
        }
        if (iSpine1 >= 0) {
          atkPose.q[iSpine1].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.22));
          atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, -0.12 * fwdDrive));
        }
        if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.18 * fwdDrive));
        if (iHead >= 0) {
          atkPose.q[iHead].multiply(q.setFromAxisAngle(Y, -thrustYaw * 0.78));
          atkPose.q[iHead].multiply(q.setFromAxisAngle(X_AXIS, -0.14 * fwdDrive));
        }
      }
    } else if (beat.mode === 'stab') {
      let thrustYaw = -0.2;
      let linePitch = 0;
      const holdStab = 0.085;
      if (s.t < windup) {
        const k = 1 - (1 - clamp01(s.t / windup)) ** 2.1;
        thrustYaw = -0.26 - 0.16 * k;
        linePitch = -0.12 * k;
        atkPose.p.z -= 0.1 * k;
        atkPose.p.y += 0.02 * k;
      } else if (s.t < release + holdStab) {
        const u = clamp01((s.t - windup) / Math.max(0.045, release - windup));
        const p = 1 - (1 - u) ** 3.6;
        thrustYaw = THREE.MathUtils.lerp(-0.42, -0.05, p);
        linePitch = THREE.MathUtils.lerp(-0.12, -0.16, p);
        atkPose.p.z = THREE.MathUtils.lerp(-0.1, 0.44, p);
        atkPose.p.y = -0.09 * p;
      } else {
        const rec = 1 - smooth(clamp01((s.t - release - holdStab) / Math.max(0.12, restEnd - release - holdStab)));
        thrustYaw = THREE.MathUtils.lerp(-0.24, -0.05, rec);
        linePitch = -0.16 * rec;
        atkPose.p.z = 0.44 * rec;
        atkPose.p.y = -0.09 * rec;
      }
      if (iHips >= 0) atkPose.q[iHips].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.52));
      if (iSpine >= 0) {
        atkPose.q[iSpine].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.26));
        atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, linePitch * 0.55));
      }
      if (iSpine1 >= 0) {
        atkPose.q[iSpine1].multiply(q.setFromAxisAngle(Y, thrustYaw * 0.22));
        atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, linePitch * 0.45));
      }
      if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.16 * Math.abs(linePitch * 5)));
      if (iHead >= 0) {
        atkPose.q[iHead].multiply(q.setFromAxisAngle(Y, -thrustYaw * 0.75));
      }
    } else if (beat.mode === 'staff_slam') {
      // Nhịp 3 Gậy Thần (Standing 2H Magic Area Attack 01): clip gốc Mixamo cúi gập đầu sát đất để đập 2 bàn tay xuống sàn;
      // với Đại Pháp Sư cầm Gậy Thần, khử độ cúi gập quá mức của lưng & cổ để thân trên trụ tấn uy nghiêm, mắt ngẩng nhìn thẳng thiên thạch!
      let unbow = 0;
      if (s.t >= windup) {
        const u = s.t < release
          ? smooth(clamp01((s.t - windup) / Math.max(0.06, release - windup)))
          : 1 - smooth(clamp01((s.t - release - 0.08) / Math.max(0.14, restEnd - release)));
        unbow = clamp01(u);
      }
      atkPose.p.y += 0.14 * unbow;
      if (iSpine >= 0) atkPose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, -0.28 * unbow));
      if (iSpine1 >= 0) atkPose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, -0.26 * unbow));
      if (iSpine2 >= 0) atkPose.q[iSpine2].multiply(q.setFromAxisAngle(X_AXIS, -0.2 * unbow));
      if (iNeck >= 0) atkPose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.22 * unbow));
      if (iHead >= 0) atkPose.q[iHead].multiply(q.setFromAxisAngle(X_AXIS, -0.26 * unbow));
    }

    // Vũ khí cận chiến hạng nặng (Rìu Xéo ds_rx & Trường Thương ds_gi) giữ NGUYÊN VẸN 100% bộ chân bước tấn, xoạc Cung Bộ và bật nhảy không trung của diễn viên Mocap!
    if (id === 'ps_gt' && !isSlamBeat) {
      mocap.keepLegs(atkPose, base, s.run, false);
    }

    const blendInSpan = isSweepBeat || isSpiralLunge ? Math.min(0.06, release * 0.6) : windup;
    if (s.t < blendInSpan) {
      const k = smooth(clamp01(s.t / Math.max(0.015, blendInSpan)));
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
  let carry = 0; // 0: cầm giáo phía trước, 1: giáo luồn sau lưng (đứng, chạy)
  let draw = 0; // 1 → 0: đang rút giáo từ sau lưng ra trước để vào đòn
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
    if (edgeSide?.isVector3) {
      edgeTo.copy(edgeSide).addScaledVector(axis, -axis.dot(edgeSide));
    } else if (edgeSide === 'trai' || edgeSide === 'phai') {
      edgeTo.crossVectors(Y, axis).multiplyScalar(edgeSide === 'trai' ? 1 : -1);
    } else if (edgeSide === 'vai') {
      edgeTo.set(-0.32, -0.92, 0.2).addScaledVector(axis, -axis.dot(v1.set(-0.32, -0.92, 0.2)));
    } else {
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

  // Chuyển thế: mỗi lần đổi nhịp thì tay và hướng vũ khí nối từ chỗ đang hiện, không nhảy
  const [atNay, atCu, dirNay, dirCu] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  let cheDo = '';
  let noiT = 1;
  let noiDai = 0.1;
  let traiW = 1;
  // Đẩy tay ra cho cán không xuyên thân: đẩy theo đúng hướng đang lún, không ép ra trước ngực (rìu còn phải vòng qua lưng, qua đầu)
  function tranhThan(gripPos, axisDir) {
    if (gripPos.y < 0.3) gripPos.y = 0.3;
    for (let lan = 0; lan < 4; lan++) {
      const mui = gripPos.y + axisDir.y * tipAt;
      if (mui < 0.03) {
        const y = Math.max(-0.95, Math.min(0.95, (0.03 - gripPos.y) / tipAt));
        const ngang = Math.hypot(axisDir.x, axisDir.z) || 1e-5;
        const k = Math.sqrt(1 - y * y) / ngang;
        axisDir.set(axisDir.x * k, y, axisDir.z * k);
      }
      const doc2 = gripPos.y - axisDir.y * buttLen;
      if (doc2 < 0.06) gripPos.y += 0.06 - doc2;
      let sua = false;
      segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      const xet = (rad) => {
        for (let k = 0; k <= 10; k++) {
          ptRod.lerpVectors(segA, segB, k / 10);
          v1.subVectors(capQ, capP);
          const t = clamp01(v2.subVectors(ptRod, capP).dot(v1) / Math.max(1e-5, v1.lengthSq()));
          ptCap.copy(capP).addScaledVector(v1, t);
          const d = ptRod.distanceTo(ptCap);
          if (d >= rad) continue;
          v3.subVectors(ptRod, ptCap);
          if (v3.lengthSq() < 1e-5) v3.set(0, 0, 1).applyQuaternion(chest.getWorldQuaternion(q2));
          v3.normalize();
          gripPos.addScaledVector(v3, (rad - d) * 0.7);
          sua = true;
        }
      };
      for (const [ba, bb, rad] of bodyCapsules.slice(0, 2)) {
        here(ba, capP);
        here(bb, capQ);
        xet(rad * 0.86);
      }
      here(headBone, capP);
      capQ.copy(capP);
      capQ.y += 0.14;
      xet(0.17);
      if (!sua) break;
    }
  }

  const at = new THREE.Vector3();
  const leftGripAt = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const rightHint = new THREE.Vector3(-0.6, -0.4, -0.7);
  const leftHint = new THREE.Vector3();
  const rightKnuckle = new THREE.Vector3();
  const leftKnuckle = new THREE.Vector3();

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const vo = than && !s.dead && (s.move || theNghi) && voW > 0.001 ? kenh : null;
    if (vo && !vo.mau) than.datChan(vo, { w: smooth(voW) * smooth(clamp01(noiMau / 0.26)), run: s.run, groundN: s.groundN, dt });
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
    const release = s.release > 0 ? s.release : 0.2;
    const sweepDur = beat?.sweepDur || 0;
    const stickDur = beat?.stickDur || 0;
    const activeEnd = beat
      ? Math.max(release + sweepDur + stickDur + 0.18, s.until || 0) + BACK_BLEND
      : 0;
    const voDanh = !!(vo && (vo.mau || s.move ? theNghi || s.t <= (s.until || 0.5) : voW > 0.5)); // còn trong nhịp; sau đó thân và vũ khí trôi về thế nghỉ
    const activeBeat = than ? false : !!(beat && s.t < activeEnd);
    const fwdRun = s.backpedal ? 0 : s.run;
    const runClock = (s.idleT || 0) * 10.5;
    draw = id === 'ds_gi' && activeBeat && !than ? (carry > 0 ? carry : Math.max(0, draw - dt / CARRY.ra)) : 0;
    // cfg.bay: dáng trưng bày cho màn mở đầu (hai tay nắm kích chéo trước thân), trong trận không đặt nên không đổi gì
    const bay = !activeBeat && !s.run ? cfg.bay : null;
    carry = id !== 'ds_gi' || activeBeat || voDanh || bay ? 0 : clamp01(carry + dt / CARRY.vao);
    if (!carry) tipFloor = 0;

    // Đọc khung quy chiếu Ngực sống (Spine2) trong hệ tọa độ root:
    // QUY LUẬT GIẢI PHẪU BẤT DI BẤT DỊCH: Mọi điểm đặt tay (at), hướng vũ khí 2 tay và hướng mở khuỷu tay (pole)
    // ĐỀU PHẢI TÍNH TRONG KHÔNG GIAN NGỰC SỐNG (Spine2), giúp hai tay luôn nằm ở mặt trước ngực (chestZ >= +20..38cm)
    // và hai khuỷu tay luôn mở tự nhiên ra hai bên sườn trước — TUYỆT ĐỐI KHÔNG BAO GIỜ xuyên ngực, chọc lưng hay vặn khớp vai!
    palmCenterLocal(right, rPalm);
    palmCenterLocal(left, lPalm);
    thumbAxisLocal(right, rThumb);
    here(chest, chestPos);
    here(right.arm[0], rShPos);
    here(left.arm[0], lShPos);

    const chestQ = root.getWorldQuaternion(q1).invert().multiply(chest.getWorldQuaternion(q2)).clone();
    const fromChestPos = (cx, cy, cz, out) => out.set(cx, cy, cz).applyQuaternion(chestQ).add(chestPos);
    const fromChestDir = (dx, dy, dz, out) => out.set(dx, dy, dz).normalize().applyQuaternion(chestQ).normalize();

    // Vector hướng mở khuỷu tay & đốt ngón tay chuẩn giải phẫu theo lồng ngực (hơi hướng ra ngoài và chếch nhẹ ra trước mặt phẳng lưng +0.26Z)
    fromChestDir(-0.84, -0.5, 0.26, rightHint);
    fromChestDir(-0.42, -0.1, 0.9, rightKnuckle);
    fromChestDir(0.42, -0.1, 0.9, leftKnuckle);

    at.copy(rPalm);
    let twoHand = false;
    let desiredSpan = 0.3;
    let rightThumbSign = 1;
    let wantGripFrac = cfg.grip;
    let curAxeEdge = activeBeat ? beat.edge : null;

    if (id === 'ds_rx') {
      // RÌU XÉO CHUẨN CLIP MẪU 1 (00:00 -> 00:07)
      desiredSpan = isFemale ? 0.21 : 0.24;

      if (activeBeat && sweepDur > 0) {
        twoHand = true;
        wantGripFrac = 0.24;
        const sw = beat.swing || 1;
        const localMaxRad = THREE.MathUtils.degToRad(34);
        const startDy = sw > 0 ? -0.24 : 0.18;
        const endDy = sw > 0 ? 0.34 : -0.08;
        const startCy = sw > 0 ? -0.11 : 0.06;
        const endCy = sw > 0 ? 0.09 : -0.06;
        if (s.t < release) {
          const coil = 1 - (1 - clamp01(s.t / Math.max(0.04, release))) ** 2.2;
          const localAng = -sw * localMaxRad * (0.45 + 0.55 * coil);
          const sA = Math.sin(localAng);
          const cA = Math.cos(localAng);
          fromChestPos(sA * 0.21 - sw * 0.04 * coil, startCy, 0.42, at);
          fromChestDir(sA, startDy, cA, targetDir);
        } else if (s.t <= release + sweepDur) {
          const pB = clamp01((s.t - release) / sweepDur);
          const whipU = 1 - (1 - pB) ** 2.65;
          const localAng = sw * (whipU - 0.5) * 2 * localMaxRad;
          const arch = Math.sin(whipU * Math.PI);
          const sA = Math.sin(localAng);
          const cA = Math.cos(localAng);
          const curCy = THREE.MathUtils.lerp(startCy, endCy, whipU);
          const curDy = THREE.MathUtils.lerp(startDy, endDy, whipU);
          fromChestPos(sA * 0.23, curCy + 0.02 * arch, 0.44 + 0.045 * arch, at);
          fromChestDir(sA, curDy, cA, targetDir);
        } else {
          const holdSpan = 0.11;
          const elapsedAfter = s.t - release - sweepDur;
          const bounce = elapsedAfter < holdSpan ? Math.sin((elapsedAfter / holdSpan) * Math.PI) * 0.075 : 0;
          const after = Math.max(0, elapsedAfter - holdSpan);
          const recovK = smooth(clamp01(after / 0.24));
          twoHand = recovK < 0.55;
          wantGripFrac = THREE.MathUtils.lerp(0.24, 0.34, recovK);
          const endAng = sw * (localMaxRad + bounce);
          fromChestPos(Math.sin(endAng) * 0.21, endCy, 0.435, v1);
          fromChestPos(-0.28, 0.09, 0.22, v2);
          at.copy(v1).lerp(v2, recovK);
          fromChestDir(Math.sin(endAng), endDy - 0.05 * bounce, Math.cos(endAng), v3);
          fromChestDir(-0.56, 0.34, -0.755, v4);
          targetDir.copy(v3).lerp(v4, recovK).normalize();
          if (recovK > 0.5) curAxeEdge = 'vai';
        }
      } else if (activeBeat && beat.slam) {
        const windup = Math.max(0.055, release * 0.16);
        if (s.t < windup) {
          twoHand = true;
          wantGripFrac = 0.24;
          const k = smooth(clamp01(s.t / windup));
          fromChestPos(-0.18 + 0.12 * k, 0.06 + 0.2 * k, 0.34 + 0.05 * k, at);
          fromChestDir(-0.22 * (1 - k), 0.65 + 0.3 * k, 0.68 - 0.36 * k, targetDir);
        } else if (s.t < release) {
          twoHand = true;
          wantGripFrac = 0.24;
          const u = clamp01((s.t - windup) / Math.max(0.08, release - windup));
          if (u < 0.56) {
            const upK = 1 - (1 - u / 0.56) ** 2.0;
            fromChestPos(-0.04, 0.24 + 0.14 * upK, 0.39, at);
            fromChestDir(0.0, 0.95 + 0.03 * upK, 0.31 - 0.08 * upK, targetDir);
          } else {
            // Khi lưng đã gập ngang ~80° (mx_mage_2h_area), trục +Y của Spine2 hướng thẳng ra trước (+Z thế giới) và trục +Z của Spine2 chúc xuống sàn (-Y thế giới),
            // nên đặt tay ở (+0.08Y, +0.42Z) trong không gian Ngực giúp 2 cánh tay luôn vươn thẳng +35..42cm phía trước ngực gập, cán rìu nằm ngang sát gối & đầu rìu cắm sâu 1.75m trước mặt (Clip 1 00:05)!
            const downU = ((u - 0.56) / 0.44) ** 2.15;
            fromChestPos(-0.04, 0.38, 0.39, v1);
            fromChestPos(-0.08, 0.08, 0.42, v2);
            at.copy(v1).lerp(v2, smooth(downU));
            fromChestDir(0.0, 0.98, 0.23, v3);
            fromChestDir(0.02, 0.94, 0.34, v4);
            targetDir.copy(v3).lerp(v4, downU).normalize();
          }
        } else {
          const after = s.t - release;
          const pullUp = after < stickDur ? 0 : smooth(clamp01((after - stickDur) / 0.34));
          const shakeHit = after < stickDur ? Math.sin(after * 130) * 0.015 * (1 - after / stickDur) : 0;
          // Giữ chặt 2 tay lúc rìu găm trong đất vỡ (00:05), vừa nhấc rìu lên là buông tay trái dùng tay phải gác thẳng rìu lên vai (00:06->00:07)!
          twoHand = pullUp < 0.22;
          wantGripFrac = THREE.MathUtils.lerp(0.24, 0.34, pullUp);
          fromChestPos(-0.06 + shakeHit, 0.1 + shakeHit, 0.44, v1);
          fromChestPos(-0.28, 0.09, 0.22, v2);
          at.copy(v1).lerp(v2, pullUp);
          fromChestDir(0.02, 0.95, 0.31, v3);
          fromChestDir(-0.56, 0.34, -0.755, v4);
          if (pullUp > 0.02 && pullUp < 0.98) {
            v3.lerp(v4, pullUp);
            v3.y += Math.sin(pullUp * Math.PI) * 0.55;
            targetDir.copy(v3).normalize();
          } else {
            targetDir.copy(pullUp >= 0.98 ? v4 : v3);
          }
          if (pullUp > 0.45) curAxeEdge = 'vai';
        }
      } else {
        twoHand = false;
        wantGripFrac = 0.34;
        curAxeEdge = 'vai';
        fromChestDir(-0.84, -0.58, 0.14, rightHint);
        fromChestDir(-0.52, 0.24, 0.82, rightKnuckle);
        const bob = fwdRun > 0.08 ? Math.sin(runClock) * 0.022 * fwdRun : Math.sin((s.idleT || 0) * 1.9) * 0.008;
        fromChestPos(-0.285, 0.095 + bob, 0.215, at);
        fromChestDir(-0.56, 0.34 + bob * 0.35, -0.755, targetDir);
      }
    } else if (id === 'ds_gi') {
      // TRƯỜNG THƯƠNG CHUẨN CLIP MẪU 2 (00:00 -> 00:38)
      desiredSpan = isFemale ? 0.28 : 0.32;

      if (activeBeat && beat.mode === 'stab') {
        twoHand = true;
        wantGripFrac = 0.2;
        fromChestDir(-0.74, -0.74, 0.24, rightHint);
        const windup = Math.min(release * 0.44, 0.062);
        const holdStab = 0.085;
        if (s.t < windup) {
          const k = 1 - (1 - clamp01(s.t / Math.max(0.02, windup))) ** 2.1;
          fromChestPos(THREE.MathUtils.lerp(-0.22, -0.23, k), THREE.MathUtils.lerp(0.04, -0.05, k), THREE.MathUtils.lerp(0.18, 0.15, k), at);
          desiredSpan = THREE.MathUtils.lerp(isFemale ? 0.25 : 0.29, isFemale ? 0.3 : 0.34, k);
          fromChestDir(THREE.MathUtils.lerp(0.36, 0.06, k), THREE.MathUtils.lerp(0.28, 0.03, k), 0.92, targetDir);
        } else if (s.t <= release + holdStab) {
          const u = clamp01((s.t - windup) / Math.max(0.045, release - windup));
          const punch = 1 - (1 - u) ** 3.6;
          const maxStabZ = isFemale ? 0.34 : 0.41;
          fromChestPos(THREE.MathUtils.lerp(-0.23, -0.055, punch), THREE.MathUtils.lerp(-0.05, 0.015, punch), THREE.MathUtils.lerp(0.15, maxStabZ, punch), at);
          desiredSpan = THREE.MathUtils.lerp(isFemale ? 0.3 : 0.34, isFemale ? 0.2 : 0.23, punch);
          targetDir.set(THREE.MathUtils.lerp(0.04, 0.01, punch), 0.018, 1).normalize();
        } else {
          const rec = smooth(clamp01((s.t - release - holdStab) / 0.22));
          twoHand = rec < 0.55;
          wantGripFrac = THREE.MathUtils.lerp(0.2, 0.46, rec);
          fromChestPos(-0.055, 0.015, isFemale ? 0.34 : 0.41, v1);
          fromChestPos(-0.31, -0.2, 0.08, v2);
          at.copy(v1).lerp(v2, rec);
          desiredSpan = isFemale ? 0.2 : 0.23;
          v3.set(0.01, 0.018, 1).normalize();
          fromChestDir(0.34, -0.46, 0.82, v4);
          targetDir.copy(v3).lerp(v4, rec).normalize();
        }
      } else if (activeBeat && beat.mode === 'pole_sweep') {
        twoHand = true;
        wantGripFrac = 0.21;
        desiredSpan = isFemale ? 0.21 : 0.24;
        if (s.t < release) {
          const coil = smooth(clamp01(s.t / Math.max(0.04, release)));
          const localAng = THREE.MathUtils.lerp(0.52, 0.86, coil);
          fromChestPos(THREE.MathUtils.lerp(-0.2, -0.15, coil), THREE.MathUtils.lerp(-0.04, 0.12, coil), 0.24, at);
          fromChestDir(Math.sin(localAng), THREE.MathUtils.lerp(0.18, 0.32, coil), Math.cos(localAng), targetDir);
        } else if (s.t <= release + sweepDur) {
          const pB = clamp01((s.t - release) / Math.max(0.08, sweepDur));
          const whipU = 1 - (1 - pB) ** 2.55;
          wantGripFrac = THREE.MathUtils.lerp(0.21, 0.12, whipU); // tay trượt về đốc để cán không chạm sườn
          const localAng = THREE.MathUtils.lerp(0.86, 0.28, whipU);
          const arch = Math.sin(whipU * Math.PI);
          fromChestPos(THREE.MathUtils.lerp(-0.15, -0.23, whipU), THREE.MathUtils.lerp(0.12, -0.06, whipU), 0.24 + 0.04 * arch, at);
          fromChestDir(Math.sin(localAng), THREE.MathUtils.lerp(0.32, -0.18, whipU), Math.cos(localAng), targetDir);
        } else {
          const holdSpan = 0.09;
          const after = Math.max(0, s.t - release - sweepDur - holdSpan);
          const rec = smooth(clamp01(after / 0.22));
          twoHand = rec < 0.4; // giáo ngắn: buông tay trái sớm, trước khi cán trôi khỏi tầm với
          wantGripFrac = THREE.MathUtils.lerp(0.12, 0.46, rec);
          fromChestPos(-0.23, -0.06, 0.24, v1);
          fromChestPos(-0.31, -0.2, 0.08, v2);
          at.copy(v1).lerp(v2, rec);
          fromChestDir(Math.sin(0.28), -0.18, Math.cos(0.28), v3);
          fromChestDir(0.34, -0.46, 0.82, v4);
          targetDir.copy(v3).lerp(v4, rec).normalize();
        }
      } else if (activeBeat && beat.mode === 'spiral_lunge') {
        fromChestDir(-0.72, -0.78, 0.26, rightHint);
        const windup = Math.max(0.15, release * 0.72);
        if (s.t < windup) {
          twoHand = true;
          wantGripFrac = 0.23;
          const u = clamp01(s.t / windup);
          const twirl = -Math.PI * 0.4 + smooth(u) * Math.PI * 2;
          const coneR = 0.22 * Math.sin(clamp01(u * 1.08) * Math.PI * 0.88);
          const cT = Math.cos(twirl);
          const sT = Math.sin(twirl);
          fromChestPos(-0.18 + cT * 0.02, 0.05 + sT * 0.03, 0.24 + 0.03 * Math.sin(u * Math.PI), at);
          desiredSpan = isFemale ? 0.21 : 0.24;
          fromChestDir(0.52 + cT * coneR, 0.42 + sT * (coneR + 0.06), 0.74, targetDir);
          blade.rotation.y = twirl;
        } else if (s.t < release) {
          twoHand = true;
          wantGripFrac = 0.19;
          const u = clamp01((s.t - windup) / Math.max(0.05, release - windup));
          const p = 1 - (1 - u) ** 2.9;
          const maxLungeZ = isFemale ? 0.31 : 0.38;
          fromChestPos(THREE.MathUtils.lerp(-0.18, isFemale ? -0.09 : -0.065, p), THREE.MathUtils.lerp(0.05, 0.01, p), THREE.MathUtils.lerp(0.24, maxLungeZ, p), at);
          desiredSpan = THREE.MathUtils.lerp(isFemale ? 0.21 : 0.24, isFemale ? 0.19 : 0.23, p);
          fromChestDir(0.52, 0.42, 0.74, v1);
          v2.set(0.01, 0.015, 1).normalize();
          targetDir.copy(v1).lerp(v2, p).normalize();
          blade.rotation.y = (1 - p) * Math.PI * 1.6;
        } else {
          const after = s.t - release;
          const recSpan = Math.max(0.22, (s.until || 0.78) - release - stickDur);
          const flU = after < stickDur ? 0 : smooth(clamp01((after - stickDur) / recSpan));
          twoHand = flU < 0.16;
          wantGripFrac = THREE.MathUtils.lerp(0.19, 0.46, smooth(clamp01(flU * 1.35)));
          if (flU < 0.16) {
            fromChestPos(isFemale ? -0.09 : -0.065, 0.01, isFemale ? 0.31 : 0.38, at);
            desiredSpan = isFemale ? 0.19 : 0.23;
            targetDir.set(0.01, 0.015, 1).normalize();
          } else {
            const wU = (flU - 0.16) / 0.84;
            fromChestPos(isFemale ? -0.09 : -0.065, 0.01, isFemale ? 0.31 : 0.38, v1);
            fromChestPos(-0.32, -0.18, 0.06, v2);
            at.copy(v1).lerp(v2, smooth(Math.min(1, wU * 1.3)));
            if (wU < 0.55) {
              const k1 = smooth(wU / 0.55);
              v3.set(0.01, 0.015, 1).normalize();
              fromChestDir(-0.32, -0.28, -0.905, v4);
              targetDir.copy(v3).lerp(v4, k1);
              targetDir.x -= Math.sin(k1 * Math.PI) * 0.55;
              targetDir.normalize();
              if (k1 > 0.45) rightThumbSign = -1;
            } else {
              const k2 = smooth((wU - 0.55) / 0.45);
              fromChestDir(-0.32, -0.28, -0.905, v3);
              fromChestDir(0.34, -0.46, 0.82, v4);
              targetDir.copy(v3).lerp(v4, k2);
              targetDir.x -= Math.sin(k2 * Math.PI) * 0.45;
              targetDir.normalize();
              if (k2 < 0.5) rightThumbSign = -1;
            }
          }
          blade.rotation.y = (1 - flU) * Math.PI * 2;
        }
      } else {
        twoHand = false;
        blade.rotation.y = 0;
        wantGripFrac = 0.46;
        fromChestDir(-0.86, -0.42, -0.28, rightHint);
        fromChestDir(-0.62, -0.15, 0.77, rightKnuckle);
        const breath = Math.sin((s.idleT || 0) * 2.0) * 0.008;
        fromChestPos(-0.31, -0.2 + breath, 0.08, at);
        if (s.backpedal && s.run > 0.08) {
          fromChestDir(0.18, -0.22, 0.958, targetDir);
        } else {
          fromChestDir(0.34, -0.46 + breath * 0.3, 0.82, targetDir);
        }
        if (bay) {
          twoHand = true;
          desiredSpan = bay.span;
          wantGripFrac = bay.nam;
          blade.rotation.y = bay.xoay;
          fromChestDir(-0.8, -0.45, 0.2, rightHint);
          fromChestPos(bay.tay[0], bay.tay[1] + breath, bay.tay[2], at);
          fromChestDir(...bay.huong, targetDir);
        }
        if (carry > 0) {
          // Đốc giáo quét vòng sau lưng sang vai trái, mũi quét sang phải: cán không cắt ngang thân
          const k = smooth(carry);
          wantGripFrac = THREE.MathUtils.lerp(0.46, CARRY.nam, k);
          const hand = carryAt.copy(rShPos).add(v1.set(...CARRY.tay));
          const down = length * (1 - CARRY.nam);
          let sinA = 0.55;
          tipFloor = 0;
          // Lặp vài lượt: góc giáo suy từ độ cao tay (mũi luôn lướt gần đất), rồi dịch tay trước-sau cho cán vừa chạm lưng
          for (let i = 0; i < 6; i++) {
            const c = Math.sqrt(1 - sinA * sinA);
            carryDir.set(Math.sin(CARRY.ngang) * c, -sinA, Math.cos(CARRY.ngang) * c);
            if (s.groundN) {
              v2.copy(s.groundN).applyQuaternion(root.getWorldQuaternion(q1).invert());
              tipFloor = Math.max(-0.45, Math.min(0.45, -(v2.x * carryDir.x + v2.z * carryDir.z) * down / Math.max(0.5, v2.y)));
            }
            sinA = Math.max(0.2, Math.min(0.85, (hand.y - CARRY.ho - tipFloor) / down));
            hand.z += backGap(hand, v4.copy(carryDir).negate(), length * CARRY.nam);
          }
          at.lerp(hand, k);
          tipFloor *= k;
          targetDir.lerp(carryDir, k).normalize();
          v2.set(...CARRY.khuyu).normalize();
          rightHint.lerp(v2, k).normalize();
        }
      }
    } else {
      // Gậy thần Ngũ Hành (ps_gt): khi phất trượng 1 tay (Nhịp 1 & 2), nghiêng nhẹ đầu chim thần ra ngoài vai phải (-0.22X) để không che ngang mặt/trán;
      // khi dộng trượng 2 tay (Nhịp 3), giữ trượng thẳng uy nghiêm cách trước ngực 34..38cm hoàn toàn tách khỏi đầu!
      twoHand = !!(activeBeat && beat.twoHand);
      desiredSpan = isFemale ? 0.14 : 0.17;
      if (twoHand) {
        fromChestPos(-0.02, -0.08, isFemale ? 0.31 : 0.345, at);
        targetDir.set(0.02, 0.965, 0.26).normalize();
      } else if (activeBeat) {
        fromChestPos(-0.31, -0.04, 0.28, at);
        fromChestDir(-0.24, 0.91, 0.34, targetDir);
      } else {
        const breath = Math.sin((s.idleT || 0) * 2.0) * 0.008;
        fromChestPos(-0.28, -0.1 + breath, 0.26, at);
        fromChestDir(-0.12, 0.96, 0.25, targetDir);
      }
      if (at.y < buttLen + 0.13) at.y = buttLen + 0.13;
    }

    if (voDanh) {
      if (vo.mau) {
        at.copy(vo.at);
        targetDir.copy(vo.huong);
        rightHint.copy(vo.khuyuP);
      } else {
        than.quanhThan(vo.t, at);
        than.huong(vo.w, targetDir);
      }
      twoHand = vo.hai > 0.02;
      wantGripFrac = vo.nam;
      desiredSpan = vo.span * (isFemale ? 0.88 : 1);
      curAxeEdge = vo.canh === 'xuoi' ? null : vo.canh;
      blade.rotation.y = 0;
    }
    if (than) {
      const nay = voDanh ? 'danh' : 'nghi'; // giữa các nhịp kênh đã liền mạch, chỉ nối lúc vào đòn và lúc về thế nghỉ
      if (nay !== cheDo) {
        atCu.copy(atNay);
        dirCu.copy(dirNay);
        noiDai = cheDo === '' ? 0 : voDanh ? voVao : 0.22;
        noiT = 0;
        cheDo = nay;
      }
      noiT += dt;
      if (noiT < noiDai && dirCu.lengthSq() > 0.5) {
        const k = smooth(clamp01(noiT / noiDai));
        at.lerpVectors(atCu, at, k);
        targetDir.lerpVectors(dirCu, targetDir, k ** 0.7);
        if (targetDir.lengthSq() < 0.05) targetDir.set(0.3, 0.6, 0.7);
        targetDir.normalize();
      }
      atNay.copy(at);
      dirNay.copy(targetDir);
      smoothDir.copy(targetDir);
      dirReady = true;
      const muonTrai = voDanh ? vo.hai : 0;
      traiW += (muonTrai - traiW) * (1 - Math.exp(-dt * (muonTrai > traiW ? 40 : 14)));
      if (!voDanh && traiW > 0.03 && carry < 0.35) twoHand = true;
    }

    if (draw > 0) {
      // Hướng giáo quay ra trước trước, tay theo sau: đốc giáo vòng ra khỏi lưng chứ không xuyên thân
      const k = smooth(draw);
      twoHand = false;
      at.lerp(carryAt, k);
      targetDir.lerp(carryDir, k * k).normalize();
    }
    setDynamicGripFrac(wantGripFrac, dt, voDanh ? 60 : activeBeat ? 36 : 18);
    rod.userData.twoHandActive = twoHand && (!than || traiW > 0.97);

    if (!dirReady) {
      smoothDir.copy(targetDir);
      dirReady = true;
    } else {
      const rate = id === 'ds_gi' || activeBeat ? 90 : 32;
      if (!than) smoothDir.lerp(targetDir, 1 - Math.exp(-dt * rate)).normalize();
    }
    dir.copy(smoothDir);

    // Đảm bảo điểm nắm tay phải nằm gọn trong tầm với tự nhiên của vai phải
    const rightMaxReach =
      here(right.arm[0], v1).distanceTo(here(right.arm[1], v2)) + v2.distanceTo(here(right.arm[2], v3)) - 0.035 + (carry ? CARRY.voi : 0);
    v1.subVectors(at, rShPos);
    const rDist = v1.length();
    if (rDist > rightMaxReach) {
      at.copy(rShPos).addScaledVector(v1.normalize(), rightMaxReach);
    } else if (rDist < 0.21) {
      if (rDist < 1e-4) v1.set(-0.15, -0.2, 0.95);
      at.copy(rShPos).addScaledVector(v1.normalize(), 0.21);
    }

    const isDeepSlam = id === 'ds_rx' && activeBeat && !!beat?.slam;
    const isBehindBackCarry = carry > 0.5;
    if (voDanh || (than && noiT < noiDai)) tranhThan(at, dir);
    else if (carry < 1) preventRodClip(at, dir, isDeepSlam, isBehindBackCarry);
    rodDir.copy(dir);

    right.close();
    protract(clavs[0], right, at, activeBeat || voDanh ? 0.85 : isBehindBackCarry ? 0.0 : 0.35);
    if (isBehindBackCarry) {
      gripTrailArm(right, at, dir, rightHint, CARRY.bend);
    } else {
      grip(right, at, dir, rightThumbSign, rightHint, 1, rightKnuckle);
      unbend(right, at, rightHint, 1);
    }
    placeRod();

    at.copy(rod.position);
    dir.set(0, 1, 0).applyQuaternion(rod.quaternion);

    if (twoHand) {
      left.close();
      // Ràng buộc đầy đủ cả CẬN TRÊN (leftReach) lẫn CẬN DƯỚI (leftMinReach = |l1 - l2| + 0.15m) tới vai trái:
      // tránh tuyệt đối vùng chết gập khuỷu < 23cm khiến cẳng tay Nam chọc ngược ra sau lưng áo và hụt lòng bàn tay!
      const l1Len = here(left.arm[0], v1).distanceTo(here(left.arm[1], v2));
      const l2Len = v2.distanceTo(here(left.arm[2], v3));
      const wristMargin = id === 'ds_gi' ? 0.095 : 0.068;
      const leftReach = l1Len + l2Len - wristMargin;
      const leftMinReach = Math.max(0.22, Math.abs(l1Len - l2Len) + 0.145);
      here(left.arm[0], lShPos);
      let best = 0.14;
      let bestScore = Infinity;
      for (let t = desiredSpan; t >= 0.09; t -= 0.02) {
        const d = v2.copy(at).addScaledVector(dir, t * side).distanceTo(lShPos);
        if (d >= leftMinReach && d <= leftReach) {
          best = t;
          bestScore = 0;
          break;
        }
        const err = d < leftMinReach ? leftMinReach - d : d - leftReach;
        if (err < bestScore) {
          bestScore = err;
          best = t;
        }
      }
      slide = slide < 0 ? best : slide + (best - slide) * (1 - Math.exp(-dt * 24));
      const curLDist = v2.copy(at).addScaledVector(dir, slide * side).distanceTo(lShPos);
      if (curLDist > leftReach + 0.004 || curLDist < leftMinReach - 0.004) slide = best;

      protract(clavs[1], left, v2.copy(at).addScaledVector(dir, slide * side), 1);
      // Hướng tiếp tuyến mặt trước ngực (trái +X, lên +Y trong Spine2) để kéo tay phải sang gần vai trái MÀ KHÔNG KÉO LÙI VÀO NGỰC!
      const chestLeftAxis = new THREE.Vector3(1, 0.35, 0.15).normalize().applyQuaternion(chestQ);
      for (let pass = 0; pass < (voDanh ? 8 : 5); pass++) {
        here(left.arm[0], lShPos);
        const lDist = v2.copy(at).addScaledVector(dir, slide * side).distanceTo(lShPos);
        const nheW = than ? clamp01(traiW * 1.4) : 1;
        const far = (lDist - leftReach) * nheW;
        const tooNear = (leftMinReach - lDist) * nheW;
        // Hai tay phải ở trước mặt ngực (tính theo ngực đang xoay), nếu không cẳng tay trái vùi vào thân
        let lun = 0;
        if (voDanh && !vo.mau && id === 'ds_rx' && pass < 4 && v2.y < lShPos.y + 0.06) {
          here(chest, v3);
          lun = (0.29 - v1.subVectors(v2, v3).dot(chestFwdRoot)) * nheW;
          const lunPhai = 0.24 - v1.subVectors(at, v3).dot(chestFwdRoot);
          lun = Math.max(lun, lunPhai * nheW);
          if (lun > 0.001) at.addScaledVector(chestFwdRoot, Math.min(lun, 0.3));
        }
        if (far <= 0.001 && tooNear <= 0.001 && lun <= 0.004) break;
        if (far > 0.001) {
          // Kéo tiếp tuyến ngang trước ngực về phía vai trái trước (tránh kéo thẳng -Z đâm vào ngực bị preventRodClip đẩy bật lại!)
          v3.copy(lShPos).sub(v2);
          const intoChest = v3.dot(chestFwdRoot);
          if (intoChest < -0.05) v3.addScaledVector(chestFwdRoot, -intoChest * 0.75);
          if (v3.lengthSq() < 1e-4) v3.copy(chestLeftAxis);
          v3.normalize();
          at.addScaledVector(v3, far + 0.012);
        } else if (tooNear > 0.001) {
          v3.subVectors(v2, lShPos);
          if (v3.dot(chestFwdRoot) < 0.1) v3.addScaledVector(chestFwdRoot, 0.25);
          v3.y = Math.min(v3.y, -0.08);
          v3.normalize();
          at.addScaledVector(v3, tooNear + 0.01);
        }
        here(right.arm[0], rShPos);
        v1.subVectors(at, rShPos);
        const rD = v1.length();
        if (rD < 0.21) {
          if (rD < 1e-4) v1.set(-0.12, -0.2, 0.95);
          at.copy(rShPos).addScaledVector(v1.normalize(), 0.21);
        } else if (rD > rightMaxReach) {
          at.copy(rShPos).addScaledVector(v1.normalize(), rightMaxReach);
        }
        if (voDanh) tranhThan(at, rodDir);
        else preventRodClip(at, rodDir, isDeepSlam);
        grip(right, at, rodDir, 1, rightHint, 1, rightKnuckle);
        unbend(right, at, rightHint, 1);
        placeRod();
        at.copy(rod.position);
        dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
      }

      // Vector mở khuỷu tay trái luôn hướng ra ngoài sườn trái theo hệ tọa độ Ngực sống (Spine2) -> xóa tận gốc lỗi khuỷu tay chìm vào bụng/ngực!
      leftGripAt.copy(at).addScaledVector(dir, slide * side);
      if (vo?.mau && voDanh) leftHint.copy(vo.khuyuT);
      else if (voDanh) fromChestDir(0.86, -0.3, 0.42, leftHint);
      else fromChestDir(0.84, -0.48, 0.28, leftHint);
      const leftThumbSign = id === 'ds_gi' && dir.dot(v1.set(1, 0, 0).applyQuaternion(chestQ)) < -0.25 ? -1 : cfg.thumb ?? -1;
      const tayTrai = than ? traiW : 1;
      grip(left, leftGripAt, dir, leftThumbSign, leftHint, tayTrai, leftKnuckle);
      unbend(left, leftGripAt, leftHint, tayTrai);
      // Chốt cuối: lòng bàn tay trái còn cách cán thì kéo cán về phía tay (tay không rời cán dù chỉ một khung hình)
      for (let k = 0; voDanh && tayTrai > 0.97 && k < 4; k++) {
        palmAt(left, v1).sub(leftGripAt);
        v1.addScaledVector(dir, -v1.dot(dir));
        if (v1.length() < 0.02) break;
        at.add(v1);
        tranhThan(at, dir);
        grip(right, at, dir, 1, rightHint, 1, rightKnuckle);
        unbend(right, at, rightHint, 1);
        placeRod();
        at.copy(rod.position);
        dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
        leftGripAt.copy(at).addScaledVector(dir, slide * side);
        grip(left, leftGripAt, dir, leftThumbSign, leftHint, tayTrai, leftKnuckle);
        unbend(left, leftGripAt, leftHint, tayTrai);
      }
    } else {
      slide = -1;
      if ((id === 'ds_gi' || id === 'ds_rx') && !isFemale) left.close();
      mocap?.clampWrist(left.arm[1], left.hand, left.mid1, 0.73);
    }

    if (than) {
      ikThan.gioiHanXoan(right.arm, 1.15);
      ikThan.gioiHanXoan(left.arm, 1.15);
    }

    if (id === 'ds_rx') {
      turnBlade(dt, curAxeEdge);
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
    // Quãng đường nhịp đánh vừa bước (theo hướng người chơi đang nhìn), đọc xong thì xóa
    layBuoc(out) {
      if (!kenhMau.buoc) return false;
      out.copy(kenhMau.buoc).multiplyScalar(root.scale.x);
      kenhMau.buoc.set(0, 0, 0);
      return out.lengthSq() > 1e-10;
    },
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
          return b && (b.mode === 'stab' || b.mode === 'spiral_lunge') ? b.thrustPitch : null;
        }
      : undefined,
  };
}

export default ['ds_gi', 'ps_gt', 'ds_rx', 'ttb_kich'].map((id) => ({ id, rieng: !!MODELS[id].kieu, load: () => load(id), make: (a) => make(id, a) }));
