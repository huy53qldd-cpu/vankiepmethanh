import * as THREE from 'three';
import { projectile as CFG } from '../data/combo.json';

// Đạn của đánh thường (cung gỗ, mảnh ngọc tàn phiến): bay thẳng, bám nhẹ mục tiêu (GDD 9.2), chạm tường hoặc hết tầm thì tắt.
// Hiệu ứng đạn là hiệu ứng DUY TRÌ và BÁM: đọc pos và dir đang thay đổi; nhịp fade chạy khi game gọi release.

const STEP = 0.3; // m, mỗi lần dò va chạm

export class Projectiles {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  // a: { pos, dir, speed, range, width, maxTargets, target, vfx, onHit(quái, hướng, có phải con đầu không) }
  add(a) {
    this.list.push({ ...a, left: a.range, hit: new Set() });
  }

  clear() {
    for (const a of this.list) this.game.vfx.stop(a.vfx);
    this.list.length = 0;
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (this.fly(a, dt)) continue;
      this.game.vfx.release(a.vfx);
      this.list.splice(i, 1);
    }
  }

  // Trả về false khi đạn tắt
  fly(a, dt) {
    const { map, monsters } = this.game;
    const t = a.target;
    if (t && !t.dead && !a.hit.has(t)) {
      const yaw = Math.atan2(a.dir.x, a.dir.z);
      const d = Math.atan2(t.pos.x - a.pos.x, t.pos.z - a.pos.z) - yaw;
      const most = THREE.MathUtils.degToRad(CFG.turn) * dt;
      const turn = yaw + THREE.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -most, most);
      a.dir.set(Math.sin(turn), 0, Math.cos(turn));
    }
    a.pos.y += (CFG.height - a.pos.y) * (1 - Math.exp(-dt * 8));
    for (let go = a.speed * dt; go > 0; go -= STEP) {
      const s = Math.min(go, STEP, a.left);
      a.pos.addScaledVector(a.dir, s);
      a.left -= s;
      if (map.isWallAt(a.pos.x, a.pos.z)) return false;
      for (const m of monsters) {
        if (m.dead || m.immune || a.hit.has(m)) continue;
        if (Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) > m.radius + a.width / 2) continue;
        a.hit.add(m);
        a.onHit(m, a.dir, a.hit.size === 1);
        if (a.hit.size >= a.maxTargets) return false;
      }
      if (a.left <= 0) return false;
    }
    return true;
  }
}
