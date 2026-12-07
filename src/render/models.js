import * as THREE from 'three';
import { clip, geometry, paint, skinned } from './assets.js';
import { Humanoid } from './Humanoid.js';

// Nhân vật, quái dựng từ model CC0 (src/render/assets.js), đồ vật nhỏ dựng bằng khối hình.
// Mọi model quay mặt về trục +Z. Quái trả về { root, flashMats, height, animate(dt, trạng thái) }.

const shared = {};
function g(key, make) {
  return shared[key] || (shared[key] = make());
}
function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// Kiếm: cán ở gốc, lưỡi dọc theo +Z. len: dài lưỡi
function makeSword(len, steel, gold, grip) {
  const root = new THREE.Group();
  const w = len * 0.055;
  const blade = g(`sw_${len}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0).lineTo(-w * 1.25, len * 0.7).lineTo(0, len).lineTo(w * 1.25, len * 0.7).lineTo(w, 0).closePath();
    return new THREE.ExtrudeGeometry(s, { depth: w * 0.5, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, w * 0.25, len * 0.1);
  });
  root.add(
    mesh(blade, steel),
    mesh(g(`sg_${len}`, () => new THREE.BoxGeometry(w * 5, w * 1.6, w * 1.2)), gold, 0, 0, len * 0.1),
    mesh(g(`sh_${len}`, () => new THREE.BoxGeometry(w * 1.1, w * 1.1, len * 0.28)), grip, 0, 0, -len * 0.04),
  );
  return root;
}

const aimAt = new THREE.Vector3();
const grip = new THREE.Vector3();
const swordQ = new THREE.Quaternion();
const angles = new THREE.Euler(0, 0, 0, 'YXZ');

// animate(pose, w, phase, k, dt): pose, w từ SwingPose; phase, k: nhịp và độ nhanh bước chân
export function makeHero() {
  const root = new THREE.Group();
  const mat = paint();
  const man = new Humanoid('hero', mat);
  const sword = makeSword(0.85, std(0x8d949c, { metalness: 0.3, roughness: 0.5 }), std(0xd9a441), std(0x5a2418));
  man.root.add(sword);
  root.add(man.root);
  let breath = 0;
  function animate(p, w, phase, k, dt) {
    breath += dt * 2;
    // Thân dưới xoay ít, thân trên xoay nhiều, cộng lại bằng bodyYaw
    const hip = p.bodyYaw * 0.35;
    const twist = (p.bodyYaw - hip) / 2;
    man.root.rotation.y = hip;
    man.root.position.set(0, p.y - w * (1 - k) * 0.07 + Math.abs(Math.sin(phase)) * 0.07 * k - 0.03 * k, p.z);
    man.legs(phase, k, w);
    man.turn('Abdomen', p.lean * 0.6 + 0.1 * k, twist);
    man.turn('Chest', p.lean * 0.4 + 0.06 * k + Math.sin(breath) * 0.02, twist + Math.sin(phase) * 0.18 * k * (1 - w));
    man.turn('Head', -p.lean * 0.6 - 0.1 * k, -twist * 1.4);
    man.hang('L', Math.sin(phase) * 0.75 * k + 0.35 * w, 0.25 + 0.9 * k + 0.6 * w, 0, 0.12 + 0.3 * w);
    man.hang('R', -Math.sin(phase) * 0.45 * k, 0.35 + 0.5 * k, 0, 0.16);
    // Kiếm chỉ theo hướng vung; tay phải với theo cán
    angles.set(p.pitch + p.lean, p.yaw + p.bodyYaw - hip, 0);
    swordQ.setFromEuler(angles);
    aimAt.set(0, 0, 0.44).applyQuaternion(swordQ);
    aimAt.y += 1.2;
    man.reach('R', aimAt, w, grip);
    sword.position.copy(grip);
    angles.set(0.35 - 0.2 * k, -0.15, 0);
    sword.quaternion.setFromEuler(angles).slerp(swordQ, w);
  }
  animate({ yaw: 0, pitch: 0, bodyYaw: 0, lean: 0, z: 0, y: 0 }, 0, 0, 0, 0);
  return { root, animate, flashMats: [mat] };
}

// Vằn hổ: ảnh chiếu ngang thân (u dọc thân, v theo chiều cao), dùng chung cho mọi con
const stripes = () =>
  g('ho_van', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#26252c';
    // nêm nhọn từ lưng xuống sườn
    const wedge = (u, top, len, w, skew) => {
      x.beginPath();
      x.moveTo(u - w, top);
      x.quadraticCurveTo(u - w * 0.4 + skew * 0.5, top + len * 0.5, u + skew, top + len);
      x.quadraticCurveTo(u + w * 1.1 + skew * 0.5, top + len * 0.5, u + w, top);
      x.fill();
    };
    for (let i = 0; i < 9; i++) wedge(76 + i * 14, 0, 62 + (i % 3) * 11, 3.6, i % 2 ? 5 : -5);
    for (let i = 0; i < 6; i++) x.fillRect(4 + i * 11, 0, 5, 128); // đuôi
    for (let i = 0; i < 4; i++) wedge(207 + i * 9, 0, 34 + (i % 2) * 10, 2.4, 4); // đầu
    for (let i = 0; i < 4; i++) for (const u of [72, 176]) x.fillRect(u - 16, 82 + i * 11, 40, 4); // chân
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

export function makeTiger(scale = 1, furHex = 0xa9aeb6) {
  const root = new THREE.Group();
  const fur = paint({ color: furHex, map: stripes() });
  const geo = geometry('ho');
  if (!geo.attributes.uv) {
    const p = geo.attributes.position;
    const b = new THREE.Box3().setFromBufferAttribute(p);
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) uv.set([(p.getZ(i) - b.min.z) / (b.max.z - b.min.z), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)], i * 2);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const cat = skinned('ho', fur);
  root.add(cat.root);
  root.scale.setScalar(scale);
  const eyeMat = std(0xffd24a, { emissive: 0xffaa00, emissiveIntensity: 1.4 });
  const at = cat.bones.Head.getWorldPosition(new THREE.Vector3());
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(g('tg_eye', () => new THREE.IcosahedronGeometry(0.032, 0)), eyeMat);
    cat.root.worldToLocal(eye.position.set(s * 0.105 * scale, at.y + 0.075 * scale, at.z + 0.045 * scale));
    cat.root.add(eye);
    cat.bones.Head.attach(eye);
  }
  const mixer = new THREE.AnimationMixer(cat.root);
  const act = Object.fromEntries(['dung', 'di', 'chay', 'vo'].map((n) => [n, mixer.clipAction(clip('ho', n))]));
  for (const a of Object.values(act)) a.play().setEffectiveWeight(0);
  act.dung.time = Math.random() * 3;
  act.vo.timeScale = 0;
  const w = { dung: 1, di: 0, chay: 0, vo: 0 };
  let pounce = 1; // tiến độ động tác vồ
  // windup: 0..1 khi đang lấy đà, strike: đang lao / vừa đánh xong
  function animate(dt, { speed, windup, strike }) {
    let on = speed > 2.2 ? 'chay' : speed > 0.3 ? 'di' : 'dung';
    if (windup > 0) pounce = 0.2 * windup;
    else if (strike && pounce < 1) pounce = Math.min(1, pounce + dt * 1.7);
    else pounce = 1;
    if (pounce < 1) on = 'vo';
    const k = 1 - Math.exp(-dt * 14);
    for (const n in w) act[n].setEffectiveWeight((w[n] += ((n === on ? 1 : 0) - w[n]) * k));
    act.di.timeScale = speed / (1.1 * scale);
    act.chay.timeScale = speed / (4.2 * scale);
    act.vo.time = pounce * 0.99 * act.vo.getClip().duration;
    mixer.update(dt);
  }
  animate(1, { speed: 0, windup: 0, strike: false });
  return { root, animate, flashMats: [fur], height: 1.1 * scale };
}

export function makeTreeSpirit(scale = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const bark = paint();
  const eyeMat = std(0x9cff9c, { emissive: 0x5aff5a, emissiveIntensity: 1.6 });
  const eyeGeo = g('ts_eye', () => new THREE.SphereGeometry(0.095, 8, 6));
  body.add(mesh(geometry('tinh_cay'), bark));
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(s * 0.1, 0.56, 0.19);
    e.scale.set(1.25, 0.75, 0.8);
    e.rotation.z = s * 0.4;
    body.add(e);
  }
  root.add(body);
  root.scale.setScalar(scale);
  let t = Math.random() * 9;
  let cast = 0;
  function animate(dt, { speed, windup }) {
    t += dt * (2 + speed * 4);
    cast += ((windup > 0 ? 1 : 0) - cast) * (1 - Math.exp(-dt * 9));
    // Đi lắc lư; gọi rễ thì ngả người ra sau, rung cành
    body.rotation.set(-0.22 * cast + Math.sin(t * 0.7) * 0.025, Math.sin(t * 14) * 0.05 * cast, Math.sin(t) * (0.03 + 0.07 * Math.min(1, speed)));
    body.scale.setScalar(1 + 0.08 * cast);
    body.position.y = Math.abs(Math.sin(t)) * 0.08 * Math.min(1, speed);
  }
  return { root, animate, flashMats: [bark], height: 2.4 * scale };
}

// Món đồ rơi trên đất: viên sáng màu theo phẩm; phẩm cao có cột sáng mảnh để thấy từ xa
export function makeLoot(color, tall) {
  const root = new THREE.Group();
  const mat = g(`lt_${color}`, () => std(color, { emissive: color, emissiveIntensity: 0.6, roughness: 0.4 }));
  root.add(mesh(g('lt_gem', () => new THREE.OctahedronGeometry(0.28, 0)), mat, 0, 0.45, 0));
  if (tall) {
    const beamMat = g(`lb_${color}`, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }));
    const beam = new THREE.Mesh(g('lt_beam', () => new THREE.CylinderGeometry(0.05, 0.12, 3, 8, 1, true)), beamMat);
    beam.position.y = 1.5;
    root.add(beam);
  }
  return root;
}

// Tiền đồng lỗ vuông. big: một xâu nhiều đồng
export function makeCoins(big) {
  const root = new THREE.Group();
  const mat = g('cn_mat', () => std(0xffd24a, { metalness: 0.2, roughness: 0.4, emissive: 0xe09a10, emissiveIntensity: 0.75, side: THREE.DoubleSide }));
  // Vành tròn đục lỗ vuông
  const geo = g('cn_geo', () => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.28, 0, Math.PI * 2);
    const h = new THREE.Path();
    h.moveTo(-0.09, -0.09).lineTo(-0.09, 0.09).lineTo(0.09, 0.09).lineTo(0.09, -0.09).closePath();
    s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 10 });
  });
  for (let i = 0; i < (big ? 4 : 1); i++) root.add(mesh(geo, mat, big ? Math.cos(i * 1.6) * 0.34 : 0, 0.32 + i * 0.08, big ? Math.sin(i * 1.6) * 0.34 : 0));
  return root;
}

// Đồng Nhân: tượng chiến binh đồng cao 3 m, kiếm ở tay phía +X. Boss tự đổi màu vật liệu (đá, đồng, đồng nung)
export function makeBronzeMan(scale = 1) {
  const root = new THREE.Group();
  const bronze = paint({ color: 0xc2924a, roughness: 0.5, metalness: 0.25 });
  const man = new Humanoid('dong_nhan', bronze);
  const k = 1.58;
  man.root.scale.setScalar(k);
  const metal = std(0xc2924a, { roughness: 0.45, metalness: 0.25 });
  const sword = makeSword(1.15, metal, metal, metal);
  man.root.add(sword);
  const eyes = new THREE.Group();
  const eyeMat = std(0xffe9a0, { emissive: 0xffc040, emissiveIntensity: 1.8 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(g('bm_eye', () => new THREE.BoxGeometry(0.04, 0.018, 0.02)), eyeMat);
    e.position.set(s * 0.037, 1.69, 0.185);
    eyes.add(e);
  }
  man.root.add(eyes);
  root.add(man.root);
  root.updateMatrixWorld(true);
  man.bones.Head.attach(eyes);
  root.scale.setScalar(scale);
  // arm: giơ kiếm (0..1), leg: nhấc chân (0..1), phase, k: nhịp và độ nhanh bước chân
  function animate(arm, leg, phase, k) {
    man.legs(phase, k * 0.6, 0.35 + arm * 0.5);
    if (leg > 0) {
      man.turn('UpperLegL', -1.15 * leg, 0, 0.06);
      man.turn('LowerLegL', 1.35 * leg);
    }
    man.turn('Abdomen', -0.12 * arm - 0.08 * leg, 0.25 * arm);
    man.turn('Chest', -0.1 * arm, 0.2 * arm);
    man.turn('Head', 0.1 * arm, -0.35 * arm);
    man.hang('R', Math.sin(phase) * 0.3 * k - arm * 0.5, 0.45 + arm * 0.5, 0, 0.3 + leg * 0.4);
    man.hang('L', -Math.sin(phase) * 0.15 * k, 0.5 - arm * 0.2, 0.3 + arm * 2.1, 0.2);
    man.reach('L', aimAt, 0, grip);
    sword.position.copy(grip);
    sword.rotation.set(0.15 - arm * 1.5, 0, 0);
  }
  animate(0, 0, 0, 0);
  return { root, animate, eyes, flashMats: [bronze, metal], height: 3 * scale };
}

// Trống đồng (câu đố) và hũ vàng (kho báu ẩn)
export function makeDrum() {
  const root = new THREE.Group();
  const bronze = g('dr_mat', () => std(0x8f6a34, { roughness: 0.4, metalness: 0.5, emissive: 0x2a1804 }));
  root.add(
    mesh(g('dr_top', () => new THREE.CylinderGeometry(0.8, 0.72, 0.35, 28)), bronze, 0, 0.82, 0),
    mesh(g('dr_mid', () => new THREE.CylinderGeometry(0.52, 0.52, 0.35, 24)), bronze, 0, 0.48, 0),
    mesh(g('dr_low', () => new THREE.CylinderGeometry(0.52, 0.75, 0.32, 24)), bronze, 0, 0.16, 0),
  );
  return root;
}

export function makeJar() {
  const root = new THREE.Group();
  const clay = g('jr_mat', () => std(0x8a4a2a, { roughness: 0.7 }));
  const gold = g('jr_gold', () => std(0xffd24a, { metalness: 0.6, roughness: 0.3, emissive: 0xa86a00, emissiveIntensity: 0.8 }));
  const lid = mesh(g('jr_lid', () => new THREE.CylinderGeometry(0.22, 0.3, 0.12, 16)), clay, 0, 0.78, 0);
  root.add(
    mesh(g('jr_body', () => new THREE.SphereGeometry(0.42, 16, 12)), clay, 0, 0.36, 0),
    mesh(g('jr_coin', () => new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16)), gold, 0, 0.75, 0),
    lid,
  );
  return { root, lid };
}

export function makeModel(kind, scale, color) {
  if (kind === 'bronze_man') return makeBronzeMan(scale);
  if (kind === 'tiger') return makeTiger(scale, color);
  if (kind === 'tree_spirit') return makeTreeSpirit(scale);
  return makeTiger(scale);
}
