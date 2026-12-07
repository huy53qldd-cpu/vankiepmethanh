import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clip, geometry, paint, skinned } from './assets.js';
import { Humanoid } from './Humanoid.js';

// Làng Thát Đoài (GDD 8, 10.1). Nhà cửa tự dựng theo kiểu Việt; người, trâu, cây cỏ, đồ đạc từ model CC0.
// Mỗi công trình gom thành 1 lưới màu ở đỉnh + lưới mái để ít lượt vẽ. Mọi model quay mặt về +Z.

const WOOD = 0x6b4226;
const RED = 0x9a2a1c;
const STONE = 0xa89c88;
const BAMBOO = 0xb09a54;
const solid = paint();
const rnd = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Gom nhiều khối thành 1 lưới
class Kit {
  constructor() {
    this.list = [];
  }

  // color = null: giữ màu sẵn có ở đỉnh
  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && !(k === 'color' && color === null)) g.deleteAttribute(k);
    if (color !== null) {
      const c = new THREE.Color(color);
      const a = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    if (m) g.applyMatrix4(m);
    this.list.push(g);
    return this;
  }

  box(w, h, d, color, x, y, z, ry = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, at(x, y, z, 0, ry));
  }

  post(r, h, color, x, z, y = 0, top = r) {
    return this.add(new THREE.CylinderGeometry(top, r, h, 10), color, at(x, y + h / 2, z));
  }

  // Đồ trong models.bin
  prop(name, x, y, z, size, ry = 0) {
    return this.add(geometry(name), null, at(x, y, z, 0, ry, 0, size));
  }

  build(root = new THREE.Group()) {
    const m = new THREE.Mesh(mergeGeometries(this.list), solid);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return root;
  }
}

// ---------- Mái ----------
function canvasMap(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
// Ngói mũi hài, hàng so le
const tiles = canvasMap(256, (g, s) => {
  const n = 4;
  const w = s / n;
  g.fillStyle = '#5a2418';
  g.fillRect(0, 0, s, s);
  for (let r = n; r >= -1; r--) {
    for (let i = -1; i <= n; i++) {
      const x = (i + (r % 2 ? 0.5 : 0)) * w;
      const y = r * w;
      g.fillStyle = ['#b65a38', '#a84c30', '#c2683f', '#9c4630'][(((r + n) % n) * 7 + ((i + n) % n) * 5) % 4];
      g.beginPath();
      g.moveTo(x + 2, y - 6);
      g.lineTo(x + 2, y + w * 0.75);
      g.quadraticCurveTo(x + w * 0.2, y + w * 1.02, x + w / 2, y + w * 1.14);
      g.quadraticCurveTo(x + w * 0.8, y + w * 1.02, x + w - 2, y + w * 0.75);
      g.lineTo(x + w - 2, y - 6);
      g.fill();
      g.fillStyle = 'rgba(255,210,170,0.16)';
      g.fillRect(x + 8, y + w * 0.25, 6, w * 0.55);
    }
  }
});
// Rơm rạ, lá cọ
const straw = canvasMap(256, (g, s) => {
  g.fillStyle = '#b8934e';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = ['rgba(90,62,24,0.35)', 'rgba(240,208,130,0.4)', 'rgba(140,104,48,0.4)'][i % 3];
    g.fillRect(rnd(i) * s, rnd(i + 5000) * s, 2, 18 + rnd(i + 900) * 40);
  }
  for (let y = 0; y < s; y += 64) {
    const f = g.createLinearGradient(0, y, 0, y + 22);
    f.addColorStop(0, 'rgba(60,38,12,0.55)');
    f.addColorStop(1, 'rgba(60,38,12,0)');
    g.fillStyle = f;
    g.fillRect(0, y, s, 22);
  }
});
const roofMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
const TILED = roofMat(tiles);
const THATCH = roofMat(straw);

