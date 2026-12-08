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
  '  // Ban kinh than ngoc nam trong 0.72, phan 0.72..1.0 la quang mem nhe',
  '  float bodyR = r / 0.72;',
  '  float bodyMask = 1.0 - smoothstep(0.84, 1.0, bodyR);',
  '',
  '  // Gia lap khoi cau 3D de tao do day giot ngoc',
  '  float z = sqrt(max(1.0 - min(bodyR * bodyR, 1.0), 0.0));',
  '  vec3 nrm = normalize(vec3(p / 0.72, z + 0.001));',
  '  float fresnel = pow(max(1.0 - z, 0.0), 1.85);',
  '',
  '  // Van linh khi cuon nhe ben trong (1 lan value noise)',
  '  float ang = uTime * 2.6;',
  '  float ca = cos(ang);',
  '  float sa = sin(ang);',
  '  vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);',
  '  float swirl = vnoise(rp * 3.2 + vec2(uTime * 1.4, -uTime * 1.1));',
  '  float vein = smoothstep(0.35, 0.78, swirl) * (1.0 - fresnel * 0.5);',
  '',
  '  // Loi sang nho o tam, than primary dam, vien secondary',
  '  float coreMask = 1.0 - smoothstep(0.0, 0.42, bodyR);',
  '  vec3 bodyCol = mix(uPrimary * 0.92, uSecondary * 0.85, fresnel * 0.82);',
  '  bodyCol = mix(bodyCol, uGlow * 0.95, vein * 0.28);',
  '  bodyCol = mix(bodyCol, uGlow * 1.05, coreMask * (0.72 + 0.18 * uCharge));',
  '',
  '  // Diem sang xien goc tren-trai tang cam giac khoi ngoc',
  '  float spec = pow(max(dot(nrm, normalize(vec3(-0.35, 0.45, 0.82))), 0.0), 6.0);',
  '  bodyCol += uGlow * spec * 0.22;',
  '',
  '  // Quang mong quanh vien de hanh tram (Tho) van noi tren nen toi',
  '  float halo = (1.0 - smoothstep(0.55, 1.0, r)) * 0.34;',
  '  vec3 haloCol = mix(uSecondary, uPrimary, 0.55);',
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
  '  // vUv.x: 0 o dau (sat vien), 1 o chot duoi',
  '  // vUv.y: 0..1 ngang than duoi',
  '  float u = vUv.x;',
  '  float sway = sin(u * 9.0 - uTime * 18.0) * 0.14 * u;',
  '  float v = abs((vUv.y - 0.5) * 2.0 + sway);',
  '',
  '  // Do mem ngang than duoi',
  '  float edge = 1.0 - smoothstep(0.18, 1.0, v);',
  '  // Goc duoi mem sat vien, nhat dan ve chot',
  '  float headFade = smoothstep(0.0, 0.06, u);',
  '  float tailFade = pow(max(1.0 - u, 0.0), 1.55);',
  '',
  '  // 1 lan noise nhe tao van khi chay doc duoi',
  '  float n = vnoise(vec2(u * 4.5 - uTime * 7.5, vUv.y * 2.2));',
  '  float streak = 0.78 + 0.22 * n;',
  '',
  '  vec3 col = mix(uPrimary, uSecondary, smoothstep(0.15, 0.9, u));',
  '  float coreLine = (1.0 - smoothstep(0.0, 0.45, v)) * (1.0 - smoothstep(0.0, 0.55, u));',
  '  col = mix(col, uGlow, coreLine * 0.55);',
  '',
  '  // Additive yeu de khong chay trang duoi bloom 0.8',
  '  float alpha = edge * headFade * tailFade * streak * 0.52 * uAlpha;',
  '  if (alpha < 0.008) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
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
  '  // uMode = 0: hat linh khi hut vao; uMode = 1: manh ngoc vo goc canh',
  '  vec3 lightDir = normalize(vec3(0.4, 0.8, 0.4));',
  '  float ndl = abs(dot(normalize(vNormal), lightDir));',
  '',
  '  vec3 chargeCol = mix(uPrimary, uGlow, 0.55 + 0.25 * vSeed);',
  '  vec3 shardCol = mix(uSecondary * 0.85, uPrimary, 0.35 + 0.65 * ndl);',
  '  shardCol = mix(shardCol, uGlow, smoothstep(0.75, 1.0, ndl) * 0.38);',
  '',
  '  vec3 col = mix(chargeCol, shardCol, uMode);',
  '  float alpha = uAlpha * mix(0.88, 0.95, uMode);',
  '  if (alpha < 0.01) discard;',
  '',
  '  gl_FragColor = vec4(col, alpha);',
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
      uCharge: { value: 0 }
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
      uAlpha: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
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
