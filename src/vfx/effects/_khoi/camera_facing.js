// src/vfx/effects/_khoi/camera_facing.js
// Hằng số hướng camera cố định của game "Vạn Kiếp Mê Thành".
// Camera nằm ở hướng +X, +Z (yaw 45°), nhìn xuống góc 55°.
// Nếu sau này đổi góc camera, chỉ cần sửa 2 hằng số bên dưới.

import * as THREE from 'three';

export const CAMERA_YAW = Math.PI / 4; // 45° (+X, +Z)
export const CAMERA_PITCH = THREE.MathUtils.degToRad(55); // góc nhìn xuống 55°

/**
 * Xoay một mesh mặt phẳng (mặc định hướng +Z như CircleGeometry, RingGeometry)
 * để đối diện trực diện với camera cố định.
 * @param {THREE.Object3D} obj
 * @param {number} [roll=0] góc xoay quanh trục nhìn (rad)
 */
export function faceFixedCamera(obj, roll = 0) {
  obj.rotation.order = 'YXZ';
  obj.rotation.y = CAMERA_YAW;
  obj.rotation.x = -CAMERA_PITCH;
  obj.rotation.z = roll;
}
