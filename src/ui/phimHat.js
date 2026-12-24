// Tàn lửa, tro, bụi, đàn Chim Lạc, tên bắn... của phim mở đầu. Vị trí tính thẳng từ giây, không phải nhớ từng hạt.
import chimUrl from '../assets/phim-mo-dau/chim_lac.webp';

const TAU = Math.PI * 2;
const R = Array.from({ length: 1024 }, (_, i) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
});
const r = (i, k) => R[(i * 7 + k * 131) & 1023];
const kep = (x) => Math.max(0, Math.min(1, x));
const em = (x) => x * x * (3 - 2 * x);

// Chim Lạc: trắng trên nền trong, tô màu một lần cho mỗi màu
const chimGoc = new Image();
const chimMau = new Map();
function chim(mau) {
  if (!chimGoc.src) chimGoc.src = chimUrl;
  if (!chimGoc.complete || !chimGoc.naturalWidth) return null;
  let c = chimMau.get(mau);
  if (!c) {
    c = document.createElement('canvas');
    c.width = chimGoc.naturalWidth;
    c.height = chimGoc.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(chimGoc, 0, 0);
    g.globalCompositeOperation = 'source-in';
    const s = g.createLinearGradient(0, 0, 0, c.height);
    s.addColorStop(0, '#fff');
    s.addColorStop(0.45, mau);
    s.addColorStop(1, mau);
    g.fillStyle = s;
    g.fillRect(0, 0, c.width, c.height);
    chimMau.set(mau, c);
  }
  return c;
}
chim('#ffe09a');

const domMau = new Map();
function dom(mau) {
  let c = domMau.get(mau);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, '#fff');
    s.addColorStop(0.18, mau);
    s.addColorStop(1, `${mau}00`); // cùng màu, không thì viền bị xám
    g.fillStyle = s;
    g.fillRect(0, 0, 64, 64);
    domMau.set(mau, c);
  }
  return c;
}

export function cham(g, mau, x, y, co, mo) {
  if (mo <= 0.01) return;
  g.globalAlpha = Math.min(1, mo);
  g.drawImage(dom(mau), x - co, y - co, co * 2, co * 2);
}

function conChim(g, mau, x, y, dai, goc, nhip, mo) {
  const c = chim(mau);
  if (!c || mo <= 0.01) return;
  const o = c.width / 3;
  const k = [0, 1, 2, 1][Math.floor(nhip) & 3]; // cánh lên, ngang, xuống, ngang
  g.save();
  g.globalAlpha = Math.min(1, mo);
  g.translate(x, y);
  g.rotate(goc);
  if (Math.cos(goc) < 0) g.scale(1, -1); // bay sang trái vẫn không lộn ngược
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, k * o, 0, o, c.height, -dai / 2, -dai / 2, dai, dai);
  g.restore();
}

