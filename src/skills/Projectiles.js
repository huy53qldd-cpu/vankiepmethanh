import * as THREE from 'three';
import { projectile as CFG } from '../data/combo.json';

// Đạn của đánh thường (Cung, Nỏ, Phi châm, Quạt lông, Mảnh ngọc):
// - Hỗ trợ bay 3D thật theo độ dốc địa hình & góc độ cao Người chơi <-> Mục tiêu atan2(dy, distXZ):
//   đứng trên dốc/bậc thang/cầu bắn xiên xuống quái dưới thấp và ngược lại!
// - Không đâm xuyên sàn dốc cao, tự lượn song song mặt dốc khi bắn tự do không khóa mục tiêu.

const STEP = 0.3;
const TREN = 0.55; // nhắm vào khoảng này của chiều cao con quái

// Phi luân (nay): bay thẳng vào mục tiêu, trúng rồi nảy sang con gần nhất còn thấy được, ưu tiên con ít bị trúng hơn.
// Một con chỉ trúng lại sau khi bánh xe đã nảy qua con khác. Hết lượt hoặc hết mục tiêu thì bay về tay, lượt về không gây sát thương.

export class Projectiles {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  add(a) {
    this.list.push({
      ...a,
      // Phi luân: a.pos là chỗ thật (bay thẳng, tính trúng), hinh là chỗ vẽ (lượn vòng cung quanh đường thẳng đó)
      ...(a.nay && { pos: a.pos.clone(), hinh: a.pos, goc: a.pos.clone(), ben: 1 }),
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
      const bay = this.fly(a, dt);
      if (a.hinh) this.luon(a);
      if (bay) continue;
      this.game.vfx.release(a.vfx);
      a.onDone?.();
      this.list.splice(i, 1);
    }
  }

  // Phi luân: lệch ngang nhiều nhất ở giữa chặng, về đúng mục tiêu ở cuối chặng; mỗi chặng lượn một bên
  luon(a) {
    const dich = a.returning ? this.game.player.pos : a.target?.pos;
    let k = 0;
    if (dich) {
      const di = Math.hypot(a.pos.x - a.goc.x, a.pos.z - a.goc.z);
      const con = Math.hypot(dich.x - a.pos.x, dich.z - a.pos.z);
      k = Math.sin((Math.PI * di) / Math.max(0.01, di + con)) * Math.min(1.5, (di + con) * 0.24) * a.ben;
    }
    const l = Math.hypot(a.dir.x, a.dir.z) || 1;
    a.hinh.set(a.pos.x + (a.dir.z / l) * k, a.pos.y, a.pos.z - (a.dir.x / l) * k);
  }

  fly(a, dt) {
    const { map, monsters, player } = this.game;
    const limit = a.maxTargets === 'all' ? Infinity : a.maxTargets || 1;
    const groundAt = (x, z) => (map?.heightAt ? map.heightAt(x, z) : 0);

    if (a.nay && !a.returning) return this.nay(a, dt);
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
          if (a.nay || m.dead || m.immune || a.hit.has(m)) continue;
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

  nay(a, dt) {
    const { map, monsters } = this.game;
    a.dem ||= new Map(); // mỗi con đã trúng mấy lần
    a.con ??= a.nay.lan;
    const tim = (tru) => {
      let hay = null;
      let diem = Infinity;
      for (const m of monsters) {
        if (m === tru || m.dead || m.immune) continue;
        const d = Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) - m.radius;
        if (d > a.nay.tam || Math.abs((m.pos.y || 0) + 1 - a.pos.y) > 3) continue;
        const x = (a.dem.get(m) || 0) * 100 + d;
        if (x >= diem || !this.game.fog.isExploredAt(m.pos.x, m.pos.z) || !map.hasLineOfSight(a.pos.x, a.pos.z, m.pos.x, m.pos.z)) continue;
        hay = m;
        diem = x;
      }
      return hay;
    };
    const chang = () => {
      a.goc.copy(a.pos);
      a.ben *= -1;
    };
    const ve = () => {
      chang();
      a.returning = true;
      return true;
    };
    // Mục tiêu chết trước khi bánh xe tới: đổi con khác, không mất lượt nảy
    if (a.target && (a.target.dead || a.target.immune)) {
      a.target = tim(null);
      if (!a.target) return ve();
    }
    for (let go = a.speed * dt; go > 0; go -= STEP) {
      const s = Math.min(go, STEP);
      const t = a.target;
      if (t) {
        const y = (t.pos.y || 0) + Math.min(1.4, Math.max(0.6, (t.height || 1.35) * TREN));
        a.dir.set(t.pos.x - a.pos.x, y - a.pos.y, t.pos.z - a.pos.z);
        if (a.dir.lengthSq() > 1e-6) a.dir.normalize();
      }
      a.pos.addScaledVector(a.dir, s);
      a.left -= s;
      const day = (map?.heightAt ? map.heightAt(a.pos.x, a.pos.z) : 0) + 0.34;
      if (a.pos.y < day) a.pos.y = day;
      if (a.left <= 0 || map.isWallAt(a.pos.x, a.pos.z)) return ve();
      // Chưa nhắm con nào thì chạm con đầu tiên trên đường bay
      const m = t || monsters.find((x) => !x.dead && !x.immune && Math.hypot(x.pos.x - a.pos.x, x.pos.z - a.pos.z) <= x.radius + a.width / 2 && Math.abs((x.pos.y || 0) + 0.8 - a.pos.y) < 1.8);
      if (!m || Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) > m.radius + a.width / 2) continue;
      const lan = a.dem.get(m) || 0;
      a.onHit(m, a.dir, a.dem.size === 0, lan);
      a.dem.set(m, lan + 1);
      if (a.cham) a.cham.lan++;
      if (a.con-- <= 0) return ve();
      a.target = tim(m);
      if (!a.target) return ve();
      a.left = a.nay.tam * 2;
      chang();
    }
    return true;
  }
}
