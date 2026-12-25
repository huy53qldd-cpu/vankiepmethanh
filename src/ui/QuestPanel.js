import pills from '../data/items/pills.json';
import { hinhVatPham } from './hinhVatPham.js';
import { LEVEL, MAX_ACTIVE } from '../core/QuestLog.js';
import { QUALITIES, giaiOf } from '../items/items.js';
import { purseHtml } from './itemView.js';
import { renderNpcHeaderHtml } from './npcPortraits.js';

// Bảng Hương Ước của Cụ Tiên Chỉ: nhận việc, xem tiến độ, trả việc lấy thưởng.
// Mở từ menu hoặc ô theo dõi thì chỉ xem và bỏ việc; muốn nhận và trả phải gặp Cụ ở làng.
const PILL_ICON = { hp: '❤️', kiep: '⚡', buff: '🍯', mp: '💧', material: '🌱', luyen_khi: '🔥' };

export class QuestPanel {
  // onNote(chữ): báo ngắn khi trả việc
  constructor({ el, log, game, sound, onNote }) {
    Object.assign(this, { el, log, game, sound, onNote });
    this.tab = 'viec';
    this.atVillage = false;
    this.speech = '';
    this.dropId = null;
    el.innerHTML = `
      <div class="bag-box sm-npc-box sm-quest-box">
        <div class="sm-header-slot"></div>
        <div class="sm-filter-bar" data-native-touch><div class="sm-filter-pills">
          <button type="button" class="sm-filter-pill" data-tab="viec"></button>
          <button type="button" class="sm-filter-pill" data-tab="dang"></button>
        </div><span class="qp-hint"></span></div>
        <div class="sm-herb-grid qp-grid" data-native-touch></div>
      </div>`;
    this.headEl = el.querySelector('.sm-header-slot');
    this.gridEl = el.querySelector('.qp-grid');
    this.hintEl = el.querySelector('.qp-hint');
    this.tabs = [...el.querySelectorAll('[data-tab]')];

    // Bấm ở lúc nhấc tay, trượt quá 10 px là đang cuộn chứ không phải bấm
    let down = null;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.button > 0) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointerup', (e) => {
      const d = down;
      if (!d || e.pointerId !== d.id) return;
      down = null;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      if (!b.classList.contains('off')) this.tap(b.dataset);
    });
    el.addEventListener('pointercancel', () => (down = null));
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open({ village = false, greeting = '' } = {}) {
    this.atVillage = village;
    this.speech = greeting;
    this.dropId = null;
    this.tab = village && !this.log.anyDone ? 'viec' : 'dang';
    this.el.hidden = false;
    this.draw();
    this.gridEl.scrollTop = 0;
  }

  close() {
    this.el.hidden = true;
  }

  tap(d) {
    const { log, game } = this;
    const dropping = this.dropId;
    this.dropId = null;
    if (d.do === 'close') {
      this.sound?.play('nut');
      return this.close();
    }
    if (d.claim) {
      const q = log.active.find((x) => x.id === +d.claim);
      const r = log.claim(+d.claim, game);
      this.sound?.play(r.ok ? 'nhat_tien' : 'nut');
      if (r.ok) {
        this.speech = 'Giỏi lắm! Dân làng góp chút lễ mọn này, con cầm lấy mà dùng.';
        this.onNote?.(`Hoàn thành: ${log.title(q)}`);
      } else if (r.why === 'tui_day') this.speech = 'Túi con đầy rồi. Bán bớt hoặc gửi kho đi, rồi quay lại đây nhận thưởng.';
    } else {
      this.sound?.play('nut');
      if (d.tab) {
        this.tab = d.tab;
        this.gridEl.scrollTop = 0;
      } else if (d.accept) {
        const q = log.accept(d.accept);
        if (q) this.speech = `Việc ở tầng ${log.mapOf(q).index}, ${log.mapOf(q).name}. Con đi cẩn thận!`;
      } else if (d.reroll) {
        if (log.reroll(d.reroll, game.player.inventory)) this.speech = 'Việc ấy để người khác lo. Con xem việc này có vừa sức không.';
      } else if (d.drop) {
        if (dropping === +d.drop) log.abandon(+d.drop);
        else this.dropId = +d.drop; // chạm lần nữa mới bỏ thật
      }
    }
    this.draw();
  }

  rewardHtml(q) {
    const r = q.reward;
    const map = this.log.mapOf(q);
    const exp = Math.round(this.game.realm.expUnits(r.exp, map.index));
    const chips = [`<b class="qp-exp">+${exp} tu vi</b>`, `<b><i class="ic tien"></i>${r.coin}</b>`];
    for (const ql of r.items) chips.push(`<b class="qp-do">1 món ${QUALITIES[ql].name} · ${giaiOf(map.index).shortName}</b>`);
    for (const [id, n] of r.pills) chips.push(`<b class="qp-dan">${hinhVatPham(id, PILL_ICON[pills[id].kind] || '')} ${pills[id].name} ×${n}</b>`);
    return `<div class="qp-reward">${chips.join('')}</div>`;
  }

  card(q, taken) {
    const { log } = this;
    const lv = LEVEL[q.level];
    const map = log.mapOf(q);
    const done = log.isDone(q);
    const inv = this.game.player.inventory;
    let foot;
    if (!taken) {
      const cost = log.rerollCost(q);
      foot = `<button type="button" data-reroll="${q.level}" class="qp-ghost${inv.coins < cost ? ' off' : ''}">Đổi việc · ${cost} tiền</button>
        <button type="button" data-accept="${q.level}" class="main${log.full ? ' off' : ''}">${log.full ? `Đang giữ đủ ${MAX_ACTIVE} việc` : 'Nhận việc'}</button>`;
    } else {
      foot = done
        ? this.atVillage
          ? `<button type="button" data-claim="${q.id}" class="main">Trả việc, nhận thưởng</button>`
          : '<span class="qp-back">Về làng gặp Cụ Tiên Chỉ để nhận thưởng</span>'
        : `<button type="button" data-drop="${q.id}" class="qp-ghost">${this.dropId === q.id ? 'Chạm lần nữa để bỏ' : 'Bỏ việc'}</button>`;
    }
    const bar = taken
      ? `<div class="qp-bar${done ? ' done' : ''}"><i style="width:${Math.min(100, (q.have / q.need) * 100)}%"></i><span>${done ? 'Đã xong' : `${q.have} / ${q.need}`}</span></div>`
      : '';
    const died = q.died && !done ? '<p class="qp-died">Lượt này đã gục. Vào menu, chọn Chơi lại map từ đầu để thử lại.</p>' : '';
    return `<article class="hl-card qp-card" style="--lv:${lv.color}">
      <div class="qp-top"><span class="qp-lv">${lv.name}</span><span class="qp-map">Tầng ${map.index} · ${map.name}</span></div>
      <h3 class="hl-name">${log.title(q)}</h3>
      <p class="hl-desc">${log.detail(q)}</p>${died}${bar}
      ${this.rewardHtml(q)}
      <div class="hl-foot">${foot}</div>
    </article>`;
  }

  draw() {
    const { log } = this;
    const inv = this.game.player.inventory;
    if (!this.atVillage) this.tab = 'dang';
    const right = `<div class="sm-purse-bar">${purseHtml(inv)}</div><button type="button" data-do="close" class="sm-close-btn">Đóng</button>`;
    this.headEl.innerHTML = renderNpcHeaderHtml('tien_chi', this.game.player.name, this.speech, right);
    this.tabs[0].hidden = !this.atVillage;
    this.tabs[0].textContent = 'Việc làng đang chờ';
    this.tabs[1].textContent = `Đang làm (${log.active.length}/${MAX_ACTIVE})`;
    for (const t of this.tabs) t.classList.toggle('active', t.dataset.tab === this.tab);
    this.hintEl.textContent = this.atVillage ? '' : 'Nhận và trả việc ở làng, chỗ Cụ Tiên Chỉ';
    const list = this.tab === 'viec' ? log.offers() : log.active;
    this.gridEl.innerHTML = list.length
      ? list.map((q) => this.card(q, this.tab === 'dang')).join('')
      : '<p class="qp-empty">Chưa nhận việc nào. Về làng gặp Cụ Tiên Chỉ ở trước đình.</p>';
  }
}
