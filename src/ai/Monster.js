import * as THREE from 'three';
import { makeModel } from '../render/models.js';
import { NearVfx } from '../vfx/NearVfx.js';
import { Status } from '../combat/Status.js';
import { taoHanhVi } from './hanhVi.js';
import { crowd as CROWD } from '../data/monsters.json';
import elements from '../data/elements.json';
import rules from '../data/rules.json';
import spawning from '../data/spawning.json';

// Quái thường (GDD 2.2, 2.5). Hành vi theo trường "ai" trong monsters.json:
// - melee_charger (Hổ xám): đuổi theo, tới gần thì dừng, hiện vòng cảnh báo đường thẳng, rồi vồ theo đường đó.
//   Vồ trúng thì khựng lại trước mặt người chơi, có followUp thì đánh tiếp đòn đó (cào).
// - ranged_caster (Tinh linh cây): giữ khoảng cách, đặt vòng cảnh báo tròn dưới chân người chơi, rễ trồi lên.
// Tinh anh (rank "elite"): nhiều đòn, thêm 1 thuộc tính trong elite_affixes.json (opts.affix).
// Quái thường đi theo bầy (opts.pack): một con phát hiện thì cả bầy lao vào, vây sát, mỗi lúc chỉ vài con ra đòn (Game.canAttack).
// Tường chắn thì đi vòng theo lối mê cung (src/map/Nav.js).
// Đòn chỉ trúng nếu người chơi còn đứng trong vùng cảnh báo lúc đòn đánh xuống → né bằng cách chạy ra.

const tmp = new THREE.Vector3();
const ANIMATE_RANGE = 24;
const SLEEP_RANGE = 34; // quái đứng yên ở xa hơn thế này (ngoài khung hình) thì tạm cất đi cho nhẹ máy
const step = new THREE.Vector3();
const _readyAtks = [];

