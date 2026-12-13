// src/vfx/shaders/xa_tien_shaders.js
// Shader & Geometry dùng chung cho bộ VFX Xạ tiễn (Phiên 20): Cung đỏ, Nỏ liên châu, Phi châm, Phi tiễn, Lôi châu, Áo tơi lá.

import * as THREE from 'three';

let _geos = null;

export function getXaTienGeos() {
  if (_geos) return _geos;

  const plane = new THREE.PlaneGeometry(1, 1);
  const groundPlane = new THREE.PlaneGeometry(2, 2);
  groundPlane.rotateX(-Math.PI / 2);

  // Thân tên linh lực: mũi hướng +Z (0 -> -1.1), có 4 cánh khí dọc thân
  const arrowShaft = new THREE.CylinderGeometry(0.018, 0.028, 1.05, 6, 1, false);
  arrowShaft.rotateX(Math.PI / 2);
  arrowShaft.translate(0, 0, -0.55);

  const arrowHead = new THREE.ConeGeometry(0.075, 0.28, 4);
  arrowHead.rotateX(Math.PI / 2);
  arrowHead.translate(0, 0, -0.08);

  // Phễu xoáy gió quanh đầu mũi tên Cung đỏ: đỉnh ở z=0.05, loe về sau z=-1.35
  const windCone = new THREE.CylinderGeometry(0.025, 0.28, 1.4, 14, 1, true);
  windCone.rotateX(Math.PI / 2);
  windCone.translate(0, 0, -0.65);

  // Dải đuôi sao chổi kéo dài phía sau (-Z)
  const ribbon = new THREE.PlaneGeometry(0.24, 1.0, 1, 6);
  ribbon.rotateX(Math.PI / 2);
  ribbon.translate(0, 0, -0.5);

  // Kim ảnh Phi châm: siêu mảnh, nhọn sắc hai đầu
  const needle = new THREE.CylinderGeometry(0.004, 0.022, 0.85, 6, 1, true);
  needle.rotateX(Math.PI / 2);
  needle.translate(0, 0, -0.38);

  // Dây xích linh khí cong nối mục tiêu (Phi tiễn)
  const tether = new THREE.PlaneGeometry(0.14, 1.0, 1, 10);
  tether.rotateX(-Math.PI / 2);
  tether.translate(0, 0, 0.5);

  // Cột tia sét gấp khúc (Lôi châu)
  const boltStrip = new THREE.PlaneGeometry(0.22, 1.0, 1, 10);
  boltStrip.translate(0, 0.5, 0);

  // Phiến lá rừng / lá cọ uốn cong nhẹ (Áo tơi lá)
  const leaf = new THREE.PlaneGeometry(0.22, 0.42, 2, 4);
  const lPos = leaf.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const y = lPos.getY(i);
    const x = lPos.getX(i);
    const normY = (y / 0.42) + 0.5;
    const taper = Math.sin(Math.max(0.05, Math.min(0.98, normY)) * Math.PI);
    lPos.setX(i, x * taper);
    lPos.setZ(i, (normY * normY) * 0.08);
  }
  leaf.computeVertexNormals();

  const sphere = new THREE.IcosahedronGeometry(1, 2);

  _geos = {
    plane,
    groundPlane,
    arrowShaft,
    arrowHead,
    windCone,
    ribbon,
    needle,
    tether,
    boltStrip,
    leaf,
    sphere,
  };
  return _geos;
}

export const XT_SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// Xoáy khí xuyên gió bọc quanh mũi tên Cung đỏ / Nỏ
export const XT_WIND_CONE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uTwist;',
  'varying vec2 vUv;',
  'void main() {',
  '  float along = vUv.y;',
  '  float ang = vUv.x * 6.2831853;',
  '  float helix1 = sin(ang * 3.0 + along * uTwist - uTime * 26.0) * 0.5 + 0.5;',
  '  float helix2 = sin(ang * 5.0 - along * (uTwist * 0.7) - uTime * 32.0) * 0.5 + 0.5;',
  '  float streak = smoothstep(0.28, 0.92, helix1 * 0.65 + helix2 * 0.35);',
  '  float env = smoothstep(0.0, 0.22, along) * (1.0 - smoothstep(0.75, 1.0, along));',
  '  float tipHot = smoothstep(0.55, 0.95, along);',
  '  float alpha = (0.16 + 0.84 * streak) * env * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.35 + 0.65 * streak);',
  '  col = mix(col, uGlow, tipHot * streak * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Dải đuôi ánh sáng vuốt nhọn phía sau đạn bay
