// src/vfx/shaders/ps_gt_shaders.js
import * as THREE from 'three';

var _sharedGeos = null;

export function getPsGtGeos() {
  if (_sharedGeos) return _sharedGeos;

  var plane1 = new THREE.PlaneGeometry(1, 1);

  // Khoi da thien thach dang da dien nhon nhe
  var meteorGeo = new THREE.IcosahedronGeometry(0.35, 1);
  var pos = meteorGeo.attributes.position;
  var v = new THREE.Vector3();
  for (var i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    var n = Math.sin(v.x * 17.3 + v.y * 11.7) * Math.cos(v.z * 13.1);
    var scale = 1.0 + n * 0.16;
    v.multiplyScalar(scale);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  meteorGeo.computeVertexNormals();

  // Hinh non duoi thien thach: dinh o y=0, day o y=1 (keo dai nguoc huong roi)
  var trailConeGeo = new THREE.CylinderGeometry(0.32, 0.03, 1.0, 12, 1, true);
  trailConeGeo.translate(0, 0.5, 0);

  // Gai dat: day y=0, dinh nhon y=1
  var spikeGeo = new THREE.ConeGeometry(0.24, 1.0, 6, 3);
  spikeGeo.translate(0, 0.5, 0);
  var sPos = spikeGeo.attributes.position;
  for (var j = 0; j < sPos.count; j++) {
    v.fromBufferAttribute(sPos, j);
    if (v.y > 0.05 && v.y < 0.95) {
      var jitter = Math.sin(v.x * 19.0 + v.y * 13.0 + v.z * 23.0) * 0.05;
      v.x += jitter;
      v.z -= jitter * 0.7;
    }
    sPos.setXYZ(j, v.x, v.y, v.z);
  }
  spikeGeo.computeVertexNormals();

  _sharedGeos = {
    plane1: plane1,
    meteorGeo: meteorGeo,
    trailConeGeo: trailConeGeo,
    spikeGeo: spikeGeo
  };
  return _sharedGeos;
}

export function elementToIndex(element) {
  if (element === 'kim') return 0.0;
  if (element === 'moc') return 1.0;
  if (element === 'thuy') return 2.0;
  if (element === 'hoa') return 3.0;
  return 4.0;
}

export var SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// Lo sang dau gay / chop no (AdditiveBlending: khong nhan alpha 2 lan)
export var TIP_GLOW_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float core = 1.0 - smoothstep(0.0, 0.35, r);',
  '  float halo = 1.0 - smoothstep(0.0, 0.95, r);',
  '  float ang = atan(p.y, p.x) + uTime * 2.5;',
  '  float star = pow(abs(cos(ang * 2.0)), 6.0) * (1.0 - smoothstep(0.0, 0.9, r));',
  '  float mask = clamp(core * 0.8 + halo * 0.45 + star * 0.5, 0.0, 1.0);',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.65);',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Vong sang toa ra tren mat dat khi no (AdditiveBlending)
// uDouble: 0 = vong don (nhip 1-2), 1 = vong kep song chan ro (nhip 3)
export var IMPACT_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uProgress;',
  'uniform float uDouble;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float a = atan(p.y, p.x);',
  '  float edge = 1.0 - smoothstep(0.92, 1.0, r);',
  '  float rad1 = mix(0.22, 0.90, uProgress);',
  '  float w1 = mix(0.16, 0.07, uProgress);',
  '  float ring1 = smoothstep(rad1 - w1, rad1, r) * (1.0 - smoothstep(rad1, rad1 + w1 * 0.7, r));',
  '  float rays = (0.7 + 0.3 * sin(a * 12.0)) * ring1;',
  '  float innerFill = (1.0 - smoothstep(0.0, rad1, r)) * 0.25 * (1.0 - uProgress);',
  '  float mask = clamp(rays * 0.95 + innerFill, 0.0, 1.0);',
  '  if (uDouble > 0.5) {',
  '    float rad2 = mix(0.10, 0.68, uProgress);',
  '    float w2 = mix(0.14, 0.06, uProgress);',
  '    float ring2 = smoothstep(rad2 - w2, rad2, r) * (1.0 - smoothstep(rad2, rad2 + w2 * 0.7, r));',
  '    mask = clamp(mask + ring2 * 0.85, 0.0, 1.0);',
  '  }',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(ring1 + 0.35, 0.0, 1.0));',
  '  col = mix(col, uGlow, ring1 * 0.55);',
  '  gl_FragColor = vec4(col, mask * edge * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Cong goi thien thach: uPattern 0 = xoan linh khong, 1 = hoa van trong dong Dong Son Chim Lac 12 tia
