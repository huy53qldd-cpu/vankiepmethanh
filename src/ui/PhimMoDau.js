import D from '../data/phim_mo_dau.json';
import { NhacPhim } from '../audio/NhacPhim.js';
import { MayChieu } from './phimMayChieu.js';
import { veCham, veHat } from './phimHat.js';
import { boTen, taiTen, tenSan, veTen } from './phimTen.js';

// Phim mở đầu "Mười hai Thiên Thần Binh" (docs/KichBan_MoDau.md). Tranh vẽ sẵn, game tự cho chuyển động nên nhẹ và nét.
// Số liệu từng cảnh ở data/phim_mo_dau.json. Tự chạy lần đầu mở game, sau đó xem lại trong menu.
const ANH = import.meta.glob('../assets/phim-mo-dau/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (ten) => ANH[`../assets/phim-mo-dau/${ten}.webp`];

let moc = 0;
export const CANH = D.canh.map((c) => {
  const x = { ...c, luc: moc, mask: `m_${c.ban || c.anh}`, order: c.thuTu && `t_${c.thuTu}` };
  moc += c.dai;
  x.can = [x.anh, x.sau, x.mask, x.order].filter((n) => n && url(n));
  return x;
});
export const TONG = moc;

export const chuaXemPhim = () => {
  try {
    return !localStorage.getItem(D.khoa);
  } catch {
    return false; // không ghi nhớ được thì lần nào mở cũng chiếu lại, phiền hơn là bỏ
  }
};

async function taiAnh(ten) {
  const blob = await (await window.fetch(url(ten))).blob();
  if (window.createImageBitmap) return createImageBitmap(blob);
  const im = new Image();
  im.src = URL.createObjectURL(blob);
  await im.decode();
  return im;
}

const DEM = 0.12; // giây báo trước cho phần tiếng
const chuTo = (s) => s.replace(/\*(.+?)\*/g, '<b>$1</b>');

export class PhimMoDau {
  constructor(sound) {
    this.sound = sound;
    this.dangChieu = false;
  }

  // Chiếu cả phim. Trả về khi xem hết hoặc bấm Bỏ qua
  chieu({ cho = true } = {}) {
    if (this.dangChieu) return this.viec;
    this.dangChieu = true;
    this.viec = new Promise((r) => (this.ket = r));
    this.t = 0;
    this.chay = false;
    this.amI = 0;
    document.fonts?.load("700 20px 'Playfair Display'", 'Lạc Hồng Diễn Ca').catch(() => {}); // xin phông trước hàng trăm file của game
    this.kho = new Map(); // tên -> Promise ảnh, chỉ giữ vài cảnh quanh cảnh đang chiếu
    this.dung();
    try {
      this.may = new MayChieu(this.hinh);
    } catch (e) {
      console.warn('Máy không chiếu được phim mở đầu', e);
      this.dong();
      return this.viec;
    }
    this.am = [];
    for (const c of CANH) for (const [t, ten, o] of c.am || []) this.am.push([c.luc + t, ten, o]);
    this.am.sort((a, b) => a[0] - b[0]);
    this.modeCu = this.sound.mode;
    this.canAnh(0);
    if (!cho) this.batDau(); // mở từ menu: người chơi vừa chạm rồi
    this.truoc = performance.now();
    this.raf = requestAnimationFrame((n) => this.khung(n));
    return this.viec;
  }

  dung() {
    const el = (this.el = document.createElement('div'));
    el.id = 'phim-mo-dau';
    el.innerHTML = `<canvas class="pm-hinh"></canvas><canvas class="pm-hat"></canvas><div class="pm-mep"></div>
      <div class="pm-loi" aria-live="polite"></div>
      <div class="pm-mo"><span>Chạm để bắt đầu</span><small>Nên bật tiếng và đeo tai nghe</small></div>
      <button type="button" class="pm-bo">Bỏ qua</button>
      <div class="pm-xoay">Xoay ngang điện thoại để xem phim</div>`;
    document.body.appendChild(el);
    this.hinh = el.querySelector('.pm-hinh');
    this.hat = el.querySelector('.pm-hat');
    this.g = this.hat.getContext('2d');
    this.loi = el.querySelector('.pm-loi');
    const chan = (e) => e.stopPropagation();
    for (const ev of ['pointerdown', 'pointermove', 'keydown']) el.addEventListener(ev, chan);
    el.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (e.target.closest('.pm-bo')) this.xongPhim();
      else if (!this.chay) this.batDau();
    });
    el.querySelector('.pm-bo').addEventListener('click', () => this.xongPhim()); // bàn phím
    this.nghePhim = (e) => {
      if (e.code === 'Escape') this.xongPhim();
      else if (!this.chay && (e.code === 'Space' || e.code === 'Enter')) this.batDau();
      else return;
      e.stopPropagation();
      e.preventDefault();
    };
    window.addEventListener('keydown', this.nghePhim, true);
    this.anHien = () => {
      if (document.hidden) this.sound.suspend();
      else if (this.chay) this.sound.unlock();
    };
    document.addEventListener('visibilitychange', this.anHien);
    this.doc = matchMedia('(orientation: portrait) and (pointer: coarse)');
  }

  batDau() {
    this.sound.mode = 'phim'; // nhạc nền của game im trong lúc chiếu
    this.sound.unlock();
    if (this.sound.ctx) this.nhac = new NhacPhim(this.sound);
    this.chay = true;
    this.el.classList.add('chay');
    navigator.wakeLock?.request('screen').then((k) => (this.dangChieu ? (this.khoa = k) : k.release()), () => {});
    this.canh = null;
  }

  canAnh(i) {
    if (i >= CANH.length - 4) taiTen();
    const can = new Set();
    for (let k = i; k < Math.min(CANH.length, i + 4); k++) for (const n of CANH[k].can) can.add(n);
    if (i) for (const n of CANH[i - 1].can) can.add(n); // cảnh trước còn mờ dần
    for (const n of this.kho.keys()) if (!can.has(n)) {
      this.kho.delete(n);
      this.may.bo(n);
    }
    let cho = Promise.resolve();
    for (const n of can) {
      if (this.kho.has(n)) continue;
      this.kho.set(n, 'cho');
      // lần lượt hai file một: cảnh gần có trước
      cho = cho.then(() => taiAnh(n)).then(
        (im) => this.kho?.has(n) && this.kho.set(n, im),
        () => this.kho?.has(n) && this.kho.set(n, 'hong'),
      );
    }
  }

  // Đưa tối đa một ảnh vào card hình mỗi khung, tránh khựng
  napMot() {
    for (const [n, im] of this.kho) {
      if (typeof im === 'string') continue;
      this.may.nap(n, im);
      im.close?.();
      this.kho.set(n, 'xong');
      return;
    }
  }

  san(c) {
    return (!c.ten || tenSan()) && c.can.every((n) => this.kho.get(n) === 'xong' || this.kho.get(n) === 'hong');
  }

  chiSo(t) {
    let i = CANH.length - 1;
    while (i > 0 && CANH[i].luc > t) i--;
    return i;
  }

  // Nhảy tới giây bất kỳ (để thử)
  nhay(t) {
    this.t = t;
    this.amI = this.am.findIndex((a) => a[0] >= t);
    if (this.amI < 0) this.amI = this.am.length;
    this.canAnh(this.chiSo(t));
  }

  khung(now) {
    if (!this.dangChieu) return;
    this.raf = requestAnimationFrame((n) => this.khung(n));
    let dt = Math.max(0, now - this.truoc) / 1000;
    this.truoc = now;
    if (dt > 0.7) dt = 0; // vừa quay lại từ ứng dụng khác
    if (this.doc.matches) {
      if (this.nhac && !this.dungTieng) this.sound.suspend();
      this.dungTieng = true;
      return;
    }
    if (this.dungTieng) {
      this.dungTieng = false;
      this.sound.unlock();
    }
    this.napMot();
    this.dem = (this.dem || 0) + dt;
    if (!this.chay) return this.veCho();
    const i = this.chiSo(this.t);
    if (i !== this.canh) {
      this.canh = i;
      this.canAnh(i);
      this.el.classList.toggle('ten', !!CANH[i].ten);
      this.dong_ = null;
    }
    const c = CANH[i];
    if (!this.san(c)) return; // mạng chậm: đứng ở hình cuối, chờ tranh về
    if (!this.dung_) this.t += dt;
    if (this.t >= TONG) return this.xongPhim();
    this.phatTieng();
    this.ve(i, dt);
  }

  phatTieng() {
    const ctx = this.sound.ctx;
    while (this.amI < this.am.length && this.am[this.amI][0] <= this.t + DEM) {
      const [t, ten, o] = this.am[this.amI++];
      if (this.nhac && ctx.state === 'running') this.nhac.phat(ten, ctx.currentTime + 0.02 + Math.max(0, t - this.t), o);
    }
  }

  coHat() {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    const k = Math.min(window.devicePixelRatio || 1, D.netToiDa / Math.max(w, 1));
    const W = Math.round(w * k);
    const H = Math.round(h * k);
    for (const c of [this.hinh, this.hat]) if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    this.g.clearRect(0, 0, W, H);
    return [W, H];
  }

  veCho() {
    const [W, H] = this.coHat();
    this.may.xoa();
    veCham(this.g, W, H, this.dem % 1.6, 1);
  }

  ve(i, dt) {
    const [W, H] = this.coHat();
    this.may.xoa();
    const c = CANH[i];
    const t = this.t - c.luc;
    const chuyen = i ? c.chuyen ?? D.chuyen : 0;
    const a = chuyen ? Math.min(1, t / chuyen) : 1;
    const mo = a * a * (3 - 2 * a);
    if (mo < 1) this.veCanh(CANH[i - 1], CANH[i - 1].dai + t, 1, W, H, 1 - mo);
    this.veCanh(c, t, mo, W, H, mo);
    // Lời
    let dong = '';
    for (const [x, s] of c.loi || []) if (t >= x) dong = s;
    if (dong !== this.dong_) {
      this.dong_ = dong;
      this.loi.classList.remove('hien');
      if (dong) {
        void this.loi.offsetWidth;
        this.loi.innerHTML = `<span>${chuTo(dong)}</span>`;
        this.loi.classList.add('hien');
      }
    }
  }

  veCanh(c, t, mo, W, H, moHat) {
    if (c.anh) this.may.ve(c, t, mo, W / H, this.t);
    else veCham(this.g, W, H, t, moHat);
    veHat(this.g, W, H, c, t, moHat);
    if (c.ten) veTen(this.g, W, H, c.ten, t, moHat);
  }

  xongPhim() {
    if (!this.dangChieu || this.dangDong) return;
    this.dangDong = true;
    try {
      localStorage.setItem(D.khoa, '1');
    } catch {}
    this.nhac?.tat(0.6);
    this.el.classList.add('tat');
    setTimeout(() => this.dong(), 650);
  }

  dong() {
    cancelAnimationFrame(this.raf);
    this.dangChieu = false;
    this.dangDong = false;
    window.removeEventListener('keydown', this.nghePhim, true);
    document.removeEventListener('visibilitychange', this.anHien);
    this.khoa?.release().catch(() => {});
    this.khoa = null;
    for (const im of this.kho.values()) im.close?.();
    this.kho = null;
    boTen();
    this.may?.huy();
    this.may = null;
    this.nhac = null;
    if (this.sound.mode === 'phim') {
      this.sound.mode = '';
      this.sound.setMode(this.modeCu);
    }
    this.el.remove();
    this.ket();
  }
}
