// src/vfx/effects/tt_dk_attack.js
// Doan kiem nhip 1 & 2 (1A - Tam Tang Kiem Khi 3D):
// - Tang 1: Luoi cung kiem khi 3D vom cong (5 vat chat Ngu Hanh + loi toi tuong phan).
// - Tang 2: Song khi phu giao thoa cheo goc (+rotZ) tao do day khoi that tu goc chuc 36 do.
// - Tang 3: Chop mui kiem xe khong khi chay bam sat dinh uHead suot nhip vung + vet luot mat dat + tia 5 hanh.

import * as THREE from 'three';
import { createChemRongMesh, resolveElementIndex } from './_khoi/chem_rong.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { getTiaLoeGeometry, cloneTiaLoeMaterial } from '../shaders/chem_rong_shader.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 16, mid: 36, high: 72 };
const tmpPos = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

export default {
  id: 'tt_dk_attack',
  budget: { low: 40, mid: 100, high: 250 },

  create: function (ctx) {
    const scene = ctx.scene;
    const palette = ctx.palette;
    const element = ctx.element || 'kim';
    const elIdx = resolveElementIndex(ctx);
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 2.5;
    const baseAngleDeg = ctx.angle || 120;
    const mainAngleRad = (baseAngleDeg + 22) * DEG2RAD;
    const groundAngleRad = (baseAngleDeg + 8) * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    const slopePitch = ctx.slopePitch || 0;

    const originX = ctx.origin.x;
    const originY = ctx.origin.y;
    const originZ = ctx.origin.z;

    const centerH = 1.02;
    const maxSafeTilt = Math.asin(Math.min(0.95, (centerH - 0.14) / Math.max(0.5, range)));
    const tilt = -Math.min(0.30, maxSafeTilt);
    const rotZ = tilt * swing;

    const mainWidth = Math.max(0.92, range * 0.46);
    const mainSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad,
      radius: range * 1.04,
      width: mainWidth,
      swing: swing,
      taper: 0.62,
      crown: 0.18,
      palette: palette,
      edgeBoost: 1.32,
      streakFreq: 14.0,
      additive: false,
      renderOrder: 13
    });
    mainSlash.mesh.position.set(originX, originY + centerH, originZ);
    mainSlash.mesh.rotation.order = 'YXZ';
    mainSlash.mesh.rotation.set(-slopePitch, yaw, rotZ);

    // Lop song kiem giao cheo 3D tao do day the tich khi nhin tu camera 36 do
    const crossRib = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad * 0.94,
      radius: range * 1.08,
      width: Math.max(0.46, range * 0.24),
      swing: swing,
      taper: 0.78,
      crown: -0.10,
      palette: palette,
      edgeBoost: 1.15,
      streakFreq: 18.0,
      additive: true,
      renderOrder: 12
    });
    crossRib.mesh.position.set(originX, originY + centerH - 0.04, originZ);
    crossRib.mesh.rotation.order = 'YXZ';
    crossRib.mesh.rotation.set(-slopePitch, yaw, -rotZ * 0.52);

    const groundSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: groundAngleRad,
      radius: range * 1.02,
      width: Math.max(0.52, range * 0.28),
      swing: swing,
      taper: 0.82,
      crown: 0.02,
      palette: palette,
      edgeBoost: 0.95,
      streakFreq: 11.0,
      additive: true,
      renderOrder: 8
    });
    groundSlash.mesh.position.set(originX, originY + 0.055, originZ);
    groundSlash.mesh.rotation.order = 'YXZ';
    groundSlash.mesh.rotation.set(-slopePitch, yaw, 0);

    const glintMat = cloneTiaLoeMaterial();
    glintMat.uniforms.uColor.value.copy(palette.primary);
    glintMat.uniforms.uGlow.value.copy(palette.glow);
    const glintMesh = new THREE.Mesh(getTiaLoeGeometry(), glintMat);
    glintMesh.frustumCulled = false;
    glintMesh.renderOrder = 16;
    glintMesh.visible = false;
    scene.add(glintMesh);

    const cosZ = Math.cos(rotZ);
    const sinZ = Math.sin(rotZ);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    function placeGlintAtArcU(arcU, radMul) {
      const clampedU = Math.max(0.0, Math.min(1.0, arcU));
      const theta = (clampedU - 0.5) * mainAngleRad * swing;
      const r = range * radMul;
      const lx = Math.sin(theta) * r;
      const lz = Math.cos(theta) * r;
      const rx = lx * cosZ;
      const ry = lx * sinZ;
      glintMesh.position.set(
        originX + rx * cosY + lz * sinY,
        originY + centerH + ry,
        originZ - rx * sinY + lz * cosY
      );
      faceFixedCamera(glintMesh, (0.35 + clampedU * 0.8) * swing);
    }

    placeGlintAtArcU(0.0, 0.78);

    let sparks = null;
    let phaseTime = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    const tCharge = Math.max(0.01, (ctx.timing.charge || 60) * 0.001);
    const tBurst = Math.max(0.01, (ctx.timing.burst || 130) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 210) * 0.001);

    function spawnSparks() {
      const count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      const midTheta = 0.08 * mainAngleRad * swing;
      const sx = Math.sin(midTheta) * (range * 0.82);
      const sz = Math.cos(midTheta) * (range * 0.82);
      tmpPos.set(
        originX + sx * cosY + sz * sinY,
        originY + centerH * 0.88,
        originZ - sx * sinY + sz * cosY
      );
      const tangentLocalX = Math.cos(midTheta) * swing;
      const tangentLocalZ = -Math.sin(midTheta) * swing;
      tmpDir.set(
        tangentLocalX * cosY + tangentLocalZ * sinY,
        elIdx === 3 ? 0.22 : -0.14,
        -tangentLocalX * sinY + tangentLocalZ * cosY
      ).normalize();

      const lifeMax = Math.max(0.16, (tBurst + tFade) * 0.98);
      const grav = elIdx === 3 ? -1.8 : (elIdx === 1 ? 1.2 : (elIdx === 4 ? 12.5 : 5.5));
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 46,
        verticalSpread: 22,
        speedMin: range * 1.6,
        speedMax: range * (elIdx === 0 ? 3.8 : 3.1),
        gravity: grav,
        drag: elIdx === 1 ? 3.6 : 2.8,
        sizeMin: 0.055,
        sizeMax: elIdx === 4 ? 0.13 : 0.11,
        stretch: elIdx === 0 ? 4.0 : 3.2,
        lifeMin: lifeMax * 0.55,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.30
      });
    }

    return {
      onPhase: function (phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          glintMesh.visible = true;
          placeGlintAtArcU(0.0, 0.78);
        } else if (phase === 'burst') {
          glintMesh.visible = true;
          mainSlash.mesh.visible = true;
          crossRib.mesh.visible = true;
          groundSlash.mesh.visible = true;
          spawnSparks();
          return { shake: 0.07 };
        } else if (phase === 'fade') {
          glintMesh.visible = false;
        }
        return null;
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          const p = Math.min(1, phaseTime / tCharge);
          const s = 0.30 + Math.sin(p * Math.PI) * 0.62;
          placeGlintAtArcU(p * 0.08, 0.80);
          glintMesh.scale.set(s, s, 1);
          glintMat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.95;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const easeOut = 1.0 - Math.pow(1.0 - p, 2.7);
          const headVal = easeOut * 1.14;

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = headVal;
          uMain.uTail.value = Math.max(0, (p - 0.62) * 0.38);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, p * 5.0);

          const ribP = Math.max(0, (p - 0.06) / 0.94);
          const ribEase = 1.0 - Math.pow(1.0 - ribP, 2.4);
          const uRib = crossRib.uniforms;
          uRib.uTime.value = totalTime + 1.7;
          uRib.uHead.value = ribEase * 1.12;
          uRib.uTail.value = Math.max(0, (ribP - 0.55) * 0.45);
          uRib.uErode.value = 0.0;
          uRib.uOpacity.value = 0.68 * Math.min(1.0, ribP * 4.5);

          const uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.10;
          uGnd.uTail.value = Math.max(0, (p - 0.62) * 0.35);
          uGnd.uErode.value = 0.0;
          uGnd.uOpacity.value = 0.44 * Math.min(1.0, p * 3.8);

          // Chop mui kiem xe gio bam sat dinh uHead suot quy dao chem!
          placeGlintAtArcU(Math.min(0.98, easeOut), 0.98);
          const gs = (0.78 - p * 0.32) * Math.max(0.85, range * 0.42);
          glintMesh.scale.set(gs, gs * 0.65, 1);
          glintMat.uniforms.uOpacity.value = (1.0 - p * 0.55) * 0.92;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseTime / tFade);
          const dissolve = Math.max(0, (p - 0.24) / 0.76);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = 1.15;
          uMain.uTail.value = 0.14 + dissolve * 1.05;
          uMain.uErode.value = dissolve * 1.06;
          uMain.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.94);

          const uRib = crossRib.uniforms;
          uRib.uTime.value = totalTime + 1.7;
          uRib.uHead.value = 1.14;
          uRib.uTail.value = 0.18 + dissolve * 1.05;
          uRib.uErode.value = dissolve * 1.12;
          uRib.uOpacity.value = 0.68 * Math.max(0, 1.0 - p * 1.15);

          const uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = 1.12;
          uGnd.uTail.value = 0.14 + dissolve * 1.05;
          uGnd.uErode.value = dissolve * 1.10;
          uGnd.uOpacity.value = 0.44 * Math.max(0, 1.0 - dissolve);

          if (p >= 1 && (!sparks || sparks.isFinished())) {
            done = true;
          }
        }

        if (sparks) {
          sparks.update(dt);
        }
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        mainSlash.dispose();
        crossRib.dispose();
        groundSlash.dispose();
        scene.remove(glintMesh);
        glintMat.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      }
    };
  }
};
