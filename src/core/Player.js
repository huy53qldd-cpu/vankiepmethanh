import * as THREE from 'three';
import elements from '../data/elements.json';
import classes from '../data/classes.json';
import passivesData from '../data/passives.json';
import { BASES, mpCap } from '../items/items.js';

const PASSIVES = passivesData.data;

// Nhân vật người chơi: di chuyển theo joystick / bàn phím (hướng theo góc camera),
// va chạm tường, máu, hướng nhìn. Model và động tác ở render/hero.js.

const tmpFwd = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const wish = new THREE.Vector3();

export class Player {
  constructor(model, cfg) {
    this.obj = model.root;
    this.model = model;
    this.flashMats = model.flashMats;
    this.baseEmissive = this.flashMats.map((m) => m.emissive.clone());
    this.cfg = cfg;
    this.radius = cfg.radius;
    this.gender = cfg.gender || 'nam';
    this.element = cfg.element;
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.dead = false;
    this.inventory = null;
    this.gear = null; // tổng chỉ số từ trang bị
    this.calmT = 0; // giây kể từ lần cuối đánh trúng hoặc bị đánh
    this.regenT = 0;
    this.velocity = new THREE.Vector3();
    this.lockFacingT = 0;
    this.castLockT = 0; // giây đứng trụ chân khi vung đòn / bắn / cast (GDD 5.2, 9 - kiểu LMHT)
    this.hurtT = 0;
    this.buffSpeed = 0; // tốc đánh cộng thêm từ đan (việc 3.7)
    this.job = null; // nghề chọn khi lên Tụ Khí (việc 3.9, classes.json)
    this.mp = 0;
    this.fade = 1; // độ rõ của thân (Áo tơi lá: mờ đi khi tàng hình)
    this.fadeMats = null;
    this.mpOver = null; // bình MP đang hồi dần: { perSecond, t }
    this.kimHits = 0; // Kim Cốt: đếm đòn đánh thường trúng đích
    this.mocHealT = 0; // Sinh Sinh Bất Tức: hồi máu khi đang giao tranh
    this.hoaStacks = 0; // Liệt Diễm Tâm: số tầng tăng công khi hạ quái
    this.hoaStackT = 0;
    this.stillT = 1; // Hậu Thổ: thời gian đứng yên
    this.bossHiddenT = 0; // Áo tơi lá: thời gian Boss mất mục tiêu (1.5s)
  }

  // Cấp = cảnh giới x 10 + tầng (Tụ Khí tầng 1 = cấp 11)
  get level() {
    return this.realm ? this.realm.realm * 10 + this.realm.tier : 1;
  }

  // MP tối đa và hồi MP mỗi giây theo nghề, cấp (GDD 4.6); chưa có nghề hoặc dưới cấp 11 thì 0
  get maxMp() {
    if (!this.job || this.level < classes.mp.fromLevel) return 0;
    const base = this.job.mp.max + this.job.mp.maxPerLevel * (this.level - classes.mp.fromLevel);
    return Math.round(base + Math.min(mpCap('maxMp', base), this.gear?.maxMp || 0));
  }

  get mpRegen() {
    if (!this.maxMp) return 0;
    const base = this.job.mp.regen + this.job.mp.regenPerLevel * (this.level - classes.mp.fromLevel);
    const r = base + Math.min(mpCap('mpRegen', base), this.gear?.mpRegen || 0);
    return this.calmT >= classes.mp.calmDelay ? r * classes.mp.outOfCombatMul : r;
  }

  updateMp(dt) {
    const max = this.maxMp;
    let add = this.mpRegen * dt;
    // Bình MP hồi thêm dần (pills.json: over)
    if (this.mpOver) {
      add += max * this.mpOver.perSecond * Math.min(dt, this.mpOver.t);
      if ((this.mpOver.t -= dt) <= 0) this.mpOver = null;
    }
    this.mp = Math.min(max, this.mp + add);
  }

  clearFadeMats() {
    if (!this.fadeMats) return;
    for (const m of this.fadeMats) {
      m.opacity = 1;
      m.transparent = false;
      m.needsUpdate = true;
    }
    this.fadeMats = null;
    this.fade = 1;
  }

  onWeaponChanged() {
    this.clearFadeMats();
  }

  setGender(gender) {
    this.clearFadeMats();
    this.gender = gender === 'nu' ? 'nu' : 'nam';
    this.model.setGender(this.gender);
    this.flashMats = this.model.flashMats;
    this.baseEmissive = this.flashMats.map((m) => m.emissive.clone());
    this.applyGear();
  }

