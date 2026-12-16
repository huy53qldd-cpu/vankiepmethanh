import * as THREE from 'three';
import { camera } from '../data/render.json';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Dựng sàn và tường gạch, chia map thành từng mảng để máy chỉ vẽ mảng trong khung hình.
// Vân bề mặt trải theo mét nên liền mạch qua các ô. Ánh lửa và góc tối chân tường tính sẵn vào màu đỉnh
// lúc dựng map, nên bao nhiêu đèn cũng không nặng thêm khi chơi.
// wallFit: một tấm vân cao đúng bằng tường; maps.top: vân đầu tường (không có thì dùng vân tường).
// map: MapView (isWallTile, hasLineOfSight); lamps: [{ x, y, z }]; lamp: { color, power, distance }

const STEP = 0.5; // m, độ mịn của ánh lửa trên sàn và tường
const CHUNK = 8; // ô mỗi cạnh của một mảng
const FOOT = 0.9; // m, chân tường tối dần tới độ cao này

export function buildBricks({ map, height, maps, lamps, lamp, floorTint, wallTint, topTint, floorUv, wallUv, topUv = wallUv, wallFit, bump, patch = 0, moss = null, edge = 0 }) {
  const { W, H, ts } = map;
  const warm = new THREE.Color(lamp.color);
  const make = () => ({ p: [], n: [], uv: [], c: [], i: [] });
  let floor, wall, top;
  let close = []; // đèn với tới mảng đang dựng
  const [yaw, pitch] = [camera.yaw, camera.pitch].map(THREE.MathUtils.degToRad);
  const view = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

  // Ánh lửa tại một điểm có pháp tuyến n; tường chắn thì không tới
  // Camera luôn nhìn từ một hướng (view) nên vệt bóng của gạch cũng tính sẵn được
  const half = new THREE.Vector3();
  const pale = warm.clone().lerp(new THREE.Color('#fff0d8'), 0.6);
  function light(x, y, z, n, base, gloss) {
    let sum = 0;
    let shine = 0;
    for (const l of close) {
      const dx = l.x - x;
      const dy = l.y - y;
      const dz = l.z - z;
      const d = Math.hypot(dx, dy, dz);
      if (d > lamp.distance) continue;
      const facing = Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / d) * 0.8 + 0.2;
      // Xét tầm nhìn từ chỗ nhích ra khỏi mặt tường
      if (!map.hasLineOfSight(l.x, l.z, x + n[0] * 0.2, z + n[2] * 0.2)) continue;
      sum += (facing * (1 - d / lamp.distance) ** 2 * lamp.power) / (1 + d * 0.35);
      half.set(dx / d, dy / d, dz / d).add(view).normalize();
      shine += gloss * Math.max(0, half.x * n[0] + half.y * n[1] + half.z * n[2]) ** 26 * (1 - d / lamp.distance);
    }
    return ['r', 'g', 'b'].map((k) => base * (1 + sum * warm[k] + shine * pale[k]));
  }
  // 4 góc ngược chiều kim đồng hồ nhìn từ mặt ngoài: [x, y, z, u, v, độ sáng nền]
  function quad(o, n, uv, pts) {
    const k = o.p.length / 3;
    for (const [x, y, z, u, v, s] of pts) {
      o.p.push(x, y, z);
      o.n.push(...n);
      o.uv.push(u / uv, v / uv);
      o.c.push(...(o === top ? [s, s, s] : o === floor ? floorLight(x, z) : light(x, y, z, n, s, 0)));
    }
    o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const e = 0.05;
  const corner = (x, z) => {
    for (const dx of [-e, e]) for (const dz of [-e, e]) if (map.isWallAt(x + dx, z + dz)) return 0.45;
    return 1;
  };
  const UP = [0, 1, 0];
  // Các ô sàn cạnh nhau chung đỉnh, mỗi điểm chỉ tính ánh lửa một lần
  const lit = new Map();
  // Ánh trăng lọt qua tán lá thành từng mảng sáng tối (patch: độ đậm)
  const spot = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
  const noise = (x, z, size) => {
    const [u, v] = [x / size, z / size];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j].map((t) => t * t * (3 - 2 * t));
    return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
  };
  const dapple = (x, z) => 1 + patch * (noise(x, z, 3.5) * 2 - 1);
  // Mảng rêu loang trên sàn (moss: màu nhuộm)
  const green = moss && new THREE.Color(moss);
  const mossy = (x, z, c) => {
    if (!green) return c;
    const k = Math.min(1, Math.max(0, noise(x + 71, z + 33, 2.6) * 2.6 - 1.15));
    return [green.r, green.g, green.b].map((g, i) => c[i] * (1 + (g - 1) * k));
  };
  const floorLight = (x, z) => {
    const key = x * 4096 + z;
    if (!lit.has(key)) lit.set(key, mossy(x, z, light(x, 0, z, UP, corner(x, z) * dapple(x, z), lamp.gloss)));
    return lit.get(key);
  };
  function hasNearFloor(tx, tz) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if ((dx || dz) && !map.isWallTile(tx + dx, tz + dz)) return true;
      }
    }
    return false;
  }
  function buildTile(tx, tz) {
    const x0 = tx * ts;
    const z0 = tz * ts;
    const x1 = x0 + ts;
    const z1 = z0 + ts;
    const f = (x, z) => [x, 0, z, x, -z];
    if (map.isWallTile(tx, tz)) {
      const t = (x, z) => [x, height, z, x, -z, dapple(x, z)];
      quad(top, UP, topUv, [t(x0, z1), t(x1, z1), t(x1, z0), t(x0, z0)]);
      // Lót nền đá liền mạch bên dưới chân tường biên để khi tường làm mờ xuyên thấu (15.1m camera) không bao giờ lộ hốc đen rỗng!
      if (hasNearFloor(tx, tz)) {
        quad(floor, UP, floorUv, [f(x0, z1), f(x1, z1), f(x1, z0), f(x0, z0)]);
      }
      return;
    }
    for (let x = x0; x < x1; x += STEP)
      for (let z = z0; z < z1; z += STEP) quad(floor, UP, floorUv, [f(x, z + STEP), f(x + STEP, z + STEP), f(x + STEP, z), f(x, z)]);
    // Tường quanh ô sàn, mặt quay vào trong ô
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (!map.isWallTile(tx + dx, tz + dz)) continue;
      const [a, b] = dx ? (dx < 0 ? [[x0, z1], [x0, z0]] : [[x1, z0], [x1, z1]]) : dz < 0 ? [[x0, z0], [x1, z0]] : [[x1, z1], [x0, z1]];
      const at = (k, y) => {
        const x = a[0] + (b[0] - a[0]) * k;
        const z = a[1] + (b[1] - a[1]) * k;
        const along = (dx || -dz) < 0 ? (dx ? -z : x) : dx ? z : -x;
        return [x, y, z, along, wallFit ? (y / height) * wallUv : y, 0.4 + 0.6 * Math.min(1, y / FOOT)];
      };
      const rows = Math.round(height / STEP);
      for (let k = 0; k < ts; k += STEP)
        for (let r = 0; r < rows; r++) {
          const [k0, k1, y0, y1] = [k / ts, (k + STEP) / ts, (r * height) / rows, ((r + 1) * height) / rows];
          quad(wall, [-dx, 0, -dz], wallUv, [at(k0, y0), at(k1, y0), at(k1, y1), at(k0, y1)]);
        }
    }
  }
  const group = new THREE.Group();
  const add = (o, mat) => {
    if (!o.i.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    g.setIndex(o.i);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    group.add(m);
  };
  // Sàn gạch nung hơi bóng, khe lõm: ăn đèn đi theo nhân vật
  const floorMat = !bump
    ? new THREE.MeshLambertMaterial({ map: maps.floor, color: floorTint, vertexColors: true })
    : new THREE.MeshPhongMaterial({ map: maps.floor, color: floorTint, vertexColors: true, bumpMap: maps.floor, bumpScale: bump, specular: '#5a4838', shininess: 28 });
  const wallMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: maps.wall, color: wallTint, vertexColors: true }));
  const topMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: maps.top || maps.wall, color: topTint, vertexColors: true }));
  for (let cz = 0; cz < H; cz += CHUNK)
    for (let cx = 0; cx < W; cx += CHUNK) {
      [floor, wall, top] = [make(), make(), make()];
      const out = (v, c) => Math.max(0, c * ts - v, v - (c + CHUNK) * ts);
      close = lamps.filter((l) => Math.hypot(out(l.x, cx), out(l.z, cz)) < lamp.distance);
      for (let tz = cz; tz < Math.min(H, cz + CHUNK); tz++) for (let tx = cx; tx < Math.min(W, cx + CHUNK); tx++) buildTile(tx, tz);
      add(floor, floorMat);
      add(wall, wallMat);
      add(top, topMat);
    }
  // Thảm rừng bao quanh map, ngang đầu tường (edge: bề rộng, mét)
  if (edge) {
    top = make();
    const [X, Z, E] = [W * ts, H * ts, edge];
    for (const [x0, z0, x1, z1] of [[-E, -E, X + E, 0], [-E, Z, X + E, Z + E], [-E, 0, 0, Z], [X, 0, X + E, Z]]) {
      const t = (x, z) => [x, height, z, x, -z, 1];
      quad(top, UP, topUv, [t(x0, z1), t(x1, z1), t(x1, z0), t(x0, z0)]);
    }
    add(top, topMat);
  }
  return group;
}
