// src/vfx/effects/len_tang.js
// Lên tầng tu vi / Đột phá cảnh giới: ấn mặt trời Đông Sơn bung dưới chân + cột linh khí xoắn kép vọt lên đỉnh đầu + hạt kim quang thăng hoa.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) - uTime * 1.8;',
  '  float r1 = smoothstep(0.84, 0.89, r) * (1.0 - smoothstep(0.92, 0.98, r));',
  '  float r2 = smoothstep(0.52, 0.56, r) * (1.0 - smoothstep(0.59, 0.63, r));',
  '  float sun = pow(abs(cos(a * 6.0)), 8.0) * smoothstep(0.14, 0.26, r) * (1.0 - smoothstep(0.76, 0.86, r));',
  '  float mask = clamp(r1 + r2 * 0.75 + sun * 0.85, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uPrimary, uGlow, r1 * 0.65 + sun * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const PILLAR_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  float s1 = pow(0.5 + 0.5 * sin(ang * 3.0 - y * 10.0 - uTime * 12.0), 2.4);',
  '  float s2 = pow(0.5 + 0.5 * cos(ang * 5.0 + y * 8.0 - uTime * 15.0), 3.0);',
  '  float vMask = smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.45, 1.0, y));',
  '  float alpha = (0.18 + s1 * 0.55 + s2 * 0.4) * vMask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(s1 * 0.6 + (1.0 - y) * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _groundGeo = null;
let _cylGeo = null;
let _baseRingMat = null;
let _basePillarMat = null;

function ensureShared() {
  if (_groundGeo) return;
  _groundGeo = new THREE.PlaneGeometry(2, 2);
  _groundGeo.rotateX(-Math.PI / 2);
  _cylGeo = new THREE.CylinderGeometry(0.52, 0.92, 1.0, 18, 1, true);
  _cylGeo.translate(0, 0.5, 0);

  _baseRingMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: RING_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xf4d06f) },
      uGlow: { value: new THREE.Color(0xfffbe6) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  _basePillarMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: PILLAR_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xf4d06f) },
      uGlow: { value: new THREE.Color(0xfffbe6) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'len_tang',
  budget: { low: 12, mid: 26, high: 52 },

  create(ctx) {
    ensureShared();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const goldPrimary = new THREE.Color(0xf4c95d).lerp(palette.primary, 0.35);
    const goldGlow = new THREE.Color(0xfffbe6);
    const radius = ctx.radius || 1.45;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    const ringMat = _baseRingMat.clone();
    ringMat.uniforms.uPrimary.value.copy(goldPrimary);
    ringMat.uniforms.uGlow.value.copy(goldGlow);
    const ringMesh = new THREE.Mesh(_groundGeo, ringMat);
    ringMesh.position.y = 0.04;
    root.add(ringMesh);

    const pillarMat = _basePillarMat.clone();
    pillarMat.uniforms.uPrimary.value.copy(goldPrimary);
    pillarMat.uniforms.uGlow.value.copy(goldGlow);
    const pillarMesh = new THREE.Mesh(_cylGeo, pillarMat);
    root.add(pillarMesh);

    const chargeMs = Math.max(20, timing?.charge ?? 80);
    const burstMs = Math.max(120, timing?.burst ?? 380);
    const fadeMs = Math.max(180, timing?.fade ?? 540);

    let sparks = null;
    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.3, ctx.origin.z),
            direction: new THREE.Vector3(0, 1, 0),
            count: quality === 'low' ? 12 : quality === 'mid' ? 24 : 46,
            spreadAngle: 75,
            verticalSpread: 35,
            speedMin: 2.4,
            speedMax: 5.4,
            gravity: -2.2,
            drag: 2.0,
            sizeMin: 0.06,
            sizeMax: 0.13,
            stretch: 2.2,
            lifeMin: 0.32,
            lifeMax: 0.72,
            coreColor: goldGlow,
            color: goldPrimary,
            spawnRadius: 0.55,
          });
          return { shake: 0.1 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        root.position.copy(ctx.origin);
        phaseElapsed += dt * 1000;
        totalTime += dt;
        ringMat.uniforms.uTime.value = totalTime;
        pillarMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          ringMesh.scale.setScalar(radius * (0.4 + 0.5 * p));
          ringMat.uniforms.uOpacity.value = p * 0.9;
          pillarMesh.scale.set(radius * 0.8, 0.5 + 2.2 * p, radius * 0.8);
          pillarMat.uniforms.uOpacity.value = p * 0.7;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          ringMesh.scale.setScalar(radius * (0.9 + 0.35 * p));
          ringMat.uniforms.uOpacity.value = 0.95;
          pillarMesh.scale.set(radius * (0.85 + 0.15 * p), 2.7 + 0.6 * p, radius * (0.85 + 0.15 * p));
          pillarMat.uniforms.uOpacity.value = 0.85 * (1 - p * 0.2);
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          ringMesh.scale.setScalar(radius * (1.25 + 0.25 * p));
          ringMat.uniforms.uOpacity.value = inv * inv * 0.9;
          pillarMat.uniforms.uOpacity.value = inv * inv * 0.75;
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
        ringMat.dispose();
        pillarMat.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
