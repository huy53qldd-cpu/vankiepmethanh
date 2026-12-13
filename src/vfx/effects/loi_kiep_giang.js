// src/vfx/effects/loi_kiep_giang.js
// Thiên Kiếp Lôi Công giáng thế: tuyệt đối không dùng ống trụ đặc;
// dùng dải thiên lôi gấp khúc đa nhánh cao 15m chớp giật 45Hz + 5 nhánh hồ quang bò toác mặt đá + ấn trống đồng cháy xém.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';

const BOLT_VERT = [
  'uniform float uSeed;',
  'uniform float uJag;',
  'varying vec2 vUv;',
  'float h11(float p) { return fract(sin(p * 127.1 + 311.7) * 43758.5453); }',
  'void main() {',
  '  vUv = uv;',
  '  vec3 pos = position;',
  '  float seg1 = floor(uv.y * 14.0);',
  '  float f1 = fract(uv.y * 14.0);',
  '  float jA = mix(h11(seg1 + uSeed * 19.7), h11(seg1 + 1.0 + uSeed * 19.7), f1) * 2.0 - 1.0;',
  '  float seg2 = floor(uv.y * 34.0);',
  '  float f2 = fract(uv.y * 34.0);',
  '  float jB = mix(h11(seg2 + uSeed * 43.1), h11(seg2 + 1.0 + uSeed * 43.1), f2) * 2.0 - 1.0;',
  '  float pin = smoothstep(0.0, 0.06, uv.y) * (1.0 - smoothstep(0.92, 1.0, uv.y));',
  '  pos.x += (jA * 0.72 + jB * 0.28) * uJag * pin;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

const BOLT_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCore;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float d = abs(vUv.x - 0.5) * 2.0;',
  '  float taper = mix(1.18, 0.65, vUv.y);',
  '  float core = 1.0 - smoothstep(0.0, 0.20 * taper, d);',
  '  float inner = 1.0 - smoothstep(0.05, 0.52 * taper, d);',
  '  float outer = 1.0 - smoothstep(0.15, 1.0, d);',
  '  float alpha = clamp(core * 1.0 + inner * 0.65 + outer * 0.28, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(vec3(0.45, 0.68, 1.0), uColor, inner);',
  '  col = mix(col, uCore, core * 0.92);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const CRATER_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const CRATER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float jag = sin(r * 24.0 + a * 3.0) * 0.08 + cos(r * 38.0 - a * 5.0) * 0.04;',
  '  float branches = 1.0 - smoothstep(0.0, 0.13, abs(sin((a + jag) * 5.0)));',
  '  float drumRing = smoothstep(0.76, 0.82, r) * (1.0 - smoothstep(0.86, 0.92, r));',
  '  float sunCore = 1.0 - smoothstep(0.0, 0.34, r);',
  '  float scorch = (1.0 - smoothstep(0.0, 0.92, r)) * 0.45;',
  '  float glowMask = clamp(branches * (1.0 - smoothstep(0.2, 0.96, r)) + drumRing * 0.85 + sunCore * 0.95, 0.0, 1.0);',
  '  float flicker = 0.82 + 0.18 * sin(uTime * 42.0);',
  '  float alpha = clamp(scorch + glowMask, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 darkChar = vec3(0.05, 0.03, 0.02);',
  '  vec3 col = mix(darkChar, uPrimary, glowMask * flicker);',
  '  col = mix(col, uGlow, sunCore * 0.8 + branches * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _boltGeo = null;
let _groundGeo = null;
let _baseBoltMat = null;
let _baseCraterMat = null;

function ensureShared() {
  if (_boltGeo) return;
  _boltGeo = new THREE.PlaneGeometry(1.05, 1.0, 1, 28);
  _boltGeo.translate(0, 0.5, 0);

  _groundGeo = new THREE.PlaneGeometry(2, 2);
  _groundGeo.rotateX(-Math.PI / 2);

  _baseBoltMat = new THREE.ShaderMaterial({
    vertexShader: BOLT_VERT,
    fragmentShader: BOLT_FRAG,
    uniforms: {
      uSeed: { value: 1 },
      uJag: { value: 0.65 },
      uColor: { value: new THREE.Color(0xffd460) },
      uCore: { value: new THREE.Color(0xffffff) },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  _baseCraterMat = new THREE.ShaderMaterial({
    vertexShader: CRATER_VERT,
    fragmentShader: CRATER_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffcf58) },
      uGlow: { value: new THREE.Color(0xffffff) },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
  });
}

export default {
  id: 'loi_kiep_giang',
  budget: { low: 18, mid: 42, high: 90 },

  create(ctx) {
    ensureShared();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const radius = ctx.radius || 1.65;
    const height = 15.0;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 2 dải sét chính bắt chéo góc để nhìn từ mọi hướng camera đều sắc dữ dội
    const mainBoltMatA = _baseBoltMat.clone();
    mainBoltMatA.uniforms.uColor.value.copy(palette.primary);
    mainBoltMatA.uniforms.uCore.value.copy(palette.glow);
    const boltA = new THREE.Mesh(_boltGeo, mainBoltMatA);
    boltA.scale.set(radius * 0.95, height, 1);
    boltA.rotation.y = 0.45;

    const mainBoltMatB = _baseBoltMat.clone();
    mainBoltMatB.uniforms.uColor.value.copy(palette.primary);
    mainBoltMatB.uniforms.uCore.value.copy(palette.glow);
    mainBoltMatB.uniforms.uJag.value = 0.85;
    const boltB = new THREE.Mesh(_boltGeo, mainBoltMatB);
    boltB.scale.set(radius * 0.75, height, 1);
    boltB.rotation.y = -1.05;

    // 3 nhánh sét phụ tẽ ngang từ giữa trời xuống mặt đá
    const forks = [];
    const forkCount = quality === 'low' ? 1 : 3;
    for (let i = 0; i < forkCount; i++) {
      const fMat = _baseBoltMat.clone();
      fMat.uniforms.uColor.value.copy(palette.primary);
      fMat.uniforms.uCore.value.copy(palette.glow);
      fMat.uniforms.uJag.value = 0.5;
      const fMesh = new THREE.Mesh(_boltGeo, fMat);
      const a = (i / forkCount) * Math.PI * 2 + 0.7;
      fMesh.position.set(0, 3.8 + i * 1.4, 0);
      fMesh.rotation.set(0, a, 2.55);
      fMesh.scale.set(radius * 0.42, 4.4, 1);
      root.add(fMesh);
      forks.push({ mesh: fMesh, mat: fMat });
    }

    const craterMat = _baseCraterMat.clone();
    craterMat.uniforms.uPrimary.value.copy(palette.primary);
    craterMat.uniforms.uGlow.value.copy(palette.glow);
    const craterMesh = new THREE.Mesh(_groundGeo, craterMat);
    craterMesh.position.y = 0.04;
    craterMesh.scale.setScalar(radius * 1.15);

    root.add(boltA, boltB, craterMesh);

    const chargeMs = Math.max(15, timing?.charge ?? 35);
    const burstMs = Math.max(80, timing?.burst ?? 190);
    const fadeMs = Math.max(180, timing?.fade ?? 480);

    let shock = null;
    let sparks = null;
    let phaseElapsed = 0;
    let totalTime = 0;
    let baseSeed = Math.random() * 100;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          shock = createVongNo(scene, {
            origin: ctx.origin,
            radius: radius * 1.25,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 10,
            flashSize: radius * 1.5,
            ground: true,
            maxParticles: quality === 'low' ? 8 : quality === 'mid' ? 20 : 40,
            particleLife: (burstMs + fadeMs) * 0.0008,
            gravity: 11,
            quality,
          });
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.18, ctx.origin.z),
            direction: new THREE.Vector3(0, 1, 0),
            count: quality === 'low' ? 10 : quality === 'mid' ? 24 : 48,
            spreadAngle: 170,
            verticalSpread: 55,
            speedMin: 3.5,
            speedMax: 9.0,
            gravity: 13.5,
            drag: 2.1,
            sizeMin: 0.06,
            sizeMax: 0.14,
            stretch: 3.4,
            lifeMin: 0.18,
            lifeMax: 0.42,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: radius * 0.35,
          });
          return { shake: 0.28 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        craterMat.uniforms.uTime.value = totalTime;

        // Sét giật đổi hình mỗi ~35ms tạo cảm giác hồ quang thiên lôi sống động
        const stepSeed = baseSeed + Math.floor(totalTime * 30.0);
        mainBoltMatA.uniforms.uSeed.value = stepSeed;
        mainBoltMatB.uniforms.uSeed.value = stepSeed + 7.3;
        for (let i = 0; i < forks.length; i++) forks[i].mat.uniforms.uSeed.value = stepSeed + (i + 2) * 11.1;

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          mainBoltMatA.uniforms.uOpacity.value = p * 0.7;
          mainBoltMatB.uniforms.uOpacity.value = 0;
          craterMat.uniforms.uOpacity.value = p * 0.65;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          const strobe = 0.78 + 0.22 * Math.sin(totalTime * 90.0);
          mainBoltMatA.uniforms.uOpacity.value = strobe;
          mainBoltMatB.uniforms.uOpacity.value = strobe * 0.92;
          for (let i = 0; i < forks.length; i++) forks[i].mat.uniforms.uOpacity.value = strobe * (1 - p * 0.2);
          craterMat.uniforms.uOpacity.value = 0.96;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const boltFade = Math.max(0, 1 - p * 3.2);
          mainBoltMatA.uniforms.uOpacity.value = boltFade;
          mainBoltMatB.uniforms.uOpacity.value = boltFade * 0.8;
          for (let i = 0; i < forks.length; i++) forks[i].mat.uniforms.uOpacity.value = boltFade * 0.7;
          craterMat.uniforms.uOpacity.value = (1 - p * p) * 0.92;
          if (p >= 1 && (!shock || !shock.isFinished || shock.isFinished()) && (!sparks || sparks.isFinished())) {
            done = true;
          }
        }

        if (shock) shock.update(dt);
        if (sparks) sparks.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        mainBoltMatA.dispose();
        mainBoltMatB.dispose();
        craterMat.dispose();
        for (let i = 0; i < forks.length; i++) forks[i].mat.dispose();
        if (shock) shock.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
