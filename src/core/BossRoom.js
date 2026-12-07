import * as THREE from 'three';
import { NearVfx } from '../vfx/NearVfx.js';

// Phòng boss: đặt boss, và sau khi hạ boss thì mở cổng sang map sau (GDD 1: hạ boss → cổng hiện ra).
// down (đã hạ boss) được giữ khi chết và khi lưu game.

const PORTAL_DELAY = 2.6; // chờ hiệu ứng boss nổ xong
const PORTAL_RADIUS = 1.5;

export class BossRoom {
  constructor(game) {
    this.game = game;
    const { maze, map } = game;
    const [tx0, tz0, tx1, tz1] = maze.bossRoom.tileRect;
    const ts = map.ts;
    this.rect = { x0: tx0 * ts, z0: tz0 * ts, x1: (tx1 + 1) * ts, z1: (tz1 + 1) * ts };
    const [x, z] = maze.bossRoom.center;
    this.center = new THREE.Vector3(x, 0, z);
    map.addDrumMark([x, z], Math.min(this.rect.x1 - this.rect.x0, this.rect.z1 - this.rect.z0) * 0.38, '#c98a3a');
    const d = maze.bossGate?.dir || [0, 1];
    this.faceDir = new THREE.Vector3(d[0], 0, d[1]);
    this.down = false;
    this.boss = null;
    this.portalT = 0;
    this.portal = new NearVfx(game, 'cong_qua_map', { element: game.mapElement, origin: this.center, radius: PORTAL_RADIUS });
    this.armed = false;
    this.left = false;
  }

  get portalOpen() {
    return this.down && this.portalT >= PORTAL_DELAY;
  }

  onBossDown(boss) {
    const g = this.game;
    this.down = true;
    this.portalT = 0;
    this.armed = false;
    g.quest.dropPotions(boss.def, boss.pos);
    g.ui.toast(`Đã hạ ${boss.def.name}!`);
    g.save();
  }

  // Bắt đầu lại lượt chơi (chết, mở lại game)
  restart() {
    this.boss = null;
    this.left = false;
    this.armed = false;
    if (this.down) this.portalT = PORTAL_DELAY;
  }

  update(dt) {
    if (!this.down || this.left) return;
    const g = this.game;
    const was = this.portalOpen;
    this.portalT += dt;
    if (!this.portalOpen) return;
    if (!was) g.ui.toast('Cổng sang map sau đã mở, bước vào vòng sáng');
    this.portal.update(true);
    const p = g.player;
    const d = Math.hypot(p.pos.x - this.center.x, p.pos.z - this.center.z);
    // Đang đứng sẵn ở tâm phòng thì phải bước ra rồi vào lại, tránh bị đưa đi ngay
    if (d > PORTAL_RADIUS + 0.3) this.armed = true;
    else if (this.armed && !p.dead && d < PORTAL_RADIUS * 0.7) {
      this.left = true;
      this.portal.release();
      g.finishMap();
    }
  }
}
