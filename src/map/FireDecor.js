import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { buildBricks } from './BrickWalls.js';
import { buildJungle } from './Jungle.js';
import { glowPools } from './MazeDecor.js';

// Phong cách gạch và ánh lửa (themes.json): gạch, trụ đèn, phù điêu trống đồng, đèn theo nhân vật.
// Dùng chung cho mê cung và phòng mẫu. Trụ đèn và ngọn lửa đang là HÀNG TẠM, chờ model trụ biểu và lửa do Gemini làm.

const files = import.meta.glob(['../assets/phong-mau/*.jpg', '../assets/phe-tich/*'], { query: '?url', import: 'default', eager: true });
let tex = null;
// theme.images: thư mục hình trong src/assets/
export async function loadBricks(theme) {
  const load = async (path) => {
    const url = files[`../assets/${path}`];
    if (!url) return null;
    const t = await new THREE.TextureLoader().loadAsync(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const d = theme.images;
  const [floor, wall, drum, top, leaf, tree] = await Promise.all([`${d}/san.jpg`, `${d}/tuong.jpg`, 'phong-mau/trong_dong.jpg', `${d}/bui_ram.jpg`, `${d}/la.webp`, `${d}/cay_da.webp`].map(load));
  tex = { floor, wall, drum, top, leaf, tree };
}

const LAMP_Y = 2.1;
const near = (list, x, z, d) => list.some((o) => Math.hypot(o.x - x, o.z - z) < d);

// Chọn chỗ đặt trụ đèn và phù điêu cho cả mê cung, cố định theo seed.
// Ưu tiên mặt tường quay về phía camera (+x, +z); mặt khuất chỉ thêm trụ khi chỗ đó còn tối. Trả về [{ x, z, dx, dz }], dx dz là hướng ra khỏi tường.
export function placeFire(map, theme) {
  const { maze, ts } = map;
  const rng = makeRng(maze.seed + 501);
  const skip = new Set(maze.bossGate?.tiles);
  const spots = [];
  for (let tz = 0; tz < map.H; tz++)
    for (let tx = 0; tx < map.W; tx++) {
      if (map.isWallTile(tx, tz) || skip.has(tz * map.W + tx)) continue;
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const solid = (k) => map.isWallTile(tx - dx + dz * k, tz - dz + dx * k);
        const seen = dx + dz > 0;
        if (!solid(0)) continue;
        // Hai bên còn tường thì đẹp hơn sát góc
        spots.push({ x: (tx + 0.5 - dx / 2) * ts, z: (tz + 0.5 - dz / 2) * ts, dx, dz, seen, wide: solid(-1) && solid(1) });
      }
    }
  rng.shuffle(spots).sort((a, b) => b.seen - a.seen || b.wide - a.wide);
  const posts = [];
  const { gap, inset } = theme.posts;
  for (const s of spots) {
    const [x, z] = [s.x + s.dx * 0.5, s.z + s.dz * 0.5];
    const lit = posts.some((o) => Math.hypot(o.x - x, o.z - z) < gap && map.hasLineOfSight(x, z, o.x + o.dx * 0.5, o.z + o.dz * 0.5));
    if (!lit) posts.push({ ...s, x: s.x + s.dx * inset, z: s.z + s.dz * inset });
  }
  // Phù điêu nằm cạnh trụ đèn cho có ánh lửa
  const drums = [];
  for (const s of spots) if (s.seen && s.wide && !near(posts, s.x, s.z, 1.9) && near(posts, s.x, s.z, 4.1) && !near(drums, s.x, s.z, theme.drums.gap)) drums.push(s);
  return { posts, drums };
}

const instances = (geo, mat, spots, y = 0) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(({ x, z, dx, dz }, i) => {
    o.position.set(x, y, z);
    o.rotation.y = Math.atan2(dx, dz); // mặt +Z quay ra khỏi tường
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.computeBoundingSphere();
  return m;
};

export class FireDecor {
  // map: MapView; posts, drums: [{ x, z, dx, dz }]
  constructor({ map, height, theme, posts, drums }) {
    const L = (this.light = theme.light);
    this.group = new THREE.Group();
    this.lamps = posts.map((p) => ({ x: p.x + p.dx * L.out, y: LAMP_Y, z: p.z + p.dz * L.out }));
    this.group.add(buildBricks({ map, height, maps: tex, lamps: this.lamps, lamp: L, ...theme.bricks }));

    if (theme.jungle) this.group.add(buildJungle({ map, height, theme, tex, lamps: this.lamps }));

    // Phù điêu mặt trống đồng trên tường
    const bronze = new THREE.MeshLambertMaterial({ color: '#a87830', emissive: '#4a2c0c', emissiveIntensity: theme.drums.glow / 0.75 });
    const face = new THREE.MeshLambertMaterial({ map: tex.drum, color: theme.drums.color, emissive: '#e09a40', emissiveMap: tex.drum, emissiveIntensity: theme.drums.glow });
    this.group.add(instances(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 32).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [bronze, face, bronze], drums, height * 0.57));

    // Trụ đèn tạm: thân gạch, ô đèn phát sáng
    const brick = new THREE.MeshLambertMaterial({ map: tex.wall, color: '#d8ccc0', emissive: '#8a5a38', emissiveMap: tex.wall });
    const glow = new THREE.MeshBasicMaterial({ color: '#ffb048' });
    for (const [w, h, y, mat] of [[0.7, 0.3, 0.15, brick], [0.46, 1.6, 1.1, brick], [0.36, 0.36, 2.08, glow], [0.62, 0.14, 2.33, brick]]) {
      const m = instances(new THREE.BoxGeometry(w, h, w), mat, posts, y);
      m.castShadow = mat === brick;
      this.group.add(m);
    }
    // Một đèn thật duy nhất: đi theo nhân vật, ngả về phía ngọn lửa gần nhất, cho người và quái ăn ánh lửa
    this.near = new THREE.PointLight(L.heroColor || L.color, 0, 9, 1.4);
    this.pools = glowPools(this.lamps.map((l) => [l.x, l.z, 4.5, L.pool]));
    this.group.add(this.near, this.pools);
    this.want = new THREE.Vector3();
    this.time = 0;
  }

  update(dt, p) {
    const L = this.light;
    this.time += dt;
    const flick = 1 + L.flicker * (Math.sin(this.time * 9) * 0.6 + Math.sin(this.time * 23) * 0.4);
    let best = Infinity;
    let l = null;
    for (const o of this.lamps) {
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < best) [best, l] = [d, o];
    }
    const k = Math.min(1.6, best) / Math.max(0.01, best);
    this.want.set(p.x + (l.x - p.x) * k, 2.6, p.z + (l.z - p.z) * k);
    // Vừa đổi chỗ (vào map, chơi lại) thì nhảy tới luôn
    if (this.near.position.distanceTo(this.want) > 8) this.near.position.copy(this.want);
    else this.near.position.lerp(this.want, 1 - Math.exp(-dt * 6));
    this.near.intensity = L.hero * flick;
    this.pools.material.opacity = flick * 0.85;
  }
}
