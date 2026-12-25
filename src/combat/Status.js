import effectData from '../data/element_effects.json';
import rules from '../data/status_rules.json';
import { computeDamage } from './damage.js';

// Hiệu ứng hành trên một con quái (GDD 5.1):
// Kim phá giáp · Mộc độc · Thủy làm chậm · Hỏa ấn (đủ 3 thì nổ lan) · Thổ bất động.
// Mỗi hành tối đa 1 hiệu ứng trên mỗi con; hiệu ứng khác hành tồn tại song song.

export const EFFECTS = effectData.data;

export class Status {
  constructor(mob) {
    this.mob = mob;
    this.on = {}; // hành → { t: giây còn lại, vfx, ... }
    this.immune = {}; // hành → giây miễn nhiễm còn lại
    this.rootCount = 0;
    this.ccCount = 0;
    this.ccSlowT = 0;
    this.ccSlow = rules.root.bossSlow;
    this.yeuT = 0; // Tù và: đang nhận thêm sát thương
    this.yeu = 0;
  }

  // Phần sát thương nhận thêm
  get nhanThem() {
    return this.yeuT > 0 ? this.yeu : 0;
  }

  lamYeu(phan, giay) {
    this.yeu = this.yeuT > 0 ? Math.max(this.yeu, phan) : phan;
    this.yeuT = Math.max(this.yeuT, giay);
  }

  // Làm chậm từ skill vũ khí phụ (Phi tiễn lên trùm)
  lamCham(phan, giay) {
    this.ccSlow = phan;
    this.ccSlowT = giay;
  }

  get armorMul() {
    return this.on.kim ? 1 - EFFECTS.kim.value : 1;
  }

  get rooted() {
    return !!this.on.tho && !this.on.tho.slow;
  }

  get moveMul() {
    if (this.rooted) return 0;
    const slow = Math.max(this.on.thuy ? EFFECTS.thuy.value[0] : 0, this.on.tho?.slow || 0, this.ccSlowT > 0 ? this.ccSlow : 0);
    return 1 - slow;
  }

  get attackMul() {
    return this.on.thuy ? 1 - EFFECTS.thuy.value[1] : 1;
  }

  get marks() {
    return this.on.hoa?.marks || 0;
  }

  // Một đòn đánh thường trúng. attacker: chỉ số người đánh; chance: tỷ lệ kích hoạt của vũ khí
  onBasicHit(element, attacker, chance, rng = Math.random) {
    if (this.mob.dead || this.mob.immune || !EFFECTS[element]) return;
    // Đã có Hỏa ấn thì đòn sau chắc chắn cộng ấn
    if (element === 'hoa' && this.on.hoa) return this.addMark(attacker);
    const p = chance >= 1 ? 1 : (rules.procChance[element] ?? chance);
    if (rng() < p) this.apply(element, attacker);
  }

  // Đòn skill vũ khí phụ trúng: dùng đúng tỷ lệ kích hoạt của skill trong bảng Excel
  onSkillHit(element, attacker, chance, rng = Math.random) {
    if (this.mob.dead || this.mob.immune || !EFFECTS[element]) return;
    if (element === 'hoa' && this.on.hoa) return this.addMark(attacker);
    if (rng() < chance) this.apply(element, attacker);
  }

  // Khống chế cứng từ skill vũ khí phụ (GDD 5.1): Boss đổi thành chậm 50%, Tinh anh giảm dần 100 -> 50 -> 25% rồi miễn 5s
  applyHardCC(duration) {
    if (this.mob.dead || this.mob.immune || duration <= 0) return 0;
    if (this.mob.boss) {
      const d = duration * rules.slow.strongDuration;
      this.ccSlow = rules.root.bossSlow;
      this.ccSlowT = Math.max(this.ccSlowT, d);
      return d;
    }
    if (this.mob.elite) {
      if (this.immune.cc > 0) return 0;
      const step = rules.root.eliteSteps[this.ccCount++] ?? 0.25;
      const dur = duration * step;
      if (this.ccCount >= rules.root.eliteSteps.length) {
        this.immune.cc = rules.root.eliteImmune;
        this.ccCount = 0;
      }
      this.mob.ccT = Math.max(this.mob.ccT || 0, dur);
      return dur;
    }
    this.mob.ccT = Math.max(this.mob.ccT || 0, duration);
    return duration;
  }

