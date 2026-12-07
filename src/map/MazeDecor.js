import * as THREE from 'three';
import { WALL } from './MazeGen.js';
import { geometry, paint } from '../render/assets.js';
import { tuft } from '../render/villageModels.js';
import { look } from '../render/Look.js';

// Vẽ đá lát, vách đá và rải cây cỏ, đá phát sáng cho mê cung. Chỉ để nhìn, không va chạm.

const makeRnd = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Một viên đá: mép trên sáng, mép dưới tối, mặt loang nhẹ
function stone(g, rnd, colors, x, y, w, h) {
  const r = Math.min(w, h) * 0.09;
  const box = (dx, dy, color, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x + 3 + dx, y + 3 + dy, w - 6, h - 6, r);
    g.fill();
  };
  box(2, 3, '#000', 0.35);
  box(0, 0, '#fff', 0.16);
  box(0, 2, colors[Math.floor(rnd() * colors.length)]);
  g.save();
  g.clip();
  // Vân đá lấm tấm, thỉnh thoảng có vết nứt
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.05 + rnd() * 0.08;
    g.fillStyle = i % 3 ? '#000' : '#fff';
    g.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 9, 2 + rnd() * 4);
  }
  if (rnd() < 0.3) {
    g.globalAlpha = 0.45;
    g.strokeStyle = '#000';
    g.lineWidth = 2;
    g.beginPath();
    let cx = x + w * (0.2 + rnd() * 0.6);
    g.moveTo(cx, y);
    for (let i = 1; i < 6; i++) g.lineTo((cx += (rnd() - 0.5) * 26), y + (h * i * (0.5 + rnd() * 0.1)) / 4);
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 1;
}

function blots(g, rnd, color, n, place) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const [x, y, r] = place(i);
    g.globalAlpha = 0.12 + rnd() * 0.16;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}

// Sàn: đá lát so le, rêu mọc ở khe
export const floorTexture = () =>
  canvasTexture(1024, 1024, (g, w, h) => {
    const rnd = makeRnd(7);
    g.fillStyle = look.joint;
    g.fillRect(0, 0, w, h);
    const row = h / 10;
    for (let y = 0; y < 10; y++) {
      const cuts = [0, 1, 2, 3, 4, 5, 6].map((i) => (i % 6 ? (i + (rnd() - 0.5) * 0.75) / 6 : i / 6) * w);
      for (let i = 0; i < 6; i++) stone(g, rnd, look.floor, cuts[i], y * row, cuts[i + 1] - cuts[i], row);
    }
    blots(g, rnd, look.moss, 260, () => [60 + rnd() * (w - 120), Math.round(1 + rnd() * 8) * row + (rnd() - 0.5) * 26, 6 + rnd() * 22]);
  });

// Vách: đá xếp, chân tối dần, rêu rủ từ trên xuống
export const wallTexture = () =>
  canvasTexture(512, 512, (g, w, h) => {
    const rnd = makeRnd(3);
    g.fillStyle = look.joint;
    g.fillRect(0, 0, w, h);
    const row = h / 4;
    for (let y = 0; y < 4; y++) {
      const cut = w * (y % 2 ? 0.38 : 0.62);
      stone(g, rnd, look.wall, 0, y * row, cut, row);
      stone(g, rnd, look.wall, cut, y * row, w - cut, row);
    }
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0.35, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    g.fillStyle = look.top;
    for (let x = 0; x < w; x += 16) {
      g.globalAlpha = 0.85;
      g.beginPath();
      g.roundRect(x, -20, 17, 34 + rnd() * 70, 8);
      g.fill();
    }
    g.globalAlpha = 1;
  });

export const topTexture = () =>
  canvasTexture(256, 256, (g, w, h) => {
    const rnd = makeRnd(11);
    g.fillStyle = look.top;
    g.fillRect(0, 0, w, h);
    blots(g, rnd, '#000', 60, () => [30 + rnd() * 196, 30 + rnd() * 196, 6 + rnd() * 22]);
    blots(g, rnd, look.leaf, 60, () => [30 + rnd() * 196, 30 + rnd() * 196, 4 + rnd() * 16]);
  });

