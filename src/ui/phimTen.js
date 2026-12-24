// Bốn chữ LẠC HỒNG DIỄN CA ở cảnh cuối phim mở đầu. Chữ do Gemini vẽ, tách sẵn thành hai dòng (tools/tach_chu_ten_game.py).
// Một đường kiếm sáng lướt qua, tới đâu chữ hiện tới đó: trắng nóng rồi dịu thành ngọc và vàng. Mốc giây ở data/phim_mo_dau.json, mục "ten".
import dong1 from '../assets/phim-mo-dau/ten_dong_1.webp';
import dong2 from '../assets/phim-mo-dau/ten_dong_2.webp';
import { cham } from './phimHat.js';

const TAU = Math.PI * 2;
const kep = (x) => Math.max(0, Math.min(1, x));
const em = (x) => x * x * (3 - 2 * x);
const NGHIENG = 0.3; // đường kiếm nghiêng
const HAT = 150;
let bo = null; // hình đã tải và các tấm vẽ tạm, bỏ đi khi phim đóng

function tam(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Chấm ngẫu nhiên nằm đúng trên nét chữ, để bụi sáng bay ra từ chữ
function layDiem(im) {
  const w = 200;
  const h = Math.round((w * im.naturalHeight) / im.naturalWidth);
  const c = tam(w, h);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const co = [];
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 160) co.push(i);
  return Array.from({ length: HAT }, (_, i) => {
    const o = co[Math.floor(((i * 0.618034) % 1) * co.length)] || 0;
    return [(o % w) / w, Math.floor(o / w) / h];
  });
}

export function taiTen() {
  if (bo) return bo.viec;
  const b = (bo = { xong: false, dong: [] });
  b.viec = Promise.all(
    [dong1, dong2].map(async (u) => {
      const im = new Image();
      im.src = u;
      await im.decode();
      return { im, diem: layDiem(im) };
    }),
  ).then(
    (d) => {
      b.dong = d;
      b.xong = true;
    },
    () => (b.xong = true), // hỏng mạng: vẽ bằng phông chữ
  );
  return b.viec;
}
export const tenSan = () => !!bo?.xong;
export function boTen() {
  bo = null;
}

function chuanBi(w, h) {
  if (bo.w === w && bo.h === h) return;
  bo.w = w;
  bo.h = h;
  bo.nhap = tam(w, h);
  // quầng sáng: thu nhỏ rồi phóng to là mờ, khỏi dùng bộ lọc nặng máy
  bo.dong.forEach((d, k) => {
    d.cao = k ? [Math.floor(h * 0.42), h] : [0, Math.ceil(h * 0.62)]; // hàng ngang có chữ của dòng này
    d.chu = tam(w, h);
    const gc = d.chu.getContext('2d');
    gc.imageSmoothingQuality = 'high';
    gc.drawImage(d.im, 0, 0, w, h);
    const to = (mau) => {
      const c = tam(w, h);
      const g = c.getContext('2d');
      g.drawImage(d.im, 0, 0, w, h);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = mau;
      g.fillRect(0, 0, w, h);
      return c;
    };
    d.trang = to('#fffaf0');
    const vang = to('#ffb84d');
    const le = 0.12;
    let c = vang;
    for (const n of [0.25, 0.09, 0.045]) {
      const lan = c === vang;
      const W = Math.max(8, Math.round(w * (1 + le * 2) * n));
      const H = Math.max(8, Math.round((h + w * le * 2) * n));
      const e = tam(W, H);
      const g = e.getContext('2d');
      g.imageSmoothingQuality = 'high';
      if (lan) g.drawImage(c, w * le * n, w * le * n, w * n, h * n);
      else g.drawImage(c, 0, 0, W, H);
      c = e;
    }
    // phóng sẵn lên nửa cỡ, lúc chiếu khỏi phải làm mịn lại từng khung
    d.quang = tam(Math.round((w * (1 + le * 2)) / 2), Math.round((h + w * le * 2) / 2));
    const gq = d.quang.getContext('2d');
    gq.imageSmoothingQuality = 'high';
    gq.drawImage(c, 0, 0, d.quang.width, d.quang.height);
    d.le = le;
  });
  // hai dòng đã hiện đủ thì chỉ còn một tấm quầng, một tấm chữ
  const [a, b] = bo.dong;
  bo.quang = tam(a.quang.width, a.quang.height);
  const gq = bo.quang.getContext('2d');
  gq.drawImage(a.quang, 0, 0);
  gq.globalCompositeOperation = 'lighter';
  gq.drawImage(b.quang, 0, 0);
  bo.chu = tam(w, h);
  const gc = bo.chu.getContext('2d');
  gc.drawImage(a.chu, 0, 0);
  gc.drawImage(b.chu, 0, 0);
}

