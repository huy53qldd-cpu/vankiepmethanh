import * as THREE from 'three';
import mapsData from '../data/maps.json';
import monstersData from '../data/monsters.json';
import mainWeapons from '../data/skills/main_weapons.json';
import elements from '../data/elements.json';
import playerCfg from '../data/player.json';
import { generateMaze } from '../map/MazeGen.js';
import { MapView } from '../map/MapView.js';
import { Fog } from '../map/Fog.js';
import { Player } from './Player.js';
import { makeHero } from '../render/models.js';
import { Monster } from '../ai/Monster.js';
import { BasicAttack } from '../skills/BasicAttack.js';
import { VfxManager } from '../vfx/VfxManager.js';
import { computeDamage } from '../combat/damage.js';

// Ghép mọi phần của một map: mê cung, mây mù, nhân vật, quái, đánh thường, VFX.

const MONSTERS = Object.fromEntries((monstersData.data || monstersData).map((m) => [m.id, m]));
const SKILLS = Object.fromEntries((mainWeapons.data || mainWeapons).map((s) => [s.id, s]));

export class Game {
  constructor({ scene, ui, feel, mapId = 'map_01' }) {
    this.scene = scene;
    this.ui = ui;
    this.feel = feel;
    this.mapDef = (mapsData.data || mapsData).find((m) => m.id === mapId);
    this.mapElement = this.mapDef.element;
    this.vfx = new VfxManager(scene, { quality: 'mid' });

    const L = this.mapDef.layout;
    this.maze = generateMaze(this.mapDef.seed, L);
    this.rng = this.maze.rng;
    this.map = new MapView(scene, this.maze, L);
    this.fog = new Fog(scene, this.map, L);

    this.player = new Player(makeHero(), playerCfg);
    scene.add(this.player.obj);
    this.attack = new BasicAttack(SKILLS[playerCfg.weapon], this);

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
    this.time = 0;
    this.deadT = 0;
    this.spawnPlan = this.planSpawns();
    this.startRun();
  }

  // Rải quái theo seed: mỗi nhóm 3–5 con, ở phòng thường và hành lang xa phòng xuất phát.
  planSpawns() {
    const md = this.mapDef.monsters;
    const rng = this.rng;
    const total = rng.int(md.count[0], md.count[1]);
    const spots = [];
    for (const r of this.maze.rooms) if (r.kind === 'normal') spots.push({ c: r.center, spread: 3.5, room: true });
    const corridors = this.maze.corridorNodes.filter((n) => n.dist >= 3);
    rng.shuffle(corridors);
    for (const n of corridors) spots.push({ c: n.center, spread: 1.5, room: false });
    const plan = [];
    let left = total;
    for (const s of spots) {
      if (left <= 0) break;
      const size = Math.min(left, rng.int(md.packSize[0], md.packSize[1]));
      const kind = rng.pick(md.pool);
      for (let i = 0; i < size; i++) {
        const a = rng.range(0, Math.PI * 2);
        const d = rng.range(0, s.spread);
        // nhóm trộn: phần lớn cùng loại, đôi khi lẫn loại kia
        const id = rng.chance(0.25) ? rng.pick(md.pool) : kind;
        plan.push({ id, x: s.c[0] + Math.cos(a) * d, z: s.c[1] + Math.sin(a) * d });
      }
      left -= size;
    }
    return plan;
  }

  // Bắt đầu (hoặc chơi lại) map. Bố cục giữ nguyên theo seed; quái hồi lại (GDD 2.3).
  startRun() {
    for (const m of this.monsters) m.dispose();
    this.monsters = [];
    this.vfx.clear();
    this.ui.clearBars();
    const el = this.mapElement;
    for (const s of this.spawnPlan) {
      const def = MONSTERS[s.id];
      const element = def.element === 'map' ? el : def.element;
      const m = new Monster(def, element, new THREE.Vector3(s.x, 0, s.z), this);
      this.map.resolveCircle(m.pos, m.radius);
      m.home.copy(m.pos);
      this.monsters.push(m);
    }
    const [sx, sz] = this.maze.startRoom.center;
    this.player.reset(sx, sz);
    this.time = 0;
    this.deadT = 0;
    this.ui.showDeath(false);
    this.fog.reveal(sx, sz);
  }

  damagePlayer(monster, atk) {
    const { amount } = computeDamage(
      { atk: monster.stats.atk, element: monster.element },
      atk.damageCoef,
      atk.damageType,
      this.player.combat,
    );
    this.player.takeDamage(amount);
    this.ui.damageNumber(this.player.pos, amount, 'hurt');
    this.vfx.shake(this.feel.hurtShake);
  }

  get bossRoomCenter() {
    return this.maze.bossRoom.center;
  }

  update(dt, input, camera) {
    // Khựng hình: mô phỏng dừng, hiệu ứng vẫn chạy để thấy rõ đòn trúng
    const simDt = this.vfx.consumeHitStop(dt);
    this.vfx.update(dt);
    this.fog.update(dt);
    if (simDt === 0) return;
    this.time += simDt;

    this.player.update(simDt, input, camera, this.map);
    this.fog.reveal(this.player.pos.x, this.player.pos.z);
    this.attack.update(simDt, this.ui.attacking);

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (!m.update(simDt)) {
        m.dispose();
        this.monsters.splice(i, 1);
      }
    }
    this.separateMonsters();

    const target = this.player.dead ? null : this.attack.findTarget(playerCfg.targetRingRange);
    this.targetRing.visible = !!target;
    if (target) {
      this.targetRing.position.set(target.pos.x, 0.05, target.pos.z);
      this.targetRing.scale.setScalar(target.radius * 1.4);
    }

    if (this.player.dead) {
      this.deadT += simDt;
      if (this.deadT > 0.8) this.ui.showDeath(true);
    }
  }

  // Quái không chồng lên nhau và không chồng lên nhân vật
  separateMonsters() {
    const list = this.monsters;
    const p = this.player;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const min = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || d2 < 1e-6) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d / 2;
        a.pos.x -= dx * push;
        a.pos.z -= dz * push;
        b.pos.x += dx * push;
        b.pos.z += dz * push;
      }
      if (!p.dead && a.state !== 'lunge') {
        const dx = a.pos.x - p.pos.x;
        const dz = a.pos.z - p.pos.z;
        const min = a.radius + p.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          a.pos.x += (dx / d) * (min - d);
          a.pos.z += (dz / d) * (min - d);
        }
      }
    }
  }
}
