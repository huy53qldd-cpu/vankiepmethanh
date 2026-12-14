import * as THREE from 'three';
import subWeapons from '../data/skills/sub_weapons.json';
import { computeDamage } from '../combat/damage.js';

// Skill vũ khí phụ (GDD 4.4, 5.2; việc 3.11). Số liệu: src/data/skills/sub_weapons.json (từ docs/BangSkill.xlsx).
// Một nút skill cạnh nút Đánh: tốn MP theo cảnh giới, có hồi chiêu. Hiệu ứng hình tạm, chờ AI VFX.
// Boss không bị kéo, choáng, trói (GDD 5.5 mục 4: khống chế cứng thành làm chậm, chưa làm).

export const SUBS = Object.fromEntries((subWeapons.data || subWeapons).map((s) => [s.id, s]));
const REALM_KEY = ['dan_linh', 'tu_khi', 'ngung_than', 'hoa_dao', 'chan_tien'];
const tmp = new THREE.Vector3();

export class SubSkill {
  constructor(game) {
    this.game = game;
    this.cd = 0;
    this.traps = []; // Hình nhân thế mạng đang đặt
    this.effects = []; // việc chạy theo thời gian: { t, tick(dt) → false thì xong }
  }

  get skill() {
    return SUBS[this.game.sub] || null;
  }

  get cost() {
    const s = this.skill;
    if (!s) return 0;
    return s.mpCost[REALM_KEY[this.game.realm.realm]] ?? s.mpCost.tu_khi;
  }

  get ready() {
    return !!this.skill && this.cd <= 0 && this.game.player.mp >= this.cost && !this.game.player.dead;
  }

  reset() {
    const p = this.game.player;
    p.guard = null;
    p.hidden = 0;
    p.ambush = 0;
    this.cd = 0;
    for (const t of this.traps) this.game.vfx.release(t.vfx);
    this.traps = [];
    this.effects = [];
  }

  // Quái thường và tinh anh gần một điểm (bỏ boss)
  near(x, z, r, withBoss = false) {
    return this.game.monsters.filter((m) => !m.dead && !m.immune && (withBoss || !m.boss) && Math.hypot(m.pos.x - x, m.pos.z - z) <= r + m.radius);
  }

  hurt(list, coef) {
    const g = this.game;
    const s = this.skill;
    const me = g.player.combat;
    for (const m of list) {
      if (m.dead) continue;
      const { amount, crit } = computeDamage(me, coef, s.damageType || 'physical', m.combat);
      m.takeHit(amount);
      g.ui.damageNumber(m.pos, amount, `${s.damageType || 'physical'}${crit ? ' crit' : ''}`);
      const hitY = Math.min(1.85, Math.max(0.62, (m.radius || 0.6) * (m.boss ? 1.15 : 1.05)));
      g.vfx.play('tia_trung_don', {
        element: me.element,
        origin: new THREE.Vector3(m.pos.x, hitY, m.pos.z),
        direction: g.player.getFacing(new THREE.Vector3()),
        kind: (s.damageType || 'physical') === 'magic' ? 'magic' : s.id === 'ds_dg' || s.id === 'xt_pt' ? 'pierce' : 'blunt',
      });
      m.status.onBasicHit(me.element, me, s.elementProcChance ?? 0.5);
    }
    if (list.length) g.player.stir();
  }

  fx(at, radius, opts = {}) {
    const g = this.game;
    return g.vfx.play(this.skill.vfxId, { element: g.player.attackElement, origin: at.clone(), direction: g.player.getFacing(new THREE.Vector3()), radius, range: radius, ...opts });
  }

  // Kéo quái về điểm (x, z), tới nơi thì choáng stun giây
  pullAll(list, x, z, { time = 0.6, stun = 0, stop = 1.2 } = {}) {
    for (const m of list) {
      if (m.boss) continue;
      const d = Math.hypot(m.pos.x - x, m.pos.z - z);
      m.pull = { x, z, stop, t: time, speed: Math.max(4, d / time), stun: m.elite ? stun / 2 : stun };
      if (!m.aggro) m.wake?.();
    }
  }

