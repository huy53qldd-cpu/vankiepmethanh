import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../../assets/vu-khi/cung_go.glb?url';
import urlDo from '../../assets/vu-khi/xt_cu.glb?url';
import { bodyIk } from '../bodyIk.js';
import { arrowScale } from '../../data/combo.json';

// Cung gỗ của Tán tu (tt_cg, GDD 5.2.1). Tay trái cầm cung, tay phải kéo dây; mũi tên là hiệu ứng tt_cg_attack.
// Nhịp 1 nghiêng cung sang phải, nhịp 2 sang trái, nhịp 3 hạ gối kéo căng hết cỡ. Đang chạy thì chân giữ nhịp chạy, không hạ gối.
// Tay trái nắm chặt báng, cung gắn cứng vào nắm tay: cổ tay xoay thế nào cung xoay thế ấy.
// Tọa độ theo nhân vật, chưa nhân SCALE của hero.js: x+ bên trái, y+ lên, z+ phía trước.

const HEIGHT = 1.3; // m, từ đầu cánh này tới đầu cánh kia
const ARROW = (0.9 * arrowScale) / 1.12; // dài mũi tên thường: 6 lần bán kính 0,15 m, nhân cỡ hình
// Tư thế chuẩn (HUY 2026-12-08): lưng thẳng đứng, đứng nghiêng người, tay trái duỗi căng hết cỡ về phía đích, ngực trái ưỡn căng,
// trọng tâm dồn về chân sau. Buông dây thì tay phải văng ra sau, ngực mở thêm, chân trước dậm xuống; lưng vẫn thẳng.
// cant: nghiêng cung (radian, dương là ngọn cung sang phải nhân vật); pull: dây lùi sau báng cung bao xa (m)
// arrow: cỡ mũi tên; kneel: hạ gối; from: cung đi vòng qua đâu trước khi tới chỗ ngắm; step: chân trước nhấc lên dậm xuống (m)
// load, fire: hông dời về sau bao nhiêu khi kéo và khi buông (m); full: kéo căng hết cỡ ở phần nào của lúc kéo, còn lại là ghì giữ
const SHOTS = {
  nhip_1: { cant: 0.35, pull: 0.63, arrow: 1, kneel: 0, from: new THREE.Vector3(0.1, -0.36, 0), step: 0.16, load: -0.22, fire: -0.15, full: 0.85 },
  nhip_2: { cant: -0.2, pull: 0.63, arrow: 1, kneel: 0, from: new THREE.Vector3(0, 0.28, 0), step: 0.1, load: -0.22, fire: -0.15, full: 0.85 },
  nhip_3: { cant: -0.3, pull: 0.7, arrow: 1.25, kneel: 1, from: new THREE.Vector3(0, 0.4, 0), step: 0, load: -0.14, fire: -0.22, full: 0.5 },
};
const CROUCH = 0.14; // m, hông hạ khi đứng tấn
const FLING = new THREE.Vector3(-0.25, 0.02, -1.22); // tay phải văng ra đâu khi buông dây, tính từ báng cung lúc ngắm
const AIM = { x: -0.15, up: 0.07 }; // đường tên: lệch bên so với hông, cao hơn vai trái (m)
const TWIST = -1.35; // ngực quay sang phải để vai trái hướng về đích
const CHEST = { at: new THREE.Vector3(0.085, 1.33, 0.1), r: 0.15, out: 0.04, right: 0.35 }; // ngực trái căng lên: tâm, bán kính, độ phồng (m); ngực phải theo bao nhiêu phần
const DROP = 0.36; // m, hông hạ xuống khi quỳ
// Khi không bắn: cổ tay trái ở đâu, giữ theo bao nhiêu phần (còn lại tay đung đưa theo thân), ngón cái (ngọn cung) chĩa về đâu
const CARRY = { wrist: new THREE.Vector3(0.34, 0.9, 0.1), hold: 0.75, thumb: new THREE.Vector3(-0.1, 0.25, 1) };
const READY = { wrist: new THREE.Vector3(0.3, 1.02, 0.3), hold: 0.9, thumb: new THREE.Vector3(-0.35, 1, 0.35) };
const CARRY_RUN = { wrist: new THREE.Vector3(0.36, 0.95, 0.08), hold: 0.6, thumb: new THREE.Vector3(0.05, 0.3, 1) };
// Cung xoay trong nắm tay bao nhiêu quanh báng, để dây không cắt vào cẳng tay (dương: dây lệch về phía lòng bàn tay)
const SLIP = { aim: 0.6, carry: -0.5 };
// Ngón tay gập ở 3 khớp (radian) và ngón cái
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 }; // back: báng lùi về phía lòng bàn tay (m)
const HOOK = { fingers: [0.35, 1.5, 0.9], thumb: 0.45 };
// Báng thắt lại cho vừa lòng bàn tay: còn bao nhiêu phần bề ngang, bề dày; nửa chiều dài đoạn thắt (m)
const WAIST = { x: 0.5, z: 0.42, half: 0.06, blend: 0.07 };
const FOLLOW = 0.2; // giây giữ thế sau khi buông dây

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
// Hệ trục có +Y theo up, +Z gần out nhất
const basis = new THREE.Matrix4();
const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
function facing(up, out, q) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

