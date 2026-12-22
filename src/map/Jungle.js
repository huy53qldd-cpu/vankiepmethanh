import * as THREE from 'three';
import { camera } from '../data/render.json';
import { makeRng } from '../core/rng.js';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Hệ thực vật nhiều tầng rừng nguyên sinh, vách núi đá vôi & lớp vỏ rừng trên nóc địa đạo Củ Chi:
// - Mọi khóm dương xỉ, ráy, chuối rừng, đại thụ và dây leo đều bám chuẩn cao độ 3D (map.heightAt / map.wallHeightAt).
// - Xoay theo góc camera chéo 45° và tích hợp Bayer Dither xuyên thấu tự động ở 60 FPS.

const CELL = { duong_xi: 0, chuoi: 1, ray: 2, day_leo: 3 };
const o = new THREE.Object3D();

// Mức đồ họa Thấp vẽ bớt cây cỏ: cây được xếp xen kẽ sẵn nên cắt bớt phần cuối danh sách là thưa đều khắp map
let phanCay = 1;
let khomCay = [];
export function datPhanCay(k) {
  phanCay = k;
  for (const m of khomCay) m.count = Math.ceil(m.userData.du * k);
}

function card(tilt, yaw, cell) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateX(-tilt).rotateY(yaw);
  if (cell !== undefined) {
    const uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) + cell) / 4);
  }
  const n = g.attributes.normal;
  for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