const ringUp = new THREE.Vector3(0, 1, 0);
const ringN = new THREE.Vector3();
export class Monster {
  // opts: { affix, group, pack } – pack: danh sách cả bầy; group dùng chung cho tinh anh và bản tách đôi của nó
  constructor(def, element, pos, game, opts = {}) {
    this.def = def;
    this.game = game;
    this.element = element;
    this.radius = def.radius;
    this.maxHp = def.stats.hp;
    this.hp = this.maxHp;
    this.stats = def.stats;
    this.attack = def.attacks[0];
    let minTrig = Infinity;
    for (let i = 0; i < def.attacks.length; i++) {
      if (def.attacks[i].triggerRange < minTrig) minTrig = def.attacks[i].triggerRange;
    }
    this._minChaseNear = Number.isFinite(minTrig) ? minTrig * 0.8 : 1.5;
    this._sepMoved = false;
    this.elite = def.rank === 'elite';
    this.leader = def.rank === 'leader';
    this.giant = def.rank === 'giant';
    this.partyLeader = def.rank === 'party_leader';
    this.uniqueBoss = def.rank === 'unique_boss';
    this.specialRank = this.uniqueBoss ? 'unique_boss' : this.giant ? 'giant' : this.partyLeader ? 'party_leader' : null;
    this.common = def.rank === 'normal' || this.giant || this.partyLeader;
    this.pack = opts.pack || null;
    this.slot = opts.slot || null; // chỗ của nó trong spawnPlan: để đi loanh quanh và mọc lại
    this.passive = !!this.slot?.passive; // quái hiền: chỉ đánh trả khi bị đánh
    this.wanderT = Math.random() * spawning.wanderRest[1];
    this.wanderTo = null;
    this.affix = opts.affix || null;
    this.group = opts.group || null;
    if (this.group) this.group.alive++;
    this.moveSpeed = this.stats.moveSpeed * (this.affix?.moveSpeedMul || 1);
    this.damageMul = this.affix?.damageMul || 1;
    this.attackSpeed = this.affix?.attackSpeedMul || 1;
    const model = makeModel(def.model, def.scale, def.color);
    this.obj = model.root;
    this.model = model;
    this.flashMats = model.flashMats;
    this.baseEmissive = this.flashMats.map((m) => m.emissive.clone());
    this.baseColor = this.flashMats.map((m) => m.color.clone());
    this.obj.position.copy(pos);
    if (game.map?.heightAt) this.obj.position.y = game.map.heightAt(pos.x, pos.z);
    // Chiều cao thân (m); truyền cho VFX qua ctx.range (hào quang, phá giáp, quái chết)
    this.height = model.height;
    this.obj.rotation.y = game.rng.range(0, Math.PI * 2);
    this.home = this.obj.position.clone();
    this.safePos = this.home.clone();
    this.wallR = Math.min(this.radius, rules.fieldBoss.wallRadiusMax);
    if (this.specialRank) {
      const ringColor = this.uniqueBoss ? 0xffc845 : this.giant ? 0xff5e2b : 0x3bf0c8;
      // Vòng là con của thân quái đã phóng to, nên chia lại cho def.scale để đúng kích thước thật (m)
      const unit = 1 / (def.scale || 1);
      const rIn = unit * this.radius * (this.uniqueBoss ? 0.96 : 0.86);
      const rOut = unit * this.radius * (this.uniqueBoss ? 1.38 : 1.18);
      const ringGeo = new THREE.RingGeometry(rIn, rOut, this.uniqueBoss ? 36 : 28);
      ringGeo.rotateX(-Math.PI * 0.5);
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: this.uniqueBoss ? 0.72 : 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.rankRing = new THREE.Mesh(ringGeo, ringMat);
      this.rankRing.position.y = 0.1 * unit;
      this.rankRing.renderOrder = 16;
      this.obj.add(this.rankRing);
    }
    game.scene.add(this.obj);

    this.state = 'idle';
    this.stateT = 0;
    this.cooldowns = def.attacks.map((a) => game.rng.range(0.5, a.cooldown));
    this.gapT = 0;
    this.aggro = false;
    this.flashT = 0;
    this.flashColor = new THREE.Color(1, 0.35, 0.08);
    this.flashAlbedo = new THREE.Color(1.8, 0.55, 0.18);
    this.flinchT = 0;
    this.flinchDir = new THREE.Vector3();
    this.dead = false;
    this.removeT = 0;
    this.status = new Status(this); // hiệu ứng hành đang dính
    this.strike = null;
    this.warnVfx = null;
    this.walkT = game.rng.range(0, 10);
    this.velocity = new THREE.Vector3();
    this.surroundAngle = null;
    this.hasteT = 0;
    this.habit = taoHanhVi(this); // kiểu đánh riêng (hanhVi.js)

    // Thuộc tính tinh anh
    this.dir = new THREE.Vector3(0, 0, 1); // hướng mặt, hiệu ứng bám đọc trực tiếp
    this.maxShield = this.affix?.shield ? this.maxHp * this.affix.shield : 0;
    this.shield = this.maxShield;
    this.shieldT = 0;
    this.reflected = 0;
    this.split = false;
    this.aura = this.affix
      ? new NearVfx(game, this.affix.vfxId, {
          element: this.element,
          origin: this.obj.position,
          direction: this.dir,
          targetPoint: game.player.pos,
          radius: this.radius,
          range: this.height,
          live: true,
        })
      : null;
  }

  get pos() {
    return this.obj.position;
  }

  // Cho công thức sát thương
  get combat() {
    return {
      armor: this.stats.armor,
      magicResist: this.stats.magicResist,
      element: this.element,
      armorMul: this.status.armorMul,
      nhanThem: this.status.nhanThem,
    };
  }

  // indirect: sát thương từ độc, nổ ấn lửa (không bị phản đòn). Trả về lượng máu thực tế mất đi (cho hút máu)
  takeHit(amount, indirect = false, hitElement = null, hitDir = null) {
    if (this.dead || this.immune) return 0;
    const a = this.affix;
    this.wake();
    if (this.habit && !indirect) amount = this.habit.onHit(amount);
    // Khiên ngũ hành: chặn sát thương tới khi vỡ, phần dư vào máu
    if (this.shield > 0) {
      const block = Math.min(this.shield, amount);
      this.shield -= block;
      if (this.shield > 0) this.aura.retrigger();
      else {
        this.shieldT = a.shieldRegen;
        this.aura.release();
      }
      if (!indirect) this.applyReflect(a, amount);
      amount -= block;
      if (amount <= 0) return 0;
    } else if (!indirect) this.applyReflect(a, amount);
    const before = Math.max(0, this.hp);
    this.hp -= amount;
    this.flashT = 0.16;
    const HIT_TINTS = {
      kim: ['#e8a820', '#ffe484'],
      moc: ['#0ad868', '#68ffb0'],
      thuy: ['#0c8eff', '#66dcff'],
      hoa: ['#ff2e04', '#ff8818'],
      tho: ['#df720c', '#ffc244'],
    };
    const tint = (hitElement && HIT_TINTS[hitElement]) || null;
    if (tint) {
      this.flashColor.set(tint[0]).multiplyScalar(1.15);
      this.flashAlbedo.set(tint[1]).multiplyScalar(1.35);
    } else {
      this.flashColor.setRGB(0.9, 0.9, 0.9);
      this.flashAlbedo.setRGB(1.6, 1.6, 1.6);
    }

    // Giật khựng & đẩy lùi vật lý rõ nét ở cự ly 15.1m khi trúng nhát chém nguyên tố
    if (!indirect && !this.boss && hitDir) {
      this.flinchDir.set(hitDir.x, 0, hitDir.z);
      this.flinchT = 0.18;
    }

    if (this.hp <= 0) this.die();
    else if (a?.splitAt && !this.split && this.hp <= this.maxHp * a.splitAt) this.splitInTwo();
    return Math.min(before, amount);
  }

