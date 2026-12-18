import {
  RARITY,
  QUALITIES,
  SLOTS,
  describe,
  fitText,
  itemArchetypeLabel,
  itemIconClass,
  itemName,
  itemQualityLabel,
  slotOf,
} from '../items/items.js';
import elements from '../data/elements.json';

// Phần vẽ món đồ dùng chung cho Túi đồ và các màn người làng (5 Phẩm Giai + Chiến Giáp / Đạo Bào / Pháp Bảo).

export const purseHtml = (inv) => `<i class="ic tien"></i>${inv.coins} <i class="ic vun"></i>${inv.scrap}`;

const SLOT_EMPTY_ICON = {
  mu: 'mu',
  ao: 'ao_chien_giap',
  quan: 'quan',
  giap_tay: 'giap_tay',
  giap_chan: 'giap_chan',
  vu_khi_chinh: 'vu_khi_chinh',
  vu_khi_phu: 'vu_khi_phu',
};

export function cellHtml(it, selected, slot = '') {
  if (!it) {
    const ic = SLOT_EMPTY_ICON[slot] || slot;
    return `<div class="cell empty">${slot ? `<s class="do ${ic}"></s>` : ''}</div>`;
  }
  const r = RARITY[it.rarity] || RARITY.tan_thu;
  const dot = elements.palettes[it.element]?.primary || '#ffd166';
  const plus = it.upgrade ? `<u>+${it.upgrade}</u>` : '';
  const qShort = QUALITIES[it.quality]?.short || '';
  const qBadge = qShort && qShort !== 'Hạ' ? `<em class="q-tag q-${it.quality}">${qShort}</em>` : '';
  const ic = itemIconClass(it);
  return `<div class="cell${it === selected ? ' on' : ''}${r.prismatic ? ' prismatic' : ''}" data-uid="${it.uid}" data-r="${r.rank}" data-giai="${r.id}" style="--c:${r.color}"><i style="background:${dot}"></i>${qBadge}${plus}<s class="do ${ic}"></s></div>`;
}

export const cells = (list, size, selected) => Array.from({ length: size }, (_, i) => cellHtml(list[i], selected)).join('');

export const wornCells = (inv, selected) => SLOTS.map((s) => cellHtml(inv.equipped[s.id], selected, s.id)).join('');

export function infoHtml(it, player, extra = '') {
  const worn = player.inventory.equipped[slotOf(it)];
  const r = RARITY[it.rarity] || RARITY.tan_thu;
  const arch = itemArchetypeLabel(it);
  const archCls = arch.startsWith('Đạo Bào') ? 'arch-magic' : arch.startsWith('Chiến Giáp') ? 'arch-phys' : 'arch-wpn';
  const lines = describe(it, player.element, worn)
    .map(
      (l, i, all) =>
        `<div class="${l.affix ? 'affix' : 'chinh'}${l.affix && !all[i - 1]?.affix ? ' dau' : ''}">${l.text}${
          l.diff ? ` <span class="${l.up ? 'up' : 'down'}">${l.diff}</span>` : ''
        }</div>`,
    )
    .join('');
  return `<b class="${r.prismatic ? 'prismatic-text' : ''}" style="color:${r.color}">${itemName(it)}</b><small><span class="pham${
    r.prismatic ? ' prismatic' : ''
  }" style="--c:${r.color}">${r.shortName || r.name} · ${itemQualityLabel(it)}</span> <span class="nowrap">· Cấp ${it.level || 1}${
    worn === it ? ' · đang mặc' : ''
  }</span></small>${arch ? `<small class="arch-badge ${archCls}">${arch}</small>` : ''}${lines}<small>${fitText(
    it,
    player.element,
  )}</small>${extra}`;
}
