// src/vfx/shaders/chem_rong_shader.js
// Loi Shader Kiem Khi 3D The He Moi (1A - Tien Hiep Ta Thuc Sac Lem, Dam Tuong Phan):
// - Luoi vom 3D co song luoi noi (uCrown) tao do day khoi that khi nhin tu goc chuc 36 do.
// - Phan tach 5 Vat Chat Ngu Hanh doc lap (uElement: 0=Kim, 1=Moc, 2=Thuy, 3=Hoa, 4=Tho).
// - Pha tron Premultiplied Alpha chuan AAA: ket hop Loi Toi Tuong Phan (khoi den / da bazan / bien tham)
//   va Mep Luoi Phat Sang HDR trong cung 1 draw call, khong bao gio bi bac trang nhu phan.

import * as THREE from 'three';

export const CHEM_RONG_VERT = [
  'uniform float uAngleRad;',
  'uniform float uRadius;',
  'uniform float uWidth;',
  'uniform float uSwing;',
  'uniform float uTaper;',
  'uniform float uCrown;',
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
  '  // Song kiem 3D uon vom: dinh song o v ~ 0.78, vuot mong sac lem ra mep luoi v = 1.0',
  '  float archV = sin(clamp(v, 0.0, 1.0) * 3.14159265);',
  '  float yCrown = uCrown * profile * pow(max(0.0, archV), 0.75);',
  '  vec3 pos = vec3(sin(theta) * r, yCrown, cos(theta) * r);',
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
  'uniform float uElement;',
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
  'float fbm2(vec2 p) {',
  '  float v = 0.55 * vnoise(p);',
  '  v += 0.30 * vnoise(p * 2.13 + vec2(4.7, 1.9));',
  '  v += 0.15 * vnoise(p * 4.27 + vec2(9.2, 6.4));',
  '  return v;',
  '}',
  '',
  'void main() {',
  '  float u = vUv.x;',
  '  float v = vUv.y;',
  '',
  '  float n1 = fbm2(vec2(u * 5.5 - uTime * 3.2, v * (uStreakFreq * 0.55)));',
  '  float n2 = vnoise(vec2(u * 12.0 - uTime * 5.8, v * uStreakFreq + 2.7));',
  '',
  '  // Bien dang mep ngoai rieng cho tung hanh (Hoa luoi lua tap, Thuy gai bang, Tho da vo)',
  '  float outerLimit = 0.975;',
  '  if (uElement > 1.5 && uElement < 2.5) {',
  '    // THUY: Rang bang tinh the sac nhon nho ra doc mep song trieu',
  '    float iceTooth = abs(sin(u * 24.0 + n1 * 3.2));',
  '    outerLimit = 0.90 + pow(iceTooth, 0.55) * 0.095;',
  '  } else if (uElement > 2.5 && uElement < 3.5) {',
  '    // HOA: Ngon lua cuon xoan tap vuot mep luoi',
  '    float flameLick = fbm2(vec2(u * 10.5 - uTime * 7.5, v * 5.0 - uTime * 3.5));',
  '    outerLimit = 0.86 + flameLick * 0.135;',
  '  } else if (uElement > 3.5) {',
  '    // THO: Mep da bazan vo goc canh',
  '    float rockStep = floor(vnoise(vec2(u * 18.0, 1.3)) * 4.0) / 4.0;',
  '    outerLimit = 0.91 + rockStep * 0.08;',
  '  }',
  '',
  '  float headMask = 1.0 - smoothstep(uHead - 0.055, uHead + 0.012, u);',
  '  float tailJitter = (n1 - 0.5) * 0.30 + (n2 - 0.5) * 0.14;',
  '  float tailMask = smoothstep(uTail - 0.22, uTail + 0.05, u + tailJitter);',
  '  float tipMask = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.94, 1.0, u));',
  '  float innerSoft = smoothstep(0.02, 0.42, v);',
  '  float outerCrisp = 1.0 - smoothstep(max(0.75, outerLimit - 0.035), outerLimit, v);',
  '',
  '  float erodeField = n1 * 0.62 + n2 * 0.22 + v * 0.28;',
  '  float erodeThresh = uErode * 1.04;',
  '  float erodeMask = smoothstep(erodeThresh - 0.02, erodeThresh + 0.22, erodeField);',
  '',
  '  float env = headMask * tailMask * tipMask * outerCrisp * erodeMask;',
  '  if (env < 0.008) discard;',
  '',
  '  float edgeDist = max(0.0, outerLimit - v);',
  '  float razorRim = exp(-edgeDist * 26.0) * env;',
  '  float leadHot = exp(-max(0.0, uHead - u) * 7.5) * env;',
  '',
  '  vec3 darkBody = uDark * 0.48;',
  '  vec3 midEnergy = uPrimary;',
  '  float bodyAlpha = innerSoft * env;',
  '  float hotMask = razorRim;',
  '',
  '  if (uElement < 0.5) {',
  '    // 0. KIM — Hoang Dong Bach Kim Sieu Thanh: ranh huyet tao toi + 2 song kim khi sac lem + van goc Dong Son',
  '    float chevron = abs(fract(u * 10.0 - v * 2.8 - uTime * 3.4) - 0.5) * 2.0;',
  '    float machLine = smoothstep(0.68, 0.96, chevron) * smoothstep(0.32, 0.88, v);',
  '    float fullerGroove = exp(-pow((v - 0.64) * 9.5, 2.0));',
  '    float secondEdge = exp(-pow((v - 0.78) * 18.0, 2.0)) * env;',
  '    darkBody = uDark * 0.42;',
  '    midEnergy = mix(uSecondary, uPrimary * 1.18, clamp(machLine * 0.75 + smoothstep(0.45, 0.92, v), 0.0, 1.0));',
  '    midEnergy = mix(midEnergy, darkBody, fullerGroove * 0.72);',
  '    bodyAlpha = smoothstep(0.18, 0.54, v) * env * (0.72 + 0.28 * machLine);',
  '    hotMask = clamp(razorRim * 1.25 + secondEdge * 0.68 + leadHot * 0.55, 0.0, 1.5);',
  '  } else if (uElement < 1.5) {',
  '    // 1. MOC — Tam Trung Phong Dao: 3 luoi gio luc bao dan xoan lech quy dao + van la sac xe gio',
  '    float w1 = exp(-pow((v - 0.93) * 20.0, 2.0));',
  '    float track2 = 0.70 + 0.085 * sin(u * 11.0 - uTime * 10.0);',
  '    float w2 = exp(-pow((v - track2) * 16.0, 2.0));',
  '    float track3 = 0.44 - 0.075 * cos(u * 9.0 - uTime * 8.0);',
  '    float w3 = exp(-pow((v - track3) * 14.0, 2.0));',
  '    float blades = clamp(w1 * 1.15 + w2 * 0.92 + w3 * 0.72, 0.0, 1.35);',
  '    darkBody = uDark * 0.52;',
  '    midEnergy = mix(uSecondary * 0.9, uPrimary * 1.22, clamp(blades, 0.0, 1.0));',
  '    bodyAlpha = clamp((innerSoft * 0.46 + blades * 0.78) * env, 0.0, 1.0);',
  '    hotMask = clamp((w1 * 1.15 + w2 * 0.55) * env + leadHot * 0.45, 0.0, 1.45);',
  '  } else if (uElement < 2.5) {',
  '    // 2. THUY — Han Trieu Bang Nha: bien sau tham + mang song giao thoa + rang bang lanh',
  '    float c1 = abs(sin(u * 16.0 - uTime * 4.5 + n1 * 4.2));',
  '    float c2 = abs(cos(v * 13.0 - u * 7.0 - uTime * 3.6 + n2 * 2.5));',
  '    float caustic = pow(1.0 - min(c1, c2), 3.2);',
  '    darkBody = uDark * 0.58;',
  '    midEnergy = mix(uSecondary, uPrimary * 1.24, clamp(caustic * 0.9 + smoothstep(0.5, 0.95, v) * 0.65, 0.0, 1.0));',
  '    bodyAlpha = smoothstep(0.10, 0.46, v) * env * (0.78 + 0.22 * caustic);',
  '    hotMask = clamp(razorRim * 1.2 + caustic * smoothstep(0.55, 0.95, v) * env * 0.65 + leadHot * 0.5, 0.0, 1.5);',
  '  } else if (uElement < 3.5) {',
  '    // 3. HOA — Liet Viem Hac Khoi: bung khoi xem do den day + luoi lua do tham cuon xoan + mep vang nong chay',
  '    float swirl = fbm2(vec2(u * 8.5 - uTime * 8.2 + n1 * 1.8, v * 6.5 - uTime * 4.0));',
  '    float flameBand = smoothstep(0.42, 0.90, swirl * 0.62 + v * 0.52);',
  '    darkBody = uDark * 0.26;',
  '    midEnergy = mix(uSecondary * 0.95, uPrimary * 1.25, flameBand);',
  '    bodyAlpha = smoothstep(0.06, 0.34, v) * env * (0.90 + 0.10 * swirl);',
  '    hotMask = clamp(razorRim * 1.15 + pow(flameBand, 3.0) * env * 0.58 + leadHot * 0.45, 0.0, 1.45);',
  '  } else {',
  '    // 4. THO — Huyen Thach Dia Liet: 80% mang da bazan den nau ran nut + khe dung nham cam do sac manh (tach bach khoi Kim!)',
  '    float cellA = abs(vnoise(vec2(u * 13.0 - uTime * 1.0, v * 8.0)) * 2.0 - 1.0);',
  '    float cellB = abs(vnoise(vec2(u * 20.0 + 5.1, v * 12.5 + 2.3)) * 2.0 - 1.0);',
  '    float magmaCrack = pow(1.0 - min(cellA, cellB), 6.8) * smoothstep(0.14, 0.48, v);',
  '    darkBody = uDark * 0.32;',
  '    midEnergy = mix(uSecondary * 0.55, uPrimary * 1.38, clamp(magmaCrack * 1.6 + razorRim * 0.85, 0.0, 1.0));',
  '    bodyAlpha = smoothstep(0.08, 0.34, v) * env * 0.96;',
  '    hotMask = clamp(razorRim * 0.92 + magmaCrack * env * 1.25 + leadHot * 0.38, 0.0, 1.42);',
  '  }',
  '',
  '  // Ghep 3 tang mau: Loi Toi Tuong Phan -> Nang Luong Chinh -> Mep Luoi HDR (khong pha trang be bet)',
  '  float coreMix = smoothstep(0.16, 0.74, v);',
  '  vec3 bodyCol = mix(darkBody, midEnergy, coreMix);',
  '  vec3 edgeHotCol = mix(uPrimary * 1.25, uGlow, 0.68) * uEdgeBoost;',
  '',
  '  float finalAlpha = clamp(bodyAlpha * uOpacity, 0.0, 0.94);',
  '  float emissiveAmt = clamp(hotMask * uOpacity, 0.0, 1.35);',
  '  if (finalAlpha < 0.008 && emissiveAmt < 0.008) discard;',
  '',
  '  if (uIsAdditive > 0.5) {',
  '    vec3 addCol = mix(midEnergy, edgeHotCol, clamp(hotMask * 0.75, 0.0, 1.0));',
  '    float addA = clamp((bodyAlpha * 0.55 + hotMask * 0.85) * uOpacity, 0.0, 1.0);',
  '    gl_FragColor = vec4(addCol, addA);',
  '    #include <colorspace_fragment>',
  '  } else {',
  '    // Premultiplied Alpha (One, OneMinusSrcAlpha): rgb = nen_chan_sang * alpha + tia_sang_cong_them!',
  '    vec3 premulRgb = bodyCol * finalAlpha + edgeHotCol * (emissiveAmt * 0.72);',
  '    float coverAlpha = clamp(finalAlpha * 0.84 + emissiveAmt * 0.18, 0.0, 0.92);',
  '    gl_FragColor = vec4(premulRgb, coverAlpha);',
  '    #include <colorspace_fragment>',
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
  '  float core = exp(-d * d * 16.0);',
  '  float bladeX = exp(-abs(p.y) * 20.0) * (1.0 - smoothstep(0.05, 0.98, abs(p.x)));',
  '  float bladeY = exp(-abs(p.x) * 22.0) * (1.0 - smoothstep(0.05, 0.78, abs(p.y)));',
  '  float mask = clamp(core + bladeX * 0.92 + bladeY * 0.55, 0.0, 1.0);',
  '  vec3 col = mix(uColor * 1.15, uGlow * 1.25, core);',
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
  const segU = 54;
  const segV = 12;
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
    uCrown: { value: isAdditive ? 0.04 : 0.16 },
    uPrimary: { value: new THREE.Color(0x4fc9ff) },
    uSecondary: { value: new THREE.Color(0x1f6fb8) },
    uGlow: { value: new THREE.Color(0xbceeff) },
    uDark: { value: new THREE.Color(0x0d2238) },
    uHead: { value: 0.0 },
    uTail: { value: 0.0 },
    uErode: { value: 0.0 },
    uOpacity: { value: 0.0 },
    uTime: { value: 0.0 },
    uEdgeBoost: { value: 1.22 },
    uStreakFreq: { value: 14.0 },
    uIsAdditive: { value: isAdditive ? 1.0 : 0.0 },
    uElement: { value: 0.0 }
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
