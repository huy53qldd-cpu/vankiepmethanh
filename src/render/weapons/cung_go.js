import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Cung gỗ của Tán tu (tt_cg, GDD 5.2.1). Tay trái cầm cung, tay phải kéo dây; mũi tên là hiệu ứng tt_cg_attack.
// Nhịp 1 nghiêng cung sang phải, nhịp 2 sang trái, nhịp 3 hạ gối kéo căng hết cỡ. Đang chạy thì chân giữ nhịp chạy, không hạ gối.
// Tọa độ theo nhân vật, chưa nhân SCALE của hero.js: x+ bên trái, y+ lên, z+ phía trước.

const FILES = import.meta.glob('../../assets/vu-khi/cung_go.glb', { eager: true, query: '?url', import: 'default' });
const HEIGHT = 1.3; // m, từ đầu cánh này tới đầu cánh kia
const ARROW = 0.9 / 1.12; // dài mũi tên thường: 6 lần bán kính 0,15 m
// cant: nghiêng cung (radian, dương là ngọn cung sang phải nhân vật); pull: dây lùi sau báng cung bao xa (m); arrow: cỡ mũi tên; kneel: hạ gối
// Nghiêng ít hơn 60° thì có hướng bắn máy quay nhìn trúng ngọn cung, không thấy cung đâu
const SHOTS = {
  nhip_1: { cant: 1.15, pull: 0.5, arrow: 1, kneel: 0 },
  nhip_2: { cant: -1.15, pull: 0.5, arrow: 1, kneel: 0 },
  nhip_3: { cant: 0.12, pull: 0.62, arrow: 1.25, kneel: 1 },
};
const GRIP = new THREE.Vector3(-0.19, 1.34, 0.56); // chỗ báng cung khi ngắm
const TWIST = -1.1; // ngực quay sang phải để vai trái hướng về đích
const DROP = 0.36; // m, hông hạ xuống khi quỳ
const SIDE = new THREE.Vector3(0.31, 0.93, 0.1); // cổ tay trái khi xách cung chạy
const FOLLOW = 0.16; // giây giữ thế sau khi buông dây
// Hướng ngọn cung và hướng lưng cung khi không bắn
const CARRY = { up: new THREE.Vector3(-0.1, 0.62, 0.78), out: new THREE.Vector3(0.25, -0.75, 0.6) };
const CARRY_RUN = { up: new THREE.Vector3(0.1, 0.3, 0.95), out: new THREE.Vector3(0.3, -0.9, 0.25) };

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
// up: ngọn cung, out: lưng cung (phía mũi tên bay ra)
function facing({ up, out }) {
  const y = up.clone().normalize();
  const x = new THREE.Vector3().crossVectors(y, out).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
}

let model = null;
async function load() {
  const url = Object.values(FILES)[0];
  if (url) model ||= (await new GLTFLoader().loadAsync(url)).scene;
}

// HÀNG TẠM để thử động tác, tới khi có cung_go.glb
function stub() {
  const g = new THREE.Group();
  const add = (pts, r, color) => g.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(0, y, z))), 12, r, 6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
  ));
  add([[-0.65, -0.28], [-0.4, -0.08], [0, 0], [0.4, -0.08], [0.65, -0.28]], 0.028, 0x8a5a2c);
  add([[-0.09, 0], [0, 0.002], [0.09, 0]], 0.036, 0x8c2f2a);
  return g;
}

