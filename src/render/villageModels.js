import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clip, geometry, paint, skinned } from './assets.js';
import { Humanoid } from './Humanoid.js';

// Làng Thát Đoài — Phương án 1: Nắng Chiều Vàng Mật Xứ Đoài (Đường Lâm · Sơn Tây).
// Quần thể: Đình Làng 5 gian mái ngói mũi hài đỏ nâu + đôi nghê đá, Cây Đa nghìn năm + Miếu gốc đa + nắng xiên,
// Giếng Đá Ong tròn rêu phong, Tường Đá Ong + Cổng Làng, Sạp Chợ Tre Bà Hàng, Lò Rèn Đa Sỹ ống khói lửa bễ,
// Hiên Thuốc Nam Ông Lang 5 mẹt thảo dược & bầu hồ lô, Ao Sen bến đò Cô Lái Đò Lam, núi Tản Viên,
// cùng đôi chó cỏ Việt Nam sống động: Quýt (đen vàng tai vểnh) & Cụp (cún con 1 tháng đen đốm trắng tai cụp mặt hiền).

const IRONWOOD = 0x4b2e1b;
const WOOD = 0x6b4226;
const WOOD_LIGHT = 0x8f6239;
const RED_LACQUER = 0xa82e1e;
const GOLD_TRIM = 0xdba646;
const BLUESTONE = 0x87857c;
const BLUESTONE_DARK = 0x68665e;
const MOSS_STONE = 0x6d7854;
const LATERITE = 0x8e4c27;
const LATERITE_DARK = 0x6b3519;
const BAMBOO = 0xb99d58;
const BAMBOO_DARK = 0x8f763c;
const TERRACOTTA = 0x8b4324;

const solid = paint();
const rnd = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );

// Gom nhiều khối low-poly có màu đỉnh thành 1 lưới để tối ưu draw-call
class Kit {
  constructor() {
    this.list = [];
  }

  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && !(k === 'color' && color === null)) g.deleteAttribute(k);
    }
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

  post(r, h, color, x, z, y = 0, top = r, seg = 10) {
    return this.add(new THREE.CylinderGeometry(top, r, h, seg), color, at(x, y + h / 2, z));
  }

  prop(name, x, y, z, size, ry = 0) {
    return this.add(geometry(name), null, at(x, y, z, 0, ry, 0, size));
  }

  build(root = new THREE.Group(), mat = solid) {
    if (!this.list.length) return root;
    const merged = mergeGeometries(this.list);
    merged.computeVertexNormals();
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return root;
  }
}

// ---------- Vật liệu Mái Ngói Mũi Hài Đỏ Nâu Rêu Phong, Mái Tranh, Liếp Tre & Đá Ong Xứ Đoài ----------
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

// Ngói mũi hài đất nung đỏ nâu cổ kính phủ rêu nhẹ chuẩn Phương án 1
const tiles = canvasMap(256, (g, s) => {
  const n = 5;
  const w = s / n;
  g.fillStyle = '#3b180d';
  g.fillRect(0, 0, s, s);
  const palette = ['#a94b2a', '#963d20', '#bd5935', '#87341a', '#b2512e'];
  for (let r = n; r >= -1; r--) {
    for (let i = -1; i <= n; i++) {
      const x = (i + (r % 2 ? 0.5 : 0)) * w;
      const y = r * w;
      const seed = (((r + n) % n) * 11 + ((i + n) % n) * 7) % palette.length;
      g.fillStyle = palette[seed];
      g.beginPath();
      g.moveTo(x + 2, y - 6);
      g.lineTo(x + 2, y + w * 0.72);
      g.quadraticCurveTo(x + w * 0.22, y + w * 1.02, x + w * 0.5, y + w * 1.15);
      g.quadraticCurveTo(x + w * 0.78, y + w * 1.02, x + w - 2, y + w * 0.72);
      g.lineTo(x + w - 2, y - 6);
      g.fill();

      g.strokeStyle = 'rgba(42, 14, 6, 0.55)';
      g.lineWidth = 2;
      g.stroke();

      // Ánh nắng chiều hắt sống ngói
      g.fillStyle = 'rgba(255, 206, 142, 0.22)';
      g.fillRect(x + w * 0.28, y + w * 0.18, w * 0.22, w * 0.52);
    }
  }
  // Rêu phong cổ kính điểm xuyết trên mái ngói
  for (let i = 0; i < 110; i++) {
    g.fillStyle = i % 2 ? 'rgba(92, 114, 52, 0.26)' : 'rgba(62, 78, 36, 0.22)';
    g.beginPath();
    g.ellipse(rnd(i) * s, rnd(i + 300) * s, 4 + rnd(i + 90) * 12, 3 + rnd(i + 180) * 8, i, 0, Math.PI * 2);
    g.fill();
  }
});

// Mái tranh rơm vàng nâu Xứ Đoài
const straw = canvasMap(256, (g, s) => {
  g.fillStyle = '#9e7b42';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = ['rgba(74,50,20,0.38)', 'rgba(232,196,118,0.42)', 'rgba(136,98,46,0.42)'][i % 3];
    g.fillRect(rnd(i) * s, rnd(i + 5000) * s, 2.2, 16 + rnd(i + 900) * 38);
  }
  for (let y = 0; y < s; y += 64) {
    const f = g.createLinearGradient(0, y, 0, y + 22);
    f.addColorStop(0, 'rgba(52,32,10,0.55)');
    f.addColorStop(1, 'rgba(52,32,10,0)');
    g.fillStyle = f;
    g.fillRect(0, y, s, 22);
  }
});

// Mái liếp tre chẻ buộc lạt cho Sạp Chợ Tre Bà Hàng
const bambooAwningTex = canvasMap(256, (g, s) => {
  g.fillStyle = '#8b6f3b';
  g.fillRect(0, 0, s, s);
  const slats = 16;
  const sw = s / slats;
  for (let i = 0; i < slats; i++) {
    g.fillStyle = ['#c4a562', '#b39350', '#cfb270', '#a48544'][i % 4];
    g.fillRect(i * sw + 1, 0, sw - 2, s);
    g.fillStyle = 'rgba(255, 236, 184, 0.22)';
    g.fillRect(i * sw + 3, 0, 3, s);
  }
  // Đốt tre & dây lạt buộc ngang
  for (const y of [42, 128, 214]) {
    g.fillStyle = 'rgba(68, 46, 18, 0.65)';
    g.fillRect(0, y - 3, s, 6);
  }
});

// Đá ong Xứ Đoài lỗ tổ ong tự nhiên + rêu xanh ẩm
const lateriteTex = canvasMap(256, (g, s) => {
  g.fillStyle = '#5c2e16';
  g.fillRect(0, 0, s, s);
  const rows = 4;
  const cols = 2;
  const bh = s / rows;
  const bw = s / cols;
  const tones = ['#945029', '#824220', '#a45d33', '#783b1c'];
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off;
      const y = r * bh;
      g.fillStyle = tones[(r * 3 + c + 4) % tones.length];
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
  }
  // Lỗ tổ ong đặc trưng của đá ong Sơn Tây - Xứ Đoài
  for (let i = 0; i < 420; i++) {
    g.fillStyle = i % 3 === 0 ? 'rgba(38, 16, 6, 0.62)' : 'rgba(58, 26, 10, 0.45)';
    g.beginPath();
    g.arc(rnd(i) * s, rnd(i + 700) * s, 1.4 + rnd(i + 1200) * 3.2, 0, Math.PI * 2);
    g.fill();
  }
  // Mảng rêu xanh cổ kính
  for (let i = 0; i < 75; i++) {
    g.fillStyle = 'rgba(88, 116, 48, 0.34)';
    g.beginPath();
    g.ellipse(rnd(i + 50) * s, rnd(i + 950) * s, 5 + rnd(i) * 14, 3 + rnd(i + 20) * 8, i, 0, Math.PI * 2);
    g.fill();
  }
});

const roofMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.88, side: THREE.DoubleSide, flatShading: true });
const TILED = roofMat(tiles);
const THATCH = roofMat(straw);
const BAMBOO_ROOF = roofMat(bambooAwningTex);
const LATERITE_MAT = new THREE.MeshStandardMaterial({ map: lateriteTex, roughness: 0.94 });
const GLAZED_JAR_MAT = new THREE.MeshStandardMaterial({ color: 0x74351a, roughness: 0.28, metalness: 0.08 });

// Mái bốn mặt uốn cong đầu đao truyền thống Việt Nam
function roof(root, w, d, h, curl, mat, y, cell = 1.4) {
  const geo = new THREE.PlaneGeometry(2, 2, 22, 16).toNonIndexed();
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

// Bờ nóc, bờ chảy & 4 đầu đao cong vút bằng đá/vữa xám rêu chuẩn Phương án 1
function ridges(kit, w, d, h, curl, y, ridgeCol = 0x8f897c) {
  const half = Math.max(0, w - d) / 2;
  if (half > 0) {
    kit.box(half * 2 + 0.45, 0.28, 0.24, ridgeCol, 0, y + h + 0.08, 0);
    // Hai kìm nóc đầu bờ nóc
    for (const sx of [-1, 1]) {
      kit.box(0.24, 0.44, 0.26, 0x9b9486, sx * (half + 0.14), y + h + 0.34, 0);
      kit.add(new THREE.SphereGeometry(0.14, 7, 6), 0xa8a090, at(sx * (half + 0.14), y + h + 0.56, 0));
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push(
          new THREE.Vector3(
            sx * (half + (t * d) / 2),
            y + h * (1 - t) ** 1.25 + curl * ((half * 2 + t * d) / w) ** 6 * t ** 6 + 0.08,
            (sz * t * d) / 2,
          ),
        );
      }
      const e = pts[8];
      pts.push(new THREE.Vector3(e.x + sx * 0.24, e.y + curl * 0.46, e.z + sz * 0.24));
      kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.1, 6), ridgeCol);
    }
  }
}

