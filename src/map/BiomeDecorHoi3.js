import * as THREE from 'three';
import { WALL_KIND_ABYSS } from './MazeGen.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { KY_QUAN_MOI } from './BiomeDecor.js';

// ============================================================================
// HỒI 3: BIỂN ĐẢO (MAP 21 -> MAP 30 · VỊNH RỒNG HẠ LONG · NGƯNG THẦN / HUYỀN GIAI)
// - Mặt nước biển / đáy vịnh / biển dung nham / tâm mắt bão xuất màu Linear HDR trực tiếp
//   (0% gọi colorspace_fragment trong UnrealBloomPass -> 0% cháy sáng trắng lóa, giữ cứng 60 FPS).
// - 10 Đại Kỳ Quan 3D ("Nhìn là nhớ" theo docs/CotTruyen_50Map.md) + 10 Cơ chế tương tác thực chiến riêng.
// - Tuân thủ nghiêm văn hóa Việt: 0% xương sọ ở Nghĩa địa thuyền cổ (Map 23), tôn kính tuyệt đối Hòn Vọng Phu (Map 26).
// ============================================================================

const _tmpV = new THREE.Vector3();

const HOI3_WATER_VERT = [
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

const HOI3_SEA_FRAG = [
  'uniform float uTime;',
  'uniform vec3 uDeep;',
  'uniform vec3 uShallow;',
  'uniform vec3 uFoam;',
  'uniform float uSpeed;',
  'varying float vDepth;',
  'varying vec3 vWorld;',
  'void main() {',
  '  float depthMask = smoothstep(0.02, 0.24, vDepth);',
  '  if (depthMask < 0.01) discard;',
  '  vec2 flow = vWorld.xz * 0.08 + vec2(-uTime * uSpeed, uTime * uSpeed * 0.58);',
  '  float w1 = sin(flow.x * 3.9 + sin(flow.y * 3.2 + uTime * 1.7)) * 0.5 + 0.5;',
  '  float w2 = cos(flow.x * 6.6 - flow.y * 5.3 - uTime * 2.4) * 0.5 + 0.5;',
  '  float caustic = pow(clamp(w1 * 0.56 + w2 * 0.52, 0.0, 1.0), 2.5);',
  '  float shoreFoam = smoothstep(0.05, 0.24, vDepth) * (1.0 - smoothstep(0.24, 0.50, vDepth)) * (0.42 + 0.46 * w2);',
  '  vec3 col = mix(uShallow, uDeep, smoothstep(0.16, 0.74, vDepth));',
  '  col = mix(col, uFoam, clamp(caustic * 0.28 + shoreFoam * 0.44, 0.0, 0.54));',
  '  gl_FragColor = vec4(col, 0.92 * depthMask);',
  '}',
].join('\n');

// Shader Linear HDR độc bản cho Map 28 Núi Lửa Ngầm: Nước biển đêm sủi mạch dung nham đỏ cam dưới đáy!
const MAGMA_SEA_FRAG = [
  'uniform float uTime;',
  'varying float vDepth;',
  'varying vec3 vWorld;',
  'void main() {',
  '  float depthMask = smoothstep(0.02, 0.24, vDepth);',
  '  if (depthMask < 0.01) discard;',
  '  vec2 p = vWorld.xz * 0.075;',
  '  float w1 = sin(p.x * 4.2 + uTime * 1.5 + cos(p.y * 3.6 - uTime * 1.2)) * 0.5 + 0.5;',
  '  float vein = pow(clamp(1.0 - abs(sin(p.x * 2.7 + sin(p.y * 2.3 + uTime * 0.8) * 1.5)), 0.0, 1.0), 5.0);',
  '  vec3 darkSea = vec3(0.022, 0.028, 0.042);',
  '  vec3 boilSea = vec3(0.085, 0.036, 0.026);',
  '  vec3 magmaGlow = vec3(0.58, 0.14, 0.025) * (0.7 + 0.3 * sin(uTime * 3.4));',
  '  vec3 steamFoam = vec3(0.32, 0.22, 0.18);',
  '  float shore = smoothstep(0.04, 0.22, vDepth) * (1.0 - smoothstep(0.22, 0.46, vDepth));',
  '  vec3 col = mix(boilSea, darkSea, smoothstep(0.15, 0.72, vDepth));',
  '  col += magmaGlow * vein * smoothstep(0.18, 0.65, vDepth);',
  '  col = mix(col, steamFoam, clamp(shore * (0.38 + 0.35 * w1), 0.0, 0.45));',
  '  gl_FragColor = vec4(col, 0.93 * depthMask);',
  '}',
].join('\n');

export const HOI3_BIOMES = new Set([
  'rung_duoc_cua_song',
  'nui_da_voi_ha_long',
  'nghia_dia_thuyen_co',
  'rung_san_ho',
  'dao_hai_dang',
  'dao_hoa_da',
  'vuon_rong_sau',
  'nui_lua_ngam',
  'mat_bao_bien_dong',
  'vuc_ha_long',
]);

export function makeRingFloor(innerR, outerR, hex, opacity = 0.46, d = null, cx = 0, cz = 0) {
  const geo = new THREE.RingGeometry(innerR, outerR, 40, 2);
  geo.rotateX(-Math.PI * 0.5);
  if (d) {
    const baseY = d._groundY(cx, cz);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, d._groundY(cx + vx, cz + vz) - baseY + 0.085);
    }
    pos.needsUpdate = true;
  }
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

export function initHoi3State(d) {
  d.hoi3WaterMats = [];
  d.hoi3Zones = [];
  d.hoi3Targets = [];
  d.hoi3Spinners = [];
  d.hoi3SwayKelp = [];
  d.hoi3Hazards = [];
  d.hoi3HazardTimer = 3.2;
}

// xaBo > 0: cộng thêm khoảng cách tới bờ vào độ sâu, để nước đổi màu dần khi ra khơi
export function addHoi3SeaSheet(d, waterY, deepHex, shallowHex, foamHex, speed = 0.38, mode = 'sea', xaBo = 0) {
  const cx = d.map.sizeX * 0.5;
  const cz = d.map.sizeZ * 0.5;
  const span = Math.max(d.map.sizeX, d.map.sizeZ) + 38;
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

  if (xaBo) {
    const xa = Float32Array.from({ length: gw * gh }, (_, i) => (isAbyssTile((i % gw) - 2, Math.floor(i / gw) - 2) ? 10 : 0));
    for (const dau of [1, -1])
      for (let k = 0; k < xa.length; k++) {
        const i = dau > 0 ? k : xa.length - 1 - k;
        const [x, z] = [i % gw, Math.floor(i / gw)];
        for (const [dx, dz, w] of [[-dau, 0, 1], [0, -dau, 1], [-dau, -dau, 1.41], [dau, -dau, 1.41]])
          if (x + dx >= 0 && x + dx < gw && z + dz >= 0 && z + dz < gh) xa[i] = Math.min(xa[i], xa[(z + dz) * gw + x + dx] + w);
      }
    field = field.map((v, i) => v + Math.max(0, xa[i] - 1) * xaBo);
  }

  const sampleSmooth = (wx, wz) => {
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
    const wVal = sampleSmooth(wx, wz);
    depths[i] = wVal * 0.86 + 0.1 - Math.max(0, 1 - wVal) * 0.12;
  }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));

  const mat =
    mode === 'magma'
      ? new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 } },
          vertexShader: HOI3_WATER_VERT,
          fragmentShader: MAGMA_SEA_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      : new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uDeep: { value: new THREE.Color(deepHex).multiplyScalar(0.74) },
            uShallow: { value: new THREE.Color(shallowHex).multiplyScalar(0.68) },
            uFoam: { value: new THREE.Color(foamHex).multiplyScalar(0.45) },
            uSpeed: { value: speed },
          },
          vertexShader: HOI3_WATER_VERT,
          fragmentShader: HOI3_SEA_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });

  d.hoi3WaterMats.push(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, waterY, cz);
  mesh.renderOrder = 2;
  d._markDynamic(mesh);
  d.group.add(mesh);
  return mesh;
}