// Đưa model về: báng cung ở gốc, ngọn cung +Y, lưng cung +Z. Tự dò theo hình nên model quay hướng nào quanh trục đứng cũng được.
function makeBow() {
  const src = model ? model.clone() : stub();
  src.updateMatrixWorld(true);
  const pts = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    // Tự sáng nhẹ như thân nhân vật (hero.js)
    const m = (o.material = o.material.clone());
    if (m.map) {
      m.emissiveMap = m.map;
      m.emissive.setRGB(0.55, 0.5, 0.46);
    } else m.emissive.copy(m.color).multiplyScalar(0.55);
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

function make({ root, bone }) {
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());

  const bow = new THREE.Group();
  const { fit, tips } = makeBow();
  const limbs = new THREE.Group(); // co giãn khi kéo dây, giả cánh cung uốn
  limbs.add(fit);
  bow.add(limbs);
  const hemp = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0x6b6250, roughness: 1 });
  const strand = new THREE.CylinderGeometry(0.007, 0.007, 1, 4, 1, true);
  const strings = tips.map(() => bow.add(new THREE.Mesh(strand, hemp)).children.at(-1));
  root.add(bow);
  const carry = facing(CARRY);
  const carryRun = facing(CARRY_RUN);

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
  const palms = { l: ['Index1', 'Middle1', 'Index2', 'Middle2', 'Thumb2'].map((n) => bone(`LeftHand${n}`)), r: ['Index2', 'Middle2', 'Thumb3'].map((n) => bone(`RightHand${n}`)) };

  const here = (b, out) => root.worldToLocal(b.getWorldPosition(out));
  const mid = (list, out) => {
    out.set(0, 0, 0);
    for (const b of list) out.add(here(b, v4));
    return out.divideScalar(list.length);
  };
  // Xoay xương b một góc tính theo tọa độ nhân vật
  function turn(b, by) {
    root.getWorldQuaternion(q1);
    q2.copy(q1).multiply(by).multiply(q1.invert());
    b.getWorldQuaternion(q1).premultiply(q2);
    b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q1));
    b.updateMatrixWorld(true);
  }
  const [a, b, c, way, bend] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  // Với đầu chi (cổ tay, cổ chân) tới goal, khuỷu hoặc gối chĩa về pole; w: 0 giữ dáng cũ, 1 tới hẳn
  function reach([up, low, end], goal, pole, w) {
    here(up, a);
    here(low, b);
    here(end, c);
    const l1 = a.distanceTo(b);
    const l2 = b.distanceTo(c);
    way.copy(c).lerp(goal, w).sub(a);
    const d = Math.min(way.length(), (l1 + l2) * 0.995);
    way.normalize();
    // Khuỷu đang chĩa hướng nào thì xoay dần sang pole
    v1.subVectors(b, a);
    v1.addScaledVector(way, -v1.dot(way)).normalize();
    bend.copy(v1).multiplyScalar(1 - w).addScaledVector(pole, w);
    bend.addScaledVector(way, -bend.dot(way)).normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    v2.copy(way).multiplyScalar(x).addScaledVector(bend, h).normalize();
    turn(up, q.setFromUnitVectors(v1.subVectors(b, a).normalize(), v2));
    here(low, b);
    here(end, c);
    v2.copy(a).addScaledVector(way, d).sub(b).normalize();
    turn(low, q.setFromUnitVectors(v1.subVectors(c, b).normalize(), v2));
  }

  const now = { aim: 0, cant: 0, kneel: 0, pull: 0, kick: 0 };
  const ease = (k, to, rate, dt) => (now[k] += (to - now[k]) * (1 - Math.exp(-dt * rate)));
  const grip = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const nock = new THREE.Vector3();
  const muzzle = new THREE.Vector3(0, 1.2, ARROW);
  const aimed = new THREE.Quaternion();
  const held = new THREE.Quaternion();
  const foot = new THREE.Quaternion();
  const pole = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const rest = tips[0].z;
  let size = 1;

  // Quỳ: chân trái co phía trước, gối phải gần chạm đất
  function kneelDown(w) {
    if (w < 0.01) return;
    here(hips, goal);
    goal.y -= DROP * w;
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    for (const [i, l] of legs.entries()) {
      l[2].getWorldQuaternion(foot);
      if (i === 0) reach(l, goal.set(0.12, 0.09, 0.34), pole.set(0.25, 0.4, 1).normalize(), w);
      else reach(l, goal.set(-0.14, 0.13, -0.42), pole.set(-0.2, -0.75, 0.65).normalize(), w);
      l[2].quaternion.copy(l[2].parent.getWorldQuaternion(q2).invert().multiply(foot));
      l[2].updateMatrixWorld(true);
      if (i === 1) turn(l[2], q.setFromAxisAngle(v1.set(1, 0, 0), 0.8 * w));
    }
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const shot = s.dead ? null : SHOTS[s.move];
    const flying = shot && s.t >= s.release;
    const busy = shot && s.t < Math.max(s.release + FOLLOW, s.until);
    if (shot) {
      size = shot.arrow;
      ease('cant', shot.cant, 22, dt);
    }
    ease('aim', busy ? 1 : 0, busy ? 26 : 9, dt);
    ease('kneel', shot?.kneel && s.t < s.release + 0.22 ? 1 - s.run : 0, shot?.kneel ? 16 : 10, dt);
    // Dây căng dần tới lúc buông thì bật về
    if (shot && !flying) now.pull = shot.pull * smooth(clamp01(s.t / (s.release * 0.85)));
    else now.pull = 0;
    if (flying && s.t - dt < s.release) now.kick = 1;
    ease('kick', 0, 9, dt);

    const w = now.aim;
    kneelDown(now.kneel);
    const hang = s.dead ? 0 : s.run * 0.75 * (1 - w);
    if (hang > 0.01) reach(left, SIDE, pole.set(0.5, 0, -0.85).normalize(), hang);
    if (w > 0.01) {
      here(left[0], a).sub(here(right[0], b));
      const twist = (TWIST - Math.atan2(-a.z, a.x)) * w;
      for (const o of spine) turn(o, q.setFromAxisAngle(Y, twist / 3));
      turn(spine[1], q.setFromAxisAngle(Z, now.cant * 0.1 * w));
      q.copy(head.parent.getWorldQuaternion(q2)).invert().multiply(root.getWorldQuaternion(q1)).multiply(ahead);
      head.quaternion.slerp(q, w * 0.9);
      // Báng cung hạ theo người khi quỳ
      grip.copy(GRIP);
      grip.y -= DROP * now.kneel;
      mid(palms.l, v3).sub(here(left[2], v2));
      reach(left, goal.copy(grip).sub(v3.setLength(0.07)), pole.set(0.6, -0.75, 0).normalize(), w);
      // Tay phải giữ dây, buông xong thì giật ra sau
      const back = flying ? shot.pull + 0.16 * now.kick : Math.max(now.pull, 0.12);
      goal.copy(grip);
      goal.z += rest - Math.max(0, back + rest) - 0.1;
      goal.x -= flying ? 0.12 * (1 - now.kick) : 0;
      reach(right, goal, pole.set(-0.4, 0.3, -0.85).normalize(), w);
      // Ngón tay phải hướng về dây
      mid(palms.r, v3).sub(here(right[2], v2)).normalize();
      turn(right[2], q.setFromUnitVectors(v3, Z).slerp(q2.identity(), 1 - w));
    }

    mid(palms.l, hand);
    bow.position.copy(hand);
    if (s.dead) {
      // Gục rồi thì cung đi theo bàn tay như lúc vừa gục
      root.getWorldQuaternion(q1).invert();
      bow.quaternion.copy(q1).multiply(left[2].getWorldQuaternion(q2)).multiply(held);
    } else {
      aimed.setFromAxisAngle(Z, now.cant).multiply(q.setFromAxisAngle(v1.set(1, 0, 0), now.kick * 0.3));
      bow.quaternion.copy(carry).slerp(carryRun, s.run).slerp(aimed, smooth(w));
      root.getWorldQuaternion(q1);
      held.copy(left[2].getWorldQuaternion(q2)).invert().multiply(q1).multiply(bow.quaternion);
    }

    // Dây cung: thẳng khi nghỉ, kéo thì gãy khúc ở chỗ tay phải
    const drawn = now.pull > -rest && w > 0.5;
    const k = drawn ? (now.pull + rest) / 0.4 : 0;
    limbs.scale.set(1, 1 - 0.07 * k, 1 + 0.35 * k);
    nock.set(0, 0, drawn ? -now.pull : rest * limbs.scale.z);
    strings.forEach((m, i) => {
      v1.copy(tips[i]).multiply(limbs.scale);
      v2.subVectors(v1, nock);
      m.scale.y = v2.length();
      m.position.copy(nock).addScaledVector(v2, 0.5);
      m.quaternion.setFromUnitVectors(Y, v2.normalize());
    });
    // Đuôi tên ở dây, đầu tên ở phía trước
    bow.updateMatrix();
    muzzle.copy(nock).applyMatrix4(bow.matrix);
    muzzle.z += ARROW * size;
  }

  return {
    show(on) {
      bow.visible = on;
      Object.assign(now, { aim: 0, kneel: 0, pull: 0, kick: 0 });
    },
    update,
    muzzle: (out) => root.localToWorld(out.copy(muzzle)),
  };
}

export default { id: 'tt_cg', load, make };
