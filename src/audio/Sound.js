import SOUNDS from '../data/sounds.json';

// Âm thanh tạo bằng WebAudio, không cần file (GDD 11.4).
// Tiếng hiệu ứng: VfxManager báo (vfxId, nhịp), tra trong sounds.json.
// Nhạc nền: giai điệu ngũ cung tự chơi, đàn bầu và sáo trúc khi thám hiểm, trống và chiêng khi đánh boss.
// iPhone chỉ cho phát tiếng sau khi người chơi chạm màn hình, nên gọi unlock() ở lần chạm đầu.

const HEAR = 18; // mét, xa hơn thì không nghe
const D4 = 293.66;
const SCALE = [0, 3, 5, 7, 10]; // ngũ cung (Rê Fa Sol La Đô)
const note = (deg) => D4 * 2 ** ((SCALE[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5)) / 12);

// [bậc, số phách]; null = nghỉ
const MAP_TUNE = {
  beat: 0.62,
  phrases: [
    { by: 'string', notes: [[0, 1], [2, 1], [3, 2], [2, 1], [1, 1], [0, 3], [null, 3]] },
    { by: 'flute', notes: [[3, 1.5], [4, 0.5], [5, 2], [4, 1], [3, 1], [2, 3], [null, 3]] },
    { by: 'string', notes: [[5, 1], [4, 1], [3, 1], [2, 1], [3, 3], [null, 1], [0, 3], [null, 4]] },
    { by: 'flute', notes: [[2, 1], [3, 1], [1, 2], [0, 1], [-1, 1], [0, 4], [null, 4]] },
  ],
};
const BOSS_TUNE = {
  beat: 0.25,
  // D = trống lớn, d = trống nhỏ, G = chiêng
  drums: 'G..dD.d.D..dD.dd',
  phrases: [
    { by: 'string', notes: [[0, 2], [0, 1], [1, 1], [2, 4], [1, 2], [0, 2], [-1, 4]] },
    { by: 'string', notes: [[3, 2], [2, 1], [3, 1], [4, 4], [3, 2], [2, 2], [0, 4]] },
    { by: 'string', notes: [[null, 16]] },
  ],
};

export class Sound {
  constructor({ music = true, sfx = true } = {}) {
    this.music = music;
    this.sfx = sfx;
    this.ctx = null;
    this.mode = 'map';
    this.last = {};
    this.listener = null; // vị trí nhân vật
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      const comp = (this.comp = c.createDynamicsCompressor());
      comp.connect(c.destination);
      this.sfxBus = c.createGain();
      this.sfxBus.gain.value = this.sfx ? 0.8 : 0;
      this.sfxBus.connect(comp);
      this.musicBus = c.createGain();
      this.musicBus.gain.value = this.music ? 0.45 : 0;
      this.musicBus.connect(comp);
      // Vang nhẹ cho nhạc
      const delay = c.createDelay(1);
      delay.delayTime.value = 0.33;
      const fb = c.createGain();
      fb.gain.value = 0.3;
      this.musicBus.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      fb.connect(comp);
      const len = c.sampleRate;
      this.noiseBuf = c.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.restartTune();
      setInterval(() => this.schedule(), 150);
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
  }

  suspend() {
    if (this.ctx) this.ctx.suspend().catch(() => {});
  }

  setMusic(on) {
    this.music = on;
    if (this.ctx) {
      this.musicBus.gain.setTargetAtTime(on ? 0.45 : 0, this.ctx.currentTime, 0.1);
      if (on) this.restartTune();
    }
  }

