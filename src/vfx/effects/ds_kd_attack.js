// src/vfx/effects/ds_kd_attack.js
import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { createToeHat } from './_khoi/toe_hat.js';

var DEG2RAD = Math.PI / 180;
var SPARK_COUNTS = { low: 16, mid: 38, high: 80 };
var EMBER_COUNTS = { low: 8, mid: 20, high: 45 };
var tmpPos = new THREE.Vector3();
var tmpDir = new THREE.Vector3();

var sharedChargeGeo = null;
var sharedChargeMat = null;

var CHARGE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var CHARGE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float head = uProgress;',
  '  float dist = abs(vUv.x - head);',
  '  float pulse = 1.0 - smoothstep(0.0, 0.35, dist);',
  '  float tooth = 0.55 + 0.45 * sin(vUv.x * 44.0);',
  '  float edgeY = sin(vUv.y * 3.14159265);',
  '  float alpha = pulse * edgeY * tooth * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, pulse * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getChargeGeometry() {
  if (sharedChargeGeo) return sharedChargeGeo;
  var segs = 24;
  var positions = [];
  var uvs = [];
  var indices = [];
  for (var i = 0; i <= segs; i++) {
    var t = i / segs;
    var a = t - 0.5;
    var s = Math.sin(a);
    var c = Math.cos(a);
    positions.push(s * 0.8, 0, c * 0.8);
    positions.push(s * 1.0, 0, c * 1.0);
    uvs.push(t, 0);
    uvs.push(t, 1);
    if (i < segs) {
      var b = i * 2;
      indices.push(b, b + 1, b + 2);
      indices.push(b + 1, b + 3, b + 2);
    }
  }
  sharedChargeGeo = new THREE.BufferGeometry();
  sharedChargeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sharedChargeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sharedChargeGeo.setIndex(indices);
  return sharedChargeGeo;
}

