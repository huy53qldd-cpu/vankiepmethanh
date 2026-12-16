// src/vfx/effects/ps_mt_skill.js
// Hình nhân thế mạng Pháp sư:
// - Khi đặt bẫy (timing.burst >= 2000ms): hình nhân rơm 3D buộc dây đỏ dán bùa vàng cắm mờ ảo trên vòng cấm chú (chỉ người chơi thấy, hết giờ cháy thành tro).
// - Khi kích nổ (timing.burst < 2000ms): hình nhân bốc hỏa màu hành, nổ tung sóng chấn 3m + cọng rơm cháy & lá bùa bay tứ tung!

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_TALISMAN_FRAG,
  PS_VORTEX_FRAG,
} from '../shaders/phap_su_shaders.js';

let _strawMat = null;
let _cordMat = null;
let _talMat = null;
let _wardMat = null;

function ensureMats() {
  if (_strawMat) return;
  _strawMat = new THREE.MeshStandardMaterial({
    color: 0xb9934c,
    emissive: 0x3b260c,
    roughness: 0.92,
    transparent: true,
    opacity: 0.62,
  });
  _cordMat = new THREE.MeshBasicMaterial({
    color: 0xc92216,
    transparent: true,
    opacity: 0.82,
  });
  _talMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_TALISMAN_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uBurn: { value: 0 },
      uOpacity: { value: 0.9 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  _wardMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_VORTEX_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'ps_mt_skill',
  budget: { low: 14, mid: 34, high: 72 },

  create(ctx) {
    ensureMats();
    const geos = getPhapSuGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const isTrapIdle = (timing?.burst ?? 260) >= 1800;
    const radius = ctx.radius || (isTrapIdle ? 1.5 : 3.0);

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // Hình nhân rơm 3D
    const effigy = new THREE.Group();
    const strawMat = _strawMat.clone();
    const torso = new THREE.Mesh(geos.strawTorso, strawMat);
    const arms = new THREE.Mesh(geos.strawArms, strawMat);
    const head = new THREE.Mesh(geos.strawHead, strawMat);

    const cordMat = _cordMat.clone();
    const sash = new THREE.Mesh(geos.strawArms, cordMat);
    sash.scale.set(0.42, 1.35, 1.35);
    sash.position.y = -0.14;

    const talMat = _talMat.clone();
    talMat.uniforms.uPrimary.value.copy(palette.primary);
    talMat.uniforms.uGlow.value.copy(palette.glow);
    const chestTal = new THREE.Mesh(geos.talisman, talMat);
    chestTal.scale.setScalar(0.45);
    chestTal.position.set(0, 0.5, 0.14);

    effigy.add(torso, arms, head, sash, chestTal);
    root.add(effigy);

    const wardMat = _wardMat.clone();
    wardMat.uniforms.uPrimary.value.copy(palette.primary);
    wardMat.uniforms.uSecondary.value.copy(palette.secondary);
    wardMat.uniforms.uGlow.value.copy(palette.glow);
    const wardMesh = new THREE.Mesh(geos.groundPlane, wardMat);
    wardMesh.position.y = 0.035;
    wardMesh.scale.setScalar(radius);
    root.add(wardMesh);

    const chargeMs = Math.max(20, timing?.charge ?? 80);
    const burstMs = Math.max(100, timing?.burst ?? 260);
    const fadeMs = Math.max(120, timing?.fade ?? 420);

    const subEffects = [];
    let blastVong = null;
    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (!isTrapIdle && phase === 'burst') {
          // Chế độ KÍCH NỔ: hình nhân bốc cháy màu hành, nổ sóng chấn 3m + cọng rơm cháy bay tứ tung (khớp ngân sách 14 / 34 / 72)
          strawMat.emissive.copy(palette.primary);
          blastVong = createVongNo(scene, {
            origin: ctx.origin,
            radius,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 12,
            flashSize: 2.1,
            ground: true,
            maxParticles: quality === 'low' ? 6 : quality === 'mid' ? 14 : 28,
            particleLife: (burstMs + fadeMs) * 0.00085,
            gravity: 9.5,
            quality,
          });
          subEffects.push(blastVong);
          subEffects.push(
            createToeHat(scene, {
              origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.55, ctx.origin.z),
              direction: new THREE.Vector3(0, 1, 0),
              count: quality === 'low' ? 8 : quality === 'mid' ? 20 : 44,
              spreadAngle: 180,
              verticalSpread: 65,
              speedMin: 3.2,
              speedMax: 8.2,
              gravity: 11.0,
              drag: 2.1,
              sizeMin: 0.06,
              sizeMax: 0.15,
              stretch: 2.8,
              lifeMin: 0.22,
              lifeMax: 0.5,
              coreColor: palette.glow,
              color: palette.primary,
              spawnRadius: 0.25,
            }),
          );
          return { shake: 0.24 };
        } else if (isTrapIdle && phase === 'fade') {
          // Bẫy hết 15s tự cháy thành tàn tro bay lên
          subEffects.push(
            createToeHat(scene, {
              origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.45, ctx.origin.z),
              direction: new THREE.Vector3(0, 1, 0),
              count: quality === 'low' ? 6 : 14,
              spreadAngle: 90,
              verticalSpread: 40,
              speedMin: 0.6,
              speedMax: 1.8,
              gravity: -1.2,
              drag: 2.4,
              sizeMin: 0.04,
              sizeMax: 0.08,
              stretch: 1.2,
              lifeMin: 0.18,
              lifeMax: 0.35,
              coreColor: palette.primary,
              color: palette.secondary,
              spawnRadius: 0.2,
            }),
          );
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        wardMat.uniforms.uTime.value = totalTime * (isTrapIdle ? 0.35 : 2.2);

        if (isTrapIdle) {
          // Hình nhân mờ ảo đung đưa nhẹ như bùa tà thuật ẩn thân
          effigy.rotation.z = Math.sin(totalTime * 2.4) * 0.06;
          effigy.rotation.y = Math.sin(totalTime * 1.1) * 0.18;
          if (phase === 'charge') {
            const p = Math.min(1, phaseElapsed / chargeMs);
            effigy.scale.setScalar(0.3 + 0.7 * p);
            strawMat.opacity = 0.56 * p;
            cordMat.opacity = 0.78 * p;
            talMat.uniforms.uOpacity.value = 0.88 * p;
            wardMat.uniforms.uOpacity.value = 0.28 * p;
          } else if (phase === 'burst') {
            const breathe = 0.5 + 0.1 * Math.sin(totalTime * 3.2);
            strawMat.opacity = breathe;
            wardMat.uniforms.uOpacity.value = 0.24 + 0.06 * Math.sin(totalTime * 3.2);
          } else if (phase === 'fade') {
            const p = Math.min(1, phaseElapsed / fadeMs);
            const inv = 1 - p;
            talMat.uniforms.uBurn.value = p;
            strawMat.opacity = 0.55 * inv;
            cordMat.opacity = 0.75 * inv;
            wardMat.uniforms.uOpacity.value = 0.24 * inv;
            effigy.scale.set(1 - p * 0.25, Math.max(0.05, inv), 1 - p * 0.25);
            if (p >= 1 && subEffects.every((e) => !e.isFinished || e.isFinished())) done = true;
          }
        } else {
          // Nhịp kích nổ lớn
          if (phase === 'charge') {
            const p = Math.min(1, phaseElapsed / chargeMs);
            effigy.scale.setScalar(1.0 + p * 0.35);
            strawMat.opacity = 0.9;
            wardMat.uniforms.uOpacity.value = 0.75 * p;
          } else if (phase === 'burst') {
            const p = Math.min(1, phaseElapsed / burstMs);
            effigy.scale.setScalar(1.35 * Math.max(0.01, 1 - p * 1.25));
            effigy.visible = p < 0.75;
            talMat.uniforms.uBurn.value = Math.min(1, p * 1.4);
            wardMesh.scale.setScalar(radius * (0.45 + 0.6 * p));
            wardMat.uniforms.uOpacity.value = 0.92 * (1 - p * 0.25);
            if (blastVong) {
              blastVong.setProgress(p * 0.65);
              blastVong.setOpacity(1.0);
            }
          } else if (phase === 'fade') {
            const p = Math.min(1, phaseElapsed / fadeMs);
            const inv = 1 - p;
            effigy.visible = false;
            wardMat.uniforms.uOpacity.value = inv * inv * 0.85;
            if (blastVong) {
              blastVong.setProgress(Math.min(1, 0.65 + p * 0.35));
              blastVong.setOpacity(inv);
            }
            if (p >= 1 && subEffects.every((e) => !e.isFinished || e.isFinished())) done = true;
          }
        }

        for (let i = 0; i < subEffects.length; i++) subEffects[i].update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        strawMat.dispose();
        cordMat.dispose();
        talMat.dispose();
        wardMat.dispose();
        for (let i = 0; i < subEffects.length; i++) subEffects[i].dispose();
      },
    };
  },
};
