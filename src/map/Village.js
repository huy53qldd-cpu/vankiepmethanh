import * as THREE from 'three';
import data from '../data/village.json';
import { geometry } from '../render/assets.js';
import { look } from '../render/Look.js';
import { glowPools } from './MazeDecor.js';
import { placeRoomModel } from './RoomModels.js';
import { makeGeomancer } from '../render/geomancer.js';
import * as M from '../render/villageModels.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Làng Thát Đoài (GDD 8): cảnh riêng, dùng chung đèn và nhân vật với mê cung.
// Cung cấp va chạm (resolveCircle) như MapView, và cổng / người làng đang đứng gần.

const DAY = look.lang.background;

const rnd = (i) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1;
const POND = { x: 30, z: 22, a: 4.4, b: 3.2 };

function canvas(w, h, k) {
  const c = document.createElement('canvas');
  c.width = w * k;
  c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  return [c, g];
}
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Mặt trống đồng giữa sân đình
function drumFace(g, x, z) {
  g.save();
  g.translate(x, z);
  for (const [r, color] of [[2.5, '#8a6a34'], [2.35, '#d0a458'], [1.9, '#9a7438'], [1.8, '#d8b068'], [1.25, '#8a6a34'], [1.15, '#c89a4c']]) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
  }
  g.fillStyle = '#7a5a28';
  for (let i = 0; i < 36; i++) {
    g.rotate(Math.PI / 18);
    g.fillRect(2.02, -0.05, 0.22, 0.1);
    if (i % 3) continue;
    // Chim Lạc cách điệu
    g.beginPath();
    for (const p of [[1.5, -0.2], [1.72, 0.02], [1.5, 0.22], [1.56, 0.02]]) g.lineTo(...p);
    g.fill();
  }
  g.fillStyle = '#fbe2a0';
  g.beginPath();
  for (let i = 0; i < 28; i++) {
    const r = i % 2 ? 0.35 : 1.05;
    g.lineTo(Math.cos((i * Math.PI) / 14) * r, Math.sin((i * Math.PI) / 14) * r);
  }
  g.fill();
  g.restore();
}

// Nền làng: cỏ loang, đường đất viền mềm, sân đình lát gạch
function groundTexture([w, h]) {
  const [c, g] = canvas(w, h, 28);
  g.fillStyle = '#2f7a6a';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = ['rgba(30,96,92,0.2)', 'rgba(90,180,140,0.16)', 'rgba(24,70,80,0.2)'][i % 3];
    g.beginPath();
    g.ellipse(rnd(i) * w, rnd(i + 300) * h, 0.6 + rnd(i + 600) * 1.8, 0.4 + rnd(i + 900) * 1.1, i, 0, 7);
    g.fill();
  }
  const line = (...pts) => {
    g.beginPath();
    for (const p of pts) g.lineTo(...p);
    g.stroke();
  };
  // Đường đất nối cổng, chợ, đình, lò rèn, ao
  const { gate, npcs } = data;
  const smith = npcs.find((n) => n.id === 'tho_ren');
  const seller = npcs.find((n) => n.id === 'ba_hang');
  g.lineCap = g.lineJoin = 'round';
  for (const [width, color] of [[4.1, 'rgba(40,80,84,0.45)'], [3.5, 'rgba(84,104,122,0.7)'], [2.9, '#7d8ca0'], [1.4, 'rgba(160,178,196,0.4)']]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    line([0, gate.z], [gate.x, gate.z], [12, 17], [26, 17], [smith.x, smith.z + 1.5]);
    line([12, 17], [seller.x + 1, seller.z]);
    line([22, 17], [24.5, 21]);
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = i % 2 ? 'rgba(90,70,40,0.25)' : 'rgba(240,220,170,0.3)';
    g.fillRect(3 + rnd(i) * 28, 12.5 + rnd(i + 70) * 8, 0.1, 0.08);
  }
  // Gạch Bát Tràng, viền đá
  g.fillStyle = '#c9a75c';
  g.fillRect(11.6, 7.6, 14.8, 8.3);
  for (let y = 8, r = 0; y < 15.5; y += 0.5, r++) {
    for (let x = 12; x < 26; x += 0.5) {
      g.fillStyle = ['#4a587c', '#53628a', '#414e70', '#5c6c92'][Math.floor(rnd(x * 13 + r * 57) * 4)];
      g.fillRect(x + 0.02, y + 0.02, 0.46, 0.46);
    }
  }
  drumFace(g, 19, 11.9);
  for (let i = 0; i < 3500; i++) {
    g.fillStyle = i % 2 ? 'rgba(40,50,15,0.12)' : 'rgba(255,245,200,0.1)';
    g.fillRect(rnd(i + 11) * w, rnd(i + 4011) * h, 0.12, 0.12);
  }
  return texture(c);
}

