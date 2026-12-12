import * as THREE from 'three';
import cfg from '../data/tribulation.json';
import { REALMS } from './Realm.js';

// Thiên kiếp (việc 3.8): đỉnh núi giữa tầng mây, 3 đợt lôi kiếp có vòng cảnh báo, sống sót thì lên cảnh giới sau.
// Cảnh dựng tạm bằng khối đơn giản; hình đỉnh núi, bóng Lôi Công, mặt trống đồng trên trời, VFX sét: chờ Gemini
// (docs/hinh-dich/DonHang_ThienKiep.md). Nằm trong cảnh chính để dùng chung VFX, đèn, nhân vật; map đang chơi bị ẩn.

export const pillFor = (realm) => cfg.pills[REALMS[realm.realm].id];

// Đủ điều kiện đột phá: tầng 10, có đan, còn cảnh giới sau
export function canBreak(realm, inv) {
  const pill = pillFor(realm);
  return realm.need === null && realm.realm < REALMS.length - 1 && !!pill && inv.count(pill) > 0;
}

export class Tribulation {
  // onEnd(ok): xong (ok = vượt qua) để main đưa người chơi về làng
  constructor(game, onEnd) {
    this.game = game;
    this.onEnd = onEnd;
    this.active = false;
    this.group = new THREE.Group();
    this.group.name = 'thien_kiep';
    // Đỉnh núi: mặt đá tròn, vành đá, biển mây bên dưới
    const rock = new THREE.MeshLambertMaterial({ color: '#5a5e6a' });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(cfg.arena + 0.6, cfg.arena + 3, 4, 40), rock);
    top.position.y = -2;
    top.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(cfg.arena - 0.25, cfg.arena, 64), new THREE.MeshBasicMaterial({ color: '#ffd890', transparent: true, opacity: 0.5 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    const sea = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshBasicMaterial({ color: '#30344a' }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -3.5;
    // Mặt trống đồng trên trời (tạm: vòng sáng mờ)
    this.drum = new THREE.Mesh(new THREE.RingGeometry(10, 14, 64), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.12, side: THREE.DoubleSide, fog: false }));
    this.drum.position.set(0, 30, -18);
    this.drum.rotation.x = Math.PI / 2.6;
    this.group.add(top, ring, sea, this.drum);
    this.center = new THREE.Vector3();
  }

  // Người chơi chỉ đi trong vòng đỉnh núi (Player.update gọi)
  resolveCircle(pos, r) {
    const d = Math.hypot(pos.x, pos.z);
    const max = cfg.arena - r;
    if (d > max) {
      pos.x *= max / d;
      pos.z *= max / d;
    }
  }

  start() {
    const g = this.game;
    this.active = true;
    this.wave = 0;
    this.fired = 0;
    this.t = -cfg.intro;
    this.calm = true;
    this.pending = [];
    this.done = false;
    this.failed = false;
    g.world.visible = false;
    g.root.add(this.group);
    g.vfx.clear();
    g.ui.clearBars();
    g.player.reset(0, 0);
    g.player.hp = g.player.maxHp;
    g.ui.toast('Thiên kiếp giáng xuống! Sống sót qua 3 đợt lôi kiếp');
  }

  stop() {
    const g = this.game;
    this.active = false;
    for (const s of this.pending) g.vfx.release(s.warn);
    this.pending = [];
    g.vfx.clear();
    g.root.remove(this.group);
    g.world.visible = true;
  }

  get label() {
    if (this.calm && this.wave === 0) return 'Mây kéo đến…';
    if (this.calm) return 'Mây tụ lại…';
    return `Lôi kiếp đợt ${Math.min(this.wave + 1, cfg.waves.length)} / ${cfg.waves.length}`;
  }

  strike(w) {
    const g = this.game;
    const p = g.player.pos;
    const at = new THREE.Vector3();
    if (Math.random() < w.aimed) at.set(p.x, 0, p.z);
    else {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * (cfg.arena - 0.5);
      at.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    }
    const warn = g.vfx.play('canh_bao_tron', { origin: at, radius: w.radius, range: w.radius, timing: { charge: w.warning * 1000, burst: 100, fade: 150 } });
    this.pending.push({ at, t: w.warning, w, warn });
  }

  update(dt) {
    if (!this.active || this.done) return;
    const g = this.game;
    this.t += dt;
    this.drum.rotation.z += dt * 0.2;
    this.drum.material.opacity = 0.12 + Math.max(0, Math.sin(this.t * 2)) * 0.08;
    // Tia sét đang báo trước: hết giờ thì giáng
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const s = this.pending[i];
      if ((s.t -= dt) > 0) continue;
      this.pending.splice(i, 1);
      g.vfx.play('loi_kiep_giang', { origin: s.at, radius: s.w.radius, element: 'kim' });
      g.vfx.emitSound('loi_kiep', 'burst', s.at);
      g.vfx.shake(0.25);
      if (this.failed || Math.hypot(g.player.pos.x - s.at.x, g.player.pos.z - s.at.z) >= s.w.radius + g.player.radius * 0.5) continue;
      const dmg = Math.round(g.player.maxHp * s.w.damage);
      g.ui.damageNumber(g.player.pos, dmg, 'hurt');
      g.vfx.emitSound('trung_don', 'burst', g.player.pos);
      // Không chết thật (không mất tiền như chết trong map): còn 1 máu là thua kiếp
      if (g.player.hp - dmg <= 0) {
        g.player.hp = 1;
        this.failed = true;
      } else g.player.takeDamage(dmg);
    }
    if (this.failed) return this.finish(false);
    if (this.t < 0 && this.calm) return;
    this.calm = false;
    if (this.t < 0) return;
    const w = cfg.waves[this.wave];
    if (!w) {
      if (!this.pending.length) this.finish(true);
      return;
    }
    while (this.fired < w.strikes && this.t >= 0) {
      this.strike(w);
      this.fired++;
      this.t -= w.every;
    }
    if (this.fired >= w.strikes && !this.pending.length) {
      this.fired = 0;
      this.wave++;
      this.t = -cfg.rest;
      this.calm = true;
      if (this.wave < cfg.waves.length) g.ui.toast(`Đợt ${this.wave} qua. Lôi kiếp đợt ${this.wave + 1}!`);
    }
  }

  finish(ok) {
    const g = this.game;
    this.done = true;
    const inv = g.player.inventory;
    const pill = pillFor(g.realm);
    if (ok || !cfg.keepPillOnFail) inv.addPill(pill, -1);
    if (ok) {
      g.realm.realm++;
      g.realm.tier = 1;
      g.realm.exp = 0;
      g.player.applyGear();
      g.vfx.emitSound('len_tang', 'burst', g.player.pos);
    }
    g.ui.setRealm(g.realm);
    g.saveChar();
    setTimeout(() => this.onEnd(ok), ok ? 1500 : 1200);
  }
}
