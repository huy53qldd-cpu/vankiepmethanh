import { BAG_SIZE, SLOTS } from '../items/items.js';
import { STORE_SIZE } from '../items/Inventory.js';
import { UPGRADE, buyPrice, luyenKhiStage, precious, salvageValue, sellPrice, upgradeCost } from '../items/economy.js';
import { cells, infoHtml, purseHtml, wornCells } from './itemView.js';
import { renderNpcHeaderHtml } from './npcPortraits.js';

// Giao diện Sơn Mài - Khảm Đồng Đông Sơn - Giấy Dó cho 3 NPC giao dịch trang bị tại Làng Thát Đoài:
// 1. Bà Hàng Chợ Phiên (Mua bán trang bị)
// 2. Thợ Rèn Đa Sỹ (Tôi luyện búa lửa & Phân giải đồng vụn)
// 3. Ông Thủ Từ Đình Làng (Kho tàng cất giữ chiến lợi phẩm)

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'vu_khi', label: 'Binh khí' },
  { id: 'chien_giap', label: 'Chiến Giáp (VL)' },
  { id: 'dao_bao', label: 'Đạo Bào (Phép)' },
  { id: 'quy', label: 'Hoàng Giai / +Cấp' },
];

const LEFT_TITLE = {
  tho_ren: () => 'Trang Bị Đang Mặc',
  thu_tu: (inv) => `Kho Đình Làng (${inv.store.length}/${STORE_SIZE})`,
  ba_hang: (inv) => `Sạp Chợ Hôm Nay (${inv.shop.items.length} món)`,
};

const EMPTY_GUIDE = {
  tho_ren:
    'Chọn binh khí hoặc phòng cụ bên trái (đang mặc) hay ở giữa (hành trang) để thi triển Luyện Khí Thuật (+1 đến +15, kích phát Hào Quang Thần Binh) hoặc Phân giải đồng vụn.',
  thu_tu: 'Chọn trang bị trong Kho Đình Làng (bên trái) để lấy ra dùng, hoặc chọn món trong Hành trang (ở giữa) để gửi Ông Thủ Từ cất giữ an toàn.',
  ba_hang: 'Chọn món hàng trên Sạp Chợ (bên trái) để đối chiếu chỉ số ▲ Tăng / ▼ Giảm so với đồ đang mặc rồi Mua, hoặc chọn đồ trong túi để Bán.',
};

const btn = (act, text, { main = false, off = false } = {}) =>
  `<button type="button" data-do="${act}" class="${main ? 'main' : ''}${off ? ' off' : ''}">${text}</button>`;

export class NpcPanel {
  constructor(el, player, play, level) {
    this.el = el;
    this.player = player;
    this.inv = player.inventory;
    this.play = play;
    this.level = level;
    this.box = el.querySelector('.bag-box');
    this.npc = null;
    this.selected = null;
    this.filter = 'all';
    this.ask = '';
    this.note = '';
    this.useChanHoa = true;
    this.useHoKhi = true;
    this.fxTimer = null;

    this._setupStructure();
    this._bindEvents();
  }

  _setupStructure() {
    this.box.classList.add('sm-npc-box');
    this.box.innerHTML = `
      <div class="sm-header-slot"></div>
      <div class="sm-filter-bar" data-native-touch>
        <div class="sm-filter-pills">
          ${FILTERS.map((f) => `<button type="button" class="sm-filter-pill" data-filter="${f.id}">${f.label}</button>`).join('')}
        </div>
        <div class="sm-status-toast"></div>
      </div>
      <div class="sm-npc-body">
        <div class="sm-col sm-col-left">
          <div class="sm-col-head"></div>
          <div class="worn" data-native-touch></div>
        </div>
        <div class="sm-col sm-col-bag">
          <div class="sm-col-head"></div>
          <div class="grid" data-native-touch></div>
        </div>
        <div class="sm-col sm-col-info">
          <div class="sm-col-head">Thẩm Định &amp; Đối Chiếu (▲/▼)</div>
          <div class="info sm-giay-do-panel" data-native-touch></div>
          <div class="sm-offer-dock"></div>
        </div>
      </div>
      <div class="sm-forge-fx" aria-hidden="true"></div>
    `;

    this.headerSlot = this.box.querySelector('.sm-header-slot');
    this.statusEl = this.box.querySelector('.sm-status-toast');
    this.filterBtns = [...this.box.querySelectorAll('.sm-filter-pill')];
    this.leftTitleEl = this.box.querySelector('.sm-col-left .sm-col-head');
    this.bagTitleEl = this.box.querySelector('.sm-col-bag .sm-col-head');
    this.leftEl = this.box.querySelector('.worn');
    this.gridEl = this.box.querySelector('.grid');
    this.infoEl = this.box.querySelector('.info');
    this.offerEl = this.box.querySelector('.sm-offer-dock');
    this.forgeFxEl = this.box.querySelector('.sm-forge-fx');
  }

