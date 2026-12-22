// Minimap (GDD 2.1, 9.1): chỉ vẽ phần đã khám phá, xoay cùng góc camera để
// "lên" trên minimap trùng "lên" trên màn hình. Tâm minimap là nhân vật.
import { WALL } from '../map/MazeGen.js';

export class Minimap {
  constructor(canvas, mapView, fog, { yawDeg, viewRadius = 26 }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.yaw = (yawDeg * Math.PI) / 180;
    this.viewRadius = viewRadius;
    this.base = document.createElement('canvas');
    this.baseCtx = this.base.getContext('2d');
    if (mapView) this.setMap(mapView, fog); // chưa dựng map thì main.js gọi setMap sau
    this.resize();
  }

  // Sang map khác (việc 3.1)
  setMap(mapView, fog) {
    this.map = mapView;
    this.fog = fog;
    this.base.width = mapView.W;
    this.base.height = mapView.H;
    this.image = this.baseCtx.createImageData(mapView.W, mapView.H);
    this.drawnVersion = -1;
    this.lastBaseDraw = 0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = this.canvas.clientWidth || 140;
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
  }

  redrawBase() {
    const { W, H } = this.map;
    const tiles = this.map.maze.tiles;
    const ex = this.fog.explored;
    const d = this.image.data;
    for (let i = 0; i < W * H; i++) {
      const e = ex[i] / 255;
      const o = i * 4;
      if (e <= 0) {
        d[o + 3] = 0;
        continue;
      }
      if (tiles[i] === WALL) {
        d[o] = 34;
        d[o + 1] = 20;
        d[o + 2] = 13;
      } else {
        d[o] = 150;
        d[o + 1] = 104;
        d[o + 2] = 60;
      }
      d[o + 3] = Math.round(230 * e);
    }
    this.baseCtx.putImageData(this.image, 0, 0);
    this.drawnVersion = this.fog.version;
  }

  // markers: [{x, z, color, r}]
  draw(player, markers, now) {
    if (this.fog.version !== this.drawnVersion && now - this.lastBaseDraw > 200) {
      this.redrawBase();
      this.lastBaseDraw = now;
    }
    const g = this.ctx;
    const S = this.canvas.width;
    const scale = S / 2 / this.viewRadius; // px trên mét
    const ts = this.map.ts;
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = 'rgba(11,8,6,0.75)';
    g.fillRect(0, 0, S, S);

    g.translate(S / 2, S / 2);
    g.rotate(this.yaw);
    g.scale(scale, scale);
    g.translate(-player.x, -player.z);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.base, 0, 0, this.map.W * ts, this.map.H * ts);

    for (const m of markers) {
      if (m.isUnique) continue;
      g.fillStyle = m.color;
      g.beginPath();
      g.arc(m.x, m.z, (m.r || 3) / scale, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Dấu ấn Hoàng Kim nhấp nháy của Đại Yêu Duy Nhất Toàn Vùng (luôn hiện trên la bàn Minimap, nếu ở xa thì ghim sát viền vòng tròn)
    for (const m of markers) {
      if (!m.isUnique) continue;
      const dx = m.x - player.x;
      const dz = m.z - player.z;
      const rx = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw);
      const rz = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw);
      let px = rx * scale;
      let pz = rz * scale;
      const maxR = S * 0.34;
      const distPx = Math.hypot(px, pz);
      if (distPx > maxR && distPx > 0.01) {
        px = (px / distPx) * maxR;
        pz = (pz / distPx) * maxR;
      }
      const pulse = 1 + 0.25 * Math.sin(now * 0.008);
      const rad = Math.max(5.5, S * 0.048) * pulse;
      g.save();
      g.translate(S / 2 + px, S / 2 + pz);
      g.fillStyle = 'rgba(255, 68, 28, 0.42)';
      g.beginPath();
      g.arc(0, 0, rad * 1.6, 0, Math.PI * 2);
      g.fill();
      g.rotate(Math.PI * 0.25);
      g.fillStyle = '#ffd859';
      g.strokeStyle = '#6b1206';
      g.lineWidth = Math.max(1.2, S * 0.01);
      g.fillRect(-rad * 0.72, -rad * 0.72, rad * 1.44, rad * 1.44);
      g.strokeRect(-rad * 0.72, -rad * 0.72, rad * 1.44, rad * 1.44);
      g.restore();
    }

    // Nhân vật: mũi tên ở tâm, xoay theo hướng nhìn
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate(this.yaw - player.facing);
    const a = S * 0.045;
    g.fillStyle = '#f3e6c8';
    g.strokeStyle = '#0b0806';
    g.lineWidth = Math.max(1, S * 0.008);
    g.beginPath();
    g.moveTo(0, a * 1.4);
    g.lineTo(a, -a);
    g.lineTo(0, -a * 0.4);
    g.lineTo(-a, -a);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
}

// La bàn thầy địa lý: kim chỉ hướng phòng boss theo góc nhìn màn hình.
export class Compass {
  constructor(el, yawDeg) {
    this.el = el;
    this.needle = el.querySelector('.needle');
    this.label = el.querySelector('.dist');
    this.yaw = (yawDeg * Math.PI) / 180;
  }

  update(px, pz, tx, tz) {
    const dx = tx - px;
    const dz = tz - pz;
    // Đổi hướng thế giới sang hướng màn hình (giống phép xoay của minimap)
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const sx = dx * c - dz * s;
    const sy = dx * s + dz * c;
    const ang = Math.atan2(sx, -sy);
    this.needle.style.transform = `rotate(${ang}rad)`;
    this.label.textContent = `${Math.round(Math.hypot(dx, dz))}m`;
  }
}
