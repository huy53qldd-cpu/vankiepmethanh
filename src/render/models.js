import * as THREE from 'three';

// Model TẠM dựng bằng khối hình (GDD 11.3 cho phép ở giai đoạn 1). Thay bằng model CC0 sau.
// Mọi model quay mặt về trục +Z. Trả về { root, parts, flashMats }.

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

export function makeHero() {
  const root = new THREE.Group();
  const bodyMat = std(0x2c3e66);
  const body = mesh(g('hero_body', () => new THREE.CapsuleGeometry(0.35, 0.9, 4, 12)), bodyMat, 0, 0.8, 0);
  const head = mesh(g('hero_head', () => new THREE.SphereGeometry(0.24, 16, 12)), std(0xe0b48a, { roughness: 0.7 }), 0, 1.62, 0);
  const hat = mesh(g('hero_hat', () => new THREE.ConeGeometry(0.5, 0.32, 20)), std(0xd8c08a, { roughness: 0.9 }), 0, 1.86, 0);
  const blade = mesh(
    g('hero_blade', () => new THREE.BoxGeometry(0.06, 0.06, 0.8)),
    std(0xf2e7c4, { metalness: 0.8, roughness: 0.25 }),
    0.45,
    0.9,
    0.35,
  );
  root.add(body, head, hat, blade);
  return { root, parts: { body, blade }, flashMats: [bodyMat] };
}

export function makeTiger(scale = 1, furHex = 0x8a8f96) {
  const root = new THREE.Group();
  const fur = std(furHex);
  const dark = std(0x2a2a2e);
  const torso = mesh(g('tg_torso', () => new THREE.BoxGeometry(0.7, 0.6, 1.4)), fur, 0, 0.65, 0);
  const head = mesh(g('tg_head', () => new THREE.BoxGeometry(0.55, 0.5, 0.5)), fur, 0, 0.85, 0.85);
  const eyes = mesh(g('tg_eyes', () => new THREE.BoxGeometry(0.4, 0.08, 0.05)), std(0xffd24a, { emissive: 0xffaa00, emissiveIntensity: 1.2 }), 0, 0.95, 1.11);
  const stripes = [];
  for (let i = 0; i < 3; i++) stripes.push(mesh(g('tg_stripe', () => new THREE.BoxGeometry(0.72, 0.62, 0.1)), dark, 0, 0.65, -0.35 + i * 0.35));
  const legGeo = g('tg_leg', () => new THREE.BoxGeometry(0.18, 0.45, 0.18));
  const legs = [
    [-0.25, 0.5],
    [0.25, 0.5],
    [-0.25, -0.5],
    [0.25, -0.5],
  ].map(([x, z]) => mesh(legGeo, fur, x, 0.22, z));
  const tail = mesh(g('tg_tail', () => new THREE.BoxGeometry(0.1, 0.1, 0.7)), fur, 0, 0.8, -0.95);
  tail.rotation.x = -0.5;
  root.add(torso, head, eyes, tail, ...stripes, ...legs);
  root.scale.setScalar(scale);
  return { root, parts: { legs, head }, flashMats: [fur] };
}

export function makeTreeSpirit(scale = 1) {
  const root = new THREE.Group();
  const bark = std(0x6b4a2e);
  const leaf = std(0x3f7a3a, { emissive: 0x0d2a10, emissiveIntensity: 0.6 });
  const trunk = mesh(g('ts_trunk', () => new THREE.CylinderGeometry(0.3, 0.45, 1.4, 8)), bark, 0, 0.7, 0);
  const crown = mesh(g('ts_crown', () => new THREE.IcosahedronGeometry(0.75, 0)), leaf, 0, 1.75, 0);
  const eyes = mesh(g('ts_eyes', () => new THREE.BoxGeometry(0.36, 0.08, 0.05)), std(0x9cff9c, { emissive: 0x5aff5a, emissiveIntensity: 1.5 }), 0, 1.15, 0.33);
  const armGeo = g('ts_arm', () => new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6));
  const armL = mesh(armGeo, bark, -0.45, 1.0, 0.1);
  armL.rotation.z = 0.9;
  const armR = mesh(armGeo, bark, 0.45, 1.0, 0.1);
  armR.rotation.z = -0.9;
  root.add(trunk, crown, eyes, armL, armR);
  root.scale.setScalar(scale);
  return { root, parts: { crown, armL, armR }, flashMats: [bark, leaf] };
}

export function makeModel(kind, scale) {
  if (kind === 'tiger') return makeTiger(scale);
  if (kind === 'tree_spirit') return makeTreeSpirit(scale);
  return makeTiger(scale);
}
