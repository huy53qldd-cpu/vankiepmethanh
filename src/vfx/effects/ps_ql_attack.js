// src/vfx/effects/ps_ql_attack.js
// Quạt lông Pháp sư: đĩa quạt lông chim Lạc 0.85m xoay tít bay xuyên mục tiêu,
// kéo lốc lông vũ phát sáng và rơi lả tả khi tan.

import * as THREE from 'three';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_FAN_DISC_FRAG,
} from '../shaders/phap_su_shaders.js';

const FEATHER_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const FEATHER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float x = abs(vUv.x - 0.5) * 2.0;',
  '  float profile = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);',
  '  float vane = 1.0 - smoothstep(profile * 0.58, max(profile * 0.59, profile), x);',
  '  if (vane < 0.02) discard;',
  '  float barbs = 0.72 + 0.28 * sin(vUv.y * 42.0 - x * 8.0);',
  '  float quill = 1.0 - smoothstep(0.0, 0.16, x);',
  '  float tipHot = smoothstep(0.55, 0.98, vUv.y);',
  '  vec3 body = mix(uDark * 0.75, uPrimary, clamp(barbs * 0.75 + tipHot * 0.45, 0.0, 1.0));',
  '  vec3 col = mix(body, uGlow, clamp(quill * 0.9 + tipHot * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, vane * uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _baseFanMat = null;
let _baseFeatherMat = null;

function ensureMats() {
  if (_baseFanMat) return;
  _baseFanMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_FAN_DISC_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color(0x140a04) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  _baseFeatherMat = new THREE.ShaderMaterial({
    vertexShader: FEATHER_VERT,
    fragmentShader: FEATHER_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color(0x140a04) },
      uOpacity: { value: 0.92 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}

export default {
  id: 'ps_ql_attack',
  budget: { low: 10, mid: 22, high: 42 },

  create(ctx) {
    ensureMats();
    const geos = getPhapSuGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const discSize = Math.max(0.9, (ctx.radius || 0.4) * 2.2);

    const fanMat = _baseFanMat.clone();
    fanMat.uniforms.uPrimary.value.copy(palette.primary);
    fanMat.uniforms.uSecondary.value.copy(palette.secondary);
    fanMat.uniforms.uGlow.value.copy(palette.glow);
    if (palette.dark) fanMat.uniforms.uDark.value.copy(palette.dark);
    const fanMesh = new THREE.Mesh(geos.groundPlane, fanMat);
    fanMesh.renderOrder = 14;
    fanMesh.position.copy(ctx.origin);
    fanMesh.scale.setScalar(discSize * 0.55);
    scene.add(fanMesh);

    // Lông vũ bay xoay và rơi lả tả theo đường bay của quạt
    const fCount = quality === 'low' ? 8 : quality === 'mid' ? 16 : 28;
    const fMat = _baseFeatherMat.clone();
    fMat.uniforms.uPrimary.value.copy(palette.primary);
    fMat.uniforms.uGlow.value.copy(palette.glow);
    if (palette.dark) fMat.uniforms.uDark.value.copy(palette.dark);
    const fMesh = new THREE.InstancedMesh(geos.feather, fMat, fCount);
    fMesh.frustumCulled = false;
    scene.add(fMesh);

    const feathers = [];
    for (let i = 0; i < fCount; i++) {
      feathers.push({
        x: ctx.origin.x,
        y: ctx.origin.y,
        z: ctx.origin.z,
        age: i / fCount,
        ang: (i / fCount) * Math.PI * 2,
        tumble: Math.random() * 6.28,
        scale: 0.65 + Math.random() * 0.45,
      });
    }

    const chargeSec = Math.max(0.01, (timing?.charge ?? 60) / 1000);
    const fadeSec = Math.max(0.08, (timing?.fade ?? 320) / 1000);
    const dummy = new THREE.Object3D();

    let curPhase = (timing?.charge ?? 0) > 10 ? 'charge' : 'burst';
    let elapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        curPhase = phase;
        if (phase === 'fade') fadeElapsed = 0;
        return null;
      },

      update(dt) {
        if (disposed || done) return;
        elapsed += dt;
        fanMat.uniforms.uTime.value = elapsed;

        if (curPhase === 'charge') {
          const p = Math.min(1, elapsed / chargeSec);
          fanMesh.position.copy(ctx.origin);
          fanMesh.scale.setScalar(discSize * (0.25 + 0.35 * p));
          fanMat.uniforms.uOpacity.value = p * 0.85;
          fMat.uniforms.uOpacity.value = p * 0.7;
        } else if (curPhase === 'burst') {
          fanMesh.position.copy(ctx.origin);
          fanMesh.scale.setScalar(discSize * 0.62);
          fanMat.uniforms.uOpacity.value = 0.94;
          fMat.uniforms.uOpacity.value = 0.85;
        } else if (curPhase === 'fade') {
          fadeElapsed += dt;
          const p = Math.min(1, fadeElapsed / fadeSec);
          const inv = 1 - p;
          fanMesh.scale.setScalar(discSize * (0.62 - p * 0.35));
          fanMat.uniforms.uOpacity.value = inv * inv * 0.9;
          fMat.uniforms.uOpacity.value = inv * 0.88;
          if (p >= 1) done = true;
        }

        for (let i = 0; i < fCount; i++) {
          const f = feathers[i];
          if (curPhase !== 'fade') {
            f.age += dt * 2.6;
            if (f.age >= 1.0) {
              f.age -= 1.0;
              const a = f.ang + elapsed * 7.0;
              f.x = ctx.origin.x + Math.cos(a) * discSize * 0.45;
              f.y = ctx.origin.y + (Math.random() - 0.5) * 0.25;
              f.z = ctx.origin.z + Math.sin(a) * discSize * 0.45;
            }
          }
          f.y = Math.max(0.06, f.y - dt * 0.75);
          const sway = Math.sin(elapsed * 6.0 + f.tumble) * 0.35;
          dummy.position.set(f.x + sway * dt, f.y, f.z);
          dummy.rotation.set(
            0.8 + Math.sin(elapsed * 4.5 + f.tumble) * 0.6,
            elapsed * 3.0 + f.ang,
            Math.cos(elapsed * 5.0 + f.tumble) * 0.7,
          );
          const env = curPhase === 'fade' ? 1.0 : Math.sin(f.age * Math.PI);
          dummy.scale.setScalar(f.scale * Math.max(0.01, env));
          dummy.updateMatrix();
          fMesh.setMatrixAt(i, dummy.matrix);
        }
        fMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(fanMesh);
        scene.remove(fMesh);
        fMesh.dispose();
        fanMat.dispose();
        fMat.dispose();
      },
    };
  },
};