// Ruộng quanh làng: thửa xanh, thửa chín, bờ ruộng
function fieldTexture() {
  const [c, g] = canvas(16, 16, 16);
  g.fillStyle = '#35506a';
  g.fillRect(0, 0, 16, 16);
  ['#2f8a74', '#c8a850', '#3f9a80', '#2a7a70'].forEach((color, i) => {
    g.fillStyle = color;
    g.fillRect((i % 2) * 8 + 0.3, Math.floor(i / 2) * 8 + 0.3, 7.4, 7.4);
  });
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = i % 2 ? 'rgba(60,80,20,0.2)' : 'rgba(255,250,190,0.2)';
    g.fillRect(Math.floor(rnd(i) * 32) / 2 + 0.1, rnd(i + 2000) * 16, 0.12, 0.35);
  }
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

// Chỗ không mọc cỏ: sân, đường, nhà, giếng, ao
const bare = (x, z) =>
  (x > 11 && x < 27 && z < 19.5) ||
  (z > 11.5 && z < 19 && x < 30) ||
  (x > 27 && x < 34 && z < 13) ||
  (x < 13 && z > 18 && z < 27) ||
  Math.hypot(x - 21, z - 21.5) < 2.6 ||
  Math.hypot(x - 5.5, z - 5.5) < 2 ||
  ((x - POND.x) / (POND.a + 0.4)) ** 2 + ((z - POND.z) / (POND.b + 0.4)) ** 2 < 1;

// Đồ lặt vặt: [tên, x, z, cỡ, góc]
const PROPS = [
  ['xe', 12.2, 27.6, 2.6, 0.7],
  ['rom', 35.6, 17.2, 8, 0],
  ['rom', 34.2, 18, 6.5, 1],
  ['rom', 36.2, 12.2, 7, 2],
  ['ghe', 8.4, 8.2, 1.7, 0.8],
  ['dua', 26.8, 1.2, 1.9, 0],
  ['dua', 36.6, 9.6, 1.7, 2],
  ['dua', 2, 30, 1.7, 4],
  ['cay_5', 2.2, 10.2, 1.5, 1],
  ['bui_1', 26.9, 6.8, 0.8, 0],
  ['bui_2', 11.6, 6.4, 0.8, 1],
  ['bui_2', 7.6, 29.6, 0.9, 2],
];

