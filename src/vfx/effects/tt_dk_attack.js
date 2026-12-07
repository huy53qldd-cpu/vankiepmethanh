// src/vfx/effects/tt_dk_attack.js
import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { getTiaLoeGeometry, cloneTiaLoeMaterial } from '../shaders/chem_rong_shader.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 14, mid: 32, high: 64 };
const tmpPos = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

export default {
  id: 'tt_dk_attack',
  budget: { low: 40, mid: 100, high: 250 },

  create(ctx) {
    const scene = ctx.scene;
    const palette = ctx.palette;
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 3.2;
    const baseAngleDeg = ctx.angle || 120;
    const mainAngleRad = (baseAngleDeg + 15) * DEG2RAD;
    const groundAngleRad = baseAngleDeg * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);

    const originX = ctx.origin.x;
    const originY = ctx.origin.y;
    const originZ = ctx.origin.z;

    const centerH = 1.1;
    const maxSafeTilt = Math.asin(Math.min(0.95, (centerH - 0.14) / Math.max(0.5, range)));
    const tilt = -Math.min(0.32, maxSafeTilt);
    const rotZ = tilt * swing;

    const mainWidth = Math.max(0.75, range * 0.38);
    const mainSlash = createChemRongMesh(scene, {
      angleRad: mainAngleRad,
      radius: range,
      width: mainWidth,
      swing: swing,
      taper: 0.68,
      palette: palette,
      edgeBoost: 1.18,
      streakFreq: 14.0,
      additive: false,
      renderOrder: 12
    });
    mainSlash.mesh.position.set(originX, originY + centerH, originZ);
    mainSlash.mesh.rotation.set(0, yaw, rotZ);

    const groundSlash = createChemRongMesh(scene, {
      angleRad: groundAngleRad,
      radius: range,
      width: Math.max(0.45, range * 0.24),
      swing: swing,
      taper: 0.85,
      palette: palette,
      edgeBoost: 0.88,
      streakFreq: 11.0,
      additive: true,
      renderOrder: 8
    });
    groundSlash.mesh.position.set(originX, originY + 0.06, originZ);
    groundSlash.mesh.rotation.set(0, yaw, 0);

    const glintMat = cloneTiaLoeMaterial();
    glintMat.uniforms.uColor.value.copy(palette.primary);
    glintMat.uniforms.uGlow.value.copy(palette.glow);
    const glintMesh = new THREE.Mesh(getTiaLoeGeometry(), glintMat);
    glintMesh.frustumCulled = false;
    glintMesh.renderOrder = 15;
    glintMesh.visible = false;

    const startTheta = -0.5 * mainAngleRad * swing;
    const localX = Math.sin(startTheta) * (range * 0.72);
    const localZ = Math.cos(startTheta) * (range * 0.72);
    const cosZ = Math.cos(rotZ);
    const sinZ = Math.sin(rotZ);
    const rx = localX * cosZ;
    const ry = localX * sinZ;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    glintMesh.position.set(
      originX + rx * cosY + localZ * sinY,
      originY + centerH + ry,
      originZ - rx * sinY + localZ * cosY
    );
    faceFixedCamera(glintMesh, 0.35 * swing);
    scene.add(glintMesh);

    let sparks = null;
    let phaseTime = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    const tCharge = Math.max(0.01, (ctx.timing.charge || 60) * 0.001);
    const tBurst = Math.max(0.01, (ctx.timing.burst || 120) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 200) * 0.001);

    function spawnSparks() {
      const count = SPARK_COUNTS[quality] || SPARK_COUNTS.mid;
      const midTheta = 0.05 * mainAngleRad * swing;
      const sx = Math.sin(midTheta) * (range * 0.72);
      const sz = Math.cos(midTheta) * (range * 0.72);
      tmpPos.set(
        originX + sx * cosY + sz * sinY,
        originY + centerH * 0.85,
        originZ - sx * sinY + sz * cosY
      );
      const tangentLocalX = Math.cos(midTheta) * swing;
      const tangentLocalZ = -Math.sin(midTheta) * swing;
      tmpDir.set(
        tangentLocalX * cosY + tangentLocalZ * sinY,
        -0.18,
        -tangentLocalX * sinY + tangentLocalZ * cosY
      ).normalize();

      const lifeMax = Math.max(0.12, (tBurst + tFade) * 0.92);
      const lifeMin = lifeMax * 0.55;
      sparks = createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 42,
        verticalSpread: 18,
        speedMin: range * 1.4,
        speedMax: range * 2.8,
        gravity: 4.5,
        drag: 3.2,
        sizeMin: 0.05,
        sizeMax: 0.11,
        stretch: 3.2,
        lifeMin: lifeMin,
        lifeMax: lifeMax,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: range * 0.28
      });
    }

    return {
      onPhase(phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          glintMesh.visible = true;
        } else if (phase === 'burst') {
          glintMesh.visible = false;
          mainSlash.mesh.visible = true;
          groundSlash.mesh.visible = true;
          spawnSparks();
          return { shake: 0.06 };
        } else if (phase === 'fade') {
          glintMesh.visible = false;
        }
      },

      update(dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          const p = Math.min(1, phaseTime / tCharge);
          const s = 0.25 + Math.sin(p * Math.PI) * 0.55;
          glintMesh.scale.set(s, s, 1);
          glintMat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.92;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const easeOut = 1.0 - Math.pow(1.0 - p, 2.6);
          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = easeOut * 1.12;
          uMain.uTail.value = Math.max(0, (p - 0.65) * 0.35);
          uMain.uErode.value = 0.0;
          uMain.uOpacity.value = Math.min(1.0, p * 4.5);

          const uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = easeOut * 1.1;
          uGnd.uTail.value = Math.max(0, (p - 0.65) * 0.32);
          uGnd.uErode.value = 0.0;
          uGnd.uOpacity.value = 0.34 * Math.min(1.0, p * 3.5);
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseTime / tFade);
          const dissolve = Math.max(0, (p - 0.35) / 0.65);

          const uMain = mainSlash.uniforms;
          uMain.uTime.value = totalTime;
          uMain.uHead.value = 1.15;
          uMain.uTail.value = 0.12 + dissolve * 1.05;
          uMain.uErode.value = dissolve * 1.05;
          uMain.uOpacity.value = Math.max(0, 1.0 - dissolve * 0.92);

          const uGnd = groundSlash.uniforms;
          uGnd.uTime.value = totalTime;
          uGnd.uHead.value = 1.12;
          uGnd.uTail.value = 0.11 + dissolve * 1.05;
          uGnd.uErode.value = dissolve * 1.1;
          uGnd.uOpacity.value = 0.34 * Math.max(0, 1.0 - dissolve);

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
