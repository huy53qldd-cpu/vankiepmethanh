// src/vfx/effects/_khoi/chem_rong.js
import * as THREE from 'three';
import {
  getChemRongGeometry,
  cloneChemRongMaterial
} from '../../shaders/chem_rong_shader.js';

export function createChemRongMesh(scene, opts) {
  const mat = cloneChemRongMaterial(!!opts.additive);
  const u = mat.uniforms;
  u.uAngleRad.value = opts.angleRad;
  u.uRadius.value = opts.radius;
  u.uWidth.value = opts.width;
  u.uSwing.value = opts.swing;
  u.uTaper.value = opts.taper !== undefined ? opts.taper : 0.72;
  u.uPrimary.value.copy(opts.palette.primary);
  u.uSecondary.value.copy(opts.palette.secondary);
  u.uGlow.value.copy(opts.palette.glow);
  u.uDark.value.copy(opts.palette.dark);
  u.uEdgeBoost.value = opts.edgeBoost !== undefined ? opts.edgeBoost : 1.18;
  u.uStreakFreq.value = opts.streakFreq !== undefined ? opts.streakFreq : 14.0;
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
