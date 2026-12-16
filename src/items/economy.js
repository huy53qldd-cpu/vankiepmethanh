import eco from '../data/economy.json';
import { RARITY, makeItem } from './items.js';

// Giá cả và rèn (GDD 7.3, 8). Số liệu ở economy.json.

export const UPGRADE = eco.upgrade;
const scale = (level) => 1 + eco.growth * ((level || 1) - 1);

// Tiền rơi từ một nguồn: 'normal' | 'elite' | 'boss' | 'treasure'
export function rollCoins(source, level) {
  const c = eco.coins[source];
  if (!c || Math.random() >= c.chance) return 0;
  const [a, b] = c.range;
  return Math.round((a + Math.random() * (b - a)) * scale(level));
}

export const deathLoss = (coins) => Math.floor(coins * eco.deathLoss);

// Giá lên cấp kế tiếp; null nếu đã tối đa
export function upgradeCost(it) {
  const n = (it.upgrade || 0) + 1;
  if (n > UPGRADE.max) return null;
  return { level: n, coin: Math.round(UPGRADE.coin * n * scale(it.level)), scrap: UPGRADE.scrap * n, chance: UPGRADE.chance[n] ?? 1 };
}

export const salvageValue = (it) => eco.salvage[it.rarity];
export const sellPrice = (it) => Math.round(eco.sell[it.rarity] * scale(it.level));
export const buyPrice = (it) => Math.round(eco.shop.price[it.rarity] * scale(it.level));

// Món quý (từ Huyền) hoặc đã tôi luyện thì hỏi lại trước khi bán / phân giải
export const precious = (it) => RARITY[it.rarity].rank >= RARITY.huyen.rank || it.upgrade > 0;

// Phiên chợ: mỗi ngày (giờ trên máy) một lượt hàng mới
export function today(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function makeStock(level, jobId = null) {
  const w = Object.entries(eco.shop.weight);
  return Array.from({ length: eco.shop.slots }, () => {
    let x = Math.random() * w.reduce((s, [, v]) => s + v, 0);
    const rarity = (w.find(([, v]) => (x -= v) < 0) || w[0])[0];
    return makeItem({ level, rarity, mapElement: null, jobId });
  });
}
