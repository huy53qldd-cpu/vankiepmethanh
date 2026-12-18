import { BAG_SIZE } from '../items/items.js';
import { reductionPercent } from '../combat/damage.js';
import { cells, infoHtml, purseHtml, wornCells } from './itemView.js';

// Màn túi đồ: trái = đồ đang mặc, giữa = túi, phải = chi tiết món đang chọn (so với món đang mặc).
// Game tạm dừng khi mở. Dùng pointerup có kiểm tra trượt (> 10px thì hủy bấm để cuộn mượt — Lỗi #18, #20 PLAN.md).

export class BagPanel {
  constructor(el, btn, player, onClick, canOpen) {
    this.el = el;
    this.btn = btn;
    this.player = player;
    this.inv = player.inventory;
    this.selected = null;
    this.askDrop = false;
    this.wornEl = el.querySelector('.worn');
    this.gridEl = el.querySelector('.grid');
    this.infoEl = el.querySelector('.info');
    this.statEl = el.querySelector('.stats');
    this.titleEl = el.querySelector('.bag-head b');

    let downId = null;
    let sx = 0;
    let sy = 0;
    let moved = false;

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.button > 0) return;
      downId = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      moved = false;
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== downId) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) moved = true;
    });
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== downId) return;
      downId = null;
      if (moved) return;
      const t = e.target.closest('[data-uid],[data-do]');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      onClick();
      if (t.dataset.uid) this.select(t.dataset.uid);
      else this.act(t.dataset.do);
    });
    el.addEventListener('pointercancel', () => {
      downId = null;
    });

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!canOpen()) return;
      onClick();
      this.open();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open() {
    this.inv.unseen = false;
    this.selected = null;
    this.askDrop = false;
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
  }

  update() {
    this.btn.classList.toggle('new', this.inv.unseen);
  }

  select(uid) {
    this.selected = [...this.inv.bag, ...Object.values(this.inv.equipped)].find((i) => i.uid === uid) || null;
    this.askDrop = false;
    this.draw();
  }

  act(what) {
    const it = this.selected;
    if (what === 'close') return this.close();
    if (!it) return;
    if (what === 'drop' && !this.askDrop) {
      this.askDrop = true;
      return this.draw();
    }
    this.askDrop = false;
    if (what === 'equip') this.inv.equip(it);
    if (what === 'unequip') this.inv.unequip(it);
    if (what === 'drop') {
      this.inv.discard(it);
      this.selected = null;
    }
    this.draw();
  }

  draw() {
    const { inv, player: p, selected: it } = this;
    if (this.titleEl) {
      this.titleEl.textContent = p.name ? `Túi đồ · ${p.name}` : 'Túi đồ';
    }
    this.wornEl.innerHTML = wornCells(inv, it);
    this.gridEl.innerHTML = cells(inv.bag, BAG_SIZE, it);
    const physRed = Math.round(reductionPercent(p.armor));
    const magRed = Math.round(reductionPercent(p.magicResist));
    const totalAtk = Math.round(p.atk * 10) / 10;
    const baseAtk = Math.round((p.baseAtk || 0) * 10) / 10;
    const bonusAtk = Math.round((p.bonusAtk || 0) * 10) / 10;
    this.statEl.innerHTML = `Máu ${p.maxHp} · Công ${totalAtk} <small>(${baseAtk}+${bonusAtk})</small> · Giáp ${Math.round(p.armor)} <small>(−${physRed}% VL)</small> · Kháng phép ${Math.round(p.magicResist)} <small>(−${magRed}% Phép)</small> ${purseHtml(inv)}`;
    if (!it) {
      this.infoEl.innerHTML = `<p>${inv.bag.length || Object.keys(inv.equipped).length ? 'Chạm một món để xem.' : 'Túi trống. Hạ quái để nhặt đồ.'}</p>`;
      return;
    }
    const buttons = inv.isWorn(it)
      ? `<button type="button" data-do="unequip">${inv.full ? 'Túi đầy' : 'Tháo'}</button>`
      : `<button type="button" data-do="equip" class="main">Mặc</button><button type="button" data-do="drop">${this.askDrop ? 'Bỏ hẳn?' : 'Bỏ'}</button>`;
    this.infoEl.innerHTML = infoHtml(it, p, `<div class="row">${buttons}</div>`);
  }
}
