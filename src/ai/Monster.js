import * as THREE from 'three';
import { makeModel } from '../render/models.js';

// Quái thường (GDD 2.2, 2.5). Hành vi theo trường "ai" trong monsters.json:
// - melee_charger (Hổ xám): đuổi theo, tới gần thì dừng, hiện vòng cảnh báo đường thẳng, rồi vồ theo đường đó.
// - ranged_caster (Tinh linh cây): giữ khoảng cách, đặt vòng cảnh báo tròn dưới chân người chơi, rễ trồi lên.
// Đòn chỉ trúng nếu người chơi còn đứng trong vùng cảnh báo lúc đòn đánh xuống → né bằng cách chạy ra.

const tmp = new THREE.Vector3();

export class Monster {
  constructor(def, element, pos, game) {
    this.def = def;
    this.game = game;
    this.element = element;
    this.radius = def.radius;
    this.maxHp = def.stats.hp;
    this.hp = this.maxHp;
    this.stats = def.stats;
    this.attack = def.attacks[0];
    const model = makeModel(def.model, def.scale);
    this.obj = model.root;
    this.parts = model.parts;
    this.flashMats = model.flashMats;
    this.baseEmissive = this.flashMats.map((m) => m.emissive.clone());
    this.obj.position.copy(pos);
    // Chiều cao thân (m), đo từ model; truyền cho VFX qua ctx.range (hào quang, phá giáp, quái chết)
    this.height = new THREE.Box3().setFromObject(this.obj).max.y - pos.y;
    this.obj.rotation.y = game.rng.range(0, Math.PI * 2);
    this.home = pos.clone();
    game.scene.add(this.obj);

    this.state = 'idle';
    this.stateT = 0;
    this.cooldown = game.rng.range(0.5, this.attack.cooldown);
    this.aggro = false;
    this.flashT = 0;
    this.dead = false;
    this.removeT = 0;
    this.armorMul = 1;
    this.armorBreakT = 0;
    this.armorBreakVfx = null;
    this.strike = null;
    this.warnVfx = null;
    this.walkT = game.rng.range(0, 10);
    this.velocity = new THREE.Vector3();
  }

  get pos() {
    return this.obj.position;
  }

  // Cho công thức sát thương
  get combat() {
    return {
      armor: this.stats.armor,
      magicResist: this.stats.magicResist,
      element: this.element,
      armorMul: this.armorMul,
    };
  }

  takeHit(amount) {
    if (this.dead) return;
    this.hp -= amount;
    this.flashT = 0.12;
    this.aggro = true;
    if (this.hp <= 0) this.die();
  }

  applyArmorBreak(value, duration) {
    this.armorMul = 1 - value;
    this.armorBreakT = duration;
    const vfx = this.game.vfx;
    if (this.armorBreakVfx && vfx.isAlive(this.armorBreakVfx)) vfx.refresh(this.armorBreakVfx);
    else
      this.armorBreakVfx = vfx.play('hieu_ung_kim', {
        element: 'kim',
        origin: this.obj.position,
        radius: this.radius,
        range: this.height,
      });
  }

  die() {
    this.dead = true;
    this.hp = 0;
    this.cancelAttack();
    if (this.armorBreakVfx) this.game.vfx.release(this.armorBreakVfx);
    this.game.vfx.play('quai_chet', {
      element: this.game.mapElement,
      origin: this.obj.position.clone(),
      direction: tmp.subVectors(this.obj.position, this.game.player.pos).setY(0).normalize(),
      radius: this.radius,
      range: this.height,
    });
    this.removeT = 0.35;
  }

  cancelAttack() {
    if (this.warnVfx) {
      this.game.vfx.release(this.warnVfx);
      this.warnVfx = null;
    }
    this.strike = null;
  }

  canSeePlayer(dist) {
    const p = this.game.player.pos;
    if (dist > this.stats.aggroRange && !this.aggro) return false;
    return this.game.map.hasLineOfSight(this.pos.x, this.pos.z, p.x, p.z);
  }