// Mái bốn mặt; curl: góc uốn cong lên (đao đình); cell: một ô ảnh phủ mấy mét
function roof(root, w, d, h, curl, mat, y, cell = 1.5) {
  const geo = new THREE.PlaneGeometry(2, 2, 20, 16).toNonIndexed();
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  const ridge = Math.max(0, w - d) / w;
  const side = (u) => Math.max(0, Math.abs(u) - ridge) / (1 - ridge);
  for (let i = 0; i < p.count; i += 3) {
    const us = [0, 1, 2].map((k) => p.getX(i + k));
    const vs = [0, 1, 2].map((k) => p.getY(i + k));
    const end = side((us[0] + us[1] + us[2]) / 3) > Math.abs(vs[0] + vs[1] + vs[2]) / 3;
    for (let k = 0; k < 3; k++) {
      const u = us[k];
      const v = vs[k];
      const t = Math.max(side(u), Math.abs(v));
      const px = (u * w) / 2;
      const pz = (-v * d) / 2;
      p.setXYZ(i + k, px, h * (1 - t) ** 1.25 + curl * (u * u * v * v) ** 3, pz);
      uv.setXY(i + k, (end ? pz : px) / cell, (-t * Math.hypot(d / 2, h)) / cell);
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y;
  m.castShadow = m.receiveShadow = true;
  root.add(m);
}

// Bờ nóc, bờ dải và đầu đao của mái ngói
function ridges(kit, w, d, h, curl, y) {
  const half = Math.max(0, w - d) / 2;
  const color = 0xd8c7a4;
  if (half > 0) kit.box(half * 2 + 0.5, 0.3, 0.26, color, 0, y + h + 0.08, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push(new THREE.Vector3(sx * (half + (t * d) / 2), y + h * (1 - t) ** 1.25 + curl * ((half * 2 + t * d) / w) ** 6 * t ** 6 + 0.08, (sz * t * d) / 2));
      }
      const e = pts[8];
      pts.push(new THREE.Vector3(e.x + sx * 0.18, e.y + curl * 0.35, e.z + sz * 0.18));
      kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.11, 5), color);
    }
  }
}

// Lưỡng long chầu nhật trên nóc
function dragons(kit, y, span) {
  for (const s of [-1, 1]) {
    const pts = [[0.75, 0.55], [1, 0.75], [1.35, 0.35], [1.8, 0.62], [2.25, 0.3], [2.7, 0.5], [3.1, 0.2]].map(([x, h]) => new THREE.Vector3((s * x * span) / 3.1, y + h, 0));
    kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.1, 6), 0x4f9a86);
    kit.add(new THREE.ConeGeometry(0.15, 0.36, 6), 0x4f9a86, at(pts[0].x - s * 0.08, y + 0.6, 0, 0, 0, s * 1.9));
    for (let i = 1; i < 6; i++) kit.add(new THREE.ConeGeometry(0.07, 0.24, 4), 0xe0ad4a, at(pts[i].x, pts[i].y + 0.17, 0));
  }
  kit.add(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 18), 0xf0c04a, at(0, y + 0.62, 0, Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    kit.add(new THREE.ConeGeometry(0.07, 0.26, 4), 0xe8843a, at(Math.cos(a) * 0.42, y + 0.62 + Math.sin(a) * 0.42, 0, 0, 0, a - Math.PI / 2));
  }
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

const lantern = (k, x, y, z) =>
  k
    .add(new THREE.SphereGeometry(0.2, 10, 8), 0xd8321f, at(x, y, z, 0, 0, 0, 1, 1.15, 1))
    .add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 8), 0xe0ad4a, at(x, y + 0.23, z))
    .add(new THREE.CylinderGeometry(0.03, 0.06, 0.24, 5), 0xe0ad4a, at(x, y - 0.33, z));

