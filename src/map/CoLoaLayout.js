import { makeRng } from '../core/rng.js';
import { FLOOR, WALL, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';

// MAP 14 · THÀNH CỔ LOA — bố cục riêng theo bản đồ khảo cổ thành cổ (HUY chốt 2026-12-20), thu nhỏ khoảng 1:13.
// Nguồn: Tạp chí Khoa học xã hội Việt Nam 2(75)-2014.
// - Ba vòng thành ĐẤT, vòng nào cũng có hào nước bao ngoài, các hào thông nhau và thông sông Hoàng Giang (Nam, Đông Nam).
// - Thành Nội hình chữ nhật, một cửa Nam duy nhất, 18 ụ hỏa hồi trên mặt thành; Boss ở chính giữa.
// - Thành Trung hình tự do, 5 cửa: Nam, Đông, Bắc, Tây Bắc, Tây Nam.
// - Thành Ngoại hình tự do, 4 cửa: Nam, Đông, Bắc, Tây Nam. Cửa Nam (Trấn Nam Môn) dùng chung với thành Trung.
// Bắc là -z, Đông là +x. Số đo bên dưới là mét.

const CX = 108;
const CZ = 92;
const INNER = { hx: 26, hz: 24, round: 5, wall: 8, moat: 5.5, high: 3.2 };
const MID = { wall: 8, moat: 5.5, high: 3.5 };
const OUTER = { wall: 8, moat: 6, high: 2.7 };
// Bán kính mặt trong hai vòng thành tự do, cách nhau 22,5°, đi theo chiều Đông → Nam → Tây → Bắc
const MID_R = [58, 60, 63, 67, 72, 67, 63, 60, 57, 59, 60, 55, 50, 54, 60, 60];
const OUT_R = [84, 86, 88, 79, 72, 79, 88, 89, 87, 90, 92, 80, 72, 79, 91, 88];
const LANE = 4; // nửa bề rộng đường qua cửa thành
const START = [CX, 192];
const START_R = 12;
const BED = -1.15; // đáy hào
const DEG = Math.PI / 180;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ss = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

function ringTable(list) {
  const N = 720;
  const out = new Float32Array(N + 1);
  const n = list.length;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * n;
    const k = Math.floor(u);
    const t = u - k;
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => list[(k + o + n) % n]);
    out[i] = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  }
  return (ang) => {
    const u = ((ang / (Math.PI * 2)) % 1) * N;
    const k = Math.floor(u);
    return out[k] + (out[k + 1] - out[k]) * (u - k);
  };
}
const midR = ringTable(MID_R);
const outR = ringTable(OUT_R);

// Khoảng cách có dấu (m) tới mặt trong từng vòng thành: âm là ở trong thành
const innerDist = (x, z) => {
  const qx = Math.abs(x - CX) - (INNER.hx - INNER.round);
  const qz = Math.abs(z - CZ) - (INNER.hz - INNER.round);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - INNER.round;
};
const polar = (x, z) => [(Math.atan2(z - CZ, x - CX) + Math.PI * 2) % (Math.PI * 2), Math.hypot(x - CX, z - CZ)];
const at = (deg, r) => [CX + Math.cos(deg * DEG) * r, CZ + Math.sin(deg * DEG) * r];

const midGate = (id, deg) => ({ id, deg, a: at(deg, midR(deg * DEG) - 4), b: at(deg, midR(deg * DEG) + MID.wall + MID.moat + 4), door: at(deg, midR(deg * DEG) + MID.wall / 2) });
// Cửa thành Ngoại (trừ cửa Nam) là ngõ cụt ra bến hào: chỗ giấu trống câu đố và kho báu
const outGate = (id, deg) => ({ id, deg, a: at(deg, outR(deg * DEG) - 4), b: at(deg, outR(deg * DEG) + OUTER.wall + 0.6), door: at(deg, outR(deg * DEG) + OUTER.wall / 2), end: at(deg, outR(deg * DEG) + OUTER.wall - 1.4) });
const GATES = [
  { id: 'noi_nam', deg: 90, a: [CX, CZ + INNER.hz - 4], b: [CX, CZ + INNER.hz + INNER.wall + INNER.moat + 4], door: [CX, CZ + INNER.hz + INNER.wall / 2] },
  { id: 'tran_nam_mon', deg: 90, a: [CX, CZ + 66], b: START, door: [CX, CZ + 72 + MID.wall / 2] },
  midGate('trung_dong', 4),
  midGate('trung_bac', 278),
  midGate('trung_tay_bac', 222),
  midGate('trung_tay_nam', 146),
  outGate('ngoai_dong', 342),
  outGate('ngoai_bac', 262),
  outGate('ngoai_tay_nam', 126),
];

