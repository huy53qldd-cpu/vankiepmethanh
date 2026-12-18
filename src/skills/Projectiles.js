import * as THREE from 'three';
import { projectile as CFG } from '../data/combo.json';

// Đạn của đánh thường (Cung, Nỏ, Phi châm, Quạt lông, Mảnh ngọc):
// - Hỗ trợ bay 3D thật theo độ dốc địa hình & góc độ cao Người chơi <-> Mục tiêu atan2(dy, distXZ):
//   đứng trên dốc/bậc thang/cầu bắn xiên xuống quái dưới thấp và ngược lại!
// - Không đâm xuyên sàn dốc cao, tự lượn song song mặt dốc khi bắn tự do không khóa mục tiêu.

const STEP = 0.3;

export class Projectiles {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  add(a) {
    this.list.push({
      ...a,
      hasAimPitch: Math.abs(a.dir.y) > 0.015 || !!a.target,
      left: a.range,
      hit: new Set(),
      returning: false,
      returnT: 0,
    });
  }

  clear() {
    for (const a of this.list) {
      this.game.vfx.stop(a.vfx);
      a.onDone?.();
    }
    this.list.length = 0;
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (this.fly(a, dt)) continue;
      this.game.vfx.release(a.vfx);
      a.onDone?.();
      this.list.splice(i, 1);
    }
  }

  fly(a, dt) {
    const { map, monsters, player } = this.game;
    const limit = a.maxTargets === 'all' ? Infinity : a.maxTargets || 1;
    const groundAt = (x, z) => (map?.heightAt ? map.heightAt(x, z) : 0);

    if (a.returning) {
      a.returnT += dt;
      if (a.returnT > 2.5) return false;
      const targetY = (player.pos.y || 0) + CFG.height;
      const dx = player.pos.x - a.pos.x;
      const dy = targetY - a.pos.y;
      const dz = player.pos.z - a.pos.z;
      const distXZ = Math.hypot(dx, dz);
      const dist3D = Math.hypot(dx, dy, dz);
      if (distXZ <= 0.65) return false;
      a.dir.set(dx / dist3D, dy / dist3D, dz / dist3D);
      const retSpeed = a.speed * 1.15;
      for (let go = Math.min(dist3D, retSpeed * dt); go > 0; go -= STEP) {
        const s = Math.min(go, STEP);
        a.pos.addScaledVector(a.dir, s);
        const minY = groundAt(a.pos.x, a.pos.z) + 0.35;
        if (a.pos.y < minY) a.pos.y = minY;
        for (const m of monsters) {
          if (m.dead || m.immune || a.hit.has(m)) continue;
          if (Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) > m.radius + a.width / 2) continue;
          const mobCenterY = (m.pos.y || 0) + (m.height || 1.4) * 0.5;
          if (Math.abs(a.pos.y - mobCenterY) > (m.height || 1.4) * 0.72 + 0.65) continue;
          a.hit.add(m);
          a.onHit(m, a.dir, false);
        }
        if (Math.hypot(player.pos.x - a.pos.x, player.pos.z - a.pos.z) <= 0.65) return false;
      }
      return true;
    }

    const t = a.target;
    if (t && !t.dead && !a.hit.has(t)) {
      const yaw = Math.atan2(a.dir.x, a.dir.z);
      const dx = t.pos.x - a.pos.x;
      const dz = t.pos.z - a.pos.z;
      const distXZ = Math.max(0.5, Math.hypot(dx, dz));
      const aimY = (t.pos.y || 0) + Math.min(1.4, Math.max(0.6, (t.height || 1.35) * 0.55));
      const wantPitch = THREE.MathUtils.clamp(Math.atan2(aimY - a.pos.y, distXZ), -0.68, 0.68);
      const curPitch = Math.asin(THREE.MathUtils.clamp(a.dir.y, -0.95, 0.95));
      const nextPitch = curPitch + (wantPitch - curPitch) * Math.min(1, dt * 12);
      const d = Math.atan2(dx, dz) - yaw;
      const most = THREE.MathUtils.degToRad(CFG.turn) * dt;
      const turn = yaw + THREE.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -most, most);
      const cosP = Math.cos(nextPitch);
      a.dir.set(Math.sin(turn) * cosP, Math.sin(nextPitch), Math.cos(turn) * cosP).normalize();
    } else if (!a.hasAimPitch) {
      const wantY = groundAt(a.pos.x, a.pos.z) + CFG.height;
      a.pos.y += (wantY - a.pos.y) * (1 - Math.exp(-dt * 10));
    }

    for (let go = a.speed * dt; go > 0; go -= STEP) {
      const s = Math.min(go, STEP, a.left);
      a.pos.addScaledVector(a.dir, s);
      const gy = groundAt(a.pos.x, a.pos.z);
      if (a.pos.y < gy + 0.34) {
        a.pos.y = gy + 0.34;
        if (a.dir.y < 0) {
          a.dir.y = 0;
          a.dir.normalize();
        }
      }
      a.left -= s;
      if (map.isWallAt(a.pos.x, a.pos.z)) {
        if (!a.boomerang) return false;
        a.pos.addScaledVector(a.dir, -s);
        a.returning = true;
        a.hit.clear();
        return true;
      }
      for (const m of monsters) {
        if (m.dead || m.immune || a.hit.has(m)) continue;
        if (Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) > m.radius + a.width / 2) continue;
        const mobCenterY = (m.pos.y || 0) + (m.height || 1.4) * 0.5;
        if (Math.abs(a.pos.y - mobCenterY) > (m.height || 1.4) * 0.72 + 0.65) continue;
        a.hit.add(m);
        a.onHit(m, a.dir, a.hit.size === 1);
        if (a.hit.size >= limit) return false;
      }
      if (a.left <= 0) {
        if (!a.boomerang) return false;
        a.returning = true;
        a.hit.clear();
        return true;
      }
    }
    return true;
  }
}