  faceTowards(x, z, dt, speed = 10) {
    const target = Math.atan2(x - this.pos.x, z - this.pos.z);
    let d = target - this.obj.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.obj.rotation.y += d * Math.min(1, speed * dt);
  }

  moveTowards(x, z, speed, dt) {
    tmp.set(x - this.pos.x, 0, z - this.pos.z);
    const len = tmp.length();
    if (len < 0.01) return;
    tmp.multiplyScalar(1 / len);
    this.velocity.lerp(tmp.multiplyScalar(speed), Math.min(1, dt * 8));
  }

  update(dt) {
    const g = this.game;
    if (this.dead) {
      this.removeT -= dt;
      const s = Math.max(0.01, this.removeT / 0.35);
      this.obj.scale.setScalar(this.def.scale * s);
      return this.removeT > 0;
    }

    // Hết phá giáp
    if (this.armorBreakT > 0) {
      this.armorBreakT -= dt;
      if (this.armorBreakT <= 0) {
        this.armorMul = 1;
        if (this.armorBreakVfx) g.vfx.release(this.armorBreakVfx);
        this.armorBreakVfx = null;
      }
    }

    // Chớp trắng khi trúng đòn (GDD 11.2)
    if (this.flashT > 0) {
      this.flashT -= dt;
      const k = Math.max(0, this.flashT / 0.12);
      this.flashMats.forEach((m, i) => m.emissive.copy(this.baseEmissive[i]).lerp(WHITE, k));
    }

    const p = g.player.pos;
    const dx = p.x - this.pos.x;
    const dz = p.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    this.cooldown -= dt;
    this.stateT += dt;
    this.velocity.multiplyScalar(Math.max(0, 1 - dt * 6));

    const playerAlive = !g.player.dead;
    if (!this.aggro && playerAlive && dist <= this.stats.aggroRange && this.canSeePlayer(dist)) this.aggro = true;
    if (this.aggro && (!playerAlive || Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > this.stats.leashRange)) {
      this.aggro = false;
      this.cancelAttack();
      this.state = 'return';
    }

    const atk = this.attack;
    switch (this.state) {
      case 'idle':
      case 'chase':
      case 'return': {
        if (this.aggro) {
          this.state = 'chase';
          const sees = this.canSeePlayer(dist);
          if (this.def.ai === 'ranged_caster') {
            const [near, far] = this.def.keepDistance;
            if (!sees || dist > far) this.moveTowards(p.x, p.z, this.stats.moveSpeed, dt);
            else if (dist < near) this.moveTowards(this.pos.x - dx, this.pos.z - dz, this.stats.moveSpeed, dt);
            this.faceTowards(p.x, p.z, dt);
            if (sees && dist <= atk.triggerRange && this.cooldown <= 0) this.startAttack(p);
          } else {
            if (dist > atk.triggerRange * 0.8 || !sees) this.moveTowards(p.x, p.z, this.stats.moveSpeed, dt);
            this.faceTowards(p.x, p.z, dt);
            if (sees && dist <= atk.triggerRange && this.cooldown <= 0) this.startAttack(p);
          }
        } else if (this.state === 'return') {
          const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
          if (hd < 0.5) this.state = 'idle';
          else {
            this.moveTowards(this.home.x, this.home.z, this.stats.moveSpeed, dt);
            this.faceTowards(this.home.x, this.home.z, dt);
          }
          this.hp = Math.min(this.maxHp, this.hp + this.maxHp * dt * 0.5);
        }
        break;
      }
      case 'windup': {
        // Đứng yên trong lúc hiện vòng cảnh báo
        if (this.stateT >= atk.warningTime) this.doStrike();
        break;
      }
      case 'recover': {
        if (this.stateT >= atk.recover) this.state = 'chase';
        break;
      }
      case 'lunge': {
        const s = this.strike;
        const t = Math.min(1, this.stateT / 0.15);
        this.pos.x = s.from.x + (s.to.x - s.from.x) * t;
        this.pos.z = s.from.z + (s.to.z - s.from.z) * t;
        if (t >= 1) {
          this.state = 'recover';
          this.stateT = 0;
        }
        break;
      }
    }

    if (this.state !== 'lunge') {
      this.pos.addScaledVector(this.velocity, dt);
    }
    g.map.resolveCircle(this.pos, this.radius);

    // Dáng đi tạm
    const sp = this.velocity.length();
    this.walkT += dt * sp * 3;
    if (this.parts.legs) {
      this.parts.legs.forEach((l, i) => (l.rotation.x = Math.sin(this.walkT + (i % 2) * Math.PI) * 0.5 * Math.min(1, sp)));
    }
    if (this.parts.crown) {
      this.parts.crown.rotation.y += dt * (this.state === 'windup' ? 6 : 0.5);
    }
    return true;
  }

