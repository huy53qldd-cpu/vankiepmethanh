import * as THREE from 'three';
import { Monster } from './Monster.js';
import { NearVfx } from '../vfx/NearVfx.js';
import { xepTran } from './tranBoss.js';
import elements from '../data/elements.json';

// Boss map (GDD 2.2): ngủ thành tượng → thức tỉnh khi người chơi vào phòng → giai đoạn 1 →
// dưới 50% máu đổi hành, gọi quái con, thêm đòn → cuồng nộ khi đồng hồ map hết giờ.
// Boss không ra khỏi phòng. Người chơi rời phòng quá resetAfter giây thì boss về chỗ cũ, hồi đầy máu.
// immune = true: không bị nhắm, không nhận sát thương (lúc là tượng, thức tỉnh, đổi hành).

const sac = (key, color, emissive) => ({ key, color: new THREE.Color(color), emissive: new THREE.Color(emissive) });
// Màu thân boss: tượng đá, và 5 hành lúc đổi hành. Kim, Hỏa có màu riêng trong model; 3 hành còn lại nhuộm nhẹ lên model.
const LOOKS = {
  stone: sac('stone', 0x7c8072, 0x000000),
  kim: sac('kim', 0xffa648, 0x3e2208),
  hoa: sac('hoa', 0xd0522a, 0x8a1d04),
  thuy: sac('thuy', 0x3f9fd8, 0x06365e),
  moc: sac('moc', 0x45b574, 0x06401f),
  tho: sac('tho', 0xb98344, 0x43260a),
};
const NHUOM = new Set(['thuy', 'moc', 'tho']);
const STONE = LOOKS.stone;
const TRANG = new THREE.Color(1, 1, 1);
const DEN = new THREE.Color(0, 0, 0);
// Dữ liệu ghi giai đoạn 2 trùng hành gốc của tầng thì lấy hành kế trong vòng tương sinh, để boss luôn đổi hành thật
const SINH = { kim: 'thuy', thuy: 'moc', moc: 'hoa', hoa: 'tho', tho: 'kim' };

export class Boss extends Monster {
  // room: { x0, z0, x1, z1 } mép sàn phòng boss (mét); faceDir: hướng ra cửa
  constructor(def, element, pos, game, room, faceDir) {
    super(def, element, pos, game);
    this.boss = true;
    this.room = room;
    this.crater = game.maze?.bossCrater || null;
    this.baseElement = element;
    this.element2 = def.phase2.element === element ? SINH[element] : def.phase2.element;
    this.faceDir = faceDir;
    this.rain = [];
    this.minions = [];
    this.swing = 1;
    this.armK = 0;
    this.legK = 0;
    this.rage = game.mapDef.bossEnrage;
    this.enraged = false;
    this.rageVfx = new NearVfx(game, 'boss_cuong_no', {
      element: 'hoa',
      origin: this.obj.position,
      direction: this.dir,
      radius: this.radius,
      range: this.height,
      live: true,
    });
    this.backAuraVfx = def.backAura
      ? new NearVfx(
          game,
          def.backAura,
          {
            element: this.element,
            origin: this.obj.position,
            direction: this.dir,
            radius: this.radius,
            range: this.height,
            live: true,
            essential: true,
          },
          [32, 38],
        )
      : null;
    this.sleep();
  }

  get combat() {
    const k = this.enraged ? this.rage.defenseMul : 1;
    return { ...super.combat, armor: this.stats.armor * k, magicResist: this.stats.magicResist * k };
  }

  get awake() {
    return !this.dead && this.state !== 'sleep';
  }

