// src/vfx/effects/_khoi/vet_chem.js
// Khối dùng chung: vệt chém hình cung có tham số.
//
// API:
//   const arc = createVetChem(scene, {
//     origin: THREE.Vector3,      // vị trí tâm (mặt đất)
//     direction: THREE.Vector3,   // hướng chém chuẩn hóa, nằm ngang
//     angle: 60,                  // góc cung (độ)
//     radius: 2.5,                // bán kính ngoài (m)
//     thickness: 0.9,             // độ dày dải chém (m)
//     swing: 1,                   // 1 = phải -> trái, -1 = trái -> phải
//     height: 0.9,                // độ cao trục Y (m)
//     tilt: 0.12,                 // độ nghiêng mặt phẳng chém (rad)
//     trailLength: 0.85,          // độ dài đuôi (0.4..1.0)
//     coreColor: THREE.Color,     // màu lõi (palette.glow)
//     edgeColor: THREE.Color,     // màu viền (palette.primary)
//     trailColor: THREE.Color,    // màu đuôi (palette.secondary)
//     quality: 'mid',             // 'low' | 'mid' | 'high'
//   });
//   arc.setProgress(p);           // p: 0..1 tiến độ quét
//   arc.setOpacity(a);            // a: 0..1 độ mờ
//   arc.setRadius(r, thickness);  // (tùy chọn) đổi kích thước động
//   arc.update(dt);               // cập nhật thời gian gợn shader
//   arc.dispose();                // gỡ khỏi scene, chỉ giải phóng material riêng

import * as THREE from 'three';
import { VET_CHEM_VERTEX, VET_CHEM_FRAGMENT } from '../../shaders/vet_chem.glsl.js';

const SEGMENTS = 32;

function createUnitArcGeometry() {
  const vertexCount = (SEGMENTS + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    const base = i * 2;

    uvs[base * 2] = u;
    uvs[base * 2 + 1] = 0;

    uvs[(base + 1) * 2] = u;
    uvs[(base + 1) * 2 + 1] = 1;

    if (i < SEGMENTS) {
      const a = base;
      const b = base + 1;
      const c = base + 2;
      const d = base + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);
  return geo;
}

const sharedArcGeo = createUnitArcGeometry();

const baseArcMat = new THREE.ShaderMaterial({
  vertexShader: VET_CHEM_VERTEX,
  fragmentShader: VET_CHEM_FRAGMENT,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  uniforms: {
    uAngleRad: { value: Math.PI / 3 },
    uInnerRadius: { value: 1.5 },
    uOuterRadius: { value: 2.5 },
    uSwing: { value: 1 },
    uProgress: { value: 0 },
    uTrailLength: { value: 0.85 },
    uOpacity: { value: 0 },
    uTime: { value: 0 },
    uDetail: { value: 1 },
    uCoreColor: { value: new THREE.Color(1, 1, 1) },
    uEdgeColor: { value: new THREE.Color(1, 1, 1) },
    uTrailColor: { value: new THREE.Color(1, 1, 1) },
  },
});

export function createVetChem(scene, opts = {}) {
  const {
    origin = new THREE.Vector3(),
    direction = new THREE.Vector3(0, 0, 1),
    angle = 60,
    radius = 2.5,
    thickness = radius * 0.42,
    swing = 1,
    height = 0.9,
    tilt = 0.12,
    trailLength = 0.85,
    coreColor,
    edgeColor,
    trailColor,
    quality = 'mid',
  } = opts;

  const mat = baseArcMat.clone();
  const u = mat.uniforms;
  const clampedThickness = Math.min(thickness, radius * 0.95);

  u.uAngleRad.value = THREE.MathUtils.degToRad(angle);
  u.uOuterRadius.value = radius;
  u.uInnerRadius.value = Math.max(0.05, radius - clampedThickness);
  u.uSwing.value = swing >= 0 ? 1 : -1;
  u.uTrailLength.value = trailLength;
  u.uDetail.value = quality === 'low' ? 0.0 : 1.0;

  if (coreColor) u.uCoreColor.value.copy(coreColor);
  if (edgeColor) u.uEdgeColor.value.copy(edgeColor);
  if (trailColor) u.uTrailColor.value.copy(trailColor);

  const mesh = new THREE.Mesh(sharedArcGeo, mat);
  mesh.frustumCulled = false;

  const yaw = Math.atan2(direction.x, direction.z);
  mesh.position.set(origin.x, origin.y + height, origin.z);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = yaw;
  mesh.rotation.z = tilt * (swing >= 0 ? 1 : -1);

  scene.add(mesh);

  return {
    mesh,
    setProgress(p) {
      u.uProgress.value = THREE.MathUtils.clamp(p, 0, 1);
    },
    setOpacity(a) {
      u.uOpacity.value = THREE.MathUtils.clamp(a, 0, 1);
    },
    setRadius(newRadius, newThickness = newRadius * 0.42) {
      u.uOuterRadius.value = newRadius;
      u.uInnerRadius.value = Math.max(0.05, newRadius - Math.min(newThickness, newRadius * 0.95));
    },
    update(dt) {
      u.uTime.value += dt;
    },
    dispose() {
      mesh.removeFromParent();
      mat.dispose();
    },
  };
}
