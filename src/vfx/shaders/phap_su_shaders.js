// src/vfx/shaders/phap_su_shaders.js
// Shader & Geometry dùng chung cho bộ VFX Pháp sư (Phiên 21b): Chuỗi cườm, Quạt lông, Quả bầu, Bùa, Hình nhân thế mạng.

import * as THREE from 'three';

let _geos = null;

export function getPhapSuGeos() {
  if (_geos) return _geos;

  const plane = new THREE.PlaneGeometry(1, 1);
  const groundPlane = new THREE.PlaneGeometry(2, 2);
  groundPlane.rotateX(-Math.PI / 2);

  // Hạt chuỗi cườm tròn nhỏ
  const bead = new THREE.SphereGeometry(0.085, 10, 8);

  // Luồng xuyên Chuỗi cườm: gốc tại z=0 dày, thuôn nhỏ dần về z=+1.0
  const beamCyl = new THREE.CylinderGeometry(0.11, 0.28, 1.0, 14, 1, true);
  beamCyl.rotateX(Math.PI / 2);
  beamCyl.translate(0, 0, 0.5);

  const beamCore = new THREE.CylinderGeometry(0.04, 0.11, 1.0, 10, 1, true);
  beamCore.rotateX(Math.PI / 2);
  beamCore.translate(0, 0, 0.5);

  // Lá bùa giấy dó hình chữ nhật đứng (tỷ lệ 1 : 2.2)
  const talisman = new THREE.PlaneGeometry(0.32, 0.72, 1, 4);

  // Lông vũ nhỏ thon hai đầu
  const feather = new THREE.PlaneGeometry(0.14, 0.44, 1, 4);

  // Quả bầu hồ lô 3D (ghép bằng LatheGeometry 2 bầu tròn thắt eo)
  const lathePts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    let r = 0.02;
    if (t < 0.48) {
      r = Math.sin((t / 0.48) * Math.PI) * 0.24 + 0.05;
    } else if (t < 0.88) {
      r = Math.sin(((t - 0.48) / 0.4) * Math.PI) * 0.16 + 0.045;
    } else {
      r = 0.055 + (t - 0.88) * 0.25;
    }
    lathePts.push(new THREE.Vector2(r, t * 0.68));
  }
  const gourd = new THREE.LatheGeometry(lathePts, 14);
  gourd.translate(0, -0.34, 0);

  // Hình nhân rơm 3D tối giản (thân trụ rơm + tay ngang + đầu tròn) gộp thành các mesh dùng chung
  const strawTorso = new THREE.CylinderGeometry(0.11, 0.16, 0.68, 8);
  strawTorso.translate(0, 0.38, 0);
  const strawArms = new THREE.CylinderGeometry(0.055, 0.055, 0.62, 6);
  strawArms.rotateZ(Math.PI / 2);
  strawArms.translate(0, 0.56, 0);
  const strawHead = new THREE.SphereGeometry(0.135, 10, 8);
  strawHead.translate(0, 0.84, 0);

  _geos = {
    plane,
    groundPlane,
    bead,
    beamCyl,
    beamCore,
    talisman,
    feather,
    gourd,
    strawTorso,
    strawArms,
    strawHead,
  };
  return _geos;
}

export const PS_SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// Luồng năng lượng xuyên của Chuỗi cườm — chuẩn 1A tương phản tối + xoắn kép Ngũ Hành
export const PS_BEAM_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uElement;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float along = vUv.y;',
  '  float s1 = sin(ang * 3.0 - along * 24.0 + uTime * 34.0) * 0.5 + 0.5;',
  '  float s2 = sin(ang * 5.0 + along * 18.0 - uTime * 28.0) * 0.5 + 0.5;',
  '  float helix = pow(s1 * 0.62 + s2 * 0.38, 1.8);',
  '  float razorCoil = pow(s1, 6.0);',
  '  float nodes = pow(0.5 + 0.5 * sin(along * 30.0 - uTime * 26.0), 5.0);',
  '  float ends = smoothstep(0.0, 0.05, along) * (1.0 - smoothstep(0.86, 1.0, along));',
  '',
  '  float darkShroud = ends * (0.42 + 0.30 * (1.0 - helix)) * uOpacity;',
  '  float hotStream = ends * (helix * 0.85 + razorCoil * 0.55 + nodes * 0.65) * uOpacity;',
  '  float outAlpha = clamp(max(darkShroud, min(1.0, hotStream * 0.72)), 0.0, 0.96);',
  '  if (outAlpha < 0.008 && hotStream < 0.008) discard;',
  '',
  '  vec3 darkBase = (dot(uDark, uDark) > 0.0001 ? uDark : uSecondary * 0.16) * 0.62;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(nodes * 0.75 + razorCoil * 0.55 + (1.0 - along) * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkBase * darkShroud + hotCol * hotStream * 1.15, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Đĩa Quạt lông chim Lạc xoay tròn — chuẩn 1A cánh lông tối viền lưỡi sáng sắc