// Vẽ một lớp chữ quanh mũi kiếm. moc: [[vị trí so với mũi kiếm, độ hiện], ...]. Chỉ đụng tới dải ngang dọc cần thiết cho nhẹ máy.
// day: phần đã qua hẳn bên trái dải thì vẽ thẳng
function lop(g, hinh, dong, w, h, mui, moc, mo, day = false) {
  const a = moc[0][0];
  const z = moc[moc.length - 1][0];
  const lech = h * NGHIENG * 0.5 + 2;
  const x0 = Math.max(0, Math.floor((mui + a) * w - lech));
  const x1 = Math.min(w, Math.ceil((mui + z) * w + lech));
  const [y0, y1] = dong.cao;
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = mo;
  if (day && x0 > 0) g.drawImage(hinh, 0, y0, Math.min(x0, w), y1 - y0, 0, y0, Math.min(x0, w), y1 - y0);
  if (x1 <= x0) return;
  const q = bo.nhap.getContext('2d');
  q.clearRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6); // sạch cả mép, không thì lúc phóng lộ vệt của dải trước
  q.save();
  q.beginPath();
  q.rect(x0, y0, x1 - x0, y1 - y0);
  q.clip();
  q.drawImage(hinh, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  q.globalCompositeOperation = 'destination-in';
  // dải màu vuông góc với đường kiếm nghiêng
  const cx = mui * w;
  const vx = 1 / (1 + NGHIENG * NGHIENG);
  const vy = NGHIENG * vx;
  const s = q.createLinearGradient(cx + a * w * vx, h / 2 + a * w * vy, cx + z * w * vx, h / 2 + z * w * vy);
  for (const [p, m] of moc) s.addColorStop((p - a) / (z - a), `rgba(0,0,0,${m})`);
  q.fillStyle = s;
  q.fillRect(x0, y0, x1 - x0, y1 - y0);
  q.restore();
  g.drawImage(bo.nhap, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
}

function veChuDuPhong(g, W, H, mo) {
  g.globalAlpha = mo;
  g.fillStyle = '#ffe2a6';
  g.textAlign = 'center';
  g.font = `700 ${Math.round(H * 0.2)}px 'Playfair Display', serif`;
  g.fillText('LẠC HỒNG', W / 2, H * 0.47);
  g.fillText('DIỄN CA', W / 2, H * 0.74);
}

export function veTen(g, W, H, q, t, mo) {
  if (mo <= 0.01 || !tenSan()) return;
  g.save();
  // Màn tối dịu lại phía sau cho chữ nổi
  const toi = em(kep(t / q.quet[0][0])) * mo;
  const s = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.56);
  s.addColorStop(0, 'rgba(2,16,22,0.74)');
  s.addColorStop(0.6, 'rgba(2,12,18,0.5)');
  s.addColorStop(1, 'rgba(0,4,8,0.12)');
  g.globalAlpha = toi;
  g.fillStyle = s;
  g.fillRect(0, 0, W, H);
  if (!bo.dong.length) {
    veChuDuPhong(g, W, H, mo * em(kep(t - q.quet[0][0])));
    return g.restore();
  }
  const im = bo.dong[0].im;
  const ti = im.naturalWidth / im.naturalHeight;
  const w = Math.round(Math.min(W * 0.78, H * 0.76 * ti));
  const h = Math.round(w / ti);
  chuanBi(w, h);
  // Sương xanh dâng lên quanh chữ
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const p = em(kep((t - i * 0.08) / 1.4));
    cham(g, '#1c7f8c', W * (0.5 + (i - 3) * 0.125 + Math.sin(t * 0.35 + i * 2) * 0.03), H * (0.95 - p * (0.2 + (i % 3) * 0.13)), H * (0.34 + (i % 2) * 0.12), p * 0.13 * mo);
  }
  const u = t - q.no;
  const dap = u > 0 ? Math.exp(-u * 4.5) : 0; // nhịp trống chốt
  const to = 1 + 0.012 * t * 0.5 + dap * 0.035;
  g.translate(W / 2, H / 2);
  g.scale(to, to);
  g.translate(-w / 2, -h / 2);
  // quầng sáng bừng ra theo tiếng trống, nằm sau chữ
  if (u > 0 && u < 1.1) {
    const p = 1 - (1 - u / 1.1) ** 3;
    g.globalCompositeOperation = 'lighter';
    cham(g, '#ffc566', w / 2, h / 2, h * (0.5 + p * 0.7), (1 - u / 1.1) ** 2 * 0.5 * mo);
  }
  const tho = 0.5 + 0.08 * Math.sin(t * 2.2);
  const [tu2, dai2] = q.quet[1];
  const du = t > tu2 + dai2 * 1.1;
  if (du) {
    const le = bo.dong[0].le * w;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, tho + dap * 0.5) * mo;
    g.drawImage(bo.quang, -le, -le, w + le * 2, h + le * 2);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = mo;
    g.drawImage(bo.chu, 0, 0);
  }
  bo.dong.forEach((d, k) => {
    const [tu, dai] = q.quet[k];
    const v = (t - tu) / dai;
    if (v <= 0) return;
    const p = em(kep(v)) * 0.75 + kep(v) * 0.25;
    const mui = v < 1 ? -0.12 + p * 1.24 : 1.12 + (v - 1) * 0.9;
    // quầng vàng sau lưng chữ, bừng lên ở nhịp trống
    const ngang = (hinh) => g.drawImage(hinh, 0, d.cao[0], w, d.cao[1] - d.cao[0], 0, d.cao[0], w, d.cao[1] - d.cao[0]);
    if (!du) {
      const le = d.le * w;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, tho * em(kep(v))) * mo;
      g.drawImage(d.quang, -le, -le, w + le * 2, h + le * 2);
      if (mui < 1.2) lop(g, d.chu, d, w, h, mui, [[-0.03, 1], [0.012, 0]], mo, true);
      else {
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = mo;
        ngang(d.chu);
      }
    }
    // chữ vừa hiện còn trắng nóng
    if (mui < 1.75) lop(g, d.trang, d, w, h, mui, [[-0.6, 0], [-0.2, 0.4], [-0.03, 1], [0.012, 0]], mo);
    if (dap > 0.02) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = dap * 0.55 * mo;
      ngang(d.trang);
    }
    // ánh sáng mảnh lướt qua mặt chữ
    const z = (t - q.luot[0] - k * 0.12) / q.luot[1];
    if (z > 0 && z < 1) lop(g, d.trang, d, w, h, -0.1 + em(z) * 1.2, [[-0.07, 0], [-0.012, 0.85], [0.012, 0.85], [0.03, 0]], mo);
    // đường kiếm
    g.globalCompositeOperation = 'lighter';
    if (v < 1) {
      const giua = h * (k ? 0.74 : 0.3);
      const x = mui * w - (giua - h / 2) * NGHIENG;
      const sang = Math.sin(Math.PI * kep(v)) ** 0.4 * mo;
      const L = h * 0.42;
      g.save();
      g.translate(x, giua);
      g.rotate(Math.atan(NGHIENG));
      g.globalAlpha = sang;
      const b = g.createLinearGradient(0, -L, 0, L);
      b.addColorStop(0, 'rgba(120,230,240,0)');
      b.addColorStop(0.5, '#fff');
      b.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = b;
      g.beginPath(); // lưỡi sáng hai đầu nhọn
      g.moveTo(0, -L);
      g.quadraticCurveTo(h * 0.014, 0, 0, L);
      g.quadraticCurveTo(-h * 0.014, 0, 0, -L);
      g.fill();
      g.restore();
      cham(g, '#8fe9f2', x, giua, h * 0.26, sang * 0.4);
      cham(g, '#ffd98a', x, giua, h * 0.06, sang);
    }
    // bụi sáng tách khỏi nét chữ khi kiếm đi qua, và một lượt nữa ở nhịp trống
    for (let i = 0; i < HAT; i++) {
      const [a, c] = d.diem[i];
      const r1 = (i * 0.7548) % 1;
      const r2 = (i * 0.5698) % 1;
      let luc = tu + dai * kep((a + (c - 0.5) * 0.15 + 0.12) / 1.24);
      let manh = 1;
      if (i % 3 === 0) {
        luc = q.no + r1 * 0.12;
        manh = 1.7;
      }
      const e = (t - luc) / (0.8 + r2 * 1.3);
      if (e <= 0 || e >= 1) continue;
      const ra = 1 - (1 - e) ** 2;
      const goc = r1 * TAU;
      const xa = h * (0.05 + r2 * 0.13) * manh * ra;
      cham(g, i % 4 ? '#ffd27a' : '#9ff0f5', a * w + Math.cos(goc) * xa + e * h * 0.05, c * h + Math.sin(goc) * xa * 0.7 - e * e * h * 0.16, h * (0.005 + r2 * 0.009) * (1 - e * 0.5), (1 - e) ** 1.3 * mo);
    }
  });
  g.restore();
}
