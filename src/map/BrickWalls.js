import * as THREE from 'three';
import { camera } from '../data/render.json';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Dựng địa hình 3D thật có cao độ (map.heightAt) & pháp tuyến dốc (map.normalAt) cùng vật liệu đặc hữu từng Map:
// - Mặt đất đi được (walkable floor) uốn lượn theo đúng cao-thấp 3D của suối thác, cầu ván, boong chiến thuyền, đèo Hải Vân,
//   ruộng bậc thang Mai Châu, hào cắt lớp Củ Chi (-2.35m dưới vỏ rừng +0.55m), bậc thang rồng Tản Viên và sống trán Đầu Rồng.
// - Không bao giờ dùng chung gạch đỏ ở các map tự nhiên / sông núi / địa đạo / đền đá.

const STEP = 0.5;
const CHUNK = 8;
const FOOT = 1.05;

export function buildBricks({
  map,
  height,
  maps,
  lamps,
  lamp,
  floorTint,
  wildTint = '#6b6458',
  wallTint,
  topTint,
  floorUv,
  wallUv,
  topUv = wallUv,
  wallFit,
  bump,
  patch = 0,
  moss = null,
  edge = 0,
  bankProfile = 'forest',
  bankScale = 0,
  daylight = false,
  moodTier = null,
}) {
  const tier = moodTier || (daylight ? 'bright' : 'legacy');
  const isBright = tier === 'bright';
  const isTwilight = tier === 'twilight';
  const isDarkFantasy = tier === 'dark_fantasy';
  const { W, H, ts, maze } = map;
  const hasPrimeval = !!maze.wallKind;
  const sculpted = !!maze.heightAt; // thành đất, hào, sân nằm chung một mặt đất liền
  const isCutaway = bankProfile === 'cutaway';
  const warm = new THREE.Color(lamp.color);
  const make = () => ({ p: [], n: [], uv: [], c: [], w: [], i: [] });
  let floor, wall, top;
  let close = [];
  const [yaw, pitch] = [camera.yaw, camera.pitch].map(THREE.MathUtils.degToRad);
  const view = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

  // Mỗi đỉnh lưới 0,5 m được 4 tới 8 mặt dùng chung. Nhớ kết quả theo đỉnh để không tính lại (dựng map nhanh hơn nhiều,
  // hình ra y hệt). Chỉ dùng cho hàm chỉ phụ thuộc (x, z). Dựng xong thì bỏ bộ nhớ này đi.
  const GW = W * ts * 2 + 1;
  const GH = H * ts * 2 + 1;
  const boNho = [];
  const nho = (fn) => {
    const o = { a: new Array(GW * GH) };
    boNho.push(o);
    return (x, z) => {
      const i = x * 2;
      const j = z * 2;
      if (!o.a || i < 0 || j < 0 || i >= GW || j >= GH || i !== Math.floor(i) || j !== Math.floor(j)) return fn(x, z);
      const k = j * GW + i;
      const v = o.a[k];
      return v !== undefined ? v : (o.a[k] = fn(x, z));
    };
  };

  const groundY = nho((x, z) => (map.heightAt ? map.heightAt(x, z) : 0));
  const _nVec = new THREE.Vector3(0, 1, 0);
  const groundNormal = nho((x, z) => {
    if (!map.normalAt) return [0, 1, 0];
    map.normalAt(x, z, _nVec);
    return [_nVec.x, _nVec.y, _nVec.z];
  });

  const pale = warm.clone().lerp(new THREE.Color('#fff0d8'), 0.6);
  function light(x, y, z, n, base, gloss) {
    let sum = 0;
    let shine = 0;
    const far2 = lamp.distance * lamp.distance;
    for (const l of close) {
      const dx = l.x - x;
      const dy = l.y - y;
      const dz = l.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > far2) continue;
      if (!map.hasLineOfSight(l.x, l.z, x + n[0] * 0.2, z + n[2] * 0.2)) continue;
      const d = Math.sqrt(d2);
      const facing = Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / d) * 0.8 + 0.2;
      sum += (facing * (1 - d / lamp.distance) ** 1.75 * lamp.power) / (1 + d * 0.32);
      if (!gloss) continue;
      const hx = dx / d + view.x;
      const hy = dy / d + view.y;
      const hz = dz / d + view.z;
      const cos = (hx * n[0] + hy * n[1] + hz * n[2]) / (Math.sqrt(hx * hx + hy * hy + hz * hz) || 1);
      shine += gloss * Math.max(0, cos) ** 22 * (1 - d / lamp.distance);
    }
    const softSum = sum / (1 + sum * 0.18);
    const softShine = Math.min(0.22, shine);
    return [
      base * (1 + softSum * warm.r + softShine * pale.r),
      base * (1 + softSum * warm.g + softShine * pale.g),
      base * (1 + softSum * warm.b + softShine * pale.b),
    ];
  }

  const spot = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
  const noise = (x, z, size) => {
    const u = x / size;
    const v = z / size;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = (u - i) * (u - i) * (3 - 2 * (u - i));
    const b = (v - j) * (v - j) * (3 - 2 * (v - j));
    return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
  };
  const dapple = nho((x, z) => {
    const macro = noise(x, z, 7.5) * 0.65 + noise(x + 19.4, z + 41.2, 2.8) * 0.35;
    const minD = isBright ? 0.78 : isTwilight ? 0.54 : isDarkFantasy ? 0.42 : 0.28;
    return Math.max(minD, 1 + patch * (macro * 2.1 - 1.08));
  });

  const wildAt = nho((x, z) => {
    if (!maze.floorWild) return 0;
    const fx = Math.max(0, Math.min(W - 1.001, x / ts - 0.5));
    const fz = Math.max(0, Math.min(H - 1.001, z / ts - 0.5));
    const x0 = Math.floor(fx);
    const z0 = Math.floor(fz);
    const x1 = Math.min(W - 1, x0 + 1);
    const z1 = Math.min(H - 1, z0 + 1);
    const tx = fx - x0;
    const tz = fz - z0;
    const v00 = maze.floorWild[z0 * W + x0] / 255;
    const v10 = maze.floorWild[z0 * W + x1] / 255;
    const v01 = maze.floorWild[z1 * W + x0] / 255;
    const v11 = maze.floorWild[z1 * W + x1] / 255;
    const base = (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
    const invasion = (noise(x + 13, z + 29, 5.2) - 0.38) * 0.62 + (noise(x * 1.4 + 7, z * 1.4, 2.1) - 0.5) * 0.24;
    return Math.max(0, Math.min(1, base + invasion));
  });

  const wallKindOf = (tx, tz) => {
    if (tx < 0 || tz < 0 || tx >= W || tz >= H) return hasPrimeval ? WALL_KIND_JUNGLE : 1;
    if (!hasPrimeval) return 1;
    return maze.wallKind[tz * W + tx] || 1;
  };

  // Trả về cao độ thế giới tuyệt đối (World Y) của đỉnh tường / gờ đá / mặt cắt đất rừng
  map.wallHeightAt = (x, z, kindOverride = 0) => {
    const gy = groundY(x, z);
    if (!hasPrimeval) return gy + height;
    const tx = Math.max(0, Math.min(W - 1, Math.floor(x / ts)));
    const tz = Math.max(0, Math.min(H - 1, Math.floor(z / ts)));
    const k = kindOverride || wallKindOf(tx, tz);
    const jag = noise(x + 5.3, z + 11.7, 2.9) * 0.65 + noise(x * 1.7, z * 1.7, 1.4) * 0.35;
    if (k === WALL_KIND_ABYSS) {
      if (bankProfile === 'estuary') return -0.95 - jag * 0.38;
      if (bankProfile === 'summit') return gy - 2.95 - jag * 0.85;
      return gy - 2.1;
    }
    if (k === WALL_KIND_JUNGLE) {
      if (bankProfile === 'cave') return gy + 1.25 + jag * 1.65;
      if (bankProfile === 'estuary') return gy + 0.38 + jag * 0.56;
      if (bankProfile === 'summit') return gy + 0.82 + jag * 1.32;
      return gy + 0.55 + jag * 0.66;
    }
    if (k === WALL_KIND_LOW) return gy + 0.62 + jag * 0.58;
    if (isCutaway) {
      const crustBase = map.cutawayCrustY ?? 0.55;
      return crustBase + (jag - 0.5) * 0.08;
    }
    return gy + height * (0.78 + jag * 0.44);
  };

  function quad(o, n, uv, pts, usePerVertexNormal = false) {
    const k = o.p.length / 3;
    let faceN = n;
    if (!n && pts.length >= 3) {
      const ux = pts[1][0] - pts[0][0];
      const uy = pts[1][1] - pts[0][1];
      const uz = pts[1][2] - pts[0][2];
      const vx = pts[2][0] - pts[0][0];
      const vy = pts[2][1] - pts[0][1];
      const vz = pts[2][2] - pts[0][2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      faceN = [nx / len, ny / len, nz / len];
    }
    for (const pt of pts) {
      const x = pt[0];
      const y = pt[1];
      const z = pt[2];
      const s = pt[5];
      const vn = usePerVertexNormal ? groundNormal(x, z) : faceN;
      o.p.push(x, y, z);
      o.n.push(vn[0], vn[1], vn[2]);
      o.uv.push(pt[3] / uv, pt[4] / uv);
      o.w.push(pt[6] || 0);
      if (o === top) o.c.push(s, s, s);
      else {
        const c = o !== floor ? light(x, y, z, vn, s, 0) : usePerVertexNormal ? floorLightDinh(x, y, z, vn, s) : floorLight(x, y, z, vn, s);
        o.c.push(c[0], c[1], c[2]);
      }
    }
    o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }

  const e = 0.08;
  const cornerVal = isBright ? 0.76 : isTwilight ? 0.56 : isDarkFantasy ? 0.46 : 0.36;
  const corner = nho((x, z) => {
    if (sculpted) return 1;
    for (const dx of [-e, e]) for (const dz of [-e, e]) if (map.isWallAt(x + dx, z + dz)) return cornerVal;
    return 1;
  });
  const UP = [0, 1, 0];
  const lit = new Map();
  const green = moss && new THREE.Color(moss);
  const mossy = (x, z, c, n = null) => {
    // Sườn thành đắp lộ đất đá ong đỏ, chỗ bằng là cỏ
    if (sculpted && n) {
      const k = Math.min(1, Math.max(0, (0.97 - n[1]) * 5));
      return [c[0] * (1 + 0.3 * k), c[1] * (1 - 0.1 * k), c[2] * (1 - 0.22 * k)];
    }
    if (!green) return c;
    const k = Math.min(1, Math.max(0, noise(x + 71, z + 33, 2.6) * 2.6 - 1.15));
    return [green.r, green.g, green.b].map((g, i) => c[i] * (1 + (g - 1) * k));
  };
  // Đổ bóng sườn dốc liền mạch: sườn đón nắng sáng dần, sườn khuất nắng tối dần, không kẻ gờ bậc
  // (HUY chốt 2026-12-20: dốc phải mượt, không nhìn như ruộng bậc thang)
  const slopeReliefShade = (n) => {
    const slope = Math.sqrt(Math.max(0, 1 - n[1] * n[1]));
    if (slope < 0.03) return 1;
    const sunDot = n[0] * 0.56 + n[2] * 0.52;
    return 1 + sunDot * Math.min(0.44, slope * 0.95);
  };

  // Màu của đỉnh có pháp tuyến theo đỉnh: các ô chung đỉnh ra cùng màu nếu cùng độ cao và độ đậm.
  // Khóa theo cụm vì danh sách đèn gần (close) đổi theo cụm.
  let mauDinh = new Map();
  const floorLightDinh = (x, y, z, n, mult) => {
    const key = Math.round(x * 4) * 16384 + Math.round(z * 4);
    const cu = mauDinh.get(key);
    if (cu && cu.x === x && cu.z === z && cu.y === y && cu.mult === mult) return cu.c;
    const c = floorLight(x, y, z, n, mult);
    mauDinh.set(key, { x, y, z, mult, c });
    return c;
  };

  const floorLight = (x, y, z, n, mult = 1) => {
    const sShade = slopeReliefShade(n);
    if (mult !== 1 || sShade !== 1) {
      const wetGloss = lamp.gloss * (0.08 + 0.92 * wildAt(x, z));
      return mossy(x, z, light(x, y, z, n, corner(x, z) * dapple(x, z) * mult * sShade, wetGloss), n);
    }
    const key = Math.round(x * 4) * 16384 + Math.round(z * 4);
    if (!lit.has(key)) {
      const wetGloss = lamp.gloss * (0.08 + 0.92 * wildAt(x, z));
      lit.set(key, mossy(x, z, light(x, y, z, n, corner(x, z) * dapple(x, z), wetGloss)));
    }
    return lit.get(key);
  };

  function floorDistTiles(tx, tz, maxR = 3) {
    let best = maxR + 1;
    for (let dz = -maxR; dz <= maxR; dz++) {
      for (let dx = -maxR; dx <= maxR; dx++) {
        if (!map.isWallTile(tx + dx, tz + dz)) {
          const d = Math.hypot(dx, dz);
          if (d < best) best = d;
        }
      }
    }
    return best;
  }

  // Khoảng cách tới lối đi tại một điểm = nhỏ nhất của các ô chạm điểm đó, nên hai ô cạnh nhau luôn ra cùng cao độ (không hở khe)
  const fdCache = new Map();
  const tileFd = (tx, tz) => {
    const key = tz * 4096 + tx;
    let v = fdCache.get(key);
    if (v === undefined) fdCache.set(key, (v = floorDistTiles(tx, tz, 3)));
    return v;
  };
  const pointFd = nho((x, z) => {
    let best = 9;
    for (const ox of [-0.05, 0.05])
      for (const oz of [-0.05, 0.05]) best = Math.min(best, tileFd(Math.floor((x + ox) / ts), Math.floor((z + oz) / ts)));
    return best;
  });

  // Đỉnh của vách đá vôi / bờ đồi tự nhiên (WALL_KIND_JUNGLE)
  const heightScale = bankScale ? bankScale : bankProfile === 'cave' ? 1.9 : bankProfile === 'summit' ? 1.6 : bankProfile === 'estuary' ? 0.72 : 1.05;
  const touchesNonJungle = (x, z) => {
    for (const ox of [-0.42, 0.42]) {
      for (const oz of [-0.42, 0.42]) {
        const ntx = Math.floor((x + ox) / ts);
        const ntz = Math.floor((z + oz) / ts);
        if (!map.isWallTile(ntx, ntz) || wallKindOf(ntx, ntz) !== WALL_KIND_JUNGLE) return true;
      }
    }
    return false;
  };
  const bankPt = nho((x, z) => {
    const gy = groundY(x, z);
    const fd = pointFd(x, z);
    const edgeNear = touchesNonJungle(x, z);
    const rockJagged = noise(x * 1.35 + 17, z * 1.35 + 9, 1.8) * 0.65 + noise(x, z, 3.1) * 0.35;
    const rise = edgeNear ? -0.03 : (0.54 + rockJagged * 0.88) * heightScale * Math.min(1.6, fd * 0.68);
    const dark = isBright
      ? edgeNear
        ? 0.92
        : Math.max(0.7, 0.92 - fd * 0.05 + (rockJagged - 0.5) * 0.12)
      : isTwilight
        ? edgeNear
          ? 0.82
          : Math.max(0.46, 0.76 - fd * 0.07 + (rockJagged - 0.5) * 0.14)
        : isDarkFantasy
          ? edgeNear
            ? 0.76
            : Math.max(0.34, 0.66 - fd * 0.08 + (rockJagged - 0.5) * 0.15)
          : edgeNear
            ? 0.72
            : Math.max(0.22, 0.58 - fd * 0.1 + (rockJagged - 0.5) * 0.16);
    return [x, gy + rise, z, x, -z, dark, 1.0];
  });

  function buildTile(tx, tz) {
    const x0 = tx * ts;
    const z0 = tz * ts;
    const x1 = x0 + ts;
    const z1 = z0 + ts;
    const f = (x, z, y = null, shade = 1, wOverride = null) => [
      x,
      y === null ? groundY(x, z) : y,
      z,
      x,
      -z,
      shade,
      wOverride !== null ? wOverride : wildAt(x, z),
    ];

    if (sculpted) {
      const fine = (i, j) => maze.tiles[j * W + i] === 1 || (wallKindOf(i, j) !== WALL_KIND_ABYSS && i >= 0 && j >= 0 && i < W && j < H);
      const st = fine(tx, tz) ? STEP : ts / 2;
      // Đỉnh nằm giữa cạnh giáp ô chia thưa thì lấy trung bình hai đầu cạnh, để hai bên khít nhau
      const p = (x, z) => {
        let y = groundY(x, z);
        const mx = Math.abs((x / (ts / 2)) % 1) > 0.01;
        const mz = Math.abs((z / (ts / 2)) % 1) > 0.01;
        if (mz && !mx && ((x === x0 && !fine(tx - 1, tz)) || (x === x1 && !fine(tx + 1, tz)))) y = (groundY(x, z - STEP) + groundY(x, z + STEP)) / 2;
        if (mx && !mz && ((z === z0 && !fine(tx, tz - 1)) || (z === z1 && !fine(tx, tz + 1)))) y = (groundY(x - STEP, z) + groundY(x + STEP, z)) / 2;
        return f(x, z, y, y < 0 ? Math.max(0.55, 1 + y * 0.5) : 1);
      };
      for (let x = x0; x < x1; x += st)
        for (let z = z0; z < z1; z += st) quad(floor, null, floorUv, [p(x, z + st), p(x + st, z + st), p(x + st, z), p(x, z)], true);
      return;
    }

    if (map.isWallTile(tx, tz)) {
      const wk = wallKindOf(tx, tz);
      const fd = tileFd(tx, tz);

      // 1) Vực sương / lòng sông / biển lũ / biển mây lộ thiên (WALL_KIND_ABYSS): sụt sâu thật dưới cao độ địa hình
      if (wk === WALL_KIND_ABYSS) {
        const isBossAbyss =
          maze.bossCrater && Math.hypot(x0 - maze.bossCrater.cx, z0 - maze.bossCrater.cz) < maze.bossCrater.radius + 12;
        // Chỉ đèo / đỉnh núi mới để hở xuống biển mây; map khác và hố Boss dựng kín đáy vực, không lộ nền trời
        if (fd <= 3.4 || isBossAbyss || bankProfile !== 'summit') {
          const isWaterBed = bankProfile === 'estuary' || (!isBossAbyss && !!maze.bridgeZone);
          const touchesNonAbyss = (x, z) => {
            for (const ox of [-0.42, 0.42]) {
              for (const oz of [-0.42, 0.42]) {
                const ntx = Math.floor((x + ox) / ts);
                const ntz = Math.floor((z + oz) / ts);
                if (ntx < 0 || ntz < 0 || ntx >= W || ntz >= H) continue; // rìa map cũng là vực, không dựng gờ
                if (!map.isWallTile(ntx, ntz) || wallKindOf(ntx, ntz) !== WALL_KIND_ABYSS) return true;
              }
            }
            return false;
          };
          const abyssY = (x, z) => {
            const gy = groundY(x, z);
            if (touchesNonAbyss(x, z)) return gy - 0.03;
            if (isWaterBed) return -1.05 - noise(x, z, 2.2) * 0.32;
            const drop = bankProfile === 'summit' ? 3.2 : 2.25;
            return gy - drop - noise(x, z, 2.2) * 0.72;
          };
          const pt = (x, z) => {
            const gy = groundY(x, z);
            const y = abyssY(x, z);
            const drop = gy - y;
            const sh = isBright
              ? isWaterBed
                ? drop > 0.35
                  ? 0.72
                  : 0.88
                : drop > 0.55
                  ? 0.58
                  : 0.82
              : isTwilight
                ? isWaterBed
                  ? drop > 0.35
                    ? 0.52
                    : 0.76
                  : drop > 0.55
                    ? 0.34
                    : 0.64
                : isDarkFantasy
                  ? isWaterBed
                    ? drop > 0.35
                      ? 0.42
                      : 0.68
                    : drop > 0.55
                      ? 0.22
                      : 0.54
                  : isWaterBed
                    ? drop > 0.35
                      ? 0.36
                      : 0.66
                    : drop > 0.55
                      ? 0.09
                      : 0.48;
            return f(x, z, y, sh, 1.0);
          };
          quad(floor, null, floorUv, [pt(x0, z1), pt(x1, z1), pt(x1, z0), pt(x0, z0)], false);
        }
        return;
      }

      // 2) Vách đá vôi / cồn bùn / sườn đèo / bờ đồi tự nhiên (WALL_KIND_JUNGLE): nhấp nhô 3D bám trên nền cao độ
      if (wk === WALL_KIND_JUNGLE) {
        {
          const xm = (x0 + x1) * 0.5;
          const zm = (z0 + z1) * 0.5;
          for (const [ax, az, bx, bz] of [
            [x0, z0, xm, zm],
            [xm, z0, x1, zm],
            [x0, zm, xm, z1],
            [xm, zm, x1, z1],
          ]) {
            quad(floor, null, floorUv, [bankPt(ax, bz), bankPt(bx, bz), bankPt(bx, az), bankPt(ax, az)], false);
          }
        }
        return;
      }

      // 3) Tường thành / kè đá / bờ đá thấp / mặt cắt đất rừng Củ Chi (WALL_KIND_HIGH / WALL_KIND_LOW)
      const topPt = (x, z) => {
        const h = map.wallHeightAt(x, z, wk);
        return [x, h, z, x, -z, dapple(x, z) * (wk === WALL_KIND_LOW ? 0.78 : isCutaway ? 0.82 : 0.92), 0];
      };
      quad(top, UP, topUv, [topPt(x0, z1), topPt(x1, z1), topPt(x1, z0), topPt(x0, z0)], false);
      if (fd <= (isCutaway ? 9 : 2.4)) {
        quad(floor, null, floorUv, [f(x0, z1), f(x1, z1), f(x1, z0), f(x0, z0)], true);
      }
      // Hàn kín mặt vách đứng giữa tường gạch/đá thấp (HIGH/LOW) với gờ rừng (JUNGLE) hoặc vực (ABYSS) liền kề để 0% hở khe nền trời!
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (!map.isWallTile(tx + dx, tz + dz)) continue;
        const adjWk = wallKindOf(tx + dx, tz + dz);
        if (adjWk !== WALL_KIND_JUNGLE && adjWk !== WALL_KIND_ABYSS) continue;
        const [a, b] = dx < 0 ? [[x0, z0], [x0, z1]] : dx > 0 ? [[x1, z1], [x1, z0]] : dz < 0 ? [[x1, z0], [x0, z0]] : [[x0, z1], [x1, z1]];
        const b0 = groundY(a[0], a[1]) - 0.12;
        const b1 = groundY(b[0], b[1]) - 0.12;
        const t0 = map.wallHeightAt(a[0], a[1], wk);
        const t1 = map.wallHeightAt(b[0], b[1], wk);
        quad(
          wall,
          [dx, 0, dz],
          wallUv,
          [
            [a[0], b0, a[1], a[0], 0, 0.55, 0],
            [b[0], b1, b[1], b[0], 0, 0.55, 0],
            [b[0], t1, b[1], b[0], Math.max(0.4, t1 - b1), 0.92, 0],
            [a[0], t0, a[1], a[0], Math.max(0.4, t0 - b0), 0.92, 0],
          ],
          false,
        );
      }
      return;
    }

    // Ô sàn đi được: chia mịn 0.5m, uốn mượt theo đúng cao độ heightAt(x, z) & pháp tuyến 3D normalAt(x, z)
    for (let x = x0; x < x1; x += STEP) {
      for (let z = z0; z < z1; z += STEP) {
        quad(
          floor,
          null,
          floorUv,
          [f(x, z + STEP), f(x + STEP, z + STEP), f(x + STEP, z), f(x, z)],
          true,
        );
      }
    }

    // Dựng mặt vách đứng từ cao độ sàn (baseY) vươn tới đỉnh tường / đỉnh mặt cắt địa đạo (topY)
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (!map.isWallTile(tx + dx, tz + dz)) continue;
      const nwk = wallKindOf(tx + dx, tz + dz);
      if (nwk === WALL_KIND_JUNGLE || nwk === WALL_KIND_ABYSS) {
        // Diềm đất dọc mép lối đi: che khe giữa sàn chia 0.5m và bờ rừng / vực chia thưa hơn (vẽ cả hai mặt)
        const horiz = dz !== 0;
        const ex = dx < 0 ? x0 : x1;
        const ez = dz < 0 ? z0 : z1;
        for (let k = 0; k < ts; k += STEP) {
          const p0 = horiz ? [x0 + k, ez] : [ex, z0 + k];
          const p1 = horiz ? [x0 + k + STEP, ez] : [ex, z0 + k + STEP];
          const t0 = f(p0[0], p0[1]);
          const t1 = f(p1[0], p1[1]);
          const b0 = f(p0[0], p0[1], t0[1] - 0.7, 0.7);
          const b1 = f(p1[0], p1[1], t1[1] - 0.7, 0.7);
          quad(floor, UP, floorUv, [b0, b1, t1, t0], false);
          quad(floor, UP, floorUv, [b1, b0, t0, t1], false);
        }
        continue;
      }

      const [a, b] = dx ? (dx < 0 ? [[x0, z1], [x0, z0]] : [[x1, z0], [x1, z1]]) : dz < 0 ? [[x0, z0], [x1, z0]] : [[x1, z1], [x0, z1]];
      const rows = nwk === WALL_KIND_LOW ? 2 : isCutaway ? 6 : Math.max(3, Math.round(height / STEP));
      for (let k = 0; k < ts; k += STEP) {
        const k0 = k / ts;
        const k1 = (k + STEP) / ts;
        const xa0 = a[0] + (b[0] - a[0]) * k0;
        const za0 = a[1] + (b[1] - a[1]) * k0;
        const xa1 = a[0] + (b[0] - a[0]) * k1;
        const za1 = a[1] + (b[1] - a[1]) * k1;
        const base0 = groundY(xa0, za0);
        const base1 = groundY(xa1, za1);
        const top0 = map.wallHeightAt(xa0, za0, nwk);
        const top1 = map.wallHeightAt(xa1, za1, nwk);
        for (let r = 0; r < rows; r++) {
          const u0 = r / rows;
          const u1 = (r + 1) / rows;
          const atPt = (px, pz, bY, tY, uFrac) => {
            const spanH = Math.max(0.2, tY - bY);
            const relY = spanH * uFrac;
            const y = bY + relY;
            const along = (dx || -dz) < 0 ? (dx ? -pz : px) : dx ? pz : -px;
            const baseWall = isBright ? 0.68 : isTwilight ? 0.48 : isDarkFantasy ? 0.38 : 0.28;
            const shade = baseWall + (1 - baseWall) * Math.min(1, relY / FOOT);
            return [px, y, pz, along, wallFit ? uFrac * wallUv : relY, shade, 0];
          };
          quad(
            wall,
            [-dx, 0, -dz],
            wallUv,
            [
              atPt(xa0, za0, base0, top0, u0),
              atPt(xa1, za1, base1, top1, u0),
              atPt(xa1, za1, base1, top1, u1),
              atPt(xa0, za0, base0, top0, u1),
            ],
            false,
          );
        }
      }
    }
  }

  const group = new THREE.Group();
  const add = (o, mat, includeWild = false) => {
    if (!o.i.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    if (includeWild) g.setAttribute('aWild', new THREE.Float32BufferAttribute(o.w, 1));
    g.setIndex(o.i);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    group.add(m);
  };

  const floorMat = !bump
    ? new THREE.MeshLambertMaterial({ map: maps.floor, color: floorTint, vertexColors: true })
    : new THREE.MeshPhongMaterial({
        map: maps.floor,
        color: floorTint,
        vertexColors: true,
        bumpMap: maps.floor,
        bumpScale: bump,
        specular: '#485258',
        shininess: 34,
      });

  if (maps.wildFloor && hasPrimeval) {
    const brickTintVec = new THREE.Color(floorTint);
    const wildTintVec = new THREE.Color(wildTint);
    floorMat.color.setRGB(1, 1, 1);
    floorMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWildMap = { value: maps.wildFloor };
      shader.uniforms.uBrickTint = { value: brickTintVec };
      shader.uniforms.uWildTint = { value: wildTintVec };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aWild;\nvarying float vWild;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWild = aWild;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D uWildMap;\nuniform vec3 uBrickTint;\nuniform vec3 uWildTint;\nvarying float vWild;',
        )
        .replace(
          '#include <map_fragment>',
          [
            '#ifdef USE_MAP',
            '  vec4 brickSample = texture2D(map, vMapUv);',
            '  vec4 wildSample = texture2D(uWildMap, vMapUv * 1.18);',
            '  vec4 slateSample = texture2D(uWildMap, vMapUv.yx * 0.62 + vec2(0.37, 0.71));',
            '  float crackBias = (wildSample.g - brickSample.r) * 0.36;',
            '  float wMix = smoothstep(0.08, 0.72, vWild + crackBias);',
            '  float brickLuma = dot(brickSample.rgb, vec3(0.33, 0.5, 0.17));',
            '  vec3 matteBrick = mix(vec3(brickLuma), brickSample.rgb, 0.66) * uBrickTint;',
            '  float rockMask = smoothstep(0.46, 0.76, slateSample.r * 0.65 + wildSample.b * 0.55) * smoothstep(0.35, 0.85, vWild);',
            '  vec3 liftedEarth = pow(max(wildSample.rgb, vec3(0.001)), vec3(0.76));',
            '  vec3 earthCol = liftedEarth * uWildTint;',
            '  vec3 liftedSlate = pow(max(slateSample.rgb, vec3(0.001)), vec3(0.74));',
            '  vec3 stoneCol = mix(vec3(dot(liftedSlate, vec3(0.35, 0.38, 0.27))), liftedSlate, 0.38) * (uWildTint * vec3(0.95, 0.98, 1.04)) * 1.16;',
            '  vec3 wildCol = mix(earthCol, stoneCol, rockMask * 0.68);',
            '  diffuseColor.rgb *= mix(matteBrick, wildCol, wMix);',
            '#endif',
          ].join('\n'),
        );
    };
    floorMat.customProgramCacheKey = () => 'vkmt_primeval_floor_v3';
  }

  const wallMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: maps.wall, color: wallTint, vertexColors: true }));
  const topMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ map: maps.top || maps.wall, color: topTint, vertexColors: true }));

  for (let cz = 0; cz < H; cz += CHUNK) {
    for (let cx = 0; cx < W; cx += CHUNK) {
      [floor, wall, top] = [make(), make(), make()];
      const out = (v, c) => Math.max(0, c * ts - v, v - (c + CHUNK) * ts);
      mauDinh = new Map();
      close = lamps.filter((l) => Math.hypot(out(l.x, cx), out(l.z, cz)) < lamp.distance);
      for (let tz = cz; tz < Math.min(H, cz + CHUNK); tz++) {
        for (let tx = cx; tx < Math.min(W, cx + CHUNK); tx++) buildTile(tx, tz);
      }
      add(floor, floorMat, true);
      add(wall, wallMat, false);
      add(top, topMat, false);
    }
  }

  // Vành đai biên bản đồ ôm sát cao độ rìa địa hình
  if (edge) {
    const skirtTarget = isCutaway ? top : hasPrimeval ? floor : top;
    if (skirtTarget === floor) floor = make();
    else top = make();
    const [X, Z, E] = [W * ts, H * ts, edge];
    const outerShade = isBright ? 0.82 : isTwilight ? 0.54 : isDarkFantasy ? 0.34 : isCutaway ? 0.68 : hasPrimeval ? 0.14 : 0.85;
    const stepE = 8;
    const edgeY = (x, z) => {
      if (isCutaway) return map.cutawayCrustY ?? 0.55;
      const cx = Math.max(4, Math.min(X - 4, x));
      const cz = Math.max(4, Math.min(Z - 4, z));
      return groundY(cx, cz) + (hasPrimeval ? 0.45 : height);
    };
    for (const [bx0, bz0, bx1, bz1] of [
      [-E, -E, X + E, 0],
      [-E, Z, X + E, Z + E],
      [-E, 0, 0, Z],
      [X, 0, X + E, Z],
    ]) {
      for (let x = bx0; x < bx1; x += stepE) {
        const nx = Math.min(bx1, x + stepE);
        for (let z = bz0; z < bz1; z += stepE) {
          const nz = Math.min(bz1, z + stepE);
          const t = (px, pz) => [px, edgeY(px, pz), pz, px, -pz, outerShade, 1.0];
          quad(
            skirtTarget,
            UP,
            skirtTarget === floor ? floorUv : topUv,
            [t(x, nz), t(nx, nz), t(nx, z), t(x, z)],
            false,
          );
        }
      }
    }
    if (skirtTarget === floor) add(floor, floorMat, true);
    else add(top, topMat, false);
  }
  for (const o of boNho) o.a = null;
  return group;
}
