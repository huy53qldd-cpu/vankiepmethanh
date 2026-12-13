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

// Cong goi thien thach: uPattern 0 = xoan nho, 1 = hoa van trong dong Dong Son
export var PORTAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'uniform float uTime;',
  'uniform float uPattern;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float a = atan(p.y, p.x);',
  '  float outerEdge = 1.0 - smoothstep(0.88, 1.0, r);',
  '  float mask = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (uPattern < 0.5) {',
  '    float swirl = sin(a * 4.0 - r * 10.0 + uTime * 8.0) * 0.5 + 0.5;',
  '    float ring = smoothstep(0.35, 0.65, r) * (1.0 - smoothstep(0.75, 0.96, r));',
  '    float center = 1.0 - smoothstep(0.0, 0.45, r);',
  '    mask = (ring * (0.45 + 0.55 * swirl) + center * 0.5) * outerEdge;',
  '    col = mix(uSecondary, uPrimary, swirl);',
  '    col = mix(col, uGlow, center * 0.55);',
  '  } else {',
  '    float rotA = a + uTime * 1.4;',
  '    float ring1 = smoothstep(0.80, 0.84, r) * (1.0 - smoothstep(0.88, 0.93, r));',
  '    float ring2 = smoothstep(0.55, 0.58, r) * (1.0 - smoothstep(0.61, 0.65, r));',
  '    float teeth = step(0.0, sin(rotA * 24.0)) * smoothstep(0.65, 0.69, r) * (1.0 - smoothstep(0.76, 0.80, r));',
  '    float rays = pow(abs(cos(rotA * 6.0)), 8.0) * smoothstep(0.15, 0.25, r) * (1.0 - smoothstep(0.50, 0.57, r));',
  '    float core = 1.0 - smoothstep(0.0, 0.22, r);',
  '    mask = clamp(ring1 * 0.9 + ring2 * 0.75 + teeth * 0.55 + rays * 0.8 + core * 0.6, 0.0, 1.0) * outerEdge;',
  '    col = mix(uSecondary, uPrimary, clamp(ring1 + rays, 0.0, 1.0));',
  '    col = mix(col, uGlow, core * 0.55);',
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
  '  float a = atan(p.y, p.x);',
  '  float edge = 1.0 - smoothstep(0.90, 1.0, r);',
  '  float mask = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (uMode < 0.5) {',
  '    float outer = smoothstep(0.76, 0.84, r) * (1.0 - smoothstep(0.88, 0.95, r));',
  '    float inner = smoothstep(0.32, 0.38, r) * (1.0 - smoothstep(0.42, 0.48, r));',
  '    float tick = step(0.2, sin(a * 8.0 + uTime * 3.0)) * outer;',
  '    float fill = (1.0 - smoothstep(0.0, 0.85, r)) * 0.16;',
  '    mask = clamp(outer * 0.55 + tick * 0.35 + inner * 0.45 + fill, 0.0, 1.0) * edge;',
  '    col = mix(uSecondary, uPrimary, outer + inner);',
  '  } else if (uMode < 1.5) {',
  '    float crack = pow(abs(sin(a * 7.0 + r * 5.0)), 8.0) * (1.0 - smoothstep(0.12, 0.92, r));',
  '    float rim = smoothstep(0.66, 0.78, r) * (1.0 - smoothstep(0.82, 0.93, r));',
  '    float scorch = 1.0 - smoothstep(0.0, 0.84, r);',
  '    float glowLines = clamp(crack * 0.95 + rim * 0.85, 0.0, 1.0);',
  '    mask = clamp(scorch * 0.55 + glowLines * 0.9, 0.0, 1.0) * edge;',
  '    col = mix(uDark, uSecondary, scorch * 0.45);',
  '    col = mix(col, uPrimary, glowLines);',
  '  } else {',
  '    float c1 = pow(abs(sin(a * 6.0 + sin(r * 9.0) * 0.4)), 14.0);',
  '    float c2 = pow(abs(sin(a * 11.0 - r * 3.0)), 18.0);',
  '    float ring = smoothstep(0.68, 0.76, r) * (1.0 - smoothstep(0.80, 0.90, r));',
  '    float center = 1.0 - smoothstep(0.0, 0.55, r);',
  '    float cracks = clamp((c1 + c2 * 0.6) * (1.0 - smoothstep(0.1, 0.92, r)), 0.0, 1.0);',
  '    mask = clamp(cracks * 0.9 + ring * 0.55 + center * 0.4, 0.0, 1.0) * edge;',
  '    col = mix(uDark, uPrimary, cracks * 0.75 + ring * 0.55);',
  '  }',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Khoi thien thach: doi chat lieu theo uElement (0 kim, 1 moc, 2 thuy, 3 hoa)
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
  '  float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0), 2.0);',
  '  float light = clamp(dot(normalize(vNormal), normalize(vec3(0.4, 0.85, 0.35))) * 0.5 + 0.5, 0.0, 1.0);',
  '  float pat = sin(vPos.x * 16.0 + uTime * 3.0) * cos(vPos.y * 16.0 - vPos.z * 12.0);',
  '  vec3 col = mix(uDark, uSecondary, light);',
  '  if (uElement < 0.5) {',
  '    float spec = pow(light, 5.0);',
  '    col = mix(uSecondary, uPrimary, light * 0.85);',
  '    col = mix(col, uGlow, clamp(spec * 0.7 + fresnel * 0.45, 0.0, 1.0));',
  '  } else if (uElement < 1.5) {',
  '    float vein = smoothstep(0.35, 0.75, pat);',
  '    col = mix(uDark, uSecondary, light * 0.7);',
  '    col = mix(col, uPrimary, vein * 0.85 + fresnel * 0.5);',
  '  } else if (uElement < 2.5) {',
  '    float facet = smoothstep(0.1, 0.7, abs(pat));',
  '    col = mix(uSecondary, uPrimary, clamp(light * 0.6 + facet * 0.4, 0.0, 1.0));',
  '    col = mix(col, uGlow, fresnel * 0.65);',
  '  } else {',
  '    float magma = smoothstep(0.15, 0.65, pat);',
  '    col = mix(uDark, uSecondary, light * 0.5);',
  '    col = mix(col, uPrimary, magma * 0.85 + fresnel * 0.4);',
  '    col = mix(col, uGlow, magma * fresnel * 0.6);',
  '  }',
  '  gl_FragColor = vec4(col, uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Duoi vet sang thien thach (AdditiveBlending)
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
  '  float headFade = smoothstep(0.0, 0.12, y);',
  '  float tailFade = 1.0 - smoothstep(0.15, 1.0, y);',
  '  float freq = uElement < 0.5 ? 14.0 : (uElement < 2.5 ? 9.0 : 6.0);',
  '  float streak = sin(vUv.x * 6.28318 * freq + y * 5.0 - uTime * 18.0) * 0.5 + 0.5;',
  '  float core = 1.0 - smoothstep(0.0, 0.45, y);',
  '  float mask = headFade * tailFade * (0.45 + 0.55 * streak);',
  '  vec3 col = mix(uSecondary, uPrimary, tailFade);',
  '  col = mix(col, uGlow, core * 0.45);',
  '  gl_FragColor = vec4(col, mask * uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Gai dat: than da ong/bazan toi co khoi canh ro, chi khe nut chan da va chop nhon phat sang (khong chay trang)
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
  '  float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);',
  '  float tipGlow = smoothstep(0.74, 0.99, vPos.y);',
  '  float ridge = smoothstep(0.68, 0.96, abs(sin(atan(vPos.z, vPos.x) * 3.0)));',
  '  float baseVein = (1.0 - smoothstep(0.0, 0.28, vPos.y)) * smoothstep(0.38, 0.85, sin(vPos.x * 24.0 + vPos.z * 24.0));',
  '  vec3 rockBody = mix(uDark * 0.55, uSecondary * 0.68, pow(light, 1.15));',
  '  float veinMask = clamp(tipGlow * 0.68 + fresnel * 0.38 + ridge * 0.22 + baseVein * 0.65, 0.0, 1.0);',
  '  vec3 col = mix(rockBody, uPrimary * 0.92, veinMask);',
  '  col = mix(col, uGlow, clamp(tipGlow * 0.42 + baseVein * 0.25, 0.0, 0.55));',
  '  float groundSoft = smoothstep(0.0, 0.06, vPos.y);',
  '  gl_FragColor = vec4(col, uAlpha * groundSoft);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');