const segDist = (x, z, { a, b }) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const laneDist = (x, z) => {
  let d = 1e9;
  for (const g of GATES) d = Math.min(d, segDist(x, z, g));
  return d;
};

// 18 ụ hỏa hồi: cách đều quanh thành Nội, nhô nhẹ ra phía hào, chừa cửa Nam ở giữa hai ụ
const BASTIONS = (() => {
  const off = INNER.wall / 2 + 0.6;
  const [hx, hz] = [INNER.hx + off, INNER.hz + off];
  const total = 4 * (hx + hz);
  return Array.from({ length: 18 }, (_, i) => {
    let s = ((i + 0.5) / 18) * total; // bắt đầu từ giữa cạnh Nam, đi sang Đông
    for (const [x, z, dx, dz, len] of [
      [0, hz, 1, 0, hx],
      [hx, hz, 0, -1, hz * 2],
      [hx, -hz, -1, 0, hx * 2],
      [-hx, -hz, 0, 1, hz * 2],
      [-hx, hz, 1, 0, hx],
    ]) {
      if (s <= len) {
        // bo góc theo thành
        const [px, pz] = [x + dx * s, z + dz * s];
        const corner = Math.max(0, Math.abs(px) - hx + 4) > 0 && Math.max(0, Math.abs(pz) - hz + 4) > 0 ? 0.95 : 1;
        return [CX + px * corner, CZ + pz * corner];
      }
      s -= len;
    }
    return [CX, CZ];
  });
})();

// Ngoài thành Ngoại: Đông và Nam là Đầm Cả, Hoàng Giang; Bắc và Tây là ruộng làng
const riverMask = (ang) => {
  const deg = ang / DEG;
  const d = Math.abs(((deg - 45 + 540) % 360) - 180); // cách hướng Đông Nam
  return 1 - ss(88, 104, d);
};

// Công trình lớn đứng trên sân: ô bên dưới là ô chặn, người và quái đều đi vòng. half: nửa bề rộng chỗ chặn (m); dir: hướng mặt tiền
const BUILDINGS = {
  dien_ngu_trieu: { x: CX, z: CZ - 15.5, half: [5.4, 3.6], dir: [0, 1] },
  gieng_ngoc: { x: CX - 31, z: CZ + 44, half: [3.6, 3], dir: [0, 1] },
};
const inBuilding = (x, z) => Object.values(BUILDINGS).some((b) => Math.abs(x - b.x) < b.half[0] && Math.abs(z - b.z) < b.half[1]);

const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x, z, size) => {
  const [u, v] = [x / size, z / size];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [u - i, v - j].map((t) => t * t * (3 - 2 * t));
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
};

const rampart = (d, { wall, high }, crest) => ss(-0.3, 3.2, d) * (1 - ss(wall - 3.2, wall + 0.3, d)) * high * crest;
const ditch = (d, { wall, moat }) => ss(wall - 0.2, wall + 2.1, d) * (1 - ss(wall + moat - 2.1, wall + moat + 0.2, d));

