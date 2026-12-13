// src/vfx/shaders/vong_no_shaders.js

export const VONG_NO_FLASH_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const VONG_NO_FLASH_FRAG = [
  'uniform vec3 uCoreColor;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 14.0);',
  '  float halo = pow(1.0 - smoothstep(0.0, 1.0, r), 2.2) * 0.75;',
  '  float starX = exp(-abs(p.y) * 14.0) * (1.0 - smoothstep(0.0, 0.95, abs(p.x)));',
  '  float starY = exp(-abs(p.x) * 14.0) * (1.0 - smoothstep(0.0, 0.95, abs(p.y)));',
  '  float star = (starX + starY) * 0.35;',
  '  float alpha = clamp(core + halo + star, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(core + star * 0.6, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const VONG_NO_RING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const VONG_NO_RING_FRAG = [
  'uniform vec3 uCoreColor;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'uniform float uThickness;',
  'uniform float uIsGround;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float edgePos = 0.92;',
  '  float outerSharp = 1.0 - smoothstep(edgePos, edgePos + max(0.015, uThickness * 0.28), r);',
  '  float sharpRim = smoothstep(edgePos - uThickness, edgePos, r) * outerSharp;',
  '  float innerTail = smoothstep(edgePos - uThickness * 3.8, edgePos - uThickness * 0.35, r) * outerSharp;',
  '  float motif = 1.0;',
  '  if (uIsGround > 0.5) {',
  '    float ang = atan(p.y, p.x);',
  '    motif = 0.86 + 0.14 * sin(ang * 16.0);',
  '  }',
  '  float alpha = clamp((sharpRim * 0.95 + innerTail * 0.32) * motif, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(sharpRim * 0.9, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const VONG_NO_RAY_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const VONG_NO_RAY_FRAG = [
  'uniform vec3 uCoreColor;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float x = abs(vUv.x - 0.5) * 2.0;',
  '  float y = vUv.y;',
  '  float taper = (1.0 - smoothstep(0.0, 1.0, y)) * 0.85 + 0.15;',
  '  float widthMask = 1.0 - smoothstep(0.0, taper, x);',
  '  float lenMask = smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.55, 1.0, y));',
  '  float alpha = widthMask * lenMask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uColor, uCoreColor, smoothstep(0.3, 0.9, widthMask) * (1.0 - y * 0.5));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const VONG_NO_PARTICLE_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0);',
  '  #endif',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const VONG_NO_PARTICLE_FRAG = [
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float glow = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0);',
  '  float core = exp(-r * r * 10.0);',
  '  float alpha = clamp(glow * 0.75 + core * 0.5, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(vColor, vec3(1.0), core * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
