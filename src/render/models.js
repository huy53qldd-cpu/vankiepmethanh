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
    -0.1,
    0.35,
  );
  // rig: cả thân người; arm: trục vung kiếm ngang ngực (src/core/swingPose.js)
  const rig = new THREE.Group();
  rig.rotation.order = 'YXZ';
  const arm = new THREE.Group();
  arm.rotation.order = 'YXZ';
  arm.position.y = 1;
  arm.add(blade);
  rig.add(body, head, hat, arm);
  root.add(rig);
  return { root, parts: { body, blade, rig, arm }, flashMats: [bodyMat] };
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

// Đồng Nhân: tượng chiến binh đồng cao 3 m. Khớp với tượng mẫu trong vfx-lab để hiệu ứng ôm đúng thân.
export function makeBronzeMan(scale = 1) {
  const root = new THREE.Group();
  const bronze = std(0xc2924a, { roughness: 0.5, metalness: 0.25 });
  const box = (w, h, d, x, y, z) => mesh(g(`bm_${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), bronze, x, y, z);
  const pivot = (x, y, z, ...parts) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    p.add(...parts);
    root.add(p);
    return p;
  };
  // Chân xoay ở hông, tay phải cầm kiếm xoay ở vai
  const legL = pivot(0, 0, 0, box(0.45, 1.2, 0.5, -0.32, 0.6, 0));
  const legR = pivot(0, 0, 0, box(0.45, 1.2, 0.5, 0.32, 0.6, 0));
  const armR = pivot(0.78, 2.3, 0.05, box(0.32, 1.15, 0.4, 0, -0.5, 0), box(0.12, 0.12, 1.7, 0, -1.05, 0.75));
  const eyes = mesh(g('bm_eyes', () => new THREE.BoxGeometry(0.34, 0.07, 0.05)), std(0xffe9a0, { emissive: 0xffc040, emissiveIntensity: 1.6 }), 0, 2.8, 0.31);
  root.add(box(1.2, 1.3, 0.75, 0, 1.8, 0), box(0.32, 1.15, 0.4, -0.78, 1.8, 0.05), box(0.5, 0.52, 0.5, 0, 2.74, 0.05), eyes);
  root.scale.setScalar(scale);
  return { root, parts: { legL, legR, armR, eyes }, flashMats: [bronze] };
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
