import * as THREE from 'three';
import { computeDamage } from '../combat/damage.js';
import elementEffects from '../data/element_effects.json';

// Đánh thường theo dữ liệu skill (GDD 5.2, 9.2). Bản thử dùng đoản kiếm Tán tu (tt_dk).
// - Giữ nút để đánh liên tục theo tốc đánh.
// - Tự nhắm: quái gần nhất nhìn thấy được (không bị tường chắn, không trong mây mù).
//   Không có quái trong tầm thì chém theo hướng nhân vật đang quay.
// - Vùng nón: trúng tối đa maxTargets quái gần nhất trong nón.
// - Hiệu ứng hành: tỷ lệ elementProcChance mỗi đòn trúng (Kim: phá giáp).

const EFFECTS = elementEffects.data || elementEffects;
const tmpDir = new THREE.Vector3();

export class BasicAttack {
  constructor(skill, game) {
    this.skill = skill;
    this.game = game;
    this.cooldown = 0;
    this.swing = 1;
    this.faceT = 0;
  }

  get interval() {
    return 1 / this.skill.attackSpeed;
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
    if (this.faceT > 0) this.faceT -= dt;
    if (!held || this.cooldown > 0 || this.game.player.dead) return;
    this.cooldown = this.interval;
    this.swingOnce();
  }

  swingOnce() {
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const range = s.range;
    const target = this.findTarget(range);
    if (target) {
      tmpDir.set(target.pos.x - p.x, 0, target.pos.z - p.z).normalize();
      player.faceInstant(tmpDir);
    } else {
      player.getFacing(tmpDir);
    }
    this.faceT = 0.25;
    this.swing = -this.swing;

    g.vfx.play(s.vfxId, {
      element: player.element,
      origin: p.clone(),
      direction: tmpDir.clone(),
      angle: s.shape.angle,
      range,
      radius: range,
      swing: this.swing,
    });

    // Chọn quái trong nón
    const half = THREE.MathUtils.degToRad(s.shape.angle) / 2;
    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d - m.radius > range) continue;
      const ang = d > 0.01 ? Math.acos(Math.max(-1, Math.min(1, (dx * tmpDir.x + dz * tmpDir.z) / d))) : 0;
      // Quái sát người (chồng lên nhân vật) thì luôn trúng
      if (ang > half && d > m.radius + player.radius) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d });
    }
    hits.sort((a, b) => a.d - b.d);
    hits.length = Math.min(hits.length, s.maxTargets);
    if (!hits.length) return;

    const eff = EFFECTS[player.element];
    for (const { m } of hits) {
      const { amount, crit } = computeDamage(player.combat, s.damageCoef, s.damageType, m.combat);
      m.takeHit(amount);
      g.ui.damageNumber(m.pos, amount, crit ? 'crit' : 'deal');
      g.vfx.play('tia_trung_don', {
        element: player.element,
        origin: new THREE.Vector3(m.pos.x, 0, m.pos.z),
        direction: tmpDir,
      });
      if (!m.dead && eff && g.rng.next() < s.elementProcChance) {
        if (player.element === 'kim') m.applyArmorBreak(eff.value, eff.duration);
      }
    }
    // Cảm giác đòn (GDD 11.2)
    g.vfx.hitStop(g.feel.hitStopMs);
    g.vfx.shake(g.feel.hitShake);
  }
}
