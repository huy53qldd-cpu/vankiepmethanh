import elements from '../data/elements.json';
import story from '../data/story.json';
import { renderNpcHeaderHtml } from './npcPortraits.js';

// Giao diện 5: Địa Đồ Sổ Long Mạch & Chọn Huyệt Mê Trận (Thầy Địa Lý & Cô Lái Đò Lam)
// Phong cách Cuốn Địa Đồ Giấy Dó - Khảm Đồng Đông Sơn:
// - Cột trái: Bản đồ Huyệt Rồng Việt Nam chữ S tương tác SVG (click trực tiếp từng huyệt long mạch).
// - Cột phải: Bộ lọc theo Hồi (5 hồi), Thẻ Tre Ký Ức & Nút Xuất Phát ngay.

const ACT_INFO = [
  { act: 1, min: 1, max: 10, short: 'Hồi 1 · Khởi Nguyên', title: 'HỒI 1 · KHỞI NGUYÊN — RỪNG NÚI TẢN VIÊN (Tầng 1–10 · Dẫn Linh · Đồ Tân Thủ)', color: '#e6b44c' },
  { act: 2, min: 11, max: 20, short: 'Hồi 2 · Sông Nước', title: 'HỒI 2 · SÔNG NƯỚC — MẠCH MÁU SÔNG HỒNG (Tầng 11–20 · Tụ Khí · Hoàng Giai)', color: '#3fd4ff' },
  { act: 3, min: 21, max: 30, short: 'Hồi 3 · Biển Đảo', title: 'HỒI 3 · BIỂN ĐẢO — VỊNH RỒNG HẠ LONG (Tầng 21–30 · Ngưng Thần · Huyền Giai)', color: '#5be8b2' },
  { act: 4, min: 31, max: 40, short: 'Hồi 4 · Hỏa Diệm', title: 'HỒI 4 · HỎA DIỆM — XƯƠNG SỐNG RỒNG, HÀ GIANG TỚI TÂY NGUYÊN (Tầng 31–40 · Hóa Đạo · Địa Giai)', color: '#ff8a4c' },
  { act: 5, min: 41, max: 50, short: 'Hồi 5 · Huyền Bí', title: 'HỒI 5 · HUYỀN BÍ — ĐUÔI RỒNG, TRƯỜNG SA TỚI ĐẤT PHƯƠNG NAM (Tầng 41–50 · Chân Tiên · Thiên Giai)', color: '#c79bff' },
];

// Hai quần đảo của Việt Nam trên địa đồ: chấm đảo và tên, luôn hiện
const QUAN_DAO = {
  hoang_sa: { ten: ['Hoàng Sa', '(Việt Nam)'], dao: [[-9, -4], [-3, -8], [4, -5], [9, 1], [-5, 3], [2, 5]] },
  truong_sa: { ten: ['Trường Sa', '(Việt Nam)'], dao: [[-10, -7], [-4, -11], [3, -6], [9, -10], [-7, 0], [0, 2], [8, 0], [-3, 7], [5, 8]] },
};
const quanDao = ({ ten, dao }, x, y) => `
  <g class="slm-quan-dao" transform="translate(${x} ${y})">
    ${dao.map(([a, b]) => `<ellipse cx="${a * 1.7}" cy="${b * 1.5}" rx="3.2" ry="2.1" />`).join('')}
    ${ten.map((t, i) => `<text x="0" y="${30 + i * 22}" text-anchor="middle">${t}</text>`).join('')}
  </g>`;

function actOfIndex(idx) {
  return Math.max(1, Math.ceil(idx / 10));
}

export class LongMachPanel {
  constructor({ el, maps, save, getPlayer, isUnlocked, onEnterMap, sound }) {
    this.el = el;
    this.maps = maps;
    this.save = save;
    this.getPlayer = getPlayer;
    this.isUnlocked = isUnlocked;
    this.onEnterMap = onEnterMap;
    this.sound = sound;

    this.hostNpc = 'thay_dia_ly';
    this.greeting = '';
    this.allowAll = false;
    this.filterAct = 'all';
    this.focusMapId = null;

    this._buildDom();
    this._bindEvents();
  }

  get isOpen() {
    return !this.el.hidden;
  }