export class Village {
  constructor() {
    const [w, h] = data.size;
    this.active = false;
    this.name = data.name;
    this.spawn = data.spawn;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(DAY);
    this.scene.fog = new THREE.Fog(DAY, 48, 135);
    const put = (obj, x, z, deg = 0) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = (deg * Math.PI) / 180;
      this.scene.add(obj);
    };
    const flat = (pw, ph, map, y) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map, roughness: 1 }));
      m.userData.isGround = true;
      m.rotation.x = -Math.PI / 2;
      m.position.set(w / 2, y, h / 2);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    flat(160, 160, fieldTexture(), -0.06);
    flat(w, h, groundTexture(data.size), 0);

    put(M.makeDinh(), 19, 4.2);
    put(M.makeBanyan(), 5.5, 5.5);
    this.well = M.makeWell();
    put(this.well, 21, 21.5);
    put(M.makeHouse(), 10.6, -0.2);
    put(M.makeHouse(), -0.4, 19.6, 90);
    put(M.makePond(POND.a, POND.b), POND.x, POND.z);
    const forge = M.makeForge();
    put(forge.root, 31, 6);
    this.fire = forge.fire;
    put(M.makeStall(), 5, 24, 90);
    this.scene.add(placeRoomModel('cong_lang', [{ x: 0.3, z: data.gate.z, dx: 1, dz: 0, scale: 1.15 }], { emissive: '#4a4038' }));
    this.mist = M.makeGateMist();
    put(this.mist, 1.2, data.gate.z, 90);
    const buffalo = M.makeBuffalo();
    put(buffalo.root, 34.4, 14.5, 215);
    this.buffalo = buffalo.mixer;
    this.scene.add(M.makeProps(PROPS));
    // Quầng sáng đèn lồng, lò rèn, cổng sương (quầng nước giếng chỉ sáng khi giếng đã hồi mạch sau Tầng 10)
    this.scene.add(glowPools([[17, 8.2, 5, '#ff9a3c'], [21, 8.2, 5, '#ff9a3c'], [32, 8, 6, '#ff6a20'], [5 + 2.6, 24, 5, '#c07a30'], [3.6, data.gate.z, 7, '#2fd8c0'], [6.5, 8, 5, '#2a9a80'], [POND.x, POND.z, 9, '#1c7a88']]));
    this.wellGlow = glowPools([[21, 21.5, 5, '#1f8a98']]);
    this.wellGlow.visible = false;
    this.scene.add(this.wellGlow);
    this.plant(w, h);
    // Làm mờ xuyên thấu tự động cho mái đình, tán đa, cổng làng, bụi tre khi lọt vào giữa camera 15.1m và nhân vật
    this.scene.traverse((o) => {
      if (!o.isMesh || o.userData.isGround || o.isSkinnedMesh) return;
      for (const mat of [].concat(o.material)) {
        if (mat && !mat.isShaderMaterial && !mat.transparent) patchWallOcclusion(mat);
      }
    });

    // Vật cản: hộp [x0, z0, x1, z1] và hình tròn [x, z, bán kính]
    this.boxes = [
      [13, 1, 25, 7.5],
      [28.4, 4, 33.6, 7.8],
      [3.2, 21.9, 6.8, 26.1],
      [-9, data.gate.z - 3.5, 2.2, data.gate.z + 3.5],
      [8.5, -9, 12.7, 1.8],
      [-9, 17.5, 1.6, 21.7],
      [11, 26, 13.6, 29.4],
    ];
    this.circles = [[5.5, 5.5, 2.2], [21, 21.5, 1.25], [34.4, 14.5, 1.1], [35.6, 17.2, 0.8], [34.2, 18, 0.7], [36.2, 12.2, 0.7]];
    // Ao bầu dục: xấp xỉ bằng 3 hình tròn
    for (const d of [-1.3, 0, 1.3]) this.circles.push([POND.x + d, POND.z, POND.b]);
    this.people = [];
    this.spots = [{ ...data.gate, id: 'gate' }];
    const label = (name, role, x, y, z) => {
      const s = M.makeLabel(name, role);
      s.position.set(x, y, z);
      this.scene.add(s);
    };
    label('Cổng làng', 'Đường vào mê thành', data.gate.x, 1.6, data.gate.z);
    for (const n of data.npcs) {
      // Thầy địa lý là model Tencent có xương riêng (việc 3.1), người làng khác dựng bằng code
      // model: mượn tạm model người khác khi chưa có model riêng (Ông lang, việc 3.7)
      const npc = n.id === 'thay_dia_ly' ? makeGeomancer() : M.makeNpc(n.model || n.id);
      put(npc.root, n.x, n.z, n.face);
      this.people.push(npc);
      label(n.name, n.role, n.x, 2.75, n.z);
      this.circles.push([n.x, n.z, 0.5]);
      this.spots.push(n);
    }
  }

  // Lũy tre hai mép xa (chừa cổng và nhà tranh), rào thấp hai mép gần camera, cỏ hoa trong làng, lúa ngoài rào
  plant(w, h) {
    const bamboo = [];
    const beyond = [];
    for (let x = 1; x < w + 1; x += 2) if (Math.abs(x - 10.6) > 2.6) bamboo.push([x, -1 - rnd(x) * 0.7, 0.85 + rnd(x + 9) * 0.25, x]);
    for (let z = 1; z < h + 1; z += 2) if (Math.abs(z - data.gate.z) > 3.9 && Math.abs(z - 19.6) > 2.6) bamboo.push([-1 - rnd(z) * 0.7, z, 0.85 + rnd(z + 5) * 0.25, z]);
    for (let i = 0; i < 8; i++) beyond.push(i % 2 ? [-5 - rnd(i) * 3, i * 4.4, 1.8 + rnd(i), i] : [i * 5, -5 - rnd(i) * 3, 1.8 + rnd(i), i]);
    const lawn = [];
    const flowers = [];
    for (let i = 0; i < 900; i++) {
      const x = 0.6 + rnd(i) * (w - 1.2);
      const z = 0.6 + rnd(i + 1000) * (h - 1.2);
      const s = 0.7 + rnd(i + 2000) * 0.6;
      if (bare(x, z)) continue;
      if (i % 14) lawn.push([x, z, s, i]);
      else flowers.push([x, z, s * 0.6, i]);
    }
    const rice = [];
    for (let i = 0; i < 46; i++) {
      for (let j = 0; j < 9; j++) {
        rice.push([i * 0.95 - 1, h + 0.9 + j * 0.8, 0.85 + rnd(i * 9 + j) * 0.3, i + j]);
        if (i < 36) rice.push([w + 0.9 + j * 0.8, i * 0.95 - 1, 0.85 + rnd(i * 7 + j) * 0.3, i + j]);
      }
    }
    this.scene.add(
      M.scatter(geometry('khom_tre'), bamboo),
      M.scatter(geometry('cay_1'), beyond, false),
      M.makeFence([0, h], [w, h]),
      M.makeFence([w, 0], [w, h]),
      M.scatter(M.tuft(5, 0.3, 0.16, 0x1f6a62, 0x7fe8bc), lawn, false),
      M.scatter(geometry('hoa'), flowers, false),
      M.scatter(M.tuft(9, 0.75, 0.3, 0x2a8068, 0xf0cc64), rice, false),
    );
  }

  // Cổng hoặc người làng gần nhất trong tầm, hoặc null
  near(pos) {
    let best = null;
    let min = Infinity;
    for (const s of this.spots) {
      const d = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (d > s.use || d >= min) continue;
      min = d;
      best = s;
    }
    return best;
  }

  resolveCircle(pos, r) {
    for (const [x, z, cr] of this.circles) {
      const dx = pos.x - x;
      const dz = pos.z - z;
      const d = Math.hypot(dx, dz);
      if (d >= cr + r || d < 1e-4) continue;
      pos.x = x + (dx / d) * (cr + r);
      pos.z = z + (dz / d) * (cr + r);
    }
    // Đẩy ra cạnh gần nhất của hộp
    for (const [x0, z0, x1, z1] of this.boxes) {
      const left = pos.x - (x0 - r);
      const right = x1 + r - pos.x;
      const top = pos.z - (z0 - r);
      const bottom = z1 + r - pos.z;
      const m = Math.min(left, right, top, bottom);
      if (m <= 0) continue;
      if (m === left) pos.x -= left;
      else if (m === right) pos.x += right;
      else if (m === top) pos.z -= top;
      else pos.z += bottom;
    }
    const [w, h] = data.size;
    pos.x = Math.min(Math.max(pos.x, r + 0.3), w - r - 0.3);
    pos.z = Math.min(Math.max(pos.z, r + 0.3), h - r - 0.3);
  }

  setWellRestored(restored) {
    const on = !!restored;
    if (this.well?.userData?.wellWater) this.well.userData.wellWater.visible = on;
    if (this.wellGlow) this.wellGlow.visible = on;
  }

  update(dt) {
    this.t += dt;
    for (const p of this.people) p.animate(this.t);
    this.buffalo.update(dt);
    this.mist.material.opacity = 0.4 + Math.sin(this.t * 1.6) * 0.12;
    this.fire.material.emissiveIntensity = 1.5 + Math.sin(this.t * 9) * 0.25 + Math.sin(this.t * 23) * 0.15;
  }
}
