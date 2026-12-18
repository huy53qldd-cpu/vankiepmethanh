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
}) {
  const { W, H, ts, maze } = map;
  const hasPrimeval = !!maze.wallKind;
  const isCutaway = bankProfile === 'cutaway';
  const warm = new THREE.Color(lamp.color);
  const make = () => ({ p: [], n: [], uv: [], c: [], w: [], i: [] });
  let floor, wall, top;
  let close = [];
  const [yaw, pitch] = [camera.yaw, camera.pitch].map(THREE.MathUtils.degToRad);
  const view = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

  const groundY = (x, z) => (map.heightAt ? map.heightAt(x, z) : 0);
  const _nVec = new THREE.Vector3(0, 1, 0);
  const groundNormal = (x, z) => {
    if (!map.normalAt) return [0, 1, 0];
    map.normalAt(x, z, _nVec);
    return [_nVec.x, _nVec.y, _nVec.z];
  };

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
      if (!map.hasLineOfSight(l.x, l.z, x + n[0] * 0.2, z + n[2] * 0.2)) continue;
      sum += (facing * (1 - d / lamp.distance) ** 1.75 * lamp.power) / (1 + d * 0.32);
      half.set(dx / d, dy / d, dz / d).add(view).normalize();
      shine += gloss * Math.max(0, half.x * n[0] + half.y * n[1] + half.z * n[2]) ** 22 * (1 - d / lamp.distance);
    }
    const softSum = sum / (1 + sum * 0.18);
    const softShine = Math.min(0.22, shine);
    return ['r', 'g', 'b'].map((k) => base * (1 + softSum * warm[k] + softShine * pale[k]));
  }

  const spot = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
  const noise = (x, z, size) => {
    const [u, v] = [x / size, z / size];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j].map((t) => t * t * (3 - 2 * t));
    return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
  };
  const dapple = (x, z) => {
    const macro = noise(x, z, 7.5) * 0.65 + noise(x + 19.4, z + 41.2, 2.8) * 0.35;
    return Math.max(0.28, 1 + patch * (macro * 2.1 - 1.08));
  };

  const wildAt = (x, z) => {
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
  };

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
    for (const [x, y, z, u, v, s, wVal = 0] of pts) {
      const vn = usePerVertexNormal ? groundNormal(x, z) : faceN;
      o.p.push(x, y, z);
      o.n.push(...vn);
      o.uv.push(u / uv, v / uv);
      o.w.push(wVal);
      o.c.push(...(o === top ? [s, s, s] : o === floor ? floorLight(x, y, z, vn, s) : light(x, y, z, vn, s, 0)));
    }
    o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }

  const e = 0.08;
  const corner = (x, z) => {
    for (const dx of [-e, e]) for (const dz of [-e, e]) if (map.isWallAt(x + dx, z + dz)) return 0.36;
    return 1;
  };
  const UP = [0, 1, 0];
  const lit = new Map();
  const green = moss && new THREE.Color(moss);
  const mossy = (x, z, c) => {
    if (!green) return c;
    const k = Math.min(1, Math.max(0, noise(x + 71, z + 33, 2.6) * 2.6 - 1.15));
    return [green.r, green.g, green.b].map((g, i) => c[i] * (1 + (g - 1) * k));
  };
  const floorLight = (x, y, z, n, mult = 1) => {
    if (mult !== 1) {
      const wetGloss = lamp.gloss * (0.08 + 0.92 * wildAt(x, z));
      return mossy(x, z, light(x, y, z, n, corner(x, z) * dapple(x, z) * mult, wetGloss));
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

    if (map.isWallTile(tx, tz)) {
      const wk = wallKindOf(tx, tz);
      const fd = floorDistTiles(tx, tz, 3);

      // 1) Vực sương / lòng sông / biển lũ / biển mây lộ thiên (WALL_KIND_ABYSS): sụt sâu thật dưới cao độ địa hình
      if (wk === WALL_KIND_ABYSS) {
        if (fd <= 3.4) {
          const isBossAbyss =
            maze.bossCrater && Math.hypot(x0 - maze.bossCrater.cx, z0 - maze.bossCrater.cz) < maze.bossCrater.radius + 12;
          const isWaterBed = bankProfile === 'estuary' || (!isBossAbyss && !!maze.bridgeZone);
          const touchesNonAbyss = (x, z) => {
            for (const ox of [-0.42, 0.42]) {
              for (const oz of [-0.42, 0.42]) {
                const ntx = Math.floor((x + ox) / ts);
                const ntz = Math.floor((z + oz) / ts);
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
            const sh = isWaterBed ? (drop > 0.35 ? 0.36 : 0.66) : drop > 0.55 ? 0.09 : 0.48;
            return f(x, z, y, sh, 1.0);
          };
          quad(floor, null, floorUv, [pt(x0, z1), pt(x1, z1), pt(x1, z0), pt(x0, z0)], false);
        }
        return;
      }

      // 2) Vách đá vôi / cồn bùn / sườn đèo / bờ đồi tự nhiên (WALL_KIND_JUNGLE): nhấp nhô 3D bám trên nền cao độ
      if (wk === WALL_KIND_JUNGLE) {
        if (fd <= 3.6) {
          const heightScale = bankProfile === 'cave' ? 1.9 : bankProfile === 'summit' ? 1.6 : bankProfile === 'estuary' ? 0.72 : 1.05;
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
          const bankPt = (x, z) => {
            const gy = groundY(x, z);
            const edgeNear = touchesNonJungle(x, z);
            const rockJagged = noise(x * 1.35 + 17, z * 1.35 + 9, 1.8) * 0.65 + noise(x, z, 3.1) * 0.35;
            const rise = edgeNear ? -0.03 : (0.54 + rockJagged * 0.88) * heightScale * Math.min(1.6, fd * 0.68);
            const dark = edgeNear ? 0.72 : Math.max(0.22, 0.58 - fd * 0.1 + (rockJagged - 0.5) * 0.16);
            return f(x, z, gy + rise, dark, 1.0);
          };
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

      // 3) Tường thành / kè đá / mặt cắt đất rừng Củ Chi (WALL_KIND_HIGH / WALL_KIND_LOW)
      const topPt = (x, z) => {
        const h = map.wallHeightAt(x, z, wk);
        return [x, h, z, x, -z, dapple(x, z) * (wk === WALL_KIND_LOW ? 0.78 : isCutaway ? 0.82 : 0.92), 0];
      };
      quad(top, UP, topUv, [topPt(x0, z1), topPt(x1, z1), topPt(x1, z0), topPt(x0, z0)], false);
      if (fd <= 2.4 && !isCutaway) {
        quad(floor, null, floorUv, [f(x0, z1), f(x1, z1), f(x1, z0), f(x0, z0)], true);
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
      if (nwk === WALL_KIND_JUNGLE || nwk === WALL_KIND_ABYSS) continue;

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
            const shade = 0.28 + 0.72 * Math.min(1, relY / FOOT);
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
    const outerShade = isCutaway ? 0.68 : hasPrimeval ? 0.14 : 0.85;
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
  return group;
}
