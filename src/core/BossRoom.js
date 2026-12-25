import * as THREE from 'three';
import rules from '../data/rules.json';
import { NearVfx } from '../vfx/NearVfx.js';
import { makeStake } from '../render/stake.js';
import { data as BOSSES } from '../data/bosses.json';
import { nguoiNoi } from './loiDan.js';

// Phòng boss: đặt Cây Cọc Trấn Yểm ở tâm trận trống đồng, Boss đứng án ngữ phía trước cọc;
// sau khi hạ boss, trong 2.6 giây cọc đứt xích trồi lên nổ vỡ, thắp sáng dải vân rồng rồi mở cổng sang map sau.
// down (đã hạ boss / nhổ cọc) được giữ khi chết và khi lưu game.

const PORTAL_DELAY = rules.bossRoom.portalDelaySec;
const PORTAL_RADIUS = rules.bossRoom.portalRadius;

export class BossRoom {
  constructor(game) {
    this.game = game;
    const { maze, map } = game;
    const [tx0, tz0, tx1, tz1] = maze.bossRoom.tileRect;
    const ts = map.ts;
    this.rect = { x0: tx0 * ts, z0: tz0 * ts, x1: (tx1 + 1) * ts, z1: (tz1 + 1) * ts };
    const [x, z] = maze.bossRoom.center;
    const centerGroundY = map.heightAt ? map.heightAt(x, z) : 0;
    this.center = new THREE.Vector3(x, centerGroundY, z);
    const span = Math.min(this.rect.x1 - this.rect.x0, this.rect.z1 - this.rect.z0);
    this.drumMark = map.addDrumMark([x, z], span * 0.38, '#c98a3a');
    const d = maze.bossGate?.dir || [0, 1];
    this.faceDir = new THREE.Vector3(d[0], 0, d[1]);
    // Boss đứng án ngữ trước cọc 4.2 m giữa Tế Đàn Cổ lộ thiên 46m, bị 3 xiềng xích đồng đen ghìm chặt vào Cọc Trấn Yểm
    const standDist = span >= 32 ? 4.2 : 2.5;
    this.guardPos = this.center.clone().addScaledVector(this.faceDir, standDist);
    if (map.heightAt) this.guardPos.y = map.heightAt(this.guardPos.x, this.guardPos.z);

    this.stake = makeStake({
      mapIndex: game.mapDef.index,
      element: game.mapElement,
      faceDir: this.faceDir,
      roomSpan: span,
    });
    const isGrandDragonSpike = game.mapDef.index % 10 === 0;
    if (isGrandDragonSpike) {
      this.stake.root.scale.setScalar(1.82);
      this.stake.root.rotation.set(0.06, 0, -0.09);
      this.stake.radius = 1.18;
    }
    this.stake.root.position.copy(this.center);
    game.scene.add(this.stake.root);

    // 3 Dây xích đồng đen khổng lồ trói Cự Thần Trống Đồng vào Cọc Trấn Yểm + hào quang tử khí đỏ đen dưới chân
    this.shackleGroup = new THREE.Group();
    this.shackleLinks = [];
    this.shackleBurstT = -1;
    this._buildBossShackles(span, isGrandDragonSpike);
    game.scene.add(this.shackleGroup);

    this.heartbeatT = 1.6;
    this.dreadWarned = false;
    this.down = false;
    this.boss = null;
    this.portalT = 0;
    this.portal = new NearVfx(game, 'cong_qua_map', { element: game.mapElement, origin: this.center, radius: PORTAL_RADIUS });
    this.armed = false;
    this.left = false;
  }

