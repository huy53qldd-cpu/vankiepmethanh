import * as THREE from 'three';
import { WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';
import { hasRoomModel, placeRoomModel } from './RoomModels.js';
import { getLandmarkSpriteTex } from './BiomeDecor.js';
import { buildCoLoaPlants } from './CoLoaPlants.js';

// ============================================================================
// HỒI 2: SÔNG NƯỚC (MAP 11 -> MAP 20 · MẠCH MÁU SÔNG HỒNG · TỤ KHÍ / HOÀNG GIAI)
// Dựng riêng module độc lập để giữ kiến trúc sạch, 60 FPS (InstancedMesh + Static Batching, 1 draw-call mặt nước),
// mỗi Map có đủ 4 dấu ấn độc bản theo ThietKe_HinhAnhMap.md & CotTruyen_50Map.md:
// 1. Mặt nước 3D bám chuẩn ô sông/hào/kênh/biển (WALL_KIND_ABYSS), nổi bọt sóng mép bờ & bao kín chân đảo Huyệt Boss (0% răng cưa đen!).
//    Riêng Map 11 Ngã Ba Bạch Hạc có Shader Hợp Lưu Ba Dòng Sông Ba Màu (Sông Đà Xanh Ngọc · Sông Lô Bạc Lam · Sông Hồng Đỏ Phù Sa)!
// 2. Đại Kỳ Quan trung tâm ("Nhìn là nhớ") kết hợp PBR 2.5D tách nền sạch 100% + bệ đá / cầu tàu 3D tiếp đất liền mạch.
// 3. Hạt không khí & ánh sáng tiến trình thời gian "một ngày từ sáng sớm tới hoàng hôn".
// 4. Cơ chế tương tác thực chiến riêng cho từng tầng.
// ============================================================================

const _tmpV = new THREE.Vector3();

const HOI2_WATER_VERT = [
  'attribute float aDepth;',
  'varying vec2 vUv;',
  'varying float vDepth;',
  'varying vec3 vWorld;',
  'void main() {',
  '  vUv = uv;',
  '  vDepth = aDepth;',
  '  vec4 wp = modelMatrix * vec4(position, 1.0);',
  '  vWorld = wp.xyz;',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}',
].join('\n');

// Xuất màu trong không gian Linear HDR (KHÔNG gọi colorspace_fragment trong RenderTarget của UnrealBloomPass -> 0% cháy sáng trắng lóa!)
const HOI2_WATER_FRAG = [
  'uniform float uTime;',
  'uniform vec3 uDeep;',
  'uniform vec3 uShallow;',
  'uniform vec3 uFoam;',
  'uniform float uSpeed;',
  'varying vec2 vUv;',
  'varying float vDepth;',
  'varying vec3 vWorld;',
  'void main() {',
  '  float depthMask = smoothstep(0.02, 0.24, vDepth);',
  '  if (depthMask < 0.01) discard;',
  '  vec2 flow = vWorld.xz * 0.085 + vec2(-uTime * uSpeed, uTime * uSpeed * 0.62);',
  '  float w1 = sin(flow.x * 3.8 + sin(flow.y * 3.1 + uTime * 1.6)) * 0.5 + 0.5;',
  '  float w2 = cos(flow.x * 6.4 - flow.y * 5.2 - uTime * 2.3) * 0.5 + 0.5;',
  '  float caustic = pow(clamp(w1 * 0.55 + w2 * 0.52, 0.0, 1.0), 2.6);',
  '  float shoreFoam = smoothstep(0.05, 0.24, vDepth) * (1.0 - smoothstep(0.24, 0.48, vDepth)) * (0.4 + 0.45 * w2);',
  '  vec3 col = mix(uShallow, uDeep, smoothstep(0.16, 0.72, vDepth));',
  '  col = mix(col, uFoam, clamp(caustic * 0.26 + shoreFoam * 0.42, 0.0, 0.52));',
  '  gl_FragColor = vec4(col, 0.92 * depthMask);',
  '}',
].join('\n');

// Shader độc bản Linear HDR cho Map 11 Ngã Ba Bạch Hạc: Ba dòng sông ba màu đậm sâu trầm mặc (0% lóa Bloom trắng!)
const BACH_HAC_CONFLUENCE_FRAG = [
  'uniform float uTime;',
  'uniform vec2 uCenter;',
  'varying float vDepth;',
  'varying vec3 vWorld;',
  'void main() {',
  '  float depthMask = smoothstep(0.02, 0.24, vDepth);',
  '  if (depthMask < 0.01) discard;',
  '  vec2 rel = vWorld.xz - uCenter;',
  '  float across = (rel.x - rel.y) * 0.7071;',
  '  float along = (rel.x + rel.y) * 0.7071;',
  '  float swirl = sin(along * 0.16 - uTime * 1.4) * 3.8 + cos(across * 0.22 + uTime * 1.1) * 2.2;',
  '  float kDa = 1.0 - smoothstep(-9.5, -0.8, across + swirl * 0.45);',
  '  float kLo = smoothstep(0.8, 9.5, across + swirl * 0.45);',
  '  float kHong = clamp(1.0 - kDa - kLo, 0.0, 1.0);',
  '  vec2 flow = vWorld.xz * 0.09 + vec2(-uTime * 0.44, uTime * 0.32);',
  '  float w1 = sin(flow.x * 4.0 + sin(flow.y * 3.3 + uTime * 1.8)) * 0.5 + 0.5;',
  '  float w2 = cos(flow.x * 6.8 - flow.y * 5.4 - uTime * 2.5) * 0.5 + 0.5;',
  '  float caustic = pow(clamp(w1 * 0.56 + w2 * 0.52, 0.0, 1.0), 2.5);',
  '  vec3 colDa = mix(vec3(0.012, 0.085, 0.072), vec3(0.028, 0.185, 0.148), w1);',
  '  vec3 colLo = mix(vec3(0.016, 0.068, 0.135), vec3(0.045, 0.165, 0.285), w2);',
  '  vec3 colHong = mix(vec3(0.115, 0.032, 0.016), vec3(0.245, 0.078, 0.038), w1 * 0.6 + w2 * 0.4);',
  '  vec3 col = colDa * kDa + colLo * kLo + colHong * kHong;',
  '  float seamFoam = (1.0 - smoothstep(0.0, 3.0, abs(abs(across + swirl * 0.45) - 4.2))) * 0.22;',
  '  float shoreFoam = smoothstep(0.05, 0.24, vDepth) * (1.0 - smoothstep(0.24, 0.48, vDepth)) * (0.35 + 0.4 * w2);',
  '  vec3 foamCol = mix(vec3(0.36, 0.24, 0.16), vec3(0.22, 0.34, 0.38), (kDa + kLo) * 0.65);',
  '  col = mix(col, foamCol, clamp(caustic * 0.22 + shoreFoam * 0.38 + seamFoam, 0.0, 0.48));',
  '  gl_FragColor = vec4(col, 0.93 * depthMask);',
  '}',
].join('\n');

