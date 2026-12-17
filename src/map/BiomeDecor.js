import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../core/rng.js';
import { getLoadedDecorTextures } from './FireDecor.js';
import { hasRoomModel, placeRoomModel } from './RoomModels.js';
import { camera as camCfg } from '../data/render.json';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Chặng 5 (V2 Polished) — Hệ thống Cảnh Quan 3D Có Vân Vật Liệu & 10 Cơ Chế Tương Tác Đặc Trưng cho 10 Map Vùng 1 (Khởi Nguyên).

const STREAM_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const STREAM_FRAG = [
  'uniform float uTime;',
  'uniform vec3 uDeep;',
  'uniform vec3 uShallow;',
  'uniform vec3 uFoam;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 flowUv = vec2(vUv.x * 5.0 - uTime * 0.85, vUv.y * 3.2 + sin(vUv.x * 8.0 + uTime * 1.6) * 0.08);',
  '  float w1 = sin(flowUv.x * 6.283 + sin(flowUv.y * 9.0 + uTime * 2.1)) * 0.5 + 0.5;',
  '  float w2 = cos(flowUv.x * 11.0 - flowUv.y * 7.0 - uTime * 2.8) * 0.5 + 0.5;',
  '  float caustic = pow(clamp(w1 * 0.6 + w2 * 0.55, 0.0, 1.0), 2.6);',
  '  float bankFoam = smoothstep(0.36, 0.49, abs(vUv.y - 0.5));',
  '  vec3 col = mix(uDeep, uShallow, w1 * 0.65);',
  '  col = mix(col, uFoam, clamp(caustic * 0.72 + bankFoam * 0.65, 0.0, 1.0));',
  '  float edgeFade = 1.0 - smoothstep(0.45, 0.5, abs(vUv.y - 0.5));',
  '  gl_FragColor = vec4(col, 0.86 * edgeFade);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const _dummy = new THREE.Object3D();
const _tmpV = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

// Bộ sinh vân bề mặt thủ tục (vỏ cây rêu, thớ gỗ cổ, đá tảng rêu phong, cột phù văn Đông Sơn, ruộng bậc thang, tia nắng mềm)
function makeProceduralTex(kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  if (kind === 'bark') {
    g.fillStyle = '#3c2e22';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = (i * 19) % 256;
      g.fillStyle = i % 3 === 0 ? '#261c14' : i % 5 === 0 ? '#35542e' : '#523f2f';
      g.fillRect(x, (i * 37) % 256, 4 + (i % 5), 38 + (i % 40));
    }
  } else if (kind === 'wood') {
    g.fillStyle = '#63462d';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 === 0 ? '#543a24' : '#6e4e32';
      g.fillRect(0, y, 256, 30);
      g.fillStyle = '#2d1e12';
      g.fillRect(0, y + 30, 256, 2);
    }
    g.fillStyle = 'rgba(72, 118, 66, 0.28)';
    for (let i = 0; i < 24; i++) g.fillRect((i * 43) % 240, (i * 61) % 240, 26, 10);
  } else if (kind === 'stone') {
    g.fillStyle = '#737874';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#3f4440';
    g.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      const shift = (y / 32) % 2 ? 32 : 0;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
      for (let x = shift; x < 256; x += 64) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 32);
        g.stroke();
      }
    }
    g.fillStyle = 'rgba(78, 122, 74, 0.34)';
    for (let i = 0; i < 36; i++) {
      g.beginPath();
      g.arc((i * 53) % 256, (i * 79) % 256, 12 + (i % 14), 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'runePillar') {
    g.fillStyle = '#23293a';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#f5be49';
    g.lineWidth = 4;
    for (let y = 18; y < 246; y += 38) {
      g.strokeRect(16, y, 224, 24);
      for (let x = 28; x < 224; x += 32) {
        g.beginPath();
        g.moveTo(x, y + 6);
        g.lineTo(x + 14, y + 12);
        g.lineTo(x + 6, y + 19);
        g.stroke();
      }
    }
  } else if (kind === 'rice') {
    g.fillStyle = '#cfa034';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 28) {
      g.fillStyle = '#e8be4a';
      g.fillRect(0, y, 256, 20);
      g.fillStyle = '#6e5226';
      g.fillRect(0, y + 20, 256, 8);
    }
  } else if (kind === 'godray') {
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, 'rgba(205, 255, 175, 0)');
    grd.addColorStop(0.25, 'rgba(205, 255, 175, 0.32)');
    grd.addColorStop(0.75, 'rgba(190, 255, 165, 0.16)');
    grd.addColorStop(1, 'rgba(180, 255, 160, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    // Làm mờ mềm hai mép biên ngang để không bao giờ lộ đường cắt đa giác
    g.globalCompositeOperation = 'destination-in';
    const hGrd = g.createLinearGradient(0, 0, 256, 0);
    hGrd.addColorStop(0, 'rgba(0,0,0,0)');
    hGrd.addColorStop(0.5, 'rgba(0,0,0,1)');
    hGrd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hGrd;
    g.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (kind !== 'godray') {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
  }
  return tex;
}

function makeRingMesh(innerR, outerR, hex, opacity = 0.72) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(innerR, outerR, 32),
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.042;
  return m;
}

function makeDiscMesh(radius, hex, opacity = 0.55, additive = false) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 28),
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.032;
  return m;
}

export class BiomeDecor {
  constructor(map, mapDef, theme) {
    this.map = map;
    this.mapDef = mapDef || { id: 'map_01', biome: 'cuc_phuong' };
    this.biome = this.mapDef.biome || this._inferBiome(this.mapDef.id);
    this.theme = theme;
    this.group = new THREE.Group();
    this.group.name = `biome_${this.biome}`;
    this.rng = makeRng((this.mapDef.seed || 10001) + 919);

    this.time = 0;
    this.toastCd = 0;
    this.gameRef = null;

    this.solidObstacles = []; // Va chạm tròn cho các cụm tinh thể / cột cảnh quan
    this.mushrooms = []; // Map 1
    this.streamMat = null; // Map 2
    this.streamBandZ = null;
    this.springs = [];
    this.healTick = 0;
    this.bambooMesh = null; // Map 3
    this.bambooTransforms = [];
    this.sonicBamboos = [];
    this.stalactiteHazards = []; // Map 4
    this.stalactiteTimer = 2.4;
    this.mudPools = []; // Map 5
    this.gasBubbles = [];
    this.windParticles = null; // Map 6
    this.windData = [];
    this.banners = [];
    this.boulderHazards = [];
    this.boulderTimer = 3.0;
    this.waterWheel = null; // Map 7
    this.gongs = [];
    this.crystalPylons = []; // Map 8
    this.arcBeams = [];
    this.sacredBells = []; // Map 9
    this.cloudMesh = null; // Map 10
    this.cloudData = [];
    this.thunderNodes = [];
    this.thunderTimer = 2.6;
    this.ambientMotes = null;
    this.motesData = [];
    this.groundMistMat = null;
    this.abyssMistMat = null;
    this.dragonVeinMat = null;

    this._buildBiome();
    this._batchStaticMeshes();
  }

  // Gộp toàn bộ ~150 mesh cảnh quan tĩnh thành 3-5 draw-call duy nhất theo từng Material để khóa cứng 60 FPS!
  _batchStaticMeshes() {
    const dynamicObjs = new Set();
    const markTree = (o) => o?.traverse?.((c) => dynamicObjs.add(c));
    for (const m of this.mushrooms) markTree(m.ring);
    for (const s of this.springs) markTree(s.ring);
    for (const b of this.sonicBamboos) {
      markTree(b.pivot);
      markTree(b.ring);
    }
    for (const gb of this.gasBubbles) markTree(gb.mesh);
    for (const bn of this.banners) markTree(bn.flag);
    if (this.waterWheel) markTree(this.waterWheel);
    for (const cg of this.gongs) {
      markTree(cg.gongDisc);
      markTree(cg.ring);
    }
    for (const py of this.crystalPylons) {
      markTree(py.crystal);
      markTree(py.ring);
    }
    for (const sb of this.sacredBells) {
      markTree(sb.auraRing);
      markTree(sb.auraDisc);
      markTree(sb.bell);
    }
    for (const tn of this.thunderNodes) markTree(tn.ring);

    this.group.updateMatrixWorld(true);
    const invRoot = this.group.matrixWorld.clone().invert();
    const buckets = new Map();
    const toRemove = [];

    this.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      if (
        dynamicObjs.has(o) ||
        o.material === this.streamMat ||
        o.material === this.groundMistMat ||
        o.material === this.abyssMistMat ||
        o.material === this.dragonVeinMat
      ) {
        return;
      }
      const src = o.geometry;
      if (!src?.attributes?.position) return;
      const gi = src.index ? src.toNonIndexed() : src.clone();
      const count = gi.attributes.position.count;
      if (!gi.attributes.normal) gi.computeVertexNormals();
      if (!gi.attributes.uv) {
        gi.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      // Xóa các attribute thừa (nếu có) để đồng nhất schema trước khi mergeGeometries
      for (const k of Object.keys(gi.attributes)) {
        if (k !== 'position' && k !== 'normal' && k !== 'uv') gi.deleteAttribute(k);
      }
      const relMat = invRoot.clone().multiply(o.matrixWorld);
      gi.applyMatrix4(relMat);
      let list = buckets.get(o.material);
      if (!list) {
        list = [];
        buckets.set(o.material, list);
      }
      list.push(gi);
      toRemove.push(o);
    });

    for (const o of toRemove) {
      o.removeFromParent();
      o.geometry?.dispose();
    }