const poolTexture = () =>
  canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,0.75)');
    r.addColorStop(0.35, 'rgba(255,255,255,0.26)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });

// Quầng sáng hắt xuống đất. spots: [x, z, đường kính, màu]
export function glowPools(spots) {
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    spots.length,
  );
  spots.forEach(([x, z, s, color], i) => {
    m.setMatrixAt(i, new THREE.Matrix4().makeScale(s, 1, s).setPosition(x, 0.07, z));
    m.setColorAt(i, new THREE.Color(color));
  });
  m.computeBoundingSphere();
  m.renderOrder = 1;
  return m;
}

const dummy = new THREE.Object3D();
function scatter(group, geo, mat, spots, colors) {
  if (!spots.length) return;
  const m = new THREE.InstancedMesh(geo, mat, spots.length);
  const c = new THREE.Color();
  spots.forEach(([x, y, z, s, ry, sy = s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, sy, s);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    if (colors) m.setColorAt(i, c.set(colors(i)));
  });
  m.computeBoundingSphere();
  group.add(m);
  return m;
}

export function decorate(group, maze, wallHeight) {
  const { W, H, tileSize: ts } = maze;
  const rnd = makeRnd(4242);
  const wall = (x, z) => x < 0 || z < 0 || x >= W || z >= H || maze.tiles[z * W + x] === WALL;
  const rocks = [];
  const grass = [];
  const lights = [];
  for (let z = 0; z < H; z++)
    for (let x = 0; x < W; x++) {
      const cx = (x + 0.5) * ts;
      const cz = (z + 0.5) * ts;
      if (wall(x, z)) {
        for (let i = 0; i < 3; i++) grass.push([cx + (rnd() - 0.5) * ts, wallHeight, cz + (rnd() - 0.5) * ts, 0.7 + rnd() * 0.4, rnd() * 6]);
        continue;
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!wall(x + dx, z + dz)) continue;
        const along = () => (rnd() - 0.5) * ts;
        const put = (d, a) => [cx + dx * (ts / 2 - d) + dz * a, cz + dz * (ts / 2 - d) + dx * a];
        for (let i = 0; i < 3; i++) {
          const [gx, gz] = put(0.12 + rnd() * 0.25, along());
          grass.push([gx, 0, gz, 0.8 + rnd() * 0.8, rnd() * 6]);
        }
        const roll = rnd();
        const [px, pz] = put(0.22, along() * 0.7);
        if (roll < 0.12) lights.push([px, 0, pz, 0.8 + rnd() * 0.5, rnd() * 6]);
        else if (roll < 0.2) rocks.push([px, -0.08, pz, 0.6 + rnd() * 0.6, rnd() * 6]);
      }
    }
  scatter(group, geometry('da_3'), paint({ color: look.wall[2] }), rocks);
  scatter(group, tuft(6, 0.42, 0.2, look.grass[0], look.grass[1]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), grass);
  // Tinh thạch phát sáng và quầng sáng dưới đất (không dùng đèn thật nên nhẹ máy)
  const hue = (i) => look.glow[i % 4 === 3 ? 1 : 0];
  const gem = new THREE.ConeGeometry(0.11, 0.75, 5).translate(0, 0.32, 0);
  scatter(group, gem, new THREE.MeshBasicMaterial(), lights, hue);
  scatter(group, gem, new THREE.MeshBasicMaterial(), lights.map(([x, y, z, s, r]) => [x + Math.cos(r) * 0.2, y, z + Math.sin(r) * 0.2, s * 0.6, r]), hue);
  const pool = scatter(
    group,
    new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    lights.map(([x, , z, s]) => [x, 0.02, z, s, 0]),
    hue,
  );
  if (pool) pool.renderOrder = 1;
}
