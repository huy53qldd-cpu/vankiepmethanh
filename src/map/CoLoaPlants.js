import * as THREE from 'three';
import { camera } from '../data/render.json';
import { makeRng } from '../core/rng.js';
import { WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';

// Cây cối Thành Cổ Loa: lau mọc mép hào, lũy tre trên sườn thành, vài gốc đa lớn.
// Ảnh co_loa_cay.webp (cắt bằng tools/anh_co_loa.py) là lưới 3 x 2 ô vuông, mỗi ô một cây.
const KINDS = {
  tre_day: { cell: [0, 0], size: [4.2, 5.4] },
  tre_thua: { cell: [1, 0], size: [3.8, 5] },
  da: { cell: [2, 0], size: [8, 9.5] },
  lau_xanh: { cell: [0, 1], size: [1.6, 2.3] },
  lau_vang: { cell: [1, 1], size: [1.5, 2.2] },
};
const TILT = 0.42; // ngả tấm hình về phía camera

function card([cx, cy], yaw) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateX(-TILT).rotateY(yaw);
  const { uv, normal } = g.attributes;
  for (let i = 0; i < 4; i++) {
    uv.setXY(i, (uv.getX(i) + cx) / 3, (uv.getY(i) + 1 - cy) / 2);
    normal.setXYZ(i, 0, 1, 0);
  }
  return g;
}

export function buildCoLoaPlants(map, tex) {
  const { W, H, ts, maze } = map;
  const yaw = THREE.MathUtils.degToRad(camera.yaw);
  const [bx, bz] = [-Math.sin(yaw), -Math.cos(yaw)]; // hướng nhìn ra xa của camera
  const rng = makeRng(maze.seed + 141);
  const lists = Object.fromEntries(Object.keys(KINDS).map((k) => [k, []]));
  const kindAt = (tx, tz) => (tx < 0 || tz < 0 || tx >= W || tz >= H || !map.isWallTile(tx, tz) ? -1 : maze.wallKind[tz * W + tx]);
  const gates = maze.citadel.gates;
  const buildings = Object.values(maze.citadel.buildings);

  // Cây cao h che mất khoảng đất phía sau nó: chỉ trồng khi khoảng đó không phải lối đi
  const hidesPath = (x, z, h) => {
    for (let d = 0; d <= h * 0.75 + 0.6; d += 1) if (!map.isWallAt(x + bx * d, z + bz * d)) return true;
    return false;
  };
  const put = (kind, x, z) => {
    const [a, b] = KINDS[kind].size;
    const s = rng.range(a, b);
    if (hidesPath(x, z, s) || gates.some((g) => Math.hypot(g.x - x, g.z - z) < 7) || buildings.some((b) => Math.hypot(b.x - x, b.z - z) < 9)) return false;
    lists[kind].push([x, map.heightAt(x, z) - 0.06 * s, z, s]);
    return true;
  };

  for (let tz = 1; tz < H - 1; tz++) {
    for (let tx = 1; tx < W - 1; tx++) {
      const k = kindAt(tx, tz);
      if (k < 0) continue;
      const x = (tx + rng.next()) * ts;
      const z = (tz + rng.next()) * ts;
      const y = map.heightAt(x, z);
      const nearWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => kindAt(tx + i, tz + j) === WALL_KIND_ABYSS);
      if ((k === WALL_KIND_ABYSS || nearWater) && y > -0.35 && y < 0.5) {
        if (rng.chance(0.55)) put(rng.chance(0.6) ? 'lau_xanh' : 'lau_vang', x, z);
      } else if (k !== WALL_KIND_ABYSS && y > 0.6 && y < 3) {
        if (rng.chance(0.035) && !lists.da.some(([a, , b]) => Math.hypot(a - x, b - z) < 34)) put('da', x, z);
        else if (rng.chance(0.2)) put(rng.chance(0.55) ? 'tre_day' : 'tre_thua', x, z);
      }
    }
  }

  const group = new THREE.Group();
  group.name = 'co_loa_cay';
  const mat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex, color: '#ffedb4', alphaTest: 0.35, alphaToCoverage: true }));
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  for (const [kind, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const m = new THREE.InstancedMesh(card(KINDS[kind].cell, yaw), mat, list.length);
    list.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z);
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setScalar(rng.range(0.78, 1)));
    });
    m.name = `co_loa_${kind}`;
    group.add(splitInstances(m, 48));
  }
  return group;
}