    for (const [mat, geos] of buckets.entries()) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      const batchMesh = new THREE.Mesh(merged, mat);
      batchMesh.castShadow = false;
      batchMesh.receiveShadow = false;
      this.group.add(batchMesh);
    }
  }

  _inferBiome(id) {
    const table = {
      map_01: 'cuc_phuong',
      map_02: 'suoi_da_bac',
      map_03: 'rung_truc',
      map_04: 'hang_con_moong',
      map_05: 'dam_van_long',
      map_06: 'deo_da_deo',
      map_07: 'mai_chau',
      map_08: 'dong_nguoi_xua',
      map_09: 'den_thuong',
      map_10: 'dinh_tan_vien',
    };
    return table[id] || 'cuc_phuong';
  }

  // Chọn điểm đặt vật thể tương tác nằm gọn giữa lòng đại lộ (cách tường ít nhất clearance mét để vòng sáng không bao giờ ăn vào tường!)
  _spinePoints(count, zMin = 38, zMax = 136, maxJitterX = 1.6, clearance = 2.8) {
    const pts = [];
    const { maze } = this.map;
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5;
      const z = zMax - u * (zMax - zMin);
      const baseX = maze.spineXAt ? maze.spineXAt(z) : this.map.sizeX * 0.5;
      let px = baseX + this.rng.range(-maxJitterX, maxJitterX);
      const pz = z + this.rng.range(-1.2, 1.2);
      const clear = (x) =>
        !this.map.isWallAt(x, pz) &&
        !this.map.isWallAt(x - clearance, pz) &&
        !this.map.isWallAt(x + clearance, pz);
      if (!clear(px)) px = baseX;
      if (!this.map.isWallAt(px, pz)) pts.push({ x: px, z: pz, spineX: baseX });
    }
    return pts;
  }

  _edgePoints(count, offsetMin = 9.2, offsetMax = 12.8, zMin = 34, zMax = 144) {
    const pts = [];
    const { maze } = this.map;
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5;
      const z = zMax - u * (zMax - zMin);
      const spineX = maze.spineXAt ? maze.spineXAt(z) : this.map.sizeX * 0.5;
      const side = i % 2 === 0 ? -1 : 1;
      pts.push({
        x: spineX + side * this.rng.range(offsetMin, offsetMax),
        z,
        side,
        spineX,
      });
    }
    return pts;
  }

  _spawnAmbientMotes(count, hex, yMin, yMax, speedY, size = 0.075) {
    const geo = new THREE.OctahedronGeometry(size, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.InstancedMesh(geo, mat, count);
    this.ambientMotes.frustumCulled = false;
    const { maze } = this.map;
    for (let i = 0; i < count; i++) {
      const z = this.rng.range(20, 156);
      const sx = maze.spineXAt ? maze.spineXAt(z) : this.map.sizeX * 0.5;
      this.motesData.push({
        x: sx + this.rng.range(-12, 12),
        y: this.rng.range(yMin, yMax),
        z,
        yMin,
        yMax,
        vy: speedY * this.rng.range(0.65, 1.45),
        phase: this.rng.range(0, Math.PI * 2),
        amp: this.rng.range(0.4, 1.3),
      });
    }
    this.group.add(this.ambientMotes);
  }

  _buildBiome() {
    switch (this.biome) {
      case 'cuc_phuong':
        this._buildMap01CucPhuong();
        break;
      case 'suoi_da_bac':
        this._buildMap02SuoiDaBac();
        break;
      case 'rung_truc':
        this._buildMap03RungTruc();
        break;
      case 'hang_con_moong':
        this._buildMap04HangConMoong();
        break;
      case 'dam_van_long':
        this._buildMap05DamVanLong();
        break;
      case 'deo_da_deo':
        this._buildMap06DeoDaDeo();
        break;
      case 'mai_chau':
        this._buildMap07MaiChau();
        break;
      case 'dong_nguoi_xua':
        this._buildMap08DongNguoiXua();
        break;
      case 'den_thuong':
        this._buildMap09DenThuong();
        break;
      case 'dinh_tan_vien':
        this._buildMap10DinhTanVien();
        break;
    }
  }

  // ==========================================================================
  // MAP 1 — BÌA RỪNG CÚC PHƯƠNG (240m x 240m — Đêm Rừng Nguyên Sinh Âm U, Phế Tích Thành Cổ & Tử Địa Huyệt Boss 46m)
  // Tuyệt đối KHÔNG dùng khối hình học thô (nấm tròn hoạt hình / cây cầu đa diện).
  // Dùng hoàn toàn ảnh vẽ chi tiết AI + model 3D GLB thật + shader sương là mặt đất & mạch rồng Long Mạch.
  // ==========================================================================
  _buildMap01CucPhuong() {
    const tex = getLoadedDecorTextures() || {};
    const { maze } = this.map;
    const yawRad = THREE.MathUtils.degToRad(camCfg.yaw || 45);

    const makeBillboardGeo = (w, h, tilt = 0.34) => {
      const g = new THREE.PlaneGeometry(w, h);
      g.translate(0, h * 0.5, 0);
      g.rotateX(-tilt);
      g.rotateY(yawRad);
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.85, 0.52);
      return g;
    };

    // 1. DẢI VÂN RỒNG LONG MẠCH RẠN NỨT DƯỚI ĐẤT (từ Tiền Đồn -> Quảng Trường Trống Đồng -> Tử Địa Huyệt Boss)
    if (maze.dragonWaypoints && maze.dragonWaypoints.length >= 2) {
      const curvePts = maze.dragonWaypoints.map(([x, z]) => new THREE.Vector3(x, 0.024, z));
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const segs = 160;
      const samples = curve.getSpacedPoints(segs);
      const pos = [];
      const uvs = [];
      const idx = [];
      const halfW = 1.15;
      for (let i = 0; i <= segs; i++) {
        const p = samples[i];
        const pNext = samples[Math.min(segs, i + 1)];
        const pPrev = samples[Math.max(0, i - 1)];
        const tx = pNext.x - pPrev.x;
        const tz = pNext.z - pPrev.z;
        const len = Math.max(1e-4, Math.hypot(tx, tz));
        const nx = -tz / len;
        const nz = tx / len;
        const wobble = Math.sin(i * 0.42) * 0.28;
        pos.push(p.x + nx * (halfW + wobble), 0.024, p.z + nz * (halfW + wobble));
        pos.push(p.x - nx * (halfW - wobble), 0.024, p.z - nz * (halfW - wobble));
        uvs.push(0, i * 0.35, 1, i * 0.35);
        if (i < segs) {
          const b = i * 2;
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const veinGeo = new THREE.BufferGeometry();
      veinGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      veinGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      veinGeo.setIndex(idx);

      this.dragonVeinMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uHealed: { value: 0 },
        },
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'uniform float uHealed;',
          'varying vec2 vUv;',
          'void main() {',
          '  float center = abs(vUv.x - 0.5) * 2.0;',
          '  float meander = sin(vUv.y * 6.2 + sin(vUv.y * 2.3) * 1.6) * 0.24;',
          '  float d = abs((vUv.x - 0.5) + meander);',
          '  float core = 1.0 - smoothstep(0.02, 0.14, d);',
          '  float branch = (1.0 - smoothstep(0.01, 0.07, abs(d - 0.16 * abs(sin(vUv.y * 9.0))))) * 0.55;',
          '  float edgeFade = 1.0 - smoothstep(0.68, 0.98, center);',
          '  float pulse = 0.55 + 0.45 * sin(vUv.y * 1.4 - uTime * 2.2);',
          '  vec3 cursedCol = mix(vec3(0.32, 0.04, 0.02), vec3(0.86, 0.18, 0.07), pulse);',
          '  vec3 healedCol = mix(vec3(0.95, 0.62, 0.12), vec3(1.0, 0.92, 0.52), core);',
          '  vec3 col = mix(cursedCol, healedCol, uHealed);',
          '  float alpha = (core * (0.34 + 0.52 * uHealed) + branch * 0.28) * edgeFade * (0.65 + 0.35 * pulse);',
          '  if (alpha < 0.01) discard;',
          '  gl_FragColor = vec4(col, alpha);',
          '  #include <colorspace_fragment>',
          '}',
        ].join('\n'),
      });
      const veinMesh = new THREE.Mesh(veinGeo, this.dragonVeinMat);
      veinMesh.renderOrder = 2;
      this.group.add(veinMesh);
    }

    // 2. MỐC KHỔNG LỒ MAP 1: CỔ TRỐNG ĐỒNG ĐÔNG SƠN NẰM NGHIÊNG NỬA CHÌM DƯỚI ĐẤT BÙN & RỄ ĐA (Quảng trường trung tâm)
    if (maze.landmarkDrum) {
      const { x, z } = maze.landmarkDrum;
      if (hasRoomModel('1_trong_dong_co_chim_dat')) {
        const drum3d = placeRoomModel(
          '1_trong_dong_co_chim_dat',
          [{ x, z, y: -0.14, dx: 1, dz: 1, scale: 1.15 }],
          { color: '#dfd2b7', emissive: '#2e2313', shadow: true },
        );
        drum3d.material = patchWallOcclusion(drum3d.material);
        this.group.add(drum3d);
      } else if (tex.drumSink) {
        const drumMat = patchWallOcclusion(
          new THREE.MeshLambertMaterial({
            map: tex.drumSink,
            color: 0xcabfa8,
            emissive: 0x16140e,
            alphaTest: 0.32,
            alphaToCoverage: true,
          }),
        );
        const drumCard = new THREE.Mesh(makeBillboardGeo(6.2, 5.4, 0.42), drumMat);
        drumCard.position.set(x, -0.18, z);
        this.group.add(drumCard);
      }
      this.solidObstacles.push({ x, z, r: 2.35 });
    }

    // 3. CỔNG THÀNH ĐÁ ONG ĐỔ SẬP TRƯỚC CẦU TỬ KHÍ VÀO HUYỆT BOSS 46M (2_cong_thanh_da_ong_sap.glb thật!)
    if (maze.ruinedArch) {
      const { x, z } = maze.ruinedArch;
      const hasCustomArch = hasRoomModel('2_cong_thanh_da_ong_sap');
      const archId = hasCustomArch ? '2_cong_thanh_da_ong_sap' : hasRoomModel('cong_lang') ? 'cong_lang' : null;
      if (archId) {
        const archMesh = placeRoomModel(
          archId,
          [{ x, z, y: -0.06, dx: 0, dz: 1, scale: hasCustomArch ? 1.14 : 1.12 }],
          hasCustomArch
            ? { color: '#cbbba6', emissive: '#291a11', shadow: true }
            : { color: '#6b6257', emissive: '#170d09', shadow: true },
        );
        archMesh.material = patchWallOcclusion(archMesh.material);
        this.group.add(archMesh);
        // Hai trụ đá hai bên cổng có va chạm vật lý thật, ở giữa rộng ~4.4m cho người chơi bước xuyên qua cổng vòm!
        this.solidObstacles.push({ x: x - 3.15, z, r: 0.92 }, { x: x + 3.15, z, r: 0.92 });
      }
    }

    // 4. TÁM BIA ĐÁ TRẤN YỂM GÃY QUẤN XÍCH SẮT BAO QUANH MÉP VỰC TỬ ĐỊA HUYỆT BOSS 46M
    if (maze.bossCrater) {
      const { cx, cz, radius } = maze.bossCrater;
      const obeliskSpots = [];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.38;
        // Chừa lối Cổng Kết Giới ở phía Nam (+Z, ang ~ PI/2)
        if (Math.abs(Math.sin(ang) - 1) < 0.16 && Math.cos(ang) > -0.45 && Math.cos(ang) < 0.45) continue;
        const ox = cx + Math.cos(ang) * (radius - 1.9);
        const oz = cz + Math.sin(ang) * (radius - 1.9);
        if (!this.map.isWallAt(ox, oz)) {
          obeliskSpots.push({ x: ox, z: oz, y: -0.06, dx: cx - ox, dz: cz - oz, scale: 0.95 + (i % 3) * 0.08 });
          this.solidObstacles.push({ x: ox, z: oz, r: 0.92 });
        }
      }
      if (obeliskSpots.length) {
        if (hasRoomModel('4_bia_da_tran_yem_gay')) {
          const ob = placeRoomModel('4_bia_da_tran_yem_gay', obeliskSpots, { color: '#c4bab0', emissive: '#38130c', shadow: false });
          ob.material = patchWallOcclusion(ob.material);
          this.group.add(ob);
        } else if (tex.sealObelisk) {
          const obMat = patchWallOcclusion(
            new THREE.MeshLambertMaterial({
              map: tex.sealObelisk,
              color: 0x9c9288,
              emissive: 0x290a06,
              alphaTest: 0.32,
              alphaToCoverage: true,
            }),
          );
          const obGeo = makeBillboardGeo(2.55, 3.65, 0.28);
          const inst = new THREE.InstancedMesh(obGeo, obMat, obeliskSpots.length);
          obeliskSpots.forEach((s, idx) => {
            _dummy.position.set(s.x, -0.08, s.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.setScalar(0.94 + (idx % 3) * 0.08);
            _dummy.updateMatrix();
            inst.setMatrixAt(idx, _dummy.matrix);
          });
          inst.computeBoundingSphere();
          this.group.add(inst);
        }
      }
    }

    // 5. KHÚC GỖ LIM CỔ THỤ MỤC PHỦ ĐÁ RÊU & GỐC ĐA RỄ BẠNH ĐÁ VÔI RẢI KHẮP BỜ ĐẤT ĐÁ HOANG VU (tự nhận GLB khi có!)
    const logSpots = [];
    const buttressSpots = [];
    for (const r of maze.rooms) {
      if (r.kind === 'boss') continue;
      const [rx, rz] = r.center;
      const tryLogs = r.kind === 'start' ? 1 : 2;
      for (let k = 0; k < tryLogs; k++) {
        const a = this.rng.range(0, Math.PI * 2);
        const dist = this.rng.range(r.kind === 'start' ? 6.8 : 5.4, 9.4);
        const px = rx + Math.cos(a) * dist;
        const pz = rz + Math.sin(a) * dist;
        if (!this.map.isWallAt(px, pz) && !this.map.isWallAt(px + 1.4, pz) && !this.map.isWallAt(px - 1.4, pz)) {
          if (logSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 12.5)) {
            logSpots.push({ x: px, z: pz, dx: Math.cos(a + 1.2), dz: Math.sin(a + 1.2), sc: this.rng.range(0.9, 1.22), scale: this.rng.range(0.9, 1.22) });
            this.solidObstacles.push({ x: px, z: pz, r: 0.92 });
          }
        }
      }
      // Đặt Gốc Đa Cổ Thụ Rễ Bạnh Bám Đá trên bờ đất đá ngay mép trảng rừng
      for (let t = 0; t < 4; t++) {
        const a = this.rng.range(0, Math.PI * 2);
        const px = rx + Math.cos(a) * this.rng.range(9.5, 14.5);
        const pz = rz + Math.sin(a) * this.rng.range(9.5, 14.5);
        const [tx, tz] = this.map.tileAt(px, pz);
        if (this.map.isWallTile(tx, tz) && maze.wallKind?.[tz * maze.W + tx] === 3) {
          if (buttressSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 14.5)) {
            const sc = this.rng.range(0.95, 1.34);
            buttressSpots.push({ x: px, z: pz, dx: rx - px, dz: rz - pz, sc, scale: sc });
          }
        }
      }
    }
    // Bổ sung đá rêu gỗ mục & gốc đa rễ bạnh dọc các bờ đường mòn hoang vu (corridorNodes)
    for (const cn of maze.corridorNodes || []) {
      const [cx, cz] = cn.center;
      for (let t = 0; t < 3; t++) {
        const a = this.rng.range(0, Math.PI * 2);
        const px = cx + Math.cos(a) * this.rng.range(5.2, 8.2);
        const pz = cz + Math.sin(a) * this.rng.range(5.2, 8.2);
        const [tx, tz] = this.map.tileAt(px, pz);
        if (this.map.isWallTile(tx, tz) && maze.wallKind?.[tz * maze.W + tx] === 3) {
          if (this.rng.chance(0.45) && logSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 13.5)) {
            const sc = this.rng.range(0.88, 1.18);
            logSpots.push({ x: px, z: pz, dx: cx - px, dz: cz - pz, sc, scale: sc });
          } else if (buttressSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 15.5)) {
            const sc = this.rng.range(0.92, 1.28);
            buttressSpots.push({ x: px, z: pz, dx: cx - px, dz: cz - pz, sc, scale: sc });
          }
        }
      }
    }

    if (logSpots.length) {
      if (hasRoomModel('5_than_cay_muc_da_reu')) {
        const lg = placeRoomModel(
          '5_than_cay_muc_da_reu',
          logSpots.map((s) => ({ ...s, y: -0.06 })),
          { color: '#bfb39e', emissive: '#1e1912', shadow: false },
        );
        lg.material = patchWallOcclusion(lg.material);
        this.group.add(lg);
      } else if (tex.rotLog) {
        const logMat = patchWallOcclusion(
          new THREE.MeshLambertMaterial({
            map: tex.rotLog,
            color: 0x998e7c,
            emissive: 0x0e0b08,
            alphaTest: 0.32,
            alphaToCoverage: true,
          }),
        );
        const logGeo = makeBillboardGeo(3.2, 2.35, 0.44);
        const inst = new THREE.InstancedMesh(logGeo, logMat, logSpots.length);
        logSpots.forEach((s, idx) => {
          _dummy.position.set(s.x, -0.06, s.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(s.sc);
          _dummy.updateMatrix();
          inst.setMatrixAt(idx, _dummy.matrix);
        });
        inst.computeBoundingSphere();
        this.group.add(inst);
      }
    }

    if (buttressSpots.length) {
      if (hasRoomModel('3_goc_da_co_thu_re_banh')) {
        const rt = placeRoomModel(
          '3_goc_da_co_thu_re_banh',
          buttressSpots.map((s) => ({ ...s, y: -0.1 })),
          { color: '#b8ae9b', emissive: '#191711', shadow: false },
        );
        rt.material = patchWallOcclusion(rt.material);
        this.group.add(rt);
      } else if (tex.rootTrunk) {
        const rootMat = patchWallOcclusion(
          new THREE.MeshLambertMaterial({
            map: tex.rootTrunk,
            color: 0x807868,
            emissive: 0x0b0a07,
            alphaTest: 0.32,
            alphaToCoverage: true,
          }),
        );
        const rootGeo = makeBillboardGeo(5.4, 5.2, 0.34);
        const inst = new THREE.InstancedMesh(rootGeo, rootMat, buttressSpots.length);
        buttressSpots.forEach((s, idx) => {
          _dummy.position.set(s.x, 0.22, s.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(s.sc);
          _dummy.updateMatrix();
          inst.setMatrixAt(idx, _dummy.matrix);
        });
        inst.computeBoundingSphere();
        this.group.add(inst);
      }
    }

    // 6. LỚP SƯƠNG LẠNH BÒ SÁT MẶT ĐẤT RỪNG ĐÊM & SƯƠNG MÁU ĐEN DƯỚI ĐÁY VỰC HUYỆT BOSS
    const MIST_VERT = [
      'varying vec2 vUv;',
      'varying vec3 vWorld;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorld = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\n');
    const MIST_FRAG = [
      'uniform float uTime;',
      'uniform vec3 uMistCol;',
      'uniform float uDensity;',
      'varying vec2 vUv;',
      'varying vec3 vWorld;',
      'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float n2(vec2 p){',
      '  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f*f*(3.0-2.0*f);',
      '  return mix(mix(h2(i), h2(i+vec2(1.0,0.0)), u.x), mix(h2(i+vec2(0.0,1.0)), h2(i+vec2(1.0,1.0)), u.x), u.y);',
      '}',
      'void main() {',
      '  vec2 q = vWorld.xz * 0.055 + vec2(uTime * 0.032, -uTime * 0.021);',
      '  float f = n2(q) * 0.58 + n2(q * 2.3 - uTime * 0.04) * 0.42;',
      '  float radial = 1.0 - smoothstep(0.22, 0.5, length(vUv - 0.5));',
      '  float a = smoothstep(0.34, 0.86, f) * radial * uDensity;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(uMistCol, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n');

    this.groundMistMat = new THREE.ShaderMaterial({
      vertexShader: MIST_VERT,
      fragmentShader: MIST_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMistCol: { value: new THREE.Color('#20383a') },
        uDensity: { value: 0.36 },
      },
    });
    for (const r of maze.rooms) {
      if (r.kind === 'boss') continue;
      const mPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), this.groundMistMat);
      mPlane.rotation.x = -Math.PI * 0.5;
      mPlane.position.set(r.center[0], 0.16, r.center[1]);
      mPlane.renderOrder = 3;
      this.group.add(mPlane);
    }

    if (maze.bossCrater) {
      this.abyssMistMat = new THREE.ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMistCol: { value: new THREE.Color('#2e0907') },
          uDensity: { value: 0.62 },
        },
      });
      const abyssPlane = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), this.abyssMistMat);
      abyssPlane.rotation.x = -Math.PI * 0.5;
      abyssPlane.position.set(maze.bossCrater.cx, -0.35, maze.bossCrater.cz);
      abyssPlane.renderOrder = 3;
      this.group.add(abyssPlane);
    }

    // 7. ĐOM ĐÓM HỔ PHÁCH RỪNG GIÀ & TÀN LỬA HUYẾT KHÍ QUANH TỬ ĐỊA (phân bố toàn bản đồ 240x240m)
    const count = 135;
    const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xffc46b,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.InstancedMesh(moteGeo, moteMat, count);
    this.ambientMotes.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const inBoss = i < 36 && maze.bossCrater;
      const cx = inBoss ? maze.bossCrater.cx : this.rng.range(18, this.map.sizeX - 18);
      const cz = inBoss ? maze.bossCrater.cz : this.rng.range(18, this.map.sizeZ - 18);
      const rad = inBoss ? this.rng.range(2, 24) : 0;
      const ang = this.rng.range(0, Math.PI * 2);
      this.motesData.push({
        x: cx + Math.cos(ang) * rad,
        y: this.rng.range(0.3, 3.4),
        z: cz + Math.sin(ang) * rad,
        yMin: 0.25,
        yMax: 3.6,
        vy: (inBoss ? 0.42 : 0.2) * this.rng.range(0.65, 1.4),
        phase: this.rng.range(0, Math.PI * 2),
        amp: this.rng.range(0.45, 1.35),
      });
    }
    this.group.add(this.ambientMotes);
  }

  // ==========================================================================
  // MAP 2 — KHE SUỐI ĐÁ BẠC: Shader nước chảy thật, cầu gỗ vân thớ rêu phong vừa khít lòng cầu + Mạch Linh Tuyền
  // ==========================================================================
  _buildMap02SuoiDaBac() {
    const bz = this.map.maze.bridgeZ || 93;
    this.streamBandZ = [bz - 7.0, bz + 7.0];
    const woodTex = makeProceduralTex('wood');
    const stoneTex = makeProceduralTex('stone');

    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: STREAM_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#0c4f73') },
        uShallow: { value: new THREE.Color('#24b6e0') },
        uFoam: { value: new THREE.Color('#e6fbff') },
      },
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(78, 14.5), this.streamMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(this.map.sizeX * 0.5, 0.036, bz);
    this.group.add(river);

    const pebbleMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xb8ccd6, roughness: 0.58 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9c7b56, roughness: 0.82 });
    const bridgeX = this.map.maze.spineXAt ? this.map.maze.spineXAt(bz) : this.map.sizeX * 0.5;

    // Đá cuội dẹt tự nhiên dọc hai bờ suối (tránh mặt cầu ở giữa)
    for (let i = 0; i < 32; i++) {
      const dx = (i % 2 === 0 ? -1 : 1) * this.rng.range(4.2, 14.0);
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(this.rng.range(0.28, 0.62), 1), pebbleMat);
      peb.position.set(bridgeX + dx, 0.08, bz + this.rng.range(-6.8, 6.8));
      peb.scale.set(1.2, 0.36, 1.0);
      this.group.add(peb);
    }

    // Cầu gỗ cổ rộng 6.8m (nằm gọn hoàn toàn trong lòng cầu 12m, có xà ngang nối liền các trụ gỗ)
    const bridgeGrp = new THREE.Group();
    for (let z = bz - 6.2; z <= bz + 6.2; z += 1.05) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.09, 0.84), woodMat);
      plank.position.set(bridgeX, 0.055, z);
      bridgeGrp.add(plank);
    }
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 12.6, 6).rotateX(Math.PI * 0.5), woodMat);
      rail.position.set(bridgeX + s * 3.35, 0.92, bz);
      bridgeGrp.add(rail);
      for (let z = bz - 6; z <= bz + 6; z += 3) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 7), woodMat);
        post.position.set(bridgeX + s * 3.35, 0.55, z);
        bridgeGrp.add(post);
      }
    }
    this.group.add(bridgeGrp);

    // 3 Mạch Linh Tuyền đặt chính tâm đại lộ (không chạm tường biên)
    for (const pt of this._spinePoints(3, 42, 128, 1.0, 3.2)) {
      const spring = new THREE.Group();
      spring.position.set(pt.x, 0, pt.z);
      spring.add(makeDiscMesh(2.15, 0x24d8ff, 0.36, true));
      const ring = makeRingMesh(2.0, 2.3, 0x9ef6ff, 0.72);
      spring.add(ring);
      this.group.add(spring);
      this.springs.push({ x: pt.x, z: pt.z, ring, radius: 2.3 });
    }

    this._spawnAmbientMotes(70, 0xb8f6ff, 0.25, 2.8, 0.35, 0.06);
  }

  // ==========================================================================
  // MAP 3 — RỪNG TRÚC MỘC CHÂU: 160 thân trúc có đốt xanh mướt, cầu treo tre + Cụm Trúc Linh Khí
  // ==========================================================================
  _buildMap03RungTruc() {
    const count = 160;
    const stalkGeo = new THREE.CylinderGeometry(0.11, 0.15, 7.2, 7);
    stalkGeo.translate(0, 3.6, 0);
    const stalkMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ color: 0x3ab85c, emissive: 0x0d3b19, roughness: 0.46 }),
    );
    this.bambooMesh = new THREE.InstancedMesh(stalkGeo, stalkMat, count);
    this.bambooMesh.frustumCulled = false;

    const edges = this._edgePoints(count, 8.6, 14.8, 22, 152);
    for (let i = 0; i < count; i++) {
      const p = edges[i];
      const sc = this.rng.range(0.82, 1.32);
      this.bambooTransforms.push({ x: p.x, z: p.z, sc, phase: this.rng.range(0, Math.PI * 2) });
      _dummy.position.set(p.x, 0, p.z);
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      this.bambooMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.group.add(this.bambooMesh);

    const bz = this.map.maze.bridgeZ || 93;
    const bx = this.map.maze.spineXAt ? this.map.maze.spineXAt(bz) : this.map.sizeX * 0.5;
    const bambooBridgeMat = new THREE.MeshStandardMaterial({ map: makeProceduralTex('wood'), color: 0x72b856, roughness: 0.6 });
    const mistAbyss = makeDiscMesh(9.5, 0x9fe6c8, 0.2, true);
    mistAbyss.position.set(bx, 0.02, bz);
    this.group.add(mistAbyss);
    for (let z = bz - 5.8; z <= bz + 5.8; z += 0.9) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 6.8, 7), bambooBridgeMat);
      pole.rotation.z = Math.PI * 0.5;
      pole.position.set(bx, 0.055, z);
      this.group.add(pole);
    }

    const glowBambooMat = new THREE.MeshStandardMaterial({ color: 0x5eff9a, emissive: 0x1bb858, emissiveIntensity: 1.2 });
    for (const pt of this._spinePoints(6, 36, 134, 1.4, 2.8)) {
      const node = new THREE.Group();
      node.position.set(pt.x, 0, pt.z);
      const pivot = new THREE.Group();
      for (const [dx, dz, h] of [[0, 0, 3.4], [0.28, 0.18, 2.9], [-0.26, -0.2, 3.1]]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 7), glowBambooMat);
        st.position.set(dx, h * 0.5, dz);
        pivot.add(st);
      }
      const ring = makeRingMesh(1.4, 1.7, 0x5eff9a, 0.62);
      node.add(pivot, ring);
      this.group.add(node);
      this.sonicBamboos.push({ x: pt.x, z: pt.z, pivot, ring, cd: 0, whipT: 0 });
    }

    this._spawnAmbientMotes(85, 0x8cffab, 0.4, 4.5, -0.35, 0.075);
  }

  // ==========================================================================
  // MAP 4 — HANG CON MOONG: Vòm thạch nhũ đá cổ, vách đá khắc thú đồng tiền sử (KHÔNG xương người) + Bẫy Thạch Nhũ
  // ==========================================================================
  _buildMap04HangConMoong() {
    const stoneTex = makeProceduralTex('stone');
    const rockMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x6e5c49, roughness: 0.88 }));
    const bronzeCarveMat = new THREE.MeshStandardMaterial({
      map: makeProceduralTex('runePillar'),
      color: 0xf5b84d,
      emissive: 0xb86e14,
      emissiveIntensity: 0.95,
      roughness: 0.42,
    });

    for (const pt of this._edgePoints(14, 8.8, 11.4, 28, 146)) {
      const stalag = new THREE.Mesh(new THREE.ConeGeometry(this.rng.range(0.65, 1.15), this.rng.range(2.8, 4.6), 7), rockMat);
      stalag.position.set(pt.x, 1.4, pt.z);
      this.group.add(stalag);

      if (Math.abs(pt.z % 18) < 9) {
        const slab = new THREE.Group();
        slab.position.set(pt.spineX + pt.side * 8.4, 1.45, pt.z);
        slab.rotation.y = -pt.side * Math.PI * 0.5;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.9), rockMat);
        plinth.position.y = -1.25;
        const monolith = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, 0.55), rockMat);
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.95, 0.12), bronzeCarveMat);
        plaque.position.z = 0.28;
        slab.add(plinth, monolith, plaque);
        this.group.add(slab);
      }
    }

    this._spawnAmbientMotes(65, 0xffc46b, 0.3, 3.8, -0.45, 0.055);
  }

  // ==========================================================================
  // MAP 5 — ĐẦM LẦY VÂN LONG: Núi đá vôi có vân đá, thuyền nan gỗ, Hoa Súng Tím 6 cánh & lá sen + Bùn Lầy
  // ==========================================================================
  _buildMap05DamVanLong() {
    const stoneTex = makeProceduralTex('stone');
    const woodTex = makeProceduralTex('wood');
    const karstMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x455466, roughness: 0.86, flatShading: true }));
    const woodBoatMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x73583d, roughness: 0.85, side: THREE.DoubleSide });
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xdf6eff, emissive: 0x7d1fb8, emissiveIntensity: 1.05, roughness: 0.35 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x24593a, roughness: 0.7 });
    const reedMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, emissive: 0x3b4859, roughness: 0.65 });

    for (const pt of this._edgePoints(16, 9.6, 13.8, 24, 150)) {
      const peak = new THREE.Mesh(new THREE.DodecahedronGeometry(this.rng.range(2.2, 3.4), 1), karstMat);
      peak.position.set(pt.x, 2.8, pt.z);
      peak.scale.y = 2.2;
      this.group.add(peak);

      for (let r = 0; r < 3; r++) {
        const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 1.65, 5), reedMat);
        reed.position.set(pt.spineX + pt.side * (7.2 + r * 0.4), 0.82, pt.z + r * 0.5);
        reed.rotation.z = pt.side * 0.18;
        this.group.add(reed);
      }
    }

    for (const pt of this._spinePoints(3, 46, 126, 0.6, 3.0)) {
      const boat = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 3.0, 8, 1, false, 0, Math.PI), woodBoatMat);
      boat.position.set(pt.spineX + 4.4, 0.14, pt.z);
      boat.rotation.set(0.15, 0.35, Math.PI * 0.52);
      this.group.add(boat);
    }

    // 6 Vũng Bùn Lầy + Hoa Súng Tím 6 cánh nở trên lá sen tròn
    for (const pt of this._spinePoints(6, 34, 136, 1.2, 3.1)) {
      const mud = makeDiscMesh(2.75, 0x191421, 0.82, false);
      mud.position.set(pt.x, 0.026, pt.z);
      const rim = makeRingMesh(2.6, 2.82, 0x8a4fff, 0.42);
      rim.position.set(pt.x, 0.034, pt.z);

      const lotus = new THREE.Group();
      lotus.position.set(pt.x + 0.85, 0.045, pt.z - 0.55);
      const lilyPad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 12), padMat);
      lotus.add(lilyPad);
      for (let p = 0; p < 6; p++) {
        const a = (p * Math.PI) / 3;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), petalMat);
        petal.position.set(Math.cos(a) * 0.15, 0.12, Math.sin(a) * 0.15);
        petal.rotation.z = -Math.cos(a) * 0.55;
        petal.rotation.x = Math.sin(a) * 0.55;
        lotus.add(petal);
      }
      this.group.add(mud, rim, lotus);

      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x72f598, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      bubble.position.set(pt.x, 0.22, pt.z);
      this.group.add(bubble);

      this.mudPools.push({ x: pt.x, z: pt.z, radius: 2.75 });
      this.gasBubbles.push({ x: pt.x, z: pt.z, mesh: bubble, t: this.rng.range(0, 3.2), period: 3.4 });
    }

    this._spawnAmbientMotes(70, 0x8af2ff, 0.25, 2.6, 0.22, 0.065);
  }

  // ==========================================================================
  // MAP 6 — ĐÈO ĐÁ ĐẼO: Vách đá xám có vân, cờ phướn tách biệt không trùng đá + Gió Ngược & Đá Lăn
  // ==========================================================================
  _buildMap06DeoDaDeo() {
    const stoneTex = makeProceduralTex('stone');
    const woodTex = makeProceduralTex('wood');
    const cliffMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x6c7582, roughness: 0.86, flatShading: true }));
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xc43622, emissive: 0x3b0b06, side: THREE.DoubleSide, roughness: 0.72 });
    const poleMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x73583d, roughness: 0.8 });

    for (const pt of this._edgePoints(16, 9.8, 13.2, 24, 150)) {
      const spire = new THREE.Mesh(new THREE.DodecahedronGeometry(this.rng.range(2.0, 3.0), 1), cliffMat);
      spire.position.set(pt.x, 2.8, pt.z);
      spire.scale.y = 2.1;
      this.group.add(spire);

      // Đặt cột cờ lệch Z +4.2m và vào trong vách 5.4m để không bao giờ bị tảng đá chèn lên
      if (Math.abs(pt.z % 16) < 8) {
        const bGrp = new THREE.Group();
        bGrp.position.set(pt.spineX + pt.side * 5.4, 0, pt.z + 4.2);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.5, 6), poleMat);
        pole.position.y = 1.75;
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.64), clothMat);
        flag.position.set(0.66, 3.05, 0);
        bGrp.add(pole, flag);
        this.group.add(bGrp);
        this.banners.push({ flag, seed: pt.z });
      }
    }

    const dustCount = 90;
    const dustGeo = new THREE.BoxGeometry(0.55, 0.03, 0.03);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xe6d4b8, transparent: true, opacity: 0.45, depthWrite: false });
    this.windParticles = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    this.windParticles.frustumCulled = false;
    for (let i = 0; i < dustCount; i++) {
      const z = this.rng.range(20, 154);
      const sx = this.map.maze.spineXAt ? this.map.maze.spineXAt(z) : this.map.sizeX * 0.5;
      this.windData.push({
        x: sx + this.rng.range(-14, 14),
        y: this.rng.range(0.3, 3.2),
        z,
        vx: this.rng.range(8.5, 14.5),
        sx,
      });
    }
    this.group.add(this.windParticles);
  }

  // ==========================================================================
  // MAP 7 — THUNG LŨNG MAI CHÂU: Nhà sàn vân gỗ cổ, ruộng bậc thang nhiều tầng, guồng nước + Chiêng Đồng Đầu Bản
  // ==========================================================================
  _buildMap07MaiChau() {
    const woodTex = makeProceduralTex('wood');
    const riceTex = makeProceduralTex('rice');
    const timberMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8a6443, roughness: 0.82 }));
    const thatchMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: riceTex, color: 0x9e7738, roughness: 0.88 }));
    const riceGoldMat = new THREE.MeshStandardMaterial({ map: riceTex, color: 0xd9ad3b, emissive: 0x2e1e04, roughness: 0.78 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xff8c38 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xf2ba49, emissive: 0x593908, metalness: 0.65, roughness: 0.3 });

    for (const pt of this._edgePoints(8, 10.2, 12.2, 32, 142)) {
      const house = new THREE.Group();
      house.position.set(pt.x, 0, pt.z);
      for (const [cx, cz] of [[-1.4, -1.2], [1.4, -1.2], [-1.4, 1.2], [1.4, 1.2]]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.8, 6), timberMat);
        stilt.position.set(cx, 0.9, cz);
        house.add(stilt);
      }
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.55, 2.8), timberMat);
      cabin.position.y = 2.55;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.6, 4), thatchMat);
      roof.position.y = 4.12;
      roof.rotation.y = Math.PI * 0.25;
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
      lantern.position.set(-pt.side * 1.68, 2.2, 0);
      house.add(cabin, roof, lantern);
      this.group.add(house);

      // 3 bậc ruộng bậc thang xếp tầng tự nhiên
      for (let step = 0; step < 3; step++) {
        const terrace = new THREE.Mesh(new THREE.BoxGeometry(2.6 - step * 0.5, 0.22, 4.8 - step * 0.6), riceGoldMat);
        terrace.position.set(pt.spineX + pt.side * (8.4 + step * 0.9), 0.11 + step * 0.22, pt.z + 3.4);
        this.group.add(terrace);
      }
    }

    const bz = this.map.maze.bridgeZ || 93;
    const bx = this.map.maze.spineXAt ? this.map.maze.spineXAt(bz) : this.map.sizeX * 0.5;
    this.waterWheel = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.14, 6, 14), timberMat);
    this.waterWheel.position.set(bx - 5.2, 1.75, bz);
    this.waterWheel.rotation.y = Math.PI * 0.5;
    this.group.add(this.waterWheel);

    // 4 Chiêng Đồng Đầu Bản đặt gọn trong lòng đường (cách tâm ±1.8m, không bao giờ chạm tường biên!)
    for (const pt of this._spinePoints(4, 40, 132, 1.4, 3.0)) {
      const frame = new THREE.Group();
      frame.position.set(pt.x, 0, pt.z);
      for (const s of [-0.85, 0.85]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 6), timberMat);
        leg.position.set(s, 1.12, 0);
        frame.add(leg);
      }
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), timberMat);
      topBar.position.y = 2.22;
      const gongDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 24), bronzeMat);
      gongDisc.rotation.x = Math.PI * 0.5;
      gongDisc.position.y = 1.38;
      const bossKnob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bronzeMat);
      bossKnob.position.set(0, 1.38, 0.08);
      const ring = makeRingMesh(1.6, 1.88, 0xffd15c, 0.58);
      frame.add(topBar, gongDisc, bossKnob, ring);
      this.group.add(frame);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.75 });
      this.gongs.push({
        x: pt.x,
        z: pt.z,
        gongDisc,
        ring,
        cd: 0,
        shakeT: 0,
      });
    }

    this._spawnAmbientMotes(65, 0xffb35c, 0.35, 3.4, 0.25, 0.065);
  }

  // ==========================================================================
  // MAP 8 — ĐỘNG NGƯỜI XƯA: Tinh thể thạch anh lục bảo đa diện có va chạm + Trụ Tinh Thể Cộng Hưởng
  // ==========================================================================
  _buildMap08DongNguoiXua() {
    const stoneTex = makeProceduralTex('stone');
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x1ff09a,
      emissive: 0x0b9e5e,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.32,
      flatShading: true,
    });
    const altarStone = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x4b5e59, roughness: 0.82 });

    for (const pt of this._edgePoints(14, 6.2, 7.2, 26, 146)) {
      if (this.map.isWallAt(pt.x, pt.z)) continue;
      const cluster = new THREE.Group();
      cluster.position.set(pt.x, 0, pt.z);
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), altarStone);
      base.scale.y = 0.45;
      cluster.add(base);
      for (let k = 0; k < 3; k++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 + k * 0.08, 0), emeraldMat);
        shard.scale.set(0.65, 2.6 + k * 0.45, 0.65);
        shard.position.set((k - 1) * 0.34, 1.0 + k * 0.2, (k % 2) * 0.22);
        shard.rotation.z = (k - 1) * 0.28;
        cluster.add(shard);
      }
      this.group.add(cluster);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.95 });
    }

    for (const pt of this._spinePoints(5, 38, 132, 1.3, 2.9)) {
      const pylon = new THREE.Group();
      pylon.position.set(pt.x, 0, pt.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.45, 8), altarStone);
      base.position.y = 0.22;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), emeraldMat.clone());
      crystal.position.y = 1.55;
      crystal.scale.set(0.8, 1.85, 0.8);
      const ring = makeRingMesh(1.45, 1.75, 0x2affaa, 0.65);
      pylon.add(base, crystal, ring);
      this.group.add(pylon);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.82 });
      this.crystalPylons.push({ x: pt.x, z: pt.z, crystal, ring, cd: 0, chargeT: 0 });
    }

    this._spawnAmbientMotes(80, 0x42ffb8, 0.3, 4.0, 0.34, 0.07);
  }

  // ==========================================================================
  // MAP 9 — CHÂN NÚI TẢN VIÊN / ĐỀN THƯỢNG: Cổng Tam Quan mái đao vân đá rêu, Cây Đại nhiều tán, Chuông Đồng tách biệt
  // ==========================================================================
  _buildMap09DenThuong() {
    const stoneTex = makeProceduralTex('stone');
    const barkTex = makeProceduralTex('bark');
    const templeStone = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x9ca39e, roughness: 0.78 }));
    const roofTileMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: makeProceduralTex('wood'), color: 0x7a3b2e, roughness: 0.72 }));
    const sacredBronze = new THREE.MeshStandardMaterial({
      map: makeProceduralTex('runePillar'),
      color: 0xf2c252,
      emissive: 0x5c3e08,
      metalness: 0.65,
      roughness: 0.32,
    });
    const trunkMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ map: barkTex, color: 0x786552, roughness: 0.85 }));
    const leafGreen = patchWallOcclusion(new THREE.MeshStandardMaterial({ color: 0x2f6e3e, roughness: 0.7 }));
    const blossomMat = patchWallOcclusion(new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0x4a4028, roughness: 0.45 }));

    // 3 Cổng Tam Quan ở z = 136, 92, 48 (cách xa các Chuông Đồng ở z = 114, 70, 34 hơn 14m, tuyệt đối không chồng đè!)
    for (const gz of [136, 92, 48]) {
      const gx = this.map.maze.spineXAt ? this.map.maze.spineXAt(gz) : this.map.sizeX * 0.5;
      const gate = new THREE.Group();
      gate.position.set(gx, 0, gz);
      for (const s of [-5.0, -2.5, 2.5, 5.0]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.5, 0.68), templeStone);
        col.position.set(s, 2.25, 0);
        gate.add(col);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.42, 0.85), templeStone);
      lintel.position.set(0, 4.55, 0);
      const roofCenter = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.25, 4), roofTileMat);
      roofCenter.position.set(0, 5.35, 0);
      roofCenter.rotation.y = Math.PI * 0.25;
      roofCenter.scale.set(1.3, 1, 0.55);
      gate.add(lintel, roofCenter);
      this.group.add(gate);
    }

    // Cây đại cổ thụ tán lá xanh điểm chùm hoa trắng & Lư đồng ba chân trang nghiêm
    for (const pt of this._edgePoints(10, 8.8, 11.2, 30, 144)) {
      const tree = new THREE.Group();
      tree.position.set(pt.x, 0, pt.z);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.4, 7), trunkMat);
      tr.position.y = 1.7;
      tree.add(tr);
      for (const [dx, dy, dz, r] of [[0, 3.6, 0, 1.35], [-0.85, 3.3, 0.4, 1.0], [0.85, 3.4, -0.4, 1.05]]) {
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafGreen);
        foliage.position.set(dx, dy, dz);
        foliage.scale.y = 0.65;
        const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.52, 0), blossomMat);
        bloom.position.set(dx, dy + 0.42, dz);
        tree.add(foliage, bloom);
      }
      this.group.add(tree);

      const censerGrp = new THREE.Group();
      censerGrp.position.set(pt.spineX + pt.side * 5.6, 0, pt.z + 2.2);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 8), sacredBronze);
      bowl.position.y = 0.55;
      bowl.scale.y = 0.75;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 16).rotateX(Math.PI * 0.5), sacredBronze);
      rim.position.y = 0.82;
      censerGrp.add(bowl, rim);
      this.group.add(censerGrp);
    }

    // 3 Chuông Đồng Hộ Thánh ở z = 114, 70, 34 (cách xa Tam Quan >= 14m!)
    for (const bz of [114, 70, 34]) {
      const bx = this.map.maze.spineXAt ? this.map.maze.spineXAt(bz) : this.map.sizeX * 0.5;
      if (this.map.isWallAt(bx, bz)) continue;
      const bellGrp = new THREE.Group();
      bellGrp.position.set(bx, 0, bz);
      for (const s of [-0.95, 0.95]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), templeStone);
        p.position.set(s, 1.4, 0);
        bellGrp.add(p);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.28, 0.34), roofTileMat);
      beam.position.y = 2.85;
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.08, 16), sacredBronze);
      bell.position.y = 2.05;
      const auraDisc = makeDiscMesh(5.2, 0xffd25a, 0.16, true);
      const auraRing = makeRingMesh(5.0, 5.35, 0xffe28a, 0.62);
      bellGrp.add(beam, bell, auraDisc, auraRing);
      this.group.add(bellGrp);
      this.sacredBells.push({ x: bx, z: bz, radius: 5.35, auraRing, auraDisc, bell });
    }

    this._spawnAmbientMotes(75, 0xfff0b8, 0.35, 3.8, 0.28, 0.06);
  }

  // ==========================================================================
  // MAP 10 — ĐỈNH TẢN VIÊN: Biển Mây bao ngoài sân đá (0 xuyên sàn!) + 3 Cột Đá Phù Văn & Dây Xích 14 Mắt Thật Nối Lõi Phong Ấn
  // ==========================================================================
  _buildMap10DinhTanVien() {
    // 1. Biển mây 3D cuồn cuộn BAO QUANH NGOÀI RÌA SÂN ĐÁ & CHÂN TRỜI PHÍA BẮC (tuyệt đối không xuyên vào sàn đấu trường!)
    const cloudCount = 128;
    const cloudGeo = new THREE.DodecahedronGeometry(3.2, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xdceaff,
      emissive: 0x2c4778,
      roughness: 0.9,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudMesh.frustumCulled = false;
    const [bx, bz] = this.map.maze.bossRoom.center;

    for (let i = 0; i < cloudCount; i++) {
      if (i < 44) {
        // Bức tường Biển Mây chân trời phía Bắc ngay sau lưng Phòng Boss (lấp kín khoảng trời đen!)
        this.cloudData.push({
          x: bx + this.rng.range(-36, 36),
          y: this.rng.range(-1.2, 3.6),
          z: this.rng.range(-18, 2.5),
          sc: this.rng.range(1.6, 2.9),
          phase: this.rng.range(0, Math.PI * 2),
        });
      } else {
        // Biển mây hai bên sườn núi (cách tâm trục chính 17m..36m — ngoài hoàn toàn bề rộng 24m của phòng Boss!)
        const z = this.rng.range(4, 164);
        const sx = this.map.maze.spineXAt ? this.map.maze.spineXAt(z) : this.map.sizeX * 0.5;
        const side = i % 2 === 0 ? -1 : 1;
        this.cloudData.push({
          x: sx + side * this.rng.range(17.2, 35.0),
          y: this.rng.range(-2.2, 0.4),
          z,
          sc: this.rng.range(1.3, 2.5),
          phase: this.rng.range(0, Math.PI * 2),
        });
      }
    }
    this.group.add(this.cloudMesh);

    // 2. 3 Cột Đá Khắc Phù Văn Đông Sơn + Chuỗi 14 Mắt Xích Đồng Võng Tự Nhiên Trói Thẳng Vào Lõi Phong Ấn (bx, 1.35, bz)!
    const runeTex = makeProceduralTex('runePillar');
    const runeStone = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: runeTex,
        emissiveMap: runeTex,
        color: 0x7c8eb2,
        emissive: 0x3b2c10,
        roughness: 0.65,
      }),
    );
    const chainGold = new THREE.MeshStandardMaterial({
      color: 0xffcf58,
      emissive: 0xc86b08,
      emissiveIntensity: 1.25,
      metalness: 0.68,
      roughness: 0.28,
    });

    const pillarCoords = [
      [bx - 8.6, bz - 4.8],
      [bx + 8.6, bz - 4.8],
      [bx, bz - 7.8],
    ];
    const linkGeo = new THREE.TorusGeometry(0.24, 0.065, 6, 12);
    const startPt = new THREE.Vector3();
    const endPt = new THREE.Vector3(bx, 1.35, bz);
    const curPt = new THREE.Vector3();
    const nextPt = new THREE.Vector3();
    const dirV = new THREE.Vector3();

    for (const [px, pz] of pillarCoords) {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 0, pz);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.6, 6), runeStone);
      plinth.position.y = 0.3;
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 6.2, 6), runeStone);
      obelisk.position.y = 3.4;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.95, 6), chainGold);
      cap.position.y = 6.95;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.11, 6, 16).rotateX(Math.PI * 0.5), chainGold);
      collar.position.y = 4.85;
      pGrp.add(plinth, obelisk, cap, collar);
      this.group.add(pGrp);
      this.solidObstacles.push({ x: px, z: pz, r: 1.1 });

      // Dựng 14 mắt xích đồng nối theo đường dây võng catenary trực tiếp trong tọa độ thế giới của this.group!
      startPt.set(px, 4.85, pz);
      const links = 14;
      for (let k = 0; k < links; k++) {
        const u0 = (k + 0.5) / links;
        const u1 = Math.min(1, (k + 1.5) / links);
        curPt.lerpVectors(startPt, endPt, u0);
        curPt.y -= Math.sin(u0 * Math.PI) * 0.62; // độ võng xích vật lý tự nhiên
        nextPt.lerpVectors(startPt, endPt, u1);
        nextPt.y -= Math.sin(u1 * Math.PI) * 0.62;
        dirV.subVectors(nextPt, curPt).normalize();

        const link = new THREE.Mesh(linkGeo, chainGold);
        link.position.copy(curPt);
        link.quaternion.setFromUnitVectors(_upAxis, dirV);
        if (k % 2 === 1) link.rotateY(Math.PI * 0.5); // xoay vuông góc xen kẽ đúng mắt xích thật!
        this.group.add(link);
      }
    }

    // 3. 6 Mắt Trận Thiên Lôi dọc sân đá và tiền sảnh đỉnh núi
    for (const pt of this._spinePoints(6, 26, 132, 1.5, 2.8)) {
      const eye = makeRingMesh(2.0, 2.35, 0x66e8ff, 0.48);
      eye.position.set(pt.x, 0.036, pt.z);
      this.group.add(eye);
      this.thunderNodes.push({ x: pt.x, z: pt.z, ring: eye, warnT: 0 });
    }

    this._spawnAmbientMotes(95, 0x7af2ff, 0.35, 4.8, 0.52, 0.075);
  }

  onPlayerAttack(playerPos, dir, reach) {
    const g = this.gameRef;
    if (!g) return;

    for (const b of this.sonicBamboos) {
      if (b.cd > 0) continue;
      if (Math.hypot(b.x - playerPos.x, b.z - playerPos.z) <= reach + 1.2) {
        b.cd = 4.2;
        b.whipT = 0.55;
        g.vfx.play('len_tang', { element: 'moc', origin: new THREE.Vector3(b.x, 0.1, b.z), radius: 2.2, live: false });
        g.ui?.toast('Thân trúc bật Sóng Chấn Trúc Lâm — Chấn lùi yêu quái quanh bụi!');
        for (const m of g.monsters) {
          if (m.dead) continue;
          const d = Math.hypot(m.pos.x - b.x, m.pos.z - b.z);
          if (d <= 5.4) {
            _tmpV.set(m.pos.x - b.x, 0, m.pos.z - b.z).normalize();
            m.takeHit(Math.max(10, g.player.atk * 0.95), true, 'moc', _tmpV);
            if (!m.boss) m.ccT = Math.max(m.ccT || 0, 1.5);
          }
        }
      }
    }

    for (const cg of this.gongs) {
      if (cg.cd > 0) continue;
      if (Math.hypot(cg.x - playerPos.x, cg.z - playerPos.z) <= reach + 1.4) {
        cg.cd = 4.8;
        cg.shakeT = 0.85;
        const origin = new THREE.Vector3(cg.x, 0.2, cg.z);
        g.vfx.play('len_tang', { element: 'kim', origin, radius: 2.8, live: false });
        g.elementalWake?.flashFloorPool(cg.x, cg.z, 'kim', 6.8, 0.85, 0.72);
        g.vfx.emitSound?.('ren', 'burst', origin);
        g.ui?.toast('Chiêng Đồng Đầu Bản ngân vang — Sóng âm Kim chấn choáng yêu tà!');
        for (const m of g.monsters) {
          if (m.dead) continue;
          if (Math.hypot(m.pos.x - cg.x, m.pos.z - cg.z) <= 6.8) {
            _tmpV.set(m.pos.x - cg.x, 0, m.pos.z - cg.z).normalize();
            m.takeHit(Math.max(12, g.player.atk * 1.15), true, 'kim', _tmpV);
            if (!m.boss) m.ccT = Math.max(m.ccT || 0, 2.6);
          }
        }
      }
    }

    for (const py of this.crystalPylons) {
      if (py.cd > 0) continue;
      if (Math.hypot(py.x - playerPos.x, py.z - playerPos.z) <= reach + 1.3) {
        py.cd = 3.4;
        py.chargeT = 0.75;
        const pOrigin = new THREE.Vector3(py.x, 1.55, py.z);
        g.elementalWake?.flashFloorPool(py.x, py.z, 'moc', 5.8, 0.78, 0.65);
        g.ui?.toast('Trụ Tinh Thể Cộng Hưởng — Phóng tia linh hỏa thiêu đốt quái quanh trụ!');
        let hits = 0;
        for (const m of g.monsters) {
          if (m.dead || hits >= 5) continue;
          if (Math.hypot(m.pos.x - py.x, m.pos.z - py.z) <= 7.5) {
            hits++;
            _tmpV.set(m.pos.x - py.x, 0, m.pos.z - py.z).normalize();
            m.takeHit(Math.max(14, g.player.atk * 1.25), true, 'hoa', _tmpV);
            m.status?.apply('hoa', g.player.combat);
            this._spawnArcBeam(pOrigin, new THREE.Vector3(m.pos.x, m.height * 0.55, m.pos.z));
          }
        }
      }
    }
  }

  _spawnArcBeam(from, to) {
    const dist = from.distanceTo(to);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38ffaa,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, dist, 6), mat);
    beam.position.lerpVectors(from, to, 0.5);
    beam.lookAt(to);
    beam.rotateX(Math.PI * 0.5);
    this.group.add(beam);
    this.arcBeams.push({ beam, mat, t: 0.38 });
  }

  _toastOnce(msg) {
    if (this.toastCd > 0 || !this.gameRef?.ui) return;
    this.toastCd = 3.8;
    this.gameRef.ui.toast(msg);
  }

  update(dt, game) {
    this.gameRef = game;
    this.time += dt;
    if (this.toastCd > 0) this.toastCd -= dt;

    const p = game.player;
    p.biomeMoveMul = 1;
    p.biomeCritBonus = 0;
    p.biomeAtkMul = 1;

    // Va chạm mềm với các cụm tinh thể / khung chiêng / cột đá
    for (const ob of this.solidObstacles) {
      const dx = p.pos.x - ob.x;
      const dz = p.pos.z - ob.z;
      const minD = ob.r + p.radius;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 1e-4) {
        p.pos.x += (dx / d) * (minD - d);
        p.pos.z += (dz / d) * (minD - d);
      }
    }

    if (this.ambientMotes) {
      for (let i = 0; i < this.motesData.length; i++) {
        const m = this.motesData[i];
        m.y += m.vy * dt;
        if (m.vy > 0 && m.y > m.yMax) m.y = m.yMin;
        else if (m.vy < 0 && m.y < m.yMin) m.y = m.yMax;
        _dummy.position.set(
          m.x + Math.sin(this.time * 1.4 + m.phase) * m.amp,
          m.y,
          m.z + Math.cos(this.time * 1.1 + m.phase) * m.amp,
        );
        const pulse = 0.7 + 0.45 * Math.sin(this.time * 4.2 + m.phase);
        _dummy.scale.setScalar(pulse);
        _dummy.rotation.set(this.time + m.phase, this.time * 0.7, 0);
        _dummy.updateMatrix();
        this.ambientMotes.setMatrixAt(i, _dummy.matrix);
      }
      this.ambientMotes.instanceMatrix.needsUpdate = true;
    }

    // --- MAP 1: Sương lạnh mặt đất, Sương vực Tử Địa & Dải Vân Rồng Long Mạch ---
    if (this.groundMistMat) this.groundMistMat.uniforms.uTime.value = this.time;
    if (this.abyssMistMat) this.abyssMistMat.uniforms.uTime.value = this.time;
    if (this.dragonVeinMat) {
      this.dragonVeinMat.uniforms.uTime.value = this.time;
      const targetHeal = game.bossRoom?.down ? 1 : 0;
      const curHeal = this.dragonVeinMat.uniforms.uHealed.value;
      this.dragonVeinMat.uniforms.uHealed.value += (targetHeal - curHeal) * Math.min(1, dt * 1.8);
    }

    // --- MAP 2: Shader Nước Suối & Mạch Linh Tuyền ---
    if (this.streamMat) {
      this.streamMat.uniforms.uTime.value = this.time;
      if (this.streamBandZ && p.pos.z >= this.streamBandZ[0] && p.pos.z <= this.streamBandZ[1] && !p.dead) {
        const bx = this.map.maze.spineXAt ? this.map.maze.spineXAt(p.pos.z) : this.map.sizeX * 0.5;
        if (Math.abs(p.pos.x - bx) > 3.5) {
          p.pos.x += 1.35 * dt;
          this.map.resolveCircle(p.pos, p.radius);
        }
      }
    }
    let inSpring = false;
    for (const sp of this.springs) {
      sp.ring.rotation.z = this.time * 0.8;
      if (Math.hypot(p.pos.x - sp.x, p.pos.z - sp.z) <= sp.radius && !p.dead) {
        inSpring = true;
        if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * dt);
      }
    }
    if (inSpring) {
      this.healTick -= dt;
      if (this.healTick <= 0) {
        this.healTick = 1.8;
        this._toastOnce('Mạch Linh Tuyền Đá Bạc — Dòng nước mát lành hồi phục sinh lực!');
      }
    }

    // --- MAP 3: Rừng Trúc & Trúc Linh Khí ---
    if (this.bambooMesh) {
      for (let i = 0; i < this.bambooTransforms.length; i++) {
        const b = this.bambooTransforms[i];
        _dummy.position.set(b.x, 0, b.z);
        _dummy.scale.set(b.sc, b.sc, b.sc);
        _dummy.rotation.set(
          Math.sin(this.time * 1.7 + b.phase) * 0.055,
          0,
          Math.cos(this.time * 1.4 + b.phase) * 0.065,
        );
        _dummy.updateMatrix();
        this.bambooMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.bambooMesh.instanceMatrix.needsUpdate = true;
    }
    for (const sb of this.sonicBamboos) {
      if (sb.cd > 0) sb.cd -= dt;
      if (sb.whipT > 0) {
        sb.whipT = Math.max(0, sb.whipT - dt);
        sb.pivot.rotation.z = Math.sin(sb.whipT * 38) * 0.45 * sb.whipT;
      } else sb.pivot.rotation.z = 0;
      sb.ring.material.opacity = sb.cd > 0 ? 0.12 : 0.48 + 0.16 * Math.sin(this.time * 4);
    }

    // --- MAP 4: Bẫy Thạch Nhũ Rung Chấn ---
    if (this.biome === 'hang_con_moong' && !p.dead) {
      this.stalactiteTimer -= dt;
      if (this.stalactiteTimer <= 0) {
        this.stalactiteTimer = 4.2;
        const hx = p.pos.x + this.rng.range(-4.0, 4.0);
        const hz = p.pos.z + this.rng.range(-6.0, 2.0);
        if (!this.map.isWallAt(hx, hz) && !this.map.isWallAt(hx - 2, hz) && !this.map.isWallAt(hx + 2, hz)) {
          const warn = makeRingMesh(0.4, 2.5, 0xff5a24, 0.78);
          warn.position.set(hx, 0.045, hz);
          const spike = new THREE.Mesh(
            new THREE.ConeGeometry(0.45, 2.1, 6),
            new THREE.MeshStandardMaterial({ color: 0x8a7358, emissive: 0x4a2810 }),
          );
          spike.position.set(hx, 7.5, hz);
          spike.rotation.x = Math.PI;
          this.group.add(warn, spike);
          this.stalactiteHazards.push({ x: hx, z: hz, warn, spike, t: 1.25 });
        }
      }
      for (let i = this.stalactiteHazards.length - 1; i >= 0; i--) {
        const h = this.stalactiteHazards[i];
        h.t -= dt;
        const fallU = Math.max(0, 1 - h.t / 1.25);
        h.warn.scale.setScalar(0.55 + fallU * 0.45);
        if (fallU > 0.72) {
          const drop = (fallU - 0.72) / 0.28;
          h.spike.position.y = 7.5 * (1 - drop * drop);
        }
        if (h.t <= 0) {
          game.elementalWake?.flashFloorPool(h.x, h.z, 'tho', 3.8, 0.75, 0.55);
          for (const m of game.monsters) {
            if (!m.dead && Math.hypot(m.pos.x - h.x, m.pos.z - h.z) <= 2.8) {
              m.takeHit(Math.max(12, p.atk * 0.9), true, 'tho');
              if (!m.boss) m.ccT = Math.max(m.ccT || 0, 2.2);
            }
          }
          if (Math.hypot(p.pos.x - h.x, p.pos.z - h.z) <= 2.4) {
            game.hurtPlayer(12, 0.4);
            this._toastOnce('Thạch nhũ rơi chấn động — Lướt Tàn Ảnh để né vòng cảnh báo!');
          }
          this.group.remove(h.warn, h.spike);
          h.warn.geometry.dispose();
          h.warn.material.dispose();
          h.spike.geometry.dispose();
          h.spike.material.dispose();
          this.stalactiteHazards.splice(i, 1);
        }
      }
    }

    // --- MAP 5: Vũng Bùn Lầy & Bong Bóng Độc ---
    for (const mp of this.mudPools) {
      if (Math.hypot(p.pos.x - mp.x, p.pos.z - mp.z) <= mp.radius) {
        p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.62);
      }
    }
    for (const gb of this.gasBubbles) {
      gb.t += dt;
      const u = (gb.t % gb.period) / gb.period;
      gb.mesh.scale.setScalar(0.32 + u * 1.35);
      gb.mesh.material.opacity = 0.2 + Math.sin(u * Math.PI) * 0.45;
      if (gb.t >= gb.period) {
        gb.t -= gb.period;
        game.elementalWake?.flashFloorPool(gb.x, gb.z, 'moc', 2.8, 0.55, 0.45);
        if (!p.dead && Math.hypot(p.pos.x - gb.x, p.pos.z - gb.z) <= 2.2) {
          game.hurtPlayer(8, 0.25);
        }
      }
    }

    // --- MAP 6: Gió Lốc & Đá Lăn Sườn Đèo ---
    if (this.windParticles) {
      const gustOn = Math.sin(this.time * 0.95) > 0.45;
      if (gustOn && !p.dead && p.dashActiveT <= 0) {
        p.pos.z += 1.2 * dt;
        this.map.resolveCircle(p.pos, p.radius);
      }
      for (let i = 0; i < this.windData.length; i++) {
        const w = this.windData[i];
        w.x += w.vx * (gustOn ? 1.55 : 0.85) * dt;
        if (w.x > w.sx + 15) w.x = w.sx - 15;
        _dummy.position.set(w.x, w.y, w.z);
        _dummy.scale.set(gustOn ? 1.6 : 1.0, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        this.windParticles.setMatrixAt(i, _dummy.matrix);
      }
      this.windParticles.instanceMatrix.needsUpdate = true;

      for (const b of this.banners) b.flag.rotation.y = Math.sin(this.time * 9 + b.seed) * 0.28;

      this.boulderTimer -= dt;
      if (this.boulderTimer <= 0 && !p.dead) {
        this.boulderTimer = 4.6;
        const bz = Math.max(24, p.pos.z - this.rng.range(2, 8));
        const sx = this.map.maze.spineXAt ? this.map.maze.spineXAt(bz) : p.pos.x;
        if (!this.map.isWallAt(sx, bz)) {
          const lane = new THREE.Mesh(
            new THREE.PlaneGeometry(11.5, 2.0),
            new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.45, depthWrite: false }),
          );
          lane.rotation.x = -Math.PI / 2;
          lane.position.set(sx, 0.04, bz);
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.88, 1),
            new THREE.MeshStandardMaterial({ map: makeProceduralTex('stone'), color: 0x7c8594, roughness: 0.8 }),
          );
          rock.position.set(sx - 5.6, 0.88, bz);
          this.group.add(lane, rock);
          this.boulderHazards.push({ sx, z: bz, lane, rock, t: 0, hitDone: false });
        }
      }
      for (let i = this.boulderHazards.length - 1; i >= 0; i--) {
        const bh = this.boulderHazards[i];
        bh.t += dt;
        if (bh.t > 0.9) {
          const rollU = (bh.t - 0.9) / 0.95;
          bh.rock.position.x = bh.sx - 5.6 + rollU * 11.2;
          bh.rock.rotation.z -= dt * 11;
          if (!bh.hitDone && Math.hypot(p.pos.x - bh.rock.position.x, p.pos.z - bh.z) <= 1.35) {
            bh.hitDone = true;
            game.hurtPlayer(12, 0.42);
          }
          for (const m of game.monsters) {
            if (!m.dead && Math.hypot(m.pos.x - bh.rock.position.x, m.pos.z - bh.z) <= 1.5) {
              m.takeHit(18, true, 'tho');
            }
          }
        }
        if (bh.t >= 1.85) {
          this.group.remove(bh.lane, bh.rock);
          bh.lane.geometry.dispose();
          bh.lane.material.dispose();
          bh.rock.geometry.dispose();
          bh.rock.material.dispose();
          this.boulderHazards.splice(i, 1);
        }
      }
    }

    // --- MAP 7: Guồng Nước & Chiêng Đồng ---
    if (this.waterWheel) this.waterWheel.rotation.z = this.time * 0.9;
    for (const cg of this.gongs) {
      if (cg.cd > 0) cg.cd -= dt;
      if (cg.shakeT > 0) {
        cg.shakeT = Math.max(0, cg.shakeT - dt);
        const s = 1 + Math.sin(cg.shakeT * 45) * 0.12 * cg.shakeT;
        cg.gongDisc.scale.set(s, 1, s);
      } else cg.gongDisc.scale.set(1, 1, 1);
      cg.ring.material.opacity = cg.cd > 0 ? 0.15 : 0.48 + 0.16 * Math.sin(this.time * 3.8);
    }

    // --- MAP 8: Trụ Tinh Thể & Tia Hồ Quang ---
    for (const py of this.crystalPylons) {
      if (py.cd > 0) py.cd -= dt;
      py.crystal.rotation.y = this.time * (py.chargeT > 0 ? 7 : 1.4);
      if (py.chargeT > 0) py.chargeT = Math.max(0, py.chargeT - dt);
      py.ring.material.opacity = py.cd > 0 ? 0.15 : 0.5 + 0.18 * Math.sin(this.time * 4.2);
    }
    for (let i = this.arcBeams.length - 1; i >= 0; i--) {
      const ab = this.arcBeams[i];
      ab.t -= dt;
      ab.mat.opacity = Math.max(0, ab.t / 0.38);
      if (ab.t <= 0) {
        this.group.remove(ab.beam);
        ab.beam.geometry.dispose();
        ab.mat.dispose();
        this.arcBeams.splice(i, 1);
      }
    }

    // --- MAP 9: Chuông Đồng Hộ Thánh ---
    for (const sb of this.sacredBells) {
      sb.auraRing.rotation.z = this.time * 0.65;
      if (!p.dead && Math.hypot(p.pos.x - sb.x, p.pos.z - sb.z) <= sb.radius) {
        p.biomeCritBonus = 0.3;
        p.biomeAtkMul = 1.22;
        sb.auraDisc.material.opacity = 0.28 + 0.08 * Math.sin(this.time * 5);
        this._toastOnce('Hộ Thánh Kim Quang Đền Thượng — Bạo kích +30%, Công kích +22%!');
      } else {
        sb.auraDisc.material.opacity = 0.14;
      }
    }

    // --- MAP 10: Biển Mây & Thiên Lôi Trận Nhãn ---
    if (this.cloudMesh) {
      for (let i = 0; i < this.cloudData.length; i++) {
        const c = this.cloudData[i];
        _dummy.position.set(
          c.x + Math.sin(this.time * 0.45 + c.phase) * 1.4,
          c.y + Math.cos(this.time * 0.6 + c.phase) * 0.35,
          c.z,
        );
        _dummy.scale.set(c.sc * 1.4, c.sc * 0.55, c.sc);
        _dummy.rotation.set(0, c.phase + this.time * 0.06, 0);
        _dummy.updateMatrix();
        this.cloudMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;

      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0 && this.thunderNodes.length && !p.dead) {
        this.thunderTimer = 3.8;
        let nearest = this.thunderNodes[0];
        let bestD = Infinity;
        for (const tn of this.thunderNodes) {
          const d = Math.hypot(tn.x - p.pos.x, tn.z - p.pos.z);
          if (d < bestD) [bestD, nearest] = [d, tn];
        }
        if (bestD < 26) nearest.warnT = 1.25;
      }
      for (const tn of this.thunderNodes) {
        if (tn.warnT > 0) {
          tn.warnT -= dt;
          tn.ring.material.opacity = 0.85;
          tn.ring.scale.setScalar(1 + 0.22 * Math.sin(this.time * 24));
          if (tn.warnT <= 0) {
            tn.ring.scale.setScalar(1);
            const boltPos = new THREE.Vector3(tn.x, 0, tn.z);
            game.vfx.play('loi_kiep_giang', { element: 'kim', origin: boltPos, targetPoint: boltPos, radius: 2.3 });
            game.elementalWake?.flashFloorPool(tn.x, tn.z, 'kim', 4.6, 0.85, 0.6);
            for (const m of game.monsters) {
              if (!m.dead && Math.hypot(m.pos.x - tn.x, m.pos.z - tn.z) <= 2.6) {
                m.takeHit(Math.max(18, p.atk * 1.2), true, 'kim');
              }
            }
            if (!p.dead && Math.hypot(p.pos.x - tn.x, p.pos.z - tn.z) <= 2.35) {
              game.hurtPlayer(14, 0.45);
            }
          }
        } else {
          tn.ring.material.opacity = 0.36 + 0.14 * Math.sin(this.time * 3);
        }
      }
    }
  }
}