  // Phát hiện người chơi: gọi cả bầy (đang rút về ổ mà còn quá xa ổ thì chưa quay lại ngay để tránh kẹt lặp đường đi)
  wake() {
    if (this.aggro) return;
    if (this.state === 'return' && Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > this.stats.leashRange * rules.combat.monsterWakeReturnRatio) return;
    this.aggro = true;
    if (this.pack) for (const m of this.pack) if (!m.dead && m.state !== 'return') m.aggro = true;
  }

  // Chạy nhanh hơn một lúc (nghe bầy hú gọi)
  haste(mul, time) {
    if (this.hasteT <= 0) this.moveSpeed *= mul;
    this.hasteMul = this.hasteT > 0 ? this.hasteMul : mul;
    this.hasteT = time;
  }

  // Đi tới (x, z); không thấy đường thẳng thì theo bảng chỉ đường
  walk(x, z, straight, field, dt) {
    const n = straight ? null : this.game.nav.next(field, this.pos, step);
    if (n) this.moveTowards(n.x, n.z, this.moveSpeed, dt);
    else this.moveTowards(x, z, this.moveSpeed, dt);
    return n;
  }

  // Rảnh thì chốc chốc đi loanh quanh chỗ của mình (spawning.json: wander)
  wander(dt) {
    if (!this.wanderTo) {
      if ((this.wanderT -= dt) > 0) return;
      const a = Math.random() * Math.PI * 2;
      const d = (0.35 + Math.random() * 0.65) * this.slot.wander;
      const x = this.home.x + Math.cos(a) * d;
      const z = this.home.z + Math.sin(a) * d;
      this.wanderT = spawning.wanderRest[0];
      if (!this.game.map.hasLineOfSight(this.pos.x, this.pos.z, x, z)) return;
      this.wanderTo = { x, z, t: 6 };
    }
    const w = this.wanderTo;
    if ((w.t -= dt) <= 0 || Math.hypot(w.x - this.pos.x, w.z - this.pos.z) < 0.35) {
      this.wanderTo = null;
      this.wanderT = spawning.wanderRest[0] + Math.random() * (spawning.wanderRest[1] - spawning.wanderRest[0]);
      return;
    }
    this.moveTowards(w.x, w.z, this.moveSpeed * spawning.wanderSpeed, dt);
    this.faceTowards(w.x, w.z, dt, 4);
  }

  // Phản đòn: cộng dồn phần lẻ, đủ 1 điểm mới trừ máu người chơi
  applyReflect(a, amount) {
    if (!a?.reflect) return;
    this.aura.retrigger();
    this.reflected += amount * a.reflect;
    const n = Math.floor(this.reflected);
    if (n < 1) return;
    this.reflected -= n;
    this.game.hurtPlayer(n, 0);
  }

  // Tách đôi: thêm 1 con nữa, mỗi con giữ nửa máu còn lại. Phải hạ cả hai mới rơi ấn triện.
  splitInTwo() {
    const g = this.game;
    this.split = true;
    this.hp /= 2;
    this.maxHp /= 2;
    this.aura.release();
    const side = new THREE.Vector3(-this.dir.z, 0, this.dir.x).multiplyScalar(this.radius);
    const twin = new Monster(this.def, this.element, this.pos.clone().add(side), g, { group: this.group });
    this.pos.sub(side);
    this.cancelAttack();
    this.state = twin.state = 'recover';
    this.stateT = 0;
    this.settle();
    twin.settle();
    if (g.map?.heightAt) {
      this.pos.y = g.map.heightAt(this.pos.x, this.pos.z);
      twin.pos.y = g.map.heightAt(twin.pos.x, twin.pos.z);
    }
    twin.home.copy(this.home);
    twin.maxHp = this.maxHp;
    twin.hp = this.hp;
    twin.obj.rotation.y = this.obj.rotation.y;
    twin.aggro = true;
    g.monsters.push(twin);
  }

