// src/vfx/effects/_khoi/chem_rong.js
import * as THREE from 'three';
import {
  getChemRongGeometry,
  cloneChemRongMaterial
} from '../../shaders/chem_rong_shader.js';

const EL_MAP = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };

// Tu dong suy luan chi so hanh (0..4) tu opts.element hoac mau primary cua palette
export function resolveElementIndex(opts) {
  if (opts && typeof opts.element === 'string' && EL_MAP[opts.element] !== undefined) {
    return EL_MAP[opts.element];
  }
  const p = opts && opts.palette && opts.palette.primary;
  if (!p) return 0;
  if (p.b > p.r * 1.35 && p.b > p.g * 1.05) return 2; // thuy
  if (p.g > p.r * 1.35 && p.g > p.b * 1.05) return 1; // moc
  if (p.r > 0.85 && p.g < 0.38) return 3; // hoa
  if (p.r > 0.78 && p.g < 0.62) return 4; // tho
  return 0; // kim
}

export function createChemRongMesh(scene, opts) {
  const mat = cloneChemRongMaterial(!!opts.additive);
  const u = mat.uniforms;
  u.uAngleRad.value = opts.angleRad;
  u.uRadius.value = opts.radius;
  u.uWidth.value = opts.width;
  u.uSwing.value = opts.swing;
  u.uTaper.value = opts.taper !== undefined ? opts.taper : 0.72;
  u.uCrown.value = opts.crown !== undefined ? opts.crown : (opts.additive ? 0.03 : 0.16);
  u.uPrimary.value.copy(opts.palette.primary);
  u.uSecondary.value.copy(opts.palette.secondary);
  u.uGlow.value.copy(opts.palette.glow);
  u.uDark.value.copy(opts.palette.dark);
  u.uEdgeBoost.value = opts.edgeBoost !== undefined ? opts.edgeBoost : 1.24;
  u.uStreakFreq.value = opts.streakFreq !== undefined ? opts.streakFreq : 14.0;
  u.uElement.value = resolveElementIndex(opts);
  u.uHead.value = 0.0;
  u.uTail.value = 0.0;
  u.uErode.value = 0.0;
  u.uOpacity.value = 0.0;

  const mesh = new THREE.Mesh(getChemRongGeometry(), mat);
  mesh.rotation.order = 'YXZ';
  mesh.frustumCulled = false;
  mesh.visible = false;
  if (opts.renderOrder !== undefined) {
    mesh.renderOrder = opts.renderOrder;
  }
  scene.add(mesh);

  return {
    mesh: mesh,
    mat: mat,
    uniforms: u,
    dispose: function () {
      scene.remove(mesh);
      mat.dispose();
    }
  };
}
