import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { NearVfx } from '../vfx/NearVfx.js';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { buildBricks } from './BrickWalls.js';
import { buildJungle } from './Jungle.js';
import { glowPools } from './MazeDecor.js';
import { hasRoomModel, loadRoomModels, loadRoots, makeRoots, placeRoomModel } from './RoomModels.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Phong cách gạch và ánh lửa (themes.json): gạch, trụ biểu, phù điêu trống đồng, rễ đa, đèn theo nhân vật.
// Dùng chung cho mê cung và phòng mẫu. Ngọn lửa là hiệu ứng lua_den của Gemini.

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
  const models = Promise.all([loadRoomModels(), theme.roots && loadRoots()]);
  const [floor, wildFloor, wall, drum, top, leaf, tree, drumSink, rootTrunk, sealObelisk, rotLog] = await Promise.all(
    [
      `${d}/san.jpg`,
      `${d}/dat_rung.jpg`,
      `${d}/tuong.jpg`,
      'phong-mau/trong_dong.jpg',
      `${d}/bui_ram.jpg`,
      `${d}/la.webp`,
      `${d}/cay_da.webp`,
      hasRoomModel('1_trong_dong_co_chim_dat') ? '' : `${d}/trong_dong_chim.webp`,
      hasRoomModel('3_goc_da_co_thu_re_banh') ? '' : `${d}/goc_da_co_thu.webp`,
      hasRoomModel('4_bia_da_tran_yem_gay') ? '' : `${d}/bia_tran_yem.webp`,
      hasRoomModel('5_than_cay_muc_da_reu') ? '' : `${d}/than_cay_muc.webp`,
    ].map((p) => (p ? load(p) : Promise.resolve(null))),
  );
  await models;
  tex = { floor, wildFloor, wall, drum, top, leaf, tree, drumSink, rootTrunk, sealObelisk, rotLog };
}

export function getLoadedDecorTextures() {
  return tex;
}

const LAMP_Y = 2.1;
// Ô đèn của trụ biểu: y là đáy, radius là nửa bề rộng, range là chiều cao
const BOX = { y: 1.9, radius: 0.11, range: 0.24 };
const FLAME_RANGE = [16, 18]; // chỉ đốt ngọn gần nhân vật (m), xa hơn là ngoài màn hình
const near = (list, x, z, d) => list.some((o) => Math.hypot(o.x - x, o.z - z) < d);

