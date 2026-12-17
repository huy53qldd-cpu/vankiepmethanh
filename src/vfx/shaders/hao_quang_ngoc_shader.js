// src/vfx/shaders/hao_quang_ngoc_shader.js
import * as THREE from 'three';

export const HAO_QUANG_NGOC_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const HAO_QUANG_NGOC_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uElement;',
  'uniform float uAlpha;',
  'uniform float uIntensity;',
  'uniform float uBreath;',
  'uniform float uSwirl;',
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
  '  if (r >= 1.0) discard;',
  '',
  '  float ang = atan(p.y, p.x);',
  '  vec2 swirlOffset = vec2(cos(uSwirl), sin(uSwirl)) * 0.78;',
  '  float n = vnoise(p * 2.8 + swirlOffset);',
  '',
  '  float spiralArms = sin(ang * 3.0 - r * 7.5 + uSwirl * 3.0) * 0.5 + 0.5;',
  '  float starRays = pow(abs(cos(ang * 4.0 - uSwirl * 2.0)), 10.0) * (1.0 - smoothstep(0.12, 0.86, r));',
  '  float ring = smoothstep(0.36, 0.52, r) * (1.0 - smoothstep(0.56, 0.78, r)) * (0.45 + 0.55 * spiralArms);',
  '  float core = 1.0 - smoothstep(0.0, 0.34, r);',
  '  float darkBacking = (1.0 - smoothstep(0.32, 0.94, r + (n - 0.5) * 0.12));',
  '',
  '  float env = clamp(uAlpha * uBreath, 0.0, 1.2);',
  '  float darkCover = darkBacking * 0.46 * env;',
  '  float hotAmt = clamp(core * 0.92 + ring * 0.85 + starRays * 0.65, 0.0, 1.25) * env * uIntensity;',
  '  float outAlpha = clamp(max(darkCover, min(1.0, hotAmt * 0.68)), 0.0, 0.94);',
  '  if (outAlpha <= 0.003 && hotAmt <= 0.003) discard;',
  '',
  '  vec3 darkCol = uDark * 0.62;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(core * 0.82 + starRays * 0.55, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkCol * darkCover + hotCol * hotAmt, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export function createHaoQuangNgocMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: HAO_QUANG_NGOC_VERT,
    fragmentShader: HAO_QUANG_NGOC_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uDark: { value: new THREE.Color(0.08, 0.05, 0.03) },
      uElement: { value: 0.0 },
      uAlpha: { value: 0.0 },
      uIntensity: { value: 0.95 },
      uBreath: { value: 1.0 },
      uSwirl: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
}
