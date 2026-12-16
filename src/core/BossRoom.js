import * as THREE from 'three';
import { NearVfx } from '../vfx/NearVfx.js';
import { makeStake } from '../render/stake.js';

// Phòng boss: đặt Cây Cọc Trấn Yểm ở tâm trận trống đồng, Boss đứng án ngữ phía trước cọc;
// sau khi hạ boss, trong 2.6 giây cọc đứt xích trồi lên nổ vỡ, thắp sáng dải vân rồng rồi mở cổng sang map sau.
// down (đã hạ boss / nhổ cọc) được giữ khi chết và khi lưu game.

const PORTAL_DELAY = 2.6; // khớp 3 nhịp nhổ và phá cọc trấn yểm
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
    const span = Math.min(this.rect.x1 - this.rect.x0, this.rect.z1 - this.rect.z0);
    map.addDrumMark([x, z], span * 0.38, '#c98a3a');
    const d = maze.bossGate?.dir || [0, 1];
    this.faceDir = new THREE.Vector3(d[0], 0, d[1]);
    // Boss đứng án ngữ trước cọc 2.5 m hướng ra cửa phòng Boss như hộ pháp canh cọc
    this.guardPos = this.center.clone().addScaledVector(this.faceDir, 2.5);

    this.stake = makeStake({
      mapIndex: game.mapDef.index,
      element: game.mapElement,
      faceDir: this.faceDir,
      roomSpan: span,
    });
    this.stake.root.position.copy(this.center);
    game.scene.add(this.stake.root);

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

  get stakeSolid() {
    return this.stake.hasStake && (!this.down || this.portalT < 1.8);
  }

  resolveEntity(pos, radius) {
    if (!this.stakeSolid) return;
    const dx = pos.x - this.center.x;
    const dz = pos.z - this.center.z;
    const d = Math.hypot(dx, dz);
    const min = this.stake.radius + radius;
    if (d < min && d > 1e-4) {
      pos.x += (dx / d) * (min - d);
      pos.z += (dz / d) * (min - d);
    } else if (d <= 1e-4) {
      pos.x += this.faceDir.x * min;
      pos.z += this.faceDir.z * min;
    }
  }

  onBossDown(boss) {
    const g = this.game;
    this.down = true;
    this.portalT = 0;
    this.armed = false;
    g.quest.dropLoot('boss', boss.pos);
    g.ui.toast(`Đã hạ ${boss.def.name} — Đai Đông Sơn kích phát, nhổ cọc trấn yểm!`);
    g.save();
  }

  // Bắt đầu lại lượt chơi (chết, mở lại game, hoặc reset map)
  restart() {
    this.boss = null;
    this.left = false;
    this.armed = false;
    if (this.down) {
      this.portalT = PORTAL_DELAY;
      this.stake.setClearedImmediate();
    } else {
      this.portalT = 0;
      this.stake.resetSealed();
    }
  }

  update(dt) {
    const g = this.game;
    const p = g.player;

    if (this.stakeSolid) {
      this.resolveEntity(p.pos, p.radius);
      for (const m of g.monsters) {
        if (!m.dead && (m.boss || Math.abs(m.pos.x - this.center.x) < 6)) {
          this.resolveEntity(m.pos, m.radius);
        }
      }
    }

    if (!this.down) {
      this.stake.update(dt, null);
      return;
    }
    if (this.left) return;

    const was = this.portalOpen;
    this.portalT += dt;
    const shattered = this.stake.update(dt, this.portalT);
    if (shattered) {
      g.vfx.play('len_tang', { element: 'kim', origin: this.center, radius: 2.1, essential: true });
      g.vfx.emitSound('len_tang', 'burst', this.center);
      g.vfx.shake(0.26);
      g.onStakeBroken?.(g.mapDef);
    }

    if (!this.portalOpen) return;
    if (!was) g.ui.toast('Long mạch khai thông! Bước vào cổng sáng sang tầng tiếp theo');
    this.portal.update(true);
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
