import { makeRng } from '../core/rng.js';

// Sinh mê cung theo seed (GDD 2.1).
// Cách làm: lưới nút (nodes) nối nhau bằng thuật toán "đào ngược" (recursive backtracker)
// cho ra mê cung có đường cụt; sau đó khoét các phòng to, mở thêm vài vòng lặp để
// không phải quay lại đường cũ quá nhiều. Phòng xuất phát ở góc, phòng boss là phòng xa nhất.
//
// Kết quả là lưới ô (tile): 1 = sàn, 0 = tường. Ô (tx, tz) nằm ở tọa độ thế giới
// x từ tx*tileSize tới (tx+1)*tileSize, z tương tự.

export const FLOOR = 1;
export const WALL = 0;

// Bộ sinh địa hình Thung Lũng / Đại Lộ Cổ Đại Hướng Tiến (Nam -> Bắc, rộng 14m-20m) cho Camera Hướng A 15.1m:
// - Phòng xuất phát nằm ở cực Nam (Z lớn), người chơi luôn tiến về hướng Bắc (-Z) thuận theo trục nhìn tự nhiên của Camera 15.1m.
// - Trục chính uốn lượn mềm mại rộng 14m-20m, có khúc thắt qua cầu/khe suối (12m), 3 quảng trường lớn và 4-5 nhánh rẽ Đông/Tây
//   đặt Tinh Anh giữ Ấn Triện, Trống Đồng câu đố và Chum Báu Thẻ Tre.
// - Cuối đại lộ phía Bắc là Cổng Kết Giới quay thẳng mặt về Nam (dir: [0, 1]) dẫn vào Quảng Trường Boss & Cọc Trấn Yểm (26m x 22m).
function generateScenicValley(seed, L) {
  const rng = makeRng(seed);
  const ts = L.tileSize || 2;
  const W = L.valleyW || 48; // 96m bề ngang
  const H = L.valleyH || 86; // 172m chiều sâu Nam -> Bắc
  const tiles = new Uint8Array(W * H);
  const idx = (tx, tz) => tz * W + tx;

  const clampX = (x) => Math.max(2, Math.min(W - 3, Math.round(x)));
  const clampZ = (z) => Math.max(2, Math.min(H - 3, Math.round(z)));

  const fillRect = (x0, z0, x1, z1) => {
    const ax0 = clampX(Math.min(x0, x1));
    const ax1 = clampX(Math.max(x0, x1));
    const az0 = clampZ(Math.min(z0, z1));
    const az1 = clampZ(Math.max(z0, z1));
    for (let z = az0; z <= az1; z++) {
      for (let x = ax0; x <= ax1; x++) tiles[idx(x, z)] = FLOOR;
    }
  };

  const fillDisc = (cx, cz, rx, rz = rx) => {
    const x0 = clampX(Math.floor(cx - rx));
    const x1 = clampX(Math.ceil(cx + rx));
    const z0 = clampZ(Math.floor(cz - rz));
    const z1 = clampZ(Math.ceil(cz + rz));
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / Math.max(1, rx);
        const dz = (z - cz) / Math.max(1, rz);
        if (dx * dx + dz * dz <= 1.05) tiles[idx(x, z)] = FLOOR;
      }
    }
  };

  const midX = Math.floor(W / 2); // 24 (48m)
  const phase = rng.range(0, Math.PI * 2);
  const amp = rng.range(3.5, 5.0);
  // Lượng tử hóa theo từng nhịp 7 ô (14m) để vách thung lũng phẳng đẹp, không răng cưa 1 ô gây thừa trụ đèn & draw-call!
  const spineXAt = (tz) => {
    const qz = Math.round(tz / 7) * 7;
    const u = (qz - 18) / (76 - 18);
    const fadeEnds = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI);
    return Math.round(midX + Math.sin(u * Math.PI * 2.0 + phase) * amp * fadeEnds);
  };

  const rooms = [];
  const addRoom = (x0, z0, x1, z1, kind = 'normal', dist = 1) => {
    const rx0 = clampX(x0);
    const rz0 = clampZ(z0);
    const rx1 = clampX(x1);
    const rz1 = clampZ(z1);
    fillRect(rx0, rz0, rx1, rz1);
    const r = {
      id: rooms.length,
      kind,
      tileRect: [rx0, rz0, rx1, rz1],
      center: [((rx0 + rx1 + 1) / 2) * ts, ((rz0 + rz1 + 1) / 2) * ts],
      dist,
    };
    rooms.push(r);
    return r;
  };

  // 1) Sân xuất phát phía Nam (rộng 18m x 14m, tz: 74..80)
  const startRoom = addRoom(midX - 4, 74, midX + 4, 80, 'start', 0);

  // 2) Quảng trường Boss & Cọc Trấn Yểm phía Bắc (rộng 24m x 20m, tz: 4..13)
  const bossRoom = addRoom(midX - 6, 4, midX + 5, 13, 'boss', 14);

  // Tường chắn ngang phía Nam phòng Boss ở tz = 14..15, chỉ chừa đúng Cổng Kết Giới ở giữa (rộng 8m = 4 ô)
  const gateW = 4;
  const gx0 = midX - Math.floor(gateW / 2);
  const gateTiles = [];
  for (let z = 14; z <= 15; z++) {
    for (let x = gx0; x < gx0 + gateW; x++) {
      tiles[idx(x, z)] = FLOOR;
      gateTiles.push(idx(x, z));
    }
  }
  const bossGate = {
    tiles: gateTiles,
    center: [(gx0 + gateW / 2) * ts, 15 * ts],
    dir: [0, 1], // Cổng và Boss quay thẳng mặt về hướng Nam (+Z) đón người chơi!
    halfWidth: (gateW * ts) / 2,
  };

  // Tiền sảnh trước cổng Boss (tz: 16..20, rộng 18m)
  fillRect(midX - 4, 16, midX + 3, 20);

  // 3) Trục Đại lộ / Thung lũng chính nối từ Nam (tz=74) lên Tiền sảnh Bắc (tz=19), rộng 16m-20m (bán kính 4..5 ô = 8..10 ô = 16m..20m)
  // Ở giữa map (tz=45..48) thu nhẹ thành Cầu Đá / Cầu Tre rộng 12m (6 ô) để tạo điểm nhấn cảnh quan sông suối / vực mây!
  const spineNodes = [];
  for (let tz = 73; tz >= 19; tz--) {
    const cx = tz <= 22 ? midX : spineXAt(tz);
    const isBridge = tz >= 45 && tz <= 48;
    const halfTiles = isBridge ? 3 : tz % 14 < 5 ? 5 : 4; // 12m trên cầu, 16m-20m dọc thung lũng
    fillRect(cx - halfTiles, tz, cx + halfTiles - 1, tz);
    if (tz % 5 === 0 && tz <= 68 && tz >= 22) {
      const d = Math.max(2, Math.round((75 - tz) / 4));
      spineNodes.push({
        i: cx,
        j: tz,
        dist: d,
        center: [(cx + 0.5) * ts, (tz + 0.5) * ts],
      });
    }
  }

  // 4) Mở 5 Quảng trường phụ & Nhánh rẽ Khám phá Đông / Tây (cho 3 Tinh Anh + Trống Đồng + Hũ Kho Báu)
  const branchConfigs = [
    { tz: 63, side: -1, len: 10, rad: 4, isRoom: false, dist: 4 },
    { tz: 56, side: 1, len: 11, rad: 4, isRoom: true, dist: 5 },
    { tz: 41, side: -1, len: 11, rad: 5, isRoom: true, dist: 8 },
    { tz: 33, side: 1, len: 11, rad: 4, isRoom: true, dist: 10 },
    { tz: 25, side: -1, len: 10, rad: 4, isRoom: true, dist: 12 },
    { tz: 26, side: 1, len: 9, rad: 3, isRoom: false, dist: 11 },
  ];

  const corridorNodes = [...spineNodes];
  for (const b of branchConfigs) {
    const sx = spineXAt(b.tz);
    const ex = clampX(sx + b.side * b.len);
    // Hành lang nhánh rộng 10m (5 ô) nối từ đại lộ ra thánh địa bên sườn
    fillRect(Math.min(sx, ex), b.tz - 2, Math.max(sx, ex), b.tz + 2);
    const midBx = Math.round((sx + ex) * 0.5);
    corridorNodes.push({
      i: midBx,
      j: b.tz,
      dist: b.dist,
      center: [(midBx + 0.5) * ts, (b.tz + 0.5) * ts],
    });

    if (b.isRoom) {
      addRoom(ex - b.rad, b.tz - b.rad, ex + b.rad, b.tz + b.rad, 'normal', b.dist + 1);
    } else {
      // Hốc cụt cảnh quan dành riêng cho Trống Đồng & Hũ Kho Báu Thẻ Tre!
      fillDisc(ex, b.tz, 3.4, 3.4);
      corridorNodes.push({
        i: ex,
        j: b.tz,
        dist: b.dist + 2,
        center: [(ex + 0.5) * ts, (b.tz + 0.5) * ts],
      });
    }
  }

  // Bảo đảm viền tường bao 2 ô ngoài cùng luôn khép kín tuyệt đối và hàng tường phòng Boss ở tz=14..15 chỉ mở đúng bossGate
  for (let z = 14; z <= 15; z++) {
    for (let x = 0; x < W; x++) {
      if (x < gx0 || x >= gx0 + gateW) tiles[idx(x, z)] = WALL;
    }
  }
  for (let x = 0; x < W; x++) {
    tiles[idx(x, 0)] = tiles[idx(x, 1)] = WALL;
    tiles[idx(x, H - 1)] = tiles[idx(x, H - 2)] = WALL;
  }
  for (let z = 0; z < H; z++) {
    tiles[idx(0, z)] = tiles[idx(1, z)] = WALL;
    tiles[idx(W - 1, z)] = tiles[idx(W - 2, z)] = WALL;
  }

  return {
    seed,
    W,
    H,
    tileSize: ts,
    tiles,
    rooms,
    startRoom,
    bossRoom,
    bossGate,
    corridorNodes,
    nodeDist: new Int32Array(rooms.length).fill(1),
    isValley: true,
    bridgeZ: 46.5 * ts,
    spineXAt: (worldZ) => (spineXAt(Math.round(worldZ / ts)) + 0.5) * ts,
    rng,
  };
}