// Chọn chỗ đặt trụ đèn, phù điêu và rễ đa cho cả mê cung, cố định theo seed.
// Ưu tiên mặt tường quay về phía camera (+x, +z); mặt khuất chỉ thêm trụ khi chỗ đó còn tối. Trả về [{ x, z, dx, dz }], dx dz là hướng ra khỏi tường.
export function placeFire(map, theme) {
  const { maze, ts } = map;
  const hasPrimeval = !!maze.wallKind;
  const rng = makeRng(maze.seed + 501);
  const skip = new Set(maze.bossGate?.tiles);
  const spots = [];
  for (let tz = 0; tz < map.H; tz++)
    for (let tx = 0; tx < map.W; tx++) {
      if (map.isWallTile(tx, tz) || skip.has(tz * map.W + tx)) continue;
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const wtx = tx - dx;
        const wtz = tz - dz;
        const solid = (k) => map.isWallTile(wtx + dz * k, wtz + dx * k);
        if (!solid(0)) continue;
        const wk = hasPrimeval ? maze.wallKind[wtz * map.W + wtx] : 1;
        // Không gắn trụ gạch lên vực sương đen quanh Huyệt Boss
        if (wk === WALL_KIND_ABYSS) continue;
        // Ở góc camera chéo 45° (+X, +Z nhìn về -X, -Z), mặt tường quay ra (+X) hoặc (+Z) là mặt chính diện
        const seen = dx > 0 || dz > 0;
        const open = [-1, 1].every((k) => !map.isWallTile(tx + dz * k, tz + dx * k));
        spots.push({
          x: (tx + 0.5 - dx / 2) * ts,
          z: (tz + 0.5 - dz / 2) * ts,
          dx,
          dz,
          seen,
          wide: solid(-1) && solid(1),
          open,
          wk,
        });
      }
    }
  rng.shuffle(spots).sort((a, b) => b.seen - a.seen || b.wide - a.wide);
  const posts = [];
  const { gap, inset } = theme.posts;
  for (const s of spots) {
    // Dọc cả lối mòn đất đá rừng già (WALL_KIND_JUNGLE) vẫn giữ các cột đèn trụ biểu cổ rêu phong cách đều ~12m để soi sáng đủ đường đi
    const effGap = s.wk === WALL_KIND_JUNGLE ? gap * 1.16 : gap;
    if (s.wk === WALL_KIND_JUNGLE && !rng.chance(0.82)) continue;
    const [x, z] = [s.x + s.dx * 0.5, s.z + s.dz * 0.5];
    const lit = posts.some((o) => Math.hypot(o.x - x, o.z - z) < effGap && map.hasLineOfSight(x, z, o.x + o.dx * 0.5, o.z + o.dz * 0.5));
    if (!lit) posts.push({ ...s, x: s.x + s.dx * inset, z: s.z + s.dz * inset });
  }
  // Phù điêu mặt trống đồng chỉ đặt trên tường thành gạch cao (WALL_KIND_HIGH), không treo lơ lửng trên tường sập hay rừng cây
  const drums = [];
  for (const s of spots) {
    if (s.wk === 1 && s.seen && s.wide && !near(posts, s.x, s.z, 1.9) && near(posts, s.x, s.z, 4.5) && !near(drums, s.x, s.z, theme.drums.gap)) {
      drums.push(s);
    }
  }
  // Rễ đa bò tràn qua cả tường gạch cao/thấp LẪN bờ đất rừng già (tạo mạng rễ cổ thụ chằng chịt trên mặt đất!)
  const roots = [];
  if (theme.roots) {
    for (const s of spots) {
      if (s.seen && s.wide && s.open && !near(posts, s.x, s.z, 2.0) && !near(drums, s.x, s.z, 2.0) && !near(roots, s.x, s.z, theme.roots.gap * 0.72)) {
        roots.push(s);
      }
    }
  }
  return { posts, drums, roots };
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
  // map: MapView; posts, drums, roots: [{ x, z, dx, dz }]
  constructor({ map, height, theme, posts, drums, roots = [] }) {
    const L = (this.light = theme.light);
    this.group = new THREE.Group();
    this.lamps = posts.map((p) => ({ x: p.x + p.dx * L.out, y: LAMP_Y, z: p.z + p.dz * L.out }));
    this.group.add(buildBricks({ map, height, maps: tex, lamps: this.lamps, lamp: L, ...theme.bricks }));

    if (theme.jungle) this.group.add(buildJungle({ map, height, theme, tex, lamps: this.lamps }));

    // Phù điêu mặt trống đồng trên tường
    const bronze = new THREE.MeshLambertMaterial({ color: '#a87830', emissive: '#4a2c0c', emissiveIntensity: theme.drums.glow / 0.75 });
    const face = new THREE.MeshLambertMaterial({ map: tex.drum, color: theme.drums.color, emissive: '#e09a40', emissiveMap: tex.drum, emissiveIntensity: theme.drums.glow });
    this.group.add(instances(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 32).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [bronze, face, bronze], drums, height * 0.57));

    // Mỗi trụ một khối riêng (chung hình và màu), tự làm mờ xuyên thấu nếu chắn giữa camera 15.1m và nhân vật
    const { geometry, material: rawPostMat } = placeRoomModel('tru_bieu', [], theme.posts);
    const material = patchWallOcclusion(rawPostMat);
    for (const { x, z, dx, dz } of posts) {
      const m = new THREE.Mesh(geometry, material);
      m.name = 'tru_bieu';
      m.position.set(x, 0, z);
      m.rotation.y = Math.atan2(dx, dz);
      // Ánh sáng trụ đèn đã nướng sẵn vào màu đỉnh sàn/tường (BrickWalls.js), tắt castShadow lẻ từng trụ để giữ cứng 60 FPS!
      m.castShadow = false;
      this.group.add(m);
    }
    if (roots.length) this.group.add(makeRoots(roots, { height, ...theme.roots }));
    this.posts = posts;
    this.flames = null;
    // Một đèn thật duy nhất: đi theo nhân vật, ngả về phía ngọn lửa gần nhất, cho người, quái và mặt đất đá quanh cột đèn ăn ánh lửa ấm rõ nét
    this.near = new THREE.PointLight(L.heroColor || L.color, 0, L.heroDistance || 14.5, 1.32);
    this.pools = glowPools(this.lamps.map((l) => [l.x, l.z, 6.6, L.pool]));
    this.group.add(this.near, this.pools);
    this.want = new THREE.Vector3();
    this.time = 0;
  }

  // game: cần player, vfx, fog
  update(dt, game) {
    const p = game.player.pos;
    this.burn(game);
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

  burn(game) {
    this.flames ||= this.posts.map(({ x, z }) => new NearVfx(game, 'lua_den', { element: 'hoa', origin: new THREE.Vector3(x, BOX.y, z), radius: BOX.radius, range: BOX.range }, FLAME_RANGE));
    // Đổi mức đồ họa thì đốt lại cho đúng số lớp
    const same = this.quality === game.vfx.quality;
    this.quality = game.vfx.quality;
    for (const f of this.flames) f.update(same);
  }
}
