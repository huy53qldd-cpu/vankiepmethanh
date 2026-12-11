import * as THREE from 'three';
import mapsData from '../data/maps.json';
import monstersData from '../data/monsters.json';
import bossesData from '../data/bosses.json';
import mainWeapons from '../data/skills/main_weapons.json';
import elements from '../data/elements.json';
import playerCfg from '../data/player.json';
import themes from '../data/themes.json';
import { generateMaze } from '../map/MazeGen.js';
import { MapView } from '../map/MapView.js';
import { Fog } from '../map/Fog.js';
import { Player } from './Player.js';
import { makeHero } from '../render/hero.js';
import { Monster } from '../ai/Monster.js';
import { BasicAttack } from '../skills/BasicAttack.js';
import { VfxManager } from '../vfx/VfxManager.js';
import { computeDamage } from '../combat/damage.js';
import { SealQuest } from './SealQuest.js';
import { BossRoom } from './BossRoom.js';
import { Secrets } from './Secrets.js';
import { Boss } from '../ai/Boss.js';
import { Traps } from '../map/Traps.js';
import { Nav } from '../map/Nav.js';
import { makeRng } from './rng.js';
import { Inventory } from '../items/Inventory.js';
import { packBits, unpackBits } from '../save/Save.js';

// Ghép mọi phần của một map: mê cung, mây mù, nhân vật, quái, đánh thường, VFX.

const MONSTERS = Object.fromEntries((monstersData.data || monstersData).map((m) => [m.id, m]));
const BOSSES = Object.fromEntries(bossesData.data.map((b) => [b.id, b]));
const SKILLS = Object.fromEntries((mainWeapons.data || mainWeapons).map((s) => [s.id, s]));

// Thủ lĩnh bầy: quái thường to hơn, nhiều máu hơn, đánh đau hơn (monsters.json: leader)
function leaderOf(id) {
  const def = MONSTERS[id];
  const L = monstersData.leader;
  const big = (v) => v && v * L.scaleMul;
  return {
    ...def,
    name: `${L.prefix} ${def.name}`,
    rank: 'leader',
    scale: big(def.scale),
    radius: big(def.radius),
    front: big(def.front),
    stats: { ...def.stats, hp: def.stats.hp * L.hpMul, atk: def.stats.atk * L.damageMul },
  };
}

