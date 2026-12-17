// src/vfx/effects/xt_no_attack.js
// Nỏ Liên Châu Xạ tiễn: lẫy nỏ chớp sao đồng, 5 mũi tên nỏ ngắn đanh gọn bay tỏa hình quạt, cắm xuống đất rồi mờ dần.

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  getXaTienGeos,
  XT_SIMPLE_VERT,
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
    shaft: new THREE.MeshBasicMaterial({ color: 0x261a10, transparent: true, opacity: 0.96 }),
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

export function buildNoBoltEffect(ctx, isFinisher) {
  const geos = getXaTienGeos();
  const base = getMats();
  const { scene, palette, timing } = ctx;
  const scale = isFinisher ? 1.24 : 0.95;

  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  scene.add(root);

  const headMat = base.head.clone();
  headMat.color.copy(palette.glow);
  const headMesh = new THREE.Mesh(geos.arrowHead, headMat);
  headMesh.scale.set(0.95, 0.95, 0.85);

  const shaftMat = base.shaft.clone();
  const shaftMesh = new THREE.Mesh(geos.arrowShaft, shaftMat);
  shaftMesh.scale.set(1.1, 1.1, 0.52); // Tên nỏ ngắn và đanh hơn tên cung

  const trailMat = base.trail.clone();
  trailMat.uniforms.uPrimary.value.copy(palette.primary);
  trailMat.uniforms.uSecondary.value.copy(palette.secondary);
  trailMat.uniforms.uGlow.value.copy(palette.glow);
  if (palette.dark) trailMat.uniforms.uDark.value.copy(palette.dark);
  trailMat.uniforms.uElement.value = ELEM_MAP[ctx.element] !== undefined ? ELEM_MAP[ctx.element] : 0;
  const trailLen = isFinisher ? 1.85 : 1.3;
  const trailMesh = new THREE.Mesh(geos.ribbon, trailMat);
  trailMesh.renderOrder = 13;
  trailMesh.scale.set(isFinisher ? 1.05 : 0.82, 1, trailLen);
  trailMesh.visible = false;

  root.add(shaftMesh, headMesh, trailMesh);
  root.scale.setScalar(scale);

  // Chớp lẫy nỏ chỉ tạo cho mũi tên trung tâm có nhịp charge > 10ms (tránh 5 mũi đè 5 chớp lên nhau)
  const hasCharge = (timing?.charge ?? 0) > 10;
  let starMesh = null;
  let starMat = null;
  if (hasCharge) {
    starMat = base.star.clone();
    starMat.uniforms.uPrimary.value.copy(palette.primary);
    starMat.uniforms.uGlow.value.copy(palette.glow);
    starMesh = new THREE.Mesh(geos.plane, starMat);
    scene.add(starMesh);
  }

  const chargeSec = Math.max(0.01, (timing?.charge ?? 90) / 1000);
  const fadeSec = Math.max(0.05, (timing?.fade ?? 240) / 1000);

  let elapsed = 0;
  let fadeElapsed = 0;
  let curPhase = hasCharge ? 'charge' : 'burst';
  let done = false;
  let disposed = false;

  function syncTransform(pitchDown = 0) {
    root.position.copy(ctx.origin);
    _dir.copy(ctx.direction);
    if (_dir.lengthSq() < 1e-5) _dir.set(0, 0, 1);
    else _dir.normalize();
    if (pitchDown > 0) {
      _dir.y -= pitchDown;
      _dir.normalize();
    }
    _quat.setFromUnitVectors(Z_AXIS, _dir);
    root.quaternion.copy(_quat);
  }

  return {
    onPhase(phase) {
      curPhase = phase;
      if (phase === 'burst') {
        trailMesh.visible = true;
        if (starMesh) starMesh.visible = false;
        return hasCharge && isFinisher ? { shake: 0.08 } : null;
      } else if (phase === 'fade') {
        fadeElapsed = 0;
        if (starMesh) starMesh.visible = false;
      }
      return null;
    },

    update(dt) {
      if (disposed || done) return;
      elapsed += dt;
      trailMat.uniforms.uTime.value = elapsed;

      if (curPhase === 'charge') {
        syncTransform(0);
        const p = Math.min(1, elapsed / chargeSec);
        headMat.opacity = 0.5 + p * 0.5;
        shaftMat.opacity = 0.5 + p * 0.45;
        if (starMesh && starMat) {
          starMesh.visible = true;
          starMesh.position.copy(ctx.origin);
          faceFixedCamera(starMesh, 0.4);
          starMesh.scale.setScalar((isFinisher ? 0.78 : 0.55) * Math.sin(p * Math.PI));
          starMat.uniforms.uOpacity.value = 0.9 * Math.sin(p * Math.PI);
        }
      } else if (curPhase === 'burst') {
        syncTransform(0);
        trailMesh.visible = true;
        headMat.opacity = 1.0;
        shaftMat.opacity = 0.95;
        trailMat.uniforms.uOpacity.value = isFinisher ? 0.9 : 0.78;
      } else if (curPhase === 'fade') {
        fadeElapsed += dt;
        const p = Math.min(1, fadeElapsed / fadeSec);
        const inv = 1 - p;
        // Cắm chếch xuống đất rồi mờ dần theo đúng mô tả GDD
        syncTransform(0.45);
        root.position.y = Math.max(0.14, ctx.origin.y * (1 - p * 0.72));
        trailMat.uniforms.uOpacity.value = Math.max(0, 1 - p * 3.0) * 0.75;
        headMat.opacity = inv;
        shaftMat.opacity = inv * 0.9;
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
      headMat.dispose();
      shaftMat.dispose();
      trailMat.dispose();
      if (starMesh) {
        scene.remove(starMesh);
        starMat.dispose();
      }
    },
  };
}

export default {
  id: 'xt_no_attack',
  budget: { low: 4, mid: 8, high: 16 },
  create(ctx) {
    return buildNoBoltEffect(ctx, false);
  },
};
