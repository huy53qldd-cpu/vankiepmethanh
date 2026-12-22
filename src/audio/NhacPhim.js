// Âm thanh phim mở đầu, tạo bằng WebAudio như Sound.js, không cần file.
// Mỗi tiếng là một hàm cùng tên với chữ trong phim_mo_dau.json: [giây, "ten", tham số].
const NHAC = new Set(['nen', 'hop_xuong', 'dan', 'sao', 'chieng', 'dan_bau']);
const rnd = (a, b) => a + Math.random() * (b - a);

export class NhacPhim {
  constructor(sound) {
    this.s = sound;
    const c = (this.c = sound.ctx);
    this.chinh = c.createGain();
    this.chinh.connect(sound.comp);
    // Tiếng vang của khoảng trời rộng
    const vang = c.createConvolver();
    const len = Math.floor(c.sampleRate * 2.6);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = buf.getChannelData(k);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    vang.buffer = buf;
    const muc = c.createGain();
    muc.gain.value = 0.32;
    vang.connect(muc).connect(this.chinh);
    const kenh = (bat, to) => {
      const g = c.createGain();
      g.gain.value = bat ? to : 0;
      g.connect(this.chinh);
      g.connect(vang);
      return g;
    };
    this.nhac = kenh(sound.music, 0.75);
    this.tieng = kenh(sound.sfx, 0.8);
  }

  phat(ten, t, o = {}) {
    this.out = NHAC.has(ten) ? this.nhac : this.tieng;
    this[ten]?.(t, o);
  }

  tat(giay = 0.5) {
    const g = this.chinh.gain;
    g.cancelScheduledValues(this.c.currentTime);
    g.setTargetAtTime(0, this.c.currentTime, giay / 4);
    setTimeout(() => this.chinh.disconnect(), giay * 1000 + 400);
  }

  // Tắt sạch mọi tiếng trong d giây
  im(t, { d = 0.5 }) {
    const g = this.chinh.gain;
    g.setValueAtTime(1, t);
    g.linearRampToValueAtTime(0, t + 0.03);
    g.setValueAtTime(0, t + d);
    g.linearRampToValueAtTime(1, t + d + 0.1);
  }