  // Đòn của quái trúng người chơi
  onHitPlayer() {
    const a = this.affix;
    if (!a?.healOnHit) return;
    const heal = Math.min(this.maxHp - this.hp, this.maxHp * a.healOnHit);
    this.aura.retrigger();
    if (heal <= 0) return;
    this.hp += heal;
    this.game.ui.damageNumber(this.pos, heal, 'heal');
  }

  // Vừa bị bất động: đứng khựng, đang lấy đà lao tới thì hỏng đòn
  onRooted() {
    this.velocity.set(0, 0, 0);
    if (this.state !== 'windup' || this.strike?.kind !== 'line') return;
    this.cancelAttack();
    this.state = 'recover';
    this.stateT = 0;
  }

  die() {
    this.dead = true;
    this.hp = 0;
    this.cancelAttack();
    this.status.clear();
    if (this.aura) this.aura.release();
    this.habit?.onDie();
    if (!this.game.benchmarking) {
      this.game.runKills = (this.game.runKills || 0) + 1;
      this.game.player.onKillMonster?.();
    }
    this.game.onMonsterDown(this);
    if (this.group) {
      if (--this.group.alive === 0 && !this.game.benchmarking) this.game.quest.onEliteDown(this.group, this.pos, this.def);
    } else if (!this.summoned && !this.game.benchmarking) {
      if (this.specialRank) {
        this.game.quest.dropSpecialLoot(this.specialRank, this.pos, this.def.name);
      } else {
        this.game.quest.dropLoot(this.leader ? 'leader' : 'normal', this.pos);
      }
      this.game.onFieldMonsterKilled?.(this);
    }
    this.game.vfx.play('quai_chet', {
      element: this.element,
      origin: this.obj.position.clone(),
      direction: tmp.subVectors(this.obj.position, this.game.player.pos).setY(0).normalize(),
      radius: this.radius,
      range: this.height,
    });
    this.removeT = 0.35;
  }

  cancelAttack() {
    this.habit?.cancel();
    if (this.warnVfx) {
      this.game.vfx.release(this.warnVfx);
      this.warnVfx = null;
    }
    this.strike = null;
  }

  canSeePlayer(dist) {
    const p = this.game.player.pos;
    if (dist > this.stats.aggroRange && !this.aggro) return false;
    return this.game.map.hasLineOfSight(this.pos.x, this.pos.z, p.x, p.z);
  }

  faceTowards(x, z, dt, speed = 10) {
    const target = Math.atan2(x - this.pos.x, z - this.pos.z);
    let d = target - this.obj.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.obj.rotation.y += d * Math.min(1, speed * dt);
  }

  moveTowards(x, z, speed, dt) {
    tmp.set(x - this.pos.x, 0, z - this.pos.z);
    const len = tmp.length();
    if (len < 0.01) return;
    tmp.multiplyScalar(1 / len);
    this.velocity.lerp(tmp.multiplyScalar(speed * this.status.moveMul), Math.min(1, dt * 8));
  }

  // Nháy nhuộm màu Nguyên Tố bão hòa cao (Đỏ Lửa / Lam Băng / Ngọc Bích / Kim Quang / Hổ Phách) + giật đẩy lùi có trọng lượng ở 15.1m!
  tickFlash(dt) {
    if (this.flinchT > 0) {
      const stepDt = Math.min(dt, this.flinchT);
      this.flinchT = Math.max(0, this.flinchT - dt);
      const fk = this.flinchT / 0.18;
      if (!this.boss) {
        const speed = (this.elite || this.leader ? 1.15 : 2.35) * fk;
        this.pos.x += this.flinchDir.x * speed * stepDt;
        this.pos.z += this.flinchDir.z * speed * stepDt;
        this.settle();
        if (this.game.map?.heightAt) this.pos.y = this.game.map.heightAt(this.pos.x, this.pos.z);
      }
      const baseS = this.def.scale;
      this.obj.scale.set(baseS * (1 + fk * 0.14), baseS * (1 - fk * 0.09), baseS * (1 + fk * 0.14));
    }
    if (this.flashT <= 0) return;
    this.flashT -= dt;
    const k = Math.max(0, this.flashT / 0.16) * 0.15; // chỉ ửng lên, để còn thấy nét chém và hình con quái
    this.flashMats.forEach((m, i) => {
      m.emissive.copy(this.baseEmissive[i]).lerp(this.flashColor, k);
      if (this.baseColor[i]) m.color.copy(this.baseColor[i]).lerp(this.flashAlbedo, k);
    });
  }