  look(a, b = a, k = 1) {
    if (this.model.setPhaseLook) {
      this.model.setPhaseLook(a.key, b.key, k);
      const nhuom = NHUOM.has(b.key) ? k : 0;
      // Boss tranh map 31–50 tự lo màu theo nửa trận, chỉ nhớ lại để chớp trắng khi trúng đòn
      const tuLo = this.model.tuNhuom;
      if (tuLo) this.flashMats.forEach((m, i) => this.baseEmissive[i].copy(m.emissive));
      for (let i = 0; !tuLo && i < this.flashMats.length; i++) {
        this.flashMats[i].color.lerpColors(TRANG, b.color, nhuom * 0.55);
        this.baseEmissive[i].lerpColors(DEN, b.emissive, nhuom * 0.6);
        this.flashMats[i].emissive.copy(this.baseEmissive[i]);
      }
    } else {
      for (let i = 0; i < this.flashMats.length; i++) {
        this.flashMats[i].color.lerpColors(a.color, b.color, k);
        this.baseEmissive[i].lerpColors(a.emissive, b.emissive, k);
        this.flashMats[i].emissive.copy(this.baseEmissive[i]);
      }
    }
    // Mắt Cự Thần luôn rực tia đỏ máu âm ỉ ngay cả khi bị xiềng xích phong ấn, và bùng cháy vàng lửa khi thức tỉnh!
    this.model.eyes.visible = true;
    if (this.model.eyes.traverse) {
      const isSleeping = b === STONE && k < 0.4;
      this.model.eyes.traverse((o) => {
        if (o.isMesh && o.material?.color) {
          o.material.color.setHex(isSleeping ? 0xd92614 : b === LOOKS.hoa ? 0xff6a1a : 0xffcc38);
        }
      });
    }
  }

  // Về lại thành tượng, đầy máu
  sleep() {
    this.cancelAttack();
    this.clearRain();
    for (const m of this.minions) if (!m.dead) m.vanish = true;
    this.minions = [];
    this.state = 'sleep';
    this.phase = 1;
    this.immune = true;
    this.element = this.baseElement;
    this.hp = this.maxHp;
    this.outT = 0;
    this.enraged = false;
    this.rageVfx.stop();
    this.backAuraVfx?.stop();
    if (this.backAuraVfx) this.backAuraVfx.opts.element = this.baseElement;
    this.moveSpeed = this.stats.moveSpeed;
    this.damageMul = 1;
    this.status.clear();
    this.velocity.set(0, 0, 0);
    this.pos.copy(this.home);
    this.obj.rotation.y = Math.atan2(this.faceDir.x, this.faceDir.z);
    this.cooldowns = this.def.attacks.map((a) => a.cooldown * 0.4);
    this.look(STONE);
    this.pose(0, 0);
  }

  wake() {
    const g = this.game;
    this.state = 'wake';
    this.stateT = 0;
    this.shown = false;
    g.vfx.play(this.def.wake.vfxId, this.bodyVfx());
    g.vfx.shake(0.34);
    g.bossRoom?.onBossAwaken?.(this);
  }

  bodyVfx(element = this.element) {
    return { element, origin: this.pos.clone(), direction: this.dir, radius: this.radius, range: this.height, essential: true };
  }

  takeHit(amount, _indirect = false, hitElement = null) {
    if (this.dead || this.immune) return 0;
    const before = Math.max(0, this.hp);
    this.hp -= amount;
    this.flashT = 0.16;
    const pal = hitElement && elements.palettes[hitElement];
    if (pal) this.flashColor.set(pal.primary).lerp(new THREE.Color(pal.secondary), 0.5).multiplyScalar(1.5);
    else this.flashColor.setRGB(1, 1, 1);
    const p2 = this.def.phase2;
    if (this.phase === 1 && this.hp <= this.maxHp * p2.at) {
      this.hp = Math.max(Math.round(this.maxHp * p2.at), this.hp);
      this.startPhase2();
    } else if (this.hp <= 0) this.die();
    return Math.max(0, before - Math.max(0, this.hp));
  }

  startPhase2() {
    const p2 = this.def.phase2;
    this.cancelAttack();
    this.phase = 2;
    this.state = 'shift';
    this.stateT = 0;
    this.immune = true;
    this.status.clear();
    this.summoned = 0;
    this.velocity.set(0, 0, 0);
    this.element = this.element2;
    if (this.backAuraVfx) {
      this.backAuraVfx.opts.element = this.element;
      this.backAuraVfx.stop();
    }
    this.game.vfx.play(p2.vfxId, this.bodyVfx());
    this.game.ui.toast(`${this.def.name} đổi sang hành ${elements.palettes[this.element].name}!`);
  }