function getChargeBaseMaterial() {
  if (sharedChargeMat) return sharedChargeMat;
  sharedChargeMat = new THREE.ShaderMaterial({
    vertexShader: CHARGE_VERT,
    fragmentShader: CHARGE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedChargeMat;
}

export default {
  id: 'ds_kd_attack',
  budget: { low: 40, mid: 100, high: 220 },

  create: function (ctx) {
    var scene = ctx.scene;
    var palette = ctx.palette;
    var quality = ctx.quality || 'mid';
    var swing = ctx.swing === 1 ? 1 : -1;
    var range = ctx.range || ctx.radius || 2.5;
    var baseAngleDeg = ctx.angle || 60;
    var mainAngleRad = (baseAngleDeg + 20) * DEG2RAD;
    var groundAngleRad = (baseAngleDeg + 10) * DEG2RAD;
    var yaw = Math.atan2(ctx.direction.x, ctx.direction.z);

    var originX = ctx.origin.x;
    var originY = ctx.origin.y;
    var originZ = ctx.origin.z;

    var centerH = 1.05;
    var maxSafeTilt = Math.asin(Math.min(0.95, (centerH - 0.16) / Math.max(0.5, range)));
    var tilt = -Math.min(0.24, maxSafeTilt);
    var rotZ = tilt * swing;

    // 1. Vet chem chinh day va nang hon han doan kiem
    var mainWidth = Math.max(1.25, range * 0.56);
    var mainSlash = createChemRongMesh(scene, {
      angleRad: mainAngleRad,
      radius: range,
      width: mainWidth,
      swing: swing,
      taper: 0.58,
      palette: palette,
      edgeBoost: 1.28,
      streakFreq: 10.0,
      additive: false,
      renderOrder: 12
    });
    mainSlash.mesh.position.set(originX, originY + centerH, originZ);
    mainSlash.mesh.rotation.set(0, yaw, rotZ);

    // 2. Lop vet mo tren mat dat tang cam giac nang
    var groundSlash = createChemRongMesh(scene, {
      angleRad: groundAngleRad,
      radius: range * 1.04,
      width: Math.max(0.75, range * 0.34),
      swing: swing,
      taper: 0.78,
      palette: palette,
      edgeBoost: 0.92,
      streakFreq: 9.0,
      additive: true,
      renderOrder: 8
    });
    groundSlash.mesh.position.set(originX, originY + 0.06, originZ);
    groundSlash.mesh.rotation.set(0, yaw, 0);

    // 3. Tu luc: hoa van trong dong loe doc cung chem
    var chargeMat = getChargeBaseMaterial().clone();
    chargeMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    };
    var chargeMesh = new THREE.Mesh(getChargeGeometry(), chargeMat);
    chargeMesh.position.set(originX, originY + centerH, originZ);
    chargeMesh.rotation.set(0, yaw, rotZ);
    chargeMesh.scale.set(range * mainAngleRad, 1, range);
    chargeMesh.renderOrder = 14;
    chargeMesh.visible = false;
    scene.add(chargeMesh);

    var sparks = null;
    var embers = null;
    var phaseTime = 0;
    var totalTime = 0;
    var done = false;
    var disposed = false;

    var tCharge = Math.max(0.01, (ctx.timing.charge || 60) * 0.001);
    var tBurst = Math.max(0.01, (ctx.timing.burst || 120) * 0.001);
    var tFade = Math.max(0.01, (ctx.timing.fade || 200) * 0.001);

    var cosY = Math.cos(yaw);
    var sinY = Math.sin(yaw);

    function spawnSparks() {
      var count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      var midTheta = 0.05 * mainAngleRad * swing;
      var sx = Math.sin(midTheta) * (range * 0.76);
      var sz = Math.cos(midTheta) * (range * 0.76);
      tmpPos.set(
        originX + sx * cosY + sz * sinY,
        originY + centerH * 0.88,
        originZ - sx * sinY + sz * cosY
      );
      var tangentLocalX = Math.cos(midTheta) * swing;
      var tangentLocalZ = -Math.sin(midTheta) * swing;
      tmpDir.set(
        tangentLocalX * cosY + tangentLocalZ * sinY,
        -0.12,
        -tangentLocalX * sinY + tangentLocalZ * cosY
      ).normalize();

      var lifeMax = Math.max(0.14, (tBurst + tFade) * 0.95);
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 48,
        verticalSpread: 22,
        speedMin: range * 1.5,
        speedMax: range * 3.1,
        gravity: 6.5,
        drag: 2.8,
        sizeMin: 0.05,
        sizeMax: 0.12,
        stretch: 3.0,
        lifeMin: lifeMax * 0.5,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.3
      });
    }

    function spawnEmbers() {
      var count = EMBER_COUNTS[quality] || EMBER_COUNTS.mid;
      tmpPos.set(
        originX + ctx.direction.x * (range * 0.65),
        originY + centerH * 0.8,
        originZ + ctx.direction.z * (range * 0.65)
      );
      tmpDir.set(0, 1, 0);
      embers = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 75,
        verticalSpread: 35,
        speedMin: 0.7,
        speedMax: 2.2,
        gravity: -0.6,
        drag: 2.4,
        sizeMin: 0.04,
        sizeMax: 0.09,
        stretch: 1.2,
        lifeMin: tFade * 0.55,
        lifeMax: Math.max(0.18, tFade),
        coreColor: palette.primary,
        color: palette.secondary,
        spawnRadius: range * 0.42
      });
    }

    return {
      onPhase: function (phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          chargeMesh.visible = true;
        } else if (phase === 'burst') {
          chargeMesh.visible = false;
          mainSlash.mesh.visible = true;
          groundSlash.mesh.visible = true;
          spawnSparks();
          return { shake: 0.1 };
        } else if (phase === 'fade') {
          chargeMesh.visible = false;
          spawnEmbers();
        }
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          var cp = Math.min(1, phaseTime / tCharge);
          chargeMat.uniforms.uProgress.value = swing === 1 ? cp : 1.0 - cp;
          chargeMat.uniforms.uOpacity.value = Math.sin(cp * Math.PI) * 0.9;
        } else if (phase === 'burst') {
          var bp = Math.min(1, phaseTime / tBurst);
          var easeOut = 1.0 - Math.pow(1.0 - bp, 2.4);

          var uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = easeOut * 1.14;
          uMain.uTail.value = Math.max(0, (bp - 0.68) * 0.32);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, bp * 4.5);

          var uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.12;
          uGnd.uTail.value = Math.max(0, (bp - 0.68) * 0.3);
          uGnd.uErode.value = 0.0;
          uGnd.uOpacity.value = 0.42 * Math.min(1.0, bp * 3.8);
        } else if (phase === 'fade') {
          var fp = Math.min(1, phaseTime / tFade);
          var dissolve = Math.max(0, (fp - 0.32) / 0.68);

          var uMainF = mainSlash.uniforms;
          uMainF.uTime.value = totalTime;
          uMainF.uHead.value = 1.15;
          uMainF.uTail.value = 0.1 + dissolve * 1.05;
          uMainF.uErode.value = dissolve * 1.05;
          uMainF.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.94);

          var uGndF = groundSlash.uniforms;
          uGndF.uTime.value = totalTime;
          uGndF.uHead.value = 1.12;
          uGndF.uTail.value = 0.1 + dissolve * 1.05;
          uGndF.uErode.value = dissolve * 1.1;
          uGndF.uOpacity.value = 0.42 * Math.max(0, 1.0 - dissolve);

          if (fp >= 1 && (!sparks || sparks.isFinished()) && (!embers || embers.isFinished())) {
            done = true;
          }
        }

        if (sparks) sparks.update(dt);
        if (embers) embers.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        mainSlash.dispose();
        groundSlash.dispose();
        scene.remove(chargeMesh);
        chargeMat.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
        if (embers) {
          embers.dispose();
          embers = null;
        }
      }
    };
  }
};