export var PORTAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'uniform float uPattern;',
  'varying vec2 vUv;',
  '',
  'float lacBirdMask(float r, float a) {',
  '  float sector = mod(a + 3.14159265, 1.5707963) - 0.7853981;',
  '  float sweepR = 0.70 + abs(sector) * 0.14;',
  '  float wingSpan = 1.0 - smoothstep(0.28, 0.48, abs(sector));',
  '  float wingBand = (1.0 - smoothstep(0.0, 0.032, abs(r - sweepR))) * wingSpan;',
  '  float bodyAxis = 1.0 - smoothstep(0.0, 0.045, abs(sector + (r - 0.70) * 0.55));',
  '  float bodyLen = smoothstep(0.59, 0.64, r) * (1.0 - smoothstep(0.78, 0.82, r));',
  '  return clamp(wingBand + bodyAxis * bodyLen, 0.0, 1.0);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float outerEdge = 1.0 - smoothstep(0.88, 1.0, r);',
  '  float mask = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (uPattern < 0.5) {',
  '    float swirl = pow(sin(a * 4.0 - r * 11.0 + uTime * 9.0) * 0.5 + 0.5, 2.2);',
  '    float outerRing = smoothstep(0.78, 0.84, r) * (1.0 - smoothstep(0.87, 0.94, r));',
  '    float ring = smoothstep(0.26, 0.58, r) * (1.0 - smoothstep(0.72, 0.95, r));',
  '    float star8 = pow(abs(cos(a * 4.0 + uTime * 3.0)), 10.0) * (1.0 - smoothstep(0.15, 0.78, r));',
  '    float center = 1.0 - smoothstep(0.0, 0.34, r);',
  '    mask = clamp(outerRing * 0.85 + ring * (0.28 + 0.72 * swirl) + star8 * 0.55 + center * 0.68, 0.0, 1.0) * outerEdge;',
  '    col = mix(uSecondary * 0.65, uPrimary, clamp(swirl + outerRing, 0.0, 1.0));',
  '    col = mix(col, uGlow, clamp(center * 0.75 + outerRing * 0.55 + star8 * 0.5, 0.0, 1.0));',
  '  } else {',
  '    float rotA = a + uTime * 1.4;',
  '    float ring1 = smoothstep(0.83, 0.87, r) * (1.0 - smoothstep(0.90, 0.95, r));',
  '    float ring2 = smoothstep(0.53, 0.56, r) * (1.0 - smoothstep(0.59, 0.62, r));',
  '    float teeth = step(0.08, sin(rotA * 28.0)) * smoothstep(0.77, 0.80, r) * (1.0 - smoothstep(0.81, 0.83, r));',
  '    float birds = lacBirdMask(r, rotA - uTime * 2.4);',
  '    float rays12 = pow(abs(cos(rotA * 6.0)), 9.0) * smoothstep(0.14, 0.24, r) * (1.0 - smoothstep(0.46, 0.53, r));',
  '    float core = 1.0 - smoothstep(0.0, 0.20, r);',
  '    mask = clamp(ring1 * 0.95 + ring2 * 0.8 + teeth * 0.6 + birds * 0.96 + rays12 * 0.85 + core * 0.72, 0.0, 1.0) * outerEdge;',
  '    col = mix(uSecondary * 0.7, uPrimary, clamp(ring1 + rays12 + birds, 0.0, 1.0));',
  '    col = mix(col, uGlow, clamp(core * 0.75 + birds * 0.7 + rays12 * 0.55, 0.0, 1.0));',
  '  }',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Dau tren dat: uMode 0 = vong ngam, 1 = vet chay/nut co vien sang, 2 = vet nut gai dat
