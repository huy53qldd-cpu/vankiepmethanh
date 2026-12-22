import data from '../data/monster_behaviors.json';

// Kiểu đánh riêng của quái (GDD 2.5), cộng thêm vào hai lối đi cơ bản (melee_charger, ranged_caster) trong Monster.js.
// Số liệu và con nào dùng kiểu nào: src/data/monster_behaviors.json.
// Kiểu nào cần giữ con quái đứng làm việc riêng thì đặt m.state = 'habit'; hết việc trả về 'chase'.

const { kinds, monsters, eliteExtra } = data;

class HanhVi {
  constructor(m, k) {
    this.m = m;
    this.k = k;
    this.t = 0;
    this.cd = k.firstWait || 0;
    this.pose = 0; // 0..1 đưa cho hoạt ảnh lấy đà
  }

  get busy() {
    return this.m.state === 'habit';
  }

  // Đang đuổi người chơi và rảnh tay
  get ready() {
    const { m } = this;
    return m.aggro && m.state === 'chase' && this.cd <= 0 && !m.status.rooted && !m.game.player.dead;
  }

  begin() {
    this.m.state = 'habit';
    this.m.stateT = 0;
    this.m.velocity.set(0, 0, 0);
    this.t = 0;
  }

  update(dt, dist) {
    this.cd -= dt;
    if (this.busy) {
      this.t += dt;
      this.run(dt, dist);
    } else if (this.ready) this.tryStart(dist);
  }

  run() {}
  tryStart() {}
  onHit(amount) {
    return amount;
  }
  onAttack() {}
  onDie() {}
  // Bị choáng, chết, bỏ đuổi: dừng việc đang làm
  cancel() {
    if (this.busy) this.m.state = 'chase';
    this.pose = 0;
  }
}

class NoTung extends HanhVi {
  onDie() {
    const { m, k } = this;
    const g = m.game;
    if (m.summoned || g.benchmarking || g.strikes.count(k.attack.id) >= k.maxPending) return;
    g.strikes.add({ owner: m, atk: k.attack, x: m.pos.x, z: m.pos.z, radius: k.attack.shape.radius });
  }
}

class ThuThe extends HanhVi {
  openT = 0;

  update(dt, dist) {
    if (this.openT > 0) this.openT -= dt;
    super.update(dt, dist);
  }

  tryStart(dist) {
    const { m, k } = this;
    if (dist > k.range || !m.canSeePlayer(dist)) return;
    this.begin();
    this.vfx = m.game.vfx.play(k.vfxId, { element: m.element, origin: m.pos, direction: m.dir, targetPoint: m.game.player.pos, radius: m.radius, range: m.height, live: true });
  }

  run(dt) {
    const { m, k } = this;
    const p = m.game.player.pos;
    m.faceTowards(p.x, p.z, dt * 0.45); // xoay chậm để người chơi vòng ra sau được
    this.pose = Math.min(0.55, this.t * 3);
    if (this.t < k.time) return;
    this.cancel();
    this.openT = k.openTime;
    m.gapT = Math.max(m.gapT, k.openTime);
  }

  cancel() {
    if (this.busy) this.cd = this.k.cooldown;
    if (this.vfx) this.m.game.vfx.release(this.vfx);
    this.vfx = null;
    super.cancel();
  }

  onHit(amount) {
    const { m, k } = this;
    if (!this.busy) return this.openT > 0 ? amount * k.openMul : amount;
    const p = m.game.player.pos;
    const dx = p.x - m.pos.x;
    const dz = p.z - m.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    if ((dx * m.dir.x + dz * m.dir.z) / d < Math.cos((k.frontArc * Math.PI) / 360)) return amount; // đánh từ sau lưng
    if (this.vfx) m.game.vfx.retrigger(this.vfx);
    return amount * k.takeMul;
  }
}

class GoiBay extends HanhVi {
  used = false;

  tryStart() {
    const { m, k } = this;
    if (this.used || m.hp > m.maxHp * k.at) return;
    this.used = true;
    this.begin();
  }

