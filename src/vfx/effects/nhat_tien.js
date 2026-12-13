// src/vfx/effects/nhat_tien.js
// Ánh kim quang nhỏ lóe gọn khi nhặt tiền đồng hoặc trang bị trên đất.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';

const _goldCore = new THREE.Color(0xfffbe0);
const _goldPri = new THREE.Color(0xf4c44e);

export default {
  id: 'nhat_tien',
  budget: { low: 4, mid: 8, high: 14 },

  create(ctx) {
    const { scene, quality = 'mid', timing } = ctx;
    const count = quality === 'low' ? 4 : quality === 'mid' ? 7 : 12;
    const sparks = createToeHat(scene, {
      origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.25, ctx.origin.z),
      direction: new THREE.Vector3(0, 1, 0),
      count,
      spreadAngle: 95,
      verticalSpread: 40,
      speedMin: 1.6,
      speedMax: 3.4,
      gravity: 4.5,
      drag: 3.2,
      sizeMin: 0.045,
      sizeMax: 0.09,
      stretch: 1.8,
      lifeMin: 0.14,
      lifeMax: 0.28,
      coreColor: _goldCore,
      color: _goldPri,
      spawnRadius: 0.12,
    });

    const totalSec = ((timing?.charge ?? 10) + (timing?.burst ?? 80) + (timing?.fade ?? 180)) / 1000;
    let elapsed = 0;

    return {
      onPhase() {
        return null;
      },
      update(dt) {
        elapsed += dt;
        sparks.update(dt);
      },
      isDone() {
        return elapsed >= totalSec && sparks.isFinished();
      },
      dispose() {
        sparks.dispose();
      },
    };
  },
};
