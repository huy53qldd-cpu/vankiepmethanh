// src/vfx/effects/ps_bu_skill.js
// Bùa Pháp sư (dịch chuyển tức thời):
// - Tại chỗ đi (radius <= 1.2): lá bùa Hán-Nôm giấy dó lớn bốc cháy từ dưới lên + tàn phù chú bay lả tả.
// - Tại chỗ đến (radius > 1.2): ấn chú Đông Sơn bung nổ sát thương vùng + vòng lá bùa xoay hộ thân.

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createVongNo } from './_khoi/vong_no.js';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_TALISMAN_FRAG,
  PS_VORTEX_FRAG,
} from '../shaders/phap_su_shaders.js';

let _baseTalMat = null;
let _baseRingMat = null;

function ensureMats() {
  if (_baseTalMat) return;
  _baseTalMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_TALISMAN_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uBurn: { value: 0 },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  _baseRingMat = new THREE.ShaderMaterial({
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
  id: 'ps_bu_skill',
  budget: { low: 12, mid: 26, high: 52 },

  create(ctx) {
    ensureMats();
    const geos = getPhapSuGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const radius = ctx.radius || 2.0;
    const isArrival = radius > 1.25;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // Lá bùa chính dựng lớn ở tâm lúc thi triển
    const mainTalMat = _baseTalMat.clone();
    mainTalMat.uniforms.uPrimary.value.copy(palette.primary);
    mainTalMat.uniforms.uGlow.value.copy(palette.glow);
    const mainTal = new THREE.Mesh(geos.talisman, mainTalMat);
    mainTal.position.y = 1.05;
    mainTal.scale.setScalar(isArrival ? 1.35 : 1.75);
    faceFixedCamera(mainTal, 0);
    root.add(mainTal);

    // Các lá bùa con bay lả tả xung quanh (khớp ngân sách hạt 12 / 26 / 52)
    const slipCount = quality === 'low' ? 6 : quality === 'mid' ? 12 : 24;
    const slipMat = _baseTalMat.clone();
    slipMat.uniforms.uPrimary.value.copy(palette.primary);
    slipMat.uniforms.uGlow.value.copy(palette.glow);
    const slipMesh = new THREE.InstancedMesh(geos.talisman, slipMat, slipCount);
    slipMesh.frustumCulled = false;
    root.add(slipMesh);

    const slips = [];
    for (let i = 0; i < slipCount; i++) {
      const a = (i / slipCount) * Math.PI * 2;
      slips.push({
        a,
        r: 0.25 + Math.random() * 0.45,
        vr: (isArrival ? 2.4 : 0.9) + Math.random() * 1.4,
        y: 0.35 + Math.random() * 1.15,
        vy: 0.55 + Math.random() * 1.1,
        spin: (Math.random() - 0.5) * 6.0,
        sc: 0.38 + Math.random() * 0.25,
      });
    }

    const ringMat = _baseRingMat.clone();
    ringMat.uniforms.uPrimary.value.copy(palette.primary);
    ringMat.uniforms.uSecondary.value.copy(palette.secondary);
    ringMat.uniforms.uGlow.value.copy(palette.glow);
    const ringMesh = new THREE.Mesh(geos.groundPlane, ringMat);
    ringMesh.position.y = 0.045;
    root.add(ringMesh);

    let shock = null;
    const chargeMs = Math.max(20, timing?.charge ?? 50);
    const burstMs = Math.max(80, timing?.burst ?? 180);
    const fadeMs = Math.max(120, timing?.fade ?? 320);
    const dummy = new THREE.Object3D();

    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst' && isArrival) {
          shock = createVongNo(scene, {
            origin: ctx.origin,
            radius,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 8,
            flashSize: 1.5,
            ground: true,
            maxParticles: quality === 'low' ? 6 : quality === 'mid' ? 14 : 28,
            particleLife: (burstMs + fadeMs) * 0.00085,
            gravity: 7,
            quality,
          });
          return { shake: 0.12 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        ringMat.uniforms.uTime.value = totalTime * 1.5;

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          mainTalMat.uniforms.uOpacity.value = p;
          mainTalMat.uniforms.uBurn.value = 0;
          ringMesh.scale.setScalar(radius * 0.45 * p);
          ringMat.uniforms.uOpacity.value = p * 0.8;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          mainTalMat.uniforms.uBurn.value = p * 0.72;
          mainTalMat.uniforms.uOpacity.value = 1.0;
          slipMat.uniforms.uBurn.value = p * 0.3;
          ringMesh.scale.setScalar(radius * (0.45 + 0.58 * p));
          ringMat.uniforms.uOpacity.value = 0.88 * (1 - p * 0.25);
          if (shock) {
            shock.setProgress(p * 0.65);
            shock.setOpacity(1.0);
          }
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          mainTalMat.uniforms.uBurn.value = 0.72 + p * 0.35;
          mainTalMat.uniforms.uOpacity.value = inv;
          slipMat.uniforms.uBurn.value = 0.3 + p * 0.75;
          slipMat.uniforms.uOpacity.value = inv;
          ringMat.uniforms.uOpacity.value = inv * inv * 0.75;
          if (shock) {
            shock.setProgress(Math.min(1, 0.65 + p * 0.35));
            shock.setOpacity(inv);
          }
          if (p >= 1 && (!shock || !shock.isFinished || shock.isFinished())) done = true;
        }

        for (let i = 0; i < slipCount; i++) {
          const s = slips[i];
          s.r += s.vr * dt * (phase === 'fade' ? 0.45 : 1.0);
          s.y += (phase === 'fade' ? -0.45 : s.vy * 0.55) * dt;
          const a = s.a + totalTime * 2.2;
          dummy.position.set(Math.cos(a) * Math.min(radius * 1.05, s.r), Math.max(0.08, s.y), Math.sin(a) * Math.min(radius * 1.05, s.r));
          dummy.rotation.set(Math.sin(totalTime * 4.0 + i) * 0.5, -a, totalTime * s.spin * 0.4);
          dummy.scale.setScalar(s.sc);
          dummy.updateMatrix();
          slipMesh.setMatrixAt(i, dummy.matrix);
        }
        slipMesh.instanceMatrix.needsUpdate = true;

        if (shock) shock.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        slipMesh.dispose();
        mainTalMat.dispose();
        slipMat.dispose();
        ringMat.dispose();
        if (shock) shock.dispose();
      },
    };
  },
};
