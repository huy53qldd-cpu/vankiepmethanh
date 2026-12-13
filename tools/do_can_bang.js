// Đo cân bằng đánh thường ngay trong game thật (quái, AI, vây quanh, khựng hình thật), chạy nhanh hơn đồng hồ.
// Cách dùng: npm run dev, mở game, trong bảng điều khiển trình duyệt:
//   const { chuanBi, do1 } = await import('/tools/do_can_bang.js'); const g = await chuanBi();
//   do1(g, { skill, steps }, { n: 10, ranged: 2, hp: 1 })
// Không ghi bản lưu. Đo xong tải lại trang để chơi bình thường.

export async function chuanBi() {
  const k = window.__vkmt;
  k.save.flush = () => {};
  if (k.village.active) await k.enterMap('map_01');
  const g = k.game;
  for (const f of ['saveChar', 'save', 'gainExp', 'hurtPlayer']) g[f] = () => {};
  g.quest.dropLoot = () => {};
  g.player.inventory.equipped = {};
  g.setElement('kim');
  g.setJob('dau_si');
  return g;
}

const look = { getWorldDirection: (v) => v.set(0, 0, -1) };

// w: { skill, steps }. o: n quái, ranged số quái đánh xa, hp hệ số máu, immortal quái không chết, warm giây bỏ qua đầu, sec tối đa
export function do1(g, w, o) {
  const room = g.maze.rooms.filter((r) => r.kind === 'normal').sort((a, b) => Math.abs(a.center[0] - 55) + Math.abs(a.center[1] - 55) - Math.abs(b.center[0] - 55) - Math.abs(b.center[1] - 55))[0].center;
  for (const m of g.monsters) m.dispose();
  g.monsters = [];
  g.vfx.clear();
  g.vfx.hitStopLeft = 0;
  g.player.reset(room[0], room[1]);
  g.attack.setSkill({ ...w.skill, elementProcChance: 0 }); // chỉ đo đòn tay, không tính hiệu ứng hành
  g.attack.steps = w.steps;
  g.attack.cooldown = 0;
  const a0 = Math.random() * Math.PI * 2;
  const pack = [];
  for (let i = 0; i < o.n; i++) {
    const a = a0 + (Math.random() - 0.5) * 1.4;
    const d = 4 + Math.random() * 3;
    const id = i < (o.ranged || 0) ? 'quai_tinh_linh_cay' : 'quai_ho_xam';
    const m = g.spawnMonster(id, room[0] + Math.cos(a) * d, room[1] + Math.sin(a) * d, { pack });
    m.aggro = true;
    m.hp = m.maxHp = m.maxHp * (o.hp || 1);
    pack.push(m);
    const hit = m.takeHit;
    m.takeHit = function (x, indirect) {
      dmg += o.immortal ? x : Math.min(x, this.hp);
      hits++;
      if (!o.immortal) hit.call(this, x, indirect);
    };
  }
  let dmg = 0;
  let hits = 0;
  let swings = 0;
  const strike = Object.getPrototypeOf(g.attack).strike;
  g.attack.strike = function (a) {
    swings++;
    return strike.call(this, a);
  };
  const dt = 1 / 60;
  const reach = Math.min(...w.steps.map((x) => x.range || w.skill.range)) * 0.95; // đứng đủ gần để nhịp nào cũng với tới
  const p = g.player.pos;
  let t = 0;
  let t0 = null;
  while (t < (o.sec || 60)) {
    const alive = g.monsters.filter((m) => !m.dead);
    if (!alive.length) break;
    const near = g.attack.findTarget(reach);
    // Không có quái trong tầm thì chạy tới con gần nhất
    let ix = 0;
    let iy = 0;
    if (!near) {
      const m = alive.sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z))[0];
      const L = Math.hypot(m.pos.x - p.x, m.pos.z - p.z) || 1;
      ix = (m.pos.x - p.x) / L;
      iy = -(m.pos.z - p.z) / L;
    }
    if (t0 === null && near && t >= (o.warm || 0)) {
      t0 = t;
      dmg = hits = swings = 0;
    }
    g.ui.autoAttack = !!near;
    g.update(dt, { x: ix, y: iy }, look);
    t += dt;
  }
  g.ui.autoAttack = false;
  delete g.attack.strike;
  const T = t - (t0 || 0);
  return { T, dps: dmg / T, avg: hits / Math.max(1, swings), rate: swings / T, left: g.monsters.filter((m) => !m.dead).length };
}

// Lặp nhiều lần lấy trung bình
export function doN(g, w, o, n = 20) {
  const r = Array.from({ length: n }, () => do1(g, w, o));
  const mean = (k) => +(r.reduce((s, x) => s + x[k], 0) / n).toFixed(2);
  return { T: mean('T'), dps: mean('dps'), avg: mean('avg'), rate: mean('rate'), left: mean('left') };
}
