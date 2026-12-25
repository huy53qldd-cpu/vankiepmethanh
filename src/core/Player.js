import * as THREE from 'three';
import elements from '../data/elements.json';
import classes from '../data/classes.json';
import passivesData from '../data/passives.json';
import rules from '../data/rules.json';
import { BASES, RARITY, mpCap } from '../items/items.js';

const PASSIVES = passivesData.data;

// Nhân vật người chơi Hướng A (góc nhìn sau lưng 15.1m):
// - Chạy tiến / lách ngang khẩn cấp dồn trọng tâm về trước.
// - Nhấn nút Lùi (S / kéo Joystick xuống): tuyệt đối KHÔNG quay mặt về phía khán giả/camera, chỉ lùi chiến thuật giữ mũi vũ khí gườm phía trước.
// - Kỹ năng Lướt Tàn Ảnh (Shadow Dash): 2 tầng tích lũy, hồi 4.5s/tầng từ player.json, hủy đòn đang vung, để lại dư ảnh 3D + thưởng hồi 1.0s & Bullet-Time khi né sát đòn.

const tmpFwd = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const wish = new THREE.Vector3();
const DASH_STEP = 0.2; // mỗi bước lướt dài tối đa (m), ngắn hơn bán kính thân

export class Player {
  constructor(model, cfg) {
    this.obj = model.root;
    this.model = model;
    this.flashMats = model.flashMats;
    this.baseEmissive = this.flashMats.map((m) => m.emissive.clone());
    this.cfg = cfg;
    this.name = cfg.name || 'Hiệp Khách';
    this.radius = cfg.radius;
    this.gender = cfg.gender || 'nam';
    this.element = cfg.element;
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.dead = false;
    this.inventory = null;
    this.gear = null;
    this.calmT = 0;
    this.regenT = 0;
    this.velocity = new THREE.Vector3();
    this.safePos = new THREE.Vector3(); // chỗ đứng hợp lệ gần nhất, để thoát khi kẹt trong tường
    this.lockFacingT = 0;
    this.buocV = new THREE.Vector3();
    this.castLockT = 0;
    this.hurtT = 0;
    this.buffSpeed = 0;
    this.job = null;
    this.mp = 0;
    this.fade = 1;
    this.fadeMats = null;
    this.mpOver = null;
    this.kimHits = 0;
    this.mocHealT = 0;
    this.hoaStacks = 0;
    this.hoaStackT = 0;
    this.stillT = 1;
    this.bossHiddenT = 0;
    this.backpedaling = false;
    this.biomeMoveMul = 1;
    this.biomeCritBonus = 0;
    this.biomeAtkMul = 1;
    this.groundNormal = new THREE.Vector3(0, 1, 0);

    // Trạng thái Lướt Tàn Ảnh (đọc toàn bộ thông số từ player.json)
    const dCfg = cfg.dash || { maxCharges: 2, cooldown: 4.5, duration: 0.22, distance: 5.4, invulnSec: 0.28, perfectRange: 4.4, perfectRefundSec: 1.0, bulletTimeScale: 0.28, bulletTimeSec: 0.55, afterimages: 4 };
    this.dashCfg = dCfg;
    this.dashCharges = dCfg.maxCharges;
    this.dashCdT = 0;
    this.dashActiveT = 0;
    this.dashBack = false;
    this.dashDir = new THREE.Vector3(0, 0, -1);
    this.invulnT = 0;
    this.dashGhostsLeft = 0;
    this.dashGhostGap = 0;
    this.dashGhostT = 0;
    this.onSpawnAfterimage = null;
  }

  get level() {
    return this.realm ? this.realm.realm * 10 + this.realm.tier : 1;
  }

  // MP tối đa và hồi MP mỗi giây theo nghề: khi chưa có nghề thì 0; đã chọn nghề (kể cả chọn nhanh ở bản thử / Vòng xoay vũ khí) thì mở đầy đủ thanh MP để dùng Pháp bảo phụ ngay
  get maxMp() {
    if (!this.job) return 0;
    const effLevel = Math.max(this.level, classes.mp.fromLevel);
    const base = this.job.mp.max + this.job.mp.maxPerLevel * (effLevel - classes.mp.fromLevel);
    return Math.round(base + Math.min(mpCap('maxMp', base), this.gear?.maxMp || 0));
  }

  get mpRegen() {
    if (!this.maxMp) return 0;
    const effLevel = Math.max(this.level, classes.mp.fromLevel);
    const base = this.job.mp.regen + this.job.mp.regenPerLevel * (effLevel - classes.mp.fromLevel);
    const r = base + Math.min(mpCap('mpRegen', base), this.gear?.mpRegen || 0);
    return this.calmT >= classes.mp.calmDelay ? r * classes.mp.outOfCombatMul : r;
  }