function makeRingFloor(innerR, outerR, hex, opacity = 0.45) {
  const geo = new THREE.RingGeometry(innerR, outerR, 36);
  geo.rotateX(-Math.PI * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 3;
  return m;
}

export function initHoi2State(d) {
  d.extraWaterMats = [];
  d.hoi2Zones = [];
  d.hoi2Targets = [];
  d.hoi2Geysers = [];
  d.hoi2GeyserTimer = 3.2;
}

// 1 Draw-call duy nhất phủ kín 100% ô sông/hào/kênh/biển (WALL_KIND_ABYSS) + vùng viền ngoài Huyệt Boss -> 0% hố đen răng cưa & giữ cứng 60 FPS!
function addAbyssWaterSheet(d, waterY, deepHex, shallowHex, foamHex, speed = 0.38, isConfluence = false) {
  const cx = d.map.sizeX * 0.5;
  const cz = d.map.sizeZ * 0.5;
  const span = Math.max(d.map.sizeX, d.map.sizeZ) + 36;
  const seg = 112;
  const geo = new THREE.PlaneGeometry(span, span, seg, seg);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const depths = new Float32Array(pos.count);
  const { W, H, ts, maze } = d.map;

  const isAbyssTile = (ttx, ttz) => {
    if (ttx < 0 || ttz < 0 || ttx >= W || ttz >= H) return 1;
    if (!d.map.isWallTile(ttx, ttz)) return 0;
    const wkk = maze.wallKind ? maze.wallKind[ttz * W + ttx] : WALL_KIND_ABYSS;
    return wkk === WALL_KIND_ABYSS ? 1 : 0;
  };

  // Làm mịn trường độ sâu mặt nước qua bộ lọc Gaussian 5x5 + nội suy song tuyến tính để mép bờ sông uốn mượt tự nhiên (0% góc vuông 90°!)
  const gw = W + 4;
  const gh = H + 4;
  let field = new Float32Array(gw * gh);
  for (let gz = 0; gz < gh; gz++) {
    for (let gx = 0; gx < gw; gx++) {
      field[gz * gw + gx] = isAbyssTile(gx - 2, gz - 2);
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(gw * gh);
    for (let gz = 0; gz < gh; gz++) {
      for (let gx = 0; gx < gw; gx++) {
        let sum = 0;
        let wSum = 0;
        for (let dz = -1; dz <= 1; dz++) {
          const nz = Math.max(0, Math.min(gh - 1, gz + dz));
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.max(0, Math.min(gw - 1, gx + dx));
            const w = (dx === 0 ? 2 : 1) * (dz === 0 ? 2 : 1);
            sum += field[nz * gw + nx] * w;
            wSum += w;
          }
        }
        next[gz * gw + gx] = sum / wSum;
      }
    }
    field = next;
  }

  const sampleSmoothWater = (wx, wz) => {
    const fx = Math.max(0, Math.min(gw - 1.001, wx / ts + 1.5));
    const fz = Math.max(0, Math.min(gh - 1.001, wz / ts + 1.5));
    const x0 = Math.floor(fx);
    const z0 = Math.floor(fz);
    const tx = fx - x0;
    const tz = fz - z0;
    const v00 = field[z0 * gw + x0];
    const v10 = field[z0 * gw + x0 + 1];
    const v01 = field[(z0 + 1) * gw + x0];
    const v11 = field[(z0 + 1) * gw + x0 + 1];
    return (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
  };

  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    const wVal = sampleSmoothWater(wx, wz);
    // Mở rộng nhẹ +0.14 để mặt nước luồn mượt vào dưới chân triền đất (đã có Z-buffer bờ đất che tự nhiên -> 0% khe hở!)
    depths[i] = wVal * 0.86 + 0.1 - (1 - wVal) * 0.12;
  }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));

  const bz = maze.bridgeZone;
  const mat = isConfluence
    ? new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uCenter: { value: new THREE.Vector2(bz ? bz.cx : cx, bz ? bz.cz : cz) },
        },
        vertexShader: HOI2_WATER_VERT,
        fragmentShader: BACH_HAC_CONFLUENCE_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color(deepHex).multiplyScalar(0.75) },
          uShallow: { value: new THREE.Color(shallowHex).multiplyScalar(0.68) },
          uFoam: { value: new THREE.Color(foamHex).multiplyScalar(0.46) },
          uSpeed: { value: speed },
        },
        vertexShader: HOI2_WATER_VERT,
        fragmentShader: HOI2_WATER_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

  d.extraWaterMats.push(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, waterY, cz);
  mesh.renderOrder = 2;
  d._markDynamic(mesh);
  d.group.add(mesh);
  return mesh;
}

