// src/vfx/effects/ds_gi_attack.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var Z_AXIS = new THREE.Vector3(0, 0, 1);

var sharedTipGeo = null;
var sharedTipMat = null;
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
  '  float baseFade = smoothstep(0.0, 0.3, vUv.y);',
  '  float tipCore = smoothstep(0.45, 0.96, vUv.y);',
  '  float streak = 0.78 + 0.22 * sin(vUv.x * 18.8495);',
  '  float alpha = baseFade * streak * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.45 + 0.55 * vUv.y);',
  '  col = mix(col, uGlow, tipCore * (0.45 + 0.35 * uHot));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var WIND_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float s1 = sin(vUv.x * 31.4159 + vUv.y * 4.0 - uTime * 28.0);',
  '  float s2 = sin(vUv.x * 50.2654 - vUv.y * 6.0 - uTime * 36.0);',
  '  float ribbon = smoothstep(0.2, 0.92, s1 * 0.65 + s2 * 0.35);',
  '  float tailFade = smoothstep(0.0, 0.18, vUv.y);',
  '  float headFade = 1.0 - smoothstep(0.82, 1.0, vUv.y);',
  '  float coreLine = smoothstep(0.55, 0.98, ribbon) * smoothstep(0.35, 0.9, vUv.y);',
  '  float alpha = (0.18 + 0.82 * ribbon) * tailFade * headFade * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.4 + 0.6 * ribbon);',
  '  col = mix(col, uGlow, coreLine * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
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
  '  float band = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));',
  '  float rim = smoothstep(0.18, 0.42, vUv.y) * (1.0 - smoothstep(0.42, 0.72, vUv.y));',
  '  float alpha = band * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, band);',
  '  col = mix(col, uGlow, rim * 0.5);',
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
  '  vec2 p = vUv - 0.5;',
  '  float d = length(p);',
  '  float crossX = (1.0 - smoothstep(0.0, 0.07, abs(p.y))) * (1.0 - smoothstep(0.0, 0.48, abs(p.x)));',
  '  float crossY = (1.0 - smoothstep(0.0, 0.07, abs(p.x))) * (1.0 - smoothstep(0.0, 0.48, abs(p.y)));',
  '  float core = 1.0 - smoothstep(0.0, 0.2, d);',
  '  float alpha = clamp(core + max(crossX, crossY) * 0.85, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.6);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getTipGeometry() {
  if (sharedTipGeo) return sharedTipGeo;
  // Boc luoi giao 19b * 0.8 (dai 0.256m phia sau mui giao)
  var geo = new THREE.CylinderGeometry(0.0112, 0.076, 0.256, 10, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -0.128);
  sharedTipGeo = geo;
  return sharedTipGeo;
}

