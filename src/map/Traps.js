import * as THREE from 'three';

// Bẫy cột (GDD 2.4). Mỗi cụm gồm vài cột chắn ngang hành lang, trồi lên LẦN LƯỢT nên luôn có khe để qua.
// Nhịp tụ lực của hiệu ứng (vòng hoa văn sáng dần trên đất) chính là cảnh báo.
// Chỉ cụm ở gần nhân vật mới chạy, nhờ vậy số cột hiện cùng lúc luôn ít (đỡ vẽ chồng trên điện thoại).

function ringTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = '#e8d8a0';
  for (const r of [60, 46, 20]) {
    g.lineWidth = r === 60 ? 4 : 2;
    g.beginPath();
    g.arc(64, 64, r, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.arc(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53, 2.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
    g.lineTo(64 + Math.cos(a + 0.15) * 42, 64 + Math.sin(a + 0.15) * 42);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Traps {
  // spots: [{ x, z, axis: 'x' | 'z' }] trục xếp các cột
  constructor(game, cfg, spots) {
    this.game = game;
    this.cfg = cfg;
    const geo = new THREE.CircleGeometry(cfg.radius, 24);
    const mat = new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, opacity: 0.4, depthWrite: false });
    this.geo = geo;
    this.mat = mat;
    this.groups = spots.map((s) => {
      const columns = [];
      for (let i = 0; i < cfg.columns; i++) {
        const off = (i - (cfg.columns - 1) / 2) * cfg.spacing;
        const px = s.x + (s.axis === 'x' ? off : 0);
        const pz = s.z + (s.axis === 'z' ? off : 0);
        const py = game.map?.heightAt ? game.map.heightAt(px, pz) : 0;
        const pos = new THREE.Vector3(px, py, pz);
        const mark = new THREE.Mesh(geo, mat);
        mark.rotation.x = -Math.PI / 2;
        mark.position.set(pos.x, py + 0.028, pos.z);
        game.map.group.add(mark);
        columns.push({ pos, t: -i * cfg.stagger, state: 'wait', hit: false });
      }
      return { x: s.x, z: s.z, columns };
    });
  }

  reset() {
    for (const g of this.groups)
      g.columns.forEach((c, i) => {
        c.t = -i * this.cfg.stagger;
        c.state = 'wait';
      });
  }

  update(dt) {
    const g = this.game;
    const c = this.cfg;
    const p = g.player;
    for (const grp of this.groups) {
      const near = Math.hypot(grp.x - p.pos.x, grp.z - p.pos.z) < c.activeRange && g.fog.isExploredAt(grp.x, grp.z);
      for (const col of grp.columns) {
        if (!near && col.state === 'wait') continue; // ra xa thì chạy nốt nhịp đang dở rồi nghỉ
        col.t += dt;
        if (col.state === 'wait' && col.t >= 0) {
          col.state = 'warn';
          col.t = 0;
          col.hit = false;
          g.vfx.play(c.vfxId, { element: g.mapElement, origin: col.pos, radius: c.radius, essential: true });
        } else if (col.state === 'warn' && col.t >= c.warningTime) col.state = 'up';
        if (col.state === 'up') {
          if (!col.hit && !p.dead && Math.hypot(col.pos.x - p.pos.x, col.pos.z - p.pos.z) < c.radius + p.radius * 0.4) {
            col.hit = true;
            g.hurtPlayer(c.damage, g.feel.hurtShake);
          }
          if (col.t >= c.warningTime + c.upTime) {
            col.state = 'wait';
            col.t = -c.rest;
          }
        }
      }
    }
  }

  // Kiểm tra nhân vật lướt/dịch chuyển cắt ngang cột bẫy đang trồi (GDD 5.2, 7.1: Bùa/Dao găm không đi xuyên bẫy mà vô sự)
  checkPoint(x, z) {
    const g = this.game;
    const c = this.cfg;
    const p = g.player;
    if (p.dead) return;
    for (const grp of this.groups) {
      for (const col of grp.columns) {
        if (col.state !== 'up' || col.hit) continue;
        if (Math.hypot(col.pos.x - x, col.pos.z - z) < c.radius + p.radius * 0.4) {
          col.hit = true;
          g.hurtPlayer(c.damage, g.feel.hurtShake);
        }
      }
    }
  }

  dispose() {
    this.mat?.map?.dispose();
    this.mat?.dispose();
    this.geo?.dispose();
    this.mat = null;
    this.geo = null;
  }
}