function buildCoastalBridge3D(d, bz, deckHex = 0x563c26, postHex = 0x8c683e) {
  if (!bz) return;
  const deckMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: deckHex }));
  const postMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: postHex }));
  const yaw = Math.atan2(bz.dirX, bz.dirZ);
  const deckW = bz.width + 2.6;
  const deckSpan = bz.span + 1.8;
  const planks = 16;
  for (let i = 0; i < planks; i++) {
    const u = (i / (planks - 1) - 0.5) * deckSpan;
    const px = bz.cx + bz.dirX * u;
    const pz = bz.cz + bz.dirZ * u;
    const py = d._groundY(px, pz);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.2, (deckSpan / planks) * 0.9), deckMat);
    plank.position.set(px, py - 0.03, pz);
    plank.rotation.y = yaw;
    d.group.add(plank);
    if (i % 3 === 0) {
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.18, 7), postMat);
        const rx = px + bz.riverDirX * s * (deckW * 0.46);
        const rz = pz + bz.riverDirZ * s * (deckW * 0.46);
        post.position.set(rx, py + 0.48, rz);
        d.group.add(post);
      }
    }
  }
}

// Kỳ quan tranh vẽ thay khối thô; giữ lại những phần động nằm trong "giu" (luồng đèn hải đăng). Thiếu tranh thì dùng khối cũ.
function datKyQuan(d, khoi, w, h, giu = []) {
  const { x, y, z } = khoi.position;
  const co = d._addNanoLandmark25D(KY_QUAN_MOI[d.biome], x, z, w, h, { y, emissive: '#ffffff', emissiveIntensity: 0.1 });
  if (!co) {
    d.group.add(khoi);
    return false;
  }
  co.material.emissiveMap = co.material.map;
  if (giu.length) {
    const g = new THREE.Group();
    g.position.copy(khoi.position);
    g.add(...giu);
    d.group.add(g);
  }
  return true;
}

export function getLandmarkSpot(d, sideExtra = 4.6) {
  const { maze } = d.map;
  const bz = maze.bridgeZone;
  const mx = maze.landmarkCenter ? maze.landmarkCenter.x : d.map.sizeX * 0.52;
  const mz = maze.landmarkCenter ? maze.landmarkCenter.z : d.map.sizeZ * 0.52;
  if (bz) {
    const off = (bz.width + 2.6) * 0.5 + sideExtra;
    return {
      lx: bz.cx + bz.riverDirX * off,
      lz: bz.cz + bz.riverDirZ * off,
      ringX: bz.cx - bz.dirX * 1.2,
      ringZ: bz.cz - bz.dirZ * 1.2,
    };
  }
  let lx = mx - 3.4;
  let lz = mz - 3.4;
  if (d.map.isWallAt(lx, lz)) {
    lx = mx;
    lz = mz - 1.6;
  }
  return { lx, lz, ringX: mx + 1.4, ringZ: mz + 1.4 };
}

export function spawnStrikeTargets(d, count, opts) {
  const spots = d._sampleFloorSpots(count, 2.3, 19.0, true);
  const stoneMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: opts.baseHex }));
  const coreMat = new THREE.MeshStandardMaterial({
    color: opts.glowHex,
    emissive: opts.glowHex,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.45,
  });
  for (const sp of spots) {
    const gy = d._groundY(sp.x, sp.z);
    const grp = new THREE.Group();
    grp.position.set(sp.x, gy, sp.z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.45, 8), stoneMat);
    base.position.y = 0.22;
    const body =
      opts.shape === 'anchor'
        ? new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.1, 7, 14, Math.PI * 1.15), stoneMat)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 7), stoneMat);
    body.position.y = opts.shape === 'anchor' ? 1.05 : 0.9;
    if (opts.shape === 'anchor') body.rotation.z = Math.PI;

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
    core.position.y = 1.65;
    const ring = makeRingFloor(1.15, 1.55, opts.glowHex, 0.52);
    ring.position.y = 0.045;

    grp.add(base, body, core, ring);
    d._markDynamic(core);
    d._markDynamic(ring);
    d.group.add(grp);
    d.solidObstacles.push({ x: sp.x, z: sp.z, r: 0.68 });
    d.hoi3Targets.push({
      x: sp.x,
      z: sp.z,
      y: gy,
      core,
      ring,
      cd: 0,
      element: opts.element,
      radius: opts.radius || 6.4,
      stun: opts.stun || 0,
      dmgMul: opts.dmgMul || 1.25,
      toast: opts.toast,
    });
  }
}

