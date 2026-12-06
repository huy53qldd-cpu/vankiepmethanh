import * as THREE from 'three';

// Điều khiển nhân vật: đọc hướng từ joystick / bàn phím, đổi sang hướng trên mặt đất
// theo góc camera (đẩy lên = đi vào sâu màn hình), tăng tốc mượt, quay mặt theo hướng đi.

const tmpFwd = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const wish = new THREE.Vector3();

export class Player {
  constructor(object3d, cfg, parts = {}) {
    this.obj = object3d;
    this.cfg = cfg;
    this.parts = parts;
    this.velocity = new THREE.Vector3();
    this.walkPhase = 0;
  }

  update(dt, input, camera) {
    // Trục của camera chiếu xuống mặt đất
    camera.getWorldDirection(tmpFwd);
    tmpFwd.y = 0;
    tmpFwd.normalize();
    tmpRight.crossVectors(tmpFwd, THREE.Object3D.DEFAULT_UP).normalize();

    let ix = input.x;
    let iy = input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }
    wish.copy(tmpRight).multiplyScalar(ix).addScaledVector(tmpFwd, iy).multiplyScalar(this.cfg.moveSpeed);

    // Tiến dần tới vận tốc mong muốn
    const k = 1 - Math.exp(-this.cfg.accel * dt);
    this.velocity.lerp(wish, k);
    this.obj.position.addScaledVector(this.velocity, dt);

    // Không đi ra ngoài sân thử (tường thật có ở việc 1.3)
    const p = this.obj.position;
    const r = Math.hypot(p.x, p.z);
    if (r > this.cfg.boundsRadius) {
      p.x *= this.cfg.boundsRadius / r;
      p.z *= this.cfg.boundsRadius / r;
    }

    // Quay mặt theo hướng đi (mặt nhân vật là trục +Z)
    const speed = this.velocity.length();
    if (speed > 0.2) {
      const targetYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let d = targetYaw - this.obj.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.obj.rotation.y += d * (1 - Math.exp(-this.cfg.turnSpeed * dt));
    }

    // Nhún bước tạm (chưa có animation thật)
    const body = this.parts.body;
    if (body) {
      const t = speed / this.cfg.moveSpeed;
      this.walkPhase += dt * 12 * t;
      this.obj.children.forEach((c) => {
        if (c.userData.baseY === undefined) c.userData.baseY = c.position.y;
        c.position.y = c.userData.baseY + Math.abs(Math.sin(this.walkPhase)) * 0.08 * t;
      });
      body.rotation.x = 0.12 * t;
    }
  }
}
