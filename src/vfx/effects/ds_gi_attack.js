// src/vfx/effects/ds_gi_attack.js
// Truong Thuong Nhip 1 — Bach Hong Quan Nhat (Spearhead Piercing Plasma Sheath + Razor Slipstream chuan Clip Giao 00:06, 00:31, 00:35):
// - Lop 1: Ao Khi Xuyen Pha Hinh Non (Conical Plasma Sheath + 2 Canh Tia Dien Quang Vuong Goc) OM KHIT 100% dau mui giao 3D that (ctx.sampleBlade)!
// - Lop 2: Tia Loi Laser Xuyen Tam Sieu Manh (r = 1.8cm) + Luong Khi Dong Hoc Mong Muot (r = 11.5cm, 0% khoi den duc, 0% ong tru to tho)!
// - Lop 3: Chop Chu X Sac Lem & Hat Linh Khi Toc Do Cao.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';

var Z_AXIS = new THREE.Vector3(0, 0, 1);

var sharedSheathConeGeo = null;
var sharedSheathFinsGeo = null;
var sharedSheathMat = null;
var sharedCoreBeamGeo = null;
var sharedSlipGeo = null;
var sharedSlipMat = null;
var sharedRingGeo = null;
var sharedRingMat = null;
var sharedGlintGeo = null;
var sharedGlintMat = null;

var SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

// Ao khi plasma/gio om sat dau mui giao voi 7 luoi tia vuot nguoc ve phia sau nhu Clip Giao 00:06 & 00:37!
var SHEATH_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uHot;',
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
  '  // vUv.y = 1.0 tai chop mui nhon (+Z), vUv.y = 0.0 tai duoi co giao (-Z)',
  '  float n = vnoise(vec2(vUv.x * 9.0, vUv.y * 6.0 + uTime * 22.0));',
  '  float tongueWave = 0.5 + 0.5 * sin(vUv.x * 43.9823 + vUv.y * 5.5 + uTime * 28.0);',
  '  float tongue2 = 0.5 + 0.5 * cos(vUv.x * 25.1327 - vUv.y * 4.0 + uTime * 20.0);',
  '  float tongues = pow(clamp(tongueWave * 0.65 + tongue2 * 0.45, 0.0, 1.0), 1.55);',
  '',
  '  // Duoi ao khi tua thanh nhung luoi lua/gio nhon bay nguoc ve sau!',
  '  float tailCut = smoothstep(0.02, 0.54, vUv.y + (tongues - 0.35) * 0.36 + (n - 0.5) * 0.16);',
  '  float tipPinch = 1.0 - smoothstep(0.95, 1.0, vUv.y);',
  '  float tipCore = smoothstep(0.52, 0.96, vUv.y);',
  '  float streak = 0.38 + 0.72 * tongues;',
  '',
  '  float alpha = clamp(tailCut * tipPinch * streak * uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '',
  '  vec3 col = mix(uSecondary * 1.05, uPrimary * 1.35, smoothstep(0.12, 0.78, vUv.y));',
  '  col = mix(col, uGlow * 1.32, clamp(tipCore * (0.62 + 0.38 * uHot) + pow(tongues, 3.0) * 0.25, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// Luong gio khi dong hoc mong thanh thoat doc duong dam (Clip Giao 00:06 & 00:35 — trong suot, 0% khoi den!)
var SLIP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float tailFade = pow(smoothstep(0.0, 0.26, vUv.y), 1.3);',
  '  float headFade = 1.0 - smoothstep(0.86, 1.0, vUv.y);',
  '  float env = tailFade * headFade;',
  '  if (env < 0.006) discard;',
  '  float s1 = 0.5 + 0.5 * sin(vUv.x * 18.8495 + vUv.y * 8.0 - uTime * 34.0);',
  '  float s2 = 0.5 + 0.5 * sin(vUv.x * 37.6991 - vUv.y * 6.0 - uTime * 42.0);',
  '  float line = pow(clamp(s1 * 0.6 + s2 * 0.4, 0.0, 1.0), 2.1);',
  '  float alpha = clamp((0.18 + 0.76 * line) * env * uOpacity, 0.0, 0.85);',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary * 1.05, uPrimary * 1.3, line);',
  '  col = mix(col, uGlow * 1.22, smoothstep(0.62, 0.96, vUv.y) * line * 0.68);',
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
  '  float band = smoothstep(0.0, 0.26, vUv.y) * (1.0 - smoothstep(0.52, 1.0, vUv.y));',
  '  float rim = smoothstep(0.18, 0.40, vUv.y) * (1.0 - smoothstep(0.40, 0.68, vUv.y));',
  '  float alpha = band * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.28, band);',
  '  col = mix(col, uGlow * 1.25, rim * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

