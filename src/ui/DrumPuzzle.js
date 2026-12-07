// Màn câu đố trống đồng (GDD 2.7): một hình bị cắt thành 3 vòng xoay lệch, chạm vòng nào thì vòng đó
// xoay 45°. Khớp cả 3 vòng là xong. Game tạm dừng khi màn này mở.

const SIZE = 600;
const C = SIZE / 2;
const EDGES = [90, 160, 225, 285]; // mép các vòng

// Hình đầy đủ: mặt trời giữa trống, chim Lạc sải cánh và thuyền, vẽ lệch để nhìn ra được chiều đúng
function drawPicture() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(C, C, 40, C, C, 290);
  grad.addColorStop(0, '#b98a45');
  grad.addColorStop(1, '#6d4a20');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(C, C, EDGES[3], 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = g.fillStyle = '#ffe7a8';
  g.lineJoin = 'round';
  // Chim Lạc lớn bay lên góc phải, kéo qua cả 3 vòng
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(C - 190, C + 130);
  g.lineTo(C - 60, C + 105);
  g.lineTo(C + 70, C - 60);
  g.lineTo(C + 130, C - 175);
  g.lineTo(C + 215, C - 170);
  g.moveTo(C + 130, C - 175);
  g.lineTo(C + 95, C - 235);
  g.stroke();
  g.beginPath();
  g.moveTo(C + 60, C - 60);
  g.lineTo(C - 40, C - 255);
  g.lineTo(C - 60, C - 100);
  g.closePath();
  g.globalAlpha = 0.75;
  g.fill();
  g.beginPath();
  g.moveTo(C + 90, C - 60);
  g.lineTo(C + 255, C + 35);
  g.lineTo(C + 80, C + 60);
  g.closePath();
  g.fill();
  g.globalAlpha = 1;
  // Thuyền ở đáy
  g.lineWidth = 8;
  g.beginPath();
  g.arc(C, C + 80, 160, Math.PI * 0.2, Math.PI * 0.8);
  g.stroke();
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(C + i * 36, C + 225 - Math.abs(i) * 8);
    g.lineTo(C + i * 36, C + 150);
    g.stroke();
  }
  return c;
}

export class DrumPuzzle {
  constructor(el, sound) {
    this.el = el;
    this.sound = sound;
    this.canvas = el.querySelector('canvas');
    this.canvas.width = this.canvas.height = SIZE;
    this.g = this.canvas.getContext('2d');
    this.secrets = null;
    this.angles = [0, 0, 0];
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    this.canvas.addEventListener('pointerdown', (e) => this.tap(e));
    el.querySelector('button').addEventListener('pointerdown', () => this.close());
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(secrets) {
    this.picture ||= drawPicture();
    this.secrets = secrets;
    this.angles = secrets.rings.map((r) => (r * Math.PI) / 4);
    this.doneT = 0;
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
    if (this.secrets.solved) this.secrets.game.ui.toast('Trống đồng đã khớp! Kho báu hiện trên bản đồ nhỏ');
  }

  tap(e) {
    if (this.doneT) return;
    const b = this.canvas.getBoundingClientRect();
    const r = (Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width) * SIZE;
    const i = EDGES.findIndex((edge) => r < edge) - 1;
    if (i < 0) return;
    const done = this.secrets.turn(i);
    this.sound.play(done ? 'khop_trong' : 'xoay_trong');
    if (done) this.doneT = 1.2;
  }

  update(dt) {
    if (!this.isOpen) return;
    const k = 1 - Math.exp(-14 * dt);
    this.secrets.rings.forEach((r, i) => {
      let d = (r * Math.PI) / 4 - this.angles[i];
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.angles[i] += d * k;
    });
    this.draw();
    if (this.doneT && (this.doneT -= dt) <= 0) this.close();
  }

  draw() {
    const g = this.g;
    g.clearRect(0, 0, SIZE, SIZE);
    for (let i = -1; i < 3; i++) {
      const inner = i < 0 ? 0 : EDGES[i];
      const outer = EDGES[i + 1];
      g.save();
      g.beginPath();
      g.arc(C, C, outer, 0, Math.PI * 2);
      if (inner) g.arc(C, C, inner, 0, Math.PI * 2, true);
      g.clip();
      g.translate(C, C);
      g.rotate(i < 0 ? 0 : this.angles[i]);
      g.drawImage(this.picture, -C, -C);
      g.restore();
      g.strokeStyle = this.doneT ? '#fff3c0' : '#2a1a0a';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(C, C, outer, 0, Math.PI * 2);
      g.stroke();
    }
  }
}