// ---------- Công trình ----------
// Đình làng: nền đá, cột son, cửa bức bàn, mái đao cong
export function makeDinh() {
  const r = new THREE.Group();
  const k = new Kit();
  k.box(12, 0.5, 6.4, STONE, 0, 0.25, 0).box(12.3, 0.12, 6.7, 0x8d8270, 0, 0.06, 0);
  for (let i = 0; i < 3; i++) k.box(3.4, 0.17, 0.34, 0xb8ac98, 0, 0.42 - i * 0.16, 3.36 + i * 0.32);
  for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.26, 8, 6), 0x9a8f7c, at(s * 1.9, 0.5, 3.9)).box(0.3, 0.5, 1, 0x9a8f7c, s * 1.9, 0.25, 3.6);
  k.box(10, 2.5, 0.2, 0x7a3020, 0, 1.75, -2.2).box(0.2, 2.5, 4, 0x7a3020, -5, 1.75, -0.4).box(0.2, 2.5, 2, 0x7a3020, 5, 1.75, -1.2);
  // Cửa bức bàn, song tiện
  for (let x = -4.4; x <= 4.5; x += 1.1) {
    if (Math.abs(x) < 1.2) continue;
    k.box(1, 1.1, 0.08, 0x8f4a28, x, 1.05, 0.5);
    for (let j = -2; j <= 2; j++) k.box(0.06, 1, 0.06, 0xb0683a, x + j * 0.19, 2.1, 0.5);
  }
  for (const x of [-5, -3, -1.2, 1.2, 3, 5]) {
    k.post(0.17, 2.7, RED, x, 2.1, 0.5).post(0.27, 0.16, STONE, x, 2.1, 0.5, 0.22);
    k.box(0.16, 0.3, 1.1, WOOD, x, 2.95, 2.5);
  }
  k.box(10.6, 0.3, 0.25, WOOD, 0, 3.05, 2.1).box(10.6, 0.12, 0.3, 0xd9a441, 0, 2.86, 2.1);
  // Hương án giữa đình
  k.box(1.8, 0.8, 0.7, RED, 0, 0.9, -1.2).box(2, 0.1, 0.8, 0xd9a441, 0, 1.33, -1.2).post(0.16, 0.26, 0xd9a441, 0, -1.2, 1.38, 0.2);
  for (const x of [-2.1, 2.1]) lantern(k, x, 2.4, 2.75);
  ridges(k, 13.4, 7.8, 2.7, 1.1, 3);
  dragons(k, 5.85, 2.5);
  k.build(r);
  roof(r, 13.4, 7.8, 2.7, 1.1, TILED, 3);
  sign(r, 'ĐÌNH THÁT ĐOÀI', 2.8, 0.6, 62, 2.55, 3.02);
  return r;
}

// Cổng làng: trụ gạch, vòm cuốn, hai tầng mái
export function makeGate() {
  const root = new THREE.Group();
  const k = new Kit();
  const wall = 0xd2b88a;
  for (const s of [-1, 1]) {
    k.box(1.2, 3.5, 1.3, wall, s * 2.05, 1.75, 0).box(1.4, 0.4, 1.5, 0x8d8270, s * 2.05, 0.2, 0).box(1.36, 0.16, 1.46, 0xa8623f, s * 2.05, 3.3, 0);
    k.box(0.5, 2, 0.06, 0xa8382a, s * 2.05, 1.8, 0.67);
    k.box(0.9, 2.2, 0.8, 0xc4a878, s * 3, 1.1, -0.1).box(1.1, 0.14, 1, 0xa8623f, s * 3, 2.25, -0.1);
    k.add(new THREE.SphereGeometry(0.26, 8, 6), wall, at(s * 3.1, 2.5, -0.1));
    lantern(k, s * 1.2, 2.5, 0.75);
  }
  // Vòm cuốn
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    k.add(new THREE.BoxGeometry(0.62, 0.3, 1.1), i % 2 ? 0xb06a48 : 0xc07a54, at(Math.cos(a) * 1.55, 2.55 + Math.sin(a) * 0.85, 0, 0, 0, a - Math.PI / 2));
  }
  k.box(5.2, 0.75, 1.1, wall, 0, 3.78, 0).box(2.6, 1, 0.9, wall, 0, 5, 0);
  ridges(k, 6.2, 2.6, 0.9, 0.6, 4.1);
  ridges(k, 3.8, 2, 0.8, 0.5, 5.4);
  k.build(root);
  roof(root, 6.2, 2.6, 0.9, 0.6, TILED, 4.1);
  roof(root, 3.8, 2, 0.8, 0.5, TILED, 5.4);
  sign(root, 'THÁT ĐOÀI', 2.6, 0.62, 84, 3.8, 0.58);
  // Màn sương mê thành trong lòng cổng
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.2), new THREE.MeshBasicMaterial({ color: 0x7fd0c8, transparent: true, opacity: 0.4, depthWrite: false }));
  mist.position.set(0, 1.6, 0);
  root.add(mist);
  return { root, mist };
}

