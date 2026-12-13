// src/vfx/effects/ds_rx_attack.js
import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { createSongChan } from './_khoi/song_chan.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { createKhiThan } from './_khoi/khi_than.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var sharedCrackGeo = null;
var sharedCrackMat = null;
var sharedFlashGeo = null;
var sharedFlashMat = null;

var CRACK_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var CRACK_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uGrow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float r = vUv.y;',
  '  float a = vUv.x;',
  '  float radialMask = 1.0 - smoothstep(uGrow - 0.15, uGrow, r);',
  '  float innerMask = smoothstep(0.04, 0.12, r);',
  '  float sideMask = smoothstep(0.0, 0.08, a) * (1.0 - smoothstep(0.92, 1.0, a));',
  '  float zig = sin(r * 26.0 + floor(a * 5.0) * 2.1) * 0.025;',
  '  float linePos = fract(a * 5.0 + zig);',
  '  float distLine = abs(linePos - 0.5) * 2.0;',
  '  float crackCore = 1.0 - smoothstep(0.0, 0.14, distLine);',
  '  float crackEdge = 1.0 - smoothstep(0.10, 0.32, distLine);',
  '  float alpha = crackEdge * radialMask * innerMask * sideMask * uOpacity;',
  '  vec3 col = mix(uDark, uPrimary, crackCore * 0.85);',
  '  col = mix(col, uGlow, crackCore * crackCore * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var FLASH_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var FLASH_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float d = length(p);',
  '  float star = max(1.0 - abs(p.x) * 8.0, 1.0 - abs(p.y) * 8.0);',
  '  star = clamp(star, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.5, d));',
  '  float core = 1.0 - smoothstep(0.0, 0.25, d);',
  '  float alpha = clamp(core + star * 0.7, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getCrackGeometry() {
  if (sharedCrackGeo) return sharedCrackGeo;
  var segsA = 20;
  var segsR = 6;
  var halfAngle = (120 * Math.PI) / 360;
  var positions = [];
  var uvs = [];
  var indices = [];

  for (var ir = 0; ir <= segsR; ir++) {
    var r = ir / segsR;
    for (var ia = 0; ia <= segsA; ia++) {
      var u = ia / segsA;
      var ang = -halfAngle + u * halfAngle * 2;
      positions.push(Math.sin(ang) * r, 0, Math.cos(ang) * r);
      uvs.push(u, r);
    }
  }
  var row = segsA + 1;
  for (var j = 0; j < segsR; j++) {
    for (var i = 0; i < segsA; i++) {
      var a = j * row + i;
      var b = a + 1;
      var c = a + row;
      var d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }
  sharedCrackGeo = new THREE.BufferGeometry();
  sharedCrackGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sharedCrackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sharedCrackGeo.setIndex(indices);
  return sharedCrackGeo;
}

