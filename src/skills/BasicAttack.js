import * as THREE from 'three';
import { computeDamage } from '../combat/damage.js';
import comboData from '../data/combo.json';
import VFX_TIMING from '../data/vfx_timing.json';
import { Projectiles } from './Projectiles.js';
import { SWEEP_EASE } from '../render/weapons/can_dai.js';

// Đánh thường theo dữ liệu skill (GDD 5.2, 9.2): đoản kiếm chém vùng nón, cung gỗ và mảnh ngọc tàn phiến bắn đạn (Projectiles.js).
// - Giữ nút để đánh liên tục theo tốc đánh.
// - Tự nhắm: quái gần nhất nhìn thấy được (không bị tường chắn, không trong mây mù).
//   Không có quái trong tầm thì chém theo hướng nhân vật đang quay.
// - Đánh 3 nhịp (combo.json, GDD 5.2.1): nhịp 3 phải vận sức, hitbox rộng và mạnh hơn.
//   Quá chainWindow giây không đánh tiếp thì về nhịp 1.
// - Vùng nón: trúng tối đa maxTargets quái gần nhất trong nón. Nhịp có arc, range thì nón và vệt chém theo đúng đường kiếm.
// - Đòn mang hành của vũ khí chính; mỗi đòn trúng có tỷ lệ gắn hiệu ứng hành (src/combat/Status.js).

