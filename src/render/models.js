import * as THREE from 'three';
import { clip, geometry, paint, skinned } from './assets.js';
import { Humanoid } from './Humanoid.js';
import { treantArm, treantBody } from './treant.js';
import { makeGreyTiger, tigerReady } from './tiger.js';
import { makeRootSpirit, treeSpiritReady } from './treeSpirit.js';
import { bronzeBossReady, makeBronzeColossus } from './bronzeBoss.js';
import { makeRegionalMonsterModel } from './regionalMonsters.js';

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

// Hổ yêu: lông sẫm, vằn rực lửa, gai xương dọc lưng, nanh dài
export function makeTiger(scale = 1, furHex = 0x4d5570) {
  const root = new THREE.Group();
  const fur = paint({ color: furHex, map: stripes() });
  fur.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.13, 0.02) * smoothstep(0.5, 0.95, 1.0 - sampledDiffuseColor.r) * smoothstep(0.45, 0.95, vMapUv.y) * smoothstep(0.1, 0.35, vMapUv.x) * 0.42;',
    );
  };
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
  cat.root.scale.set(1.35, 1.05, 1);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const eyeMat = std(0xffd24a, { emissive: 0xffaa00, emissiveIntensity: 1.4 });
  const at = cat.bones.Head.getWorldPosition(new THREE.Vector3());
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(g('tg_eye', () => new THREE.IcosahedronGeometry(0.045, 0)), eyeMat);
    cat.root.worldToLocal(eye.position.set(s * 0.105 * scale, at.y + 0.075 * scale, at.z + 0.045 * scale));
    cat.root.add(eye);
    cat.bones.Head.attach(eye);
  }
  const bone = g('tg_bone', () => std(0xe8dcc4, { roughness: 0.6, flatShading: true }));
  const spike = (name, dx, dy, dz, len, r, tilt) => {
    const b = cat.bones[name];
    const m = mesh(g(`tg_${len}_${r}`, () => new THREE.ConeGeometry(r, len, 5).translate(0, len / 2, 0)), bone);
    b.getWorldPosition(m.position);
    root.worldToLocal(m.position).add(new THREE.Vector3(dx, dy, dz));
    m.rotation.x = tilt;
    root.add(m);
    m.updateMatrixWorld(true);
    b.attach(m);
  };
  for (const [name, len] of [['Torso', 0.26], ['Torso2', 0.34], ['Torso3', 0.42], ['Neck1', 0.36]]) {
    spike(name, 0, 0.1, 0, len, 0.06, -0.6);
    for (const s of [-1, 1]) spike(name, s * 0.11, 0.06, -0.08, len * 0.6, 0.045, -0.8);
  }
  for (const s of [-1, 1]) spike('Head', s * 0.06, -0.03, 0.2, 0.2, 0.024, Math.PI - 0.15);
  cat.bones.Head.scale.setScalar(1.25);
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
  const bark = paint({ side: THREE.DoubleSide });
  const fire = g('ts_fire', () => new THREE.MeshBasicMaterial({ color: 0x7dffb0 }));
  body.add(mesh(g('ts_body', treantBody), bark));
  const arms = [-1, 1].map((s) => {
    const arm = mesh(g(`ts_arm${s}`, () => treantArm(s)), bark, s * 0.42, 1.5, 0.05);
    body.add(arm);
    // Mắt xếch và vết nứt cháy sáng trước ngực
    const eye = new THREE.Mesh(g('ts_eye', () => new THREE.OctahedronGeometry(0.085, 0)), fire);
    eye.position.set(s * 0.12, 1.76, 0.69);
    eye.scale.set(1.5, 0.55, 0.6);
    eye.rotation.z = s * 0.5;
    const crack = new THREE.Mesh(g('ts_crack', () => new THREE.OctahedronGeometry(0.1, 0)), fire);
    crack.position.set(s * 0.09, 1.12, 0.42);
    crack.scale.set(0.35, 2.1, 0.5);
    crack.rotation.z = -s * 0.5;
    body.add(eye, crack);
    return arm;
  });
  root.add(body);
  root.scale.setScalar(scale);
  let t = Math.random() * 9;
  let cast = 0;
  function animate(dt, { speed, windup }) {
    t += dt * (2 + speed * 4);
    cast += ((windup > 0 ? 1 : 0) - cast) * (1 - Math.exp(-dt * 9));
    const walk = Math.min(1, speed);
    // Đi lắc lư nặng nề; gọi rễ thì ngửa người, giơ hai tay
    body.rotation.set(0.08 - 0.3 * cast + Math.sin(t * 0.7) * 0.03, Math.sin(t) * 0.12 * walk, Math.sin(t) * (0.02 + 0.08 * walk));
    body.position.y = Math.abs(Math.sin(t)) * 0.08 * walk;
    arms.forEach((a, i) => {
      a.rotation.x = -2 * cast + Math.sin(t + i * Math.PI) * (0.06 + 0.4 * walk) + Math.sin(t * 12) * 0.05 * cast;
      a.rotation.z = (i ? 1 : -1) * 0.35 * cast;
    });
  }
  animate(0, { speed: 0, windup: 0 });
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
  // Vết nứt rực sáng trên thân, theo màu emissive (lúc là tượng đá thì tắt)
  bronze.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace(
      '#include <emissivemap_fragment>',
      `vec3 q = vBody * 9.0;
      q += 0.9 * sin(q.yzx * 1.7);
      float crack = 1.0 - smoothstep(0.03, 0.13, abs(sin(q.x + q.y * 0.6) * cos(q.z - q.y * 0.8) + 0.25 * sin(q.y * 2.1)));
      totalEmissiveRadiance *= 1.0 + crack * 30.0;`,
    );
  };
  const man = new Humanoid('dong_nhan', bronze);
  const k = 1.58;
  man.root.scale.set(k * 1.18, k, k * 1.15);
  const metal = std(0xc2924a, { roughness: 0.45, metalness: 0.25 });
  const sword = makeSword(1.6, metal, metal, metal);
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
  // Giáp vai gai đồng
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const b = man.bones[`UpperArm${side}`];
    const at = b.getWorldPosition(new THREE.Vector3());
    [[0.02, 0.5, 0], [0.14, 0.42, 0.1], [0.14, 0.42, -0.1], [0.28, 0.32, 0]].forEach(([dx, len, dz], i) => {
      const m = mesh(g(`bm_gai${i}`, () => new THREE.ConeGeometry(0.1, len, 5).translate(0, len / 2, 0)), metal, at.x + s * dx, at.y + 0.1 - dx * 0.2, at.z + dz);
      m.rotation.z = -s * (0.15 + dx * 2.4);
      root.add(m);
      m.updateMatrixWorld(true);
      b.attach(m);
    });
  }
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
  // Ưu tiên tuyệt đối các mô hình 3D .glb gắn xương thật (Hổ trắng/xám ho_xam.glb, Ma cây tinh_linh_cay.glb, Cự Thần Đồng Nhân boss_dong_nhan.glb)
  if (kind === 'bronze_man') return bronzeBossReady() ? makeBronzeColossus(scale) : makeBronzeMan(scale);
  if (kind === 'tiger' || kind === 'm1_manh_ho') return tigerReady() ? makeGreyTiger(scale, color) : makeTiger(scale, color);
  if (kind === 'tree_spirit' || kind === 'm1_ma_cay') return treeSpiritReady() ? makeRootSpirit(scale) : makeTreeSpirit(scale);
  const reg = makeRegionalMonsterModel(kind, scale, color, { makeTreeSpirit, makeBronzeMan });
  if (reg) return reg;
  return makeTiger(scale);
}