// Lò rèn: lều rơm, bệ lửa, ống bễ, đe, hàng đã rèn
export function makeForge() {
  const root = new THREE.Group();
  const k = new Kit();
  for (const [x, z] of [[-2.4, -1.5], [2.4, -1.5], [-2.4, 1.5], [2.4, 1.5]]) k.post(0.13, 2.6, WOOD, x, z);
  k.box(5, 2.2, 0.15, 0xa88a60, 0, 1.1, -1.6);
  k.box(1.7, 0.9, 1.2, 0x7a6656, 1.1, 0.45, 0.7).box(1.9, 0.14, 1.4, 0x5a4c42, 1.1, 0.95, 0.7).box(0.7, 1.5, 0.6, 0x6a5848, 1.6, 1.6, -0.6);
  for (const x of [2.15, 2.5]) k.post(0.15, 1.1, 0x8f6538, x, 1.3);
  // Giáo, kiếm treo vách
  for (let i = 0; i < 5; i++) k.box(0.07, 1.1, 0.04, 0xc8ccd2, -2 + i * 0.4, 1.4, -1.5).box(0.22, 0.07, 0.07, 0xd9a441, -2 + i * 0.4, 0.95, -1.49);
  k.prop('hom', -2, 0, 0.5, 3.6, 0.3).prop('noi', 2.9, 0, 2, 2.2).prop('da_2', 3, 0, 0.6, 0.8);
  k.build(root);
  roof(root, 6.2, 4.4, 1.6, 0.1, THATCH, 2.45);
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 1.6, flatShading: true }));
  fire.position.set(1, 1.02, 0.85);
  fire.scale.y = 0.5;
  root.add(fire);
  return { root, fire };
}

// Quán chợ phiên: mái lá, chõng tre, thúng mẹt đầy hàng
export function makeStall() {
  const r = new THREE.Group();
  const k = new Kit();
  for (const [x, z] of [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]]) k.post(0.08, 2.25, BAMBOO, x, z);
  k.box(4, 1.1, 0.06, 0xc0a468, 0, 0.75, -1.2);
  for (let i = 0; i < 9; i++) k.box(3.5, 0.07, 0.13, i % 2 ? BAMBOO : 0xc4ae68, 0, 0.6, 0.45 + i * 0.14);
  for (const x of [-1.5, 1.5]) k.box(0.1, 0.6, 1.1, 0x9a8a4a, x, 0.3, 1);
  [0xd8432f, 0xf0a83a, 0x6fb04a, 0xe8d35a].forEach((c, i) => {
    const x = -1.25 + i * 0.84;
    k.add(new THREE.CylinderGeometry(0.36, 0.25, 0.2, 12), 0xa8803c, at(x, 0.74, 1.05));
    k.add(new THREE.IcosahedronGeometry(0.12, 0), c, at(x, 0.96, 1.05));
    for (let j = 0; j < 7; j++) k.add(new THREE.IcosahedronGeometry(0.11, 0), c, at(x + Math.cos(j * 0.9) * 0.2, 0.87, 1.05 + Math.sin(j * 0.9) * 0.2));
  });
  for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(0.34, 0.24, 14), 0xe6d29c, at(-1.4 + i * 0.5, 1.75 - i * 0.12, -1.1, 1.1));
  k.prop('bao', -2.6, 0, 1.4, 5, 0.4).prop('bao', -2.7, 0.3, 1.35, 4.6, 1.2).prop('hom', 2.6, 0, 0.9, 3.4, 0.4);
  k.build(r);
  roof(r, 5.2, 3.4, 1.35, 0, THATCH, 2.15);
  return r;
}

// Nhà tranh vách đất
export function makeHouse() {
  const r = new THREE.Group();
  const k = new Kit();
  k.box(4, 0.25, 3.6, 0x9a8468, 0, 0.12, 0).box(3.7, 2, 2.8, 0xcaa876, 0, 1.2, -0.2).box(0.9, 1.6, 0.1, 0x5a3a20, 0, 1.05, 1.22);
  for (const s of [-1, 1]) {
    k.box(0.7, 0.7, 0.1, 0x3a2818, s * 1.2, 1.35, 1.2).post(0.08, 2.1, WOOD, s * 1.8, 1.65);
    for (let j = -1; j <= 1; j++) k.box(0.05, 0.7, 0.12, BAMBOO, s * 1.2 + j * 0.2, 1.35, 1.22);
  }
  k.prop('ghe', -1.1, 0.25, 1.55, 1.7).add(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 10), 0x8a4a2a, at(1.2, 0.55, 1.6));
  k.build(r);
  roof(r, 5, 4.6, 1.9, 0, THATCH, 2.05);
  return r;
}

