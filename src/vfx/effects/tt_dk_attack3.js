// src/vfx/effects/tt_dk_attack3.js
import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { getTiaLoeGeometry, cloneTiaLoeMaterial } from '../shaders/chem_rong_shader.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 20, mid: 48, high: 96 };
const tmpPos = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

export default {
  id: 'tt_dk_attack3',
  budget: { low: 60, mid: 140, high: 320 },

  create(ctx) {
    const scene = ctx.scene;
    const palette = ctx.palette;
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 3.2;
    const baseAngleDeg = ctx.angle || 150;
    const mainAngleDeg = baseAngleDeg + 20;
    const mainAngleRad = mainAngleDeg * DEG2RAD;
    const rearAngleRad = Math.max(40, 360 - mainAngleDeg + 15) * DEG2RAD;
    const groundAngleRad = baseAngleDeg * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    const dirX = ctx.direction.x;
    const dirZ = ctx.direction.z;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const lockedOrigin = new THREE.Vector3().copy(ctx.origin);
    const slashH = 1.0;

    const mainWidth = Math.max(1.12, range * 0.38 * 1.5);
    const mainSlash = createChemRongMesh(scene, {
      angleRad: mainAngleRad,
      radius: range,
      width: mainWidth,
      swing: swing,
      taper: 0.62,
      palette: palette,
      edgeBoost: 1.28,
      streakFreq: 16.0,
      additive: false,
      renderOrder: 13
    });
    mainSlash.mesh.rotation.set(0, yaw, 0);

    const rearWind = createChemRongMesh(scene, {
      angleRad: rearAngleRad,
      radius: range * 0.88,
      width: Math.max(0.28, range * 0.14),
      swing: swing,
      taper: 0.9,
      palette: palette,
      edgeBoost: 0.55,
      streakFreq: 10.0,
      additive: false,
      renderOrder: 10
    });
    rearWind.mesh.rotation.set(0, yaw + Math.PI, 0);

    const groundScratch = createChemRongMesh(scene, {
      angleRad: groundAngleRad,
      radius: range,
      width: Math.max(0.32, range * 0.16),
      swing: swing,
      taper: 0.8,
      palette: palette,
      edgeBoost: 1.15,
      streakFreq: 18.0,
      additive: true,
      renderOrder: 8
    });
    groundScratch.mesh.rotation.set(0, yaw, 0);

    const waveBlade = createChemRongMesh(scene, {
      angleRad: baseAngleDeg * 0.78 * DEG2RAD,
      radius: range,
      width: Math.max(0.34, range * 0.14),
      swing: swing,
      taper: 0.75,
      palette: palette,
      edgeBoost: 1.24,
      streakFreq: 12.0,
      additive: true,
      renderOrder: 14
    });
    waveBlade.mesh.rotation.set(0, yaw, 0);

    const glintMat = cloneTiaLoeMaterial();
    glintMat.uniforms.uColor.value.copy(palette.primary);
    glintMat.uniforms.uGlow.value.copy(palette.glow);
    const glintMesh = new THREE.Mesh(getTiaLoeGeometry(), glintMat);
    glintMesh.frustumCulled = false;
    glintMesh.renderOrder = 15;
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
    const tBurst = Math.max(0.01, (ctx.timing.burst || 140) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 260) * 0.001);
    const waveLaunchAt = tBurst * 0.82;
    const waveDuration = Math.max(0.08, (tBurst - waveLaunchAt) + tFade * 0.92);

    function syncPositionsToOrigin(pos) {
      mainSlash.mesh.position.set(pos.x, pos.y + slashH, pos.z);
      rearWind.mesh.position.set(pos.x, pos.y + slashH, pos.z);
      groundScratch.mesh.position.set(pos.x, pos.y + 0.05, pos.z);
      waveBlade.mesh.position.set(pos.x, pos.y + slashH, pos.z);

      const startTheta = -0.5 * mainAngleRad * swing;
      const lx = Math.sin(startTheta) * (range * 0.65);
      const lz = Math.cos(startTheta) * (range * 0.65);
      glintMesh.position.set(
        pos.x + lx * cosY + lz * sinY,
        pos.y + slashH,
        pos.z - lx * sinY + lz * cosY
      );
    }

    syncPositionsToOrigin(lockedOrigin);

    function spawnSparks() {
      const count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      tmpPos.set(
        lockedOrigin.x + dirX * (range * 0.68),
        lockedOrigin.y + slashH * 0.88,
        lockedOrigin.z + dirZ * (range * 0.68)
      );
      const tangentX = swing * cosY;
      const tangentZ = -swing * sinY;
      tmpDir.set(
        tangentX * 0.75 + dirX * 0.65,
        0.06,
        tangentZ * 0.75 + dirZ * 0.65
      ).normalize();

      const lifeMax = Math.max(0.14, (tBurst + tFade) * 0.92);
      const lifeMin = lifeMax * 0.5;
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 55,
        verticalSpread: 16,
        speedMin: range * 1.8,
        speedMax: range * 3.4,
        gravity: 3.5,
        drag: 2.8,
        sizeMin: 0.06,
        sizeMax: 0.13,
        stretch: 3.6,
        lifeMin: lifeMin,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.35
      });
    }

    function updateWaveBlade(dt) {
      if (!waveActive) return;
      waveAge += dt;
      const wp = Math.min(1, waveAge / waveDuration);
      const travel = (1.0 - Math.pow(1.0 - wp, 2.0)) * 0.85;
      const scaleXZ = 1.0 + 0.08 * wp;
      waveBlade.mesh.position.set(
        lockedOrigin.x + dirX * travel,
        lockedOrigin.y + slashH,
        lockedOrigin.z + dirZ * travel
      );
      waveBlade.mesh.scale.set(scaleXZ, 1.0, scaleXZ);
      const uW = waveBlade.uniforms;
      uW.uTime.value = totalTime;
      uW.uHead.value = 1.12;
      uW.uTail.value = wp * 0.45;
      uW.uErode.value = Math.max(0, (wp - 0.35) / 0.65);
      uW.uOpacity.value = Math.min(1.0, wp * 6.0) * (1.0 - wp * wp);
      if (wp >= 1) {
        waveBlade.mesh.visible = false;
      }
    }

    return {
      onPhase(phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          glintMesh.visible = true;
          rearWind.mesh.visible = true;
        } else if (phase === 'burst') {
          lockedOrigin.copy(ctx.origin);
          syncPositionsToOrigin(lockedOrigin);
          glintMesh.visible = false;
          mainSlash.mesh.visible = true;
          groundScratch.mesh.visible = true;
          spawnSparks();
          return { shake: 0.2 };
        } else if (phase === 'fade') {
          glintMesh.visible = false;
          rearWind.mesh.visible = false;
          if (!waveActive) {
            waveActive = true;
            waveAge = 0;
            waveBlade.mesh.visible = true;
          }
        }
      },

      update(dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          lockedOrigin.copy(ctx.origin);
          syncPositionsToOrigin(lockedOrigin);
          const p = Math.min(1, phaseTime / tCharge);
          const s = 0.3 + Math.sin(p * Math.PI) * 0.72;
          glintMesh.scale.set(s, s, 1);
          glintMat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.95;

          const rearP = Math.max(0, (p - 0.2) / 0.8);
          const uRear = rearWind.uniforms;
          uRear.uTime.value = totalTime;
          uRear.uHead.value = rearP * 1.12;
          uRear.uTail.value = Math.max(0, (rearP - 0.55) * 0.6);
          uRear.uErode.value = 0.0;
          uRear.uOpacity.value = 0.24 * Math.min(1.0, rearP * 2.5);
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const easeOut = 1.0 - Math.pow(1.0 - p, 2.8);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = easeOut * 1.14;
          uMain.uTail.value = Math.max(0, (p - 0.68) * 0.32);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, p * 5.0);

          if (rearWind.mesh.visible) {
            const rearFade = Math.min(1, p / 0.35);
            const uRear = rearWind.uniforms;
            uRear.uTime.value = totalTime;
            uRear.uHead.value = 1.15;
            uRear.uTail.value = 0.27 + rearFade * 0.85;
            uRear.uErode.value = rearFade * 1.0;
            uRear.uOpacity.value = 0.24 * (1.0 - rearFade);
            if (rearFade >= 1) {
              rearWind.mesh.visible = false;
            }
          }

          const uGnd = groundScratch.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.12;
          uGnd.uTail.value = Math.max(0, (p - 0.68) * 0.3);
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
          const dissolve = Math.max(0, (p - 0.35) / 0.65);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = 1.15;
          uMain.uTail.value = 0.1 + dissolve * 1.08;
          uMain.uErode.value = dissolve * 1.05;
          uMain.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.9);

          const uGnd = groundScratch.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = 1.14;
          uGnd.uTail.value = 0.1 + dissolve * 1.08;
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

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        mainSlash.dispose();
        rearWind.dispose();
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
