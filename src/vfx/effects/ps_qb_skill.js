// src/vfx/effects/ps_qb_skill.js
// Quả bầu Pháp sư: hồ lô vàng nghiêng miệng trước ngực hút lốc xoáy bán kính 7m kéo quái con vào tâm,
// cuối nhịp hút bùng sóng nổ choáng 1s rồi thu khí vào miệng bầu.

import * as THREE from 'three';
import { createVongNo } from './_khoi/vong_no.js';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_VORTEX_FRAG,
} from '../shaders/phap_su_shaders.js';

let _baseVortexMat = null;
let _baseGourdMat = null;
let _baseStreamMat = null;

function ensureMats() {
  if (_baseVortexMat) return;
  _baseVortexMat = new THREE.ShaderMaterial({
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
  _baseGourdMat = new THREE.MeshStandardMaterial({
    color: 0xd99b38,
    emissive: 0x6b3a0a,
    roughness: 0.35,
    metalness: 0.25,
    transparent: true,
    opacity: 0.95,
  });
  _baseStreamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'ps_qb_skill',
  budget: { low: 18, mid: 44, high: 90 },

  create(ctx) {
    ensureMats();
    const geos = getPhapSuGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const maxR = ctx.radius || 7.0;
    const dir = (ctx.direction || new THREE.Vector3(0, 0, 1)).clone().setY(0);
    if (dir.lengthSq() < 1e-5) dir.set(0, 0, 1);
    else dir.normalize();

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Hồ lô vàng lơ lửng trước người, chúi miệng ra phía trước hút khí
    const gourdMat = _baseGourdMat.clone();
    gourdMat.emissive.copy(palette.secondary).multiplyScalar(0.55);
    const gourdMesh = new THREE.Mesh(geos.gourd, gourdMat);
    const yaw = Math.atan2(dir.x, dir.z);
    gourdMesh.position.set(dir.x * 0.55, 1.35, dir.z * 0.55);
    gourdMesh.rotation.set(Math.PI * 0.42, yaw, 0);
    root.add(gourdMesh);

    // 2. Xoáy linh phong 7m dưới đất cuốn ngược vào tâm
    const vortexMat = _baseVortexMat.clone();
    vortexMat.uniforms.uPrimary.value.copy(palette.primary);
    vortexMat.uniforms.uSecondary.value.copy(palette.secondary);
    vortexMat.uniforms.uGlow.value.copy(palette.glow);
    const vortexMesh = new THREE.Mesh(geos.groundPlane, vortexMat);
    vortexMesh.position.y = 0.05;
    root.add(vortexMesh);

    // 3. Các hạt linh khí bị hút xoáy lên thẳng miệng bầu (khớp ngân sách hạt 18 / 44 / 90)
    const pCount = quality === 'low' ? 12 : quality === 'mid' ? 28 : 60;
    const streamMat = _baseStreamMat.clone();
    streamMat.color.copy(palette.glow);
    const pMesh = new THREE.InstancedMesh(geos.bead, streamMat, pCount);
    pMesh.frustumCulled = false;
    root.add(pMesh);

    const motes = [];
    for (let i = 0; i < pCount; i++) {
      motes.push({
        ang: (i / pCount) * Math.PI * 2,
        phase: Math.random(),
        spd: 1.4 + Math.random() * 0.9,
        h: 0.1 + Math.random() * 0.8,
      });
    }

    const chargeMs = Math.max(30, timing?.charge ?? 120);
    const burstMs = Math.max(150, timing?.burst ?? 520);
    const fadeMs = Math.max(120, timing?.fade ?? 460);
    const dummy = new THREE.Object3D();

    let stunBurst = null;
    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'fade') {
          // Khớp đúng 0.55s lúc quái bị kéo tới nơi và nổ choáng 1s
          stunBurst = createVongNo(scene, {
            origin: ctx.origin,
            radius: 2.5,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 10,
            flashSize: 1.6,
            ground: true,
            maxParticles: quality === 'low' ? 6 : quality === 'mid' ? 16 : 30,
            particleLife: fadeMs * 0.0009,
            gravity: 6,
            quality,
          });
          return { shake: 0.18 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        root.position.copy(ctx.origin);
        vortexMat.uniforms.uTime.value = totalTime;

        const mouthPos = gourdMesh.position;
        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          gourdMesh.scale.setScalar(0.4 + p * 0.85);
          gourdMat.opacity = p * 0.95;
          vortexMesh.scale.setScalar(maxR * (0.2 + 0.35 * p));
          vortexMat.uniforms.uOpacity.value = p * 0.65;
          streamMat.opacity = p * 0.75;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          gourdMesh.scale.setScalar(1.25 + 0.08 * Math.sin(totalTime * 24.0));
          // Phễu xoáy bung ra 7m rồi co mạnh kéo mọi thứ về chân Pháp sư
          const rScale = p < 0.25 ? THREE.MathUtils.lerp(0.55, 1.0, p / 0.25) : THREE.MathUtils.lerp(1.0, 0.28, (p - 0.25) / 0.75);
          vortexMesh.scale.setScalar(maxR * rScale);
          vortexMat.uniforms.uOpacity.value = 0.88;
          streamMat.opacity = 0.9;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          gourdMesh.scale.setScalar(1.25 * inv);
          gourdMat.opacity = inv;
          vortexMesh.scale.setScalar(maxR * 0.28 * inv);
          vortexMat.uniforms.uOpacity.value = inv * inv * 0.8;
          streamMat.opacity = inv * inv * 0.8;
          if (stunBurst) {
            stunBurst.setProgress(p);
            stunBurst.setOpacity(inv);
          }
          if (p >= 1 && (!stunBurst || !stunBurst.isFinished || stunBurst.isFinished())) done = true;
        }

        for (let i = 0; i < pCount; i++) {
          const m = motes[i];
          m.phase = (m.phase + dt * m.spd) % 1.0;
          const t = m.phase;
          const pull = Math.pow(t, 1.5);
          const curR = maxR * 0.9 * (1 - pull);
          const a = m.ang + pull * 3.6 + totalTime * 2.5;
          const x = THREE.MathUtils.lerp(Math.cos(a) * curR, mouthPos.x, pull * pull);
          const y = THREE.MathUtils.lerp(m.h, mouthPos.y, pull);
          const z = THREE.MathUtils.lerp(Math.sin(a) * curR, mouthPos.z, pull * pull);
          dummy.position.set(x, y, z);
          dummy.scale.setScalar((1.1 - pull * 0.7) * Math.sin(t * Math.PI));
          dummy.updateMatrix();
          pMesh.setMatrixAt(i, dummy.matrix);
        }
        pMesh.instanceMatrix.needsUpdate = true;

        if (stunBurst) stunBurst.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        pMesh.dispose();
        gourdMat.dispose();
        vortexMat.dispose();
        streamMat.dispose();
        if (stunBurst) stunBurst.dispose();
      },
    };
  },
};