export const XT_TRAIL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float across = abs(vUv.x - 0.5) * 2.0;',
  '  float along = vUv.y;',
  '  float widthProfile = mix(0.25, 1.0, along);',
  '  float core = 1.0 - smoothstep(0.0, 0.35 * widthProfile, across);',
  '  float glow = 1.0 - smoothstep(0.1, 1.0 * widthProfile, across);',
  '  float wave = 0.8 + 0.2 * sin(along * 18.0 - uTime * 30.0);',
  '  float lenMask = smoothstep(0.0, 0.65, along) * (1.0 - smoothstep(0.88, 1.0, along));',
  '  float alpha = clamp(core * 0.85 + glow * 0.55, 0.0, 1.0) * lenMask * wave * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, along);',
  '  col = mix(col, uGlow, core * along * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Chớp sao 4 cánh sắc (đầu nòng nỏ / mũi kim / điểm nổ)
export const XT_STAR_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 16.0);',
  '  float rx = exp(-abs(p.y) * 20.0) * (1.0 - smoothstep(0.05, 0.96, abs(p.x)));',
  '  float ry = exp(-abs(p.x) * 20.0) * (1.0 - smoothstep(0.05, 0.96, abs(p.y)));',
  '  float alpha = clamp(core * 0.9 + (rx + ry) * 0.75, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(core + 0.3, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Vòng ấn Đông Sơn dưới đất (Phi tiễn trói / Lôi châu nổ)
export const XT_SEAL_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uTime * 1.4;',
  '  float r1 = smoothstep(0.84, 0.89, r) * (1.0 - smoothstep(0.92, 0.98, r));',
  '  float r2 = smoothstep(0.54, 0.58, r) * (1.0 - smoothstep(0.61, 0.65, r));',
  '  float teeth = step(0.05, sin(a * 20.0)) * smoothstep(0.68, 0.72, r) * (1.0 - smoothstep(0.79, 0.82, r));',
  '  float spokes = pow(abs(cos(a * 4.0)), 12.0) * smoothstep(0.18, 0.3, r) * (1.0 - smoothstep(0.82, 0.9, r));',
  '  float mask = clamp(r1 * 0.95 + r2 * 0.75 + teeth * 0.6 + spokes * 0.65, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(r1 + spokes, 0.0, 1.0));',
  '  col = mix(col, uGlow, r1 * 0.5);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Tia sét gấp khúc cho Lôi châu
export const XT_BOLT_VERT = [
  'uniform float uSeed;',
  'uniform float uJag;',
  'varying vec2 vUv;',
  'float h11(float p) { return fract(sin(p * 127.1 + 311.7) * 43758.5453); }',
  'void main() {',
  '  vUv = uv;',
  '  vec3 pos = position;',
  '  float seg = floor(uv.y * 10.0);',
  '  float f = fract(uv.y * 10.0);',
  '  float j0 = h11(seg + uSeed * 17.3) * 2.0 - 1.0;',
  '  float j1 = h11(seg + 1.0 + uSeed * 17.3) * 2.0 - 1.0;',
  '  float env = smoothstep(0.0, 0.12, uv.y) * (1.0 - smoothstep(0.88, 1.0, uv.y));',
  '  pos.x += mix(j0, j1, f) * uJag * env;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

export const XT_BOLT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float d = abs(vUv.x - 0.5) * 2.0;',
  '  float core = 1.0 - smoothstep(0.0, 0.24, d);',
  '  float halo = 1.0 - smoothstep(0.08, 1.0, d);',
  '  float ends = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.90, 1.0, vUv.y));',
  '  float alpha = clamp(core * 0.9 + halo * 0.55, 0.0, 1.0) * ends * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.85);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
