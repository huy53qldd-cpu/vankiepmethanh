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
  '  vec2 swirlOffset = vec2(cos(uSwirl), sin(uSwirl)) * 0.72;',
  '  float n = vnoise(p * 2.1 + swirlOffset);',
  '',
  '  float edgeNoise = (n - 0.5) * 0.14 * smoothstep(0.26, 0.85, r);',
  '  float rSoft = r + edgeNoise;',
  '',
  '  float outer = 1.0 - smoothstep(0.24, 0.98, rSoft);',
  '  outer = outer * outer;',
  '',
  '  float innerCover = mix(0.24, 1.0, smoothstep(0.10, 0.30, r));',
  '  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);',
  '',
  '  float colorMix = smoothstep(0.26, 0.70, rSoft);',
  '  vec3 nearColor = mix(uGlow, uPrimary, 0.35);',
  '  vec3 col = mix(nearColor, uPrimary, colorMix) * uIntensity;',
  '',
  '  float alpha = outer * innerCover * edgeFade * uAlpha * uBreath;',
  '  if (alpha <= 0.002) discard;',
  '',
  '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));',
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
      uAlpha: { value: 0.0 },
      uIntensity: { value: 0.95 },
      uBreath: { value: 1.0 },
      uSwirl: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
}
