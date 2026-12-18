// src/vfx/effects/ds_gi_attack3.js
// Truong Thuong Nhip 3 — Phi Khong Lon Thuong Xuyen Van (Clip Giao 00:16 -> 00:19 & 00:37):
// - Pha Charge (0..windup, nhao lon Toan Tu 360° tren khong): Dai Lua Khi Dong Hoc Ban Trong Suot (Silky Laminar Aero-Ribbon)
//   bam truc tiep luoi thuong 3D (ctx.sampleBlade) ve vong hao quang xanh blue tren khong trung!
// - Pha Burst (dap tan Cung Bo dam song thu 5.2m): Ao Khi Xuyen Pha Da Luoi (Multi-Tongue Spearhead Plasma Sheath) om khit mui giao 3D
//   + Tia Laser Loi Sieu Thanh + Luong Khi Xoan Kep Thanh Thoat + 3 Vong Song Nen Sieu Thanh!

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';
import { SLASH_VERT, SLASH_FRAG } from '../shaders/ds_rx_shaders.js';

var Z_AXIS = new THREE.Vector3(0, 0, 1);
var AIR_SEG = 48;

var sharedSheathConeGeo = null;
var sharedSheathFinsGeo = null;
var sharedSheathMat = null;
var sharedCoreLaserGeo = null;
var sharedSlipGeo = null;
var sharedSlipMat = null;
var sharedRingGeo = null;
var sharedRingMat = null;
var sharedEndBurstGeo = null;
var sharedEndBurstMat = null;

var SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

var INSTANCED_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

var SHEATH_HEAVY_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uHot;',
  'varying vec2 vUv;',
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
  'void main() {',
  '  float n = vnoise(vec2(vUv.x * 11.0, vUv.y * 7.0 + uTime * 26.0));',
  '  float t1 = 0.5 + 0.5 * sin(vUv.x * 50.2655 + vUv.y * 6.5 + uTime * 34.0);',
  '  float t2 = 0.5 + 0.5 * cos(vUv.x * 31.4159 - vUv.y * 5.0 + uTime * 24.0);',
  '  float tongues = pow(clamp(t1 * 0.62 + t2 * 0.48, 0.0, 1.0), 1.45);',
  '  float tailCut = smoothstep(0.02, 0.56, vUv.y + (tongues - 0.32) * 0.40 + (n - 0.5) * 0.18);',
  '  float tipPinch = 1.0 - smoothstep(0.95, 1.0, vUv.y);',
  '  float tipCore = smoothstep(0.46, 0.96, vUv.y);',
  '  float alpha = clamp(tailCut * tipPinch * (0.4 + 0.72 * tongues) * uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary * 1.08, uPrimary * 1.38, smoothstep(0.1, 0.76, vUv.y));',
  '  col = mix(col, uGlow * 1.36, clamp(tipCore * (0.65 + 0.35 * uHot) + pow(tongues, 2.6) * 0.3, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

var SLIP_HEAVY_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float tailFade = pow(smoothstep(0.0, 0.22, vUv.y), 1.25);',
  '  float headFade = 1.0 - smoothstep(0.86, 1.0, vUv.y);',
  '  float env = tailFade * headFade;',
  '  if (env < 0.006) discard;',
  '  float s1 = 0.5 + 0.5 * sin(vUv.x * 25.1327 + vUv.y * 9.0 - uTime * 38.0);',
  '  float s2 = 0.5 + 0.5 * sin(vUv.x * 43.9823 - vUv.y * 7.5 - uTime * 46.0);',
  '  float ribbon = pow(clamp(s1 * 0.6 + s2 * 0.4, 0.0, 1.0), 1.85);',
  '  float alpha = clamp((0.20 + 0.78 * ribbon) * env * uOpacity, 0.0, 0.86);',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary * 1.08, uPrimary * 1.34, ribbon);',
  '  col = mix(col, uGlow * 1.28, smoothstep(0.55, 0.96, vUv.y) * ribbon * 0.72);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

var RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float band = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.56, 1.0, vUv.y));',
  '  float rim = smoothstep(0.16, 0.4, vUv.y) * (1.0 - smoothstep(0.4, 0.7, vUv.y));',
  '  float alpha = band * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.3, 0.35 + 0.65 * band);',
  '  col = mix(col, uGlow * 1.25, rim * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