export var GROUND_DECAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uDark;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'uniform float uMode;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float edge = 1.0 - smoothstep(0.90, 1.0, r);',
  '  float mask = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (uMode < 0.5) {',
  '    float outer = smoothstep(0.78, 0.84, r) * (1.0 - smoothstep(0.88, 0.94, r));',
  '    float inner = smoothstep(0.32, 0.37, r) * (1.0 - smoothstep(0.41, 0.46, r));',
  '    float tick = step(0.15, sin(a * 12.0 + uTime * 3.5)) * smoothstep(0.68, 0.73, r) * (1.0 - smoothstep(0.74, 0.78, r));',
  '    float crossHair = pow(abs(cos(a * 2.0)), 18.0) * smoothstep(0.38, 0.48, r) * (1.0 - smoothstep(0.72, 0.82, r));',
  '    float darkWell = (1.0 - smoothstep(0.0, 0.86, r)) * 0.34;',
  '    float bright = clamp(outer * 0.85 + tick * 0.65 + inner * 0.7 + crossHair * 0.65, 0.0, 1.0);',
  '    mask = clamp(darkWell + bright, 0.0, 1.0) * edge;',
  '    col = mix(uDark * 0.55, uPrimary, bright);',
  '  } else if (uMode < 1.5) {',
  '    float crack = pow(abs(sin(a * 7.0 + sin(r * 10.0) * 0.45)), 12.0) * (1.0 - smoothstep(0.10, 0.90, r));',
  '    float rim = smoothstep(0.68, 0.78, r) * (1.0 - smoothstep(0.82, 0.92, r));',
  '    float scorch = 1.0 - smoothstep(0.0, 0.86, r);',
  '    float glowLines = clamp(crack * 1.05 + rim * 0.85, 0.0, 1.0);',
  '    mask = clamp(scorch * 0.72 + glowLines * 0.95, 0.0, 1.0) * edge;',
  '    col = mix(uDark * 0.42, uSecondary * 0.55, scorch * 0.45);',
  '    col = mix(col, uPrimary * 1.15, glowLines);',
  '  } else {',
  '    float c1 = pow(abs(sin(a * 6.0 + sin(r * 9.0) * 0.45)), 16.0);',
  '    float c2 = pow(abs(sin(a * 11.0 - r * 3.5)), 20.0);',
  '    float ring = smoothstep(0.70, 0.77, r) * (1.0 - smoothstep(0.80, 0.89, r));',
  '    float center = 1.0 - smoothstep(0.0, 0.62, r);',
  '    float cracks = clamp((c1 + c2 * 0.65) * (1.0 - smoothstep(0.08, 0.92, r)), 0.0, 1.0);',
  '    mask = clamp(cracks * 0.95 + ring * 0.65 + center * 0.62, 0.0, 1.0) * edge;',
  '    col = mix(uDark * 0.45, uPrimary * 1.12, clamp(cracks * 0.92 + ring * 0.65, 0.0, 1.0));',
  '  }',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Khoi thien thach: doi chat lieu ro 5 he Ngu Hanh theo uElement (0 kim, 1 moc, 2 thuy, 3 hoa, 4 tho)
