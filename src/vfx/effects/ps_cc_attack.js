// src/vfx/effects/ps_cc_attack.js
// Chuỗi cườm Pháp sư: vòng hạt cườm sáng lần lượt trước ngực lúc vận 0.5s (vẫn bước đi được),
// bung luồng linh quang thẳng xuyên mọi mục tiêu 10m (gốc dày ngọn thon) rồi co thành sợi chỉ sáng và tắt.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_BEAM_FRAG,
} from '../shaders/phap_su_shaders.js';

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

let _baseBeamMat = null;
let _baseCoreMat = null;
let _baseBeadMat = null;

const ELEM_MAP = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };

function ensureMats() {
  if (_baseBeamMat) return;
  _baseBeamMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_BEAM_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color(0x140a04) },
      uElement: { value: 0 },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  _baseCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  _baseBeadMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function buildChuoiCuomEffect(ctx, isFinisher) {
  ensureMats();
  const geos = getPhapSuGeos();
  const { scene, palette, quality = 'mid', timing } = ctx;
  const range = ctx.range || 10.0;
  const widthMul = (isFinisher ? 0.78 : 0.56) * Math.max(0.85, (ctx.size || 1));

  const root = new THREE.Group();
  scene.add(root);

  // Vòng 9 (hoặc 12) hạt cườm xoay trước tay lúc cast
  const beadCount = isFinisher ? 12 : 9;
  const beadMat = _baseBeadMat.clone();
  const beadMesh = new THREE.InstancedMesh(geos.bead, beadMat, beadCount);
  beadMesh.frustumCulled = false;
  const tmpCol = new THREE.Color();
  for (let i = 0; i < beadCount; i++) beadMesh.setColorAt(i, palette.secondary);
  root.add(beadMesh);

  // Luồng xuyên thẳng 10m
  const beamMat = _baseBeamMat.clone();
  beamMat.uniforms.uPrimary.value.copy(palette.primary);
  beamMat.uniforms.uSecondary.value.copy(palette.secondary);
  beamMat.uniforms.uGlow.value.copy(palette.glow);
  if (palette.dark) beamMat.uniforms.uDark.value.copy(palette.dark);
  beamMat.uniforms.uElement.value = ELEM_MAP[ctx.element] !== undefined ? ELEM_MAP[ctx.element] : 0;
  const beamMesh = new THREE.Mesh(geos.beamCyl, beamMat);
  beamMesh.renderOrder = 14;
  beamMesh.visible = false;
  root.add(beamMesh);

  const coreMat = _baseCoreMat.clone();
  coreMat.color.copy(palette.glow);
  const coreMesh = new THREE.Mesh(geos.beamCore, coreMat);
  coreMesh.renderOrder = 13;
  coreMesh.visible = false;
  root.add(coreMesh);

  const chargeMs = Math.max(30, timing?.charge ?? 450);
  const burstMs = Math.max(80, timing?.burst ?? 180);
  const fadeMs = Math.max(80, timing?.fade ?? 240);

  const dummy = new THREE.Object3D();
  let sparks = null;
  let phaseElapsed = 0;
  let totalTime = 0;
  let lockedOrigin = null;
  let done = false;
  let disposed = false;

  function syncPose(lockPos) {
    const pos = lockPos || ctx.origin;
    _dir.copy(ctx.direction);
    _dir.y = 0;
    if (_dir.lengthSq() < 1e-5) _dir.set(0, 0, 1);
    else _dir.normalize();
    const pitch = THREE.MathUtils.clamp(ctx.slopePitch || 0, -0.60, 0.60);
    if (Math.abs(pitch) > 0.005) {
      const cosP = Math.cos(pitch);
      _dir.set(_dir.x * cosP, Math.sin(pitch), _dir.z * cosP).normalize();
    }
    root.position.set(pos.x + _dir.x * 0.45, pos.y + 1.08, pos.z + _dir.z * 0.45);
    _quat.setFromUnitVectors(Z_AXIS, _dir);
    root.quaternion.copy(_quat);
  }

  return {
    onPhase(phase) {
      phaseElapsed = 0;
      if (phase === 'burst') {
        lockedOrigin = ctx.origin.clone();
        syncPose(lockedOrigin);
        beamMesh.visible = true;
        coreMesh.visible = true;
        sparks = createToeHat(scene, {
          origin: root.position.clone(),
          direction: _dir,
          count: (quality === 'low' ? 10 : quality === 'mid' ? 24 : 46) * (isFinisher ? 1.3 : 1),
          spreadAngle: 22,
          verticalSpread: 18,
          speedMin: 6.0,
          speedMax: 14.0,
          gravity: 1.5,
          drag: 2.2,
          sizeMin: 0.05,
          sizeMax: 0.12,
          stretch: 3.4,
          lifeMin: 0.16,
          lifeMax: 0.34,
          coreColor: palette.glow,
          color: palette.primary,
          spawnRadius: 0.18,
        });
        return { shake: isFinisher ? 0.16 : 0.08 };
      }
      return null;
    },

    update(dt, phase) {
      if (disposed || done) return;
      phaseElapsed += dt * 1000;
      totalTime += dt;
      beamMat.uniforms.uTime.value = totalTime;

      if (phase === 'charge') {
        syncPose(null);
        const p = Math.min(1, phaseElapsed / chargeMs);
        const litCount = Math.ceil(p * beadCount);
        const ringR = (isFinisher ? 0.48 : 0.38) * (1.15 - p * 0.35);
        for (let i = 0; i < beadCount; i++) {
          const a = (i / beadCount) * Math.PI * 2 + totalTime * 5.0;
          dummy.position.set(Math.cos(a) * ringR, Math.sin(a) * ringR, 0.08);
          const lit = i < litCount;
          dummy.scale.setScalar(lit ? 1.15 : 0.65);
          dummy.updateMatrix();
          beadMesh.setMatrixAt(i, dummy.matrix);
          tmpCol.copy(lit ? palette.glow : palette.dark);
          beadMesh.setColorAt(i, tmpCol);
        }
        beadMesh.instanceMatrix.needsUpdate = true;
        if (beadMesh.instanceColor) beadMesh.instanceColor.needsUpdate = true;
      } else if (phase === 'burst') {
        const p = Math.min(1, phaseElapsed / burstMs);
        const reach = 1 - Math.pow(1 - Math.min(1, p * 2.5), 3);
        const curLen = Math.max(0.5, range * reach);
        const pulseW = widthMul * (1.15 - p * 0.2);
        beamMesh.scale.set(pulseW, pulseW, curLen);
        coreMesh.scale.set(pulseW * 0.45, pulseW * 0.45, curLen);
        beamMat.uniforms.uOpacity.value = 0.56;
        coreMat.opacity = 0.68;

        // Các hạt cườm phóng dọc theo trục luồng sáng
        for (let i = 0; i < beadCount; i++) {
          const a = (i / beadCount) * Math.PI * 2 + totalTime * 12.0;
          const z = ((i / beadCount + p * 1.2) % 1.0) * curLen * 0.85;
          const r = 0.22 * pulseW * (1 - z / (range * 1.2));
          dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
          dummy.scale.setScalar(0.95);
          dummy.updateMatrix();
          beadMesh.setMatrixAt(i, dummy.matrix);
        }
        beadMesh.instanceMatrix.needsUpdate = true;
      } else if (phase === 'fade') {
        const p = Math.min(1, phaseElapsed / fadeMs);
        const inv = 1 - p;
        // Co nhỏ thành sợi chỉ mảnh rồi tắt
        const thin = widthMul * Math.max(0.04, inv * inv * 0.9);
        beamMesh.scale.set(thin, thin, range);
        coreMesh.scale.set(thin * 0.8, thin * 0.8, range);
        beamMat.uniforms.uOpacity.value = inv * 0.85;
        coreMat.opacity = inv * inv * 0.9;
        beadMat.opacity = inv * inv;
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
      beadMesh.dispose();
      beadMat.dispose();
      beamMat.dispose();
      coreMat.dispose();
      if (sparks) sparks.dispose();
    },
  };
}

export default {
  id: 'ps_cc_attack',
  budget: { low: 14, mid: 30, high: 60 },
  create(ctx) {
    return buildChuoiCuomEffect(ctx, false);
  },
};
