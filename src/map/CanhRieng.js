import * as THREE from 'three';
import { camera } from '../data/render.json';
import { makeRng } from '../core/rng.js';
import { WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';

// Cảnh riêng từng map: mỗi map một tờ tranh 6 món (canh-2d/canh_XX.webp, Gemini vẽ, cắt bằng tools/anh_canh_rieng.py),
// rải theo công thức canhVat trong khong_khi.json. Món cao dựng dáng chân trời, món thấp phủ mép đường.
const NGA = 0.42; // ngả tấm hình về phía camera
const MUC_NUOC = -0.42;
const uGio = { value: 0 };
let khoi = [];
let phan = 1;

// Mức đồ họa Thấp: vẽ thưa bớt món nhỏ
export function datPhanCanh(k) {
  phan = k;
  for (const m of khoi) m.count = Math.ceil(m.userData.du * k);
}

function the(o, yaw) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, 0.5, 0).rotateX(-NGA).rotateY(yaw);
  const { uv, normal } = g.attributes;
  const [cx, cy] = [o % 3, Math.floor(o / 3)];
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + cx) / 3, (uv.getY(i) + 1 - cy) / 2);
    normal.setXYZ(i, 0, 1, 0);
  }
  return g;
}

// Rong tảo đung đưa theo dòng nước: ngọn lắc nhiều, gốc đứng yên
function denLac(mat) {
  const cu = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    sh.uniforms.uGio = uGio;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uGio;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfloat pha = instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.23;\ntransformed.xz += position.y * position.y * 0.09 * vec2(sin(uGio * 1.1 + pha), -sin(uGio * 1.1 + pha));',
      );
    cu?.(sh, r);
  };
  mat.customProgramCacheKey = () => 'vkmt_canh_lac';
  return mat;
}

