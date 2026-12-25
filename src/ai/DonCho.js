import * as THREE from 'three';

// Đòn tròn hẹn giờ: hiện vòng cảnh báo rồi mới đánh xuống. Dùng cho quái nổ tung, độn thổ, bắn loạt và chiêu riêng của boss.
// Các vòng cùng một lần ra chiêu dùng chung "cast": dính một vòng thì trong HIT_GAP giây không dính vòng khác của chiêu đó.

const HIT_GAP = 0.55;

export class DonCho {
  constructor(game) {
    this.game = game;
    this.list = [];
  }

  // o: { owner, atk, x, z, radius, delay (giây chờ trước khi hiện cảnh báo), cast, onStrike }
  add(o) {
    this.list.push({ delay: 0, cast: {}, ...o, center: null, t: 0, warn: null });
  }

  count(atkId) {
    let n = 0;
    for (const d of this.list) if (d.atk.id === atkId) n++;
    return n;
  }

  update(dt) {
    const g = this.game;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i];
      if (!d.center) {
        if ((d.delay -= dt) > 0) continue;
        d.center = new THREE.Vector3(d.x, g.map.heightAt ? g.map.heightAt(d.x, d.z) : 0, d.z);
        d.t = d.atk.warningTime;
        d.warn = g.vfx.play(d.atk.warningVfx, {
          element: d.owner.element,
          origin: d.center,
          targetPoint: d.center,
          radius: d.radius,
          timing: { charge: d.atk.warningTime * 1000, burst: 100, fade: 150 },
        });
        continue;
      }
      if ((d.t -= dt) > 0) continue;
      this.list.splice(i, 1);
      g.vfx.play(d.atk.vfxId, { element: d.owner.element, origin: d.center, targetPoint: d.center, radius: d.radius, essential: true });
      d.onStrike?.(d.center);
      const p = g.player.pos;
      if (g.player.dead || g.time < (d.cast.until || 0)) continue;
      if (Math.abs((p.y || 0) - d.center.y) > 3 || Math.hypot(p.x - d.center.x, p.z - d.center.z) > d.radius + g.player.radius * 0.5) continue;
      d.cast.until = g.time + HIT_GAP;
      g.damagePlayer(d.owner, d.atk);
    }
  }

  // Quả bầu: nuốt mọi đòn sắp giáng xuống trong vùng, kể cả vòng còn chờ tới lượt hiện. Trả về các tâm đã nuốt
  nuot(x, z, r) {
    const nuot = [];
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i];
      if (Math.hypot(d.x - x, d.z - z) > r) continue;
      if (d.warn) this.game.vfx.release(d.warn);
      if (d.center) nuot.push(d.center);
      this.list.splice(i, 1);
    }
    return nuot;
  }

  // Bỏ hết, hoặc chỉ bỏ đòn của một con
  clear(owner = null) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i];
      if (owner && d.owner !== owner) continue;
      if (d.warn) this.game.vfx.release(d.warn);
      this.list.splice(i, 1);
    }
  }
}