// Vũ khí nghề có hiệu ứng tạm riêng (đường đâm, luồng xuyên, gai đá) thì không mượn
const PLACEHOLDER_OWN = new Set(['ds_gi_attack', 'ps_cc_attack', 'ps_gt_t_attack', 'ps_gt_t_attack3']);
const PLAIN = [{ swing: -1 }, { swing: 1 }]; // vũ khí không theo luật 3 nhịp
const FIN = comboData.finisher;
const METEOR = comboData.meteor;
const tmpDir = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class BasicAttack {
  constructor(skill, game) {
    this.game = game;
    this.shots = new Projectiles(game);
    this.cooldown = 0;
    this.pending = null; // đòn đang vận sức
    this.falls = []; // thiên thạch đang rơi (Gậy thần)
    this.swept = []; // quái chờ lưỡi rìu quét tới
    this.setSkill(skill);
  }

  // Đổi vũ khí
  setSkill(skill) {
    this.skill = skill;
    // Vũ khí nghề chưa có nhịp riêng thì mượn nhịp của vũ khí Tán tu cùng kiểu (việc 3.10, combo.json: borrow)
    const lend = comboData.borrow?.[skill.id];
    this.steps = comboData.weapons[skill.id] || comboData.weapons[lend] || PLAIN;
    // Chưa có VFX thật của vũ khí nghề thì mượn VFX của vũ khí Tán tu cùng kiểu
    this.baseVfx = lend && !this.game.vfx.hasReal(skill.vfxId) && !PLACEHOLDER_OWN.has(skill.vfxId) ? `${lend}_attack` : skill.vfxId;
    this.reset();
  }

  // Bỏ đòn đang vận sức và đạn đang bay, về nhịp 1
  reset() {
    this.cancel();
    this.shots.clear();
    for (const f of this.falls) this.game.vfx.stop(f.vfx);
    this.falls.length = 0;
  }

  cancel() {
    if (this.pending?.vfx) this.game.vfx.stop(this.pending.vfx);
    this.pending = null;
    this.swept.length = 0;
    this.tip = null;
    this.step = 0; // nhịp sắp đánh
    this.game.player.castLockT = 0;
  }

  get interval() {
    // Trần tốc đánh 3 lần/giây (GDD 7.3)
    return 1 / Math.min(3, this.skill.attackSpeed * (1 + (this.game.player.gear?.attackSpeed || 0) + this.game.player.buffSpeed));
  }

  // Quái được nhắm (dùng cho cả vòng đỏ cam dưới chân)
  findTarget(maxRange) {
    const g = this.game;
    const p = g.player.pos;
    let best = null;
    let bestD = Infinity;
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - m.radius;
      if (d > maxRange || d >= bestD) continue;
      if (!g.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      best = m;
      bestD = d;
    }
    return best;
  }

  update(dt, held) {
    this.cooldown -= dt;
    this.shots.update(dt);
    this.updateFalls(dt);
    // Mũi giáo sáng bám theo giáo cả lúc đâm ra và thu về, tới khi hiệu ứng tắt
    if (this.tip) {
      if (this.tip.vfx && !this.game.vfx.isAlive(this.tip.vfx)) this.tip = null;
      else {
        this.game.player.model.muzzle(this.tip.tip);
        this.tipEnd(this.tip);
      }
    }
    if (this.game.player.dead) return this.cancel();
    this.updateSwept(dt);
    if (this.pending) {
      const a = this.pending;
      this.follow(a); // hiệu ứng vận sức đi theo người
      a.wait -= dt;
      if (a.showVfx && a.wait <= a.lead) {
        a.showVfx();
        a.showVfx = null;
      }
      if (a.wait <= 0) {
        this.pending = null;
        this.strike(a);
      }
      return;
    }
    if (this.cooldown < -comboData.chainWindow) this.step = 0;
    if (!held || this.cooldown > 0) return;
    this.begin();
  }

  // Bắt đầu một nhịp: nhắm, quay người, phát hiệu ứng; nhịp 3 vận sức xong mới trúng
  begin() {
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const step = this.steps[this.step];
    const range = step.range || s.range;
    this.step = (this.step + 1) % this.steps.length;
    const next = this.steps[this.step];
    const fin = step.finisher ? { ...FIN, ...step.finisher } : null; // nhịp có số riêng thì đè lên số chung
    const base = this.interval;
    // time, damage của riêng từng nhịp (giáo múa lâu hơn nên mỗi đòn mạnh hơn tương ứng)
    const windup = base * ((step.time || fin?.time || 1) - 1);
    this.cooldown = base + windup;
    const contact = Math.min(step.contact || 0, base * 0.42); // tốc đánh cao thì ra đòn sớm theo
    const [from, to] = step.arc || [0, 0];
    const sweep = Math.min(step.sweep || 0, this.cooldown * 0.42); // rìu: lưỡi quét hết cung trong bao lâu
    const angle = step.arc ? Math.abs(to - from) : s.shape.angle * (fin ? fin.hitbox : 1);

    const target = this.findTarget(range);
    if (target) {
      tmpDir.set(target.pos.x - p.x, 0, target.pos.z - p.z).normalize();
      player.faceInstant(tmpDir, 0.25 + windup);
    } else {
      player.getFacing(tmpDir);
    }
    player.model.play(step.pose, windup, this.cooldown, next.pose, windup + contact);

    // dir: giữa vùng quét, có thể lệch sang bên so với hướng nhìn
    const shoot = typeof s.projectileSpeed === 'number'; // 'instant': luồng xuyên ra ngay, không bay
    const meteor = s.shape.type === 'meteor';
    const dir = tmpDir.clone().applyAxisAngle(UP, THREE.MathUtils.degToRad((from + to) / 2));
    const a = { dir, look: tmpDir.clone(), origin: p.clone(), angle, range, width: step.width, shoot, target, size: fin ? fin.hitbox : 1, coef: s.damageCoef * (step.damage || fin?.damage || 1), wait: windup + contact, shake: step.shake, vfxId: null, sweep, ripple: step.ripple || 0, arc: step.arc };
    // Giáo: hiệu ứng mọc ra từ mũi giáo thật (bám theo từng khung), hướng chếch lên/xuống theo động tác đâm (phiên 19b)
    if (meteor) this.aimMeteor(a, true);
    // Gậy thần hành Thổ: gai đất trồi dưới chân quái (bám theo quái tới lúc trồi), đầu gậy sáng lúc cast
    if (s.shape.type === 'ground_instant') {
      a.ground = true;
      a.staff = player.model.muzzle(new THREE.Vector3());
      a.end = target ? new THREE.Vector3(target.pos.x, 0, target.pos.z) : new THREE.Vector3(p.x + tmpDir.x * METEOR.noTarget, 0, p.z + tmpDir.z * METEOR.noTarget);
    }
    const lean = shoot || meteor ? null : player.model.thrust?.(step.pose);
    if (typeof lean === 'number') {
      a.tip = player.model.muzzle(new THREE.Vector3());
      a.aim = dir.clone().multiplyScalar(Math.cos(lean)).setY(Math.sin(lean));
      // Điểm cuối đường đâm, đi theo mũi giáo thật mỗi khung (tipEnd); VFX đọc lúc bung (phiên 19c)
      a.end = new THREE.Vector3();
      this.tipEnd(a);
    }
    // Trụ chân đứng yên tại chỗ khi vung chém, bắn tên hoặc tung chưởng (HUY chốt 2026-12-10, kiểu LMHT; trừ chiêu ghi rõ moveWhileCast)
    if (!s.moveWhileCast) player.lockMove(a.wait + (shoot ? 0.06 : fin ? 0.14 : 0.1) + sweep);
    // Nhịp 3 có VFX riêng nhưng chưa có bản thật thì dùng VFX đang mượn
    const vfxId = step.vfxId && (g.vfx.hasReal(step.vfxId) || this.baseVfx === s.vfxId) ? step.vfxId : this.baseVfx;
    a.vfxId = vfxId;
    const timing = { ...VFX_TIMING[vfxId] };
    if (windup) timing.charge = windup * 1000;
    if (sweep) timing.burst = sweep * 1000;
    if (meteor) {
      timing.charge = a.wait * 1000;
      timing.burst = METEOR.fall * 1000;
      player.lockFacingT = Math.max(player.lockFacingT, a.wait + 0.15);
    }
    if (shoot) {
      timing.charge = a.wait * 1000 * (step.lead || 1);
      player.lockFacingT = Math.max(player.lockFacingT, a.wait + 0.15);
      this.follow(a);
    }
    a.lead = timing.charge / 1000;
    const element = player.attackElement;
    // Lóe sáng trước, vệt chém và sát thương ra đúng lúc lưỡi kiếm quét tới (combo.json: contact)
    const showVfx = () => (a.vfx = g.vfx.play(vfxId, {
      element,
      origin: a.sky || (a.ground && a.end) || a.tip || a.origin,
      direction: a.fallDir || a.aim || a.dir,
      ...(a.end && { targetPoint: a.end }), // giáo: vệt gió dài từ mũi giáo tới hết tầm đâm (live bên dưới: không chép)
      ...(a.staff && { tip: a.staff }), // Gậy thần: đầu gậy (sáng lúc cast)
      angle,
      range,
      radius: shoot || meteor ? (s.shape.width / 2) * a.size * (s.id === 'tt_cg' ? comboData.arrowScale : 1) : range,
      live: shoot || !!a.end || s.shape.type === 'line_pierce',
      size: a.size, // nhịp 3: 1,25 (finisher.hitbox)
      essential: true,
      swing: step.swing || Math.sign(to - from),
      timing,
    }));
    if (step.contact) a.showVfx = showVfx;
    else showVfx();
    if (a.tip) this.tip = a;
    if (a.wait > 0) this.pending = a;
    else this.strike(a);
  }

  // Điểm cuối đường đâm của giáo: từ mũi giáo thật đi tiếp theo hướng đâm tới hết tầm (tầm tính từ chân), ít nhất 0,6 m
  tipEnd(a) {
    const p = this.game.player.pos;
    const left = Math.max(0.6, a.range - Math.hypot(a.tip.x - p.x, a.tip.z - p.z));
    a.end.copy(a.tip).addScaledVector(a.aim, left);
  }

  // Thiên thạch (Gậy thần): điểm rơi bám mục tiêu, chỗ bắt đầu rơi ở trên trời, lùi về phía người chơi để rơi chéo 45°.
  // Mục tiêu đang lướt / vồ thì thôi bám: giữ điểm rơi cũ, nên né được (HUY 2026-12-13)
  aimMeteor(a, first = false) {
    const p = this.game.player.pos;
    const t = a.target;
    if (first) {
      a.end = new THREE.Vector3();
      a.sky = new THREE.Vector3();
      a.fallDir = new THREE.Vector3();
      a.staff = this.game.player.model.muzzle(new THREE.Vector3());
      a.locked = false;
      if (t) a.end.set(t.pos.x, 0, t.pos.z);
      else a.end.set(p.x + a.look.x * METEOR.noTarget, 0, p.z + a.look.z * METEOR.noTarget);
    }
    if (t && !t.dead && !a.locked) {
      if (t.state === 'lunge') a.locked = true;
      else a.end.set(t.pos.x, 0, t.pos.z);
    }
    if (first || !a.falling) {
      // Hướng rơi theo hướng từ người tới điểm rơi (rơi về phía địch, xa người chơi)
      tmpDir.set(a.end.x - p.x, 0, a.end.z - p.z);
      if (tmpDir.lengthSq() < 0.01) tmpDir.copy(a.look);
      a.fallDir.copy(tmpDir.normalize()).setY(-1).normalize();
    }
    a.top = a.top || new THREE.Vector3();
    a.top.copy(a.end).addScaledVector(a.fallDir, -METEOR.height / -a.fallDir.y);
    if (!a.falling) a.sky.copy(a.top);
  }

  updateFalls(dt) {
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const a = this.falls[i];
      a.t += dt;
      this.aimMeteor(a);
      const k = Math.min(1, a.t / METEOR.fall);
      a.sky.copy(a.top).lerp(a.end, k);
      if (k < 1) continue;
      this.falls.splice(i, 1);
      if (a.vfx) this.game.vfx.release(a.vfx);
      if (a.shake) this.game.vfx.shake(a.shake);
      const m = a.target;
      const r = (this.skill.shape.width || 0.3) * a.size * 0.5;
      if (m && !m.dead && !m.immune && Math.hypot(m.pos.x - a.end.x, m.pos.z - a.end.z) <= m.radius + r) this.damage([m], a.fallDir.clone().setY(0).normalize(), a.coef, this.skill);
    }
  }

  // Đạn đang lên tay thì ở chỗ vũ khí, chém thì ở chân nhân vật
  follow(a) {
    const { player } = this.game;
    if (a.staff) player.model.muzzle(a.staff);
    if (a.sky) this.aimMeteor(a);
    if (a.ground && a.target && !a.target.dead) a.end.set(a.target.pos.x, 0, a.target.pos.z);
    if (a.shoot) player.model.muzzle(a.origin);
    else a.origin.copy(player.pos);
  }

  launch(a) {
    const g = this.game;
    if (a.shake) g.vfx.shake(a.shake);
    const s = this.skill;
    const p = g.player.pos;
    // Tay cầm vũ khí thò qua tường thì bắn từ chỗ đứng
    if (!g.map.hasLineOfSight(p.x, p.z, a.origin.x, a.origin.z) || g.map.isWallAt(a.origin.x, a.origin.z)) a.origin.set(p.x, a.origin.y, p.z);
    const aim = a.target && !a.target.dead ? a.target.pos : null;
    if (aim) a.dir.set(aim.x - a.origin.x, 0, aim.z - a.origin.z).normalize();
    this.shots.add({
      pos: a.origin,
      dir: a.dir,
      speed: s.projectileSpeed,
      range: a.range,
      width: s.shape.width * a.size,
      maxTargets: s.maxTargets,
      target: s.homing ? a.target : null,
      vfx: a.vfx,
      onHit: (m, dir, first) => this.damage([m], dir, a.coef, s, first),
    });
    // Nỏ: thêm mũi tên toả hình nón; Phi châm: thêm phi châm nối đuôi (GDD 5.2, việc 3.10)
    const n = s.hitsPerAttack || 1;
    for (let i = 1; i < n; i++) {
      const dir = a.dir.clone();
      const pos = a.origin.clone();
      if (s.shape.type === 'cone_volley') dir.applyAxisAngle(UP, THREE.MathUtils.degToRad(s.shape.angle) * ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / (n - 1));
      else pos.addScaledVector(dir, -0.8 * i);
      this.shots.add({
        pos,
        dir,
        speed: s.projectileSpeed,
        range: a.range + (s.shape.type === 'cone_volley' ? 0 : 0.8 * i),
        width: s.shape.width ?? 0.3,
        maxTargets: s.maxTargets,
        target: s.homing && s.shape.type !== 'cone_volley' ? a.target : null,
        vfx: g.vfx.play(a.vfxId || this.baseVfx, { element: g.player.attackElement, origin: pos, direction: dir, radius: (s.shape.width ?? 0.3) / 2, live: true, loop: true, timing: { charge: 0, burst: 400, fade: 200 } }),
        onHit: (m, d) => this.damage([m], d, a.coef, s, false),
      });
    }
  }

  // Bắn đạn, hoặc gây sát thương cho quái trong nón
  strike(a) {
    if (a.shoot) return this.launch(a);
    if (a.sky) {
      a.falling = true;
      a.t = 0;
      return this.falls.push(a);
    }
    // Nhịp có arc thì chém vùng nón dù vũ khí là kiểu đâm thẳng (thương đòn 2)
    const type = a.arc ? 'cone' : this.skill.shape.type;
    if (a.shake && !a.ripple) this.game.vfx.shake(a.shake);
    if (type === 'line' || type === 'line_pierce') return this.strikeLine(a);
    if (type === 'ground_instant') return a.target && !a.target.dead && this.damage([a.target], a.look, a.coef, this.skill);
    const { dir, look, angle, range, coef } = a;
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const half = THREE.MathUtils.degToRad(angle) / 2;
    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d - m.radius > range) continue;
      const ang = d > 0.01 ? Math.acos(Math.max(-1, Math.min(1, (dx * dir.x + dz * dir.z) / d))) : 0;
      // Quái sát người (chồng lên nhân vật) thì luôn trúng
      if (ang > half && d > m.radius + player.radius) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d });
    }
    hits.sort((a, b) => a.d - b.d);
    hits.length = Math.min(hits.length, s.maxTargets);
    if (hits.length && (a.sweep || a.ripple)) {
      // Rìu: quái trúng lần lượt lúc lưỡi rìu quét tới (hoặc chấn động lan tới), chỉ con đầu khựng hình
      const [from, to] = a.arc.map(THREE.MathUtils.degToRad);
      const list = hits.map(({ m, d }) => {
        if (!a.sweep) return { m, t: (Math.min(d, range) / range) * a.ripple, dir: look, coef, s, feel: false };
        const dx = m.pos.x - p.x;
        const dz = m.pos.z - p.z;
        const at = Math.atan2(dx * look.z - dz * look.x, dx * look.x + dz * look.z);
        return { m, t: Math.max(0, Math.min(1, (at - from) / (to - from))) ** (1 / SWEEP_EASE) * a.sweep, dir: look, coef, s, feel: false };
      });
      list.sort((x, y) => x.t - y.t)[0].feel = true;
      this.swept.push(...list);
      this.updateSwept(0);
    } else if (hits.length) this.damage(hits.map((h) => h.m), look, coef, s);
  }

  updateSwept(dt) {
    for (const h of this.swept) h.t -= dt;
    for (const h of this.swept.filter((x) => x.t <= 0)) if (!h.m.dead && !h.m.immune) this.damage([h.m], h.dir, h.coef, h.s, h.feel);
    if (this.swept.length) this.swept = this.swept.filter((x) => x.t > 0);
  }

  // Giáo đâm thẳng, Chuỗi cườm luồng năng lượng xuyên mọi mục tiêu thẳng hàng (GDD 5.2)
  strikeLine(a) {
    const g = this.game;
    const s = this.skill;
    const p = g.player.pos;
    const dir = a.target && !a.target.dead ? tmpDir.set(a.target.pos.x - p.x, 0, a.target.pos.z - p.z).normalize() : a.look;
    const half = ((a.width || s.shape.width || 1) * (a.width ? 1 : a.size)) / 2;
    const most = s.maxTargets === 'all' ? Infinity : s.maxTargets;
    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const along = dx * dir.x + dz * dir.z;
      if (along < -m.radius || along > a.range + m.radius) continue;
      if (Math.abs(dx * dir.z - dz * dir.x) > half + m.radius) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d: along });
    }
    hits.sort((x, y) => x.d - y.d);
    hits.length = Math.min(hits.length, most);
    if (hits.length && a.ripple) {
      // Thương đòn 3: vết nứt chạy từ chân ra hết tầm, quái trúng lần lượt; rung màn hình lúc cán bổ xuống đất
      if (a.shake) g.vfx.shake(a.shake);
      const list = hits.map(({ m, d }) => ({ m, t: (Math.max(0, d) / a.range) * a.ripple, dir: dir.clone(), coef: a.coef, s, feel: false }));
      list[0].feel = true;
      this.swept.push(...list);
      this.updateSwept(0);
    } else if (hits.length) this.damage(hits.map((h) => h.m), dir.clone(), a.coef, s);
  }

  // s: kỹ năng lúc ra đòn
  // feel: có khựng hình và rung không (mũi tên xuyên chỉ khựng ở con đầu)
  damage(hits, dir, coef, s, feel = true) {
    const g = this.game;
    const { player } = g;
    player.stir();
    let dealt = 0;
    const me = player.combat;
    // Áo tơi lá: đánh thì lộ diện, lá rừng bung tán loạn, đòn đầu mạnh hơn (việc 3.11)
    const ambush = player.ambush ? 1 + player.ambush : 1;
    if (player.hiddenVfx) {
      g.vfx.release(player.hiddenVfx);
      player.hiddenVfx = null;
    }
    player.hidden = 0;
    player.ambush = 0;
    const trait = player.job?.trait;
    for (const m of hits) {
      if (m.dead) continue; // vừa chết vì ấn lửa nổ lan
      // Xạ tiễn "Bách bộ xuyên dương" (GDD 4.4): mục tiêu xa thì sát thương cộng thêm
      const far = trait?.farBonus && Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) > trait.farRange ? 1 + trait.farBonus : 1;
      const { amount, crit } = computeDamage(me, coef * ambush * far, s.damageType, m.combat);
      m.takeHit(amount);
      dealt += amount;
      g.ui.damageNumber(m.pos, amount, `${s.damageType}${crit ? ' crit' : ''}`);
      const hitKind =
        s.damageType === 'magic'
          ? 'magic'
          : s.id === 'ds_rx'
            ? 'blunt'
            : s.id === 'ds_gi' || s.id === 'xt_cu' || s.id === 'xt_no' || s.id === 'xt_pc' || s.id === 'tt_cg'
              ? 'pierce'
              : 'slash';
      const hitY = Math.min(1.85, Math.max(0.62, (m.radius || 0.6) * (m.boss ? 1.15 : 1.05)));
      g.vfx.play('tia_trung_don', {
        element: me.element,
        origin: new THREE.Vector3(m.pos.x, hitY, m.pos.z),
        direction: dir,
        kind: hitKind,
      });
      m.status.onBasicHit(me.element, me, s.elementProcChance);
    }
    const steal = (player.gear?.lifesteal || 0) + (trait?.lifesteal || 0); // Đấu sĩ "Chiến ý" (GDD 4.4)
    if (steal && !player.dead) player.hp = Math.min(player.maxHp, player.hp + dealt * steal);
    // Cảm giác đòn (GDD 11.2)
    if (!feel) return;
    g.vfx.hitStop(g.feel.hitStopMs);
    g.vfx.shake(g.feel.hitShake);
  }
}
