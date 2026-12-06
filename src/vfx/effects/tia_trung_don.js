// src/vfx/effects/tia_trung_don.js
// Hiệu ứng tia tóe khi đòn trúng quái (có thể phát đồng thời tối đa 5 bản cùng lúc).
// Ghép từ khối toe_hat (tia tóe hình quạt) + lõi lóe sáng + vòng xung kích nhỏ quay thẳng về camera.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const sharedCoreGeo = new THREE.CircleGeometry(0.32, 16);
const sharedRingGeo = new THREE.RingGeometry(0.72, 1.0, 24);

const baseCoreMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const baseRingMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const SPARK_COUNT = { low: 8, mid: 20, high: 45 };

export default {
  id: 'tia_trung_don',
  budget: { low: 10, mid: 25, high: 60 },

  create(ctx) {
    const {
      scene,
      quality = 'mid',
      palette,
      origin,
      direction,
      timing,
    } = ctx;

    const hitPos = new THREE.Vector3(origin.x, origin.y + 0.72, origin.z);

    // 1. Chấm sáng lõi quay thẳng về camera cố định (tròn đều, không bị elip)
    const coreMat = baseCoreMat.clone();
    coreMat.color.copy(palette.glow);
    const coreMesh = new THREE.Mesh(sharedCoreGeo, coreMat);
    coreMesh.position.copy(hitPos);
    faceFixedCamera(coreMesh);
    coreMesh.scale.setScalar(0.15);
    scene.add(coreMesh);

    // 2. Vòng xung kích nhỏ (mid/high), quay thẳng về camera cố định
    let ringMesh = null;
    let ringMat = null;
    if (quality !== 'low') {
      ringMat = baseRingMat.clone();
      ringMat.color.copy(palette.primary);
      ringMesh = new THREE.Mesh(sharedRingGeo, ringMat);
      ringMesh.position.copy(hitPos);
      faceFixedCamera(ringMesh);
      ringMesh.scale.setScalar(0.05);
      scene.add(ringMesh);
    }

    let sparks = null;
    let currentPhase = 'charge';
    let elapsedMs = 0;

    return {
      update(dt, phase, tMs) {
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 20);
        const burstMs = Math.max(1, timing.burst || 80);
        const fadeMs = Math.max(1, timing.fade || 150);

        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const u = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          coreMat.opacity = 0.6 + u * 0.4;
          coreMesh.scale.setScalar(0.2 + u * 0.55);
        } else if (p === 'burst') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const ease = 1 - Math.pow(1 - u, 3);

          coreMat.opacity = 1.0 * (1 - u * 0.45);
          coreMesh.scale.setScalar(0.75 + ease * 0.55);

          if (ringMesh && ringMat) {
            ringMat.opacity = (1 - u * 0.5) * 0.85;
            ringMesh.scale.setScalar(0.15 + ease * 0.75);
          }
        } else if (p === 'fade') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs - burstMs) / fadeMs, 0, 1);
          const fadeOut = 1 - u;

          coreMat.opacity = 0.55 * fadeOut * fadeOut;
          coreMesh.scale.setScalar(1.3 - u * 0.6);

          if (ringMesh && ringMat) {
            ringMat.opacity = 0.42 * fadeOut * fadeOut;
            ringMesh.scale.setScalar(0.9 + u * 0.25);
          }
        }
      },

      onPhase(phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalSec = ((timing.burst || 80) + (timing.fade || 150)) / 1000;

          sparks = createToeHat(scene, {
            origin: hitPos,
            direction,
            count,
            spreadAngle: 68,
            verticalSpread: 45,
            speedMin: 3.5,
            speedMax: 8.0,
            gravity: 12.0,
            drag: 2.6,
            sizeMin: 0.08,
            sizeMax: 0.16,
            stretch: 3.0,
            lifeMin: totalSec * 0.55,
            lifeMax: totalSec * 0.98,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.05,
          });
        }
        return null;
      },

      isDone() {
        return false;
      },

      dispose() {
        coreMesh.removeFromParent();
        coreMat.dispose();
        if (ringMesh) {
          ringMesh.removeFromParent();
          ringMat.dispose();
        }
        if (sparks) sparks.dispose();
      },
    };
  },
};
