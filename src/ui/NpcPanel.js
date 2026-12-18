import { BAG_SIZE, SLOTS } from '../items/items.js';
import { STORE_SIZE } from '../items/Inventory.js';
import { UPGRADE, buyPrice, precious, salvageValue, sellPrice, upgradeCost } from '../items/economy.js';
import { cells, infoHtml, purseHtml, wornCells } from './itemView.js';

// Màn của người làng (GDD 8): thợ rèn (tôi luyện, phân giải), ông thủ từ (kho), bà hàng (mua, bán).
// Trái = đồ đang mặc / kho / hàng hôm nay, giữa = túi, phải = chi tiết và nút.

const HINT = {
  tho_ren: 'Chạm món đang mặc (bên trái) hoặc món trong túi.',
  thu_tu: 'Bên trái là kho, ở giữa là túi.',
  ba_hang: 'Bên trái là hàng hôm nay, ở giữa là túi của bạn.',
};
const btn = (act, text, { main = false, off = false } = {}) => `<button data-do="${act}" class="${main ? 'main' : ''}${off ? ' off' : ''}">${text}</button>`;

export class NpcPanel {
  // play(tên tiếng); level(): số map để định hàng chợ
  constructor(el, player, play, level) {
    this.el = el;
    this.player = player;
    this.inv = player.inventory;
    this.play = play;
    this.level = level;
    this.box = el.querySelector('.bag-box');
    this.nameEl = el.querySelector('.bag-head b');
    this.statEl = el.querySelector('.stats');
    this.leftEl = el.querySelector('.worn');
    this.gridEl = el.querySelector('.grid');
    this.infoEl = el.querySelector('.info');
    this.npc = null;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const t = e.target.closest('[data-uid],[data-do]');
      if (!t || t.classList.contains('off')) return;
      e.preventDefault();
      if (t.dataset.uid) this.pick(t.dataset.uid);
      else this.act(t.dataset.do);
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(npc) {
    this.npc = npc;
    this.selected = null;
    this.ask = '';
    this.note = npc.hello;
    this.box.classList.toggle('kho', npc.id === 'thu_tu');
    this.nameEl.textContent = npc.name;
    if (npc.id === 'ba_hang') this.inv.openShop(this.level(), this.player.job?.id);
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
  }

  // Các món ở cột trái
  get left() {
    const { inv } = this;
    return { tho_ren: Object.values(inv.equipped), thu_tu: inv.store, ba_hang: inv.shop.items }[this.npc.id];
  }

  pick(uid) {
    this.play('nut');
    this.selected = [...this.inv.bag, ...this.left].find((i) => i.uid === uid) || null;
    this.ask = '';
    this.note = '';
    this.draw();
  }

  act(what) {
    const { inv, selected: it } = this;
    if (what === 'close') {
      this.play('nut');
      return this.close();
    }
    // Món quý thì hỏi lại một lần
    if ((what === 'sell' || what === 'salvage') && precious(it) && this.ask !== what) {
      this.play('nut');
      this.ask = what;
      return this.draw();
    }
    this.ask = '';
    this.note = '';
    let sound = 'nut';
    if (what === 'upgrade') {
      const r = inv.upgrade(it);
      if (!r) return;
      sound = r === 'ok' ? 'ren' : 'ren_hong';
      this.note = r === 'ok' ? `Tôi thành công: +${it.upgrade}` : 'Tôi hỏng: giữ nguyên cấp, mất đồng vụn';
    } else {
      if (what === 'put') inv.toStore(it);
      if (what === 'get') inv.fromStore(it);
      if (what === 'salvage') {
        this.note = `Được ${inv.salvage(it)} đồng vụn`;
        sound = 'ren';
      }
      if (what === 'sell') {
        this.note = `Bán được ${inv.sell(it)} tiền đồng`;
        sound = 'nhat_tien';
      }
      if (what === 'buy' && inv.buy(it)) {
        this.note = 'Đã mua, đồ ở trong túi';
        sound = 'nhat_tien';
      }
      this.selected = null;
    }
    this.play(sound);
    this.draw();
  }

  // Giá và nút theo từng người
  offer(it) {
    const { inv } = this;
    const inBag = inv.bag.includes(it);
    if (this.npc.id === 'thu_tu') {
      if (inBag) return `<div class="row">${btn('put', inv.storeFull ? 'Kho đầy' : 'Cất vào kho', { main: true, off: inv.storeFull })}</div>`;
      return `<div class="row">${btn('get', inv.full ? 'Túi đầy' : 'Lấy ra túi', { main: true, off: inv.full })}</div>`;
    }
    if (this.npc.id === 'ba_hang') {
      if (inBag) return `<div class="row">${btn('sell', this.ask === 'sell' ? 'Bán thật?' : `Bán ${sellPrice(it)} tiền`, { main: true })}</div>`;
      const price = buyPrice(it);
      const why = inv.full ? 'Túi đầy' : inv.coins < price ? `Thiếu tiền (${price})` : '';
      return `<div class="row">${btn('buy', why || `Mua ${price} tiền`, { main: true, off: !!why })}</div>`;
    }
    const c = upgradeCost(it);
    const cut = inBag ? btn('salvage', this.ask === 'salvage' ? 'Phá thật?' : `Phân giải: ${salvageValue(it)} vụn`) : '';
    if (!c) return `<small>Đã tôi tới mức cao nhất (+${UPGRADE.max})</small><div class="row">${cut}</div>`;
    const poor = inv.coins < c.coin || inv.scrap < c.scrap;
    const odds = c.chance < 1 ? ` · ${Math.round(c.chance * 100)}% được` : '';
    return `<small class="${poor ? 'down' : 'cost'}">Lên +${c.level}: ${c.coin} tiền, ${c.scrap} đồng vụn${odds}</small><div class="row">${btn('upgrade', 'Tôi luyện', { main: true, off: poor })}${cut}</div>`;
  }

  draw() {
    const { inv, selected: it, npc } = this;
    this.statEl.innerHTML = `${purseHtml(inv)}${this.note ? `<em>${this.note}</em>` : ''}`;
    if (npc.id === 'tho_ren') this.leftEl.innerHTML = wornCells(inv, it);
    else this.leftEl.innerHTML = cells(this.left, npc.id === 'thu_tu' ? STORE_SIZE : Math.max(SLOTS.length, this.left.length), it);
    this.gridEl.innerHTML = cells(inv.bag, BAG_SIZE, it);
    this.infoEl.innerHTML = it ? infoHtml(it, this.player, this.offer(it)) : `<p>${HINT[npc.id]}</p>`;
  }
}