const VE = {
  // Tàn lửa bay lên
  tan(g, W, H, q, t, i) {
    const L = 2.2 + r(i, 1) * 3;
    const p = (t / L + r(i, 2)) % 1;
    const x = (r(i, 3) * 1.1 - 0.05 + Math.sin(t * 1.3 + i) * 0.012 + p * 0.09 * (r(i, 4) - 0.3)) * W;
    const y = (q.nguoc ? 1.05 - p * p * 1.3 : 1.05 - p * 1.15) * H;
    cham(g, r(i, 5) > 0.35 ? '#ff8a2c' : '#ffd070', x, y, H * (0.004 + r(i, 6) * 0.009), Math.sin(p * Math.PI) * (0.55 + 0.45 * Math.sin(t * 11 + i * 3)));
  },
  tro(g, W, H, q, t, i) {
    const L = 6 + r(i, 1) * 6;
    const p = (t / L + r(i, 2)) % 1;
    const x = (r(i, 3) * 1.2 - 0.1 + Math.sin(t * 0.7 + i) * 0.02 + p * 0.1) * W;
    g.globalAlpha = 0.6 * Math.sin(p * Math.PI) * (0.4 + r(i, 6) * 0.6);
    g.fillStyle = '#c9c6c0';
    g.beginPath();
    g.ellipse(x, (p * 1.1 - 0.05) * H, H * (0.0025 + r(i, 5) * 0.005), H * 0.002 * (1 + Math.sin(t * 2 + i)), t + i, 0, TAU);
    g.fill();
  },
  nang(g, W, H, q, t, i) {
    const L = 4 + r(i, 1) * 4;
    const p = (t / L + r(i, 2)) % 1;
    cham(g, q.mau || '#ffd98a', (r(i, 3) + Math.sin(t * 0.5 + i) * 0.02) * W, (1 - p * 0.7 - r(i, 4) * 0.25) * H, H * (0.004 + r(i, 5) * 0.01), Math.sin(p * Math.PI) * 0.75);
  },
  sao(g, W, H, q, t, i) {
    const p = (t / (1.6 + r(i, 1) * 2) + r(i, 2)) % 1;
    const gio = em(kep((t - 1.3) / 1.6)); // cái phất tay cuốn sao sang phải
    cham(g, '#a9c8ff', (((r(i, 3) + gio * (0.4 + r(i, 4) * 0.7)) % 1.1) - 0.05) * W, (r(i, 5) - gio * 0.12 + 0.05) * H, H * (0.003 + r(i, 6) * 0.008), Math.sin(p * Math.PI) * 0.9);
  },
  // Bụi tan ra xa
  bui(g, W, H, q, t, i) {
    const L = 1.8 + r(i, 1) * 2;
    const p = ((t - 0.6) / L + r(i, 2)) % 1;
    if (t < 0.7) return;
    const a = r(i, 3) * TAU;
    const d = 0.3 + r(i, 4) * 0.25 + p * 0.35;
    cham(g, '#fffaf0', (0.5 + Math.cos(a) * d * 0.9) * W, (0.5 + Math.sin(a) * d) * H, H * (0.002 + r(i, 5) * 0.005), Math.sin(p * Math.PI) * 0.85 * kep((t - 0.7) * 2));
  },
  // Sừng rồng và lông tiên hóa đốm sáng, bay về giữa
  tu(g, W, H, q, t, i) {
    const p = (t / 2.2 + r(i, 1)) % 1;
    const trai = i % 2;
    const k = em(p);
    const x0 = trai ? 0.27 : 0.75;
    const cong = Math.sin(p * Math.PI * 1.5 + r(i, 2) * 2) * 0.05 * (r(i, 3) - 0.3);
    cham(g, trai ? '#ffc65a' : '#f2f6ff', (x0 + (0.5 - x0) * k) * W, (0.37 + cong - Math.sin(k * Math.PI) * 0.03) * H, H * (0.005 + r(i, 4) * 0.01), Math.sin(p * Math.PI) * 0.9);
  },
  // Mười hai vệt sáng rạch xuống
  sao_bang(g, W, H, q, t, i, n) {
    const p = (t - 0.15 - (i / n) * 3.3) / 0.75;
    if (p <= 0 || p >= 1.5) return;
    const mau = ['#c46bff', '#6fd3ff', '#ffd66b', '#ff6b5a', '#7dff9a', '#ff9ad5'][i % 6];
    const trai = i % 2 ? 1 : -1;
    const x0 = 0.5 + trai * (0.12 + r(i, 1) * 0.42);
    const k = Math.min(1, p) ** 1.5;
    const x = (x0 - trai * k * 0.16) * W;
    const y = (-0.1 + k * 0.8) * H;
    const lx = trai * 0.06 * W;
    const ly = -0.3 * H;
    const mo = p < 1 ? 1 : 1 - (p - 1) * 2;
    const s = g.createLinearGradient(x, y, x + lx, y + ly);
    s.addColorStop(0, '#fff');
    s.addColorStop(0.15, mau);
    s.addColorStop(1, `${mau}00`);
    g.globalAlpha = mo;
    g.strokeStyle = s;
    g.lineWidth = H * 0.008;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + lx, y + ly);
    g.stroke();
    cham(g, mau, x, y, H * 0.05, mo);
  },
  // Đá văng lên rồi rơi
  da(g, W, H, q, t, i) {
    const u = t - q.luc - r(i, 1) * 0.12;
    if (u < 0 || u > 2) return;
    const a = -Math.PI / 2 + (r(i, 2) - 0.5) * 2.2;
    const v = 0.5 + r(i, 3) * 0.8;
    const x = (0.5 + Math.cos(a) * v * u * 0.6) * W;
    const y = (0.78 + Math.sin(a) * v * u + 0.85 * u * u) * H;
    const c = H * (0.006 + r(i, 4) * 0.016);
    g.globalAlpha = 1 - u / 2;
    g.fillStyle = r(i, 5) > 0.5 ? '#2a221d' : '#4a3a2e';
    g.save();
    g.translate(x, y);
    g.rotate(u * 5 * (r(i, 6) - 0.5) + i);
    g.beginPath();
    g.moveTo(-c, -c * 0.4);
    g.lineTo(c * 0.2, -c);
    g.lineTo(c, c * 0.1);
    g.lineTo(c * 0.1, c * 0.8);
    g.closePath();
    g.fill();
    g.restore();
  },
  // Đàn Chim Lạc: bay thành hàng so le, mỗi con một làn nên không dính chùm
  chim(g, W, H, q, t, i, n) {
    const u = (t - (q.luc || 0) - (i / n) * (q.tre || 0)) / q.dai;
    if (u <= 0 || u >= 1) return;
    const lan = (((i * 0.618) % 1) - 0.5) * (q.tan ?? 0.2);
    const diem = (k) => [q.tu[0] + (q.toi[0] - q.tu[0]) * k + lan * 0.35, q.tu[1] + (q.toi[1] - q.tu[1]) * k ** 1.25 + lan + Math.sin(k * 5 + i) * 0.012];
    const [x, y] = diem(u);
    const [x2, y2] = diem(u + 0.02);
    const co = (q.co[0] + (q.co[1] - q.co[0]) * u) * (0.75 + r(i, 4) * 0.5) * H;
    conChim(g, q.mau, x * W, y * H, co, Math.atan2((y2 - y) * H, (x2 - x) * W), t * (5 + r(i, 5) * 2) + i, (q.mo ?? 1) * Math.min(1, u * 8, (1 - u) * 8));
  },
  // Tên bắn ra rồi hóa Chim Lạc, bay sát màn hình
  ten(g, W, H, q, t, i, n) {
    const u = (t - q.luc - (i / n) * 1.9) / 2;
    if (u <= 0 || u >= 1) return;
    const a = Math.PI - 0.32 + (((i * 0.618) % 1) - 0.5) * 1.9;
    const k = u ** 1.5;
    const xa = (0.12 + k * 1.05) * W * 0.62;
    const x = 0.47 * W + Math.cos(a) * xa;
    const y = 0.5 * H + Math.sin(a) * xa * 0.8;
    if (u < 0.3) {
      const l = H * 0.16 * (0.4 + u * 3);
      const s = g.createLinearGradient(x, y, x - Math.cos(a) * l, y - Math.sin(a) * l);
      s.addColorStop(0, '#fffbe0');
      s.addColorStop(1, '#ffe9a000');
      g.globalAlpha = 1 - kep((u - 0.22) / 0.08);
      g.strokeStyle = s;
      g.lineWidth = H * 0.006;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
      g.stroke();
    }
    if (u > 0.2) conChim(g, '#ffd873', x, y, H * (0.12 + k * (0.5 + r(i, 3) * 0.45)), a, t * 8 + i, kep((u - 0.2) / 0.1) * kep((1 - u) * 7));
  },
};
const SANG = new Set(['tan', 'nang', 'sao', 'tu', 'sao_bang']);

