import {
  BASES,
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
import { luyenKhiStage } from '../items/economy.js';

// Phần vẽ món đồ dùng chung cho Túi đồ và 5 giao diện Làng Thát Đoài (Sơn Mài - Khảm Đồng - Giấy Dó).

export const purseHtml = (inv) => `<span class="purse-chip"><i class="ic tien"></i><b>${inv.coins}</b></span> <span class="purse-chip"><i class="ic vun"></i><b>${inv.scrap}</b></span>`;

const SLOT_EMPTY_ICON = {
  mu: 'mu',
  ao: 'ao_chien_giap',
  quan: 'quan',
  giap_tay: 'giap_tay',
  giap_chan: 'giap_chan',
  vu_khi_chinh: 'vu_khi_chinh',
  vu_khi_phu: 'vu_khi_phu',
};

export function matchesItemFilter(it, filterKey = 'all') {
  if (!it || !filterKey || filterKey === 'all') return true;
  const b = BASES[it.base];
  if (filterKey === 'vu_khi') return b?.slot === 'vu_khi_chinh' || b?.slot === 'vu_khi_phu';
  if (filterKey === 'chien_giap') return b?.armorType === 'chien_giap';
  if (filterKey === 'dao_bao') return b?.armorType === 'dao_bao';
  if (filterKey === 'quy') return (RARITY[it.rarity]?.rank ?? 0) >= 1 || (it.upgrade || 0) > 0;
  return true;
}

export function cellHtml(it, selected, slot = '', dimmed = false) {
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
  return `<div class="cell${it === selected ? ' on' : ''}${dimmed ? ' dimmed' : ''}${r.prismatic ? ' prismatic' : ''}" data-uid="${it.uid}" data-r="${r.rank}" data-giai="${r.id}" style="--c:${r.color}"><i style="background:${dot}"></i>${qBadge}${plus}<s class="do ${ic}"></s></div>`;
}

export const cells = (list, size, selected, filterKey = 'all') =>
  Array.from({ length: size }, (_, i) => {
    const it = list[i];
    return cellHtml(it, selected, '', it ? !matchesItemFilter(it, filterKey) : false);
  }).join('');

export const wornCells = (inv, selected, filterKey = 'all') =>
  SLOTS.map((s) => {
    const it = inv.equipped[s.id];
    return cellHtml(it, selected, s.id, it ? !matchesItemFilter(it, filterKey) : false);
  }).join('');

export function infoHtml(it, player, extra = '') {
  const slotId = slotOf(it);
  const slotMeta = SLOTS.find((s) => s.id === slotId);
  const worn = player.inventory.equipped[slotId];
  const r = RARITY[it.rarity] || RARITY.tan_thu;
  const arch = itemArchetypeLabel(it);
  const archCls = arch.startsWith('Đạo Bào') ? 'arch-magic' : arch.startsWith('Chiến Giáp') ? 'arch-phys' : 'arch-wpn';

  const compareBanner =
    worn === it
      ? `<div class="cmp-strip is-worn">✦ Đang trang bị trên người (${slotMeta?.name || ''})</div>`
      : worn
        ? `<div class="cmp-strip">So với đang mặc: <b>${itemName(worn)}</b></div>`
        : `<div class="cmp-strip is-empty">Ô ${slotMeta?.name || 'trang bị'} đang trống (mặc vào tăng thẳng!)</div>`;

  const lines = describe(it, player.element, worn)
    .map(
      (l, i, all) =>
        `<div class="stat-line ${l.affix ? 'affix' : 'chinh'}${l.affix && !all[i - 1]?.affix ? ' dau' : ''}"><span>${l.text}</span>${
          l.diff ? `<b class="delta-pill ${l.up ? 'up' : 'down'}">${l.diff}</b>` : ''
        }</div>`,
    )
    .join('');

  const lk = (it.upgrade || 0) > 0 ? luyenKhiStage(it.upgrade) : null;
  const lkBadge = lk
    ? `<small class="arch-badge" style="color:${lk.color};border-color:${lk.color}55;background:rgba(16,12,10,0.65)">✦ Luyện Khí +${it.upgrade} · ${lk.name}</small>`
    : '';

  return `<b class="item-title${r.prismatic ? ' prismatic-text' : ''}" style="color:${r.color}">${itemName(it)}</b><small class="item-sub"><span class="pham${
    r.prismatic ? ' prismatic' : ''
  }" style="--c:${r.color}">${r.shortName || r.name} · ${itemQualityLabel(it)}</span> <span class="nowrap">· Cấp ${it.level || 1}</span></small>${
    arch ? `<small class="arch-badge ${archCls}">${arch}</small>` : ''
  }${lkBadge}${compareBanner}<div class="stat-block">${lines}</div><small class="fit-note">${fitText(it, player.element)}</small>${extra}`;
}