  updateShift() {
    const g = this.game;
    const p2 = this.def.phase2;
    const s = p2.summon;
    this.look(LOOKS[this.baseElement] || LOOKS.kim, LOOKS[this.element2], Math.min(1, this.stateT / s.at));
    // Hiệu ứng xuất hiện chạy trước 0,4 giây rồi quái mới hiện ra
    if (this.summoned === 0 && this.stateT >= s.at - 0.4) {
      this.summoned = 1;
      this.spots = Array.from({ length: s.count }, (_, i) => {
        const a = this.obj.rotation.y + Math.PI / 2 + (i * Math.PI * 2) / s.count;
        const v = new THREE.Vector3(this.pos.x + Math.sin(a) * s.distance, 0, this.pos.z + Math.cos(a) * s.distance);
        this.clampToRoom(v, 1);
        if (g.map?.heightAt) v.y = g.map.heightAt(v.x, v.z);
        g.vfx.play('quai_xuat_hien', { element: this.element, origin: v.clone(), radius: 0.8, range: 1.2 });
        return v;
      });
    }
    if (this.summoned === 1 && this.stateT >= s.at) {
      this.summoned = 2;
      for (const v of this.spots) {
        const m = g.spawnMonster(s.id, v.x, v.z);
        m.aggro = true;
        m.summoned = true; // gọi lại được nhiều lần nên không rơi đồ
        this.minions.push(m);
      }
    }
    if (this.stateT >= p2.time) {
      this.immune = false;
      this.state = 'chase';
    }
  }

  enrage() {
    this.enraged = true;
    this.moveSpeed = this.stats.moveSpeed * this.rage.moveSpeedMul;
    this.damageMul = this.rage.damageMul;
    this.game.ui.toast(`${this.def.name} cuồng nộ!`);
  }

  die() {
    const g = this.game;
    this.dead = true;
    this.hp = 0;
    this.deadT = 0;
    this.cancelAttack();
    this.clearRain();
    this.rageVfx.release();
    this.backAuraVfx?.release();
    this.status.clear();
    for (const m of this.minions) if (!m.dead) m.die();
    if (!g.benchmarking) g.player.onKillMonster?.();
    g.vfx.play('boss_chet', this.bodyVfx());
    g.bossRoom.onBossDown(this);
  }

  // Lỗi 8: đánh từ ngoài phòng (bắn cung, ném ngọc qua cửa) thì boss không nhận sát thương,
  // nên không thể thả diều rồi bước vào / ra để đặt lại đồng hồ rời phòng.
  get immune() {
    return this._immune || (this.state !== 'sleep' && this.playerOutside === true);
  }

  set immune(v) {
    this._immune = v;
  }

  inRoom(p, margin = 0) {
    if (this.crater) {
      return Math.hypot(p.x - this.crater.cx, p.z - this.crater.cz) < this.crater.radius - margin;
    }
    const r = this.room;
    return p.x > r.x0 + margin && p.x < r.x1 - margin && p.z > r.z0 + margin && p.z < r.z1 - margin;
  }

  clampToRoom(v, pad) {
    if (this.crater) {
      const dx = v.x - this.crater.cx;
      const dz = v.z - this.crater.cz;
      const maxR = Math.max(2, this.crater.radius - pad - 1.0);
      const d = Math.hypot(dx, dz);
      if (d > maxR) {
        v.x = this.crater.cx + (dx / d) * maxR;
        v.z = this.crater.cz + (dz / d) * maxR;
      }
      return;
    }
    const r = this.room;
    v.x = Math.min(r.x1 - pad, Math.max(r.x0 + pad, v.x));
    v.z = Math.min(r.z1 - pad, Math.max(r.z0 + pad, v.z));
  }

  pickAttack(dist) {
    if (this.gapT > 0) return false;
    const ready = this.def.attacks.filter((a, i) => (a.phase || 1) <= this.phase && this.cooldowns[i] <= 0 && dist <= a.triggerRange);
    if (!ready.length) return false;
    this.attack = ready[Math.floor(Math.random() * ready.length)];
    return true;
  }

