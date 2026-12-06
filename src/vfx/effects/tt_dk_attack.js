// src/vfx/effects/tt_dk_attack.js
// Hiệu ứng đánh thường đoản kiếm (mặc định hành Kim, đổi màu tự động theo ctx.palette).
// Ghép từ khối vet_chem (vệt chém) + toe_hat (hạt kiếm khí rơi) + tia lóe tụ lực.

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
      swing = 1,
      timing,
    } = ctx;

    const slashRadius = radius || range || 2.5;
    const slashHeight = 0.9;
    const dirSign = swing >= 0 ? 1 : -1;
    const yaw = Math.atan2(direction.x, direction.z);
    const halfAngleRad = THREE.MathUtils.degToRad(angle * 0.5);

    // 1. Lớp tụ lực: tia lóe sáng ở đầu mũi đoản kiếm, quay thẳng về camera cố định
    const glintMat = baseGlintMat.clone();
    glintMat.color.copy(palette.glow);
    const glintMesh = new THREE.Mesh(sharedGlintGeo, glintMat);
    const startTheta = yaw - halfAngleRad * dirSign;
    glintMesh.position.set(
      origin.x + Math.sin(startTheta) * (slashRadius * 0.42),
      origin.y + slashHeight + 0.05,
      origin.z + Math.cos(startTheta) * (slashRadius * 0.42)
    );
    faceFixedCamera(glintMesh, 0);
    glintMesh.scale.setScalar(0.01);
    scene.add(glintMesh);

    // 2. Lớp vệt chém chính (khối vet_chem)
    const mainArc = createVetChem(scene, {
      origin,
      direction,
      angle,
      radius: slashRadius,
      thickness: slashRadius * 0.44,
      swing: dirSign,
      height: slashHeight,
      tilt: 0.14,
      trailLength: 0.85,
      coreColor: palette.glow,
      edgeColor: palette.primary,
      trailColor: palette.secondary,
      quality,
    });

    // 3. Lớp viền kiếm khí phụ (mid/high) tăng độ sắc ở mép ngoài mà vẫn gọn khi đánh 2 đòn/giây
    let rimArc = null;
    if (quality !== 'low') {
      rimArc = createVetChem(scene, {
        origin,
        direction,
        angle: angle + 6,
        radius: slashRadius * 1.05,
        thickness: slashRadius * 0.18,
        swing: dirSign,
        height: slashHeight + 0.05,
        tilt: 0.08,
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
          glintMesh.scale.setScalar(0.15 + ease * 0.75);
          glintMesh.rotation.z = u * 0.8 * dirSign;
        } else if (p === 'burst') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const sweep = 1 - Math.pow(1 - u, 3);

          glintMat.opacity = Math.max(0, 1 - u * 4) * 0.9;
          glintMesh.scale.setScalar(0.9 * (1 - u * 0.6));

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
          const sparkOrigin = new THREE.Vector3(
            origin.x + direction.x * (slashRadius * 0.62),
            origin.y + slashHeight,
            origin.z + direction.z * (slashRadius * 0.62)
          );
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalFadeSec = ((timing.burst || 120) + (timing.fade || 200)) / 1000;

          sparks = createToeHat(scene, {
            origin: sparkOrigin,
            direction,
            count,
            spreadAngle: angle * 0.9,
            verticalSpread: 30,
            speedMin: 1.6,
            speedMax: 4.2,
            gravity: 6.5,
            drag: 2.8,
            sizeMin: 0.06,
            sizeMax: 0.13,
            stretch: 2.2,
            lifeMin: totalFadeSec * 0.55,
            lifeMax: totalFadeSec * 0.95,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.25,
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
