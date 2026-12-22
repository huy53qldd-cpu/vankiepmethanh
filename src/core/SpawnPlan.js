import cfg from '../data/spawning.json';
import { FLOOR } from '../map/MazeGen.js';

// Rải quái kiểu Võ Lâm Truyền Kỳ / Silkroad: quái lẻ đi lang thang khắp map, tốp nhỏ dọc đường, bãi đông có thủ lĩnh
// nằm sâu bên trong. Số liệu ở spawning.json và maps.json (monsters). Vị trí cố định theo rng (seed của map).
// Trả về danh sách { id, kind: 'stray' | 'group' | 'camp', pack, x, z, wander, passive?, leader?, giant?, partyLeader? }

// Ô nền đi tới được từ chỗ xuất phát mà không qua cửa phòng boss, cách tường ít nhất wallGap ô
function openTiles(maze) {
  const { W, H, tiles, tileSize: ts } = maze;
  const gate = new Set(maze.bossGate?.tiles || []);
  const seen = new Uint8Array(W * H);
  const [sx, sz] = maze.startRoom.center;
  const queue = [Math.floor(sz / ts) * W + Math.floor(sx / ts)];
  seen[queue[0]] = 1;
  const out = [];
  const g = cfg.stray.wallGap;
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % W;
    const z = (k - x) / W;
    if (x < 1 || z < 1 || x >= W - 1 || z >= H - 1) continue;
    let clear = x >= g && z >= g && x < W - g && z < H - g;
    for (let dz = -g; clear && dz <= g; dz++) for (let dx = -g; dx <= g; dx++) if (tiles[(z + dz) * W + x + dx] !== FLOOR) clear = false;
    if (clear) out.push([(x + 0.5) * ts, (z + 0.5) * ts]);
    for (const n of [k - 1, k + 1, k - W, k + W]) {
      if (seen[n] || tiles[n] !== FLOOR || gate.has(n)) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  return out;
}

export function planSpawns({ maze, monsters: md, mapIndex, elites, rng, near, far }) {
  const total = rng.int(md.count[0], md.count[1]);
  const plan = [];
  const [sx, sz] = maze.startRoom.center;
  const fromStart = (c) => Math.hypot(c[0] - sx, c[1] - sz);
  const off = (list, c, gap) => list.every((t) => Math.hypot(t[0] - c[0], t[1] - c[1]) >= gap);
  const guards = elites.map((e) => [e.x, e.z]);
  const br = maze.bossRoom;
  const bossGap = (maze.bossCrater?.radius || 14) + 3;
  // Phòng tinh anh để trống cho trận tinh anh
  const legal = (c) => off(guards, c, 11) && Math.hypot(c[0] - br.center[0], c[1] - br.center[1]) >= bossGap;

  const tiles = rng.shuffle(openTiles(maze).filter(legal));
  let pack = 0;
  const addPack = (kind, c, size, spread) => {
    const c0 = cfg[kind];
    const ranged = Math.round(size * md.ranged);
    for (let i = 0; i < size; i++) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(0.4, spread);
      plan.push({ id: rng.pick(i < ranged ? far : near), kind, pack, x: c[0] + Math.cos(a) * d, z: c[1] + Math.sin(a) * d, wander: c0.wander });
    }
    pack++;
  };

  // 1. Bãi: phòng thường và ngã đường rộng, xa chỗ xuất phát
  const camps = [];
  const eliteRooms = elites.map((e) => e.room);
  const spots = [
    ...maze.rooms.filter((r) => r.kind === 'normal' && !eliteRooms.includes(r)).map((r) => ({ c: r.center, spread: 5.4 })),
    ...rng.shuffle(maze.corridorNodes.filter((n) => n.dist >= 3 && !n.isAlcove)).map((n) => ({ c: n.center, spread: 3.8 })),
  ];
  let left = Math.round(total * cfg.camp.share);
  for (const s of spots) {
    if (left < cfg.camp.size[0]) break;
    if (fromStart(s.c) < cfg.camp.startGap || !legal(s.c) || !off(camps, s.c, cfg.camp.gap)) continue;
    const size = Math.min(left, rng.int(...cfg.camp.size));
    addPack('camp', s.c, size, s.spread);
    camps.push(s.c);
    left -= size;
  }
  const campPacks = rng.shuffle(Array.from({ length: pack }, (_, i) => i));

  // 2. Tốp nhỏ: xen giữa các bãi
  const groups = [];
  left = Math.round(total * cfg.group.share);
  for (const c of tiles) {
    if (left < cfg.group.size[0]) break;
    if (fromStart(c) < cfg.group.startGap || !off(camps, c, cfg.group.gap) || !off(groups, c, cfg.group.gap)) continue;
    const size = Math.min(left, rng.int(...cfg.group.size));
    addPack('group', c, size, cfg.group.spread);
    groups.push(c);
    left -= size;
  }

  // 3. Quái lẻ: khắp nơi, mỗi vùng đất chủ yếu một loài
  const zone = new Map();
  const zoneFar = (c) => {
    const key = `${Math.floor(c[0] / cfg.zoneSize)}|${Math.floor(c[1] / cfg.zoneSize)}`;
    if (!zone.has(key)) zone.set(key, rng.chance(md.ranged));
    return rng.chance(cfg.zoneMain) ? zone.get(key) : rng.chance(md.ranged);
  };
  const passive = Math.max(0, cfg.passive.start * (1 - (mapIndex - 1) / (cfg.passive.untilMap - 1)));
  const taken = [...camps, ...groups];
  left = total - plan.length;
  // Map chật thì nới khoảng cách dần để vẫn đủ số
  for (let gap = cfg.stray.gap; left > 0 && gap >= 3; gap -= 1.2) {
    for (const c of tiles) {
      if (left <= 0) break;
      if (fromStart(c) < cfg.stray.startGap || !off(taken, c, gap)) continue;
      taken.push(c);
      plan.push({ id: rng.pick(zoneFar(c) ? far : near), kind: 'stray', x: c[0], z: c[1], wander: cfg.stray.wander, passive: rng.chance(passive) });
      left--;
    }
  }

  // 4. Thủ lĩnh, Cự Yêu, Yêu Tướng ở các bãi (thiếu bãi thì dùng tốp nhỏ)
  const hosts = [...campPacks, ...rng.shuffle(Array.from({ length: pack - campPacks.length }, (_, i) => i + campPacks.length))];
  const promote = (key, kinds) => {
    const n = hosts.shift();
    if (n === undefined) return;
    const pick = plan.find((s) => s.pack === n && kinds.includes(s.id)) || plan.find((s) => s.pack === n);
    if (pick) pick[key] = true;
  };
  promote('giant', near);
  const leaders = rng.int(md.leaders[0], md.leaders[1]);
  for (let i = 0; i < leaders; i++) promote('leader', i % 2 ? far : near);
  promote('partyLeader', near);
  promote('giant', near);
  promote('partyLeader', near);
  return plan;
}

// Giây chờ mọc lại của một chỗ; 0 = không mọc lại trong lượt này
export function respawnTime(s) {
  if (s.giant || s.partyLeader) return 0;
  return cfg.respawn[s.leader ? 'leader' : s.kind] || 0;
}
