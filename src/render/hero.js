import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../assets/nhan_vat.glb?url';

// Nhân vật chính: Tiểu tướng Đại Việt, model và động tác quay người thật từ Meshy (public/assets/CREDITS.md).
// Nén bằng tools/nen_nhan_vat.mjs.

// Mỗi nhịp chém là một khúc động tác. ready: giây đầu khúc lấy đà; from → to: khúc lưỡi kiếm quét; end: thu thế.
// strike: giây thật của khúc quét; pin: giây mà hông ở đúng chỗ đứng; step: giữ bao nhiêu phần bước chân gốc.
// turn: cả người xoay. Khi chém, lưỡi kiếm nối thẳng từ ngực qua nắm tay. rise: giữ bao nhiêu độ dốc lên xuống (nhỏ = quét ngang);
// face: hướng mặt phẳng lưỡi kiếm, để cạnh sắc đi trước.
export const MOVES = {
  cheo_trai: { clip: 'Triple_Combo_Attack', ready: 0.42, from: 0.56, to: 0.84, end: 0.98, strike: 0.15, pin: 0.7, step: 1, rise: 1, face: new THREE.Vector3(1, -1, 0) },
  cheo_phai: { clip: 'Triple_Combo_Attack', ready: 1.28, from: 1.38, to: 1.67, end: 1.78, strike: 0.16, pin: 1.5, step: 1, rise: 1, face: new THREE.Vector3(1, 1, 0) },
  ngang: { clip: 'Skill_03', ready: 0.64, from: 0.76, to: 1.25, end: 1.42, strike: 0.27, pin: 1.1, step: 0.5, rise: 0.12, face: new THREE.Vector3(0, 1, 0), turn: true },
};
const SCALE = 1.12; // to hơn người thật một chút để dễ thấy trên điện thoại
const RUN_SPEED = 4.8; // m/s khớp với nhịp chân của động tác chạy
const READY = 0.07; // giây lấy đà khi đòn không vận sức
const HOLD = 0.1;
const BACK = 0.28;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

let gltf = null;
export async function loadHero() {
  gltf ||= await new GLTFLoader().loadAsync(url);
}

class Pose {
  constructor(n) {
    this.q = Array.from({ length: n }, () => new THREE.Quaternion());
    this.p = new THREE.Vector3();
  }

  copy(o) {
    this.q.forEach((q, i) => q.copy(o.q[i]));
    this.p.copy(o.p);
  }

  mix(o, k) {
    this.q.forEach((q, i) => q.slerp(o.q[i], k));
    this.p.lerp(o.p, k);
  }
}

// Đoản kiếm: tâm nắm tay ở gốc, lưỡi dọc +Z, bề mặt lưỡi quay sang ±X
function makeSword() {
  const root = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xe6edf7, metalness: 0.25, roughness: 0.3, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0a83c, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xa8231c, roughness: 0.8 });
  const add = (geo, mat, z) => {
    const m = new THREE.Mesh(geo.rotateX(Math.PI / 2), mat);
    m.position.z = z;
    m.castShadow = true;
    root.add(m);
    return m;
  };
  // Tiết diện hình thoi, thon về mũi
  const flat = (geo) => geo.scale(0.3, 1, 1);
  add(flat(new THREE.CylinderGeometry(0.036, 0.048, 0.72, 4)), steel, 0.46);
  add(flat(new THREE.ConeGeometry(0.036, 0.16, 4)), steel, 0.9);
  add(new THREE.BoxGeometry(0.045, 0.035, 0.2), gold, 0.09);
  add(new THREE.CylinderGeometry(0.019, 0.019, 0.2, 8), red, -0.02);
  add(new THREE.SphereGeometry(0.032, 8, 6), gold, -0.13);
  return { root, steel };
}