  // Đẩy ra khỏi tường. Boss chính giữ bán kính thật (đấu trường rộng), quái ngoài bãi có trần bán kính để đi lọt lối hẹp
  settle() {
    this.game.map?.settleCircle(this.pos, this.boss ? this.radius : this.wallR, this.safePos);
  }

  // Đứng yên ở xa: bỏ khỏi cảnh, không tính gì. Lại gần thì hiện lại.
  rest() {
    const p = this.game.player.pos;
    const far = this.state === 'idle' && !this.aggro && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > SLEEP_RANGE;
    if (far && this.obj.parent) this.obj.removeFromParent();
    else if (!far && !this.obj.parent) this.game.scene.add(this.obj);
    return far;
  }

  // Tham số thêm cho hiệu ứng đòn đánh (boss đổi chiều chém)
  strikeVfxOpts() {
    return {};
  }

  update(dt) {
    const g = this.game;
    if (this.vanish) return false; // quái boss gọi ra, biến mất khi boss về chỗ cũ
    if (this.dead) {
      this.removeT -= dt;
      const s = Math.max(0.01, this.removeT / 0.35);
      this.obj.scale.setScalar(this.def.scale * s);
      return this.removeT > 0;
    }

    if (this.affix) this.updateAffix(dt);
    if (!this.boss && this.rest()) return true;

    this.status.update(dt);
    if (this.dead) return true; // chết vì độc
    this.tickFlash(dt);
    // Khống chế từ skill vũ khí phụ (việc 3.11): bị kéo về một điểm, rồi choáng / trói
    if (this.pull) {
      const q = this.pull;
      const left = Math.hypot(q.x - this.pos.x, q.z - this.pos.z);
      if (left > q.stop && q.t > 0) {
        q.t -= dt;
        if (this.state === 'windup' || this.state === 'habit') this.cancelAttack();
        // Dời thẳng theo giây, không qua vận tốc: kéo xa 14 m vẫn tới nơi đúng giờ dù quái đang bị làm chậm
        const di = Math.min(left - q.stop, q.speed * dt);
        this.pos.x += ((q.x - this.pos.x) / left) * di;
        this.pos.z += ((q.z - this.pos.z) / left) * di;
        this.velocity.set(0, 0, 0);
        this.settle();
        if (g.map?.heightAt) this.pos.y = g.map.heightAt(this.pos.x, this.pos.z);
        this.obj.position.copy(this.pos);
        return true;
      }
      if (q.stun) this.ccT = Math.max(this.ccT || 0, q.stun);
      q.done?.(this);
      this.pull = null;
    }
    if (this.ccT > 0) {
      this.ccT -= dt;
      if (this.state === 'windup' || this.state === 'habit') this.cancelAttack();
      return true;
    }
    if (this.hasteT > 0 && (this.hasteT -= dt) <= 0) this.moveSpeed /= this.hasteMul;
    const atkSpeed = this.attackSpeed * this.status.attackMul;

    const p = g.player.pos;
    const dx = p.x - this.pos.x;
    const dz = p.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] -= dt * atkSpeed;
    this.gapT -= dt * atkSpeed;
    this.stateT += dt;
    this.velocity.multiplyScalar(Math.max(0, 1 - dt * 6));

    const playerAlive = !g.player.dead;
    const homeDist = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    if (!this.passive && !this.aggro && playerAlive && !g.player.hidden && (this.state !== 'return' || homeDist <= this.stats.leashRange * rules.combat.monsterLeashResumeRatio) && dist <= this.stats.aggroRange && this.canSeePlayer(dist)) this.wake();
    if (this.aggro && (!playerAlive || g.player.hidden || homeDist > this.stats.leashRange)) {
      this.aggro = false;
      this.cancelAttack();
      this.state = 'return';
      this.homeField = g.nav.field(this.home.x, this.home.z, this.homeField);
    }