export function veHat(g, W, H, c, t, mo) {
  if (mo <= 0.01) return;
  g.save();
  for (const q of c.hat || []) {
    g.globalCompositeOperation = SANG.has(q.k) ? 'lighter' : 'source-over';
    const n = q.n;
    const ve = Math.ceil(n * mo); // cảnh mờ dần thì bớt hạt
    const dai = q.k === 'sao_bang' ? 12 : n;
    for (let i = 0; i < ve; i++) VE[q.k](g, W, H, q, t, i, dai);
  }
  // Chớp sáng: tắt dần, không quá ba lần một giây
  for (const [luc, manh] of c.chop || []) {
    const u = t - luc;
    if (u < 0 || u > 0.5) continue;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = manh * (1 - u / 0.5) ** 2 * mo;
    g.fillStyle = '#fff2dc';
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}

// Cảnh máy vẽ: chấm vàng đập như tim trong bóng tối
export function veCham(g, W, H, t, mo) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  const d = (u) => (u > 0 ? Math.exp(-u * 5) : 0);
  const k = d(t - 0.3) + d(t - 0.56) * 0.7;
  cham(g, '#ffb347', W / 2, H * 0.44, H * (0.05 + k * 0.05), mo * (0.35 + k * 0.65));
  cham(g, '#8a4a10', W / 2, H * 0.44, H * (0.16 + k * 0.34), mo * (0.15 + k * 0.5));
  g.restore();
}
