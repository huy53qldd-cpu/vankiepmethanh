// src/vfx/effects/xt_cu_attack.js
// Cung đỏ Xạ tiễn (đánh thường & nhịp 3 dùng chung core): mũi tên linh lực xuyên 5 mục tiêu,
// có phễu gió xoáy ốc bọc đầu tên + dải lụa sáng kép + hạt linh khí tụ về mũi tên lúc giương cung.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  getXaTienGeos,
  XT_SIMPLE_VERT,
  XT_WIND_CONE_FRAG,
  XT_TRAIL_FRAG,
  XT_STAR_FRAG,
} from '../shaders/xa_tien_shaders.js';

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

const ELEM_MAP = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };

let _mats = null;
function getMats() {
  if (_mats) return _mats;
  _mats = {
    head: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }),
    shaft: new THREE.MeshBasicMaterial({ color: 0x26120c, transparent: true, opacity: 0.96 }),
    cone: new THREE.ShaderMaterial({
      vertexShader: XT_SIMPLE_VERT,
      fragmentShader: XT_WIND_CONE_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uSecondary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uDark: { value: new THREE.Color(0x140a04) },
        uElement: { value: 0 },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uTwist: { value: 14.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
    trail: new THREE.ShaderMaterial({
      vertexShader: XT_SIMPLE_VERT,
      fragmentShader: XT_TRAIL_FRAG,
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
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
    star: new THREE.ShaderMaterial({
      vertexShader: XT_SIMPLE_VERT,
      fragmentShader: XT_STAR_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  };
  return _mats;
}

export function buildCungDoEffect(ctx, isFinisher) {
  const geos = getXaTienGeos();
  const base = getMats();
  const { scene, palette, quality = 'mid', timing } = ctx;
  const elemIdx = ELEM_MAP[ctx.element] !== undefined ? ELEM_MAP[ctx.element] : 0;
  const scale = (isFinisher ? 1.35 : 1.04) * Math.max(0.85, (ctx.radius || 0.15) / 0.15);

  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  scene.add(root);

  const headMat = base.head.clone();
  headMat.color.copy(palette.glow);
  const headMesh = new THREE.Mesh(geos.arrowHead, headMat);

  const shaftMat = base.shaft.clone();
  const shaftMesh = new THREE.Mesh(geos.arrowShaft, shaftMat);

  const coneMat = base.cone.clone();
  coneMat.uniforms.uPrimary.value.copy(palette.primary);
  coneMat.uniforms.uSecondary.value.copy(palette.secondary);
  coneMat.uniforms.uGlow.value.copy(palette.glow);
  if (palette.dark) coneMat.uniforms.uDark.value.copy(palette.dark);
  coneMat.uniforms.uElement.value = elemIdx;
  coneMat.uniforms.uTwist.value = isFinisher ? 20.0 : 14.0;
  const coneMesh = new THREE.Mesh(geos.windCone, coneMat);
  coneMesh.renderOrder = 14;
  coneMesh.scale.set(isFinisher ? 1.38 : 1.05, isFinisher ? 1.38 : 1.05, isFinisher ? 1.48 : 1.04);

  const trailMat = base.trail.clone();
  trailMat.uniforms.uPrimary.value.copy(palette.primary);
  trailMat.uniforms.uSecondary.value.copy(palette.secondary);
  trailMat.uniforms.uGlow.value.copy(palette.glow);
  if (palette.dark) trailMat.uniforms.uDark.value.copy(palette.dark);
  trailMat.uniforms.uElement.value = elemIdx;
  const trailLen = isFinisher ? 3.9 : 2.45;
  const trailH = new THREE.Mesh(geos.ribbon, trailMat);
  trailH.renderOrder = 13;
  trailH.scale.set(isFinisher ? 1.58 : 1.15, 1, trailLen);
  const trailV = new THREE.Mesh(geos.ribbon, trailMat);
  trailV.renderOrder = 13;
  trailV.rotation.z = Math.PI / 2;
  trailV.scale.set(isFinisher ? 1.58 : 1.15, 1, trailLen);

  const starMat = base.star.clone();
  starMat.uniforms.uPrimary.value.copy(palette.primary);
  starMat.uniforms.uGlow.value.copy(palette.glow);
  const starMesh = new THREE.Mesh(geos.plane, starMat);
  scene.add(starMesh);

  root.add(shaftMesh, headMesh, coneMesh, trailH, trailV);
  root.scale.setScalar(scale);
  trailH.visible = false;
  trailV.visible = false;
  coneMesh.visible = false;

  let sparks = null;
  let elapsed = 0;
  let fadeElapsed = 0;
  let curPhase = 'charge';
  let done = false;
  let disposed = false;

  const chargeSec = Math.max(0.02, (timing?.charge ?? 150) / 1000);
  const fadeSec = Math.max(0.05, (timing?.fade ?? 250) / 1000);

  function syncOrientation() {
    root.position.copy(ctx.origin);
    _dir.copy(ctx.direction);
    if (_dir.lengthSq() < 1e-5) _dir.set(0, 0, 1);
    else _dir.normalize();
    _quat.setFromUnitVectors(Z_AXIS, _dir);
    root.quaternion.copy(_quat);
  }

  return {
    onPhase(phase) {
      curPhase = phase;
      if (phase === 'burst') {
        trailH.visible = true;
        trailV.visible = true;
        coneMesh.visible = true;
        return isFinisher ? { shake: 0.1 } : null;
      } else if (phase === 'fade') {
        fadeElapsed = 0;
        const count = (quality === 'low' ? 6 : quality === 'mid' ? 14 : 26) * (isFinisher ? 1.4 : 1);
        sparks = createToeHat(scene, {
          origin: ctx.origin,
          direction: _dir,
          count: Math.round(count),
          spreadAngle: 45,
          verticalSpread: 30,
          speedMin: 3.5,
          speedMax: 8.5,
          gravity: 6.0,
          drag: 2.8,
          sizeMin: 0.05,
          sizeMax: 0.12,
          stretch: 3.2,
          lifeMin: fadeSec * 0.5,
          lifeMax: fadeSec * 0.98,
          coreColor: palette.glow,
          color: palette.primary,
          spawnRadius: 0.08,
        });
      }
      return null;
    },

    update(dt) {
      if (disposed || done) return;
      elapsed += dt;
      coneMat.uniforms.uTime.value = elapsed;
      trailMat.uniforms.uTime.value = elapsed;

      if (curPhase === 'charge') {
        syncOrientation();
        const p = Math.min(1, elapsed / chargeSec);
        headMat.opacity = 0.4 + p * 0.6;
        shaftMat.opacity = 0.35 + p * 0.55;
        starMesh.visible = true;
        starMesh.position.copy(ctx.origin);
        faceFixedCamera(starMesh, elapsed * 3.0);
        const ss = (isFinisher ? 0.95 : 0.62) * (0.4 + 0.6 * Math.sin(p * Math.PI * 0.85));
        starMesh.scale.setScalar(ss);
        starMat.uniforms.uOpacity.value = 0.9 * p;
      } else if (curPhase === 'burst') {
        syncOrientation();
        headMat.opacity = 1.0;
        shaftMat.opacity = 0.95;
        coneMesh.rotation.z = elapsed * (isFinisher ? 18 : 12);
        coneMat.uniforms.uOpacity.value = isFinisher ? 0.92 : 0.78;
        trailMat.uniforms.uOpacity.value = isFinisher ? 0.92 : 0.8;
        starMesh.position.copy(ctx.origin);
        faceFixedCamera(starMesh, elapsed * 5.0);
        starMesh.scale.setScalar(isFinisher ? 0.68 : 0.44);
        starMat.uniforms.uOpacity.value = 0.75;
      } else if (curPhase === 'fade') {
        fadeElapsed += dt;
        const p = Math.min(1, fadeElapsed / fadeSec);
        const inv = 1 - p;
        headMat.opacity = inv;
        shaftMat.opacity = inv * 0.8;
        coneMat.uniforms.uOpacity.value = inv * inv * 0.75;
        trailMat.uniforms.uOpacity.value = inv * inv * 0.8;
        starMat.uniforms.uOpacity.value = inv * inv * 0.7;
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
      scene.remove(starMesh);
      headMat.dispose();
      shaftMat.dispose();
      coneMat.dispose();
      trailMat.dispose();
      starMat.dispose();
      if (sparks) sparks.dispose();
    },
  };
}

export default {
  id: 'xt_cu_attack',
  budget: { low: 12, mid: 28, high: 56 },
  create(ctx) {
    return buildCungDoEffect(ctx, false);
  },
};
