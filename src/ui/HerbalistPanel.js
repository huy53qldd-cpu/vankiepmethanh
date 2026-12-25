import pills from '../data/items/pills.json';
import { hinhVatPham } from './hinhVatPham.js';
import { purseHtml } from './itemView.js';
import { renderNpcHeaderHtml } from './npcPortraits.js';

// Giao diện 4: Hiên Thuốc Nam Ông Lang (Bốc thuốc hộ thân & Lò Bát Quái Luyện Đột Phá Đan)
// Phong cách Sơn Mài - Khảm Đồng Đông Sơn - Thẻ Giấy Dó + Hiệu ứng Khói Đan Hương cuộn bay khi thành đan.

const FILTERS = [
  { id: 'all', label: 'Tất cả Dược Phẩm' },
  { id: 'potion', label: 'Bốc Thuốc Chiến Đấu' },
  { id: 'alchemy', label: 'Lò Luyện Đột Phá Đan' },
];

// Nhắc phím tắt chỉ khi có bàn phím, điện thoại thì không
const phim = (k) => (matchMedia('(pointer: coarse)').matches ? '' : ` · Phím ${k}`);

export class HerbalistPanel {
  constructor(el, game, sound, onAlchemyVfx) {
    this.el = el;
    this.game = game;
    this.player = game.player;
    this.sound = sound;
    this.onAlchemyVfx = onAlchemyVfx;
    this.filter = 'all';
    this.speech = '';
    this.statusMsg = '';
    this.fxTimer = null;

    this._buildDom();
    this._bindEvents();
  }

  get isOpen() {
    return !this.el.hidden;
  }

