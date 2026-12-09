import { RARITY, SLOTS, describe, fitText, itemName, slotOf } from '../items/items.js';
import elements from '../data/elements.json';

// Phần vẽ món đồ dùng chung cho túi đồ và các màn của người làng.

// Tiền đồng và đồng vụn đang có, kèm hình
export const purseHtml = (inv) => `<i class="ic tien"></i>${inv.coins} <i class="ic vun"></i>${inv.scrap}`;

// Một ô đồ. slot: ô mặc nào, để hiện hình mờ khi còn trống
export function cellHtml(it, selected, slot = '') {
  if (!it) return `<div class="cell empty">${slot ? `<s class="do ${slot}"></s>` : ''}</div>`;
  const dot = elements.palettes[it.element].primary;
  const plus = it.upgrade ? `<u>+${it.upgrade}</u>` : '';
  // data-r: bậc phẩm (0 = Phàm), phẩm cao có viền sáng chạy quanh ô
  return `<div class="cell${it === selected ? ' on' : ''}" data-uid="${it.uid}" data-r="${RARITY[it.rarity].rank}" style="--c:${RARITY[it.rarity].color}"><i style="background:${dot}"></i>${plus}<s class="do ${slotOf(it)}"></s></div>`;
}

export const cells = (list, size, selected) => Array.from({ length: size }, (_, i) => cellHtml(list[i], selected)).join('');

export const wornCells = (inv, selected) => SLOTS.map((s) => cellHtml(inv.equipped[s.id], selected, s.id)).join('');

// Chi tiết món đồ, so với món đang mặc cùng ô. extra: HTML thêm phía dưới
export function infoHtml(it, player, extra = '') {
  const worn = player.inventory.equipped[slotOf(it)];
  const r = RARITY[it.rarity];
  const lines = describe(it, player.element, worn)
    .map((l, i, all) => `<div class="${l.affix ? 'affix' : 'chinh'}${l.affix && !all[i - 1]?.affix ? ' dau' : ''}">${l.text}${l.diff ? ` <span class="${l.up ? 'up' : 'down'}">${l.diff}</span>` : ''}</div>`)
    .join('');
  return `<b style="color:${r.color}">${itemName(it)}</b><small><span class="pham" style="--c:${r.color}">${r.name}</span>${worn === it ? ' · đang mặc' : ''}</small>${lines}<small>${fitText(it, player.element)}</small>${extra}`;
}