export var METEOR_VERT = [
  'varying vec3 vNormal;',
  'varying vec3 vPos;',
  'varying vec3 vViewDir;',
  'void main() {',
  '  vPos = position;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  vViewDir = normalize(-mvPos.xyz);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export var METEOR_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uElement;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'varying vec3 vNormal;',
  'varying vec3 vPos;',
  'varying vec3 vViewDir;',
  'void main() {',
  '  vec3 n = normalize(vNormal);',
  '  vec3 v = normalize(vViewDir);',
  '  float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);',
  '  float light = clamp(dot(n, normalize(vec3(0.42, 0.85, 0.35))) * 0.5 + 0.5, 0.0, 1.0);',
  '  float pat = sin(vPos.x * 18.0 + uTime * 3.5) * cos(vPos.y * 17.0 - vPos.z * 14.0);',
  '  vec3 col = mix(uDark * 0.55, uSecondary, light);',
  '  if (uElement < 0.5) {',
  '    float spec = pow(light, 7.0);',
  '    float ridge = smoothstep(0.55, 0.92, abs(pat));',
  '    col = mix(uDark * 0.65, uPrimary, pow(light, 1.3) * 0.9);',
  '    col = mix(col, uGlow, clamp(spec * 0.85 + ridge * 0.35 + fresnel * 0.55, 0.0, 1.0));',
  '  } else if (uElement < 1.5) {',
  '    float vine = 1.0 - smoothstep(0.0, 0.24, abs(pat));',
  '    col = mix(uDark * 0.45, uSecondary * 0.65, light * 0.75);',
  '    col = mix(col, uPrimary, clamp(vine * 0.92 + fresnel * 0.55, 0.0, 1.0));',
  '    col = mix(col, uGlow, vine * fresnel * 0.7);',
  '  } else if (uElement < 2.5) {',
  '    float facet = smoothstep(0.18, 0.78, abs(pat));',
  '    float spec = pow(light, 9.0);',
  '    col = mix(uDark * 0.55, uPrimary, clamp(light * 0.55 + facet * 0.5, 0.0, 1.0));',
  '    col = mix(col, uGlow, clamp(fresnel * 0.78 + spec * 0.75, 0.0, 1.0));',
  '  } else if (uElement < 3.5) {',
  '    float magma = smoothstep(0.12, 0.62, pat);',
  '    col = mix(uDark * 0.38, uSecondary * 0.5, light * 0.45);',
  '    col = mix(col, uPrimary * 1.15, clamp(magma * 0.92 + fresnel * 0.48, 0.0, 1.0));',
  '    col = mix(col, uGlow, clamp(magma * magma * 0.75 + magma * fresnel * 0.5, 0.0, 1.0));',
  '  } else {',
  '    float fissure = 1.0 - smoothstep(0.0, 0.20, abs(pat));',
  '    vec3 basalt = mix(uDark * 0.35, uDark * 0.95, pow(light, 1.4));',
  '    col = mix(basalt, uPrimary * 1.18, clamp(fissure * 0.95 + fresnel * 0.32, 0.0, 1.0));',
  '    col = mix(col, uGlow, fissure * fissure * 0.72);',
  '  }',
  '  gl_FragColor = vec4(col, uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Duoi vet sang thien thach
export var TRAIL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'uniform float uElement;',
  'varying vec2 vUv;',
  'void main() {',
  '  float y = vUv.y;',
  '  float headFade = smoothstep(0.0, 0.10, y);',
  '  float tailFade = 1.0 - smoothstep(0.12, 1.0, y);',
  '  float freq = uElement < 0.5 ? 14.0 : (uElement < 1.5 ? 10.0 : (uElement < 2.5 ? 12.0 : (uElement < 3.5 ? 7.0 : 6.0)));',
  '  float streak = pow(sin(vUv.x * 6.28318 * freq + y * 7.0 - uTime * 22.0) * 0.5 + 0.5, 1.6);',
  '  float core = 1.0 - smoothstep(0.0, 0.42, y);',
  '  float mask = headFade * tailFade * tailFade * (0.35 + 0.65 * streak);',
  '  vec3 col = mix(uSecondary * 0.75, uPrimary, clamp(tailFade + streak * 0.35, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(core * 0.65 + streak * core * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Gai dat: than da ong/bazan den sam co khoi canh ro, khe nut dung nham va chop nhon phat sang sac
export var SPIKE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uAlpha;',
  'varying vec3 vNormal;',
  'varying vec3 vPos;',
  'varying vec3 vViewDir;',
  'void main() {',
  '  vec3 n = normalize(vNormal);',
  '  vec3 v = normalize(vViewDir);',
  '  float light = clamp(dot(n, normalize(vec3(0.45, 0.82, 0.35))) * 0.5 + 0.5, 0.0, 1.0);',
  '  float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5);',
  '  float tipGlow = smoothstep(0.70, 0.99, vPos.y);',
  '  float ridge = smoothstep(0.72, 0.97, abs(sin(atan(vPos.z, vPos.x) * 3.0)));',
  '  float baseVein = (1.0 - smoothstep(0.0, 0.34, vPos.y)) * smoothstep(0.42, 0.88, sin(vPos.x * 26.0 + vPos.z * 26.0));',
  '  vec3 rockBody = mix(uDark * 0.38, uDark * 1.15, pow(light, 1.25));',
  '  float veinMask = clamp(tipGlow * 0.78 + fresnel * 0.42 + ridge * 0.32 + baseVein * 0.82, 0.0, 1.0);',
  '  vec3 col = mix(rockBody, uPrimary * 1.08, veinMask);',
  '  col = mix(col, uGlow, clamp(tipGlow * 0.55 + baseVein * 0.38, 0.0, 0.75));',
  '  float groundSoft = smoothstep(0.0, 0.06, vPos.y);',
  '  gl_FragColor = vec4(col, uAlpha * groundSoft);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
