// src/vfx/effects/ds_gi_attack.js
// Giao Dong nhip 1 & 2 (1A - Xuyen Van Pha Giap Thuong):
// - Loi tia thuong xuyen tao sac lem o truc giua + Loc Xoan Oc 5 Vat Chat Ngu Hanh cuon quanh duong dam!
// - 2 vong non song nen sieu thanh (Mach Cones) bung doc duong dam + Tia toe xuyen thau 5 hanh.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';

var Z_AXIS = new THREE.Vector3(0, 0, 1);

var sharedTipGeo = null;
var sharedTipMat = null;
var sharedCoreBeamGeo = null;
var sharedWindGeo = null;
var sharedWindMat = null;
var sharedRingGeo = null;
var sharedRingMat = null;
var sharedGlintGeo = null;
var sharedGlintMat = null;

var SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var TIP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uHot;',
  'varying vec2 vUv;',
  'void main() {',
  '  float baseFade = smoothstep(0.0, 0.28, vUv.y);',
  '  float tipCore = smoothstep(0.42, 0.96, vUv.y);',
  '  float streak = 0.72 + 0.28 * sin(vUv.x * 25.1327);',
  '  float alpha = baseFade * streak * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.25, 0.45 + 0.55 * vUv.y);',
  '  col = mix(col, uGlow * 1.3, tipCore * (0.55 + 0.4 * uHot));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Loc xoan oc 5 Vat Chat Ngu Hanh doc truc duong dam
var WIND_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uElement;',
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
  '  float tailFade = smoothstep(0.0, 0.16, vUv.y);',
  '  float headFade = 1.0 - smoothstep(0.84, 1.0, vUv.y);',
  '  float env = tailFade * headFade;',
  '  if (env < 0.008) discard;',
  '',
  '  float n = vnoise(vec2(vUv.x * 8.0, vUv.y * 10.0 - uTime * 18.0));',
  '  float helix1 = sin(vUv.x * 18.8495 + vUv.y * 9.5 - uTime * 32.0);',
  '  float helix2 = sin(vUv.x * 37.6991 - vUv.y * 7.0 - uTime * 40.0);',
  '',
  '  float pat = 0.0;',
  '  float darkShadow = 0.25;',
  '  if (uElement < 0.5) {',
  '    // KIM: Duong ranh kim khi thang + song xoan sieu thanh sac net',
  '    pat = smoothstep(0.35, 0.96, helix1 * 0.65 + helix2 * 0.35);',
  '  } else if (uElement < 1.5) {',
  '    // MOC: 3 dai loc phong dao xoan kep',
  '    pat = smoothstep(0.28, 0.92, abs(helix1)) * 0.95;',
  '  } else if (uElement < 2.5) {',
  '    // THUY: Loc xoan bang tinh goc canh',
  '    float shard = pow(1.0 - abs(n * 2.0 - 1.0), 2.8);',
  '    pat = smoothstep(0.25, 0.90, helix1 * 0.55 + shard * 0.65);',
  '  } else if (uElement < 3.5) {',
  '    // HOA: Rong lua xoan cuon khoi xem',
  '    pat = smoothstep(0.18, 0.86, helix1 * 0.5 + n * 0.72);',
  '    darkShadow = 0.52;',
  '  } else {',
  '    // THO: Mui khoan da bazan nut mach dung nham',
  '    float crack = pow(1.0 - abs(n * 2.0 - 1.0), 3.4);',
  '    pat = crack * 0.95 + smoothstep(0.45, 0.95, helix1) * 0.55;',
  '    darkShadow = 0.58;',
  '  }',
  '',
  '  float hotTip = smoothstep(0.48, 0.92, vUv.y) * pat;',
  '  float darkA = clamp(env * darkShadow * uOpacity, 0.0, 0.68);',
  '  float hotA = clamp((0.16 + 0.94 * pat) * env * uOpacity, 0.0, 1.25);',
  '',
  '  vec3 baseDark = uDark * 0.36;',
  '  vec3 energy = mix(uSecondary, uPrimary * 1.28, clamp(pat, 0.0, 1.0));',
  '  energy = mix(energy, uGlow * 1.28, clamp(hotTip * 0.72, 0.0, 1.0));',
  '',
  '  vec3 premul = baseDark * darkA + energy * (hotA * 0.78);',
  '  float outA = clamp(darkA * 0.78 + hotA * 0.22, 0.0, 0.86);',
  '  gl_FragColor = vec4(premul, outA);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float band = smoothstep(0.0, 0.26, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));',
  '  float rim = smoothstep(0.18, 0.42, vUv.y) * (1.0 - smoothstep(0.42, 0.70, vUv.y));',
  '  float alpha = band * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.25, band);',
  '  col = mix(col, uGlow * 1.25, rim * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var GLINT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float d = length(p);',
  '  float crossX = exp(-abs(p.y) * 18.0) * (1.0 - smoothstep(0.05, 0.96, abs(p.x)));',
  '  float crossY = exp(-abs(p.x) * 18.0) * (1.0 - smoothstep(0.05, 0.96, abs(p.y)));',
  '  float core = exp(-d * d * 14.0);',
  '  float alpha = clamp(core + (crossX + crossY) * 0.85, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary * 1.2, uGlow * 1.3, core);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getTipGeometry() {
  if (sharedTipGeo) return sharedTipGeo;
  var geo = new THREE.CylinderGeometry(0.012, 0.088, 0.30, 10, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -0.15);
  sharedTipGeo = geo;
  return sharedTipGeo;
}