  startAttack(p) {
    const atk = this.attack;
    const g = this.game;
    this.state = 'windup';
    this.stateT = 0;
    this.cooldown = atk.cooldown;
    this.velocity.set(0, 0, 0);
    const timing = { charge: atk.warningTime * 1000, burst: 100, fade: 150 };
    if (atk.shape.type === 'line') {
      const dir = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z).normalize();
      this.obj.rotation.y = Math.atan2(dir.x, dir.z);
      // Đường vồ dừng trước tường
      const len = g.map.castRay(this.pos.x, this.pos.z, dir.x, dir.z, atk.range);
      this.strike = {
        kind: 'line',
        origin: this.pos.clone(),
        dir,
        len,
        width: atk.shape.width,
      };
      this.warnVfx = g.vfx.play(atk.warningVfx, {
        origin: this.pos.clone(),
        direction: dir,
        radius: atk.shape.width / 2,
        range: len + this.radius,
        timing,
      });
    } else {
      const center = new THREE.Vector3(p.x, 0, p.z);
      this.strike = { kind: 'circle', center, radius: atk.shape.radius };
      this.warnVfx = g.vfx.play(atk.warningVfx, {
        targetPoint: center,
        origin: center,
        radius: atk.shape.radius,
        timing,
      });
    }
  }

  doStrike() {
    const g = this.game;
    const atk = this.attack;
    const s = this.strike;
    this.warnVfx = null; // vòng cảnh báo tự chuyển sang bùng nổ / tan theo timing
    if (!s) {
      this.state = 'chase';
      return;
    }
    const p = g.player.pos;
    const pr = g.player.radius;
    let hit = false;
    if (s.kind === 'line') {
      // Người chơi còn trong hình chữ nhật cảnh báo không?
      const rx = p.x - s.origin.x;
      const rz = p.z - s.origin.z;
      const along = rx * s.dir.x + rz * s.dir.z;
      const side = Math.abs(rx * s.dir.z - rz * s.dir.x);
      hit = along >= -pr && along <= s.len + this.radius + pr && side <= s.width / 2 + pr;
      const stop = Math.max(0, s.len - this.radius * 0.5);
      this.strike.from = this.pos.clone();
      this.strike.to = s.origin.clone().addScaledVector(s.dir, stop);
      this.state = 'lunge';
      this.stateT = 0;
      g.vfx.play(atk.vfxId, {
        element: this.game.mapElement,
        origin: this.strike.to.clone(),
        direction: s.dir,
        angle: 90,
        range: 1.2,
        radius: 1,
      });
    } else {
      hit = Math.hypot(p.x - s.center.x, p.z - s.center.z) <= s.radius + pr * 0.5;
      this.state = 'recover';
      this.stateT = 0;
      g.vfx.play(atk.vfxId, { targetPoint: s.center, origin: s.center, radius: s.radius });
    }
    if (hit) g.damagePlayer(this, atk);
    this.strike = s.kind === 'line' ? this.strike : null;
  }

  dispose() {
    this.cancelAttack();
    if (this.armorBreakVfx) this.game.vfx.release(this.armorBreakVfx);
    this.obj.removeFromParent();
    this.obj.traverse((o) => {
      if (o.material) o.material.dispose();
    });
  }
}

const WHITE = new THREE.Color(1, 1, 1);
