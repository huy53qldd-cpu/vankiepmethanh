import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../core/rng.js';
import { WALL_KIND_HIGH, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { getLoadedDecorTextures } from './FireDecor.js';
import { hasRoomModel, placeRoomModel } from './RoomModels.js';
import { camera as camCfg } from '../data/render.json';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';
import { khongKhiCua } from '../render/khongKhi.js';
import { initHoi2State, buildHoi2Biome, onHoi2PlayerAttack, updateHoi2Biome } from './BiomeDecorHoi2.js';
import { initHoi3State, buildHoi3Biome, onHoi3PlayerAttack, updateHoi3Biome } from './BiomeDecorHoi3.js';
import { initHoi45State, buildHoi45Biome, updateHoi45Biome } from './BiomeDecorHoi45.js';

const landmarkUrls = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/canh-2d/*.webp', { query: '?url', import: 'default', eager: true })).map(
    ([p, url]) => [p.match(/([^/]+)\.webp$/)[1], url],
  ),
);
const _landmarkTexCache = new Map();

const BIOME_LANDMARK_IDS = {
  bach_dang: ['lm_m03_chien_thuyen_vo'],
  trang_an: ['lm_m05_thuyen_rong_ham_rong'],
  deo_hai_van: ['lm_m06_hai_van_quan'],
  mai_chau: ['lm_m07_nha_san_mai_chau'],
  chan_nui_tan_vien: ['lm_m09_tam_quan_den_thuong'],
  dinh_tan_vien: ['lm_m10_dau_rong_hoa_da'],
  bach_hac: ['lm_m11_ben_do_tam_giang'],
  bai_boi_chon_lang: ['lm_m12_mai_dinh_chon_cat'],
  bai_dau_to_trang: ['lm_m13_ken_tam_khong_lo'],
  thanh_co_loa: ['lm_m14_no_than_co_loa', 'co_loa_cay', 'co_loa_dat_co', 'co_loa_da_ong'],
  gom_bat_trang: ['lm_m15_lo_gom_rong'],
  de_vo: ['lm_m16_trau_da_tran_thuy'],
  dam_da_trach: ['lm_m17_non_gay_da_trach'],
  cho_dem_pho_hien: ['lm_m18_thap_den_keo_quan'],
  luc_dau_giang: ['lm_m19_soai_thuyen_binh_than'],
  cua_bien_ngu_tinh: ['lm_m20_cong_ham_ngu_tinh'],
};

// Kỳ quan Gemini vẽ thay các khối thô ghép từ hình hộp, hình nón (HUY 2026-12-25)
export const KY_QUAN_MOI = {
  rung_duoc_cua_song: 'lm_m21_co_duoc',
  nui_da_voi_ha_long: 'lm_m22_dao_rong',
  nghia_dia_thuyen_co: 'lm_m23_xac_thuyen',
  rung_san_ho: 'lm_m24_trai_ngoc',
  dao_hai_dang: 'lm_m25_hai_dang',
  dao_hoa_da: 'lm_m26_vong_phu',
  vuon_rong_sau: 'lm_m27_thap_tao',
  nui_lua_ngam: 'lm_m28_mieng_nui_lua',
  suoi_da_bac: 'lm_m02_thac_bac',
  hang_con_moong: 'lm_m04_cot_da',
  mat_bao_bien_dong: 'lm_m29_tru_bao',
  vuc_ha_long: 'lm_m30_dan_ngoc',
};

export function getLandmarkIdsForBiome(biome) {
  const kk = khongKhiCua(biome);
  const R = kk?.rieng; // map 31–50: kỳ quan, món phụ, tờ tranh mượn của vùng khác
  const bia = biome === 'huyet_rong' ? ['hoang_sa', 'truong_sa'].map((b) => khongKhiCua(b).rieng.kyQuan[0]) : [];
  const them = R ? [R.kyQuan[0], R.kyQuanB?.[0], ...(R.phu || []).map((v) => v[0]), ...kk.canhVat.map((c) => c.to), ...bia] : [];
  return [...new Set([...(BIOME_LANDMARK_IDS[biome] || []), ...(kk ? [kk.to, KY_QUAN_MOI[biome], ...them].filter(Boolean) : [])])];
}

export async function loadBiomeLandmarkSprites(onlyIds = null) {
  const loader = new THREE.TextureLoader();
  const entries = Array.isArray(onlyIds)
    ? onlyIds.filter((id) => id && landmarkUrls[id]).map((id) => [id, landmarkUrls[id]])
    : Object.entries(landmarkUrls);
  await Promise.all(
    entries.map(async ([id, url]) => {
      if (_landmarkTexCache.has(id)) return;
      try {
        const t = await loader.loadAsync(url);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        _landmarkTexCache.set(id, t);
      } catch {
        // Fallback lazy loader
      }
    }),
  );
}

export function getLandmarkSpriteTex(id) {
  if (_landmarkTexCache.has(id)) return _landmarkTexCache.get(id);
  const url = landmarkUrls[id];
  if (!url) return null;
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  _landmarkTexCache.set(id, t);
  return t;
}

// Đại tu Toàn diện Hệ thống Cảnh Quan & Kỳ Quan Huyền Sử 3D cho 10 Map Vùng 1 (Khởi Nguyên — Chuẩn 1A + 2A + 3A):
// - Mọi đại cảnh đồng bộ trục nhìn chéo 45° (Đông Nam -> Trung tâm Kỳ Quan -> Tây Bắc Tử Địa Huyệt Boss 45m-48m).
// - Khóa cứng 60 FPS nhờ InstancedMesh + _batchStaticMeshes (mergeGeometries) + patchWallOcclusion xuyên thấu Bayer 4x4.

const STREAM_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const WATER_DEPTH_VERT = [
  'attribute float aDepth;',
  'varying vec2 vUv;',
  'varying float vDepth;',
  'void main() {',
  '  vUv = uv;',
  '  vDepth = aDepth;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const STREAM_FRAG = [
  'uniform float uTime;',
  'uniform vec3 uDeep;',
  'uniform vec3 uShallow;',
  'uniform vec3 uFoam;',
  'uniform float uSpeed;',
  'varying vec2 vUv;',
  'varying float vDepth;',
  'void main() {',
  '  float meander = (sin(vUv.x * 31.0) * 0.45 + sin(vUv.x * 67.0 + 1.9) * 0.32 + cos(vUv.x * 17.0 - 0.8) * 0.42) * 0.036;',
  '  float distBank = abs(vUv.y - 0.5) + meander;',
  '  float edgeY = 1.0 - smoothstep(0.35, 0.49, distBank);',
  '  float edgeX = 1.0 - smoothstep(0.42, 0.5, abs(vUv.x - 0.5));',
  '  float depthFade = smoothstep(0.015, 0.28, vDepth);',
  '  float mask = edgeY * edgeX * depthFade;',
  '  if (mask < 0.012) discard;',
  '  vec2 flowUv = vec2(vUv.x * 6.5 - uTime * uSpeed, vUv.y * 3.4 + sin(vUv.x * 9.0 + uTime * 1.7) * 0.075);',
  '  float w1 = sin(flowUv.x * 6.283 + sin(flowUv.y * 8.5 + uTime * 2.0)) * 0.5 + 0.5;',
  '  float w2 = cos(flowUv.x * 11.5 - flowUv.y * 7.2 - uTime * 2.7) * 0.5 + 0.5;',
  '  float caustic = pow(clamp(w1 * 0.55 + w2 * 0.52, 0.0, 1.0), 2.8);',
  '  float shoreRipple = smoothstep(0.03, 0.14, vDepth) * (1.0 - smoothstep(0.14, 0.32, vDepth)) * (0.45 + 0.55 * w2);',
  '  vec3 col = mix(uShallow, uDeep, smoothstep(0.08, 0.65, vDepth));',
  '  col = mix(col, uFoam, clamp(caustic * 0.42 + shoreRipple * 0.52, 0.0, 0.78));',
  '  gl_FragColor = vec4(col, 0.88 * mask);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const WATERFALL_FRAG = [
  'uniform float uTime;',
  'uniform vec3 uWater;',
  'uniform vec3 uFoam;',
  'varying vec2 vUv;',
  'void main() {',
  '  float streak1 = sin(vUv.x * 26.0 + sin(vUv.y * 12.0 + uTime * 5.0) * 1.4) * 0.5 + 0.5;',
  '  float fall = sin((vUv.y * 7.5 + uTime * 3.8) * 6.283 + streak1 * 2.2) * 0.5 + 0.5;',
  '  float splash = smoothstep(0.32, 0.02, vUv.y) + smoothstep(0.84, 0.99, vUv.y) * 0.55;',
  '  float foamMask = clamp(pow(streak1 * 0.55 + fall * 0.6, 1.7) + splash * 0.75, 0.0, 1.0);',
  '  vec3 col = mix(uWater, uFoam, foamMask);',
  '  float sideFade = 1.0 - smoothstep(0.36, 0.5, abs(vUv.x - 0.5));',
  '  gl_FragColor = vec4(col, (0.72 + foamMask * 0.25) * sideFade);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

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

const BARRIER_FRAG = [
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  float yFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));',
  '  float xFade = 1.0 - smoothstep(0.42, 0.5, abs(vUv.x - 0.5));',
  '  vec2 p = vec2(vUv.x * 5.0, vUv.y * 1.35);',
  '  vec2 cell = fract(p) - 0.5;',
  '  float r = length(cell);',
  '  float ang = atan(cell.y, cell.x) + uTime * 0.42;',
  '  float ring1 = 1.0 - smoothstep(0.015, 0.042, abs(r - 0.34));',
  '  float ring2 = 1.0 - smoothstep(0.012, 0.035, abs(r - 0.21));',
  '  float rays = (1.0 - smoothstep(0.0, 0.32, abs(sin(ang * 7.0)))) * step(0.12, r) * step(r, 0.34);',
  '  float sunCore = 1.0 - smoothstep(0.04, 0.11, r);',
  '  float band = 1.0 - smoothstep(0.015, 0.045, abs(fract(vUv.y * 4.0 - uTime * 0.22) - 0.5));',
  '  float glyph = clamp(ring1 + ring2 * 0.85 + rays * 0.72 + sunCore + band * 0.35, 0.0, 1.0);',
  '  float shimmer = 0.72 + 0.28 * sin(vUv.x * 24.0 - uTime * 3.1 + vUv.y * 9.0);',
  '  vec3 goldLow = vec3(0.88, 0.54, 0.10);',
  '  vec3 goldHigh = vec3(1.0, 0.93, 0.56);',
  '  vec3 col = mix(goldLow, goldHigh, glyph) * shimmer;',
  '  float alpha = (0.16 + glyph * 0.62) * yFade * xFade;',
  '  if (alpha < 0.015) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const DRAGON_EYE_FRAG = [
  'uniform float uTime;',
  'uniform float uAwake;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * vec2(2.1, 3.1);',
  '  float almond = length(vec2(p.x * 0.82, p.y / max(0.18, 1.0 - min(0.82, abs(p.x) * 0.72))));',
  '  float socket = 1.0 - smoothstep(0.68, 1.02, almond);',
  '  if (socket < 0.01) discard;',
  '  float iris = 1.0 - smoothstep(0.28, 0.78, almond);',
  '  float slit = (1.0 - smoothstep(0.03, 0.11, abs(p.x))) * (1.0 - smoothstep(0.45, 0.82, abs(p.y)));',
  '  float pulse = 0.72 + 0.28 * sin(uTime * 2.6) + uAwake * 0.35;',
  '  vec3 magma = mix(vec3(0.55, 0.11, 0.02), vec3(1.0, 0.68, 0.14), iris);',
  '  magma = mix(magma, vec3(1.0, 0.97, 0.72), slit * (0.65 + 0.35 * uAwake));',
  '  float rimCrack = (1.0 - smoothstep(0.02, 0.12, abs(almond - 0.76))) * 0.65;',
  '  float alpha = clamp((iris * 0.88 + rimCrack) * socket * pulse, 0.0, 1.0);',
  '  gl_FragColor = vec4(magma * pulse, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const _dummy = new THREE.Object3D();
const _tmpV = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function mergeGeosSafe(rawList) {
  const ready = rawList.map((src) => {
    const gi = src.index ? src.toNonIndexed() : src.clone();
    const count = gi.attributes.position.count;
    if (!gi.attributes.normal) gi.computeVertexNormals();
    if (!gi.attributes.uv) gi.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    for (const k of Object.keys(gi.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') gi.deleteAttribute(k);
    }
    src.dispose();
    return gi;
  });
  const merged = mergeGeometries(ready, false);
  for (const g of ready) g.dispose();
  return merged;
}

function makeProceduralTex(kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  if (kind === 'bark') {
    g.fillStyle = '#34261b';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 110; i++) {
      const x = (i * 19) % 256;
      g.fillStyle = i % 3 === 0 ? '#1f160f' : i % 5 === 0 ? '#324d2c' : '#4a3828';
      g.fillRect(x, (i * 37) % 256, 3 + (i % 5), 34 + (i % 42));
    }
  } else if (kind === 'wood') {
    g.fillStyle = '#4e3723';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 === 0 ? '#422e1c' : '#593f28';
      g.fillRect(0, y, 256, 30);
      g.fillStyle = '#21150c';
      g.fillRect(0, y + 30, 256, 2);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = 'rgba(28, 18, 10, 0.32)';
        g.fillRect(((y * 7 + k * 47) % 240), y + 5 + (k % 3) * 7, 36, 2);
      }
    }
    g.fillStyle = 'rgba(64, 106, 58, 0.30)';
    for (let i = 0; i < 28; i++) g.fillRect((i * 43) % 236, (i * 61) % 236, 24, 9);
  } else if (kind === 'stone') {
    // Đá tảng & thạch nhũ tự nhiên gồ ghề (TUYỆT ĐỐI 0% đường kẻ ô gạch!)
    g.fillStyle = '#474f54';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 68; i++) {
      const cx = (i * 59) % 256;
      const cy = (i * 97) % 256;
      const rx = 16 + (i % 5) * 9;
      const ry = 12 + (i % 4) * 8;
      g.fillStyle = i % 3 === 0 ? 'rgba(30, 36, 40, 0.46)' : i % 2 === 0 ? 'rgba(98, 108, 114, 0.34)' : 'rgba(56, 86, 68, 0.24)';
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(20, 25, 29, 0.62)';
    for (let i = 0; i < 26; i++) {
      let x = (i * 43) % 256;
      let y = (i * 71) % 256;
      g.lineWidth = 1.4 + (i % 3) * 0.7;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (((i + s * 7) % 9) - 4) * 9;
        y += (((i * 3 + s * 5) % 9) - 4) * 9;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (kind === 'ashlarStone') {
    // Phiến đá xanh nguyên khối cỡ lớn cho cổng đá cổ Hải Vân Quan / Tam Quan
    g.fillStyle = '#52585c';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(24, 28, 30, 0.65)';
    g.lineWidth = 2.5;
    for (let y = 0; y < 256; y += 86) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
      const off = ((y / 86) % 2) * 64;
      for (let x = off; x < 256; x += 128) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 86);
        g.stroke();
      }
    }
    g.fillStyle = 'rgba(58, 96, 62, 0.28)';
    for (let i = 0; i < 24; i++) {
      g.beginPath();
      g.arc((i * 53) % 256, (i * 79) % 256, 12 + (i % 14), 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'bronzePatina') {
    g.fillStyle = '#383022';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(58, 118, 96, 0.36)' : 'rgba(138, 108, 52, 0.26)';
      g.beginPath();
      g.arc((i * 47) % 256, (i * 71) % 256, 12 + (i % 16), 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = '#b99345';
    g.lineWidth = 3;
    for (let y = 24; y < 240; y += 64) {
      g.strokeRect(8, y, 240, 22);
      for (let x = 20; x < 236; x += 24) {
        g.beginPath();
        g.moveTo(x, y + 4);
        g.lineTo(x + 12, y + 11);
        g.lineTo(x, y + 18);
        g.stroke();
      }
    }
  } else if (kind === 'conMoongGlyph') {
    // Bề mặt vách đá vôi sẫm khắc hình Hươu cổ & Chim Lạc phát sáng đồng vàng tiền sử (TUYỆT ĐỐI KHÔNG xương sọ)
    g.fillStyle = '#181411';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#ffb84d';
    g.fillStyle = '#ffb84d';
    g.lineWidth = 4.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Viền răng cưa Đông Sơn trên & dưới
    for (const by of [22, 232]) {
      g.beginPath();
      for (let x = 16; x <= 240; x += 16) {
        g.lineTo(x, by + ((x / 16) % 2 === 0 ? -6 : 6));
      }
      g.stroke();
    }
    // Hình Hươu Tiền Sử sừng nhánh (nửa trên)
    g.beginPath();
    g.moveTo(64, 116);
    g.lineTo(126, 112);
    g.lineTo(146, 82);
    g.moveTo(80, 115);
    g.lineTo(72, 148);
    g.moveTo(120, 113);
    g.lineTo(128, 148);
    // Sừng hươu tỏa nhánh
    g.moveTo(146, 82);
    g.lineTo(162, 78);
    g.moveTo(146, 82);
    g.lineTo(138, 52);
    g.lineTo(122, 44);
    g.moveTo(138, 62);
    g.lineTo(156, 50);
    g.stroke();
    // Mặt trời 8 tia nhỏ bên cạnh
    g.beginPath();
    g.arc(196, 84, 12, 0, Math.PI * 2);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.moveTo(196 + Math.cos(a) * 15, 84 + Math.sin(a) * 15);
      g.lineTo(196 + Math.cos(a) * 26, 84 + Math.sin(a) * 26);
    }
    g.stroke();
    // Chim Lạc sải cánh (nửa dưới)
    g.beginPath();
    g.moveTo(52, 192);
    g.quadraticCurveTo(108, 166, 148, 188);
    g.lineTo(208, 182);
    g.moveTo(118, 182);
    g.lineTo(86, 158);
    g.moveTo(126, 184);
    g.lineTo(162, 158);
    g.moveTo(114, 186);
    g.lineTo(94, 212);
    g.stroke();
  } else if (kind === 'yinYangTile') {
    g.fillStyle = '#4a261d';
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      g.fillStyle = (x / 24) % 2 === 0 ? '#5c2f23' : '#3a1d16';
      g.fillRect(x, 0, 22, 256);
    }
    g.strokeStyle = '#24110c';
    g.lineWidth = 3;
    for (let y = 0; y < 256; y += 28) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 24) {
        g.arc(x + 12, y, 11, 0, Math.PI, false);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(72, 108, 62, 0.26)';
    for (let i = 0; i < 22; i++) g.fillRect((i * 59) % 230, (i * 41) % 230, 28, 14);
  } else if (kind === 'laterite') {
    g.fillStyle = '#5c2b18';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 18) {
      g.fillStyle = y % 36 === 0 ? '#6e341d' : '#4b2112';
      g.fillRect(0, y, 256, 15);
    }
    for (let i = 0; i < 95; i++) {
      g.fillStyle = i % 3 === 0 ? '#2b1108' : '#854326';
      g.beginPath();
      g.arc((i * 37) % 256, (i * 67) % 256, 3 + (i % 7), 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'thatch') {
    g.fillStyle = '#59452a';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      g.fillStyle = y % 48 === 0 ? '#6b5333' : '#4d3b23';
      g.fillRect(0, y, 256, 22);
      g.strokeStyle = '#2e2213';
      g.lineWidth = 1.5;
      for (let x = 0; x < 256; x += 8) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ((x + y) % 5) - 2, y + 23);
        g.stroke();
      }
    }
  } else if (kind === 'runePillar') {
    g.fillStyle = '#232833';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#f2b844';
    g.lineWidth = 4;
    for (let y = 18; y < 246; y += 38) {
      g.strokeRect(14, y, 228, 24);
      for (let x = 26; x < 224; x += 32) {
        g.beginPath();
        g.moveTo(x, y + 5);
        g.lineTo(x + 14, y + 12);
        g.lineTo(x + 4, y + 19);
        g.stroke();
      }
    }
  } else if (kind === 'rice') {
    g.fillStyle = '#573f1b';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      g.fillStyle = '#d4a334';
      g.fillRect(0, y, 256, 18);
      for (let x = 0; x < 256; x += 6) {
        g.fillStyle = (x + y) % 12 === 0 ? '#f7d465' : '#b88622';
        g.fillRect(x, y + ((x * 3) % 5), 3, 13);
      }
      g.fillStyle = '#473214';
      g.fillRect(0, y + 18, 256, 6);
    }
  } else if (kind === 'haiVanPlaque') {
    g.fillStyle = '#1b1e21';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#e8ba54';
    g.lineWidth = 10;
    g.strokeRect(12, 26, 232, 204);
    g.lineWidth = 3;
    g.strokeRect(24, 38, 208, 180);
    g.fillStyle = '#ffd56b';
    g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HẢI VÂN QUAN', 128, 114);
    g.font = 'bold 18px Georgia, serif';
    g.fillStyle = '#d4a64a';
    g.fillText('THIÊN HẠ ĐỆ NHẤT HÙNG QUAN', 128, 166);
  } else if (kind === 'warBanner') {
    g.fillStyle = '#871612';
    g.fillRect(0, 0, 256, 256);
    // Viền vàng đồng cổ & Mặt trời Đông Sơn 12 tia giữa lá đại kỳ
    g.strokeStyle = '#e0ae48';
    g.lineWidth = 10;
    g.strokeRect(10, 14, 224, 228);
    g.fillStyle = '#f2c155';
    g.beginPath();
    g.arc(116, 128, 24, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 5;
    g.beginPath();
    g.arc(116, 128, 54, 0, Math.PI * 2);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.moveTo(116 + Math.cos(a) * 28, 128 + Math.sin(a) * 28);
      g.lineTo(116 + Math.cos(a) * 52, 128 + Math.sin(a) * 52);
    }
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (kind !== 'conMoongGlyph' && kind !== 'haiVanPlaque' && kind !== 'warBanner') {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(kind === 'rice' ? 4 : 2, kind === 'rice' ? 4 : 2);
  }
  return tex;
}

function makeRingMesh(innerR, outerR, hex, opacity = 0.72) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(innerR, outerR, 36),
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

let _softDiscTex = null;
function getSoftDiscTex() {
  if (_softDiscTex && _softDiscTex.image) return _softDiscTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const dx = (x - 63.5) / 63.5;
      const dy = (y - 63.5) / 63.5;
      const ang = Math.atan2(dy, dx);
      const wob = Math.sin(ang * 5.0) * 0.055 + Math.cos(ang * 9.0 + 1.3) * 0.035;
      const r = Math.hypot(dx, dy) + wob;
      const a = Math.max(0, Math.min(1, 1 - Math.max(0, (r - 0.46) / 0.48)));
      const smooth = a * a * (3 - 2 * a);
      const shade = 185 + Math.round(70 * (1 - Math.min(1, r)));
      const k = (y * 128 + x) * 4;
      img.data[k] = shade;
      img.data[k + 1] = shade;
      img.data[k + 2] = shade;
      img.data[k + 3] = Math.round(smooth * 255);
    }
  }
  g.putImageData(img, 0, 0);
  _softDiscTex = new THREE.CanvasTexture(c);
  _softDiscTex.colorSpace = THREE.SRGBColorSpace;
  return _softDiscTex;
}

function makeDiscMesh(radius, hex, opacity = 0.55, additive = false) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.15, radius * 2.15),
    new THREE.MeshBasicMaterial({
      map: getSoftDiscTex(),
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
    this._texCache = new Map();

    this.time = 0;
    this.toastCd = 0;
    this.gameRef = null;

    this.solidObstacles = [];
    this.dynamicRoots = []; // Mọi nhánh object có chuyển động trong update(dt) để _batchStaticMeshes chừa ra

    // Các shader & cơ chế tương tác theo từng Map
    this.mushrooms = [];
    this.groundMistMat = null;
    this.abyssMistMat = null;
    this.dragonVeinMat = null;

    // Map 2: Khe suối Đá Bạc
    this.streamMat = null;
    this.waterfallMat = null;
    this.streamCurrentZone = null;
    this.springs = [];
    this.healTick = 0;

    // Map 3: Bãi cọc Bạch Đằng
    this.stakeFieldMesh = null;
    this.stakeFieldData = [];
    this.masterStakes = [];

    // Map 4: Hang Con Moong
    this.stalactiteHazards = [];
    this.stalactiteTimer = 2.6;

    // Map 5: Thủy động Hàm Rồng · Tràng An
    this.lotusLanternMesh = null;
    this.lotusLanternData = [];
    this.mudPools = [];
    this.gasBubbles = [];

    // Map 6: Đèo Hải Vân
    this.oceanMat = null;
    this.seaCloudMesh = null;
    this.seaCloudData = [];
    this.windParticles = null;
    this.windData = [];
    this.banners = [];
    this.boulderHazards = [];
    this.boulderTimer = 3.2;

    // Map 7: Thung lũng Mai Châu
    this.waterWheel = null;
    this.gongs = [];

    // Map 8: Cổ địa đạo Đất Thép · Củ Chi
    this.punjiTraps = [];
    this.fireDucts = [];
    this.arcBeams = [];

    // Map 9: Chân núi Tản Viên · Trận đồ Sơn Tinh
    this.barrierMat = null;
    this.sacredBells = [];

    // Map 10: Đỉnh Đầu Rồng · Đại Phong Ấn Tản Viên
    this.cloudMesh = null;
    this.cloudData = [];
    this.dragonEyeMat = null;
    this.thunderNodes = [];
    this.thunderTimer = 2.8;

    this.ambientMotes = null;
    this.motesData = [];

    initHoi2State(this);
    initHoi3State(this);
    initHoi45State(this);
    this._buildBiome();
    this._batchStaticMeshes();
  }

  _getTex(kind) {
    let t = this._texCache.get(kind);
    if (!t) {
      t = makeProceduralTex(kind);
      this._texCache.set(kind, t);
    }
    return t;
  }

  _markDynamic(obj) {
    if (obj) this.dynamicRoots.push(obj);
    return obj;
  }

  _groundY(x, z) {
    return this.map?.heightAt ? this.map.heightAt(x, z) : 0;
  }

  _createWaterShaderMat(deepHex, shallowHex, foamHex, speed = 0.36) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(deepHex) },
        uShallow: { value: new THREE.Color(shallowHex) },
        uFoam: { value: new THREE.Color(foamHex) },
        uSpeed: { value: speed },
      },
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  // Mặt nước 3D chia lưới tự tính độ sâu thực (vDepth = waterY - terrainY) để mép bờ suối/bãi bùn/mạn thuyền tan mượt 100%, 0 răng cưa tam giác!
  _makeTerrainAwareWaterPlane(cx, waterY, cz, len, wid, yaw, mat, segX = 72, segZ = 34, syntheticChannel = false) {
    const geo = new THREE.PlaneGeometry(len, wid, segX, segZ);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const depths = new Float32Array(pos.count);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = cx + lx * cosY + lz * sinY;
      const wz = cz - lx * sinY + lz * cosY;
      if (syntheticChannel) {
        const ux = Math.min(1, Math.abs(lx) / Math.max(0.5, len * 0.5));
        const uz = Math.min(1, Math.abs(lz) / Math.max(0.5, wid * 0.5));
        const gy = this._groundY(wx, wz);
        pos.setY(i, gy + 0.035 - waterY);
        depths[i] = Math.max(0, (1 - uz * uz) * (1 - Math.pow(ux, 3.2)) * 0.42);
      } else {
        const gy = this._groundY(wx, wz);
        depths[i] = waterY - gy;
      }
    }
    geo.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = yaw;
    mesh.position.set(cx, waterY, cz);
    mesh.renderOrder = 2;
    this._markDynamic(mesh);
    this.group.add(mesh);
    return mesh;
  }

  // Đặt tấm cảnh quan 2.5D Nano Banana tách nền sắc nét, bắt sáng 3D, đổ bóng & tự xuyên thấu Bayer 4x4 khi che nhân vật
  _addNanoLandmark25D(id, x, z, w, h, opts = {}) {
    const tex = getLandmarkSpriteTex(id);
    if (!tex) return null;
    const yawRad = THREE.MathUtils.degToRad(camCfg.yaw || 45) + (opts.yawOffset || 0);
    const tilt = opts.tilt ?? 0.22;
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h * 0.5, 0);
    geo.rotateX(-tilt);
    geo.rotateY(yawRad);
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.72, 0.69);

    const mat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: tex,
        color: opts.color ?? 0xffffff,
        emissive: new THREE.Color(opts.emissive || '#1a140e'),
        emissiveIntensity: opts.emissiveIntensity ?? 0.42,
        roughness: 0.66,
        metalness: 0.08,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
      }),
    );
    const card = new THREE.Mesh(geo, mat);
    const gy = typeof opts.y === 'number' ? opts.y : this._groundY(x, z) + (opts.yOffset || -0.06);
    card.position.set(x, gy, z);
    card.castShadow = opts.shadow !== false;
    this._markDynamic(card); // Giữ nguyên vật liệu alphaTest + Bayer occlusion riêng cho từng bức kỳ quan 2.5D
    this.group.add(card);
    if (opts.shadowDisc !== false) {
      const sh = makeDiscMesh(w * 0.42, 0x060504, 0.52, false);
      sh.position.set(x, gy + 0.08, z);
      this.group.add(sh);
    }
    return card;
  }

  // Gộp toàn bộ mesh cảnh quan tĩnh thành 4-6 draw-call duy nhất theo từng Material để khóa cứng 60 FPS!
  _batchStaticMeshes() {
    const dynamicObjs = new Set();
    const markTree = (o) => o?.traverse?.((c) => dynamicObjs.add(c));
    for (const o of this.dynamicRoots) markTree(o);
    for (const m of this.mushrooms) markTree(m.ring);
    for (const s of this.springs) markTree(s.ring);
    for (const ms of this.masterStakes) {
      markTree(ms.capPivot);
      markTree(ms.ring);
      for (const sp of ms.eruptSpikes) markTree(sp);
    }
    for (const gb of this.gasBubbles) markTree(gb.mesh);
    for (const bn of this.banners) markTree(bn.flag);
    if (this.waterWheel) markTree(this.waterWheel);
    for (const cg of this.gongs) {
      markTree(cg.gongDisc);
      markTree(cg.ring);
    }
    for (const pt of this.punjiTraps) {
      markTree(pt.flapL);
      markTree(pt.flapR);
      markTree(pt.spikesGrp);
      markTree(pt.ring);
    }
    for (const fd of this.fireDucts) {
      markTree(fd.core);
      markTree(fd.ring);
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
      if (dynamicObjs.has(o) || o.material?.isShaderMaterial) return;
      const src = o.geometry;
      if (!src?.attributes?.position) return;
      const gi = src.index ? src.toNonIndexed() : src.clone();
      const count = gi.attributes.position.count;
      if (!gi.attributes.normal) gi.computeVertexNormals();
      if (!gi.attributes.uv) {
        gi.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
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
      map_03: 'bach_dang',
      map_04: 'hang_con_moong',
      map_05: 'trang_an',
      map_06: 'deo_hai_van',
      map_07: 'mai_chau',
      map_08: 'dia_dao_cu_chi',
      map_09: 'chan_nui_tan_vien',
      map_10: 'dinh_tan_vien',
      map_11: 'bach_hac',
      map_12: 'bai_boi_chon_lang',
      map_13: 'bai_dau_to_trang',
      map_14: 'thanh_co_loa',
      map_15: 'gom_bat_trang',
      map_16: 'de_vo',
      map_17: 'dam_da_trach',
      map_18: 'cho_dem_pho_hien',
      map_19: 'luc_dau_giang',
      map_20: 'cua_bien_ngu_tinh',
      map_21: 'rung_duoc_cua_song',
      map_22: 'nui_da_voi_ha_long',
      map_23: 'nghia_dia_thuyen_co',
      map_24: 'rung_san_ho',
      map_25: 'dao_hai_dang',
      map_26: 'dao_hoa_da',
      map_27: 'vuon_rong_sau',
      map_28: 'nui_lua_ngam',
      map_29: 'mat_bao_bien_dong',
      map_30: 'vuc_ha_long',
    };
    return table[id] || 'cuc_phuong';
  }

  _buildBiome() {
    if (buildHoi2Biome(this)) return;
    if (buildHoi3Biome(this)) return;
    if (buildHoi45Biome(this)) return;
    switch (this.biome) {
      case 'cuc_phuong':
        this._buildMap01CucPhuong();
        break;
      case 'suoi_da_bac':
        this._buildMap02SuoiDaBac();
        break;
      case 'bach_dang':
      case 'rung_truc':
        this._buildMap03BachDang();
        break;
      case 'hang_con_moong':
        this._buildMap04HangConMoong();
        break;
      case 'trang_an':
      case 'dam_van_long':
        this._buildMap05TrangAn();
        break;
      case 'deo_hai_van':
      case 'deo_da_deo':
        this._buildMap06DeoHaiVan();
        break;
      case 'mai_chau':
        this._buildMap07MaiChau();
        break;
      case 'dia_dao_cu_chi':
      case 'dong_nguoi_xua':
        this._buildMap08DiaDaoCuChi();
        break;
      case 'chan_nui_tan_vien':
      case 'den_thuong':
        this._buildMap09ChanNuiTanVien();
        break;
      case 'dinh_tan_vien':
        this._buildMap10DinhTanVien();
        break;
    }
  }

  // ==========================================================================
  // CÁC BỘ DỰNG NỀN TẢNG CHUNG (LONG MẠCH, VỰC HUYỆT BOSS GLB, SƯƠNG LẠNH, ĐỊA HÌNH 2D)
  // ==========================================================================
  _buildDragonVeinRibbon(cursedLow = [0.32, 0.04, 0.02], cursedHigh = [0.86, 0.18, 0.07]) {
    const { maze } = this.map;
    if (!maze.dragonWaypoints || maze.dragonWaypoints.length < 2) return;
    const curvePts = maze.dragonWaypoints.map(([x, z]) => new THREE.Vector3(x, this._groundY(x, z) + 0.028, z));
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
      const lx1 = p.x + nx * (halfW + wobble);
      const lz1 = p.z + nz * (halfW + wobble);
      const lx2 = p.x - nx * (halfW - wobble);
      const lz2 = p.z - nz * (halfW - wobble);
      pos.push(lx1, this._groundY(lx1, lz1) + 0.028, lz1);
      pos.push(lx2, this._groundY(lx2, lz2) + 0.028, lz2);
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
        uCursedLow: { value: new THREE.Vector3(...cursedLow) },
        uCursedHigh: { value: new THREE.Vector3(...cursedHigh) },
      },
      vertexShader: STREAM_VERT,
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uHealed;',
        'uniform vec3 uCursedLow;',
        'uniform vec3 uCursedHigh;',
        'varying vec2 vUv;',
        'void main() {',
        '  float center = abs(vUv.x - 0.5) * 2.0;',
        '  float meander = sin(vUv.y * 6.2 + sin(vUv.y * 2.3) * 1.6) * 0.24;',
        '  float d = abs((vUv.x - 0.5) + meander);',
        '  float core = 1.0 - smoothstep(0.02, 0.14, d);',
        '  float branch = (1.0 - smoothstep(0.01, 0.07, abs(d - 0.16 * abs(sin(vUv.y * 9.0))))) * 0.55;',
        '  float edgeFade = 1.0 - smoothstep(0.68, 0.98, center);',
        '  float pulse = 0.55 + 0.45 * sin(vUv.y * 1.4 - uTime * 2.2);',
        '  vec3 cursedCol = mix(uCursedLow, uCursedHigh, pulse);',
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

  _buildBossCraterPerimeter(opts = {}) {
    const { maze } = this.map;
    const archColor = opts.archColor || '#cbbba6';
    const archEmissive = opts.archEmissive || '#261810';
    const obColor = opts.obColor || '#c4bab0';
    const obEmissive = opts.obEmissive || '#36120c';
    const isAncientRuinBiome = this.biome === 'cuc_phuong' || this.biome === 'suoi_da_bac';

    // Chỉ giữ cổng thành gạch đá ong sập ở Map 1 & Map 2; các Map 3..10 dựng trụ mốc đặc trưng của riêng từng thắng cảnh!
    if (isAncientRuinBiome && maze.ruinedArch && opts.skipArch !== true) {
      const { x, z } = maze.ruinedArch;
      const ay = this._groundY(x, z) - 0.06;
      const hasCustomArch = hasRoomModel('2_cong_thanh_da_ong_sap');
      const archId = hasCustomArch ? '2_cong_thanh_da_ong_sap' : hasRoomModel('cong_lang') ? 'cong_lang' : null;
      if (archId) {
        const archMesh = placeRoomModel(
          archId,
          [{ x, z, y: ay, dx: 0, dz: 1, scale: hasCustomArch ? 1.14 : 1.12 }],
          { color: archColor, emissive: archEmissive, shadow: true },
        );
        archMesh.material = patchWallOcclusion(archMesh.material);
        this.group.add(archMesh);
        this.solidObstacles.push({ x: x - 3.15, z, r: 0.92 }, { x: x + 3.15, z, r: 0.92 });
      }
    }

    if (!maze.bossCrater || opts.skipObelisks === true) return;
    const { cx, cz, radius } = maze.bossCrater;
    const obeliskSpots = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.38;
      if (Math.abs(Math.sin(ang) - 1) < 0.18 && Math.cos(ang) > -0.48 && Math.cos(ang) < 0.48) continue;
      const ox = cx + Math.cos(ang) * (radius - 1.9);
      const oz = cz + Math.sin(ang) * (radius - 1.9);
      if (!this.map.isWallAt(ox, oz)) {
        obeliskSpots.push({
          x: ox,
          z: oz,
          y: this._groundY(ox, oz) - 0.06,
          dx: cx - ox,
          dz: cz - oz,
          scale: 0.95 + (i % 3) * 0.08,
        });
        this.solidObstacles.push({ x: ox, z: oz, r: 0.92 });
      }
    }
    if (!obeliskSpots.length) return;

    if (isAncientRuinBiome && hasRoomModel('4_bia_da_tran_yem_gay')) {
      const ob = placeRoomModel('4_bia_da_tran_yem_gay', obeliskSpots, {
        color: obColor,
        emissive: obEmissive,
        shadow: false,
      });
      ob.material = patchWallOcclusion(ob.material);
      this.group.add(splitInstances(ob));
      return;
    }

    // Trụ viền Đấu Trường Boss riêng cho từng Map 3..10 (cọc Bạch Đằng, măng đá Con Moong, răng đá Tràng An, trụ đá Hải Vân, cột gỗ Mai Châu, trụ đất thép Củ Chi, trụ sen đá Tản Viên, gai sừng rồng Map 10)
    const matKind =
      this.biome === 'bach_dang' || this.biome === 'mai_chau'
        ? 'bark'
        : this.biome === 'dia_dao_cu_chi'
          ? 'laterite'
          : this.biome === 'dinh_tan_vien' || this.biome === 'chan_nui_tan_vien'
            ? 'runePillar'
            : 'stone';
    const pillarMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex(matKind),
        color: obColor,
        emissive: new THREE.Color(obEmissive),
        roughness: 0.68,
      }),
    );
    const capMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0xd4a64a,
        roughness: 0.4,
        metalness: 0.65,
      }),
    );
    for (const sp of obeliskSpots) {
      const pGrp = new THREE.Group();
      pGrp.position.set(sp.x, sp.y + 0.04, sp.z);
      pGrp.rotation.y = Math.atan2(sp.dx, sp.dz);
      if (this.biome === 'bach_dang') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.35, 7), pillarMat);
        trunk.position.y = 1.15;
        trunk.rotation.x = 0.22;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.78, 7), capMat);
        tip.position.set(0, 2.55, 0.25);
        tip.rotation.x = 0.22;
        pGrp.add(trunk, tip);
      } else if (this.biome === 'hang_con_moong' || this.biome === 'trang_an' || this.biome === 'dinh_tan_vien') {
        const crag = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.85, 6), pillarMat);
        crag.position.y = 1.38;
        crag.rotation.z = 0.08;
        const sub = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.55, 5), pillarMat);
        sub.position.set(0.42, 0.72, 0.18);
        sub.rotation.z = -0.18;
        pGrp.add(crag, sub);
      } else {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.96), pillarMat);
        base.position.y = 0.21;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.15, 0.66), pillarMat);
        col.position.y = 1.42;
        const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), capMat);
        crown.position.y = 2.72;
        pGrp.add(base, col, crown);
      }
      this.group.add(pGrp);
    }
  }

  _buildAtmosphericMist({
    groundHex = '#1e3438',
    groundDensity = 0.34,
    groundY = 0.16,
    abyssHex = '#2a0907',
    abyssDensity = 0.6,
    abyssY = -0.38,
  } = {}) {
    const { maze } = this.map;
    const kk = khongKhiCua(this.biome);
    if (kk?.suong) [groundHex, groundDensity, abyssHex, abyssDensity] = kk.suong;
    if (groundDensity > 0.01) {
      this.groundMistMat = new THREE.ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMistCol: { value: new THREE.Color(groundHex) },
          uDensity: { value: groundDensity },
        },
      });
      for (const r of maze.rooms) {
        if (r.kind === 'boss') continue;
        const mPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), this.groundMistMat);
        mPlane.rotation.x = -Math.PI * 0.5;
        const ry = this._groundY(r.center[0], r.center[1]) + groundY;
        mPlane.position.set(r.center[0], ry, r.center[1]);
        mPlane.renderOrder = 3;
        this.group.add(mPlane);
      }
    }
    if (maze.bossCrater && abyssDensity > 0.01) {
      this.abyssMistMat = new THREE.ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMistCol: { value: new THREE.Color(abyssHex) },
          uDensity: { value: abyssDensity },
        },
      });
      const abyssPlane = new THREE.Mesh(new THREE.PlaneGeometry(78, 78), this.abyssMistMat);
      abyssPlane.rotation.x = -Math.PI * 0.5;
      const ay = this._groundY(maze.bossCrater.cx, maze.bossCrater.cz) + abyssY;
      abyssPlane.position.set(maze.bossCrater.cx, ay, maze.bossCrater.cz);
      abyssPlane.renderOrder = 3;
      this.group.add(abyssPlane);
    }
  }

  _scatterGlbProps({
    allowLogs = true,
    allowButtress = true,
    logColor = '#bfb39e',
    buttressColor = '#b8ae9b',
    maxLogsPerRoom = 2,
  } = {}) {
    const { maze } = this.map;
    const logSpots = [];
    const buttressSpots = [];
    const nearSpecial = (px, pz) => {
      if (maze.bridgeZone && Math.hypot(px - maze.bridgeZone.cx, pz - maze.bridgeZone.cz) < 15.5) return true;
      if (maze.fortressGate && Math.hypot(px - maze.fortressGate.cx, pz - maze.fortressGate.cz) < 15.5) return true;
      return false;
    };

    for (const r of maze.rooms) {
      if (r.kind === 'boss') continue;
      const [rx, rz] = r.center;
      if (allowLogs) {
        const tries = r.kind === 'start' ? 1 : maxLogsPerRoom;
        for (let k = 0; k < tries; k++) {
          const a = this.rng.range(0, Math.PI * 2);
          const dist = this.rng.range(r.kind === 'start' ? 6.8 : 5.6, 9.2);
          const px = rx + Math.cos(a) * dist;
          const pz = rz + Math.sin(a) * dist;
          if (nearSpecial(px, pz)) continue;
          if (this._isFloorClear(px, pz, 1.8) && logSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 13.5)) {
            const sc = this.rng.range(0.88, 1.2);
            logSpots.push({ x: px, z: pz, y: this._groundY(px, pz) - 0.06, dx: Math.cos(a + 1.2), dz: Math.sin(a + 1.2), scale: sc });
            this.solidObstacles.push({ x: px, z: pz, r: 0.9 });
          }
        }
      }
      if (allowButtress) {
        for (let t = 0; t < 3; t++) {
          const a = this.rng.range(0, Math.PI * 2);
          const px = rx + Math.cos(a) * this.rng.range(9.5, 14.5);
          const pz = rz + Math.sin(a) * this.rng.range(9.5, 14.5);
          if (nearSpecial(px, pz)) continue;
          const [tx, tz] = this.map.tileAt(px, pz);
          if (this.map.isWallTile(tx, tz) && maze.wallKind?.[tz * maze.W + tx] === WALL_KIND_JUNGLE) {
            if (buttressSpots.every((o) => Math.hypot(o.x - px, o.z - pz) > 15.0)) {
              const sc = this.rng.range(0.92, 1.32);
              buttressSpots.push({ x: px, z: pz, y: this._groundY(px, pz) - 0.1, dx: rx - px, dz: rz - pz, scale: sc });
            }
          }
        }
      }
    }

    if (allowLogs && logSpots.length && hasRoomModel('5_than_cay_muc_da_reu')) {
      const lg = placeRoomModel('5_than_cay_muc_da_reu', logSpots, {
        color: logColor,
        emissive: '#19140e',
        shadow: false,
      });
      lg.material = patchWallOcclusion(lg.material);
      this.group.add(splitInstances(lg));
    }
    if (allowButtress && buttressSpots.length && hasRoomModel('3_goc_da_co_thu_re_banh')) {
      const rt = placeRoomModel('3_goc_da_co_thu_re_banh', buttressSpots, {
        color: buttressColor,
        emissive: '#16140f',
        shadow: false,
      });
      rt.material = patchWallOcclusion(rt.material);
      this.group.add(splitInstances(rt));
    }
  }

  _isFloorClear(x, z, clearance = 2.4) {
    if (this.map.isWallAt(x, z)) return false;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (this.map.isWallAt(x + Math.cos(a) * clearance, z + Math.sin(a) * clearance)) return false;
    }
    return true;
  }

  _sampleFloorSpots(count, clearance = 2.5, minSpacing = 17.0, avoidCenterLandmark = true) {
    const { maze } = this.map;
    const candidates = [];
    for (const r of maze.rooms) {
      if (r.kind === 'boss' || r.kind === 'start') continue;
      if (avoidCenterLandmark && maze.landmarkRoom && r === maze.landmarkRoom) continue;
      candidates.push(r.center);
    }
    for (const cn of maze.corridorNodes || []) {
      if (!cn.isAlcove) candidates.push(cn.center);
    }

    const picked = [];
    for (let attempt = 0; attempt < candidates.length * 4 && picked.length < count; attempt++) {
      const base = candidates[(attempt * 3 + Math.floor(this.rng.next() * candidates.length)) % candidates.length];
      if (!base) break;
      const px = base[0] + this.rng.range(-2.6, 2.6);
      const pz = base[1] + this.rng.range(-2.6, 2.6);
      if (maze.bossCrater && Math.hypot(px - maze.bossCrater.cx, pz - maze.bossCrater.cz) < maze.bossCrater.radius + 9) continue;
      if (maze.startRoom && Math.hypot(px - maze.startRoom.center[0], pz - maze.startRoom.center[1]) < 9.5) continue;
      if (avoidCenterLandmark && maze.landmarkCenter && Math.hypot(px - maze.landmarkCenter.x, pz - maze.landmarkCenter.z) < 12.5) continue;
      if (maze.bridgeZone && Math.hypot(px - maze.bridgeZone.cx, pz - maze.bridgeZone.cz) < 15.0) continue;
      if (maze.fortressGate && Math.hypot(px - maze.fortressGate.cx, pz - maze.fortressGate.cz) < 13.0) continue;
      if (!this._isFloorClear(px, pz, clearance)) continue;
      if (this.solidObstacles.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + clearance)) continue;
      if (picked.some((p) => Math.hypot(p.x - px, p.z - pz) < minSpacing)) continue;
      picked.push({ x: px, z: pz });
    }
    return picked;
  }

  _spawnMapMotes(count, hex, yMin = 0.3, yMax = 3.6, speedY = 0.24, size = 0.06) {
    const { maze } = this.map;
    const moteGeo = new THREE.OctahedronGeometry(size, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.InstancedMesh(moteGeo, moteMat, count);
    this.ambientMotes.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const inBoss = i < Math.floor(count * 0.26) && maze.bossCrater;
      const cx = inBoss ? maze.bossCrater.cx : this.rng.range(16, this.map.sizeX - 16);
      const cz = inBoss ? maze.bossCrater.cz : this.rng.range(16, this.map.sizeZ - 16);
      const rad = inBoss ? this.rng.range(2, 23) : 0;
      const ang = this.rng.range(0, Math.PI * 2);
      const mx = cx + Math.cos(ang) * rad;
      const mz = cz + Math.sin(ang) * rad;
      const gy = this._groundY(mx, mz);
      this.motesData.push({
        x: mx,
        y: gy + this.rng.range(yMin, yMax),
        z: mz,
        yMin: gy + yMin,
        yMax: gy + yMax,
        vy: (inBoss ? speedY * 1.55 : speedY) * this.rng.range(0.65, 1.4),
        phase: this.rng.range(0, Math.PI * 2),
        amp: this.rng.range(0.45, 1.35),
      });
    }
    this.group.add(this.ambientMotes);
  }

  _makeCatenaryTube(p0, p1, sag, radius, mat, tubularSegs = 16) {
    const mid = new THREE.Vector3().lerpVectors(p0, p1, 0.5);
    mid.y -= sag;
    const q1 = new THREE.Vector3().lerpVectors(p0, mid, 0.55);
    q1.y -= sag * 0.18;
    const q2 = new THREE.Vector3().lerpVectors(mid, p1, 0.45);
    q2.y -= sag * 0.18;
    const curve = new THREE.CatmullRomCurve3([p0, q1, mid, q2, p1]);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, 6, false), mat);
  }

  // ==========================================================================
  // MAP 1 — BÌA RỪNG CÚC PHƯƠNG (GIỮ NGUYÊN BẢN 100%)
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

    this._buildDragonVeinRibbon([0.32, 0.04, 0.02], [0.86, 0.18, 0.07]);

    if (maze.landmarkDrum) {
      const { x, z } = maze.landmarkDrum;
      const dy = this._groundY(x, z);
      if (hasRoomModel('1_trong_dong_co_chim_dat')) {
        const drum3d = placeRoomModel(
          '1_trong_dong_co_chim_dat',
          [{ x, z, y: dy - 0.14, dx: 1, dz: 1, scale: 1.15 }],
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
        drumCard.position.set(x, dy - 0.18, z);
        this.group.add(drumCard);
      }
      this.solidObstacles.push({ x, z, r: 2.35 });
    }

    // Cụm Hoa Nấm Phát Quang Rừng Già Cúc Phương (bước qua bung phấn bào tử xanh ngọc làm chậm nhẹ)
    const capMat = new THREE.MeshLambertMaterial({ color: 0x26e6a8, emissive: 0x0e6e4f });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2c3d32, roughness: 0.8 });
    const mushSpots = this._sampleFloorSpots(6, 2.2, 18.5, true);
    if (maze.landmarkDrum) {
      for (const [ox, oz] of [
        [-5.6, 3.2],
        [5.4, -3.6],
        [-2.8, -5.8],
      ]) {
        const mx = maze.landmarkDrum.x + ox;
        const mz = maze.landmarkDrum.z + oz;
        if (!this.map.isWallAt(mx, mz)) mushSpots.unshift({ x: mx, z: mz });
      }
    }
    for (const sp of mushSpots) {
      const mGrp = new THREE.Group();
      mGrp.position.set(sp.x, this._groundY(sp.x, sp.z), sp.z);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.3;
        const r = k === 0 ? 0 : 0.52 + (k % 2) * 0.24;
        const sc = k === 0 ? 1.28 : 0.78 + (k % 2) * 0.18;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sc, 0.08 * sc, 0.42 * sc, 6), stemMat);
        stem.position.set(Math.cos(a) * r, 0.21 * sc, Math.sin(a) * r);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32 * sc, 0.22 * sc, 8), capMat);
        cap.position.set(Math.cos(a) * r, 0.43 * sc, Math.sin(a) * r);
        mGrp.add(stem, cap);
      }
      const sporeGlow = makeDiscMesh(1.65, 0x28e8a8, 0.22, true);
      const ring = makeRingMesh(1.45, 1.85, 0x36f5b8, 0.52);
      mGrp.add(sporeGlow, ring);
      this.group.add(mGrp);
      this.mushrooms.push({ x: sp.x, z: sp.z, radius: 1.85, ring, cd: 0 });
    }

    this._buildBossCraterPerimeter({
      archColor: '#cbbba6',
      archEmissive: '#291a11',
      obColor: '#c4bab0',
      obEmissive: '#38130c',
    });

    this._scatterGlbProps({ allowLogs: true, allowButtress: true });
    this._buildAtmosphericMist({
      groundHex: '#163834',
      groundDensity: 0.38,
      abyssHex: '#2e0907',
      abyssDensity: 0.62,
    });
    this._spawnMapMotes(150, 0x5effcb, 0.25, 3.8, 0.22, 0.062);
  }

  // ==========================================================================
  // MAP 2 — KHE SUỐI ĐÁ BẠC (Suối chéo chảy xiết, Thác bọt trắng thượng nguồn, Cầu gỗ dây thừng rêu phong, Mạch Linh Tuyền)
  // ==========================================================================
  _buildMap02SuoiDaBac() {
    const { maze } = this.map;
    const bz = maze.bridgeZone || {
      cx: this.map.sizeX * 0.52,
      cz: this.map.sizeZ * 0.52,
      dirX: -Math.SQRT1_2,
      dirZ: -Math.SQRT1_2,
      riverDirX: Math.SQRT1_2,
      riverDirZ: -Math.SQRT1_2,
      span: 14.4,
      width: 8.8,
    };

    this._buildDragonVeinRibbon([0.05, 0.24, 0.34], [0.18, 0.68, 0.85]);
    this._buildBossCraterPerimeter({ archColor: '#bcc8cc', obColor: '#b5c2c8', obEmissive: '#102836' });

    const woodMat = new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x876847, roughness: 0.86 });
    const ropeMat = new THREE.MeshStandardMaterial({ map: this._getTex('thatch'), color: 0xc9ab76, roughness: 0.85 });
    const boulderMat = new THREE.MeshStandardMaterial({
      map: this._getTex('stone'),
      color: 0x8d9fa8,
      roughness: 0.64,
      metalness: 0.08,
    });
    const cliffSlateMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x7b8f99, roughness: 0.66, metalness: 0.08 }),
    );
    const bronzeBandMat = new THREE.MeshStandardMaterial({
      map: this._getTex('bronzePatina'),
      color: 0x7b8f82,
      roughness: 0.48,
      metalness: 0.55,
    });

    // 1. Dòng suối Đá Bạc trũng sâu thật ở cao độ y = -0.50m dưới gầm cầu gỗ vồng cao (+1.02m), bờ suối vDepth tan mượt 0 răng cưa!
    const riverYaw = Math.atan2(-bz.riverDirZ, bz.riverDirX);
    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#072b42') },
        uShallow: { value: new THREE.Color('#167294') },
        uFoam: { value: new THREE.Color('#b6edf7') },
        uSpeed: { value: 0.92 },
      },
    });
    this._makeTerrainAwareWaterPlane(bz.cx, -0.50, bz.cz, 66, 23.4, riverYaw, this.streamMat, 76, 36);

    this.streamCurrentZone = {
      cx: bz.cx,
      cz: bz.cz,
      riverDirX: bz.riverDirX,
      riverDirZ: bz.riverDirZ,
      dirX: bz.dirX,
      dirZ: bz.dirZ,
      halfBridgeW: bz.width * 0.46,
      halfSpan: bz.span * 0.62,
    };

    // 2. Vách Thác Nước Đá Bạc đổ từ vách đá cao (+7.4m) thẳng xuống lòng suối (-0.56m)
    const wfDist = 12.6;
    const wfX = bz.cx + bz.riverDirX * wfDist;
    const wfZ = bz.cz + bz.riverDirZ * wfDist;
    const wfGrp = new THREE.Group();
    wfGrp.position.set(wfX, -0.62, wfZ);
    wfGrp.rotation.y = -Math.PI * 0.12;

    for (let i = 0; i < 12; i++) {
      const side = i < 6 ? -1 : 1;
      const tier = i % 6;
      const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + (tier % 3) * 0.42, 1), cliffSlateMat);
      crag.position.set(
        side * (2.8 + (tier % 3) * 1.25) + this.rng.range(-0.4, 0.4),
        1.0 + tier * 1.05,
        -0.7 + (tier % 2) * 0.5,
      );
      crag.scale.set(1.3, 1.65, 1.15);
      crag.rotation.set(tier * 0.3, tier * 0.7, side * 0.18);
      wfGrp.add(crag);
    }
    this.waterfallMat = new THREE.ShaderMaterial({
      vertexShader: STREAM_VERT,
      fragmentShader: WATERFALL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWater: { value: new THREE.Color('#239ec4') },
        uFoam: { value: new THREE.Color('#f0fdff') },
      },
    });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8.4), this.waterfallMat);
    curtain.position.set(0, 4.15, 0.48);
    curtain.rotation.x = 0.14;
    curtain.renderOrder = 3;
    wfGrp.add(curtain);

    const splashGlow = makeDiscMesh(2.8, 0x2ca8cc, 0.26, true);
    splashGlow.position.set(0, 0.10, 1.45);
    const splashPool = makeRingMesh(1.15, 2.15, 0x9ceeff, 0.34);
    splashPool.position.set(0, 0.12, 1.45);
    wfGrp.add(splashGlow, splashPool);
    if (this._addNanoLandmark25D(KY_QUAN_MOI.suoi_da_bac, wfX, wfZ, 13, 13, { y: -0.7, shadowDisc: false })) this.waterfallMat = null;
    else this.group.add(wfGrp);

    // 3. Cầu Gỗ Rêu Phong & Dây Thừng Võng Catenary uốn cong theo đúng vòm cầu 3D (+1.02m) của TerrainHeight!
    const bridgeYaw = Math.atan2(bz.dirX, bz.dirZ);
    const bridgeGrp = new THREE.Group();
    bridgeGrp.position.set(bz.cx, 0, bz.cz);
    bridgeGrp.rotation.y = bridgeYaw;

    const deckW = Math.min(7.4, bz.width - 1.1);
    const deckLen = bz.span + 1.8;
    const bridgeWorldY = (lx, lz) => {
      const wx = bz.cx + Math.sin(bridgeYaw) * lz + Math.cos(bridgeYaw) * lx;
      const wz = bz.cz + Math.cos(bridgeYaw) * lz - Math.sin(bridgeYaw) * lx;
      return this._groundY(wx, wz);
    };

    const plankStep = 0.86;
    let pIdx = 0;
    for (let lz = -deckLen * 0.48; lz <= deckLen * 0.48; lz += plankStep) {
      pIdx++;
      const py = bridgeWorldY(0, lz);
      const pyNext = bridgeWorldY(0, lz + 0.5);
      const pitchX = -Math.atan2(pyNext - py, 0.5);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(deckW + ((pIdx % 3) - 1) * 0.16, 0.14, 0.78), woodMat);
      plank.position.set(((pIdx % 2) - 0.5) * 0.06, py + 0.02, lz);
      plank.rotation.set(pitchX, ((pIdx % 5) - 2) * 0.01, 0);
      bridgeGrp.add(plank);
      for (const s of [-1, 1]) {
        const beamSeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.92), woodMat);
        beamSeg.position.set(s * (deckW * 0.38), py - 0.12, lz);
        beamSeg.rotation.x = pitchX;
        bridgeGrp.add(beamSeg);
      }
    }

    const postZs = [-deckLen * 0.44, -deckLen * 0.22, 0, deckLen * 0.22, deckLen * 0.44];
    for (const side of [-1, 1]) {
      const px = side * (deckW * 0.48);
      const tops = [];
      const mids = [];
      for (const pz of postZs) {
        const py = bridgeWorldY(px * 0.6, pz);
        const postH = 1.46 + Math.max(0, py + 0.56);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, postH, 8), woodMat);
        post.position.set(px, py + 1.38 - postH * 0.5, pz);
        bridgeGrp.add(post);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 8), bronzeBandMat);
        cap.position.set(px, py + 1.38, pz);
        bridgeGrp.add(cap);
        tops.push(new THREE.Vector3(px, py + 1.32, pz));
        mids.push(new THREE.Vector3(px, py + 0.82, pz));

        const wx = bz.cx + Math.sin(bridgeYaw) * pz + Math.cos(bridgeYaw) * px;
        const wz = bz.cz + Math.cos(bridgeYaw) * pz - Math.sin(bridgeYaw) * px;
        this.solidObstacles.push({ x: wx, z: wz, r: 0.36 });
      }
      for (let i = 0; i < tops.length - 1; i++) {
        bridgeGrp.add(this._makeCatenaryTube(tops[i], tops[i + 1], 0.18, 0.072, ropeMat, 10));
        bridgeGrp.add(this._makeCatenaryTube(mids[i], mids[i + 1], 0.12, 0.052, ropeMat, 8));
      }
    }
    this.group.add(bridgeGrp);

    // 4. Các cụm Đá Cuội Bạc lớn nhỏ rải hai bên triền suối theo đúng cao độ bờ suối
    for (let i = 0; i < 46; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = side * this.rng.range(bz.width * 0.64, 24.5);
      const across = this.rng.range(-bz.span * 0.56, bz.span * 0.56);
      const rx = bz.cx + bz.riverDirX * along + bz.dirX * across;
      const rz = bz.cz + bz.riverDirZ * along + bz.dirZ * across;
      const rad = this.rng.range(0.45, 1.28);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), boulderMat);
      const ry = this.map.isWallAt(rx, rz) ? -0.58 : this._groundY(rx, rz);
      rock.position.set(rx, ry + rad * 0.18, rz);
      rock.scale.set(1.25, 0.5, 1.05);
      rock.rotation.set(this.rng.range(-0.2, 0.2), this.rng.range(0, Math.PI), this.rng.range(-0.2, 0.2));
      this.group.add(rock);
    }

    // 5. Bốn Mạch Linh Tuyền Đá Bạc bám cao độ địa hình
    for (const sp of this._sampleFloorSpots(4, 2.7, 22.0, true)) {
      const basinGrp = new THREE.Group();
      basinGrp.position.set(sp.x, this._groundY(sp.x, sp.z), sp.z);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const cob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (k % 3) * 0.07, 1), boulderMat);
        cob.position.set(Math.cos(a) * 2.15, 0.1, Math.sin(a) * 2.15);
        cob.scale.set(1.2, 0.55, 1.0);
        cob.rotation.y = a;
        basinGrp.add(cob);
      }
      const poolDisc = makeDiscMesh(2.05, 0x1fc8eb, 0.42, true);
      poolDisc.position.y = 0.036;
      const runeRing = makeRingMesh(1.45, 2.02, 0x8ef7ff, 0.72);
      runeRing.position.y = 0.048;
      basinGrp.add(poolDisc, runeRing);
      this.group.add(basinGrp);
      this.springs.push({ x: sp.x, z: sp.z, radius: 2.35, ring: runeRing });
    }

    this._scatterGlbProps({ allowLogs: false, allowButtress: true, logColor: '#aebbc0', buttressColor: '#9fb0b6' });
    this._buildAtmosphericMist({
      groundHex: '#1b3d4a',
      groundDensity: 0.34,
      abyssHex: '#0b2230',
      abyssDensity: 0.58,
    });
    this._spawnMapMotes(120, 0x8ef5ff, 0.25, 3.8, 0.26, 0.055);
  }

  // ==========================================================================
  // MAP 3 — BÃI CỌC NGẦM BẠCH ĐẰNG · ĐÊM TRIỀU RÚT (~220 Cọc gỗ lim bịt đồng nghiêng 45°, Xác Chiến Thuyền Vỡ mắc cọc, Trụ Cọc Đồng Trấn Giang)
  // ==========================================================================
  _buildMap03BachDang() {
    const { maze } = this.map;
    const bz = maze.bridgeZone || {
      cx: this.map.sizeX * 0.52,
      cz: this.map.sizeZ * 0.52,
      dirX: -Math.SQRT1_2,
      dirZ: -Math.SQRT1_2,
      riverDirX: Math.SQRT1_2,
      riverDirZ: -Math.SQRT1_2,
      span: 14.4,
      width: 8.8,
    };

    this._buildDragonVeinRibbon([0.08, 0.25, 0.22], [0.24, 0.66, 0.54]);
    this._buildBossCraterPerimeter({ archColor: '#8e887a', obColor: '#989488', obEmissive: '#142a22' });

    const stakeWoodMat = new THREE.MeshStandardMaterial({ map: this._getTex('bark'), color: 0x523d29, roughness: 0.86 });
    const ironwoodMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('bark'), color: 0x4f3b28, roughness: 0.88 }),
    );
    const hullWoodMat = new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x5c422b, roughness: 0.85 });
    const bronzeCapMat = new THREE.MeshStandardMaterial({
      map: this._getTex('bronzePatina'),
      color: 0x6b8f7a,
      roughness: 0.44,
      metalness: 0.62,
    });
    const ropeMat = new THREE.MeshStandardMaterial({ map: this._getTex('thatch'), color: 0x9e8358, roughness: 0.9 });
    const flameBowlMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b });

    // 1. Mặt sông Bạch Đằng triều rút ở cao độ trũng y = -0.52m sủi bọt mượt quanh bãi bùn & chân rừng cọc lim
    const riverYaw = Math.atan2(-bz.riverDirZ, bz.riverDirX);
    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#061217') },
        uShallow: { value: new THREE.Color('#16363d') },
        uFoam: { value: new THREE.Color('#8bb8bf') },
        uSpeed: { value: 0.58 },
      },
    });
    this._makeTerrainAwareWaterPlane(bz.cx, -0.52, bz.cz, 78, 25.0, riverYaw, this.streamMat, 80, 36);

    // 2. Bãi Cọc Gỗ Lim vạt nhọn bịt đồng nghiêng 45° cắm từ lòng sông y = -0.98m nhô cao khỏi mặt triều rút
    const shaftGeo = new THREE.CylinderGeometry(0.17, 0.25, 2.65, 7);
    shaftGeo.translate(0, 1.25, 0);
    const collarGeo = new THREE.CylinderGeometry(0.195, 0.205, 0.24, 7);
    collarGeo.translate(0, 2.42, 0);
    const tipGeo = new THREE.ConeGeometry(0.175, 0.88, 7);
    tipGeo.translate(0, 2.96, 0);
    const stakeGeo = mergeGeosSafe([shaftGeo, collarGeo, tipGeo]);

    const stakeSpots = [];
    for (let i = 0; i < 110; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = side * this.rng.range(bz.width * 0.6, 30.0);
      const across = this.rng.range(-bz.span * 0.52, bz.span * 0.52);
      const sx = bz.cx + bz.riverDirX * along + bz.dirX * across;
      const sz = bz.cz + bz.riverDirZ * along + bz.dirZ * across;
      if (!this.map.isWallAt(sx, sz)) continue;
      if (stakeSpots.some((p) => Math.hypot(p.x - sx, p.z - sz) < 1.55)) continue;
      stakeSpots.push({ x: sx, z: sz, y: -0.98 });
    }
    const ts = maze.tileSize;
    for (let tz = 6; tz < maze.H - 6 && stakeSpots.length < 225; tz += 2) {
      for (let tx = 6; tx < maze.W - 6 && stakeSpots.length < 225; tx += 2) {
        const k = tz * maze.W + tx;
        if (maze.wallKind?.[k] !== WALL_KIND_ABYSS) continue;
        const wx = (tx + 0.5) * ts + this.rng.range(-0.6, 0.6);
        const wz = (tz + 0.5) * ts + this.rng.range(-0.6, 0.6);
        if (maze.bossCrater && Math.hypot(wx - maze.bossCrater.cx, wz - maze.bossCrater.cz) < maze.bossCrater.radius + 9) continue;
        if (!this.map.isWallAt(wx, wz)) continue;
        if (stakeSpots.some((p) => Math.hypot(p.x - wx, p.z - wz) < 2.2)) continue;
        stakeSpots.push({ x: wx, z: wz, y: -1.02 });
      }
    }

    if (stakeSpots.length) {
      this.stakeFieldMesh = new THREE.InstancedMesh(stakeGeo, stakeWoodMat, stakeSpots.length);
      stakeSpots.forEach((s, i) => {
        const tiltX = this.rng.range(0.36, 0.62);
        const tiltZ = this.rng.range(-0.48, -0.22);
        const yaw = this.rng.range(-0.4, 0.4);
        const sc = this.rng.range(0.88, 1.32);
        this.stakeFieldData.push({ ...s, tiltX, tiltZ, yaw, sc, phase: this.rng.range(0, Math.PI * 2) });
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(tiltX, yaw, tiltZ);
        _dummy.scale.setScalar(sc);
        _dummy.updateMatrix();
        this.stakeFieldMesh.setMatrixAt(i, _dummy.matrix);
      });
      this.group.add(splitInstances(this.stakeFieldMesh));
    }

    // 3. MỐC KỲ QUAN MAP 3: XÁC CHIẾN THUYỀN CỔ MẮC CẠN TRÊN CỌC LÀM CẦU DỐC CAO (+1.78m) QUA LẠCH TRIỀU
    const shipYaw = Math.atan2(bz.dirX, bz.dirZ);
    const shipGrp = new THREE.Group();
    shipGrp.position.set(bz.cx, 0, bz.cz);
    shipGrp.rotation.y = shipYaw;

    const hullW = Math.min(7.8, bz.width - 0.8);
    const hullL = bz.span + 2.8;
    const shipWorldY = (lx, lz) => {
      const wx = bz.cx + Math.sin(shipYaw) * lz + Math.cos(shipYaw) * lx;
      const wz = bz.cz + Math.cos(shipYaw) * lz - Math.sin(shipYaw) * lx;
      return this._groundY(wx, wz);
    };

    for (let lz = -hullL * 0.48; lz <= hullL * 0.48; lz += 0.92) {
      const taper = 1 - Math.pow(Math.abs(lz) / (hullL * 0.56), 2.4) * 0.22;
      const py = shipWorldY(0, lz);
      const pyNext = shipWorldY(0, lz + 0.5);
      const pitchX = -Math.atan2(pyNext - py, 0.5);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(hullW * taper, 0.16, 0.88), hullWoodMat);
      plank.position.set(0, py + 0.02, lz);
      plank.rotation.set(pitchX, 0, 0.025);
      shipGrp.add(plank);

      for (const side of [-1, 1]) {
        const gx = side * (hullW * taper * 0.48);
        const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.86, 0.98), hullWoodMat);
        wallSeg.position.set(gx, py + 0.34, lz);
        wallSeg.rotation.set(pitchX, 0, -side * 0.18);
        shipGrp.add(wallSeg);
      }
    }

    for (const side of [-1, 1]) {
      const gunwaleX = side * (hullW * 0.47);
      for (let r = -3; r <= 3; r++) {
        const rz = r * (hullL * 0.13);
        const py = shipWorldY(gunwaleX * 0.8, rz);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.24), ironwoodMat);
        rib.position.set(gunwaleX * 0.98, py + 0.42, rz);
        rib.rotation.z = -side * 0.22;
        shipGrp.add(rib);

        if (Math.abs(r) <= 2) {
          const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 12), ropeMat);
          shield.rotation.z = Math.PI * 0.5;
          shield.position.set(gunwaleX + side * 0.18, py + 0.56, rz + 0.42);
          shipGrp.add(shield);
          const boss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bronzeCapMat);
          boss.position.set(gunwaleX + side * 0.22, py + 0.56, rz + 0.42);
          shipGrp.add(boss);
        }
      }

      for (const sz of [-hullL * 0.34, 0.2, hullL * 0.32]) {
        const py = shipWorldY(gunwaleX * 0.8, sz);
        const giantStake = new THREE.Group();
        giantStake.position.set(gunwaleX * 0.95, -0.95, sz);
        giantStake.rotation.set(0.22, 0, -side * 0.24);
        const stakeH = Math.max(3.6, py + 2.8);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, stakeH, 9), ironwoodMat);
        trunk.position.y = stakeH * 0.5;
        const bCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.45, 9), bronzeCapMat);
        bCollar.position.y = stakeH - 0.35;
        const bTip = new THREE.Mesh(new THREE.ConeGeometry(0.29, 1.05, 9), bronzeCapMat);
        bTip.position.y = stakeH + 0.52;
        giantStake.add(trunk, bCollar, bTip);
        shipGrp.add(giantStake);

        const wx = bz.cx + Math.sin(shipYaw) * sz + Math.cos(shipYaw) * (gunwaleX * 0.92);
        const wz = bz.cz + Math.cos(shipYaw) * sz - Math.sin(shipYaw) * (gunwaleX * 0.92);
        this.solidObstacles.push({ x: wx, z: wz, r: 0.52 });
      }
    }

    // Đặt cột buồm gãy ngả hẳn ra mạn xa phía Tây Bắc (-hullW * 0.49) để đóng khung chiến thuyền hùng vĩ mà KHÔNG che boong chiến đấu!
    const mastX = -hullW * 0.49;
    const mastZ = -2.6;
    const mastBaseY = shipWorldY(mastX * 0.7, mastZ);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 4.8, 9), ironwoodMat);
    mast.position.set(mastX - 0.35, mastBaseY + 2.25, mastZ);
    mast.rotation.set(-0.14, 0, 0.34);
    shipGrp.add(mast);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 7), hullWoodMat);
    yard.position.set(mastX - 0.85, mastBaseY + 3.55, mastZ - 0.15);
    yard.rotation.set(0.18, 0.28, 1.34);
    shipGrp.add(yard);
    shipGrp.add(
      this._makeCatenaryTube(
        new THREE.Vector3(mastX - 0.75, mastBaseY + 3.65, mastZ),
        new THREE.Vector3(-hullW * 0.46, shipWorldY(-hullW * 0.3, mastZ + 3.4) + 0.85, mastZ + 3.4),
        0.34,
        0.032,
        ropeMat,
        12,
      ),
    );
    const mastWorldX = bz.cx + Math.sin(shipYaw) * mastZ + Math.cos(shipYaw) * mastX;
    const mastWorldZ = bz.cz + Math.cos(shipYaw) * mastZ - Math.sin(shipYaw) * mastX;
    this.solidObstacles.push({ x: mastWorldX, z: mastWorldZ, r: 0.45 });

    for (const [bx, bzOff] of [
      [-hullW * 0.42, -hullL * 0.38],
      [hullW * 0.42, -hullL * 0.38],
      [-hullW * 0.42, hullL * 0.38],
      [hullW * 0.42, hullL * 0.38],
    ]) {
      const py = shipWorldY(bx * 0.7, bzOff);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.85, 7), bronzeCapMat);
      stand.position.set(bx, py + 0.46, bzOff);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), flameBowlMat);
      ember.position.set(bx, py + 0.92, bzOff);
      shipGrp.add(stand, ember);
    }
    this.group.add(shipGrp);

    // Đặt 2 Đại Trụ Cọc Đồng Trấn Giang 2.5D Nano Banana sừng sững hai bên đầu cầu chiến thuyền cổ!
    for (const side of [-1, 1]) {
      const tx = bz.cx + bz.riverDirX * (side * (bz.width * 0.68)) - bz.dirX * (bz.span * 0.38);
      const tz = bz.cz + bz.riverDirZ * (side * (bz.width * 0.68)) - bz.dirZ * (bz.span * 0.38);
      this._addNanoLandmark25D('lm_m3_cot_dong', tx, tz, 4.2, 5.2, {
        y: this.map.isWallAt(tx, tz) ? -0.56 : this._groundY(tx, tz) - 0.06,
        emissive: '#103328',
        emissiveIntensity: 0.55,
      });
    }

    // 4. Sáu Trụ Cọc Đồng Trấn Giang tương tác: kết hợp khối 2.5D Nano Banana + 8 mũi cọc ngầm đâm trồi lên từ bùn!
    for (const pt of this._sampleFloorSpots(6, 2.7, 19.0, true)) {
      const gy = this._groundY(pt.x, pt.z);
      const root = new THREE.Group();
      root.position.set(pt.x, gy, pt.z);

      const capPivot = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.35, 8), ironwoodMat);
      post.position.y = 0.68;
      const bronzeHead = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.26, 0.42, 8), bronzeCapMat);
      bronzeHead.position.y = 1.36;
      capPivot.add(post, bronzeHead);
      root.add(capPivot);
      this._addNanoLandmark25D('lm_m3_cot_dong', pt.x, pt.z, 3.1, 3.85, {
        y: gy - 0.08,
        emissive: '#103328',
        emissiveIntensity: 0.52,
        shadowDisc: false,
      });

      const ring = makeRingMesh(2.05, 2.48, 0x56f0c8, 0.52);
      root.add(ring);

      const eruptSpikes = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const spk = new THREE.Group();
        spk.position.set(Math.cos(a) * 2.15, -0.95, Math.sin(a) * 2.15);
        spk.rotation.set(-Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24);
        const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 1.15, 6), ironwoodMat);
        sBody.position.y = 0.55;
        const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.52, 6), bronzeCapMat);
        sTip.position.y = 1.36;
        spk.add(sBody, sTip);
        root.add(spk);
        eruptSpikes.push(spk);
      }

      this.group.add(root);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.65 });
      this.masterStakes.push({ x: pt.x, z: pt.z, capPivot, ring, eruptSpikes, cd: 0, eruptT: 0 });
    }

    this._buildAtmosphericMist({
      groundHex: '#172a2e',
      groundDensity: 0.42,
      abyssHex: '#0b191e',
      abyssDensity: 0.64,
    });
    this._spawnMapMotes(115, 0x9be7dc, 0.25, 3.5, 0.2, 0.052);
  }

  // ==========================================================================
  // MAP 4 — HANG CON MOONG (TUYỆT ĐỐI KHÔNG xương sọ người: Trụ Thạch Nhũ Khổng Lồ nối nền-trần, Vách khắc Hươu & Chim Lạc phát sáng, Ốc suối hóa thạch, Bẫy thạch nhũ rơi)
  // ==========================================================================
  _buildMap04HangConMoong() {
    const { maze } = this.map;
    const lc = maze.landmarkCenter || { x: this.map.sizeX * 0.52, z: this.map.sizeZ * 0.52 };

    this._buildDragonVeinRibbon([0.36, 0.14, 0.03], [0.95, 0.48, 0.1]);
    this._buildBossCraterPerimeter({ archColor: '#8f7d68', obColor: '#9e8c77', obEmissive: '#3d1c08' });

    const wetLimestoneMat = new THREE.MeshStandardMaterial({
      map: this._getTex('stone'),
      color: 0x45525e,
      roughness: 0.46,
      metalness: 0.12,
      flatShading: true,
    });
    const fossilShellMat = new THREE.MeshStandardMaterial({
      map: this._getTex('stone'),
      color: 0xc2b299,
      roughness: 0.46,
      metalness: 0.1,
    });
    const glyphTex = this._getTex('conMoongGlyph');
    const glyphSlabMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: glyphTex,
        emissiveMap: glyphTex,
        color: 0x96826b,
        emissive: new THREE.Color('#ffaa3b'),
        emissiveIntensity: 1.35,
        roughness: 0.65,
      }),
    );

    // 1. KỲ QUAN TRUNG TÂM MAP 4: ĐẠI TRỤ THẠCH NHŨ NỐI NỀN - TRẦN KHỔNG LỒ trên Đài Vòng Đá Vôi (+0.92m)
    const centerBaseY = this._groundY(lc.x, lc.z);
    const pillarGrp = new THREE.Group();
    pillarGrp.position.set(lc.x, centerBaseY - 0.15, lc.z);

    const lathePts = [
      new THREE.Vector2(4.4, 0.0),
      new THREE.Vector2(3.35, 1.3),
      new THREE.Vector2(2.35, 3.1),
      new THREE.Vector2(1.88, 4.7),
      new THREE.Vector2(2.45, 6.5),
      new THREE.Vector2(3.9, 8.8),
    ];
    const mainColumn = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 10), wetLimestoneMat);
    pillarGrp.add(mainColumn);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dist = 3.85 + (i % 2) * 0.35;
      const h = 1.55 + (i % 3) * 0.55;
      const mite = new THREE.Mesh(new THREE.ConeGeometry(0.52, h, 6), wetLimestoneMat);
      mite.position.set(Math.cos(a) * dist, h * 0.48, Math.sin(a) * dist);
      pillarGrp.add(mite);
    }
    this.solidObstacles.push({ x: lc.x, z: lc.z, r: 6.15 });
    if (!this._addNanoLandmark25D(KY_QUAN_MOI.hang_con_moong, lc.x, lc.z, 12, 12, { y: centerBaseY - 0.1 })) this.group.add(pillarGrp);

    // Vũng nước đọng phản chiếu & Cụm Ốc Suối Hóa Thạch Tiền Sử Con Moong bám đúng mặt dốc thềm đá
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const wx = lc.x + Math.cos(a) * 6.85;
      const wz = lc.z + Math.sin(a) * 6.85;
      const py = this._groundY(wx, wz);
      const puddle = makeDiscMesh(1.65 + (i % 2) * 0.4, 0x264b57, 0.46, false);
      puddle.position.set(wx, py + 0.025, wz);
      this.group.add(puddle);

      for (let s = 0; s < 3; s++) {
        const sx = wx + (s - 1) * 0.58;
        const sz = wz + ((s % 2) - 0.5) * 0.45;
        const shellGrp = new THREE.Group();
        shellGrp.position.set(sx, this._groundY(sx, sz) + 0.14, sz);
        shellGrp.rotation.set(0.25, a + s * 1.1, 0.4);
        const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.085, 6, 10), fossilShellMat);
        const coil2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), fossilShellMat);
        coil2.rotation.z = -Math.PI * 0.5;
        coil2.position.x = 0.22;
        shellGrp.add(coil1, coil2);
        this.group.add(shellGrp);
      }
    }

    // 2. Quần thể ~135 Măng Đá & Thạch Nhũ Vách Hang bám cao độ 3D
    const stalGeo = new THREE.ConeGeometry(0.68, 2.8, 7);
    stalGeo.translate(0, 1.35, 0);
    const stalSpots = [];
    const ts = maze.tileSize;
    for (let tz = 5; tz < maze.H - 5 && stalSpots.length < 138; tz += 2) {
      for (let tx = 5; tx < maze.W - 5 && stalSpots.length < 138; tx += 2) {
        if (!this.map.isWallTile(tx, tz)) continue;
        if (maze.wallKind?.[tz * maze.W + tx] !== WALL_KIND_JUNGLE) continue;
        const nearOpen =
          !this.map.isWallTile(tx + 1, tz) ||
          !this.map.isWallTile(tx - 1, tz) ||
          !this.map.isWallTile(tx, tz + 1) ||
          !this.map.isWallTile(tx, tz - 1);
        if (!nearOpen || !this.rng.chance(0.46)) continue;
        const sx = (tx + 0.5) * ts + this.rng.range(-0.5, 0.5);
        const sz = (tz + 0.5) * ts + this.rng.range(-0.5, 0.5);
        stalSpots.push({
          x: sx,
          y: this._groundY(sx, sz) + 0.06,
          z: sz,
          scXZ: this.rng.range(0.75, 1.45),
          scY: this.rng.range(0.85, 1.85),
          rotY: this.rng.range(0, Math.PI * 2),
        });
      }
    }
    if (stalSpots.length) {
      const stalInst = new THREE.InstancedMesh(stalGeo, wetLimestoneMat, stalSpots.length);
      stalSpots.forEach((s, i) => {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(this.rng.range(-0.08, 0.08), s.rotY, this.rng.range(-0.08, 0.08));
        _dummy.scale.set(s.scXZ, s.scY, s.scXZ);
        _dummy.updateMatrix();
        stalInst.setMatrixAt(i, _dummy.matrix);
      });
      stalInst.computeBoundingSphere();
      this.group.add(stalInst);
    }

    // 3. Tám Vách Đá Tiền Sử Khắc Hươu Cổ & Chậu Lửa Đá Tròn 2.5D Nano Banana (lm_m4_bia_huou — TUYỆT ĐỐI 0 XƯƠNG NGƯỜI!)
    const steleSpots = this._sampleFloorSpots(7, 2.3, 18.0, true);
    const hallStele = { x: lc.x - 1.8, z: lc.z + 9.2 };
    if (this._isFloorClear(hallStele.x, hallStele.z, 1.8)) steleSpots.unshift(hallStele);
    for (const pt of steleSpots) {
      const gy = this._groundY(pt.x, pt.z);
      this._addNanoLandmark25D('lm_m4_bia_huou', pt.x, pt.z, 3.6, 3.8, {
        y: gy - 0.08,
        emissive: '#4d2808',
        emissiveIntensity: 0.72,
      });
      const glowRing = makeDiscMesh(1.45, 0xff9a36, 0.34, true);
      glowRing.position.set(pt.x + 0.35, gy + 0.04, pt.z + 0.35);
      this.group.add(glowRing);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.92 });
    }
    // Khử cảnh báo unused glyphSlabMat nếu trình đóng gói kiểm tra
    void glyphSlabMat;

    this._buildAtmosphericMist({
      groundHex: '#2b1f16',
      groundDensity: 0.3,
      abyssHex: '#1f0c05',
      abyssDensity: 0.64,
    });
    this._spawnMapMotes(125, 0xffb85c, 0.3, 4.2, 0.18, 0.052);
  }

  // ==========================================================================
  // MAP 5 — THỦY ĐỘNG HÀM RỒNG · TRÀNG AN (Vòm động Hàm Rồng nanh thạch nhũ, Thuyền Rồng cổ 25m xích đồng, Đèn hoa đăng đồng, Hoa súng tím, Vũng bùn & Khí độc)
  // ==========================================================================
  _buildMap05TrangAn() {
    const { maze } = this.map;
    const bz = maze.bridgeZone || {
      cx: this.map.sizeX * 0.52,
      cz: this.map.sizeZ * 0.52,
      dirX: -Math.SQRT1_2,
      dirZ: -Math.SQRT1_2,
      riverDirX: Math.SQRT1_2,
      riverDirZ: -Math.SQRT1_2,
      span: 16.8,
      width: 9.6,
    };

    this._buildDragonVeinRibbon([0.04, 0.22, 0.24], [0.16, 0.72, 0.64]);
    this._buildBossCraterPerimeter({ archColor: '#7a8a84', obColor: '#859690', obEmissive: '#0c2e28' });

    const karstMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x4d5d59, roughness: 0.76 }),
    );
    const boatWoodMat = new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x563d28, roughness: 0.82 });
    const bronzeMat = new THREE.MeshStandardMaterial({
      map: this._getTex('bronzePatina'),
      color: 0x7b9882,
      roughness: 0.42,
      metalness: 0.62,
    });

    // 1. Mặt đầm sông ngầm đen Tràng An sâu ở y = -0.52m dưới Thuyền Rồng Gỗ Cổ dốc nghiêng (+0.25m -> +2.08m), mép nước mượt 0 răng cưa!
    const riverYaw = Math.atan2(-bz.riverDirZ, bz.riverDirX);
    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#040d11') },
        uShallow: { value: new THREE.Color('#0d2b32') },
        uFoam: { value: new THREE.Color('#4aa3a1') },
        uSpeed: { value: 0.28 },
      },
    });
    this._makeTerrainAwareWaterPlane(bz.cx, -0.52, bz.cz, 80, 26.0, riverYaw, this.streamMat, 80, 36);

    // 2. VÒM CỬA ĐỘNG HÀM RỒNG KHỔNG LỒ (3D Nanh Thạch Nhũ + Tấm Kỳ Quan 2.5D Nano Banana lm_m5_vom_ham_rong ở thượng lưu!)
    const jawDist = 13.6;
    const jawX = bz.cx + bz.riverDirX * jawDist;
    const jawZ = bz.cz + bz.riverDirZ * jawDist;
    this._addNanoLandmark25D('lm_m5_vom_ham_rong', jawX, jawZ, 13.5, 9.8, {
      y: -0.62,
      emissive: '#0c2b26',
      emissiveIntensity: 0.52,
      shadowDisc: false,
    });
    const jawGrp = new THREE.Group();
    jawGrp.position.set(jawX, -0.65, jawZ);
    jawGrp.rotation.y = -Math.PI * 0.14;

    for (const side of [-1, 1]) {
      const eyeGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: 0x38f2c8 }),
      );
      eyeGem.position.set(side * 3.4, 6.2, 1.25);
      eyeGem.scale.set(1.6, 0.65, 0.7);
      jawGrp.add(eyeGem);
    }
    for (const lx of [-5.2, -3.5, 3.5, 5.2]) {
      const lowFang = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.65, 6), karstMat);
      lowFang.position.set(lx, 0.55, 1.1);
      lowFang.rotation.x = -0.22;
      jawGrp.add(lowFang);
    }
    this.group.add(jawGrp);

    // 3. THUYỀN RỒNG GỖ CỔ DÀI 25M XÍCH ĐỒNG LÀM CẦU NGHIÊNG (+0.25m -> +2.08m) DẪN LÊN THỀM ĐỘNG HÀM RỒNG!
    const boatYaw = Math.atan2(bz.dirX, bz.dirZ);
    const boatGrp = new THREE.Group();
    boatGrp.position.set(bz.cx, 0, bz.cz);
    boatGrp.rotation.y = boatYaw;

    const beamW = Math.min(8.2, bz.width - 1.0);
    const deckL = bz.span + 2.2;
    const boatWorldY = (lx, lz) => {
      const wx = bz.cx + Math.sin(boatYaw) * lz + Math.cos(boatYaw) * lx;
      const wz = bz.cz + Math.cos(boatYaw) * lz - Math.sin(boatYaw) * lx;
      return this._groundY(wx, wz);
    };

    for (let lz = -deckL * 0.48; lz <= deckL * 0.48; lz += 0.9) {
      const u = Math.abs(lz) / (deckL * 0.52);
      const w = beamW * (1 - Math.pow(u, 2.6) * 0.24);
      const py = boatWorldY(0, lz);
      const pyNext = boatWorldY(0, lz + 0.5);
      const pitchX = -Math.atan2(pyNext - py, 0.5);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.86), boatWoodMat);
      plank.position.set(0, py + 0.02, lz);
      plank.rotation.x = pitchX;
      boatGrp.add(plank);

      for (const side of [-1, 1]) {
        const gx = side * (w * 0.5);
        const hullSeg = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.82, 0.94), boatWoodMat);
        hullSeg.position.set(gx, py + 0.34, lz);
        hullSeg.rotation.set(pitchX, 0, -side * 0.16);
        boatGrp.add(hullSeg);
        const trimSeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.94), bronzeMat);
        trimSeg.position.set(gx + side * 0.12, py + 0.70, lz);
        trimSeg.rotation.x = pitchX;
        boatGrp.add(trimSeg);
      }
    }

    for (const side of [-1, 1]) {
      const gx = side * (beamW * 0.48);
      for (const czOff of [-deckL * 0.34, deckL * 0.34]) {
        const py = boatWorldY(gx * 0.7, czOff);
        const rockAnchor = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), karstMat);
        rockAnchor.position.set(side * (beamW * 0.94), -0.35, czOff * 1.08);
        rockAnchor.scale.set(1, 2.2, 1);
        boatGrp.add(rockAnchor);
        boatGrp.add(
          this._makeCatenaryTube(
            new THREE.Vector3(gx, py + 0.65, czOff),
            new THREE.Vector3(side * (beamW * 0.90), 1.35, czOff * 1.08),
            0.34,
            0.068,
            bronzeMat,
            12,
          ),
        );
        const wx = bz.cx + Math.sin(boatYaw) * czOff + Math.cos(boatYaw) * gx;
        const wz = bz.cz + Math.cos(boatYaw) * czOff - Math.sin(boatYaw) * gx;
        this.solidObstacles.push({ x: wx, z: wz, r: 0.42 });
      }
    }

    const prowBaseY = boatWorldY(-beamW * 0.25, deckL * 0.45);
    const prowGrp = new THREE.Group();
    prowGrp.position.set(-beamW * 0.36, prowBaseY + 0.36, deckL * 0.47);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 8), boatWoodMat);
    neck.position.set(0, 0.95, 0.55);
    neck.rotation.x = 0.42;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.25), bronzeMat);
    head.position.set(0, 1.95, 1.15);
    head.rotation.x = -0.15;
    for (const hs of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 6), bronzeMat);
      horn.position.set(hs * 0.24, 2.42, 0.72);
      horn.rotation.x = -0.75;
      prowGrp.add(horn);
    }
    prowGrp.add(neck, head);
    boatGrp.add(prowGrp);

    const tailBaseY = boatWorldY(beamW * 0.25, -deckL * 0.46);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.4, 7), boatWoodMat);
    tail.position.set(beamW * 0.36, tailBaseY + 1.25, -deckL * 0.48);
    tail.rotation.x = -0.46;
    boatGrp.add(tail);
    this.group.add(boatGrp);

    // 4. Núi đá vôi Tràng An dựng đứng dọc bờ đầm bám cao độ 3D
    const spireGeo = new THREE.ConeGeometry(1.45, 5.4, 6);
    spireGeo.translate(0, 2.5, 0);
    const spireSpots = [];
    const ts = maze.tileSize;
    for (let tz = 6; tz < maze.H - 6 && spireSpots.length < 72; tz += 3) {
      for (let tx = 6; tx < maze.W - 6 && spireSpots.length < 72; tx += 3) {
        if (!this.map.isWallTile(tx, tz) || maze.wallKind?.[tz * maze.W + tx] !== WALL_KIND_JUNGLE) continue;
        if (!this.rng.chance(0.32)) continue;
        const sx = (tx + 0.5) * ts;
        const sz = (tz + 0.5) * ts;
        spireSpots.push({
          x: sx,
          y: this._groundY(sx, sz) - 0.25,
          z: sz,
          scXZ: this.rng.range(0.85, 1.65),
          scY: this.rng.range(0.85, 1.55),
          rotY: this.rng.range(0, Math.PI * 2),
        });
      }
    }
    if (spireSpots.length) {
      const spireInst = new THREE.InstancedMesh(spireGeo, karstMat, spireSpots.length);
      spireSpots.forEach((s, i) => {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, s.rotY, 0);
        _dummy.scale.set(s.scXZ, s.scY, s.scXZ);
        _dummy.updateMatrix();
        spireInst.setMatrixAt(i, _dummy.matrix);
      });
      spireInst.computeBoundingSphere();
      this.group.add(spireInst);
    }

    // 5. Đèn Hoa Đăng Sen Đồng & Hoa Súng Tím trôi dập dềnh đúng trên mặt sông ngầm y = -0.53m
    const lanternBase = new THREE.CylinderGeometry(0.24, 0.14, 0.14, 7);
    const lanternCore = new THREE.OctahedronGeometry(0.14, 0);
    lanternCore.translate(0, 0.14, 0);
    const lanternGeo = mergeGeosSafe([lanternBase, lanternCore]);
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc66d });

    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = side * this.rng.range(bz.width * 0.62, 28.0);
      const across = this.rng.range(-bz.span * 0.44, bz.span * 0.44);
      this.lotusLanternData.push({
        x: bz.cx + bz.riverDirX * along + bz.dirX * across,
        z: bz.cz + bz.riverDirZ * along + bz.dirZ * across,
        y: -0.53,
        phase: this.rng.range(0, Math.PI * 2),
      });
    }
    this.lotusLanternMesh = new THREE.InstancedMesh(lanternGeo, lanternMat, this.lotusLanternData.length);
    this.lotusLanternMesh.frustumCulled = false;
    this.group.add(this.lotusLanternMesh);

    const padMat = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.72 });
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xd87cff });
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = side * this.rng.range(bz.width * 0.62, 24.0);
      const across = this.rng.range(-bz.span * 0.42, bz.span * 0.42);
      const lx = bz.cx + bz.riverDirX * along + bz.dirX * across;
      const lz = bz.cz + bz.riverDirZ * along + bz.dirZ * across;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.03, 12, 1, false, 0.25, Math.PI * 1.85), padMat);
      pad.position.set(lx, -0.54, lz);
      this.group.add(pad);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), petalMat);
        pet.position.set(lx + Math.cos(a) * 0.12, -0.45, lz + Math.sin(a) * 0.12);
        pet.rotation.z = -Math.cos(a) * 0.55;
        pet.rotation.x = Math.sin(a) * 0.55;
        this.group.add(pet);
      }
    }

    // 6. Vũng Bùn Lầy & Bong Bóng Khí Độc bám chuẩn cao độ đảo đá
    const hazardSpots = this._sampleFloorSpots(10, 2.4, 15.0, true);
    hazardSpots.forEach((pt, idx) => {
      const gy = this._groundY(pt.x, pt.z);
      if (idx < 5) {
        const mud = makeDiscMesh(2.45, 0x16241f, 0.72, false);
        mud.position.set(pt.x, gy + 0.028, pt.z);
        const swirl = makeRingMesh(1.4, 2.35, 0x2c6e63, 0.42);
        swirl.position.set(pt.x, gy + 0.038, pt.z);
        this.group.add(mud, swirl);
        this.mudPools.push({ x: pt.x, z: pt.z, radius: 2.45 });
      } else {
        const bMat = new THREE.MeshBasicMaterial({
          color: 0x47ffbe,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), bMat);
        bMesh.position.set(pt.x, gy + 0.22, pt.z);
        const baseRing = makeRingMesh(1.6, 2.05, 0x35e0a8, 0.36);
        baseRing.position.set(pt.x, gy + 0.038, pt.z);
        this.group.add(bMesh, baseRing);
        this.gasBubbles.push({
          x: pt.x,
          y: gy,
          z: pt.z,
          mesh: bMesh,
          t: this.rng.range(0, 3.2),
          period: this.rng.range(3.2, 4.4),
        });
      }
    });

    this._scatterGlbProps({ allowLogs: false, allowButtress: true, logColor: '#7c8f88', buttressColor: '#768a84' });
    this._buildAtmosphericMist({
      groundHex: '#122c30',
      groundDensity: 0.38,
      abyssHex: '#07181d',
      abyssDensity: 0.65,
    });
    this._spawnMapMotes(120, 0x6df7dc, 0.25, 3.8, 0.22, 0.055);
  }

  // ==========================================================================
  // MAP 6 — THIÊN HẠ ĐỆ NHẤT HÙNG QUAN · ĐÈO HẢI VÂN (Hải Vân Quan ngói âm dương + Thần công đồng xanh, Vực sóng Biển Đông & Biển mây tràn đèo, Cờ phướn gió lốc & Đá lăn)
  // ==========================================================================
  _buildMap06DeoHaiVan() {
    const { maze } = this.map;
    const fg = maze.fortressGate || {
      cx: this.map.sizeX * 0.52,
      cz: this.map.sizeZ * 0.52,
      yaw: Math.PI * 0.25,
    };

    this._buildDragonVeinRibbon([0.36, 0.16, 0.04], [0.95, 0.55, 0.14]);
    this._buildBossCraterPerimeter({ archColor: '#b5ada0', obColor: '#b0a99c', obEmissive: '#382010' });

    const fortressBrickMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('ashlarStone'), color: 0x677078, roughness: 0.8 }),
    );
    const graniteMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x626a73, roughness: 0.74 }),
    );
    const yinYangRoofMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('yinYangTile'), color: 0x8c4a38, roughness: 0.72 }),
    );
    const bronzeCannonMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0x678f78,
        roughness: 0.4,
        metalness: 0.66,
      }),
    );
    const woodMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x61442c, roughness: 0.85 }),
    );

    // 1. VỰC SÓNG BIỂN ĐÔNG BẠC ĐẦU SÂU THẲM (y = -3.4m, chênh tới 7-10m dưới sườn đèo Hải Vân +3.85m..+7.35m!) & BIỂN MÂY TRÀN ĐÈO
    this.oceanMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#052138') },
        uShallow: { value: new THREE.Color('#136182') },
        uFoam: { value: new THREE.Color('#d2f4fc') },
        uSpeed: { value: 0.62 },
      },
    });
    this._makeTerrainAwareWaterPlane(fg.cx + 24.5, -3.4, fg.cz - 24.5, 185, 62, -Math.PI * 0.25, this.oceanMat, 72, 28);

    const cloudGeo = new THREE.DodecahedronGeometry(2.7, 1);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xeef5fc,
      emissive: 0x384e63,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const ts = maze.tileSize;
    for (let tz = 6; tz < maze.H - 6 && this.seaCloudData.length < 120; tz += 2) {
      for (let tx = 6; tx < maze.W - 6 && this.seaCloudData.length < 120; tx += 2) {
        if (tx - tz < 9 || tx - tz > 28) continue;
        if (maze.wallKind?.[tz * maze.W + tx] !== WALL_KIND_ABYSS) continue;
        const wx = (tx + 0.5) * ts + this.rng.range(-1.1, 1.1);
        const wz = (tz + 0.5) * ts + this.rng.range(-1.1, 1.1);
        if (!this.map.isWallAt(wx - 2.4, wz) || !this.map.isWallAt(wx, wz + 2.4)) continue;
        const cliffBaseY = this._groundY(wx, wz);
        this.seaCloudData.push({
          x: wx,
          y: Math.min(cliffBaseY - 1.5, this.rng.range(-2.2, 0.85)),
          z: wz,
          sc: this.rng.range(0.95, 1.75),
          phase: this.rng.range(0, Math.PI * 2),
        });
      }
    }
    if (this.seaCloudData.length) {
      this.seaCloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, this.seaCloudData.length);
      this.seaCloudMesh.frustumCulled = false;
      this.group.add(this.seaCloudMesh);
    }

    // Vách Núi Trường Sơn Nứt Mạch Lửa sừng sững dọc sườn trái Đèo Hải Vân (tx - tz < -7) đúng chuẩn ảnh duyệt!
    const magmaCrackMat = new THREE.MeshBasicMaterial({ color: 0xff7b24 });
    for (let i = -3; i <= 3; i++) {
      const along = i * 16.5;
      const cx = fg.cx - 14.5 - along * Math.SQRT1_2;
      const cz = fg.cz + 14.5 - along * Math.SQRT1_2;
      if (cx < 8 || cz < 8 || cx > this.map.sizeX - 8 || cz > this.map.sizeZ - 8) continue;
      if (!this.map.isWallAt(cx, cz)) continue;
      const gy = this._groundY(cx, cz);
      const peak = new THREE.Group();
      peak.position.set(cx, gy, cz);
      const crag = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7.6, 6), graniteMat);
      crag.position.y = 3.6;
      crag.rotation.set(0.12, i * 0.8, -0.18);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.45), magmaCrackMat);
      vein.position.set(1.45, 2.5, -1.1);
      vein.rotation.z = -0.25;
      peak.add(crag, vein);
      this.group.add(peak);
    }

    // 2. KỲ QUAN MAP 6: CỬA ẢI HẢI VÂN QUAN TRÊN ĐỈNH DỐC ĐÈO (+3.85m) + VỌNG LÂU 2.5D NANO BANANA (lm_m6_hai_van_quan)
    const gateBaseY = this._groundY(fg.cx, fg.cz);
    const plaqueMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('haiVanPlaque'),
        color: 0xffffff,
        emissive: 0x291d08,
        roughness: 0.52,
      }),
    );
    const gateGrp = new THREE.Group();
    gateGrp.position.set(fg.cx, gateBaseY, fg.cz);
    gateGrp.rotation.y = Math.PI * 0.25;

    const passHalfW = 3.85;
    for (const side of [-1, 1]) {
      const wingW = side > 0 ? 5.2 : 6.4;
      const wingX = side * (passHalfW + wingW * 0.5);
      const bastion = new THREE.Mesh(new THREE.BoxGeometry(wingW, 2.75, 4.8), graniteMat);
      bastion.position.set(wingX, 1.38, 0);
      gateGrp.add(bastion);

      const upperBrick = new THREE.Mesh(new THREE.BoxGeometry(wingW - 0.3, 0.68, 4.5), fortressBrickMat);
      upperBrick.position.set(wingX, 2.95, 0);
      gateGrp.add(upperBrick);

      for (let m = -1; m <= 1; m++) {
        for (const fz of [-1.95, 1.95]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.42), fortressBrickMat);
          merlon.position.set(wingX + m * 1.35, 3.48, fz);
          gateGrp.add(merlon);
        }
      }
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(passHalfW * 2 + 1.0, 0.92, 4.4), fortressBrickMat);
    lintel.position.set(0, 2.86, 0);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.72, 0.16), plaqueMat);
    plaque.position.set(0, 2.86, 2.26);
    const plaqueBack = plaque.clone();
    plaqueBack.position.z = -2.26;
    plaqueBack.rotation.y = Math.PI;
    gateGrp.add(lintel, plaque, plaqueBack);

    const pavPosY = 3.12;
    for (const px of [-2.05, 2.05]) {
      for (const pz of [-1.3, 1.3]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.22, 8), woodMat);
        col.position.set(px, pavPosY + 0.61, pz);
        gateGrp.add(col);
      }
    }
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 0.82, 4), yinYangRoofMat);
    roof1.position.set(0, pavPosY + 1.36, 0);
    roof1.rotation.y = Math.PI * 0.25;
    roof1.scale.set(1.22, 1, 0.84);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(2.65, 0.72, 4), yinYangRoofMat);
    roof2.position.set(0, pavPosY + 1.98, 0);
    roof2.rotation.y = Math.PI * 0.25;
    roof2.scale.set(1.18, 1, 0.82);
    gateGrp.add(roof1, roof2);

    const cannonGrp = new THREE.Group();
    cannonGrp.position.set(passHalfW + 2.35, 3.12, 0.25);
    cannonGrp.rotation.y = Math.PI * 0.42;
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 1.65), woodMat);
    carriage.position.y = 0.24;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 2.45, 10), bronzeCannonMat);
    barrel.rotation.x = Math.PI * 0.46;
    barrel.position.set(0, 0.54, 0.35);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 6, 10), bronzeCannonMat);
    muzzle.position.set(0, 0.68, 1.52);
    cannonGrp.add(carriage, barrel, muzzle);
    gateGrp.add(cannonGrp);
    this.group.add(gateGrp);

    // Đồn Vọng Hải Lâu phụ 2.5D Nano Banana trấn giữ sườn trái cổng thành Hải Vân Quan
    const watchX = fg.cx - 7.8;
    const watchZ = fg.cz + 4.2;
    this._addNanoLandmark25D('lm_m6_hai_van_quan', watchX, watchZ, 7.6, 6.8, {
      y: this._groundY(watchX, watchZ) - 0.1,
      emissive: '#2e1608',
      emissiveIntensity: 0.46,
    });

    // 3. Mười Hai Lá Đại Kỳ Đỏ Thẫm In Mặt Trời Đông Sơn cắm theo cao độ mặt đèo
    const flagMat = new THREE.MeshStandardMaterial({
      map: this._getTex('warBanner'),
      color: 0xffffff,
      emissive: 0x2e0805,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const bannerPts = [
      { x: fg.cx - 1.2, z: fg.cz + 6.4 },
      { x: fg.cx + 6.4, z: fg.cz - 1.2 },
      ...this._sampleFloorSpots(10, 1.8, 14.5, true),
    ];
    for (const pt of bannerPts) {
      if (this.map.isWallAt(pt.x, pt.z)) continue;
      const poleGrp = new THREE.Group();
      poleGrp.position.set(pt.x, this._groundY(pt.x, pt.z), pt.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.85, 7), woodMat);
      pole.position.y = 1.92;
      const flagGeo = new THREE.PlaneGeometry(1.75, 1.05, 4, 2);
      flagGeo.translate(0.88, 0, 0);
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(0.06, 3.22, 0);
      poleGrp.add(pole, flag);
      this.group.add(poleGrp);
      this.banners.push({ flag, seed: this.rng.range(0, 10) });
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.35 });
    }

    // 4. Vệt Cát Bụi & Sương Gió Quét Ngang Đèo theo cao độ mặt dốc
    const streakGeo = new THREE.BoxGeometry(1.35, 0.035, 0.035);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xdce8f2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const windCount = 110;
    this.windParticles = new THREE.InstancedMesh(streakGeo, streakMat, windCount);
    this.windParticles.frustumCulled = false;
    for (let i = 0; i < windCount; i++) {
      const r = maze.rooms[i % maze.rooms.length];
      const sx = r.center[0] + this.rng.range(-16, 16);
      const sz = r.center[1] + this.rng.range(-16, 16);
      const hOff = this.rng.range(0.35, 3.2);
      this.windData.push({
        x: sx,
        y: this._groundY(sx, sz) + hOff,
        hOff,
        z: sz,
        sx,
        sz,
        vx: this.rng.range(8.5, 14.5),
      });
    }
    this.group.add(this.windParticles);

    this._buildAtmosphericMist({
      groundHex: '#2b3844',
      groundDensity: 0.28,
      abyssHex: '#182430',
      abyssDensity: 0.54,
    });
    this._spawnMapMotes(95, 0xffe0a3, 0.35, 4.0, 0.3, 0.052);
  }

  // ==========================================================================
  // MAP 7 — THUNG LŨNG MAI CHÂU (Bản nhà sàn gỗ mái lá khau cút hoang vắng ma mị, Ruộng bậc thang lúa chín nhiều tầng, Guồng nước 12 ống tre quay & Chiêng Đồng Đầu Bản)
  // ==========================================================================
  _buildMap07MaiChau() {
    const { maze } = this.map;
    const lc = maze.landmarkCenter || { x: this.map.sizeX * 0.52, z: this.map.sizeZ * 0.52 };

    this._buildDragonVeinRibbon([0.38, 0.12, 0.16], [0.92, 0.42, 0.26]);
    this._buildBossCraterPerimeter({ archColor: '#b39a82', obColor: '#b8a089', obEmissive: '#3b1510' });

    const timberMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x6b4b30, roughness: 0.84 }),
    );
    const thatchRoofMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('thatch'), color: 0x7a5f3a, roughness: 0.9 }),
    );
    const riceMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('rice'), color: 0xdfb248, roughness: 0.78 }),
    );
    const gongBronzeMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0xd9a648,
        roughness: 0.34,
        metalness: 0.74,
      }),
    );
    const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xff5a2e });

    // 1. KỲ QUAN TRUNG TÂM MAP 7: MƯƠNG SUỐI BẢN CỔ MỀM MƯỢT & GUỒNG NƯỚC 12 ỐNG TRE QUAY THẬT
    const wheelX = lc.x + 5.6;
    const wheelZ = lc.z - 5.2;
    const wheelGroundY = this._groundY(wheelX, wheelZ);
    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#0f2630') },
        uShallow: { value: new THREE.Color('#275b6b') },
        uFoam: { value: new THREE.Color('#c8e4e8') },
        uSpeed: { value: 0.75 },
      },
    });
    this._makeTerrainAwareWaterPlane(wheelX, wheelGroundY + 0.03, wheelZ, 24, 4.6, Math.PI * 0.25, this.streamMat, 48, 18, true);

    const millBase = new THREE.Group();
    millBase.position.set(wheelX, wheelGroundY, wheelZ);
    millBase.rotation.y = Math.PI * 0.25;
    for (const sz of [-0.72, 0.72]) {
      for (const sx of [-1.1, 1.1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.95, 7), timberMat);
        leg.position.set(sx * 0.55, 1.38, sz);
        leg.rotation.z = sx * 0.36;
        millBase.add(leg);
      }
    }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 8).rotateX(Math.PI * 0.5), timberMat);
    axle.position.y = 2.65;
    const bambooTrough = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.48), timberMat);
    bambooTrough.position.set(-2.4, 4.15, 0.65);
    bambooTrough.rotation.z = -0.08;
    millBase.add(axle, bambooTrough);

    const wheelPivot = new THREE.Group();
    wheelPivot.position.y = 2.65;
    const wheelR = 2.25;
    for (const rz of [-0.36, 0.36]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.075, 7, 24), timberMat);
      rim.position.z = rz;
      wheelPivot.add(rim);
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      for (const rz of [-0.36, 0.36]) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, wheelR * 2, 5), timberMat);
        spoke.position.z = rz;
        spoke.rotation.z = a;
        wheelPivot.add(spoke);
      }
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.72), thatchRoofMat);
      paddle.position.set(Math.cos(a) * wheelR, Math.sin(a) * wheelR, 0);
      paddle.rotation.z = a;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.82, 6).rotateX(Math.PI * 0.5), timberMat);
      tube.position.set(Math.cos(a + 0.12) * (wheelR - 0.12), Math.sin(a + 0.12) * (wheelR - 0.12), 0);
      wheelPivot.add(paddle, tube);
    }
    millBase.add(wheelPivot);
    this.waterWheel = wheelPivot;
    this.group.add(millBase);
    this.solidObstacles.push({ x: wheelX, z: wheelZ, r: 1.85 });

    // Đặt Kỳ Quan Nhà Sàn Mái Tranh & Chiêng Đồng 2.5D Nano Banana (lm_m7_nha_san_chieng) nổi bật ở thềm trên sân bản trung tâm!
    const heroHouseX = lc.x - 6.8;
    const heroHouseZ = lc.z - 5.8;
    this._addNanoLandmark25D('lm_m7_nha_san_chieng', heroHouseX, heroHouseZ, 8.8, 7.6, {
      y: this._groundY(heroHouseX, heroHouseZ) - 0.1,
      emissive: '#33160c',
      emissiveIntensity: 0.5,
    });
    this.solidObstacles.push({ x: heroHouseX, z: heroHouseZ, r: 2.6 });

    // 2. Năm Ngôi Nhà Sàn Gỗ 3D rải theo 3 bậc thềm cao-thấp của bản Mai Châu
    const houseSpots = [];
    const featuredVillageOffsets = [
      [-8.6, 3.2],
      [9.4, 3.6],
    ];
    for (const [ox, oz] of featuredVillageOffsets) {
      const hx = lc.x + ox;
      const hz = lc.z + oz;
      if (Math.hypot(hx - wheelX, hz - wheelZ) < 8.5) continue;
      if (!this.map.isWallAt(hx, hz)) {
        houseSpots.push({ x: hx, z: hz, rotY: Math.atan2(lc.x - hx, lc.z - hz) });
      }
    }
    const prefAngles = [Math.PI * 0.72, Math.PI * 0.18, Math.PI * 0.92, -Math.PI * 0.15, Math.PI * 0.52, -Math.PI * 0.42];
    for (const r of [maze.startRoom, ...maze.rooms]) {
      if (!r || r.kind === 'boss' || r === maze.landmarkRoom || houseSpots.length >= 6) continue;
      const [rx, rz] = r.center;
      for (let t = 0; t < prefAngles.length && houseSpots.length < 6; t++) {
        const ang = prefAngles[t];
        for (const dist of [13.5, 16.0, 18.5, 21.0]) {
          const hx = rx + Math.cos(ang) * dist;
          const hz = rz + Math.sin(ang) * dist;
          if (!this.map.isWallAt(hx, hz)) continue;
          if (Math.hypot(hx - wheelX, hz - wheelZ) < 9.5) continue;
          if (houseSpots.some((h) => Math.hypot(h.x - hx, h.z - hz) < 15.0)) continue;
          houseSpots.push({ x: hx, z: hz, rotY: Math.atan2(rx - hx, rz - hz) });
          break;
        }
      }
    }
    for (const hs of houseSpots) {
      const house = new THREE.Group();
      house.position.set(hs.x, this._groundY(hs.x, hs.z) + 0.06, hs.z);
      house.rotation.y = hs.rotY;
      this.solidObstacles.push({ x: hs.x, z: hs.z, r: 2.55 });

      for (const px of [-1.85, 0, 1.85]) {
        for (const pz of [-1.25, 1.25]) {
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.25, 7), timberMat);
          stilt.position.set(px, 0.62, pz);
          house.add(stilt);
        }
      }
      const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 3.0), timberMat);
      floorDeck.position.y = 1.25;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.28, 2.55), timberMat);
      cabin.position.y = 1.95;
      const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.58, 0.12), timberMat);
      ladder.position.set(2.35, 0.68, 0.72);
      ladder.rotation.z = -0.52;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.15, 1.48, 4), thatchRoofMat);
      roof.position.y = 3.22;
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1.36, 1, 0.94);
      for (const endX of [-2.12, 2.12]) {
        for (const hornS of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.07), timberMat);
          horn.position.set(endX, 3.92, 0);
          horn.rotation.x = hornS * 0.48;
          house.add(horn);
        }
      }
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), redLanternMat);
      lantern.position.set(1.98, 2.38, 1.38);
      const lanternHalo = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 6),
        new THREE.MeshBasicMaterial({
          color: 0xff8833,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      lanternHalo.position.copy(lantern.position);
      house.add(floorDeck, cabin, ladder, roof, lantern, lanternHalo);
      this.group.add(house);
    }

    // 3. Thềm Ruộng Bậc Thang Lúa Chín Vàng leo cao nhiều tầng ngay sát rìa đồi nhìn thẳng xuống sân bản (+Y) đúng chuẩn ảnh duyệt!
    const dryStoneBundMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x5d6156, roughness: 0.86 }),
    );
    const addRiceTerraceCluster = (wx, wz, scaleXZ = 1.0) => {
      const baseHillY = this._groundY(wx, wz) + 0.18;
      for (let tier = 0; tier < 3; tier++) {
        const rStep = (3.4 - tier * 0.82) * scaleXZ;
        const bund = new THREE.Mesh(new THREE.CylinderGeometry(rStep + 0.16, rStep + 0.28, 0.42, 12), dryStoneBundMat);
        bund.position.set(wx - tier * 0.26, baseHillY + 0.22 + tier * 0.44, wz - tier * 0.26);
        bund.scale.set(1.38, 1, 0.86);
        const paddy = new THREE.Mesh(new THREE.CylinderGeometry(rStep, rStep, 0.14, 12), riceMat);
        paddy.position.set(wx - tier * 0.26, baseHillY + 0.40 + tier * 0.44, wz - tier * 0.26);
        paddy.scale.set(1.38, 1, 0.86);
        this.group.add(bund, paddy);
      }
    };
    for (const [ox, oz] of [
      [-1.5, -13.2],
      [12.8, -10.5],
      [-13.5, -4.5],
      [-11.5, 11.2],
    ]) {
      const rx = lc.x + ox;
      const rz = lc.z + oz;
      if (this.map.isWallAt(rx, rz)) addRiceTerraceCluster(rx, rz, 1.15);
    }
    const ts = maze.tileSize;
    for (let tz = 8; tz < maze.H - 8; tz += 4) {
      for (let tx = 8; tx < maze.W - 8; tx += 4) {
        if (!this.map.isWallTile(tx, tz)) continue;
        const wx = (tx + 0.5) * ts;
        const wz = (tz + 0.5) * ts;
        let touchesFloor = false;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          if (!this.map.isWallAt(wx + Math.cos(ang) * 4.8, wz + Math.sin(ang) * 4.8)) {
            touchesFloor = true;
            break;
          }
        }
        if (!touchesFloor || !this.rng.chance(0.42)) continue;
        if (maze.bossCrater && Math.hypot(wx - maze.bossCrater.cx, wz - maze.bossCrater.cz) < maze.bossCrater.radius + 10) continue;
        addRiceTerraceCluster(wx, wz, 1.0);
      }
    }

    // 4. Năm Chiêng Đồng Đầu Bản bám cao độ từng thềm bản
    for (const pt of this._sampleFloorSpots(5, 3.0, 20.0, false)) {
      const frame = new THREE.Group();
      frame.position.set(pt.x, this._groundY(pt.x, pt.z), pt.z);
      frame.rotation.y = THREE.MathUtils.degToRad(camCfg.yaw || 45);

      for (const sx of [-1.05, 1.05]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.45, 8), timberMat);
        col.position.set(sx, 1.22, 0);
        frame.add(col);
      }
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, 0.26), timberMat);
      topBeam.position.y = 2.42;
      frame.add(topBeam);

      const gongPivot = new THREE.Group();
      gongPivot.position.set(0, 1.48, 0);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.11, 20).rotateX(Math.PI * 0.5), gongBronzeMat);
      const bossKnob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), gongBronzeMat);
      bossKnob.position.z = 0.06;
      gongPivot.add(disc, bossKnob);
      frame.add(gongPivot);

      const ring = makeRingMesh(2.05, 2.45, 0xffcc52, 0.5);
      frame.add(ring);

      this.group.add(frame);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.85 });
      this.gongs.push({ x: pt.x, z: pt.z, gongDisc: gongPivot, ring, cd: 0, shakeT: 0 });
    }
    this._buildAtmosphericMist({
      groundHex: '#3d1e2b',
      groundDensity: 0.36,
      abyssHex: '#260b14',
      abyssDensity: 0.6,
    });
    this._spawnMapMotes(115, 0xffae52, 0.28, 3.8, 0.2, 0.055);
  }

  // ==========================================================================
  // MAP 8 — CỔ ĐỊA ĐẠO ĐẤT THÉP · CỦ CHI (TUYỆT ĐỐI KHÔNG xương sọ & KHÔNG súng đạn hiện đại: Mặt cắt 3/4 có Nắp hầm lá khô & Ụ mối thông hơi trên mặt đất, Giếng ngầm & Bếp âm giấu khói, Bẫy hầm chông tre bật nắp & Ống thông khói phụt linh hỏa)
  // ==========================================================================
  _buildMap08DiaDaoCuChi() {
    const { maze } = this.map;
    const lc = maze.landmarkCenter || { x: this.map.sizeX * 0.52, z: this.map.sizeZ * 0.52 };

    this._buildDragonVeinRibbon([0.42, 0.1, 0.02], [0.98, 0.42, 0.08]);
    this._buildBossCraterPerimeter({ skipArch: true, obColor: '#9e7058', obEmissive: '#451608' });

    const lateriteMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('laterite'), color: 0x8a4529, roughness: 0.88 }),
    );
    const braceWoodMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('wood'), color: 0x5c3e26, roughness: 0.86 }),
    );
    const bambooMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('thatch'), color: 0x8c7348, roughness: 0.84 }),
    );
    const bronzeMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0x8f6b42,
        roughness: 0.45,
        metalness: 0.58,
      }),
    );
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6e1f });

    // 1. TẦNG ĐẤT RỪNG BÊN TRÊN MẶT CẮT 3/4 (y ~ 2.15m): Nắp Hầm Gỗ Ngụy Trang Lá Khô & Ụ Mối Thông Hơi Đất Đỏ (bảo đảm có ngay sát mép vách sảnh trung tâm!)
    const ts = maze.tileSize;
    const crustItems = [];
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2 + 0.2;
      for (const dist of [13.5, 15.5, 17.5]) {
        const wx = lc.x + Math.cos(ang) * dist;
        const wz = lc.z + Math.sin(ang) * dist;
        const [tx, tz] = this.map.tileAt(wx, wz);
        if (!this.map.isWallTile(tx, tz) || maze.wallKind?.[tz * maze.W + tx] !== WALL_KIND_HIGH) continue;
        if (crustItems.some((c) => Math.hypot(c.x - wx, c.z - wz) < 6.5)) break;
        const cy = this.map.wallHeightAt ? this.map.wallHeightAt(wx, wz, WALL_KIND_HIGH) : 2.15;
        crustItems.push({ x: wx, y: cy, z: wz });
        break;
      }
    }
    for (let tz = 8; tz < maze.H - 8 && crustItems.length < 40; tz += 4) {
      for (let tx = 8; tx < maze.W - 8 && crustItems.length < 40; tx += 4) {
        const k = tz * maze.W + tx;
        if (!this.map.isWallTile(tx, tz) || maze.wallKind?.[k] !== WALL_KIND_HIGH) continue;
        const nearTunnel =
          !this.map.isWallTile(tx + 2, tz) ||
          !this.map.isWallTile(tx - 2, tz) ||
          !this.map.isWallTile(tx, tz + 2) ||
          !this.map.isWallTile(tx, tz - 2);
        if (!nearTunnel || !this.rng.chance(0.36)) continue;
        const wx = (tx + 0.5) * ts;
        const wz = (tz + 0.5) * ts;
        if (crustItems.some((c) => Math.hypot(c.x - wx, c.z - wz) < 8.5)) continue;
        const cy = this.map.wallHeightAt ? this.map.wallHeightAt(wx, wz, WALL_KIND_HIGH) : 2.15;
        crustItems.push({ x: wx, y: cy, z: wz });
      }
    }

    crustItems.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        // Nắp hầm bí mật bằng gỗ đan ngụy trang lá khô hé mở lọt ánh lửa hầm ngầm
        const hatch = new THREE.Group();
        hatch.position.set(pt.x, pt.y + 0.02, pt.z);
        hatch.rotation.y = this.rng.range(0, Math.PI);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.32), braceWoodMat);
        const glowHole = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), emberMat);
        glowHole.rotation.x = -Math.PI * 0.5;
        glowHole.position.y = 0.055;
        const lid = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.09, 1.14), bambooMat);
        lid.position.set(0.14, 0.18, -0.08);
        lid.rotation.z = -0.22;
        hatch.add(frame, glowHole, lid);
        this.group.add(hatch);
      } else {
        // Ụ mối đất sét đỏ thông hơi ngụy trang (Termite-mound air vent)
        const mound = new THREE.Group();
        mound.position.set(pt.x, pt.y, pt.z);
        const coneMain = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.18, 8), lateriteMat);
        coneMain.position.y = 0.55;
        const coneSub = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 7), lateriteMat);
        coneSub.position.set(0.38, 0.36, 0.24);
        const ventGlow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), emberMat);
        ventGlow.position.set(0, 0.88, 0.16);
        mound.add(coneMain, coneSub, ventGlow);
        this.group.add(mound);
      }
    });

    // Bo viền hữu cơ mô đất mùn rừng & rễ cây cổ thụ buông dọc mép trên mặt cắt (+0.55m) xóa bỏ cảm giác vách hộp vuông!
    const forestSoilMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('bark'), color: 0x3a3222, roughness: 0.92 }),
    );
    const forestMossMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ color: 0x2f4528, roughness: 0.9 }),
    );
    let rimCount = 0;
    for (let tz = 6; tz < maze.H - 6 && rimCount < 115; tz += 2) {
      for (let tx = 6; tx < maze.W - 6 && rimCount < 115; tx += 2) {
        const k = tz * maze.W + tx;
        if (!this.map.isWallTile(tx, tz) || maze.wallKind?.[k] !== WALL_KIND_HIGH) continue;
        const openE = !this.map.isWallTile(tx + 1, tz);
        const openS = !this.map.isWallTile(tx, tz + 1);
        const openW = !this.map.isWallTile(tx - 1, tz);
        const openN = !this.map.isWallTile(tx, tz - 1);
        if (!openE && !openS && !openW && !openN) continue;
        if (!this.rng.chance(0.55)) continue;
        rimCount++;
        const wx = (tx + 0.5) * ts;
        const wz = (tz + 0.5) * ts;
        const cy = this.map.wallHeightAt ? this.map.wallHeightAt(wx, wz, WALL_KIND_HIGH) : 0.55;
        const berm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rimCount % 3 === 0 ? forestMossMat : forestSoilMat);
        berm.position.set(wx + this.rng.range(-0.4, 0.4), cy + 0.12, wz + this.rng.range(-0.4, 0.4));
        berm.scale.set(1.45, 0.36, 1.35);
        berm.rotation.y = this.rng.range(0, Math.PI);
        this.group.add(berm);
        if (openE || openS) {
          const rootHang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.25, 5), braceWoodMat);
          rootHang.position.set(wx + (openE ? 0.92 : 0), cy - 0.52, wz + (openS ? 0.92 : 0));
          rootHang.rotation.set(Math.PI + (openS ? -0.16 : 0), 0, openE ? 0.16 : 0);
          this.group.add(rootHang);
        }
      }
    }

    // 2. KỲ QUAN TRUNG TÂM ĐỊA ĐẠO SÂU (-1.55m): GIẾNG ĐÁ ONG & BẾP ÂM HOÀNG CẦM 2.5D NANO BANANA (lm_m8_gieng_bep) + 3D
    const chamberX = lc.x - 0.6;
    const chamberZ = lc.z - 0.8;
    const chamberY = this._groundY(chamberX, chamberZ);
    this._addNanoLandmark25D('lm_m8_gieng_bep', chamberX, chamberZ, 6.2, 4.8, {
      y: chamberY - 0.08,
      emissive: '#381608',
      emissiveIntensity: 0.58,
    });
    this.solidObstacles.push({ x: chamberX - 1.6, z: chamberZ - 0.4, r: 1.45 }, { x: chamberX + 1.6, z: chamberZ + 0.6, r: 1.35 });

    const firePit = makeDiscMesh(1.35, 0xff6a1a, 0.45, true);
    firePit.position.set(chamberX + 1.6, chamberY + 0.05, chamberZ + 0.6);
    this.group.add(firePit);

    // Khung xà gỗ lim chống hầm dọc lòng hào địa đạo (-2.35m, thấp gọn dưới mặt cắt vỏ rừng +0.55m!)
    const crustTopY = this.map.cutawayCrustY ?? 0.55;
    for (let i = 0; i < (maze.corridorNodes || []).length; i += 2) {
      const [cx, cz] = maze.corridorNodes[i].center;
      if (this.map.isWallAt(cx, cz)) continue;
      const gy = this._groundY(cx, cz);
      const frameH = Math.max(1.85, Math.min(2.55, crustTopY - gy - 0.14));
      const brace = new THREE.Group();
      brace.position.set(cx, gy, cz);
      brace.rotation.y = (i % 2) * (Math.PI * 0.5) + Math.PI * 0.25;
      for (const sx of [-1.85, 1.85]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, frameH, 0.22), braceWoodMat);
        col.position.set(sx, frameH * 0.5, 0);
        brace.add(col);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 0.24), braceWoodMat);
      beam.position.y = frameH - 0.04;
      brace.add(beam);
      this.group.add(brace);
    }

    // 3. Sáu Bẫy Hầm Chông Tre Bật Nắp & Năm Ống Thông Khói Phụt Linh Hỏa bám đáy hào -2.35m
    const spots = this._sampleFloorSpots(11, 2.2, 15.0, true);
    spots.forEach((pt, idx) => {
      const gy = this._groundY(pt.x, pt.z);
      if (idx < 6) {
        const trapGrp = new THREE.Group();
        trapGrp.position.set(pt.x, gy, pt.z);
        const pitDark = makeDiscMesh(1.38, 0x120905, 0.92, false);
        pitDark.position.y = 0.022;
        const ring = makeRingMesh(1.35, 1.62, 0xff7b29, 0.36);

        const flapL = new THREE.Group();
        flapL.position.set(-0.95, 0.04, 0);
        const mL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 1.85), bambooMat);
        mL.position.x = 0.475;
        flapL.add(mL);

        const flapR = new THREE.Group();
        flapR.position.set(0.95, 0.04, 0);
        const mR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 1.85), bambooMat);
        mR.position.x = -0.475;
        flapR.add(mR);

        const spikesGrp = new THREE.Group();
        spikesGrp.position.y = -0.65;
        for (let sx = -1; sx <= 1; sx++) {
          for (let sz = -1; sz <= 1; sz++) {
            const spk = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.72, 5), bambooMat);
            spk.position.set(sx * 0.46, 0.36, sz * 0.46);
            spikesGrp.add(spk);
          }
        }

        trapGrp.add(pitDark, ring, flapL, flapR, spikesGrp);
        this.group.add(trapGrp);
        this.punjiTraps.push({
          x: pt.x,
          y: gy,
          z: pt.z,
          radius: 1.48,
          flapL,
          flapR,
          spikesGrp,
          ring,
          openT: 0,
          cd: 0,
        });
      } else {
        const ductGrp = new THREE.Group();
        ductGrp.position.set(pt.x, gy, pt.z);
        const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.48, 9), lateriteMat);
        chimney.position.y = 0.74;
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 9), bronzeMat);
        collar.position.y = 1.36;
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), emberMat);
        core.position.y = 1.62;
        const ring = makeRingMesh(1.85, 2.25, 0xff6e24, 0.48);

        ductGrp.add(chimney, collar, core, ring);
        this.group.add(ductGrp);
        this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.62 });
        this.fireDucts.push({ x: pt.x, y: gy, z: pt.z, core, ring, cd: 0, chargeT: 0 });
      }
    });

    this._buildAtmosphericMist({
      groundHex: '#2e160c',
      groundDensity: 0.24,
      abyssHex: '#2b0904',
      abyssDensity: 0.62,
    });
    this._spawnMapMotes(115, 0xff8533, 0.25, 2.1, 0.22, 0.05);
  }

  // ==========================================================================
  // MAP 9 — CHÂN NÚI TẢN VIÊN · TRẬN ĐỒ SƠN TINH (TUYỆT ĐỐI TÔN KÍNH ĐỨC THÁNH TẢN: Tường Kim Quang Đông Sơn chặn sóng lũ đen & xúc tu hóa đá, Cổng Tam Quan & Bậc Thang Rồng nguyên vẹn, Cây Đại cổ thụ, Lư đồng & Chuông Đồng Hộ Thánh)
  // ==========================================================================
  _buildMap09ChanNuiTanVien() {
    const { maze } = this.map;
    const fg = maze.fortressGate || {
      cx: this.map.sizeX * 0.52,
      cz: this.map.sizeZ * 0.52,
      yaw: Math.PI * 0.25,
    };

    this._buildDragonVeinRibbon([0.38, 0.26, 0.05], [0.98, 0.76, 0.22]);
    this._buildBossCraterPerimeter({
      skipArch: true,
      obColor: '#c9c2b2',
      obEmissive: '#3d2c10',
    });

    const templeStoneMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x8e9694, roughness: 0.68 }),
    );
    const sacredRoofMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('yinYangTile'), color: 0x944835, roughness: 0.68 }),
    );
    const goldBronzeMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0xe6b856,
        emissive: 0x2b1c04,
        roughness: 0.3,
        metalness: 0.78,
      }),
    );
    const petrifiedLeviathanMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x35424d, roughness: 0.62 }),
    );
    const runeRockMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('runePillar'),
        color: 0x7c7468,
        emissive: 0x3b2608,
        roughness: 0.65,
      }),
    );

    // 1. TRẬN ĐỒ SƠN TINH DỜI NÚI CHẶN LŨ (Biển lũ đen cuộn sóng bọt trắng dưới sâu y = -1.65m bị Tường Phù Văn Kim Quang cao 7.6m chặn đứng!)
    this.oceanMat = new THREE.ShaderMaterial({
      vertexShader: WATER_DEPTH_VERT,
      fragmentShader: STREAM_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#07101f') },
        uShallow: { value: new THREE.Color('#19385c') },
        uFoam: { value: new THREE.Color('#b8dcff') },
        uSpeed: { value: 1.25 },
      },
    });
    this._makeTerrainAwareWaterPlane(fg.cx + 22.5, -1.65, fg.cz - 22.5, 190, 62, -Math.PI * 0.25, this.oceanMat, 72, 28);

    this.barrierMat = new THREE.ShaderMaterial({
      vertexShader: STREAM_VERT,
      fragmentShader: BARRIER_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
    });
    const barrierWall = new THREE.Mesh(new THREE.PlaneGeometry(124, 8.2), this.barrierMat);
    barrierWall.rotation.y = -Math.PI * 0.25;
    barrierWall.position.set(fg.cx + 9.2, 2.25, fg.cz - 9.2);
    barrierWall.renderOrder = 4;
    this.group.add(barrierWall);

    for (let i = -2; i <= 2; i++) {
      const along = i * 12.5;
      const cx = fg.cx + 16.8 + along * Math.SQRT1_2;
      const cz = fg.cz - 16.8 + along * Math.SQRT1_2;
      const clash = new THREE.Group();
      clash.position.set(cx, -1.25, cz);
      clash.rotation.y = i * 0.6;
      clash.scale.setScalar(1.18);

      for (let s = 0; s < 6; s++) {
        const u = s / 5;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95 * (1 - u * 0.68), 1.15 * (1 - u * 0.55), 1.55, 8),
          petrifiedLeviathanMat,
        );
        seg.position.set(Math.sin(u * 2.4) * 1.6, 0.7 + s * 1.05, -Math.cos(u * 1.8) * 1.2);
        seg.rotation.set(0.32 * u, 0, -0.45 * u);
        clash.add(seg);
      }
      const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35, 0), templeStoneMat);
      crag.position.set(0.2, 1.15, 0.1);
      crag.scale.set(1.3, 0.92, 1.15);
      clash.add(crag);
      this.group.add(clash);
    }

    void runeRockMat;
    const tamQuanY = this._groundY(fg.cx, fg.cz);
    const tamQuan = new THREE.Group();
    tamQuan.position.set(fg.cx, tamQuanY, fg.cz);
    tamQuan.rotation.y = Math.PI * 0.25;

    const pillarXs = [-7.6, -3.8, 3.8, 7.6];
    for (const px of pillarXs) {
      const isInner = Math.abs(px) < 5;
      const h = isInner ? 4.15 : 3.25;
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 1.1), templeStoneMat);
      pBase.position.set(px, 0.29, 0);
      const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, h, 0.82), templeStoneMat);
      pBody.position.set(px, h * 0.5 + 0.35, 0);
      const lotusTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), goldBronzeMat);
      lotusTop.position.set(px, h + 0.55, 0);
      tamQuan.add(pBase, pBody, lotusTop);

      const wx = fg.cx + Math.cos(Math.PI * 0.25) * px;
      const wz = fg.cz - Math.sin(Math.PI * 0.25) * px;
      if (!this.map.isWallAt(wx, wz)) this.solidObstacles.push({ x: wx, z: wz, r: 0.68 });
    }
    const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.56, 1.05), templeStoneMat);
    mainBeam.position.set(0, 3.45, 0);
    const mainRoof1 = new THREE.Mesh(new THREE.ConeGeometry(5.8, 1.05, 4), sacredRoofMat);
    mainRoof1.position.set(0, 4.18, 0);
    mainRoof1.rotation.y = Math.PI * 0.25;
    mainRoof1.scale.set(1.2, 1, 0.42);
    const mainRoof2 = new THREE.Mesh(new THREE.ConeGeometry(4.1, 0.92, 4), sacredRoofMat);
    mainRoof2.position.set(0, 4.98, 0);
    mainRoof2.rotation.y = Math.PI * 0.25;
    mainRoof2.scale.set(1.18, 1, 0.4);
    tamQuan.add(mainBeam, mainRoof1, mainRoof2);

    for (const side of [-1, 1]) {
      const sx = side * 5.7;
      const sBeam = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.48, 0.92), templeStoneMat);
      sBeam.position.set(sx, 2.75, 0);
      const sRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 0.88, 4), sacredRoofMat);
      sRoof.position.set(sx, 3.42, 0);
      sRoof.rotation.y = Math.PI * 0.25;
      sRoof.scale.set(1.16, 1, 0.42);
      tamQuan.add(sBeam, sRoof);
    }

    // Bậc Đá Xanh & Đôi Thành Rồng Đá Chạm Nổi uốn dọc theo đúng độ dốc leo lên sân Tam Quan (+0.0m -> +2.55m)!
    const tqYaw = Math.PI * 0.25;
    const stairWorldY = (lx, lz) => {
      const wx = fg.cx + Math.sin(tqYaw) * lz + Math.cos(tqYaw) * lx;
      const wz = fg.cz + Math.cos(tqYaw) * lz - Math.sin(tqYaw) * lx;
      return this._groundY(wx, wz) - tamQuanY;
    };
    for (let sz = 3.2; sz <= 18.4; sz += 1.05) {
      const sy = stairWorldY(0, sz);
      const stepSlab = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 1.02), templeStoneMat);
      stepSlab.position.set(0, sy + 0.02, sz);
      tamQuan.add(stepSlab);
      for (const side of [-1, 1]) {
        const railSeg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.88, 1.12), templeStoneMat);
        railSeg.position.set(side * 4.18, sy + 0.44, sz);
        tamQuan.add(railSeg);
      }
    }
    for (const side of [-1, 1]) {
      const footY = stairWorldY(side * 4.18, 18.4);
      const dragonCrest = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.45, 6), templeStoneMat);
      dragonCrest.position.set(side * 4.18, footY + 1.08, 18.6);
      dragonCrest.rotation.x = 0.38;
      tamQuan.add(dragonCrest);
    }

    for (const side of [-1, 1]) {
      const censer = new THREE.Group();
      censer.position.set(side * 4.4, 0, -3.4);
      const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.78, 12), goldBronzeMat);
      belly.position.y = 0.72;
      const lid = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.48, 12), goldBronzeMat);
      lid.position.y = 1.32;
      censer.add(belly, lid);
      for (let l = 0; l < 3; l++) {
        const a = (l / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.48, 6), goldBronzeMat);
        leg.position.set(Math.cos(a) * 0.36, 0.24, Math.sin(a) * 0.36);
        censer.add(leg);
      }
      tamQuan.add(censer);
    }
    this.group.add(tamQuan);

    // Đặt Tấm Kỳ Quan Quần Thể Điện Thờ & Lầu Chuông Đá Xanh 2.5D Nano Banana (lm_m9_tam_quan_chuong) bên sườn trái Thượng Điện!
    const sideTempleX = fg.cx - 8.6;
    const sideTempleZ = fg.cz - 3.6;
    this._addNanoLandmark25D('lm_m9_tam_quan_chuong', sideTempleX, sideTempleZ, 8.6, 7.4, {
      y: this._groundY(sideTempleX, sideTempleZ) - 0.1,
      emissive: '#2e2208',
      emissiveIntensity: 0.48,
    });

    // 3. Cây Đại Cổ Thụ Hoa Trắng Nhụy Vàng thanh tao hai bên sườn đền (dùng Lambert + tán lá xanh sẫm, TUYỆT ĐỐI 0% lóa trắng Bloom & không chắn trục Bậc Thang Rồng!)
    const barkMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({ map: this._getTex('bark'), color: 0x5c5246, roughness: 0.86 }),
    );
    const canopyLeafMat = patchWallOcclusion(
      new THREE.MeshLambertMaterial({ color: 0x26422e }),
    );
    const blossomMat = patchWallOcclusion(
      new THREE.MeshLambertMaterial({ color: 0xc2b898, emissive: 0x1a1508 }),
    );
    const frangipaniSpots = this._sampleFloorSpots(4, 2.2, 24.0, true).filter(
      (p) => Math.hypot(p.x - fg.cx, p.z - fg.cz) > 12.0,
    );
    const sideFrangipani = { x: fg.cx - 8.2, z: fg.cz + 2.4 };
    if (this._isFloorClear(sideFrangipani.x, sideFrangipani.z, 1.5)) frangipaniSpots.unshift(sideFrangipani);
    for (const pt of frangipaniSpots) {
      const tree = new THREE.Group();
      tree.position.set(pt.x, this._groundY(pt.x, pt.z), pt.z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 2.15, 8), barkMat);
      trunk.position.y = 1.05;
      trunk.rotation.z = 0.1;
      tree.add(trunk);
      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * Math.PI * 2 + 0.4;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.65, 6), barkMat);
        br.position.set(Math.cos(a) * 0.65, 2.25, Math.sin(a) * 0.65);
        br.rotation.set(Math.sin(a) * 0.56, 0, -Math.cos(a) * 0.56);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), canopyLeafMat);
        foliage.position.set(Math.cos(a) * 1.18, 2.88, Math.sin(a) * 1.18);
        foliage.scale.set(1.2, 0.52, 1.2);
        const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), blossomMat);
        flower.position.set(Math.cos(a) * 1.24, 3.16, Math.sin(a) * 1.24);
        flower.scale.set(1.1, 0.55, 1.1);
        tree.add(br, foliage, flower);
      }
      this.group.add(tree);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 0.52 });
    }

    // 4. Bốn Gác Chuông Đồng Hộ Thánh bám cao độ từng thềm đá xanh
    const bellSpots = this._sampleFloorSpots(3, 2.8, 25.0, true);
    const sanctuaryBell = { x: fg.cx - 6.8, z: fg.cz + 5.8 };
    if (this._isFloorClear(sanctuaryBell.x, sanctuaryBell.z, 2.0)) bellSpots.unshift(sanctuaryBell);
    for (const pt of bellSpots) {
      const belfry = new THREE.Group();
      belfry.position.set(pt.x, this._groundY(pt.x, pt.z), pt.z);
      for (const px of [-1.15, 1.15]) {
        for (const pz of [-1.15, 1.15]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.95, 8), templeStoneMat);
          col.position.set(px, 1.48, pz);
          belfry.add(col);
        }
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 4), sacredRoofMat);
      roof.position.y = 3.45;
      roof.rotation.y = Math.PI * 0.25;

      const bell = new THREE.Group();
      bell.position.y = 2.05;
      const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.64, 1.12, 14), goldBronzeMat);
      const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 6, 14).rotateX(Math.PI * 0.5), goldBronzeMat);
      bellRim.position.y = -0.54;
      bell.add(bellBody, bellRim);

      const auraDisc = makeDiscMesh(4.2, 0xffcf56, 0.16, true);
      const auraRing = makeRingMesh(3.85, 4.28, 0xffe27a, 0.62);
      belfry.add(roof, bell, auraDisc, auraRing);

      this.group.add(belfry);
      this.solidObstacles.push({ x: pt.x, z: pt.z, r: 1.25 });
      this.sacredBells.push({ x: pt.x, z: pt.z, radius: 4.3, bell, auraRing, auraDisc });
    }

    this._buildAtmosphericMist({
      groundHex: '#2f323b',
      groundDensity: 0.28,
      abyssHex: '#101526',
      abyssDensity: 0.58,
    });
    this._spawnMapMotes(125, 0xffe082, 0.3, 4.2, 0.24, 0.055);
  }

  // ==========================================================================
  // MAP 10 — ĐỈNH ĐẦU RỒNG · ĐẠI PHONG ẤN TẢN VIÊN (Đỉnh núi là Hóa Thạch Đầu Rồng Khổng Lồ giữa Biển Mây 3D: Đôi Sừng Rồng Đá Nứt Mạch Vàng 16m, Mắt Rồng Nóng Chảy, 3 Trụ Trấn Trời nối Xích Đồng Catenary trói Đại Đinh Phong Ấn, Thiên Lôi Trận Nhãn)
  // ==========================================================================
  _buildMap10DinhTanVien() {
    const { maze } = this.map;
    const bc = maze.bossCrater || { cx: 51, cz: 49, radius: 24 };

    this._buildDragonVeinRibbon([0.48, 0.16, 0.02], [1.0, 0.64, 0.12]);
    this._buildBossCraterPerimeter({
      skipArch: true,
      obColor: '#9c96a4',
      obEmissive: '#472808',
    });

    const dragonBasaltMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('stone'),
        color: 0x3b3f4a,
        roughness: 0.68,
        metalness: 0.14,
      }),
    );
    const runeTotemMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('runePillar'),
        color: 0x5c6478,
        emissive: 0x3b2508,
        roughness: 0.48,
        metalness: 0.28,
      }),
    );
    const chainGoldMat = patchWallOcclusion(
      new THREE.MeshStandardMaterial({
        map: this._getTex('bronzePatina'),
        color: 0xf0be54,
        emissive: 0x382104,
        roughness: 0.3,
        metalness: 0.82,
      }),
    );
    const magmaVeinMat = new THREE.MeshBasicMaterial({ color: 0xffb83d });

    // 1. BIỂN MÂY GIÔNG BÃO 3D CUỒN CUỘN DƯỚI SÂU (-3.6m..-1.1m) QUANH ĐỈNH SỌ RỒNG CAO (+0.25m -> +3.75m)!
    const cloudGeo = new THREE.DodecahedronGeometry(3.4, 0);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0x384359,
      emissive: 0x101726,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      flatShading: true,
    });
    const ts = maze.tileSize;
    for (let tz = 2; tz < maze.H - 2 && this.cloudData.length < 185; tz += 4) {
      for (let tx = 2; tx < maze.W - 2 && this.cloudData.length < 185; tx += 4) {
        if (!this.map.isWallTile(tx, tz)) continue;
        if (maze.wallKind?.[tz * maze.W + tx] !== WALL_KIND_ABYSS) continue;
        const wx = (tx + 0.5) * ts + this.rng.range(-1.6, 1.6);
        const wz = (tz + 0.5) * ts + this.rng.range(-1.6, 1.6);
        if (!this.map.isWallAt(wx + 3.2, wz) || !this.map.isWallAt(wx - 3.2, wz) || !this.map.isWallAt(wx, wz + 3.2) || !this.map.isWallAt(wx, wz - 3.2)) {
          continue;
        }
        const rimY = this._groundY(wx, wz);
        this.cloudData.push({
          x: wx,
          y: rimY - this.rng.range(2.2, 4.2),
          z: wz,
          sc: this.rng.range(0.95, 2.05),
          phase: this.rng.range(0, Math.PI * 2),
        });
      }
    }
    if (this.cloudData.length) {
      this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, this.cloudData.length);
      this.cloudMesh.frustumCulled = false;
      this.group.add(this.cloudMesh);
    }

    // 2. KỲ QUAN ĐỈNH ĐẦU RỒNG HÓA THẠCH (+3.75m): ĐÔI SỪNG RỒNG ĐÁ 16M NỨT MẠCH VÀNG + KỲ QUAN 2.5D NANO BANANA (lm_m10_sung_rong_tru)!
    const summitY = this._groundY(bc.cx, bc.cz);
    const hornSpecs = [
      { bx: bc.cx - bc.radius - 2.2, bz: bc.cz + 3.0, side: -1 },
      { bx: bc.cx + 3.0, bz: bc.cz - bc.radius - 2.2, side: 1 },
    ];
    for (const hs of hornSpecs) {
      const hornGrp = new THREE.Group();
      hornGrp.position.set(hs.bx, summitY - 1.2, hs.bz);
      for (let s = 0; s < 9; s++) {
        const u = s / 8;
        const rBot = 3.4 * (1 - u * 0.76);
        const rTop = 3.4 * (1 - (u + 0.12) * 0.76);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.28, rTop), rBot, 2.25, 8), dragonBasaltMat);
        const sweepNW = -u * u * 7.5;
        const flareOut = Math.sin(u * Math.PI * 0.85) * 3.2 * hs.side;
        seg.position.set(sweepNW + flareOut * 0.7, s * 1.82 + 0.9, sweepNW - flareOut * 0.7);
        seg.rotation.set(-0.28 * u, u * 0.4, 0.28 * u * hs.side);
        hornGrp.add(seg);

        if (s > 0 && s < 8) {
          const seam = new THREE.Mesh(
            new THREE.TorusGeometry(Math.max(0.35, rTop * 1.01), 0.075, 5, 10).rotateX(Math.PI * 0.5),
            magmaVeinMat,
          );
          seam.position.copy(seg.position);
          hornGrp.add(seam);
        }
      }
      this.group.add(hornGrp);
    }
    if (maze.landmarkCenter) {
      for (const [ox, oz] of [
        [-8.5, 4.2],
        [4.2, -8.5],
      ]) {
        const lx = maze.landmarkCenter.x + ox;
        const lz = maze.landmarkCenter.z + oz;
        this._addNanoLandmark25D('lm_m10_sung_rong_tru', lx, lz, 6.6, 6.8, {
          y: this._groundY(lx, lz) - 0.15,
          emissive: '#3d1e06',
          emissiveIntensity: 0.62,
        });
      }
    }

    // 3. MẮT RỒNG HÓA THẠCH NÓNG CHẢY HÉ MỞ DƯỚI VÁCH VỰC TRÁI SỌ RỒNG
    this.dragonEyeMat = new THREE.ShaderMaterial({
      vertexShader: STREAM_VERT,
      fragmentShader: DRAGON_EYE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAwake: { value: 0 },
      },
    });
    const eyeX = bc.cx - 10.8;
    const eyeZ = bc.cz + bc.radius + 5.5;
    const eyeBaseY = this._groundY(eyeX, eyeZ) - 0.65;
    const browRidge = new THREE.Group();
    browRidge.position.set(eyeX, eyeBaseY, eyeZ);
    for (let k = -2; k <= 2; k++) {
      const browRock = new THREE.Mesh(new THREE.ConeGeometry(1.15 - Math.abs(k) * 0.12, 2.15, 5), dragonBasaltMat);
      browRock.position.set(k * 1.25 - 0.6, 0.65, -k * 0.9 - 0.6);
      browRock.rotation.set(0.32, k * 0.5, -k * 0.22);
      browRidge.add(browRock);
    }
    const eyePlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.6), this.dragonEyeMat);
    eyePlane.rotation.order = 'YXZ';
    eyePlane.rotation.y = Math.PI * 0.25;
    eyePlane.rotation.x = -Math.PI * 0.36;
    eyePlane.position.set(0.4, 0.38, 0.4);
    eyePlane.renderOrder = 4;
    browRidge.add(eyePlane);
    this.group.add(browRidge);

    // 4. BA ĐẠI TRỤ PHÙ VĂN ĐÔNG SƠN CAO 6.8M & BA SỢI XÍCH ĐỒNG TRÓI ĐẠI ĐINH PHONG ẤN TRÊN ĐỈNH SỌ RỒNG (+3.75m)!
    const anchorTop = new THREE.Vector3(bc.cx, summitY + 3.92, bc.cz);
    const pillarAngles = [-Math.PI * 0.82, -Math.PI * 0.18, Math.PI * 0.22];
    for (const ang of pillarAngles) {
      const px = bc.cx + Math.cos(ang) * (bc.radius - 3.2);
      const pz = bc.cz + Math.sin(ang) * (bc.radius - 3.2);
      const py = this._groundY(px, pz);
      const totem = new THREE.Group();
      totem.position.set(px, py, pz);
      totem.lookAt(bc.cx, py, bc.cz);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 0.85, 6), dragonBasaltMat);
      plinth.position.y = 0.42;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 5.8, 6), runeTotemMat);
      shaft.position.y = 3.55;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.14, 7, 14).rotateX(Math.PI * 0.5), chainGoldMat);
      collar.position.y = 5.55;
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), chainGoldMat);
      crown.position.y = 6.85;
      totem.add(plinth, shaft, collar, crown);
      this.group.add(totem);
      this.solidObstacles.push({ x: px, z: pz, r: 1.38 });

      const pStart = new THREE.Vector3(px, py + 5.55, pz);
      const links = 15;
      for (let k = 0; k < links; k++) {
        const u0 = k / links;
        const u1 = (k + 1) / links;
        const um = (u0 + u1) * 0.5;
        _tmpV.lerpVectors(pStart, anchorTop, u0);
        _tmpV.y -= Math.sin(u0 * Math.PI) * 1.15;
        _tmpV2.lerpVectors(pStart, anchorTop, u1);
        _tmpV2.y -= Math.sin(u1 * Math.PI) * 1.15;

        const mid = new THREE.Vector3().lerpVectors(pStart, anchorTop, um);
        mid.y -= Math.sin(um * Math.PI) * 1.15;
        const dir = new THREE.Vector3().subVectors(_tmpV2, _tmpV).normalize();

        const link = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 6, 12), chainGoldMat);
        link.scale.set(0.68, 1.32, 1);
        link.position.copy(mid);
        link.quaternion.setFromUnitVectors(_upAxis, dir);
        if (k % 2 === 1) link.rotateY(Math.PI * 0.5);
        this.group.add(link);
      }
    }

    // 5. Tám Mắt Trận Thiên Lôi Trận Nhãn bám chuẩn mặt đá sọ rồng
    const thunderPts = [
      ...this._sampleFloorSpots(5, 2.5, 19.0, false),
      { x: bc.cx - 8.5, z: bc.cz + 7.5 },
      { x: bc.cx + 8.5, z: bc.cz - 6.5 },
    ];
    if (maze.landmarkCenter && this._isFloorClear(maze.landmarkCenter.x, maze.landmarkCenter.z, 2.0)) {
      thunderPts.unshift({ x: maze.landmarkCenter.x, z: maze.landmarkCenter.z });
    }
    for (const pt of thunderPts) {
      if (this.map.isWallAt(pt.x, pt.z)) continue;
      const eye = makeRingMesh(1.95, 2.38, 0x6ef0ff, 0.52);
      eye.position.set(pt.x, this._groundY(pt.x, pt.z) + 0.042, pt.z);
      this.group.add(eye);
      this.thunderNodes.push({ x: pt.x, z: pt.z, ring: eye, warnT: 0 });
    }

    this._buildAtmosphericMist({
      groundHex: '#2c3047',
      groundDensity: 0.25,
      abyssHex: '#2e1608',
      abyssDensity: 0.56,
    });
    this._spawnMapMotes(130, 0x82f3ff, 0.35, 4.8, 0.46, 0.062);
  }

  // ==========================================================================
  // CƠ CHẾ TƯƠNG TÁC ĐÒN ĐÁNH CỦA NGƯỜI CHƠI LÊN CỔ VẬT CHIẾN TRƯỜNG
  // ==========================================================================
  onPlayerAttack(playerPos, dir, reach) {
    const g = this.gameRef;
    if (!g) return;
    onHoi2PlayerAttack(this, playerPos, reach);
    onHoi3PlayerAttack(this, playerPos, reach);

    // Map 3: Đánh vào Trụ Cọc Đồng Trấn Giang -> 8 Mũi cọc ngầm quanh trụ đâm vọt lên khỏi bùn xiên choáng quái!
    for (const ms of this.masterStakes) {
      if (ms.cd > 0) continue;
      if (Math.hypot(ms.x - playerPos.x, ms.z - playerPos.z) <= reach + 1.35) {
        ms.cd = 4.5;
        ms.eruptT = 1.15;
        const my = this._groundY(ms.x, ms.z);
        const origin = new THREE.Vector3(ms.x, my + 0.2, ms.z);
        g.vfx.play('len_tang', { element: 'moc', origin, radius: 2.6, live: false });
        g.elementalWake?.flashFloorPool(ms.x, ms.z, 'moc', 6.0, 0.82, 0.68, my);
        g.ui?.toast('Trụ Cọc Đồng Trấn Giang — Cọc ngầm Bạch Đằng trồi lên xiên choáng thủy quái!');
        for (const m of g.monsters) {
          if (m.dead) continue;
          if (Math.hypot(m.pos.x - ms.x, m.pos.z - ms.z) <= 5.8) {
            _tmpV.set(m.pos.x - ms.x, 0, m.pos.z - ms.z).normalize();
            m.takeHit(Math.max(12, g.player.atk * 1.22), true, 'moc', _tmpV);
            if (!m.boss) m.ccT = Math.max(m.ccT || 0, 2.0);
          }
        }
      }
    }

    // Map 7: Chiêng Đồng Đầu Bản ngân vang sóng âm Kim chấn choáng yêu tà 2.6s!
    for (const cg of this.gongs) {
      if (cg.cd > 0) continue;
      if (Math.hypot(cg.x - playerPos.x, cg.z - playerPos.z) <= reach + 1.4) {
        cg.cd = 4.8;
        cg.shakeT = 0.85;
        const cy = this._groundY(cg.x, cg.z);
        const origin = new THREE.Vector3(cg.x, cy + 0.2, cg.z);
        g.vfx.play('len_tang', { element: 'kim', origin, radius: 2.8, live: false });
        g.elementalWake?.flashFloorPool(cg.x, cg.z, 'kim', 6.8, 0.85, 0.72, cy);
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

    // Map 8: Ống Thông Khói Phụt Linh Hỏa Địa Đạo Củ Chi!
    for (const fd of this.fireDucts) {
      if (fd.cd > 0) continue;
      if (Math.hypot(fd.x - playerPos.x, fd.z - playerPos.z) <= reach + 1.35) {
        fd.cd = 3.6;
        fd.chargeT = 0.85;
        const fy = typeof fd.y === 'number' ? fd.y : this._groundY(fd.x, fd.z);
        const pOrigin = new THREE.Vector3(fd.x, fy + 1.55, fd.z);
        g.elementalWake?.flashFloorPool(fd.x, fd.z, 'hoa', 6.2, 0.82, 0.68, fy);
        g.ui?.toast('Ống Thông Khói Địa Đạo — Áp lực lò đất thép phụt Linh Hỏa thiêu đốt yêu tà!');
        let hits = 0;
        for (const m of g.monsters) {
          if (m.dead || hits >= 5) continue;
          if (Math.hypot(m.pos.x - fd.x, m.pos.z - fd.z) <= 7.6) {
            hits++;
            _tmpV.set(m.pos.x - fd.x, 0, m.pos.z - fd.z).normalize();
            m.takeHit(Math.max(14, g.player.atk * 1.28), true, 'hoa', _tmpV);
            m.status?.apply('hoa', g.player.combat);
            this._spawnArcBeam(pOrigin, new THREE.Vector3(m.pos.x, (m.pos.y || 0) + m.height * 0.55, m.pos.z), 0xff6b1f);
          }
        }
      }
    }
  }

  _spawnArcBeam(from, to, hex = 0xff6b1f) {
    const dist = from.distanceTo(to);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, dist, 6), mat);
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
    updateHoi2Biome(this, dt, game);
    updateHoi3Biome(this, dt, game);
    updateHoi45Biome(this, dt, game);

    for (const ob of this.solidObstacles) {
      const dx = p.pos.x - ob.x;
      const dz = p.pos.z - ob.z;
      const minD = ob.r + p.radius;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 1e-4) {
        p.pos.x += (dx / d) * (minD - d);
        p.pos.z += (dz / d) * (minD - d);
        p.pos.y = this._groundY(p.pos.x, p.pos.z);
      }
    }

    // --- MAP 1: Hoa Nấm Phát Quang Rừng Cúc Phương nổ phấn bào tử ---
    for (const m of this.mushrooms) {
      if (m.cd > 0) m.cd -= dt;
      m.ring.material.opacity = m.cd > 0 ? 0.14 : 0.42 + 0.14 * Math.sin(this.time * 3.2);
      if (!p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - m.x, p.pos.z - m.z) <= m.radius) {
        p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.72);
        if (m.cd <= 0) {
          m.cd = 3.4;
          const my = this._groundY(m.x, m.z);
          game.elementalWake?.flashFloorPool(m.x, m.z, 'moc', 3.4, 0.68, 0.52, my);
          this._toastOnce('Hoa nấm phát quang Cúc Phương bung phấn bào tử — Lướt Tàn Ảnh để vượt nhanh!');
        }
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

    if (this.groundMistMat) this.groundMistMat.uniforms.uTime.value = this.time;
    if (this.abyssMistMat) this.abyssMistMat.uniforms.uTime.value = this.time;
    if (this.dragonVeinMat) {
      this.dragonVeinMat.uniforms.uTime.value = this.time;
      const targetHeal = game.bossRoom?.down ? 1 : 0;
      const curHeal = this.dragonVeinMat.uniforms.uHealed.value;
      this.dragonVeinMat.uniforms.uHealed.value += (targetHeal - curHeal) * Math.min(1, dt * 1.8);
    }
    if (this.streamMat) this.streamMat.uniforms.uTime.value = this.time;
    if (this.waterfallMat) this.waterfallMat.uniforms.uTime.value = this.time;
    if (this.oceanMat) this.oceanMat.uniforms.uTime.value = this.time;
    if (this.barrierMat) this.barrierMat.uniforms.uTime.value = this.time;
    if (this.dragonEyeMat) {
      this.dragonEyeMat.uniforms.uTime.value = this.time;
      const awakeTarget = game.bossRoom?.down ? 1 : 0;
      const curAwake = this.dragonEyeMat.uniforms.uAwake.value;
      this.dragonEyeMat.uniforms.uAwake.value += (awakeTarget - curAwake) * Math.min(1, dt * 1.8);
    }

    // --- MAP 2: Nước xiết Khe Suối Đá Bạc & Mạch Linh Tuyền ---
    if (this.streamCurrentZone && !p.dead && p.dashActiveT <= 0) {
      const zc = this.streamCurrentZone;
      const relX = p.pos.x - zc.cx;
      const relZ = p.pos.z - zc.cz;
      const alongRiver = relX * zc.riverDirX + relZ * zc.riverDirZ;
      const acrossRiver = relX * zc.dirX + relZ * zc.dirZ;
      if (Math.abs(acrossRiver) <= zc.halfSpan + 2.5 && Math.abs(alongRiver) > zc.halfBridgeW + 0.6 && Math.abs(alongRiver) < 16.0) {
        // Nước thượng nguồn Đông Bắc đẩy nhẹ về hạ lưu Tây Nam khi lội sát mép nước ngoài cầu
        p.pos.x -= zc.riverDirX * 1.15 * dt;
        p.pos.z -= zc.riverDirZ * 1.15 * dt;
        this.map.resolveCircle(p.pos, p.radius);
      }
    }
    let inSpring = false;
    for (const sp of this.springs) {
      sp.ring.rotation.z = this.time * 0.85;
      if (Math.hypot(p.pos.x - sp.x, p.pos.z - sp.z) <= sp.radius && !p.dead) {
        inSpring = true;
        if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.055 * dt);
      }
    }
    if (inSpring) {
      this.healTick -= dt;
      if (this.healTick <= 0) {
        this.healTick = 1.8;
        this._toastOnce('Mạch Linh Tuyền Đá Bạc — Dòng nước mát lành hồi phục sinh lực!');
      }
    }

    // --- MAP 3: Trụ Cọc Đồng Trấn Giang & Mũi Cọc Ngầm Bạch Đằng ---
    for (const ms of this.masterStakes) {
      if (ms.cd > 0) ms.cd -= dt;
      if (ms.eruptT > 0) {
        ms.eruptT = Math.max(0, ms.eruptT - dt);
        const u = ms.eruptT / 1.15;
        const thrust = u > 0.72 ? (1 - u) / 0.28 : u / 0.72;
        ms.capPivot.position.y = Math.sin(u * 26) * 0.08 * u;
        for (const sp of ms.eruptSpikes) {
          sp.position.y = -0.95 + Math.min(1, thrust * 1.25) * 1.05;
        }
      } else {
        ms.capPivot.position.y = 0;
        for (const sp of ms.eruptSpikes) sp.position.y = -0.95;
      }
      ms.ring.material.opacity = ms.cd > 0 ? 0.14 : 0.48 + 0.16 * Math.sin(this.time * 3.8);
    }

    // --- MAP 4: Bẫy Thạch Nhũ Rung Chấn (Cụm thạch nhũ đa cạnh tự nhiên) ---
    if (this.biome === 'hang_con_moong' && !p.dead) {
      this.stalactiteTimer -= dt;
      if (this.stalactiteTimer <= 0) {
        this.stalactiteTimer = 4.3;
        const hx = p.pos.x + this.rng.range(-4.2, 4.2);
        const hz = p.pos.z + this.rng.range(-5.5, 2.5);
        if (this._isFloorClear(hx, hz, 2.0)) {
          const hy = this._groundY(hx, hz);
          const warn = makeRingMesh(0.45, 2.45, 0xff6224, 0.78);
          warn.position.set(hx, hy + 0.045, hz);
          const spikeGrp = new THREE.Group();
          const rockMat = new THREE.MeshStandardMaterial({ color: 0x877158, emissive: 0x3b1f0c, roughness: 0.65 });
          const mainCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.25, 7), rockMat);
          mainCone.rotation.x = Math.PI;
          spikeGrp.add(mainCone);
          for (let s = 0; s < 3; s++) {
            const a = (s / 3) * Math.PI * 2;
            const sub = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 5), rockMat);
            sub.rotation.x = Math.PI;
            sub.position.set(Math.cos(a) * 0.28, 0.42, Math.sin(a) * 0.28);
            spikeGrp.add(sub);
          }
          spikeGrp.position.set(hx, hy + 7.8, hz);
          this.group.add(warn, spikeGrp);
          this.stalactiteHazards.push({ x: hx, y: hy, z: hz, warn, spikeGrp, rockMat, t: 1.28 });
        }
      }
      for (let i = this.stalactiteHazards.length - 1; i >= 0; i--) {
        const h = this.stalactiteHazards[i];
        h.t -= dt;
        const fallU = Math.max(0, 1 - h.t / 1.28);
        h.warn.scale.setScalar(0.55 + fallU * 0.45);
        if (fallU > 0.7) {
          const drop = (fallU - 0.7) / 0.3;
          h.spikeGrp.position.y = h.y + 7.8 * (1 - drop * drop);
        }
        if (h.t <= 0) {
          game.elementalWake?.flashFloorPool(h.x, h.z, 'tho', 3.8, 0.75, 0.55, h.y);
          for (const m of game.monsters) {
            if (!m.dead && Math.hypot(m.pos.x - h.x, m.pos.z - h.z) <= 2.8) {
              m.takeHit(Math.max(12, p.atk * 0.95), true, 'tho');
              if (!m.boss) m.ccT = Math.max(m.ccT || 0, 2.2);
            }
          }
          if (Math.hypot(p.pos.x - h.x, p.pos.z - h.z) <= 2.35 && p.dashActiveT <= 0) {
            game.hurtPlayer(12, 0.4);
            this._toastOnce('Thạch nhũ rơi chấn động — Lướt Tàn Ảnh để né vòng cảnh báo!');
          }
          this.group.remove(h.warn, h.spikeGrp);
          h.warn.geometry.dispose();
          h.warn.material.dispose();
          h.spikeGrp.traverse((c) => c.geometry?.dispose());
          h.rockMat.dispose();
          this.stalactiteHazards.splice(i, 1);
        }
      }
    }

    // --- MAP 5: Đèn Hoa Đăng Tràng An, Vũng Bùn Lầy & Bong Bóng Khí Độc ---
    if (this.lotusLanternMesh) {
      for (let i = 0; i < this.lotusLanternData.length; i++) {
        const ld = this.lotusLanternData[i];
        _dummy.position.set(
          ld.x + Math.sin(this.time * 0.5 + ld.phase) * 0.32,
          ld.y + Math.sin(this.time * 1.8 + ld.phase) * 0.035,
          ld.z + Math.cos(this.time * 0.45 + ld.phase) * 0.28,
        );
        _dummy.rotation.set(0, this.time * 0.35 + ld.phase, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        this.lotusLanternMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.lotusLanternMesh.instanceMatrix.needsUpdate = true;
    }
    for (const mp of this.mudPools) {
      if (p.dashActiveT <= 0 && Math.hypot(p.pos.x - mp.x, p.pos.z - mp.z) <= mp.radius) {
        p.biomeMoveMul = Math.min(p.biomeMoveMul, 0.62);
      }
    }
    for (const gb of this.gasBubbles) {
      gb.t += dt;
      const u = (gb.t % gb.period) / gb.period;
      gb.mesh.scale.setScalar(0.32 + u * 1.35);
      gb.mesh.material.opacity = 0.18 + Math.sin(u * Math.PI) * 0.45;
      if (gb.t >= gb.period) {
        gb.t -= gb.period;
        game.elementalWake?.flashFloorPool(gb.x, gb.z, 'moc', 2.8, 0.55, 0.45, gb.y ?? this._groundY(gb.x, gb.z));
        if (!p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - gb.x, p.pos.z - gb.z) <= 2.15) {
          game.hurtPlayer(8, 0.25);
        }
      }
    }

    // --- MAP 6: Biển Mây Hải Vân, Gió Lốc Đỉnh Đèo & Đá Lăn Trường Sơn ---
    if (this.seaCloudMesh) {
      for (let i = 0; i < this.seaCloudData.length; i++) {
        const c = this.seaCloudData[i];
        _dummy.position.set(
          c.x + Math.sin(this.time * 0.42 + c.phase) * 1.6,
          c.y + Math.cos(this.time * 0.55 + c.phase) * 0.32,
          c.z + Math.cos(this.time * 0.38 + c.phase) * 1.4,
        );
        _dummy.scale.set(c.sc * 1.45, c.sc * 0.52, c.sc);
        _dummy.rotation.set(0, c.phase + this.time * 0.05, 0);
        _dummy.updateMatrix();
        this.seaCloudMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.seaCloudMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.windParticles) {
      const gustOn = Math.sin(this.time * 0.92) > 0.48;
      if (gustOn && !p.dead && p.dashActiveT <= 0) {
        p.pos.x += 0.72 * dt;
        p.pos.z += 0.72 * dt;
        this.map.resolveCircle(p.pos, p.radius);
      }
      for (let i = 0; i < this.windData.length; i++) {
        const w = this.windData[i];
        const step = w.vx * (gustOn ? 1.55 : 0.85) * dt;
        w.x += step * Math.SQRT1_2;
        w.z -= step * Math.SQRT1_2;
        if (w.x > w.sx + 16) {
          w.x = w.sx - 16;
          w.z = w.sz + 16;
        }
        w.y = this._groundY(w.x, w.z) + (w.hOff || 1.2);
        _dummy.position.set(w.x, w.y, w.z);
        _dummy.scale.set(gustOn ? 1.65 : 1.0, 1, 1);
        _dummy.rotation.set(0, Math.PI * 0.25, 0);
        _dummy.updateMatrix();
        this.windParticles.setMatrixAt(i, _dummy.matrix);
      }
      this.windParticles.instanceMatrix.needsUpdate = true;

      for (const b of this.banners) b.flag.rotation.y = Math.PI * 0.25 + Math.sin(this.time * 9.5 + b.seed) * 0.32;

      this.boulderTimer -= dt;
      if (this.boulderTimer <= 0 && !p.dead) {
        this.boulderTimer = 4.8;
        const bx = p.pos.x + this.rng.range(-4, 2);
        const bz = p.pos.z + this.rng.range(-4, 2);
        if (this._isFloorClear(bx, bz, 2.2)) {
          const by = this._groundY(bx, bz);
          const lane = new THREE.Mesh(
            new THREE.PlaneGeometry(10.8, 1.9),
            new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.42, depthWrite: false }),
          );
          lane.rotation.order = 'YXZ';
          lane.rotation.y = Math.PI * 0.25;
          lane.rotation.x = -Math.PI * 0.5;
          lane.position.set(bx, by + 0.06, bz);
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.88, 1),
            new THREE.MeshStandardMaterial({ map: this._getTex('stone'), color: 0x7c8594, emissive: 0x3b1206, roughness: 0.78 }),
          );
          const rx0 = bx - 3.8;
          const rz0 = bz + 3.8;
          rock.position.set(rx0, this._groundY(rx0, rz0) + 0.88, rz0);
          this.group.add(lane, rock);
          this.boulderHazards.push({ bx, bz, lane, rock, t: 0, hitDone: false });
        }
      }
      for (let i = this.boulderHazards.length - 1; i >= 0; i--) {
        const bh = this.boulderHazards[i];
        bh.t += dt;
        if (bh.t > 0.9) {
          const rollU = (bh.t - 0.9) / 0.95;
          bh.rock.position.x = bh.bx - 3.8 + rollU * 7.6;
          bh.rock.position.z = bh.bz + 3.8 - rollU * 7.6;
          bh.rock.position.y = this._groundY(bh.rock.position.x, bh.rock.position.z) + 0.88;
          bh.rock.rotation.z -= dt * 11;
          if (!bh.hitDone && p.dashActiveT <= 0 && Math.hypot(p.pos.x - bh.rock.position.x, p.pos.z - bh.rock.position.z) <= 1.35) {
            bh.hitDone = true;
            game.hurtPlayer(12, 0.42);
            this._toastOnce('Đá lăn sườn Đèo Hải Vân — Lướt qua vệt cảnh báo đỏ!');
          }
          for (const m of game.monsters) {
            if (!m.dead && Math.hypot(m.pos.x - bh.rock.position.x, m.pos.z - bh.rock.position.z) <= 1.55) {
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

    // --- MAP 7: Guồng Nước 12 Ống Tre & Chiêng Đồng Đầu Bản ---
    if (this.waterWheel) this.waterWheel.rotation.z = -this.time * 0.85;
    for (const cg of this.gongs) {
      if (cg.cd > 0) cg.cd -= dt;
      if (cg.shakeT > 0) {
        cg.shakeT = Math.max(0, cg.shakeT - dt);
        const s = 1 + Math.sin(cg.shakeT * 45) * 0.12 * cg.shakeT;
        cg.gongDisc.scale.set(s, s, 1);
      } else cg.gongDisc.scale.set(1, 1, 1);
      cg.ring.material.opacity = cg.cd > 0 ? 0.15 : 0.48 + 0.16 * Math.sin(this.time * 3.8);
    }

    // --- MAP 8: Bẫy Hầm Chông Tre Bật Nắp & Ống Thông Khói Phụt Linh Hỏa ---
    for (const pt of this.punjiTraps) {
      if (pt.cd > 0) pt.cd -= dt;
      if (pt.openT > 0) {
        pt.openT = Math.max(0, pt.openT - dt);
        const openAmt = Math.min(1, pt.openT * 4.0);
        pt.flapL.rotation.z = openAmt * 1.32;
        pt.flapR.rotation.z = -openAmt * 1.32;
        pt.spikesGrp.position.y = -0.65 + openAmt * 0.68;
      } else {
        pt.flapL.rotation.z = 0;
        pt.flapR.rotation.z = 0;
        pt.spikesGrp.position.y = -0.65;
        if (pt.cd <= 0) {
          const playerSteps = !p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - pt.x, p.pos.z - pt.z) <= pt.radius * 0.85;
          const monsterSteps = game.monsters.some(
            (m) => !m.dead && !m.boss && Math.hypot(m.pos.x - pt.x, m.pos.z - pt.z) <= pt.radius,
          );
          if (playerSteps || monsterSteps) {
            pt.cd = 4.2;
            pt.openT = 1.1;
            game.elementalWake?.flashFloorPool(pt.x, pt.z, 'moc', 3.2, 0.72, 0.52, pt.y ?? this._groundY(pt.x, pt.z));
            for (const m of game.monsters) {
              if (!m.dead && Math.hypot(m.pos.x - pt.x, m.pos.z - pt.z) <= pt.radius + 0.55) {
                m.takeHit(Math.max(14, p.atk * 1.15), true, 'moc');
                if (!m.boss) m.ccT = Math.max(m.ccT || 0, 1.8);
              }
            }
            if (playerSteps) {
              game.hurtPlayer(10, 0.35);
              this._toastOnce('Bẫy Hầm Chông Tre bật nắp — Dụ quái dẫm vào hoặc Lướt qua!');
            } else {
              this._toastOnce('Bẫy Hầm Chông Tre Củ Chi sập bẫy yêu quái!');
            }
          }
        }
      }
      pt.ring.material.opacity = pt.cd > 0 ? 0.12 : 0.34 + 0.12 * Math.sin(this.time * 3.5);
    }

    for (const fd of this.fireDucts) {
      if (fd.cd > 0) fd.cd -= dt;
      fd.core.rotation.y = this.time * (fd.chargeT > 0 ? 8 : 1.6);
      if (fd.chargeT > 0) fd.chargeT = Math.max(0, fd.chargeT - dt);
      fd.ring.material.opacity = fd.cd > 0 ? 0.15 : 0.48 + 0.16 * Math.sin(this.time * 4.2);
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

    // --- MAP 9: Chuông Đồng Hộ Thánh Đền Thượng ---
    for (const sb of this.sacredBells) {
      sb.auraRing.rotation.z = this.time * 0.65;
      sb.bell.rotation.z = Math.sin(this.time * 1.5) * 0.04;
      if (!p.dead && Math.hypot(p.pos.x - sb.x, p.pos.z - sb.z) <= sb.radius) {
        p.biomeCritBonus = 0.3;
        p.biomeAtkMul = 1.22;
        sb.auraDisc.material.opacity = 0.28 + 0.08 * Math.sin(this.time * 5);
        this._toastOnce('Hộ Thánh Kim Quang Đền Thượng — Bạo kích +30%, Công kích +22%!');
      } else {
        sb.auraDisc.material.opacity = 0.14;
      }
    }

    // --- MAP 10: Biển Mây Đỉnh Đầu Rồng & Thiên Lôi Trận Nhãn ---
    if (this.cloudMesh) {
      for (let i = 0; i < this.cloudData.length; i++) {
        const c = this.cloudData[i];
        _dummy.position.set(
          c.x + Math.sin(this.time * 0.42 + c.phase) * 1.5,
          c.y + Math.cos(this.time * 0.58 + c.phase) * 0.35,
          c.z + Math.cos(this.time * 0.36 + c.phase) * 1.2,
        );
        _dummy.scale.set(c.sc * 1.45, c.sc * 0.52, c.sc);
        _dummy.rotation.set(0, c.phase + this.time * 0.05, 0);
        _dummy.updateMatrix();
        this.cloudMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.thunderNodes.length && !p.dead) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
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
            const ty = this._groundY(tn.x, tn.z);
            const boltPos = new THREE.Vector3(tn.x, ty, tn.z);
            game.vfx.play('loi_kiep_giang', { element: 'kim', origin: boltPos, targetPoint: boltPos, radius: 2.3 });
            game.elementalWake?.flashFloorPool(tn.x, tn.z, 'kim', 4.6, 0.85, 0.6, ty);
            for (const m of game.monsters) {
              if (!m.dead && Math.hypot(m.pos.x - tn.x, m.pos.z - tn.z) <= 2.6) {
                m.takeHit(Math.max(18, p.atk * 1.2), true, 'kim');
              }
            }
            if (!p.dead && p.dashActiveT <= 0 && Math.hypot(p.pos.x - tn.x, p.pos.z - tn.z) <= 2.35) {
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