export class Game {
  // char: trang bị đã lưu; onSaveChar(trang bị)
  // saved: tiến độ map đã lưu (hoặc null); onSave(mapId, tiến độ); onFinish(giây): bước qua cổng
  constructor({ scene, ui, feel, mapId = 'map_01', saved = null, char = null, onSaveChar = null, onSave = null, onFinish = null }) {
    this.onSave = onSave;
    this.onFinish = onFinish;
    this.scene = scene;
    this.ui = ui;
    this.feel = feel;
    this.mapDef = (mapsData.data || mapsData).find((m) => m.id === mapId);
    this.mapElement = this.mapDef.element;
    this.vfx = new VfxManager(scene, { quality: 'mid' });

    this.theme = themes[this.mapDef.theme];
    const L = this.mapDef.layout;
    this.maze = generateMaze(this.mapDef.seed, L);
    this.rng = this.maze.rng;
    this.map = new MapView(scene, this.maze, L, this.theme);
    this.fog = new Fog(scene, this.map, L, this.theme.mist);
    this.nav = new Nav(this.map);

    const initGender = char?.gender === 'nu' ? 'nu' : playerCfg.gender || 'nam';
    this.player = new Player(makeHero(initGender), { ...playerCfg, gender: initGender });
    this.player.inventory = new Inventory(char, () => {
      this.player.applyGear();
      this.saveChar();
    });
    this.saveChar = () => onSaveChar?.({ ...this.player.inventory.state(), element: this.player.element, gender: this.player.gender, weapon: this.weapon });
    this.player.element = char?.element || playerCfg.element;
    this.player.applyGear();
    scene.add(this.player.obj);
    // Vũ khí Tán tu đang cầm (GDD 4.2); món đã lưu mà chưa có model thì về đoản kiếm
    this.weapon = this.weapons.includes(char?.weapon) ? char.weapon : playerCfg.weapon;
    this.player.model.setWeapon(this.weapon);
    this.attack = new BasicAttack(SKILLS[this.weapon], this);

    // Vòng đỏ cam dưới chân quái đang được tự nhắm (GDD 9.2)
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 32),
      new THREE.MeshBasicMaterial({
        color: elements.targetRingColor,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.renderOrder = 30;
    this.targetRing.visible = false;
    scene.add(this.targetRing);

    this.monsters = [];
    this.surroundRef = 0;
    this.time = 0;
    this.deadT = 0;
    this.elitePlan = this.planElites();
    this.spawnPlan = this.planSpawns();
    this.quest = new SealQuest(this);
    this.bossRoom = new BossRoom(this);
    this.placeSecrets();
    // Bố cục map đã đổi so với lúc lưu thì chơi lại map từ đầu (trang bị vẫn giữ)
    this.layoutKey = L.nodes.concat(L.corridorTiles).join('x');
    this.applyProgress(saved?.layout === this.layoutKey ? saved : {});
    this.startRun();
  }

  get weapons() {
    return this.player.model.weapons;
  }

  get weaponName() {
    return SKILLS[this.weapon].name;
  }

  setWeapon(id) {
    this.weapon = id;
    this.player.model.setWeapon(id);
    this.attack.setSkill(SKILLS[id]);
    this.saveChar();
  }

  // Bẫy, trống đồng, kho báu: vị trí cố định theo seed. Trống và kho báu nằm ở đường cụt.
  placeSecrets() {
    const rng = makeRng(this.mapDef.seed + 77);
    const { map, maze } = this;
    const reach = (this.mapDef.layout.corridorTiles / 2 + 0.5) * map.ts;
    const nodes = maze.corridorNodes.map((n) => {
      const [x, z] = n.center;
      const ox = !map.isWallAt(x + reach, z) + !map.isWallAt(x - reach, z);
      const oz = !map.isWallAt(x, z + reach) + !map.isWallAt(x, z - reach);
      return { x, z, dist: n.dist, ox, oz };
    });
    const far = (list, min) => (n) => list.every((o) => Math.hypot(o.x - n.x, o.z - n.z) >= min);
    const taken = [];
    const take = (list) => {
      const n = list.find(far(taken, 16)) || list[0] || nodes[nodes.length - 1];
      taken.push(n);
      return n;
    };
    const ends = rng.shuffle(nodes.filter((n) => n.ox + n.oz === 1 && n.dist >= 4));
    const halls = rng.shuffle(nodes.filter((n) => n.dist >= 3 && ((n.ox === 2 && n.oz === 0) || (n.ox === 0 && n.oz === 2))));
    const drum = take(ends.length ? ends : halls);
    const jar = take(ends.filter((n) => n !== drum));
    // Trống ở gần chỗ xuất phát hơn, giải xong thì kho báu nằm trên đường đi tiếp
    const [first, second] = drum.dist <= jar.dist ? [drum, jar] : [jar, drum];
    this.secrets = new Secrets(this, first, second);
    const t = this.mapDef.traps;
    const count = rng.int(t.count[0], t.count[1]);
    const spots = [];
    for (const n of halls) {
      if (spots.length >= count) break;
      if (!far(taken, 6)(n) || !far(spots, 12)(n)) continue;
      spots.push({ x: n.x, z: n.z, axis: n.ox === 2 ? 'z' : 'x' }); // xếp ngang lối đi
    }
    this.traps = new Traps(this, t, spots);
  }

  // Tiến độ được GIỮ khi chết và khi đóng game (GDD 2.3)
  progress() {
    return {
      layout: this.layoutKey,
      ...this.quest.state(),
      bossDown: this.bossRoom.down,
      solved: this.secrets.solved,
      opened: this.secrets.opened,
      explored: packBits(this.fog.explored),
    };
  }

  applyProgress(s) {
    this.quest.apply(s);
    this.bossRoom.down = !!s.bossDown;
    this.secrets.apply(s);
    if (s.explored) {
      unpackBits(s.explored, this.fog.explored);
      this.fog.refresh();
    } else this.fog.reset();
  }

  setElement(element) {
    this.player.element = element;
    this.player.applyGear();
    this.saveChar();
  }

  setGender(gender) {
    this.player.setGender(gender);
    this.saveChar();
  }

  save() {
    if (this.onSave && this.secrets && !this.finished) this.onSave(this.mapDef.id, this.progress());
  }

  // Chơi lại map từ con số 0 (nút trong menu, hoặc sau khi qua map)
  resetProgress() {
    this.finished = false;
    this.applyProgress({});
    this.startRun();
    this.save();
  }

  // Đo FPS (GDD 13: đánh nhau với 15 quái): luôn giữ đủ count con quanh nhân vật, không mất máu
  startBenchmark(count) {
    this.startRun();
    this.benchmarking = count;
    this.ui.autoAttack = true;
  }

  stopBenchmark() {
    this.benchmarking = 0;
    this.ui.autoAttack = false;
    this.startRun();
  }

  keepBenchmark() {
    const p = this.player.pos;
    let n = 0;
    for (const m of this.monsters) if (!m.dead && m.aggro) n++;
    for (; n < this.benchmarking; n++) {
      const a = Math.random() * Math.PI * 2;
      const d = 3 + Math.random() * 2.5;
      this.spawnMonster(this.rng.pick(this.mapDef.monsters.pool), p.x + Math.cos(a) * d, p.z + Math.sin(a) * d).aggro = true;
    }
  }

  finishMap() {
    this.finished = true;
    if (this.onFinish) this.onFinish(this.time);
  }

  spawnMonster(id, x, z, opts) {
    const def = opts?.leader ? leaderOf(id) : MONSTERS[id];
    const element = def.element === 'map' ? this.mapElement : def.element;
    const m = new Monster(def, element, new THREE.Vector3(x, 0, z), this, opts);
    this.map.resolveCircle(m.pos, m.radius);
    m.home.copy(m.pos);
    this.monsters.push(m);
    return m;
  }

  spawnBoss() {
    const r = this.bossRoom;
    const def = BOSSES[this.mapDef.boss];
    const element = def.element === 'map' ? this.mapElement : def.element;
    r.boss = new Boss(def, element, r.center.clone(), this, r.rect, r.faceDir);
    this.monsters.push(r.boss);
  }

  // Tinh anh: mỗi con giữ một phòng thường (không có nhóm quái trong phòng đó). Vị trí cố định theo seed.
  planElites() {
    const e = this.mapDef.elites;
    const rooms = this.rng.shuffle(this.maze.rooms.filter((r) => r.kind === 'normal'));
    const spots = rooms.map((r) => ({ room: r, c: r.center }));
    for (const n of this.maze.corridorNodes) if (spots.length < e.count && n.dist >= 8) spots.push({ c: n.center });
    return spots.slice(0, e.count).map((s) => ({ id: this.rng.pick(e.pool), x: s.c[0], z: s.c[1], room: s.room }));
  }

  // Quái thường còn được ra đòn không (maps.json: attackers), để cả bầy không đánh cùng một lúc
  canAttack(m) {
    const kind = (x) => (x.def.ai === 'ranged_caster' ? 'ranged' : 'melee');
    const max = this.mapDef.monsters.attackers[kind(m)];
    let n = 0;
    for (const o of this.monsters) if (o.common && !o.dead && (o.state === 'windup' || o.state === 'lunge') && kind(o) === kind(m)) n++;
    return n < max;
  }

  // Rải quái theo seed: từng bầy, ở phòng thường và hành lang xa phòng xuất phát, các bầy và tinh anh cách nhau packGap.
  // Vài bầy có thủ lĩnh.
  planSpawns() {
    const md = this.mapDef.monsters;
    const rng = this.rng;
    const total = rng.int(md.count[0], md.count[1]);
    const spots = [];
    const eliteRooms = this.elitePlan.map((e) => e.room);
    for (const r of this.maze.rooms) if (r.kind === 'normal' && !eliteRooms.includes(r)) spots.push({ c: r.center, spread: 4.5 });
    const corridors = this.maze.corridorNodes.filter((n) => n.dist >= 3);
    rng.shuffle(corridors);
    for (const n of corridors) spots.push({ c: n.center, spread: 3.2 });
    const plan = [];
    const taken = this.elitePlan.map((e) => [e.x, e.z]);
    const free = ({ c }) => taken.every(([x, z]) => Math.hypot(x - c[0], z - c[1]) >= md.packGap);
    const far = md.pool.filter((id) => MONSTERS[id].ai === 'ranged_caster');
    const near = md.pool.filter((id) => !far.includes(id));
    const leaders = rng.int(md.leaders[0], md.leaders[1]);
    let left = total;
    let pack = 0;
    for (const s of spots) {
      if (left < md.packSize[0]) break; // phần lẻ không đủ một bầy thì bỏ
      if (!free(s)) continue;
      taken.push(s.c);
      const size = Math.min(left, rng.int(md.packSize[0], md.packSize[1]));
      const ranged = Math.round(size * md.ranged);
      for (let i = 0; i < size; i++) {
        const a = rng.range(0, Math.PI * 2);
        const d = rng.range(0, s.spread);
        const id = rng.pick(i < ranged ? far : near);
        plan.push({ id, pack, x: s.c[0] + Math.cos(a) * d, z: s.c[1] + Math.sin(a) * d });
      }
      left -= size;
      pack++;
    }
    // Thủ lĩnh thay một con trong bầy, lần lượt hổ rồi cây
    const packs = rng.shuffle(Array.from({ length: pack }, (_, i) => i)).slice(0, leaders);
    packs.forEach((n, i) => {
      const kinds = i % 2 ? far : near;
      const pick = plan.find((s) => s.pack === n && kinds.includes(s.id)) || plan.find((s) => s.pack === n);
      if (pick) pick.leader = true;
    });
    return plan;
  }

  // Bắt đầu (hoặc chơi lại) map. Bố cục giữ nguyên theo seed; quái hồi lại (GDD 2.3).
  startRun() {
    for (const m of this.monsters) m.dispose();
    this.monsters = [];
    this.attack.reset();
    this.vfx.clear();
    this.ui.clearBars();
    const packs = [];
    for (const s of this.spawnPlan) {
      const pack = (packs[s.pack] ||= []);
      pack.push(this.spawnMonster(s.id, s.x, s.z, { pack, leader: s.leader }));
    }
    const affixes = this.quest.rollAffixes(this.elitePlan.length);
    this.elitePlan.forEach((s, index) => {
      if (!this.quest.downed.has(index)) this.spawnMonster(s.id, s.x, s.z, { affix: affixes[index], group: { index, alive: 0 } });
    });
    this.bossRoom.restart();
    if (!this.bossRoom.down) this.spawnBoss();
    this.traps.reset();
    const [sx, sz] = this.maze.startRoom.center;
    this.player.reset(sx, sz);
    this.time = 0;
    this.deadT = 0;
    this.ui.showDeath(false);
    this.fog.reveal(sx, sz);
    this.save();
  }

  damagePlayer(monster, atk) {
    if (Math.random() < (this.player.gear?.dodge || 0)) {
      this.ui.damageNumber(this.player.pos, 0, 'dodge');
      return;
    }
    const { amount } = computeDamage(
      { atk: monster.stats.atk * monster.damageMul, element: monster.element },
      atk.damageCoef,
      atk.damageType,
      { ...this.player.combat, element: this.player.element }, // bị đánh thì tính theo mệnh nhân vật
    );
    this.hurtPlayer(amount, this.feel.hurtShake);
  }

  hurtPlayer(amount, shake) {
    if (this.player.dead || this.benchmarking) return;
    this.player.takeDamage(amount);
    this.ui.damageNumber(this.player.pos, amount, 'hurt');
    this.vfx.emitSound(this.player.dead ? 'nguoi_choi_chet' : 'trung_don', 'burst', this.player.pos);
    if (shake) this.vfx.shake(shake);
    if (this.player.dead) this.lostCoins = this.player.inventory.loseCoins(); // GDD 2.3
  }

  // La bàn chỉ tới cửa kết giới; cửa mở rồi thì chỉ vào giữa phòng boss
  get bossTarget() {
    return this.quest.gateOpen ? this.maze.bossRoom.center : this.maze.bossGate.center;
  }

  update(dt, input, camera) {
    // Khựng hình: mô phỏng dừng, hiệu ứng vẫn chạy để thấy rõ đòn trúng
    const simDt = this.vfx.consumeHitStop(dt);
    if (simDt === 0) this.vfx.update(dt);
    this.fog.update(dt);
    this.map.update(dt, this);
    if (simDt === 0) return;
    this.time += simDt;

    this.player.update(simDt, input, camera, this.map);
    this.fog.reveal(this.player.pos.x, this.player.pos.z);
    this.nav.update(simDt, this.player.pos);
    this.attack.update(simDt, this.ui.attacking);
    this.vfx.update(dt); // sau khi nhân vật cử động, để hiệu ứng trên tay không trễ một khung

    this.assignSurround();
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (!m.update(simDt)) {
        m.dispose();
        this.monsters.splice(i, 1);
      }
    }
    this.separateMonsters();
    this.quest.update(simDt);
    this.bossRoom.update(simDt);
    this.secrets.update(simDt);
    this.traps.update(simDt);
    if (this.benchmarking) this.keepBenchmark();

    const target = this.player.dead ? null : this.attack.findTarget(playerCfg.targetRingRange);
    this.targetRing.visible = !!target;
    if (target) {
      this.targetRing.position.set(target.pos.x, 0.05, target.pos.z);
      this.targetRing.scale.setScalar(target.radius * 1.4);
    }

    if (this.player.dead) {
      this.deadT += simDt;
      if (this.deadT > 0.8) this.ui.showDeath(true, this.lostCoins);
    }
  }

