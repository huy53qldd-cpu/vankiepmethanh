// src/vfx/effects/tt_dk_attack.js
// Hieu ung danh thuong doan kiem nhip 1 va 2: chem cheo tu tren xuong.
// swing = -1: trai tren xuong phai duoi; swing = 1: phai tren xuong trai duoi.

import * as THREE from 'three';
import { createVetChem } from './_khoi/vet_chem.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

function createGlintStarGeometry() {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    -0.5, 0, 0,   0, 0.08, 0,   0.5, 0, 0,
    -0.5, 0, 0,   0.5, 0, 0,    0, -0.08, 0,
    0, -0.5, 0,   0.08, 0, 0,   0, 0.5, 0,
    0, -0.5, 0,   0, 0.5, 0,   -0.08, 0, 0,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  return geo;
}

const sharedGlintGeo = createGlintStarGeometry();
const baseGlintMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const SPARK_COUNT = { low: 14, mid: 32, high: 65 };

export default {
  id: 'tt_dk_attack',
  budget: { low: 40, mid: 100, high: 250 },

  create(ctx) {
    const {
      scene,
      quality = 'mid',
      palette,
      origin,
      direction,
      angle = 60,
      range = 2.5,
      radius = range,
      swing = -1,
      timing,
    } = ctx;

    const slashRadius = radius || range || 2.5;
    const dirSign = swing >= 0 ? 1 : -1;
    const yaw = Math.atan2(direction.x, direction.z);

    // Mo rong goc ve toi da 76-80 do de duong chem cheo dai va ro hon tu camera 55 do
    const drawAngle = Math.min(80, Math.max(angle, 76));
    const halfDrawRad = THREE.MathUtils.degToRad(drawAngle * 0.5);

    // Tam vet chem o ngang nguc (~1.05 m), tilt am de dau vet cao (~1.9 m) va cuoi vet thap (~0.18 m, khong chui dat)
    const slashHeight = 1.05;
    const edgeOn = Math.max(0, -dirSign * Math.sin(Math.PI / 4 - yaw));
    const mainTilt = THREE.MathUtils.lerp(-0.62, -0.28, edgeOn);

    // 1. Lop tu luc: tia loe sang dat dung dau vet tren cao, quay thang ve camera co dinh
    const glintMat = baseGlintMat.clone();
    glintMat.color.copy(palette.glow);
    const glintMesh = new THREE.Mesh(sharedGlintGeo, glintMat);
    const startTheta = yaw - halfDrawRad * dirSign;
    const glintRadius = slashRadius * 0.62;
    const glintYOffset = Math.sin(halfDrawRad) * glintRadius * Math.abs(Math.sin(mainTilt)) + 0.18;
    glintMesh.position.set(
      origin.x + Math.sin(startTheta) * glintRadius,
      origin.y + slashHeight + glintYOffset,
      origin.z + Math.cos(startTheta) * glintRadius
    );
    faceFixedCamera(glintMesh, 0);
    glintMesh.scale.setScalar(0.01);
    scene.add(glintMesh);

    // 2. Lop vet chem chinh (khoi vet_chem) cheo tu tren xuong
    const mainArc = createVetChem(scene, {
      origin,
      direction,
      angle: drawAngle,
      radius: slashRadius,
      thickness: slashRadius * 0.44,
      swing: dirSign,
      height: slashHeight,
      tilt: mainTilt,
      trailLength: 0.85,
      coreColor: palette.glow,
      edgeColor: palette.primary,
      trailColor: palette.secondary,
      quality,
    });

    // 3. Lop vien kiem khi phu (mid/high) tang do sac o mep ngoai, van giu mep duoi tren mat dat
    let rimArc = null;
    if (quality !== 'low') {
      rimArc = createVetChem(scene, {
        origin,
        direction,
        angle: Math.min(82, drawAngle + 4),
        radius: slashRadius * 1.04,
        thickness: slashRadius * 0.18,
        swing: dirSign,
        height: slashHeight + 0.04,
        tilt: mainTilt + 0.04,
        trailLength: 0.72,
        coreColor: palette.primary,
        edgeColor: palette.secondary,
        trailColor: palette.dark,
        quality,
      });
    }

    let sparks = null;
    let currentPhase = 'charge';
    let elapsedMs = 0;

    return {
      update(dt, phase, tMs) {
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 60);
        const burstMs = Math.max(1, timing.burst || 120);
        const fadeMs = Math.max(1, timing.fade || 200);

        mainArc.update(dt);
        if (rimArc) rimArc.update(dt);
        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const u = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          const ease = 1 - (1 - u) * (1 - u);
          glintMat.opacity = ease * 0.95;
          glintMesh.scale.setScalar(0.15 + ease * 0.78);
          faceFixedCamera(glintMesh, u * 0.8 * dirSign);
        } else if (p === 'burst') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const sweep = 1 - Math.pow(1 - u, 3);

          glintMat.opacity = Math.max(0, 1 - u * 4) * 0.9;
          glintMesh.scale.setScalar(0.93 * (1 - u * 0.6));

          mainArc.setProgress(sweep);
          mainArc.setOpacity(0.95);
          if (rimArc) {
            rimArc.setProgress(Math.max(0, sweep - 0.05));
            rimArc.setOpacity(0.5);
          }
        } else if (p === 'fade') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs - burstMs) / fadeMs, 0, 1);
          const fadeOut = 1 - u * u;

          glintMat.opacity = 0;
          mainArc.setProgress(1);
          mainArc.setOpacity(0.95 * fadeOut);
          if (rimArc) {
            rimArc.setProgress(1);
            rimArc.setOpacity(0.5 * fadeOut);
          }
        }
      },

      onPhase(phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          // Huong hat toe vang theo chieu chem cheo xuong
          const latX = Math.cos(yaw) * dirSign;
          const latZ = -Math.sin(yaw) * dirSign;
          const sparkDir = new THREE.Vector3(
            direction.x * 0.55 + latX * 0.65,
            -0.55,
            direction.z * 0.55 + latZ * 0.65
          ).normalize();

          const sparkOrigin = new THREE.Vector3(
            origin.x + direction.x * (slashRadius * 0.58) - latX * 0.25,
            origin.y + slashHeight + 0.28,
            origin.z + direction.z * (slashRadius * 0.58) - latZ * 0.25
          );
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalFadeSec = ((timing.burst || 120) + (timing.fade || 200)) / 1000;

          sparks = createToeHat(scene, {
            origin: sparkOrigin,
            direction: sparkDir,
            count,
            spreadAngle: angle * 0.75,
            verticalSpread: 24,
            speedMin: 2.0,
            speedMax: 4.8,
            gravity: 7.2,
            drag: 2.6,
            sizeMin: 0.06,
            sizeMax: 0.13,
            stretch: 2.4,
            lifeMin: totalFadeSec * 0.55,
            lifeMax: totalFadeSec * 0.95,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.28,
          });
          return { shake: 0.03 };
        }
        return null;
      },

      isDone() {
        return false;
      },

      dispose() {
        glintMesh.removeFromParent();
        glintMat.dispose();
        mainArc.dispose();
        if (rimArc) rimArc.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
