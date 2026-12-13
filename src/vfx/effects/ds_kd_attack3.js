// src/vfx/effects/ds_kd_attack3.js
// Kiếm đồng nhịp 3 (Đấu sĩ): xoay người quét 300° kiếm khí đồng Đông Sơn kép đan chéo + ấn mặt trời dưới chân + chùm tia đồng dày.

import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { createToeHat } from './_khoi/toe_hat.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 22, mid: 52, high: 105 };
const EMBER_COUNTS = { low: 10, mid: 26, high: 55 };

let sharedSunGeo = null;
let sharedSunMat = null;

const SUN_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SUN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uProgress * 1.2;',
  '  float outer = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.93, 0.99, r));',
  '  float teeth = step(0.05, sin(a * 24.0)) * smoothstep(0.72, 0.76, r) * (1.0 - smoothstep(0.80, 0.83, r));',
  '  float sunStar = pow(abs(cos(a * 7.0)), 8.0) * smoothstep(0.16, 0.28, r) * (1.0 - smoothstep(0.55, 0.68, r));',
  '  float mask = clamp(outer * 0.9 + teeth * 0.6 + sunStar * 0.75, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(outer + sunStar, 0.0, 1.0));',
  '  col = mix(col, uGlow, outer * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getSunResources() {
  if (!sharedSunGeo) {
    sharedSunGeo = new THREE.PlaneGeometry(2, 2);
    sharedSunGeo.rotateX(-Math.PI / 2);
    sharedSunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uSecondary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uOpacity: { value: 0 },
        uProgress: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }
}