function addStoneFoundation3D(d, x, topY, z, topR = 2.8, botR = 3.3, height = 1.8, colorHex = 0x46424a) {
  const mat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: colorHex }));
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, height, 8), mat);
  plinth.position.set(x, topY - height * 0.5, z);
  d.group.add(plinth);
  return plinth;
}

function placeLandmarkAtMid(d, spriteId, w, h, yOffset = -0.05, clearRadius = 2.5, opts = {}) {
  const { maze } = d.map;
  const bz = maze.bridgeZone;
  const mx = maze.landmarkCenter ? maze.landmarkCenter.x : d.map.sizeX * 0.52;
  const mz = maze.landmarkCenter ? maze.landmarkCenter.z : d.map.sizeZ * 0.52;

  let lx = mx - 3.6;
  let lz = mz - 3.6;
  let ringX = mx + 1.2;
  let ringZ = mz + 1.2;

  if (bz) {
    const deckHalf = (bz.width + 2.6) * 0.5;
    const sideOff = deckHalf + (opts.extraSideOff ?? 3.6);
    lx = bz.cx + bz.riverDirX * sideOff;
    lz = bz.cz + bz.riverDirZ * sideOff;
    ringX = bz.cx - bz.dirX * 1.4;
    ringZ = bz.cz - bz.dirZ * 1.4;
  } else {
    // Nếu góc (-3.6, -3.6) vướng gờ đất, tự đẩy về chính tâm quảng trường thoáng 100%
    if (d.map.isWallAt(lx, lz) || d.map.isWallAt(lx + 2.2, lz) || d.map.isWallAt(lx, lz - 2.2)) {
      lx = mx;
      lz = mz - 1.8;
    }
  }

  const card = d._addNanoLandmark25D(spriteId, lx, lz, w, h, {
    y: opts.fixedY,
    yOffset,
    yawOffset: opts.yawOffset || 0,
    emissive: opts.emissive || '#221810',
    emissiveIntensity: opts.emissiveIntensity ?? 0.4,
  });
  if (clearRadius > 0 && !bz) {
    d.solidObstacles.push({ x: lx, z: lz, r: clearRadius });
  }
  return { lx, lz, mx, mz, ringX, ringZ, card };
}

function buildPlankBridge3D(d, bz, woodHex = 0x5c3e26, railHex = 0x8a623c) {
  if (!bz) return;
  const woodMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: woodHex }));
  const railMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: railHex }));
  const yaw = Math.atan2(bz.dirX, bz.dirZ);
  // Mở rộng mặt ván cầu phủ kín 100% chiều ngang ô sàn đi được trên cầu để không bao giờ có quái đứng thò chân ra mặt nước!
  const deckW = bz.width + 2.6;
  const deckSpan = bz.span + 1.8;
  const planks = 16;
  for (let i = 0; i < planks; i++) {
    const u = (i / (planks - 1) - 0.5) * deckSpan;
    const px = bz.cx + bz.dirX * u;
    const pz = bz.cz + bz.dirZ * u;
    const py = d._groundY(px, pz);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.18, (deckSpan / planks) * 0.88), woodMat);
    plank.position.set(px, py - 0.03, pz);
    plank.rotation.y = yaw;
    d.group.add(plank);
    if (i % 3 === 0) {
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.15, 7), railMat);
        const rx = px + bz.riverDirX * s * (deckW * 0.46);
        const rz = pz + bz.riverDirZ * s * (deckW * 0.46);
        post.position.set(rx, py + 0.46, rz);
        d.group.add(post);
      }
    }
  }
}

// Đặt một món Cổ Loa (tools/nen_do_vat.mjs) ở nhiều chỗ, chia ô để máy không vẽ món ngoài màn hình
function addCitadelModel(d, id, spots, look) {
  if (!hasRoomModel(id)) return false;
  const mesh = placeRoomModel(id, spots, { color: '#fff4e2', emissive: '#2a1e12', shadow: true, ...look });
  mesh.material = patchWallOcclusion(mesh.material);
  d.group.add(splitInstances(mesh));
  return true;
}

const FENCE_STEP = 3.1; // m, bề ngang một tấm rào
const GATE_SCALE = 1.3; // lối đi giữa hai trụ rộng khoảng 4,7 m

function addCitadelBuildings(d) {
  const { gates, bastions, buildings } = d.map.maze.citadel || {};
  if (!gates) return;
  const spot = ({ x, z, dir }, sink, scale) => ({ x, z, y: d._groundY(x, z) - sink, dx: dir[0], dz: dir[1], scale });
  const real = addCitadelModel(d, 'co_loa_cong_thanh', gates.map((g) => spot(g, 0.12, GATE_SCALE)));
  if (!real) addCitadelModel(d, '2_cong_thanh_da_ong_sap', gates.map((g) => spot(g, 0.06, 1.3)), { color: '#d8c4a4' });
  const [side, r] = real ? [4.0, 1.5] : [3.6, 0.9];
  for (const { x, z, dir } of gates) {
    for (const s of [-1, 1]) d.solidObstacles.push({ x: x - dir[1] * side * s, z: z + dir[0] * side * s, r });
  }

  // Chòi trên 18 ụ, bậc thang quay vào trong thành. Ngọn lửa do FireDecor đặt đúng miệng vạc
  addCitadelModel(d, 'co_loa_u_hoa_hoi', bastions.map((b) => spot({ ...b, dir: b.dir.map((v) => -v) }, 0.3, 1)));

  // Rào cọc nối hai bên mỗi cổng, dò ngang thân thành để đứng đúng đường sống đất
  const fences = [];
  for (const { x, z, dir } of gates) {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const off = s * (7.9 + k * FENCE_STEP);
        let best = null;
        for (let t = -3; t <= 3; t += 0.5) {
          const [px, pz] = [x - dir[1] * off + dir[0] * t, z + dir[0] * off + dir[1] * t];
          const y = d._groundY(px, pz);
          if (!best || y > best.y + 0.02) best = { x: px, z: pz, y };
        }
        if (bastions.some((b) => Math.hypot(b.x - best.x, b.z - best.z) < 4.2)) continue; // nhường chỗ cho chòi
        fences.push({ ...best, y: best.y - 0.3, dx: dir[0], dz: dir[1] });
      }
    }
  }
  addCitadelModel(d, 'co_loa_rao_coc', fences);
  for (const [name, b] of Object.entries(buildings)) addCitadelModel(d, `co_loa_${name}`, [spot(b, 0.08, 1)]);
}

