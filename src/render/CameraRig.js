import * as THREE from 'three';

// Camera chéo từ trên cao, luôn nhìn theo một mục tiêu (nhân vật).
// pitch: góc nghiêng so với mặt đất; yaw: góc xoay quanh trục đứng.
// Rung màn hình: setShake(0..1) mỗi khung, độ lệch tối đa shakeMaxOffset mét.
export class CameraRig {
  constructor(cfg, shakeMaxOffset = 0.35) {
    this.cfg = cfg;
    this.shakeMaxOffset = shakeMaxOffset;
    this.camera = new THREE.PerspectiveCamera(cfg.fov, 16 / 9, cfg.near, cfg.far);
    this.focus = new THREE.Vector3();
    this.offset = new THREE.Vector3();
    this.target = null;
    this.shake = 0;
    this.zoom = 1; // độ xa hiện tại, trượt dần tới zoomTo
    this.zoomTo = 1;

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
    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-2.5 * dt));
    this.camera.position.copy(this.focus).addScaledVector(this.offset, this.zoom);
    this.camera.lookAt(this.focus);
    if (this.shake > 0) {
      const s = this.shake * this.shake * this.shakeMaxOffset;
      this.camera.position.x += (Math.random() * 2 - 1) * s;
      this.camera.position.y += (Math.random() * 2 - 1) * s;
      this.camera.position.z += (Math.random() * 2 - 1) * s;
    }
  }
}