  updateMp(dt) {
    const max = this.maxMp;
    let add = this.mpRegen * dt;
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

  get invulnerable() {
    return this.invulnT > 0;
  }

  get attackElement() {
    const it = this.inventory?.equipped.vu_khi_chinh;
    const held = it && !(this.job && BASES[it.base].weaponSkill.startsWith('tt_'));
    return held ? it.element : this.element;
  }

  get combat() {
    const s = this.gear;
    return {
      atk: this.atk,
      baseAtk: this.baseAtk,
      bonusAtk: this.bonusAtk,
      element: this.attackElement,
      armor: this.armor,
      magicResist: this.magicResist,
      critChance: Math.min(0.75, (s?.critChance || 0) + (this.biomeCritBonus || 0)),
      critMul: Math.min(2.05, 1.5 + (s?.critDamage || 0)),
      penetration: Math.min(0.4, s?.penetration || 0),
      lethality: Math.min(36, s?.lethality || 0),
      resist: s?.resist,
    };
  }

  // Công Cơ Bản (Base ATK theo cấp độ & nghề — không nhân chồng với trang bị)
  get baseAtk() {
    return (this.cfg.atk + (this.realm?.stat('atk') || 0)) * (this.job?.stats?.atkMul || 1);
  }

  // Công Cộng Thêm (Bonus ATK từ Vũ khí chính, Pháp bảo phụ & Trang bị)
  get bonusAtk() {
    return this.gear?.atk || 0;
  }

  // Tổng Công Kích chuẩn LMHT: (Base ATK + Bonus ATK) × (1 + tổng_%_tăng_công_tuyến_tính)
  get atk() {
    const hoaBonus = this.element === 'hoa' && this.hoaStacks > 0 ? this.hoaStacks * (PASSIVES.hoa?.atkPerStack || 0.03) : 0;
    const biomeBonus = (this.biomeAtkMul || 1) - 1;
    const boostBonus = (this.mapBoostMul || 1) - 1;
    const additivePct = Math.max(0, hoaBonus + biomeBonus + boostBonus);
    return (this.baseAtk + this.bonusAtk) * (1 + additivePct);
  }

  get armor() {
    const a = this.cfg.armor + (this.gear?.armor || 0) + (this.realm?.stat('armor') || 0);
    let addPct = 0;
    if (this.element === 'tho' && PASSIVES.tho) {
      addPct += this.stillT >= PASSIVES.tho.standSec ? PASSIVES.tho.standArmorPct : PASSIVES.tho.baseArmorPct;
    }
    return a * (1 + addPct);
  }

  lifestealRate(isRanged = false) {
    const gearSteal = Math.min(0.2, this.gear?.lifesteal || 0) * (isRanged ? 0.7 : 1);
    return gearSteal + (this.job?.trait?.lifesteal || 0);
  }

  onKillMonster() {
    if (this.element !== 'hoa' || !PASSIVES.hoa) return;
    this.hoaStacks = Math.min(PASSIVES.hoa.maxStacks, this.hoaStacks + 1);
    this.hoaStackT = PASSIVES.hoa.duration;
  }

  get magicResist() {
    const mr = (this.cfg.magicResist ?? 10) + (this.gear?.magicResist || 0) + (this.realm?.stat('magicResist') || 0);
    return mr;
  }

  // Bậc Phẩm Giai cao nhất của Vũ khí và Trang bị đang mặc (0 = Tân Thủ .. 4 = Thiên Giai) & Cấp Luyện Khí (+0..+15) cho VFX hào quang
  get weaponGiaiRank() {
    const w = this.inventory?.equipped?.vu_khi_chinh;
    return w ? RARITY[w.rarity]?.rank ?? 0 : 0;
  }

  get weaponUpgradeLevel() {
    return this.inventory?.equipped?.vu_khi_chinh?.upgrade || 0;
  }

  get equippedGiaiRank() {
    const eq = this.inventory?.equipped;
    if (!eq) return 0;
    let sum = 0;
    let n = 0;
    let hi = 0;
    for (const it of Object.values(eq)) {
      if (!it) continue;
      const r = RARITY[it.rarity]?.rank ?? 0;
      sum += r;
      n++;
      if (r > hi) hi = r;
    }
    return n ? Math.max(hi, Math.round(sum / n)) : 0;
  }

  // Nhánh phòng thủ chủ đạo đang vận: 'chien_giap' | 'dao_bao' | 'hon_hop'
  get defenseArchetype() {
    const eq = this.inventory?.equipped;
    if (!eq) return 'chien_giap';
    let cg = 0;
    let db = 0;
    for (const slot of ['mu', 'ao', 'quan', 'giap_tay', 'giap_chan']) {
      const b = eq[slot] && BASES[eq[slot].base];
      if (b?.armorType === 'chien_giap') cg++;
      else if (b?.armorType === 'dao_bao') db++;
    }
    if (db > cg) return 'dao_bao';
    if (cg > db) return 'chien_giap';
    return cg > 0 ? 'hon_hop' : 'chien_giap';
  }

  get moveSpeed() {
    const envMul = this.dashActiveT > 0 ? 1 : this.biomeMoveMul || 1;
    return this.cfg.moveSpeed * (1 + (this.gear?.moveSpeed || 0) + (this.hidden ? this.hiddenSpeed || 0 : 0)) * envMul;
  }

  applyGear() {
    this.gear = this.inventory.stats(this.element);
    const baseHp = (this.cfg.maxHp + (this.realm?.stat('maxHp') || 0)) * (this.job?.stats?.hpMul || 1);
    this.maxHp = Math.round((baseHp + (this.gear?.hp || 0)) * (this.mapBoostMul || 1));
    this.hp = Math.min(this.hp, this.maxHp);
    for (const slot of this.model.slots) this.model.wear(slot, !!this.inventory.equipped[slot]);
    this.model.applyGearLook?.(this.inventory.equipped, this.equippedGiaiRank, this.defenseArchetype);
  }

  stir() {
    this.calmT = 0;
    this.regenT = 0;
  }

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

  faceInstant(dir, hold = 0.25) {
    this.obj.rotation.y = Math.atan2(dir.x, dir.z);
    this.lockFacingT = hold;
  }

  takeDamage(amount) {
    if (this.dead || this.invulnT > 0) return;
    this.stir();
    this.hp = Math.max(0, this.hp - amount);
    this.hurtT = 0.15;
    if (this.hp <= 0) this.dead = true;
  }

  // Giảm thời gian hồi Lướt khi Lướt Hoàn Hảo (Perfect Dodge)
  refundDashCooldown(sec) {
    const dCfg = this.dashCfg;
    if (this.dashCharges >= dCfg.maxCharges) return;
    this.dashCdT -= sec;
    while (this.dashCdT <= 0 && this.dashCharges < dCfg.maxCharges) {
      this.dashCharges++;
      if (this.dashCharges < dCfg.maxCharges) this.dashCdT += dCfg.cooldown;
      else this.dashCdT = 0;
    }
  }

  // Trả lại ngay n điểm lướt (Áo tơi lá)
  addDashCharge(n = 1) {
    this.dashCharges = Math.min(this.dashCfg.maxCharges, this.dashCharges + n);
    if (this.dashCharges >= this.dashCfg.maxCharges) this.dashCdT = 0;
  }

  // Kích hoạt Lướt Tàn Ảnh (2 tầng, hồi 4.5s/tầng)
  triggerDash(input, camera, game = null) {
    const dCfg = this.dashCfg;
    if (this.dead || this.dashActiveT > 0 || this.dashCharges <= 0) return false;

    this.dashCharges--;
    if (this.dashCdT <= 0) this.dashCdT = dCfg.cooldown;

    // Hủy trụ chân đang vung đòn để Lướt phản xạ tức thì
    this.castLockT = 0;
    this.lockFacingT = 0;
    game?.attack?.cancel();

    camera.getWorldDirection(tmpFwd);
    tmpFwd.y = 0;
    tmpFwd.normalize();
    tmpRight.crossVectors(tmpFwd, THREE.Object3D.DEFAULT_UP).normalize();

    const ix = input?.x || 0;
    const iy = input?.y || 0;
    const mag = Math.hypot(ix, iy);
    if (mag > 0.12) {
      this.dashDir.copy(tmpRight).multiplyScalar(ix / mag).addScaledVector(tmpFwd, iy / mag).normalize();
      this.dashBack = false;
      this.obj.rotation.y = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.getFacing(this.dashDir);
      this.dashBack = false;
    }

    this.dashActiveT = dCfg.duration;
    this.invulnT = dCfg.invulnSec;
    this.dashGhostsLeft = Math.max(1, dCfg.afterimages || 4);
    this.dashGhostGap = dCfg.duration / (this.dashGhostsLeft + 0.35);
    this.dashGhostT = 0;

    // Ngay tại điểm xuất phát nhả ngay dư ảnh đầu tiên
    this.onSpawnAfterimage?.(0.82);

    // Kiểm tra Lướt Hoàn Hảo (né sát thời khắc quái/boss đang vồ hoặc giương đòn trong bán kính nguy hiểm)
    let perfect = false;
    if (game?.monsters) {
      for (const m of game.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z) - (m.radius || 0.7);
        const reach = m.boss ? Math.max(dCfg.perfectRange + 2.4, 6.8) : dCfg.perfectRange;
        if (d > reach) continue;
        const warnDur = m.attack?.warningTime || 0.8;
        if (m.state === 'lunge' || (m.state === 'windup' && m.stateT >= warnDur * 0.35)) {
          perfect = true;
          break;
        }
      }
    }
    if (perfect) {
      this.refundDashCooldown(dCfg.perfectRefundSec);
      game?.onPerfectDash?.();
    } else {
      game?.onDash?.();
    }
    return true;
  }

