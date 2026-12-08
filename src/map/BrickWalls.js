import * as THREE from 'three';

// Dựng sàn và tường gạch thành 3 lưới liền cho cả map, chỉ dựng mặt nhìn thấy được.
// Vân bề mặt trải theo mét nên liền mạch qua các ô. Ánh lửa và góc tối chân tường tính sẵn vào màu đỉnh
// lúc dựng map, nên bao nhiêu đèn cũng không nặng thêm khi chơi.
// map: MapView (isWallTile, hasLineOfSight); lamps: [{ x, y, z }]; lamp: { color, power, distance }

const STEP = 0.5; // m, độ mịn của ánh lửa trên sàn và tường
const FOOT = 0.9; // m, chân tường tối dần tới độ cao này

export function buildBricks({ map, height, maps, lamps, lamp, floorTint, wallTint, topTint, floorUv, wallUv, bump, view }) {
  const { W, H, ts } = map;
  const warm = new THREE.Color(lamp.color);
  const make = () => ({ p: [], n: [], uv: [], c: [], i: [] });
  const [floor, wall, top] = [make(), make(), make()];

  // Ánh lửa tại một điểm có pháp tuyến n; tường chắn thì không tới
  // Camera luôn nhìn từ một hướng (view) nên vệt bóng của gạch cũng tính sẵn được
  const half = new THREE.Vector3();
  const pale = warm.clone().lerp(new THREE.Color('#fff0d8'), 0.6);
  function light(x, y, z, n, base, gloss) {
    let sum = 0;
    let shine = 0;
    for (const l of lamps) {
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
  function quad(o, n, uv, gloss, pts) {
    const k = o.p.length / 3;
    for (const [x, y, z, u, v, s] of pts) {
      o.p.push(x, y, z);
      o.n.push(...n);
      o.uv.push(u / uv, v / uv);
      o.c.push(...(gloss === null ? [s, s, s] : light(x, y, z, n, s, gloss)));
    }
    o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const e = 0.05;
  const corner = (x, z) => {
    for (const dx of [-e, e]) for (const dz of [-e, e]) if (map.isWallAt(x + dx, z + dz)) return 0.45;
    return 1;
  };
  const UP = [0, 1, 0];
  for (let tz = 0; tz < H; tz++)
    for (let tx = 0; tx < W; tx++) {
      const x0 = tx * ts;
      const z0 = tz * ts;
      const x1 = x0 + ts;
      const z1 = z0 + ts;
      if (map.isWallTile(tx, tz)) {
        const t = (x, z) => [x, height, z, x, -z, 1];
        quad(top, UP, wallUv, null, [t(x0, z1), t(x1, z1), t(x1, z0), t(x0, z0)]);
        continue;
      }
      const f = (x, z) => [x, 0, z, x, -z, corner(x, z)];
      for (let x = x0; x < x1; x += STEP)
        for (let z = z0; z < z1; z += STEP) quad(floor, UP, floorUv, lamp.gloss, [f(x, z + STEP), f(x + STEP, z + STEP), f(x + STEP, z), f(x, z)]);
      // Tường quanh ô sàn, mặt quay vào trong ô
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (!map.isWallTile(tx + dx, tz + dz)) continue;
        const [a, b] = dx ? (dx < 0 ? [[x0, z1], [x0, z0]] : [[x1, z0], [x1, z1]]) : dz < 0 ? [[x0, z0], [x1, z0]] : [[x1, z1], [x0, z1]];
        const at = (k, y) => {
          const x = a[0] + (b[0] - a[0]) * k;
          const z = a[1] + (b[1] - a[1]) * k;
          return [x, y, z, (dx || -dz) < 0 ? (dx ? -z : x) : dx ? z : -x, y, 0.4 + 0.6 * Math.min(1, y / FOOT)];
        };
        const rows = Math.round(height / STEP);
        for (let k = 0; k < ts; k += STEP)
          for (let r = 0; r < rows; r++) {
            const [k0, k1, y0, y1] = [k / ts, (k + STEP) / ts, (r * height) / rows, ((r + 1) * height) / rows];
            quad(wall, [-dx, 0, -dz], wallUv, 0, [at(k0, y0), at(k1, y0), at(k1, y1), at(k0, y1)]);
          }
      }
    }
  const group = new THREE.Group();
  const add = (o, texture, color, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    g.setIndex(o.i);
    const m = new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ map: texture, color, vertexColors: true }));
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // Sàn gạch nung hơi bóng, khe lõm: ăn đèn đi theo nhân vật
  add(floor, null, null, new THREE.MeshPhongMaterial({ map: maps.floor, color: floorTint, vertexColors: true, bumpMap: maps.floor, bumpScale: bump, specular: '#5a4838', shininess: 28 }));
  add(wall, maps.wall, wallTint);
  add(top, maps.wall, topTint);
  return group;
}
