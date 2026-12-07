// src/vfx/effects/cong_qua_map.js
import * as THREE from 'three';
import { createDauDat } from './_khoi/dau_dat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  PILLAR_VERT,
  PILLAR_FRAG,
  RIBBON_VERT,
  RIBBON_FRAG,
  SOFT_PARTICLE_VERT,
  SOFT_PARTICLE_FRAG
} from '../shaders/vfx_session9_shaders.js';

const BUDGET = { low: 30, mid: 80, high: 200 };

let sharedPillarGeo = null;
let sharedRibbonGeo = null;
let sharedPlaneGeo = null;

let sharedPillarMat = null;
let sharedRibbonMat = null;
let sharedParticleMat = null;

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function createHelixRibbonGeometry(turns, height, radiusBottom, radiusTop, width, segments) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * turns * Math.PI * 2;
    const r = radiusBottom + (radiusTop - radiusBottom) * t;
    const y = t * height;
    const cx = Math.cos(angle) * r;
    const cz = Math.sin(angle) * r;

    positions.push(cx, y - width * 0.5, cz);
    uvs.push(t, 0);

    positions.push(cx, y + width * 0.5, cz);
    uvs.push(t, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function ensureShared() {
  if (sharedPillarGeo) return;

  // Slightly flared open cylinder, unit radius & unit height (scaled per instance)
  sharedPillarGeo = new THREE.CylinderGeometry(0.88, 0.68, 1, 24, 1, true);
  sharedPillarGeo.translate(0, 0.5, 0);

  sharedRibbonGeo = createHelixRibbonGeometry(1.6, 1.0, 0.78, 0.98, 0.11, 48);
  sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);

  sharedPillarMat = new THREE.ShaderMaterial({
    vertexShader: PILLAR_VERT,
    fragmentShader: PILLAR_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSwirl: { value: 1.0 },
      uBottomBright: { value: 1.0 },
      uFlash: { value: 0 },
      uColor: { value: new THREE.Color(0xffd875) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedRibbonMat = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERT,
    fragmentShader: RIBBON_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFlash: { value: 0 },
      uColor: { value: new THREE.Color(0xffe28a) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedParticleMat = new THREE.ShaderMaterial({
    vertexShader: SOFT_PARTICLE_VERT,
    fragmentShader: SOFT_PARTICLE_FRAG,
    uniforms: {
      uOpacity: { value: 1 },
      uShape: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

export default {
  id: 'cong_qua_map',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const quality = ctx.quality || 'mid';
    const radius = ctx.radius > 0 ? ctx.radius : 1.5;
    const pillarHeight = 4.0;
    const timing = ctx.timing || { charge: 800, burst: 0, fade: 400 };
    const chargeMs = Math.max(100, timing.charge || 800);
    const fadeMs = Math.max(100, timing.fade || 400);

    const pal = ctx.palette || {};
    const primary = pal.primary ? pal.primary.clone() : new THREE.Color(0xffd466);
    const secondary = pal.secondary ? pal.secondary.clone() : new THREE.Color(0xfff0b3);
    const glow = pal.glow ? pal.glow.clone() : new THREE.Color(0xffffff);

    const origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();

    const root = new THREE.Group();
    root.position.copy(origin);
    ctx.scene.add(root);

    // Ground Dong Son pattern
    const dauDat = createDauDat(ctx.scene, {
      origin: origin,
      radius: radius,
      color: primary,
      coreColor: glow,
      opacity: 0,
      additive: true,
      darkUnder: 0.5,
      rotSpeed: 0.3,
      yOffset: 0.03
    });

    // Translucent swirling pillar
    const pillarMat = sharedPillarMat.clone();
    pillarMat.uniforms.uColor.value.copy(primary);
    pillarMat.uniforms.uCoreColor.value.copy(glow);
    const pillarMesh = new THREE.Mesh(sharedPillarGeo, pillarMat);
    pillarMesh.scale.set(radius, 0.01, radius);
    root.add(pillarMesh);

    // 2 spiraling ribbons around pillar (1 on low)
    const ribbonMat = sharedRibbonMat.clone();
    ribbonMat.uniforms.uColor.value.copy(secondary);
    ribbonMat.uniforms.uCoreColor.value.copy(glow);

    const ribbon1 = new THREE.Mesh(sharedRibbonGeo, ribbonMat);
    ribbon1.scale.set(radius, pillarHeight, radius);
    root.add(ribbon1);

    const ribbon2 = quality === 'low' ? null : new THREE.Mesh(sharedRibbonGeo, ribbonMat);
    if (ribbon2) {
      ribbon2.scale.set(radius, pillarHeight, radius);
      ribbon2.rotation.y = Math.PI;
      root.add(ribbon2);
    }

    // Spiral particles
    const pCount = BUDGET[quality] || 80;
    const pMat = sharedParticleMat.clone();
    const pMesh = new THREE.InstancedMesh(sharedPlaneGeo, pMat, pCount);
    pMesh.frustumCulled = false;

    const pData = [];
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      pData.push({
        baseAngle: a,
        phase: Math.random(),
        speed: 0.24 + Math.random() * 0.26,
        radiusFactor: 0.55 + Math.random() * 0.45,
        size: 0.1 + Math.random() * 0.12,
        chargeDist: radius * (1.4 + Math.random() * 1.4),
        fadeY: 0,
        fadeR: 0,
        fadeA: a
      });
      _tmpColor.copy(primary).lerp(glow, 0.35 + Math.random() * 0.55);
      pMesh.setColorAt(i, _tmpColor);
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      pMesh.setMatrixAt(i, _dummy.matrix);
    }
    pMesh.instanceColor.needsUpdate = true;
    pMesh.instanceMatrix.needsUpdate = true;
    root.add(pMesh);

    // Internal accumulated clock for sustained loop
    let loopClock = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    function snapshotFadeParticles() {
      for (let i = 0; i < pCount; i++) {
        const d = pData[i];
        const t = (d.phase + loopClock * d.speed) % 1.0;
        d.fadeY = t * pillarHeight;
        d.fadeR = radius * d.radiusFactor * (0.72 + t * 0.24);
        d.fadeA = d.baseAngle + loopClock * 1.15 + t * 3.8;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          dauDat.setProgress(1.0);
        }
        if (phase === 'fade') {
          fadeElapsed = 0;
          snapshotFadeParticles();
        }
      },

      update(dt, phase, tMs) {
        if (disposed) return;
        loopClock += dt;
        // Keep angle/time bounded smoothly over long sessions
        if (loopClock > 10000) {
          loopClock -= 10000;
        }

        const fadeSec = fadeMs / 1000;

        if (phase === 'charge') {
          const p = Math.min(1, Math.max(0, tMs / chargeMs));
          const ease = 1.0 - (1.0 - p) * (1.0 - p);

          dauDat.setProgress(ease);
          dauDat.setOpacity(Math.min(0.9, p * 1.15));
          dauDat.update(dt);

          // Pillar rises smoothly in second half of charge
          const pRise = Math.max(0, (p - 0.25) / 0.75);
          pillarMesh.scale.set(radius, Math.max(0.01, pillarHeight * pRise), radius);
          pillarMat.uniforms.uTime.value = loopClock;
          pillarMat.uniforms.uOpacity.value = pRise * 0.52;
          pillarMat.uniforms.uFlash.value = 0;

          ribbonMat.uniforms.uTime.value = loopClock;
          ribbonMat.uniforms.uOpacity.value = pRise * 0.72;
          ribbon1.rotation.y = loopClock * 0.9;
          if (ribbon2) ribbon2.rotation.y = loopClock * 0.9 + Math.PI;

          // Particles converge inward
          pMat.uniforms.uOpacity.value = Math.min(1, p * 1.6);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            const dist = d.chargeDist * (1.0 - ease * 0.55);
            const ang = d.baseAngle + loopClock * 1.5;
            const y = 0.15 + ease * d.phase * 1.2;
            const s = d.size * (0.4 + 0.6 * p);
            _dummy.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
            faceFixedCamera(_dummy, 0);
            _dummy.scale.set(s, s, 1);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;
          return;
        }

        if (phase === 'burst') {
          dauDat.setProgress(1.0);
          dauDat.setOpacity(0.92);
          dauDat.update(dt);

          const breathe = 0.96 + 0.04 * Math.sin(loopClock * 2.4);
          pillarMesh.scale.set(radius * breathe, pillarHeight, radius * breathe);
          pillarMat.uniforms.uTime.value = loopClock;
          pillarMat.uniforms.uOpacity.value = 0.52;
          pillarMat.uniforms.uFlash.value = 0;

          ribbonMat.uniforms.uTime.value = loopClock;
          ribbonMat.uniforms.uOpacity.value = 0.75;
          ribbon1.scale.set(radius, pillarHeight, radius);
          ribbon1.rotation.y = loopClock * 0.9;
          if (ribbon2) {
            ribbon2.scale.set(radius, pillarHeight, radius);
            ribbon2.rotation.y = loopClock * 0.9 + Math.PI;
          }

          // Continuous helical rising particles
          pMat.uniforms.uOpacity.value = 0.95;
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            const t = (d.phase + loopClock * d.speed) % 1.0;
            const r = radius * d.radiusFactor * (0.72 + t * 0.24);
            const ang = d.baseAngle + loopClock * 1.15 + t * 3.8;
            const y = t * pillarHeight;
            const fadeEdge = Math.min(1, t * 5.0) * Math.min(1, (1.0 - t) * 3.5);
            const s = d.size * (0.5 + 0.5 * fadeEdge);
            _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            faceFixedCamera(_dummy, 0);
            _dummy.scale.set(s, s, 1);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;
          return;
        }

        if (phase === 'fade') {
          fadeElapsed += dt;
          const p = Math.min(1, fadeElapsed / fadeSec);
          const easeIn = p * p;

          // Flare bright then suck up into sky and vanish
          const flare = Math.sin(Math.min(1, p * 2.0) * Math.PI);
          const narrow = Math.max(0.05, 1.0 - easeIn * 0.9);
          pillarMesh.scale.set(radius * narrow, pillarHeight * (1.0 + easeIn * 1.2), radius * narrow);
          pillarMesh.position.y = easeIn * 2.5;
          pillarMat.uniforms.uTime.value = loopClock;
          pillarMat.uniforms.uFlash.value = flare * 0.85;
          pillarMat.uniforms.uOpacity.value = Math.max(0, (0.55 + flare * 0.4) * (1.0 - p));

          ribbonMat.uniforms.uTime.value = loopClock;
          ribbonMat.uniforms.uFlash.value = flare * 0.85;
          ribbonMat.uniforms.uOpacity.value = Math.max(0, 0.8 * (1.0 - p));
          ribbon1.scale.set(radius * narrow, pillarHeight * (1.0 + easeIn * 0.8), radius * narrow);
          ribbon1.position.y = easeIn * 2.5;
          ribbon1.rotation.y = loopClock * 2.6;
          if (ribbon2) {
            ribbon2.scale.set(radius * narrow, pillarHeight * (1.0 + easeIn * 0.8), radius * narrow);
            ribbon2.position.y = easeIn * 2.5;
            ribbon2.rotation.y = loopClock * 2.6 + Math.PI;
          }

          // Particles shoot upward and fade out cleanly
          pMat.uniforms.uOpacity.value = Math.max(0, 1.0 - p);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            const r = d.fadeR * narrow;
            const y = d.fadeY + easeIn * 5.5;
            const ang = d.fadeA + p * 3.0;
            const s = d.size * (1.0 - p * 0.5);
            _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            faceFixedCamera(_dummy, 0);
            _dummy.scale.set(s, s * (1.0 + p * 1.5), 1);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;

          dauDat.setOpacity(Math.max(0, 0.92 * (1.0 - p)));
          dauDat.setHeat(flare * 0.6);
          dauDat.update(dt);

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
        pillarMat.dispose();
        ribbonMat.dispose();
        pMat.dispose();
        pMesh.dispose();
        dauDat.dispose();
      }
    };
  }
};
