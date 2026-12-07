import * as THREE from 'three';
import { computeDamage } from '../combat/damage.js';
import comboData from '../data/combo.json';
import VFX_TIMING from '../data/vfx_timing.json';

// Đánh thường theo dữ liệu skill (GDD 5.2, 9.2). Bản thử dùng đoản kiếm Tán tu (tt_dk).
// - Giữ nút để đánh liên tục theo tốc đánh.
// - Tự nhắm: quái gần nhất nhìn thấy được (không bị tường chắn, không trong mây mù).
//   Không có quái trong tầm thì chém theo hướng nhân vật đang quay.
// - Đánh 3 nhịp (combo.json, GDD 5.2.1): nhịp 3 phải vận sức, hitbox rộng và mạnh hơn.
//   Quá chainWindow giây không đánh tiếp thì về nhịp 1.
// - Vùng nón: trúng tối đa maxTargets quái gần nhất trong nón.
// - Đòn mang hành của vũ khí chính; mỗi đòn trúng có tỷ lệ gắn hiệu ứng hành (src/combat/Status.js).

const PLAIN = [{ swing: -1 }, { swing: 1 }]; // vũ khí không theo luật 3 nhịp
const FIN = comboData.finisher;
const tmpDir = new THREE.Vector3();

export class BasicAttack {
  constructor(skill, game) {
    const trial = comboData.trial?.[skill.id];
    this.skill = trial ? { ...skill, range: trial.range, shape: { ...skill.shape, angle: trial.angle } } : skill;
    this.game = game;
    this.cooldown = 0;
    this.steps = comboData.weapons[skill.id] || PLAIN;
    this.step = 0; // nhịp sắp đánh
    this.pending = null; // đòn đang vận sức
  }

  get interval() {
    // Trần tốc đánh 3 lần/giây (GDD 7.3)
    return 1 / Math.min(3, this.skill.attackSpeed * (1 + (this.game.player.gear?.attackSpeed || 0)));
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
    if (this.game.player.dead) {
      this.pending = null;
      this.step = 0;
      return;
    }
    if (this.pending) {
      const a = this.pending;
      a.origin.copy(this.game.player.pos); // hiệu ứng vận sức đi theo người
      a.wait -= dt;
      if (a.showVfx && a.wait <= a.windup) {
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
    const range = s.range;
    const step = this.steps[this.step];
    this.step = (this.step + 1) % this.steps.length;
    const next = this.steps[this.step];
    const fin = step.finisher ? FIN : null;
    const base = this.interval;
    const windup = fin ? base * (fin.time - 1) : 0;
    this.cooldown = base + windup;
    const angle = s.shape.angle * (fin ? fin.hitbox : 1);

    const target = this.findTarget(range);
    if (target) {
      tmpDir.set(target.pos.x - p.x, 0, target.pos.z - p.z).normalize();
      player.faceInstant(tmpDir, 0.25 + windup);
    } else {
      player.getFacing(tmpDir);
    }
    player.model.play(step.pose, windup, this.cooldown, next.pose);

    const a = { dir: tmpDir.clone(), origin: p.clone(), angle, coef: s.damageCoef * (fin ? fin.damage : 1), windup, wait: windup + (step.contact || 0) };
    const vfxId = step.vfxId || s.vfxId;
    const element = player.attackElement;
    // Vệt chém và sát thương ra lúc lưỡi kiếm quét tới (combo.json: contact)
    const showVfx = () => g.vfx.play(vfxId, {
      element,
      origin: a.origin,
      direction: a.dir,
      angle,
      range,
      radius: range,
      swing: step.swing,
      timing: windup ? { ...VFX_TIMING[vfxId], charge: windup * 1000 } : undefined,
    });
    if (step.contact) a.showVfx = showVfx;
    else showVfx();
    if (a.wait > 0) this.pending = a;
    else this.strike(a);
  }

  // Gây sát thương cho quái trong nón
  strike({ dir, angle, coef }) {
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const range = s.range;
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
    if (!hits.length) return;

    player.stir();
    let dealt = 0;
    const me = player.combat;
    for (const { m } of hits) {
      if (m.dead) continue; // vừa chết vì ấn lửa nổ lan
      const { amount, crit } = computeDamage(me, coef, s.damageType, m.combat);
      m.takeHit(amount);
      dealt += amount;
      g.ui.damageNumber(m.pos, amount, crit ? 'crit' : 'deal');
      g.vfx.play('tia_trung_don', {
        element: me.element,
        origin: new THREE.Vector3(m.pos.x, 0, m.pos.z),
        direction: dir,
      });
      m.status.onBasicHit(me.element, me, s.elementProcChance);
    }
    const steal = player.gear?.lifesteal || 0;
    if (steal && !player.dead) player.hp = Math.min(player.maxHp, player.hp + dealt * steal);
    // Cảm giác đòn (GDD 11.2)
    g.vfx.hitStop(g.feel.hitStopMs);
    g.vfx.shake(g.feel.hitShake);
  }
}