export default {
  id: 'ds_kd_attack3',
  budget: { low: 55, mid: 130, high: 280 },

  create(ctx) {
    getSunResources();
    const scene = ctx.scene;
    const palette = ctx.palette;
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 2.8;
    const baseAngle = Math.max(260, ctx.angle || 300);
    const arcRad = Math.min(335, baseAngle + 15) * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);

    const ox = ctx.origin.x;
    const oy = ctx.origin.y;
    const oz = ctx.origin.z;

    const mainSlash = createChemRongMesh(scene, {
      angleRad: arcRad,
      radius: range,
      width: Math.max(1.4, range * 0.58),
      swing,
      taper: 0.52,
      palette,
      edgeBoost: 1.38,
      streakFreq: 11.0,
      additive: false,
      renderOrder: 14
    });
    mainSlash.mesh.position.set(ox, oy + 1.02, oz);
    mainSlash.mesh.rotation.set(0, yaw, -0.14 * swing);

    const echoSlash = createChemRongMesh(scene, {
      angleRad: arcRad * 0.92,
      radius: range * 1.05,
      width: Math.max(0.9, range * 0.36),
      swing,
      taper: 0.72,
      palette,
      edgeBoost: 1.15,
      streakFreq: 15.0,
      additive: true,
      renderOrder: 15
    });
    echoSlash.mesh.position.set(ox, oy + 0.96, oz);
    echoSlash.mesh.rotation.set(0, yaw, 0.08 * swing);

    const sunMat = sharedSunMat.clone();
    sunMat.uniforms.uPrimary.value.copy(palette.primary);
    sunMat.uniforms.uSecondary.value.copy(palette.secondary);
    sunMat.uniforms.uGlow.value.copy(palette.glow);
    const sunMesh = new THREE.Mesh(sharedSunGeo, sunMat);
    sunMesh.position.set(ox, oy + 0.045, oz);
    sunMesh.scale.setScalar(range * 0.45);
    sunMesh.renderOrder = 7;
    scene.add(sunMesh);

    const tCharge = Math.max(0.01, (ctx.timing.charge || 75) * 0.001);
    const tBurst = Math.max(0.01, (ctx.timing.burst || 220) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 260) * 0.001);

    let sparks = null;
    let embers = null;
    let phaseTime = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        phaseTime = 0;
        if (phase === 'burst') {
          mainSlash.mesh.visible = true;
          echoSlash.mesh.visible = true;
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ox, oy + 0.95, oz),
            direction: new THREE.Vector3(ctx.direction.x, 0.15, ctx.direction.z).normalize(),
            count: SPARK_COUNTS[quality] || SPARK_COUNTS.mid,
            spreadAngle: 320,
            verticalSpread: 28,
            speedMin: range * 1.7,
            speedMax: range * 3.4,
            gravity: 7.0,
            drag: 2.6,
            sizeMin: 0.06,
            sizeMax: 0.14,
            stretch: 3.3,
            lifeMin: (tBurst + tFade) * 0.55,
            lifeMax: (tBurst + tFade) * 0.98,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: range * 0.45
          });
          return { shake: 0.18 };
        } else if (phase === 'fade') {
          embers = createToeHat(scene, {
            origin: new THREE.Vector3(ox, oy + 0.85, oz),
            direction: new THREE.Vector3(0, 1, 0),
            count: EMBER_COUNTS[quality] || EMBER_COUNTS.mid,
            spreadAngle: 180,
            verticalSpread: 45,
            speedMin: 0.8,
            speedMax: 2.5,
            gravity: -0.8,
            drag: 2.2,
            sizeMin: 0.05,
            sizeMax: 0.1,
            stretch: 1.3,
            lifeMin: tFade * 0.55,
            lifeMax: tFade * 1.05,
            coreColor: palette.primary,
            color: palette.secondary,
            spawnRadius: range * 0.65
          });
        }
        return null;
      },

      update(dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          const p = Math.min(1, phaseTime / tCharge);
          sunMesh.scale.setScalar(range * (0.42 + p * 0.38));
          sunMat.uniforms.uProgress.value = p * 0.4;
          sunMat.uniforms.uOpacity.value = p * 0.72;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const ease = 1.0 - Math.pow(1.0 - p, 2.5);
          for (const [sl, op, lag] of [[mainSlash, 1.0, 0], [echoSlash, 0.68, 0.08]]) {
            const sp = Math.max(0, Math.min(1, (p - lag) / (1 - lag)));
            const se = 1.0 - Math.pow(1.0 - sp, 2.4);
            sl.uniforms.uTime.value = totalTime;
            sl.uniforms.uHead.value = se * 1.15;
            sl.uniforms.uTail.value = Math.max(0, (sp - 0.6) * 0.35);
            sl.uniforms.uErode.value = 0;
            sl.uniforms.uOpacity.value = op * Math.min(1, sp * 4.5);
          }
          sunMesh.scale.setScalar(range * (0.8 + ease * 0.25));
          sunMat.uniforms.uProgress.value = 0.4 + p * 0.8;
          sunMat.uniforms.uOpacity.value = 0.82 * (1.0 - p * 0.2);
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseTime / tFade);
          const dis = Math.max(0, (p - 0.22) / 0.78);
          for (const [sl, op] of [[mainSlash, 1.0], [echoSlash, 0.68]]) {
            sl.uniforms.uTime.value = totalTime;
            sl.uniforms.uHead.value = 1.16;
            sl.uniforms.uTail.value = 0.14 + dis * 1.04;
            sl.uniforms.uErode.value = dis * 1.08;
            sl.uniforms.uOpacity.value = op * Math.max(0, 1.0 - dis);
          }
          sunMat.uniforms.uProgress.value = 1.2 + p * 0.4;
          sunMat.uniforms.uOpacity.value = 0.65 * (1.0 - p) * (1.0 - p);
          if (p >= 1 && (!sparks || sparks.isFinished()) && (!embers || embers.isFinished())) done = true;
        }

        if (sparks) sparks.update(dt);
        if (embers) embers.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        mainSlash.dispose();
        echoSlash.dispose();
        scene.remove(sunMesh);
        sunMat.dispose();
        if (sparks) sparks.dispose();
        if (embers) embers.dispose();
      }
    };
  }
};