// Cây đa: thân to, rễ phụ, tán rộng, miếu nhỏ dưới gốc
export function makeBanyan() {
  const k = new Kit();
  for (let i = 0; i < 7; i++) {
    const d = i ? 0.62 : 0;
    const a = i * 0.9;
    k.add(new THREE.CylinderGeometry(0.42, 0.75, 4.6, 7), i % 2 ? 0x6e563c : 0x5f4a33, at(Math.cos(a) * d, 2.2, Math.sin(a) * d, Math.sin(a) * 0.1, i, -Math.cos(a) * 0.1));
  }
  for (let i = 0; i < 11; i++) {
    const d = 1.7 + (i % 3) * 0.35;
    k.add(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 5), 0x7d6448, at(Math.cos(i * 0.57) * d, 2.3, Math.sin(i * 0.57) * d, 0, 0, (i % 3) * 0.05 - 0.05));
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const d = Math.sqrt(i / 26) * 3.5;
    k.add(new THREE.IcosahedronGeometry(0.95 + rnd(i) * 0.55, 1), [0x3f7434, 0x4f8a3a, 0x5f9a42, 0x356a30][i % 4], at(Math.cos(a) * d, 6.2 - d * 0.36 + rnd(i + 40) * 0.5, Math.sin(a) * d, i, i, 0, 1, 0.7, 1));
  }
  k.box(1, 0.5, 0.8, STONE, 1.2, 0.25, 1.7, 0.6).box(0.7, 0.7, 0.5, RED, 1.2, 0.8, 1.7, 0.6);
  k.add(new THREE.ConeGeometry(0.75, 0.4, 4), 0xa84c30, at(1.2, 1.35, 1.7, 0, 0.6 + Math.PI / 4)).post(0.1, 0.16, 0xd9a441, 1.65, 2.25, 0, 0.13);
  return k.build();
}

// Giếng làng
export function makeWell() {
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(2.3, 2.35, 0.12, 28), 0xb06a48, at(0, 0.06, 0));
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 3; j++) {
      const a = (i / 14) * Math.PI * 2 + j * 0.2;
      k.add(new THREE.BoxGeometry(0.46, 0.27, 0.26), [0xa89c88, 0x948a78, 0xb8ac98][(i + j) % 3], at(Math.sin(a) * 1.08, 0.24 + j * 0.28, Math.cos(a) * 1.08, 0, a));
    }
  }
  k.add(new THREE.CylinderGeometry(1, 1, 0.05, 20), 0x3a86a0, at(0, 0.6, 0));
  k.add(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), 0x8f6538, at(1.6, 0.27, 0.9)).add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 10), 0x5aa8c0, at(1.6, 0.43, 0.9));
  return k.build();
}

// Ao sen bầu dục, bờ đá. a, b: hai bán kính
export function makePond(a, b) {
  const k = new Kit();
  for (let i = 0; i < 34; i++) {
    const t = (i / 34) * Math.PI * 2;
    k.prop(`da_${(i % 3) + 1}`, Math.cos(t) * a, -0.08, Math.sin(t) * b, 0.75 + rnd(i) * 0.4, i * 1.7);
  }
  for (let i = 0; i < 15; i++) {
    const d = Math.sqrt((i + 0.5) / 15) * 0.78;
    k.prop('sen', Math.cos(i * 2.4) * a * d, 0.06, Math.sin(i * 2.4) * b * d, 0.75 + rnd(i) * 0.5, i);
  }
  const root = k.build();
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({ color: 0x2f7f8c, roughness: 0.25, emissive: 0x0c2e34 }));
  water.rotation.x = -Math.PI / 2;
  water.scale.set(a, b, 1);
  water.position.y = 0.04;
  water.receiveShadow = true;
  root.add(water);
  return root;
}