export function makeHero() {
  const { root: sword, steel } = makeSword();
  const root = new THREE.Group();
  root.scale.setScalar(SCALE);
  const body = gltf.scene;
  root.add(body);
  const bones = [];
  let skin;
  body.traverse((o) => {
    if (o.isBone) bones.push(o);
    if (o.isMesh) skin = o;
  });
  skin.castShadow = true;
  skin.frustumCulled = false;
  const mat = skin.material;
  // Tự sáng nhẹ theo ảnh da, để nổi trên nền đá xanh tối của mê cung
  mat.color.setRGB(1.7, 1.45, 1.3);
  mat.emissiveMap = mat.map;
  mat.emissive.setRGB(0.42, 0.36, 0.32);
  const bone = (n) => bones.find((b) => b.name === `mixamorig${n}`);
  const hips = bone('Hips');
  const hipY = hips.position.clone();

  // Đọc thẳng số liệu động tác, không qua AnimationMixer, để trộn từng khúc tùy ý
  const clips = {};
  for (const c of gltf.animations) {
    const tracks = [];
    for (const t of c.tracks) {
      const [name, prop] = t.name.split('.');
      const i = bones.findIndex((b) => b.name === name);
      if (i >= 0) tracks.push({ i, move: prop === 'position', at: t.createInterpolant() });
    }
    clips[c.name] = { tracks, duration: c.duration };
  }
  const make = () => {
    const p = new Pose(bones.length);
    bones.forEach((b, i) => p.q[i].copy(b.quaternion));
    p.p.copy(hipY);
    return p;
  };
  function sample(name, t, out) {
    for (const k of clips[name].tracks) {
      const v = k.at.evaluate(t);
      if (k.move) out.p.fromArray(v);
      else out.q[k.i].fromArray(v).normalize();
    }
    return out;
  }
  const loop = (name, t) => t % clips[name].duration;

  // Kiếm nằm dọc theo phía ngón cái, trong lòng bàn tay phải
  body.updateMatrixWorld(true);
  const at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const hand = at('RightHand');
  const along = at('RightHandMiddle1').sub(hand);
  const grip = hand.clone().addScaledVector(along, 1.05);
  along.normalize();
  const tip = at('RightHandThumb2').sub(hand);
  tip.addScaledVector(along, -tip.dot(along)).normalize();
  const side = new THREE.Vector3().crossVectors(along, tip);
  sword.position.copy(grip);
  sword.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, along, tip));
  root.add(sword);
  root.updateMatrixWorld(true);
  bone('RightHand').attach(sword);
  const held = sword.quaternion.clone();
  const fist = bone('RightHand');
  const chest = bone('Spine2');
  const [vx, vy, vz] = [0, 0, 0].map(() => new THREE.Vector3());
  const basis = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const aimQ = new THREE.Quaternion();
  let aimW = 0;
  let aimed = null;
  function aimSword(dt, m, w) {
    if (m) aimed = m;
    aimW += (w - aimW) * (1 - Math.exp(-dt * 30));
    sword.quaternion.copy(held);
    if (!aimed || aimW < 0.01) return;
    root.updateMatrixWorld(true);
    root.worldToLocal(sword.getWorldPosition(vz)).sub(root.worldToLocal(chest.getWorldPosition(vx)));
    vz.y *= aimed.rise;
    vz.normalize();
    vy.crossVectors(vz, aimed.face).normalize();
    vx.crossVectors(vy, vz);
    aimQ.setFromRotationMatrix(basis.makeBasis(vx, vy, vz)).premultiply(root.getWorldQuaternion(q));
    aimQ.premultiply(fist.getWorldQuaternion(q).invert());
    sword.quaternion.slerp(aimQ, aimW);
  }

  // Vừa chạy vừa chém: chân giữ nhịp chạy, thân trên chém
  const legs = bones.flatMap((b, i) => {
    let o = b;
    while (o.isBone && !/(Left|Right)UpLeg$/.test(o.name)) o = o.parent;
    return o.isBone ? [i] : [];
  });
  const iHips = bones.indexOf(hips);
  const iSpine = bones.indexOf(bone('Spine'));
  function keepRunning(k, spin) {
    if (k < 0.01) return;
    for (const i of legs) cut.q[i].slerp(base.q[i], k);
    cut.p.lerp(base.p, k);
    if (spin) return;
    // Hông xoay bớt về hướng chạy, sống lưng bù lại để ngực vẫn vặn đủ
    q.copy(cut.q[iHips]);
    cut.q[iHips].slerp(base.q[iHips], k * 0.5);
    cut.q[iSpine].premultiply(q).premultiply(q.copy(cut.q[iHips]).invert());
  }

  const base = make();
  const alt = make();
  const cut = make();
  const ahead = make();
  const snap = make();
  const cur = make();
  const pin = make();
  const st = { move: null, next: null, t: 0, windup: 0, until: 0, w: 0, phase: 0, idle: 0, run: 0, calm: 1, dead: 0 };

  // Một khúc chém ở giây t của clip, hông kéo về quanh chỗ đứng
  function cutPose(m, t, out) {
    sample(m.clip, m.pin, pin);
    sample(m.clip, t, out);
    out.p.x = hipY.x + (out.p.x - pin.p.x) * m.step;
    out.p.z = hipY.z + (out.p.z - pin.p.z) * m.step;
    return out;
  }

  return {
    root,
    skin,
    sword,
    steel,
    bones,
    st,
    flashMats: [mat],
    // windup: giây vận sức; until: giây hết nhịp; next: nhịp sau, để thu kiếm thẳng vào thế lấy đà
    play(name, windup, until, next) {
      Object.assign(st, { move: MOVES[name], next: MOVES[next] || null, t: 0, windup: Math.max(READY, windup), until });
      snap.copy(cur);
    },
    stop() {
      Object.assign(st, { move: null, w: 0, dead: 0 });
    },
    // speed: m/s; run: 0..1; calm: không giao tranh; dead: đã gục; glow: màu hành trên lưỡi kiếm khi chém
    update(dt, { speed = 0, run = 0, calm = false, dead = false, glow = '#d9a441' } = {}) {
      st.idle += dt;
      st.run += (run - st.run) * (1 - Math.exp(-dt * 12));
      st.phase += (dt * speed) / RUN_SPEED;
      st.calm += ((calm ? 1 : 0) - st.calm) * (1 - Math.exp(-dt * 5));
      sample('Alert', loop('Alert', st.idle), base);
      if (st.calm > 0.01) base.mix(sample('Idle', loop('Idle', st.idle), alt), st.calm);
      base.p.x = hipY.x;
      base.p.z = hipY.z;
      if (st.run > 0.01) {
        sample('Running', loop('Running', st.phase), alt);
        alt.p.x = hipY.x;
        alt.p.z = hipY.z;
        base.mix(alt, smooth(clamp01(st.run)));
      }
      cur.copy(base);
      if (dead) {
        st.move = null;
        st.dead += dt * 2.2;
        cur.mix(sample('Dead', Math.min(st.dead, clips.Dead.duration), alt), smooth(clamp01(st.dead / 0.2)));
      }
      const m = st.move;
      st.w = 0;
      if (m) {
        const t = (st.t += dt);
        const hit = st.windup + m.strike;
        const rest = Math.max(hit + HOLD, st.until);
        let c;
        if (t < st.windup) c = m.ready + (m.from - m.ready) * (t / st.windup);
        else if (t < hit) c = m.from + (m.to - m.from) * (1 - (1 - (t - st.windup) / m.strike) ** 1.7);
        else c = m.to + (m.end - m.to) * smooth(clamp01((t - hit) / (rest - hit)));
        cutPose(m, c, cut);
        if (st.next && t > hit + HOLD) cut.mix(cutPose(st.next, st.next.ready, ahead), 0.7 * smooth(clamp01((t - hit - HOLD) / (rest - hit - HOLD))));
        keepRunning(smooth(clamp01(st.run)), m.turn);
        if (t < st.windup) {
          const k = smooth(t / st.windup);
          cur.copy(snap);
          cur.mix(cut, k);
          st.w = k;
        } else {
          st.w = 1 - smooth(clamp01((t - rest) / BACK));
          cur.mix(cut, st.w);
          if (t > rest + BACK) st.move = null;
        }
      }
      bones.forEach((b, i) => b.quaternion.copy(cur.q[i]));
      hips.position.copy(cur.p);
      aimSword(dt, m, st.w);
      steel.emissive.set(glow).multiplyScalar(0.12 + st.w * 0.95);
    },
  };
}