export function buildHoi3Biome(d) {
  if (!HOI3_BIOMES.has(d.biome)) return false;
  const { maze } = d.map;
  const bz = maze.bridgeZone;

  switch (d.biome) {
    // ------------------------------------------------------------------------
    // MAP 21: RỪNG ĐƯỚC CỬA SÔNG (Mộc) — Cây đước khổng lồ đi bằng rễ như đôi chân + Bè tre vượt biển
    // ------------------------------------------------------------------------
    case 'rung_duoc_cua_song': {
      d._buildDragonVeinRibbon([0.1, 0.28, 0.18], [0.34, 0.88, 0.56]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#7a6852', obEmissive: '#122c1e' });
      d._buildAtmosphericMist({ groundHex: '#18382c', groundDensity: 0.24, abyssHex: '#0e2620', abyssDensity: 0.36, abyssY: -0.18 });
      d._spawnMapMotes(64, 0x8effb8, 0.35, 3.8, 0.22, 0.052);
      addHoi3SeaSheet(d, -0.2, '#0e342c', '#266e5c', '#bceee0', 0.38);
      buildCoastalBridge3D(d, bz, 0x5c3e26, 0x8a643a);

      // Đại Kỳ Quan 3D: Cổ Đước Rễ Nơm Khổng Lồ (10 chân rễ vồng cao như bước đi trên bãi triều, vừa trọn khung hình camera 15.1m) + Bè Tre
      const { lx, lz, ringX, ringZ } = getLandmarkSpot(d, 2.2);
      const barkMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x543826 }));
      const leafMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x2c7a4c, emissive: 0x0a2616 }));
      const glowPodMat = new THREE.MeshBasicMaterial({ color: 0x7effb2 });
      const treeGrp = new THREE.Group();
      treeGrp.position.set(lx, -0.18, lz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.82, 3.4, 8), barkMat);
      trunk.position.y = 3.2;
      treeGrp.add(trunk);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rootLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 3.4, 6), barkMat);
        rootLeg.position.set(Math.cos(a) * 1.65, 1.45, Math.sin(a) * 1.65);
        rootLeg.rotation.set(-Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52);
        treeGrp.add(rootLeg);
      }
      for (let c = 0; c < 5; c++) {
        const a = (c / 5) * Math.PI * 2;
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.95, 1), leafMat);
        crown.position.set(Math.cos(a) * 1.35, 5.15 + (c % 2) * 0.5, Math.sin(a) * 1.35);
        crown.scale.set(1.25, 0.66, 1.25);
        treeGrp.add(crown);
        const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), glowPodMat);
        pod.position.set(Math.cos(a) * 1.75, 4.15, Math.sin(a) * 1.75);
        d._markDynamic(pod);
        treeGrp.add(pod);
      }
      datKyQuan(d, treeGrp, 11, 11);

      // Bè tre neo cạnh bờ kênh cửa biển
      const raftMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x9c7c46 }));
      const raft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.1), raftMat);
      raft.position.set(ringX + 3.2, -0.08, ringZ - 2.4);
      raft.rotation.y = 0.45;
      d.group.add(raft);

      // Vũng bùn triều rút & Quả Đước Linh Mộc
      for (const sp of d._sampleFloorSpots(4, 2.4, 18.0, true)) {
        const gy = d._groundY(sp.x, sp.z);
        const mud = makeRingFloor(0.4, 2.35, 0x489c68, 0.28);
        mud.position.set(sp.x, gy + 0.035, sp.z);
        d._markDynamic(mud);
        d.group.add(mud);
        d.hoi3Zones.push({ kind: 'mud_slow', x: sp.x, z: sp.z, r: 2.35, toast: 'Bùn triều rừng đước níu chân — Dùng Lướt Tàn Ảnh để vọt qua!' });
      }
      spawnStrikeTargets(d, 4, {
        baseHex: 0x4e3624,
        glowHex: 0x62ff9e,
        element: 'moc',
        stun: 2.0,
        toast: 'Quả Đước Linh Mộc bung rễ — Gai đước trồi lên trói chặt bầy Hải Giải!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 22: MÊ CUNG NÚI ĐÁ VÔI · VỊNH HẠ LONG (Thổ) — Hòn đá hình vảy rồng xếp lớp như mái ngói
    // ------------------------------------------------------------------------
    case 'nui_da_voi_ha_long': {
      d._buildDragonVeinRibbon([0.24, 0.2, 0.08], [0.92, 0.72, 0.28]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#88989e', obEmissive: '#182c30' });
      d._buildAtmosphericMist({ groundHex: '#183a42', groundDensity: 0.22, abyssHex: '#0c2630', abyssDensity: 0.36, abyssY: -0.18 });
      d._spawnMapMotes(60, 0x9cf6e0, 0.4, 4.2, 0.2, 0.052);
      addHoi3SeaSheet(d, -0.2, '#0a3a44', '#1e7e84', '#c6fff6', 0.34);

      // Đại Kỳ Quan 3D: Núi Đá Vảy Rồng Hóa Thạch (18 tầng phiến đá xếp lớp như mái ngói/vảy lưng rồng khổng lồ)
      const { lx, lz } = getLandmarkSpot(d);
      const scaleStoneMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x76888e }));
      const goldVeinMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0xd8ad4c, emissive: 0x4a3208 }));
      const spireGrp = new THREE.Group();
      spireGrp.position.set(lx, d._groundY(lx, lz) - 0.15, lz);
      for (let tier = 0; tier < 9; tier++) {
        const rad = 3.2 - tier * 0.26;
        const y = tier * 1.05 + 0.55;
        const slab = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.86, rad * 1.08, 0.62, 7), scaleStoneMat);
        slab.position.y = y;
        slab.rotation.y = tier * 0.45;
        spireGrp.add(slab);
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 5), goldVeinMat);
        crest.position.set(Math.cos(tier) * rad * 0.78, y + 0.45, Math.sin(tier) * rad * 0.78);
        crest.rotation.z = -0.35;
        spireGrp.add(crest);
      }
      datKyQuan(d, spireGrp, 11.5, 11.5);
      d.solidObstacles.push({ x: lx, z: lz, r: 2.85 });

      spawnStrikeTargets(d, 4, {
        baseHex: 0x627278,
        glowHex: 0xffcf5c,
        element: 'tho',
        stun: 2.3,
        toast: 'Trụ Thạch Lân Vịnh Hạ Long cộng hưởng — Sóng chấn vảy rồng hất choáng khôi lỗi đá!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 23: NGHĨA ĐỊA THUYỀN CỔ (Kim) — Chiến thuyền cổ tông môn gãy làm đôi dựng đứng (0% xương người!)
    // ------------------------------------------------------------------------
    case 'nghia_dia_thuyen_co': {
      d._buildDragonVeinRibbon([0.2, 0.24, 0.3], [0.78, 0.88, 1.0]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#687078', obEmissive: '#182430' });
      d._buildAtmosphericMist({ groundHex: '#1a2836', groundDensity: 0.26, abyssHex: '#0d1824', abyssDensity: 0.42, abyssY: -0.18 });
      d._spawnMapMotes(64, 0x9ce4ff, 0.35, 4.0, 0.24, 0.052);
      addHoi3SeaSheet(d, -0.2, '#0c2234', '#1e4c68', '#b8e4ff', 0.4);
      buildCoastalBridge3D(d, bz, 0x4a3424, 0x5c8c7c);

      // Đại Kỳ Quan 3D: Nửa Mũi Chiến Thuyền Cổ Tông Môn Gãy Đôi Dựng Đứng 72° Trên Ghềnh Đá
      const { lx, lz } = getLandmarkSpot(d, 5.0);
      const hullMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x4c3422 }));
      const bronzeMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x5c9684, emissive: 0x102822 }));
      const shipGrp = new THREE.Group();
      shipGrp.position.set(lx, -0.22, lz);
      shipGrp.rotation.set(-0.34, 0.65, 0.18);
      const keel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8.8, 1.8), hullMat);
      keel.position.y = 4.2;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 5), bronzeMat);
      prow.position.y = 10.2;
      const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 6.4, 7), hullMat);
      brokenMast.position.set(0, 5.8, 1.8);
      brokenMast.rotation.x = 0.85;
      shipGrp.add(keel, prow, brokenMast);
      datKyQuan(d, shipGrp, 12, 12);

      spawnStrikeTargets(d, 4, {
        shape: 'anchor',
        baseHex: 0x4c7c70,
        glowHex: 0x84ecff,
        element: 'kim',
        stun: 2.1,
        dmgMul: 1.32,
        toast: 'Mỏ Neo Đồng Trấn Hải ngân vang — Sóng sét Kim Quang xuyên giáp thủy tà!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 24: RỪNG SAN HÔ ĐÁY VỊNH (Thủy) — Con trai khổng lồ há miệng trống ngọc, sủi bong bóng hơi thở rồng
    // ------------------------------------------------------------------------
    case 'rung_san_ho': {
      d._buildDragonVeinRibbon([0.08, 0.28, 0.38], [0.36, 0.9, 1.0]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#5c96a8', obEmissive: '#0e3648' });
      d._buildAtmosphericMist({ groundHex: '#123e54', groundDensity: 0.24, abyssHex: '#0a283c', abyssDensity: 0.38, abyssY: -0.18 });
      d._spawnMapMotes(84, 0x7efaff, 0.3, 4.6, 0.34, 0.058);
      addHoi3SeaSheet(d, -0.2, '#08324c', '#1c789c', '#aafaff', 0.32);

      // Đại Kỳ Quan 3D: Cự Trai Ngọc Khổng Lồ Há Miệng Trống Ngọc + Bệ Xà Cừ Sủi Hơi Thở Rồng
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const shellOuterMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x4c7e94 }));
      const nacreMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0xc8f4ff, emissive: 0x1e5872 }));
      const coralPinkMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0xe05c88, emissive: 0x421226 }));
      const clamGrp = new THREE.Group();
      clamGrp.position.set(lx, gy, lz);
      clamGrp.rotation.y = Math.PI * 0.25;
      const lowShell = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(Math.PI), shellOuterMat);
      lowShell.position.y = 1.45;
      lowShell.scale.set(1.25, 0.55, 1.05);
      const topShell = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), nacreMat);
      topShell.position.set(0, 2.85, -1.55);
      topShell.rotation.x = -0.82;
      topShell.scale.set(1.25, 0.55, 1.05);
      const emptySocket = makeRingFloor(0.55, 1.35, 0x6cfaff, 0.68);
      emptySocket.position.y = 0.82;
      d._markDynamic(emptySocket);
      clamGrp.add(lowShell, topShell, emptySocket);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const branch = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 6), coralPinkMat);
        branch.position.set(Math.cos(a) * 3.8, 1.1, Math.sin(a) * 3.8);
        branch.rotation.z = (k % 2 === 0 ? 1 : -1) * 0.28;
        clamGrp.add(branch);
      }
      datKyQuan(d, clamGrp, 9, 9);
      d.solidObstacles.push({ x: lx, z: lz, r: 3.1 });

      // 4 Khe Đá Sủi Bong Bóng Hơi Thở Rồng Ấm Áp (Hồi HP + MP + Tăng tốc)
      for (const sp of d._sampleFloorSpots(4, 2.4, 18.0, true)) {
        const sy = d._groundY(sp.x, sp.z);
        const ventRing = makeRingFloor(1.3, 2.1, 0x68f8ff, 0.58);
        ventRing.position.set(sp.x, sy + 0.045, sp.z);
        d._markDynamic(ventRing);
        d.group.add(ventRing);
        d.hoi3Zones.push({
          kind: 'dragon_breath_vent',
          x: sp.x,
          z: sp.z,
          r: 2.35,
          ring: ventRing,
          toast: 'Mạch Sủi Hơi Thở Rồng ấm áp — Hồi phục Sinh lực, Linh lực & tăng tốc thân pháp!',
        });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 25: ĐẢO HẢI ĐĂNG LỬA XANH (Hỏa) — Ngọn hải đăng đá cổ cháy bùng linh hỏa xanh lam ngọc
    // ------------------------------------------------------------------------
    case 'dao_hai_dang': {
      d._buildDragonVeinRibbon([0.08, 0.32, 0.28], [0.28, 0.96, 0.84]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#586878', obEmissive: '#0e3c38' });
      d._buildAtmosphericMist({ groundHex: '#102e3c', groundDensity: 0.24, abyssHex: '#081c2c', abyssDensity: 0.42, abyssY: -0.18 });
      d._spawnMapMotes(72, 0x52ffe4, 0.4, 4.8, 0.3, 0.056);
      addHoi3SeaSheet(d, -0.2, '#081e30', '#164e64', '#98f6ea', 0.44);

      // Đại Kỳ Quan 3D: Ngọn Hải Đăng Đá Bazan Cổ tỷ lệ điện ảnh vừa trọn khung hình camera 15.1m (0m..4.85m) + Lõi Lửa Xanh & Chùm Sáng Quét Xoay Vòng
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const plinthMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x384858 }));
      const towerStoneMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x62788c, emissive: 0x0c222c }));
      const trimMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0xd4a448, emissive: 0x3a2406 }));
      const glassMat = new THREE.MeshBasicMaterial({
        color: 0x68fff0,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0x34f5d6,
        emissive: 0x14b89e,
        emissiveIntensity: 1.05,
        roughness: 0.18,
      });
      const lhGrp = new THREE.Group();
      lhGrp.position.set(lx, gy - 0.08, lz);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.68, 0.86, 8), plinthMat);
      plinth.position.y = 0.43;
      const shaftLower = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.9, 1.38, 10), towerStoneMat);
      shaftLower.position.y = 1.52;
      const shaftBand = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.42, 0.82, 10), trimMat);
      shaftBand.position.y = 2.62;
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.34, 0.26, 10), trimMat);
      gallery.position.y = 3.16;
      const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.86, 10, 1, true), glassMat);
      lanternGlass.position.y = 3.72;
      for (let m = 0; m < 6; m++) {
        const ma = (m / 6) * Math.PI * 2;
        const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), trimMat);
        mullion.position.set(Math.cos(ma) * 1.16, 3.72, Math.sin(ma) * 1.16);
        lhGrp.add(mullion);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.52, 0.76, 10), trimMat);
      roof.position.y = 4.52;
      const flameCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), flameMat);
      flameCore.position.y = 3.72;
      d._markDynamic(lanternGlass);
      d._markDynamic(flameCore);
      lhGrp.add(plinth, shaftLower, shaftBand, gallery, lanternGlass, roof, flameCore);

      // Luồng đèn Hải Đăng Lửa Xanh quét xoay vòng trên bầu trời đêm biển
      const beamPivot = new THREE.Group();
      beamPivot.position.y = 3.72;
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x36f2d4,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beamCone = new THREE.Mesh(new THREE.ConeGeometry(2.45, 14.2, 14, 1, true).rotateZ(Math.PI * 0.5).translate(7.2, -1.25, 0), beamMat);
      beamPivot.add(beamCone);
      d._markDynamic(beamPivot);
      lhGrp.add(beamPivot);
      d.hoi3Spinners.push({ obj: beamPivot, speedY: 0.55 }, { obj: flameCore, speedY: -1.8 });
      if (datKyQuan(d, lhGrp, 11, 11, [beamPivot])) beamPivot.position.y = 8.6;
      d.solidObstacles.push({ x: lx, z: lz, r: 2.55 });

      // Vòng sáng dưới chân Hải Đăng tăng Bạo kích + Đài Kính Đồng Hội Quang
      const blessRing = makeRingFloor(3.2, 4.4, 0x48ffe2, 0.46, d, lx, lz);
      blessRing.position.set(lx, gy, lz);
      d._markDynamic(blessRing);
      d.group.add(blessRing);
      d.hoi3Zones.push({
        kind: 'lighthouse_blessing',
        x: lx,
        z: lz,
        r: 6.2,
        ring: blessRing,
        toast: 'Thanh Liên Linh Hỏa Hải Đăng soi rọi — Bạo kích +22%, Công kích +15%!',
      });

      spawnStrikeTargets(d, 4, {
        baseHex: 0x384856,
        glowHex: 0x46ffe0,
        element: 'hoa',
        dmgMul: 1.35,
        toast: 'Đài Kính Đồng Hội Quang — Phóng chùm Thanh Liên Linh Hỏa thiêu đốt yêu tà!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 26: ĐẢO HÓA ĐÁ · HÒN VỌNG PHU (Thổ) — Tượng đá Vọng Phu cao uy nghiêm ngóng ra biển, che chở người chơi
    // ------------------------------------------------------------------------
    case 'dao_hoa_da': {
      d._buildDragonVeinRibbon([0.22, 0.22, 0.24], [0.95, 0.78, 0.36]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#7a7c84', obEmissive: '#282214' });
      d._buildAtmosphericMist({ groundHex: '#242630', groundDensity: 0.24, abyssHex: '#141822', abyssDensity: 0.4, abyssY: -0.18 });
      d._spawnMapMotes(58, 0xffe094, 0.35, 4.2, 0.2, 0.052);
      addHoi3SeaSheet(d, -0.2, '#0e1c2c', '#264458', '#c8d8e8', 0.34);

      // Đại Kỳ Quan 3D Tôn Kính: Tượng Đá Hòn Vọng Phu tự nhiên cao sừng sững trên Bệ Đá Bát Giác Khảm Đồng Đông Sơn, tỏa Kim Quang ấm áp
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const cliffMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x5c606a }));
      const bronzeTrimMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0xd4a446, emissive: 0x4a2e08 }));
      const statueMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x989aa4, emissive: 0x2c2212 }));
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffd878,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const vpGrp = new THREE.Group();
      vpGrp.position.set(lx, gy - 0.08, lz);
      vpGrp.rotation.y = Math.PI * 0.22;
      const altarStep1 = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.95, 0.56, 8), cliffMat);
      altarStep1.position.y = 0.28;
      const altarTrim = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.38, 0.22, 8), bronzeTrimMat);
      altarTrim.position.y = 0.67;
      const rockBase = new THREE.Mesh(new THREE.DodecahedronGeometry(2.25, 1).scale(1.08, 0.44, 1.08), cliffMat);
      rockBase.position.y = 1.15;
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), bronzeTrimMat);
        pillar.position.set(Math.cos(a) * 2.98, 0.78, Math.sin(a) * 2.98);
        vpGrp.add(pillar);
      }
      const robeLower = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.18, 9), statueMat);
      robeLower.position.y = 2.32;
      const torsoStone = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.84, 1.26, 9), statueMat);
      torsoStone.position.y = 3.52;
      const headStone = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 9).scale(0.92, 1.12, 0.95), statueMat);
      headStone.position.set(0, 4.38, 0.06);
      const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), statueMat);
      hairBun.position.set(0, 4.55, -0.3);
      const childStone = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.48, 5, 8), statueMat);
      childStone.position.set(0.24, 3.68, 0.52);
      childStone.rotation.z = -0.28;
      const sacredHalo = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.34, 32), haloMat);
      sacredHalo.position.set(0, 4.32, -0.22);
      d._markDynamic(sacredHalo);
      vpGrp.add(altarStep1, altarTrim, rockBase, robeLower, torsoStone, headStone, hairBun, childStone, sacredHalo);
      datKyQuan(d, vpGrp, 11, 11);
      d.solidObstacles.push({ x: lx, z: lz, r: 3.05 });

      const protectRing = makeRingFloor(4.3, 5.5, 0xffd670, 0.56, d, lx, lz);
      protectRing.position.set(lx, gy, lz);
      d._markDynamic(protectRing);
      d.group.add(protectRing);
      d.hoi3Zones.push({
        kind: 'vong_phu_shelter',
        x: lx,
        z: lz,
        r: 7.2,
        ring: protectRing,
        toast: 'Hào Quang Hòn Vọng Phu Hộ Tâm — Miễn nhiễm tà khí hóa đá, Công kích +24% & hồi phục sinh lực!',
      });

      // Các vùng sương tà hóa đá xám trên đường đảo
      for (const sp of d._sampleFloorSpots(4, 2.4, 18.5, true)) {
        const sy = d._groundY(sp.x, sp.z);
        const curseRing = makeRingFloor(0.5, 2.4, 0x8a8e9c, 0.3);
        curseRing.position.set(sp.x, sy + 0.036, sp.z);
        d._markDynamic(curseRing);
        d.group.add(curseRing);
        d.hoi3Zones.push({
          kind: 'petrify_mist',
          x: sp.x,
          z: sp.z,
          r: 2.4,
          toast: 'Sương tà hóa đá làm nặng bước chân — Lướt Tàn Ảnh hoặc dựa vào Kim Quang Hòn Vọng Phu!',
        });
      }
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 27: VƯỜN RONG BIỂN SÂU (Mộc) — Rong cao như rừng tre đung đưa, ánh sáng lọt từ trên mặt nước
    // ------------------------------------------------------------------------
    case 'vuon_rong_sau': {
      d._buildDragonVeinRibbon([0.08, 0.32, 0.24], [0.38, 0.96, 0.72]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#487a6c', obEmissive: '#0e362c' });
      d._buildAtmosphericMist({ groundHex: '#103c36', groundDensity: 0.24, abyssHex: '#082824', abyssDensity: 0.38, abyssY: -0.18 });
      d._spawnMapMotes(88, 0x9cffd4, 0.35, 4.8, 0.28, 0.056);
      addHoi3SeaSheet(d, -0.2, '#072c2a', '#18685c', '#a8ffe2', 0.3);

      // Đại Kỳ Quan 3D: Rừng Tảo Bẹ Khổng Lồ Cao 11m Đung Đưa Theo Hải Lưu & Giếng Nắng Xuyên Hải Trung Tâm
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const kelpMat = new THREE.MeshLambertMaterial({ color: 0x268e6e, emissive: 0x0a3426 });
      const sunShaftMat = new THREE.MeshBasicMaterial({
        color: 0xb8fff0,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const goc = new THREE.Group();
      goc.position.set(lx, gy - 0.1, lz);
      const tranhTao = datKyQuan(d, goc, 11.5, 11.5);
      for (let i = 0; i < (tranhTao ? 0 : 14); i++) {
        const a = (i / 14) * Math.PI * 2;
        const dist = 1.6 + (i % 3) * 1.35;
        const kx = lx + Math.cos(a) * dist;
        const kz = lz + Math.sin(a) * dist;
        const ky = d._groundY(kx, kz);
        const stalkH = 7.5 + (i % 4) * 1.25;
        const stalkPivot = new THREE.Group();
        stalkPivot.position.set(kx, ky - 0.1, kz);
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, stalkH, 6), kelpMat);
        stalk.position.y = stalkH * 0.5;
        stalkPivot.add(stalk);
        for (let b = 1; b <= 4; b++) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.32), kelpMat);
          leaf.position.set((b % 2 === 0 ? 1 : -1) * 0.48, stalkH * (b / 4.5), 0);
          leaf.rotation.z = (b % 2 === 0 ? 1 : -1) * 0.32;
          stalkPivot.add(leaf);
        }
        d._markDynamic(stalkPivot);
        d.group.add(stalkPivot);
        d.hoi3SwayKelp.push({ obj: stalkPivot, phase: i * 0.7 });
      }

      const mainSunShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.2, 14.0, 16, 1, true), sunShaftMat);
      mainSunShaft.position.set(lx, gy + 6.8, lz);
      mainSunShaft.rotation.z = -0.16;
      d._markDynamic(mainSunShaft);
      if (!tranhTao) d.group.add(mainSunShaft);

      // 4 Giếng Nắng Xuyên Hải hồi sức & tăng Bạo kích
      const gladeSpots = [{ x: lx, z: lz }, ...d._sampleFloorSpots(3, 2.5, 20.0, true)];
      for (const sp of gladeSpots) {
        const sy = d._groundY(sp.x, sp.z);
        const sunRing = makeRingFloor(1.8, 2.7, 0x98ffe0, 0.5);
        sunRing.position.set(sp.x, sy + 0.045, sp.z);
        d._markDynamic(sunRing);
        d.group.add(sunRing);
        d.hoi3Zones.push({
          kind: 'sunbeam_glade',
          x: sp.x,
          z: sp.z,
          r: 2.9,
          ring: sunRing,
          toast: 'Giếng Nắng Xuyên Hải Vườn Rong — Hồi phục Sinh lực, Linh lực & Bạo kích +25%!',
        });
      }

      spawnStrikeTargets(d, 4, {
        baseHex: 0x245848,
        glowHex: 0x7affc4,
        element: 'moc',
        stun: 1.8,
        toast: 'Búp Rong Linh Quang phát nổ — Sóng tảo ngọc cuốn choáng thủy quái!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 28: NÚI LỬA NGẦM NGOÀI KHƠI (Hỏa) — Miệng núi lửa đỏ rực giữa nước biển & Bia Đai Đồng Hai Tầng Chữ
    // ------------------------------------------------------------------------
    case 'nui_lua_ngam': {
      d._buildDragonVeinRibbon([0.38, 0.08, 0.02], [1.0, 0.42, 0.1]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#543c38', obEmissive: '#481406' });
      d._buildAtmosphericMist({ groundHex: '#381612', groundDensity: 0.24, abyssHex: '#280c08', abyssDensity: 0.45, abyssY: -0.18 });
      d._spawnMapMotes(86, 0xff7e2e, 0.35, 4.8, 0.42, 0.058);
      addHoi3SeaSheet(d, -0.2, '#180808', '#48160c', '#ff944c', 0.42, 'magma');
      buildCoastalBridge3D(d, bz, 0x2e2222, 0xb85224);

      // Đại Kỳ Quan 3D: Miệng Núi Lửa Ngầm Đỏ Rực Dung Nham Giữa Biển Đêm + Bia Đồng Hai Tầng Chữ
      const { lx, lz, ringX, ringZ } = getLandmarkSpot(d, 3.0);
      const obsidianMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x281e1e }));
      const magmaCoreMat = new THREE.MeshBasicMaterial({ color: 0xff6218 });
      const calderaGrp = new THREE.Group();
      calderaGrp.position.set(lx, -0.2, lz);
      const coneOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 4.2, 12, 1, true), obsidianMat);
      coneOuter.position.y = 2.0;
      const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(2.45, 16).rotateX(-Math.PI * 0.5), magmaCoreMat);
      lavaPool.position.y = 3.65;
      d._markDynamic(lavaPool);
      calderaGrp.add(coneOuter, lavaPool);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 5), obsidianMat);
        fang.position.set(Math.cos(a) * 2.8, 3.8, Math.sin(a) * 2.8);
        fang.rotation.z = -Math.cos(a) * 0.25;
        calderaGrp.add(fang);
      }
      datKyQuan(d, calderaGrp, 11, 11);

      // Bia Cọc Đồng Khắc Hai Tầng Chữ đặt chếch bên trái cầu nham thạch (không chắn tia camera -> 0% dithering!)
      const stX = ringX - 2.4;
      const stZ = ringZ - 2.2;
      const tabletY = d._groundY(stX, stZ);
      const darkBronze = new THREE.MeshStandardMaterial({ color: 0x342e38, emissive: 0x481008, roughness: 0.45, metalness: 0.6 });
      const goldBand = new THREE.MeshStandardMaterial({ color: 0xf0be4e, emissive: 0x6c4208, roughness: 0.3, metalness: 0.72 });
      const stele = new THREE.Group();
      stele.position.set(stX, tabletY, stZ);
      const innerStake = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 2.85, 7), darkBronze);
      innerStake.position.y = 1.42;
      const outerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.05, 8), goldBand);
      outerCollar.position.y = 1.88;
      stele.add(innerStake, outerCollar);
      d._markDynamic(stele);
      d.group.add(stele);
      d.solidObstacles.push({ x: stX, z: stZ, r: 0.85 });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 29: MẮT BÃO BIỂN ĐÔNG (Kim) — Cột sét kim quang khổng lồ đứng yên giữa tâm bão
    // ------------------------------------------------------------------------
    case 'mat_bao_bien_dong': {
      d._buildDragonVeinRibbon([0.16, 0.26, 0.42], [0.68, 0.9, 1.0]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#56647a', obEmissive: '#163258' });
      d._buildAtmosphericMist({ groundHex: '#14223c', groundDensity: 0.26, abyssHex: '#0a1428', abyssDensity: 0.52, abyssY: -0.35 });
      d._spawnMapMotes(92, 0x8ce4ff, 0.4, 5.2, 0.46, 0.06);
      addHoi3SeaSheet(d, -0.35, '#061022', '#143254', '#98d8ff', 0.58);

      // Đại Kỳ Quan 3D: Cột Sét Kim Quang Khổng Lồ Đứng Yên Giữa Tâm Mắt Bão + Vòng Xích Đồng Lơ Lửng Xoay Quanh
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const boltCoreMat = new THREE.MeshBasicMaterial({ color: 0xd8f8ff });
      const boltGlowMat = new THREE.MeshBasicMaterial({
        color: 0x58c8ff,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const goldChainMat = new THREE.MeshStandardMaterial({
        color: 0xffd262,
        emissive: 0x9c5c10,
        emissiveIntensity: 1.1,
        metalness: 0.65,
        roughness: 0.28,
      });
      const stormPillar = new THREE.Group();
      stormPillar.position.set(lx, gy, lz);
      const coreBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 16.5, 8), boltCoreMat);
      coreBolt.position.y = 8.2;
      const auraBolt = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 16.5, 12, 1, true), boltGlowMat);
      auraBolt.position.y = 8.2;
      const chainOrbit = new THREE.Group();
      chainOrbit.position.y = 3.2;
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.09, 7, 28).rotateX(Math.PI * 0.38), goldChainMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.07, 7, 28).rotateX(-Math.PI * 0.32), goldChainMat);
      chainOrbit.add(ring1, ring2);
      const floorSeal = makeRingFloor(2.2, 3.4, 0x7ce4ff, 0.65);
      floorSeal.position.y = 0.05;
      d._markDynamic(coreBolt);
      d._markDynamic(auraBolt);
      d._markDynamic(chainOrbit);
      d._markDynamic(floorSeal);
      stormPillar.add(coreBolt, auraBolt, chainOrbit, floorSeal);
      d.hoi3Spinners.push({ obj: chainOrbit, speedY: 0.95 });
      datKyQuan(d, stormPillar, 10.5, 10.5, [chainOrbit, floorSeal]);
      d.solidObstacles.push({ x: lx, z: lz, r: 2.35 });

      spawnStrikeTargets(d, 4, {
        baseHex: 0x384458,
        glowHex: 0x84e8ff,
        element: 'kim',
        stun: 2.2,
        dmgMul: 1.38,
        toast: 'Trụ Đồng Thu Lôi Mắt Bão — Phóng hồ quang Thiên Lôi giật chuỗi yêu binh!',
      });
      return true;
    }

    // ------------------------------------------------------------------------
    // MAP 30: VỰC HẠ LONG · LONG CHÂU ĐÁY VỰC (Thủy) — Viên Ngọc Rồng (Long Châu) to bằng mặt trăng dưới đáy vực
    // ------------------------------------------------------------------------
    case 'vuc_ha_long': {
      d._buildDragonVeinRibbon([0.08, 0.3, 0.44], [0.48, 0.95, 1.0]);
      d._buildBossCraterPerimeter({ skipArch: true, obColor: '#58829c', obEmissive: '#123e58' });
      d._buildAtmosphericMist({ groundHex: '#103854', groundDensity: 0.26, abyssHex: '#082238', abyssDensity: 0.5, abyssY: -0.3 });
      d._spawnMapMotes(110, 0x84f8ff, 0.35, 5.4, 0.38, 0.062);
      addHoi3SeaSheet(d, -0.28, '#051a2e', '#124e72', '#9ef8ff', 0.36);

      // Đại Kỳ Quan 3D Đỉnh Cao Hồi 3: VIÊN NGỌC RỒNG (LONG CHÂU) TO BẰNG MẶT TRĂNG (dịu mắt không cháy Bloom trắng) + HAI VÒNG PHONG ẤN "TRẬN ĐÈ LÊN TRẬN"
      const { lx, lz } = getLandmarkSpot(d);
      const gy = d._groundY(lx, lz);
      const pearlCoreMat = new THREE.MeshStandardMaterial({
        color: 0x36c8ea,
        emissive: 0x10648c,
        emissiveIntensity: 0.68,
        roughness: 0.15,
        metalness: 0.18,
        transparent: true,
        opacity: 0.84,
      });
      const pearlHeartMat = new THREE.MeshStandardMaterial({
        color: 0xffd878,
        emissive: 0x9c5e12,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      const pearlAuraMat = new THREE.MeshBasicMaterial({
        color: 0x26b8dc,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dongSonGoldMat = new THREE.MeshStandardMaterial({
        color: 0xe8b84c,
        emissive: 0x7c480a,
        emissiveIntensity: 0.78,
        metalness: 0.72,
        roughness: 0.26,
      });
      const caoBienDarkMat = new THREE.MeshStandardMaterial({
        color: 0x2a2434,
        emissive: 0x5c1628,
        emissiveIntensity: 0.78,
        metalness: 0.65,
        roughness: 0.34,
      });

      const moonPearlGrp = new THREE.Group();
      moonPearlGrp.position.set(lx, gy + 2.48, lz);
      const pearlHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.86, 1), pearlHeartMat);
      const pearlSphere = new THREE.Mesh(new THREE.SphereGeometry(1.92, 24, 20), pearlCoreMat);
      const pearlHalo = new THREE.Mesh(new THREE.SphereGeometry(2.26, 20, 16), pearlAuraMat);
      const outerDongSonRing = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.12, 8, 40), dongSonGoldMat);
      outerDongSonRing.rotation.x = Math.PI * 0.28;
      const innerCaoBienRing = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.095, 8, 36), caoBienDarkMat);
      innerCaoBienRing.rotation.y = Math.PI * 0.32;
      moonPearlGrp.add(pearlHeart, pearlSphere, pearlHalo, outerDongSonRing, innerCaoBienRing);
      d._markDynamic(moonPearlGrp);
      d.hoi3Spinners.push(
        { obj: outerDongSonRing, speedY: 0.55 },
        { obj: innerCaoBienRing, speedY: -0.78 },
        { obj: pearlHeart, speedY: 1.2 },
      );
      moonPearlGrp.position.y = gy;
      const tranhNgoc = datKyQuan(d, moonPearlGrp, 9.5, 9.5);
      if (!tranhNgoc) moonPearlGrp.position.y = gy + 2.48;

      // Bệ Đá Long Đài dưới bóng Viên Long Châu
      const altarMat = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: 0x2e4e64 }));
      const altar = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.55, 0.65, 10), altarMat);
      altar.position.set(lx, gy + 0.26, lz);
      if (!tranhNgoc) d.group.add(altar);
      d.solidObstacles.push({ x: lx, z: lz, r: 3.3 });

      const pearlFieldRing = makeRingFloor(4.4, 5.8, 0x74f8ff, 0.58, d, lx, lz);
      pearlFieldRing.position.set(lx, gy, lz);
      d._markDynamic(pearlFieldRing);
      d.group.add(pearlFieldRing);
      d.hoi3Zones.push({
        kind: 'long_chau_resonance',
        x: lx,
        z: lz,
        r: 7.4,
        ring: pearlFieldRing,
        toast: 'Linh Khí Long Châu Đáy Vực Hạ Long — Công kích +22%, Bạo kích +20% & hồi Linh lực!',
      });
      return true;
    }

    default:
      return false;
  }
}

