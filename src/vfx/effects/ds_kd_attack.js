// src/vfx/effects/ds_kd_attack.js
// Dai Kiem Dong nhip 1 & 2 (1A - Trong Kiem Pha Son Tram):
// Ban kiem khi rong day dam luc 3D + Song chan phu lech goc + Chop mui trong kiem + Ranh cay nang luong mat dat.

import * as THREE from 'three';
import { createChemRongMesh, resolveElementIndex } from './_khoi/chem_rong.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { getTiaLoeGeometry, cloneTiaLoeMaterial } from '../shaders/chem_rong_shader.js';

var DEG2RAD = Math.PI / 180;
var SPARK_COUNTS = { low: 18, mid: 42, high: 88 };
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
  '  float pulse = 1.0 - smoothstep(0.0, 0.38, dist);',
  '  float silk = 0.84 + 0.16 * sin(vUv.x * 12.0);',
  '  float edgeY = pow(sin(vUv.y * 3.14159265), 0.85);',
  '  float alpha = pulse * edgeY * silk * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary * 1.2, uGlow * 1.2, pulse * 0.65);',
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
    var element = ctx.element || 'kim';
    var elIdx = resolveElementIndex(ctx);
    var quality = ctx.quality || 'mid';
    var swing = ctx.swing === 1 ? 1 : -1;
    var range = ctx.range || ctx.radius || 2.8;
    var baseAngleDeg = ctx.angle || 95;
    var mainAngleRad = (baseAngleDeg + 26) * DEG2RAD;
    var groundAngleRad = (baseAngleDeg + 14) * DEG2RAD;
    var yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    var slopePitch = ctx.slopePitch || 0;

    var originX = ctx.origin.x;
    var originY = ctx.origin.y;
    var originZ = ctx.origin.z;

    var centerH = 1.04;
    var maxSafeTilt = Math.asin(Math.min(0.95, (centerH - 0.16) / Math.max(0.5, range)));
    var tilt = -Math.min(0.24, maxSafeTilt);
    var rotZ = tilt * swing;

    // 1. Luoi trong kiem day va nang, vom 3D cao 0.22m
    var mainWidth = Math.max(1.38, range * 0.60);
    var mainSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad,
      radius: range * 1.05,
      width: mainWidth,
      swing: swing,
      taper: 0.54,
      crown: 0.22,
      palette: palette,
      edgeBoost: 1.38,
      streakFreq: 10.5,
      additive: false,
      renderOrder: 13
    });
    mainSlash.mesh.position.set(originX, originY + centerH, originZ);
    mainSlash.mesh.rotation.order = 'YXZ';
    mainSlash.mesh.rotation.set(-slopePitch, yaw, rotZ);

    // 2. Song chan phu giao cheo tao do day khoi cua Dai Kiem Dong
    var bevelWave = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad * 0.92,
      radius: range * 1.10,
      width: Math.max(0.68, range * 0.30),
      swing: swing,
      taper: 0.72,
      crown: -0.12,
      palette: palette,
      edgeBoost: 1.18,
      streakFreq: 14.0,
      additive: true,
      renderOrder: 12
    });
    bevelWave.mesh.position.set(originX, originY + centerH - 0.05, originZ);
    bevelWave.mesh.rotation.order = 'YXZ';
    bevelWave.mesh.rotation.set(-slopePitch, yaw, -rotZ * 0.45);

    // 3. Ranh nang luong cay xoi tren mat dat
    var groundSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: groundAngleRad,
      radius: range * 1.06,
      width: Math.max(0.85, range * 0.38),
      swing: swing,
      taper: 0.76,
      crown: 0.03,
      palette: palette,
      edgeBoost: 1.02,
      streakFreq: 9.5,
      additive: true,
      renderOrder: 8
    });
    groundSlash.mesh.position.set(originX, originY + 0.06, originZ);
    groundSlash.mesh.rotation.order = 'YXZ';
    groundSlash.mesh.rotation.set(-slopePitch, yaw, 0);

    // 4. Tu luc hoa van Dong Son + Chop mui trong kiem bam dinh uHead
    var chargeMat = getChargeBaseMaterial().clone();
    chargeMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    };
    var chargeMesh = new THREE.Mesh(getChargeGeometry(), chargeMat);
    chargeMesh.position.set(originX, originY + centerH, originZ);
    chargeMesh.rotation.order = 'YXZ';
    chargeMesh.rotation.set(-slopePitch, yaw, rotZ);
    chargeMesh.scale.set(range * mainAngleRad, 1, range);
    chargeMesh.renderOrder = 15;
    chargeMesh.visible = false;
    scene.add(chargeMesh);

    var glintMat = cloneTiaLoeMaterial();
    glintMat.uniforms.uColor.value.copy(palette.primary);
    glintMat.uniforms.uGlow.value.copy(palette.glow);
    var tipGlint = new THREE.Mesh(getTiaLoeGeometry(), glintMat);
    tipGlint.frustumCulled = false;
    tipGlint.renderOrder = 16;
    tipGlint.visible = false;
    scene.add(tipGlint);

    var sparks = null;
    var embers = null;
    var phaseTime = 0;
    var totalTime = 0;
    var done = false;
    var disposed = false;

    var tCharge = Math.max(0.01, (ctx.timing.charge || 65) * 0.001);
    var tBurst = Math.max(0.01, (ctx.timing.burst || 135) * 0.001);
    var tFade = Math.max(0.01, (ctx.timing.fade || 220) * 0.001);

    var cosY = Math.cos(yaw);
    var sinY = Math.sin(yaw);
    var cosZ = Math.cos(rotZ);
    var sinZ = Math.sin(rotZ);

    function placeTipGlint(arcU) {
      var cu = Math.max(0.0, Math.min(1.0, arcU));
      var theta = (cu - 0.5) * mainAngleRad * swing;
      var r = range * 1.02;
      var lx = Math.sin(theta) * r;
      var lz = Math.cos(theta) * r;
      var rx = lx * cosZ;
      var ry = lx * sinZ;
      tipGlint.position.set(
        originX + rx * cosY + lz * sinY,
        originY + centerH + ry,
        originZ - rx * sinY + lz * cosY
      );
      faceFixedCamera(tipGlint, (0.3 + cu * 0.85) * swing);
    }

    function spawnSparks() {
      var count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      var midTheta = 0.06 * mainAngleRad * swing;
      var sx = Math.sin(midTheta) * (range * 0.82);
      var sz = Math.cos(midTheta) * (range * 0.82);
      tmpPos.set(
        originX + sx * cosY + sz * sinY,
        originY + centerH * 0.88,
        originZ - sx * sinY + sz * cosY
      );
      var tangentLocalX = Math.cos(midTheta) * swing;
      var tangentLocalZ = -Math.sin(midTheta) * swing;
      tmpDir.set(
        tangentLocalX * cosY + tangentLocalZ * sinY,
        elIdx === 3 ? 0.24 : -0.10,
        -tangentLocalX * sinY + tangentLocalZ * cosY
      ).normalize();

      var lifeMax = Math.max(0.18, (tBurst + tFade) * 1.02);
      var grav = elIdx === 3 ? -2.0 : (elIdx === 1 ? 1.2 : (elIdx === 4 ? 14.0 : 6.8));
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 52,
        verticalSpread: 24,
        speedMin: range * 1.6,
        speedMax: range * 3.4,
        gravity: grav,
        drag: 2.7,
        sizeMin: 0.06,
        sizeMax: elIdx === 4 ? 0.15 : 0.13,
        stretch: elIdx === 0 ? 4.0 : 3.1,
        lifeMin: lifeMax * 0.55,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.34
      });
    }

    function spawnEmbers() {
      var count = EMBER_COUNTS[quality] || EMBER_COUNTS.mid;
      tmpPos.set(
        originX + ctx.direction.x * (range * 0.68),
        originY + centerH * 0.78,
        originZ + ctx.direction.z * (range * 0.68)
      );
      tmpDir.set(0, 1, 0);
      embers = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 85,
        verticalSpread: 38,
        speedMin: 0.8,
        speedMax: 2.4,
        gravity: elIdx === 4 ? 4.5 : -0.9,
        drag: 2.4,
        sizeMin: 0.045,
        sizeMax: 0.095,
        stretch: 1.3,
        lifeMin: tFade * 0.6,
        lifeMax: Math.max(0.22, tFade * 1.05),
        coreColor: palette.primary,
        color: palette.secondary,
        spawnRadius: range * 0.45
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
          bevelWave.mesh.visible = true;
          groundSlash.mesh.visible = true;
          tipGlint.visible = true;
          spawnSparks();
          return { shake: 0.11 };
        } else if (phase === 'fade') {
          chargeMesh.visible = false;
          tipGlint.visible = false;
          spawnEmbers();
        }
        return null;
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          var cp = Math.min(1, phaseTime / tCharge);
          chargeMat.uniforms.uProgress.value = swing === 1 ? cp : 1.0 - cp;
          chargeMat.uniforms.uOpacity.value = Math.sin(cp * Math.PI) * 0.92;
        } else if (phase === 'burst') {
          var bp = Math.min(1, phaseTime / tBurst);
          var easeOut = 1.0 - Math.pow(1.0 - bp, 2.5);

          var uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = easeOut * 1.14;
          uMain.uTail.value = Math.max(0, (bp - 0.66) * 0.34);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, bp * 4.8);

          var wp = Math.max(0, (bp - 0.05) / 0.95);
          var wEase = 1.0 - Math.pow(1.0 - wp, 2.3);
          var uBev = bevelWave.uniforms;
          uBev.uTime.value = totalTime + 1.4;
          uBev.uHead.value = wEase * 1.13;
          uBev.uTail.value = Math.max(0, (wp - 0.56) * 0.44);
          uBev.uErode.value = 0.0;
          uBev.uOpacity.value = 0.72 * Math.min(1.0, wp * 4.5);

          var uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.12;
          uGnd.uTail.value = Math.max(0, (bp - 0.66) * 0.32);
          uGnd.uErode.value = 0.0;
          uGnd.uOpacity.value = 0.48 * Math.min(1.0, bp * 3.8);

          placeTipGlint(Math.min(0.98, easeOut));
          var gs = (0.95 - bp * 0.35) * Math.max(1.0, range * 0.45);
          tipGlint.scale.set(gs, gs * 0.68, 1);
          glintMat.uniforms.uOpacity.value = (1.0 - bp * 0.5) * 0.94;
        } else if (phase === 'fade') {
          var fp = Math.min(1, phaseTime / tFade);
          var dissolve = Math.max(0, (fp - 0.28) / 0.72);

          var uMainF = mainSlash.uniforms;
          uMainF.uTime.value = totalTime;
          uMainF.uHead.value = 1.15;
          uMainF.uTail.value = 0.12 + dissolve * 1.05;
          uMainF.uErode.value = dissolve * 1.05;
          uMainF.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.94);

          var uBevF = bevelWave.uniforms;
          uBevF.uTime.value = totalTime + 1.4;
          uBevF.uHead.value = 1.14;
          uBevF.uTail.value = 0.18 + dissolve * 1.05;
          uBevF.uErode.value = dissolve * 1.10;
          uBevF.uOpacity.value = 0.72 * Math.max(0, 1.0 - fp * 1.12);

          var uGndF = groundSlash.uniforms;
          uGndF.uTime.value = totalTime;
          uGndF.uHead.value = 1.12;
          uGndF.uTail.value = 0.12 + dissolve * 1.05;
          uGndF.uErode.value = dissolve * 1.1;
          uGndF.uOpacity.value = 0.48 * Math.max(0, 1.0 - dissolve);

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
        bevelWave.dispose();
        groundSlash.dispose();
        scene.remove(chargeMesh);
        scene.remove(tipGlint);
        chargeMat.dispose();
        glintMat.dispose();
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