  // Chia góc vây quanh người chơi cho quái cận chiến đang đuổi và đã thấy mặt, để không dồn hàng một phía
  assignSurround() {
    const p = this.player.pos;
    const chasers = [];
    let sx = 0;
    let sz = 0;
    for (const m of this.monsters) {
      m.surroundAngle = null;
      if (m.dead || !m.aggro || m.boss || m.def.ai === 'ranged_caster') continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 16 || dist < 1e-3 || !this.map.hasLineOfSight(m.pos.x, m.pos.z, p.x, p.z)) continue;
      const ang = Math.atan2(dz, dx);
      chasers.push({ m, ang });
      sx += dx / dist;
      sz += dz / dist;
    }
    const K = chasers.length;
    if (K < 2) return;
    if (Math.hypot(sx, sz) / K > 0.35) this.surroundRef = Math.atan2(sz, sx);

    const N = 24;
    const R = monstersData.crowd;
    let bx = 0;
    let bz = 0;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI;
      if (this.map.castRay(p.x, p.z, Math.cos(a), Math.sin(a), R + 0.85) < R + 0.75) {
        bx += Math.cos(a);
        bz += Math.sin(a);
      }
    }
    const ref = Math.hypot(bx, bz) > 0.5 ? Math.atan2(-bz, -bx) : this.surroundRef;
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    const open = [];
    for (let i = 0; i < N; i++) {
      const a = ref - Math.PI + ((i + 0.5) / N) * Math.PI * 2;
      if (this.map.castRay(p.x, p.z, Math.cos(a), Math.sin(a), R + 0.85) >= R + 0.75) open.push(a);
    }
    if (open.length < 2) return;

    chasers.sort((a, b) => wrap(a.ang - ref) - wrap(b.ang - ref));
    for (let i = 0; i < K; i++) {
      const u = ((i + 0.5) / K) * open.length - 0.5;
      const lo = Math.max(0, Math.min(open.length - 1, Math.floor(u)));
      const hi = Math.max(0, Math.min(open.length - 1, Math.ceil(u)));
      const t = u - Math.floor(u);
      chasers[i].m.surroundAngle = wrap(open[lo] + wrap(open[hi] - open[lo]) * t);
    }
  }

  // Quái không chồng lên nhau, không chồng lên nhân vật và không bị đẩy lún vào tường
  separateMonsters() {
    const list = this.monsters;
    const p = this.player;
    const moved = new Set();
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || (!a.boss && !a.obj.parent)) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || (!b.boss && !b.obj.parent)) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const min = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || d2 < 1e-6) continue;
        const d = Math.sqrt(d2);
        // Boss nặng: không bị quái con đẩy
        const push = (min - d) / d;
        const ka = a.boss ? 0 : b.boss ? 1 : 0.5;
        if (ka > 0) {
          a.pos.x -= dx * push * ka;
          a.pos.z -= dz * push * ka;
          moved.add(a);
        }
        if (ka < 1) {
          b.pos.x += dx * push * (1 - ka);
          b.pos.z += dz * push * (1 - ka);
          moved.add(b);
        }
      }
      if (!p.dead && a.state !== 'lunge') {
        const dx = a.pos.x - p.pos.x;
        const dz = a.pos.z - p.pos.z;
        const min = a.radius + p.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const who = a.boss ? p.pos : a.pos; // boss thì người chơi bị đẩy ra
          const k = a.boss ? -1 : 1;
          who.x += (dx / d) * (min - d) * k;
          who.z += (dz / d) * (min - d) * k;
          if (a.boss) this.map.resolveCircle(p.pos, p.radius);
          else moved.add(a);
        }
      }
      if (moved.has(a)) this.map.resolveCircle(a.pos, a.radius);
    }
  }
}
