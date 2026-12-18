// src/vfx/effects/tt_dk_attack3.js
// Doan kiem nhip 3 Ket Lieu (1A - Song Long Hoi Phong Tram 320 do):
// Hai luoi kiem khi 3D xoan cheo nguoc goc + Song Kiem Khi Bung No phinh ban kinh ra ngoai 1.24x!

import * as THREE from 'three';
import { createChemRongMesh, resolveElementIndex } from './_khoi/chem_rong.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { getTiaLoeGeometry, cloneTiaLoeMaterial } from '../shaders/chem_rong_shader.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 24, mid: 56, high: 110 };
const tmpPos = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

export default {
  id: 'tt_dk_attack3',
  budget: { low: 60, mid: 140, high: 320 },

  create: function (ctx) {
    const scene = ctx.scene;
    const palette = ctx.palette;
    const element = ctx.element || 'kim';
    const elIdx = resolveElementIndex(ctx);
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 2.5;
    const baseAngleDeg = ctx.angle || 300;
    const mainAngleDeg = Math.min(350, baseAngleDeg + 22);
    const mainAngleRad = mainAngleDeg * DEG2RAD;
    const groundAngleRad = baseAngleDeg * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    const slopePitch = ctx.slopePitch || 0;
    const dirX = ctx.direction.x;
    const dirZ = ctx.direction.z;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const lockedOrigin = new THREE.Vector3().copy(ctx.origin);
    const slashH = 0.98;

    const mainWidth = Math.max(1.22, range * 0.58);
    const mainSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad,
      radius: range * 1.05,
      width: mainWidth,
      swing: swing,
      taper: 0.56,
      crown: 0.20,
      palette: palette,
      edgeBoost: 1.38,
      streakFreq: 15.0,
      additive: false,
      renderOrder: 13
    });
    mainSlash.mesh.rotation.order = 'YXZ';
    mainSlash.mesh.rotation.set(-slopePitch, yaw, -0.16 * swing);

    // Tang kiem khi xoan cheo nguoc goc tao loc kiem 3D
    const crossSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: mainAngleRad * 0.92,
      radius: range * 1.08,
      width: Math.max(0.76, range * 0.36),
      swing: swing,
      taper: 0.72,
      crown: -0.14,
      palette: palette,
      edgeBoost: 1.22,
      streakFreq: 19.0,
      additive: true,
      renderOrder: 12
    });
    crossSlash.mesh.rotation.order = 'YXZ';
    crossSlash.mesh.rotation.set(-slopePitch, yaw, 0.14 * swing);

    const groundScratch = createChemRongMesh(scene, {
      element: element,
      angleRad: groundAngleRad,
      radius: range * 1.04,
      width: Math.max(0.45, range * 0.22),
      swing: swing,
      taper: 0.80,
      crown: 0.02,
      palette: palette,
      edgeBoost: 1.15,
      streakFreq: 16.0,
      additive: true,
      renderOrder: 8
    });
    groundScratch.mesh.rotation.order = 'YXZ';
    groundScratch.mesh.rotation.set(-slopePitch, yaw, 0);

    // Song kiem khi bung toa ra xa o cuoi vong xoay
    const waveBlade = createChemRongMesh(scene, {
      element: element,
      angleRad: Math.min(260, baseAngleDeg * 0.82) * DEG2RAD,
      radius: range * 1.02,
      width: Math.max(0.48, range * 0.24),
      swing: swing,
      taper: 0.68,
      crown: 0.12,
      palette: palette,
      edgeBoost: 1.42,
      streakFreq: 14.0,
      additive: false,
      renderOrder: 15
    });
    waveBlade.mesh.rotation.order = 'YXZ';
    waveBlade.mesh.rotation.set(-slopePitch, yaw, -0.06 * swing);

    const glintMat = cloneTiaLoeMaterial();
    glintMat.uniforms.uColor.value.copy(palette.primary);
    glintMat.uniforms.uGlow.value.copy(palette.glow);
    const glintMesh = new THREE.Mesh(getTiaLoeGeometry(), glintMat);
    glintMesh.frustumCulled = false;
    glintMesh.renderOrder = 16;
    glintMesh.visible = false;
    faceFixedCamera(glintMesh, 0.25 * swing);
    scene.add(glintMesh);

    let sparks = null;
    let phaseTime = 0;
    let totalTime = 0;
    let waveActive = false;
    let waveAge = 0;
    let done = false;
    let disposed = false;

    const tCharge = Math.max(0.01, (ctx.timing.charge || 75) * 0.001);
    const tBurst = Math.max(0.01, (ctx.timing.burst || 220) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 260) * 0.001);
    const waveLaunchAt = tBurst * 0.68;
    const waveDuration = Math.max(0.12, (tBurst - waveLaunchAt) + tFade * 0.92);

    function syncPositionsToOrigin(pos) {
      mainSlash.mesh.position.set(pos.x, pos.y + slashH, pos.z);
      crossSlash.mesh.position.set(pos.x, pos.y + slashH - 0.04, pos.z);
      groundScratch.mesh.position.set(pos.x, pos.y + 0.055, pos.z);
      waveBlade.mesh.position.set(pos.x, pos.y + slashH, pos.z);

      const startTheta = -0.5 * mainAngleRad * swing;
      const lx = Math.sin(startTheta) * (range * 0.72);
      const lz = Math.cos(startTheta) * (range * 0.72);
      glintMesh.position.set(
        pos.x + lx * cosY + lz * sinY,
        pos.y + slashH,
        pos.z - lx * sinY + lz * cosY
      );
    }

    syncPositionsToOrigin(lockedOrigin);

    function spawnSparks() {
      const count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      tmpPos.set(lockedOrigin.x, lockedOrigin.y + slashH * 0.9, lockedOrigin.z);
      tmpDir.set(dirX, elIdx === 3 ? 0.25 : 0.12, dirZ).normalize();

      const lifeMax = Math.max(0.18, (tBurst + tFade) * 0.95);
      const grav = elIdx === 3 ? -2.0 : (elIdx === 1 ? 1.2 : (elIdx === 4 ? 13.0 : 6.0));
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 310,
        verticalSpread: 24,
        speedMin: range * 1.5,
        speedMax: range * 3.3,
        gravity: grav,
        drag: elIdx === 1 ? 3.5 : 2.8,
        sizeMin: 0.06,
        sizeMax: 0.14,
        stretch: elIdx === 0 ? 4.2 : 3.4,
        lifeMin: lifeMax * 0.52,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.42
      });
    }

    function updateWaveBlade(dt) {
      if (!waveActive) return;
      waveAge += dt;
      const wp = Math.min(1, waveAge / waveDuration);
      const easeW = 1.0 - Math.pow(1.0 - wp, 2.2);
      const uW = waveBlade.uniforms;
      uW.uTime.value = totalTime + 0.9;
      // Phinh ban kinh song kiem khi vang ra xa tu 1.02x -> 1.28x!
      uW.uRadius.value = range * (1.02 + easeW * 0.26);
      uW.uHead.value = 1.14;
      uW.uTail.value = wp * 0.65;
      uW.uErode.value = Math.max(0, (wp - 0.22) / 0.78);
      uW.uOpacity.value = Math.min(1.0, wp * 6.0) * (1.0 - wp * wp) * 0.92;
      if (wp >= 1) {
        waveBlade.mesh.visible = false;
      }
    }

    return {
      onPhase: function (phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          glintMesh.visible = true;
        } else if (phase === 'burst') {
          lockedOrigin.copy(ctx.origin);
          syncPositionsToOrigin(lockedOrigin);
          glintMesh.visible = false;
          mainSlash.mesh.visible = true;
          crossSlash.mesh.visible = true;
          groundScratch.mesh.visible = true;
          spawnSparks();
          return { shake: 0.20 };
        } else if (phase === 'fade') {
          glintMesh.visible = false;
          if (!waveActive) {
            waveActive = true;
            waveAge = 0;
            waveBlade.mesh.visible = true;
          }
        }
        return null;
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          lockedOrigin.copy(ctx.origin);
          syncPositionsToOrigin(lockedOrigin);
          const p = Math.min(1, phaseTime / tCharge);
          const s = 0.36 + Math.sin(p * Math.PI) * 0.82;
          glintMesh.scale.set(s, s, 1);
          glintMat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.96;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const easeOut = 1.0 - Math.pow(1.0 - p, 2.8);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = easeOut * 1.14;
          uMain.uTail.value = Math.max(0, (p - 0.65) * 0.35);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, p * 5.0);

          const cp = Math.max(0, (p - 0.07) / 0.93);
          const cEase = 1.0 - Math.pow(1.0 - cp, 2.5);
          const uCross = crossSlash.uniforms;
          uCross.uTime.value = totalTime + 2.1;
          uCross.uHead.value = cEase * 1.14;
          uCross.uTail.value = Math.max(0, (cp - 0.58) * 0.42);
          uCross.uErode.value = 0.0;
          uCross.uOpacity.value = 0.76 * Math.min(1.0, cp * 4.5);

          const uGnd = groundScratch.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.12;
          uGnd.uTail.value = Math.max(0, (p - 0.65) * 0.32);
          uGnd.uErode.value = 0.0;
          uGnd.uOpacity.value = 0.58 * Math.min(1.0, p * 4.0);

          if (!waveActive && phaseTime >= waveLaunchAt) {
            waveActive = true;
            waveAge = 0;
            waveBlade.mesh.visible = true;
          }
          updateWaveBlade(dt);
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseTime / tFade);
          const dissolve = Math.max(0, (p - 0.25) / 0.75);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = 1.15;
          uMain.uTail.value = 0.14 + dissolve * 1.06;
          uMain.uErode.value = dissolve * 1.06;
          uMain.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.92);

          const uCross = crossSlash.uniforms;
          uCross.uTime.value = totalTime + 2.1;
          uCross.uHead.value = 1.15;
          uCross.uTail.value = 0.18 + dissolve * 1.06;
          uCross.uErode.value = dissolve * 1.10;
          uCross.uOpacity.value = 0.76 * Math.max(0, 1.0 - p * 1.1);

          const uGnd = groundScratch.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = 1.14;
          uGnd.uTail.value = 0.14 + dissolve * 1.06;
          uGnd.uErode.value = dissolve * 1.12;
          uGnd.uOpacity.value = 0.58 * Math.max(0, 1.0 - dissolve);

          updateWaveBlade(dt);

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
        crossSlash.dispose();
        groundScratch.dispose();
        waveBlade.dispose();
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
