// src/vfx/effects/xt_pc_attack.js
// Phi châm Xạ tiễn: kim sáng lóe giữa các ngón tay, 3 tia kim ảnh siêu mảnh sắc lạnh bay nhanh, trúng điểm huyệt lóe sao rồi tắt nhanh.

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  getXaTienGeos,
  XT_SIMPLE_VERT,
  XT_TRAIL_FRAG,
  XT_STAR_FRAG,
} from '../shaders/xa_tien_shaders.js';
import { createFlyingNeedleMesh } from '../../render/weapons/vu_khi_nghe_moi.js';

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

const ELEM_MAP = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };

let _mats = null;
function getMats() {
  if (_mats) return _mats;
  _mats = {
    needle: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }),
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

export function buildPhiChamEffect(ctx, isFinisher) {
  const geos = getXaTienGeos();
  const base = getMats();
  const { scene, palette, timing } = ctx;
  const scale = isFinisher ? 1.28 : 1.0;

  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  scene.add(root);

  const needleMat = base.needle.clone();
  needleMat.color.copy(palette.glow);
  const needleMesh = new THREE.Mesh(geos.needle, needleMat);
  const realNeedle = createFlyingNeedleMesh();
  if (realNeedle) {
    realNeedle.mat.emissive.copy(palette.primary).multiplyScalar(0.32);
    realNeedle.mat.emissive.r += 0.25;
    realNeedle.mat.emissive.g += 0.22;
    realNeedle.mat.emissive.b += 0.19;
    root.add(realNeedle.mesh);
  }

  const trailMat = base.trail.clone();
  trailMat.uniforms.uPrimary.value.copy(palette.primary);
  trailMat.uniforms.uSecondary.value.copy(palette.secondary);
  trailMat.uniforms.uGlow.value.copy(palette.glow);
  if (palette.dark) trailMat.uniforms.uDark.value.copy(palette.dark);
  trailMat.uniforms.uElement.value = ELEM_MAP[ctx.element] !== undefined ? ELEM_MAP[ctx.element] : 0;
  const trailLen = isFinisher ? 2.95 : 2.05;
  const trailA = new THREE.Mesh(geos.ribbon, trailMat);
  trailA.renderOrder = 13;
  trailA.scale.set(0.42, 1, trailLen);
  const trailB = new THREE.Mesh(geos.ribbon, trailMat);
  trailB.renderOrder = 13;
  trailB.rotation.z = Math.PI / 2;
  trailB.scale.set(0.42, 1, trailLen);
  trailA.visible = false;
  trailB.visible = false;

  root.add(needleMesh, trailA, trailB);
  root.scale.setScalar(scale);

  const starMat = base.star.clone();
  starMat.uniforms.uPrimary.value.copy(palette.primary);
  starMat.uniforms.uGlow.value.copy(palette.glow);
  const starMesh = new THREE.Mesh(geos.plane, starMat);
  scene.add(starMesh);

  const hasCharge = (timing?.charge ?? 0) > 10;
  const chargeSec = Math.max(0.01, (timing?.charge ?? 80) / 1000);
  const fadeSec = Math.max(0.04, (timing?.fade ?? 160) / 1000);

  let elapsed = 0;
  let fadeElapsed = 0;
  let curPhase = hasCharge ? 'charge' : 'burst';
  let done = false;
  let disposed = false;

  function syncTransform() {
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
        trailA.visible = true;
        trailB.visible = true;
        starMesh.visible = false;
        return hasCharge && isFinisher ? { shake: 0.07 } : null;
      } else if (phase === 'fade') {
        fadeElapsed = 0;
        starMesh.visible = true;
        starMesh.position.copy(ctx.origin);
        faceFixedCamera(starMesh, Math.random() * Math.PI);
      }
      return null;
    },

    update(dt) {
      if (disposed || done) return;
      elapsed += dt;
      trailMat.uniforms.uTime.value = elapsed * 1.4;

      if (curPhase === 'charge') {
        syncTransform();
        const p = Math.min(1, elapsed / chargeSec);
        needleMat.opacity = p;
        starMesh.visible = true;
        starMesh.position.copy(ctx.origin);
        faceFixedCamera(starMesh, elapsed * 4.0);
        starMesh.scale.setScalar((isFinisher ? 0.65 : 0.44) * Math.sin(p * Math.PI));
        starMat.uniforms.uOpacity.value = 0.95 * Math.sin(p * Math.PI);
      } else if (curPhase === 'burst') {
        syncTransform();
        trailA.visible = true;
        trailB.visible = true;
        needleMat.opacity = 1.0;
        trailMat.uniforms.uOpacity.value = isFinisher ? 0.96 : 0.86;
      } else if (curPhase === 'fade') {
        fadeElapsed += dt;
        const p = Math.min(1, fadeElapsed / fadeSec);
        const inv = 1 - p;
        needleMat.opacity = Math.max(0, 1 - p * 3.0);
        trailMat.uniforms.uOpacity.value = inv * inv * 0.85;
        starMesh.scale.setScalar((isFinisher ? 0.92 : 0.62) * (0.45 + 0.75 * p));
        starMat.uniforms.uOpacity.value = inv * inv * 0.95;
        if (p >= 1) done = true;
      }
    },

    isDone() {
      return done;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(root);
      scene.remove(starMesh);
      needleMat.dispose();
      trailMat.dispose();
      starMat.dispose();
      if (realNeedle) realNeedle.mat.dispose();
    },
  };
}

export default {
  id: 'xt_pc_attack',
  budget: { low: 5, mid: 10, high: 20 },
  create(ctx) {
    return buildPhiChamEffect(ctx, false);
  },
};