function getCrackBaseMaterial() {
  if (sharedCrackMat) return sharedCrackMat;
  sharedCrackMat = new THREE.ShaderMaterial({
    vertexShader: CRACK_VERT,
    fragmentShader: CRACK_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uGrow: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  return sharedCrackMat;
}

function getFlashGeometry() {
  if (sharedFlashGeo) return sharedFlashGeo;
  sharedFlashGeo = new THREE.PlaneGeometry(1.1, 1.1);
  return sharedFlashGeo;
}

function getFlashBaseMaterial() {
  if (sharedFlashMat) return sharedFlashMat;
  sharedFlashMat = new THREE.ShaderMaterial({
    vertexShader: FLASH_VERT,
    fragmentShader: FLASH_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedFlashMat;
}

export default {
  id: 'ds_rx_attack',
  budget: { low: 40, mid: 90, high: 200 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var origin = ctx.origin.clone();
    var direction = ctx.direction.clone().normalize();
    var range = ctx.range || ctx.radius || 3.5;
    var angleDeg = ctx.angle || 120;
    var swing = ctx.swing === -1 ? -1 : 1;
    var timing = ctx.timing || { charge: 80, burst: 150, fade: 500 };

    var yaw = Math.atan2(direction.x, direction.z);

    // Cung bổ nặng tầm thấp của lưỡi Rìu xéo / Côn (lót nền tối + sống sáng dày có trọng lượng)
    var axeArcRad = ((angleDeg + 14) * Math.PI) / 180;
    var heavySlash = createChemRongMesh(scene, {
      angleRad: axeArcRad,
      radius: range * 0.96,
      width: Math.max(1.45, range * 0.54),
      swing: swing,
      taper: 0.5,
      palette: palette,
      edgeBoost: 1.32,
      streakFreq: 8.5,
      additive: false,
      renderOrder: 13
    });
    heavySlash.mesh.position.set(origin.x, origin.y + 0.72, origin.z);
    heavySlash.mesh.rotation.set(0, yaw, -0.34 * swing);

    var flashMat = getFlashBaseMaterial().clone();
    flashMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var flashMesh = new THREE.Mesh(getFlashGeometry(), flashMat);
    flashMesh.position.copy(origin).addScaledVector(direction, 0.7);
    flashMesh.position.y += 1.55;
    faceFixedCamera(flashMesh, 0.35);
    flashMesh.visible = false;
    scene.add(flashMesh);

    var chargeDustCount = { low: 6, mid: 14, high: 26 };
    var chargeDust = createKhiThan(scene, {
      origin: origin,
      direction: direction,
      radius: 0.75,
      height: 0.9,
      mode: 'smoke',
      maxParticles: chargeDustCount[quality] || 14,
      riseSpeed: 1.4,
      particleSize: 0.28,
      opacity: 0.45,
      color: palette.secondary,
      coreColor: palette.primary
    });

    var crackMat = getCrackBaseMaterial().clone();
    crackMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uDark: { value: palette.dark.clone() },
      uGrow: { value: 0 },
      uOpacity: { value: 0 }
    };
    var crackMesh = new THREE.Mesh(getCrackGeometry(), crackMat);
    crackMesh.position.set(origin.x, origin.y + 0.03, origin.z);
    crackMesh.rotation.y = yaw;
    crackMesh.scale.set(range, 1, range);
    crackMesh.renderOrder = 4;
    crackMesh.visible = false;
    scene.add(crackMesh);

    var songChan = null;
    var impactSparks = null;
    var phaseElapsed = 0;
    var done = false;

    var sparkCounts = { low: 12, mid: 28, high: 60 };

    function triggerBurst() {
      flashMesh.visible = false;
      crackMesh.visible = true;
      heavySlash.mesh.visible = true;

      songChan = createSongChan(scene, {
        origin: origin,
        direction: direction,
        angle: angleDeg,
        maxRadius: range,
        waveHeight: 0.55,
        waveCount: quality === 'low' ? 1 : 2,
        quality: quality,
        yOffset: 0.04,
        debrisMode: 'up',
        debrisShape: 'rock',
        edgeLine: true,
        particleLife: Math.max(0.35, timing.fade / 1000),
        waveColor: palette.primary,
        additive: true
      });

      var hitPoint = origin.clone().addScaledVector(direction, range * 0.42);
      hitPoint.y += 0.15;
      impactSparks = createToeHat(scene, {
        origin: hitPoint,
        direction: new THREE.Vector3(direction.x * 0.5, 0.85, direction.z * 0.5).normalize(),
        count: sparkCounts[quality] || 28,
        spreadAngle: 65,
        verticalSpread: 35,
        speedMin: 3.0,
        speedMax: 7.5,
        gravity: 13.0,
        drag: 1.8,
        sizeMin: 0.05,
        sizeMax: 0.13,
        stretch: 2.0,
        lifeMin: 0.22,
        lifeMax: 0.48,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.5
      });
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          flashMesh.visible = true;
        } else if (phase === 'burst') {
          triggerBurst();
          return { shake: 0.25 };
        } else if (phase === 'fade') {
          flashMesh.visible = false;
        }
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          flashMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI) * 0.9;
          var s = 0.6 + ct * 0.7;
          flashMesh.scale.set(s, s, 1);
          if (chargeDust && chargeDust.update) chargeDust.update(dt);
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);
          var eased = 1.0 - Math.pow(1.0 - bt, 2.5);
          crackMat.uniforms.uGrow.value = eased;
          crackMat.uniforms.uOpacity.value = 0.9;

          var uSlash = heavySlash.uniforms;
          uSlash.uTime.value = phaseElapsed * 0.001;
          uSlash.uHead.value = eased * 1.15;
          uSlash.uTail.value = Math.max(0, (bt - 0.55) * 0.42);
          uSlash.uErode.value = 0.0;
          uSlash.uOpacity.value = Math.min(1.0, bt * 4.8);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          crackMat.uniforms.uGrow.value = 1.0;
          crackMat.uniforms.uOpacity.value = (1.0 - ft) * 0.9;

          var sDis = Math.min(1.0, ft * 2.1);
          var uSlashF = heavySlash.uniforms;
          uSlashF.uTime.value = (timing.burst + phaseElapsed) * 0.001;
          uSlashF.uHead.value = 1.15;
          uSlashF.uTail.value = 0.16 + sDis * 1.02;
          uSlashF.uErode.value = sDis * 1.08;
          uSlashF.uOpacity.value = Math.max(0, 1.0 - sDis);
          if (ft >= 1.0) {
            done = true;
          }
        }

        if (songChan && songChan.update) songChan.update(dt);
        if (impactSparks && impactSparks.update) impactSparks.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        heavySlash.dispose();
        scene.remove(flashMesh);
        scene.remove(crackMesh);
        flashMat.dispose();
        crackMat.dispose();
        if (chargeDust && chargeDust.dispose) chargeDust.dispose();
        if (songChan && songChan.dispose) songChan.dispose();
        if (impactSparks && impactSparks.dispose) impactSparks.dispose();
      }
    };
  }
};
