// Tìm đường cho quái trong mê cung: đếm số ô từ một chỗ tới mọi ô sàn quanh nó, quái cứ đi về ô có số nhỏ hơn.

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const REFRESH = 0.25; // giây giữa 2 lần tính lại đường tới người chơi

export class Nav {
  constructor(map) {
    this.map = map;
    this.t = 0;
    this.toPlayer = null;
  }

  update(dt, p) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = REFRESH;
    this.toPlayer = this.field(p.x, p.z, this.toPlayer);
  }

  // Bảng số bước tới (x, z); -1 là không tới được
  field(x, z, out) {
    const { map } = this;
    const { W, H } = map;
    const d = (out || new Int16Array(W * H)).fill(-1);
    const [sx, sz] = map.tileAt(x, z);
    if (map.isWallTile(sx, sz)) return d;
    const queue = [sz * W + sx];
    d[queue[0]] = 0;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q];
      const tx = i % W;
      const tz = (i - tx) / W;
      for (const [dx, dz] of DIRS) {
        const j = i + dz * W + dx;
        if (map.isWallTile(tx + dx, tz + dz) || d[j] !== -1) continue;
        d[j] = d[i] + 1;
        queue.push(j);
      }
    }
    return d;
  }

  // Tâm ô kế tiếp trên đường đi; null nếu không có đường hoặc đã tới nơi
  next(field, pos, out) {
    const { map } = this;
    const [tx, tz] = map.tileAt(pos.x, pos.z);
    let best = field?.[tz * map.W + tx];
    if (!(best > 0)) return null;
    let found = null;
    for (const [dx, dz] of DIRS) {
      if (map.isWallTile(tx + dx, tz + dz)) continue;
      const n = field[(tz + dz) * map.W + tx + dx];
      if (n < 0 || n >= best) continue;
      best = n;
      found = out;
      out.set((tx + dx + 0.5) * map.ts, 0, (tz + dz + 0.5) * map.ts);
    }
    return found;
  }
}
