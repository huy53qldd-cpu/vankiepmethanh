// src/vfx/shaders/linh_khi_shader.js
import * as THREE from 'three';

export const VIEN_LINH_KHI_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const VIEN_LINH_KHI_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uAlpha;',
  'uniform float uCharge;',
  'uniform float uBoost;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i);',
  '  float b = hash21(i + vec2(1.0, 0.0));',
  '  float c = hash21(i + vec2(0.0, 1.0));',
  '  float d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '',
  '  float bodyR = r / 0.72;',
  '  float bodyMask = 1.0 - smoothstep(0.84, 1.0, bodyR);',
  '',
  '  float z = sqrt(max(1.0 - min(bodyR * bodyR, 1.0), 0.0));',
  '  vec3 nrm = normalize(vec3(p / 0.72, z + 0.001));',
  '  float fresnel = pow(max(1.0 - z, 0.0), 1.85);',
  '',
  '  float ang = uTime * 2.8;',
  '  float ca = cos(ang);',
  '  float sa = sin(ang);',
  '  vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);',
  '  float swirl = vnoise(rp * 3.2 + vec2(uTime * 1.5, -uTime * 1.1));',
  '  float vein = smoothstep(0.35, 0.78, swirl) * (1.0 - fresnel * 0.5);',
  '',
  '  float coreMask = 1.0 - smoothstep(0.0, 0.44 + uBoost * 0.08, bodyR);',
  '  vec3 bodyCol = mix(uPrimary * (0.94 + uBoost * 0.14), uSecondary * 0.88, fresnel * 0.8);',
  '  bodyCol = mix(bodyCol, uGlow * 0.96, vein * (0.28 + uBoost * 0.12));',
  '  bodyCol = mix(bodyCol, uGlow * (1.04 + uBoost * 0.14), coreMask * (0.72 + 0.18 * uCharge));',
  '',
  '  float spec = pow(max(dot(nrm, normalize(vec3(-0.35, 0.45, 0.82))), 0.0), 6.0);',
  '  bodyCol += uGlow * spec * (0.22 + uBoost * 0.1);',
  '',
  '  float halo = (1.0 - smoothstep(0.52, 1.0, r)) * (0.36 + uBoost * 0.16);',
  '  vec3 haloCol = mix(uSecondary, uPrimary, 0.58);',
  '',
  '  vec3 col = mix(haloCol, bodyCol, bodyMask);',
  '  float alpha = max(bodyMask * 0.96, halo) * uAlpha;',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const DUOI_LINH_KHI_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const DUOI_LINH_KHI_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uAlpha;',
  'uniform float uBoost;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i);',
  '  float b = hash21(i + vec2(1.0, 0.0));',
  '  float c = hash21(i + vec2(0.0, 1.0));',
  '  float d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  '',
  'void main() {',
  '  // vUv.x: 0 o dau (om qua cau), 1 o chot duoi sao choi',
  '  float u = vUv.x;',
  '  float sway = sin(u * 10.0 - uTime * 20.0) * 0.09 * u;',
  '  float yOff = (vUv.y - 0.5) * 2.0 + sway;',
  '  float v = abs(yOff);',
  '',
  '  // Than duoi ro rang: 1/3 dau gan dac (~0.85), giua chuyen secondary, cuoi mo dan',
  '  float edge = 1.0 - smoothstep(0.45, 1.0, v);',
  '  float headSoft = smoothstep(0.0, 0.03, u);',
  '  float bodyLenFade = 1.0 - smoothstep(0.28, 1.0, u);',
  '  float tailAlphaCurve = mix(0.86 + uBoost * 0.1, 0.0, 1.0 - pow(max(bodyLenFade, 0.0), 1.15));',
  '',
  '  // 1 lan noise tao soi sang manh mau glow chay doc o giua',
  '  float n = vnoise(vec2(u * 5.5 - uTime * 9.5, vUv.y * 4.5));',
  '  float centerLine = 1.0 - smoothstep(0.0, 0.28, v);',
  '  float fib1 = 1.0 - smoothstep(0.0, 0.18, abs(yOff - 0.24 * sin(u * 6.5 - uTime * 8.5)));',
  '  float fib2 = 1.0 - smoothstep(0.0, 0.16, abs(yOff + 0.26 * cos(u * 5.5 - uTime * 7.5)));',
  '  float filaments = max(centerLine * 0.85, max(fib1, fib2) * (0.55 + 0.45 * n)) * (1.0 - smoothstep(0.25, 0.92, u));',
  '',
  '  vec3 col = mix(uPrimary, uSecondary, smoothstep(0.28, 0.72, u));',
  '  col = mix(col, uSecondary * 0.88, smoothstep(0.42, 0.95, v) * 0.55);',
  '  col = mix(col, uGlow, min(filaments * (0.55 + uBoost * 0.18), 0.78));',
  '',
  '  float alpha = edge * headSoft * tailAlphaCurve * (0.85 + 0.15 * n) * uAlpha;',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, min(alpha, 0.96));',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const MANH_LINH_KHI_VERT = [
  'varying vec3 vNormal;',
  'varying float vSeed;',
  'void main() {',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vSeed = fract(instanceMatrix[3][0] * 13.7 + instanceMatrix[3][2] * 7.3);',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const MANH_LINH_KHI_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uMode;',
  'varying vec3 vNormal;',
  'varying float vSeed;',
  '',
  'void main() {',
  '  // uMode = 0: bui sang sao choi ro mau hanh; uMode = 1: manh ngoc vo khi fade',
  '  vec3 lightDir = normalize(vec3(0.4, 0.8, 0.4));',
  '  float ndl = abs(dot(normalize(vNormal), lightDir));',
  '',
  '  vec3 dustCol = mix(uSecondary, uPrimary, 0.55 + 0.35 * ndl);',
  '  dustCol = mix(dustCol, uGlow, 0.18 + 0.14 * vSeed);',
  '  vec3 shardCol = mix(uSecondary * 0.85, uPrimary, 0.35 + 0.65 * ndl);',
  '  shardCol = mix(shardCol, uGlow, smoothstep(0.75, 1.0, ndl) * 0.36);',
  '',
  '  vec3 col = mix(dustCol, shardCol, uMode);',
  '  float alpha = uAlpha * mix(0.92, 0.94, uMode);',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const DAN_KHI_HEAD_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const DAN_KHI_HEAD_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uAlpha;',
  'varying vec2 vUv;',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '',
  '  float pulse = 0.94 + 0.06 * sin(uTime * 24.0);',
  '  float soft = (1.0 - smoothstep(0.15, 1.0, r)) * pulse;',
  '  float core = 1.0 - smoothstep(0.0, 0.32, r);',
  '',
  '  vec3 col = mix(uSecondary * 0.9, uPrimary, 1.0 - smoothstep(0.25, 0.9, r));',
  '  col = mix(col, uGlow, core * 0.2);',
  '',
  '  // Giu do sang linear duoi 0.6 de bloom khong lam trang',
  '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '  if (lum > 0.56) {',
  '    col *= 0.56 / lum;',
  '  }',
  '',
  '  float alpha = soft * 0.78 * uAlpha;',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const DAN_KHI_TRAIL_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const DAN_KHI_TRAIL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uAlpha;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i);',
  '  float b = hash21(i + vec2(1.0, 0.0));',
  '  float c = hash21(i + vec2(0.0, 1.0));',
  '  float d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  '',
  'void main() {',
  '  // Mach linh khi phu mau hanh len da, NormalBlending, glow chi la net manh <= 20%',
  '  float u = vUv.x;',
  '  float v = abs((vUv.y - 0.5) * 2.0);',
  '',
  '  float crossSoft = pow(max(1.0 - v, 0.0), 1.35);',
  '  float headSoft = smoothstep(0.0, 0.04, u);',
  '  float tailFade = pow(max(1.0 - u, 0.0), 1.3);',
  '',
  '  float n = vnoise(vec2(u * 4.0 - uTime * 8.0, vUv.y * 2.0));',
  '  float vein = 0.82 + 0.18 * n;',
  '',
  '  vec3 col = mix(uPrimary, uSecondary * 0.92, smoothstep(0.18, 0.85, u));',
  '  col = mix(col, uSecondary * 0.85, smoothstep(0.35, 0.95, v) * 0.55);',
  '  float midLine = (1.0 - smoothstep(0.0, 0.24, v)) * (1.0 - smoothstep(0.0, 0.55, u));',
  '  col = mix(col, uGlow, midLine * 0.2);',
  '',
  '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '  if (lum > 0.56) {',
  '    col *= 0.56 / lum;',
  '  }',
  '',
  '  float alpha = crossSoft * headSoft * tailFade * vein * 0.76 * uAlpha;',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const SANG_TAY_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const SANG_TAY_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uAlpha;',
  'uniform float uPulse;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i);',
  '  float b = hash21(i + vec2(1.0, 0.0));',
  '  float c = hash21(i + vec2(0.0, 1.0));',
  '  float d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  '',
  'void main() {',
  '  // NormalBlending: giua phu ~55-65% mau hanh (van thay ban tay), vien dam hon, ngoai tan mem',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '',
  '  float n = vnoise(vec2(p.x * 2.4, p.y * 2.0 - uTime * 5.5));',
  '  float outerFade = 1.0 - smoothstep(0.62, 1.0, r);',
  '  float rimBand = smoothstep(0.38, 0.64, r) * (1.0 - smoothstep(0.66, 0.96, r));',
  '  float centerAlpha = (1.0 - smoothstep(0.45, 0.72, r)) * 0.6;',
  '  float alphaMask = max(centerAlpha, rimBand * 0.84) * outerFade;',
  '',
  '  vec3 col = mix(uPrimary, uSecondary * 0.9, smoothstep(0.32, 0.78, r));',
  '  float thinRimGlow = smoothstep(0.48, 0.62, r) * (1.0 - smoothstep(0.62, 0.78, r));',
  '  col = mix(col, uGlow, thinRimGlow * 0.2);',
  '',
  '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '  if (lum > 0.56) {',
  '    col *= 0.56 / lum;',
  '  }',
  '',
  '  float alpha = alphaMask * (0.9 + 0.1 * n) * uPulse * uAlpha;',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, min(alpha, 0.88));',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export function createVienLinhKhiMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: VIEN_LINH_KHI_VERT,
    fragmentShader: VIEN_LINH_KHI_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uCharge: { value: 0 },
      uBoost: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}

export function createDuoiLinhKhiMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: DUOI_LINH_KHI_VERT,
    fragmentShader: DUOI_LINH_KHI_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uBoost: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}

export function createManhLinhKhiMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: MANH_LINH_KHI_VERT,
    fragmentShader: MANH_LINH_KHI_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uAlpha: { value: 1 },
      uMode: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}

export function createDanKhiHeadMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: DAN_KHI_HEAD_VERT,
    fragmentShader: DAN_KHI_HEAD_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTime: { value: 0 },
      uAlpha: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}

export function createDanKhiTrailMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: DAN_KHI_TRAIL_VERT,
    fragmentShader: DAN_KHI_TRAIL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTime: { value: 0 },
      uAlpha: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}

export function createSangTayMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: SANG_TAY_VERT,
    fragmentShader: SANG_TAY_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uSecondary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uPulse: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
}
