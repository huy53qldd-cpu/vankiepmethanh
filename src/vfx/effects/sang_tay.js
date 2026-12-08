// src/vfx/effects/sang_tay.js
import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import { createSangTayMaterial } from '../shaders/linh_khi_shader.js';

const BUDGET = { low: 0, mid: 0, high: 0 };

const CAM_DIR = new THREE.Vector3(
  Math.cos(CAMERA_PITCH) * Math.sin(CAMERA_YAW),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_PITCH) * Math.cos(CAMERA_YAW)
).normalize();

let _planeGeo = null;
let _baseMat = null;

function ensureShared() {
  if (_planeGeo) return;
  _planeGeo = new THREE.PlaneGeometry(2, 2);
  _baseMat = createSangTayMaterial();
}

const _tmpUp = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
const _tmpFwd = new THREE.Vector3();
const _tmpBasis = new THREE.Matrix4();
const _tmpPrimary = new THREE.Color();

export default {
  id: 'sang_tay',
  budget: BUDGET,

  create(ctx) {
    ensureShared();

    const radius = ctx.radius > 0 ? ctx.radius : 0.17;
    const timing = ctx.timing || { charge: 60, burst: 400, fade: 40 };
    const chargeDur = Math.max(timing.charge || 60, 1);
    const fadeDur = Math.max(timing.fade || 40, 1);

    // Chinh mau primary neu qua sang de khong chay trang duoi bloom
    const pCol = ctx.palette.primary;
    const sCol = ctx.palette.secondary;
    const linearLum = 0.2126 * pCol.r + 0.7152 * pCol.g + 0.0722 * pCol.b;
    _tmpPrimary.copy(pCol);
    if (linearLum > 0.6) {
      const pull = Math.min((linearLum - 0.6) / 0.22, 0.82);
      _tmpPrimary.lerp(sCol, pull);
    }

    const mat = _baseMat.clone();
    mat.uniforms.uPrimary.value.copy(_tmpPrimary);
    mat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    mat.uniforms.uGlow.value.copy(ctx.palette.glow);

    // 1 draw call: mat phang thuon theo huong ban tay, quay ve camera
    const mesh = new THREE.Mesh(_planeGeo, mat);
    mesh.frustumCulled = false;
    ctx.scene.add(mesh);

    let curPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let timeSec = 0;
    let disposed = false;

    function orientToHand() {
      if (ctx.direction && ctx.direction.lengthSq() > 0.0001) {
        _tmpUp.copy(ctx.direction).normalize();
      } else {
        _tmpUp.set(0, 1, 0);
      }

      _tmpRight.crossVectors(_tmpUp, CAM_DIR);
      if (_tmpRight.lengthSq() < 0.0001) {
        _tmpRight.set(1, 0, 0);
      } else {
        _tmpRight.normalize();
      }
      _tmpFwd.crossVectors(_tmpRight, _tmpUp).normalize();
      _tmpBasis.makeBasis(_tmpRight, _tmpUp, _tmpFwd);
      mesh.quaternion.setFromRotationMatrix(_tmpBasis);
    }

    return {
      onPhase(phase) {
        if (disposed) return;
        if (phase === 'charge') {
          curPhase = 'charge';
          chargeElapsed = 0;
        } else if (phase === 'burst') {
          if (curPhase === 'burst' || curPhase === 'fade') return;
          curPhase = 'burst';
        } else if (phase === 'fade') {
          if (curPhase === 'fade') return;
          curPhase = 'fade';
          fadeElapsed = 0;
        }
      },

      update(dt, phase) {
        if (disposed) return;
        const safeDt = Math.min(Math.max(dt, 0), 0.1);
        timeSec += safeDt;

        const activePhase = curPhase || phase;
        mat.uniforms.uTime.value = timeSec;

        mesh.position.copy(ctx.origin);
        orientToHand();

        // Nua canh quang gon: rong ~1.0 * radius, dai ~1.4 * radius
        const halfW = radius * 1.0;
        const halfL = radius * 1.4;

        if (activePhase === 'charge') {
          chargeElapsed += safeDt * 1000;
          const p = Math.min(chargeElapsed / chargeDur, 1.0);
          const surge = 1.0 - (1.0 - p) * (1.0 - p);
          const s = 0.58 + 0.42 * surge;
          mesh.visible = true;
          mesh.scale.set(halfW * s, halfL * s, 1);
          mat.uniforms.uAlpha.value = surge;
          mat.uniforms.uPulse.value = 0.92 + 0.12 * surge;
        } else if (activePhase === 'burst') {
          const vib = 1.0 + Math.sin(timeSec * 42.0) * 0.04 + Math.cos(timeSec * 67.0) * 0.02;
          mesh.visible = true;
          mesh.scale.set(halfW * vib, halfL * vib, 1);
          mat.uniforms.uAlpha.value = 1.0;
          mat.uniforms.uPulse.value = 0.94 + 0.08 * Math.sin(timeSec * 36.0);
        } else if (activePhase === 'fade') {
          fadeElapsed += safeDt * 1000;
          const p = Math.min(fadeElapsed / fadeDur, 1.0);
          const inv = 1.0 - p;
          const alpha = inv * inv;
          if (alpha <= 0.01) {
            mesh.visible = false;
          } else {
            mesh.visible = true;
            mesh.scale.set(halfW * (0.72 + 0.28 * inv), halfL * (0.72 + 0.28 * inv), 1);
            mat.uniforms.uAlpha.value = alpha;
            mat.uniforms.uPulse.value = 1.0;
          }
        }
      },

      isDone() {
        return curPhase === 'fade' && fadeElapsed >= fadeDur;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(mesh);
        mat.dispose();
      }
    };
  }
};