export function coLoaHeight(x, z) {
  const [ang, r] = polar(x, z);
  const dIn = innerDist(x, z);
  const dMid = r - midR(ang);
  const dOut = r - outR(ang);
  const und = (noise(x, z, 17) - 0.5) * 0.5 + (noise(x + 31, z + 19, 8) - 0.5) * 0.2;
  const step = (d, s) => 1 - ss(0, s.wall + s.moat, d);
  // Nền đất cao dần qua từng vòng thành, đỉnh ở thành Nội
  const ground = 0.5 + 0.35 * step(dOut, OUTER) + 0.45 * step(dMid, MID) + 0.6 * step(dIn, INNER) + und * ss(-2, 14, dIn);

  let cut = 1; // 0 = đang ở đường qua cửa thành: không đắp thành, không đào hào
  if (dIn > -6) cut = ss(LANE + 0.2, LANE + 2.6, laneDist(x, z));
  const dStart = Math.hypot(x - START[0], z - START[1]);
  const shore = ss(START_R + 0.4, START_R + 3.4, dStart);

  const crest = 0.9 + noise(x + 7, z + 3, 11) * 0.2; // mặt thành đất mòn lượn nhẹ
  let up = Math.max(rampart(dIn, INNER, 1), rampart(dMid, MID, crest), rampart(dOut, OUTER, crest));
  if (dIn > 0 && dIn < INNER.wall + 3) {
    for (const [bx, bz] of BASTIONS) up = Math.max(up, (INNER.high + 0.75) * (1 - ss(2.5, 4.9, Math.hypot(x - bx, z - bz))));
  }
  const wallMask = Math.max(ss(0, 1.2, dOut) * (1 - ss(OUTER.wall - 1.2, OUTER.wall, dOut)), 0);
  const midDitch = ditch(dMid, MID) * (1 - wallMask);
  const open = ss(OUTER.wall - 0.2, OUTER.wall + 2.1, dOut);
  const beyond = open * Math.max(1 - ss(OUTER.wall + OUTER.moat - 2.1, OUTER.wall + OUTER.moat + 0.2, dOut), riverMask(ang));
  const down = Math.max(ditch(dIn, INNER), midDitch, beyond * shore);
  return lerp(ground + up * cut, BED, down * cut * (1 - ss(1.2, 3, up) * 0.999));
}

