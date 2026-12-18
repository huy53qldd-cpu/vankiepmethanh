import eco from '../data/economy.json';
import { RARITY, QUALITIES, giaiOf, makeItem } from './items.js';

// Kinh tế, Chợ Làng & Thợ Rèn 5 Phẩm Giai (khóa chặt hàng chợ theo tầng Map cao nhất đã mở khóa).

export const UPGRADE = eco.upgrade;
const scale = (level) => 1 + eco.growth * (Math.max(1, level || 1) - 1);
const qualPriceMul = (it) => eco.shop.qualityMul?.[it.quality] || 1;

export function rollCoins(source, level) {
  const c = eco.coins[source];
  if (!c || Math.random() >= c.chance) return 0;
  const [a, b] = c.range;
  return Math.round((a + Math.random() * (b - a)) * scale(level));
}

export const deathLoss = (coins) => Math.floor(coins * eco.deathLoss);

export function upgradeCost(it) {
  const n = (it.upgrade || 0) + 1;
  if (n > UPGRADE.max) return null;
  return {
    level: n,
    coin: Math.round(UPGRADE.coin * n * scale(it.level)),
    scrap: UPGRADE.scrap * n,
    chance: UPGRADE.chance[n] ?? 1,
  };
}

export const salvageValue = (it) => {
  const rId = RARITY[it.rarity]?.id || 'tan_thu';
  const base = eco.salvage[rId] ?? 1;
  return it.quality === 'thuong' ? base + 1 : base;
};

export const sellPrice = (it) => {
  const rId = RARITY[it.rarity]?.id || 'tan_thu';
  return Math.round((eco.sell[rId] ?? 10) * qualPriceMul(it) * scale(it.level));
};

export const buyPrice = (it) => {
  const rId = RARITY[it.rarity]?.id || 'tan_thu';
  return Math.round((eco.shop.price[rId] ?? 45) * qualPriceMul(it) * scale(it.level));
};

// Món quý (từ Hoàng Giai trở lên, hoặc Thượng Phẩm, hoặc đã tôi luyện) thì hỏi xác nhận 2 bước trước khi bán/phân giải
export const precious = (it) =>
  (RARITY[it?.rarity]?.rank ?? 0) >= (RARITY.hoang?.rank ?? 1) || it?.quality === 'thuong' || (it?.upgrade || 0) > 0;

export function today(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// Tạo hàng Chợ Làng khóa chặt theo tầng Map đã mở khóa (tuyệt đối không bán đồ Huyền/Địa/Thiên ở Vùng 1!)
export function makeStock(level = 1, jobId = null) {
  const lv = Math.min(50, Math.max(1, Math.round(level || 1)));
  const giai = giaiOf(lv);
  // Bảo đảm gian hàng có đủ cả Chiến Giáp, Đạo Bào, Vũ khí chính & Pháp bảo phụ
  const plan = [
    { slot: 'vu_khi_chinh' },
    { slot: 'vu_khi_phu' },
    { slot: 'ao', armorType: 'chien_giap' },
    { slot: 'ao', armorType: 'dao_bao' },
    { slot: 'mu', armorType: 'chien_giap' },
    { slot: 'mu', armorType: 'dao_bao' },
    { armorType: 'chien_giap' },
    { armorType: 'dao_bao' },
  ];
  return Array.from({ length: eco.shop.slots }, (_, idx) => {
    const spec = plan[idx] || {};
    return makeItem({
      level: lv,
      slot: spec.slot || null,
      armorType: spec.armorType || null,
      rarity: giai.id,
      qualityWeights: eco.shop.qualityWeights,
      mapElement: null,
      jobId: jobId || (QUALITIES ? null : null),
    });
  });
}
