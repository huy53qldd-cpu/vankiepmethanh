import * as THREE from 'three';
import { camera } from '../data/render.json';
import { makeRng } from '../core/rng.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Cây cối của map phế tích (themes.json: jungle). Mỗi cây là một tấm hình đứng quay sẵn về phía camera,
// vì camera không bao giờ xoay. Chỉ để nhìn, không va chạm.

const CELL = { duong_xi: 0, chuoi: 1, ray: 2, day_leo: 3 }; // ô trong la.webp
const YAW = THREE.MathUtils.degToRad(camera.yaw);
const o = new THREE.Object3D();

function card(tilt, yaw, cell) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateX(-tilt).rotateY(yaw);
  if (cell !== undefined) {
    const uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) + cell) / 4);
  }
  // Pháp tuyến hướng lên để cả cây sáng đều như thảm lá
  const n = g.attributes.normal;
  for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

// tex: { leaf, tree }; lamps: [{ x, y, z }]
export function buildJungle({ map, height, theme, tex, lamps }) {
  const { W, H, ts, maze } = map;
  const J = theme.jungle;
  const rng = makeRng(maze.seed + 777);
  const group = new THREE.Group();
  const lists = { duong_xi: [], chuoi: [], ray: [], day_leo: [], cay_da: [] };
  // [x, y, z, cỡ, quay]
  const put = (kind, x, y, z, turn = 0, k = 1) => lists[kind].push([x, y, z, rng.range(...J.size[kind]) * k, turn]);
  const spread = () => (rng.next() - 0.5) * ts * 0.75;
  const some = () => rng.pick(J.mix);

  for (let tz = 0; tz < H; tz++)
    for (let tx = 0; tx < W; tx++) {
      const x = (tx + 0.5) * ts;
      const z = (tz + 0.5) * ts;
      if (map.isWallTile(tx, tz)) {
        // Đầu tường: bụi rậm. Cây cao đứng giữa tường nên không che lối đi phía sau
        if (rng.chance(J.tall)) put(rng.pick(['chuoi', 'ray']), x, height, z);
        for (let i = 0; i < J.perTile; i++) put('duong_xi', x + spread(), height, z + spread());
        continue;
      }
      // Mặt tường quay về camera: dây leo rủ và cây sát chân tường
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        if (!map.isWallTile(tx - dx, tz - dz)) continue;
        const along = spread();
        const at = (out) => [x - (dx * ts) / 2 + dx * out + dz * along, z - (dz * ts) / 2 + dz * out + dx * along];
        if (rng.chance(J.vine)) {
          const [vx, vz] = at(0.07);
          put('day_leo', vx, height, vz, dx ? Math.PI / 2 : 0);
        } else if (rng.chance(J.foot)) {
          const [fx, fz] = at(0.22);
          put(rng.pick(['duong_xi', 'duong_xi', 'ray']), fx, 0, fz, 0, J.footScale);
        }
      }
    }

  // Rừng bao quanh map
  const R = J.ring;
  // Cây đa phía xa camera đứng sát map; phía gần phải lùi ra nearGap mét để tán không che map.
  // Trong mê cung không trồng cây đa vì tán sẽ che lối đi phía sau
  const roomy = (x, z) => (x < 0 || z < 0 ? x < W * ts && z < H * ts : Math.max(x - W * ts, z - H * ts) > J.nearGap);
  for (let x = -R; x < W * ts + R; x += J.ringStep)
    for (let z = -R; z < H * ts + R; z += J.ringStep) {
      const px = x + rng.next() * J.ringStep;
      const pz = z + rng.next() * J.ringStep;
      if (px > -0.5 && pz > -0.5 && px < W * ts + 0.5 && pz < H * ts + 0.5) continue;
      if (roomy(px, pz) && rng.chance(J.tree)) put('cay_da', px, height - 0.2, pz);
      else put(some(), px, height, pz);
    }

  const leaf = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.leaf, alphaTest: 0.35, alphaToCoverage: true }));
  const tree = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.tree, alphaTest: 0.35, alphaToCoverage: true }));
  const warm = new THREE.Color(theme.light.color);
  const tint = new THREE.Color(J.tint);
  const c = new THREE.Color();
  for (const [kind, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const vine = kind === 'day_leo';
    const geo = kind === 'cay_da' ? card(0.35, YAW) : vine ? card(0, 0, CELL.day_leo).translate(0, -0.88, 0) : card(0.6, YAW, CELL[kind]);
    const m = new THREE.InstancedMesh(geo, kind === 'cay_da' ? tree : leaf, list.length);
    list.forEach(([x, y, z, s, turn], i) => {
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      // Lá gần đèn ăn ánh lửa
      let fire = 0;
      for (const l of lamps) fire += Math.max(0, 1 - Math.hypot(l.x - x, l.y - y, l.z - z) / J.fireRange) ** 2;
      c.copy(tint).multiplyScalar(rng.range(0.7, 1.15) * J.bright);
      for (const k of ['r', 'g', 'b']) c[k] *= 1 + Math.min(1.5, fire) * warm[k] * J.fire;
      m.setColorAt(i, c);
    });
    m.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
