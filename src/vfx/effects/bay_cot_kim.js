// src/vfx/effects/bay_cot_kim.js
import * as THREE from 'three';
import { createDauDat } from './_khoi/dau_dat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  PILLAR_VERT,
  PILLAR_FRAG,
  LIGHTNING_VERT,
  LIGHTNING_FRAG,
  GROUND_CRACK_VERT,
  GROUND_CRACK_FRAG,
  SOFT_PARTICLE_VERT,
  SOFT_PARTICLE_FRAG
} from '../shaders/vfx_session9_shaders.js';

const BUDGET = { low: 20, mid: 60, high: 150 };
const BOLT_COUNTS = { low: 1, mid: 2, high: 3 };

let sharedRingGeo = null;
let sharedCrackGeo = null;
let sharedPillarGeo = null;
let sharedBoltGeo = null;
let sharedBaseGlowGeo = null;
let sharedPlaneGeo = null;

let sharedRingMat = null;
let sharedCrackMat = null;
let sharedPillarMat = null;
let sharedBoltMat = null;
let sharedBaseGlowMat = null;
let sharedParticleMat = null;

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function ensureShared() {
  if (sharedRingGeo) return;

  sharedRingGeo = new THREE.RingGeometry(0.92, 1.0, 32);
  sharedRingGeo.rotateX(-Math.PI / 2);

  sharedCrackGeo = new THREE.PlaneGeometry(2, 2);
  sharedCrackGeo.rotateX(-Math.PI / 2);

  sharedPillarGeo = new THREE.CylinderGeometry(0.65, 0.75, 1, 16, 1, true);
  sharedPillarGeo.translate(0, 0.5, 0);

  // Segmented strip for jagged lightning bolt
  sharedBoltGeo = new THREE.PlaneGeometry(0.45, 1, 1, 14);
  sharedBoltGeo.translate(0, 0.5, 0);

  sharedBaseGlowGeo = new THREE.PlaneGeometry(2, 2);
  sharedBaseGlowGeo.rotateX(-Math.PI / 2);

  sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);

  sharedRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedCrackMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_CRACK_VERT,
    fragmentShader: GROUND_CRACK_FRAG,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffd24d) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedPillarMat = new THREE.ShaderMaterial({
    vertexShader: PILLAR_VERT,
    fragmentShader: PILLAR_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSwirl: { value: 0.3 },
      uBottomBright: { value: 1.0 },
      uFlash: { value: 0.2 },
      uColor: { value: new THREE.Color(0xffd455) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedBoltMat = new THREE.ShaderMaterial({
    vertexShader: LIGHTNING_VERT,
    fragmentShader: LIGHTNING_FRAG,
    uniforms: {
      uSeed: { value: 1 },
      uJag: { value: 0.35 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xffd44d) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedBaseGlowMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'uniform vec3 uColor;',
      'varying vec2 vUv;',
      'void main() {',
      '  float d = length(vUv * 2.0 - 1.0);',
      '  float core = 1.0 - smoothstep(0.0, 0.35, d);',
      '  float halo = 1.0 - smoothstep(0.1, 1.0, d);',
      '  vec3 col = mix(uColor, vec3(1.0), core);',
      '  float alpha = clamp((halo * 0.75 + core * 0.65) * uOpacity, 0.0, 1.0);',
      '  if (alpha < 0.01) discard;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xffd866) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedParticleMat = new THREE.ShaderMaterial({
    vertexShader: SOFT_PARTICLE_VERT,
    fragmentShader: SOFT_PARTICLE_FRAG,
    uniforms: {
      uOpacity: { value: 1 },
      uShape: { value: 1.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

export default {
  id: 'bay_cot_kim',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const quality = ctx.quality || 'mid';
    const radius = ctx.radius > 0 ? ctx.radius : 1.0;
    const colHeight = 3.5;
    const timing = ctx.timing || { charge: 1000, burst: 600, fade: 300 };
    const chargeMs = Math.max(100, timing.charge || 1000);
    const burstMs = Math.max(100, timing.burst || 600);
    const fadeMs = Math.max(100, timing.fade || 300);

    const pal = ctx.palette || {};
    const primary = pal.primary ? pal.primary.clone() : new THREE.Color(0xffd24d);
    const secondary = pal.secondary ? pal.secondary.clone() : new THREE.Color(0xfff0a8);
    const glow = pal.glow ? pal.glow.clone() : new THREE.Color(0xffffff);

    const origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();

    const root = new THREE.Group();
    root.position.copy(origin);
    ctx.scene.add(root);

    // Ground Dong Son pattern (warning)
    const dauDat = createDauDat(ctx.scene, {
      origin: origin,
      radius: radius,
      color: primary,
      coreColor: glow,
      opacity: 0,
      additive: true,
      darkUnder: 0.55,
      rotSpeed: 0.25,
      yOffset: 0.03
    });

    // Crisp outer warning ring
    const ringMat = sharedRingMat.clone();
    ringMat.color.copy(secondary);
    const ringMesh = new THREE.Mesh(sharedRingGeo, ringMat);
    ringMesh.position.y = 0.045;
    ringMesh.scale.set(radius, 1, radius);
    root.add(ringMesh);

    // Radial glowing cracks on ground (mid/high)
    let crackMat = null;
    let crackMesh = null;
    if (quality !== 'low') {
      crackMat = sharedCrackMat.clone();
      crackMat.uniforms.uColor.value.copy(primary);
      crackMat.uniforms.uCoreColor.value.copy(glow);
      crackMesh = new THREE.Mesh(sharedCrackGeo, crackMat);
      crackMesh.position.y = 0.04;
      crackMesh.scale.set(radius * 0.96, 1, radius * 0.96);
      root.add(crackMesh);
    }

    // Translucent column body (low opacity so characters behind remain visible)
    const pillarMat = sharedPillarMat.clone();
    pillarMat.uniforms.uColor.value.copy(primary);
    pillarMat.uniforms.uCoreColor.value.copy(glow);
    const pillarMesh = new THREE.Mesh(sharedPillarGeo, pillarMat);
    pillarMesh.scale.set(radius, colHeight, radius);
    pillarMesh.visible = false;
    root.add(pillarMesh);

    // Brightest hotspot on the ground during burst
    const baseGlowMat = sharedBaseGlowMat.clone();
    baseGlowMat.uniforms.uColor.value.copy(primary);
    const baseGlowMesh = new THREE.Mesh(sharedBaseGlowGeo, baseGlowMat);
    baseGlowMesh.position.y = 0.055;
    baseGlowMesh.scale.set(radius * 1.15, 1, radius * 1.15);
    baseGlowMesh.visible = false;
    root.add(baseGlowMesh);

    // Lightning bolts (1 on low, 2 on mid, 3 on high), camera-facing yaw 45 deg
    const boltCount = BOLT_COUNTS[quality] || 2;
    const bolts = [];
    const boltMats = [];
    for (let i = 0; i < boltCount; i++) {
      const bMat = sharedBoltMat.clone();
      bMat.uniforms.uColor.value.copy(primary);
      bMat.uniforms.uCoreColor.value.copy(glow);
      bMat.uniforms.uSeed.value = 1 + i * 7.3;
      bMat.uniforms.uJag.value = i === 0 ? 0.28 : 0.42;
      const bMesh = new THREE.Mesh(sharedBoltGeo, bMat);
      const offsetA = (i / boltCount) * Math.PI * 2;
      const offsetR = i === 0 ? 0 : radius * 0.28;
      bMesh.position.set(Math.cos(offsetA) * offsetR, 0.04, Math.sin(offsetA) * offsetR);
      bMesh.rotation.y = Math.PI * 0.25;
      bMesh.scale.set(i === 0 ? 1.15 : 0.85, colHeight, 1);
      bMesh.visible = false;
      root.add(bMesh);
      bolts.push(bMesh);
      boltMats.push(bMat);
    }

    // Electric sparks (ground crackle in last 300 ms of charge -> horizontal spray in burst -> residual in fade)
    const pCount = BUDGET[quality] || 60;
    const pMat = sharedParticleMat.clone();
    const pMesh = new THREE.InstancedMesh(sharedPlaneGeo, pMat, pCount);
    pMesh.frustumCulled = false;

    const pData = [];
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      pData.push({
        angle: a,
        x: 0,
        y: 0.08,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.08 + Math.random() * 0.1,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.25,
        delay: Math.random() * 0.25
      });
      _tmpColor.copy(primary).lerp(glow, 0.45 + Math.random() * 0.55);
      pMesh.setColorAt(i, _tmpColor);
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      pMesh.setMatrixAt(i, _dummy.matrix);
    }
    pMesh.instanceColor.needsUpdate = true;
    pMesh.instanceMatrix.needsUpdate = true;
    root.add(pMesh);

    let elapsed = 0;
    let burstElapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    function initBurstSparks() {
      const burstSec = burstMs / 1000;
      const fadeSec = fadeMs / 1000;
      for (let i = 0; i < pCount; i++) {
        const d = pData[i];
        const a = Math.random() * Math.PI * 2;
        const speed = (2.2 + Math.random() * 4.0) * radius;
        d.x = Math.cos(a) * radius * 0.15;
        d.y = 0.08 + Math.random() * 0.22;
        d.z = Math.sin(a) * radius * 0.15;
        d.vx = Math.cos(a) * speed;
        d.vy = 0.4 + Math.random() * 1.4;
        d.vz = Math.sin(a) * speed;
        d.life = 0;
        d.maxLife = Math.min(burstSec + fadeSec * 0.85, (0.35 + Math.random() * 0.55) * (burstSec + fadeSec * 0.5));
        d.delay = Math.random() * burstSec * 0.45;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          burstElapsed = 0;
          pillarMesh.visible = true;
          baseGlowMesh.visible = true;
          for (let i = 0; i < bolts.length; i++) {
            bolts[i].visible = true;
          }
          initBurstSparks();
          dauDat.setProgress(1.0);
          dauDat.setHeat(0.75);
          return { shake: 0.1 };
        }
        if (phase === 'fade') {
          fadeElapsed = 0;
        }
      },

      update(dt, phase, tMs) {
        if (disposed) return;
        elapsed += dt;
        const burstSec = burstMs / 1000;
        const fadeSec = fadeMs / 1000;

        if (phase === 'charge') {
          const p = Math.min(1, Math.max(0, tMs / chargeMs));
          dauDat.setProgress(p);
          dauDat.setOpacity(0.25 + p * 0.7);
          dauDat.setHeat(p * 0.35);
          dauDat.update(dt);

          ringMat.opacity = 0.35 + p * 0.6;

          if (crackMat) {
            crackMat.uniforms.uProgress.value = p;
            crackMat.uniforms.uOpacity.value = 0.3 + p * 0.7;
            crackMat.uniforms.uTime.value = elapsed;
          }

          // Last 300 ms: small crackling sparks on the ground
          const crackleMs = Math.min(300, chargeMs * 0.4);
          const remainMs = Math.max(0, chargeMs - tMs);
          if (remainMs < crackleMs) {
            const cp = 1.0 - remainMs / crackleMs;
            const stepSeed = Math.floor(elapsed * 18);
            pMat.uniforms.uOpacity.value = 0.9;
            const activeCount = Math.min(pCount, Math.max(4, Math.floor(pCount * 0.35 * cp)));
            for (let i = 0; i < pCount; i++) {
              if (i < activeCount) {
                const a = ((i * 2.399 + stepSeed * 1.7) % 6.283);
                const r = radius * (0.2 + ((i * 0.37 + stepSeed * 0.23) % 0.75));
                const s = pData[i].size * 1.1;
                _dummy.position.set(Math.cos(a) * r, 0.08 + ((i + stepSeed) % 3) * 0.05, Math.sin(a) * r);
                faceFixedCamera(_dummy, a);
                _dummy.scale.set(s * 0.65, s * 2.0, 1);
              } else {
                _dummy.position.set(0, -100, 0);
                _dummy.scale.set(0.001, 0.001, 0.001);
              }
              _dummy.updateMatrix();
              pMesh.setMatrixAt(i, _dummy.matrix);
            }
            pMesh.instanceMatrix.needsUpdate = true;
          }
          return;
        }

        if (phase === 'burst') {
          burstElapsed += dt;
          const p = Math.min(1, burstElapsed / burstSec);

          // Change lightning shape ~15 times per second
          const boltStep = Math.floor(burstElapsed * 15);
          const flicker = 0.85 + 0.15 * Math.sin(burstElapsed * 55);

          for (let i = 0; i < boltMats.length; i++) {
            boltMats[i].uniforms.uSeed.value = boltStep + 1 + i * 11.7;
            boltMats[i].uniforms.uOpacity.value = (1.0 - p * 0.2) * flicker;
          }

          // Very translucent column body so character behind is clearly visible
          pillarMat.uniforms.uTime.value = elapsed * 2.5;
          pillarMat.uniforms.uOpacity.value = (quality === 'low' ? 0.2 : 0.25) * (1.0 - p * 0.2);

          // Brightest area on the ground
          baseGlowMat.uniforms.uOpacity.value = 0.95 * flicker * (1.0 - p * 0.15);

          ringMat.opacity = 0.95 * (1.0 - p * 0.2);
          if (crackMat) {
            crackMat.uniforms.uOpacity.value = 0.9 * (1.0 - p * 0.25);
            crackMat.uniforms.uTime.value = elapsed;
          }
          dauDat.setOpacity(0.95);
          dauDat.update(dt);

          // Horizontal electric sparks low near the ground
          pMat.uniforms.uOpacity.value = 1.0;
          const drag = Math.exp(-3.5 * dt);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            if (burstElapsed < d.delay) {
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
            } else {
              d.life += dt;
              const lp = Math.min(1, d.life / d.maxLife);
              if (lp >= 1) {
                _dummy.position.set(0, -100, 0);
                _dummy.scale.set(0.001, 0.001, 0.001);
              } else {
                d.vx *= drag;
                d.vy = d.vy * drag - 4.5 * dt;
                d.vz *= drag;
                d.x += d.vx * dt;
                d.y = Math.max(0.05, d.y + d.vy * dt);
                d.z += d.vz * dt;
                const s = d.size * (1.0 - lp * 0.65);
                _dummy.position.set(d.x, d.y, d.z);
                faceFixedCamera(_dummy, Math.atan2(d.vy, d.vx));
                _dummy.scale.set(s * 0.7, s * 2.1, 1);
              }
            }
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;
          return;
        }

        if (phase === 'fade') {
          fadeElapsed += dt;
          const p = Math.min(1, fadeElapsed / fadeSec);
          const inv = Math.max(0, 1.0 - p);

          // Column and bolts shut off smoothly
          const boltAlpha = Math.max(0, 1.0 - p * 2.2);
          for (let i = 0; i < boltMats.length; i++) {
            boltMats[i].uniforms.uOpacity.value = boltAlpha * 0.7;
            bolts[i].visible = boltAlpha > 0.01;
          }
          pillarMat.uniforms.uOpacity.value = 0.22 * inv * inv;
          if (inv < 0.02) pillarMesh.visible = false;

          baseGlowMat.uniforms.uOpacity.value = 0.8 * inv * inv;
          ringMat.opacity = 0.75 * inv;
          if (crackMat) {
            crackMat.uniforms.uOpacity.value = 0.65 * inv;
          }
          dauDat.setOpacity(0.85 * inv);
          dauDat.setHeat(0.3 * inv);
          dauDat.update(dt);

          // Residual crackling sparks die out cleanly
          pMat.uniforms.uOpacity.value = inv;
          const drag = Math.exp(-4.0 * dt);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            d.life += dt;
            const lp = Math.min(1, d.life / d.maxLife);
            if (lp >= 1 || inv <= 0.01) {
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
            } else {
              d.vx *= drag;
              d.vy = d.vy * drag - 4.5 * dt;
              d.vz *= drag;
              d.x += d.vx * dt;
              d.y = Math.max(0.05, d.y + d.vy * dt);
              d.z += d.vz * dt;
              const s = d.size * (1.0 - lp * 0.7) * inv;
              _dummy.position.set(d.x, d.y, d.z);
              faceFixedCamera(_dummy, Math.atan2(d.vy, d.vx));
              _dummy.scale.set(s * 0.7, s * 1.8, 1);
            }
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;

          if (p >= 1) {
            done = true;
          }
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(root);
        ringMat.dispose();
        if (crackMat) crackMat.dispose();
        pillarMat.dispose();
        baseGlowMat.dispose();
        for (let i = 0; i < boltMats.length; i++) {
          boltMats[i].dispose();
        }
        pMat.dispose();
        pMesh.dispose();
        dauDat.dispose();
      }
    };
  }
};