  // Áo tơi lá: thân và vũ khí mờ dần khi tàng hình, rõ lại khi lộ diện
  updateFade(dt) {
    const to = this.hidden ? this.cfg.hiddenOpacity : 1;
    if (this.fade === to) return;
    if (!this.fadeMats) {
      const mats = new Set();
      this.obj.traverse((o) => {
        if (o.isMesh) for (const m of [].concat(o.material)) if (!m.transparent) mats.add(m);
      });
      this.fadeMats = [...mats];
      for (const m of this.fadeMats) [m.transparent, m.needsUpdate] = [true, true];
    }
    const step = dt / this.cfg.hiddenFadeSec;
    this.fade = to < this.fade ? Math.max(to, this.fade - step) : Math.min(to, this.fade + step);
    for (const m of this.fadeMats) m.opacity = this.fade;
    if (this.fade < 1) return;
    for (const m of this.fadeMats) [m.transparent, m.needsUpdate] = [false, true];
    this.fadeMats = null;
  }

  lockMove(sec) {
    this.castLockT = Math.max(this.castLockT, sec);
  }

  get pos() {
    return this.obj.position;
  }

  get facing() {
    return this.obj.rotation.y;
  }

  // Đánh thường mang hành vũ khí chính; chưa có vũ khí thì theo hành nhân vật (GDD 4.2, 6).
  // Đã có nghề mà ô vũ khí còn là món Tán tu (đoản kiếm) thì món đó không phải vũ khí đang cầm: theo hành nhân vật
  get attackElement() {
    const it = this.inventory?.equipped.vu_khi_chinh;
    const held = it && !(this.job && BASES[it.base].weaponSkill.startsWith('tt_'));
    return held ? it.element : this.element;
  }

  // element: hành của đòn đánh ra
  get combat() {
    const s = this.gear;
    return {
      atk: this.atk,
      element: this.attackElement,
      armor: this.armor,
      magicResist: this.magicResist,
      critChance: s?.critChance || 0,
      critMul: 1.5 + (s?.critDamage || 0),
      penetration: s?.penetration || 0,
      resist: s?.resist,
    };
  }

  get atk() {
    const base = (this.cfg.atk + (this.realm?.stat('atk') || 0)) * (this.job?.stats?.atkMul || 1) + (this.gear?.atk || 0);
    const hoaBonus = this.element === 'hoa' && this.hoaStacks > 0 ? this.hoaStacks * (PASSIVES.hoa?.atkPerStack || 0.03) : 0;
    return base * (1 + hoaBonus);
  }

  get armor() {
    const a = this.cfg.armor + (this.gear?.armor || 0) + (this.realm?.stat('armor') || 0);
    let mul = 1 + (this.guard ? this.guard.armor : 0); // Khiên đồng, Tù và (việc 3.11)
    if (this.element === 'tho' && PASSIVES.tho) {
      mul += this.stillT >= PASSIVES.tho.standSec ? PASSIVES.tho.standArmorPct : PASSIVES.tho.baseArmorPct;
    }
    return a * mul;
  }

  // Hút máu trang bị tối đa 20%, đánh xa giảm còn 70% hiệu lực (GDD 7.3); cộng thêm nội tại Đấu sĩ "Chiến ý"
  lifestealRate(isRanged = false) {
    const gearSteal = Math.min(0.2, this.gear?.lifesteal || 0) * (isRanged ? 0.7 : 1);
    return gearSteal + (this.job?.trait?.lifesteal || 0);
  }

  // Nội tại Hỏa "Liệt Diễm Tâm": mỗi quái bị hạ cộng 1 tầng tăng công trong 5s
  onKillMonster() {
    if (this.element !== 'hoa' || !PASSIVES.hoa) return;
    this.hoaStacks = Math.min(PASSIVES.hoa.maxStacks, this.hoaStacks + 1);
    this.hoaStackT = PASSIVES.hoa.duration;
  }

  get magicResist() {
    return this.cfg.magicResist + (this.gear?.magicResist || 0);
  }

  get moveSpeed() {
    return this.cfg.moveSpeed * (1 + (this.gear?.moveSpeed || 0) + (this.hidden ? this.hiddenSpeed || 0 : 0));
  }

