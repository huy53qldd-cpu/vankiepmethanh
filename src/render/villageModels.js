import * as THREE from 'three';

// Model làng dựng bằng khối hình (GDD 8, 10.1, 11.3). Mọi model quay mặt về +Z.

const mats = {};
const std = (color, opts = {}) => (mats[color + JSON.stringify(opts)] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts }));
const WOOD = 0x6b4226;
const TILE = 0x9c4a30;

function add(root, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  root.add(m);
  return m;
}
const box = (root, w, h, d, color, x, y, z) => add(root, new THREE.BoxGeometry(w, h, d), std(color), x, y, z);
const post = (root, r, h, color, x, z, y = 0) => add(root, new THREE.CylinderGeometry(r, r, h, 10), std(color), x, y + h / 2, z);

// Mái bốn mặt, góc uốn cong lên (đao đình)
function roof(root, w, d, h, curl, color, y) {
  const geo = new THREE.PlaneGeometry(2, 2, 16, 16);
  const p = geo.attributes.position;
  const ridge = Math.max(0, w - d) / w;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i);
    const v = p.getY(i);
    const t = Math.max(Math.max(0, Math.abs(u) - ridge) / (1 - ridge), Math.abs(v));
    p.setXYZ(i, (u * w) / 2, h * (1 - t) ** 1.25 + curl * (u * u * v * v) ** 3, (-v * d) / 2);
  }
  geo.computeVertexNormals();
  add(root, geo, std(color, { side: THREE.DoubleSide, flatShading: true }), 0, y, 0);
  if (ridge > 0) box(root, w * ridge + 0.4, 0.22, 0.25, 0x5f2a1c, 0, y + h, 0);
}