export function onHoi3PlayerAttack(d, playerPos, reach) {
  const g = d.gameRef;
  if (!g || !d.hoi3Targets?.length) return;

  for (const tg of d.hoi3Targets) {
    if (tg.cd > 0) continue;
    if (Math.hypot(tg.x - playerPos.x, tg.z - playerPos.z) <= reach + 1.45) {
      tg.cd = 4.4;
      const origin = new THREE.Vector3(tg.x, tg.y + 0.35, tg.z);
      g.vfx.play('len_tang', { element: tg.element, origin, radius: 2.8, live: false });
      g.elementalWake?.flashFloorPool(tg.x, tg.z, tg.element, tg.radius, 0.85, 0.7, tg.y);
      if (tg.toast) g.ui?.toast(tg.toast);
      for (const m of g.monsters) {
        if (m.dead) continue;
        if (Math.hypot(m.pos.x - tg.x, m.pos.z - tg.z) <= tg.radius) {
          _tmpV.set(m.pos.x - tg.x, 0, m.pos.z - tg.z).normalize();
          m.takeHit(Math.max(18, g.player.atk * tg.dmgMul), true, tg.element, _tmpV);
          m.status?.apply(tg.element, g.player.combat);
          if (tg.stun > 0 && !m.boss) m.ccT = Math.max(m.ccT || 0, tg.stun);
        }
      }
    }
  }
}

