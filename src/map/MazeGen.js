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

export function generateMaze(seed, L) {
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

  // 4) Khoét ô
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

  // 5) Khoảng cách từ phòng xuất phát (BFS trên lưới nút) để chọn phòng boss
  const dist = new Int32Array(nx * nz).fill(-1);
  const q = [[0, 0]];
  dist[0] = 0;
  while (q.length) {
    const [i, j] = q.shift();
    for (const [di, dj] of dirs) {
      const a = i + di;
      const b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      if (dist[ni(a, b)] !== -1 || !isOpen(i, j, a, b)) continue;
      dist[ni(a, b)] = dist[ni(i, j)] + 1;
      q.push([a, b]);
    }
  }

  const ts = L.tileSize;
  for (const r of rooms) {
    const x0 = nodeX(r.i0);
    const z0 = nodeZ(r.j0);
    const x1 = nodeX(r.i0 + r.rw - 1) + c - 1;
    const z1 = nodeZ(r.j0 + r.rh - 1) + c - 1;
    r.tileRect = [x0, z0, x1, z1];
    r.center = [((x0 + x1 + 1) / 2) * ts, ((z0 + z1 + 1) / 2) * ts];
    let best = 0;
    for (let j = r.j0; j < r.j0 + r.rh; j++)
      for (let i = r.i0; i < r.i0 + r.rw; i++) best = Math.max(best, dist[ni(i, j)]);
    r.dist = best;
  }
  const startRoom = rooms[0];
  let bossRoom = rooms[1] || rooms[0];
  for (const r of rooms) if (r !== startRoom && r.dist > bossRoom.dist) bossRoom = r;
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
    corridorNodes,
    nodeDist: dist,
    rng, // tiếp tục dùng cho rải quái, bẫy... để vẫn theo seed
  };
}