  updateDashCooldown(dt) {
    const dCfg = this.dashCfg;
    if (this.invulnT > 0) this.invulnT = Math.max(0, this.invulnT - dt);
    if (this.dashCharges >= dCfg.maxCharges) {
      this.dashCdT = 0;
      return;
    }
    this.dashCdT -= dt;
    while (this.dashCdT <= 0 && this.dashCharges < dCfg.maxCharges) {
      this.dashCharges++;
      if (this.dashCharges < dCfg.maxCharges) this.dashCdT += dCfg.cooldown;
      else this.dashCdT = 0;
    }
  }

  reset(x, z, y = null) {
    this.clearFadeMats();
    this.hp = this.maxHp;
    this.mp = this.maxMp;
    this.mpOver = null;
    this.kimHits = 0;
    this.mocHealT = 0;
    this.hoaStacks = 0;
    this.hoaStackT = 0;
    this.stillT = 1;
    this.bossHiddenT = 0;
    this.backpedaling = false;
    this.biomeMoveMul = 1;
    this.biomeCritBonus = 0;
    this.biomeAtkMul = 1;
    this.groundNormal = new THREE.Vector3(0, 1, 0);
    this.dashCharges = this.dashCfg.maxCharges;
    this.dashCdT = 0;
    this.dashActiveT = 0;
    this.invulnT = 0;
    this.stir();
    this.dead = false;
    this.castLockT = 0;
    this.velocity.set(0, 0, 0);
    this.groundNormal.set(0, 1, 0);
    this.obj.position.set(x, typeof y === 'number' ? y : 0, z);
    this.safePos.copy(this.obj.position);
    // Hướng mặc định nhìn chéo Tây Bắc (-X, -Z) thuận theo trục Camera chéo 45°
    this.obj.rotation.set(0, -Math.PI * 0.75, 0);
    this.model.stop();
  }