  // Vào từ từ, giữ, ra từ từ
  bao(t, d, g, vao = 0.3, ra = 0.5, pan = 0) {
    const e = this.c.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + Math.min(vao, d * 0.5));
    e.gain.setValueAtTime(g, t + Math.max(d - ra, d * 0.5));
    e.gain.linearRampToValueAtTime(0, t + d);
    this.dat(e, pan);
    return e;
  }

  dat(e, pan) {
    if (pan && this.c.createStereoPanner) {
      const p = this.c.createStereoPanner();
      p.pan.value = pan;
      e.connect(p).connect(this.out);
    } else e.connect(this.out);
  }

  rao(t, d, loai, f0, f1, q, e) {
    const s = this.c.createBufferSource();
    s.buffer = this.s.noiseBuf;
    s.loop = true;
    const f = this.c.createBiquadFilter();
    f.type = loai;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    s.connect(f).connect(e);
    s.start(t, Math.random() * 0.8);
    s.stop(t + d + 0.05);
    return f;
  }

  am(t, d, dang, f, e, le = 0) {
    const o = this.c.createOscillator();
    o.type = dang;
    o.frequency.value = f;
    o.detune.value = le;
    o.connect(e);
    o.start(t);
    o.stop(t + d + 0.05);
    return o;
  }

  // Loa điện thoại không phát được tiếng quá trầm: thêm một lớp cao hơn để vẫn nghe ra nhịp
  tim(t, { g = 0.8, cao = 1 }) {
    this.s.tone('triangle', 176 * cao, 88 * cao, t, 0.16, g * 0.4, this.out);
    this.s.tone('triangle', 150 * cao, 78 * cao, t + 0.26, 0.2, g * 0.28, this.out);
    this.s.tone('sine', 62 * cao, 36 * cao, t, 0.28, g, this.out);
    this.s.tone('sine', 54 * cao, 32 * cao, t + 0.26, 0.34, g * 0.7, this.out);
  }

  trong(t, { g = 0.8 }) {
    this.s.tone('sine', 118, 40, t, 0.9, g, this.out);
    this.s.tone('triangle', 190, 70, t, 0.22, g * 0.35, this.out);
    this.s.noise({ type: 'lowpass', f: [900, 120], d: 0.16, g: g * 0.5 }, t, 1, this.out);
  }

  // Loạt trống trận
  tran(t, { d = 4, nhip = 0.25, g = 0.6 }) {
    const mau = 'D..dD.d.D.ddD.dd';
    for (let i = 0; i * nhip < d; i++) {
      const k = mau[i % mau.length];
      if (k === 'D') this.trong(t + i * nhip, { g });
      if (k === 'd') this.s.tone('sine', 230, 105, t + i * nhip, 0.14, g * 0.45, this.out);
    }
  }

  chieng(t, { f = 98, d = 4, g = 0.4 }) {
    this.s.gong({ f, d, g }, t, 1, this.out);
  }

  bua(t, { f = 620, g = 0.32 }) {
    this.s.gong({ f, d: 1.3, g }, t, 1, this.out);
    this.s.noise({ type: 'highpass', f: [5200, 3000], d: 0.05, g: g * 0.6 }, t, 1, this.out);
    this.s.tone('sine', 150, 60, t, 0.16, g, this.out);
  }

  // Đinh sắt lạnh
  dinh(t, { g = 0.6, cao = 1 }) {
    [1, 1.41, 2.33, 3.12].forEach((m, i) => this.s.tone('triangle', 176 * m * cao, 171 * m * cao, t, 1.5 / (1 + i * 0.6), (g * 0.5) / (1 + i), this.out));
    this.s.noise({ type: 'bandpass', f: [2600, 700], d: 0.09, g }, t, 1, this.out);
    this.s.tone('sine', 95, 34, t, 0.5, g, this.out);
  }

  chuong(t, { f = 1400, g = 0.16, d = 1.8 }) {
    [1, 2.76, 5.4].forEach((m, i) => this.s.tone('sine', f * m, f * m, t, d / (1 + i), g / (1 + i * 1.6), this.out));
  }

  gio(t, { d = 4, g = 0.2, f = [300, 700], pan = 0 }) {
    const e = this.bao(t, d, g, d * 0.35, d * 0.4, pan);
    this.rao(t, d, 'bandpass', f[0], f[1], 0.8, e);
  }

  nen(t, { f = 73.4, d = 5, g = 0.16, sang = 260 }) {
    const e = this.bao(t, d, g, 1.1, 1.3);
    const loc = this.c.createBiquadFilter();
    loc.type = 'lowpass';
    loc.frequency.value = sang;
    loc.connect(e);
    for (const [m, le] of [[1, -6], [1, 7], [2, 3], [1.5, -4]]) this.am(t, d, 'sawtooth', f * m, loc, le);
  }

  // Hợp xướng "a": răng cưa qua ba cộng hưởng của giọng người
  hop_xuong(t, { f = [146.8, 220, 293.7], d = 5, g = 0.2, vao = 1.2 }) {
    const e = this.bao(t, d, g, vao, Math.min(1.8, d * 0.4));
    const vao_ = this.c.createGain();
    vao_.gain.value = 0.5 / Math.sqrt(f.length);
    for (const [ff, q, k] of [[640, 5, 1], [1090, 7, 0.55], [2650, 9, 0.16]]) {
      const b = this.c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = ff;
      b.Q.value = q;
      const m = this.c.createGain();
      m.gain.value = k * 2.2;
      vao_.connect(b).connect(m).connect(e);
    }
    const rung = this.c.createOscillator();
    rung.frequency.value = 4.8;
    const sau = this.c.createGain();
    sau.gain.value = 9;
    rung.connect(sau);
    rung.start(t);
    rung.stop(t + d + 0.05);
    for (const x of f) for (const le of [-11, 2, 12]) sau.connect(this.am(t, d, 'sawtooth', x, vao_, le).detune);
  }

  // Một giọng gọi, hai bên tai
  goi(t, { f = 220, d = 1.6, g = 0.16, pan = 0 }) {
    const e = this.bao(t, d, g, 0.3, 0.9, pan);
    const b = this.c.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = 780;
    b.Q.value = 3.5;
    b.connect(e);
    const a = this.am(t, d, 'sawtooth', f, b, -5);
    const h = this.am(t, d, 'sawtooth', f, b, 6);
    for (const o of [a, h]) o.frequency.exponentialRampToValueAtTime(f * 0.94, t + d);
  }

  thi_tham(t, { d = 5, g = 0.16 }) {
    for (let x = 0; x < d; x += rnd(0.09, 0.22)) {
      const dd = rnd(0.08, 0.2);
      const e = this.bao(t + x, dd, g * rnd(0.3, 1) * Math.sin((Math.PI * (x + 0.2)) / (d + 0.4)), 0.03, 0.06, rnd(-0.9, 0.9));
      this.rao(t + x, dd, 'bandpass', rnd(1500, 3600), rnd(1500, 3600), 3.5, e);
    }
  }

  lua(t, { d = 4, g = 0.26 }) {
    this.rao(t, d, 'lowpass', 320, 520, 0.6, this.bao(t, d, g, 0.25, 0.8));
    for (let x = 0; x < d; x += rnd(0.06, 0.2)) this.s.noise({ type: 'highpass', f: [rnd(1800, 5000), 1500], d: 0.03, g: g * rnd(0.2, 0.7) }, t + x, 1, this.out);
  }

  phut(t, { g = 0.45, d = 1.1 }) {
    this.rao(t, d, 'bandpass', 220, 1500, 0.7, this.bao(t, d, g, 0.12, d * 0.7));
  }

  set(t, { g = 0.7 }) {
    this.s.noise({ type: 'highpass', f: [3500, 900], d: 0.14, g: g * 0.55 }, t, 1, this.out);
    this.s.noise({ type: 'lowpass', f: [900, 60], d: 2.4, g }, t + 0.03, 1, this.out);
    this.s.tone('sine', 72, 28, t + 0.05, 1.6, g * 0.7, this.out);
  }

  dat_nut(t, { g = 0.8 }) {
    this.trong(t, { g });
    this.s.noise({ type: 'lowpass', f: [420, 50], d: 2.2, g }, t, 1, this.out);
    for (let i = 0; i < 9; i++) this.s.noise({ type: 'bandpass', f: [rnd(300, 1100), 160], d: 0.12, g: g * 0.5 }, t + 0.1 + i * rnd(0.09, 0.15), 1, this.out);
  }

  kiem(t, { g = 0.22, d = 1.6 }) {
    [2100, 3170, 4480].forEach((f, i) => this.s.tone('sine', f * 0.86, f, t, d / (1 + i * 0.4), g / (1 + i), this.out));
    this.s.noise({ type: 'bandpass', f: [2600, 7200], d: 0.35, g: g * 1.3 }, t, 1, this.out);
  }

  day(t, { g = 0.5 }) {
    this.s.tone('sawtooth', 210, 92, t, 0.5, g * 0.35, this.out);
    this.s.tone('sine', 128, 84, t, 0.7, g, this.out);
    this.s.noise({ type: 'bandpass', f: [900, 3600], d: 0.4, g: g * 0.8 }, t + 0.02, 1, this.out);
  }

  chim_rit(t, { g = 0.1, cao = 1 }) {
    const d = 1.1;
    const e = this.bao(t, d, g, 0.05, 0.8);
    const o = this.am(t, d, 'sawtooth', 1500 * cao, e);
    o.frequency.linearRampToValueAtTime(2350 * cao, t + 0.12);
    o.frequency.exponentialRampToValueAtTime(1150 * cao, t + d);
  }

  loat_ten(t, { n = 14, d = 1.4, g = 0.3 }) {
    for (let i = 0; i < n; i++) this.s.noise({ type: 'bandpass', f: [rnd(1400, 2600), rnd(3600, 6000)], d: 0.16, g: g * rnd(0.5, 1) }, t + (i / n) * d, 1, this.out);
  }

  dap_canh(t, { d = 2.4, g = 0.26, nhip = 0.075 }) {
    for (let x = 0; x < d; x += nhip * rnd(0.7, 1.3)) this.s.noise({ type: 'bandpass', f: [rnd(480, 900), 260], d: 0.07, g: g * Math.sin((Math.PI * x) / d) }, t + x, 1, this.out);
  }

  u(t, { d = 4, g = 0.22, f = 58 }) {
    const e = this.bao(t, d, g, 0.8, 1);
    this.am(t, d, 'sine', f, e);
    this.am(t, d, 'sine', f * 1.027, e);
    const cao = this.bao(t, d, g * 0.22, 1.2, 1);
    this.am(t, d, 'triangle', f * 4, cao);
    this.am(t, d, 'triangle', f * 4.04, cao);
    this.am(t, d, 'sine', f * 13, this.bao(t, d, g * 0.05, 1.4, 1));
  }

  // Tiếng đàn Nhật Di: trong, ấm, ngân dài
  dan(t, { f = 587.3, d = 3.2, g = 0.3 }) {
    [[1, 1, 1], [2, 0.42, 0.7], [3, 0.2, 0.45], [4, 0.1, 0.3], [5.02, 0.05, 0.2]].forEach(([m, k, l]) => this.s.tone(m === 1 ? 'triangle' : 'sine', f * m * 1.003, f * m, t, d * l, g * k, this.out));
    this.s.noise({ type: 'bandpass', f: [f * 4, f * 2], d: 0.03, g: g * 0.3 }, t, 1, this.out);
  }

  // Giai điệu: [[bậc giây, nốt], ...]
  giai_dieu(t, { cay = 'dan', not = [], g = 0.26, d = 2.6 }) {
    for (const [x, f] of not) this.phat(cay, t + x, { f, g, d });
  }

  dan_bau(t, { f = 146.8, d = 3, g = 0.3 }) {
    this.s.string(f, t, d, g, this.out);
  }

  sao(t, { f = 440, d = 1.4, g = 0.09 }) {
    this.s.flute(f / 2, t, d, g, this.out);
  }

  tho(t, { g = 0.4 }) {
    this.rao(t, 1.3, 'bandpass', 420, 1300, 1.1, this.bao(t, 1.3, g, 0.9, 0.3));
    this.rao(t + 1.5, 1.8, 'bandpass', 900, 240, 1.1, this.bao(t + 1.5, 1.8, g * 0.9, 0.25, 1.4));
  }

  dang(t, { d = 1.6, g = 0.3 }) {
    this.rao(t, d, 'bandpass', 180, 2600, 1.2, this.bao(t, d, g, d * 0.9, 0.08));
  }
}
