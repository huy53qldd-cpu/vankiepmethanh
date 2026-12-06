import elements from '../data/elements.json';

// Công thức sát thương (GDD 5.5):
// Công x Hệ số skill → x (1 + tổng % tăng) → x hệ số ngũ hành → x bạo kích → x (1 – giảm của mục tiêu)
// Giảm theo giáp / kháng phép = 100 / (100 + Giáp).

export function elementMultiplier(attackEl, targetEl) {
  if (!attackEl || !targetEl) return elements.damage.neutral;
  if (elements.overcomes[attackEl] === targetEl) return elements.damage.overcome;
  if (elements.overcomes[targetEl] === attackEl) return elements.damage.overcomed;
  return elements.damage.neutral;
}

// attacker: { atk, element, bonusPct?, critChance?, critMul? }
// target:   { armor, magicResist, element, armorMul? }
export function computeDamage(attacker, coef, damageType, target, rng = Math.random) {
  let dmg = attacker.atk * coef;
  dmg *= 1 + (attacker.bonusPct || 0);
  dmg *= elementMultiplier(attacker.element, target.element);
  let crit = false;
  if (attacker.critChance && rng() < Math.min(0.6, attacker.critChance)) {
    dmg *= attacker.critMul || 1.5;
    crit = true;
  }
  const def = damageType === 'magic' ? target.magicResist || 0 : (target.armor || 0) * (target.armorMul ?? 1);
  dmg *= 100 / (100 + Math.max(0, def));
  return { amount: Math.max(1, Math.round(dmg * 10) / 10), crit };
}
