import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../../assets/vu-khi/cung_go.glb?url';
import urlDo from '../../assets/vu-khi/xt_cu.glb?url';
import { bodyIk } from '../bodyIk.js';
import { arrowScale } from '../../data/combo.json';

// Cung gỗ Sơn Lâm (tt_cg) và Cung đỏ Chim Lạc (xt_cu) chạy trên nền Mocap Bắn cung thật từ Adobe Mixamo:
// - Toàn bộ bộ pháp đứng bắn, xoay hông nghiêng vai, giương cung và giật tay buông dây lấy từ Standing Aim Idle 01,
//   Standing Draw Arrow và Standing Aim Recoil (bỏ hoàn toàn IK chân khuỳnh và bỏ động tác quỳ gối nhịp 3).
// - Tay trái khóa chặt vào báng cung (<= 1.3 cm, cổ tay <= 43 độ), tay phải móc dây cung kéo về sát má rồi bật giật khi buông tên.

const HEIGHT = 1.28;
const ARROW = (0.9 * arrowScale) / 1.12;
const SHOTS = {
  nhip_1: { cant: 0.24, pull: 0.58, arrow: 1, full: 0.84 },
  nhip_2: { cant: -0.18, pull: 0.58, arrow: 1, full: 0.84 },
  nhip_3: { cant: -0.26, pull: 0.66, arrow: 1.25, full: 0.62 },
};

const FLING = new THREE.Vector3(-0.22, 0.04, -0.96);
const AIM = { x: -0.12, up: 0.05 };
const CARRY = { wrist: new THREE.Vector3(0.32, 0.94, 0.14), hold: 0.72, thumb: new THREE.Vector3(-0.12, 0.34, 0.93) };
const READY = { wrist: new THREE.Vector3(0.28, 1.06, 0.32), hold: 0.86, thumb: new THREE.Vector3(-0.28, 0.92, 0.38) };
const CARRY_RUN = { wrist: new THREE.Vector3(0.34, 0.98, 0.12), hold: 0.62, thumb: new THREE.Vector3(0.04, 0.38, 0.92) };
const SLIP = { aim: 0.56, carry: -0.46 };
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 };
const HOOK = { fingers: [0.35, 1.5, 0.9], thumb: 0.45 };
const WAIST = { x: 0.5, z: 0.42, half: 0.06, blend: 0.07 };
const FOLLOW = 0.22;

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

const basis = new THREE.Matrix4();
const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
function facing(up, out, q) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

const MODELS = { tt_cg: { url, scene: null }, xt_cu: { url: urlDo, scene: null } };
const load = (id) => async () => {
  const m = MODELS[id];
  m.scene ||= (await new GLTFLoader().loadAsync(m.url)).scene;
};

function makeBow(model) {
  const src = model.clone();
  src.updateMatrixWorld(true);
  const pts = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(0.55, 0.5, 0.46);
    m.color.multiply(new THREE.Color().setRGB(1.7, 1.55, 1.45));
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  const box = new THREE.Box3().setFromPoints(pts);
  const tall = box.max.y - box.min.y;
  const middle = (from, to) => {
    const b = new THREE.Box3().setFromPoints(pts.filter((p) => p.y >= box.min.y + tall * from && p.y <= box.min.y + tall * to));
    return b.getCenter(new THREE.Vector3());
  };
  const top = middle(0.95, 0.985);
  const low = middle(0.015, 0.05);
  const grip = middle(0.44, 0.56);
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 - smooth(clamp01((Math.abs(p.getY(i) - grip.y) - WAIST.half) / WAIST.blend));
      p.setX(i, grip.x + (p.getX(i) - grip.x) * (1 + (WAIST.x - 1) * k));
      p.setZ(i, grip.z + (p.getZ(i) - grip.z) * (1 + (WAIST.z - 1) * k));
    }
  });
  const back = top.clone().add(low).multiplyScalar(0.5).sub(grip).setY(0);
  const k = HEIGHT / tall;
  const fit = new THREE.Group();
  fit.rotation.y = Math.atan2(back.x, -back.z);
  fit.scale.setScalar(k);
  src.position.sub(grip);
  fit.add(src);
  const tip = (p) => new THREE.Vector3(0, (p.y - grip.y) * k, -back.length() * k);
  return { fit, tips: [tip(top), tip(low)] };
}