// Biển gỗ có chữ
function sign(root, text, w, h, size, y, z) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d');
  g.fillStyle = '#6e1a12';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#d9a441';
  g.lineWidth = 10;
  g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = '#ffe7a8';
  g.font = `800 ${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 4, c.width - 40);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  m.position.set(0, y, z);
  root.add(m);
}

// Đình làng
export function makeDinh() {
  const r = new THREE.Group();
  box(r, 12, 0.5, 6.4, 0x8d7a62, 0, 0.25, 0);
  box(r, 3.4, 0.25, 0.8, 0x9b8870, 0, 0.12, 3.5);
  box(r, 10, 2.4, 0.2, 0x7a3020, 0, 1.7, -2.2);
  box(r, 0.2, 2.4, 4, 0x7a3020, -5, 1.7, -0.4);
  for (const x of [-5, -3, -1.2, 1.2, 3, 5]) post(r, 0.17, 2.6, 0x8a2a1c, x, 2.1, 0.5);
  box(r, 10.6, 0.25, 0.25, WOOD, 0, 3.05, 2.1);
  roof(r, 13.4, 7.8, 2.7, 1.1, TILE, 3);
  sign(r, 'ĐÌNH THÁT ĐOÀI', 2.8, 0.6, 62, 2.2, 3.1);
  return r;
}

// Cổng làng
export function makeGate() {
  const root = new THREE.Group();
  for (const s of [-1, 1]) {
    box(root, 1.1, 3.4, 1.2, 0xb59a72, s * 2, 1.7, 0);
    box(root, 1.3, 0.25, 1.4, 0x8d7a62, s * 2, 3.4, 0);
  }
  box(root, 5.2, 0.8, 1, 0xb59a72, 0, 3.7, 0);
  roof(root, 6, 2.4, 1.1, 0.6, TILE, 4.1);
  sign(root, 'THÁT ĐOÀI', 2.6, 0.62, 84, 3.5, 0.9);
  // Màn sương mê thành trong lòng cổng
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.3), new THREE.MeshBasicMaterial({ color: 0x7fd0c8, transparent: true, opacity: 0.4, depthWrite: false }));
  mist.position.set(0, 1.65, 0);
  root.add(mist);
  return { root, mist };
}

// Lò rèn: lều lá, bệ lửa, đe
export function makeForge() {
  const root = new THREE.Group();
  for (const [x, z] of [[-2.4, -1.5], [2.4, -1.5], [-2.4, 1.5], [2.4, 1.5]]) post(root, 0.13, 2.5, WOOD, x, z);
  box(root, 5, 2.2, 0.15, 0x7d6a50, 0, 1.1, -1.6);
  roof(root, 6, 4.2, 1.4, 0.25, 0x7a6a44, 2.45);
  box(root, 1.6, 1, 1.1, 0x5a5048, 1.1, 0.5, 0.7);
  const fire = box(root, 1, 0.16, 0.6, 0xff7a2a, 1.1, 1.04, 0.8);
  fire.material = new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 1.6 });
  post(root, 0.25, 0.55, WOOD, -0.7, 1.6);
  box(root, 0.8, 0.22, 0.34, 0x3c4048, -0.7, 0.66, 1.6);
  return { root, fire };
}

// Quán chợ phiên: mái lá, chõng tre, thúng hàng
export function makeStall() {
  const r = new THREE.Group();
  for (const [x, z] of [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]]) post(r, 0.09, 2.2, 0x9a8a4a, x, z);
  roof(r, 5, 3, 1.2, 0, 0xb08c4c, 2.15);
  box(r, 3.4, 0.12, 1.2, 0xb59a5a, 0, 0.6, 1);
  for (const x of [-1.4, 1.4]) box(r, 0.1, 0.6, 1, 0x9a8a4a, x, 0.3, 1);
  [0xd8432f, 0xe0a83a, 0x5fa04a].forEach((c, i) => {
    const x = -1.1 + i * 1.1;
    add(r, new THREE.CylinderGeometry(0.4, 0.28, 0.24, 14), std(0xa8803c), x, 0.78, 1.1);
    add(r, new THREE.SphereGeometry(0.3, 10, 6, 0, 6.3, 0, 1.4), std(c), x, 0.82, 1.1);
  });
  return r;
}

// Cây đa: thân to, rễ phụ, tán rộng
export function makeBanyan() {
  const r = new THREE.Group();
  add(r, new THREE.CylinderGeometry(0.8, 1.4, 4.4, 9), std(0x5c4630), 0, 2.2, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const d = 1.5 + (i % 3) * 0.4;
    post(r, 0.07 + (i % 2) * 0.05, 4.4, 0x6e563c, Math.cos(a) * d, Math.sin(a) * d);
  }
  const leaf = std(0x3d6b32, { flatShading: true });
  for (const [x, y, z, s] of [[0, 6.2, 0, 2.6], [2.1, 5.4, 0.6, 1.9], [-1.9, 5.5, 0.9, 1.9], [0.5, 5.3, 2.1, 1.8], [0.2, 5.6, -2, 1.9]]) add(r, new THREE.IcosahedronGeometry(s, 1), leaf, x, y, z).scale.y = 0.72;
  return r;
}

// Giếng làng
export function makeWell() {
  const r = new THREE.Group();
  add(r, new THREE.CylinderGeometry(2.3, 2.3, 0.12, 28), std(0x9b5a3c), 0, 0.06, 0);
  add(r, new THREE.CylinderGeometry(1.05, 1.15, 0.8, 20, 1, true), std(0x8f8474, { side: THREE.DoubleSide }), 0, 0.5, 0);
  add(r, new THREE.TorusGeometry(1.08, 0.11, 8, 24), std(0xa89a86), 0, 0.9, 0).rotation.x = Math.PI / 2;
  add(r, new THREE.CircleGeometry(1.02, 20), std(0x2e6f86, { roughness: 0.2 }), 0, 0.55, 0).rotation.x = -Math.PI / 2;
  return r;
}

// Lũy tre, mỗi điểm [x, z] một khóm 3 cây
export function makeBamboo(spots) {
  const r = new THREE.Group();
  const n = spots.length * 3;
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 5, 6), std(0x7c9a46), n);
  const leaf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 2.6, 6), std(0x5c8a3a, { flatShading: true }), n);
  const o = new THREE.Object3D();
  let k = 0;
  spots.forEach(([x, z], i) => {
    for (let j = 0; j < 3; j++, k++) {
      const a = i * 1.7 + j * 2.1;
      const s = 0.8 + ((i * 7 + j * 3) % 5) * 0.09;
      o.position.set(x + Math.cos(a) * 0.45, 2.5 * s, z + Math.sin(a) * 0.45);
      o.rotation.set(Math.sin(a) * 0.09, a, Math.cos(a) * 0.09);
      o.scale.setScalar(s);
      o.updateMatrix();
      stem.setMatrixAt(k, o.matrix);
      o.position.y = 4.4 * s;
      o.updateMatrix();
      leaf.setMatrixAt(k, o.matrix);
    }
  });
  stem.castShadow = leaf.castShadow = true;
  r.add(stem, leaf);
  return r;
}

// Hàng rào tre thấp. from, to: [x, z]
export function makeFence(from, to) {
  const r = new THREE.Group();
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.round(len / 1.2);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), std(0x9a8a4a), n + 1);
  const m = new THREE.Matrix4();
  for (let i = 0; i <= n; i++) posts.setMatrixAt(i, m.makeTranslation((i / n) * len, 0.45, 0));
  r.add(posts);
  for (const y of [0.35, 0.72]) box(r, len, 0.06, 0.06, 0xa8985a, len / 2, y, 0);
  r.position.set(from[0], 0, from[1]);
  r.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  return r;
}

// Người làng, trang phục Việt (GDD 10.1)
export function makeNpc(id) {
  const r = new THREE.Group();
  const smith = id === 'tho_ren';
  const skin = std(smith ? 0xb57a50 : 0xe0b48a);
  const cloth = std({ tho_ren: 0x6a4630, ba_hang: 0x7a3f2a, thu_tu: 0x23232e }[id]);
  add(r, new THREE.CylinderGeometry(0.27, smith ? 0.32 : 0.46, 1.25, 12), cloth, 0, 0.68, 0);
  for (const s of [-1, 1]) add(r, new THREE.CapsuleGeometry(0.09, 0.5, 3, 8), smith ? skin : cloth, s * 0.36, 0.98, 0.08).rotation.set(-0.35, 0, s * 0.2);
  add(r, new THREE.SphereGeometry(0.24, 16, 12), skin, 0, 1.52, 0);
  if (id === 'thu_tu') {
    // Áo the, khăn xếp, râu bạc
    add(r, new THREE.TorusGeometry(0.2, 0.08, 8, 18), std(0x15151c), 0, 1.68, 0).rotation.x = Math.PI / 2;
    add(r, new THREE.ConeGeometry(0.11, 0.36, 8), std(0xf0f0ea), 0, 1.28, 0.2).rotation.x = Math.PI;
  } else if (smith) {
    // Khăn đầu rìu, búa
    add(r, new THREE.TorusGeometry(0.21, 0.05, 8, 18), std(0xa8231a), 0, 1.62, 0).rotation.x = Math.PI / 2;
    post(r, 0.035, 0.7, WOOD, 0.44, 0.35, 0.5);
    box(r, 0.2, 0.18, 0.36, 0x3c4048, 0.44, 1.22, 0.35);
  } else {
    // Áo tứ thân, yếm đào, thắt lưng xanh, nón quai thao
    box(r, 0.26, 0.42, 0.08, 0xe06a5a, 0, 1.02, 0.28);
    add(r, new THREE.CylinderGeometry(0.36, 0.38, 0.1, 14), std(0x4f8a5a), 0, 0.82, 0);
    add(r, new THREE.CylinderGeometry(0.58, 0.58, 0.09, 24), std(0xd8c08a), 0, 1.8, 0);
  }
  return r;
}

// Bảng tên nổi trên đầu, luôn quay về camera
export function makeLabel(name, role) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 150;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(11,8,6,0.9)';
  g.lineWidth = 12;
  for (const [t, y, font, color] of [[name, 56, '800 52px', '#ffe7a8'], [role, 116, '600 40px', '#ffffff']]) {
    g.font = `${font} system-ui, sans-serif`;
    g.strokeText(t, 256, y, 500);
    g.fillStyle = color;
    g.fillText(t, 256, y, 500);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, fog: false }));
  s.scale.set(4.4, 1.29, 1);
  s.renderOrder = 60;
  return s;
}
