import * as THREE from 'three';
import subWeapons from '../data/skills/sub_weapons.json';
import passivesData from '../data/passives.json';
import { computeDamage } from '../combat/damage.js';
import { makeThunderBombMesh } from '../render/SubWeaponVisual.js';

// Skill vũ khí phụ (GDD 4.4, 5.2, 6; việc 3.11). Số liệu: src/data/skills/sub_weapons.json (từ docs/BangSkill.xlsx).
// Skill vũ khí phụ mang hành nhân vật (GDD 6); tốn MP theo cảnh giới, có hồi chiêu.

export const SUBS = Object.fromEntries((subWeapons.data || subWeapons).map((s) => [s.id, s]));
const PASSIVES = passivesData.data;
const REALM_KEY = ['dan_linh', 'tu_khi', 'ngung_than', 'hoa_dao', 'chan_tien'];
const tmp = new THREE.Vector3();

export class SubSkill {
  constructor(game) {
    this.game = game;
    this.cd = 0;
    this.traps = []; // Hình nhân thế mạng đang đặt
    this.effects = []; // việc chạy theo thời gian: { t, fn() }
    this.orbs = []; // Lôi châu đang bay: chạm địch nổ sớm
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

  clearGuard() {
    const p = this.game.player;
    if (p.guard?.vfx) this.game.vfx.release(p.guard.vfx);
    p.guard = null;
  }

  reset() {
    const p = this.game.player;
    this.clearGuard();
    if (p.hiddenVfx) {
      this.game.vfx.release(p.hiddenVfx);
      p.hiddenVfx = null;
    }
    p.hidden = 0;
    p.bossHiddenT = 0;
    p.ambush = 0;
    this.cd = 0;
    for (const t of this.traps) this.game.vfx.release(t.vfx);
    this.traps = [];
    for (const o of this.orbs) {
      if (o.vfx) this.game.vfx.stop(o.vfx);
      if (o.mesh) {
        o.mesh.geometry.dispose();
        o.mesh.material.dispose();
        o.mesh.removeFromParent();
      }
    }
    this.orbs = [];
    this.effects = [];
  }

  // Quái trong bán kính r không bị tường chắn & cùng tầng độ cao (mặc định bỏ boss)
  near(x, z, r, withBoss = false, refY = null) {
    const { map, monsters, player } = this.game;
    const baseY = typeof refY === 'number' ? refY : map?.heightAt ? map.heightAt(x, z) : player?.pos?.y || 0;
    return monsters.filter(
      (m) =>
        !m.dead &&
        !m.immune &&
        (withBoss || !m.boss) &&
        Math.abs((m.pos.y || 0) - baseY) <= 2.75 &&
        Math.hypot(m.pos.x - x, m.pos.z - z) <= r + m.radius &&
        map.hasLineOfSight(x, z, m.pos.x, m.pos.z),
    );
  }

  hurt(list, coef, skillOverride = null) {
    const g = this.game;
    const { player } = g;
    const s = skillOverride || this.skill;
    if (!s) return;
    // Skill vũ khí phụ mang hành nhân vật (GDD 6)
    const skillEl = player.element;
    const me = { ...player.combat, element: skillEl };
    const trait = player.job?.trait;
    const hanKhi = player.element === 'thuy' ? PASSIVES.thuy?.bonusVsSlowed || 0.1 : 0;
    const ambushPct = player.ambush || 0;
    if (ambushPct || player.hidden) {
      player.ambush = 0;
      player.hidden = 0;
      player.bossHiddenT = 0;
      if (player.hiddenVfx) {
        g.vfx.release(player.hiddenVfx);
        player.hiddenVfx = null;
      }
    }
    let dealt = 0;
    let landedHits = 0;
    let hasCrit = false;
    const hitDir = player.getFacing(new THREE.Vector3());
    for (const m of list) {
      if (m.dead || m.immune) continue;
      const farPct = trait?.farBonus && Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) - m.radius > trait.farRange ? trait.farBonus : 0;
      const slowPct = hanKhi && m.status.moveMul < 1 ? hanKhi : 0;
      const { amount, crit } = computeDamage({ ...me, bonusPct: ambushPct + farPct + slowPct }, coef, s.damageType || 'physical', m.combat);
      const actual = m.takeHit(amount, false, skillEl, hitDir) || 0;
      dealt += actual;
      landedHits++;
      g.ui.damageNumber(m.pos, amount, `${s.damageType || 'physical'}${crit ? ' crit' : ''}`);
      const hitY = Math.min(1.85, Math.max(0.62, (m.radius || 0.6) * (m.boss ? 1.15 : 1.05)));
      const mobGroundY = m.pos.y || 0;
      const hitPos = new THREE.Vector3(m.pos.x, mobGroundY + hitY, m.pos.z);
      if (crit) {
        hasCrit = true;
        g.critFlashes?.spawn(hitPos, skillEl, m.boss ? 1.45 : 1.05);
      }
      g.elementalWake?.spawnHitBurst(hitPos, hitDir, skillEl, crit, mobGroundY);
      g.vfx.play('tia_trung_don', {
        element: skillEl,
        origin: hitPos,
        direction: hitDir,
        kind: (s.damageType || 'physical') === 'magic' ? 'magic' : s.id === 'ds_dg' || s.id === 'xt_pt' ? 'pierce' : 'blunt',
      });
      m.status.onSkillHit(skillEl, me, s.elementProcChance ?? 0.5);
    }
    if (landedHits > 0) {
      g.ui.registerCombo?.(landedHits, hasCrit);
      if (hasCrit) {
        g.vfx.hitStop(g.feel.critHitStopMs || 42);
        g.vfx.shake(g.feel.critShake || 0.26);
        g.onCameraPunch?.(-(g.feel.critFovPunch || 1.35), g.feel.critPunchSec || 0.095);
      }
    }
    const isRanged = player.job ? player.job.id !== 'dau_si' : false;
    const steal = player.lifestealRate(isRanged);
    if (steal > 0 && dealt > 0 && !player.dead) player.hp = Math.min(player.maxHp, player.hp + dealt * steal);
    if (list.length) player.stir();
  }