function sign(root, text, w, h, size, y, z) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d');
  g.fillStyle = '#5a1810';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#d9a441';
  g.lineWidth = 10;
  g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = '#ffe7a8';
  g.font = `800 ${size}px 'Playfair Display', Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 3, c.width - 40);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  m.position.set(0, y, z);
  root.add(m);
}

// Đôi Nghê Đá Chầu bậc thềm Đình Làng chuẩn văn hóa Bắc Bộ
function addStoneNghe(kit, x, baseY, z) {
  // Bệ đá chạm khắc
  kit.box(0.68, 0.42, 0.86, BLUESTONE_DARK, x, baseY + 0.21, z);
  kit.box(0.58, 0.1, 0.76, BLUESTONE, x, baseY + 0.45, z);
  // Thân nghê ngồi chầu uy nghi
  const ny = baseY + 0.5;
  kit.add(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 8), 0x9b988d, at(x, ny + 0.24, z - 0.04, 0.18));
  // Ngực nở & bờm xoắn
  kit.add(new THREE.SphereGeometry(0.21, 8, 7), 0xa5a296, at(x, ny + 0.42, z + 0.06));
  // Đầu nghê ngẩng cao + mõm sư tử + sừng nhỏ
  kit.add(new THREE.SphereGeometry(0.18, 8, 7), 0xaba89c, at(x, ny + 0.64, z + 0.1));
  kit.box(0.19, 0.13, 0.18, 0x9c998e, x, ny + 0.61, z + 0.23);
  for (const s of [-1, 1]) {
    kit.box(0.06, 0.13, 0.08, 0x8d8a7f, x + s * 0.14, ny + 0.74, z + 0.06);
    // Hai chân trước chống thẳng trên bệ
    kit.post(0.055, 0.38, 0x9b988d, x + s * 0.12, z + 0.18, ny, 0.06, 7);
  }
  // Đuôi nghê uốn cong lên lưng
  kit.box(0.09, 0.32, 0.12, 0x8d8a7f, x, ny + 0.26, z - 0.24, 0);
}

// Chum sành nâu tráng men bóng dân gian Bắc Bộ
function makeGlazedJarMesh(radius = 0.32, height = 0.62) {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius * 0.65, 0),
    new THREE.Vector2(radius, height * 0.36),
    new THREE.Vector2(radius * 0.96, height * 0.68),
    new THREE.Vector2(radius * 0.58, height * 0.9),
    new THREE.Vector2(radius * 0.68, height),
    new THREE.Vector2(radius * 0.5, height),
    new THREE.Vector2(radius * 0.45, height * 0.88),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  const m = new THREE.Mesh(geo, GLAZED_JAR_MAT);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Mẹt tre đan tròn phơi thảo dược / nông sản
function addWovenTray(kit, x, y, z, r, herbColor, rimColor = 0xb99852) {
  kit.add(new THREE.CylinderGeometry(r, r * 0.94, 0.05, 16), rimColor, at(x, y + 0.025, z));
  kit.add(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.056, 16), herbColor, at(x, y + 0.035, z));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.1;
    const d = ((i % 3) + 0.6) * r * 0.24;
    kit.add(new THREE.DodecahedronGeometry(r * 0.11, 0), herbColor, at(x + Math.cos(a) * d, y + 0.07, z + Math.sin(a) * d, i, a, 0, 1.2, 0.45, 1));
  }
}

// Bầu hồ lô khô treo hiên thuốc / đeo lưng Ông Lang
function addBottleGourd(kit, x, y, z, scale = 1, color = 0xc89242) {
  kit.add(new THREE.SphereGeometry(0.11 * scale, 9, 8), color, at(x, y, z, 0, 0, 0, 1, 1.12, 1));
  kit.add(new THREE.SphereGeometry(0.078 * scale, 9, 7), color, at(x, y + 0.15 * scale, z, 0, 0, 0, 1, 1.15, 1));
  kit.post(0.024 * scale, 0.07 * scale, 0x6e4720, x, z, y + 0.22 * scale, 0.018 * scale, 6);
}

// ---------- 1. ĐÌNH LÀNG THÁT ĐOÀI 5 GIAN (Chuẩn Phương án 1) ----------
export function makeDinh() {
  const r = new THREE.Group();
  const k = new Kit();

  // Nền đá xanh tôn cao 0.68m + chỉ viền rêu phong
  k.box(13.2, 0.64, 6.8, BLUESTONE, 0, 0.32, 0);
  k.box(13.5, 0.12, 7.1, MOSS_STONE, 0, 0.06, 0);
  k.box(13.3, 0.08, 6.9, 0x9b988e, 0, 0.66, 0);
  // Sàn gỗ lim trong lòng đình
  k.box(11.8, 0.08, 5.4, 0x5c3a22, 0, 0.7, -0.2);

  // 5 Bậc thềm đá xanh rộng ở chính giữa + thành bậc đá hai bên + Đôi Nghê Đá Chầu
  for (let i = 0; i < 5; i++) {
    const stepH = 0.66 - i * 0.13;
    const stepZ = 3.55 + i * 0.28;
    k.box(4.8, 0.13, 0.3, i % 2 ? BLUESTONE : 0x959288, 0, stepH - 0.065, stepZ);
  }
  for (const s of [-1, 1]) {
    k.box(0.32, 0.52, 1.48, BLUESTONE_DARK, s * 2.55, 0.26, 4.1);
    addStoneNghe(k, s * 2.95, 0, 3.85);
  }

  // Hậu cung & vách gỗ lim 3 mặt sau + Cửa bức bàn chạm khắc
  k.box(11.2, 2.7, 0.18, IRONWOOD, 0, 2.05, -2.55);
  k.box(0.18, 2.7, 4.6, IRONWOOD, -5.5, 2.05, -0.25);
  k.box(0.18, 2.7, 4.6, IRONWOOD, 5.5, 2.05, -0.25);

  for (const bx of [-3.4, -1.7, 1.7, 3.4]) {
    k.box(1.45, 1.2, 0.1, 0x5b3720, bx, 1.34, -0.4);
    for (let j = -2; j <= 2; j++) {
      k.box(0.06, 1.15, 0.07, WOOD_LIGHT, bx + j * 0.26, 2.45, -0.4);
    }
  }

  // 6 hàng cột gỗ lim to sẫm chia đúng 5 gian (3 gian giữa mở rộng, 2 gian chái có lan can con tiện gỗ)
  const colXs = [-5.4, -3.25, -1.12, 1.12, 3.25, 5.4];
  for (const x of colXs) {
    // Hàng cột cái tiền đường
    k.post(0.3, 0.16, BLUESTONE_DARK, x, 2.45, 0.7, 0.25, 10);
    k.post(0.2, 2.82, IRONWOOD, x, 2.45, 0.86, 0.18, 12);
    // Kẻ hiên chạm rồng đỡ mái
    k.box(0.16, 0.28, 1.25, IRONWOOD, x, 3.48, 2.85);
    // Hàng cột hậu
    k.post(0.18, 2.82, IRONWOOD, x, -2.1, 0.7, 0.17, 10);
  }

  // Lan can gỗ con tiện ở 2 gian chái ngoài cùng chuẩn Phương án 1
  for (const side of [-1, 1]) {
    const cx = side * 4.32;
    k.box(1.95, 0.09, 0.1, WOOD, cx, 1.38, 2.45);
    k.box(1.95, 0.08, 0.1, IRONWOOD, cx, 0.82, 2.45);
    for (let j = -3; j <= 3; j++) {
      k.post(0.032, 0.52, WOOD_LIGHT, cx + j * 0.26, 2.45, 0.85, 0.032, 6);
    }
    // Lan can hồi bên
    k.box(0.1, 0.09, 4.3, WOOD, side * 5.4, 1.38, 0.2);
    for (let j = -5; j <= 5; j++) {
      k.post(0.032, 0.52, WOOD_LIGHT, side * 5.4, 0.2 + j * 0.36, 0.85, 0.032, 6);
    }
  }

  // Xà ngang & hoành phi sơn son thếp vàng ấm trong lòng đình
  k.box(11.4, 0.28, 0.24, IRONWOOD, 0, 3.55, 2.45);
  k.box(4.2, 0.1, 0.26, GOLD_TRIM, 0, 3.36, 2.46);
  // Hương án thờ Thành Hoàng trong gian chính
  k.box(2.0, 0.88, 0.78, RED_LACQUER, 0, 1.16, -1.55);
  k.box(2.16, 0.1, 0.86, GOLD_TRIM, 0, 1.62, -1.55);
  k.post(0.16, 0.28, GOLD_TRIM, 0, -1.55, 1.66, 0.21, 10);

  // Mái đình ngói mũi hài đỏ nâu rộng bề thế, 4 đầu đao cong vút
  ridges(k, 14.8, 8.6, 2.95, 1.32, 3.52);
  k.build(r);
  roof(r, 14.8, 8.6, 2.95, 1.32, TILED, 3.52, 1.35);
  sign(r, 'ĐÌNH THÁT ĐOÀI', 2.75, 0.56, 58, 3.12, 2.66);
  return r;
}

// ---------- 2. CÂY ĐA NGHÌN NĂM + MIẾU GỐC ĐA + TIA NẮNG CHIỀU GOD-RAYS ----------
export function makeBanyan() {
  const root = new THREE.Group();
  const k = new Kit();

  // Gốc đa cổ thụ nhiều thân bện xoắn & rễ bạnh bò lan trên mặt sân
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const d = i === 0 ? 0 : 0.68 + (i % 2) * 0.22;
    const trunkCol = i % 2 ? 0x69533b : 0x58442f;
    k.add(
      new THREE.CylinderGeometry(0.42, 0.88, 5.4, 8),
      trunkCol,
      at(Math.cos(a) * d, 2.55, Math.sin(a) * d, Math.sin(a) * 0.13, i * 0.7, -Math.cos(a) * 0.13),
    );
    // Rễ bạnh bò dài ra xung quanh gốc
    const rootLen = 2.4 + (i % 3) * 0.65;
    k.add(
      new THREE.CylinderGeometry(0.11, 0.34, rootLen, 6),
      0x5e4933,
      at(Math.cos(a) * (1.35 + rootLen * 0.28), 0.36, Math.sin(a) * (1.35 + rootLen * 0.28), Math.sin(a) * 1.18, 0, -Math.cos(a) * 1.18),
    );
  }

  // Cành đại vươn rộng đỡ tán đa
  for (let i = 0; i < 7; i++) {
    const a = i * 0.92;
    k.add(
      new THREE.CylinderGeometry(0.2, 0.36, 4.2, 7),
      0x5c4732,
      at(Math.cos(a) * 1.9, 5.2, Math.sin(a) * 1.9, Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72),
    );
  }

  // 16 Rễ phụ (rễ gió) buông rủ lơ lửng từ cành đa xuống gần mặt đất chuẩn Phương án 1
  for (let i = 0; i < 16; i++) {
    const a = i * 0.41 + 0.2;
    const d = 1.85 + (i % 4) * 0.52;
    const h = 3.6 + (i % 3) * 0.75;
    k.add(
      new THREE.CylinderGeometry(0.032, 0.055, h, 5),
      0x755c40,
      at(Math.cos(a) * d, 5.4 - h * 0.5, Math.sin(a) * d, 0, 0, ((i % 3) - 1) * 0.04),
    );
  }

  // Tán lá đa cổ thụ xanh ấm đón nắng chiều vàng mật (36 cụm vòm lá tự nhiên)
  const leafPalette = [0x4c6e2d, 0x5d8236, 0x3b5923, 0x739640, 0x456629];
  for (let i = 0; i < 36; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt(i / 36) * 4.8;
    const rad = 1.18 + rnd(i) * 0.68;
    const ly = 7.4 - d * 0.34 + rnd(i + 40) * 0.65;
    k.add(
      new THREE.IcosahedronGeometry(rad, 1),
      leafPalette[i % leafPalette.length],
      at(Math.cos(a) * d, ly, Math.sin(a) * d, i * 0.5, i, 0, 1.18, 0.72, 1.18),
    );
  }

  // Miếu Gốc Đa xây gạch đỏ & đá ong cổ kính nép ngay rễ trước (+X, +Z)
  const mx = 1.55;
  const mz = 1.95;
  const mry = 0.25;
  k.box(1.36, 0.44, 1.16, LATERITE, mx, 0.22, mz, mry);
  k.box(1.06, 0.96, 0.9, 0x9b4326, mx, 0.92, mz, mry);
  // Hốc thờ tối sâu + bát hương đồng + 3 nén nhang đỏ lửa
  k.box(0.54, 0.62, 0.24, 0x26140d, mx + 0.09, 0.9, mz + 0.36, mry);
  k.post(0.11, 0.16, GOLD_TRIM, mx + 0.14, mz + 0.54, 0.44, 0.14, 10);
  for (const dx of [-0.04, 0, 0.04]) {
    k.post(0.008, 0.22, 0xb8331e, mx + 0.14 + dx, mz + 0.54, 0.6, 0.008, 4);
  }

  k.build(root);

  // Mái ngói mũi hài cong nhỏ trên đỉnh Miếu Gốc Đa
  const shrineRoofHolder = new THREE.Group();
  shrineRoofHolder.position.set(mx, 0, mz);
  shrineRoofHolder.rotation.y = mry;
  roof(shrineRoofHolder, 1.56, 1.36, 0.56, 0.22, TILED, 1.38, 0.75);
  root.add(shrineRoofHolder);

  // 3 Luồng nắng chiều vàng mật (God-Rays) xuyên qua kẽ lá đa chiếu xiên xuống miếu & sân gạch
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xffd584,
    transparent: true,
    opacity: 0.085,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rays = [];
  for (const [rx, ry, rz, radTop, radBot, len] of [
    [1.1, 3.6, 1.5, 0.35, 1.35, 6.8],
    [-0.8, 3.8, 2.1, 0.28, 1.15, 6.6],
    [2.3, 3.4, 0.6, 0.25, 1.05, 6.4],
  ]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(radTop, radBot, len, 12, 1, true), rayMat);
    cone.position.set(rx, ry, rz);
    cone.rotation.set(0.32, 0, -0.26);
    cone.userData.isGodRay = true;
    root.add(cone);
    rays.push(cone);
  }
  root.userData.godRays = rays;
  root.userData.rayMat = rayMat;
  root.userData.incenseOrigin = new THREE.Vector3(mx + 0.14, 0.86, mz + 0.54);
  return root;
}

// ---------- 3. GIẾNG NƯỚC ĐÁ ONG TRÒN XỨ ĐOÀI ----------
export function makeWell() {
  const root = new THREE.Group();

  // Sân lót đá rêu tròn quanh chân giếng
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.88, 0.11, 24),
    new THREE.MeshStandardMaterial({ color: 0x7c7a6c, roughness: 0.95 }),
  );
  apron.position.y = 0.055;
  apron.receiveShadow = true;
  root.add(apron);

  // Thân giếng tròn xây bằng đá ong Xứ Đoài lỗ tổ ong rêu phong
  const wallOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.28, 0.84, 24, 1, true), LATERITE_MAT);
  wallOuter.position.y = 0.46;
  wallOuter.castShadow = wallOuter.receiveShadow = true;
  root.add(wallOuter);

  const wallInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.84, 20, 1, true),
    new THREE.MeshStandardMaterial({ map: lateriteTex, color: 0x5c3620, roughness: 0.96, side: THREE.BackSide }),
  );
  wallInner.position.y = 0.46;
  root.add(wallInner);

  // Vành miệng giếng ghép đá xanh phủ rêu cổ kính chuẩn Phương án 1
  const k = new Kit();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const col = [0x8b8b7a, 0x74805c, 0x989586, 0x6b7852][i % 4];
    k.add(new THREE.BoxGeometry(0.46, 0.18, 0.34), col, at(Math.sin(a) * 1.11, 0.91, Math.cos(a) * 1.11, 0, a));
  }
  // Đáy giếng khô nứt đất sẫm (trước khi phá cọc Tầng 10)
  k.add(new THREE.CylinderGeometry(0.96, 0.96, 0.06, 20), 0x261a12, at(0, 0.15, 0));
  // Gầu gỗ đai mây đặt bên thành giếng
  k.post(0.2, 0.34, WOOD_LIGHT, 1.46, 0.62, 0.11, 0.23, 12);
  k.post(0.17, 0.03, 0x332113, 1.46, 0.62, 0.43, 0.17, 10);
  k.box(0.03, 0.22, 0.42, IRONWOOD, 1.46, 0.54, 0.62);
  k.build(root);

  // Mặt nước ngọc bích trong vắt dâng lên sau khi hoàn thành Hồi 1 (Map 10)
  const wellWater = new THREE.Group();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2f8e92,
    emissive: 0x0e3b3e,
    roughness: 0.18,
    metalness: 0.14,
  });
  const mainWater = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 0.05, 22), waterMat);
  mainWater.position.set(0, 0.72, 0);
  const bucketWater = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 10), waterMat);
  bucketWater.position.set(1.46, 0.45, 0.62);
  wellWater.add(mainWater, bucketWater);
  wellWater.visible = false;
  root.add(wellWater);
  root.userData.wellWater = wellWater;
  return root;
}

// ---------- 4. TƯỜNG ĐÁ ONG XỨ ĐOÀI & VÒM XOÁY CỔNG MÊ THÀNH ----------
export function makeLateriteWall(len = 6.0, height = 1.85) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, height, len), LATERITE_MAT);
  body.position.y = height * 0.5;
  body.castShadow = body.receiveShadow = true;
  root.add(body);

  // Mũ tường lợp ngói bò đỏ nâu phủ rêu
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, len + 0.12), TILED);
  cap.position.y = height + 0.08;
  cap.castShadow = cap.receiveShadow = true;
  root.add(cap);
  return root;
}

// Cổng Làng Đá Ong vòm cuốn xuyên thông thật 100% + Vòng xoáy Linh Quang Vàng-Ngọc chuẩn Phương án 1
// (Thay cho khối cong_lang.glb đặc ruột bị bít tường tối bên trong, để nhìn từ sân đình thấy thông suốt ra đồng lúa & vòm xoáy 3D!)
export function makeOpenVillageGate() {
  const root = new THREE.Group();
  const k = new Kit();

  // Hai trụ biểu đá ong & đá xanh lớn hai bên vòm cổng (chừa thông hoàn toàn vòm giữa rộng 2.15m × cao 2.65m!)
  for (const s of [-1, 1]) {
    const px = s * 1.62;
    k.box(0.96, 0.36, 1.12, BLUESTONE_DARK, px, 0.18, 0);
    k.box(0.84, 2.75, 0.96, LATERITE, px, 1.72, 0);
    k.box(0.96, 0.22, 1.06, MOSS_STONE, px, 3.18, 0);
    // Búp sen đá trên đỉnh hai trụ biểu ngoài
    k.post(0.18, 0.34, BLUESTONE, s * 2.18, 0, 2.95, 0.12, 8);
    k.add(new THREE.SphereGeometry(0.17, 8, 7), MOSS_STONE, at(s * 2.18, 3.42, 0, 0, 0, 0, 0.9, 1.25, 0.9));
    k.box(0.42, 2.85, 0.72, LATERITE_DARK, s * 2.18, 1.48, 0);
  }

  // Cuốn vòm bán nguyệt bằng gạch đá ong phía trên cửa cổng (rỗng thông bên dưới y < 2.65m!)
  const archSegs = 11;
  const archR = 1.16;
  for (let i = 0; i < archSegs; i++) {
    const a = (Math.PI * (i + 0.5)) / archSegs;
    const vx = Math.cos(a) * archR;
    const vy = 1.68 + Math.sin(a) * archR;
    k.add(
      new THREE.BoxGeometry(0.38, 0.42, 0.94),
      i % 2 ? LATERITE : MOSS_STONE,
      at(vx, vy, 0, 0, 0, a - Math.PI / 2),
    );
  }
  // Trán cổng & cổ diêm chạm rêu phong trên vòm cuốn
  k.box(3.55, 0.52, 0.88, LATERITE, 0, 3.05, 0);
  k.box(3.75, 0.16, 1.02, BLUESTONE, 0, 3.36, 0);
  ridges(k, 4.35, 1.95, 0.82, 0.38, 3.42);
  k.build(root);

  // Mái cổng ngói mũi hài đỏ nâu 2 tầng cổ kính
  roof(root, 4.35, 1.95, 0.82, 0.38, TILED, 3.42, 0.95);

  // Chum nước sành nâu đặt nép dưới chân trụ cổng chuẩn Phương án 1
  const gateJar = makeGlazedJarMesh(0.3, 0.58);
  gateJar.position.set(1.85, 0, 0.82);
  root.add(gateJar);

  return root;
}

// Vòm xoáy ánh kim - ngọc bích huyền ảo nằm gọn giữa lòng vòm Cổng Làng Đá Ong mở thông!
export function makeGateMist() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const g = c.getContext('2d');
  const cx = 128;
  const cy = 186;

  g.save();
  g.beginPath();
  g.arc(cx, 128, 108, Math.PI, 0, false);
  g.lineTo(236, 336);
  g.lineTo(20, 336);
  g.closePath();
  g.clip();

  const bg = g.createRadialGradient(cx, 156, 10, cx, 178, 158);
  bg.addColorStop(0, 'rgba(255, 253, 236, 0.94)');
  bg.addColorStop(0.3, 'rgba(176, 246, 218, 0.82)');
  bg.addColorStop(0.62, 'rgba(255, 214, 118, 0.76)');
  bg.addColorStop(0.88, 'rgba(240, 172, 66, 0.34)');
  bg.addColorStop(1, 'rgba(218, 148, 52, 0)');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 340);

  for (let i = 0; i < 9; i++) {
    g.strokeStyle = i % 2 === 0 ? 'rgba(255, 248, 198, 0.86)' : 'rgba(146, 248, 220, 0.72)';
    g.lineWidth = 5 - (i % 3);
    g.beginPath();
    const a0 = (i / 9) * Math.PI * 2;
    g.ellipse(cx, cy - 16, 30 + i * 9, 44 + i * 11.5, 0, a0, a0 + 2.25);
    g.stroke();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2.18, 2.74).translate(0, 1.36, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noOcclusion = true;
  return mesh;
}

// ---------- 5. LÒ RÈN ĐA SỸ (Mái tranh, Ống khói gạch, Lò lửa đỏ, Đe gốc cây, Giá thương) ----------
export function makeForge() {
  const root = new THREE.Group();
  const k = new Kit();

  // Khung 4 cột gỗ mộc mạc
  for (const [x, z] of [
    [-2.2, -1.5],
    [2.2, -1.5],
    [-2.2, 1.5],
    [2.2, 1.5],
  ]) {
    k.post(0.13, 2.48, IRONWOOD, x, z);
  }
  k.box(4.6, 0.14, 0.14, IRONWOOD, 0, 2.42, 1.5);
  k.box(4.6, 0.14, 0.14, IRONWOOD, 0, 2.42, -1.5);

  // Lò bễ xây gạch nung vòm lửa + ống khói gạch nhô xuyên qua mái tranh chuẩn Phương án 1
  k.box(1.85, 1.35, 1.45, TERRACOTTA, -0.85, 0.68, -0.35);
  k.box(1.98, 0.14, 1.56, BLUESTONE_DARK, -0.85, 1.38, -0.35);
  // Hốc vòm cửa lò tối sâu rực than hồng
  k.box(0.86, 0.62, 0.34, 0x1e0c06, -0.85, 0.88, 0.26);
  // Ống khói gạch vươn cao khỏi nóc mái tranh
  k.box(0.68, 2.85, 0.68, 0x7c4328, -0.85, 2.75, -0.45);
  k.box(0.78, 0.14, 0.78, BLUESTONE_DARK, -0.85, 4.18, -0.45);

  // Bàn gỗ thợ rèn & xô nước tôi thép (Đe sắt chính đặt trực tiếp dưới búa của Thợ Rèn Đa Sỹ để tránh trùng 2 đe!)
  k.box(1.5, 0.1, 0.82, WOOD, 1.05, 0.78, -0.55);
  for (const [bx, bz] of [
    [0.42, -0.86],
    [1.68, -0.86],
    [0.42, -0.24],
    [1.68, -0.24],
  ]) {
    k.post(0.055, 0.78, IRONWOOD, bx, bz);
  }
  k.post(0.26, 0.44, WOOD_LIGHT, 1.78, 0.45, 0, 0.3, 12);
  k.post(0.24, 0.03, 0x2c4e5a, 1.78, 0.45, 0.42, 0.24, 10);

  // Giá gỗ cắm 4 cây Trường Thương mũi thép sáng ngay cạnh lò rèn chuẩn Phương án 1
  const rx = -1.95;
  const rz = 1.95;
  k.post(0.06, 1.18, IRONWOOD, rx - 0.65, rz);
  k.post(0.06, 1.18, IRONWOOD, rx + 0.65, rz);
  k.box(1.42, 0.08, 0.1, WOOD, rx, 0.35, rz);
  k.box(1.42, 0.08, 0.1, WOOD, rx, 0.92, rz);
  for (let i = 0; i < 4; i++) {
    const sx = rx - 0.45 + i * 0.3;
    k.post(0.024, 2.05, WOOD_LIGHT, sx, rz, 0.05, 0.022, 6);
    k.add(new THREE.ConeGeometry(0.065, 0.34, 4), 0xd4dce4, at(sx, 2.24, rz));
  }

  k.build(root);
  roof(root, 5.8, 4.3, 1.52, 0.06, THATCH, 2.38, 1.2);

  // Than lửa hồng rực trong lòng lò bễ
  const fire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.34, 1),
    new THREE.MeshStandardMaterial({
      color: 0xff8a2c,
      emissive: 0xff540c,
      emissiveIntensity: 1.9,
      flatShading: true,
    }),
  );
  fire.position.set(-0.85, 0.78, 0.24);
  fire.scale.set(1.1, 0.58, 0.85);
  root.add(fire);

  return { root, fire, chimneyOffset: new THREE.Vector3(-0.85, 4.28, -0.45) };
}

// ---------- 6. HIÊN THUỐC NAM ÔNG LANG (Mái ngói, Sàn gỗ 3 bậc, 5 Mẹt thảo dược & Bầu hồ lô) ----------
export function makeHerbPorch() {
  const root = new THREE.Group();
  const k = new Kit();

  // Sàn hiên gỗ lim cao 0.46m + chân kê đá xanh + 3 bậc thang gỗ xuống sân gạch
  k.box(5.2, 0.12, 4.0, WOOD, 0, 0.44, 0);
  for (const [px, pz] of [
    [-2.35, -1.75],
    [2.35, -1.75],
    [-2.35, 1.75],
    [2.35, 1.75],
    [0, 1.75],
  ]) {
    k.box(0.3, 0.14, 0.3, BLUESTONE_DARK, px, 0.07, pz);
    k.post(0.09, 0.3, IRONWOOD, px, pz, 0.14);
  }
  // 3 bậc thang gỗ phía trước hiên (+Z)
  for (let i = 0; i < 3; i++) {
    k.box(1.55, 0.07, 0.3, WOOD_LIGHT, -0.2, 0.36 - i * 0.13, 2.15 + i * 0.28);
  }
  for (const s of [-1, 1]) {
    k.box(0.08, 0.56, 0.96, IRONWOOD, -0.2 + s * 0.8, 0.24, 2.42);
  }

  // Gian nhà gỗ phía sau + cột hiên đỡ mái ngói mũi hài
  k.box(4.7, 2.15, 1.9, 0x5c3b22, 0, 1.56, -0.92);
  k.box(0.95, 1.72, 0.12, 0x26150b, -0.2, 1.36, 0.05);
  for (const x of [-2.3, 0.75, 2.3]) {
    k.post(0.11, 2.18, IRONWOOD, x, 1.68, 0.5);
  }
  k.box(5.0, 0.16, 0.16, IRONWOOD, 0, 2.62, 1.68);

  // Đúng 5 Mẹt Tre Tròn phơi thảo dược đủ sắc xanh/vàng/nâu trên sàn hiên gỗ chuẩn Phương án 1!
  addWovenTray(k, -1.55, 0.5, 1.22, 0.52, 0x4f7c30); // Lá ngải cứu / chè xanh
  addWovenTray(k, -1.42, 0.5, 0.12, 0.48, 0x628c3a); // Dược thảo non
  addWovenTray(k, -0.28, 0.5, 0.72, 0.46, 0xc79638); // Hoa cúc vàng / nghệ thái lát
  addWovenTray(k, 1.18, 0.5, 1.25, 0.54, 0x5a3e24); // Rễ tam thất / nấm linh chi
  addWovenTray(k, 1.48, 0.5, 0.18, 0.48, 0x9c5a2b); // Vỏ quế / cam thảo

  // Bầu hồ lô khô & chùm thuốc bắc treo lủng lẳng dưới xà hiên chuẩn Phương án 1
  addBottleGourd(k, 0.72, 1.85, 1.72, 1.25, 0xd09a46);
  addBottleGourd(k, 0.92, 1.62, 1.68, 1.05, 0xba8134);
  // Chùm thảo dược khô treo hiên
  for (const hx of [-1.85, -1.55, 1.85]) {
    k.add(new THREE.ConeGeometry(0.16, 0.44, 7), 0xb8964e, at(hx, 2.18, 1.68, Math.PI));
  }

  k.build(root);

  // Chum thuốc sành đặt trên hiên
  const jar = makeGlazedJarMesh(0.24, 0.44);
  jar.position.set(0.55, 0.5, 0.25);
  root.add(jar);

  // Mái ngói mũi hài đỏ nâu rêu phong ấm cúng
  roof(root, 5.9, 4.7, 1.56, 0.14, TILED, 2.58, 1.25);
  return root;
}

// ---------- 7. SẠP CHỢ TRE BÀ HÀNG (Mái liếp tre, Chõng tre, Thúng mẹt, Chum sành nâu bóng) ----------
export function makeStall() {
  const root = new THREE.Group();
  const k = new Kit();

  // 4 Cột tre vàng & xà tre đỡ mái liếp nghiêng
  for (const [x, z, h] of [
    [-1.95, -1.15, 2.45],
    [1.95, -1.15, 2.45],
    [-1.95, 1.15, 2.08],
    [1.95, 1.15, 2.08],
  ]) {
    k.post(0.075, h, BAMBOO, x, z);
  }
  k.box(4.2, 0.09, 0.09, BAMBOO_DARK, 0, 2.42, -1.15);
  k.box(4.2, 0.09, 0.09, BAMBOO_DARK, 0, 2.05, 1.15);

  // Phên tre lưng sạp & chõng tre bày hàng
  for (let i = 0; i < 14; i++) {
    k.box(0.26, 1.35, 0.04, i % 2 ? BAMBOO : 0xa68b4a, -1.78 + i * 0.27, 0.72, -1.12);
  }
  for (let i = 0; i < 10; i++) {
    k.box(3.7, 0.06, 0.16, i % 2 ? BAMBOO : 0xc6ac68, 0, 0.68, -0.55 + i * 0.17);
  }
  for (const [lx, lz] of [
    [-1.65, -0.5],
    [1.65, -0.5],
    [-1.65, 0.95],
    [1.65, 0.95],
  ]) {
    k.post(0.055, 0.68, BAMBOO_DARK, lx, lz);
  }

  // Giỏ tre treo lủng lẳng dưới kèo tre chuẩn Phương án 1
  k.post(0.012, 0.42, BAMBOO_DARK, 1.45, 1.05, 1.62);
  k.add(new THREE.CylinderGeometry(0.22, 0.16, 0.26, 12), 0xa88644, at(1.45, 1.5, 1.05));

  // Các thúng mẹt tre đựng thảo quả, gạo nếp, trầu cau, binh khí nhỏ trên chõng
  addWovenTray(k, -1.05, 0.72, 0.25, 0.44, 0xd7be82);
  addWovenTray(k, 0.05, 0.72, 0.35, 0.46, 0x7c9a42);
  addWovenTray(k, 1.12, 0.72, 0.2, 0.42, 0xc46b32);

  // Lồng bàn / sọt tre vuông phía trước sạp
  k.box(1.15, 0.72, 0.95, 0x9b7e42, -1.45, 0.36, 1.72);

  k.build(root);

  // Mái liếp tre nghiêng một mái thoáng đãng đúng chuẩn Phương án 1
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.85), BAMBOO_ROOF);
  awning.rotation.x = -Math.PI / 2 + 0.16;
  awning.position.set(0, 2.26, 0);
  awning.castShadow = awning.receiveShadow = true;
  root.add(awning);

  // 3 Chiếc Chum Sành Nâu Bóng cỡ lớn nhỏ đặt ngay cạnh chân sạp chợ!
  for (const [jx, jz, r, h] of [
    [0.55, 1.68, 0.34, 0.68],
    [1.32, 1.52, 0.38, 0.76],
    [-2.35, -0.65, 0.3, 0.58],
  ]) {
    const jar = makeGlazedJarMesh(r, h);
    jar.position.set(jx, 0, jz);
    root.add(jar);
  }

  return root;
}

// Nhà tranh hậu cảnh làng quê
export function makeHouse() {
  const r = new THREE.Group();
  const k = new Kit();
  k.box(4, 0.25, 3.6, 0x8f775c, 0, 0.12, 0)
    .box(3.7, 2, 2.8, 0xc8a36c, 0, 1.2, -0.2)
    .box(0.9, 1.6, 0.1, 0x52341c, 0, 1.05, 1.22);
  for (const s of [-1, 1]) {
    k.box(0.7, 0.7, 0.1, 0x382515, s * 1.2, 1.35, 1.2).post(0.08, 2.1, IRONWOOD, s * 1.8, 1.65);
  }
  k.build(r);
  roof(r, 5, 4.6, 1.85, 0, THATCH, 2.05);
  return r;
}

// Cây Rơm Vàng Óng Xứ Đoài ở hậu cảnh đồng lúa
export function makeHaystack(scale = 1) {
  const root = new THREE.Group();
  const k = new Kit();
  // Cọc tre trụ giữa cây rơm
  k.post(0.07 * scale, 3.1 * scale, BAMBOO_DARK, 0, 0);
  // Thân cây rơm bầu tròn thuôn đỉnh nhiều tầng vàng mật
  const layers = [
    [0.0, 1.15, 1.32, 0.75, 0xba9044],
    [0.55, 1.35, 1.22, 0.95, 0xcda352],
    [1.28, 1.18, 0.92, 0.85, 0xd8b05e],
    [1.92, 0.86, 0.42, 0.72, 0xe2bc6a],
  ];
  for (const [y, rBot, rTop, h, col] of layers) {
    k.add(new THREE.CylinderGeometry(rTop * scale, rBot * scale, h * scale, 12), col, at(0, (y + h * 0.5) * scale, 0));
  }
  k.add(new THREE.ConeGeometry(0.45 * scale, 0.55 * scale, 10), 0xcaa04e, at(0, 2.75 * scale, 0));
  return k.build(root);
}

// ---------- 8. AO SEN & BẾN NƯỚC ĐÁ ONG + THUYỀN NAN CÔ LÁI ĐÒ LAM ----------
export function makePond(a, b) {
  const k = new Kit();
  // Bờ kè Ao Sen ghép bằng đá ong Xứ Đoài rêu phong đồng bộ với Bến Nước Đá Ong!
  const curbColors = [LATERITE, LATERITE_DARK, MOSS_STONE, 0x9c572e];
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    const px = Math.cos(t) * a;
    const pz = Math.sin(t) * b;
    // Chừa trống khoảng bậc thềm Bến Nước Đá Ong
    if (pz > b * 0.72 && Math.abs(px + 0.8) < 1.25) continue;
    k.add(
      new THREE.BoxGeometry(0.78 + rnd(i) * 0.24, 0.32 + rnd(i + 9) * 0.14, 0.52),
      curbColors[i % curbColors.length],
      at(px, 0.08, pz, 0, -t + Math.PI / 2),
    );
  }
  // Lá sen xanh & hoa sen hồng trắng nở rộ trên mặt ao
  for (let i = 0; i < 22; i++) {
    const d = Math.sqrt((i + 0.5) / 22) * 0.82;
    const lx = Math.cos(i * 2.4) * a * d;
    const lz = Math.sin(i * 2.4) * b * d;
    k.prop('sen', lx, 0.06, lz, 0.82 + rnd(i) * 0.5, i);
    if (i % 3 === 0) {
      k.add(new THREE.ConeGeometry(0.14, 0.2, 7), i % 2 ? 0xf29ab2 : 0xfff4e6, at(lx + 0.12, 0.18, lz + 0.08, Math.PI));
    }
  }
  // Bến nước 3 bậc đá ong bên bờ ao (+Z)
  for (let i = 0; i < 3; i++) {
    k.box(1.9, 0.16, 0.55, i % 2 ? LATERITE : MOSS_STONE, -0.8, 0.26 - i * 0.09, b - 0.15 - i * 0.46);
  }
  // Chiếc Thuyền Nan Tre neo cạnh bến nước đón khách Hồi 2 Sông Nước
  const bx = 1.15;
  const bz = b - 0.85;
  const bry = -0.35;
  k.add(new THREE.CylinderGeometry(0.46, 0.34, 2.85, 10), 0x7c5730, at(bx, 0.12, bz, Math.PI / 2, 0, bry, 1, 1, 0.35));
  k.box(0.68, 0.05, 0.24, BAMBOO, bx, 0.22, bz, -bry);
  k.box(0.64, 0.05, 0.24, BAMBOO, bx + 0.22, 0.22, bz - 0.55, -bry);

  const root = k.build();
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshStandardMaterial({
      color: 0x387b6c,
      roughness: 0.22,
      metalness: 0.12,
      emissive: 0x102c26,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.scale.set(a, b, 1);
  water.position.y = 0.045;
  water.receiveShadow = true;
  root.add(water);
  return root;
}

// ---------- 9. HẬU CẢNH NÚI TẢN VIÊN (BA VÌ 3 ĐỈNH THIÊNG MỜ NẮNG CHIỀU) ----------
export function makeTanVienBackdrop() {
  const group = new THREE.Group();
  const nearHillMat = new THREE.MeshLambertMaterial({ color: 0x869162, flatShading: true });
  const farPeakMat = new THREE.MeshLambertMaterial({ color: 0xa6a37c, flatShading: true });

  // Dải đồi trung du xanh vàng mờ sương
  for (const [x, z, r, h] of [
    [-22, -16, 18, 9.5],
    [-6, -24, 20, 11.2],
    [12, -28, 17, 8.8],
    [-32, -2, 16, 8.2],
  ]) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), nearHillMat);
    hill.position.set(x, h * 0.42, z);
    hill.scale.set(1.4, 1, 0.85);
    group.add(hill);
  }

  // Ba đỉnh Tản Viên Sơn (Đỉnh Vua - Đỉnh Tản Viên cổn thắt lưng - Đỉnh Ngọc Hoa) uy nghi nơi chân trời
  for (const [x, z, r, h] of [
    [-28, -42, 26, 21],
    [-14, -48, 30, 26.5],
    [4, -46, 24, 19.5],
  ]) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), farPeakMat);
    peak.position.set(x, h * 0.44, z);
    peak.scale.set(1.35, 1, 0.78);
    group.add(peak);
  }
  return group;
}

// ---------- Cây cỏ, Lúa chín, Rào tre ----------
const GRASS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });

export function scatter(geo, spots, shadow = true) {
  if (!spots.length) return new THREE.Group();
  const m = new THREE.InstancedMesh(geo, geo.attributes.normal ? GRASS : solid, spots.length);
  spots.forEach(([x, z, s = 1, ry = 0], i) => m.setMatrixAt(i, at(x, 0, z, 0, ry, 0, s)));
  m.castShadow = shadow;
  m.computeBoundingSphere();
  return m;
}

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

export function makeFence(from, to) {
  const k = new Kit();
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(1, Math.round(len / 1.2));
  for (let i = 0; i <= n; i++) k.post(0.055, 0.95, i % 2 ? BAMBOO : 0x9a8648, (i / n) * len, 0);
  for (let i = 0; i < n; i++) {
    k.add(new THREE.BoxGeometry(1.35, 0.045, 0.03), 0xc4ae68, at(((i + 0.5) / n) * len, 0.5, 0.05, 0, 0, i % 2 ? 0.5 : -0.5));
  }
  for (const y of [0.3, 0.76]) k.box(len, 0.06, 0.06, 0xb8a25c, len / 2, y, 0);
  const r = k.build();
  r.position.set(from[0], 0, from[1]);
  r.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  return r;
}

export function makeProps(list) {
  const k = new Kit();
  for (const [name, x, z, s, ry] of list) k.prop(name, x, 0, z, s, ry);
  return k.build();
}

// ============================================================================
// 10. ĐÔI CHÓ CỎ VIỆT NAM SỐNG ĐỘNG: "QUÝT" (ĐEN VÀNG TAI VỂNH) & "CỤP" (CÚN CON 1 THÁNG ĐEN ĐỐM TRẮNG TAI CỤP MẶT HIỀN)
// ============================================================================
let heartSpriteTex = null;
function getHeartSparkleTexture() {
  if (heartSpriteTex) return heartSpriteTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ff6b6b';
  g.beginPath();
  g.moveTo(32, 54);
  g.bezierCurveTo(8, 38, 6, 16, 20, 14);
  g.bezierCurveTo(27, 13, 32, 20, 32, 24);
  g.bezierCurveTo(32, 20, 37, 13, 44, 14);
  g.bezierCurveTo(58, 16, 56, 38, 32, 54);
  g.fill();
  g.strokeStyle = '#fff3d1';
  g.lineWidth = 3;
  g.stroke();
  heartSpriteTex = new THREE.CanvasTexture(c);
  heartSpriteTex.colorSpace = THREE.SRGBColorSpace;
  return heartSpriteTex;
}

export function makeVillageDog(kind = 'quyt') {
  const isPuppy = kind === 'cup';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const mat = (hex, rough = 0.82) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough });

  const blackFur = mat(isPuppy ? 0x1d1b1f : 0x221e1c, 0.85);
  const tanOrWhiteFur = mat(isPuppy ? 0xf5efe4 : 0xcf893e, 0.82);
  const lightTanFur = mat(isPuppy ? 0xfaf6ee : 0xe4a85e, 0.82);
  const noseMat = mat(0x110f10, 0.32);
  const eyeMat = mat(0x150e0a, 0.16);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tongueMat = mat(0xf07b84, 0.5);
  const innerEarMat = mat(isPuppy ? 0x2a262c : 0xd89362, 0.85);

  const castMesh = (geo, material, px = 0, py = 0, pz = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(px, py, pz);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  const torso = new THREE.Group();
  const neckPivot = new THREE.Group();
  const headGroup = new THREE.Group();
  const earLPivot = new THREE.Group();
  const earRPivot = new THREE.Group();
  const tailPivot = new THREE.Group();
  const legs = {};

  if (!isPuppy) {
    // === CHÓ CỎ "QUÝT": Cỡ vừa lanh lợi, lưng đen yên ngựa pha ngực-mõm-chân vàng rám, 4 mắt, tai vểnh, đuôi cong vẫy tít ===
    const hipY = 0.34;
    bodyPivot.position.y = hipY;
    bodyPivot.add(torso);

    // Lưng đen & ngực bụng vàng rám săn chắc chuẩn chó cỏ Việt Nam
    torso.add(castMesh(new THREE.SphereGeometry(0.145, 14, 12), blackFur, 0, 0.03, 0.02, 0.92, 0.92, 1.85));
    torso.add(castMesh(new THREE.SphereGeometry(0.152, 14, 12), tanOrWhiteFur, 0, -0.015, 0.13, 0.88, 0.86, 1.05));
    torso.add(castMesh(new THREE.SphereGeometry(0.125, 12, 10), lightTanFur, 0, -0.045, -0.04, 0.76, 0.68, 1.35));

    // Cổ vươn cao lanh lợi
    neckPivot.position.set(0, 0.09, 0.22);
    torso.add(neckPivot);
    neckPivot.add(castMesh(new THREE.CylinderGeometry(0.078, 0.105, 0.19, 12), tanOrWhiteFur, 0, 0.07, 0.03, 1, 1, 1, 0.38));
    neckPivot.add(castMesh(new THREE.CylinderGeometry(0.072, 0.095, 0.18, 10), blackFur, 0, 0.08, 0.0, 0.88, 1, 0.85, 0.38));

    // Đầu chó ta thon khôn ngoan + mõm vàng đen + đốm chân mày "chó 4 mắt"
    headGroup.position.set(0, 0.16, 0.08);
    neckPivot.add(headGroup);
    headGroup.add(castMesh(new THREE.SphereGeometry(0.115, 14, 12), blackFur, 0, 0.02, 0, 0.94, 0.92, 1.06));
    // Hai má vàng rám ấm áp
    for (const s of [-1, 1]) {
      headGroup.add(castMesh(new THREE.SphereGeometry(0.078, 10, 8), tanOrWhiteFur, s * 0.042, -0.018, 0.035, 0.85, 0.8, 1.05));
      // Đốm lông vàng trên mày ("tứ mục" chó cỏ Việt!)
      headGroup.add(castMesh(new THREE.SphereGeometry(0.016, 7, 6), lightTanFur, s * 0.042, 0.056, 0.092));
      // Đôi mắt tinh anh sáng long lanh
      headGroup.add(castMesh(new THREE.SphereGeometry(0.021, 9, 8), eyeMat, s * 0.054, 0.034, 0.088));
      headGroup.add(castMesh(new THREE.SphereGeometry(0.007, 6, 6), glintMat, s * 0.058, 0.041, 0.105));
    }
    // Mõm thuôn dài vừa phải + chóp mũi đen ướt
    headGroup.add(castMesh(new THREE.CylinderGeometry(0.042, 0.068, 0.15, 10), tanOrWhiteFur, 0, -0.016, 0.125, 0.92, 0.84, 1, Math.PI * 0.52));
    headGroup.add(castMesh(new THREE.CylinderGeometry(0.032, 0.052, 0.13, 8), blackFur, 0, 0.005, 0.118, 0.8, 0.55, 1, Math.PI * 0.52));
    headGroup.add(castMesh(new THREE.SphereGeometry(0.024, 8, 8), noseMat, 0, -0.005, 0.2, 1.1, 0.85, 0.9));
    headGroup.add(castMesh(new THREE.BoxGeometry(0.034, 0.01, 0.045), tongueMat, 0, -0.048, 0.155, 1, 1, 1, 0.22));

    // Đôi Tai Vểnh tam giác dựng đứng đặc trưng của Quýt!
    for (const [key, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const ep = key === 'L' ? earLPivot : earRPivot;
      ep.position.set(s * 0.068, 0.095, -0.01);
      ep.rotation.set(0.14, s * 0.18, -s * 0.16);
      ep.add(castMesh(new THREE.ConeGeometry(0.046, 0.135, 6), blackFur, 0, 0.062, 0, 0.95, 1, 0.52));
      ep.add(castMesh(new THREE.ConeGeometry(0.028, 0.095, 5), innerEarMat, 0, 0.055, 0.012, 0.9, 1, 0.35));
      headGroup.add(ep);
    }

    // Đuôi cong hình liềm vắt lên lưng vẫy tít mù
    tailPivot.position.set(0, 0.075, -0.25);
    torso.add(tailPivot);
    const tailPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.07, -0.08),
      new THREE.Vector3(0, 0.18, -0.11),
      new THREE.Vector3(0, 0.26, -0.04),
    ];
    const tailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 12, 0.026, 7, false);
    tailPivot.add(castMesh(tailGeo, blackFur));

    // 4 Chân thon khỏe màu vàng rám
    for (const [name, lx, lz] of [
      ['FL', 0.078, 0.18],
      ['FR', -0.078, 0.18],
      ['BL', 0.084, -0.18],
      ['BR', -0.084, -0.18],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, -0.03, lz);
      lp.add(castMesh(new THREE.CylinderGeometry(0.036, 0.026, 0.17, 8), tanOrWhiteFur, 0, -0.08, 0));
      lp.add(castMesh(new THREE.CylinderGeometry(0.025, 0.021, 0.15, 8), lightTanFur, 0, -0.22, 0.01));
      lp.add(castMesh(new THREE.SphereGeometry(0.028, 8, 7), lightTanFur, 0, -0.295, 0.024, 0.95, 0.65, 1.25));
      torso.add(lp);
      legs[name] = lp;
    }
  } else {
    // === CÚN CON "CỤP": ~1 tháng tuổi bé xíu mũm mĩm, lông đen tuyền điểm vài đốm trắng, tai cụp rủ mềm, mắt tròn mặt rất hiền ===
    const hipY = 0.175;
    bodyPivot.position.y = hipY;
    bodyPivot.add(torso);

    // Thân cún con tròn ủm bầu bĩnh + yếm ngực trắng nhỏ xinh
    torso.add(castMesh(new THREE.SphereGeometry(0.102, 14, 12), blackFur, 0, 0.015, 0, 0.98, 0.94, 1.38));
    torso.add(castMesh(new THREE.SphereGeometry(0.076, 12, 10), tanOrWhiteFur, 0, -0.016, 0.078, 0.78, 0.76, 0.72));

    neckPivot.position.set(0, 0.055, 0.105);
    torso.add(neckPivot);

    // Đầu cún con tròn to tỉ lệ baby đáng yêu, nhìn mặt cực kỳ hiền lành ngây thơ!
    headGroup.position.set(0, 0.055, 0.035);
    neckPivot.add(headGroup);
    headGroup.add(castMesh(new THREE.SphereGeometry(0.096, 14, 12), blackFur, 0, 0.015, 0, 1.02, 0.98, 1.02));
    // Đốm trắng nhỏ xinh giữa trán & dưới cằm
    headGroup.add(castMesh(new THREE.SphereGeometry(0.018, 8, 7), tanOrWhiteFur, 0, 0.048, 0.084, 0.65, 1.25, 0.45));
    headGroup.add(castMesh(new THREE.SphereGeometry(0.034, 8, 7), lightTanFur, 0, -0.038, 0.078, 0.85, 0.55, 0.8));

    // Mõm ngắn tròn bầu bĩnh của cún 1 tháng tuổi + chiếc mũi đen nhỏ xinh
    headGroup.add(castMesh(new THREE.SphereGeometry(0.048, 12, 10), blackFur, 0, -0.018, 0.084, 1.05, 0.82, 0.95));
    headGroup.add(castMesh(new THREE.SphereGeometry(0.019, 8, 8), noseMat, 0, -0.006, 0.128, 1.12, 0.85, 0.85));
    headGroup.add(castMesh(new THREE.BoxGeometry(0.026, 0.008, 0.03), tongueMat, 0, -0.044, 0.105, 1, 1, 1, 0.2));

    // Đôi mắt to tròn đen láy long lanh 2 đốm sáng -> tạo khuôn mặt hiền khô ngây thơ!
    for (const s of [-1, 1]) {
      headGroup.add(castMesh(new THREE.SphereGeometry(0.022, 10, 9), eyeMat, s * 0.043, 0.022, 0.079));
      headGroup.add(castMesh(new THREE.SphereGeometry(0.0075, 6, 6), glintMat, s * 0.047, 0.029, 0.097));
      headGroup.add(castMesh(new THREE.SphereGeometry(0.004, 5, 5), glintMat, s * 0.038, 0.016, 0.097));
    }

    // Đôi Tai Cụp mềm mại rủ ôm hai bên má (đúng tên "Cụp"!)
    for (const [key, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const ep = key === 'L' ? earLPivot : earRPivot;
      ep.position.set(s * 0.078, 0.058, -0.005);
      ep.rotation.set(0.12, s * 0.12, s * 0.34);
      ep.add(castMesh(new THREE.SphereGeometry(0.044, 10, 9), blackFur, s * 0.016, -0.048, 0.008, 0.42, 1.25, 0.78));
      headGroup.add(ep);
    }

    // Đuôi cún ngắn lũn cũn màu đen có chóp đuôi đốm trắng ngoáy tít!
    tailPivot.position.set(0, 0.04, -0.13);
    torso.add(tailPivot);
    tailPivot.add(castMesh(new THREE.CylinderGeometry(0.016, 0.022, 0.085, 8), blackFur, 0, 0.035, -0.03, 1, 1, 1, -0.7));
    tailPivot.add(castMesh(new THREE.SphereGeometry(0.018, 8, 7), tanOrWhiteFur, 0, 0.068, -0.058, 0.9, 1.2, 0.9));

    // 4 Chân ngắn mũm mĩm đen với 4 bàn chân đốm trắng ("đi tất trắng")
    for (const [name, lx, lz] of [
      ['FL', 0.054, 0.082],
      ['FR', -0.054, 0.082],
      ['BL', 0.058, -0.082],
      ['BR', -0.058, -0.082],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, -0.025, lz);
      lp.add(castMesh(new THREE.CylinderGeometry(0.028, 0.023, 0.115, 8), blackFur, 0, -0.062, 0));
      lp.add(castMesh(new THREE.SphereGeometry(0.025, 8, 7), tanOrWhiteFur, 0, -0.132, 0.014, 1.0, 0.68, 1.22));
      torso.add(lp);
      legs[name] = lp;
    }
  }

  // Tim hồng bay lên khi người chơi Xoa đầu Quýt / Cụp!
  const heartMat = new THREE.SpriteMaterial({
    map: getHeartSparkleTexture(),
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  const heartSprite = new THREE.Sprite(heartMat);
  heartSprite.scale.set(0.36, 0.36, 1);
  heartSprite.position.set(0, isPuppy ? 0.55 : 0.82, 0);
  heartSprite.renderOrder = 65;
  root.add(heartSprite);

  const baseHipY = isPuppy ? 0.175 : 0.34;
  let gaitPhase = 0;

  const animate = (t, dt, state = {}) => {
    const speed = state.speed || 0;
    const mode = state.mode || 'idle'; // 'walk' | 'idle' | 'sniff' | 'scratch' | 'nap' | 'greet' | 'pet'
    const petT = state.petT || 0;

    if (speed > 0.05) {
      gaitPhase += dt * speed * (isPuppy ? 15.5 : 10.5);
    } else {
      gaitPhase += dt * 3.0;
    }

    // Chuyển động chân
    const swingAmp = speed > 0.05 ? Math.min(0.68, speed * (isPuppy ? 0.48 : 0.32)) : 0;
    legs.FL.rotation.x = Math.sin(gaitPhase) * swingAmp;
    legs.BR.rotation.x = Math.sin(gaitPhase) * swingAmp;
    legs.FR.rotation.x = -Math.sin(gaitPhase) * swingAmp;
    legs.BL.rotation.x = -Math.sin(gaitPhase) * swingAmp;

    // Reset góc cơ bản
    bodyPivot.position.y = baseHipY + (speed > 0.05 ? Math.abs(Math.sin(gaitPhase)) * (isPuppy ? 0.022 : 0.032) : Math.sin(t * 2.6) * 0.006);
    torso.rotation.set(0, 0, isPuppy && speed > 0.05 ? Math.sin(gaitPhase) * 0.11 : 0); // Cụp chạy lạch bạch lắc lư mông!
    neckPivot.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);

    // Vẫy đuôi theo tâm trạng
    const wagFreq = mode === 'pet' || mode === 'greet' ? 22 : speed > 0.05 ? 12 : mode === 'nap' ? 2.2 : 7.5;
    const wagAmp = mode === 'pet' || mode === 'greet' ? 0.62 : mode === 'nap' ? 0.08 : 0.32;
    tailPivot.rotation.y = Math.sin(t * wagFreq) * wagAmp;
    tailPivot.rotation.x = mode === 'pet' || mode === 'greet' ? 0.22 : 0;

    if (mode === 'sniff') {
      neckPivot.rotation.x = 0.58;
      headGroup.rotation.x = 0.28 + Math.sin(t * 14) * 0.08;
      headGroup.rotation.y = Math.sin(t * 4.2) * 0.22;
    } else if (mode === 'scratch' && !isPuppy) {
      // Quýt ngồi nghiêng gãi tai bằng chân sau
      bodyPivot.position.y = baseHipY - 0.06;
      torso.rotation.x = -0.28;
      torso.rotation.z = 0.18;
      headGroup.rotation.z = -0.32;
      headGroup.rotation.x = 0.18;
      legs.BL.rotation.x = 1.1 + Math.sin(t * 24) * 0.38;
    } else if (mode === 'nap' && isPuppy) {
      // Cụp nằm phơi nắng chiều hiền khô trước hiên thuốc / gốc đa
      bodyPivot.position.y = 0.082;
      torso.rotation.z = 0.12;
      legs.FL.rotation.x = -1.15;
      legs.FR.rotation.x = -1.15;
      legs.BL.rotation.x = 1.15;
      legs.BR.rotation.x = 1.15;
      neckPivot.rotation.x = 0.32;
      headGroup.rotation.y = 0.25;
      headGroup.rotation.x = 0.12 + Math.sin(t * 1.8) * 0.03;
    } else if (mode === 'greet') {
      // Ngẩng đầu nhìn người chơi mừng rỡ
      neckPivot.rotation.x = -0.22;
      headGroup.rotation.x = -0.24;
      headGroup.rotation.z = Math.sin(t * 3.8) * 0.14; // Nghiêng đầu đáng yêu
    } else if (mode === 'pet') {
      // Nhảy cẫng vui sướng khi được Xoa đầu!
      const bounce = Math.abs(Math.sin(t * 11.5));
      bodyPivot.position.y = baseHipY + bounce * (isPuppy ? 0.09 : 0.13);
      torso.rotation.x = -0.22 * bounce;
      headGroup.rotation.x = -0.3;
      headGroup.rotation.z = Math.sin(t * 10) * 0.18;
    } else {
      headGroup.rotation.y = Math.sin(t * 1.1 + (isPuppy ? 1.7 : 0)) * 0.18;
    }

    // Tai Cụp đung đưa mềm mại khi chạy lạch bạch; tai Quýt vểnh nghe ngóng
    if (isPuppy) {
      const flop = speed > 0.05 ? Math.abs(Math.sin(gaitPhase)) * 0.22 : Math.sin(t * 2.5) * 0.04;
      earLPivot.rotation.z = 0.34 + flop;
      earRPivot.rotation.z = -0.34 - flop;
    } else {
      const twitch = Math.sin(t * 4.7) > 0.92 ? 0.16 : 0;
      earLPivot.rotation.z = -0.16 - twitch;
      earRPivot.rotation.z = 0.16;
    }

    // Hiệu ứng trái tim ấm áp bay lên khi được xoa đầu
    if (petT > 0) {
      const u = 1 - Math.min(1, petT / 1.8);
      heartMat.opacity = petT > 0.35 ? Math.min(1, u * 4) : petT / 0.35;
      heartSprite.position.y = (isPuppy ? 0.48 : 0.74) + u * 0.45;
      const s = (isPuppy ? 0.28 : 0.34) * (0.85 + 0.2 * Math.sin(t * 12));
      heartSprite.scale.set(s, s, 1);
    } else if (heartMat.opacity > 0) {
      heartMat.opacity = 0;
    }
  };

  animate(0, 0.016, { mode: 'idle', speed: 0 });
  return { root, animate };
}

// ============================================================================
// 11. TẠO HÌNH & HOẠT ẢNH SỐNG ĐỘNG CHO CÁC NPC LÀNG THÁT ĐOÀI & TRÂU
// ============================================================================
export function makeNpc(id) {
  // --- CÔ LÁI ĐÒ LAM (Bến Nước Ao Sen — Áo bà ba chàm ngọc, Tóc tết, Nón lá đeo lưng, Mái chèo tre) ---
  if (id === 'lam') {
    const root = new THREE.Group();
    const mat = (hex, rough = 0.8) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough });
    const tunicMat = mat(0x2d666e, 0.82);
    const pantsMat = mat(0x201d1c, 0.88);
    const skinMat = mat(0xe6b992, 0.68);
    const hairMat = mat(0x181414, 0.72);
    const nonLaMat = new THREE.MeshStandardMaterial({ map: straw, roughness: 0.86, side: THREE.DoubleSide });

    const body = new THREE.Group();
    root.add(body);

    // Quần lĩnh đen & đôi dép mộc
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.78, 10), pantsMat);
      leg.position.set(s * 0.11, 0.41, 0);
      leg.castShadow = true;
      body.add(leg);
      const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.22), mat(0x6e4a28));
      sandal.position.set(s * 0.11, 0.02, 0.03);
      body.add(sandal);
    }

    // Vạt áo bà ba xanh chàm xẻ tà duyên dáng
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.66, 12), tunicMat);
    torso.position.set(0, 1.06, 0);
    torso.scale.set(1, 1, 0.74);
    torso.castShadow = true;
    body.add(torso);

    // Đầu, khuôn mặt thanh tú & bím tóc tết thả trước vai
    const head = new THREE.Group();
    head.position.set(0, 1.52, 0);
    body.add(head);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skinMat);
    face.scale.set(0.92, 1.04, 0.95);
    face.castShadow = true;
    head.add(face);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12), hairMat);
    hairCap.position.set(0, 0.025, -0.02);
    head.add(hairCap);
    // Bím tóc tết đuôi sam vắt qua vai trái
    for (let i = 0; i < 5; i++) {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.034 - i * 0.003, 7, 6), hairMat);
      knot.position.set(0.095, -0.08 - i * 0.052, 0.04 + i * 0.014);
      head.add(knot);
    }

    // Chiếc Nón Lá truyền thống đội duyên dáng trên đầu Cô Lái Đò Lam (hơi nghiêng nhẹ khoe khuôn mặt & bím tóc tết)
    const nonLaGroup = new THREE.Group();
    nonLaGroup.position.set(0, 0.11, -0.02);
    nonLaGroup.rotation.x = -0.24;
    const nonCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.21, 20), nonLaMat);
    nonCone.position.y = 0.07;
    nonCone.castShadow = true;
    const nonRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 6, 20), mat(BAMBOO));
    nonRim.rotation.x = Math.PI / 2;
    nonRim.position.y = -0.032;
    nonLaGroup.add(nonCone, nonRim);
    head.add(nonLaGroup);

    // Đôi tay & Mái chèo tre dài chống nhẹ bên bến nước
    const armL = new THREE.Group();
    armL.position.set(0.2, 1.32, 0);
    const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.48, 8), tunicMat);
    sleeveL.position.set(0.04, -0.22, 0.05);
    sleeveL.rotation.z = -0.18;
    armL.add(sleeveL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(-0.2, 1.32, 0);
    const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.48, 8), tunicMat);
    sleeveR.position.set(-0.06, -0.2, 0.12);
    sleeveR.rotation.set(-0.45, 0, 0.22);
    armR.add(sleeveR);
    body.add(armR);

    // Mái chèo tre bên tay phải
    const oar = new THREE.Group();
    oar.position.set(-0.32, 0, 0.24);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.78, 8), mat(BAMBOO));
    shaft.position.y = 0.89;
    shaft.castShadow = true;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.024), mat(WOOD_LIGHT));
    blade.position.y = 0.29;
    oar.add(shaft, blade);
    root.add(oar);

    const animate = (t) => {
      const sway = Math.sin(t * 1.7) * 0.025;
      body.position.y = Math.abs(Math.sin(t * 1.7)) * 0.012;
      head.rotation.y = Math.sin(t * 0.7) * 0.22;
      head.rotation.x = sway;
      armR.rotation.x = sway * 1.4;
      oar.rotation.z = 0.06 + sway * 0.5;
    };
    animate(0);
    return { root, animate };
  }

  // --- CÁC NPC DỰA TRÊN KHUNG XƯƠNG HUMANOID NÂNG CẤP TRANG PHỤC & ĐẠO CỤ LÀNG NGHỀ VIỆT ---
  const baseMeshId = id === 'ong_lang' ? 'thu_tu' : id;
  const man = new Humanoid(baseMeshId, paint());
  const root = man.root;
  const handR = new THREE.Vector3();
  const handL = new THREE.Vector3();

  // 1. THỢ RÈN ĐA SỸ: Khăn đỏ buộc đầu, tạp dề da, tay trái kẹp phôi thép đỏ trên đe, tay phải nện búa tóe tia lửa!
  if (id === 'tho_ren') {
    const headAcc = new Kit()
      .add(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 12), 0xb8291b, at(0, 0.07, 0))
      .box(0.05, 0.18, 0.03, 0xb8291b, 0.08, 0.01, -0.14, 0.2)
      .build();
    man.bones.Head?.add(headAcc);

    const apron = new Kit().box(0.36, 0.54, 0.05, 0x4b311d, 0, -0.12, 0.14).build();
    man.bones.Abdomen?.add(apron);

    // Gốc gỗ + Đe sắt + Phôi thép nung đỏ cam đặt ngay trước mặt Thợ Rèn
    new Kit()
      .post(0.27, 0.52, 0x6b4a2b, -0.08, 0.72)
      .box(0.52, 0.19, 0.26, 0x3b4048, -0.08, 0.61, 0.72)
      .box(0.3, 0.045, 0.075, 0xff8a2a, -0.1, 0.725, 0.72)
      .build(root);

    const hammer = new Kit()
      .box(0.04, 0.04, 0.52, IRONWOOD, 0, 0, 0.2)
      .box(0.11, 0.27, 0.12, 0x3e434c, 0, 0, 0.45)
      .build();
    root.add(hammer);

    // Chùm tia lửa thép rèn bật tung mỗi nhịp búa giáng xuống đe!
    const sparkCount = 10;
    const sparkGroup = new THREE.Group();
    sparkGroup.position.set(-0.1, 0.74, 0.72);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb83c, transparent: true, opacity: 0 });
    const sparks = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.024, 0);
    for (let i = 0; i < sparkCount; i++) {
      const sm = new THREE.Mesh(sparkGeo, sparkMat);
      const ang = (i / sparkCount) * Math.PI * 2 + 0.3;
      sparks.push({ mesh: sm, vx: Math.cos(ang) * (0.45 + (i % 3) * 0.22), vy: 0.55 + (i % 4) * 0.18, vz: Math.sin(ang) * (0.45 + (i % 2) * 0.25) });
      sparkGroup.add(sm);
    }
    root.add(sparkGroup);

    const animate = (t) => {
      const c = (t * 0.78) % 1;
      const up = c < 0.68 ? Math.sin((c / 0.68) * Math.PI * 0.5) : Math.max(0, 1 - (c - 0.68) / 0.09);
      man.legs(0, 0, 0.52);
      man.turn('Abdomen', 0.28 - up * 0.2);
      man.turn('Chest', 0.1 - up * 0.1, up * -0.25);
      man.turn('Head', 0.12);
      man.hang('R', 0, 0.9 + up * 0.72, 0.35 + up * 1.22, 0.15);
      man.hang('L', 0, 0.95, 0.48, 0.1);
      man.reach('R', handR, 0, handR);
      hammer.position.copy(handR);
      hammer.rotation.set(0.35 - up * 1.55, 0, 0);

      // Bật chùm tia lửa ngay khoảnh khắc búa chạm phôi thép (c = 0.77..0.98)
      if (c >= 0.76) {
        const st = (c - 0.76) / 0.24;
        sparkMat.opacity = (1 - st) * 0.95;
        for (const sp of sparks) {
          sp.mesh.position.set(sp.vx * st * 0.65, sp.vy * st * 0.55 - 0.9 * st * st * 0.35, sp.vz * st * 0.65);
        }
      } else {
        sparkMat.opacity = 0;
      }
    };
    animate(0);
    return { root, animate };
  }

  // 2. ÔNG LANG (HIÊN THUỐC NAM): Khăn vấn chàm, chòm râu bạc, đeo Bầu Hồ Lô bên hông, cầm Quạt Mo Cau quạt siêu thuốc bốc khói!
  if (id === 'ong_lang') {
    const turban = new Kit()
      .add(new THREE.CylinderGeometry(0.155, 0.145, 0.11, 12), 0x3b3544, at(0, 0.09, -0.01))
      .add(new THREE.ConeGeometry(0.045, 0.16, 6), 0xe8e4da, at(0, -0.13, 0.12, Math.PI))
      .build();
    man.bones.Head?.add(turban);

    const waistGourd = new Kit();
    addBottleGourd(waistGourd, -0.19, -0.08, 0.06, 0.95, 0xc88d3a);
    waistGourd.build(man.bones.Abdomen || root);

    // Bếp lò đất nung + Siêu sắc thuốc Nam sôi liu riu ngay trước Ông Lang
    const stoveKit = new Kit();
    stoveKit.post(0.22, 0.24, TERRACOTTA, 0.12, 0.68, 0, 0.24, 12);
    stoveKit.add(new THREE.SphereGeometry(0.14, 10, 8), 0xff5a18, at(0.12, 0.12, 0.68));
    stoveKit.add(new THREE.SphereGeometry(0.19, 12, 10), 0x6b3a1e, at(0.12, 0.36, 0.68, 0, 0, 0, 1, 0.85, 1));
    stoveKit.post(0.09, 0.06, 0x522a14, 0.12, 0.68, 0.49, 0.11, 10);
    stoveKit.add(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 7), 0x6b3a1e, at(0.26, 0.42, 0.68, 0, 0, -0.9));
    stoveKit.build(root);

    // Làn hơi thuốc thảo dược thơm ngát bay lên từ vòi siêu thuốc
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xf4efe2, transparent: true, opacity: 0.38, depthWrite: false });
    const steamPuffs = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.06 + i * 0.018, 8, 7), steamMat);
      root.add(p);
      steamPuffs.push(p);
    }

    // Quạt mo cau Ông Lang cầm tay phải phe phẩy quạt lửa thuốc
    const fan = new Kit()
      .box(0.025, 0.025, 0.18, WOOD, 0, 0, 0.08)
      .add(new THREE.CylinderGeometry(0.14, 0.14, 0.016, 12), 0xcBB074, at(0, 0, 0.25, Math.PI / 2))
      .build();
    root.add(fan);

    const animate = (t) => {
      const wave = Math.sin(t * 4.2);
      const breath = Math.sin(t * 1.6) * 0.025;
      man.legs(0, 0, 0.18);
      man.turn('Abdomen', 0.14 + breath);
      man.turn('Chest', 0.08, wave * 0.06);
      man.turn('Head', 0.16, Math.sin(t * 0.8) * 0.15);
      man.hang('R', 0, 1.08 + wave * 0.16, 0.52 + wave * 0.12, 0.14);
      man.hang('L', breath, 1.2, 0.28, 0.1);
      man.reach('R', handR, 0, handR);
      fan.position.copy(handR);
      fan.rotation.set(0.35 + wave * 0.35, wave * 0.28, 0.2);

      for (let i = 0; i < steamPuffs.length; i++) {
        const u = ((t * 0.55 + i * 0.25) % 1);
        const sp = steamPuffs[i];
        sp.position.set(0.16 + Math.sin(t * 2 + i) * 0.06, 0.56 + u * 0.72, 0.68 + Math.cos(t * 1.7 + i) * 0.05);
        sp.scale.setScalar(0.65 + u * 1.25);
      }
    };
    animate(0);
    return { root, animate };
  }

  // 3. ÔNG THỦ TỪ (ĐÌNH LÀNG): Khăn xếp đen truyền thống, râu bạc dài, tay phải chống gậy gỗ lim đầu rồng uy nghiêm hiền từ
  if (id === 'thu_tu') {
    const khanXep = new Kit()
      .add(new THREE.CylinderGeometry(0.155, 0.142, 0.11, 14), 0x1c1a1c, at(0, 0.095, -0.01))
      .add(new THREE.ConeGeometry(0.045, 0.19, 6), 0xede9e0, at(0, -0.14, 0.12, Math.PI))
      .build();
    man.bones.Head?.add(khanXep);

    const staff = new Kit()
      .post(0.024, 1.38, IRONWOOD, 0, 0, 0, 0.028, 8)
      .add(new THREE.SphereGeometry(0.055, 8, 7), GOLD_TRIM, at(0, 1.4, 0))
      .build();
    staff.position.set(-0.28, 0, 0.32);
    root.add(staff);

    const animate = (t) => {
      const breath = Math.sin(t * 1.6) * 0.025;
      man.legs(0, 0);
      man.turn('Chest', 0.06 + breath);
      man.turn('Head', 0.05 + breath, Math.sin(t * 0.5) * 0.24);
      man.hang('R', 0, 0.92, 0.45, 0.14);
      man.hang('L', breath, 1.35, 0.32, 0.1);
    };
    animate(0);
    return { root, animate };
  }

  // 4. BÀ HÀNG CHỢ PHIÊN: Đội Khăn Mỏ Quạ / Nón Quai Thao Bắc Bộ, tay nâng mẹt hàng vẫy chào niềm nở
  if (id === 'ba_hang') {
    const headscarf = new Kit()
      .add(new THREE.SphereGeometry(0.152, 12, 10), 0x1f1b1c, at(0, 0.05, -0.015, 0, 0, 0, 1.02, 0.95, 1.05))
      .add(new THREE.ConeGeometry(0.08, 0.08, 4), 0x1f1b1c, at(0, 0.11, 0.09, 0.4, Math.PI / 4))
      .build();
    man.bones.Head?.add(headscarf);

    const tray = new Kit();
    addWovenTray(tray, 0, 0, 0.18, 0.22, 0xd4943a);
    const trayObj = tray.build();
    root.add(trayObj);

    const animate = (t) => {
      const breath = Math.sin(t * 2.0) * 0.03;
      const gesture = Math.sin(t * 2.4) * 0.16;
      man.legs(0, 0);
      man.turn('Chest', breath, gesture * 0.3);
      man.turn('Head', 0.05 + breath, Math.sin(t * 0.75) * 0.28);
      man.hang('L', 0, 1.18, 0.46, 0.12);
      man.hang('R', 0, 1.05 + gesture, 0.42 + gesture * 0.5, 0.18);
      man.reach('L', handL, 0, handL);
      trayObj.position.set(handL.x + 0.05, handL.y - 0.02, handL.z + 0.04);
    };
    animate(0);
    return { root, animate };
  }

  // Mặc định cho NPC phụ khác
  const animate = (t) => {
    const breath = Math.sin(t * 1.8) * 0.025;
    man.legs(0, 0);
    man.turn('Chest', breath);
    man.turn('Head', breath + 0.06, Math.sin(t * 0.45) * 0.3);
    for (const s of ['L', 'R']) man.hang(s, breath, 1.35, 0.35, 0.12);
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

// Dấu ! (còn việc) và ? (trả việc) trên đầu người giao nhiệm vụ
export function makeMark(ch, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.font = "800 112px 'Be Vietnam Pro', system-ui, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 16;
  g.strokeStyle = 'rgba(48, 20, 6, 0.95)';
  g.strokeText(ch, 64, 68);
  g.fillStyle = color;
  g.fillText(ch, 64, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, fog: false }));
  s.renderOrder = 61;
  return s;
}

// Bảng tên nổi trên đầu NPC & Quýt / Cụp (dùng Be Vietnam Pro 800/700 chuẩn dấu tiếng Việt 100%, không hở dấu!)
export function makeLabel(name, role, compact = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(18, 10, 6, 0.94)';
  g.lineWidth = 11;
  const rows = compact
    ? [
        [name, 58, "800 44px 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif", '#ffe49c'],
        [role, 108, "700 32px 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif", '#f5e6cc'],
      ]
    : [
        [name, 56, "800 46px 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif", '#ffe7a8'],
        [role, 108, "700 34px 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif", '#fff6e4'],
      ];
  for (const [t, y, font, color] of rows) {
    g.font = font;
    g.strokeText(t, 256, y, 496);
    g.fillStyle = color;
    g.fillText(t, 256, y, 496);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, fog: false }));
  // Điện thoại (index.html đặt __tiLeHud): tên to hơn hẳn, giữ nguyên mép dưới để không che đầu người
  const to = window.__tiLeHud ? 1.35 : 1;
  s.scale.set((compact ? 1.95 : 2.68) * to, (compact ? 0.55 : 0.75) * to, 1);
  s.center.set(0.5, 0.5 / to);
  s.renderOrder = 60;
  return s;
}