export function nhipDich(d, dt) {
  for (const tg of d.hoi3Targets) {
    if (tg.cd > 0) tg.cd -= dt;
    tg.core.rotation.y = d.time * (tg.cd > 0 ? 0.8 : 2.6);
    tg.ring.material.opacity = tg.cd > 0 ? 0.14 : 0.46 + 0.16 * Math.sin(d.time * 3.8);
  }
}

const PHUN = {
  nui_lua_ngam: { el: 'hoa', mau: 0xff5a1e, toast: 'Mạch phun dung nham núi lửa ngầm — Lướt Tàn Ảnh qua vòng cảnh báo!' },
  mat_bao_bien_dong: { el: 'kim', mau: 0x74dcff, toast: 'Sét giáng tâm Mắt Bão — Lướt Tàn Ảnh để né sát đòn!' },
  vuc_ha_long: { el: 'thuy', mau: 0x52f2ff, toast: 'Xoáy áp lực Long Uyên — Lướt Tàn Ảnh để né cột thủy lôi!' },
};

// Cột phun có vòng cảnh báo mọc quanh người chơi, 4,4 giây một lần
export function nhipPhun(d, dt, game, { el, mau, toast }) {
  const p = game.player;
  if (p.dead) return;
  d.hoi3HazardTimer -= dt;
  if (d.hoi3HazardTimer <= 0) {
    d.hoi3HazardTimer = 4.4;
    const hx = p.pos.x + d.rng.range(-4.5, 4.5);
    const hz = p.pos.z + d.rng.range(-4.5, 4.5);
    if (d._isFloorClear(hx, hz, 1.9)) {
      const hy = d._groundY(hx, hz);
      const warn = makeRingFloor(0.45, 2.35, mau, 0.78);
      warn.position.set(hx, hy + 0.048, hz);
      d.group.add(warn);
      d.hoi3Hazards.push({ x: hx, y: hy, z: hz, warn, t: 1.25 });
    }
  }

  for (let i = d.hoi3Hazards.length - 1; i >= 0; i--) {
    const h = d.hoi3Hazards[i];
    h.t -= dt;
    const u = Math.max(0, 1 - h.t / 1.25);
    h.warn.scale.setScalar(0.55 + u * 0.45);
    if (h.t <= 0) {
      const boltPos = new THREE.Vector3(h.x, h.y, h.z);
      if (el === 'kim') {
        game.vfx.play('loi_kiep_giang', { element: 'kim', origin: boltPos, targetPoint: boltPos, radius: 2.2 });
      } else {
        game.vfx.play('len_tang', { element: el, origin: boltPos, radius: 2.3, live: false });
      }
      game.elementalWake?.flashFloorPool(h.x, h.z, el, 4.2, 0.82, 0.58, h.y);
      for (const m of game.monsters) {
        if (!m.dead && Math.hypot(m.pos.x - h.x, m.pos.z - h.z) <= 2.5) {
          m.takeHit(Math.max(22, p.atk * 1.15), true, el);
        }
      }
      if (!p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - h.x, p.pos.z - h.z) <= 2.3) {
        game.hurtPlayer(16, 0.42);
        d._toastOnce(toast);
      }
      d.group.remove(h.warn);
      h.warn.geometry.dispose();
      h.warn.material.dispose();
      d.hoi3Hazards.splice(i, 1);
    }
  }
}
export function updateHoi3Biome(d, dt, game) {
  if (!HOI3_BIOMES.has(d.biome)) return;
  const p = game.player;

  for (const wm of d.hoi3WaterMats) {
    wm.uniforms.uTime.value = d.time;
  }

  for (const sp of d.hoi3Spinners) {
    sp.obj.rotation.y += sp.speedY * dt;
  }

  for (const kp of d.hoi3SwayKelp) {
    kp.obj.rotation.z = Math.sin(d.time * 1.4 + kp.phase) * 0.085;
    kp.obj.rotation.x = Math.cos(d.time * 1.1 + kp.phase) * 0.065;
  }

  nhipDich(d, dt);

  let shelteredFromPetrify = false;
  for (const zn of d.hoi3Zones) {
    if (zn.ring) {
      // Nhịp thở ánh sáng êm trên vòng sàn bám địa hình dốc (KHÔNG xoay trục Z để không bao giờ cắm một nửa vòng xuống đất!)
      zn.ring.material.opacity = 0.44 + 0.14 * Math.sin(d.time * 2.8);
    }
    if (p.dead || Math.hypot(p.pos.x - zn.x, p.pos.z - zn.z) > zn.r) continue;
    if (zn.kind === 'vong_phu_shelter') {
      shelteredFromPetrify = true;
      p.biomeAtkMul = Math.max(p.biomeAtkMul, 1.24);
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.04 * dt);
      d._toastOnce(zn.toast);
    } else if (zn.kind === 'dragon_breath_vent') {
      p.biomeMoveMul = Math.max(p.biomeMoveMul, 1.18);
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.055 * dt);
      if (p.maxMp > 0 && p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.075 * dt);
      d._toastOnce(zn.toast);
    } else if (zn.kind === 'lighthouse_blessing') {
      p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.22);
      p.biomeAtkMul = Math.max(p.biomeAtkMul, 1.15);
      d._toastOnce(zn.toast);
    } else if (zn.kind === 'sunbeam_glade') {
      p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.25);
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.045 * dt);
      if (p.maxMp > 0 && p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.06 * dt);
      d._toastOnce(zn.toast);
    } else if (zn.kind === 'long_chau_resonance') {
      p.biomeAtkMul = Math.max(p.biomeAtkMul, 1.22);
      p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.2);
      if (p.maxMp > 0 && p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.08 * dt);
      d._toastOnce(zn.toast);
    }
  }

  for (const zn of d.hoi3Zones) {
    if (p.dead || p.dashActiveT > 0 || Math.hypot(p.pos.x - zn.x, p.pos.z - zn.z) > zn.r) continue;
    if (zn.kind === 'mud_slow') {
      p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.68);
      d._toastOnce(zn.toast);
    } else if (zn.kind === 'petrify_mist' && !shelteredFromPetrify) {
      p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.62);
      d._toastOnce(zn.toast);
    }
  }

  // Mạch Phun Dung Nham Đáy Biển (Map 28) / Lôi Vũ Mắt Bão (Map 29) / Xoáy Thủy Lôi Vực Hạ Long (Map 30)
  const phun = PHUN[d.biome];
  if (phun) nhipPhun(d, dt, game, phun);
}
