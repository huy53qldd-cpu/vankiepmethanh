// src/vfx/effects/tho_ren_dap_de.js
// Thợ rèn Đa Sỹ tôi luyện trang bị: tia lửa búa đập đe tóe cam rực rỡ (kind='fail' thì bốc cụm khói xám xịt lò).

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createKhiThan } from './_khoi/khi_than.js';

const _forgeCore = new THREE.Color(0xfff4c2);
const _forgeSpark = new THREE.Color(0xff7a1e);
const _smokeDark = new THREE.Color(0x3a3530);
const _smokeMid = new THREE.Color(0x6e655c);

export default {
  id: 'tho_ren_dap_de',
  budget: { low: 8, mid: 20, high: 40 },

  create(ctx) {
    const { scene, quality = 'mid', timing, kind } = ctx;
    const isFail = kind === 'fail';
    const pos = new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.85, ctx.origin.z);

    let sparks = null;
    let smoke = null;

    if (isFail) {
      smoke = createKhiThan(scene, {
        origin: pos,
        direction: new THREE.Vector3(0, 1, 0),
        radius: 0.45,
        height: 1.1,
        mode: 'smoke',
        maxParticles: quality === 'low' ? 6 : 14,
        riseSpeed: 1.5,
        particleSize: 0.34,
        opacity: 0.55,
        color: _smokeDark,
        coreColor: _smokeMid,
      });
    } else {
      sparks = createToeHat(scene, {
        origin: pos,
        direction: new THREE.Vector3(0, 1, 0),
        count: quality === 'low' ? 10 : quality === 'mid' ? 24 : 44,
        spreadAngle: 150,
        verticalSpread: 55,
        speedMin: 2.8,
        speedMax: 7.2,
        gravity: 13.5,
        drag: 2.1,
        sizeMin: 0.05,
        sizeMax: 0.12,
        stretch: 3.0,
        lifeMin: 0.22,
        lifeMax: 0.48,
        coreColor: _forgeCore,
        color: _forgeSpark,
        spawnRadius: 0.12,
      });
    }

    const totalSec = ((timing?.charge ?? 20) + (timing?.burst ?? 140) + (timing?.fade ?? 340)) / 1000;
    let elapsed = 0;

    return {
      onPhase(phase) {
        return phase === 'burst' && !isFail ? { shake: 0.07 } : null;
      },
      update(dt) {
        elapsed += dt;
        if (sparks) sparks.update(dt);
        if (smoke) smoke.update(dt);
      },
      isDone() {
        return elapsed >= totalSec && (!sparks || sparks.isFinished());
      },
      dispose() {
        if (sparks) sparks.dispose();
        if (smoke) smoke.dispose();
      },
    };
  },
};
