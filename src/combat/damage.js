import elements from '../data/elements.json';
import progression50 from '../data/items/progression_50maps.json';
import rules from '../data/rules.json';

const COMBAT_RULES = rules.combat;

// Hệ thống Toán học Sát thương & Phòng thủ chuẩn Liên Minh Huyền Thoại (Chống lạm phát 50 Tầng):
// 1. Tách bạch Công Cơ Bản (Base ATK theo cấp) + Công Cộng Thêm (Bonus ATK từ trang bị), các nguồn % tăng ST cộng tuyến tính (không nhân chồng cấp số nhân).
// 2. Giáp (Armor) & Kháng Phép (Magic Resist): mỗi 1 điểm = +1% Máu hiệu dụng (EHP) của loại sát thương tương ứng.
// 3. Xuyên phòng thủ chuẩn LMHT:
//    Def_sau_xuyên = max(0, Def * (1 - Xuyên_%) - Sát_Lực_Phẳng)
//    Hệ_số_nhận_ST = 100 / (100 + Def_sau_xuyên)

export function elementMultiplier(attackEl, targetEl) {
  if (!attackEl || !targetEl) return elements.damage.neutral;
  if (elements.overcomes[attackEl] === targetEl) return elements.damage.overcome;
  if (elements.overcomes[targetEl] === attackEl) return elements.damage.overcomed;
  return elements.damage.neutral;
}

export function effectiveDefense(rawDef, pctPen = 0, flatPen = 0) {
  const clampedPct = Math.min(COMBAT_RULES.penetrationCap, Math.max(0, pctPen || 0));
  const afterPct = Math.max(0, rawDef || 0) * (1 - clampedPct);
  return Math.max(0, afterPct - Math.max(0, flatPen || 0));
}

export function mitigationFactor(effDef) {
  return 100 / (100 + Math.max(0, effDef || 0));
}

export function reductionPercent(rawDef) {
  const d = Math.max(0, rawDef || 0);
  return (d / (100 + d)) * 100;
}

// Đường cong độ khó Quái & Boss không lạm phát xuyên suốt 50 Map (5 Vùng × 10 Tầng)
export function floorDifficulty(mapIndex = 1) {
  const lv = Math.min(50, Math.max(1, Math.round(mapIndex || 1)));
  const regIdx = Math.min(4, Math.floor((lv - 1) / 10));
  const reg = progression50.regions[regIdx];
  const t = ((lv - 1) % 10) / 9;
  const lerp = (a, b) => a + (b - a) * t;
  return {
    level: lv,
    regionIndex: regIdx,
    giai: reg.giai,
    hp: +lerp(reg.hpRange[0], reg.hpRange[1]).toFixed(3),
    atk: +lerp(reg.atkRange[0], reg.atkRange[1]).toFixed(3),
    defAdd: +lerp(reg.defAddRange[0], reg.defAddRange[1]).toFixed(1),
  };
}

// attacker: { atk, element, bonusPct?, critChance?, critMul?, forceCrit?, penetration?, lethality? }
// target:   { armor, magicResist, element, armorMul?, mrMul?, resist?: { hành: % } }
export function computeDamage(attacker, coef, damageType, target, rng = Math.random) {
  const baseRaw = Math.max(0, attacker.atk || 0) * Math.max(0, coef || 0);
  // Các nguồn % khuếch đại sát thương cộng tuyến tính vào 1 rổ duy nhất (trần +85% từ rules.json)
  let dmg = baseRaw * (1 + Math.min(COMBAT_RULES.bonusPctMax, Math.max(COMBAT_RULES.bonusPctMin, attacker.bonusPct || 0)));
  dmg *= elementMultiplier(attacker.element, target.element);
  // Đánh lén (Áo tơi lá) và mục tiêu đang bị Tù và làm yếu: nhân thẳng, không tính vào trần % ở trên
  dmg *= (attacker.mul || 1) * (1 + (target.nhanThem || 0));

  let crit = false;
  const critCap = Math.min(COMBAT_RULES.critChanceCap, Math.max(0, attacker.critChance || 0));
  if (attacker.forceCrit || (critCap > 0 && rng() < critCap)) {
    // Bội số chí mạng chuẩn LMHT: gốc 150%, tối đa 205% khi cộng đồ ST Bạo kích
    dmg *= Math.min(COMBAT_RULES.maxCritMul, Math.max(COMBAT_RULES.baseCritMul, attacker.critMul || COMBAT_RULES.baseCritMul));
    crit = true;
  }

  const elemRes = Math.min(COMBAT_RULES.elemResistCap, Math.max(0, target.resist?.[attacker.element] || 0));
  dmg *= 1 - elemRes;

  const isMagic = damageType === 'magic';
  const rawDef = isMagic
    ? (target.magicResist || 0) * (target.mrMul ?? 1)
    : (target.armor || 0) * (target.armorMul ?? 1);
  const effDef = effectiveDefense(rawDef, attacker.penetration || 0, attacker.lethality || 0);
  dmg *= mitigationFactor(effDef);

  return { amount: Math.max(1, Math.round(dmg * 10) / 10), crit, effDef };
}