  // Đẩy ra khỏi tường; lỡ kẹt hẳn bên trong thì trả về chỗ đứng hợp lệ gần nhất
  keepOutOfWalls(map) {
    if (!map) return;
    if (map.settleCircle) map.settleCircle(this.obj.position, this.radius, this.safePos);
    else map.resolveCircle(this.obj.position, this.radius);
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
    this.updateDashCooldown(dt);

    camera.getWorldDirection(tmpFwd);
    tmpFwd.y = 0;
    tmpFwd.normalize();
    tmpRight.crossVectors(tmpFwd, THREE.Object3D.DEFAULT_UP).normalize();

    if (this.dashActiveT > 0) {
      const dCfg = this.dashCfg;
      const stepDt = Math.min(dt, this.dashActiveT);
      this.dashActiveT -= stepDt;
      // Đường cong vận tốc bùng nổ đầu nhịp, lướt êm cuối nhịp
      const prog = 1 - this.dashActiveT / dCfg.duration;
      const burstFactor = 1.32 - 0.64 * prog;
      const dashSpeed = (dCfg.distance / dCfg.duration) * burstFactor;
      this.velocity.copy(this.dashDir).multiplyScalar(dashSpeed);
      // Đi từng bước ngắn: máy chậm một khung lướt được cả mét, nhảy một bước là lọt vào trong tường
      const steps = Math.max(1, Math.ceil((dashSpeed * stepDt) / DASH_STEP));
      for (let i = 0; i < steps; i++) {
        this.obj.position.addScaledVector(this.velocity, stepDt / steps);
        this.keepOutOfWalls(map);
      }
      if (map) {
        if (map.heightAt) {
          const gy = map.heightAt(this.obj.position.x, this.obj.position.z);
          this.obj.position.y = Math.abs(gy - this.obj.position.y) > 2.2 ? gy : this.obj.position.y + (gy - this.obj.position.y) * Math.min(1, dt * 32);
        }
        map.normalAt?.(this.obj.position.x, this.obj.position.z, this.groundNormal);
      }

      this.dashGhostT += stepDt;
      if (this.dashGhostsLeft > 0 && this.dashGhostT >= this.dashGhostGap) {
        this.dashGhostT -= this.dashGhostGap;
        this.dashGhostsLeft--;
        this.onSpawnAfterimage?.(0.68 - prog * 0.25);
      }

      this.stillT = 0;
      this.model.update(dt, {
        speed: this.moveSpeed * 1.35,
        run: 1,
        backpedal: this.dashBack,
        dashing: 1,
        calm: false,
        dead: this.dead,
        groundN: map?.normalAt ? this.groundNormal : null,
        glow: elements.palettes[this.attackElement].secondary,
      });
      this.updateFade(dt);
      if (this.hurtT > 0) this.hurtT -= dt;
      const hk = Math.max(0, this.hurtT / 0.15);
      this.flashMats.forEach((m, i) => (m.emissive.copy(this.baseEmissive[i]).r += hk * 4));
      return;
    }

    const planted = this.dead || this.castLockT > 0;
    let ix = planted ? 0 : input.x;
    let iy = planted ? 0 : input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    // Di chuyển tự do 360° + Vật lý độ dốc thực: leo dốc cao bước chân đầm lại nhẹ (-8.5%), đổ dốc lao xuống lướt thoát chân (+12.5%)
    const hasInput = !planted && mag > 0.08;
    this.backpedaling = false;
    const isBackpedal = false;
    let speedMul = 1.0;

    wish.copy(tmpRight).multiplyScalar(ix).addScaledVector(tmpFwd, iy);
    if (hasInput && this.groundNormal && this.groundNormal.y < 0.996) {
      // Vector pháp tuyến mặt dốc nghiêng ngược hướng lên dốc: dot(wishDir, groundNormal.xz) < 0 là leo lên, > 0 là chạy xuống
      const slopeDot = wish.x * this.groundNormal.x + wish.z * this.groundNormal.z;
      if (slopeDot < -0.04) {
        speedMul = 1 - Math.min(rules.highGround.climbSlowMax, (-slopeDot - 0.04) * 0.24);
      } else if (slopeDot > 0.04) {
        speedMul = 1 + Math.min(rules.highGround.descendFastMax, (slopeDot - 0.04) * 0.34);
      }
    }
    wish.multiplyScalar(this.moveSpeed * speedMul);

    const k = 1 - Math.exp(-(planted ? 36 : this.cfg.accel) * dt);
    this.velocity.lerp(wish, k);
    this.obj.position.addScaledVector(this.velocity, dt);
    if (map) {
      this.keepOutOfWalls(map);
      if (map.heightAt) {
        const gy = map.heightAt(this.obj.position.x, this.obj.position.z);
        this.obj.position.y = Math.abs(gy - this.obj.position.y) > 2.2 ? gy : this.obj.position.y + (gy - this.obj.position.y) * Math.min(1, dt * 28);
      } else {
        this.obj.position.y = 0;
      }
      map.normalAt?.(this.obj.position.x, this.obj.position.z, this.groundNormal);
    }

    const speed = this.velocity.length();
    this.stillT = speed < 0.15 ? this.stillT + dt : 0;

    if (hasInput && speed > 0.2 && this.lockFacingT <= 0) {
      const targetYaw = Math.atan2(wish.x, wish.z);
      let d = targetYaw - this.obj.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.obj.rotation.y += d * (1 - Math.exp(-this.cfg.turnSpeed * dt));
    }

    this.model.update(dt, {
      speed,
      run: Math.min(1, speed / (this.cfg.moveSpeed * speedMul)),
      backpedal: isBackpedal,
      dashing: 0,
      calm: this.calmT >= this.cfg.regen.delay,
      dead: this.dead,
      groundN: map?.normalAt ? this.groundNormal : null,
      glow: elements.palettes[this.attackElement].secondary,
    });
    // Nhịp đánh có bước chân thật (rìu): thân đi theo bàn chân
    if (this.model.layBuoc?.(this.buocV) && !this.dead) {
      this.buocDon?.(this.buocV.applyQuaternion(this.obj.quaternion).setY(0));
    }

    this.updateFade(dt);

    if (this.hurtT > 0) this.hurtT -= dt;
    const hk = Math.max(0, this.hurtT / 0.15);
    this.flashMats.forEach((m, i) => (m.emissive.copy(this.baseEmissive[i]).r += hk * 4));
  }
}
