import * as THREE from 'three';
import elements from '../data/elements.json';
import rules from '../data/rules.json';

// Giao diện trong trận (GDD 9.1): thanh máu, đồng hồ tới lúc boss cuồng nộ, số sát thương bật lên,
// thanh máu quái, nút Đánh thường, màn "ngã xuống".

const ELEMENTS = elements.palettes;
const PLATE_RANGE = 13; // mét: đứng gần tới đây thì thấy hành và tên quái dù chưa đánh
const v = new THREE.Vector3();

// Cắt lời dài thành các trang không quá max chữ, ngắt ở khoảng trắng, chia đều độ dài
function chiaTrang(text, max) {
  const n = Math.ceil(text.length / max);
  const vua = Math.min(max, Math.ceil(text.length / n) + 12);
  const trang = [''];
  for (const tu of text.split(' ')) {
    const cuoi = trang[trang.length - 1];
    if (cuoi && cuoi.length + tu.length + 1 > vua) trang.push(tu);
    else trang[trang.length - 1] = cuoi ? `${cuoi} ${tu}` : tu;
  }
  return trang;
}

export class Hud {
  constructor(feel) {
    this.feel = feel;
    this.hpFill = document.querySelector('#hp .fill');
    this.hpText = document.querySelector('#hp .text');
    this.clock = document.getElementById('enrage-clock');
    this.numLayer = document.getElementById('numbers');
    this.barLayer = document.getElementById('mob-bars');
    this._plates = [];
    this._plateT = 0;
    this.deathEl = document.getElementById('death');
    this.lostEl = this.deathEl.querySelector('.death-lost');
    this.deathFloorEl = this.deathEl.querySelector('.death-floor');
    this.deathTimeEl = this.deathEl.querySelector('.ds-time');
    this.deathKillsEl = this.deathEl.querySelector('.ds-kills');
    this.deathLostValEl = this.deathEl.querySelector('.ds-lost');
    this.deathRetryBtn = this.deathEl.querySelector('.death-retry-btn');
    this.deathHomeBtn = this.deathEl.querySelector('.death-home-btn');
    this.deathGuardT = 0;
    this.coinEl = document.getElementById('coins');
    this.numbers = [];
    this.pool = [];
    this.bars = new Map();
    this._barFrame = 0;
    this.attackHeld = false;
    this.attackPointers = new Set();
    this.lastHp = -1;
    this.lastClockText = '';
    this.lastClockRage = null;

    // Cảm giác lúc đánh nhau (HUY duyệt 2026-12-09): khúc máu vừa mất tụt chậm theo sau,
    // viền đỏ chớp khi trúng đòn, viền đỏ đập như tim khi máu dưới 30%
    this.hpEl = document.getElementById('hp');
    this.hpTrail = document.createElement('div');
    this.hpTrail.className = 'trail';
    this.hpEl.insertBefore(this.hpTrail, this.hpFill);
    this.hurtEl = document.createElement('div');
    this.hurtEl.id = 'vien-dau';
    this.lowEl = document.createElement('div');
    this.lowEl.id = 'vien-nguy';
    this.critEdgeEl = document.createElement('div');
    this.critEdgeEl.id = 'vien-crit';
    const hudEl = document.getElementById('hud');
    document.body.insertBefore(this.hurtEl, hudEl);
    document.body.insertBefore(this.lowEl, hudEl);
    document.body.insertBefore(this.critEdgeEl, hudEl);
    this.lastK = 1;
    this.hurtT = 0;

    const btn = document.getElementById('btn-attack');
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.pointerId !== undefined) this.attackPointers.add(e.pointerId);
      this.attackHeld = true;
      btn.classList.add('down');
      // Vòng sáng lan ra mỗi lần bấm
      const ring = document.createElement('i');
      ring.className = 'gon';
      ring.addEventListener('animationend', () => ring.remove());
      btn.appendChild(ring);
      btn.setPointerCapture?.(e.pointerId);
    };
    const release = (e) => {
      if (e && e.pointerId !== undefined) this.attackPointers.delete(e.pointerId);
      else this.attackPointers.clear();
      this.attackHeld = this.attackPointers.size > 0;
      if (!this.attackHeld && !this.keyAttack && this.attackPulseT <= 0) {
        btn.classList.remove('down');
      }
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    window.addEventListener('blur', () => this.autoAttackOff());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.autoAttackOff();
    });

    this.sealsEl = document.getElementById('seals');
    this.sealsKey = '';
    this.toastEl = document.getElementById('toast');
    this.toastActive = [];
    this.toastPending = [];
    this.whisperEl = document.getElementById('story-whisper');
    this.whisperWho = this.whisperEl?.querySelector('.sw-who');
    this.whisperText = this.whisperEl?.querySelector('.sw-text');
    this.whisperT = 0;
    this.worldBannerT = 0;
    this._mountWorldEventBanner();

    // Nút ngữ cảnh (xoay trống đồng) và thanh máu boss
    this.onAct = null;
    this.actBtn = document.getElementById('btn-act');
    this.actBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onAct?.();
    });
    // Nút skill vũ khí phụ và bình MP (việc 3.11)
    this.onSkill = null;
    this.onMpot = null;
    this.onHpPill = null;
    this.hpPillBtn = document.getElementById('btn-hpill');
    for (const [id, key, cb] of [['btn-skill', 'KeyF', 'onSkill'], ['btn-mpot', 'KeyR', 'onMpot'], ['btn-hpill', 'KeyC', 'onHpPill']]) {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this[cb]?.();
      });
      window.addEventListener('keydown', (e) => {
        const tag = e.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
        if (e.code === key && !e.repeat && !el.hidden) this[cb]?.();
      });
    }
    this.skillBtn = document.getElementById('btn-skill');
    this.mpotBtn = document.getElementById('btn-mpot');
    // Nút uống đan (việc 3.7): hiện khi có Mật ong rừng
    this.onPill = null;
    this.pillBtn = document.getElementById('btn-pill');
    this.pillBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onPill?.();
    });
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.code === 'KeyQ' && !e.repeat && !this.pillBtn.hidden) this.onPill?.();
    });
    this.bossEl = document.getElementById('boss-bar');
    this.bossFill = this.bossEl.querySelector('.fill');
    this.bossName = this.bossEl.querySelector('.name');
    this.autoAttack = false; // bật khi đo FPS

    // Nút Lướt Tàn Ảnh 2 tầng (Shift / K / chạm nút cánh cung bên phải)
    this.onDash = null;
    this.dashBtn = document.getElementById('btn-dash');
    this.dashSecEl = this.dashBtn?.querySelector('.dash-sec');
    this.dashPips = this.dashBtn ? [...this.dashBtn.querySelectorAll('.pip')] : [];
    this.dashBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onDash?.();
    });

    // Bộ đếm Liên Kích (Combo) & Chí Mạng cỡ lớn bên trái chuẩn Video mẫu 1
    this.comboEl = document.getElementById('combo-banner');
    this.comboCountEl = this.comboEl?.querySelector('.cb-count');
    this.comboCritEl = this.comboEl?.querySelector('.cb-crit');
    this.comboCount = 0;
    this.comboT = 0;
    this.comboCritT = 0;

    this.keyAttack = false;
    this.attackPulseT = 0;
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.code === 'KeyE' && !e.repeat && !this.actBtn.hidden) this.onAct?.();
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') && !e.repeat) this.onDash?.();
      if (e.code === 'Space' || e.code === 'KeyJ') {
        if (e.code === 'Space' && document.activeElement?.tagName === 'BUTTON') {
          document.activeElement.blur();
        }
        e.preventDefault();
        this.keyAttack = true;
        this.attackPulseT = 0.11;
        btn.classList.add('down');
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'KeyJ') {
        this.keyAttack = false;
        if (this.attackPulseT <= 0) btn.classList.remove('down');
      }
    });
  }

  get attacking() {
    return this.attackHeld || this.keyAttack || this.attackPulseT > 0 || this.autoAttack;
  }

  // Ngắt giữ nút đánh khi kích hoạt Áo tơi lá tàng hình hoặc khi rời ứng dụng / xoay dọc (Lỗi #21 PLAN.md)
  autoAttackOff() {
    this.attackPointers.clear();
    this.attackHeld = false;
    this.keyAttack = false;
    this.attackPulseT = 0;
    document.getElementById('btn-attack')?.classList.remove('down');
  }

  // Bảng tên hiệp khách & bản mệnh Ngũ Hành hiển thị trang trọng ngay trên thanh máu
  setHeroIdentity(name, elementId = 'kim', jobName = '') {
    this.nameplateEl ||= document.getElementById('hero-nameplate');
    if (!this.nameplateEl) return;
    const clean = (name || '').trim();
    if (!clean) {
      this.nameplateEl.hidden = true;
      return;
    }
    const pal = ELEMENTS[elementId] || ELEMENTS.kim;
    const key = `${clean}|${elementId}|${jobName}`;
    if (key === this.lastHeroIdentity) return;
    this.lastHeroIdentity = key;
    this.nameplateEl.hidden = false;
    this.nameplateEl.style.setProperty('--el-col', pal.primary);
    this.nameplateEl.innerHTML = `<i class="hn-dot"></i><b class="hn-name">${clean.replace(/[<>&]/g, '')}</b><span class="hn-meta">${jobName ? `${jobName} · ` : ''}${pal.name}</span>`;
  }

  // Thanh tu vi (GDD 3.1): hiện % là chính, số EXP nhỏ bên cạnh
  // ready: đủ điều kiện vượt thiên kiếp, chạm thanh để vào (việc 3.8)
  setRealm(r, ready = false) {
    if (!this.tuviEl) {
      this.tuviEl = document.getElementById('tuvi');
      this.tuviEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onRealm?.();
      });
    }
    const pct = Math.floor(r.fill * 1000) / 10;
    const key = `${r.name}|${pct}|${ready}`;
    if (key === this.lastRealm) return;
    this.lastRealm = key;
    this.tuviEl.querySelector('.fill').style.transform = `scaleX(${r.fill})`;
    const need = r.need;
    this.tuviEl.classList.toggle('ready', ready);
    this.tuviEl.querySelector('.text').innerHTML = need
      ? `${r.name} · ${pct}% <small class="so-tho">${Math.floor(r.exp)}/${need}</small>`
      : ready
        ? `<span>${r.name}</span> <b>Chạm để đột phá</b>`
        : `${r.name} · <small>${r.isPeak ? 'viên mãn' : 'chờ đột phá'}</small>`;
  }

  // Thanh MP (việc 3.9): ẩn khi chưa có MP (Tán tu)
  setMp(mp, max) {
    this.mpEl ||= document.getElementById('mp');
    const key = `${Math.floor(mp)}/${max}`;
    if (key === this.lastMp) return;
    this.lastMp = key;
    this.mpEl.hidden = !max;
    if (!max) return;
    this.mpEl.querySelector('.fill').style.transform = `scaleX(${mp / max})`;
    this.mpEl.querySelector('.text').textContent = `MP ${Math.floor(mp)} / ${max}`;
  }

  // Bấm skill mà thiếu MP: thanh MP nháy
  mpShort() {
    if (!this.mpEl) return;
    this.mpEl.classList.remove('thieu');
    void this.mpEl.offsetWidth; // chạy lại hoạt ảnh
    this.mpEl.classList.add('thieu');
  }

  // s: skill vũ khí phụ (null thì ẩn); cost MP; wait giây hồi; ok đủ MP; bamLai: giây còn được bấm lần 2 (Bùa)
  setSkill(s, cost, wait, ok, bamLai = 0) {
    const key = s ? `${s.id}|${cost}|${Math.ceil(Math.max(wait, 0))}|${ok}|${Math.ceil(bamLai)}` : '';
    if (key === this.lastSkill) return;
    this.lastSkill = key;
    this.skillBtn.hidden = !s;
    if (!s) return;
    this.skillBtn.classList.toggle('wait', !bamLai && (wait > 0 || !ok));
    this.skillBtn.classList.toggle('bam-lai', bamLai > 0);
    if (bamLai > 0) {
      this.skillBtn.innerHTML = `Đổi chỗ<small>${Math.ceil(bamLai)}s</small>`;
      return;
    }
    this.skillBtn.innerHTML = `${s.name}<small>${wait > 0 ? `${Math.ceil(wait)}s` : `${cost} MP`}</small>`;
  }

  setMpot(n, wait, show) {
    const key = `${n}|${Math.ceil(Math.max(wait, 0))}|${show}`;
    if (key === this.lastMpot) return;
    this.lastMpot = key;
    this.mpotBtn.hidden = !show;
    this.mpotBtn.classList.toggle('wait', wait > 0 || n <= 0);
    this.mpotBtn.innerHTML = `Bình MP <b>×${n}</b>${wait > 0 ? `<small>${Math.ceil(wait)}s</small>` : ''}`;
  }

  setHpPill(n, wait) {
    const key = `${n}|${Math.ceil(Math.max(wait, 0))}`;
    if (key === this.lastHpPill) return;
    this.lastHpPill = key;
    this.hpPillBtn.hidden = n <= 0 && wait <= 0;
    this.hpPillBtn.classList.toggle('wait', wait > 0 || n <= 0);
    this.hpPillBtn.innerHTML = `Hồi máu <b>×${n}</b>${wait > 0 ? `<small>${Math.ceil(wait)}s</small>` : ''}`;
  }

  // Ô theo dõi nhiệm vụ. rows: [{ text, prog, done, here, color }]
  setQuests(rows) {
    const el = (this.questEl ||= document.getElementById('quest-track'));
    const html = rows
      .map((r) => `<div class="qt-row${r.done ? ' done' : ''}${r.here ? ' here' : ''}" style="--lv:${r.color}"><span>${r.text}</span><b>${r.prog}</b></div>`)
      .join('');
    if (html === this.lastQuests) return;
    this.lastQuests = html;
    el.hidden = !rows.length;
    el.innerHTML = html;
  }

  pulseQuest() {
    const el = this.questEl;
    if (!el) return;
    el.classList.remove('nhay');
    void el.offsetWidth;
    el.classList.add('nhay');
  }

  // n: số Mật ong đang có; wait: giây hồi còn lại; on: giây hiệu lực còn lại
  setPill(n, wait, on) {
    const key = `${n}|${Math.ceil(wait)}|${on > 0}`;
    if (key === this.lastPill) return;
    this.lastPill = key;
    this.pillBtn.hidden = n <= 0 && on <= 0;
    this.pillBtn.classList.toggle('wait', wait > 0);
    this.pillBtn.classList.toggle('on', on > 0);
    this.pillBtn.innerHTML = `Mật ong <b>×${n}</b>${wait > 0 ? `<small>${Math.ceil(wait)}s</small>` : ''}`;
  }

  // Cập nhật nút Lướt Tàn Ảnh: 2 tầng tích lũy + vòng quét conic + số giây hồi (4.5s -> 0.1s)
  setDash(charges, maxCharges, cdWait, cdTotal) {
    if (!this.dashBtn) return;
    const wait10 = charges < maxCharges ? Math.ceil(Math.max(0, cdWait) * 10) : 0;
    const key = `${charges}|${wait10}`;
    if (key === this.lastDashKey) return;
    this.lastDashKey = key;
    this.dashBtn.classList.toggle('empty', charges <= 0);
    this.dashBtn.classList.toggle('recharging', charges < maxCharges);
    const ratio = charges < maxCharges && cdTotal > 0 ? Math.max(0, Math.min(1, cdWait / cdTotal)) : 0;
    this.dashBtn.style.setProperty('--cd-deg', `${Math.round(ratio * 360)}deg`);
    if (this.dashSecEl) {
      this.dashSecEl.textContent = charges < maxCharges && cdWait > 0 ? `${(wait10 / 10).toFixed(1)}s` : '';
    }
    this.dashPips.forEach((pip, idx) => pip.classList.toggle('on', idx < charges));
  }

  // Ghi nhận Liên Kích (Combo) & Chí Mạng nảy lực bên trái màn hình + viền kim quang nhẹ khi nổ Crit
  registerCombo(hitsCount = 1, hasCrit = false) {
    this.comboCount += Math.max(1, hitsCount);
    this.comboT = this.feel.comboTimeoutSec || 3.6;
    if (this.comboEl && this.comboCount >= 2) {
      this.comboEl.hidden = false;
      this.comboCountEl.textContent = String(this.comboCount);
      this.comboEl.classList.remove('pop');
      void this.comboEl.offsetWidth;
      this.comboEl.classList.add('pop');
      if (hasCrit && this.comboCritEl) {
        this.comboCritEl.hidden = false;
        this.comboCritT = 1.1;
      }
    }
    if (hasCrit && this.critEdgeEl) {
      this.critEdgeEl.classList.remove('flash');
      void this.critEdgeEl.offsetWidth;
      this.critEdgeEl.classList.add('flash');
    }
  }

  setHp(hp, max) {
    const key = `${hp}/${max}`;
    if (key === this.lastHp) return;
    this.lastHp = key;
    const k = Math.max(0, hp / max);
    this.hpFill.style.transform = `scaleX(${k})`;
    this.hpText.textContent = `${Math.ceil(hp)} / ${max}`;
    // Được hồi máu: khúc trắng nhảy theo ngay; mất máu: CSS cho nó tụt chậm
    this.hpTrail.classList.toggle('now', k >= this.lastK);
    this.hpTrail.style.transform = `scaleX(${k})`;
    const lost = this.lastK - k;
    this.lastK = k;
    this.lowEl.classList.toggle('on', hp > 0 && k < 0.3);
    if (lost > 0.02 && hp > 0 && performance.now() - this.hurtT > 350) {
      this.hurtT = performance.now();
      this.hurtEl.style.setProperty('--a', Math.min(1, 0.45 + lost * 4));
      this.hurtEl.classList.remove('chop');
      void this.hurtEl.offsetWidth;
      this.hurtEl.classList.add('chop');
      this.hpEl.classList.remove('rung');
      void this.hpEl.offsetWidth;
      this.hpEl.classList.add('rung');
    }
  }

  // text: chữ trên nút ngữ cảnh, rỗng thì ẩn nút
  setAct(text) {
    if (this.actBtn.hidden === !!text) this.actBtn.hidden = !text;
    if (text && this.actBtn.textContent !== text) this.actBtn.textContent = text;
  }

  setCoins(n) {
    if (n === this.lastCoins) return;
    this.lastCoins = n;
    this.coinEl.innerHTML = `<i class="ic tien"></i>${n}`;
  }

  // boss: đang thức thì hiện thanh máu lớn ở trên, null thì ẩn
  setBoss(boss) {
    const show = !!boss && boss.awake;
    if (this.bossEl.hidden === show) this.bossEl.hidden = !show;
    if (!show) return;
    this.bossFill.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    this.bossEl.classList.toggle('broken', boss.status.armorMul < 1);
    const key = `${boss.element}|${boss.enraged}`;
    if (key === this.bossKey) return;
    this.bossKey = key;
    this.bossEl.dataset.element = boss.element;
    this.bossName.innerHTML = `<i class="hanh-nho" data-hanh="${boss.element}"></i>${boss.def.name}${boss.enraged ? ' · CUỒNG NỘ' : ''}`;
  }

  setSeals(have, need) {
    const key = `${have}/${need}`;
    if (key === this.sealsKey) return;
    this.sealsKey = key;
    this.sealsEl.innerHTML = Array.from({ length: need }, (_, i) => `<i class="${i < have ? 'on' : ''}"></i>`).join('');
  }

  // Hàng đợi Toast 3 dòng không đè nhau, tạm dừng đếm giờ khi đang mở bảng UI (Lỗi #24 PLAN.md)
  toast(text, duration = 2.8) {
    const msg = String(text || '').trim();
    if (!msg || !this.toastEl) return;
    const existing = this.toastActive.find((x) => x.text === msg);
    if (existing) {
      existing.t = Math.max(existing.t, duration);
      return;
    }
    const queued = this.toastPending.find((x) => x.text === msg);
    if (queued) return;
    if (this.toastActive.length < this.maxToast) {
      this._spawnToastLine(msg, duration);
    } else {
      // Có dòng khác đang chờ thì dòng đang hiện nhường sớm
      for (const x of this.toastActive) x.t = Math.min(x.t, 1.5);
      if (this.toastPending.length >= this.maxToast * 3) this.toastPending.shift();
      this.toastPending.push({ text: msg, duration });
    }
  }

  // Điện thoại chỉ hiện một dòng một lúc cho khỏi che trận đấu
  get maxToast() {
    return innerHeight <= 480 ? 1 : 3;
  }

  _spawnToastLine(text, duration) {
    const line = document.createElement('div');
    line.className = 'toast-line';
    line.textContent = text;
    this.toastEl.appendChild(line);
    this.toastEl.classList.add('show');
    this.toastActive.push({ text, t: duration, el: line });
  }

  // Lời thì thầm từ ngọc bội sư phụ hoặc mảnh thẻ tre ký ức (không khóa tay điều khiển)
  whisper(speaker, text, kind = 'jade', seconds = 5.8) {
    if (!this.whisperEl || !text) return;
    this.whisperEl.hidden = false;
    this.whisperEl.dataset.kind = kind;
    this.whisperWho.textContent = speaker;
    // Điện thoại: lời dài chia thành nhiều trang ngắn ở mép trên, không che trận đấu
    this.whisperPages = chiaTrang(text, innerHeight > 480 ? 400 : innerWidth <= 860 ? 62 : 92);
    this.whisperEach = Math.max(2.8, seconds / this.whisperPages.length);
    this._nextWhisper();
  }

  _nextWhisper() {
    this.whisperText.textContent = this.whisperPages.shift();
    void this.whisperEl.offsetWidth;
    this.whisperEl.classList.add('show');
    document.body.classList.add('thi-tham');
    this.whisperT = this.whisperEach;
  }

  // label: chữ thay đồng hồ (thiên kiếp, việc 3.8) — chỉ ghi DOM khi chữ đổi thật (Lỗi #27 PLAN.md)
  setClock(secondsLeft, label = null) {
    let nextText = '';
    let isRage = false;
    if (label) {
      nextText = label;
      isRage = true;
    } else if (secondsLeft <= 0) {
      nextText = 'Boss cuồng nộ!';
      isRage = true;
    } else {
      const m = Math.floor(secondsLeft / 60);
      const s = Math.floor(secondsLeft % 60);
      nextText = `Cuồng nộ ${m}:${String(s).padStart(2, '0')}`;
      isRage = false;
    }
    if (nextText !== this.lastClockText) {
      this.lastClockText = nextText;
      this.clock.textContent = nextText;
    }
    if (isRage !== this.lastClockRage) {
      this.lastClockRage = isRage;
      this.clock.classList.toggle('rage', isRage);
    }
  }

  get canRetryDeath() {
    return !this.deathEl.hidden && this.deathGuardT <= 0;
  }

  // Bảng Tổng Kết Tử Trận + Khóa 0.9s chống chạm nhầm (Lỗi #19 PLAN.md)
  showDeath(show, summary = 0) {
    if (!show) {
      this.deathGuardT = 0;
      this.deathEl.hidden = true;
      return;
    }
    const info = typeof summary === 'object' && summary !== null ? summary : { lost: Number(summary) || 0, time: 0, kills: 0, floorName: '' };
    const lost = info.lost || 0;
    const secs = Math.max(0, Math.floor(info.time || 0));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    if (this.lostEl) this.lostEl.textContent = lost ? `Mất ${lost} tiền đồng` : 'Không mất tiền đồng';
    if (this.deathFloorEl) this.deathFloorEl.textContent = info.floorName || '';
    if (this.deathTimeEl) this.deathTimeEl.textContent = `${mm}:${ss}`;
    if (this.deathKillsEl) this.deathKillsEl.textContent = String(info.kills || 0);
    if (this.deathLostValEl) this.deathLostValEl.textContent = lost ? `−${lost}` : '0';

    this.deathGuardT = rules.death?.retryGuardSec ?? 0.9;
    this._syncDeathButtons();
    this.deathEl.hidden = false;
  }

  _syncDeathButtons() {
    const locked = this.deathGuardT > 0;
    if (this.deathRetryBtn) {
      this.deathRetryBtn.disabled = locked;
      this.deathRetryBtn.textContent = locked ? `Định thần (${this.deathGuardT.toFixed(1)}s)…` : '⚔️ Tái Chiến Tầng Này';
    }
    if (this.deathHomeBtn) {
      this.deathHomeBtn.disabled = locked;
    }
  }

  // Số sát thương bật lên. kind: 'deal' | 'crit' | 'hurt' | 'heal' | 'coin' | 'dodge' | 'perfect'
  damageNumber(pos, amount, kind) {
    const el = this.pool.pop() || document.createElement('div');
    el.className = `dmg ${kind}`;
    el.textContent =
      kind === 'perfect'
        ? 'LƯỚT HOÀN HẢO!'
        : kind === 'dodge'
          ? 'Tàn ảnh né'
          : (kind === 'heal' || kind === 'coin' ? '+' : '') + Math.max(1, Math.round(amount)) + (kind.includes('crit') ? '!' : '');
    this.numLayer.appendChild(el);
    this.numbers.push({
      el,
      x: pos.x + (Math.random() - 0.5) * 0.6,
      y: (pos.y || 0) + 2.0,
      z: pos.z + (Math.random() - 0.5) * 0.6,
      t: 0,
      crit: kind.includes('crit'),
      dx: (Math.random() - 0.5) * 40,
    });
  }

  update(dt, camera, w, h, monsters, fog, uiPaused = false, hero = null) {
    if (!this.deathEl.hidden && this.deathGuardT > 0) {
      this.deathGuardT = Math.max(0, this.deathGuardT - dt);
      this._syncDeathButtons();
    }
    if (!uiPaused && this.toastActive.length > 0) {
      for (let i = this.toastActive.length - 1; i >= 0; i--) {
        const item = this.toastActive[i];
        item.t -= dt;
        if (item.t <= 0) {
          item.el.remove();
          this.toastActive.splice(i, 1);
        }
      }
      while (this.toastActive.length < this.maxToast && this.toastPending.length > 0) {
        const next = this.toastPending.shift();
        this._spawnToastLine(next.text, this.toastPending.length ? Math.min(next.duration, 1.5) : next.duration);
      }
      if (!this.toastActive.length) {
        this.toastEl.classList.remove('show');
      }
    }
    if (this.whisperT > 0 && (this.whisperT -= dt) <= 0 && this.whisperEl) {
      if (this.whisperPages?.length) this._nextWhisper();
      else {
        this.whisperEl.classList.remove('show');
        document.body.classList.remove('thi-tham');
      }
    }
    if (this.worldBannerT > 0 && !uiPaused) {
      this.worldBannerT -= dt;
      if (this.worldBannerT <= 0 && this.worldBannerEl) {
        this.toastEl.style.marginTop = '';
        this.worldBannerEl.style.opacity = '0';
        this.worldBannerEl.style.transform = 'translateX(-50%) translateY(-10px) scale(0.96)';
      }
    }
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.comboCount = 0;
        if (this.comboEl) this.comboEl.hidden = true;
      }
    }
    if (this.comboCritT > 0 && (this.comboCritT -= dt) <= 0 && this.comboCritEl) {
      this.comboCritEl.hidden = true;
    }
    if (this.attackPulseT > 0) {
      this.attackPulseT -= dt;
      if (this.attackPulseT <= 0 && !this.keyAttack && !this.attackHeld) {
        document.getElementById('btn-attack')?.classList.remove('down');
      }
    }
    const life = this.feel.damageNumberLife;
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.t += dt;
      if (n.t >= life) {
        n.el.remove();
        this.pool.push(n.el);
        this.numbers.splice(i, 1);
        continue;
      }
      v.set(n.x, n.y + n.t * 1.6, n.z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const a = 1 - Math.max(0, (n.t - life * 0.6) / (life * 0.4));
      // Số bật to rồi thu lại, chí mạng bật mạnh hơn; trôi lệch sang bên một chút
      const big = n.crit ? 1.2 : 0.5;
      const pop = n.t < 0.12 ? 1 + big * (1 - n.t / 0.12) ** 2 : 1;
      const drift = n.dx * Math.min(1, n.t / life);
      n.el.style.transform = `translate(${sx + drift}px, ${sy}px) translate(-50%, -50%) scale(${pop})`;
      n.el.style.opacity = a;
    }

    // Thanh máu quái (Zero-GC: đánh dấu _seenFrame thay vì tạo new Set() mỗi khung — Lỗi #13 PLAN.md)
    const frameStamp = (this._barFrame = (this._barFrame + 1) | 0);
    for (let i = 0; i < monsters.length; i++) {
      const m = monsters[i];
      if (m.boss) continue;
      const named = m.elite || m.leader || m.giant || m.partyLeader || m.uniqueBoss;
      const alwaysShowNamed = m.uniqueBoss || m.giant || m.partyLeader;
      if (m.dead || m.immune) continue; // đang chui dưới đất thì không lộ chỗ
      // Con thường: đang đánh nhau, đã mất máu, hoặc đứng đủ gần để người chơi xem hành rồi mới quyết định đánh
      const far = hero ? Math.hypot(m.pos.x - hero.x, m.pos.z - hero.z) : 0;
      if (!alwaysShowNamed && !m.aggro && m.hp >= m.maxHp && far > PLATE_RANGE) continue;
      if (!m.uniqueBoss && !fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      v.set(m.pos.x, (m.pos.y || 0) + 2.3 * m.def.scale, m.pos.z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.25) continue;
      let bar = this.bars.get(m);
      if (!bar) {
        bar = this._makePlate(m, named);
        this.barLayer.appendChild(bar);
        this.bars.set(m, bar);
        this._plateT = 0;
      }
      bar._seenFrame = frameStamp;
      bar._x = (v.x * 0.5 + 0.5) * w;
      bar._y = (-v.y * 0.5 + 0.5) * h;
      bar._rank = named ? far - 100 : far;
      bar.style.transform = `translate(${bar._x}px, ${bar._y}px) translate(-50%, -50%)`;
      const hp = Math.max(0, m.hp / m.maxHp);
      if (hp !== bar._hp) bar._fill.style.transform = `scaleX(${(bar._hp = hp)})`;
      if (bar._shield) bar._shield.style.transform = `scaleX(${m.maxShield ? m.shield / m.maxShield : 0})`;
      bar.classList.toggle('broken', m.status.armorMul < 1);
    }
    for (const [m, bar] of this.bars) {
      if (bar._seenFrame !== frameStamp) {
        bar.remove();
        this.bars.delete(m);
      }
    }
    if ((this._plateT -= dt) <= 0) {
      this._plateT = 0.15;
      this._tidyPlates();
    }
  }

  // Bảng trên đầu quái (HUY 2026-12-22): vòng tròn ngũ hành ở đầu thanh máu, tên quái ở dưới
  _makePlate(m, named) {
    const bar = document.createElement('div');
    bar.className = named ? 'mob-bar elite' : 'mob-bar';
    bar.innerHTML = `<div class="track"><div class="fill"></div></div>${m.elite ? '<div class="shield"></div>' : ''}<i class="hanh-nho" data-hanh="${m.element}"></i><div class="name"></div>`;
    bar._fill = bar.querySelector('.fill');
    bar._shield = bar.querySelector('.shield');
    const nameEl = bar.lastChild;
    const mark = m.uniqueBoss ? '👑 ' : m.giant ? '🔥 ' : m.partyLeader ? '⚔️ ' : '';
    if (mark) bar.classList.add(m.uniqueBoss ? 'dai-yeu' : m.giant ? 'cu-yeu' : 'yeu-tuong');
    // bản tách đôi của tinh anh không ghi tên để 2 tên không đè lên nhau
    if (!m.elite) nameEl.textContent = mark + m.def.name;
    else if (m.affix) nameEl.textContent = `${m.def.name} · ${m.affix.name}`;
    bar._half = named ? 50 : 29;
    bar._nameW = Math.max(bar._half * 2, nameEl.textContent.length * 7);
    return bar;
  }

  // Quái đứng sát nhau: tên con gần người chơi (và thủ lĩnh) giữ lại, tên nào bị đè thì ẩn, vẫn còn vòng hành và máu
  _tidyPlates() {
    const list = this._plates;
    list.length = 0;
    for (const bar of this.bars.values()) list.push(bar);
    list.sort((a, b) => a._rank - b._rank);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      let clash = false;
      for (let k = 0; k < i && !clash; k++) {
        const b = list[k];
        // Hàng tên của a (cách tâm thanh 6-22 px) có chạm vòng, thanh máu hoặc tên của b không
        const l = a._x - a._half + 9;
        const r = l + a._nameW;
        const dy = b._y - a._y;
        const bl = b._x - b._half;
        clash =
          (dy > -10 && dy < 34 && l < b._x + b._half && r > bl - 24) ||
          (!b._off && Math.abs(dy) < 15 && l < bl + 9 + b._nameW && r > bl + 9);
      }
      if (clash !== a._off) a.classList.toggle('gon', (a._off = clash));
      const z = list.length - i;
      if (z !== a._z) a.style.zIndex = a._z = z;
    }
  }

  clearBars() {
    for (const bar of this.bars.values()) bar.remove();
    this.bars.clear();
  }

  _mountWorldEventBanner() {
    const el = document.createElement('div');
    el.id = 'world-event-banner';
    el.style.cssText = [
      'position:fixed',
      'top:54px',
      'left:50%',
      'transform:translateX(-50%) translateY(-10px) scale(0.96)',
      'z-index:52',
      'min-width:min(86vw, 460px)',
      'max-width:min(92vw, 620px)',
      'padding:10px 20px',
      'border-radius:10px',
      'background:linear-gradient(180deg, rgba(44, 14, 10, 0.94), rgba(22, 10, 8, 0.96))',
      'border:1.5px solid #e6b44c',
      'box-shadow:0 0 24px rgba(230, 120, 40, 0.45), inset 0 0 14px rgba(255, 200, 90, 0.2)',
      'text-align:center',
      'pointer-events:none',
      'opacity:0',
      'transition:opacity 0.28s ease, transform 0.28s ease',
    ].join(';');
    el.innerHTML = `
      <div class="web-title" style="font:800 14.5px/1.3 'Be Vietnam Pro',sans-serif;color:#ffd978;letter-spacing:0.6px;text-shadow:0 1px 4px #000"></div>
      <div class="web-sub" style="margin-top:3px;font:600 12px/1.35 'Be Vietnam Pro',sans-serif;color:#f7ead2"></div>
    `;
    document.body.appendChild(el);
    this.worldBannerEl = el;
    this.worldBannerTitle = el.querySelector('.web-title');
    this.worldBannerSub = el.querySelector('.web-sub');
  }

  announceWorldEvent(title, subtitle, tone = 'crimson') {
    if (!this.worldBannerEl) return;
    this.worldBannerTitle.textContent = title;
    this.worldBannerSub.textContent = subtitle || '';
    this.worldBannerEl.style.background =
      tone === 'gold'
        ? 'linear-gradient(180deg, rgba(52, 36, 10, 0.95), rgba(24, 16, 6, 0.96))'
        : 'linear-gradient(180deg, rgba(54, 14, 10, 0.95), rgba(24, 8, 8, 0.96))';
    this.worldBannerEl.style.opacity = '1';
    this.worldBannerEl.style.transform = 'translateX(-50%) translateY(0) scale(1)';
    // Thông báo thường lùi xuống dưới băng-rôn để không đè chữ lên nhau
    const drop = this.worldBannerEl.offsetTop + this.worldBannerEl.offsetHeight + 8;
    this.toastEl.style.marginTop = '';
    this.toastEl.style.marginTop = `${Math.max(0, drop - parseFloat(getComputedStyle(this.toastEl).top || 0))}px`;
    this.worldBannerT = 6.2;
  }
}