  // Chiêu riêng: xếp cả trận vòng nổ rồi để DonCho lo, boss chỉ đứng ra chiêu một nhịp
  castTran(p) {
    const a = this.attack;
    this.state = 'cast';
    this.stateT = 0;
    this.velocity.set(0, 0, 0);
    this.cooldowns[this.def.attacks.indexOf(a)] = a.cooldown;
    const cast = {};
    let cuoi = 0;
    for (const v of xepTran(a.shape, this, p)) {
      if (!this.inRoom(v, 0.3)) continue;
      cuoi = Math.max(cuoi, v.delay);
      this.game.strikes.add({ owner: this, atk: a, x: v.x, z: v.z, radius: a.shape.radius, delay: 0.15 + v.delay, cast });
    }
    this.gapT = a.castTime + this.def.attackGap + cuoi * 0.6; // nương tay lúc trận còn đang nổ
  }

  startAttack(p) {
    if (this.attack.shape.type === 'tran') return this.castTran(p);
    if (this.attack.shape.type !== 'rain') {
      super.startAttack(p);
      return;
    }
    // Mưa đồng chảy: các giọt lần lượt nhắm chỗ người chơi đang đứng, boss vẫn đánh tiếp được
    const a = this.attack;
    const s = a.shape;
    this.state = 'cast';
    this.stateT = 0;
    this.velocity.set(0, 0, 0);
    this.cooldowns[this.def.attacks.indexOf(a)] = a.cooldown;
    this.gapT = a.castTime + this.def.attackGap;
    const n = s.drops[0] + Math.floor(Math.random() * (s.drops[1] - s.drops[0] + 1));
    for (let i = 0; i < n; i++) this.rain.push({ atk: a, wait: 0.3 + i * s.interval, first: i === 0, center: null, warn: null });
  }

  strikeVfxOpts() {
    this.swing = -this.swing;
    return { swing: this.swing };
  }

  updateRain(dt) {
    const g = this.game;
    const p = g.player.pos;
    for (let i = this.rain.length - 1; i >= 0; i--) {
      const d = this.rain[i];
      const s = d.atk.shape;
      d.wait -= dt;
      if (d.wait > 0) continue;
      if (!d.center) {
        const a = Math.random() * Math.PI * 2;
        const off = d.first ? 0 : Math.random() * s.spread;
        d.center = new THREE.Vector3(p.x + Math.cos(a) * off, 0, p.z + Math.sin(a) * off);
        this.clampToRoom(d.center, 0.5);
        if (g.map?.heightAt) d.center.y = g.map.heightAt(d.center.x, d.center.z);
        d.wait = d.atk.warningTime;
        d.warn = g.vfx.play(d.atk.warningVfx, {
          element: this.element,
          origin: d.center,
          targetPoint: d.center,
          radius: s.radius,
          timing: { charge: d.atk.warningTime * 1000, burst: 100, fade: 150 },
        });
        continue;
      }
      g.vfx.play(d.atk.vfxId, { element: this.element, origin: d.center, targetPoint: d.center, radius: s.radius, essential: true });
      if (!g.player.dead && Math.hypot(p.x - d.center.x, p.z - d.center.z) <= s.radius + g.player.radius * 0.5) g.damagePlayer(this, d.atk);
      this.rain.splice(i, 1);
    }
  }

  // Quả bầu nuốt các giọt đã nhắm chỗ rơi trong vùng
  nuotMua(x, z, r) {
    const nuot = [];
    for (let i = this.rain.length - 1; i >= 0; i--) {
      const d = this.rain[i];
      if (!d.center || Math.hypot(d.center.x - x, d.center.z - z) > r) continue;
      if (d.warn) this.game.vfx.release(d.warn);
      nuot.push(d.center);
      this.rain.splice(i, 1);
    }
    return nuot;
  }

  clearRain() {
    for (const d of this.rain) if (d.warn) this.game.vfx.release(d.warn);
    this.rain = [];
    this.game.strikes.clear(this);
  }