    if (this.habit) this.habit.update(dt, dist);
    const atk = this.attack;
    switch (this.state) {
      case 'idle':
      case 'chase':
      case 'return': {
        if (this.aggro) {
          this.state = 'chase';
          const sees = this.canSeePlayer(dist);
          let flankDiff = 0;
          let flanking = false;
          if (this.def.ai === 'ranged_caster') {
            const [near, far] = this.def.keepDistance;
            if (!sees || dist > far) this.walk(p.x, p.z, sees, g.nav.toPlayer, dt);
            else if (dist < near) this.moveTowards(this.pos.x - dx, this.pos.z - dz, this.moveSpeed, dt);
          } else {
            const near = this.common || this.leader ? CROWD + Math.max(0, this.radius - 0.7) : this._minChaseNear;
            if (sees && this.surroundAngle !== null) {
              const cur = Math.atan2(this.pos.z - p.z, this.pos.x - p.x);
              flankDiff = Math.atan2(Math.sin(this.surroundAngle - cur), Math.cos(this.surroundAngle - cur));
              if (dist > near + 0.15 || Math.abs(flankDiff) > 0.22) {
                const stepA = cur + Math.max(-1.05, Math.min(1.05, flankDiff));
                const r = Math.max(near, Math.min(dist * 0.75, near + 1.1));
                const tx = p.x + Math.cos(stepA) * r;
                const tz = p.z + Math.sin(stepA) * r;
                if (!g.map.isWallAt(tx, tz)) {
                  this.moveTowards(tx, tz, this.moveSpeed, dt);
                  flanking = Math.abs(flankDiff) > 0.45 && this.velocity.length() > 0.8;
                } else this.walk(p.x, p.z, sees, g.nav.toPlayer, dt);
              }
            } else if (dist > near || !sees) {
              this.walk(p.x, p.z, sees, g.nav.toPlayer, dt);
            }
          }
          if (sees && !flanking) this.faceTowards(p.x, p.z, dt);
          else if (this.velocity.lengthSq() > 0.04) this.faceTowards(this.pos.x + this.velocity.x, this.pos.z + this.velocity.z, dt);
          else if (sees) this.faceTowards(p.x, p.z, dt);
          const holdFlank = Math.abs(flankDiff) > 0.75 && this.velocity.length() > 1.0;
          if (sees && !holdFlank && !this.status.rooted && this.pickAttack(dist) && (!this.common || g.canAttack(this))) this.startAttack(p);
        } else if (this.state === 'return') {
          const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
          if (hd < 0.5) this.state = 'idle';
          else {
            const n = this.walk(this.home.x, this.home.z, g.map.hasLineOfSight(this.pos.x, this.pos.z, this.home.x, this.home.z), this.homeField, dt) || this.home;
            this.faceTowards(n.x, n.z, dt);
          }
          this.hp = Math.min(this.maxHp, this.hp + this.maxHp * dt * rules.combat.monsterReturnHealPerSec);
        } else if (this.slot?.wander && !this.status.rooted) this.wander(dt);
        break;
      }
      case 'windup': {
        // Đứng yên trong lúc hiện vòng cảnh báo
        if (this.stateT >= atk.warningTime) this.doStrike();
        break;
      }
      case 'recover': {
        if (this.stateT >= atk.recover / atkSpeed) this.state = 'chase';
        break;
      }
      case 'lunge': {
        const s = this.strike;
        const t = Math.min(1, this.stateT / 0.15);
        this.pos.x = s.from.x + (s.to.x - s.from.x) * t;
        this.pos.z = s.from.z + (s.to.z - s.from.z) * t;
        if (t >= 1) {
          this.state = 'recover';
          this.stateT = 0;
          if (s.hit && atk.followUp && playerAlive && !this.status.rooted) {
            this.attack = atk.followUp;
            this.startAttack(p);
          }
        }
        break;
      }
    }

    if (this.state !== 'lunge') {
      this.pos.addScaledVector(this.velocity, dt);
    }
    this.settle();
    if (g.map?.heightAt) this.pos.y = g.map.heightAt(this.pos.x, this.pos.z);

    this.dir.set(Math.sin(this.obj.rotation.y), 0, Math.cos(this.obj.rotation.y));