  _buildBossShackles(span, isGrandDragonSpike = false) {
    const linkGeo = new THREE.TorusGeometry(isGrandDragonSpike ? 0.22 : 0.18, isGrandDragonSpike ? 0.064 : 0.052, 7, 14);
    const linkMat = new THREE.MeshStandardMaterial({
      color: isGrandDragonSpike ? 0x3d2a16 : 0x2a1f1b,
      emissive: isGrandDragonSpike ? 0x9e3b0c : 0x5c1108,
      emissiveIntensity: isGrandDragonSpike ? 0.95 : 0.75,
      metalness: 0.72,
      roughness: 0.38,
    });
    this.shackleMat = linkMat;
    const side = new THREE.Vector3(-this.faceDir.z, 0, this.faceDir.x);
    const map = this.game.map;
    const bossChest = this.guardPos.clone().setY(this.guardPos.y + (isGrandDragonSpike ? 3.25 : 2.85));
    const anchorL = this.guardPos.clone().addScaledVector(side, -(span >= 32 ? 5.8 : 3.2)).addScaledVector(this.faceDir, -1.6);
    anchorL.y = (map.heightAt ? map.heightAt(anchorL.x, anchorL.z) : this.center.y) + 0.18;
    const anchorR = this.guardPos.clone().addScaledVector(side, span >= 32 ? 5.8 : 3.2).addScaledVector(this.faceDir, -1.6);
    anchorR.y = (map.heightAt ? map.heightAt(anchorR.x, anchorR.z) : this.center.y) + 0.18;
    const anchors = [
      this.center.clone().setY(this.center.y + (isGrandDragonSpike ? 3.95 : 2.35)),
      anchorL,
      anchorR,
    ];
    const targetOffsets = [
      new THREE.Vector3(0, 0.35, 0),
      side.clone().multiplyScalar(-0.85),
      side.clone().multiplyScalar(0.85),
    ];

    for (let c = 0; c < anchors.length; c++) {
      const a = anchors[c];
      const b = bossChest.clone().add(targetOffsets[c]);
      const count = 16;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const pos = new THREE.Vector3().lerpVectors(a, b, u);
        pos.y -= Math.sin(u * Math.PI) * 0.52; // độ võng dây xích sắt nặng
        const mesh = new THREE.Mesh(linkGeo, linkMat);
        mesh.position.copy(pos);
        mesh.lookAt(b);
        if (i % 2 === 1) mesh.rotateZ(Math.PI * 0.5);
        this.shackleGroup.add(mesh);
        this.shackleLinks.push({
          mesh,
          basePos: pos.clone(),
          baseRot: mesh.rotation.clone(),
          vel: new THREE.Vector3((Math.random() - 0.5) * 9, 3.5 + Math.random() * 5.5, (Math.random() - 0.5) * 9),
          spin: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        });
      }
    }
  }

  onBossAwaken() {
    this.shackleBurstT = 0;
    this.game.elementalWake?.flashFloorPool(this.guardPos.x, this.guardPos.z, 'hoa', 8.5, 0.92, 0.85, this.guardPos.y);
    if (!this.dreadAwakeSpoken) {
      this.dreadAwakeSpoken = true;
      const bossId = this.game.mapDef?.boss;
      const line =
        BOSSES.find((b) => b.id === bossId)?.wakeLine ||
        (bossId === 'boss_giao_long_ha_long'
          ? 'Cẩn thận! Hai tầng xiềng xích dưới đáy Vực Hạ Long đã rạn nứt — Giao Long Hộ Châu vừa trỗi dậy giữ viên Ngọc Rồng!'
          : bossId === 'boss_hai_dang_ho_an'
            ? 'Cẩn thận! Thanh Liên Linh Hỏa trên đỉnh Hải Đăng đã kích hoạt Cự Tượng Hộ Ấn — lướt né luồng kích lửa xanh của nó!'
            : bossId === 'boss_hai_yeu_ho_coc'
              ? 'Cẩn thận! Oán khí biển Đông đã nhập vào Trấn Hải Đồng Giáp Vệ — coi chừng đòn trọng kích phá sóng của nó!'
              : bossId === 'boss_ngu_tinh'
                ? 'Cẩn thận! Huyết phù sa cửa biển đã thức tỉnh Cự Quái Ngư Tinh — coi chừng mũi đinh ba cuồng triều và vòi rồng thủy lôi của nó!'
                : bossId === 'boss_thuy_giao_ho_coc'
                  ? 'Cẩn thận! Tà khí dưới đáy sông đã hóa thành Hải Giao Hộ Cọc — lướt né luồng đinh ba sóng ngầm của nó!'
                  : bossId === 'boss_co_loa'
                    ? 'Cẩn thận! Tà trận đã chiếm xác Hộ Thành Thần Cơ Cự Tượng Cổ Loa — coi chừng cự kích và mưa tên đồng Liên Châu!'
                    : bossId === 'boss_dinh_tan_vien'
                      ? 'Cẩn thận! Chấp niệm hộ ấn ngàn năm trên Đỉnh Đầu Rồng đã bùng phát — coi chừng Pháp Luân Lôi Điện của Cự Thần!'
                      : 'Cẩn thận! Huyết khí vạn năm dưới cọc đồng đã nhập vào Đồng Nhân — đừng đứng trực diện dưới lưỡi đại kiếm của nó!');
      this.game.ui?.whisper?.(nguoiNoi(this.game.mapDef?.id, 'boss'), line, 'jade', 5.5);
    }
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
    this.shackleBurstT = -1;
    if (this.down) {
      this.portalT = PORTAL_DELAY;
      this.stake.setClearedImmediate();
      this.shackleGroup.visible = false;
    } else {
      this.portalT = 0;
      this.stake.resetSealed();
      this.shackleGroup.visible = true;
      for (const lk of this.shackleLinks) {
        lk.mesh.position.copy(lk.basePos);
        lk.mesh.rotation.copy(lk.baseRot);
        lk.mesh.scale.setScalar(1);
      }
    }
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    // Đang đánh boss thì vân trống dưới sàn mờ đi, để vòng cảnh báo đòn là thứ nổi nhất trên mặt đất
    const mo = !this.down && this.boss?.awake ? 0.22 : 1;
    const vm = this.drumMark.material;
    if (Math.abs(vm.opacity - mo) > 0.004) vm.opacity += (mo - vm.opacity) * Math.min(1, dt * 2.5);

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
      // Diễn hoạt xiềng xích rung giật theo nhịp thở gồng của Cự Thần hoặc bắn tung tóe khi thức tỉnh
      if (this.shackleBurstT >= 0) {
        this.shackleBurstT += dt;
        const u = this.shackleBurstT / 0.85;
        if (u >= 1) {
          this.shackleGroup.visible = false;
          this.shackleBurstT = -1;
        } else {
          for (const lk of this.shackleLinks) {
            lk.mesh.position.addScaledVector(lk.vel, dt);
            lk.vel.y -= 15 * dt;
            lk.mesh.rotation.x += lk.spin.x * dt;
            lk.mesh.rotation.y += lk.spin.y * dt;
            lk.mesh.scale.setScalar(Math.max(0.01, 1 - u));
          }
        }
      } else if (this.boss && !this.boss.awake) {
        this.shackleGroup.visible = true;
        const nowT = performance.now() * 0.001;
        const strain = Math.pow(Math.max(0, Math.sin(nowT * 1.45)), 6.0);
        if (this.shackleMat) this.shackleMat.emissiveIntensity = 0.55 + strain * 1.35;
        for (let i = 0; i < this.shackleLinks.length; i++) {
          const lk = this.shackleLinks[i];
          const vib = strain * 0.055 * Math.sin(nowT * 38 + i);
          lk.mesh.position.set(lk.basePos.x + vib, lk.basePos.y + strain * 0.06, lk.basePos.z + vib);
        }
        // Nhịp trống đồng tử khí đập trầm đục khi người chơi tiến vào bán kính 42m quanh Huyệt Trấn Yểm
        const distToBoss = Math.hypot(p.pos.x - this.guardPos.x, p.pos.z - this.guardPos.z);
        if (distToBoss < rules.bossRoom.dreadSenseRadius && !p.dead) {
          if (!this.dreadWarned && distToBoss < rules.bossRoom.dreadToastRadius) {
            this.dreadWarned = true;
            g.ui?.toast('Tử khí nồng đặc — Huyệt Trấn Yểm và Cự Thần Hộ Cọc đang ở ngay phía trước!');
          }
          this.heartbeatT -= dt;
          if (this.heartbeatT <= 0) {
            this.heartbeatT = distToBoss < 22 ? 2.2 : 3.0;
            const closeness = Math.max(0, 1 - distToBoss / 42);
            g.vfx.shake(0.045 + closeness * 0.075);
            g.elementalWake?.flashFloorPool(this.guardPos.x, this.guardPos.z, 'hoa', 5.6, 0.45 + closeness * 0.35, 0.75, this.guardPos.y);
          }
        }
      } else {
        this.shackleGroup.visible = false;
      }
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
