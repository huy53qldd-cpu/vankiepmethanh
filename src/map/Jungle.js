import * as THREE from 'three';
import { camera } from '../data/render.json';
import { makeRng } from '../core/rng.js';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Hệ thực vật nhiều tầng rừng nguyên sinh & phế tích (themes.json: jungle):
// - Xoay theo góc camera chéo 45° (camera.yaw) và tích hợp Bayer Dither làm mờ xuyên thấu tự động khi che nhân vật.
// - Tùy biến độ cao và mật độ theo từng loại địa hình (Tường cao, Tường sập thấp, Bờ rừng già rễ đa, Vực sương Huyệt Boss)
//   để tạo chiều sâu 5 lớp hoang dã u ám mà vẫn giữ 60 FPS với vài InstancedMesh duy nhất!

const CELL = { duong_xi: 0, chuoi: 1, ray: 2, day_leo: 3 };
const o = new THREE.Object3D();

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
  const yawRad = THREE.MathUtils.degToRad(camera.yaw);
  const rng = makeRng(maze.seed + 777);
  const group = new THREE.Group();
  const lists = { duong_xi: [], chuoi: [], ray: [], day_leo: [], cay_da: [] };
  const put = (kind, x, y, z, turn = 0, k = 1) => lists[kind].push([x, y, z, rng.range(...J.size[kind]) * k, turn]);
  const spread = () => (rng.next() - 0.5) * ts * 0.82;
  const some = () => rng.pick(J.mix);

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
        // Vực sương tử khí quanh Huyệt Boss để trống thoáng để thấy trọn Tế đàn 46m & Cự Thần 5.45m giữa vực sâu
        if (wk === WALL_KIND_ABYSS) continue;

        const baseH = map.wallHeightAt ? map.wallHeightAt(x, z, wk) : height;

        if (wk === WALL_KIND_JUNGLE) {
          const fd = floorDist(tx, tz);
          // Bờ rừng già nhiều lớp: sát mép đường mòn là dương xỉ & lá ráy thấp; lùi sâu 2-3 ô là chuối rừng, bụi rậm & đại thụ cổ!
          const count = fd === 1 ? 3 : fd === 2 ? 3 : 1;
          for (let i = 0; i < count; i++) {
            const px = x + spread();
            const pz = z + spread();
            const py = map.wallHeightAt ? Math.max(0.05, map.wallHeightAt(px, pz, wk) - 0.12) : 0.35;
            put(fd === 1 ? rng.pick(['duong_xi', 'ray']) : some(), px, py, pz, 0, fd === 1 ? 0.95 : 1.2);
          }
          if (fd >= 2 && rng.chance(fd === 2 ? 0.24 : 0.14)) {
            put('cay_da', x + spread() * 0.5, Math.max(0.15, baseH - 0.15), z + spread() * 0.5, 0, rng.range(1.05, 1.48));
          }
          continue;
        }

        if (wk === WALL_KIND_LOW) {
          // Tường thành sập thấp: chỉ phủ dương xỉ & bụi lá thấp để không che tầm nhìn xuyên qua tường sập!
          for (let i = 0; i < 2; i++) {
            const px = x + spread();
            const pz = z + spread();
            const py = map.wallHeightAt ? map.wallHeightAt(px, pz, wk) - 0.05 : baseH;
            put('duong_xi', px, py, pz, 0, 0.85);
          }
          continue;
        }

        // Tường thành cổ cao (WALL_KIND_HIGH)
        if (rng.chance(J.tall)) put(rng.pick(['chuoi', 'ray']), x, baseH - 0.06, z);
        for (let i = 0; i < J.perTile; i++) {
          const px = x + spread();
          const pz = z + spread();
          const py = map.wallHeightAt ? map.wallHeightAt(px, pz, wk) - 0.04 : baseH;
          put('duong_xi', px, py, pz);
        }
        continue;
      }

      // Cạnh lối đi sát chân tường / bờ rừng: dây leo rủ trên tường gạch và khóm dương xỉ / lá ráy chen khe đá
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
          const vh = map.wallHeightAt ? map.wallHeightAt(vx, vz, wk) : height;
          put('day_leo', vx, vh, vz, dx ? Math.PI / 2 : 0);
        } else if (rng.chance(facingCam ? J.foot : J.foot * 0.55)) {
          const [fx, fz] = at(0.32);
          put(rng.pick(['duong_xi', 'duong_xi', 'ray']), fx, 0, fz, 0, J.footScale * (wk === WALL_KIND_JUNGLE ? 1.3 : 1.05));
        }
      }
      // Trong các trảng rừng / sân phế tích rộng: mọc thêm bụi dương xỉ & cỏ dại thấp từ khe gạch nứt để mặt sàn có nhiều lớp tự nhiên
      if (hasPrimeval && !nearAnyWall) {
        const wv = maze.floorWild ? maze.floorWild[tz * W + tx] / 255 : 0;
        if (rng.chance(0.045 + wv * 0.09)) {
          put('duong_xi', x + spread(), 0, z + spread(), 0, rng.range(0.52, 0.85));
        }
      }
    }
  }

  // Vành đai đại ngàn cổ thụ bao bọc bốn phía bản đồ
  const R = hasPrimeval ? 26 : J.ring;
  const step = hasPrimeval ? 3.2 : J.ringStep;
  const baseOuterY = hasPrimeval ? 0.45 : height;
  for (let x = -R; x < W * ts + R; x += step) {
    for (let z = -R; z < H * ts + R; z += step) {
      const px = x + rng.next() * step;
      const pz = z + rng.next() * step;
      if (px > -0.5 && pz > -0.5 && px < W * ts + 0.5 && pz < H * ts + 0.5) continue;
      if (rng.chance(hasPrimeval ? 0.34 : J.tree)) put('cay_da', px, baseOuterY - 0.1, pz, 0, hasPrimeval ? 1.35 : 1);
      else put(some(), px, baseOuterY, pz, 0, hasPrimeval ? 1.25 : 1);
    }
  }

  const leaf = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.leaf, alphaTest: 0.35, alphaToCoverage: true }));
  const tree = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex.tree, alphaTest: 0.35, alphaToCoverage: true }));
  const warm = new THREE.Color(theme.light.color);
  const tint = new THREE.Color(hasPrimeval ? '#b8ccb4' : J.tint);
  const c = new THREE.Color();
  const brightMul = hasPrimeval ? 0.92 : J.bright;

  for (const [kind, list] of Object.entries(lists)) {
    if (!list.length) continue;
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
      c.copy(tint).multiplyScalar(rng.range(0.52, 1.05) * brightMul);
      for (const k of ['r', 'g', 'b']) c[k] *= 1 + Math.min(1.6, fire) * warm[k] * J.fire;
      m.setColorAt(i, c);
    });
    m.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