var END_BURST_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float d = length(p);',
  '  float ang = atan(p.y, p.x);',
  '  float rays = pow(max(0.0, cos(ang * 4.0)), 5.0) * (1.0 - smoothstep(0.04, 0.49, d));',
  '  float ringR = 0.12 + uProgress * 0.32;',
  '  float ring = 1.0 - smoothstep(0.0, 0.05, abs(d - ringR));',
  '  float core = 1.0 - smoothstep(0.0, 0.19, d);',
  '  float alpha = clamp(core + rays * 0.85 + ring * 0.72, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.28, clamp(ring + rays, 0.0, 1.0));',
  '  col = mix(col, uGlow * 1.25, core * 0.75);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function buildAirRibbonGeo(segs) {
  var positions = new Float32Array((segs + 1) * 2 * 3);
  var uvs = new Float32Array((segs + 1) * 2 * 2);
  var indices = [];
  for (var i = 0; i <= segs; i++) {
    var t = i / segs;
    var uIdx = i * 4;
    uvs[uIdx] = t;
    uvs[uIdx + 1] = 0.0;
    uvs[uIdx + 2] = t;
    uvs[uIdx + 3] = 1.0;
  }
  for (var j = 0; j < segs; j++) {
    var a = j * 2;
    var b = a + 1;
    var c = a + 2;
    var d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  var geo = new THREE.BufferGeometry();
  var posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function getSheathConeGeometry() {
  if (sharedSheathConeGeo) return sharedSheathConeGeo;
  var geo = new THREE.CylinderGeometry(0.015, 0.355, 1.48, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -0.64);
  sharedSheathConeGeo = geo;
  return sharedSheathConeGeo;
}

function getSheathFinsGeometry() {
  if (sharedSheathFinsGeo) return sharedSheathFinsGeo;
  var p1 = new THREE.PlaneGeometry(0.76, 1.54);
  p1.rotateX(Math.PI / 2);
  p1.translate(0, 0, -0.66);
  var p2 = p1.clone();
  p2.rotateZ(Math.PI / 2);
  var pos1 = p1.attributes.position.array;
  var pos2 = p2.attributes.position.array;
  var uv1 = p1.attributes.uv.array;
  var uv2 = p2.attributes.uv.array;
  var idx1 = p1.index.array;
  var idx2 = p2.index.array;
  var positions = new Float32Array(pos1.length + pos2.length);
  positions.set(pos1, 0);
  positions.set(pos2, pos1.length);
  var uvs = new Float32Array(uv1.length + uv2.length);
  uvs.set(uv1, 0);
  uvs.set(uv2, uv1.length);
  var vOff = pos1.length / 3;
  var indices = new Uint16Array(idx1.length + idx2.length);
  indices.set(idx1, 0);
  for (var i = 0; i < idx2.length; i++) indices[idx1.length + i] = idx2[i] + vOff;
  var merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  p1.dispose();
  p2.dispose();
  sharedSheathFinsGeo = merged;
  return sharedSheathFinsGeo;
}

function getCoreLaserGeometry() {
  if (sharedCoreLaserGeo) return sharedCoreLaserGeo;
  var geo = new THREE.CylinderGeometry(0.032, 0.072, 1.0, 8, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedCoreLaserGeo = geo;
  return sharedCoreLaserGeo;
}

function getSlipGeometry() {
  if (sharedSlipGeo) return sharedSlipGeo;
  var geo = new THREE.CylinderGeometry(0.055, 0.285, 1.0, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedSlipGeo = geo;
  return sharedSlipGeo;
}

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  var geo = new THREE.CylinderGeometry(0.11, 0.34, 0.2, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.1);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getEndBurstGeometry() {
  if (sharedEndBurstGeo) return sharedEndBurstGeo;
  sharedEndBurstGeo = new THREE.PlaneGeometry(1.45, 1.45);
  return sharedEndBurstGeo;
}

function getSheathBaseMaterial() {
  if (sharedSheathMat) return sharedSheathMat;
  sharedSheathMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: SHEATH_HEAVY_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHot: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  return sharedSheathMat;
}

function getSlipBaseMaterial() {
  if (sharedSlipMat) return sharedSlipMat;
  sharedSlipMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: SLIP_HEAVY_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  return sharedSlipMat;
}

function getRingBaseMaterial() {
  if (sharedRingMat) return sharedRingMat;
  sharedRingMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_VERT,
    fragmentShader: RING_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  return sharedRingMat;
}

function getEndBurstBaseMaterial() {
  if (sharedEndBurstMat) return sharedEndBurstMat;
  sharedEndBurstMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: END_BURST_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uProgress: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return sharedEndBurstMat;
}

export default {
  id: 'ds_gi_attack3',
  budget: { low: 28, mid: 68, high: 150 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var elIdx = resolveElementIndex(ctx);
    var liveOrigin = ctx.origin;
    var hasLiveBlade = typeof ctx.sampleBlade === 'function';
    var direction = ctx.direction.clone().normalize();
    var targetPoint = ctx.targetPoint || null;
    var timing = ctx.timing || { charge: 280, burst: 165, fade: 210 };

    var alignQuat = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, direction);
    var bladeQuat = alignQuat.clone();
    var burstOrigin = liveOrigin.clone();
    var endPos = new THREE.Vector3();
    var bIn = new THREE.Vector3();
    var bOut = new THREE.Vector3();
    var prevIn = new THREE.Vector3();
    var prevOut = new THREE.Vector3();
    var bSpan = new THREE.Vector3();
    var wIn = new THREE.Vector3();
    var wOut = new THREE.Vector3();
    var streakLen = 3.6;
    var tmpObj = new THREE.Object3D();

    // Lop 0 (Pha nhay lon Toan Tu 360° tren khong): Dai Lua Khi Dong Hoc ve vong xoay Thuong Hoa ruc sang tren khong!
    var airGeo = buildAirRibbonGeo(AIR_SEG);
    var airMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uDark: { value: palette.dark.clone() },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uTime: { value: 0.0 },
        uElement: { value: elIdx },
        uAeroStyle: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    var airRibbon = new THREE.Mesh(airGeo, airMat);
    airRibbon.frustumCulled = false;
    airRibbon.renderOrder = 14;
    airRibbon.visible = false;
    scene.add(airRibbon);
    var airLastIdx = -1;

    function writeAirSlice(idx, pIn, pOut) {
      bSpan.subVectors(pOut, pIn);
      var len = bSpan.length();
      if (len > 1e-4) bSpan.divideScalar(len);
      else bSpan.set(0, 1, 0);
      wIn.copy(pIn).addScaledVector(bSpan, -Math.max(0.45, len * 0.65));
      wOut.copy(pOut).addScaledVector(bSpan, 0.32);
      var arr = airGeo.attributes.position.array;
      var o = idx * 6;
      arr[o] = wIn.x;
      arr[o + 1] = wIn.y;
      arr[o + 2] = wIn.z;
      arr[o + 3] = wOut.x;
      arr[o + 4] = wOut.y;
      arr[o + 5] = wOut.z;
    }

    function syncAirRibbon(prog) {
      if (!hasLiveBlade || !ctx.sampleBlade(bIn, bOut)) return;
      var targetIdx = Math.max(0, Math.min(AIR_SEG, Math.round(prog * AIR_SEG)));
      if (airLastIdx < 0) {
        for (var k = 0; k <= AIR_SEG; k++) writeAirSlice(k, bIn, bOut);
        prevIn.copy(bIn);
        prevOut.copy(bOut);
        airLastIdx = 0;
      }
      if (targetIdx > airLastIdx) {
        var span = targetIdx - airLastIdx;
        var tA = new THREE.Vector3();
        var tB = new THREE.Vector3();
        for (var s = 1; s <= span; s++) {
          var f = s / span;
          tA.lerpVectors(prevIn, bIn, f);
          tB.lerpVectors(prevOut, bOut, f);
          writeAirSlice(airLastIdx + s, tA, tB);
        }
        for (var r = targetIdx + 1; r <= AIR_SEG; r++) writeAirSlice(r, bIn, bOut);
        prevIn.copy(bIn);
        prevOut.copy(bOut);
        airLastIdx = targetIdx;
      } else {
        writeAirSlice(targetIdx, bIn, bOut);
      }
      airGeo.attributes.position.needsUpdate = true;
    }

    // Lop 1: Ao Khi Plasma Da Luoi boc khit dau mui giao 3D that (Clip Giao 00:18 & 00:37)
    var sheathMat = getSheathBaseMaterial().clone();
    sheathMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHot: { value: 0 },
    };
    var sheathGroup = new THREE.Group();
    var coneMesh = new THREE.Mesh(getSheathConeGeometry(), sheathMat);
    var finsMesh = new THREE.Mesh(getSheathFinsGeometry(), sheathMat);
    coneMesh.renderOrder = 16;
    finsMesh.renderOrder = 16;
    sheathGroup.add(coneMesh, finsMesh);
    sheathGroup.position.copy(liveOrigin);
    sheathGroup.quaternion.copy(alignQuat);
    sheathGroup.visible = false;
    scene.add(sheathGroup);

    function syncSheathToLiveSpear() {
      if (hasLiveBlade && ctx.sampleBlade(bIn, bOut)) {
        bSpan.subVectors(bOut, bIn);
        if (bSpan.lengthSq() > 1e-5) {
          bSpan.normalize();
          bladeQuat.setFromUnitVectors(Z_AXIS, bSpan);
          sheathGroup.position.copy(bIn).lerp(bOut, 0.96);
          sheathGroup.quaternion.copy(bladeQuat);
          return;
        }
      }
      sheathGroup.position.copy(liveOrigin);
      sheathGroup.quaternion.copy(alignQuat);
    }

    var thrustRoot = new THREE.Group();
    thrustRoot.position.copy(liveOrigin);
    thrustRoot.quaternion.copy(alignQuat);
    scene.add(thrustRoot);

    var coreLaserMat = getSheathBaseMaterial().clone();
    coreLaserMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHot: { value: 1.0 },
    };
    var coreLaserMesh = new THREE.Mesh(getCoreLaserGeometry(), coreLaserMat);
    coreLaserMesh.renderOrder = 15;
    coreLaserMesh.visible = false;
    thrustRoot.add(coreLaserMesh);

    var slipMat = getSlipBaseMaterial().clone();
    slipMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    };
    var slipMesh = new THREE.Mesh(getSlipGeometry(), slipMat);
    slipMesh.renderOrder = 14;
    slipMesh.visible = false;
    thrustRoot.add(slipMesh);

    var innerSlipMat = getSlipBaseMaterial().clone();
    innerSlipMat.uniforms = {
      uPrimary: { value: palette.glow.clone() },
      uSecondary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 1.7 },
      uOpacity: { value: 0 },
    };
    var innerSlipMesh = new THREE.Mesh(getSlipGeometry(), innerSlipMat);
    innerSlipMesh.renderOrder = 15;
    innerSlipMesh.visible = false;
    thrustRoot.add(innerSlipMesh);

    var ringCount = 3;
    var ringMat = getRingBaseMaterial().clone();
    ringMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
    };
    var ringsInstanced = new THREE.InstancedMesh(getRingGeometry(), ringMat, ringCount);
    ringsInstanced.visible = false;
    ringsInstanced.frustumCulled = false;
    thrustRoot.add(ringsInstanced);

    var ringConfigs = [
      { zFrac: 0.02, zTravelFrac: 0.25, baseScale: 0.85, delay: 0.0 },
      { zFrac: 0.26, zTravelFrac: 0.3, baseScale: 1.15, delay: 0.1 },
      { zFrac: 0.54, zTravelFrac: 0.3, baseScale: 1.42, delay: 0.2 },
    ];

    var endBurstMat = getEndBurstBaseMaterial().clone();
    endBurstMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
      uProgress: { value: 0 },
    };
    var endBurstMesh = new THREE.Mesh(getEndBurstGeometry(), endBurstMat);
    faceFixedCamera(endBurstMesh, 0.39);
    endBurstMesh.visible = false;
    scene.add(endBurstMesh);

    var sparks = null;
    var sparkCounts = { low: 14, mid: 32, high: 76 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      sparks = createToeHat(scene, {
        origin: sheathGroup.position.clone(),
        direction: direction,
        count: sparkCounts[quality] || 42,
        spreadAngle: 24,
        verticalSpread: 16,
        speedMin: 4.5,
        speedMax: 11.8,
        gravity: 1.4,
        drag: 2.5,
        sizeMin: 0.032,
        sizeMax: 0.078,
        stretch: 4.2,
        lifeMin: 0.16,
        lifeMax: 0.34,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.2,
      });
    }

    function updateRings(bt) {
      for (var k = 0; k < ringCount; k++) {
        var cfg = ringConfigs[k];
        var localT = (bt - cfg.delay) / (1.0 - cfg.delay);
        var zStart = cfg.zFrac * streakLen;
        if (localT <= 0) {
          tmpObj.position.set(0, 0, zStart);
          tmpObj.rotation.set(0, 0, 0);
          tmpObj.scale.set(0.001, 0.001, 0.001);
        } else {
          var cl = Math.min(1, localT);
          var ease = 1.0 - Math.pow(1.0 - cl, 2.1);
          var s = cfg.baseScale * (0.45 + ease * 0.85);
          tmpObj.position.set(0, 0, zStart + ease * cfg.zTravelFrac * streakLen);
          tmpObj.rotation.set(0, 0, 0);
          tmpObj.scale.set(s, s, 1.0 - ease * 0.28);
        }
        tmpObj.updateMatrix();
        ringsInstanced.setMatrixAt(k, tmpObj.matrix);
      }
      ringsInstanced.instanceMatrix.needsUpdate = true;
    }

    return {
      getHeadWorldPosition: function (out) {
        return out.copy(liveOrigin);
      },

      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          sheathGroup.visible = true;
          syncSheathToLiveSpear();
          if (hasLiveBlade) {
            airRibbon.visible = true;
            syncAirRibbon(0);
          }
        } else if (phase === 'burst') {
          syncSheathToLiveSpear();
          burstOrigin.copy(liveOrigin);
          if (ctx.direction) {
            direction.copy(ctx.direction).normalize();
            alignQuat.setFromUnitVectors(Z_AXIS, direction);
            thrustRoot.quaternion.copy(alignQuat);
          }
          if (targetPoint) {
            var dist = burstOrigin.distanceTo(targetPoint);
            streakLen = Math.max(1.4, dist);
            endPos.copy(targetPoint);
          } else {
            streakLen = ctx.range ? Math.max(2.6, ctx.range * 0.78) : 3.8;
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          }

          thrustRoot.position.copy(burstOrigin);
          endBurstMesh.position.copy(endPos);

          sheathGroup.visible = true;
          coreLaserMesh.visible = true;
          slipMesh.visible = true;
          innerSlipMesh.visible = true;
          ringsInstanced.visible = true;
          endBurstMesh.visible = true;
          spawnSparks();
          return { shake: 0.22 };
        }
        return null;
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        syncSheathToLiveSpear();
        sheathMat.uniforms.uTime.value = totalTime;
        coreLaserMat.uniforms.uTime.value = totalTime;
        slipMat.uniforms.uTime.value = totalTime;
        innerSlipMat.uniforms.uTime.value = totalTime * 1.35 + 1.7;
        airMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          sheathMat.uniforms.uOpacity.value = 0.45 + ct * 0.55;
          sheathMat.uniforms.uHot.value = 0.35 + ct * 0.65;
          var ts = 0.78 + ct * 0.42;
          sheathGroup.scale.set(ts, ts, 0.9 + ct * 0.28);
          finsMesh.rotation.z = totalTime * 16.0;

          if (hasLiveBlade) {
            var spinFrac = Math.min(1.0, ct / 0.76);
            if (ct <= 0.78) syncAirRibbon(spinFrac);
            airMat.uniforms.uHead.value = spinFrac;
            airMat.uniforms.uTail.value = Math.max(0, spinFrac - 0.78 + Math.max(0, ct - 0.76) * 1.8);
            airMat.uniforms.uOpacity.value = 0.92 * Math.sin(Math.min(1, spinFrac * 1.35) * Math.PI * 0.5) * (ct > 0.78 ? Math.max(0, 1.0 - (ct - 0.78) / 0.24) : 1.0);
          }
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);

          if (airRibbon.visible) {
            var airOut = Math.min(1.0, bt / 0.35);
            airMat.uniforms.uHead.value = 1.0;
            airMat.uniforms.uTail.value = Math.min(0.995, 0.45 + airOut * 0.55);
            airMat.uniforms.uOpacity.value = 0.65 * (1.0 - airOut);
            if (airOut >= 0.98) airRibbon.visible = false;
          }

          var tipFlare = 1.0 - bt * 0.22;
          sheathMat.uniforms.uOpacity.value = 1.0 * tipFlare;
          sheathMat.uniforms.uHot.value = 1.0 - bt * 0.22;
          var tScale = 1.28 - bt * 0.16;
          sheathGroup.scale.set(tScale, tScale, 1.22);
          finsMesh.rotation.z = totalTime * 18.0;

          var reach = 1.0 - Math.pow(1.0 - bt, 3.2);
          var backStart = -1.35;
          var fullLen = Math.max(0.5, streakLen * reach - backStart);
          coreLaserMesh.position.z = backStart;
          coreLaserMesh.scale.set(1.0, 1.0, fullLen);
          coreLaserMat.uniforms.uOpacity.value = 0.98;

          slipMesh.position.z = backStart;
          slipMesh.scale.set(1.0, 1.0, fullLen);
          slipMesh.rotation.z = totalTime * 18.0;
          slipMat.uniforms.uOpacity.value = 0.9;

          innerSlipMesh.position.z = backStart;
          innerSlipMesh.scale.set(0.56, 0.56, fullLen * 1.02);
          innerSlipMesh.rotation.z = -totalTime * 26.0;
          innerSlipMat.uniforms.uOpacity.value = 0.85;

          updateRings(bt);
          ringMat.uniforms.uOpacity.value = (1.0 - bt * 0.55) * 0.88;

          var endT = Math.max(0, (bt - 0.35) / 0.65);
          endBurstMat.uniforms.uProgress.value = endT;
          endBurstMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.92;
          var es = 0.45 + endT * 0.78;
          endBurstMesh.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var inv = 1.0 - ft;
          airRibbon.visible = false;

          sheathMat.uniforms.uOpacity.value = inv * 0.75;
          sheathMat.uniforms.uHot.value = inv * 0.4;
          sheathGroup.scale.set(1.1 - ft * 0.4, 1.1 - ft * 0.4, 1.1 - ft * 0.25);
          finsMesh.rotation.z = totalTime * 18.0;

          var totalSpan = streakLen + 1.35;
          var remain = Math.max(0.08, 1.0 - ft * 0.74);
          var offsetZ = -1.35 + totalSpan * (1.0 - remain);
          coreLaserMesh.position.z = offsetZ;
          coreLaserMesh.scale.set(Math.max(0.1, 1.0 - ft * 0.7), Math.max(0.1, 1.0 - ft * 0.7), totalSpan * remain);
          coreLaserMat.uniforms.uOpacity.value = inv * 0.9;

          slipMesh.position.z = offsetZ;
          slipMesh.scale.set(1.0 - ft * 0.45, 1.0 - ft * 0.45, totalSpan * remain);
          slipMesh.rotation.z = totalTime * 18.0;
          slipMat.uniforms.uOpacity.value = inv * 0.8;

          innerSlipMesh.position.z = offsetZ;
          innerSlipMesh.scale.set((1.0 - ft * 0.55) * 0.56, (1.0 - ft * 0.55) * 0.56, totalSpan * remain);
          innerSlipMesh.rotation.z = -totalTime * 26.0;
          innerSlipMat.uniforms.uOpacity.value = inv * 0.72;

          ringMat.uniforms.uOpacity.value = inv * 0.35;
          endBurstMat.uniforms.uProgress.value = 1.0;
          endBurstMat.uniforms.uOpacity.value = inv * 0.42;

          if (ft >= 1.0) {
            sheathGroup.visible = false;
            coreLaserMesh.visible = false;
            slipMesh.visible = false;
            innerSlipMesh.visible = false;
            ringsInstanced.visible = false;
            endBurstMesh.visible = false;
            done = true;
          }
        }

        if (sparks && sparks.update) sparks.update(dt);
      },

      isDone: function () {
        return done && (!sparks || sparks.isFinished());
      },

      dispose: function () {
        scene.remove(airRibbon);
        scene.remove(sheathGroup);
        scene.remove(thrustRoot);
        scene.remove(endBurstMesh);
        airGeo.dispose();
        airMat.dispose();
        ringsInstanced.dispose();
        sheathMat.dispose();
        coreLaserMat.dispose();
        slipMat.dispose();
        innerSlipMat.dispose();
        ringMat.dispose();
        endBurstMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      },
    };
  },
};
