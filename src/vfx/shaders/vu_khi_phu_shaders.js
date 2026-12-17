// src/vfx/shaders/vu_khi_phu_shaders.js
// Shader dung chung cho 9 VFX vu khi phu (Phien 23):
// - Vat lieu vu khi 3D co sang toi ro khoi, ho tro texture GLB (monPhu) hoac vertex color,
//   vien sang mau hanh, KHONG dung AdditiveBlending cho than vu khi.
// - Ho tro uDepthPull (keo nhe trong view-space ve phia camera ma giu nguyen vi tri/kich thuoc tren man hinh)
//   de vu khi can chien luon ve phia truoc than quai.
// - Cac shader phu tro cho Nhom 1 (Dau si), Nhom 2 (Xa tien), Nhom 3 (Phap su).

import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH } from '../effects/_khoi/camera_facing.js';

// Dong bo tu dong huong camera co dinh tu render.json (yaw 45 do, pitch 36 do)
export const FIXED_CAM_DIR = new THREE.Vector3(
  Math.sin(CAMERA_YAW) * Math.cos(CAMERA_PITCH),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_YAW) * Math.cos(CAMERA_PITCH)
).normalize();

// ============================================================================
// 1. SHADER THAN VU KHI 3D (NormalBlending, ro khoi sang toi + vien mau hanh)
// ============================================================================
export const WEAPON_3D_VERT = [
  'attribute vec3 aColor;',
  'uniform float uUseVertColor;',
  'uniform float uDepthPull;',
  'varying vec2 vUv;',
  'varying vec3 vWorldNormal;',
  'varying vec3 vLocalPos;',
  'varying vec3 vVertColor;',
  'void main() {',
  '  vUv = uv;',
  '  vLocalPos = position;',
  '  vVertColor = mix(vec3(1.0), aColor, uUseVertColor);',
  '  vec4 instPos = vec4(position, 1.0);',
  '  vec3 instNormal = normal;',
  '  #ifdef USE_INSTANCING',
  '    instPos = instanceMatrix * instPos;',
  '    instNormal = mat3(instanceMatrix) * instNormal;',
  '  #endif',
  '  vWorldNormal = normalize(mat3(modelMatrix) * instNormal);',
  '  vec4 mvPos = modelViewMatrix * instPos;',
  '  mvPos.xyz *= uDepthPull;',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const WEAPON_3D_FRAG = [
  'uniform sampler2D uMap;',
  'uniform float uHasMap;',
  'uniform vec3 uBaseTint;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uRimPower;',
  'uniform float uRimStrength;',
  'uniform float uFlash;',
  'uniform float uMetallic;',
  'uniform float uShieldPattern;',
  'varying vec2 vUv;',
  'varying vec3 vWorldNormal;',
  'varying vec3 vLocalPos;',
  'varying vec3 vVertColor;',
  '',
  'void main() {',
  '  vec3 N = normalize(vWorldNormal);',
  '  if (!gl_FrontFacing) N = -N;',
  '',
  '  vec3 albedo = uBaseTint * vVertColor;',
  '  if (uHasMap > 0.5) {',
  '    vec4 tex = texture2D(uMap, vUv);',
  '    albedo = tex.rgb * uBaseTint;',
  '  }',
  '',
  '  // Hoa van cham noi Dong Son cho mat khien dong khi dung hinh tu dung',
  '  float relief = 0.0;',
  '  if (uShieldPattern > 0.5 && vLocalPos.z > -0.005) {',
  '    float r = length(vLocalPos.xy) / 0.44;',
  '    float ang = atan(vLocalPos.y, vLocalPos.x);',
  '    // Vong rang cua tam giac Dong Son (r = 0.38..0.50)',
  '    float bandZig = smoothstep(0.37, 0.39, r) * (1.0 - smoothstep(0.49, 0.51, r));',
  '    float zig = abs(fract(ang * 24.0 / 6.2831853 + r * 6.0) - 0.5) * 2.0;',
  '    float zigLine = smoothstep(0.55, 0.85, zig) * bandZig;',
  '    // Vong chim Lac & cham hat cuom (r = 0.54..0.76)',
  '    float bandBird = smoothstep(0.55, 0.58, r) * (1.0 - smoothstep(0.74, 0.77, r));',
  '    float a8 = fract(ang * 8.0 / 6.2831853) - 0.5;',
  '    float birdBody = (1.0 - smoothstep(0.03, 0.08, abs(r - 0.65 - a8 * 0.08))) * (1.0 - smoothstep(0.18, 0.32, abs(a8)));',
  '    float birdWing = (1.0 - smoothstep(0.02, 0.055, abs(a8 * 1.4 - (r - 0.65) * 2.2))) * bandBird;',
  '    float beads1 = smoothstep(0.55, 0.88, 0.5 + 0.5 * cos(ang * 48.0)) * smoothstep(0.51, 0.525, r) * (1.0 - smoothstep(0.535, 0.55, r));',
  '    float beads2 = smoothstep(0.55, 0.88, 0.5 + 0.5 * cos(ang * 56.0)) * smoothstep(0.77, 0.785, r) * (1.0 - smoothstep(0.795, 0.81, r));',
  '    relief = clamp(zigLine * 0.8 + (birdBody + birdWing * 0.7) * bandBird + (beads1 + beads2) * 0.85, 0.0, 1.0);',
  '    // Pha lop ri dong xanh ngoc co kinh o vanh ngoai va ranh chim',
  '    float patinaZone = smoothstep(0.66, 0.94, r) * (0.55 + 0.45 * sin(ang * 5.0 + r * 8.0));',
  '    vec3 bronzeWarm = vec3(0.58, 0.45, 0.25);',
  '    vec3 patinaGreen = vec3(0.20, 0.44, 0.36);',
  '    albedo = mix(albedo, patinaGreen, patinaZone * 0.52 * (1.0 - relief * 0.7));',
  '    albedo = mix(albedo * 0.84, mix(albedo, bronzeWarm * 1.35, 0.65), relief);',
  '    // Nghieng phap tuyen gia lap cham khac de bat sang 3D',
  '    N = normalize(N + vec3(cos(ang), sin(ang), 0.35) * (relief - 0.25) * 0.32);',
  '  }',
  '',
  '  // Anh sang 3 diem ro khoi 3D (khong to phang)',
  '  vec3 keyDir = normalize(vec3(0.42, 0.82, 0.38));',
  '  vec3 fillDir = normalize(vec3(-0.62, 0.25, -0.45));',
  '  vec3 viewDir = normalize(vec3(0.4056, 0.8192, 0.4056));',
  '',
  '  float ndlKey = max(0.0, dot(N, keyDir));',
  '  float ndlFill = max(0.0, dot(N, fillDir));',
  '  float hemi = 0.5 + 0.5 * N.y;',
  '',
  '  vec3 halfVec = normalize(keyDir + viewDir);',
  '  float specPow = mix(18.0, 42.0, uMetallic);',
  '  float spec = pow(max(0.0, dot(N, halfVec)), specPow) * mix(0.18, 0.58, uMetallic);',
  '',
  '  vec3 lit = albedo * (0.26 + 0.22 * hemi + 0.78 * ndlKey + 0.20 * ndlFill);',
  '  lit += mix(vec3(0.95, 0.88, 0.72), uPrimary, 0.35) * spec;',
  '',
  '  // Vien sang Fresnel mau hanh de nhan dien he Ngu Hanh ma khong che chat lieu vu khi',
  '  float fresnel = pow(1.0 - clamp(dot(N, viewDir), 0.0, 1.0), uRimPower);',
  '  vec3 rimCol = mix(uSecondary, uPrimary, 0.68);',
  '  lit = mix(lit, lit + rimCol * 0.75, clamp(fresnel * uRimStrength, 0.0, 0.85));',
  '',
  '  // Loe sang khi don danh / do don (uFlash)',
  '  if (uFlash > 0.001) {',
  '    vec3 flashCol = mix(uPrimary, uGlow, 0.45);',
  '    lit = mix(lit, flashCol * 1.08, clamp(uFlash * 0.72, 0.0, 0.8));',
  '  }',
  '',
  '  gl_FragColor = vec4(lit, clamp(uOpacity, 0.0, 1.0));',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedWeapon3DBaseMat = null;

export function createWeapon3DMaterial(opts = {}) {
  if (!sharedWeapon3DBaseMat) {
    sharedWeapon3DBaseMat = new THREE.ShaderMaterial({
      vertexShader: WEAPON_3D_VERT,
      fragmentShader: WEAPON_3D_FRAG,
      uniforms: {
        uMap: { value: null },
        uHasMap: { value: 0 },
        uUseVertColor: { value: 0 },
        uDepthPull: { value: 1.0 },
        uBaseTint: { value: new THREE.Color(0xffffff) },
        uPrimary: { value: new THREE.Color(0xff7a2e) },
        uSecondary: { value: new THREE.Color(0xd6311b) },
        uGlow: { value: new THREE.Color(0xfff0c8) },
        uOpacity: { value: 1.0 },
        uRimPower: { value: 2.4 },
        uRimStrength: { value: 0.65 },
        uFlash: { value: 0.0 },
        uMetallic: { value: 0.55 },
        uShieldPattern: { value: 0.0 }
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }
  const mat = sharedWeapon3DBaseMat.clone();
  const u = mat.uniforms;
  if (opts.map) {
    u.uMap.value = opts.map;
    u.uHasMap.value = 1.0;
  }
  if (opts.useVertColor) u.uUseVertColor.value = 1.0;
  if (opts.depthPull !== undefined) u.uDepthPull.value = opts.depthPull;
  if (opts.baseTint) u.uBaseTint.value.set(opts.baseTint);
  if (opts.palette) {
    u.uPrimary.value.copy(opts.palette.primary);
    u.uSecondary.value.copy(opts.palette.secondary);
    u.uGlow.value.copy(opts.palette.glow);
  }
  if (opts.rimPower !== undefined) u.uRimPower.value = opts.rimPower;
  if (opts.rimStrength !== undefined) u.uRimStrength.value = opts.rimStrength;
  if (opts.metallic !== undefined) u.uMetallic.value = opts.metallic;
  if (opts.shieldPattern) u.uShieldPattern.value = 1.0;
  if (opts.depthWrite !== undefined) mat.depthWrite = opts.depthWrite;
  return mat;
}

// ============================================================================
// 2. SHADER LUOI DAM CHU X & VET LAO GIO (Dao gam ds_dg_skill)
// ============================================================================
export const THRUST_SPEAR_VERT = [
  'uniform float uDepthPull;',
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  mvPos.xyz *= uDepthPull;',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const THRUST_SPEAR_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float y = vUv.y;',
  '  float cx = abs(vUv.x - 0.5) * 2.0;',
  '  float widthProfile = smoothstep(0.0, 0.24, y) * (1.0 - smoothstep(0.58, 1.0, y) * 0.94);',
  '  float halfW = max(0.032, widthProfile * 0.94);',
  '  float outerShadow = 1.0 - smoothstep(halfW * 0.45, halfW, cx);',
  '  float midBlade = 1.0 - smoothstep(halfW * 0.16, halfW * 0.62, cx);',
  '  float coreLine = 1.0 - smoothstep(0.0, halfW * 0.24, cx);',
  '',
  '  float head = clamp(uProgress * 1.25, 0.0, 1.05);',
  '  float tail = clamp((uProgress - 0.34) * 1.35, 0.0, 0.95);',
  '  float lenMask = smoothstep(tail - 0.08, tail + 0.14, y) * (1.0 - smoothstep(head - 0.06, head + 0.02, y));',
  '',
  '  float alpha = outerShadow * lenMask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '',
  '  vec3 darkRim = uSecondary * 0.16;',
  '  vec3 col = mix(darkRim, uPrimary * 1.28, midBlade);',
  '  col = mix(col, uGlow * 1.32, coreLine * smoothstep(0.28, 0.96, y) * 0.92);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const DASH_GHOST_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  // Hinh bong chien binh nghieng minh lao ve truoc + dai gio',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float head = 1.0 - smoothstep(0.14, 0.24, length(p - vec2(0.12, 0.56)));',
  '  float torso = (1.0 - smoothstep(0.16, 0.34, abs(p.x - (p.y * 0.22)))) * smoothstep(-0.35, -0.05, p.y) * (1.0 - smoothstep(0.32, 0.52, p.y));',
  '  float legs = (1.0 - smoothstep(0.20, 0.44, abs(p.x + 0.12 - p.y * 0.35))) * smoothstep(-0.92, -0.65, p.y) * (1.0 - smoothstep(-0.15, 0.05, p.y));',
  '  float streak = smoothstep(-0.95, 0.35, p.x) * (1.0 - smoothstep(0.35, 0.75, p.x)) * (1.0 - smoothstep(0.05, 0.65, abs(p.y)));',
  '  float body = clamp(head + torso + legs, 0.0, 1.0);',
  '  float edge = body * (1.0 - body * 0.45);',
  '  float alpha = clamp(edge * 0.85 + streak * 0.28, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, body * 0.75 + 0.25);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// ============================================================================
// 3. SHADER GON SONG KHIEN DONG & SONG AM TU VA
// ============================================================================
export const SHIELD_RIPPLE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  '',
  'float lacBirdMask(float r, float a) {',
  '  float sector = mod(a + 3.14159265, 1.5707963) - 0.7853981;',
  '  float sweepR = 0.68 + abs(sector) * 0.14;',
  '  float wingSpan = 1.0 - smoothstep(0.28, 0.48, abs(sector));',
  '  float wingBand = (1.0 - smoothstep(0.0, 0.032, abs(r - sweepR))) * wingSpan;',
  '  float bodyAxis = 1.0 - smoothstep(0.0, 0.045, abs(sector + (r - 0.68) * 0.55));',
  '  float bodyLen = smoothstep(0.58, 0.62, r) * (1.0 - smoothstep(0.76, 0.80, r));',
  '  return clamp(wingBand + bodyAxis * bodyLen, 0.0, 1.0);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float waveR = 0.22 + uProgress * 0.74;',
  '  float ring1 = 1.0 - smoothstep(0.0, 0.068, abs(r - waveR));',
  '  float ring2 = (1.0 - smoothstep(0.0, 0.046, abs(r - max(0.1, waveR - 0.20)))) * 0.72;',
  '  float birds = lacBirdMask(r / max(0.35, waveR), ang - uProgress * 3.2) * (1.0 - uProgress * 0.65);',
  '  float star12 = pow(0.5 + 0.5 * cos(ang * 12.0), 4.0) * (1.0 - smoothstep(0.16, 0.60, r)) * (1.0 - uProgress);',
  '  float mask = clamp(ring1 + ring2 + birds * 0.85 + star12 * 0.78, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary * 0.45, uPrimary, clamp(ring1 + star12 + birds, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(ring1 * 0.65 + birds * 0.55, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const SONIC_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uRot;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0 || r < 0.64) discard;',
  '  float ang = atan(p.y, p.x) + uRot;',
  '  float mainRim = smoothstep(0.90, 0.945, r) * (1.0 - smoothstep(0.965, 1.0, r));',
  '  float subRim = smoothstep(0.78, 0.81, r) * (1.0 - smoothstep(0.825, 0.85, r)) * 0.7;',
  '  float teeth = smoothstep(0.20, 0.78, sin(ang * 28.0)) * smoothstep(0.845, 0.875, r) * (1.0 - smoothstep(0.895, 0.915, r));',
  '  float sector = mod(ang + 3.14159265, 1.5707963) - 0.7853981;',
  '  float wing = (1.0 - smoothstep(0.0, 0.025, abs(r - (0.71 + abs(sector) * 0.09)))) * (1.0 - smoothstep(0.24, 0.42, abs(sector)));',
  '  float arcMod = 0.58 + 0.42 * cos(ang * 4.0);',
  '  float mask = clamp((mainRim + subRim + teeth * 0.72 + wing * 0.85) * arcMod, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary * 0.4, uPrimary, clamp(mainRim + teeth * 0.6 + wing, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(mainRim * 0.45 + wing * 0.55, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
