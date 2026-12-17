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

// Xoáy khí xuyên gió bọc quanh mũi tên Cung đỏ / Nỏ — chuẩn 1A tương phản tối + 5 chất liệu Ngũ Hành
export const XT_WIND_CONE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uElement;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uTwist;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),',
  '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  '',
  'void main() {',
  '  float along = vUv.y;',
  '  float ang = vUv.x * 6.2831853;',
  '  float helix1 = sin(ang * 3.0 + along * uTwist - uTime * 28.0) * 0.5 + 0.5;',
  '  float helix2 = sin(ang * 5.0 - along * (uTwist * 0.72) - uTime * 34.0) * 0.5 + 0.5;',
  '  float baseHelix = smoothstep(0.26, 0.92, helix1 * 0.65 + helix2 * 0.35);',
  '',
  '  float elemWave = baseHelix;',
  '  float razorLine = pow(helix1, 5.0);',
  '  if (uElement < 0.5) {',
  '    float mach = sin(along * 26.0 - uTime * 38.0) * 0.5 + 0.5;',
  '    elemWave = clamp(baseHelix * 0.78 + smoothstep(0.55, 0.96, mach) * 0.52, 0.0, 1.0);',
  '  } else if (uElement < 1.5) {',
  '    float tripleWind = pow(abs(sin(ang * 1.5 + along * (uTwist * 0.85) - uTime * 30.0)), 3.0);',
  '    elemWave = clamp(tripleWind * 0.85 + baseHelix * 0.35, 0.0, 1.0);',
  '  } else if (uElement < 2.5) {',
  '    float frost = vnoise(vec2(vUv.x * 8.0, along * 10.0 - uTime * 18.0));',
  '    elemWave = clamp(baseHelix * 0.68 + smoothstep(0.38, 0.85, frost) * 0.55, 0.0, 1.0);',
  '  } else if (uElement < 3.5) {',
  '    float flame = vnoise(vec2(vUv.x * 6.0 + sin(along * 8.0) * 0.4, along * 9.0 - uTime * 24.0));',
  '    elemWave = clamp(baseHelix * 0.55 + smoothstep(0.26, 0.80, flame) * 0.75, 0.0, 1.0);',
  '  } else {',
  '    float basalt = abs(vnoise(vec2(vUv.x * 7.0, along * 8.0 - uTime * 14.0)) - 0.5) * 2.0;',
  '    float magmaVein = 1.0 - smoothstep(0.04, 0.28, basalt);',
  '    elemWave = clamp(magmaVein * 0.88 + baseHelix * 0.32, 0.0, 1.0);',
  '    razorLine = magmaVein;',
  '  }',
  '',
  '  float env = smoothstep(0.0, 0.18, along) * (1.0 - smoothstep(0.76, 1.0, along));',
  '  float tipHot = smoothstep(0.52, 0.96, along);',
  '  float darkShroud = env * (0.34 + 0.32 * (1.0 - elemWave)) * uOpacity;',
  '  float hotStreak = env * (elemWave * 0.88 + razorLine * 0.45 + tipHot * 0.35) * uOpacity;',
  '  float outAlpha = clamp(max(darkShroud, min(1.0, hotStreak * 0.75)), 0.0, 0.95);',
  '  if (outAlpha < 0.008 && hotStreak < 0.008) discard;',
  '',
  '  vec3 darkBase = (dot(uDark, uDark) > 0.0001 ? uDark : uSecondary * 0.18) * 0.68;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(tipHot * 0.65 + razorLine * 0.65, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkBase * darkShroud + hotCol * hotStreak * 1.15, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Dải đuôi ánh sáng vuốt nhọn phía sau đạn bay — viền khói tối + sống lưỡi sáng sắc