export function buildJungle({ map, height, theme, tex, lamps }) {
  const { W, H, ts, maze } = map;
  const hasPrimeval = !!maze.wallKind;
  const J = theme.jungle;
  const mode = J?.mode || 'rainforest';
  const group = new THREE.Group();
  khomCay = [];
  if (!J || mode === 'none') return group;
  const isCutaway = mode === 'cutaway_crust';
  const isKarst = mode === 'karst';
  const yawRad = THREE.MathUtils.degToRad(camera.yaw);
  const rng = makeRng(maze.seed + 777);
  const lists = { duong_xi: [], chuoi: [], ray: [], day_leo: [], cay_da: [] };
  const mixPool = isKarst ? ['duong_xi', 'duong_xi', 'ray'] : J.mix;
  const put = (kind, x, y, z, turn = 0, k = 1) => lists[kind].push([x, y, z, rng.range(...J.size[kind]) * k, turn]);
  const spread = () => (rng.next() - 0.5) * ts * 0.82;
  const some = () => rng.pick(mixPool);
  const groundY = (x, z) => (map.heightAt ? map.heightAt(x, z) : 0);

  const floorDist = (tx, tz) => {
    for (let r = 1; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
          if (!map.isWallTile(tx + dx, tz + dz)) return r;
        }
      }
    }
    return 4;
  };

  for (let tz = 0; tz < H; tz++) {
    for (let tx = 0; tx < W; tx++) {
      const x = (tx + 0.5) * ts;
      const z = (tz + 0.5) * ts;
      if (map.isWallTile(tx, tz)) {
        const wk = hasPrimeval ? maze.wallKind[tz * W + tx] : 1;
        if (wk === WALL_KIND_ABYSS) continue;

        const baseH = map.wallHeightAt ? map.wallHeightAt(x, z, wk) : groundY(x, z) + height;

        if (wk === WALL_KIND_JUNGLE) {
          const fd = floorDist(tx, tz);
          const count = fd === 1 ? 3 : fd === 2 ? 3 : 1;
          for (let i = 0; i < count; i++) {
            const px = x + spread();
            const pz = z + spread();
            const py = map.wallHeightAt ? map.wallHeightAt(px, pz, wk) - 0.12 : groundY(px, pz) + 0.35;
            put(fd === 1 ? rng.pick(['duong_xi', 'ray']) : some(), px, py, pz, 0, fd === 1 ? 0.95 : 1.2);
          }
          if (fd >= 2 && rng.chance(fd === 2 ? 0.24 : 0.14)) {
            const px = x + spread() * 0.5;
            const pz = z + spread() * 0.5;
            const py = (map.wallHeightAt ? map.wallHeightAt(px, pz, wk) : baseH) - 0.15;
            put('cay_da', px, py, pz, 0, rng.range(1.05, 1.48));
          }
          continue;
        }

        if (wk === WALL_KIND_LOW) {
          for (let i = 0; i < 2; i++) {
            const px = x + spread();
            const pz = z + spread();
            const py = map.wallHeightAt ? map.wallHeightAt(px, pz, wk) - 0.05 : baseH;
            put('duong_xi', px, py, pz, 0, 0.85);
          }
          continue;
        }

        if (isCutaway) {
          const fd = floorDist(tx, tz);
          if (fd <= 2 && rng.chance(0.55)) {
            const px = x + spread();
            const pz = z + spread();
            const py = (map.wallHeightAt ? map.wallHeightAt(px, pz, wk) : baseH) - 0.04;
            put(rng.pick(['duong_xi', 'ray']), px, py, pz, 0, 0.88);
          }
          if (fd >= 2 && rng.chance(0.14)) {
            const px = x + spread() * 0.4;
            const pz = z + spread() * 0.4;
            const py = (map.wallHeightAt ? map.wallHeightAt(px, pz, wk) : baseH) - 0.08;
            put('cay_da', px, py, pz, 0, rng.range(0.95, 1.3));
          }
          continue;
        }
        if (rng.chance(J.tall)) put(rng.pick(isKarst ? ['duong_xi', 'ray'] : ['chuoi', 'ray']), x, baseH - 0.06, z);
        for (let i = 0; i < (isKarst ? 2 : J.perTile); i++) {
          const px = x + spread();
          const pz = z + spread();
          const py = map.wallHeightAt ? map.wallHeightAt(px, pz, wk) - 0.04 : baseH;
          put('duong_xi', px, py, pz);
        }
        continue;
      }

      if (isCutaway) continue;
      if (maze.bridgeZone && Math.hypot(x - maze.bridgeZone.cx, z - maze.bridgeZone.cz) < maze.bridgeZone.span * 0.68) continue;
      if (maze.fortressGate && Math.hypot(x - maze.fortressGate.cx, z - maze.fortressGate.cz) < 9.5) continue;

      let nearAnyWall = false;
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const wtx = tx - dx;
        const wtz = tz - dz;
        if (!map.isWallTile(wtx, wtz)) continue;
        nearAnyWall = true;
        const wk = hasPrimeval ? maze.wallKind[wtz * W + wtx] : 1;
        if (wk === WALL_KIND_ABYSS) continue;
        const facingCam = dx > 0 || dz > 0;
        const along = spread();
        const at = (out) => [x - (dx * ts) / 2 + dx * out + dz * along, z - (dz * ts) / 2 + dz * out + dx * along];

        if (wk === 1 && facingCam && rng.chance(J.vine)) {
          const [vx, vz] = at(0.08);
          const vh = map.wallHeightAt ? map.wallHeightAt(vx, vz, wk) : groundY(vx, vz) + height;
          put('day_leo', vx, vh, vz, dx ? Math.PI / 2 : 0);
        } else if (rng.chance(facingCam ? J.foot : J.foot * 0.55)) {
          const [fx, fz] = at(0.32);
          put(rng.pick(['duong_xi', 'duong_xi', 'ray']), fx, groundY(fx, fz), fz, 0, J.footScale * (wk === WALL_KIND_JUNGLE ? 1.3 : 1.05));
        }
      }
      if (hasPrimeval && !nearAnyWall && !isKarst) {
        const wv = maze.floorWild ? maze.floorWild[tz * W + tx] / 255 : 0;
        if (rng.chance(0.045 + wv * 0.08)) {
          const fx = x + spread();
          const fz = z + spread();
          put('duong_xi', fx, groundY(fx, fz), fz, 0, rng.range(0.52, 0.85));
        }
      }
    }
  }

  const R = hasPrimeval ? 26 : J.ring;
  const step = hasPrimeval ? 3.2 : J.ringStep;
  for (let x = -R; x < W * ts + R; x += step) {
    for (let z = -R; z < H * ts + R; z += step) {
      const px = x + rng.next() * step;
      const pz = z + rng.next() * step;
      if (px > -0.5 && pz > -0.5 && px < W * ts + 0.5 && pz < H * ts + 0.5) continue;
      const cx = Math.max(4, Math.min(W * ts - 4, px));
      const cz = Math.max(4, Math.min(H * ts - 4, pz));
      const outerY = isCutaway ? (map.cutawayCrustY ?? 0.55) : groundY(cx, cz) + (hasPrimeval ? 0.45 : height);
      if (rng.chance(hasPrimeval ? (isKarst ? 0.22 : 0.34) : J.tree)) put('cay_da', px, outerY - 0.1, pz, 0, hasPrimeval ? 1.35 : 1);
      else put(some(), px, outerY, pz, 0, hasPrimeval ? 1.25 : 1);
    }
  }

  const leaf = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.leaf, alphaTest: 0.35, alphaToCoverage: true }));
  const tree = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.tree, alphaTest: 0.35, alphaToCoverage: true }));
  const warm = new THREE.Color(theme.light.color);
  const tier = theme.moodTier || (theme.daylight ? 'bright' : 'legacy');
  const hasCustomJungle = tier !== 'legacy' && J.daylightTint;
  const tint = new THREE.Color(
    hasCustomJungle ? J.daylightTint : J.mode ? J.tint || '#b8ccb4' : hasPrimeval ? '#b8ccb4' : J.tint,
  );
  const c = new THREE.Color();
  const brightMul =
    tier !== 'legacy' && J.daylightBright ? J.daylightBright : J.mode ? J.bright ?? 0.92 : hasPrimeval ? 0.92 : J.bright;
  const minVar = tier === 'bright' ? 0.76 : tier === 'twilight' ? 0.66 : tier === 'dark_fantasy' ? 0.58 : 0.52;

  for (const [kind, thuTu] of Object.entries(lists)) {
    if (!thuTu.length) continue;
    const list = [0, 2, 4, 1, 3].flatMap((k) => thuTu.filter((_, i) => i % 5 === k));
    const vine = kind === 'day_leo';
    const geo =
      kind === 'cay_da'
        ? card(0.38, yawRad)
        : vine
          ? card(0, 0, CELL.day_leo).translate(0, -0.88, 0)
          : card(0.56, yawRad, CELL[kind]);
    const m = new THREE.InstancedMesh(geo, kind === 'cay_da' ? tree : leaf, list.length);
    list.forEach(([x, y, z, s, turn], i) => {
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      let fire = 0;
      for (const l of lamps) fire += Math.max(0, 1 - Math.hypot(l.x - x, l.y - y, l.z - z) / (J.fireRange * 1.35)) ** 2;
      c.copy(tint).multiplyScalar(rng.range(minVar, 1.05) * brightMul);
      for (const k of ['r', 'g', 'b']) c[k] *= 1 + Math.min(1.6, fire) * warm[k] * J.fire;
      m.setColorAt(i, c);
    });
    m.computeBoundingSphere();
    m.userData.du = list.length;
    m.count = Math.ceil(list.length * phanCay);
    khomCay.push(m);
    group.add(m);
  }
  return group;
}
