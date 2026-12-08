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
// - Vùng nón: trúng tối đa maxTargets quái gần nhất trong nón. Nhịp có arc, range thì nón và vệt chém theo đúng đường kiếm.
// - Đòn mang hành của vũ khí chính; mỗi đòn trúng có tỷ lệ gắn hiệu ứng hành (src/combat/Status.js).

const PLAIN = [{ swing: -1 }, { swing: 1 }]; // vũ khí không theo luật 3 nhịp
const FIN = comboData.finisher;
const tmpDir = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class BasicAttack {
  constructor(skill, game) {
    this.skill = skill;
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
    const fin = step.finisher ? FIN : null;
    const base = this.interval;
    const windup = fin ? base * (fin.time - 1) : 0;
    this.cooldown = base + windup;
    const [from, to] = step.arc || [0, 0];
    const angle = step.arc ? Math.abs(to - from) : s.shape.angle * (fin ? fin.hitbox : 1);

    const target = this.findTarget(range);
    if (target) {
      tmpDir.set(target.pos.x - p.x, 0, target.pos.z - p.z).normalize();
      player.faceInstant(tmpDir, 0.25 + windup);
    } else {
      player.getFacing(tmpDir);
    }
    player.model.play(step.pose, windup, this.cooldown, next.pose);

    // dir: giữa vùng quét, có thể lệch sang bên so với hướng nhìn
    const dir = tmpDir.clone().applyAxisAngle(UP, THREE.MathUtils.degToRad((from + to) / 2));
    const a = { dir, look: tmpDir.clone(), origin: p.clone(), angle, range, coef: s.damageCoef * (fin ? fin.damage : 1), wait: windup + (step.contact || 0) };
    const vfxId = step.vfxId || s.vfxId;
    const timing = { ...VFX_TIMING[vfxId] };
    if (windup) timing.charge = windup * 1000;
    a.lead = timing.charge / 1000;
    const element = player.attackElement;
    // Lóe sáng trước, vệt chém và sát thương ra đúng lúc lưỡi kiếm quét tới (combo.json: contact)
    const showVfx = () => g.vfx.play(vfxId, {
      element,
      origin: a.origin,
      direction: a.dir,
      angle,
      range,
      radius: range,
      swing: step.swing || Math.sign(to - from),
      timing,
    });
    if (step.contact) a.showVfx = showVfx;
    else showVfx();
    if (a.wait > 0) this.pending = a;
    else this.strike(a);
  }

  // Gây sát thương cho quái trong nón
  strike({ dir, look, angle, range, coef }) {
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
        direction: look,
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