export const PS_FAN_DISC_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) - uTime * 20.0;',
  '  float bladeWave = sin(a * 4.0 - r * 3.2);',
  '  float fanBlade = smoothstep(-0.18, 0.52, bladeWave);',
  '  float cuttingLead = smoothstep(0.32, 0.68, bladeWave) * smoothstep(0.36, 0.88, r);',
  '  float featherRibs = 0.52 + 0.48 * sin(a * 36.0 - r * 8.0);',
  '  float outerRim = smoothstep(0.68, 0.88, r) * (1.0 - smoothstep(0.91, 1.0, r));',
  '  float innerBody = smoothstep(0.14, 0.38, r) * (1.0 - smoothstep(0.86, 0.98, r));',
  '  float sunHub = pow(abs(cos(a * 6.0)), 8.0) * smoothstep(0.08, 0.16, r) * (1.0 - smoothstep(0.28, 0.36, r));',
  '  float core = 1.0 - smoothstep(0.0, 0.20, r);',
  '',
  '  float darkBacking = clamp(innerBody * (0.36 + 0.48 * fanBlade) + outerRim * 0.45, 0.0, 1.0) * uOpacity;',
  '  float hotMask = clamp(innerBody * fanBlade * featherRibs * 0.88 + cuttingLead * 0.95 + outerRim * (0.45 + 0.65 * fanBlade) + sunHub * 0.85 + core * 0.85, 0.0, 1.25) * uOpacity;',
  '  float outAlpha = clamp(max(darkBacking, min(1.0, hotMask * 0.75)), 0.0, 0.96);',
  '  if (outAlpha < 0.01 && hotMask < 0.01) discard;',
  '',
  '  vec3 darkBase = (dot(uDark, uDark) > 0.0001 ? uDark : uSecondary * 0.16) * 0.65;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(cuttingLead * 0.85 + outerRim * 0.65 + core * 0.8 + sunHub * 0.6, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkBase * darkBacking + hotCol * hotMask * 1.12, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Lá bùa giấy dó chữ phù văn cháy sáng từ dưới lên
export const PS_TALISMAN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uBurn;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float jag = sin(vUv.x * 26.0) * 0.04 + cos(vUv.x * 43.0) * 0.025;',
  '  float burnLine = uBurn * 1.15 - 0.08 + jag;',
  '  if (vUv.y < burnLine) discard;',
  '  float charBand = 1.0 - smoothstep(0.0, 0.16, vUv.y - burnLine);',
  '  float emberEdge = 1.0 - smoothstep(0.0, 0.075, vUv.y - burnLine);',
  '  float border = step(0.84, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));',
  '  float spine = 1.0 - smoothstep(0.0, 0.17, abs(vUv.x - 0.5));',
  '  float strokes = step(0.12, sin(vUv.y * 44.0 + sin(vUv.x * 20.0) * 1.9)) * spine * step(0.14, vUv.y) * step(vUv.y, 0.86);',
  '  vec3 paper = vec3(0.72, 0.50, 0.12);',
  '  vec3 vermilion = vec3(0.68, 0.09, 0.04);',
  '  vec3 col = mix(paper, vermilion, clamp(border * 0.75 + strokes * 0.92, 0.0, 1.0));',
  '  col = mix(col, uPrimary, strokes * 0.52);',
  '  col = mix(col, vec3(0.07, 0.02, 0.01), charBand * step(0.02, uBurn) * 0.85);',
  '  col = mix(col, uGlow * 1.25, emberEdge * step(0.02, uBurn));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Phễu xoáy gió Quả bầu & ấn trận Hình nhân — khắc vòng răng cưa Đông Sơn & Chim Lạc
export const PS_VORTEX_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  '',
  'float lacBirdMask(float r, float a) {',
  '  float sector = mod(a + 3.14159265, 1.5707963) - 0.7853981;',
  '  float sweepR = 0.74 + abs(sector) * 0.12;',
  '  float wingSpan = 1.0 - smoothstep(0.28, 0.46, abs(sector));',
  '  float wingBand = (1.0 - smoothstep(0.0, 0.03, abs(r - sweepR))) * wingSpan;',
  '  float bodyAxis = 1.0 - smoothstep(0.0, 0.042, abs(sector + (r - 0.74) * 0.55));',
  '  float bodyLen = smoothstep(0.64, 0.68, r) * (1.0 - smoothstep(0.80, 0.84, r));',
  '  return clamp(wingBand + bodyAxis * bodyLen, 0.0, 1.0);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float arms = sin(a * 5.0 + r * 14.0 + uTime * 16.0) * 0.5 + 0.5;',
  '  float spiral = pow(arms, 2.4);',
  '  float outer = smoothstep(0.86, 0.91, r) * (1.0 - smoothstep(0.94, 1.0, r));',
  '  float teeth = step(0.1, sin((a + uTime * 1.5) * 24.0)) * smoothstep(0.82, 0.84, r) * (1.0 - smoothstep(0.85, 0.87, r));',
  '  float birds = lacBirdMask(r, a - uTime * 2.2);',
  '  float body = smoothstep(0.08, 0.28, r) * (1.0 - smoothstep(0.84, 0.96, r));',
  '  float mask = clamp(body * spiral * 0.85 + outer * 0.88 + teeth * 0.55 + birds * 0.82, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary * 0.45, uPrimary, clamp(spiral + outer + birds, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(outer * 0.55 + birds * 0.65 + spiral * (1.0 - r) * 0.5, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