export function buildCanhRieng(map, kk, layTranh, vatCan) {
  const group = new THREE.Group();
  group.name = 'canh_rieng';
  khoi = [];
  if (!layTranh(kk.to) || !kk.canhVat?.length) return group;
  const mucNuoc = kk.rieng?.mucNuoc !== undefined ? kk.rieng.mucNuoc - 0.05 : MUC_NUOC;
  const { W, H, ts, maze } = map;
  const yaw = THREE.MathUtils.degToRad(camera.yaw);
  const [bx, bz] = [-Math.sin(yaw), -Math.cos(yaw)]; // hướng nhìn ra xa của camera
  const rng = makeRng(maze.seed + 2612);
  const kind = (tx, tz) => (tx < 0 || tz < 0 || tx >= W || tz >= H ? 0 : maze.wallKind ? maze.wallKind[tz * W + tx] : 1);

  // Khoảng cách (ô) từ mỗi ô tường tới lối đi gần nhất, tối đa 9
  const xa = new Uint8Array(W * H).fill(99);
  let bien = [];
  for (let i = 0; i < xa.length; i++) if (!map.isWallTile(i % W, (i / W) | 0)) bien.push(i), (xa[i] = 0);
  for (let d = 1; d <= 9; d++) {
    const moi = [];
    for (const i of bien)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, z] = [(i % W) + dx, ((i / W) | 0) + dz];
        if (x < 0 || z < 0 || x >= W || z >= H || xa[z * W + x] !== 99) continue;
        xa[z * W + x] = d;
        moi.push(z * W + x);
      }
    bien = moi;
  }

  const cheDuong = (x, z, h) => {
    for (let d = 0.6; d <= h * 0.72; d += 1) if (!map.isWallAt(x + bx * d, z + bz * d)) return true;
    return false;
  };
  const mid = maze.landmarkCenter || { x: map.sizeX / 2, z: map.sizeZ / 2 };
  const [sx, sz] = maze.startRoom.center;
  const boss = maze.bossCrater || { cx: maze.bossRoom.center[0], cz: maze.bossRoom.center[1], radius: 20 };
  const cong = maze.bossGate?.center || [boss.cx, boss.cz + boss.radius];
  // Chừa chỗ: kỳ quan giữa map, chỗ xuất phát, cổng và đấu trường Boss, cầu
  const vuong = (x, z, r) =>
    Math.hypot(x - mid.x, z - mid.z) < 8.5 + r ||
    Math.hypot(x - sx, z - sz) < 4.6 + r ||
    Math.hypot(x - cong[0], z - cong[1]) < 5.5 + r ||
    Math.hypot(x - boss.cx, z - boss.cz) < boss.radius + 1.5 + r ||
    vatCan.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + r + 1);
  const luoi = new Map(); // món cao đã đặt, để giữ khoảng cách giữa các món
  const gan = (x, z, r, loai) => {
    const [cx, cz] = [Math.floor(x / 8), Math.floor(z / 8)];
    const k = Math.ceil(r / 8);
    for (let i = -k; i <= k; i++)
      for (let j = -k; j <= k; j++)
        for (const v of luoi.get(`${cx + i},${cz + j}`) || []) {
          const d = Math.hypot(v.x - x, v.z - z);
          if (d < (v.loai === loai ? r : Math.min(r, v.r) * 0.55)) return true;
        }
    return false;
  };
  const nho = (x, z, r, loai) => {
    const key = `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
    if (!luoi.has(key)) luoi.set(key, []);
    luoi.get(key).push({ x, z, r, loai });
  };

  const tamO = [];
  for (let i = 0; i < W * H; i++) tamO.push(i);
  rng.shuffle(tamO);
  const vao = [];

  kk.canhVat.forEach((c, loai) => {
    const tex = layTranh(c.to || kk.to);
    if (!tex) return;
    const ds = [];
    const [dMin, dMax] = c.d || [c.cho === 'bo' ? 2 : 0, 9]; // cách lối đi mấy ô
    // Chỉ rải trong một dải theo hướng Bắc Nam của màn hình (0 trên cùng, 1 dưới cùng)
    const ngoaiVung = (x, z) => c.vung && !((v) => v >= c.vung[0] && v < c.vung[1])((x + z) / (map.sizeX + map.sizeZ));
    const dat = (x, z, y, s) => {
      ds.push([x, y, z, s, rng.range(0.86, 1.06)]);
      nho(x, z, c.gian, loai);
    };
    if (c.cho === 'trong') {
      const phong = [...maze.rooms.filter((r) => r.kind !== 'boss'), ...(maze.corridorNodes || []).filter((n) => !n.isAlcove)];
      for (const r of phong) {
        const [x0, z0, x1, z1] = r.tileRect || [0, 0, 6, 6];
        const rx = ((x1 - x0) / 2) * ts;
        const rz = ((z1 - z0) / 2) * ts;
        const so = r.tileRect ? Math.round(c.mat * Math.max(2, (rx * rz) / 85) + rng.next() * 0.6) : rng.chance(c.mat * 0.35) ? 1 : 0;
        for (let i = 0, lan = 0; i < so && lan < 24; lan++) {
          const a = rng.range(0, Math.PI * 2);
          const u = Math.sqrt(rng.range(0.16, 0.95));
          const x = r.center[0] + Math.cos(a) * rx * u;
          const z = r.center[1] + Math.sin(a) * rz * u;
          const R = (c.r || 0.8) + 1.5; // luôn chừa lối cho người và quái đi vòng
          if ([0, 1, 2, 3, 4, 5, 6, 7].some((k) => map.isWallAt(x + Math.cos(k * 0.785) * R, z + Math.sin(k * 0.785) * R))) continue;
          if (ngoaiVung(x, z) || vuong(x, z, c.r || 0.8) || gan(x, z, c.gian, loai)) continue;
          dat(x, z, map.heightAt(x, z) - 0.06, rng.range(...c.co));
          vao.push({ x, z, r: c.r || 0.8 });
          i++;
        }
      }
    } else if (c.cho === 'xa') {
      const E = 26;
      const b = c.gian * 0.9;
      for (let x = -E; x < map.sizeX + E; x += b)
        for (let z = -E; z < map.sizeZ + E; z += b) {
          const px = x + rng.next() * b;
          const pz = z + rng.next() * b;
          if ((px > 1 && pz > 1 && px < map.sizeX - 1 && pz < map.sizeZ - 1) || !rng.chance(c.mat)) continue;
          const s = rng.range(...c.co);
          if (cheDuong(px, pz, s) || gan(px, pz, c.gian * 0.7, loai)) continue;
          const y = map.heightAt(Math.max(4, Math.min(map.sizeX - 4, px)), Math.max(4, Math.min(map.sizeZ - 4, pz)));
          dat(px, pz, Math.min(y, 1) - 0.4, s);
        }
    } else {
      for (const i of tamO) {
        const tx = i % W;
        const tz = (i / W) | 0;
        const d = xa[i];
        const san = d === 0;
        if (c.cho === 'co' ? !san : san) continue;
        const vuc = !san && kind(tx, tz) === WALL_KIND_ABYSS;
        if (c.cho === 'nuoc' ? !vuc : vuc) continue;
        if (!san && (d < dMin || d > dMax)) continue;
        if (c.cho === 'mep' && d !== 1) continue;
        if (!rng.chance(c.mat * (d > 5 ? 0.6 : 1))) continue;
        const x = (tx + rng.range(0.15, 0.85)) * ts;
        const z = (tz + rng.range(0.15, 0.85)) * ts;
        if (ngoaiVung(x, z)) continue;
        let s = rng.range(...c.co);
        const cao = s > 2.6;
        if (cao && cheDuong(x, z, s)) {
          s = c.co[0];
          if (cheDuong(x, z, s)) continue;
        }
        if (vuong(x, z, cao ? 1 : 0) || gan(x, z, c.gian, loai)) continue;
        const day = map.wallHeightAt && !san ? map.wallHeightAt(x, z) : map.heightAt(x, z);
        dat(x, z, vuc ? Math.max(day, mucNuoc) - 0.05 : day - 0.05 - 0.03 * s, s);
      }
    }
    if (!ds.length) return;
    const mat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, alphaToCoverage: true, side: THREE.FrontSide }));
    // Món tự sáng (đèn lồng, dung nham, pha lê): cộng thêm chính màu tranh để đêm tối vẫn rực
    if (c.sang < 1) mat.color.setScalar(c.sang); // món trắng ở map nắng gắt: hạ bớt cho khỏi lóa
    else if (c.sang) {
      mat.emissive.set('#ffffff');
      mat.emissiveMap = tex;
      mat.emissiveIntensity = (c.sang - 1) * 0.9;
    }
    if (c.lac) denLac(mat);
    const m = new THREE.InstancedMesh(the(c.o, yaw), mat, ds.length);
    const o = new THREE.Object3D();
    const mau = new THREE.Color();
    ds.forEach(([x, y, z, s, k], i) => {
      o.position.set(x, y, z);
      o.scale.set(rng.chance(0.5) ? s : s * 0.92, s, s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, mau.setScalar(k));
    });
    m.name = `canh_${c.o}_${c.cho}`;
    const nhom = splitInstances(m, kk.rieng?.doi === 'an' ? 22 : 54);
    if (c.an) for (const p of nhom.children) (p.userData.an = true), (p.visible = false);
    if (c.cho === 'co' || c.cho === 'mep')
      for (const p of nhom.children) {
        p.userData.du = p.count;
        p.count = Math.ceil(p.count * phan);
        khoi.push(p);
      }
    group.add(nhom);
  });
  vatCan.push(...vao);
  return group;
}

export const capNhatGio = (t) => {
  uGio.value = t;
};