  use(moveDir) {
    const g = this.game;
    const s = this.skill;
    if (!this.ready) {
      if (s && this.cd <= 0 && !g.player.dead && g.player.mp < this.cost) {
        g.ui.mpShort?.();
        return this.fail(`Không đủ MP (cần ${this.cost})`);
      }
      return false;
    }
    const p = g.player;
    const target = g.attack.findTarget(s.range || 8);
    const at = p.pos.clone();
    switch (s.id) {
      case 'ds_dg': {
        // Dao găm: lao tới quái gần nhất, 2 đòn mang hiệu ứng hành
        if (!target) return this.fail('Không có quái trong tầm');
        this.dash(tmp.set(target.pos.x - at.x, 0, target.pos.z - at.z), Math.max(0, Math.hypot(target.pos.x - at.x, target.pos.z - at.z) - target.radius - 0.4));
        const hits = s.hits || 2;
        for (let i = 0; i < hits; i++) this.later(0.12 + i * 0.18, () => this.hurt([target], s.damageCoef / hits));
        this.fx(target.pos, 1.2, { direction: tmp.clone().normalize(), targetPoint: at }); // targetPoint: chỗ đứng trước khi lao (bóng mờ)
        break;
      }
      case 'ds_kh': {
        // Khiên đồng: tăng thủ trong duration giây, quái đánh trúng bị phản hiệu ứng hành (Game.damagePlayer)
        const vfx = this.fx(at, 1.2, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: s.duration * 1000, fade: 200 } });
        p.guard = { t: s.duration, armor: s.buffValue ?? 0.6, reflect: true, vfx };
        break;
      }
      case 'ds_tv':
      case 'ps_qb': {
        // Tù và, Quả bầu: hút quái con quanh mình về phía bản thân; Quả bầu tới nơi thì choáng 1s và trúng đòn nhẹ
        const r = s.radius || 7;
        // Quả bầu không hút tinh anh, boss (sheet); Tù và tăng thủ lúc thổi
        const list = this.near(at.x, at.z, r).filter((m) => s.id !== 'ps_qb' || !m.elite);
        const stun = s.id === 'ps_qb' ? s.duration || 1 : 0;
        if (s.id === 'ds_tv' && s.buffValue) p.guard = { t: s.duration, armor: s.buffValue };
        this.pullAll(list, at.x, at.z, { time: s.id === 'ps_qb' ? 0.5 : Math.min(s.duration || 1, 1.2), stun });
        if (s.damageCoef) this.later(0.55, () => this.hurt(list, s.damageCoef));
        this.fx(at, r);
        break;
      }
      case 'xt_pt': {
        // Phi tiễn: trói 1 địch, quái con quanh nó bị hút dồn về
        if (!target) return this.fail('Không có quái trong tầm');
        this.hurt([target], s.damageCoef);
        const lockSec = target.boss ? 0.8 : target.elite ? s.duration / 2 : s.duration;
        if (!target.boss) target.ccT = Math.max(target.ccT || 0, lockSec);
        this.pullAll(this.near(target.pos.x, target.pos.z, s.radius || 5).filter((m) => m !== target), target.pos.x, target.pos.z, { time: 0.6, stop: 1.4 });
        this.fx(target.pos, s.radius || 5, { origin: target.pos, targetPoint: p.model.muzzle(new THREE.Vector3()) || at, live: true, timing: { charge: 80, burst: lockSec * 1000, fade: 300 } });
        break;
      }
      case 'xt_lc': {
        // Lôi châu: ném từ tay, nảy 2 lần trong 0.45s rồi nổ cầu sét vùng tròn
        const to = target ? target.pos.clone() : at.clone().addScaledVector(p.getFacing(tmp), s.range || 6);
        const r = s.radius || 3;
        this.fx(at, r, { targetPoint: to, timing: { charge: 450, burst: 280, fade: 420 } });
        this.later(0.45, () => {
          this.hurt(this.near(to.x, to.z, r, true), s.damageCoef);
          g.vfx.shake(0.2);
        });
        break;
      }
      case 'xt_at': {
        // Áo tơi lá: tàng hình, quái mất mục tiêu; đánh thì lộ diện, đòn đầu mạnh hơn
        p.hidden = s.duration || 3;
        p.hiddenSpeed = s.buffValue ?? 0.3;
        p.ambush = 0.5; // đòn đầu +50% (sheet: buffDesc)
        g.ui.autoAttackOff?.();
        if (p.hiddenVfx) g.vfx.release(p.hiddenVfx);
        p.hiddenVfx = this.fx(at, 1, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: (s.duration || 3) * 1000, fade: 260 } });
        break;
      }
      case 'ps_bu': {
        // Bùa: dịch chuyển theo hướng joystick (không giữ thì theo hướng đang quay), sát thương nhỏ ở điểm đến
        const dir = moveDir && moveDir.lengthSq() > 0.01 ? moveDir.clone() : p.getFacing(new THREE.Vector3());
        this.dash(dir, s.range || 5);
        this.fx(at, 1, { kind: 'roi_di', targetPoint: p.pos }); // targetPoint: điểm đến
        this.hurt(this.near(p.pos.x, p.pos.z, s.radius || 2, true), s.damageCoef);
        this.fx(p.pos, s.radius || 2, { kind: 'hien_ra', targetPoint: at });
        break;
      }
      case 'ps_mt': {
        // Hình nhân thế mạng: bẫy dưới chân, vô hình với mọi kẻ địch, địch bước vào thì nổ
        const max = s.maxActive || 2;
        while (this.traps.length >= max) g.vfx.release(this.traps.shift().vfx);
        this.traps.push({ at, t: s.duration || 15, vfx: this.fx(at, s.triggerRadius || 1.5, { kind: 'bay', live: true, timing: { charge: 100, burst: (s.duration || 15) * 1000, fade: 200 } }) });
        break;
      }
      default:
        return false;
    }
    p.mp -= this.cost;
    this.cd = s.cooldown;
    g.vfx.emitSound('nut', 'burst', p.pos);
    return true;
  }

  fail(text) {
    this.game.ui.toast(text);
    return false;
  }

  // Lướt tới, chạm tường thì dừng tại tường (GDD 9.2)
  dash(dir, dist) {
    const g = this.game;
    const p = g.player.pos;
    dir.setY(0).normalize();
    for (let d = 0; d < dist; d += 0.25) {
      const x = p.x + dir.x * 0.25;
      const z = p.z + dir.z * 0.25;
      if (g.map.isWallAt(x, z)) break;
      p.x = x;
      p.z = z;
    }
    g.player.faceInstant?.(dir, 0.2);
  }

  later(t, fn) {
    this.effects.push({ t, fn });
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    this.cd -= dt;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      if ((e.t -= dt) > 0) continue;
      this.effects.splice(i, 1);
      e.fn();
    }
    if (p.guard && (p.guard.t -= dt) <= 0) p.guard = null;
    if (p.hidden && (p.hidden -= dt) <= 0) p.hidden = 0;
    const s = SUBS.ps_mt;
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      t.t -= dt;
      const hit = this.near(t.at.x, t.at.z, s.triggerRadius || 1.5, true);
      if (t.t > 0 && !hit.length) continue;
      g.vfx.release(t.vfx);
      this.traps.splice(i, 1);
      if (hit.length) {
        const r = s.radius || 3;
        const list = this.near(t.at.x, t.at.z, r, true);
        const me = p.combat;
        for (const m of list) {
          const { amount } = computeDamage(me, s.damageCoef, s.damageType || 'magic', m.combat);
          m.takeHit(amount);
          g.ui.damageNumber(m.pos, amount, s.damageType || 'magic');
        }
        g.vfx.play(s.vfxId, { element: p.attackElement, origin: t.at, radius: r, range: r, kind: 'no' });
        g.vfx.shake(0.2);
      }
    }
  }
}