  setSfx(on) {
    this.sfx = on;
    if (this.ctx) this.sfxBus.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.03);
  }

  // Phát một tiếng trong sounds.json. at: vị trí {x, z}, bỏ trống thì nghe rõ nhất
  play(id, phase = 'burst', at = null) {
    const key = `${id}:${phase}`;
    const layers = SOUNDS[key];
    if (!layers || !this.sfx || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this.last[key] ?? -1) < 0.05) return; // nhiều con trúng cùng lúc chỉ kêu 1 tiếng
    let vol = 1;
    if (at && this.listener) vol = 1 - Math.hypot(at.x - this.listener.x, at.z - this.listener.z) / HEAR;
    if (vol <= 0.02) return;
    this.last[key] = now;
    for (const l of layers) this.layer(l, now + (l.at || 0), vol, this.sfxBus);
  }

  layer(l, t, vol, out) {
    if (l.k === 'noise') this.noise(l, t, vol, out);
    else if (l.k === 'gong') this.gong(l, t, vol, out);
    else if (l.k === 'string') this.string(l.f, t, l.d, l.g * vol, out);
    else this.tone(l.k === 'drum' ? 'sine' : l.w, l.f[0], l.f[1], t, l.d, l.g * vol, out);
  }

  env(t, d, g, out, attack = 0.004) {
    const e = this.ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + attack);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    e.connect(out);
    return e;
  }

  tone(type, f0, f1, t, d, g, out) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + d);
    o.connect(this.env(t, d, g, out));
    o.start(t);
    o.stop(t + d + 0.02);
  }

  noise(l, t, vol, out) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = l.type;
    f.frequency.setValueAtTime(l.f[0], t);
    f.frequency.exponentialRampToValueAtTime(l.f[1], t + l.d);
    s.connect(f);
    f.connect(this.env(t, l.d, l.g * vol, out));
    s.start(t, Math.random() * 0.5);
    s.stop(t + l.d + 0.02);
  }

  // Cồng chiêng: các bồi âm không điều hòa, âm cao tắt nhanh hơn
  gong(l, t, vol, out) {
    [1, 1.48, 2.03, 2.74, 3.76].forEach((m, i) => this.tone('sine', l.f * m * 1.01, l.f * m, t, l.d / (1 + i * 0.5), (l.g * vol) / (1.6 + i), out));
  }

  // Đàn bầu: gảy rồi luyến lên nốt, ngân rung
  string(f, t, d, g, out) {
    const c = this.ctx;
    const e = this.env(t, d, g, out, 0.01);
    const vib = c.createOscillator();
    vib.frequency.value = 5.5;
    const depth = c.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.5, d * 0.5));
    vib.connect(depth);
    for (const [m, k] of [[1, 1], [2, 0.35], [3, 0.12]]) {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(f * m * 0.92, t);
      o.frequency.exponentialRampToValueAtTime(f * m, t + 0.12);
      depth.connect(o.frequency);
      const a = c.createGain();
      a.gain.value = k;
      o.connect(a);
      a.connect(e);
      o.start(t);
      o.stop(t + d + 0.02);
    }
    vib.start(t);
    vib.stop(t + d + 0.02);
  }

  // Sáo trúc: hơi vào từ từ, có tiếng gió
  flute(f, t, d, g, out) {
    const c = this.ctx;
    const e = c.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + 0.12);
    e.gain.setValueAtTime(g, t + Math.max(0.13, d - 0.2));
    e.gain.linearRampToValueAtTime(0.0001, t + d + 0.05);
    e.connect(out);
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f * 2;
    o.connect(e);
    o.start(t);
    o.stop(t + d + 0.06);
    this.noise({ type: 'bandpass', f: [f * 2, f * 2], d, g: g * 0.25 }, t, 1, out);
  }

  // Nhạc nền: 'map' | 'boss'
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (this.ctx) this.restartTune();
  }

  restartTune() {
    this.nextT = this.ctx.currentTime + (this.mode === 'boss' ? 1.8 : 0.6);
    this.drumT = this.nextT;
    this.phrase = 0;
    this.step = 0;
    this.drumStep = 0;
  }

  schedule() {
    const c = this.ctx;
    if (!this.music || c.state !== 'running' || this.mode === 'phim') return; // phim mở đầu có nhạc riêng (NhacPhim.js)
    const tune = this.mode === 'boss' ? BOSS_TUNE : MAP_TUNE;
    const until = c.currentTime + 0.4;
    if (this.nextT < c.currentTime - 1) this.restartTune();
    while (this.nextT < until) {
      const ph = tune.phrases[this.phrase % tune.phrases.length];
      const [deg, beats] = ph.notes[this.step];
      const d = beats * tune.beat;
      if (deg !== null) {
        if (ph.by === 'flute') this.flute(note(deg), this.nextT, d, 0.1, this.musicBus);
        else this.string(note(this.mode === 'boss' ? deg - 5 : deg), this.nextT, Math.max(d * 1.4, 0.6), 0.26, this.musicBus);
      }
      this.nextT += d;
      if (++this.step >= ph.notes.length) {
        this.step = 0;
        this.phrase++;
      }
    }
    while (tune.drums && this.drumT < until) {
      const k = tune.drums[this.drumStep % tune.drums.length];
      if (k === 'G') this.gong({ f: 98, d: 2.5, g: 0.22 }, this.drumT, 1, this.musicBus);
      if (k === 'D' || k === 'G') this.tone('sine', 120, 45, this.drumT, 0.3, 0.7, this.musicBus);
      if (k === 'd') this.tone('sine', 220, 110, this.drumT, 0.12, 0.3, this.musicBus);
      this.drumT += tune.beat;
      this.drumStep++;
    }
  }
}