function getWindGeometry() {
  if (sharedWindGeo) return sharedWindGeo;
  // Ban kinh vet xe gio 19b * 0.8 (scale chieu dai theo streakLen)
  var geo = new THREE.CylinderGeometry(0.032, 0.352, 1.0, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedWindGeo = geo;
  return sharedWindGeo;
}

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  // Vong song khi 19b * 0.8
  var geo = new THREE.CylinderGeometry(0.128, 0.384, 0.208, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.104);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getGlintGeometry() {
  if (sharedGlintGeo) return sharedGlintGeo;
  // Chop cuoi 19b * 0.8
  sharedGlintGeo = new THREE.PlaneGeometry(0.72, 0.72);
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
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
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
    var liveOrigin = ctx.origin;
    var direction = ctx.direction.clone().normalize();
    var targetPoint = ctx.targetPoint || null;
    var timing = ctx.timing || { charge: 45, burst: 100, fade: 155 };

    var alignQuat = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, direction);
    var burstOrigin = liveOrigin.clone();
    var endPos = new THREE.Vector3();
    var streakLen = 0.8;

    // Lop 1: Diem sang boc luoi giao, bam ctx.origin song moi khung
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
    tipMesh.visible = false;
    scene.add(tipMesh);

    // Goc cho vet xe gio va vong song khi (neo tai vi tri bung no)
    var thrustRoot = new THREE.Group();
    thrustRoot.position.copy(liveOrigin);
    thrustRoot.quaternion.copy(alignQuat);
    scene.add(thrustRoot);

    // Lop 2: Vet xe gio chay doc truc 3D
    var windMat = getWindBaseMaterial().clone();
    windMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    };
    var windMesh = new THREE.Mesh(getWindGeometry(), windMat);
    windMesh.visible = false;
    thrustRoot.add(windMesh);

    // Lop 3: Vong song khi hinh non bat ra quanh mui giao
    var ringMat = getRingBaseMaterial().clone();
    ringMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var ringMesh = new THREE.Mesh(getRingGeometry(), ringMat);
    ringMesh.visible = false;
    thrustRoot.add(ringMesh);

    // Lop 4: Chop nho cuoi duong dam (dat tai ctx.targetPoint)
    var endGlintMat = getGlintBaseMaterial().clone();
    endGlintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var endGlint = new THREE.Mesh(getGlintGeometry(), endGlintMat);
    faceFixedCamera(endGlint, 0.785);
    endGlint.visible = false;
    scene.add(endGlint);

    // Lop 5: Tia toe theo huong dam (dat tai ctx.targetPoint)
    var sparks = null;
    var sparkCounts = { low: 10, mid: 26, high: 60 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      sparks = createToeHat(scene, {
        origin: endPos.clone(),
        direction: direction,
        count: sparkCounts[quality] || 26,
        spreadAngle: 18,
        verticalSpread: 14,
        speedMin: 4.4,
        speedMax: 9.6,
        gravity: 1.8,
        drag: 3.0,
        sizeMin: 0.024,
        sizeMax: 0.06,
        stretch: 3.0,
        lifeMin: 0.1,
        lifeMax: 0.2,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.144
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
            streakLen = Math.max(0.6, dist);
            endPos.copy(targetPoint);
          } else {
            streakLen = 0.8;
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          }

          thrustRoot.position.copy(burstOrigin);
          endGlint.position.copy(endPos);

          tipMesh.visible = true;
          windMesh.visible = true;
          ringMesh.visible = true;
          endGlint.visible = true;
          spawnSparks();
        } else if (phase === 'fade') {
          ringMesh.visible = false;
        }
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        // Luon cap nhat mui giao theo ctx.origin song
        tipMesh.position.copy(liveOrigin);
        windMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          tipMat.uniforms.uOpacity.value = 0.25 + ct * 0.65;
          tipMat.uniforms.uHot.value = ct * 0.5;
          var ts = 0.75 + ct * 0.35;
          tipMesh.scale.set(ts, ts, 0.85 + ct * 0.25);
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);

          var tipFlare = 1.0 - bt * 0.35;
          tipMat.uniforms.uOpacity.value = 0.95 * tipFlare;
          tipMat.uniforms.uHot.value = 1.0 - bt * 0.4;
          var tScale = 1.35 - bt * 0.25;
          tipMesh.scale.set(tScale, tScale, 1.2);

          // Vet xe gio phong nhanh het streakLen
          var reach = 1.0 - Math.pow(1.0 - bt, 3.0);
          var len = Math.max(0.2, streakLen * reach);
          windMesh.position.z = 0;
          windMesh.scale.set(1.0, 1.0, len);
          windMesh.rotation.z = totalTime * 10.0;
          windMat.uniforms.uOpacity.value = 0.9;

          // Vong song khi mo rong nhanh roi tat (quang bay ra * 0.8)
          var rt = Math.min(1, bt * 1.45);
          var rScale = 0.45 + rt * 1.35;
          ringMesh.position.z = 0.12 + rt * 0.76;
          ringMesh.scale.set(rScale, rScale, 1.0 - rt * 0.35);
          ringMat.uniforms.uOpacity.value = (1.0 - rt) * 0.85;

          // Chop nho cuoi duong dam
          var endT = Math.max(0, (bt - 0.45) / 0.55);
          endGlintMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.85;
          var es = 0.35 + endT * 0.75;
          endGlint.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var inv = 1.0 - ft;

          tipMat.uniforms.uOpacity.value = inv * 0.6;
          tipMat.uniforms.uHot.value = 0;
          tipMesh.scale.set(1.0 - ft * 0.3, 1.0 - ft * 0.3, 1.0);

          // Vet gio mo dan va co ve phia dau duong dam (streakLen)
          var remain = Math.max(0.06, 1.0 - ft * 0.8);
          var offsetZ = streakLen * (1.0 - remain);
          windMesh.position.z = offsetZ;
          windMesh.scale.set(1.0 - ft * 0.45, 1.0 - ft * 0.45, streakLen * remain);
          windMesh.rotation.z = totalTime * 10.0;
          windMat.uniforms.uOpacity.value = inv * 0.85;

          endGlintMat.uniforms.uOpacity.value = inv * 0.4;
          if (ft >= 1.0) {
            tipMesh.visible = false;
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
        windMat.dispose();
        ringMat.dispose();
        endGlintMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      }
    };
  }
};