  // Đổi đồ: máu tối đa đổi theo (nhân hệ số máu gốc của nghề), máu hiện tại không tự hồi; món có model thì hiện trên người
  applyGear() {
    this.gear = this.inventory.stats(this.element);
    const baseHp = (this.cfg.maxHp + (this.realm?.stat('maxHp') || 0)) * (this.job?.stats?.hpMul || 1);
    this.maxHp = Math.round(baseHp + this.gear.hp);
    this.hp = Math.min(this.hp, this.maxHp);
    for (const slot of this.model.slots) this.model.wear(slot, !!this.inventory.equipped[slot]);
  }

  // Đang giao tranh: ngắt tự hồi
  stir() {
    this.calmT = 0;
    this.regenT = 0;
  }

  // Tự hồi ngoài trận, cố ý chậm (player.json: regen); riêng mệnh Mộc có nội tại Sinh Sinh Bất Tức hồi trong giao tranh
  updateRegen(dt) {
    const r = this.cfg.regen;
    this.calmT += dt;
    if (this.dead) return;
    if (this.calmT < r.delay) {
      if (this.element === 'moc' && PASSIVES.moc && this.hp < this.maxHp) {
        this.mocHealT += dt;
        if (this.mocHealT >= PASSIVES.moc.interval) {
          this.mocHealT -= PASSIVES.moc.interval;
          this.hp = Math.min(this.maxHp, this.hp + this.maxHp * PASSIVES.moc.healPct);
        }
      } else {
        this.mocHealT = 0;
      }
      return;
    }
    this.mocHealT = 0;
    if (this.hp >= this.maxHp) return;
    this.regenT += dt;
    if (this.regenT < r.every) return;
    this.regenT -= r.every;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * r.percent);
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
    this.stir();
    this.hp = Math.max(0, this.hp - amount);
    this.hurtT = 0.15;
    if (this.hp <= 0) this.dead = true;
  }

  reset(x, z) {
    this.clearFadeMats();
    this.hp = this.maxHp;
    this.mp = this.maxMp; // vào map hoặc chơi lại: đầy MP như máu
    this.mpOver = null;
    this.kimHits = 0;
    this.mocHealT = 0;
    this.hoaStacks = 0;
    this.hoaStackT = 0;
    this.stillT = 1;
    this.bossHiddenT = 0;
    this.stir();
    this.dead = false;
    this.castLockT = 0;
    this.velocity.set(0, 0, 0);
    this.obj.position.set(x, 0, z);
    this.obj.rotation.set(0, 0, 0);
    this.model.stop();
  }

  update(dt, input, camera, map) {
    if (this.lockFacingT > 0) this.lockFacingT -= dt;
    if (this.castLockT > 0) this.castLockT -= dt;
    if (this.bossHiddenT > 0) this.bossHiddenT = Math.max(0, this.bossHiddenT - dt);
    if (this.hoaStackT > 0 && (this.hoaStackT -= dt) <= 0) {
      this.hoaStackT = 0;
      this.hoaStacks = 0;
    }
    this.updateRegen(dt);

    camera.getWorldDirection(tmpFwd);
    tmpFwd.y = 0;
    tmpFwd.normalize();
    tmpRight.crossVectors(tmpFwd, THREE.Object3D.DEFAULT_UP).normalize();

    const planted = this.dead || this.castLockT > 0;
    let ix = planted ? 0 : input.x;
    let iy = planted ? 0 : input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }
    wish.copy(tmpRight).multiplyScalar(ix).addScaledVector(tmpFwd, iy).multiplyScalar(this.moveSpeed);

    const k = 1 - Math.exp(-(planted ? 36 : this.cfg.accel) * dt);
    this.velocity.lerp(wish, k);
    this.obj.position.addScaledVector(this.velocity, dt);
    if (map) map.resolveCircle(this.obj.position, this.radius);

    const speed = this.velocity.length();
    this.stillT = speed < 0.15 ? this.stillT + dt : 0;
    if (speed > 0.2 && this.lockFacingT <= 0) {
      const targetYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let d = targetYaw - this.obj.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.obj.rotation.y += d * (1 - Math.exp(-this.cfg.turnSpeed * dt));
    }

    this.model.update(dt, {
      speed,
      run: Math.min(1, speed / this.cfg.moveSpeed),
      calm: this.calmT >= this.cfg.regen.delay,
      dead: this.dead,
      glow: elements.palettes[this.attackElement].secondary,
    });

    this.updateFade(dt);

    // Đỏ lên khi bị đánh
    if (this.hurtT > 0) this.hurtT -= dt;
    const hk = Math.max(0, this.hurtT / 0.15);
    this.flashMats.forEach((m, i) => (m.emissive.copy(this.baseEmissive[i]).r += hk * 4));
  }
}