export const XT_TRAIL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uElement;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float signedX = (vUv.x - 0.5) * 2.0;',
  '  float along = vUv.y;',
  '  float whip = (uElement > 0.5 && uElement < 3.5) ? sin(along * 16.0 - uTime * 28.0) * 0.12 * (1.0 - along) : 0.0;',
  '  float across = abs(signedX + whip);',
  '  float widthProfile = mix(0.22, 1.0, pow(along, 0.75));',
  '  float razorCore = 1.0 - smoothstep(0.0, 0.24 * widthProfile, across);',
  '  float midBand = 1.0 - smoothstep(0.08 * widthProfile, 0.62 * widthProfile, across);',
  '  float smokeEdge = 1.0 - smoothstep(0.25 * widthProfile, 1.0 * widthProfile, across);',
  '  float wave = 0.78 + 0.22 * sin(along * 22.0 - uTime * 34.0);',
  '  float lenMask = smoothstep(0.0, 0.55, along) * (1.0 - smoothstep(0.88, 1.0, along));',
  '  float env = lenMask * wave * uOpacity;',
  '  float darkCover = smokeEdge * env * 0.62;',
  '  float hotAmt = (razorCore * 1.15 + midBand * 0.68) * env;',
  '  float outAlpha = clamp(max(darkCover, min(1.0, hotAmt * 0.72)), 0.0, 0.96);',
  '  if (outAlpha < 0.008 && hotAmt < 0.008) discard;',
  '  vec3 darkBase = (dot(uDark, uDark) > 0.0001 ? uDark : uSecondary * 0.16) * 0.62;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(razorCore * 0.85 * along + 0.15, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkBase * darkCover + hotCol * hotAmt * 1.12, outAlpha);',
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
  '  float core = exp(-r * r * 18.0);',
  '  float rx = exp(-abs(p.y) * 22.0) * (1.0 - smoothstep(0.04, 0.96, abs(p.x)));',
  '  float ry = exp(-abs(p.x) * 22.0) * (1.0 - smoothstep(0.04, 0.96, abs(p.y)));',
  '  float diag = exp(-abs(abs(p.x) - abs(p.y)) * 22.0) * exp(-r * 3.5) * 0.45;',
  '  float alpha = clamp(core * 0.95 + (rx + ry) * 0.82 + diag, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(core + (rx + ry) * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Vòng ấn Đông Sơn dưới đất (Phi tiễn trói / Lôi châu nổ) — có mặt trời 12 cánh & 4 Chim Lạc bay ngược chiều
export const XT_SEAL_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  '',
  'float lacBirdMask(float r, float a) {',
  '  float sector = mod(a + 3.14159265, 1.5707963) - 0.7853981;',
  '  float sweepR = 0.72 + abs(sector) * 0.14;',
  '  float wingSpan = 1.0 - smoothstep(0.28, 0.48, abs(sector));',
  '  float wingBand = (1.0 - smoothstep(0.0, 0.032, abs(r - sweepR))) * wingSpan;',
  '  float bodyAxis = 1.0 - smoothstep(0.0, 0.045, abs(sector + (r - 0.72) * 0.55));',
  '  float bodyLen = smoothstep(0.61, 0.66, r) * (1.0 - smoothstep(0.80, 0.84, r));',
  '  return clamp(wingBand + bodyAxis * bodyLen, 0.0, 1.0);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uTime * 1.4;',
  '  float r1 = smoothstep(0.86, 0.90, r) * (1.0 - smoothstep(0.93, 0.98, r));',
  '  float r2 = smoothstep(0.54, 0.57, r) * (1.0 - smoothstep(0.60, 0.63, r));',
  '  float teeth = step(0.1, sin(a * 24.0)) * smoothstep(0.81, 0.83, r) * (1.0 - smoothstep(0.84, 0.86, r));',
  '  float birds = lacBirdMask(r, a - uTime * 2.2);',
  '  float sunStar = pow(abs(cos(a * 6.0)), 10.0) * smoothstep(0.14, 0.24, r) * (1.0 - smoothstep(0.46, 0.54, r));',
  '  float core = 1.0 - smoothstep(0.0, 0.18, r);',
  '  float darkBacking = (1.0 - smoothstep(0.82, 0.98, r)) * 0.36;',
  '  float pattern = clamp(r1 * 0.95 + r2 * 0.8 + teeth * 0.65 + birds * 0.95 + sunStar * 0.85 + core * 0.75, 0.0, 1.0);',
  '  float alpha = clamp(darkBacking + pattern * 0.95, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 darkBronze = uSecondary * 0.16;',
  '  vec3 col = mix(darkBronze, uPrimary, pattern);',
  '  col = mix(col, uGlow, clamp(birds * 0.75 + sunStar * 0.6 + core * 0.7, 0.0, 1.0));',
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