export function generateMaze(seed, L) {
  if (L.generator === 'scenic_valley') return generateScenicValley(seed, L);
  const rng = makeRng(seed);
  const [nx, nz] = L.nodes;
  const c = L.corridorTiles;
  const w = L.wallTiles;
  const step = c + w;
  const W = nx * step + w;
  const H = nz * step + w;
  const tiles = new Uint8Array(W * H); // mặc định tường

  const idx = (tx, tz) => tz * W + tx;
  const fillRect = (x0, z0, x1, z1) => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) tiles[idx(x, z)] = FLOOR;
  };
  // Ô góc trên-trái phần trong của nút (i, j)
  const nodeX = (i) => i * step + w;
  const nodeZ = (j) => j * step + w;

  // open[i][j] = các hướng đã mở: bit 1 = phải (+x), bit 2 = xuống (+z)
  const openR = new Uint8Array(nx * nz);
  const openD = new Uint8Array(nx * nz);
  const ni = (i, j) => j * nx + i;

  function openBetween(i, j, i2, j2) {
    if (i2 < i || j2 < j) return openBetween(i2, j2, i, j);
    if (i2 === i + 1) openR[ni(i, j)] = 1;
    else openD[ni(i, j)] = 1;
  }
  function isOpen(i, j, i2, j2) {
    if (i2 < i || j2 < j) return isOpen(i2, j2, i, j);
    return i2 === i + 1 ? openR[ni(i, j)] === 1 : openD[ni(i, j)] === 1;
  }

  // 1) Mê cung cơ bản
  const visited = new Uint8Array(nx * nz);
  const stack = [[0, 0]];
  visited[0] = 1;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const options = [];
    for (const [di, dj] of dirs) {
      const a = i + di;
      const b = j + dj;
      if (a >= 0 && b >= 0 && a < nx && b < nz && !visited[ni(a, b)]) options.push([a, b]);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [a, b] = rng.pick(options);
    openBetween(i, j, a, b);
    visited[ni(a, b)] = 1;
    stack.push([a, b]);
  }

  // 2) Phòng: phòng đầu tiên ở góc trên-trái làm phòng xuất phát
  const rooms = [];
  const roomOf = new Int16Array(nx * nz).fill(-1);
  const wantRooms = rng.int(L.rooms[0], L.rooms[1]);
  const [rMin, rMax] = L.roomNodes;
  function tryRoom(i0, j0, rw, rh) {
    if (i0 < 0 || j0 < 0 || i0 + rw > nx || j0 + rh > nz) return false;
    // cách phòng khác ít nhất 1 nút
    for (let j = j0 - 1; j <= j0 + rh; j++)
      for (let i = i0 - 1; i <= i0 + rw; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
        if (roomOf[ni(i, j)] !== -1) return false;
      }
    const id = rooms.length;
    for (let j = j0; j < j0 + rh; j++)
      for (let i = i0; i < i0 + rw; i++) {
        roomOf[ni(i, j)] = id;
        if (i + 1 < i0 + rw) openBetween(i, j, i + 1, j);
        if (j + 1 < j0 + rh) openBetween(i, j, i, j + 1);
      }
    rooms.push({ id, i0, j0, rw, rh });
    return true;
  }
  tryRoom(0, 0, 2, 2);
  for (let tries = 0; tries < 400 && rooms.length < wantRooms; tries++) {
    const rw = rng.int(rMin, rMax);
    const rh = rng.int(rMin, rMax);
    tryRoom(rng.int(0, nx - rw), rng.int(0, nz - rh), rw, rh);
  }

  // 3) Mở thêm vòng lặp
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (i + 1 < nx && !isOpen(i, j, i + 1, j) && rng.chance(L.loopChance)) openBetween(i, j, i + 1, j);
      if (j + 1 < nz && !isOpen(i, j, i, j + 1) && rng.chance(L.loopChance)) openBetween(i, j, i, j + 1);
    }

  // 4) Khoảng cách từ phòng xuất phát (BFS trên lưới nút) để chọn phòng boss: phòng xa nhất
  function bfs(blockedRoom = -2) {
    const d = new Int32Array(nx * nz).fill(-1);
    const q = [[0, 0]];
    d[0] = 0;
    while (q.length) {
      const [i, j] = q.shift();
      for (const [di, dj] of dirs) {
        const a = i + di;
        const b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        if (d[ni(a, b)] !== -1 || roomOf[ni(a, b)] === blockedRoom || !isOpen(i, j, a, b)) continue;
        d[ni(a, b)] = d[ni(i, j)] + 1;
        q.push([a, b]);
      }
    }
    return d;
  }
  const roomDist = (r, d) => {
    let best = 0;
    for (let j = r.j0; j < r.j0 + r.rh; j++)
      for (let i = r.i0; i < r.i0 + r.rw; i++) best = Math.max(best, d[ni(i, j)]);
    return best;
  };
  const dist0 = bfs();
  const startRoom = rooms[0];
  let bossRoom = rooms[1] || rooms[0];
  for (const r of rooms) if (r !== startRoom && roomDist(r, dist0) > roomDist(bossRoom, dist0)) bossRoom = r;

  // 5) Phòng boss chỉ chừa 1 cửa (chỗ đặt kết giới), các lối khác xây kín
  const gateNode = bossRoom === startRoom ? null : sealBossRoom();
  function sealBossRoom() {
    // Khu nào chỉ đi được xuyên qua phòng boss thì mở lối khác cho khu đó
    for (let guard = 0; guard < nx * nz; guard++) {
      const d = bfs(bossRoom.id);
      let fixed = false;
      for (let j = 0; j < nz && !fixed; j++)
        for (let i = 0; i < nx && !fixed; i++) {
          if (d[ni(i, j)] !== -1 || roomOf[ni(i, j)] === bossRoom.id) continue;
          for (const [di, dj] of dirs) {
            const a = i + di;
            const b = j + dj;
            if (a < 0 || b < 0 || a >= nx || b >= nz || d[ni(a, b)] === -1) continue;
            openBetween(i, j, a, b);
            fixed = true;
            break;
          }
        }
      if (!fixed) break;
    }
    const d = bfs(bossRoom.id);
    const doors = [];
    for (let j = bossRoom.j0; j < bossRoom.j0 + bossRoom.rh; j++)
      for (let i = bossRoom.i0; i < bossRoom.i0 + bossRoom.rw; i++)
        for (const [di, dj] of dirs) {
          const a = i + di;
          const b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
          if (roomOf[ni(a, b)] === bossRoom.id || !isOpen(i, j, a, b)) continue;
          doors.push({ i, j, di, dj, dist: d[ni(a, b)] });
        }
    // Ưu tiên cửa quay về phía camera (+x, +z) để luôn nhìn rõ kết giới, rồi tới cửa gần hơn
    const front = (k) => (k.di + k.dj > 0 ? 0 : 1);
    doors.sort((p, q) => front(p) - front(q) || p.dist - q.dist);
    for (const k of doors.slice(1)) {
      if (k.di) openR[ni(Math.min(k.i, k.i + k.di), k.j)] = 0;
      else openD[ni(k.i, Math.min(k.j, k.j + k.dj))] = 0;
    }
    return doors[0];
  }

  // 6) Khoét ô
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = nodeX(i);
      const z = nodeZ(j);
      fillRect(x, z, x + c - 1, z + c - 1);
      if (openR[ni(i, j)]) fillRect(x + c, z, x + c + w - 1, z + c - 1);
      if (openD[ni(i, j)]) fillRect(x, z + c, x + c - 1, z + c + w - 1);
      // trong phòng: lấp cả cột tường ở góc giữa 4 nút cho phòng trống trơn
      const r = roomOf[ni(i, j)];
      if (r !== -1 && i + 1 < nx && j + 1 < nz && roomOf[ni(i + 1, j + 1)] === r) {
        fillRect(x + c, z + c, x + c + w - 1, z + c + w - 1);
      }
    }

  const dist = bfs();
  const ts = L.tileSize;
  for (const r of rooms) {
    const x0 = nodeX(r.i0);
    const z0 = nodeZ(r.j0);
    const x1 = nodeX(r.i0 + r.rw - 1) + c - 1;
    const z1 = nodeZ(r.j0 + r.rh - 1) + c - 1;
    r.tileRect = [x0, z0, x1, z1];
    r.center = [((x0 + x1 + 1) / 2) * ts, ((z0 + z1 + 1) / 2) * ts];
    r.dist = roomDist(r, dist);
  }
  // Cửa phòng boss: các ô nằm giữa phòng và hành lang, tâm cửa, hướng ra ngoài
  let bossGate = null;
  if (gateNode) {
    const { i, j, di, dj } = gateNode;
    const x0 = di > 0 ? nodeX(i) + c : di < 0 ? nodeX(i) - w : nodeX(i);
    const z0 = dj > 0 ? nodeZ(j) + c : dj < 0 ? nodeZ(j) - w : nodeZ(j);
    const gw = di ? w : c;
    const gh = dj ? w : c;
    const gateTiles = [];
    for (let z = z0; z < z0 + gh; z++) for (let x = x0; x < x0 + gw; x++) gateTiles.push(idx(x, z));
    bossGate = {
      tiles: gateTiles,
      center: [(x0 + gw / 2) * ts, (z0 + gh / 2) * ts],
      dir: [di, dj],
      halfWidth: (c * ts) / 2,
    };
  }
  startRoom.kind = 'start';
  bossRoom.kind = 'boss';
  for (const r of rooms) if (!r.kind) r.kind = 'normal';

  // Các nút hành lang (không thuộc phòng) để rải quái
  const corridorNodes = [];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      if (roomOf[ni(i, j)] === -1)
        corridorNodes.push({
          i,
          j,
          dist: dist[ni(i, j)],
          center: [(nodeX(i) + c / 2) * ts, (nodeZ(j) + c / 2) * ts],
        });

  return {
    seed,
    W,
    H,
    tileSize: ts,
    tiles,
    rooms,
    startRoom,
    bossRoom,
    bossGate,
    corridorNodes,
    nodeDist: dist,
    rng, // tiếp tục dùng cho rải quái, bẫy... để vẫn theo seed
  };
}
