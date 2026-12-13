// src/vfx/effects/xt_pt_skill.js
// Phi tiễn Xạ tiễn (vũ khí phụ): mũi tên linh ấn cắm thẳng khóa mục tiêu 3 giây,
// bung ấn trống đồng và 6 dây tơ ánh sáng kéo quái con xung quanh dồn vào tâm rồi giật đứt.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import {
  getXaTienGeos,
  XT_SIMPLE_VERT,
  XT_SEAL_RING_FRAG,
} from '../shaders/xa_tien_shaders.js';

const TETHER_VERT = [
  'uniform float uPull;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec3 pos = position;',
  '  // Dây sáng võng và rung như dây cung kéo căng rồi thu ngắn về tâm',
  '  float arch = sin(uv.y * 3.14159265);',
  '  pos.y += arch * (0.35 + 0.12 * sin(uTime * 22.0)) * (1.0 - uPull * 0.65);',
  '  pos.z *= mix(1.0, 0.22, uPull);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

const TETHER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float across = abs(vUv.x - 0.5) * 2.0;',
  '  float core = 1.0 - smoothstep(0.0, 0.28, across);',
  '  float glow = 1.0 - smoothstep(0.1, 1.0, across);',
  '  float pulse = 0.55 + 0.45 * sin(vUv.y * 18.0 + uTime * 24.0);',
  '  float ends = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));',
  '  float alpha = clamp(core * 0.9 + glow * 0.5, 0.0, 1.0) * pulse * ends * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.8);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _baseMats = null;
function getMats() {
  if (_baseMats) return _baseMats;
  _baseMats = {
    seal: new THREE.ShaderMaterial({
      vertexShader: XT_SIMPLE_VERT,
      fragmentShader: XT_SEAL_RING_FRAG,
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
    }),
    tether: new THREE.ShaderMaterial({
      vertexShader: TETHER_VERT,
      fragmentShader: TETHER_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uPull: { value: 0 },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    stake: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  };
  return _baseMats;
}

export default {
  id: 'xt_pt_skill',
  budget: { low: 14, mid: 32, high: 64 },

  create(ctx) {
    const geos = getXaTienGeos();
    const base = getMats();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const pullRadius = Math.max(3.8, (ctx.radius || 1.0) > 2 ? ctx.radius : 4.8);

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Ấn khóa dưới chân mục tiêu bị trói
    const sealMat = base.seal.clone();
    sealMat.uniforms.uPrimary.value.copy(palette.primary);
    sealMat.uniforms.uSecondary.value.copy(palette.secondary);
    sealMat.uniforms.uGlow.value.copy(palette.glow);
    const sealMesh = new THREE.Mesh(geos.groundPlane, sealMat);
    sealMesh.position.y = 0.045;
    sealMesh.scale.setScalar(1.25);
    root.add(sealMesh);

    // 2. Hai phi tiễn linh lực xoay khóa quanh thân mục tiêu
    const stakeMat = base.stake.clone();
    stakeMat.color.copy(palette.glow);
    const orbitGroup = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const arrow = new THREE.Group();
      const sh = new THREE.Mesh(geos.arrowShaft, stakeMat);
      const hd = new THREE.Mesh(geos.arrowHead, stakeMat);
      arrow.add(sh, hd);
      arrow.scale.setScalar(1.35);
      const ang = i * Math.PI;
      arrow.position.set(Math.cos(ang) * 0.85, 0.9, Math.sin(ang) * 0.85);
      arrow.rotation.set(0.35, ang + Math.PI / 2, 0);
      orbitGroup.add(arrow);
    }
    root.add(orbitGroup);

    // 3. 6 sợi dây sáng phóng ra rồi kéo quái con xung quanh dồn vào mục tiêu
    const tetherCount = quality === 'low' ? 4 : 6;
    const tetherMat = base.tether.clone();
    tetherMat.uniforms.uPrimary.value.copy(palette.primary);
    tetherMat.uniforms.uGlow.value.copy(palette.glow);
    const tetherMesh = new THREE.InstancedMesh(geos.tether, tetherMat, tetherCount);
    tetherMesh.frustumCulled = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tetherCount; i++) {
      const a = (i / tetherCount) * Math.PI * 2 + 0.25;
      dummy.position.set(0, 0.55, 0);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, 1, pullRadius);
      dummy.updateMatrix();
      tetherMesh.setMatrixAt(i, dummy.matrix);
    }
    tetherMesh.instanceMatrix.needsUpdate = true;
    root.add(tetherMesh);

    const chargeMs = Math.max(20, timing?.charge ?? 90);
    const burstMs = Math.max(200, timing?.burst ?? 1400);
    const fadeMs = Math.max(100, timing?.fade ?? 320);

    let sparks = null;
    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          return { shake: 0.14 };
        } else if (phase === 'fade') {
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.75, ctx.origin.z),
            direction: new THREE.Vector3(0, 1, 0),
            count: quality === 'low' ? 10 : quality === 'mid' ? 22 : 42,
            spreadAngle: 180,
            verticalSpread: 60,
            speedMin: 2.5,
            speedMax: 6.2,
            gravity: 9.0,
            drag: 2.6,
            sizeMin: 0.05,
            sizeMax: 0.12,
            stretch: 2.4,
            lifeMin: 0.18,
            lifeMax: 0.36,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.55,
          });
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        sealMat.uniforms.uTime.value = totalTime;
        tetherMat.uniforms.uTime.value = totalTime;
        orbitGroup.rotation.y = totalTime * 5.2;

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          sealMat.uniforms.uOpacity.value = p * 0.85;
          sealMesh.scale.setScalar(0.5 + p * 0.85);
          stakeMat.opacity = p;
          tetherMat.uniforms.uPull.value = 1.0 - p;
          tetherMat.uniforms.uOpacity.value = p * 0.85;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          // 0.6s đầu kéo căng dây thu quái vào tâm, phần sau giữ khóa trói mục tiêu
          const pullPhase = Math.min(1, (phaseElapsed / 1000) / 0.62);
          const easePull = Math.pow(pullPhase, 1.4);
          tetherMat.uniforms.uPull.value = easePull;
          tetherMat.uniforms.uOpacity.value = pullPhase < 1 ? 0.92 : Math.max(0.28, 0.75 * (1 - p));
          sealMat.uniforms.uOpacity.value = 0.88;
          sealMesh.scale.setScalar(1.32 + 0.06 * Math.sin(totalTime * 9.0));
          stakeMat.opacity = 0.95;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          sealMat.uniforms.uOpacity.value = inv * inv * 0.85;
          tetherMat.uniforms.uOpacity.value = inv * inv * 0.4;
          stakeMat.opacity = inv;
          orbitGroup.position.y = -p * 0.45;
          if (p >= 1 && (!sparks || sparks.isFinished())) done = true;
        }

        if (sparks) sparks.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        tetherMesh.dispose();
        sealMat.dispose();
        tetherMat.dispose();
        stakeMat.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