var GLINT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float d = length(p);',
  '  float crossX = exp(-abs(p.y) * 20.0) * (1.0 - smoothstep(0.04, 0.96, abs(p.x)));',
  '  float crossY = exp(-abs(p.x) * 20.0) * (1.0 - smoothstep(0.04, 0.96, abs(p.y)));',
  '  float core = exp(-d * d * 16.0);',
  '  float alpha = clamp(core + (crossX + crossY) * 0.88, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary * 1.25, uGlow * 1.32, core);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function getSheathConeGeometry() {
  if (sharedSheathConeGeo) return sharedSheathConeGeo;
  // Non nhon boc tu +0.08m truoc mui giao vuot nguoc -1.10m ve phia co giao (tong 1.18m, ro net tu camera 15.1m)
  var geo = new THREE.CylinderGeometry(0.012, 0.275, 1.18, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -0.51);
  sharedSheathConeGeo = geo;
  return sharedSheathConeGeo;
}

function getSheathFinsGeometry() {
  if (sharedSheathFinsGeo) return sharedSheathFinsGeo;
  // 2 tam canh plasma giao vuong goc doc theo luoi giao tao tia vuot sac lem tu moi goc camera 15.1m
  var p1 = new THREE.PlaneGeometry(0.58, 1.24);
  p1.rotateX(Math.PI / 2);
  p1.translate(0, 0, -0.53);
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

function getCoreBeamGeometry() {
  if (sharedCoreBeamGeo) return sharedCoreBeamGeo;
  var geo = new THREE.CylinderGeometry(0.022, 0.052, 1.0, 8, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedCoreBeamGeo = geo;
  return sharedCoreBeamGeo;
}

function getSlipGeometry() {
  if (sharedSlipGeo) return sharedSlipGeo;
  var geo = new THREE.CylinderGeometry(0.042, 0.215, 1.0, 14, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedSlipGeo = geo;
  return sharedSlipGeo;
}

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  var geo = new THREE.CylinderGeometry(0.09, 0.28, 0.18, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.09);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getGlintGeometry() {
  if (sharedGlintGeo) return sharedGlintGeo;
  sharedGlintGeo = new THREE.PlaneGeometry(0.86, 0.86);
  return sharedGlintGeo;
}

function getSheathBaseMaterial() {
  if (sharedSheathMat) return sharedSheathMat;
  sharedSheathMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: SHEATH_FRAG,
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
    fragmentShader: SLIP_FRAG,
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
    vertexShader: SIMPLE_VERT,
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

function getGlintBaseMaterial() {
  if (sharedGlintMat) return sharedGlintMat;
  sharedGlintMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: GLINT_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return sharedGlintMat;
}

export default {
  id: 'ds_gi_attack',
  budget: { low: 20, mid: 48, high: 110 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var elIdx = resolveElementIndex(ctx);
    var liveOrigin = ctx.origin;
    var hasLiveBlade = typeof ctx.sampleBlade === 'function';
    var direction = ctx.direction.clone().normalize();
    var targetPoint = ctx.targetPoint || null;
    var timing = ctx.timing || { charge: 45, burst: 115, fade: 175 };

    var alignQuat = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, direction);
    var bladeQuat = alignQuat.clone();
    var burstOrigin = liveOrigin.clone();
    var endPos = new THREE.Vector3();
    var bIn = new THREE.Vector3();
    var bOut = new THREE.Vector3();
    var bAxis = new THREE.Vector3();
    var streakLen = 1.1;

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
        bAxis.subVectors(bOut, bIn);
        if (bAxis.lengthSq() > 1e-5) {
          bAxis.normalize();
          bladeQuat.setFromUnitVectors(Z_AXIS, bAxis);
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

    var coreMat = getSheathBaseMaterial().clone();
    coreMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHot: { value: 1.0 },
    };
    var coreMesh = new THREE.Mesh(getCoreBeamGeometry(), coreMat);
    coreMesh.renderOrder = 15;
    coreMesh.visible = false;
    thrustRoot.add(coreMesh);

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

    var ringMat = getRingBaseMaterial().clone();
    ringMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
    };
    var ringMesh = new THREE.Mesh(getRingGeometry(), ringMat);
    ringMesh.renderOrder = 16;
    ringMesh.visible = false;
    thrustRoot.add(ringMesh);

    var endGlintMat = getGlintBaseMaterial().clone();
    endGlintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
    };
    var endGlint = new THREE.Mesh(getGlintGeometry(), endGlintMat);
    faceFixedCamera(endGlint, 0.785);
    endGlint.renderOrder = 17;
    endGlint.visible = false;
    scene.add(endGlint);

    var sparks = null;
    var sparkCounts = { low: 10, mid: 26, high: 56 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      var grav = elIdx === 3 ? -1.5 : elIdx === 4 ? 9.5 : 1.6;
      sparks = createToeHat(scene, {
        origin: sheathGroup.position.clone(),
        direction: direction.clone().negate().add(new THREE.Vector3(0, 0.12, 0)).normalize(),
        count: sparkCounts[quality] || 26,
        spreadAngle: 24,
        verticalSpread: 16,
        speedMin: 3.6,
        speedMax: 8.8,
        gravity: grav,
        drag: 3.2,
        sizeMin: 0.032,
        sizeMax: 0.072,
        stretch: 4.2,
        lifeMin: 0.14,
        lifeMax: 0.28,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.11,
      });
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
        } else if (phase === 'burst') {
          syncSheathToLiveSpear();
          burstOrigin.copy(liveOrigin);
          if (targetPoint) {
            var dist = burstOrigin.distanceTo(targetPoint);
            streakLen = Math.max(0.95, Math.min(2.6, dist));
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          } else {
            streakLen = 1.45;
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          }

          thrustRoot.position.copy(burstOrigin);
          endGlint.position.copy(endPos);

          sheathGroup.visible = true;
          coreMesh.visible = true;
          slipMesh.visible = true;
          ringMesh.visible = true;
          endGlint.visible = true;
          spawnSparks();
          return { shake: 0.06 };
        } else if (phase === 'fade') {
          ringMesh.visible = false;
        }
        return null;
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        syncSheathToLiveSpear();
        sheathMat.uniforms.uTime.value = totalTime;
        coreMat.uniforms.uTime.value = totalTime;
        slipMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          sheathMat.uniforms.uOpacity.value = 0.32 + ct * 0.65;
          sheathMat.uniforms.uHot.value = ct * 0.8;
          var ts = 0.72 + ct * 0.35;
          sheathGroup.scale.set(ts, ts, 0.85 + ct * 0.25);
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);

          var tipFlare = 1.0 - bt * 0.24;
          sheathMat.uniforms.uOpacity.value = 0.98 * tipFlare;
          sheathMat.uniforms.uHot.value = 1.0 - bt * 0.3;
          var tScale = 1.18 - bt * 0.16;
          sheathGroup.scale.set(tScale, tScale, 1.18);
          finsMesh.rotation.z = totalTime * 14.0;

          var reach = 1.0 - Math.pow(1.0 - bt, 3.2);
          var backStart = -1.25;
          var fullLen = Math.max(0.45, streakLen * reach - backStart);
          coreMesh.position.z = backStart;
          coreMesh.scale.set(1.0, 1.0, fullLen);
          coreMat.uniforms.uOpacity.value = 0.96;

          slipMesh.position.z = backStart;
          slipMesh.scale.set(1.0, 1.0, fullLen * 0.98);
          slipMesh.rotation.z = totalTime * 16.0;
          slipMat.uniforms.uOpacity.value = 0.88;

          var rt = Math.min(1, bt * 1.45);
          var rScale = 0.55 + rt * 1.15;
          ringMesh.position.z = -0.1 + rt * 0.65;
          ringMesh.scale.set(rScale, rScale, 1.0 - rt * 0.35);
          ringMat.uniforms.uOpacity.value = (1.0 - rt) * 0.85;

          var endT = Math.max(0, (bt - 0.34) / 0.66);
          endGlintMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.88;
          var es = 0.38 + endT * 0.72;
          endGlint.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var inv = 1.0 - ft;

          sheathMat.uniforms.uOpacity.value = inv * 0.78;
          sheathMat.uniforms.uHot.value = inv * 0.35;
          sheathGroup.scale.set(1.02 - ft * 0.35, 1.02 - ft * 0.35, 1.1 - ft * 0.25);
          finsMesh.rotation.z = totalTime * 14.0;

          var totalSpan = streakLen + 1.25;
          var remain = Math.max(0.08, 1.0 - ft * 0.82);
          var offsetZ = -1.25 + totalSpan * (1.0 - remain);
          coreMesh.position.z = offsetZ;
          coreMesh.scale.set(Math.max(0.1, 1.0 - ft * 0.75), Math.max(0.1, 1.0 - ft * 0.75), totalSpan * remain);
          coreMat.uniforms.uOpacity.value = inv * 0.88;

          slipMesh.position.z = offsetZ;
          slipMesh.scale.set(1.0 - ft * 0.52, 1.0 - ft * 0.52, totalSpan * remain);
          slipMesh.rotation.z = totalTime * 16.0;
          slipMat.uniforms.uOpacity.value = inv * 0.75;

          endGlintMat.uniforms.uOpacity.value = inv * 0.4;
          if (ft >= 1.0) {
            sheathGroup.visible = false;
            coreMesh.visible = false;
            slipMesh.visible = false;
            endGlint.visible = false;
            done = true;
          }
        }

        if (sparks && sparks.update) sparks.update(dt);
      },

      isDone: function () {
        return done && (!sparks || sparks.isFinished());
      },

      dispose: function () {
        scene.remove(sheathGroup);
        scene.remove(thrustRoot);
        scene.remove(endGlint);
        sheathMat.dispose();
        coreMat.dispose();
        slipMat.dispose();
        ringMat.dispose();
        endGlintMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      },
    };
  },
};
