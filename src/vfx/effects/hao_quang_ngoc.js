// src/vfx/effects/hao_quang_ngoc.js
import * as THREE from 'three';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import { createHaoQuangNgocMaterial } from '../shaders/hao_quang_ngoc_shader.js';

const TWO_PI = Math.PI * 2;
const BREATH_PERIOD = 2.5;
const SWIRL_PERIOD = 8.0;
const PULSE_DURATION = 0.25;
const BASE_ALPHA = 0.74;
const BASE_INTENSITY = 0.95;

const CAMERA_DIR = new THREE.Vector3(
  Math.sin(CAMERA_YAW) * Math.cos(CAMERA_PITCH),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_YAW) * Math.cos(CAMERA_PITCH)
).normalize();

const SHARED_GEO = new THREE.PlaneGeometry(1, 1);
const BASE_MAT = createHaoQuangNgocMaterial();

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

export default {
  id: 'hao_quang_ngoc',
  budget: { low: 0, mid: 0, high: 0 },

  create(ctx) {
    const scene = ctx.scene;
    const timing = ctx.timing || {};
    const chargeSec = Math.max(0.05, (timing.charge || 250) * 0.001);
    const fadeSec = Math.max(0.05, (timing.fade || 250) * 0.001);

    const mat = BASE_MAT.clone();
    mat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    mat.uniforms.uGlow.value.copy(ctx.palette.glow);
    if (ctx.palette.dark) mat.uniforms.uDark.value.copy(ctx.palette.dark);
    const elemMap = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
    mat.uniforms.uElement.value = elemMap[ctx.element] !== undefined ? elemMap[ctx.element] : 0;

    const mesh = new THREE.Mesh(SHARED_GEO, mat);
    mesh.frustumCulled = false;
    faceFixedCamera(mesh, 0);

    const r = ctx.radius || 0.045;
    mesh.position.copy(ctx.origin).addScaledVector(CAMERA_DIR, r * 2.0);
    mesh.scale.setScalar(0.001);
    scene.add(mesh);

    let currentPhase = 'charge';
    let hasEnteredBurst = false;
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let fadeStartAlpha = BASE_ALPHA;
    let fadeStartScale = 1.0;
    let pulseTimer = 0;
    let breathAngle = 0;
    let swirlAngle = 0;
    let disposed = false;

    function syncTransform(scaleMult) {
      const radius = ctx.radius || 0.045;
      mesh.position.copy(ctx.origin).addScaledVector(CAMERA_DIR, radius * 2.0);
      const size = radius * 6.0 * scaleMult;
      mesh.scale.set(size, size, 1);
    }

    return {
      onPhase(phase) {
        if (disposed) return;

        if (phase === 'charge') {
          currentPhase = 'charge';
          chargeElapsed = 0;
          hasEnteredBurst = false;
          pulseTimer = 0;
          return;
        }

        if (phase === 'burst') {
          if (currentPhase === 'burst' && hasEnteredBurst) {
            pulseTimer = PULSE_DURATION;
          } else {
            currentPhase = 'burst';
            hasEnteredBurst = true;
          }
          return;
        }

        if (phase === 'fade') {
          if (currentPhase !== 'fade') {
            currentPhase = 'fade';
            fadeElapsed = 0;
            fadeStartAlpha = mat.uniforms.uAlpha.value;
            const radius = ctx.radius || 0.045;
            fadeStartScale = mesh.scale.x / Math.max(0.001, radius * 6.0);
          }
        }
      },

      update(dt, phase) {
        if (disposed) return;
        const step = dt > 0 ? Math.min(dt, 0.1) : 0;

        breathAngle = (breathAngle + (step / BREATH_PERIOD) * TWO_PI) % TWO_PI;
        swirlAngle = (swirlAngle + (step / SWIRL_PERIOD) * TWO_PI) % TWO_PI;
        const breath = 1.0 + 0.15 * Math.sin(breathAngle);

        if (pulseTimer > 0) {
          pulseTimer = Math.max(0, pulseTimer - step);
        }
        const pulseNorm = pulseTimer / PULSE_DURATION;
        const pulseEase = pulseNorm * pulseNorm;

        let alpha = BASE_ALPHA;
        let scaleMult = 1.0;
        let intensity = BASE_INTENSITY;

        const activePhase = currentPhase || phase;

        if (activePhase === 'charge') {
          chargeElapsed += step;
          const t = clamp01(chargeElapsed / chargeSec);
          const easeOut = 1.0 - (1.0 - t) * (1.0 - t);
          alpha = BASE_ALPHA * easeOut;
          scaleMult = 0.25 + 0.75 * easeOut;
        } else if (activePhase === 'burst') {
          alpha = BASE_ALPHA;
          scaleMult = 1.0 + 0.25 * pulseEase;
          intensity = BASE_INTENSITY * (1.0 + 0.60 * pulseEase);
        } else if (activePhase === 'fade') {
          fadeElapsed += step;
          const t = clamp01(fadeElapsed / fadeSec);
          const remain = (1.0 - t) * (1.0 - t);
          alpha = fadeStartAlpha * remain;
          scaleMult = fadeStartScale * (0.2 + 0.8 * remain);
        }

        mat.uniforms.uAlpha.value = alpha;
        mat.uniforms.uIntensity.value = intensity;
        mat.uniforms.uBreath.value = breath;
        mat.uniforms.uSwirl.value = swirlAngle;

        syncTransform(scaleMult);
      },

      isDone() {
        if (disposed) return true;
        return currentPhase === 'fade' && fadeElapsed >= fadeSec;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
      }
    };
  }
};
