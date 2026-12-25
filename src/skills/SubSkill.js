import * as THREE from 'three';
import { buocToi } from './buoc.js';
import subWeapons from '../data/skills/sub_weapons.json';
import passivesData from '../data/passives.json';
import { computeDamage } from '../combat/damage.js';
import { makeThunderBombMesh, makeTalismanMesh } from '../render/SubWeaponVisual.js';

// Skill vũ khí phụ (GDD 4.4, 5.2, 6; việc 3.11). Số liệu: src/data/skills/sub_weapons.json (bảng HUY duyệt 2026-12-24, docs/ThietKe_VuKhiPhu.md).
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
    this.bua = null; // Bùa đã phóng, chờ bấm lại để đổi chỗ: { at, from, t, bay, vfx, mesh, skill }
    this.nuotT = 0; // Quả bầu đang nuốt đòn từ xa
  }

  // Giây còn được bấm lần 2 (Bùa)
  get bamLai() {
    return this.bua ? Math.max(0, this.bua.t) : 0;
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
    this.boBua();
    this.nuotT = 0;
  }

  boBua() {
    const b = this.bua;
    if (!b) return;
    this.bua = null;
    if (b.vfx) this.game.vfx.release(b.vfx);
    if (b.mesh) {
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      b.mesh.removeFromParent();
    }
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
      const { amount, crit } = computeDamage({ ...me, bonusPct: farPct + slowPct, mul: 1 + ambushPct }, typeof coef === 'function' ? coef(m) : coef, s.damageType || 'physical', m.combat);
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

  // Hất quái văng khỏi tâm: trùm đứng yên, tinh anh văng nửa đường, gặp tường thì dừng trước tường
  hatRa(list, x, z, xa) {
    const { map } = this.game;
    for (const m of list) {
      if (m.boss || m.dead) continue;
      let dx = m.pos.x - x;
      let dz = m.pos.z - z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) this.game.player.getFacing(tmp);
      dx = d < 0.05 ? tmp.x : dx / d;
      dz = d < 0.05 ? tmp.z : dz / d;
      const want = xa * (m.elite ? 0.5 : 1);
      const len = Math.max(0, Math.min(want, map.castRay(m.pos.x, m.pos.z, dx, dz, want + m.radius) - m.radius));
      if (len < 0.2) continue;
      m.pull = { x: m.pos.x + dx * len, z: m.pos.z + dz * len, stop: 0.05, t: 0.3, speed: len / 0.22, stun: 0, done: null };
    }
  }

  // Quả bầu: xóa các đòn từ xa của địch sắp giáng xuống trong vùng
  nuotDon(x, z, r) {
    const g = this.game;
    const tam = g.strikes.nuot(x, z, r);
    for (const m of g.monsters) if (m.nuotMua && !m.dead) tam.push(...m.nuotMua(x, z, r));
    for (const at of tam) g.vfx.play('tia_trung_don', { element: g.player.element, origin: at.clone().setY((at.y || 0) + 0.6), direction: tmp.set(x - at.x, 0, z - at.z).normalize().clone(), kind: 'magic' });
  }

  // Khiên đồng hết giờ: nổ ra, trả lại một nửa phần đã đỡ
  noKhien(k) {
    const g = this.game;
    const p = g.player;
    const s = k.skill;
    if (p.dead) return;
    const list = this.near(p.pos.x, p.pos.z, s.radius || 2.5, true);
    const coef = Math.min(s.maxCoef || 3, s.damageCoef + (k.daDo * (s.absorbReturn || 0.5)) / Math.max(1, p.atk));
    this.hurt(list, coef, s);
    this.hatRa(list, p.pos.x, p.pos.z, s.knockback || 3);
    g.vfx.shake(0.22);
  }

  // Bùa bấm lần 2 (doi = true) thì đổi chỗ, nổ cả hai đầu; hết giờ thì chỉ lá bùa nổ
  noBua(doi) {
    const g = this.game;
    const p = g.player;
    const { at, skill: s } = this.bua;
    this.boBua();
    if (p.dead) return;
    const r = s.radius || 2.5;
    const cu = p.pos.clone();
    if (doi) {
      g.attack.cancel();
      p.pos.copy(at);
      g.map.resolveCircle(p.pos, p.radius);
      if (g.map.heightAt) p.pos.y = g.map.heightAt(p.pos.x, p.pos.z);
      g.traps?.checkPoint(p.pos.x, p.pos.z);
    }
    for (const c of doi ? [cu, at] : [at]) {
      this.hurt(this.near(c.x, c.z, r, true), s.damageCoef, s);
      g.vfx.play(s.vfxId, { element: p.element, origin: c.clone(), radius: r, range: r, kind: 'hien_ra', targetPoint: cu, essential: true });
    }
    g.vfx.shake(0.16);
    if (doi) g.subVisual?.triggerCast(s.id);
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
    if (this.bua && !g.player.dead) {
      if (this.bua.bay > 0) return false; // bùa còn đang bay
      this.noBua(true);
      return true;
    }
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
        // Dao găm: lao tới quái gần nhất, đâm 2 nhát; mục tiêu sắp chết thì đâm mạnh hơn, hạ được thì hồi chiêu còn killCooldown
        if (!target) return this.fail('Không có quái trong tầm');
        this.dash(tmp.set(target.pos.x - at.x, 0, target.pos.z - at.z), Math.max(0, Math.hypot(target.pos.x - at.x, target.pos.z - at.z) - target.radius - 0.4));
        g.elementalWake?.beginSwing({ player: p, dir: tmp.clone().normalize(), element: p.element, range: 2.3, angleDeg: 135, swing: 1, duration: 0.28, isFinisher: true, isRanged: false });
        const hits = s.hits || 2;
        const nhat = (m) => (m.hp < m.maxHp * s.executeBelow ? s.executeCoef : s.damageCoef);
        for (let i = 0; i < hits; i++) {
          this.later(0.1 + i * 0.16, () => {
            if (target.dead) return;
            this.hurt([target], nhat, s);
            if (target.dead) this.cd = Math.min(this.cd, s.killCooldown);
          });
        }
        this.fx(target.pos, 1.2, { direction: tmp.clone().normalize(), targetPoint: at }); // targetPoint: chỗ đứng trước khi lao
        break;
      }
      case 'ds_kh': {
        // Khiên đồng: giảm thẳng sát thương nhận (Game.hurtPlayer), hết giờ thì nổ (noKhien)
        this.clearGuard();
        const vfx = this.fx(at, 1.2, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: s.duration * 1000, fade: 200 } });
        p.guard = { t: s.duration, giam: s.buffValue ?? 0.4, daDo: 0, vfx, skill: s };
        break;
      }
      case 'ds_tv': {
        // Tù và: kéo quái về sát mình rồi làm yếu; tinh anh, trùm không bị kéo nhưng vẫn yếu đi một phần
        const r = s.radius;
        const list = this.near(at.x, at.z, r, true);
        this.pullAll(list, at.x, at.z, { time: s.pullTime });
        for (const m of list) m.status.lamYeu(m.boss || m.elite ? s.bossValue : s.buffValue, s.duration);
        this.fx(at, r);
        break;
      }
      case 'ps_qb': {
        // Quả bầu: hút quái về trước mặt, tới nơi choáng và trúng đòn; xóa đòn từ xa của địch trong vùng
        const r = s.radius;
        const list = this.near(at.x, at.z, r, true);
        const f = p.getFacing(new THREE.Vector3());
        const xa = Math.max(0, Math.min(1.6, g.map.castRay(at.x, at.z, f.x, f.z, 2.2) - 0.6));
        this.pullAll(list, at.x + f.x * xa, at.z + f.z * xa, { time: s.pullTime, stun: s.duration });
        this.later(s.pullTime + 0.04, () => {
          this.hurt(list, s.damageCoef, s);
          for (const m of list) if (!m.boss && !m.elite) m.status.applyHardCC(s.duration); // con ở gần tới trước cũng choáng đủ cùng lúc với cả bầy
        });
        this.nuotT = s.swallowSec;
        this.fx(at, r, { origin: p.pos, live: true });
        break;
      }
      case 'xt_pt': {
        // Phi tiễn: lưới trúng quái gần nhất, hút mọi quái quanh đó vào giữa rồi trói; trùm chỉ bị chậm
        if (!target) return this.fail('Không có quái trong tầm');
        const tam = target.pos.clone();
        const khac = this.near(tam.x, tam.z, s.radius, true).filter((m) => m !== target);
        this.hurt([target], s.damageCoef, s);
        if (target.boss) target.status.lamCham(s.buffValue, s.bossDuration);
        else target.status.applyHardCC(s.duration + s.pullTime);
        this.pullAll(khac, tam.x, tam.z, { time: s.pullTime, stun: s.duration, stop: target.radius + 0.7 });
        this.later(s.pullTime + 0.04, () => {
          this.hurt(khac, s.damageCoef, s);
          for (const m of khac) {
            if (m.boss) m.status.lamCham(s.buffValue, s.bossDuration);
            else if (m.elite) m.status.applyHardCC(s.duration);
          }
        });
        this.fx(target.pos, s.radius, { origin: target.pos, targetPoint: p.model.muzzle(new THREE.Vector3()) || at, live: true, timing: { charge: 80, burst: (s.duration + s.pullTime) * 1000, fade: 300 } });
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
        // Áo tơi lá: tàng hình, ngắt đòn đánh hiện tại, trả lại 1 điểm lướt, đòn đầu lộ diện gấp đôi sát thương
        g.attack.cancel();
        g.ui.autoAttackOff?.();
        p.hidden = s.duration || 3;
        p.bossHiddenT = s.duration || 3;
        p.hiddenSpeed = s.buffValue ?? 0.3;
        p.ambush = s.ambush ?? 1;
        p.addDashCharge(s.dashRefund ?? 1);
        if (p.hiddenVfx) g.vfx.release(p.hiddenVfx);
        p.hiddenVfx = this.fx(at, 1, { origin: p.pos, live: true, host: p.obj, timing: { charge: 100, burst: (s.duration || 3) * 1000, fade: 260 } });
        break;
      }
      case 'ps_bu': {
        // Bùa: phóng ra xa (theo joystick, không giữ thì về quái gần nhất), chặn trước tường; bấm lại để đổi chỗ (noBua)
        const dir = moveDir && moveDir.lengthSq() > 0.01 ? moveDir.clone().setY(0).normalize() : target ? new THREE.Vector3(target.pos.x - at.x, 0, target.pos.z - at.z).normalize() : p.getFacing(new THREE.Vector3());
        const xa = Math.max(0, g.map.castRay(at.x, at.z, dir.x, dir.z, s.range + p.radius) - p.radius - 0.1);
        if (xa < 1.5) return this.fail('Vướng tường, không phóng bùa được');
        const den = new THREE.Vector3(at.x + dir.x * xa, 0, at.z + dir.z * xa);
        if (g.map.heightAt) den.y = g.map.heightAt(den.x, den.z);
        const mesh = makeTalismanMesh(p.element);
        if (mesh) {
          mesh.position.set(at.x, (at.y || 0) + 1.1, at.z);
          g.scene.add(mesh);
        }
        this.bua = { at: den, from: at, t: s.duration, bay: 0.2, vfx: null, mesh, skill: s };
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
    dir.setY(0);
    if (dir.lengthSq() < 1e-6) return;
    dir.normalize();
    buocToi(g, dir, dist);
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
      const trung = this.near(o.to.x, o.to.z, o.r, true);
      this.hurt(trung, o.skill.damageCoef, o.skill);
      this.hatRa(trung, o.to.x, o.to.z, o.skill.knockback || 0);
      g.vfx.shake(0.2);
    }
    if (p.guard && (p.guard.t -= dt) <= 0) {
      const k = p.guard;
      this.clearGuard();
      if (k.giam) this.noKhien(k);
    }
    if (this.nuotT > 0) {
      this.nuotT -= dt;
      this.nuotDon(p.pos.x, p.pos.z, SUBS.ps_qb.radius);
    }
    if (this.bua) {
      const b = this.bua;
      if (b.bay > 0) {
        b.bay = Math.max(0, b.bay - dt);
        const k = 1 - b.bay / 0.2;
        if (b.mesh) {
          b.mesh.position.set(b.from.x + (b.at.x - b.from.x) * k, (b.from.y + (b.at.y - b.from.y) * k || 0) + 1.1, b.from.z + (b.at.z - b.from.z) * k);
          b.mesh.rotation.y += dt * 24;
        }
        if (b.bay === 0) {
          if (b.mesh) b.mesh.visible = false; // từ đây hiệu ứng lá bùa cháy dần thay chỗ, cháy hết là hết giờ đổi
          b.vfx = this.game.vfx.play(b.skill.vfxId, { element: p.element, origin: b.at.clone(), radius: 1, range: 1, kind: 'roi_di', essential: true, timing: { charge: 80, burst: b.t * 1000, fade: 200 } });
        }
      } else if ((b.t -= dt) <= 0) this.noBua(false);
    }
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
