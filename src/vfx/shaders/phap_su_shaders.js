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

// Luồng năng lượng xuyên của Chuỗi cườm
export const PS_BEAM_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float along = vUv.y;',
  '  float s1 = sin(ang * 3.0 - along * 22.0 + uTime * 32.0) * 0.5 + 0.5;',
  '  float s2 = sin(ang * 5.0 + along * 16.0 - uTime * 26.0) * 0.5 + 0.5;',
  '  float nodes = pow(0.5 + 0.5 * sin(along * 28.0 - uTime * 24.0), 4.0);',
  '  float ends = smoothstep(0.0, 0.06, along) * (1.0 - smoothstep(0.86, 1.0, along));',
  '  float mask = (0.32 + 0.68 * (s1 * 0.6 + s2 * 0.4) + nodes * 0.45) * ends;',
  '  float alpha = clamp(mask, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.35 + 0.65 * s1);',
  '  col = mix(col, uGlow, clamp(nodes * 0.7 + (1.0 - along) * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Đĩa Quạt lông chim Lạc xoay tròn
export const PS_FAN_DISC_FRAG = [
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
  '  float a = atan(p.y, p.x) - uTime * 18.0;',
  '  // 3 cánh quạt lông vũ xếp vòng xoay boomerang',
  '  float fanBlade = smoothstep(-0.15, 0.55, sin(a * 3.0 - r * 2.4));',
  '  float featherRibs = 0.55 + 0.45 * sin(a * 27.0);',
  '  float outerRim = smoothstep(0.58, 0.86, r) * (1.0 - smoothstep(0.90, 1.0, r));',
  '  float innerBody = smoothstep(0.16, 0.42, r) * (1.0 - smoothstep(0.86, 0.98, r));',
  '  float core = 1.0 - smoothstep(0.0, 0.24, r);',
  '  float mask = clamp(innerBody * fanBlade * featherRibs * 0.85 + outerRim * (0.4 + 0.6 * fanBlade) + core * 0.7, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(fanBlade * 0.8 + outerRim, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(outerRim * fanBlade * 0.75 + core * 0.65, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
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
  '  // uBurn: 0 = nguyên tấm, 0..1 = cháy mòn từ đáy vUv.y=0 lên đỉnh vUv.y=1',
  '  float jag = sin(vUv.x * 26.0) * 0.04 + cos(vUv.x * 43.0) * 0.025;',
  '  float burnLine = uBurn * 1.15 - 0.08 + jag;',
  '  if (vUv.y < burnLine) discard;',
  '  float emberEdge = 1.0 - smoothstep(0.0, 0.11, vUv.y - burnLine);',
  '  float border = step(0.84, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));',
  '  // Họa tiết chữ phù chú dọc ở giữa lá bùa',
  '  float spine = 1.0 - smoothstep(0.0, 0.16, abs(vUv.x - 0.5));',
  '  float strokes = step(0.15, sin(vUv.y * 42.0 + sin(vUv.x * 18.0) * 1.8)) * spine * step(0.14, vUv.y) * step(vUv.y, 0.86);',
  '  vec3 paper = vec3(0.78, 0.56, 0.14);',
  '  vec3 vermilion = vec3(0.72, 0.12, 0.06);',
  '  vec3 col = mix(paper, vermilion, clamp(border * 0.7 + strokes * 0.9, 0.0, 1.0));',
  '  col = mix(col, uPrimary, strokes * 0.45);',
  '  col = mix(col, uGlow, emberEdge * step(0.02, uBurn) * 0.95);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Phễu xoáy gió Quả bầu & ấn trận Hình nhân
export const PS_VORTEX_FRAG = [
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
  '  float a = atan(p.y, p.x);',
  '  float arms = sin(a * 5.0 + r * 14.0 + uTime * 16.0) * 0.5 + 0.5;',
  '  float spiral = pow(arms, 2.2);',
  '  float outer = smoothstep(0.84, 0.91, r) * (1.0 - smoothstep(0.94, 1.0, r));',
  '  float body = smoothstep(0.08, 0.28, r) * (1.0 - smoothstep(0.85, 0.98, r));',
  '  float mask = clamp(body * spiral * 0.85 + outer * 0.75, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(spiral + outer, 0.0, 1.0));',
  '  col = mix(col, uGlow, outer * 0.5 + spiral * (1.0 - r) * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