  _buildDom() {
    this.el.innerHTML = `
      <div class="bag-box sm-npc-box sm-longmach-box">
        <div class="sm-header-slot"></div>
        <div class="sm-filter-bar" data-native-touch>
          <div class="sm-filter-pills slm-tabs"></div>
          <div class="slm-progress-pill"></div>
        </div>
        <div class="slm-workspace">
          <aside class="slm-map-canvas">
            <div class="slm-map-caption">ĐỊA ĐỒ HUYỆT RỒNG ĐẠI VIỆT</div>
            <div class="slm-svg-wrap"></div>
            <div class="slm-legend">
              <span><i class="lg cleared"></i>Đã nhổ cọc</span>
              <span><i class="lg open"></i>Đang trấn yểm</span>
              <span><i class="lg locked"></i>Chưa mở</span>
            </div>
          </aside>
          <section class="slm-cards-pane" data-native-touch></section>
        </div>
      </div>
    `;
    this.headerSlot = this.el.querySelector('.sm-header-slot');
    this.tabsEl = this.el.querySelector('.slm-tabs');
    this.progressEl = this.el.querySelector('.slm-progress-pill');
    this.svgWrap = this.el.querySelector('.slm-svg-wrap');
    this.cardsEl = this.el.querySelector('.slm-cards-pane');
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
      const t = e.target.closest('[data-do],[data-act-tab],[data-enter-map],[data-node-map]');
      if (!t || t.classList.contains('off')) return;
      e.preventDefault();
      e.stopPropagation();

      if (t.dataset.do === 'close') {
        this.sound?.play('nut');
        this.close();
      } else if (t.dataset.actTab) {
        this.filterAct = t.dataset.actTab;
        this.sound?.play('nut');
        this.draw();
      } else if (t.dataset.nodeMap) {
        this.focusMapId = t.dataset.nodeMap;
        const def = this.maps.find((m) => m.id === this.focusMapId);
        if (def && this.filterAct !== 'all' && String(actOfIndex(def.index)) !== this.filterAct) {
          this.filterAct = 'all';
        }
        this.sound?.play('nut');
        this.draw();
        const card = this.cardsEl.querySelector(`[data-card-map="${this.focusMapId}"]`);
        card?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      } else if (t.dataset.enterMap) {
        const mapId = t.dataset.enterMap;
        this.sound?.play('nut');
        this.close();
        this.onEnterMap?.(mapId, this.allowAll);
      }
    });

    this.el.addEventListener('pointercancel', () => {
      downId = null;
    });
  }

  open({ hostNpc = 'thay_dia_ly', greeting = '', allowAll = false, filterAct = 'all' } = {}) {
    this.hostNpc = hostNpc;
    this.greeting = greeting;
    this.allowAll = !!allowAll;
    this.filterAct = filterAct;
    this.focusMapId = null;
    this.el.hidden = false;
    this.draw();
    if (this.cardsEl) this.cardsEl.scrollTop = 0;
  }

  close() {
    this.el.hidden = true;
  }

  _renderDragonVeinSvg() {
    const total = this.maps.length;
    const svgH = total > 30 ? 500 : total > 22 ? 495 : 320;
    // Bố trí đường cong chữ S Long Mạch mượt đều từ Núi Tản Viên -> Châu Thổ Sông Hồng -> Quần đảo Vịnh Hạ Long
    const pts = this.maps.map((m, i) => {
      const t = total > 1 ? i / (total - 1) : 0;
      const y = 24 + t * (svgH - 48);
      const sCurve = Math.sin(t * Math.PI * 2.3 + 0.35) * 68;
      const x = 120 + sCurve;
      const cleared = this.save.data.cleared.includes(m.id);
      const open = this.allowAll || this.isUnlocked(m);
      return { m, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, cleared, open };
    });

    const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const clearedPts = pts.filter((p) => p.cleared);
    const activeD = clearedPts.length > 1 ? clearedPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') : '';

    const day = total > 30; // 50 chấm sát nhau: chỉ ghi số đầu và cuối mỗi Hồi
    const to = !day && innerHeight <= 480 ? 1.35 : 1; // điện thoại: chấm và số to hơn
    const nodesSvg = pts
      .map((p) => {
        const isBoss = p.m.index % 10 === 0;
        const r = (isBoss ? 7.2 : 4.8) * to;
        const cls = p.cleared ? 'cleared' : p.open ? 'open' : 'locked';
        const sel = p.m.id === this.focusMapId ? ' focused' : '';
        const labelLeft = p.x > 120;
        const ghiSo = !day || isBoss || p.m.index === 1;
        return `
          <g class="slm-svg-node ${cls}${sel}" data-node-map="${p.m.id}">
            <circle cx="${p.x}" cy="${p.y}" r="${r + 2.6}" class="ring" />
            <circle cx="${p.x}" cy="${p.y}" r="${r}" class="core" />
            ${ghiSo ? `<text x="${p.x + (labelLeft ? -11.5 : 11.5) * to}" y="${p.y + (day ? 7 : 3.2)}" text-anchor="${labelLeft ? 'end' : 'start'}">${p.m.index}</text>` : ''}
          </g>`;
      })
      .join('');

    return `
      <svg viewBox="0 0 240 ${svgH}" class="slm-dragon-svg${day ? ' slm-day' : ''}" role="img" aria-label="Địa đồ Long Mạch">
        <path d="${pathD}" class="vein-base" fill="none" />
        ${activeD ? `<path d="${activeD}" class="vein-lit" fill="none" />` : ''}
        ${nodesSvg}
        ${total > 30 ? quanDao(QUAN_DAO.hoang_sa, 184, svgH * 0.42) + quanDao(QUAN_DAO.truong_sa, 184, svgH * 0.62) : ''}
      </svg>
    `;
  }

  draw() {
    const player = this.getPlayer();
    const clearedN = this.maps.filter((m) => this.save.data.cleared.includes(m.id)).length;
    const loreN = this.maps.filter((m) => this.save.data.lore.includes(m.id)).length;

    const rightControls = `<button type="button" data-do="close" class="sm-close-btn">Đóng</button>`;
    this.headerSlot.innerHTML = renderNpcHeaderHtml(this.hostNpc, player?.name || '', this.greeting, rightControls);

    // Các Hồi đang hiện diện trong dữ liệu maps.json (tự động mở rộng khi thêm Hồi 3 Map 21–30!)
    const maxAct = Math.max(1, ...this.maps.map((m) => actOfIndex(m.index)));
    const activeActs = ACT_INFO.filter((a) => a.act <= maxAct);

    this.tabsEl.innerHTML = [
      `<button type="button" class="sm-filter-pill${this.filterAct === 'all' ? ' active' : ''}" data-act-tab="all">Toàn bộ (${this.maps.length} Huyệt)</button>`,
      ...activeActs.map(
        (a) =>
          `<button type="button" class="sm-filter-pill${this.filterAct === String(a.act) ? ' active' : ''}" data-act-tab="${a.act}">${a.short}</button>`,
      ),
      `<button type="button" class="sm-filter-pill${this.filterAct === 'lore' ? ' active' : ''}" data-act-tab="lore">Thẻ Tre (${loreN})</button>`,
    ].join('');

    this.progressEl.innerHTML = `🐉 Đã cứu <b>${clearedN}/${this.maps.length}</b> Huyệt · 📜 <b>${loreN}/${this.maps.length}</b> Thẻ Tre`;
    this.svgWrap.innerHTML = this._renderDragonVeinSvg();

    const filteredMaps = this.maps.filter((m) => {
      if (this.filterAct === 'lore') return this.save.data.lore.includes(m.id);
      if (this.filterAct !== 'all') return String(actOfIndex(m.index)) === this.filterAct;
      return true;
    });

    if (!filteredMaps.length) {
      this.cardsEl.innerHTML = `<p class="sm-empty-guide">Chưa thu thập được Thẻ Tre Ký Ức nào. Hãy tìm và phá các Hũ Cổ Kho Báu ẩn trong Mê Trận!</p>`;
      return;
    }

    let lastAct = 0;
    this.cardsEl.innerHTML = filteredMaps
      .map((def) => {
        const actNum = actOfIndex(def.index);
        let actBanner = '';
        if (actNum !== lastAct && this.filterAct === 'all') {
          lastAct = actNum;
          const ai = ACT_INFO.find((x) => x.act === actNum) || ACT_INFO[0];
          actBanner = `<div class="slm-act-banner" style="--act-c:${ai.color}">${ai.title}</div>`;
        }

        const sm = story.maps?.[def.id] || {};
        const isCleared = this.save.data.cleared.includes(def.id);
        const canEnter = this.allowAll || this.isUnlocked(def);
        const hasLore = this.save.data.lore.includes(def.id);
        const pal = elements.palettes[def.element] || elements.palettes.kim;
        const giaiLabel = def.index <= 10 ? 'Đồ Tân Thủ' : def.index <= 20 ? 'Hoàng Giai' : def.index <= 30 ? 'Huyền Giai' : def.index <= 40 ? 'Địa Giai' : 'Thiên Giai';
        const isFocused = def.id === this.focusMapId;

        return `
          ${actBanner}
          <article class="slm-giay-card${isCleared ? ' cleared' : canEnter ? ' open' : ' locked'}${isFocused ? ' focused' : ''}" data-card-map="${def.id}">
            <div class="slm-card-top">
              <div class="slm-floor-num">TẦNG ${def.index}</div>
              <div class="slm-card-titles">
                <b>${sm.stakeName || def.name}</b>
                <small><i class="el-dot" style="background:${pal.primary}"></i>Hành ${pal.name} · Cấp ${def.index} · ${giaiLabel}</small>
              </div>
              <span class="slm-state-tag ${isCleared ? 'cleared' : canEnter ? 'open' : 'locked'}">
                ${isCleared ? '✓ Đã nhổ cọc' : canEnter ? '⚡ Đang mở' : '🔒 Chưa mở'}
              </span>
              ${
                canEnter
                  ? `<button type="button" class="main slm-go-btn" data-enter-map="${def.id}">⚔️ Xuất Phát</button>`
                  : ''
              }
            </div>
            <div class="slm-bamboo-slip${hasLore ? ' unlocked' : ''}">
              ${
                hasLore
                  ? `<span class="bamboo-ico">📜</span><div><b>${sm.bambooTitle || 'Thẻ Tre Ký Ức'}:</b> ${sm.bambooText || ''}</div>`
                  : `<span class="bamboo-ico dim">🏺</span><div><i>Thẻ tre ký ức còn phong ấn trong Hũ Kho Báu ẩn của tầng này.</i></div>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }
}