// ---------- Cây cỏ ----------
const GRASS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
// spots: [x, z, cỡ, góc quay]
export function scatter(geo, spots, shadow = true) {
  const m = new THREE.InstancedMesh(geo, geo.attributes.normal ? GRASS : solid, spots.length);
  spots.forEach(([x, z, s = 1, ry = 0], i) => m.setMatrixAt(i, at(x, 0, z, 0, ry, 0, s)));
  m.castShadow = shadow;
  m.computeBoundingSphere();
  return m;
}
// Khóm cỏ, lúa: vài lá nhọn hai mặt, pháp tuyến hướng lên để sáng đều như mặt đất
export function tuft(blades, height, spread, low, high) {
  const pos = [];
  const col = [];
  const a = new THREE.Color(low).toArray();
  const b = new THREE.Color(high).toArray();
  const w = 0.05 * height ** 0.5;
  for (let i = 0; i < blades; i++) {
    const c = Math.cos(i * 2.4);
    const s = Math.sin(i * 2.4);
    const d = spread * 0.4;
    const l = [c * d - s * w, 0, s * d + c * w];
    const r = [c * d + s * w, 0, s * d - c * w];
    const tip = [c * spread, height * (0.7 + rnd(i) * 0.3), s * spread];
    pos.push(...l, ...r, ...tip, ...r, ...l, ...tip);
    col.push(...a, ...a, ...b, ...a, ...a, ...b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

// Hàng rào tre thấp, nan chéo. from, to: [x, z]
export function makeFence(from, to) {
  const k = new Kit();
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.round(len / 1.2);
  for (let i = 0; i <= n; i++) k.post(0.055, 0.95, i % 2 ? BAMBOO : 0x9a8a4a, (i / n) * len, 0);
  for (let i = 0; i < n; i++) k.add(new THREE.BoxGeometry(1.35, 0.045, 0.03), 0xc4ae68, at(((i + 0.5) / n) * len, 0.5, 0.05, 0, 0, i % 2 ? 0.5 : -0.5));
  for (const y of [0.3, 0.76]) k.box(len, 0.06, 0.06, 0xb8a25c, len / 2, y, 0);
  const r = k.build();
  r.position.set(from[0], 0, from[1]);
  r.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  return r;
}

// Đồ lặt vặt quanh làng: [tên, x, z, cỡ, góc]
export function makeProps(list) {
  const k = new Kit();
  for (const [name, x, z, s, ry] of list) k.prop(name, x, 0, z, s, ry);
  return k.build();
}

// ---------- Người, trâu ----------
// Người làng, trang phục Việt (GDD 10.1). animate(t): t giây
export function makeNpc(id) {
  const man = new Humanoid(id, paint());
  const root = man.root;
  if (id !== 'tho_ren') {
    const animate = (t) => {
      const breath = Math.sin(t * 1.8) * 0.025;
      man.legs(0, 0);
      man.turn('Chest', breath);
      man.turn('Head', breath + 0.06, Math.sin(t * 0.45) * 0.3);
      // Hai tay chắp trước bụng
      for (const s of ['L', 'R']) man.hang(s, breath, 1.35, 0.35, 0.12);
    };
    animate(0);
    return { root, animate };
  }
  // Thợ rèn nện búa xuống đe trước mặt: giơ chậm, đập nhanh
  new Kit().post(0.26, 0.5, 0x7a5636, -0.12, 0.72).box(0.5, 0.18, 0.26, 0x4a4f58, -0.12, 0.59, 0.72).box(0.26, 0.04, 0.07, 0xff8a3a, -0.14, 0.7, 0.72).build(root);
  const hammer = new Kit().box(0.04, 0.04, 0.5, WOOD, 0, 0, 0.2).box(0.1, 0.26, 0.11, 0x4a4f58, 0, 0, 0.44).build();
  root.add(hammer);
  const hand = new THREE.Vector3();
  const animate = (t) => {
    const c = (t * 0.75) % 1;
    const up = c < 0.7 ? Math.sin((c / 0.7) * Math.PI * 0.5) : Math.max(0, 1 - (c - 0.7) / 0.1);
    man.legs(0, 0, 0.5);
    man.turn('Abdomen', 0.3 - up * 0.2);
    man.turn('Chest', 0.1 - up * 0.1, up * -0.25);
    man.turn('Head', 0.1);
    man.hang('R', 0, 0.9 + up * 0.7, 0.35 + up * 1.2, 0.15);
    man.hang('L', 0, 0.9, 0.45, 0.1);
    man.reach('R', hand, 0, hand);
    hammer.position.copy(hand);
    hammer.rotation.set(0.35 - up * 1.5, 0, 0);
  };
  animate(0);
  return { root, animate };
}

export function makeBuffalo() {
  const b = skinned('trau', paint());
  const mixer = new THREE.AnimationMixer(b.root);
  mixer.clipAction(clip('trau', 'gam_co')).play();
  return { root: b.root, mixer };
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