export function generateCoLoaMaze(seed, L) {
  const rng = makeRng(seed);
  const { tileSize: ts, mazeW: W, mazeH: H } = L;
  const tiles = new Uint8Array(W * H);
  const wallKind = new Uint8Array(W * H).fill(WALL_KIND_JUNGLE);
  const floorWild = new Uint8Array(W * H);
  const tileOf = (x, z) => Math.floor(z / ts) * W + Math.floor(x / ts);
  const inBand = (d, s) => (d > -0.9 && d < s.wall ? 'wall' : d >= s.wall && d < s.wall + s.moat + 0.9 ? 'moat' : null);

  for (let tz = 0; tz < H; tz++) {
    for (let tx = 0; tx < W; tx++) {
      const k = tz * W + tx;
      const [x, z] = [(tx + 0.5) * ts, (tz + 0.5) * ts];
      const [ang, r] = polar(x, z);
      const dOut = r - outR(ang);
      const bands = [inBand(innerDist(x, z), INNER), inBand(r - midR(ang), MID), inBand(dOut, OUTER)];
      const lane = laneDist(x, z);
      const outside = dOut >= OUTER.wall;
      const onStart = Math.hypot(x - START[0], z - START[1]) < START_R;
      const border = tx < 3 || tz < 3 || tx >= W - 3 || tz >= H - 3;
      const built = inBuilding(x, z);
      const floor = !border && !built && (lane < LANE || onStart || (!outside && !bands.some(Boolean)));
      tiles[k] = floor ? FLOOR : WALL;
      if (!floor && !bands.includes('wall') && (bands.includes('moat') || riverMask(ang) > 0.5)) wallKind[k] = WALL_KIND_ABYSS;
      // Đường lát gạch từ Trấn Nam Môn vào thành Nội, sân thành Nội lát gạch, còn lại là đất cỏ
      const road = Math.abs(x - CX) < 5 && z > CZ + INNER.hz - 4;
      floorWild[k] = floor || built ? (road || lane < LANE ? 15 : innerDist(x, z) < 0 ? 85 : 205) : 235;
    }
  }

  const rooms = [];
  const room = (center, half, kind = 'normal') => {
    const r = {
      id: rooms.length,
      kind,
      tileRect: [center[0] - half[0], center[1] - half[1], center[0] + half[0] - 1, center[1] + half[1] - 1].map((v) => Math.floor(v / ts)),
      center,
      dist: 1,
    };
    rooms.push(r);
    return r;
  };
  const startRoom = room(START, [10, 10], 'start');
  const bossRoom = room([CX, CZ], [INNER.hx - 2, INNER.hz - 2], 'boss');
  const landmarkRoom = room([CX + 20, CZ + 47], [10, 8]);
  room([CX - 20, CZ + 49], [9, 8]);
  room([CX + 47, CZ + 2], [8, 10]);
  room([CX - 46, CZ], [8, 10]);
  room([CX + 2, CZ - 42], [12, 6]);
  for (const deg of [22, 48, 132, 170, 205, 232, 312, 335]) {
    const a = deg * DEG;
    room(at(deg, (midR(a) + MID.wall + MID.moat + outR(a)) / 2), [7, 7]);
  }

  const gate = GATES[0];
  const gateRow = Math.floor(gate.door[1] / ts);
  const gateTiles = [];
  for (let x = CX - LANE + 1; x < CX + LANE; x += ts) gateTiles.push(gateRow * W + Math.floor(x / ts));
  const bossGate = { tiles: gateTiles, center: [CX, (gateRow + 0.5) * ts], dir: [0, 1], halfWidth: LANE };

  // Loang từ chỗ xuất phát: tính quãng đường và kiểm chứng phòng nào cũng tới được
  const closed = new Set(gateTiles);
  const dist = new Int32Array(W * H).fill(-1);
  const queue = [tileOf(...START)];
  dist[queue[0]] = 0;
  for (let h = 0; h < queue.length; h++) {
    for (const s of [1, -1, W, -W]) {
      const n = queue[h] + s;
      if (tiles[n] !== FLOOR || closed.has(n) || dist[n] !== -1) continue;
      dist[n] = dist[queue[h]] + 1;
      queue.push(n);
    }
  }
  for (const r of rooms) {
    const d = dist[tileOf(...r.center)];
    if (r === startRoom) r.dist = 0;
    else if (r === bossRoom) r.dist = 28;
    else if (d > 0) r.dist = Math.max(2, Math.round(d / 6));
    else throw new Error(`Cổ Loa: phòng ${r.id} không có đường tới`);
  }

  const corridorNodes = [];
  const node = ([x, z], extra = {}) => {
    const k = tileOf(x, z);
    if (tiles[k] !== FLOOR || dist[k] < 9) return;
    if (!extra.isAlcove && corridorNodes.some((n) => Math.hypot(n.center[0] - x, n.center[1] - z) < 10.5)) return;
    corridorNodes.push({ i: k % W, j: Math.floor(k / W), dist: Math.max(3, Math.round(dist[k] / 6)), center: [x, z], ...extra });
  };
  for (const g of GATES) if (g.end) node(g.end, { isAlcove: true });
  node(at(84, 59), { isAlcove: true });
  for (let deg = 0; deg < 360; deg += 11) {
    const a = deg * DEG;
    node(at(deg, (midR(a) + MID.wall + MID.moat + outR(a)) / 2));
    let r0 = 20;
    while (innerDist(...at(deg, r0)) < INNER.wall + INNER.moat) r0++;
    node(at(deg, (r0 + midR(a)) / 2));
  }

  const spineXAt = () => CX;
  const toC = ([x, z]) => {
    const l = Math.hypot(CX - x, CZ - z);
    return [(CX - x) / l, (CZ - z) / l];
  };
  return {
    seed,
    biome: 'thanh_co_loa',
    W,
    H,
    tileSize: ts,
    tiles,
    wallKind,
    floorWild,
    rooms,
    startRoom,
    bossRoom,
    landmarkRoom,
    bossGate,
    corridorNodes,
    nodeDist: new Int32Array(rooms.map((r) => r.dist)),
    isPrimeval: true,
    isMythic: true,
    bossCrater: { cx: CX, cz: CZ, radius: 22 },
    landmarkCenter: { x: CX + 22, z: CZ + 48 },
    landmarkDrum: { x: CX - 3.4, z: CZ + 48 },
    bridgeZone: null,
    fortressGate: null,
    ruinedArch: null,
    dragonWaypoints: [START, [CX, CZ + 76], [CX, CZ + 55], bossGate.center, [CX, CZ]],
    spineXAt,
    rng,
    heightAt: coLoaHeight, // địa hình nặn liền: thành, hào, cửa thành nằm chung một mặt đất
    citadel: {
      buildings: BUILDINGS,
      gates: GATES.map((g) => ({ id: g.id, x: g.door[0], z: g.door[1], dir: toC(g.door).map((v) => -v) })),
      bastions: BASTIONS.map(([x, z]) => ({ x, z, dir: toC([x, z]).map((v) => -v) })),
    },
  };
}