  // arm = giơ kiếm (0..1), leg = nhấc chân (0..1). Chém, dậm xuống nhanh nhưng không giật
  pose(arm, leg, dt = 1) {
    const k = 1 - Math.exp(-dt * 22);
    this.armK += (arm - this.armK) * k;
    this.legK += (leg - this.legK) * k;
    const spd = this.velocity.length();
    this.model.animate(this.armK, this.legK, this.walkT, Math.min(1, spd), {
      dt,
      speed: spd,
      state: this.dead ? 'dead' : this.state,
      stateT: this.stateT,
      attackId: this.attack?.id || '',
      warningTime: this.attack?.warningTime || 0.8,
      recoverTime: this.attack?.recover || 0.3,
      castTime: this.attack?.castTime || 0.5,
      swing: this.swing,
      dead: this.dead,
    });
  }

  update(dt) {
    const g = this.game;
    if (this.dead) {
      this.deadT += dt;
      this.pose(0, 0, dt);
      if (this.deadT >= 1.45) this.obj.visible = false;
      return this.deadT < 1.55;
    }
    this.stateT += dt;
    this.status.update(dt);
    if (this.dead) return true; // chết vì độc
    this.tickFlash(dt);
    const p = g.player.pos;
    const dist = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
    const inside = !g.player.dead && this.inRoom(p);
    this.playerOutside = !this.inRoom(p);

    if (this.state === 'sleep') {
      this.pose(0, 0, dt);
      if (inside && this.inRoom(p, 1.2)) this.wake();
      return true;
    }
    this.outT = inside ? 0 : this.outT + dt;
    if (this.outT > this.def.resetAfter) {
      this.sleep();
      return true;
    }
    if (!this.enraged && this.state !== 'wake' && g.time >= this.rage.after) this.enrage();
    if (this.enraged) this.rageVfx.update(true);
    if (this.backAuraVfx) this.backAuraVfx.update(true);
    this.updateRain(dt);
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] -= dt * this.status.attackMul;
    this.gapT -= dt * this.status.attackMul;
    this.velocity.multiplyScalar(Math.max(0, 1 - dt * 6));

    let arm = 0;
    let leg = 0;
    const atk = this.attack;
    switch (this.state) {
      case 'wake':
        if (!this.shown && this.stateT >= this.def.wake.lookAt) {
          this.shown = true;
          this.look(LOOKS[this.baseElement] || LOOKS.kim);
        }
        if (this.stateT >= this.def.wake.time) {
          this.immune = false;
          this.state = 'chase';
        }
        break;
      case 'shift':
        this.updateShift();
        break;
      case 'chase':
        if (g.player.dead || g.player.bossHiddenT > 0) break;
        if (dist > 3.1) this.moveTowards(p.x, p.z, this.moveSpeed, dt);
        this.faceTowards(p.x, p.z, dt, 7.5);
        if (g.map.hasLineOfSight(this.pos.x, this.pos.z, p.x, p.z) && this.pickAttack(dist)) this.startAttack(p);
        break;
      case 'windup': {
        const k = Math.min(1, this.stateT / (atk.warningTime * 0.7));
        if (atk.shape.type === 'cone') arm = k;
        else leg = k;
        if (this.stateT >= atk.warningTime) this.doStrike();
        break;
      }
      case 'cast':
        arm = Math.sin(Math.min(1, this.stateT / atk.castTime) * Math.PI);
        if (this.stateT >= atk.castTime) this.state = 'chase';
        break;
      case 'recover':
        if (this.stateT >= atk.recover) this.state = 'chase';
        break;
    }
    this.walkT += dt * this.velocity.length() * 2;
    this.pose(arm, leg, dt);
    this.pos.addScaledVector(this.velocity, dt);
    this.clampToRoom(this.pos, this.radius);
    if (g.map?.heightAt) this.pos.y = g.map.heightAt(this.pos.x, this.pos.z);
    this.dir.set(Math.sin(this.obj.rotation.y), 0, Math.cos(this.obj.rotation.y));
    return true;
  }

  dispose() {
    this.clearRain();
    this.rageVfx.stop();
    this.backAuraVfx?.stop();
    super.dispose();
  }
}
