// src/vfx/shaders/chem_rong_shader.js
import * as THREE from 'three';

export const CHEM_RONG_VERT = [
  'uniform float uAngleRad;',
  'uniform float uRadius;',
  'uniform float uWidth;',
  'uniform float uSwing;',
  'uniform float uTaper;',
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  float u = uv.x;',
  '  float v = uv.y;',
  '  float theta = (u - 0.5) * uAngleRad * uSwing;',
  '  float s = max(0.0, sin(u * 3.14159265));',
  '  float profile = pow(s, uTaper);',
  '  float rOuter = uRadius;',
  '  float rInner = max(0.05, uRadius - uWidth * profile);',
  '  float r = mix(rInner, rOuter, v);',
  '  vec3 pos = vec3(sin(theta) * r, 0.0, cos(theta) * r);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

export const CHEM_RONG_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uHead;',
  'uniform float uTail;',
  'uniform float uErode;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'uniform float uEdgeBoost;',
  'uniform float uStreakFreq;',
  'uniform float uIsAdditive;',
  'varying vec2 vUv;',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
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
  'void main() {',
  '  float u = vUv.x;',
  '  float v = vUv.y;',
  '  float nStreak1 = vnoise(vec2(u * 4.0 - uTime * 2.4, v * uStreakFreq));',
  '  float nStreak2 = vnoise(vec2(u * 8.5 - uTime * 4.2, v * (uStreakFreq * 1.8) + 3.1));',
  '  float streaks = nStreak1 * 0.65 + nStreak2 * 0.35;',
  '  float nTear = vnoise(vec2(u * 3.2 - uTime * 1.5, v * 9.0 + 1.7));',
  '  float headMask = 1.0 - smoothstep(uHead - 0.05, uHead + 0.015, u);',
  '  float tailCoord = u + (nTear - 0.5) * 0.32 + (streaks - 0.5) * 0.14;',
  '  float tailMask = smoothstep(uTail - 0.24, uTail + 0.04, tailCoord);',
  '  float tipMask = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.93, 1.0, u));',
  '  float innerSoft = smoothstep(0.0, 0.52, v);',
  '  float outerCrisp = 1.0 - smoothstep(0.965, 1.0, v);',
  '  float erodeField = streaks * 0.58 + nTear * 0.28 + v * 0.32;',
  '  float erodeThresh = uErode * 1.05;',
  '  float erodeMask = smoothstep(erodeThresh - 0.02, erodeThresh + 0.24, erodeField);',
  '  float bodyShape = headMask * tailMask * tipMask * innerSoft * outerCrisp * erodeMask;',
  '  float streakAlpha = mix(0.42, 1.0, streaks);',
  '  float edgeCore = smoothstep(0.90, 0.965, v) * outerCrisp * headMask * tailMask * tipMask;',
  '  float edgeErode = smoothstep(erodeThresh - 0.05, erodeThresh + 0.16, nTear * 0.5 + 0.5);',
  '  edgeCore *= edgeErode;',
  '  vec3 baseCol = mix(uSecondary, uPrimary, smoothstep(0.12, 0.68, v));',
  '  baseCol = mix(baseCol, uGlow, smoothstep(0.68, 0.93, v) * 0.45);',
  '  baseCol *= mix(1.0, 1.12, streaks);',
  '  vec3 whiteTip = mix(uGlow, vec3(1.0, 1.0, 1.0), 0.72) * uEdgeBoost;',
  '  vec3 col = mix(baseCol, whiteTip, clamp(edgeCore * 1.15, 0.0, 1.0));',
  '  float alpha = clamp((bodyShape * streakAlpha * 0.85 + edgeCore * 0.95) * uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '  if (uIsAdditive < 0.5) {',
  '    gl_FragColor.rgb *= alpha;',
  '    gl_FragColor.a = alpha * 0.58;',
  '  }',
  '}'
].join('\n');

export const TIA_LOE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const TIA_LOE_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float d = length(p);',
  '  float core = exp(-d * d * 12.0);',
  '  float starX = exp(-abs(p.y) * 14.0) * (1.0 - smoothstep(0.1, 0.95, abs(p.x)));',
  '  float starY = exp(-abs(p.x) * 14.0) * (1.0 - smoothstep(0.1, 0.95, abs(p.y)));',
  '  float mask = clamp(core + (starX + starY) * 0.65, 0.0, 1.0);',
  '  vec3 col = mix(uColor, uGlow * 1.15, core);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedSlashGeo = null;
let sharedPremulMat = null;
let sharedAddMat = null;
let sharedGlintGeo = null;
let sharedGlintMat = null;

export function getChemRongGeometry() {
  if (sharedSlashGeo) return sharedSlashGeo;
  const segU = 40;
  const segV = 8;
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];
  let vi = 0;
  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      positions[vi * 3] = 0;
      positions[vi * 3 + 1] = 0;
      positions[vi * 3 + 2] = 0;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = v;
      vi++;
    }
  }
  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * (segV + 1) + iv;
      const b = (iu + 1) * (segV + 1) + iv;
      const c = (iu + 1) * (segV + 1) + (iv + 1);
      const d = iu * (segV + 1) + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  sharedSlashGeo = geo;
  return sharedSlashGeo;
}

function makeBaseUniforms(isAdditive) {
  return {
    uAngleRad: { value: 2.0 },
    uRadius: { value: 3.2 },
    uWidth: { value: 1.1 },
    uSwing: { value: -1.0 },
    uTaper: { value: 0.72 },
    uPrimary: { value: new THREE.Color(0x4fc9ff) },
    uSecondary: { value: new THREE.Color(0x1f6fb8) },
    uGlow: { value: new THREE.Color(0xbceeff) },
    uDark: { value: new THREE.Color(0x0d2238) },
    uHead: { value: 0.0 },
    uTail: { value: 0.0 },
    uErode: { value: 0.0 },
    uOpacity: { value: 0.0 },
    uTime: { value: 0.0 },
    uEdgeBoost: { value: 1.18 },
    uStreakFreq: { value: 14.0 },
    uIsAdditive: { value: isAdditive ? 1.0 : 0.0 }
  };
}

export function cloneChemRongMaterial(additive) {
  if (additive) {
    if (!sharedAddMat) {
      sharedAddMat = new THREE.ShaderMaterial({
        vertexShader: CHEM_RONG_VERT,
        fragmentShader: CHEM_RONG_FRAG,
        uniforms: makeBaseUniforms(true),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
    }
    return sharedAddMat.clone();
  }
  if (!sharedPremulMat) {
    sharedPremulMat = new THREE.ShaderMaterial({
      vertexShader: CHEM_RONG_VERT,
      fragmentShader: CHEM_RONG_FRAG,
      uniforms: makeBaseUniforms(false),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  }
  return sharedPremulMat.clone();
}

export function getTiaLoeGeometry() {
  if (!sharedGlintGeo) {
    sharedGlintGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedGlintGeo;
}

export function cloneTiaLoeMaterial() {
  if (!sharedGlintMat) {
    sharedGlintMat = new THREE.ShaderMaterial({
      vertexShader: TIA_LOE_VERT,
      fragmentShader: TIA_LOE_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x4fc9ff) },
        uGlow: { value: new THREE.Color(0xffffff) },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
  }
  return sharedGlintMat.clone();
}