  run(dt) {
    const { m, k } = this;
    const g = m.game;
    m.faceTowards(g.player.pos.x, g.player.pos.z, dt);
    this.pose = Math.min(1, this.t / k.time);
    if (this.t < k.time) return;
    this.cancel();
    g.vfx.play(k.vfxId, { element: m.element, origin: m.pos.clone(), direction: m.dir.clone(), angle: 360, range: 3.4, radius: 3.4 });
    for (const o of g.monsters) {
      if (o.dead || o.boss || o.elite || o.state === 'return' || Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) > k.radius) continue;
      if (o.passive && !o.aggro) continue;
      o.aggro = true;
      o.haste(k.speedMul, k.hasteTime);
    }
  }
}

class DonTho extends HanhVi {
  tryStart(dist) {
    const { m, k } = this;
    if (dist < k.range[0] || dist > k.range[1] || !m.canSeePlayer(dist)) return;
    this.begin();
    this.size = m.obj.scale.clone();
    this.gone = false;
    m.game.vfx.play('quai_xuat_hien', { element: m.element, origin: m.pos.clone(), radius: m.radius, range: 1.2 });
  }

  run() {
    const { m, k } = this;
    if (this.gone) {
      if (this.t > this.gone + k.attack.warningTime + 1.5) this.cancel(); // đòn trồi lên bị xóa giữa chừng (chết, đổi tầng)
      return;
    }
    const s = Math.max(0.05, 1 - this.t / k.sinkTime);
    m.obj.scale.set(this.size.x, this.size.y * s, this.size.z);
    if (this.t < k.sinkTime + k.goneTime * 0.5) return;
    this.gone = this.t;
    m.immune = true;
    m.obj.visible = false;
    const p = m.game.player.pos;
    m.game.strikes.add({
      owner: m,
      atk: k.attack,
      x: p.x,
      z: p.z,
      radius: k.attack.shape.radius,
      onStrike: (at) => {
        if (m.dead || !this.busy) return;
        m.pos.set(at.x, m.pos.y, at.z);
        m.settle();
        this.cancel();
        m.gapT = Math.max(m.gapT, k.attack.recover);
      },
    });
  }

  cancel() {
    const { m } = this;
    if (this.size) {
      m.obj.scale.copy(this.size);
      m.obj.visible = true;
      m.immune = false;
      this.size = null;
      this.cd = this.k.cooldown;
    }
    super.cancel();
  }
}

class NhayLui extends HanhVi {
  tryStart(dist) {
    const { m, k } = this;
    if (dist > k.near || dist < 0.01) return;
    const p = m.game.player.pos;
    const dx = (m.pos.x - p.x) / dist;
    const dz = (m.pos.z - p.z) / dist;
    const len = m.game.map.castRay(m.pos.x, m.pos.z, dx, dz, k.distance) - m.radius;
    if (len < 1.2) return;
    this.cd = k.cooldown;
    m.strike = { kind: 'hop', from: m.pos.clone(), to: m.pos.clone().set(m.pos.x + dx * len, m.pos.y, m.pos.z + dz * len), hit: false };
    m.state = 'lunge';
    m.stateT = 0;
    m.cooldowns[0] = Math.min(m.cooldowns[0], 0.5);
  }
}

class BanLoat extends HanhVi {
  n = 0;

  onAttack(atk) {
    const { m, k } = this;
    if (atk.shape.type !== 'circle' || ++this.n % k.every) return;
    const { center, radius } = m.strike;
    const dx = center.x - m.pos.x;
    const dz = center.z - m.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const cast = {};
    const shot = (this.shot ||= { ...atk, damageCoef: atk.damageCoef * k.damageMul });
    [1, -1].forEach((s, i) => {
      const x = center.x - (dz / d) * k.side * s;
      const z = center.z + (dx / d) * k.side * s;
      if (!m.game.map.isWallAt(x, z)) m.game.strikes.add({ owner: m, atk: shot, x, z, radius, delay: k.step * (i + 1), cast });
    });
  }
}

const LOP = { no_tung: NoTung, thu_the: ThuThe, goi_bay: GoiBay, don_tho: DonTho, nhay_lui: NhayLui, ban_loat: BanLoat };

export function taoHanhVi(m) {
  const k = m.boss || m.elite ? null : monsters[m.def.id];
  return k ? new LOP[k](m, kinds[k]) : null;
}

// Tinh Anh chỉ có một đòn thì thêm đòn thứ hai khác hình với đòn đang có
export function themDonTinhAnh(def) {
  if (def.rank !== 'elite' || def.attacks.length > 1) return def;
  const extra = eliteExtra[def.attacks[0].shape.type];
  return extra ? { ...def, attacks: [...def.attacks, extra] } : def;
}
