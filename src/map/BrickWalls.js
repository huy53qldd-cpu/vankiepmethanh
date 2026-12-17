import * as THREE from 'three';
import { camera } from '../data/render.json';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Dựng sàn (pha trộn mượt giữa Gạch nung cổ vỡ và Đất bùn rễ rừng già Cúc Phương) cùng hệ vách đa dạng:
// - WALL_KIND_HIGH: Tường thành gạch cổ cao thấp gập ghềnh như phế tích đổ vỡ thật (không phẳng lì như hộp).
// - WALL_KIND_LOW: Tường thành sập thấp (0.58m - 1.12m) nhìn xuyên qua sang các ngách rừng âm u phía sau.
// - WALL_KIND_JUNGLE: Không xây tường gạch! Bờ đất rừng đen nhô nhẹ nối liền vào thảm đại ngàn nguyên sinh.
// - WALL_KIND_ABYSS: Vực sương tử khí sụt sâu quanh Huyệt Boss lộ thiên 46m (không có tường chắn tầm mắt).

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
}) {
  const { W, H, ts, maze } = map;
  const hasPrimeval = !!maze.wallKind;
  const warm = new THREE.Color(lamp.color);
  const make = () => ({ p: [], n: [], uv: [], c: [], w: [], i: [] });
  let floor, wall, top;
  let close = [];
  const [yaw, pitch] = [camera.yaw, camera.pitch].map(THREE.MathUtils.degToRad);
  const view = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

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
    // Nén mềm vùng sáng sát chân cột đèn để ánh lửa tỏa rộng sáng rõ trên đất đá mà gạch/đá tuyệt đối không bị cháy lóa!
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
  // Bóng tán rừng già cổ thụ đổ loang lổ nhiều tầng xuống nền đất (chỗ tối sâu âm u, chỗ lọt vệt trăng lạnh)
  const dapple = (x, z) => {
    const macro = noise(x, z, 7.5) * 0.65 + noise(x + 19.4, z + 41.2, 2.8) * 0.35;
    return Math.max(0.28, 1 + patch * (macro * 2.1 - 1.08));
  };

  // Nội suy mượt độ hoang dã (0 = gạch thành cổ, 1 = đất bùn rễ rừng nguyên sinh) tại tọa độ thế giới (x, z)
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
    // Các mảng đất bùn & rễ đa xâm lấn tự nhiên ngay cả vào lòng sân gạch vỡ, xóa sạch cảm giác nền gạch lặp đều
    const invasion = (noise(x + 13, z + 29, 5.2) - 0.38) * 0.62 + (noise(x * 1.4 + 7, z * 1.4, 2.1) - 0.5) * 0.24;
    return Math.max(0, Math.min(1, base + invasion));
  };

  // Độ cao bờ thành gập ghềnh tự nhiên liên tục tại điểm (x, z) để các mảnh tường khớp khít đỉnh không hở khe
  const wallKindOf = (tx, tz) => {
    if (tx < 0 || tz < 0 || tx >= W || tz >= H) return hasPrimeval ? WALL_KIND_JUNGLE : 1;
    if (!hasPrimeval) return 1;
    return maze.wallKind[tz * W + tx] || 1;
  };

  map.wallHeightAt = (x, z, kindOverride = 0) => {
    if (!hasPrimeval) return height;
    const tx = Math.max(0, Math.min(W - 1, Math.floor(x / ts)));
    const tz = Math.max(0, Math.min(H - 1, Math.floor(z / ts)));
    const k = kindOverride || wallKindOf(tx, tz);
    const jag = noise(x + 5.3, z + 11.7, 2.9) * 0.65 + noise(x * 1.7, z * 1.7, 1.4) * 0.35;
    if (k === WALL_KIND_ABYSS) return -1.85;
    if (k === WALL_KIND_JUNGLE) return 0.52 + jag * 0.62;
    if (k === WALL_KIND_LOW) return 0.56 + jag * 0.58;
    return height * (0.76 + jag * 0.46);
  };

  function quad(o, n, uv, pts) {
    const k = o.p.length / 3;
    for (const [x, y, z, u, v, s, wVal = 0] of pts) {
      o.p.push(x, y, z);
      o.n.push(...n);
      o.uv.push(u / uv, v / uv);
      o.w.push(wVal);
      o.c.push(...(o === top ? [s, s, s] : o === floor ? floorLight(x, z, s) : light(x, y, z, n, s, 0)));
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
  const floorLight = (x, z, mult = 1) => {
    if (mult !== 1) {
      const wetGloss = lamp.gloss * (0.08 + 0.92 * wildAt(x, z));
      return mossy(x, z, light(x, 0, z, UP, corner(x, z) * dapple(x, z) * mult, wetGloss));
    }
    const key = x * 8192 + z;
    if (!lit.has(key)) {
      const wetGloss = lamp.gloss * (0.08 + 0.92 * wildAt(x, z));
      lit.set(key, mossy(x, z, light(x, 0, z, UP, corner(x, z) * dapple(x, z), wetGloss)));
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
    const f = (x, z, y = 0, shade = 1, wOverride = null) => [
      x,
      y,
      z,
      x,
      -z,
      shade,
      wOverride !== null ? wOverride : wildAt(x, z),
    ];

    if (map.isWallTile(tx, tz)) {
      const wk = wallKindOf(tx, tz);
      const fd = floorDistTiles(tx, tz, 3);

      // 1) Vực sương tử khí quanh Huyệt Boss (WALL_KIND_ABYSS): sụt hẳn xuống hố sâu đen thẫm, tuyệt đối KHÔNG dựng tường che!
      if (wk === WALL_KIND_ABYSS) {
        if (fd <= 2.6) {
          const abyssY = (x, z) => {
            const nearFloor = !map.isWallAt(x - 0.35, z) || !map.isWallAt(x + 0.35, z) || !map.isWallAt(x, z - 0.35) || !map.isWallAt(x, z + 0.35);
            return nearFloor ? -0.04 : -1.85 - noise(x, z, 2.2) * 0.7;
          };
          const pt = (x, z) => {
            const y = abyssY(x, z);
            const sh = y < -0.5 ? 0.08 : 0.48;
            return f(x, z, y, sh, 1.0);
          };
          quad(floor, UP, floorUv, [pt(x0, z1), pt(x1, z1), pt(x1, z0), pt(x0, z0)]);
        }
        return;
      }

      // 2) Rừng già & gờ đất đá hoang vu (WALL_KIND_JUNGLE): KHÔNG dựng tường gạch vuông!
      // Đắp gờ đất đá vôi gồ ghề & rễ đa thoai thoải từ mép đường mòn nhô lên giữa đại ngàn
      if (wk === WALL_KIND_JUNGLE) {
        if (fd <= 3.4) {
          const bankPt = (x, z) => {
            const edgeNear =
              !map.isWallAt(x - 0.4, z) ||
              !map.isWallAt(x + 0.4, z) ||
              !map.isWallAt(x, z - 0.4) ||
              !map.isWallAt(x, z + 0.4);
            const rockJagged = noise(x * 1.35 + 17, z * 1.35 + 9, 1.8) * 0.65 + noise(x, z, 3.1) * 0.35;
            const h = edgeNear ? 0.03 : (0.52 + rockJagged * 0.86) * Math.min(1.45, fd * 0.62);
            const dark = edgeNear ? 0.74 : Math.max(0.18, 0.56 - fd * 0.11 + (rockJagged - 0.5) * 0.16);
            return f(x, z, h, dark, 1.0);
          };
          const xm = (x0 + x1) * 0.5;
          const zm = (z0 + z1) * 0.5;
          for (const [ax, az, bx, bz] of [
            [x0, z0, xm, zm],
            [xm, z0, x1, zm],
            [x0, zm, xm, z1],
            [xm, zm, x1, z1],
          ]) {
            quad(floor, UP, floorUv, [bankPt(ax, bz), bankPt(bx, bz), bankPt(bx, az), bankPt(ax, az)]);
          }
        }
        return;
      }

      // 3) Tường thành cổ cao gập ghềnh (WALL_KIND_HIGH) hoặc Tường sập lở thấp (WALL_KIND_LOW):
      const topPt = (x, z) => {
        const h = hasPrimeval ? map.wallHeightAt(x, z, wk) : height;
        return [x, h, z, x, -z, dapple(x, z) * (wk === WALL_KIND_LOW ? 0.78 : 0.92), 0];
      };
      quad(top, UP, topUv, [topPt(x0, z1), topPt(x1, z1), topPt(x1, z0), topPt(x0, z0)]);
      if (fd <= 2.4) {
        quad(floor, UP, floorUv, [f(x0, z1), f(x1, z1), f(x1, z0), f(x0, z0)]);
      }
      return;
    }

    // Ô sàn đi được: chia mịn để ăn ánh lửa trụ biểu, bóng đổ tán lá & pha trộn mượt gạch vỡ <-> đất rừng già
    for (let x = x0; x < x1; x += STEP) {
      for (let z = z0; z < z1; z += STEP) {
        quad(floor, UP, floorUv, [
          f(x, z + STEP),
          f(x + STEP, z + STEP),
          f(x + STEP, z),
          f(x, z),
        ]);
      }
    }

    // Dựng mặt đứng chỉ cho tường gạch thành cổ (HIGH / LOW); bỏ qua JUNGLE (đã có bờ đất tự nhiên) & ABYSS (vách vực sụt)
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (!map.isWallTile(tx + dx, tz + dz)) continue;
      const nwk = wallKindOf(tx + dx, tz + dz);
      if (nwk === WALL_KIND_JUNGLE || nwk === WALL_KIND_ABYSS) continue;

      const [a, b] = dx ? (dx < 0 ? [[x0, z1], [x0, z0]] : [[x1, z0], [x1, z1]]) : dz < 0 ? [[x0, z0], [x1, z0]] : [[x1, z1], [x0, z1]];
      const rows = nwk === WALL_KIND_LOW ? 2 : Math.max(3, Math.round(height / STEP));
      for (let k = 0; k < ts; k += STEP) {
        const k0 = k / ts;
        const k1 = (k + STEP) / ts;
        const xa0 = a[0] + (b[0] - a[0]) * k0;
        const za0 = a[1] + (b[1] - a[1]) * k0;
        const xa1 = a[0] + (b[0] - a[0]) * k1;
        const za1 = a[1] + (b[1] - a[1]) * k1;
        const h0 = hasPrimeval ? map.wallHeightAt(xa0, za0, nwk) : height;
        const h1 = hasPrimeval ? map.wallHeightAt(xa1, za1, nwk) : height;
        for (let r = 0; r < rows; r++) {
          const u0 = r / rows;
          const u1 = (r + 1) / rows;
          const atPt = (px, pz, topH, uFrac) => {
            const y = topH * uFrac;
            const along = (dx || -dz) < 0 ? (dx ? -pz : px) : dx ? pz : -px;
            const shade = 0.28 + 0.72 * Math.min(1, y / FOOT);
            return [px, y, pz, along, wallFit ? uFrac * wallUv : y, shade, 0];
          };
          quad(wall, [-dx, 0, -dz], wallUv, [
            atPt(xa0, za0, h0, u0),
            atPt(xa1, za1, h1, u0),
            atPt(xa1, za1, h1, u1),
            atPt(xa0, za0, h0, u1),
          ]);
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

  // Pha trộn mượt từng viên gạch vỡ chìm vào đất bùn rễ cây rừng già Cúc Phương trong 1 draw-call duy nhất!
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
          `
          #ifdef USE_MAP
            vec4 brickSample = texture2D(map, vMapUv);
            vec4 wildSample = texture2D(uWildMap, vMapUv * 1.18);
            vec4 slateSample = texture2D(uWildMap, vMapUv.yx * 0.62 + vec2(0.37, 0.71));
            float crackBias = (wildSample.g - brickSample.r) * 0.36;
            float wMix = smoothstep(0.08, 0.72, vWild + crackBias);
            // Giảm độ gắt bão hòa gạch còn sót lại (rêu phong lì, không bóng lóa)
            float brickLuma = dot(brickSample.rgb, vec3(0.33, 0.5, 0.17));
            vec3 matteBrick = mix(vec3(brickLuma), brickSample.rgb, 0.62) * uBrickTint;
            // Pha mảng đá phiến / sỏi đá vôi xám rêu hoang vu xen vào đất bùn rừng già (nâng gamma đất bùn để bắt ánh đèn trụ biểu rõ nét!)
            float rockMask = smoothstep(0.46, 0.76, slateSample.r * 0.65 + wildSample.b * 0.55) * smoothstep(0.35, 0.85, vWild);
            vec3 liftedEarth = pow(max(wildSample.rgb, vec3(0.001)), vec3(0.76));
            vec3 earthCol = liftedEarth * uWildTint;
            vec3 liftedSlate = pow(max(slateSample.rgb, vec3(0.001)), vec3(0.74));
            vec3 stoneCol = mix(vec3(dot(liftedSlate, vec3(0.35, 0.38, 0.27))), liftedSlate, 0.38) * (uWildTint * vec3(0.95, 0.98, 1.04)) * 1.18;
            vec3 wildCol = mix(earthCol, stoneCol, rockMask * 0.68);
            diffuseColor.rgb *= mix(matteBrick, wildCol, wMix);
          #endif
          `,
        );
    };
    floorMat.customProgramCacheKey = () => 'vkmt_primeval_floor_v2';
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

  // Vành đai rừng đêm đen thẫm bao quanh ngoài biên bản đồ
  if (edge) {
    floor = make();
    const [X, Z, E] = [W * ts, H * ts, edge];
    const outerY = hasPrimeval ? 0.55 : height;
    const outerShade = hasPrimeval ? 0.14 : 0.85;
    for (const [x0, z0, x1, z1] of [
      [-E, -E, X + E, 0],
      [-E, Z, X + E, Z + E],
      [-E, 0, 0, Z],
      [X, 0, X + E, Z],
    ]) {
      const t = (x, z) => [x, outerY, z, x, -z, outerShade, 1.0];
      quad(hasPrimeval ? floor : top, UP, hasPrimeval ? floorUv : topUv, [t(x0, z1), t(x1, z1), t(x1, z0), t(x0, z0)]);
    }
    if (hasPrimeval) add(floor, floorMat, true);
    else add(top, topMat, false);
  }
  return group;
}
