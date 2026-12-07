import * as THREE from 'three';

// Nhân vật người chơi: di chuyển theo joystick / bàn phím (hướng theo góc camera),
// va chạm tường, máu, hướng nhìn. Model tạm lấy từ render/models.js.

const tmpFwd = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const wish = new THREE.Vector3();

export class Player {
  constructor(model, cfg) {
    this.obj = model.root;
    this.parts = model.parts;
    this.flashMats = model.flashMats;
    this.cfg = cfg;
    this.radius = cfg.radius;
    this.element = cfg.element;
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.dead = false;
    this.potions = 0;
    this.bonusPct = 0; // % tăng công (kho báu)
    this.velocity = new THREE.Vector3();
    this.walkPhase = 0;
    this.lockFacingT = 0;
    this.hurtT = 0;
  }

  get pos() {
    return this.obj.position;
  }

  get facing() {
    return this.obj.rotation.y;
  }

  get combat() {
    return { atk: this.cfg.atk, bonusPct: this.bonusPct, element: this.element, armor: this.cfg.armor, magicResist: this.cfg.magicResist };
  }

  getFacing(out) {
    return out.set(Math.sin(this.obj.rotation.y), 0, Math.cos(this.obj.rotation.y));
  }

  // Quay ngay về hướng đánh và giữ hướng đó một lúc
  faceInstant(dir, hold = 0.25) {
    this.obj.rotation.y = Math.atan2(dir.x, dir.z);
    this.lockFacingT = hold;
  }

  takeDamage(amount) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtT = 0.15;
    if (this.hp <= 0) this.dead = true;
  }

  reset(x, z) {
    this.hp = this.maxHp;
    // Bản thử chưa có làng để mua: mỗi lượt có ít nhất số bình khởi đầu
    this.potions = Math.max(this.potions, this.cfg.potionHp.start);
    this.dead = false;
    this.velocity.set(0, 0, 0);
    this.obj.position.set(x, 0, z);
    this.obj.rotation.set(0, 0, 0);
  }

  update(dt, input, camera, map) {
    if (this.lockFacingT > 0) this.lockFacingT -= dt;

    camera.getWorldDirection(tmpFwd);
    tmpFwd.y = 0;
    tmpFwd.normalize();
    tmpRight.crossVectors(tmpFwd, THREE.Object3D.DEFAULT_UP).normalize();

    let ix = this.dead ? 0 : input.x;
    let iy = this.dead ? 0 : input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }
    wish.copy(tmpRight).multiplyScalar(ix).addScaledVector(tmpFwd, iy).multiplyScalar(this.cfg.moveSpeed);

    const k = 1 - Math.exp(-this.cfg.accel * dt);
    this.velocity.lerp(wish, k);
    this.obj.position.addScaledVector(this.velocity, dt);
    if (map) map.resolveCircle(this.obj.position, this.radius);

    const speed = this.velocity.length();
    if (speed > 0.2 && this.lockFacingT <= 0) {
      const targetYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let d = targetYaw - this.obj.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.obj.rotation.y += d * (1 - Math.exp(-this.cfg.turnSpeed * dt));
    }

    // Nhún bước tạm (chưa có animation thật)
    const t = Math.min(1, speed / this.cfg.moveSpeed);
    this.walkPhase += dt * 12 * t;
    for (const c of this.obj.children) {
      if (c.userData.baseY === undefined) c.userData.baseY = c.position.y;
      c.position.y = c.userData.baseY + Math.abs(Math.sin(this.walkPhase)) * 0.08 * t;
    }
    if (this.parts.body) this.parts.body.rotation.x = 0.12 * t;

    // Chém: vung kiếm nhanh khi đang khóa hướng đánh
    if (this.parts.blade) {
      const swingK = this.lockFacingT > 0 ? Math.sin((this.lockFacingT / 0.25) * Math.PI) : 0;
      this.parts.blade.rotation.y = swingK * 1.2;
    }

    // Đỏ lên khi bị đánh; ngã xuống khi chết
    if (this.hurtT > 0) this.hurtT -= dt;
    const hk = Math.max(0, this.hurtT / 0.15);
    for (const m of this.flashMats) m.emissive.setRGB(hk * 0.8, 0, 0);
    this.obj.rotation.x = this.dead ? -Math.PI / 2 * 0.9 : 0;
  }
}