export function buildHoi2Biome(d) {
  const { maze } = d.map;
  const bz = maze.bridgeZone;

  switch (d.biome) {
    // ------------------------------------------------------------------------
    // MAP 11: NGÃ BA BẠCH HẠC (Hành Thủy) — Ba dòng nước ba màu gặp nhau + Bến đò cô lái đò Lam
    // ------------------------------------------------------------------------
    case 'bach_hac': {
      d._buildDragonVeinRibbon([0.12, 0.28, 0.34], [0.36, 0.78, 0.95]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#9ab4be', obEmissive: '#102c38' });
      d._buildAtmosphericMist({ groundHex: '#1c3e48', groundDensity: 0.2, abyssHex: '#102c38', abyssDensity: 0.32, abyssY: -0.18 });
      d._spawnMapMotes(54, 0x8cf0ff, 0.35, 3.4, 0.22, 0.052);

      // 1 Draw-call Shader Hợp Lưu Tam Giang: Sông Đà Xanh Ngọc + Sông Lô Bạc Lam + Sông Hồng Đỏ Phù Sa!
      addAbyssWaterSheet(d, -0.20, '#0e3b46', '#247c8a', '#b8f6ff', 0.42, true);
      buildPlankBridge3D(d, bz, 0x634227, 0x946a40);

      const { ringX, ringZ } = placeLandmarkAtMid(d, 'lm_m11_ben_do_tam_giang', 9.4, 8.6, 0, 2.5, {
        fixedY: -0.18,
        extraSideOff: 3.4,
      });
      const ring = makeRingFloor(3.5, 4.1, 0x4ce8ff, 0.5);
      const ry = d._groundY(ringX, ringZ) + 0.06;
      ring.position.set(ringX, ry, ringZ);
      d._markDynamic(ring);
      d.group.add(ring);
      d.hoi2Zones.push({ kind: 'sanctuary', x: ringX, z: ringZ, radius: 4.3, ring });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 12: BÃI BỒI CHÔN LÀNG (Hành Thổ) — Mái đình cổ nhô lên khỏi đồi cát phù sa + Hố cát lún xoáy
    // ------------------------------------------------------------------------
    case 'bai_boi_chon_lang': {
      d._buildDragonVeinRibbon([0.36, 0.24, 0.08], [0.92, 0.66, 0.22]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#bda074', obEmissive: '#38220c' });
      d._buildAtmosphericMist({ groundHex: '#4a361e', groundDensity: 0.22, abyssHex: '#2e1e0e', abyssDensity: 0.36, abyssY: -0.18 });
      d._spawnMapMotes(56, 0xffd27a, 0.25, 3.2, 0.18, 0.048);

      addAbyssWaterSheet(d, -0.22, '#472515', '#854a2c', '#f0bf96', 0.26);
      placeLandmarkAtMid(d, 'lm_m12_mai_dinh_chon_cat', 11.2, 8.3, -0.12, 2.9);

      for (const sp of d._sampleFloorSpots(6, 2.6, 20.0, true)) {
        const sy = d._groundY(sp.x, sp.z) + 0.04;
        const ring = makeRingFloor(1.8, 2.95, 0xe6a23c, 0.36);
        ring.position.set(sp.x, sy, sp.z);
        d._markDynamic(ring);
        d.group.add(ring);
        d.hoi2Zones.push({ kind: 'quicksand', x: sp.x, z: sp.z, radius: 2.95, ring });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 13: BÃI DÂU TƠ TRẮNG (Hành Mộc) — Đại Kén Tằm to bằng ngôi nhà + Kén Linh Khí chém vỡ thả bướm ngọc
    // ------------------------------------------------------------------------
    case 'bai_dau_to_trang': {
      d._buildDragonVeinRibbon([0.14, 0.34, 0.2], [0.46, 0.95, 0.64]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#9eb8a0', obEmissive: '#143220' });
      d._buildAtmosphericMist({ groundHex: '#264234', groundDensity: 0.22, abyssHex: '#10241c', abyssDensity: 0.36, abyssY: -0.18 });
      d._spawnMapMotes(58, 0xd8ffe8, 0.35, 3.8, 0.24, 0.055);

      addAbyssWaterSheet(d, -0.22, '#10342c', '#266654', '#b8f2de', 0.26);
      placeLandmarkAtMid(d, 'lm_m13_ken_tam_khong_lo', 8.8, 9.1, -0.08, 2.7);

      const cocoonGeo = new THREE.SphereGeometry(0.62, 12, 10);
      cocoonGeo.scale(0.82, 1.32, 0.82);
      for (const sp of d._sampleFloorSpots(6, 2.4, 19.0, false)) {
        const sy = d._groundY(sp.x, sp.z);
        const cocoonMat = patchWallOcclusion(
          new THREE.MeshLambertMaterial({ color: 0xf0f4f8, emissive: 0x3a6e54, emissiveIntensity: 0.55 }),
        );
        const mesh = new THREE.Mesh(cocoonGeo, cocoonMat);
        mesh.position.set(sp.x, sy + 0.78, sp.z);
        mesh.rotation.z = 0.14;
        const ring = makeRingFloor(1.15, 1.48, 0x7effb8, 0.45);
        ring.position.set(sp.x, sy + 0.05, sp.z);
        d._markDynamic(mesh);
        d._markDynamic(ring);
        d.group.add(mesh, ring);
        d.hoi2Targets.push({ kind: 'cocoon', x: sp.x, z: sp.z, cd: 0, mesh, ring });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 14: THÀNH CỔ LOA (Hành Kim) — Nỏ Thần Liên Châu trên thành xoáy ốc + Trụ Lẫy Nỏ Đồng tự động bắn tên
    // ------------------------------------------------------------------------
    case 'thanh_co_loa': {
      d._buildDragonVeinRibbon([0.36, 0.28, 0.1], [0.98, 0.8, 0.34]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#b8946e', obEmissive: '#3a240e' });
      d._buildAtmosphericMist({ groundHex: '#382a1e', groundDensity: 0.18, abyssHex: '#102c34', abyssDensity: 0.34, abyssY: -0.16 });
      d._spawnMapMotes(54, 0xffe082, 0.4, 3.8, 0.22, 0.05);

      // Hào nước thành ốc Cổ Loa xanh ngọc bao trọn chân thành & hào quanh Nội Thành Boss (0% hố đen!)
      addAbyssWaterSheet(d, -0.18, '#2c6a66', '#4f9a8c', '#c4efe2', 0.3);
      addCitadelBuildings(d);
      if (d.map.maze.citadel) d.group.add(buildCoLoaPlants(d.map, getLandmarkSpriteTex('co_loa_cay')));
      placeLandmarkAtMid(d, 'lm_m14_no_than_co_loa', 10.2, 9.2, -0.06, 2.7, { emissive: '#281c0e', emissiveIntensity: 0.42 });

      const pedestalGeo = new THREE.CylinderGeometry(0.48, 0.62, 0.85, 8);
      const bowArmGeo = new THREE.BoxGeometry(1.55, 0.12, 0.22);
      for (const sp of d._sampleFloorSpots(5, 2.6, 21.0, false)) {
        const sy = d._groundY(sp.x, sp.z);
        const bronzeMat = patchWallOcclusion(
          new THREE.MeshStandardMaterial({ color: 0xd6a246, emissive: 0x4a2e08, metalness: 0.65, roughness: 0.32 }),
        );
        const grp = new THREE.Group();
        grp.position.set(sp.x, sy, sp.z);
        const base = new THREE.Mesh(pedestalGeo, bronzeMat);
        base.position.y = 0.42;
        const arm = new THREE.Mesh(bowArmGeo, bronzeMat);
        arm.position.y = 0.96;
        grp.add(base, arm);
        const ring = makeRingFloor(1.25, 1.6, 0xffd166, 0.48);
        ring.position.set(sp.x, sy + 0.05, sp.z);
        d._markDynamic(grp);
        d._markDynamic(ring);
        d.group.add(grp, ring);
        d.hoi2Targets.push({ kind: 'crossbow', x: sp.x, z: sp.z, cd: 0, mesh: grp, ring });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 15: LÀNG GỐM BÁT TRÀNG (Hành Hỏa) — Lò Gốm Bầu hình thân Rồng + Bình Gốm Trấn Hồn nổ mảnh men lửa
    // ------------------------------------------------------------------------
    case 'gom_bat_trang': {
      d._buildDragonVeinRibbon([0.45, 0.12, 0.04], [1.0, 0.42, 0.12]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#b47864', obEmissive: '#4a1608' });
      d._buildAtmosphericMist({ groundHex: '#3e1c14', groundDensity: 0.18, abyssHex: '#2c120a', abyssDensity: 0.36, abyssY: -0.18 });
      d._spawnMapMotes(58, 0xff8a3d, 0.3, 4.0, 0.34, 0.055);

      // Sông Hồng chở gốm đỏ phù sa bao quanh bến lò gốm
      addAbyssWaterSheet(d, -0.20, '#4c1e14', '#92442a', '#f6c098', 0.36);
      placeLandmarkAtMid(d, 'lm_m15_lo_gom_rong', 11.2, 10.0, -0.06, 3.0, { emissive: '#381408', emissiveIntensity: 0.46 });

      const jarGeo = new THREE.CylinderGeometry(0.34, 0.48, 1.05, 12);
      for (const sp of d._sampleFloorSpots(6, 2.8, 19.5, false)) {
        const sy = d._groundY(sp.x, sp.z);
        const jarMat = patchWallOcclusion(
          new THREE.MeshStandardMaterial({ color: 0xdce8f8, emissive: 0x8a3210, emissiveIntensity: 0.55, roughness: 0.32 }),
        );
        const mesh = new THREE.Mesh(jarGeo, jarMat);
        mesh.position.set(sp.x, sy + 0.52, sp.z);
        const ring = makeRingFloor(1.1, 1.45, 0xff6b2b, 0.46);
        ring.position.set(sp.x, sy + 0.05, sp.z);
        d._markDynamic(mesh);
        d._markDynamic(ring);
        d.group.add(mesh, ring);
        d.hoi2Targets.push({ kind: 'kiln_jar', x: sp.x, z: sp.z, cd: 0, mesh, ring });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 16: ĐÊ VỠ (Hành Thổ) — Tượng Trâu Đá Trấn Thủy khổng lồ chặn lũ xoáy sông Hồng
    // ------------------------------------------------------------------------
    case 'de_vo': {
      d._buildDragonVeinRibbon([0.38, 0.22, 0.08], [0.95, 0.62, 0.2]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#98826e', obEmissive: '#341c0e' });
      d._buildAtmosphericMist({ groundHex: '#3a281e', groundDensity: 0.22, abyssHex: '#2c140c', abyssDensity: 0.38, abyssY: -0.18 });
      d._spawnMapMotes(56, 0xf2b476, 0.3, 3.6, 0.28, 0.052);

      addAbyssWaterSheet(d, -0.18, '#541e12', '#9e462a', '#ffd4b0', 0.68);
      buildPlankBridge3D(d, bz, 0x593d28, 0x846244);

      const { lx, lz, ringX, ringZ } = placeLandmarkAtMid(d, 'lm_m16_trau_da_tran_thuy', 9.8, 9.4, 0, 2.8, {
        fixedY: 0.12,
        extraSideOff: 3.4,
      });
      addStoneFoundation3D(d, lx, 0.16, lz, 3.2, 3.8, 1.8, 0x56463a);
      const ring = makeRingFloor(4.0, 4.65, 0xffbe55, 0.5);
      const ry = d._groundY(ringX, ringZ) + 0.06;
      ring.position.set(ringX, ry, ringZ);
      d._markDynamic(ring);
      d.group.add(ring);
      d.hoi2Zones.push({ kind: 'buffalo', x: ringX, z: ringZ, radius: 5.2, ring });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 17: ĐẦM DẠ TRẠCH (Hành Mộc) — Nón Lá & Cây Gậy Thần Chử Đồng Tử giữa đầm lau sậy mù sương
    // ------------------------------------------------------------------------
    case 'dam_da_trach': {
      d._buildDragonVeinRibbon([0.1, 0.34, 0.24], [0.38, 0.96, 0.72]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#7ea290', obEmissive: '#102e24' });
      d._buildAtmosphericMist({ groundHex: '#24463c', groundDensity: 0.28, abyssHex: '#0e2822', abyssDensity: 0.42, abyssY: -0.18 });
      d._spawnMapMotes(62, 0x8effd8, 0.3, 3.5, 0.2, 0.052);

      addAbyssWaterSheet(d, -0.20, '#0c2c24', '#1f5c4c', '#9cf2d8', 0.22);
      const { lx, lz } = placeLandmarkAtMid(d, 'lm_m17_non_gay_da_trach', 8.6, 11.0, -0.06, 2.5);
      const ring = makeRingFloor(4.2, 4.85, 0x5effc8, 0.52);
      const ry = d._groundY(lx + 2.6, lz + 2.6) + 0.06;
      ring.position.set(lx + 2.6, ry, lz + 2.6);
      d._markDynamic(ring);
      d.group.add(ring);
      d.hoi2Zones.push({ kind: 'immortal_staff', x: lx + 2.6, z: lz + 2.6, radius: 5.4, ring });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 18: CHỢ ĐÊM PHỐ HIẾN (Hành Hỏa) — Tháp Đèn Kéo Quân khổng lồ xoay vòng hỏa vũ
    // ------------------------------------------------------------------------
    case 'cho_dem_pho_hien': {
      d._buildDragonVeinRibbon([0.46, 0.1, 0.16], [1.0, 0.38, 0.22]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#9e7c86', obEmissive: '#44121c' });
      d._buildAtmosphericMist({ groundHex: '#381624', groundDensity: 0.18, abyssHex: '#1c1228', abyssDensity: 0.34, abyssY: -0.18 });
      d._spawnMapMotes(62, 0xff7848, 0.35, 4.2, 0.28, 0.056);

      // Kênh thương cảng Phố Hiến nước tím chàm chiều muộn phản chiếu ánh đèn hoa đăng cam vàng!
      addAbyssWaterSheet(d, -0.20, '#12182c', '#2e3858', '#ffb06e', 0.28);
      buildPlankBridge3D(d, bz, 0x4c3a44, 0xa8382c);

      const { lx, lz, ringX, ringZ } = placeLandmarkAtMid(d, 'lm_m18_thap_den_keo_quan', 7.6, 12.6, 0, 2.5, {
        fixedY: 0.22,
        extraSideOff: 3.4,
      });
      // Bệ đá bát giác 3D cắm sâu xuống lòng kênh Phố Hiến để chân Tháp Đèn Kéo Quân liền khối 100%, 0% khe hở!
      addStoneFoundation3D(d, lx, 0.26, lz, 3.0, 3.5, 2.0, 0x4e4652);
      const ring = makeRingFloor(2.8, 3.45, 0xff5e2b, 0.55);
      const ry = d._groundY(ringX, ringZ) + 0.06;
      ring.position.set(ringX, ry, ringZ);
      d._markDynamic(ring);
      d.group.add(ring);
      d.hoi2Targets.push({ kind: 'carousel_lantern', x: ringX, z: ringZ, cd: 0, mesh: null, ring });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 19: BẾN BÌNH THAN · LỤC ĐẦU GIANG (Hành Kim) — Đại Soái Thuyền Đông A & Đài Trống Trận Hội Thề
    // ------------------------------------------------------------------------
    case 'luc_dau_giang': {
      d._buildDragonVeinRibbon([0.4, 0.26, 0.1], [1.0, 0.82, 0.32]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#9e968e', obEmissive: '#3c2212' });
      d._buildAtmosphericMist({ groundHex: '#3c2022', groundDensity: 0.18, abyssHex: '#18242e', abyssDensity: 0.34, abyssY: -0.18 });
      d._spawnMapMotes(58, 0xffcf6e, 0.35, 3.9, 0.25, 0.054);

      // Sáu nhánh sông Lục Đầu Giang xanh thẫm phản chiếu ráng chiều vàng cam rực rỡ!
      addAbyssWaterSheet(d, -0.20, '#122634', '#2c5468', '#ffc67a', 0.44);
      buildPlankBridge3D(d, bz, 0x4c3422, 0xc8963e);

      const { ringX, ringZ } = placeLandmarkAtMid(d, 'lm_m19_soai_thuyen_binh_than', 11.4, 10.0, 0, 3.0, {
        fixedY: -0.24,
        extraSideOff: 4.5,
      });
      const ring = makeRingFloor(3.2, 3.85, 0xffd166, 0.55);
      const ry = d._groundY(ringX, ringZ) + 0.07;
      ring.position.set(ringX, ry, ringZ);
      d._markDynamic(ring);
      d.group.add(ring);
      d.hoi2Targets.push({ kind: 'war_drum', x: ringX, z: ringZ, cd: 0, mesh: null, ring });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 20: CỬA BIỂN NGƯ TINH (Hành Thủy — Đại Boss Hồi 2) — Cổng Hàm Cá Khổng Lồ & Vòi Rồng Phù Sa
    // ------------------------------------------------------------------------
    case 'cua_bien_ngu_tinh': {
      d._buildDragonVeinRibbon([0.42, 0.14, 0.12], [0.24, 0.88, 1.0]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#88a8be', obEmissive: '#14425c' });
      d._buildAtmosphericMist({ groundHex: '#1c3c52', groundDensity: 0.2, abyssHex: '#102c40', abyssDensity: 0.36, abyssY: -0.14 });
      d._spawnMapMotes(68, 0x74eeff, 0.35, 4.4, 0.32, 0.058);

      // Biển Đông giao cắt phù sa sông Hồng cuộn sóng trắng xóa ôm kín chân ghềnh đá đảo Boss (0% tam giác đen!)
      addAbyssWaterSheet(d, -0.18, '#0c2b44', '#24688e', '#bdf5ff', 0.58);
      const bc = maze.bossCrater;
      const gx = bc ? bc.cx : d.map.sizeX * 0.24;
      const gz = bc ? bc.cz + bc.radius + 2.4 : d.map.sizeZ * 0.35;
      d._addNanoLandmark25D('lm_m20_cong_ham_ngu_tinh', gx, gz, 11.6, 11.2, {
        yOffset: -0.12,
        emissive: '#1c384a',
        emissiveIntensity: 0.5,
      });

      const spots = d._sampleFloorSpots(4, 2.5, 19.0, false);
      if (bc) spots.push({ x: bc.cx + 6.5, z: bc.cz + 4.5 }, { x: bc.cx - 6.5, z: bc.cz - 3.5 });
      for (const sp of spots) {
        const sy = d._groundY(sp.x, sp.z) + 0.05;
        const ring = makeRingFloor(1.6, 2.25, 0x3ce8ff, 0.46);
        ring.position.set(sp.x, sy, sp.z);
        d._markDynamic(ring);
        d.group.add(ring);
        d.hoi2Geysers.push({ x: sp.x, z: sp.z, warnT: 0, ring });
      }
      return true;
    }

    default:
      return false;
  }
}

export function onHoi2PlayerAttack(d, playerPos, reach) {
  const g = d.gameRef;
  if (!g || !d.hoi2Targets?.length) return;
  const p = g.player;

  for (const tg of d.hoi2Targets) {
    if (tg.cd > 0) continue;
    const hitRange = tg.kind === 'carousel_lantern' || tg.kind === 'war_drum' ? reach + 3.8 : reach + 1.6;
    if (Math.hypot(tg.x - playerPos.x, tg.z - playerPos.z) > hitRange) continue;

    const ty = d._groundY(tg.x, tg.z);
    const origin = new THREE.Vector3(tg.x, ty + 0.4, tg.z);

    if (tg.kind === 'cocoon') {
      tg.cd = 7.5;
      if (tg.mesh) tg.mesh.scale.set(0.55, 0.35, 0.55);
      g.vfx.play('len_tang', { element: 'moc', origin, radius: 2.5, live: false });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, 'moc', 5.8, 0.82, 0.65, ty);
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
      g.ui?.toast('Phá Kén Tằm Linh Khí — Giải phóng bướm ngọc hồi 12% Sinh lực & chấn thương tà trùng!');
      for (const m of g.monsters) {
        if (!m.dead && Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= 5.8) {
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(18, p.atk * 1.25), true, 'moc', _tmpV);
        }
      }
    } else if (tg.kind === 'crossbow') {
      tg.cd = 4.2;
      g.vfx.play('len_tang', { element: 'kim', origin, radius: 2.4, live: false });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, 'kim', 6.2, 0.85, 0.65, ty);
      g.ui?.toast('Kích hoạt Lẫy Nỏ Thần Cổ Loa — Vạn tiễn đồng xuyên phá mục tiêu quanh thành!');
      let shots = 0;
      for (const m of g.monsters) {
        if (m.dead || shots >= 6) continue;
        if (Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= 9.2) {
          shots++;
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(22, p.atk * 1.38), true, 'kim', _tmpV);
          d._spawnArcBeam(
            new THREE.Vector3(tg.x, ty + 1.05, tg.z),
            new THREE.Vector3(m.pos.x, (m.pos.y || 0) + m.height * 0.55, m.pos.z),
            0xffd166,
          );
        }
      }
    } else if (tg.kind === 'kiln_jar') {
      tg.cd = 8.0;
      if (tg.mesh) tg.mesh.visible = false;
      g.vfx.play('hoa_an_no', { element: 'hoa', origin, radius: 2.8, range: 1.4 });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, 'hoa', 6.4, 0.88, 0.72, ty);
      g.ui?.toast('Vỡ Bình Gốm Trấn Hồn Bát Tràng — Mảnh men lửa bùng nổ thiêu đốt yêu tà!');
      for (const m of g.monsters) {
        if (!m.dead && Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= 6.2) {
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(24, p.atk * 1.45), true, 'hoa', _tmpV);
          m.status?.apply('hoa', p.combat);
        }
      }
    } else if (tg.kind === 'carousel_lantern') {
      tg.cd = 5.0;
      g.vfx.play('hoa_an_no', { element: 'hoa', origin, radius: 3.6, range: 1.8 });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, 'hoa', 7.8, 0.9, 0.75, ty);
      g.ui?.toast('Tháp Đèn Kéo Quân Phố Hiến xoay tít — Vòng Hỏa Vũ thiêu rụi tà ma!');
      for (const m of g.monsters) {
        if (!m.dead && Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= 8.2) {
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(26, p.atk * 1.42), true, 'hoa', _tmpV);
          m.status?.apply('hoa', p.combat);
        }
      }
    } else if (tg.kind === 'war_drum') {
      tg.cd = 5.2;
      g.vfx.play('len_tang', { element: 'kim', origin, radius: 3.5, live: false });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, 'kim', 8.2, 0.9, 0.75, ty);
      g.vfx.emitSound?.('ren', 'burst', origin);
      g.ui?.toast('Trống Trận Đông A Bình Than vang dội — Sóng Kim Quang chấn choáng & phá giáp toàn quân địch!');
      for (const m of g.monsters) {
        if (!m.dead && Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= 8.5) {
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(24, p.atk * 1.35), true, 'kim', _tmpV);
          m.status?.apply('kim', p.combat);
          if (!m.boss) m.ccT = Math.max(m.ccT || 0, 2.5);
        }
      }
    }
  }
}

export function updateHoi2Biome(d, dt, game) {
  for (const mat of d.extraWaterMats) mat.uniforms.uTime.value = d.time;

  const p = game.player;
  for (const z of d.hoi2Zones) {
    z.ring.rotation.z = d.time * (z.kind === 'quicksand' ? -1.4 : 0.75);
    const inside = !p.dead && Math.hypot(p.pos.x - z.x, p.pos.z - z.z) <= z.radius;
    if (!inside) continue;

    if (z.kind === 'sanctuary') {
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.045 * dt);
      if (p.maxMp > 0 && p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.08 * dt);
      p.biomeMoveMul = Math.max(p.biomeMoveMul, 1.18);
      d._toastOnce('Bến Đò Cô Lái Đò Lam — Dòng Tam Giang thanh sạch hồi phục Sinh lực & Linh lực!');
    } else if (z.kind === 'quicksand') {
      if (p.dashActiveT <= 0) {
        p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.58);
        d._toastOnce('Hố Cát Lún Bãi Bồi — Dùng Lướt Tàn Ảnh để vọt qua xoáy cát!');
      }
    } else if (z.kind === 'buffalo') {
      p.biomeAtkMul = Math.max(p.biomeAtkMul, 1.24);
      p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.22);
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.03 * dt);
      d._toastOnce('Hào Quang Trâu Đá Trấn Thủy — Vững như bàn thạch, tăng 24% Công & 22% Bạo kích!');
    } else if (z.kind === 'immortal_staff') {
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * dt);
      p.biomeMoveMul = Math.max(p.biomeMoveMul, 1.22);
      p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.25);
      d._toastOnce('Tiên Khí Gậy Thần Chử Đồng Tử — Xua tan sương độc Dạ Trạch, hồi máu & tăng thân pháp!');
    }
  }

  for (const tg of d.hoi2Targets) {
    if (tg.cd > 0) {
      tg.cd = Math.max(0, tg.cd - dt);
      if (tg.cd === 0) {
        if (tg.mesh) {
          tg.mesh.visible = true;
          if (tg.kind === 'cocoon') tg.mesh.scale.set(1, 1, 1);
        }
      }
    }
    tg.ring.material.opacity = tg.cd > 0 ? 0.12 : 0.44 + 0.14 * Math.sin(d.time * 3.8);
    if (tg.kind === 'crossbow' && tg.mesh) tg.mesh.rotation.y = Math.sin(d.time * 1.2) * 0.45;
  }

  if (d.hoi2Geysers.length && !p.dead) {
    d.hoi2GeyserTimer -= dt;
    if (d.hoi2GeyserTimer <= 0) {
      d.hoi2GeyserTimer = 3.6;
      let nearest = d.hoi2Geysers[0];
      let bestD = Infinity;
      for (const gy of d.hoi2Geysers) {
        const dist = Math.hypot(gy.x - p.pos.x, gy.z - p.pos.z);
        if (dist < bestD) [bestD, nearest] = [dist, gy];
      }
      if (bestD < 26) nearest.warnT = 1.2;
    }
    for (const gy of d.hoi2Geysers) {
      if (gy.warnT > 0) {
        gy.warnT -= dt;
        gy.ring.material.opacity = 0.86;
        gy.ring.scale.setScalar(1 + 0.22 * Math.sin(d.time * 22));
        if (gy.warnT <= 0) {
          gy.ring.scale.setScalar(1);
          const y = d._groundY(gy.x, gy.z);
          const pos = new THREE.Vector3(gy.x, y, gy.z);
          game.vfx.play('bay_cot_thuy', { element: 'thuy', origin: pos, radius: 1.8 });
          game.elementalWake?.flashFloorPool(gy.x, gy.z, 'thuy', 4.6, 0.85, 0.65, y);
          for (const m of game.monsters) {
            if (!m.dead && Math.hypot(m.pos.x - gy.x, m.pos.z - gy.z) <= 2.6) {
              m.takeHit(Math.max(22, p.atk * 1.25), true, 'thuy');
            }
          }
          if (!p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - gy.x, p.pos.z - gy.z) <= 2.3) {
            game.hurtPlayer(22, 0.42);
            d._toastOnce('Vòi Rồng Thủy Lôi Cửa Biển — Lướt Tàn Ảnh thoát khỏi mắt nước xoáy!');
          }
        }
      } else {
        gy.ring.material.opacity = 0.34 + 0.14 * Math.sin(d.time * 3.2);
      }
    }
  }
}
