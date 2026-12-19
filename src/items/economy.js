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

// Phân tầng Cảnh Giới Binh Khí theo cấp Luyện Khí Thuật (+0 -> +15)
export function luyenKhiStage(upg = 0) {
  const n = Math.max(0, Math.round(upg || 0));
  if (n >= 12) return { tier: 5, name: 'Hóa Cảnh Thần Binh', color: '#ff6e40' };
  if (n >= 9) return { tier: 4, name: 'Tử Điện Huyền Vũ', color: '#c77dff' };
  if (n >= 7) return { tier: 3, name: 'Kim Tinh Hoàng Kim', color: '#ffd166' };
  if (n >= 5) return { tier: 2, name: 'Tụ Linh Lam Ngọc', color: '#48cae4' };
  if (n >= 3) return { tier: 1, name: 'Khai Quang Ngân Tinh', color: '#e2ecf5' };
  return { tier: 0, name: 'Phàm Thiết', color: '#b5ada2' };
}

export function upgradeCost(it, opts = {}) {
  const n = (it.upgrade || 0) + 1;
  if (n > UPGRADE.max) return null;
  const baseChance = UPGRADE.chance[n] ?? 1;
  const bonusChance = opts.useChanHoa && baseChance < 1 ? 0.2 : 0;
  const chance = Math.min(1, +(baseChance + bonusChance).toFixed(2));
  const riskDrop = n >= 7; // Từ mốc đập lên +7 trở đi, nếu không gắn Linh Phù Hộ Khí khi hụt sẽ lùi 1 cấp
  return {
    level: n,
    coin: Math.round(UPGRADE.coin * n * scale(it.level)),
    scrap: UPGRADE.scrap * n,
    baseChance,
    chance,
    riskDrop,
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