function getCoreBeamGeometry() {
  if (sharedCoreBeamGeo) return sharedCoreBeamGeo;
  var geo = new THREE.CylinderGeometry(0.018, 0.055, 1.0, 8, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedCoreBeamGeo = geo;
  return sharedCoreBeamGeo;
}

function getWindGeometry() {
  if (sharedWindGeo) return sharedWindGeo;
  var geo = new THREE.CylinderGeometry(0.045, 0.39, 1.0, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedWindGeo = geo;
  return sharedWindGeo;
}

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  var geo = new THREE.CylinderGeometry(0.14, 0.44, 0.24, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.12);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getGlintGeometry() {
  if (sharedGlintGeo) return sharedGlintGeo;
  sharedGlintGeo = new THREE.PlaneGeometry(0.92, 0.92);
  return sharedGlintGeo;
}

function getTipBaseMaterial() {
  if (sharedTipMat) return sharedTipMat;
  sharedTipMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: TIP_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uHot: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedTipMat;
}

function getWindBaseMaterial() {
  if (sharedWindMat) return sharedWindMat;
  sharedWindMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: WIND_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uElement: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
  return sharedWindMat;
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
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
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
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedGlintMat;
}

export default {
  id: 'ds_gi_attack',
  budget: { low: 20, mid: 50, high: 120 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var elIdx = resolveElementIndex(ctx);
    var liveOrigin = ctx.origin;
    var direction = ctx.direction.clone().normalize();
    var targetPoint = ctx.targetPoint || null;
    var timing = ctx.timing || { charge: 45, burst: 105, fade: 165 };

    var alignQuat = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, direction);
    var burstOrigin = liveOrigin.clone();
    var endPos = new THREE.Vector3();
    var streakLen = 1.0;

    var tipMat = getTipBaseMaterial().clone();
    tipMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
      uHot: { value: 0 }
    };
    var tipMesh = new THREE.Mesh(getTipGeometry(), tipMat);
    tipMesh.position.copy(liveOrigin);
    tipMesh.quaternion.copy(alignQuat);
    tipMesh.renderOrder = 16;
    tipMesh.visible = false;
    scene.add(tipMesh);

    var thrustRoot = new THREE.Group();
    thrustRoot.position.copy(liveOrigin);
    thrustRoot.quaternion.copy(alignQuat);
    scene.add(thrustRoot);

    // Loi tia thuong xuyen tam sac ben
    var coreMat = getTipBaseMaterial().clone();
    coreMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
      uHot: { value: 1.0 }
    };
    var coreMesh = new THREE.Mesh(getCoreBeamGeometry(), coreMat);
    coreMesh.renderOrder = 15;
    coreMesh.visible = false;
    thrustRoot.add(coreMesh);

    // Loc xoan oc 5 hanh bao quanh loi thuong
    var windMat = getWindBaseMaterial().clone();
    windMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uDark: { value: palette.dark.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uElement: { value: elIdx }
    };
    var windMesh = new THREE.Mesh(getWindGeometry(), windMat);
    windMesh.renderOrder = 14;
    windMesh.visible = false;
    thrustRoot.add(windMesh);

    var ringMat = getRingBaseMaterial().clone();
    ringMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var ringMesh = new THREE.Mesh(getRingGeometry(), ringMat);
    ringMesh.renderOrder = 16;
    ringMesh.visible = false;
    thrustRoot.add(ringMesh);

    var endGlintMat = getGlintBaseMaterial().clone();
    endGlintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var endGlint = new THREE.Mesh(getGlintGeometry(), endGlintMat);
    faceFixedCamera(endGlint, 0.785);
    endGlint.renderOrder = 17;
    endGlint.visible = false;
    scene.add(endGlint);

    var sparks = null;
    var sparkCounts = { low: 12, mid: 30, high: 66 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      var grav = elIdx === 3 ? -1.5 : (elIdx === 4 ? 9.5 : 2.2);
      sparks = createToeHat(scene, {
        origin: endPos.clone(),
        direction: direction,
        count: sparkCounts[quality] || 30,
        spreadAngle: 20,
        verticalSpread: 16,
        speedMin: 4.8,
        speedMax: 10.6,
        gravity: grav,
        drag: 2.8,
        sizeMin: 0.04,
        sizeMax: 0.09,
        stretch: 3.8,
        lifeMin: 0.14,
        lifeMax: 0.28,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.16
      });
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          tipMesh.visible = true;
          tipMesh.position.copy(liveOrigin);
        } else if (phase === 'burst') {
          burstOrigin.copy(liveOrigin);
          if (targetPoint) {
            var dist = burstOrigin.distanceTo(targetPoint);
            streakLen = Math.max(0.85, dist);
            endPos.copy(targetPoint);
          } else {
            streakLen = 1.05;
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          }

          thrustRoot.position.copy(burstOrigin);
          endGlint.position.copy(endPos);

          tipMesh.visible = true;
          coreMesh.visible = true;
          windMesh.visible = true;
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

        tipMesh.position.copy(liveOrigin);
        windMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          tipMat.uniforms.uOpacity.value = 0.35 + ct * 0.65;
          tipMat.uniforms.uHot.value = ct * 0.7;
          var ts = 0.8 + ct * 0.4;
          tipMesh.scale.set(ts, ts, 0.9 + ct * 0.3);
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);

          var tipFlare = 1.0 - bt * 0.32;
          tipMat.uniforms.uOpacity.value = 0.98 * tipFlare;
          tipMat.uniforms.uHot.value = 1.0 - bt * 0.35;
          var tScale = 1.45 - bt * 0.25;
          tipMesh.scale.set(tScale, tScale, 1.25);

          var reach = 1.0 - Math.pow(1.0 - bt, 3.0);
          var len = Math.max(0.25, streakLen * reach);
          coreMesh.position.z = 0;
          coreMesh.scale.set(1.0, 1.0, len);
          coreMat.uniforms.uOpacity.value = 0.96;

          windMesh.position.z = 0;
          windMesh.scale.set(1.0, 1.0, len);
          windMesh.rotation.z = totalTime * 12.0;
          windMat.uniforms.uOpacity.value = 0.95;

          var rt = Math.min(1, bt * 1.45);
          var rScale = 0.5 + rt * 1.45;
          ringMesh.position.z = 0.12 + rt * 0.85;
          ringMesh.scale.set(rScale, rScale, 1.0 - rt * 0.35);
          ringMat.uniforms.uOpacity.value = (1.0 - rt) * 0.92;

          var endT = Math.max(0, (bt - 0.38) / 0.62);
          endGlintMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.92;
          var es = 0.42 + endT * 0.85;
          endGlint.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var inv = 1.0 - ft;

          tipMat.uniforms.uOpacity.value = inv * 0.65;
          tipMat.uniforms.uHot.value = 0;
          tipMesh.scale.set(1.0 - ft * 0.3, 1.0 - ft * 0.3, 1.0);

          var remain = Math.max(0.06, 1.0 - ft * 0.8);
          var offsetZ = streakLen * (1.0 - remain);
          coreMesh.position.z = offsetZ;
          coreMesh.scale.set(Math.max(0.1, 1.0 - ft * 0.7), Math.max(0.1, 1.0 - ft * 0.7), streakLen * remain);
          coreMat.uniforms.uOpacity.value = inv * 0.9;

          windMesh.position.z = offsetZ;
          windMesh.scale.set(1.0 - ft * 0.45, 1.0 - ft * 0.45, streakLen * remain);
          windMesh.rotation.z = totalTime * 12.0;
          windMat.uniforms.uOpacity.value = inv * 0.9;

          endGlintMat.uniforms.uOpacity.value = inv * 0.45;
          if (ft >= 1.0) {
            tipMesh.visible = false;
            coreMesh.visible = false;
            windMesh.visible = false;
            endGlint.visible = false;
            done = true;
          }
        }

        if (sparks && sparks.update) sparks.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(tipMesh);
        scene.remove(thrustRoot);
        scene.remove(endGlint);
        tipMat.dispose();
        coreMat.dispose();
        windMat.dispose();
        ringMat.dispose();
        endGlintMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      }
    };
  }
};