// Hai cây cung dùng chung một bộ dáng bắn: cung gỗ của Tán tu (tt_cg) và cung sơn đỏ đầu chim Lạc của Xạ tiễn (xt_cu)
const MODELS = { tt_cg: { url, scene: null }, xt_cu: { url: urlDo, scene: null } };
const load = (id) => async () => {
  const m = MODELS[id];
  m.scene ||= (await new GLTFLoader().loadAsync(m.url)).scene;
};

// Đưa model về: báng cung ở gốc, ngọn cung +Y, lưng cung +Z. Tự dò theo hình nên model quay hướng nào quanh trục đứng cũng được.
function makeBow(model) {
  const src = model.clone();
  src.updateMatrixWorld(true);
  const pts = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    // Tự sáng nhẹ như thân nhân vật (hero.js)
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

function make(id, { root, bone, isFemale = false }) {
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());

  const bow = new THREE.Group();
  const { fit, tips } = makeBow(MODELS[id].scene);
  const limbs = new THREE.Group(); // co giãn khi kéo dây, giả cánh cung uốn
  limbs.add(fit);
  bow.add(limbs);
  const hemp = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0x6b6250, roughness: 1 });
  const strand = new THREE.CylinderGeometry(0.007, 0.007, 1, 4, 1, true);
  const strings = tips.map(() => bow.add(new THREE.Mesh(strand, hemp)).children.at(-1));
  root.add(bow);

  const arm = (s) => ['Arm', 'ForeArm', 'Hand'].map((n) => bone(s + n));
  const leg = (s) => ['UpLeg', 'Leg', 'Foot'].map((n) => bone(s + n));
  const left = arm('Left');
  const right = arm('Right');
  const legs = [leg('Left'), leg('Right')];
  const spine = ['Spine', 'Spine1', 'Spine2'].map(bone);
  const [head, hips] = ['Head', 'Hips'].map(bone);
  // Đầu nhìn thẳng, lấy từ dáng đứng gốc
  root.updateMatrixWorld(true);
  const ahead = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(head.getWorldQuaternion(new THREE.Quaternion()));
  const { here, turn, reach, upright } = bodyIk(root, [hips, ...spine]);
  // Ngực căng: đẩy nhẹ mặt áo trước ngực
  let skin;
  root.traverse((o) => o.isSkinnedMesh && (skin = o));
  {
    const pos = skin.geometry.attributes.position;
    const push = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v1.fromBufferAttribute(pos, i);
      if (v1.z < 0) continue;
      const near = (side) => smooth(clamp01(1 - v2.copy(CHEST.at).setX(CHEST.at.x * side).distanceTo(v1) / CHEST.r));
      const k = Math.max(near(1), near(-1) * CHEST.right) * smooth(clamp01(v1.z / 0.06)) * CHEST.out;
      push.set([0, k * 0.3, k], i * 3);
    }
    skin.geometry.morphAttributes.position = [new THREE.BufferAttribute(push, 3)];
    skin.geometry.morphTargetsRelative = true;
    skin.updateMorphTargets();
  }
  // Bàn tay: gập ngón quanh báng (hoặc quanh dây), rồi ghi lại hệ trục của nắm tay.
  // Hệ trục: +Y về phía ngón cái, +Z từ cổ tay ra khớp ngón. hold: tâm nắm tay tính từ cổ tay, theo hệ trục đó.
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
    return { hand, fore: bone(`${side}ForeArm`), frame, back: frame.clone().invert(), hold, close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)) };
  }
  const fist = makeHand('Left', FIST, -1, ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']);
  const hook = makeHand('Right', HOOK, 1, ['Index2', 'Index3', 'Middle2', 'Middle3']);
  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  // Xoay bàn tay về hệ trục at (theo nhân vật). Cẳng tay vặn theo một nửa như tay người
  function pose(h, at, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(at).multiply(h.back);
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

  const now = { aim: 0, cant: 0, kneel: 0, pull: 0, kick: 0, shift: 0, stance: 0, chest: 0 };
  const ease = (k, to, rate, dt) => (now[k] += (to - now[k]) * (1 - Math.exp(-dt * rate)));
  const grip = new THREE.Vector3();
  const nock = new THREE.Vector3();
  const muzzle = new THREE.Vector3(0, 1.2, ARROW);
  const aimed = new THREE.Quaternion();
  const grasp = new THREE.Quaternion();
  const thumb = new THREE.Vector3();
  const foot = new THREE.Quaternion();
  const feet = new Map(legs.map((l) => [l, new THREE.Quaternion()]));
  const pole = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const rest = tips[0].z;
  let size = 1;
  let lift = 0; // chân trước đang nhấc: 0 chạm đất, 1 cao nhất

  // Đứng tấn (stance) và quỳ (kneel): hông hạ, dời theo đà; hai bàn chân bám đất. Quỳ: chân trái co phía trước, gối phải gần chạm đất
  function plant() {
    const kneel = now.kneel;
    const w = Math.max(now.stance, kneel);
    if (w < 0.01) return;
    here(hips, goal);
    goal.y -= Math.max(CROUCH * now.stance, DROP * kneel);
    goal.z += now.shift * w;
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    for (const l of legs) feet.get(l).copy(l[2].getWorldQuaternion(q2));
    upright(hips, TWIST * 0.45, w);
    const fxL = isFemale ? 0.08 : 0.12;
    const fxR = isFemale ? -0.12 : -0.18;
    const fxRKneel = isFemale ? -0.095 : -0.14;
    for (const [i, l] of legs.entries()) {
      foot.copy(feet.get(l));
      if (i === 0) {
        goal.set(fxL, 0.09 + lift * 0.6, 0.21 - lift).lerp(v4.set(fxL, 0.09, 0.34), kneel);
        pole.set(isFemale ? 0.14 : 0.25, 0.4 * kneel, 1);
      } else {
        goal.set(fxR, 0.09, -0.36).lerp(v4.set(fxRKneel, 0.13, -0.42), kneel);
        pole.set(-0.8 + 0.6 * kneel, -0.75 * kneel, 0.65);
      }
      reach(l, goal, pole.normalize(), w);
      l[2].quaternion.copy(l[2].parent.getWorldQuaternion(q2).invert().multiply(foot));
      l[2].updateMatrixWorld(true);
      if (i === 1) {
        turn(l[2], q.setFromAxisAngle(Y, -0.6 * (w - kneel)));
        turn(l[2], q.setFromAxisAngle(v1.set(1, 0, 0), 0.8 * kneel));
      }
    }
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const shot = s.dead ? null : SHOTS[s.move];
    const flying = shot && s.t >= s.release;
    // Đứng bắn thì giữ nguyên dáng dư chấn sau khi buông dây; vừa buông dây xong mà chạy ngay thì thu cung nhanh để lưng không vặn lệch bước chân
    const busy = shot && s.t < (s.run > 0.25 ? s.release + 0.07 : Math.max(s.release + FOLLOW, s.until));
    if (shot) {
      size = shot.arrow;
      ease('cant', shot.cant, 22, dt);
    }
    ease('aim', busy ? 1 : 0, s.dead ? 18 : busy ? 30 : s.run > 0.25 ? 18 : 9, dt);
    ease('kneel', shot?.kneel && s.t < s.release + 0.26 ? 1 - s.run : 0, s.dead ? 18 : shot?.kneel ? 16 : 10, dt);
    ease('stance', busy ? 1 - s.run : 0, s.dead ? 18 : busy ? 24 : 8, dt);
    // Móc dây, kéo nhanh tới hết cỡ rồi ghì giữ, buông thì bật về
    const go = shot ? clamp01(s.t / s.release) : 0;
    const drawT = shot ? clamp01(go / shot.full) : 0;
    const draw = 1 - (1 - clamp01((drawT - 0.2) / 0.8)) ** 2;
    const after = flying ? s.t - s.release : 0;
    now.pull = shot && !flying ? -rest + (shot.pull + rest) * draw : 0;
    const hit = flying && after < FOLLOW;
    ease('shift', !shot ? 0 : hit ? shot.fire : shot.load, hit ? 30 : shot ? 16 : 9, dt);
    ease('chest', busy ? (flying ? 1 : draw) : 0, busy ? 40 : 9, dt);
    skin.morphTargetInfluences[0] = now.chest;
    lift = shot && !flying ? shot.step * Math.sin(Math.PI * go ** 1.6) : 0;
    if (flying && s.t - dt < s.release) now.kick = 1;
    ease('kick', 0, 8, dt);

    const w = now.aim;
    if (!s.dead) plant();
    fist.close();
    // Chống đầu dưới cánh cung chạm/xuyên mặt sàn khi chạy chúi người hoặc quỳ bắn nhịp 3
    if (!s.dead) {
      v1.copy(tips[1]).applyQuaternion(bow.quaternion).add(bow.position);
      if (v1.y < 0.06) {
        bow.position.y += 0.06 - v1.y;
      }
    }
    if (s.dead) {
      // Lúc ngã xuống sàn, giữ cổ tay và các khớp ngón tay trái nằm trên mặt đất
      here(left[2], goal);
      if (goal.y < 0.075) {
        here(left[1], v2).sub(here(left[0], v1));
        pole.set(v2.x, Math.max(0.15, v2.y), v2.z).normalize();
        goal.y = 0.075;
        reach(left, goal, pole, 1);
      }
      here(fist.hand, v1);
      v3.copy(fist.hold).applyQuaternion(q1.copy(root.getWorldQuaternion(q2)).invert().multiply(fist.hand.getWorldQuaternion(q)).multiply(fist.frame));
      if (v1.y + v3.y < 0.045) {
        here(left[1], v2);
        goal.copy(v1).setY(0.075 + (0.045 - (v1.y + v3.y)));
        pole.set(v2.x, 0.2, v2.z).normalize();
        reach(left, goal, pole, 1);
      }
    } else {
      // Xách cung: cả Nam và Nữ khi đứng yên hoặc lùi chiến thuật đều nâng cung ở thế thủ thiện xạ sẵn sàng chiến đấu
      const fwdRun = s.backpedal ? 0 : s.run;
      const calmHold = s.backpedal ? 0 : s.calm * 0.28;
      const k = fwdRun + (1 - fwdRun) * calmHold;
      const mixed = (key) => goal.copy(READY[key]).lerp(CARRY[key], k).lerp(CARRY_RUN[key], fwdRun);
      const hold = (READY.hold + (CARRY.hold - READY.hold) * k) * (1 - fwdRun) + CARRY_RUN.hold * fwdRun;
      reach(left, mixed('wrist'), pole.set(0.6, -0.1, -0.8).normalize(), hold * (1 - w));
      here(left[2], v3).sub(here(left[1], v2)).normalize();
      thumb.copy(mixed('thumb'));
      thumb.addScaledVector(v3, -thumb.dot(v3));
      pose(fist, facing(thumb, v3, grasp), 1 - w);
    }
    if (!s.dead && w > 0.01) {
      const yaw = TWIST - 0.15 * now.kick;
      spine.forEach((o, i) => upright(o, yaw * (0.6 + 0.2 * i), w));
      q.copy(head.parent.getWorldQuaternion(q2)).invert().multiply(root.getWorldQuaternion(q1)).multiply(ahead);
      head.quaternion.slerp(q, w * 0.9);
      // Báng cung ngang vai trái, đặt quá tầm với để cánh tay duỗi thẳng hết cỡ
      here(left[0], grip);
      grip.set(here(hips, v1).x + AIM.x, grip.y + AIM.up, grip.z + 0.75);
      // Giữa hai phát tay thu về gần ngực (near), sang phát mới lại đẩy ra
      const home = flying ? smooth(clamp01((after - 0.15) / Math.max(0.12, s.until - s.release - 0.15))) : 0;
      const near = shot && !flying ? 1 - smooth(clamp01((drawT - 0.25) / 0.45)) : home;
      grip.z -= 0.36 * near;
      if (shot && !flying) {
        grip.addScaledVector(shot.from, smooth(clamp01(drawT / 0.25)) * near);
        if (draw > 0.9) grip.y += Math.sin(s.t * 75) * 0.005; // gồng tay
      }
      aimed.setFromAxisAngle(Z, now.cant).multiply(q.setFromAxisAngle(v1.set(1, 0, 0), now.kick * 0.5));
      grasp.copy(aimed).multiply(q.setFromAxisAngle(Y, -SLIP.aim));
      // Tay cung thu về gần ngực (near) thì khuỷu nâng ngang vai, không chĩa xuống: cổ tay trái từ gập 62° còn 43° (đo 2026-12-13)
      reach(left, goal.copy(grip).sub(v3.copy(fist.hold).applyQuaternion(grasp)), pole.set(0.6, -0.75 * (1 - near), 0).normalize(), w, 0.9995);
      pose(fist, grasp, w);
      // Dây và tay phải tính từ chỗ nắm tay tới được thật
      here(fist.hand, grip).add(v3.copy(fist.hold).applyQuaternion(grasp));
      // Tay phải móc ngón vào dây, khớp ngón dọc theo dây; buông xong thì giật ra sau
      if (!flying) hook.close();
      goal.set(0, 0, flying ? rest : -now.pull).applyQuaternion(aimed).add(grip);
      if (flying) {
        // Văng từ chỗ kéo căng ra sau, rồi về lại chỗ dây trước nhịp kế
        v4.set(0, 0, -shot.pull).lerp(FLING, 1 - Math.exp(-after * 32)).add(grip);
        goal.lerp(v4, 1 - home);
      }
      grasp.setFromAxisAngle(Z, now.cant * 0.8).multiply(q.setFromAxisAngle(Y, 0.15));
      reach(right, goal.sub(v3.copy(hook.hold).applyQuaternion(grasp)), pole.set(-0.5, 0.15, -0.85).normalize(), w);
      pose(hook, grasp, flying ? w * Math.max(home, Math.exp(-after * 32)) : w);
    }

    // Cung gắn cứng vào nắm tay trái; khi gục chạm sàn thì cánh cung xoay nằm ngang mặt đất, không lún xuống sàn
    root.getWorldQuaternion(q1).invert();
    grasp.copy(q1).multiply(fist.hand.getWorldQuaternion(q2)).multiply(fist.frame);
    bow.position.copy(here(fist.hand, v2)).add(v3.copy(fist.hold).applyQuaternion(grasp));
    bow.quaternion.copy(grasp).multiply(q.setFromAxisAngle(Y, SLIP.carry + (SLIP.aim - SLIP.carry) * smooth(w)));
    // Chống đầu dưới cánh cung chạm/xuyên mặt sàn khi chạy chúi người hoặc quỳ bắn nhịp 3
    if (!s.dead) {
      v1.copy(tips[1]).applyQuaternion(bow.quaternion).add(bow.position);
      if (v1.y < 0.06) {
        bow.position.y += 0.06 - v1.y;
      }
    }
    if (s.dead) {
      const floor = 0.062;
      const half = HEIGHT * 0.58;
      v1.copy(Y).applyQuaternion(bow.quaternion);
      const maxSin = Math.max(0, Math.min(1, (bow.position.y - floor) / half));
      if (Math.abs(v1.y) > maxSin) {
        const horiz = Math.hypot(v1.x, v1.z);
        const cos = Math.sqrt(Math.max(0, 1 - maxSin * maxSin));
        if (horiz > 1e-4) v2.set((v1.x / horiz) * cos, Math.sign(v1.y) * maxSin, (v1.z / horiz) * cos);
        else v2.set(cos, Math.sign(v1.y) * maxSin, 0);
        bow.quaternion.premultiply(q.setFromUnitVectors(v1, v2));
        v1.copy(v2);
      }
      // Lưng hoặc đầu cánh cung chúc xuống đất thì lật nghiêng mặt bên cánh cung nằm áp mặt sàn
      const arch = Math.max(0.18, Math.abs(rest) + 0.06);
      const maxArchSin = Math.max(0, Math.min(1, (bow.position.y - floor) / arch));
      v3.copy(Z).applyQuaternion(bow.quaternion);
      if (Math.abs(v3.y) > maxArchSin) {
        // Quay quanh trục thân cung v1 để mặt phẳng cong của cung nằm ngang theo mặt sàn
        v4.crossVectors(Y, v1);
        if (v4.lengthSq() < 1e-6) v4.set(1, 0, 0);
        v4.normalize();
        v3.addScaledVector(v1, -v3.dot(v1)).normalize();
        if (v3.dot(v4) < 0) v4.negate();
        bow.quaternion.premultiply(q.setFromUnitVectors(v3, v4).slerp(q2.identity(), maxArchSin));
      }
      if (bow.position.y < floor) bow.position.y = floor;
    }

    // Dây cung: thẳng khi nghỉ, kéo thì gãy khúc ở chỗ tay phải
    const drawn = now.pull > -rest && w > 0.5;
    // Buông xong dây và cánh cung còn rung
    const ring = flying ? Math.exp(-after * 13) * Math.cos(after * 85) : 0;
    const k = drawn ? (now.pull + rest) / 0.5 : -0.5 * ring;
    limbs.scale.set(1, 1 - 0.12 * k, 1 + 0.6 * k);
    nock.set(0, 0, drawn ? -now.pull : rest * limbs.scale.z + 0.07 * ring);
    strings.forEach((m, i) => {
      v1.copy(tips[i]).multiply(limbs.scale);
      v2.subVectors(v1, nock);
      m.scale.y = v2.length();
      m.position.copy(nock).addScaledVector(v2, 0.5);
      m.quaternion.setFromUnitVectors(Y, v2.normalize());
    });
    // Đuôi tên ở dây, đầu tên ở phía trước
    bow.updateMatrix();
    // Đang kéo: dây gãy đúng ở ngón tay phải, kể cả lúc tay chưa kịp tới chỗ ngắm (quy tắc vàng: tay không rời vũ khí)
    if (drawn && !flying) {
      nock.copy(here(hook.hand, v3)).add(v4.copy(hook.hold).applyQuaternion(root.getWorldQuaternion(q1).invert().multiply(hook.hand.getWorldQuaternion(q2)).multiply(hook.frame)));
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
    // Kéo căng hơn mũi tên thì đầu tên dừng ở nắm tay, không tụt ra sau
    muzzle.z = Math.max(muzzle.z + ARROW * size, drawn ? bow.position.z : -9);
  }

  return {
    show(on) {
      bow.visible = on;
      Object.assign(now, { aim: 0, kneel: 0, pull: 0, kick: 0, shift: 0, stance: 0, chest: 0 });
      skin.morphTargetInfluences[0] = 0;
    },
    update,
    muzzle: (out) => root.localToWorld(out.copy(muzzle)),
  };
}

export default Object.keys(MODELS).map((id) => ({ id, load: load(id), make: (a) => make(id, a) }));