  _bindEvents() {
    let downId = null;
    let startX = 0;
    let startY = 0;
    let moved = false;

    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.button > 0) return;
      downId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
    });

    this.el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== downId) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) moved = true;
    });

    this.el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== downId) return;
      downId = null;
      if (moved) return;
      const t = e.target.closest('[data-uid],[data-do],[data-filter]');
      if (!t || t.classList.contains('off')) return;
      e.preventDefault();
      e.stopPropagation();
      if (t.dataset.filter) {
        this.filter = t.dataset.filter;
        this.play('nut');
        this.draw();
      } else if (t.dataset.uid) {
        this.pick(t.dataset.uid);
      } else if (t.dataset.do) {
        this.act(t.dataset.do);
      }
    });

    this.el.addEventListener('pointercancel', () => {
      downId = null;
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(npc) {
    this.npc = npc;
    this.selected = null;
    this.filter = 'all';
    this.ask = '';
    this.note = '';
    this.speechOverride = npc.hello || '';
    this.box.classList.toggle('kho', npc.id === 'thu_tu');
    this.box.dataset.npc = npc.id;
    if (npc.id === 'ba_hang') this.inv.openShop(this.level(), this.player.job?.id);
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
    if (this.forgeFxEl) this.forgeFxEl.innerHTML = '';
  }

  get left() {
    const { inv } = this;
    return { tho_ren: Object.values(inv.equipped), thu_tu: inv.store, ba_hang: inv.shop.items }[this.npc.id] || [];
  }

  pick(uid) {
    this.play('nut');
    this.selected = [...this.inv.bag, ...this.left].find((i) => i && i.uid === uid) || null;
    this.ask = '';
    this.note = '';
    this.draw();
  }

  _triggerForgeVisual(kind, stageName = '') {
    if (!this.forgeFxEl) return;
    clearTimeout(this.fxTimer);
    if (kind === 'ok' || kind === 'milestone') {
      const count = kind === 'milestone' ? 24 : 16;
      const sparks = Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * 360 + (i % 3) * 7;
        const dist = (kind === 'milestone' ? 88 : 64) + (i % 4) * 34;
        return `<i class="fg-spark" style="--ang:${ang}deg;--dist:${dist}px;--dly:${(i % 4) * 0.02}s"></i>`;
      }).join('');
      const title = kind === 'milestone' ? `⚡ ĐỘT PHÁ ${stageName.toUpperCase()}!` : '🔥 LUYỆN KHÍ THÀNH CÔNG!';
      this.forgeFxEl.innerHTML = `
        <div class="fg-flash ok">
          <div class="fg-hammer-badge">${title}</div>
          ${sparks}
        </div>`;
    } else if (kind === 'protected') {
      this.forgeFxEl.innerHTML = `
        <div class="fg-flash fail">
          <div class="fg-hammer-badge fail">🛡️ PHÙ HỘ KHÍ BẢO HỘ · GIỮ NGUYÊN CẤP!</div>
        </div>`;
    } else if (kind === 'dropped') {
      this.forgeFxEl.innerHTML = `
        <div class="fg-flash fail">
          <div class="fg-hammer-badge fail">💥 HỤT LỬA · TỤT 1 BẬC LINH KHÍ</div>
        </div>`;
    } else if (kind === 'fail') {
      this.forgeFxEl.innerHTML = `
        <div class="fg-flash fail">
          <div class="fg-hammer-badge fail">💨 LỬA TẠT · GIỮ NGUYÊN CẤP</div>
        </div>`;
    } else if (kind === 'salvage') {
      this.forgeFxEl.innerHTML = `
        <div class="fg-flash ok">
          <div class="fg-hammer-badge">⚙️ ĐÃ TÁCH ĐỒNG VỤN</div>
        </div>`;
    }
    this.fxTimer = setTimeout(() => {
      if (this.forgeFxEl) this.forgeFxEl.innerHTML = '';
    }, 1050);
  }

  act(what) {
    const { inv, selected: it } = this;
    if (what === 'close') {
      this.play('nut');
      return this.close();
    }
    if (what === 'toggle_chan_hoa') {
      this.useChanHoa = !this.useChanHoa;
      this.play('nut');
      return this.draw();
    }
    if (what === 'toggle_ho_khi') {
      this.useHoKhi = !this.useHoKhi;
      this.play('nut');
      return this.draw();
    }
    if (!it) return;

    // Trang bị quý (Hoàng Giai trở lên hoặc đã Tôi luyện) thì xác nhận lại 1 nhịp rõ ràng
    if ((what === 'sell' || what === 'salvage') && precious(it) && this.ask !== what) {
      this.play('nut');
      this.ask = what;
      this.note = what === 'sell' ? '⚠️ Trang bị quý! Chạm lần nữa để xác nhận Bán.' : '⚠️ Trang bị quý! Chạm lần nữa để xác nhận Phân giải.';
      return this.draw();
    }

    this.ask = '';
    this.note = '';
    let sound = 'nut';
    if (what === 'upgrade') {
      const r = inv.upgrade(it, { useChanHoa: this.useChanHoa, useHoKhi: this.useHoKhi });
      if (!r) return;
      sound = r === 'ok' ? 'ren' : 'ren_hong';
      const st = luyenKhiStage(it.upgrade || 0);
      const isMilestone = r === 'ok' && [3, 5, 7, 9, 12, 15].includes(it.upgrade);
      if (r === 'ok') {
        this.note = `🔥 Luyện Khí đại thành: Lên +${it.upgrade} (${st.name})!`;
        this.speechOverride = isMilestone
          ? `Tuyệt diệu! Thần binh đã khai mở hào quang "${st.name}" ở mốc +${it.upgrade} — rút ra khỏi vỏ là sáng rực cả một góc trời!`
          : `Linh hỏa nhập cốt — món này đã lên +${it.upgrade}, uy lực sắc bén hơn hẳn rồi!`;
        this._triggerForgeVisual(isMilestone ? 'milestone' : 'ok', `+${it.upgrade} ${st.name}`);
      } else if (r === 'protected') {
        this.note = `🛡️ Hụt lửa nhưng Linh Phù Hộ Khí đã phát sáng bảo toàn cấp +${it.upgrade}!`;
        this.speechOverride = 'Hú vía! Nhịp lửa vừa dội ngược nhưng lá Linh Phù Hộ Khí của con đã hóa giải, thần binh giữ nguyên không sứt mẻ!';
        this._triggerForgeVisual('protected');
      } else if (r === 'dropped') {
        this.note = `💥 Lửa dội ngược: Linh khí lùi về +${it.upgrade} (Hãy săn Cự Yêu / Đại Yêu lấy Linh Phù Hộ Khí để giữ cấp!)`;
        this.speechOverride = `Ở bậc cao mạch khí rất dữ, thiếu Linh Phù Hộ Khí nên lùi 1 bậc về +${it.upgrade}. Con đi săn Đại Yêu kiếm Phù Hộ Khí rồi ta luyện tiếp!`;
        this._triggerForgeVisual('dropped');
      } else {
        this.note = `💨 Lửa chưa đủ độ: Giữ nguyên +${it.upgrade || 0}, hao đồng vụn.`;
        this.speechOverride = 'Nhịp búa này linh khí chưa kịp kết tụ, may mà bậc thấp cốt khí vẫn giữ nguyên!';
        this._triggerForgeVisual('fail');
      }
    } else {
      if (what === 'put') {
        inv.toStore(it);
        this.note = '📦 Đã gửi vào Kho Đình Làng';
      }
      if (what === 'get') {
        inv.fromStore(it);
        this.note = '🎒 Đã lấy về Hành trang';
      }
      if (what === 'salvage') {
        const got = inv.salvage(it);
        this.note = `⚙️ Phân giải thu được +${got} đồng vụn`;
        sound = 'ren';
        this._triggerForgeVisual('salvage');
      }
      if (what === 'sell') {
        const got = inv.sell(it);
        this.note = `🪙 Đã bán thu về +${got} tiền đồng`;
        sound = 'nhat_tien';
      }
      if (what === 'buy' && inv.buy(it)) {
        this.note = '✨ Đã mua trang bị mới vào Hành trang!';
        this.speechOverride = 'Món này hợp vía với con lắm, nhớ mở Hành trang mặc thử xem lực chiến tăng bao nhiêu nhé!';
        sound = 'nhat_tien';
      }
      this.selected = null;
    }
    this.play(sound);
    this.draw();
  }

  offer(it) {
    const { inv } = this;
    const inBag = inv.bag.includes(it);
    if (this.npc.id === 'thu_tu') {
      if (inBag) {
        return `<div class="row">${btn('put', inv.storeFull ? 'Kho đã đầy' : '📦 Cất vào Kho Đình', { main: true, off: inv.storeFull })}</div>`;
      }
      return `<div class="row">${btn('get', inv.full ? 'Túi đã đầy' : '🎒 Lấy về Hành trang', { main: true, off: inv.full })}</div>`;
    }
    if (this.npc.id === 'ba_hang') {
      if (inBag) {
        const warn = this.ask === 'sell' ? '<div class="sm-confirm-warn">Món đồ có phẩm cấp cao — bạn chắc chắn muốn bán chứ?</div>' : '';
        return `${warn}<div class="row">${btn('sell', this.ask === 'sell' ? `Xác nhận bán (+${sellPrice(it)} tiền)` : `🪙 Bán lấy ${sellPrice(it)} tiền`, { main: true })}</div>`;
      }
      const price = buyPrice(it);
      const why = inv.full ? 'Túi đã đầy' : inv.coins < price ? `Thiếu tiền (${price})` : '';
      return `<div class="row">${btn('buy', why || `✨ Mua ngay · ${price} tiền`, { main: true, off: !!why })}</div>`;
    }

    // Thợ Rèn Đa Sỹ — Lò Luyện Khí Thuật (+1 -> +15)
    const haveChanHoa = inv.count('chan_hoa_tinh_hoa');
    const haveHoKhi = inv.count('linh_phu_ho_khi');
    const activeChanHoa = this.useChanHoa && haveChanHoa > 0;
    const activeHoKhi = this.useHoKhi && haveHoKhi > 0;
    const c = upgradeCost(it, { useChanHoa: activeChanHoa });
    const warn = this.ask === 'salvage' ? '<div class="sm-confirm-warn">Phân giải sẽ hủy món đồ để lấy đồng vụn!</div>' : '';
    const cut = inBag
      ? btn('salvage', this.ask === 'salvage' ? `Phá thật (+${salvageValue(it)} vụn)` : `Phân giải (+${salvageValue(it)} vụn)`)
      : '';
    if (!c) {
      return `<div class="sm-forge-box max">✦ Đỉnh Phong Luyện Khí Thuật (+${UPGRADE.max} · Hóa Cảnh Thần Binh)</div>${warn}<div class="row">${cut}</div>`;
    }
    const poorCoin = inv.coins < c.coin;
    const poorScrap = inv.scrap < c.scrap;
    const poor = poorCoin || poorScrap;
    const oddsPct = Math.round(c.chance * 100);
    const curStage = luyenKhiStage(it.upgrade || 0);
    const nextStage = luyenKhiStage(c.level);

    const aidsHtml =
      c.baseChance < 1
        ? `<div class="sm-forge-row" style="margin-top:4px;gap:5px;flex-wrap:wrap">
            <button type="button" data-do="toggle_chan_hoa" style="flex:1 1 auto;min-height:34px;font-size:11px;font-weight:600;line-height:1.2;padding:3px 6px;border-radius:6px;cursor:pointer;border:1px solid ${activeChanHoa ? '#ff9f43' : 'rgba(255,255,255,0.22)'};background:${activeChanHoa ? 'rgba(255,140,40,0.22)' : 'rgba(0,0,0,0.25)'};color:${haveChanHoa ? '#ffe4b5' : '#8e8a84'}">
              ${activeChanHoa ? '✓' : '○'} 🔥 Chân Hỏa (${haveChanHoa}) +20%
            </button>
            ${
              c.riskDrop
                ? `<button type="button" data-do="toggle_ho_khi" style="flex:1 1 auto;min-height:34px;font-size:11px;font-weight:600;line-height:1.2;padding:3px 6px;border-radius:6px;cursor:pointer;border:1px solid ${activeHoKhi ? '#56cfe1' : 'rgba(255,255,255,0.22)'};background:${activeHoKhi ? 'rgba(64,200,224,0.22)' : 'rgba(0,0,0,0.25)'};color:${haveHoKhi ? '#d4f8ff' : '#8e8a84'}">
                    ${activeHoKhi ? '✓' : '○'} 🛡️ Phù Hộ Khí (${haveHoKhi}) Giữ cấp
                  </button>`
                : ''
            }
          </div>`
        : '';
    const riskText = c.riskDrop
      ? activeHoKhi
        ? '<span style="color:#72efdd">Giữ cấp</span>'
        : '<span style="color:#ff9b85">Hụt lùi 1 cấp</span>'
      : '<span style="color:#a8e6cf">An toàn cốt khí</span>';

    return `
      <div class="sm-forge-box">
        <div class="sm-forge-row"><span>Bậc kế:</span><b>+${it.upgrade || 0} ➜ <span style="color:${nextStage.color}">+${c.level} · ${nextStage.name}</span></b></div>
        <div class="sm-forge-row"><span>Chi phí lò:</span><span><b class="${poorCoin ? 'down' : 'up'}">${c.coin} tiền</b> · <b class="${poorScrap ? 'down' : 'up'}">${c.scrap} vụn</b></span></div>
        <div class="sm-forge-row"><span>Thành công:</span><span><b>${oddsPct}%${activeChanHoa && c.baseChance < 1 ? ' (+20% Hỏa)' : ''}</b> · ${riskText}</span></div>
        ${aidsHtml}
      </div>
      ${warn}
      <div class="row">${btn('upgrade', `🔥 Luyện Khí +${c.level}`, { main: true, off: poor })}${cut}</div>
    `;
  }

  draw() {
    const { inv, selected: it, npc, player } = this;
    if (!npc) return;

    const rightControls = `<div class="sm-purse-bar">${purseHtml(inv)}</div><button type="button" data-do="close" class="sm-close-btn">Đóng</button>`;
    this.headerSlot.innerHTML = renderNpcHeaderHtml(npc.id, player.name, this.speechOverride, rightControls);

    for (const b of this.filterBtns) {
      b.classList.toggle('active', b.dataset.filter === this.filter);
    }
    this.statusEl.textContent = this.note || '';

    this.leftTitleEl.textContent = (LEFT_TITLE[npc.id] || LEFT_TITLE.ba_hang)(inv);
    const heroCall = (player.name || '').trim();
    this.bagTitleEl.textContent = `Hành Trang ${heroCall ? `· ${heroCall} ` : ''}(${inv.bag.length}/${BAG_SIZE})`;

    if (npc.id === 'tho_ren') {
      this.leftEl.innerHTML = wornCells(inv, it, this.filter);
    } else {
      this.leftEl.innerHTML = cells(
        this.left,
        npc.id === 'thu_tu' ? STORE_SIZE : Math.max(SLOTS.length, this.left.length),
        it,
        this.filter,
      );
    }
    this.gridEl.innerHTML = cells(inv.bag, BAG_SIZE, it, this.filter);
    this.infoEl.innerHTML = it
      ? infoHtml(it, player, '')
      : `<p class="sm-empty-guide">${EMPTY_GUIDE[npc.id] || ''}</p>`;
    if (this.offerEl) {
      this.offerEl.innerHTML = it ? this.offer(it) : '';
      this.offerEl.hidden = !it;
    }
  }
}