    // Vòng cấp bậc nghiêng ôm mặt dốc, không chìm nửa vòng xuống đất
    if (this.rankRing && dist < ANIMATE_RANGE && g.map?.normalAt) {
      g.map.normalAt(this.pos.x, this.pos.z, ringN).applyAxisAngle(ringUp, -this.obj.rotation.y);
      this.rankRing.quaternion.setFromUnitVectors(ringUp, ringN);
    }

    // Hoạt ảnh, chỉ chạy khi ở gần khung hình
    if (dist < ANIMATE_RANGE) {
      this.model.animate(dt, {
        speed: this.velocity.length(),
        windup: this.state === 'windup' ? Math.max(0.01, Math.min(1, this.stateT / atk.warningTime)) : this.habit?.pose || 0,
        lunge: this.state === 'lunge' ? Math.max(0.01, Math.min(1, this.stateT / 0.15)) : 0,
        strike: this.state === 'lunge' || this.state === 'recover',
        move: this.attack.anim,
      });
    }
    return true;
  }

  updateAffix(dt) {
    if (this.maxShield && this.shield <= 0) {
      this.shieldT -= dt;
      if (this.shieldT <= 0) this.shield = this.maxShield;
    }
    const on = this.maxShield ? this.shield > 0 : !this.split;
    this.aura.update(on);
  }

  // Chọn ngẫu nhiên một đòn đã hồi và đủ gần (Zero-GC: dùng mảng tĩnh _readyAtks thay cho .filter mỗi khung)
  pickAttack(dist) {
    if (this.gapT > 0) return false;
    _readyAtks.length = 0;
    const atks = this.def.attacks;
    for (let i = 0; i < atks.length; i++) {
      if (this.cooldowns[i] <= 0 && dist <= atks[i].triggerRange) _readyAtks.push(atks[i]);
    }
    if (!_readyAtks.length) return false;
    this.attack = _readyAtks.length > 1 ? this.game.rng.pick(_readyAtks) : _readyAtks[0];
    return true;
  }

  startAttack(p) {
    const atk = this.attack;
    const g = this.game;
    this.state = 'windup';
    this.stateT = 0;
    const slot = this.def.attacks.indexOf(atk);
    if (slot >= 0) this.cooldowns[slot] = atk.cooldown; // đòn nối tiếp không có hồi chiêu riêng
    this.gapT = atk.warningTime + (this.def.attackGap || 0);
    this.velocity.set(0, 0, 0);
    const timing = { charge: atk.warningTime * 1000, burst: 100, fade: 150 };
    if (atk.shape.type === 'line') {
      const dir = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z).normalize();
      this.obj.rotation.y = Math.atan2(dir.x, dir.z);
      // Đường vồ dừng trước tường
      const len = g.map.castRay(this.pos.x, this.pos.z, dir.x, dir.z, atk.range);
      this.strike = {
        kind: 'line',
        origin: this.pos.clone(),
        dir,
        len,
        width: atk.shape.width,
      };
      this.warnVfx =
        atk.warningVfx === 'canh_bao_than'
          ? g.vfx.play('canh_bao_than', {
              host: this.obj,
              origin: this.pos,
              direction: dir,
              radius: this.radius,
              range: this.height,
              timing,
              live: true,
            })
          : g.vfx.play(atk.warningVfx, {
              origin: this.pos.clone(),
              direction: dir,
              radius: atk.shape.width / 2,
              range: len + this.radius,
              timing,
            });
    } else if (atk.shape.type === 'cone') {
      const dir = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z).normalize();
      this.obj.rotation.y = Math.atan2(dir.x, dir.z);
      this.strike = { kind: 'cone', origin: this.pos.clone(), dir, angle: atk.shape.angle, range: atk.range };
      this.warnVfx =
        atk.warningVfx === 'canh_bao_than'
          ? g.vfx.play('canh_bao_than', {
              host: this.obj,
              origin: this.pos,
              direction: dir,
              radius: this.radius,
              range: this.height,
              timing,
              live: true,
            })
          : g.vfx.play(atk.warningVfx, {
              origin: this.pos.clone(),
              direction: dir,
              angle: atk.shape.angle,
              range: atk.range,
              radius: atk.range,
              timing,
            });
    } else {
      // center "self": vòng quanh chính nó (Dậm đất); mặc định đặt dưới chân người chơi ở đúng cao độ 3D
      const at = atk.shape.center === 'self' ? this.pos : p;
      const cy = g.map?.heightAt ? g.map.heightAt(at.x, at.z) : at.y || 0;
      const center = new THREE.Vector3(at.x, cy, at.z);
      this.strike = { kind: 'circle', center, radius: atk.shape.radius };
      this.warnVfx = g.vfx.play(atk.warningVfx, {
        element: this.def.id === 'quai_tinh_linh_cay' ? 'moc' : this.element,
        targetPoint: center,
        origin: center,
        radius: atk.shape.radius,
        timing,
      });
    }
    this.habit?.onAttack(atk);
  }

  doStrike() {
    const g = this.game;
    const atk = this.attack;
    const s = this.strike;
    this.warnVfx = null; // vòng cảnh báo tự chuyển sang bùng nổ / tan theo timing
    if (!s) {
      this.state = 'chase';
      return;
    }
    const p = g.player.pos;
    const pr = g.player.radius;
    const maxDy = this.boss ? 3.5 : 2.45;
    let hit = false;
    if (s.kind === 'line') {
      // Người chơi còn trong hình chữ nhật cảnh báo & cùng tầng độ cao không?
      const rx = p.x - s.origin.x;
      const rz = p.z - s.origin.z;
      const along = rx * s.dir.x + rz * s.dir.z;
      const side = Math.abs(rx * s.dir.z - rz * s.dir.x);
      hit =
        Math.abs((p.y || 0) - (this.pos.y || 0)) <= maxDy &&
        along >= -pr &&
        along <= s.len + this.radius + pr &&
        side <= s.width / 2 + pr;
      let stop = s.len - this.radius * 0.5;
      if (hit) stop = Math.min(stop, along - pr - (this.def.front || this.radius));
      stop = Math.max(0, stop);
      s.hit = hit;
      this.strike.from = this.pos.clone();
      this.strike.to = s.origin.clone().addScaledVector(s.dir, stop);
      if (g.map?.heightAt) this.strike.to.y = g.map.heightAt(this.strike.to.x, this.strike.to.z);
      this.state = 'lunge';
      this.stateT = 0;
      g.vfx.play(atk.vfxId, {
        element: this.element,
        origin: this.strike.to.clone(),
        direction: s.dir,
        angle: 90,
        range: 1.2 * this.def.scale,
        radius: this.def.scale,
        essential: true,
      });
    } else if (s.kind === 'cone') {
      const rx = p.x - s.origin.x;
      const rz = p.z - s.origin.z;
      const d = Math.hypot(rx, rz);
      const along = rx * s.dir.x + rz * s.dir.z;
      const half = THREE.MathUtils.degToRad(s.angle) / 2;
      hit =
        Math.abs((p.y || 0) - (s.origin.y || 0)) <= maxDy &&
        d <= s.range + pr * 0.5 &&
        (d < this.radius || Math.acos(Math.max(-1, Math.min(1, along / d))) <= half) &&
        g.map.hasLineOfSight(s.origin.x, s.origin.z, p.x, p.z);
      this.state = 'recover';
      this.stateT = 0;
      g.vfx.play(atk.vfxId, { element: this.element, origin: s.origin, direction: s.dir, angle: s.angle, range: s.range, radius: s.range, essential: true, ...atk.vfxOpts, ...this.strikeVfxOpts() });
    } else {
      hit = Math.abs((p.y || 0) - (s.center.y || 0)) <= maxDy && Math.hypot(p.x - s.center.x, p.z - s.center.z) <= s.radius + pr * 0.5;
      this.state = 'recover';
      this.stateT = 0;
      g.vfx.play(atk.vfxId, { element: this.element, targetPoint: s.center, origin: s.center, radius: s.radius, essential: true });
    }
    if (hit && !g.player.dead) {
      g.damagePlayer(this, atk);
      this.onHitPlayer();
    }
    this.strike = s.kind === 'line' ? this.strike : null;
  }

  dispose() {
    this.cancelAttack();
    if (this.aura && !this.dead) this.aura.stop();
    this.status.clear();
    if (this.rankRing) {
      this.rankRing.geometry.dispose();
    }
    this.obj.removeFromParent();
    this.obj.traverse((o) => {
      if (o.material) o.material.dispose();
      // Mỗi con có bộ xương riêng (SkeletonUtils.clone), bộ xương giữ một ảnh trên GPU: phải trả lại
      o.skeleton?.dispose();
    });
  }
}

const WHITE = new THREE.Color(1, 1, 1);