  apply(element, attacker) {
    if (this.immune[element] > 0) return;
    const { mob } = this;
    const e = EFFECTS[element];
    let time = e.duration;
    if (element === 'hoa') return this.addMark(attacker);
    if (element === 'thuy' && (mob.elite || mob.boss)) time *= rules.slow.strongDuration;
    if (element === 'tho') {
      if (this.on.tho) return; // không cộng dồn, không làm mới
      if (mob.elite) time *= rules.root.eliteSteps[this.rootCount++];
    }
    const s = this.start(element, time);
    if (element === 'moc') {
      s.attacker = attacker;
      s.tick ??= e.tickInterval;
    }
    if (element === 'tho') {
      if (mob.boss) s.slow = rules.root.bossSlow;
      else mob.onRooted();
    }
  }

  // Bật hiệu ứng, hoặc làm mới thời gian nếu đang có
  start(element, time) {
    const { mob } = this;
    const { vfx } = mob.game;
    const s = this.on[element] || (this.on[element] = { vfx: null });
    s.t = time;
    if (vfx.isAlive(s.vfx)) vfx.refresh(s.vfx);
    else s.vfx = vfx.play(EFFECTS[element].vfxId, { element, origin: mob.pos, direction: mob.dir, radius: mob.radius, range: mob.height, live: true });
    return s;
  }

  addMark(attacker) {
    const e = EFFECTS.hoa;
    const had = this.marks;
    const s = this.start('hoa', e.duration);
    s.marks = had + 1;
    if (s.marks >= e.value) {
      this.end('hoa');
      this.explode(attacker);
    } else if (had) this.mob.game.vfx.retrigger(s.vfx); // hiện thêm 1 ấn
  }

  // Đủ 3 ấn: nổ lan quanh mục tiêu (trúng cả mục tiêu), không gắn thêm ấn
  explode(attacker) {
    const { mob } = this;
    const g = mob.game;
    const e = EFFECTS.hoa;
    const at = mob.pos.clone();
    g.vfx.play('hoa_an_no', { element: 'hoa', origin: at, radius: e.radius, range: mob.height });
    for (const m of g.monsters.slice()) {
      if (m.dead || m.immune) continue;
      if (Math.hypot(m.pos.x - at.x, m.pos.z - at.z) - m.radius > e.radius) continue;
      if (m !== mob && !g.map.hasLineOfSight(at.x, at.z, m.pos.x, m.pos.z)) continue;
      const { amount } = computeDamage({ ...attacker, element: 'hoa', critChance: 0 }, e.damageCoef, e.damageType, m.combat);
      m.takeHit(amount, true);
      g.ui.damageNumber(m.pos, amount, 'hoa');
    }
  }

  end(element) {
    const s = this.on[element];
    if (!s) return;
    this.mob.game.vfx.release(s.vfx);
    delete this.on[element];
  }

  clear() {
    for (const k of Object.keys(this.on)) this.end(k);
    this.immune = {};
    this.rootCount = 0;
    this.ccCount = 0;
    this.ccSlowT = 0;
    this.yeuT = 0;
  }

  update(dt) {
    if (this.yeuT > 0) this.yeuT -= dt;
    if (this.ccSlowT > 0) this.ccSlowT = Math.max(0, this.ccSlowT - dt);
    for (const k in this.immune) this.immune[k] -= dt;
    for (const k of Object.keys(this.on)) {
      const s = this.on[k];
      if (!s) continue;
      const e = EFFECTS[k];
      if (k === 'moc') {
        s.tick -= dt;
        while (s.tick <= 1e-5) {
          s.tick += e.tickInterval;
          this.poison(s.attacker, e);
          if (this.on.moc !== s) return; // chết hoặc boss đổi giai đoạn vì độc
        }
      }
      s.t -= dt;
      if (s.t > 0) continue;
      this.end(k);
      let wait = e.immunityAfter;
      if (k === 'tho' && this.rootCount >= rules.root.eliteSteps.length) {
        wait = rules.root.eliteImmune;
        this.rootCount = 0;
      }
      if (wait) this.immune[k] = wait;
    }
  }

  poison(attacker, e) {
    const { mob } = this;
    if (mob.immune) return;
    const { amount } = computeDamage({ ...attacker, element: 'moc', critChance: 0 }, e.damageCoef, e.damageType, mob.combat);
    mob.game.player.stir();
    mob.game.ui.damageNumber(mob.pos, amount, 'moc');
    mob.takeHit(amount, true);
  }
}