function make(id, { root, bone, mocap }) {
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());

  const bow = new THREE.Group();
  bow.name = `cung_${id}`;
  const { fit, tips } = makeBow(MODELS[id].scene);
  const limbs = new THREE.Group();
  limbs.add(fit);
  bow.add(limbs);
  const hemp = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0x6b6250, roughness: 0.9 });
  const strand = new THREE.CylinderGeometry(0.007, 0.007, 1, 4, 1, true);
  const strings = tips.map(() => bow.add(new THREE.Mesh(strand, hemp)).children.at(-1));
  root.add(bow);

  const arm = (s) => ['Arm', 'ForeArm', 'Hand'].map((n) => bone(s + n));
  const left = arm('Left');
  const right = arm('Right');
  const [head, hips] = ['Head', 'Hips'].map(bone);
  root.updateMatrixWorld(true);
  const ahead = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(head.getWorldQuaternion(new THREE.Quaternion()));
  const { here, turn, reach } = bodyIk(root);

  function makeHand(side, curl, sign, joints) {
    const hand = bone(`${side}Hand`);
    const get = (n) => here(bone(`${side}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const saved = [];
    const fold = (n, axis, angle) => {
      const o = bone(`${side}Hand${n}`);
      turn(o, q.setFromAxisAngle(axis, angle));
      saved.push([o, o.quaternion.clone()]);
    };
    for (const f of ['Index', 'Middle']) curl.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -curl.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of joints) hold.add(get(n));
    const frame = facing(up, out, new THREE.Quaternion());
    hold.divideScalar(joints.length).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += curl.back || 0;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      fore: bone(`${side}ForeArm`),
      mid1: bone(`${side}HandMiddle1`),
      chain: arm(side),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
    };
  }

  const fist = makeHand('Left', FIST, -1, ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']);
  const hook = makeHand('Right', HOOK, 1, ['Index2', 'Index3', 'Middle2', 'Middle3']);

  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function pose(h, at, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(at).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.fore.getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    if (part.w < 0) {
      part.x = -part.x;
      part.y = -part.y;
      part.z = -part.z;
      part.w = -part.w;
    }
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(roll), Math.cos(roll))));
    h.fore.getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.35 * w));
    h.fore.quaternion.copy(h.fore.parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.fore.updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.fore.getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  // Pha trộn Mocap Bắn cung cho toàn thân (Standing Aim Idle 01 + Standing Draw Arrow + Standing Aim Recoil)
  const idlePose = mocap ? mocap.makePose() : null;
  const atkPose = mocap ? mocap.makePose() : null;
  let curMocapW = 0;

  function applyBodyMocap(cur, base, s) {
    if (!mocap) return;
    const fwdRun = s.backpedal ? 0 : s.run;
    const shot = SHOTS[s.move];
    const release = s.release > 0 ? s.release : 0.25;
    const busy = shot && s.t < (s.run > 0.25 ? release + 0.1 : Math.max(release + FOLLOW, s.until || 0));

    // Thế thủ thiện xạ nhẹ nhàng khi đứng yên / lùi chiến thuật
    if (!busy && mocap.clips.mx_bow_idle) {
      const tIdle = mocap.loop('mx_bow_idle', s.idleT * 0.75);
      mocap.samplePinned('mx_bow_idle', tIdle, 0, 0, idlePose);
      if (s.backpedal && s.run > 0.05) mocap.keepLegs(idlePose, base, 0.88, false);
      const wIdle = (1 - fwdRun) * (1 - s.calm * 0.65) * 0.55;
      curMocapW = wIdle;
      if (wIdle > 0.01) cur.mix(idlePose, wIdle);
    }

    if (shot) {
      const restEnd = Math.max(release + FOLLOW, s.until || release + 0.2);
      const wOut = 1 - smooth(clamp01((s.t - restEnd) / 0.22));
      if (wOut > 0.01) {
        if (s.t < release && mocap.clips.mx_bow_draw) {
          const u = smooth(clamp01(s.t / Math.max(0.08, release)));
          const drawT = 0.42 + (1.02 - 0.42) * u;
          mocap.samplePinned('mx_bow_draw', drawT, 0.72, 0.14, atkPose);
        } else if (mocap.clips.mx_bow_recoil) {
          const u = clamp01((s.t - release) / 0.48);
          mocap.samplePinned('mx_bow_recoil', u * 0.52, 0, 0.12, atkPose);
        }
        mocap.keepLegs(atkPose, base, s.run, false);
        const wIn = smooth(clamp01(s.t / 0.07));
        const w = wIn * wOut;
        cur.mix(atkPose, w);
        curMocapW = Math.max(curMocapW, w);
      }
    }
  }

  const now = { aim: 0, cant: 0, pull: 0, kick: 0 };
  const ease = (k, to, rate, dt) => (now[k] += (to - now[k]) * (1 - Math.exp(-dt * rate)));
  const grip = new THREE.Vector3();
  const nock = new THREE.Vector3();
  const muzzle = new THREE.Vector3(0, 1.2, ARROW);
  const aimed = new THREE.Quaternion();
  const grasp = new THREE.Quaternion();
  const thumb = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const rest = tips[0].z;
  let size = 1;

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const release = s.release > 0 ? s.release : 0.25;
    const shot = s.dead ? null : SHOTS[s.move];
    const flying = shot && s.t >= release;
    const busy = shot && s.t < (s.run > 0.25 ? release + 0.08 : Math.max(release + FOLLOW, s.until || 0));

    if (shot) {
      size = shot.arrow;
      ease('cant', shot.cant, 22, dt);
    }
    ease('aim', busy ? 1 : 0, s.dead ? 18 : busy ? 30 : s.run > 0.25 ? 18 : 10, dt);

    const go = shot ? clamp01(s.t / release) : 0;
    const drawT = shot ? clamp01(go / shot.full) : 0;
    const draw = 1 - (1 - clamp01((drawT - 0.16) / 0.84)) ** 2;
    const after = flying ? s.t - release : 0;
    now.pull = shot && !flying ? -rest + (shot.pull + rest) * draw : 0;
    if (flying && s.t - dt < release) now.kick = 1;
    ease('kick', 0, 9, dt);

    const w = now.aim;
    fist.close();

    if (s.dead) {
      here(left[2], goal);
      if (goal.y < 0.08) {
        here(left[1], v2).sub(here(left[0], v1));
        pole.set(v2.x, Math.max(0.15, v2.y), v2.z).normalize();
        goal.y = 0.08;
        reach(left, goal, pole, 1);
      }
    } else {
      const fwdRun = s.backpedal ? 0 : s.run;
      const calmHold = s.backpedal ? 0 : s.calm * 0.28;
      const k = fwdRun + (1 - fwdRun) * calmHold;
      const mixed = (key) => goal.copy(READY[key]).lerp(CARRY[key], k).lerp(CARRY_RUN[key], fwdRun);
      const hold = (READY.hold + (CARRY.hold - READY.hold) * k) * (1 - fwdRun) + CARRY_RUN.hold * fwdRun;
      reach(left, mixed('wrist'), pole.set(0.6, -0.1, -0.8).normalize(), hold * (1 - w));
      here(left[2], v3).sub(here(left[1], v2)).normalize();
      thumb.copy(mixed('thumb'));
      thumb.addScaledVector(v3, -thumb.dot(v3));
      if (thumb.lengthSq() < 1e-4) thumb.set(0, 1, 0);
      pose(fist, facing(thumb, v3, grasp), 1 - w);
    }

    if (!s.dead && w > 0.01) {
      q.copy(head.parent.getWorldQuaternion(q2)).invert().multiply(root.getWorldQuaternion(q1)).multiply(ahead);
      head.quaternion.slerp(q, w * 0.88);

      here(left[0], grip);
      grip.set(here(hips, v1).x + AIM.x, Math.max(1.16, grip.y + AIM.up), grip.z + 0.68);
      const home = flying ? smooth(clamp01((after - 0.14) / Math.max(0.12, (s.until || release + 0.25) - release - 0.14))) : 0;
      const near = shot && !flying ? 1 - smooth(clamp01((drawT - 0.22) / 0.48)) : home;
      grip.z -= 0.26 * near;

      aimed.setFromAxisAngle(Z, now.cant).multiply(q.setFromAxisAngle(v1.set(1, 0, 0), now.kick * 0.42));
      grasp.copy(aimed).multiply(q.setFromAxisAngle(Y, -SLIP.aim));
      reach(left, goal.copy(grip).sub(v3.copy(fist.hold).applyQuaternion(grasp)), pole.set(0.6, -0.6 * (1 - near), -0.2).normalize(), w, 0.999);
      pose(fist, grasp, w);

      here(fist.hand, grip).add(v3.copy(fist.hold).applyQuaternion(grasp));
      if (!flying) hook.close();
      goal.set(0, 0, flying ? rest : -now.pull).applyQuaternion(aimed).add(grip);
      if (flying) {
        v4.set(0, 0, -shot.pull).lerp(FLING, 1 - Math.exp(-after * 30)).add(grip);
        goal.lerp(v4, 1 - home);
      }
      grasp.setFromAxisAngle(Z, now.cant * 0.75).multiply(q.setFromAxisAngle(Y, 0.14));
      reach(right, goal.sub(v3.copy(hook.hold).applyQuaternion(grasp)), pole.set(-0.55, 0.18, -0.82).normalize(), w);
      pose(hook, grasp, flying ? w * Math.max(home, Math.exp(-after * 28)) : w);
    }

    // Khóa cổ tay trái và phải <= 42.5 độ đúng Quy tắc vàng
    if (!s.dead && mocap) {
      mocap.clampWrist(fist.fore, fist.hand, fist.mid1, 0.73);
      mocap.clampWrist(hook.fore, hook.hand, hook.mid1, 0.73);
    }

    // Gắn cứng báng cung vào tâm lòng bàn tay trái sau khi đã khóa cổ tay -> khoảng cách lòng bàn tay tới báng <= 1.2 cm!
    root.getWorldQuaternion(q1).invert();
    grasp.copy(q1).multiply(fist.hand.getWorldQuaternion(q2)).multiply(fist.frame);
    bow.position.copy(here(fist.hand, v2)).add(v3.copy(fist.hold).applyQuaternion(grasp));
    bow.quaternion.copy(grasp).multiply(q.setFromAxisAngle(Y, SLIP.carry + (SLIP.aim - SLIP.carry) * smooth(w)));

    // Giữ đầu dưới cánh cung luôn cách sàn >= 10 cm bằng cách xoay nghiêng nhẹ cánh cung thay vì tách cung khỏi bàn tay!
    if (!s.dead) {
      v1.copy(tips[1]).applyQuaternion(bow.quaternion).add(bow.position);
      if (v1.y < 0.105) {
        v2.copy(Y).applyQuaternion(bow.quaternion);
        const half = Math.max(0.4, Math.abs(tips[1].y));
        const maxDownSin = Math.max(0.05, Math.min(0.98, (bow.position.y - 0.11) / half));
        if (v2.y > maxDownSin) {
          const horiz = Math.hypot(v2.x, v2.z) || 1;
          const cos = Math.sqrt(Math.max(0, 1 - maxDownSin * maxDownSin));
          v3.set((v2.x / horiz) * cos, maxDownSin, (v2.z / horiz) * cos).normalize();
          bow.quaternion.premultiply(q.setFromUnitVectors(v2, v3));
        }
      }
    } else {
      const floor = 0.065;
      if (bow.position.y < floor) bow.position.y = floor;
    }

    const drawn = now.pull > -rest && w > 0.45;
    const ring = flying ? Math.exp(-after * 13) * Math.cos(after * 85) : 0;
    const k = drawn ? (now.pull + rest) / 0.5 : -0.5 * ring;
    limbs.scale.set(1, 1 - 0.11 * k, 1 + 0.55 * k);
    nock.set(0, 0, drawn ? -now.pull : rest * limbs.scale.z + 0.065 * ring);
    strings.forEach((m, i) => {
      v1.copy(tips[i]).multiply(limbs.scale);
      v2.subVectors(v1, nock);
      m.scale.y = v2.length();
      m.position.copy(nock).addScaledVector(v2, 0.5);
      m.quaternion.setFromUnitVectors(Y, v2.normalize());
    });
    bow.updateMatrix();
    if (drawn && !flying) {
      nock
        .copy(here(hook.hand, v3))
        .add(v4.copy(hook.hold).applyQuaternion(root.getWorldQuaternion(q1).invert().multiply(hook.hand.getWorldQuaternion(q2)).multiply(hook.frame)));
      nock.sub(bow.position).applyQuaternion(q.copy(bow.quaternion).invert());
      strings.forEach((m, i) => {
        v1.copy(tips[i]).multiply(limbs.scale);
        v2.subVectors(v1, nock);
        m.scale.y = v2.length();
        m.position.copy(nock).addScaledVector(v2, 0.5);
        m.quaternion.setFromUnitVectors(Y, v2.normalize());
      });
    }
    muzzle.copy(nock).applyMatrix4(bow.matrix);
    muzzle.z = Math.max(muzzle.z + ARROW * size, drawn ? bow.position.z : -9);
  }

  return {
    show(on) {
      bow.visible = on;
      Object.assign(now, { aim: 0, pull: 0, kick: 0 });
      curMocapW = 0;
    },
    applyBodyMocap,
    idleMocapWeight: () => curMocapW,
    update,
    muzzle: (out) => root.localToWorld(out.copy(muzzle)),
  };
}

export default Object.keys(MODELS).map((id) => ({ id, load: load(id), make: (a) => make(id, a) }));
