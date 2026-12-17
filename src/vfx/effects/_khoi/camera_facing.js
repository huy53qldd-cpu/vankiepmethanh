// src/vfx/effects/_khoi/camera_facing.js
// Dong bo tu dong goc xoay camera co dinh tu render.json (yaw 45 do, pitch 36 do)
// de toan bo billboard VFX luon doi dien vuong goc voi ong kinh that.

import * as THREE from 'three';
import renderCfg from '../../../data/render.json';

const camYawDeg = (renderCfg && renderCfg.camera && typeof renderCfg.camera.yaw === 'number') ? renderCfg.camera.yaw : 45;
const camPitchDeg = (renderCfg && renderCfg.camera && typeof renderCfg.camera.pitch === 'number') ? renderCfg.camera.pitch : 36;

export const CAMERA_YAW = THREE.MathUtils.degToRad(camYawDeg);
export const CAMERA_PITCH = THREE.MathUtils.degToRad(camPitchDeg);

export function faceFixedCamera(obj, roll = 0) {
  obj.rotation.order = 'YXZ';
  obj.rotation.y = CAMERA_YAW;
  obj.rotation.x = -CAMERA_PITCH;
  obj.rotation.z = roll;
}
