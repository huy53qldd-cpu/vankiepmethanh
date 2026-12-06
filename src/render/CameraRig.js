import * as THREE from 'three';

// Camera chéo từ trên cao, luôn nhìn theo một mục tiêu (nhân vật).
// pitch: góc nghiêng so với mặt đất; yaw: góc xoay quanh trục đứng.
export class CameraRig {
  constructor(cfg) {
    this.cfg = cfg;
    this.camera = new THREE.PerspectiveCamera(cfg.fov, 16 / 9, cfg.near, cfg.far);
    this.focus = new THREE.Vector3();
    this.offset = new THREE.Vector3();
    this.target = null;

    const pitch = THREE.MathUtils.degToRad(cfg.pitch);
    const yaw = THREE.MathUtils.degToRad(cfg.yaw);
    const horiz = Math.cos(pitch) * cfg.distance;
    this.offset.set(Math.sin(yaw) * horiz, Math.sin(pitch) * cfg.distance, Math.cos(yaw) * horiz);
    this.snap();
  }

  follow(object3d) {
    this.target = object3d;
    this.snap();
  }

  snap() {
    if (this.target) this.focus.copy(this.target.position);
    this.camera.position.copy(this.focus).add(this.offset);
    this.camera.lookAt(this.focus);
  }

  setAspect(w, h) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    if (!this.target) return;
    const k = 1 - Math.exp(-this.cfg.followLerp * dt);
    this.focus.lerp(this.target.position, k);
    this.camera.position.copy(this.focus).add(this.offset);
    this.camera.lookAt(this.focus);
  }
}
