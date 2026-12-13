// src/vfx/effects/hoi_linh_luc.js
// Uống Nước giếng Ngọc (Bình MP hồi 20% MP): suối linh tuyền xanh lam ngọc dâng xoáy mát lành quanh thân + giọt ngọc bay lên.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SPRING_FRAG = [
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  float wave = y - uProgress * 0.95;',
  '  float spiral = pow(0.5 + 0.5 * sin(ang * 3.0 + y * 10.0 - uProgress * 14.0), 2.5);',
  '  float band = exp(-abs(wave) * 7.0) * 0.75 + spiral * (1.0 - smoothstep(0.0, 0.95, y)) * 0.45;',
  '  float vMask = smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.75, 1.0, y));',
  '  float alpha = clamp(band * vMask, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 deepJade = vec3(0.10, 0.48, 0.88);',
  '  vec3 brightAqua = vec3(0.55, 0.94, 1.0);',
  '  vec3 col = mix(deepJade, brightAqua, clamp(band, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _cylGeo = null;
let _baseMat = null;
const _aquaGlow = new THREE.Color(0x9cf6ff);
const _aquaPri = new THREE.Color(0x33a8ff);

function ensureShared() {
  if (_cylGeo) return;
  _cylGeo = new THREE.CylinderGeometry(0.62, 0.78, 1.55, 20, 1, true);
  _cylGeo.translate(0, 0.78, 0);

  _baseMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: SPRING_FRAG,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'hoi_linh_luc',
  budget: { low: 6, mid: 14, high: 28 },

  create(ctx) {
    ensureShared();
    const { scene, quality = 'mid', timing } = ctx;
    const mat = _baseMat.clone();
    const mesh = new THREE.Mesh(_cylGeo, mat);
    mesh.position.copy(ctx.origin);
    mesh.renderOrder = 15;
    scene.add(mesh);

    const chargeMs = Math.max(20, timing?.charge ?? 80);
    const burstMs = Math.max(100, timing?.burst ?? 320);
    const fadeMs = Math.max(120, timing?.fade ?? 380);

    let droplets = null;
    let phaseElapsed = 0;
    let totalMs = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          droplets = createToeHat(scene, {
            origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.35, ctx.origin.z),
            direction: new THREE.Vector3(0, 1, 0),
            count: quality === 'low' ? 6 : quality === 'mid' ? 14 : 24,
            spreadAngle: 60,
            verticalSpread: 30,
            speedMin: 1.5,
            speedMax: 3.6,
            gravity: -1.6,
            drag: 2.2,
            sizeMin: 0.05,
            sizeMax: 0.1,
            stretch: 1.6,
            lifeMin: 0.25,
            lifeMax: 0.55,
            coreColor: _aquaGlow,
            color: _aquaPri,
            spawnRadius: 0.45,
          });
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        mesh.position.copy(ctx.origin);
        phaseElapsed += dt * 1000;
        totalMs += dt * 1000;
        const fullDur = chargeMs + burstMs + fadeMs;
        mat.uniforms.uProgress.value = Math.min(1, totalMs / fullDur);

        if (phase === 'charge') {
          mat.uniforms.uOpacity.value = Math.min(1, phaseElapsed / chargeMs) * 0.85;
        } else if (phase === 'burst') {
          mat.uniforms.uOpacity.value = 0.88;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          mat.uniforms.uOpacity.value = (1 - p) * (1 - p) * 0.88;
          if (p >= 1 && (!droplets || droplets.isFinished())) done = true;
        }

        if (droplets) droplets.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
        if (droplets) droplets.dispose();
      },
    };
  },
};