  _buildDom() {
    this.el.innerHTML = `
      <div class="bag-box sm-npc-box sm-herb-box">
        <div class="sm-header-slot"></div>
        <div class="sm-filter-bar" data-native-touch>
          <div class="sm-filter-pills">
            ${FILTERS.map((f) => `<button type="button" class="sm-filter-pill" data-hfilter="${f.id}">${f.label}</button>`).join('')}
          </div>
          <div class="sm-herb-pouch"></div>
        </div>
        <div class="sm-herb-grid" data-native-touch></div>
        <div class="sm-alchemy-fx" aria-hidden="true"></div>
      </div>
    `;
    this.headerSlot = this.el.querySelector('.sm-header-slot');
    this.pouchEl = this.el.querySelector('.sm-herb-pouch');
    this.gridEl = this.el.querySelector('.sm-herb-grid');
    this.fxEl = this.el.querySelector('.sm-alchemy-fx');
    this.filterBtns = [...this.el.querySelectorAll('.sm-filter-pill')];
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
      const t = e.target.closest('[data-do],[data-hfilter],[data-buy-pill],[data-brew-pill]');
      if (!t || t.classList.contains('off')) return;
      e.preventDefault();
      e.stopPropagation();

      if (t.dataset.do === 'close') {
        this.sound?.play('nut');
        this.close();
      } else if (t.dataset.hfilter) {
        this.filter = t.dataset.hfilter;
        this.sound?.play('nut');
        this.draw();
      } else if (t.dataset.buyPill) {
        this._buyMedicine(t.dataset.buyPill);
      } else if (t.dataset.brewPill) {
        this._brewBreakthroughPill(t.dataset.brewPill);
      }
    });

    this.el.addEventListener('pointercancel', () => {
      downId = null;
    });
  }

  open(greeting = '') {
    this.filter = 'all';
    this.speech = greeting || '';
    this.statusMsg = '';
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
    if (this.fxEl) this.fxEl.innerHTML = '';
  }

  _triggerAlchemySmoke(label, element = 'moc') {
    if (!this.fxEl) return;
    clearTimeout(this.fxTimer);
    const puffs = Array.from({ length: 12 }, (_, i) => {
      const left = 18 + ((i * 19) % 64);
      const sz = 28 + (i % 4) * 16;
      return `<i class="alc-puff" style="--lx:${left}%;--sz:${sz}px;--dly:${(i % 5) * 0.06}s"></i>`;
    }).join('');
    this.fxEl.innerHTML = `
      <div class="alc-burst">
        <div class="alc-badge">🌿 ${label}</div>
        ${puffs}
      </div>
    `;
    this.fxTimer = setTimeout(() => {
      if (this.fxEl) this.fxEl.innerHTML = '';
    }, 1150);
    this.onAlchemyVfx?.(element);
  }

  _buyMedicine(pillId) {
    const def = pills[pillId];
    if (!def) return;
    const inv = this.player.inventory;
    const ok = inv.buyPill(def, pillId);
    if (ok) {
      this.sound?.play('nhat_tien');
      this.speech = `Đã gói xong 1 phần ${def.name}! Vào Mê Trận gặp nguy cấp nhớ dùng ngay cho nóng nhé.`;
      this._triggerAlchemySmoke(`ĐÃ BỐC ${def.name.toUpperCase()}`, 'moc');
    } else {
      this.sound?.play('nut');
      this.speech =
        inv.count(pillId) >= def.carry
          ? `Túi thuốc của con đã đầy ${def.carry}/${def.carry} phần ${def.name} rồi.`
          : `Chưa đủ tiền đồng để bốc ${def.name} (cần ${def.price} tiền).`;
    }
    this.draw();
  }

  _brewBreakthroughPill(pillId) {
    const def = pills[pillId];
    if (!def || !def.recipe) return;
    const inv = this.player.inventory;
    const ok = inv.brew(def.recipe, pillId);
    if (ok) {
      this.sound?.play('ren');
      this.speech = `Đan hương tỏa ngát! ${def.name} đã luyện thành — khi tu vi chạm Tầng 10, hãy chạm thanh Tu Vi ở làng để Độ Thiên Kiếp!`;
      this._triggerAlchemySmoke(`ĐAN THÀNH · ${def.name.toUpperCase()}!`, pillId.includes('tu_khi') ? 'thuy' : 'hoa');
    } else {
      this.sound?.play('nut');
      this.speech = `Lò đan chưa đủ dược liệu cho ${def.name}. Hãy hạ Tinh Anh và Đại Boss trong vùng tương ứng để thu thập linh dược!`;
    }
    this.draw();
  }

  _buildCatalog() {
    const inv = this.player.inventory;
    const entries = [];

    // 1. Mật ong rừng Cúc Phương
    if (pills.mat_ong_rung) {
      const p = pills.mat_ong_rung;
      const have = inv.count('mat_ong_rung');
      entries.push({
        id: 'mat_ong_rung',
        kind: 'potion',
        icon: hinhVatPham('mat_ong_rung', '🍯'),
        tag: `Nam Dược Trợ Chiến${phim('Q')}`,
        name: p.name,
        delta: `▲ +${Math.round((p.buff?.attackSpeed || 0.25) * 100)}% Tốc đánh trong ${p.buff?.seconds || 10}s`,
        desc: 'Mật ong rừng già Cúc Phương luyện cùng tam thất, uống giữa trận giúp gân cốt bùng nổ tốc độ xuất chiêu.',
        haveText: `Đang mang: <b>${have}/${p.carry}</b> lọ`,
        costHtml: `<span class="${inv.coins >= p.price ? 'up' : 'down'}">Giá bốc: ${p.price} tiền đồng</span>`,
        canAct: have < p.carry && inv.coins >= p.price,
        btnAttr: `data-buy-pill="mat_ong_rung"`,
        btnLabel: have >= p.carry ? 'Đã mang tối đa' : inv.coins < p.price ? `Thiếu tiền (${p.price})` : `🌿 Bốc Thuốc · ${p.price} tiền`,
      });
    }

    // 2. Nước giếng ngọc Thát Đoài (Bình MP)
    if (pills.nuoc_gieng_ngoc) {
      const p = pills.nuoc_gieng_ngoc;
      const have = inv.count('nuoc_gieng_ngoc');
      const totalOver = Math.round((p.over?.perSecond || 0.05) * (p.over?.seconds || 5) * 100);
      entries.push({
        id: 'nuoc_gieng_ngoc',
        kind: 'potion',
        icon: hinhVatPham('nuoc_gieng_ngoc', '💧'),
        tag: `Linh Tuyền Hồi Khí${phim('R')}`,
        name: p.name,
        delta: `▲ Hồi tức thì ${Math.round((p.restore || 0.35) * 100)}% MP & +${totalOver}% MP duy trì`,
        desc: 'Linh tuyền mát lành mạch ngầm núi Tản, chuyên dùng cho Đấu Sĩ, Xạ Tiễn, Pháp Sư thi triển tuyệt kỹ pháp bảo.',
        haveText: `Đang mang: <b>${have}/${p.carry}</b> bình`,
        costHtml: `<span class="${inv.coins >= p.price ? 'up' : 'down'}">Giá thỉnh: ${p.price} tiền đồng</span>`,
        canAct: have < p.carry && inv.coins >= p.price,
        btnAttr: `data-buy-pill="nuoc_gieng_ngoc"`,
        btnLabel: have >= p.carry ? 'Đã mang tối đa' : inv.coins < p.price ? `Thiếu tiền (${p.price})` : `💧 Thỉnh Linh Tuyền · ${p.price} tiền`,
      });
    }

    // 3. Tự động nạp mọi Đột Phá Đan có công thức luyện đan trong pills.json (Dẫn Linh, Tụ Khí, Ngưng Thần...)
    for (const [k, p] of Object.entries(pills)) {
      if (!p || typeof p !== 'object' || !p.recipe) continue;
      const have = inv.count(k);
      let allEnough = true;
      const reqParts = Object.entries(p.recipe).map(([rk, need]) => {
        if (rk === 'coins') {
          const ok = inv.coins >= need;
          if (!ok) allEnough = false;
          return `<span class="hl-ing ${ok ? 'ok' : 'lack'}">${hinhVatPham('tien_dong')}${ok ? '✓' : '✗'} ${need} Tiền đồng</span>`;
        }
        const cur = inv.count(rk);
        const ok = cur >= need;
        if (!ok) allEnough = false;
        const rName = pills[rk]?.name || rk;
        return `<span class="hl-ing ${ok ? 'ok' : 'lack'}">${hinhVatPham(rk)}${ok ? '✓' : '✗'} ${rName} (${cur}/${need})</span>`;
      });

      const realmHint = k.includes('dan_linh')
        ? 'Hồi 1 (Tầng 1–10) · Đột phá Dẫn Linh ➜ Tụ Khí'
        : k.includes('tu_khi')
          ? 'Hồi 2 (Tầng 11–20) · Đột phá Tụ Khí ➜ Ngưng Thần'
          : k.includes('ngung_than')
            ? 'Hồi 3 (Tầng 21–30) · Đột phá Ngưng Thần ➜ Hóa Đạo'
            : 'Hồi 4 (Tầng 31–40) · Đột phá Hóa Đạo ➜ Chân Tiên';

      entries.push({
        id: k,
        kind: 'alchemy',
        icon: hinhVatPham(k, '🔮'),
        tag: realmHint,
        name: p.name,
        delta: '▲ Linh Đan Hộ Mệnh Vượt Cửu Trọng Thiên Kiếp',
        desc: p.note || 'Linh đan ngưng tụ tinh hoa long mạch, bắt buộc có trong hành trang khi bước lên đỉnh núi Độ Thiên Kiếp.',
        haveText: `Trong túi đan: <b>${have}</b> viên`,
        costHtml: `<div class="hl-recipe-row">${reqParts.join('')}</div>`,
        canAct: allEnough,
        btnAttr: `data-brew-pill="${k}"`,
        btnLabel: allEnough ? '🔥 Khai Lò Luyện Đan' : 'Chưa đủ Linh Dược',
      });
    }

    return entries.filter((e) => this.filter === 'all' || e.kind === this.filter);
  }

  draw() {
    const inv = this.player.inventory;
    const rightControls = `<div class="sm-purse-bar">${purseHtml(inv)}</div><button type="button" data-do="close" class="sm-close-btn">Đóng</button>`;
    this.headerSlot.innerHTML = renderNpcHeaderHtml('ong_lang', this.player.name, this.speech, rightControls);

    for (const b of this.filterBtns) {
      b.classList.toggle('active', b.dataset.hfilter === this.filter);
    }

    // Túi thảo dược quý hiện có (chỉ lọc đúng nguyên liệu kind === 'material' có tên chuỗi hợp lệ, bỏ qua nguyên liệu Luyện Khí & _note)
    const herbKeys = Object.keys(pills).filter((k) => {
      const v = pills[k];
      return !k.startsWith('_') && v && typeof v === 'object' && !Array.isArray(v) && v.kind === 'material' && typeof v.name === 'string';
    });
    this.pouchEl.innerHTML = herbKeys
      .map((hk) => `<span class="sm-herb-chip">${hinhVatPham(hk, '🌱')} ${pills[hk].name}: <b>${inv.count(hk)}</b></span>`)
      .join('');

    const list = this._buildCatalog();
    this.gridEl.innerHTML = list
      .map(
        (c) => `
      <article class="hl-card ${c.kind}">
        <div class="hl-card-top">
          <div class="hl-ico">${c.icon}</div>
          <div class="hl-headings">
            <span class="hl-tag">${c.tag}</span>
            <h3 class="hl-name">${c.name}</h3>
          </div>
          <div class="hl-have">${c.haveText}</div>
        </div>
        <div class="hl-delta">${c.delta}</div>
        <p class="hl-desc">${c.desc}</p>
        <div class="hl-foot">
          <div class="hl-cost">${c.costHtml}</div>
          <button type="button" ${c.btnAttr} class="main${c.canAct ? '' : ' off'}">${c.btnLabel}</button>
        </div>
      </article>
    `,
      )
      .join('');
  }
}
