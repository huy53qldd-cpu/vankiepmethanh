// src/vfx/shaders/dat_nut_shader.js
import * as THREE from 'three';

export const DAT_NUT_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const DAT_NUT_FRAG = [
  'varying vec2 vUv;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform vec3 uCrackColor;',
  'uniform vec3 uRimColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float branchCount = 6.0;',
  '  float jitter = sin(r * 13.0 + ang * 3.0) * 0.14 + sin(r * 23.0 - ang * 2.0) * 0.06;',
  '  float sector = abs(fract((ang + jitter) * branchCount / 6.2831853 + 0.5) - 0.5) * 2.0;',
  '  float crackWidth = mix(0.11, 0.012, pow(r, 0.85));',
  '  float radialLine = 1.0 - smoothstep(crackWidth * 0.3, crackWidth, sector);',
  '  float growMask = 1.0 - smoothstep(max(0.01, uProgress - 0.16), max(0.02, uProgress), r);',
  '  float centerFade = smoothstep(0.04, 0.16, r);',
  '  float outerFade = 1.0 - smoothstep(0.82, 1.0, r);',
  '  float crack = radialLine * centerFade * growMask * outerFade;',
  '  float rim = (1.0 - smoothstep(crackWidth, crackWidth * 2.0, sector)) * centerFade * growMask * outerFade;',
  '  float alpha = max(crack * 0.92, rim * 0.42) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uRimColor, uCrackColor, clamp(crack * 1.2, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export function createDatNutMaterial(crackColor, rimColor) {
  return new THREE.ShaderMaterial({
    vertexShader: DAT_NUT_VERT,
    fragmentShader: DAT_NUT_FRAG,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 1 },
      uCrackColor: { value: new THREE.Color(crackColor) },
      uRimColor: { value: new THREE.Color(rimColor) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
}