  fx(at, radius, opts = {}) {
    const g = this.game;
    return g.vfx.play(this.skill.vfxId, {
      element: g.player.element,
      origin: at.clone(),
      direction: g.player.getFacing(new THREE.Vector3()),
      radius,
      range: radius,
      essential: true,
      ...opts,
    });
  }

  // Kéo quái về điểm (x, z), tới nơi thì choáng stun giây (qua luật khống chế cứng GDD 5.1)
  pullAll(list, x, z, { time = 0.6, stun = 0, stop = 1.2 } = {}) {
    for (const m of list) {
      if (m.boss || m.elite) continue;
      const d = Math.hypot(m.pos.x - x, m.pos.z - z);
      m.pull = {
        x,
        z,
        stop,
        t: time,
        speed: Math.max(4, d / time),
        stun: 0,
        done: stun > 0 ? (mob) => mob.status.applyHardCC(stun) : null,
      };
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
        // Dao găm: lao tới quái gần nhất, chém 2 đòn nhanh (mỗi đòn s.damageCoef = 1.2, tổng 2.4)
        if (!target) return this.fail('Không có quái trong tầm');
        this.dash(tmp.set(target.pos.x - at.x, 0, target.pos.z - at.z), Math.max(0, Math.hypot(target.pos.x - at.x, target.pos.z - at.z) - target.radius - 0.4));
        g.elementalWake?.beginSwing({ player: p, dir: tmp.clone().normalize(), element: p.element, range: 2.3, angleDeg: 135, swing: 1, duration: 0.28, isFinisher: true, isRanged: false });
        const hits = s.hits || 2;
        for (let i = 0; i < hits; i++) this.later(0.1 + i * 0.16, () => this.hurt([target], s.damageCoef, s));
        this.fx(target.pos, 1.2, { direction: tmp.clone().normalize(), targetPoint: at }); // targetPoint: chỗ đứng trước khi lao
        break;
      }
      case 'ds_kh': {
        // Khiên đồng: tăng thủ trong duration giây, quái đánh trúng bị phản hiệu ứng hành (Game.damagePlayer)
        this.clearGuard();
        const vfx = this.fx(at, 1.2, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: s.duration * 1000, fade: 200 } });
        p.guard = { t: s.duration, armor: s.buffValue ?? 0.6, reflect: true, vfx };
        break;
      }
      case 'ds_tv':
      case 'ps_qb': {
        // Tù và, Quả bầu: chỉ hút quái thường/thủ lĩnh (không hút tinh anh, boss); Quả bầu tới nơi choáng 1s và trúng đòn nhẹ
        const r = s.radius || 7;
        const list = this.near(at.x, at.z, r).filter((m) => !m.elite);
        const stun = s.id === 'ps_qb' ? s.duration || 1 : 0;
        if (s.id === 'ds_tv' && s.buffValue) {
          this.clearGuard();
          p.guard = { t: s.duration, armor: s.buffValue };
        }
        this.pullAll(list, at.x, at.z, { time: s.id === 'ps_qb' ? 0.5 : Math.min(s.duration || 1, 1.2), stun });
        if (s.damageCoef) this.later(0.52, () => this.hurt(list, s.damageCoef, s));
        this.fx(at, r, s.id === 'ps_qb' ? { origin: p.pos, live: true } : {});
        break;
      }
      case 'xt_pt': {
        // Phi tiễn: trói 1 địch (theo luật giảm dần trên Tinh anh, chậm 50% trên Boss), quái thường quanh nó bị hút dồn về
        if (!target) return this.fail('Không có quái trong tầm');
        this.hurt([target], s.damageCoef, s);
        const lockSec = target.status.applyHardCC(s.duration || 2) || 0.5;
        this.pullAll(this.near(target.pos.x, target.pos.z, s.radius || 5).filter((m) => m !== target), target.pos.x, target.pos.z, { time: 0.6, stop: 1.4 });
        this.fx(target.pos, s.radius || 5, { origin: target.pos, targetPoint: p.model.muzzle(new THREE.Vector3()) || at, live: true, timing: { charge: 80, burst: lockSec * 1000, fade: 300 } });
        break;
      }
      case 'xt_lc': {
        // Lôi châu: ném ra tối đa range (chặn trước tường), chạm địch trên đường nảy thì nổ sớm (GDD 5.2)
        const dir = target ? tmp.set(target.pos.x - at.x, 0, target.pos.z - at.z).normalize() : p.getFacing(tmp);
        const want = target ? Math.min(s.range || 6, Math.hypot(target.pos.x - at.x, target.pos.z - at.z)) : s.range || 6;
        const safeDist = Math.max(0.4, g.map.castRay(at.x, at.z, dir.x, dir.z, want) - 0.3);
        const tx = at.x + dir.x * safeDist;
        const tz = at.z + dir.z * safeDist;
        const ty = g.map.heightAt ? g.map.heightAt(tx, tz) : at.y || 0;
        const to = new THREE.Vector3(tx, ty, tz);
        const r = s.radius || 3;
        const vfx = this.fx(at, r, { targetPoint: to, live: true, timing: { charge: 450, burst: 280, fade: 420 } });
        const mesh = makeThunderBombMesh(p.element);
        if (mesh) {
          mesh.position.set(at.x, (at.y || 0) + 1.05, at.z);
          g.scene.add(mesh);
        }
        this.orbs.push({ from: at.clone(), to, pos: at.clone(), r, t: 0, dur: 0.45, vfx, mesh, skill: s });
        break;
      }
      case 'xt_at': {
        // Áo tơi lá: tàng hình 3s (Boss mất mục tiêu 1.5s), ngắt đòn đánh hiện tại, đòn đầu lộ diện +50% sát thương
        g.attack.cancel();
        g.ui.autoAttackOff?.();
        p.hidden = s.duration || 3;
        p.bossHiddenT = 1.5;
        p.hiddenSpeed = s.buffValue ?? 0.3;
        p.ambush = 0.5;
        if (p.hiddenVfx) g.vfx.release(p.hiddenVfx);
        p.hiddenVfx = this.fx(at, 1, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: (s.duration || 3) * 1000, fade: 260 } });
        break;
      }
      case 'ps_bu': {
        // Bùa: dịch chuyển theo hướng joystick (không giữ thì theo hướng đang quay), sát thương nhỏ ở điểm đến
        const dir = moveDir && moveDir.lengthSq() > 0.01 ? moveDir.clone() : p.getFacing(new THREE.Vector3());
        this.dash(dir, s.range || 5);
        this.fx(at, 1, { kind: 'roi_di', targetPoint: p.pos.clone() });
        this.hurt(this.near(p.pos.x, p.pos.z, s.radius || 2, true), s.damageCoef, s);
        this.fx(p.pos, s.radius || 2, { kind: 'hien_ra', targetPoint: at });
        break;
      }
      case 'ps_mt': {
        // Hình nhân thế mạng: bẫy dưới chân, vô hình với mọi kẻ địch, địch bước vào thì nổ (quái đang lao vồ cắt qua không kích hoạt)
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
    g.subVisual?.triggerCast(s.id);
    g.vfx.emitSound('nut', 'burst', p.pos);
    return true;
  }

  fail(text) {
    this.game.ui.toast(text);
    return false;
  }

  // Lướt tới, chạm tường thì dừng trước tường, đi qua cột bẫy đang trồi vẫn dính bẫy (GDD 5.2, 7.1, 9.2)
  dash(dir, dist) {
    const g = this.game;
    const p = g.player.pos;
    const pr = g.player.radius;
    dir.setY(0);
    if (dir.lengthSq() < 1e-6) return;
    dir.normalize();
    const stepLen = 0.2;
    for (let d = 0; d < dist; d += stepLen) {
      const s = Math.min(stepLen, dist - d);
      const x = p.x + dir.x * s;
      const z = p.z + dir.z * s;
      if (g.map.isWallAt(x, z) || g.map.isWallAt(x + dir.x * pr, z + dir.z * pr)) break;
      p.x = x;
      p.z = z;
      g.map.resolveCircle(p, pr);
      if (g.map.heightAt) p.y = g.map.heightAt(p.x, p.z);
      g.traps?.checkPoint(p.x, p.z);
      if (g.player.dead) break;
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
    // Lôi châu đang nảy: chạm địch dọc đường thì nổ sớm ngay tại vị trí chạm
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.t += dt;
      const k = Math.min(1, o.t / o.dur);
      o.pos.lerpVectors(o.from, o.to, k);
      if (g.map?.heightAt) o.pos.y = g.map.heightAt(o.pos.x, o.pos.z) + Math.sin(k * Math.PI) * 0.62;
      if (o.mesh) {
        o.mesh.position.set(o.pos.x, (o.pos.y || 0) + (1 - k) * 0.95 + 0.14, o.pos.z);
        o.mesh.rotation.x += dt * 11.5;
        o.mesh.rotation.z += dt * 7.2;
      }
      const touched = g.monsters.find(
        (m) =>
          !m.dead &&
          !m.immune &&
          Math.abs((m.pos.y || 0) - (o.pos.y || 0)) <= 2.4 &&
          Math.hypot(m.pos.x - o.pos.x, m.pos.z - o.pos.z) <= m.radius + 0.45,
      );
      if (!touched && k < 1) continue;
      this.orbs.splice(i, 1);
      if (o.mesh) {
        o.mesh.geometry.dispose();
        o.mesh.material.dispose();
        o.mesh.removeFromParent();
      }
      if (touched && k < 1) {
        o.to.set(o.pos.x, g.map?.heightAt ? g.map.heightAt(o.pos.x, o.pos.z) : 0, o.pos.z);
        if (o.vfx && o.vfx.phase === 'charge') g.vfx.callPhase(o.vfx, 'burst');
      }
      this.hurt(this.near(o.to.x, o.to.z, o.r, true), o.skill.damageCoef, o.skill);
      g.vfx.shake(0.2);
    }
    if (p.guard && (p.guard.t -= dt) <= 0) this.clearGuard();
    if (p.hidden && (p.hidden -= dt) <= 0) p.hidden = 0;
    const s = SUBS.ps_mt;
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      t.t -= dt;
      // Quái đang lao vồ (lunge) lướt ngang qua bẫy thì không kích hoạt (GDD 5.2)
      const hit = this.near(t.at.x, t.at.z, s.triggerRadius || 1.5, true).filter((m) => m.state !== 'lunge');
      if (t.t > 0 && !hit.length) continue;
      g.vfx.release(t.vfx);
      this.traps.splice(i, 1);
      if (hit.length) {
        const r = s.radius || 3;
        const list = this.near(t.at.x, t.at.z, r, true);
        this.hurt(list, s.damageCoef, s);
        g.vfx.play(s.vfxId, { element: p.element, origin: t.at, radius: r, range: r, kind: 'no', essential: true });
        g.vfx.shake(0.2);
      }
    }
  }
}
