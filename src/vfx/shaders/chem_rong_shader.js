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
  '  float n1 = fbm2(vec2(u * 4.2 - uTime * 3.4, v * (uStreakFreq * 0.42)));',
  '  float n2 = vnoise(vec2(u * 8.5 - uTime * 5.2, v * (uStreakFreq * 0.72) + 2.7));',
  '',
  '  // Chuẩn Lụa Khí Động Học Bán Trong Suốt (Silky Laminar Aero-Ribbon): mép ngoài bo mượt 100% không răng cưa bậc thang!',
  '  float outerLimit = 0.985;',
  '  if (uElement > 2.5 && uElement < 3.5) {',
  '    float flameWave = sin(u * 9.0 - uTime * 11.0) * 0.018 + (n1 - 0.5) * 0.032;',
  '    outerLimit = 0.965 + flameWave;',
  '  }',
  '',
  '  float headMask = 1.0 - smoothstep(uHead - 0.075, uHead + 0.012, u);',
  '  float tailWave = (n1 - 0.5) * 0.14;',
  '  float tailMask = smoothstep(uTail - 0.28, uTail + 0.06, u + tailWave);',
  '  float tipMask = smoothstep(0.0, 0.085, u) * (1.0 - smoothstep(0.915, 1.0, u));',
  '  float innerSoft = smoothstep(0.03, 0.52, v);',
  '  float outerCrisp = 1.0 - smoothstep(max(0.78, outerLimit - 0.032), outerLimit, v);',
  '',
  '  float erodeField = v * 0.52 + n1 * 0.36 + n2 * 0.12;',
  '  float erodeThresh = uErode * 0.96;',
  '  float erodeMask = smoothstep(erodeThresh - 0.06, erodeThresh + 0.26, erodeField);',
  '',
  '  float env = headMask * tailMask * tipMask * outerCrisp * erodeMask;',
  '  if (env < 0.006) discard;',
  '',
  '  float edgeDist = max(0.0, outerLimit - v);',
  '  float razorRim = exp(-edgeDist * 28.0) * env;',
  '  float leadHot = exp(-max(0.0, uHead - u) * 7.2) * env;',
  '',
  '  // 3 sợi vân gió tầng khí động học mượt như lụa (0% khói đen đục, 0% răng cưa)',
  '  float rib1 = exp(-pow((v - 0.94) * 26.0, 2.0));',
  '  float rib2 = exp(-pow((v - (0.75 + 0.022 * sin(u * 10.0 - uTime * 8.5))) * 17.0, 2.0));',
  '  float rib3 = exp(-pow((v - (0.50 - 0.022 * cos(u * 7.5 - uTime * 6.5))) * 12.5, 2.0));',
  '  float silkFlow = clamp(rib1 * 1.12 + rib2 * 0.62 + rib3 * 0.34, 0.0, 1.42);',
  '',
  '  vec3 deepTint = mix(uSecondary * 0.72, uPrimary * 0.85, 0.35);',
  '  vec3 midEnergy = mix(uSecondary * 1.04, uPrimary * 1.24, clamp(smoothstep(0.18, 0.92, v) + rib2 * 0.32, 0.0, 1.0));',
  '  float bodyAlpha = pow(innerSoft, 1.35) * env * 0.74;',
  '  float hotMask = clamp(razorRim * 1.20 + silkFlow * env * 0.58 + leadHot * 0.46, 0.0, 1.48);',
  '',
  '  if (uElement < 0.5) {',
  '    // 0. KIM — Lụa Kim Quang Bạch Kim Sắc Lẹm: 2 sống kiếm song song + ánh vàng kim trong trẻo',
  '    float twinBlade = exp(-pow((v - 0.80) * 22.0, 2.0)) * env;',
  '    float shimmer = 0.86 + 0.14 * sin(u * 14.0 - uTime * 9.0);',
  '    deepTint = uSecondary * 0.78;',
  '    midEnergy = mix(uSecondary * 1.05, uPrimary * 1.26, clamp(smoothstep(0.24, 0.92, v) * shimmer, 0.0, 1.0));',
  '    bodyAlpha = pow(innerSoft, 1.4) * env * 0.70;',
  '    hotMask = clamp(razorRim * 1.28 + twinBlade * 0.66 + silkFlow * env * 0.38 + leadHot * 0.52, 0.0, 1.5);',
  '  } else if (uElement < 1.5) {',
  '    // 1. MỘC — Lụa Thanh Phong Ngọc Bích: 3 dải lụa gió đan mượt',
  '    float w2 = exp(-pow((v - (0.71 + 0.055 * sin(u * 9.5 - uTime * 9.5))) * 16.0, 2.0));',
  '    float w3 = exp(-pow((v - (0.46 - 0.048 * cos(u * 8.0 - uTime * 7.5))) * 13.5, 2.0));',
  '    float windSilk = clamp(rib1 * 1.15 + w2 * 0.82 + w3 * 0.52, 0.0, 1.4);',
  '    deepTint = uSecondary * 0.74;',
  '    midEnergy = mix(uSecondary, uPrimary * 1.24, clamp(windSilk * 0.78 + v * 0.28, 0.0, 1.0));',
  '    bodyAlpha = clamp((pow(innerSoft, 1.35) * 0.52 + windSilk * 0.42) * env, 0.0, 0.86);',
  '    hotMask = clamp(razorRim * 1.18 + windSilk * env * 0.62 + leadHot * 0.46, 0.0, 1.46);',
  '  } else if (uElement < 2.5) {',
  '    // 2. THỦY — Lụa Khí Điện Lam (Electric Cyan-Blue Laminar Ribbon chuẩn Clip Giáo)',
  '    deepTint = uSecondary * 0.76;',
  '    midEnergy = mix(uSecondary * 1.08, uPrimary * 1.30, clamp(smoothstep(0.18, 0.92, v) + rib2 * 0.36, 0.0, 1.0));',
  '    bodyAlpha = pow(smoothstep(0.04, 0.84, v), 1.42) * env * 0.76;',
  '    hotMask = clamp(razorRim * 1.24 + silkFlow * env * 0.64 + leadHot * 0.50, 0.0, 1.50);',
  '  } else if (uElement < 3.5) {',
  '    // 3. HỎA — Lụa Hỏa Vũ Lưu Ly: dải lửa cam hồng bán trong suốt rực rỡ (xóa sạch khói đen đục)',
  '    float fireSilk = smoothstep(0.32, 0.92, n1 * 0.42 + v * 0.66);',
  '    deepTint = uSecondary * 0.75;',
  '    midEnergy = mix(uSecondary * 1.06, uPrimary * 1.28, fireSilk);',
  '    bodyAlpha = pow(innerSoft, 1.30) * env * 0.76;',
  '    hotMask = clamp(razorRim * 1.20 + silkFlow * env * 0.52 + pow(fireSilk, 2.4) * env * 0.48 + leadHot * 0.48, 0.0, 1.48);',
  '  } else {',
  '    // 4. THỔ — Lụa Hổ Phách Lưu Kim: vân mạch tinh thể vàng hổ phách mượt mà, trong sáng',
  '    float crystalVein = pow(0.5 + 0.5 * sin(u * 13.0 - v * 5.5 - uTime * 5.0 + n1 * 2.4), 3.2) * smoothstep(0.22, 0.90, v);',
  '    deepTint = uSecondary * 0.72;',
  '    midEnergy = mix(uSecondary * 0.98, uPrimary * 1.30, clamp(crystalVein * 0.85 + smoothstep(0.3, 0.92, v) * 0.65, 0.0, 1.0));',
  '    bodyAlpha = pow(innerSoft, 1.35) * env * 0.76;',
  '    hotMask = clamp(razorRim * 1.16 + crystalVein * env * 0.75 + silkFlow * env * 0.42 + leadHot * 0.45, 0.0, 1.46);',
  '  }',
  '',
  '  // Lụa Khí Bán Trong Suốt: coverAlpha thấp (0.48) để nhìn xuyên thấu nền sàn đá, đồng thời viền lưỡi phát sáng sắc lẹm!',
  '  float coreMix = smoothstep(0.14, 0.78, v);',
  '  vec3 bodyCol = mix(deepTint, midEnergy, coreMix);',
  '  vec3 edgeHotCol = mix(uPrimary * 1.24, uGlow, 0.66) * uEdgeBoost;',
  '',
  '  float finalAlpha = clamp(bodyAlpha * uOpacity, 0.0, 0.78);',
  '  float emissiveAmt = clamp(hotMask * uOpacity, 0.0, 1.38);',
  '  if (finalAlpha < 0.006 && emissiveAmt < 0.006) discard;',
  '',
  '  if (uIsAdditive > 0.5) {',
  '    vec3 addCol = mix(midEnergy, edgeHotCol, clamp(hotMask * 0.75, 0.0, 1.0));',
  '    float addA = clamp((bodyAlpha * 0.50 + hotMask * 0.86) * uOpacity, 0.0, 1.0);',
  '    gl_FragColor = vec4(addCol, addA);',
  '    #include <colorspace_fragment>',
  '  } else {',
  '    vec3 premulRgb = bodyCol * (finalAlpha * 0.76) + edgeHotCol * (emissiveAmt * 0.74);',
  '    float coverAlpha = clamp(finalAlpha * 0.48 + emissiveAmt * 0.14, 0.0, 0.68);',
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
  const segU = 84;
  const segV = 16;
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
