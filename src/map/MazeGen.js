import { makeRng } from '../core/rng.js';
import { generateCoLoaMaze } from './CoLoaLayout.js';

// Sinh mê cung theo seed (GDD 2.1).
// Cách làm: lưới nút (nodes) nối nhau bằng thuật toán "đào ngược" (recursive backtracker)
// cho ra mê cung có đường cụt; sau đó khoét các phòng to, mở thêm vài vòng lặp để
// không phải quay lại đường cũ quá nhiều. Phòng xuất phát ở góc, phòng boss là phòng xa nhất.
//
// Kết quả là lưới ô (tile): 1 = sàn, 0 = tường. Ô (tx, tz) nằm ở tọa độ thế giới
// x từ tx*tileSize tới (tx+1)*tileSize, z tương tự.

export const FLOOR = 1;
export const WALL = 0;

// Phân loại vách chắn cho quần thể Mê Cung Phế Tích đan xen Rừng Già Hoang Dã (1A):
// - WALL_KIND_HIGH (1): Tường thành cổ gạch nung / đá ong cao thấp gập ghềnh tự nhiên (1.9m - 3.1m).
// - WALL_KIND_LOW (2): Đoạn thành cổ sập lở thấp (0.55m - 1.15m) phủ rêu & rễ cây, nhìn xuyên sang nhánh rừng bên kia.
// - WALL_KIND_JUNGLE (3): Rừng nguyên sinh hoang dã KHÔNG xây tường gạch — chỉ có bờ đất rễ đa, bụi rậm & đại thụ tối thẳm.
// - WALL_KIND_ABYSS (4): Vực sương tử khí đen sâu quanh Tử Địa Huyệt Boss — hoàn toàn lộ thiên, không có tường hộp che khuất.
export const WALL_KIND_HIGH = 1;
export const WALL_KIND_LOW = 2;
export const WALL_KIND_JUNGLE = 3;
export const WALL_KIND_ABYSS = 4;

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function fbm2(x, z) {
  const noise = (u, v) => {
    const ix = Math.floor(u);
    const iz = Math.floor(v);
    const fx = u - ix;
    const fz = v - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz;
  };
  return noise(x * 0.08, z * 0.08) * 0.6 + noise(x * 0.19 + 17.3, z * 0.19 + 9.1) * 0.4;
}

// Quần thể Mê Cung Phế Tích đan xen Rừng Già Nguyên Sinh Cúc Phương (240m x 240m — Phương án 1A):
function generatePrimevalRuinMaze(seed, L) {
  const rng = makeRng(seed);
  const ts = L.tileSize || 2;
  const W = L.mazeW || 120; // 240m
  const H = L.mazeH || 120; // 240m
  const tiles = new Uint8Array(W * H); // mặc định WALL (0)
  const wallKind = new Uint8Array(W * H).fill(WALL_KIND_JUNGLE);
  const floorWild = new Uint8Array(W * H).fill(180);
  const idx = (tx, tz) => tz * W + tx;

  const inBounds = (tx, tz, pad = 3) => tx >= pad && tz >= pad && tx < W - pad && tz < H - pad;

  const carveDisc = (cx, cz, radTiles, wildVal = null) => {
    const rCeil = Math.ceil(radTiles + 1);
    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const tx = Math.round(cx + dx);
        const tz = Math.round(cz + dz);
        if (!inBounds(tx, tz, 3)) continue;
        const n = (fbm2(tx * 1.4, tz * 1.4) - 0.5) * 0.85;
        if (Math.hypot(dx, dz) <= radTiles + n) {
          const k = idx(tx, tz);
          tiles[k] = FLOOR;
          if (wildVal !== null) floorWild[k] = wildVal;
        }
      }
    }
  };

  const carveRect = (x0, z0, x1, z1, wildVal = 20) => {
    const ax0 = Math.max(3, Math.min(W - 4, Math.round(Math.min(x0, x1))));
    const ax1 = Math.max(3, Math.min(W - 4, Math.round(Math.max(x0, x1))));
    const az0 = Math.max(3, Math.min(H - 4, Math.round(Math.min(z0, z1))));
    const az1 = Math.max(3, Math.min(H - 4, Math.round(Math.max(z0, z1))));
    for (let tz = az0; tz <= az1; tz++) {
      for (let tx = ax0; tx <= ax1; tx++) {
        const k = idx(tx, tz);
        tiles[k] = FLOOR;
        floorWild[k] = wildVal;
      }
    }
  };

  // Khoét đường mòn rừng già uốn lượn tự nhiên giữa hai điểm (xóa bỏ hành lang thẳng cứng nhắc)
  const carveWindingPath = (ax, az, bx, bz, halfWidthTiles, wobbleAmp, wildStart, wildEnd, sampleNodes = null) => {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(12, Math.ceil(dist * 1.5));
    const nx = -(bz - az) / Math.max(1, dist);
    const nz = (bx - ax) / Math.max(1, dist);
    const phase = rng.range(0, Math.PI * 2);
    const freq = rng.range(1.5, 2.6);
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const env = Math.sin(u * Math.PI);
      const sway = Math.sin(u * Math.PI * freq + phase) * wobbleAmp * env;
      const px = ax + (bx - ax) * u + nx * sway;
      const pz = az + (bz - az) * u + nz * sway;
      const wPulse = halfWidthTiles + Math.sin(u * Math.PI * 3.1 + phase) * 0.45 * env;
      const wv = Math.round(wildStart + (wildEnd - wildStart) * u);
      carveDisc(px, pz, Math.max(2.1, wPulse), wv);
      if (sampleNodes && s > 2 && s < steps - 2 && s % 9 === 0) {
        sampleNodes.push([Math.round(px), Math.round(pz)]);
      }
    }
  };

  const rooms = [];
  const registerRoom = (cx, cz, rx, rz, kind = 'normal', isOrganic = true, wildVal = 120) => {
    if (isOrganic) {
      for (let dz = -rz - 2; dz <= rz + 2; dz++) {
        for (let dx = -rx - 2; dx <= rx + 2; dx++) {
          const tx = Math.round(cx + dx);
          const tz = Math.round(cz + dz);
          if (!inBounds(tx, tz, 3)) continue;
          const jitter = (fbm2(tx * 1.1 + 31, tz * 1.1 + 17) - 0.5) * 0.24;
          const norm = Math.hypot(dx / rx, dz / rz);
          if (norm <= 1.0 + jitter) {
            const k = idx(tx, tz);
            tiles[k] = FLOOR;
            floorWild[k] = wildVal;
          }
        }
      }
    } else {
      carveRect(cx - rx, cz - rz, cx + rx, cz + rz, wildVal);
    }
    const r = {
      id: rooms.length,
      kind,
      tileRect: [Math.round(cx - rx), Math.round(cz - rz), Math.round(cx + rx), Math.round(cz + rz)],
      center: [(cx + 0.5) * ts, (cz + 0.5) * ts],
      dist: 1,
    };
    rooms.push(r);
    return r;
  };

  // 1) Tiền Đồn Rừng Sâu (Đông Nam — Điểm xuất phát: nền đất đá hoang vu, chỉ còn vương vài mảng gạch vỡ vụn bị bùn rêu lấp gần hết)
  const startRoom = registerRoom(99, 99, 6.2, 6.2, 'start', true, 168);

  // 2) TỬ ĐỊA HUYỆT TRẤN YỂM (Tây Bắc — Tế đàn cổ sụt lún lộ thiên khổng lồ đường kính 46m = bán kính 11.5 ô, KHÔNG TƯỜNG HỘP!)
  const bossCx = 25;
  const bossCz = 23;
  const bossRad = 11.5; // 46m đường kính rộng mênh mông!
  const bossRoom = registerRoom(bossCx, bossCz, 11, 11, 'boss', true, 205);
  carveDisc(bossCx, bossCz, bossRad, 198);

  // 3) Các khu vực & bãi săn mở rộng thoáng tầm nhìn khắp bản đồ 240m x 240m (trảng rừng, gò đá cao & thung lũng trũng):
  // - Quảng trường Trung Tâm: Hố Cổ Trống Đồng Chìm (Thung lũng trũng giữa rừng)
  const plazaDrum = registerRoom(64, 66, 10.2, 10.2, 'normal', true, 178);
  // - 3 Bãi săn lớn / Hang ổ của 3 Tinh Anh ở 3 tầng độ cao khác nhau:
  const lairWestJungle = registerRoom(27, 88, 9.6, 9.6, 'normal', true, 250); // Thung lũng trũng Tây Nam
  const lairEastCitadel = registerRoom(92, 34, 9.4, 9.4, 'normal', true, 162); // Gò Đồn Cổ cao Đông Bắc
  const lairNorthHollow = registerRoom(58, 28, 9.6, 9.0, 'normal', true, 240);  // Đài Cao Vọng Lâm phía Bắc
  // - 4 Trảng rừng / Bãi săn mở trung gian:
  const ruinCrossSE = registerRoom(82, 82, 7.6, 7.6, 'normal', true, 182);    // Bãi Đá Rêu Đông Nam
  const ruinCourtyardE = registerRoom(96, 64, 8.2, 8.2, 'normal', true, 174); // Sườn Đồi Phế Tích phía Đông
  const swampGladeSW = registerRoom(56, 98, 9.2, 8.4, 'normal', true, 248);   // Trảng Đầm Trũng phía Nam
  const banyanCrossNW = registerRoom(44, 54, 8.4, 8.4, 'normal', true, 235);  // Gò Rễ Đa Tây Bắc

  const rawSamples = [];

  // A. Khu Phía Đông & Đông Nam: mở rộng đường mòn & triền đồi (13m-15m) để tầm nhìn bãi quái thoáng đãng
  carveWindingPath(99, 93, 82, 82, 3.3, 1.9, 168, 190, rawSamples);
  carveWindingPath(82, 82, 82, 65, 3.2, 2.1, 185, 195, rawSamples);
  carveWindingPath(82, 65, 96, 64, 3.2, 1.8, 190, 175, rawSamples);

  // Tuyến đường mòn sỏi đá phía Đông leo lên Gò Đồn Cổ Đông Bắc + nhánh xuống Hố Trống Đồng
  carveWindingPath(96, 58, 92, 34, 3.25, 2.6, 178, 165, rawSamples);
  carveWindingPath(82, 66, 66, 66, 3.35, 2.0, 190, 178, rawSamples);

  // Lối vòng Đông Nam băng qua hốc đá rừng già
  carveWindingPath(99, 86, 96, 68, 3.0, 2.5, 185, 195, rawSamples);

  // B. Khu Rừng Già Nguyên Sinh & Thung Lũng Trũng (Tây Nam & Tây — bãi săn rộng mở)
  carveWindingPath(93, 99, 56, 98, 3.4, 4.2, 185, 248, rawSamples);
  carveWindingPath(82, 85, 56, 96, 3.1, 3.5, 195, 245, rawSamples);
  carveWindingPath(56, 98, 27, 88, 3.4, 4.6, 248, 255, rawSamples);
  carveWindingPath(56, 92, 64, 72, 3.3, 3.2, 242, 185, rawSamples);
  carveWindingPath(27, 81, 44, 54, 3.35, 4.8, 255, 235, rawSamples);

  // C. Các tuyến đường xuyên tâm thoáng rộng nối 4 ngả cao-thấp
  carveWindingPath(58, 64, 44, 54, 3.35, 2.8, 185, 235, rawSamples);
  carveWindingPath(64, 58, 58, 28, 3.35, 3.8, 185, 240, rawSamples);
  carveWindingPath(86, 34, 58, 28, 3.2, 3.6, 170, 238, rawSamples);
  carveWindingPath(72, 60, 88, 40, 3.0, 3.2, 192, 172, rawSamples);
  carveWindingPath(44, 50, 56, 31, 3.1, 2.8, 232, 242, rawSamples);

  // D. 4 Ngõ cụt bí ẩn sâu trong hốc đá rừng già (cho Trống Đồng câu đố, Hũ Kho Báu Thẻ Tre và Bẫy cổ!)
  const secretAlcoves = [
    { from: [96, 64], to: [110, 63], wild: 175 }, // Hốc tường đổ phía Đông
    { from: [56, 98], to: [45, 111], wild: 252 }, // Hốc rễ đa cổ thụ cực Nam
    { from: [27, 88], to: [13, 98], wild: 255 },  // Hang sâu rừng rậm Tây Nam
    { from: [92, 34], to: [108, 20], wild: 168 }, // Nền tháp canh sập Đông Bắc
  ];
  for (const al of secretAlcoves) {
    carveWindingPath(al.from[0], al.from[1], al.to[0], al.to[1], 2.3, 2.0, al.wild, al.wild, rawSamples);
    carveDisc(al.to[0], al.to[1], 3.8, al.wild);
    rawSamples.push([al.to[0], al.to[1]]);
  }

  // E. ĐẠI LỘ TỬ KHÍ & CỔNG THÀNH ĐÁ ONG SẬP dẫn vào TỬ ĐỊA HUYỆT BOSS (tx = 25, tz = 35..50)
  // Nối từ cả Ngã tư Rễ Đa Tây Bắc (44, 54) và Hốc Rừng Bắc (58, 28) hội tụ về Tiền Sảnh Huyệt Boss (25, 45)
  carveDisc(25, 45, 5.6, 195); // Tiền sảnh đất đá trước cổng kết giới
  carveWindingPath(44, 54, 25, 46, 2.8, 2.2, 232, 195, rawSamples);
  carveWindingPath(53, 28, 28, 44, 2.6, 3.0, 240, 195, rawSamples);
  // Cầu đá cổ bắc qua vực sương đen vào Cổng Huyệt Boss (tz = 37..43, rộng 8m = 4 ô)
  carveRect(23, 37, 26, 44, 150);

  // Khép kín tuyệt đối vành đai vực sương quanh Tử Địa Huyệt Boss (bán kính 11.8..14.6 ô quanh (25, 23)),
  // CHỈ mở duy nhất Cổng Kết Giới ở phía Nam (tx = 23..26, tz = 35..36)!
  for (let tz = 4; tz <= 40; tz++) {
    for (let tx = 4; tx <= 43; tx++) {
      const d = Math.hypot(tx - bossCx, tz - bossCz);
      if (d > bossRad && d <= bossRad + 3.2) {
        tiles[idx(tx, tz)] = WALL;
        wallKind[idx(tx, tz)] = WALL_KIND_ABYSS;
      }
    }
  }

  const gateTiles = [];
  // Tới hàng 37: vành vực ở trên dày 3,2 ô nên lấp luôn hàng này, thiếu nó thì cầu đá bị cắt, không vào được phòng boss
  for (let tz = 34; tz <= 37; tz++) {
    for (let tx = 23; tx <= 26; tx++) {
      const k = idx(tx, tz);
      tiles[k] = FLOOR;
      floorWild[k] = 85;
      if (tz === 35) gateTiles.push(k);
    }
  }
  const bossGate = {
    tiles: gateTiles,
    center: [25 * ts, 35.5 * ts],
    dir: [0, 1], // Quay mặt về phía Nam (+Z) đón người chơi bước qua Cầu Đá Tử Khí (dày đúng 1 hàng ô để SealQuest nhận diện mở ấn mượt!)
    halfWidth: 4.0,
  };

  // Bảo đảm viền biên ngoài cùng 3 ô luôn khép kín tuyệt đối
  for (let x = 0; x < W; x++) {
    for (let p = 0; p < 3; p++) {
      tiles[idx(x, p)] = WALL;
      tiles[idx(x, H - 1 - p)] = WALL;
    }
  }
  for (let z = 0; z < H; z++) {
    for (let p = 0; p < 3; p++) {
      tiles[idx(p, z)] = WALL;
      tiles[idx(W - 1 - p, z)] = WALL;
    }
  }

  // F. Phân loại chất liệu Vách Chắn (wallKind) theo vùng không gian để XÓA SẠCH cảnh bờ tường lặp đi lặp lại:
  // - Vòng quanh Tử Địa Huyệt Boss & Cầu Đá Tử Khí: Vực Sương Đen Lộ Thiên (WALL_KIND_ABYSS — không tường chắn mắt!)
  // - Nửa Tây / Tây Nam / Rừng Bắc & Viền Rừng Ngoài: Rừng Già Nguyên Sinh Rễ Đa (WALL_KIND_JUNGLE — không tường gạch!)
  // - Nửa Đông Nam / Đông Bắc (Khu Phế Tích Thành Cổ): Tường thành gạch nung cao thấp (WALL_KIND_HIGH) xen mảng sập lở thấp (WALL_KIND_LOW)
  for (let tz = 0; tz < H; tz++) {
    for (let tx = 0; tx < W; tx++) {
      const k = idx(tx, tz);
      if (tiles[k] === FLOOR) continue;

      const dBoss = Math.hypot(tx - bossCx, tz - bossCz);
      const nearBridge = tz >= 34 && tz <= 43 && tx >= 18 && tx <= 32;
      if (dBoss <= bossRad + 4.5 || nearBridge) {
        wallKind[k] = WALL_KIND_ABYSS;
        continue;
      }

      // Tính độ "Thành cổ" (ruinScore) dựa trên vị trí địa lý + nhiễu FBM hữu cơ:
      // Khu Đông Nam (start), Đông, Đông Bắc và quanh rìa Đông Quảng trường Trống Đồng là phế tích gạch đá ong;
      // Khu Tây, Tây Nam, Bắc và rìa ngoài bản đồ bị rừng già Cúc Phương nuốt trọn!
      const edgeDist = Math.min(tx, tz, W - 1 - tx, H - 1 - tz);
      if (edgeDist < 5) {
        wallKind[k] = WALL_KIND_JUNGLE;
        continue;
      }
      const n1 = fbm2(tx * 0.72, tz * 0.72);
      const n2 = fbm2(tx * 1.85 + 41, tz * 1.85 + 19);
      // Bỏ phần lớn tường gạch: chỉ giữ lại một vài cụm phế tích gạch đá ong đổ vỡ lác đác quanh đồn cổ & quảng trường,
      // còn >84% vách chắn toàn bản đồ là gờ đất đá vôi hoang vu & rễ đại thụ (WALL_KIND_JUNGLE)!
      const nearRemnant =
        Math.hypot(tx - 99, tz - 99) < 11 ||
        Math.hypot(tx - 94, tz - 64) < 10 ||
        Math.hypot(tx - 92, tz - 34) < 11 ||
        Math.hypot(tx - 64, tz - 66) < 12;

      if (!nearRemnant || n1 < 0.62) {
        wallKind[k] = WALL_KIND_JUNGLE;
      } else if (n2 < 0.82) {
        // Hạ thấp phần lớn vách ngăn giữa các bãi săn để đứng trên gò cao nhìn thoáng sang bãi quái tầng dưới
        wallKind[k] = WALL_KIND_LOW;
      } else {
        wallKind[k] = WALL_KIND_HIGH;
      }
    }
  }

  // Làm mượt chuyển tiếp floorWild giữa gạch vỡ và đất bùn rừng sâu để không có ranh giới cắt gắt
  const smoothedWild = new Uint8Array(W * H);
  for (let tz = 1; tz < H - 1; tz++) {
    for (let tx = 1; tx < W - 1; tx++) {
      let sum = 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) sum += floorWild[idx(tx + dx, tz + dz)];
      }
      const jitter = (fbm2(tx * 1.7, tz * 1.7) - 0.5) * 55;
      smoothedWild[idx(tx, tz)] = Math.max(0, Math.min(255, Math.round(sum / 9 + jitter)));
    }
  }

  // G. BFS trên lưới ô thực tế (chặn cổng Boss) để kiểm chứng kết nối 100% và tính khoảng cách chuẩn cho mọi Room & Node
  const gateSet = new Set(gateTiles);
  const tileDist = new Int32Array(W * H).fill(-1);
  const startTx = Math.round(startRoom.center[0] / ts);
  const startTz = Math.round(startRoom.center[1] / ts);
  const q = [idx(startTx, startTz)];
  tileDist[q[0]] = 0;
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    const cx = cur % W;
    const cz = (cur / W) | 0;
    const cd = tileDist[cur];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 1 || nz < 1 || nx >= W - 1 || nz >= H - 1) continue;
      const nk = idx(nx, nz);
      if (tiles[nk] !== FLOOR || gateSet.has(nk) || tileDist[nk] !== -1) continue;
      // Tránh xuyên vào lòng phòng Boss khi cổng chưa mở
      if (Math.hypot(nx - bossCx, nz - bossCz) <= bossRad + 0.5) continue;
      tileDist[nk] = cd + 1;
      q.push(nk);
    }
  }

  for (const r of rooms) {
    if (r === startRoom) {
      r.dist = 0;
      continue;
    }
    if (r === bossRoom) {
      r.dist = 30;
      continue;
    }
    const rtx = Math.round(r.center[0] / ts);
    const rtz = Math.round(r.center[1] / ts);
    const d = tileDist[idx(rtx, rtz)];
    r.dist = d > 0 ? Math.max(2, Math.round(d / 6)) : 10;
  }

  // Lọc các điểm corridorNodes cách đều nhau để rải bầy quái, bẫy cột, trống đồng câu đố & hũ kho báu
  const corridorNodes = [];
  for (const [tx, tz] of rawSamples) {
    if (!inBounds(tx, tz, 4)) continue;
    const k = idx(tx, tz);
    if (tiles[k] !== FLOOR || tileDist[k] < 10) continue;
    if (Math.hypot(tx - bossCx, tz - bossCz) < bossRad + 5) continue;
    const wx = (tx + 0.5) * ts;
    const wz = (tz + 0.5) * ts;
    if (corridorNodes.some((n) => Math.hypot(n.center[0] - wx, n.center[1] - wz) < 11)) continue;
    corridorNodes.push({
      i: tx,
      j: tz,
      dist: Math.max(3, Math.round(tileDist[k] / 6)),
      center: [wx, wz],
    });
  }
  // Bổ sung các mốc ngõ cụt ở cuối danh sách để Secrets.js ưu tiên đặt Trống Đồng câu đố & Hũ Kho Báu vào đúng mật thất!
  for (const al of secretAlcoves) {
    const [tx, tz] = al.to;
    const k = idx(tx, tz);
    if (tiles[k] === FLOOR && tileDist[k] > 0) {
      corridorNodes.push({
        i: tx,
        j: tz,
        dist: Math.max(5, Math.round(tileDist[k] / 6)),
        center: [(tx + 0.5) * ts, (tz + 0.5) * ts],
        isAlcove: true,
      });
    }
  }

  // Tuyến Dải Vân Rồng Long Mạch uốn lượn dưới mặt đất từ Tiền Đồn -> Quảng Trường Trống Đồng -> Đại Lộ Tử Khí -> Cọc Trấn Yểm Boss
  const dragonWaypoints = [
    startRoom.center,
    ruinCrossSE.center,
    plazaDrum.center,
    banyanCrossNW.center,
    [25 * ts, 45 * ts],
    bossGate.center,
    bossRoom.center,
  ];

  return {
    seed,
    W,
    H,
    tileSize: ts,
    tiles,
    wallKind,
    floorWild: smoothedWild,
    rooms,
    startRoom,
    bossRoom,
    bossGate,
    corridorNodes,
    nodeDist: new Int32Array(rooms.length).map((_, i) => rooms[i].dist),
    isPrimeval: true,
    bossCrater: { cx: (bossCx + 0.5) * ts, cz: (bossCz + 0.5) * ts, radius: bossRad * ts },
    landmarkDrum: { x: plazaDrum.center[0] - 2.5, z: plazaDrum.center[1] - 2.0 },
    ruinedArch: { x: 25 * ts, z: 37.2 * ts },
    dragonWaypoints,
    rng,
  };
}

// Bộ sinh Quần Thể Đại Huyệt Huyền Sử Đa Tầng (208m x 208m — Map 2 -> Map 10 chuẩn 1A):
// - Thiết kế đồng bộ với trục nhìn chéo 45° của Camera (Đông Nam -> Trung Tâm Kỳ Quan -> Tây Bắc Tử Địa Huyệt Boss 45m-48m).
// - Mỗi biome có cấu trúc địa hình vách chắn (wallKind), khe vực/sông ngầm/biển mây (WALL_KIND_ABYSS), cầu/thuyền/cửa quan (bridgeZone)
//   và hệ số hoang dã nền đất đá (floorWild) riêng biệt, kiểm chứng thông suốt 100% bằng BFS.
function generateMythicBiomeMaze(seed, L) {
  const rng = makeRng(seed);
  const biome = L.biome || 'suoi_da_bac';
  const ts = L.tileSize || 2;
  const W = L.mazeW || 108;
  const H = L.mazeH || 108;
  const tiles = new Uint8Array(W * H);
  const wallKind = new Uint8Array(W * H).fill(WALL_KIND_JUNGLE);
  const defaultWild =
    biome === 'chan_nui_tan_vien' ? 115 : biome === 'deo_hai_van' ? 135 : biome === 'dia_dao_cu_chi' ? 195 : 185;
  const floorWild = new Uint8Array(W * H).fill(defaultWild);
  const idx = (tx, tz) => tz * W + tx;
  const inBounds = (tx, tz, pad = 3) => tx >= pad && tz >= pad && tx < W - pad && tz < H - pad;

  const isCutaway = biome === 'dia_dao_cu_chi';
  const isSummit =
    biome === 'dinh_tan_vien' ||
    biome === 'cua_bien_ngu_tinh' ||
    biome === 'mat_bao_bien_dong' ||
    biome === 'vuc_ha_long';
  const isCoastal = biome === 'deo_hai_van';
  const isFloodClash = biome === 'chan_nui_tan_vien';
  const isWaterCross =
    biome === 'suoi_da_bac' ||
    biome === 'bach_dang' ||
    biome === 'trang_an' ||
    biome === 'bach_hac' ||
    biome === 'de_vo' ||
    biome === 'cho_dem_pho_hien' ||
    biome === 'luc_dau_giang' ||
    biome === 'rung_duoc_cua_song' ||
    biome === 'nghia_dia_thuyen_co' ||
    biome === 'nui_lua_ngam';
  const isCaveRing = biome === 'hang_con_moong';
  const isOpenRiverland =
    biome === 'bach_hac' ||
    biome === 'bai_boi_chon_lang' ||
    biome === 'bai_dau_to_trang' ||
    biome === 'thanh_co_loa' ||
    biome === 'gom_bat_trang' ||
    biome === 'de_vo' ||
    biome === 'dam_da_trach' ||
    biome === 'cho_dem_pho_hien' ||
    biome === 'luc_dau_giang';
  const isArchipelago =
    biome === 'rung_duoc_cua_song' ||
    biome === 'nui_da_voi_ha_long' ||
    biome === 'nghia_dia_thuyen_co' ||
    biome === 'rung_san_ho' ||
    biome === 'dao_hai_dang' ||
    biome === 'dao_hoa_da' ||
    biome === 'vuon_rong_sau' ||
    biome === 'nui_lua_ngam';

  const carveDisc = (cx, cz, radTiles, wildVal = null) => {
    const rCeil = Math.ceil(radTiles + 1);
    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const tx = Math.round(cx + dx);
        const tz = Math.round(cz + dz);
        if (!inBounds(tx, tz, 3)) continue;
        const n = isCutaway ? (fbm2(tx * 1.6, tz * 1.6) - 0.5) * 0.42 : (fbm2(tx * 1.35, tz * 1.35) - 0.5) * 0.82;
        if (Math.hypot(dx, dz) <= radTiles + n) {
          const k = idx(tx, tz);
          tiles[k] = FLOOR;
          if (wildVal !== null) floorWild[k] = wildVal;
        }
      }
    }
  };

  const carveRect = (x0, z0, x1, z1, wildVal = 70) => {
    const ax0 = Math.max(3, Math.min(W - 4, Math.round(Math.min(x0, x1))));
    const ax1 = Math.max(3, Math.min(W - 4, Math.round(Math.max(x0, x1))));
    const az0 = Math.max(3, Math.min(H - 4, Math.round(Math.min(z0, z1))));
    const az1 = Math.max(3, Math.min(H - 4, Math.round(Math.max(z0, z1))));
    for (let tz = az0; tz <= az1; tz++) {
      for (let tx = ax0; tx <= ax1; tx++) {
        const k = idx(tx, tz);
        tiles[k] = FLOOR;
        floorWild[k] = wildVal;
      }
    }
  };

  const carveWindingPath = (ax, az, bx, bz, halfWidthTiles, wobbleAmp, wildStart, wildEnd, sampleNodes = null) => {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(12, Math.ceil(dist * 1.5));
    const nx = -(bz - az) / Math.max(1, dist);
    const nz = (bx - ax) / Math.max(1, dist);
    const phase = rng.range(0, Math.PI * 2);
    const freq = rng.range(1.4, 2.5);
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const env = Math.sin(u * Math.PI);
      const sway = Math.sin(u * Math.PI * freq + phase) * wobbleAmp * env;
      const px = ax + (bx - ax) * u + nx * sway;
      const pz = az + (bz - az) * u + nz * sway;
      const wPulse = halfWidthTiles + Math.sin(u * Math.PI * 2.9 + phase) * 0.38 * env;
      const wv = Math.round(wildStart + (wildEnd - wildStart) * u);
      carveDisc(px, pz, Math.max(isCutaway ? 1.95 : 2.2, wPulse), wv);
      if (sampleNodes && s > 2 && s < steps - 2 && s % 8 === 0) {
        sampleNodes.push([Math.round(px), Math.round(pz)]);
      }
    }
  };

  const rooms = [];
  const registerRoom = (cx, cz, rx, rz, kind = 'normal', isOrganic = true, wildVal = 155) => {
    if (isOrganic) {
      for (let dz = -rz - 2; dz <= rz + 2; dz++) {
        for (let dx = -rx - 2; dx <= rx + 2; dx++) {
          const tx = Math.round(cx + dx);
          const tz = Math.round(cz + dz);
          if (!inBounds(tx, tz, 3)) continue;
          const jitter = (fbm2(tx * 1.15 + 23, tz * 1.15 + 13) - 0.5) * (isCutaway ? 0.14 : 0.24);
          if (Math.hypot(dx / rx, dz / rz) <= 1.0 + jitter) {
            const k = idx(tx, tz);
            tiles[k] = FLOOR;
            floorWild[k] = wildVal;
          }
        }
      }
    } else {
      carveRect(cx - rx, cz - rz, cx + rx, cz + rz, wildVal);
    }
    const r = {
      id: rooms.length,
      kind,
      tileRect: [Math.round(cx - rx), Math.round(cz - rz), Math.round(cx + rx), Math.round(cz + rz)],
      center: [(cx + 0.5) * ts, (cz + 0.5) * ts],
      dist: 1,
    };
    rooms.push(r);
    return r;
  };

  const sBaseX = Math.round(W * 0.815);
  const sBaseZ = Math.round(H * 0.815);
  const startRoom = registerRoom(
    sBaseX,
    sBaseZ,
    isCutaway ? 5.2 : 6.0,
    isCutaway ? 5.2 : 6.0,
    'start',
    !isFloodClash,
    isFloodClash ? 85 : isCoastal ? 110 : 175,
  );

  // TỬ ĐỊA HUYỆT TRẤN YỂM / ĐỈNH ĐẦU RỒNG (Tây Bắc — đấu trường lộ thiên 45m-48m)
  const bossCx = isSummit ? 25 : 24;
  const bossCz = isSummit ? 24 : 22;
  const bossRad = isSummit ? 12.0 : 11.2;
  const bossRoom = registerRoom(bossCx, bossCz, Math.floor(bossRad), Math.floor(bossRad), 'boss', true, isSummit ? 150 : 192);
  carveDisc(bossCx, bossCz, bossRad, isSummit ? 145 : 188);

  // Quảng trường Kỳ Quan Trung Tâm & các Bãi Săn Mở (nới thoáng tầm nhìn đồng/rừng cho các bãi quái)
  const midCx = Math.round(W * 0.52);
  const midCz = Math.round(H * 0.52);
  const landmarkRoom = registerRoom(
    midCx,
    midCz,
    isCaveRing ? 11.5 : isCutaway ? 6.8 : 10.6,
    isCaveRing ? 11.5 : isCutaway ? 6.8 : 10.6,
    'normal',
    !isFloodClash,
    isFloodClash ? 75 : isCoastal ? 95 : 165,
  );

  // 3 Bãi Săn Lớn / Thánh địa Tinh Anh ở 3 cánh (Đông Bắc gò cao / Tây Nam thung lũng / Bắc đài cao) + 3 trảng rộng trung gian
  const eliteSW = registerRoom(Math.round(W * 0.25), Math.round(H * 0.8), isCutaway ? 6.0 : 9.4, isCutaway ? 6.0 : 9.4, 'normal', true, 225);
  const eliteNE = registerRoom(
    isCoastal || isFloodClash ? Math.round(W * 0.74) : Math.round(W * 0.82),
    Math.round(H * 0.34),
    isCutaway ? 5.8 : 9.2,
    isCutaway ? 5.8 : 9.2,
    'normal',
    !isFloodClash,
    isFloodClash ? 92 : 168,
  );
  const eliteN = registerRoom(Math.round(W * 0.52), Math.round(H * 0.26), isCutaway ? 6.0 : 9.4, isCutaway ? 5.8 : 8.8, 'normal', true, 210);

  const crossSE = registerRoom(Math.round(W * 0.74), Math.round(H * 0.72), isCutaway ? 5.4 : 7.4, isCutaway ? 5.4 : 7.4, 'normal', true, isFloodClash ? 88 : 172);
  const crossS = registerRoom(Math.round(W * 0.52), Math.round(H * 0.86), isCutaway ? 6.0 : 8.4, isCutaway ? 5.8 : 7.8, 'normal', true, 228);
  const crossNW = registerRoom(Math.round(W * 0.39), Math.round(H * 0.48), isCutaway ? 6.0 : 8.0, isCutaway ? 6.0 : 8.0, 'normal', true, 195);

  const rawSamples = [];
  const pathW = isCutaway ? 2.15 : isCoastal || isFloodClash ? 3.35 : 3.25;
  const wob = isCutaway ? 1.45 : isFloodClash ? 1.5 : 2.8;

  // Mạng đường mòn đa nhánh + vòng lặp chiến thuật từ Đông Nam -> Trung Tâm -> 3 Tinh Anh -> Tiền sảnh Huyệt Boss
  const cOf = (r) => [Math.round(r.center[0] / ts), Math.round(r.center[1] / ts)];
  const [sx, sz] = cOf(startRoom);
  const [sex, sez] = cOf(crossSE);
  const [csx, csz] = cOf(crossS);
  const [mx, mz] = cOf(landmarkRoom);
  const [swx, swz] = cOf(eliteSW);
  const [nex, nez] = cOf(eliteNE);
  const [nx, nz] = cOf(eliteN);
  const [nwx, nwz] = cOf(crossNW);

  carveWindingPath(sx, sz - 4, sex, sez, pathW, wob * 0.7, defaultWild, defaultWild, rawSamples);
  carveWindingPath(sex, sez, mx + 4, mz + 4, pathW, wob * 0.8, defaultWild, defaultWild, rawSamples);
  carveWindingPath(sx - 4, sz, csx, csz, pathW, wob * 1.1, defaultWild, 230, rawSamples);
  carveWindingPath(csx, csz, swx, swz, pathW, wob * 1.15, 230, 240, rawSamples);
  carveWindingPath(csx, csz - 3, mx, mz + 5, pathW, wob * 0.9, 225, defaultWild, rawSamples);
  carveWindingPath(sex + 3, sez - 3, nex, nez + 4, pathW, wob * 0.95, defaultWild, 165, rawSamples);
  carveWindingPath(mx + 5, mz - 2, nex, nez, pathW, wob * 0.85, defaultWild, 165, rawSamples);
  carveWindingPath(swx, swz - 5, nwx, nwz, pathW, wob * 1.15, 240, 200, rawSamples);
  carveWindingPath(mx - 4, mz - 4, nwx, nwz, pathW, wob * 0.75, defaultWild, 195, rawSamples);
  carveWindingPath(mx, mz - 6, nx, nz, pathW, wob * 0.95, defaultWild, 210, rawSamples);
  carveWindingPath(nex - 4, nez, nx + 4, nz, pathW, wob * 0.95, 165, 210, rawSamples);
  carveWindingPath(nwx, nwz - 3, nx - 3, nz + 3, pathW * 0.92, wob * 0.8, 200, 212, rawSamples);

  // 4 Mật thất / Ngõ cụt bí ẩn cho Trống Đồng Câu Đố & Hũ Kho Báu Thẻ Tre
  const secretAlcoves = [
    { from: [csx, csz], to: [Math.round(W * 0.42), H - 10], wild: 235 },
    { from: [swx, swz], to: [11, Math.round(H * 0.88)], wild: 245 },
    {
      from: [nex, nez],
      to: isCoastal || isFloodClash ? [Math.min(W - 14, nex + 9), Math.max(12, nez - 13)] : [W - 11, Math.round(H * 0.22)],
      wild: 165,
    },
    { from: [sex, sez], to: isCoastal || isFloodClash ? [sex - 10, Math.min(H - 10, sez + 13)] : [W - 10, Math.round(H * 0.62)], wild: 185 },
  ];
  for (const al of secretAlcoves) {
    carveWindingPath(al.from[0], al.from[1], al.to[0], al.to[1], isCutaway ? 1.95 : 2.2, 1.6, al.wild, al.wild, rawSamples);
    carveDisc(al.to[0], al.to[1], 3.6, al.wild);
    rawSamples.push([al.to[0], al.to[1]]);
  }

  // Tiền sảnh & Cầu Đá Tử Khí dẫn vào Huyệt Boss
  const preBossZ = bossCz + Math.round(bossRad) + 11;
  carveDisc(bossCx, preBossZ, 5.4, 178);
  carveWindingPath(nwx, nwz, bossCx, preBossZ + 1, pathW, 1.8, 195, 178, rawSamples);
  carveWindingPath(nx - 4, nz, bossCx + 3, preBossZ - 1, pathW * 0.95, 2.2, 210, 178, rawSamples);

  const gateTz = bossCz + Math.round(bossRad) + 1; // 1 hàng kết giới chuẩn
  carveRect(bossCx - 2, gateTz + 1, bossCx + 1, preBossZ, 125);

  // --- ĐẶC THÙ ĐỊA HÌNH KỲ QUAN TỪNG MAP ---
  let bridgeZone = null;
  let fortressGate = null;

  if (isWaterCross) {
    // Dòng suối Đá Bạc / Lạch triều rút Bạch Đằng / Đầm nước đen Hàm Rồng Tràng An cắt chéo ngang Quảng trường Trung Tâm,
    // ở chính giữa bắc Cầu Gỗ Rêu / Xác Chiến Thuyền Vỡ / Thuyền Rồng Cổ Xích Đồng rộng 8m-9m!
    for (let dz = -13; dz <= 13; dz++) {
      for (let dx = -16; dx <= 16; dx++) {
        const tx = midCx + dx;
        const tz = midCz + dz;
        if (!inBounds(tx, tz, 4)) continue;
        // Trục sông chảy theo phương Đông Bắc <-> Tây Nam (vuông góc với hướng tiến Đông Nam -> Tây Bắc)
        const alongRiver = (dx - dz) * Math.SQRT1_2;
        const acrossRiver = (dx + dz) * Math.SQRT1_2;
        const riverHalfW = biome === 'trang_an' ? 3.8 : 3.2;
        const bridgeHalfW = biome === 'trang_an' ? 2.4 : 2.2;
        if (Math.abs(acrossRiver) <= riverHalfW && Math.abs(alongRiver) <= 13.5) {
          const k = idx(tx, tz);
          if (Math.abs(alongRiver) <= bridgeHalfW) {
            tiles[k] = FLOOR;
            floorWild[k] = biome === 'bach_dang' ? 140 : 65;
          } else {
            tiles[k] = WALL;
            wallKind[k] = WALL_KIND_ABYSS;
          }
        }
      }
    }
    bridgeZone = {
      cx: (midCx + 0.5) * ts,
      cz: (midCz + 0.5) * ts,
      dirX: -Math.SQRT1_2,
      dirZ: -Math.SQRT1_2,
      riverDirX: Math.SQRT1_2,
      riverDirZ: -Math.SQRT1_2,
      span: (biome === 'trang_an' ? 8.4 : 7.2) * ts,
      width: (biome === 'trang_an' ? 4.8 : 4.4) * ts,
    };
  } else if (isCaveRing) {
    // Hang Con Moong: Trụ Thạch Nhũ Khổng Lồ nối nền-trần đứng sừng sững ngay giữa đại sảnh vòng tròn 42m!
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (Math.hypot(dx, dz) <= 2.75) {
          const k = idx(midCx + dx, midCz + dz);
          tiles[k] = WALL;
          wallKind[k] = WALL_KIND_JUNGLE;
        }
      }
    }
  } else if (isCoastal) {
    // Đèo Hải Vân: Cửa ải Hải Vân Quan kẹp hai cánh tường thành đá tại trung tâm đèo (midCx, midCz),
    // ngay sát cánh Đông Bắc (bên phải màn hình: tx - tz > 9) là vực thẳm Biển Đông sóng vỗ & biển mây trắng!
    for (let dz = -5; dz <= 5; dz++) {
      for (let dx = -5; dx <= 5; dx++) {
        const alongPass = (dx + dz) * Math.SQRT1_2;
        const acrossPass = (dx - dz) * Math.SQRT1_2;
        const tx = midCx + dx;
        const tz = midCz + dz;
        if (!inBounds(tx, tz, 4)) continue;
        if (Math.abs(alongPass) <= 1.7) {
          const k = idx(tx, tz);
          if (Math.abs(acrossPass) <= 2.3) {
            tiles[k] = FLOOR;
            floorWild[k] = 35;
          } else if (Math.abs(acrossPass) <= 4.8) {
            tiles[k] = WALL;
            wallKind[k] = WALL_KIND_HIGH;
          }
        }
      }
    }
    fortressGate = {
      cx: (midCx + 0.5) * ts,
      cz: (midCz + 0.5) * ts,
      yaw: Math.PI * 0.25,
    };
  } else if (isFloodClash) {
    // Chân núi Tản Viên: Bậc thang Rồng & Cổng Tam Quan Đền Thượng mở thông chính tâm quảng trường (midCx, midCz)
    fortressGate = {
      cx: (midCx + 0.5) * ts,
      cz: (midCz + 0.5) * ts,
      yaw: Math.PI * 0.25,
    };
  }

  // Khép kín tuyệt đối hào vực quanh Tử Địa Huyệt Boss, chỉ mở duy nhất Cổng Kết Giới ở phía Nam
  for (let tz = Math.max(3, bossCz - 16); tz <= Math.min(H - 4, bossCz + 16); tz++) {
    for (let tx = Math.max(3, bossCx - 16); tx <= Math.min(W - 4, bossCx + 16); tx++) {
      const d = Math.hypot(tx - bossCx, tz - bossCz);
      if (d > bossRad && d <= bossRad + 3.2) {
        tiles[idx(tx, tz)] = WALL;
        wallKind[idx(tx, tz)] = WALL_KIND_ABYSS;
      }
    }
  }

  const gateTiles = [];
  for (let tz = gateTz - 1; tz <= gateTz + 1; tz++) {
    for (let tx = bossCx - 2; tx <= bossCx + 1; tx++) {
      const k = idx(tx, tz);
      tiles[k] = FLOOR;
      floorWild[k] = 75;
      if (tz === gateTz) gateTiles.push(k);
    }
  }
  const bossGate = {
    tiles: gateTiles,
    center: [bossCx * ts, (gateTz + 0.5) * ts],
    dir: [0, 1],
    halfWidth: 4.0,
  };

  // Viền biên ngoài cùng 3 ô luôn khép kín tuyệt đối
  for (let x = 0; x < W; x++) {
    for (let p = 0; p < 3; p++) {
      tiles[idx(x, p)] = WALL;
      tiles[idx(x, H - 1 - p)] = WALL;
    }
  }
  for (let z = 0; z < H; z++) {
    for (let p = 0; p < 3; p++) {
      tiles[idx(p, z)] = WALL;
      tiles[idx(W - 1 - p, z)] = WALL;
    }
  }

  // Kiểm chứng kết nối BFS 100% từ Start tới toàn bộ phòng thường & ngõ cụt (nếu nhánh nào bị sông cắt thì tự nối cầu phụ!)
  const gateSet = new Set(gateTiles);
  const runBfs = () => {
    const distArr = new Int32Array(W * H).fill(-1);
    const q = [idx(sx, sz)];
    distArr[q[0]] = 0;
    let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const cx = cur % W;
      const cz = (cur / W) | 0;
      const cd = distArr[cur];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx2 = cx + dx;
        const nz2 = cz + dz;
        if (nx2 < 1 || nz2 < 1 || nx2 >= W - 1 || nz2 >= H - 1) continue;
        const nk = idx(nx2, nz2);
        if (tiles[nk] !== FLOOR || gateSet.has(nk) || distArr[nk] !== -1) continue;
        if (Math.hypot(nx2 - bossCx, nz2 - bossCz) <= bossRad + 0.5) continue;
        distArr[nk] = cd + 1;
        q.push(nk);
      }
    }
    return distArr;
  };

  let tileDist = runBfs();
  let recheck = false;
  for (const r of rooms) {
    if (r === startRoom || r === bossRoom) continue;
    const [rx, rz] = cOf(r);
    if (tileDist[idx(rx, rz)] === -1) {
      carveWindingPath(sx, sz, rx, rz, 2.3, 1.2, defaultWild, defaultWild, rawSamples);
      recheck = true;
    }
  }
  if (tileDist[idx(bossCx, gateTz + 2)] === -1) {
    carveWindingPath(mx, mz, bossCx, gateTz + 3, 2.4, 1.0, defaultWild, 140, rawSamples);
    recheck = true;
  }
  for (const al of secretAlcoves) {
    const [ax, az] = al.to;
    if (tileDist[idx(ax, az)] === -1) {
      carveWindingPath(al.from[0], al.from[1], ax, az, 2.2, 0.8, al.wild, al.wild, rawSamples);
      recheck = true;
    }
  }
  if (recheck) {
    // Khóa lại hào vực Boss & trụ trung tâm Hang Con Moong phòng trường hợp đường nối phụ quệt qua
    for (let tz = Math.max(3, bossCz - 16); tz <= Math.min(H - 4, bossCz + 16); tz++) {
      for (let tx = Math.max(3, bossCx - 16); tx <= Math.min(W - 4, bossCx + 16); tx++) {
        const d = Math.hypot(tx - bossCx, tz - bossCz);
        if (d > bossRad && d <= bossRad + 3.0 && !(tx >= bossCx - 2 && tx <= bossCx + 1 && tz >= gateTz - 1 && tz <= preBossZ)) {
          tiles[idx(tx, tz)] = WALL;
          wallKind[idx(tx, tz)] = WALL_KIND_ABYSS;
        }
      }
    }
    tileDist = runBfs();
  }

  // Khóa cứng lõi Đại Trụ Thạch Nhũ Hang Con Moong (bán kính 3.1 ô = 6.2m) SAU BFS để không nhánh đường nào đục xuyên ruột trụ,
  // đồng thời dời tâm spawn của landmarkRoom ra hành lang vòng tròn bên ngoài trụ để quái Tinh Anh không bao giờ đứng kẹt trong trụ!
  const pillarWorldCenter = { x: (midCx + 0.5) * ts, z: (midCz + 0.5) * ts };
  if (isCaveRing) {
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (Math.hypot(dx, dz) <= 3.05) {
          const k = idx(midCx + dx, midCz + dz);
          tiles[k] = WALL;
          wallKind[k] = WALL_KIND_JUNGLE;
        }
      }
    }
    landmarkRoom.center = [(midCx + 5.5) * ts, (midCz + 5.5) * ts];
  }

  // Phân loại chất liệu vách chắn (wallKind) theo bản sắc từng thắng cảnh huyền sử:
  for (let tz = 0; tz < H; tz++) {
    for (let tx = 0; tx < W; tx++) {
      const k = idx(tx, tz);
      if (tiles[k] === FLOOR) continue;
      if (wallKind[k] === WALL_KIND_ABYSS) continue;

      const dBoss = Math.hypot(tx - bossCx, tz - bossCz);
      const nearBossBridge = tz >= gateTz - 1 && tz <= preBossZ && tx >= bossCx - 7 && tx <= bossCx + 6;
      if (dBoss <= bossRad + 4.5 || nearBossBridge) {
        wallKind[k] = WALL_KIND_ABYSS;
        continue;
      }

      const n1 = fbm2(tx * 0.75, tz * 0.75);
      const n2 = fbm2(tx * 1.8 + 37, tz * 1.8 + 15);

      if (isSummit) {
        // Map 10 Đỉnh Đầu Rồng: >90% xung quanh là Biển Mây Lộ Thiên (WALL_KIND_ABYSS), chỉ chừa gờ đá sừng rồng lởm chởm!
        const nearHornCrag =
          Math.hypot(tx - midCx, tz - midCz) < 13 && n1 > 0.62 && Math.abs(tx - tz) > 7;
        wallKind[k] = nearHornCrag ? WALL_KIND_JUNGLE : WALL_KIND_ABYSS;
      } else if (isCutaway) {
        // Map 8 Cổ Địa Đạo Đất Thép Củ Chi: Vách đất sét đá ong cắt lớp thẳng đứng có mặt cắt đất rừng phẳng bên trên!
        wallKind[k] = WALL_KIND_HIGH;
      } else if (isCoastal) {
        // Map 6 Đèo Hải Vân: Cánh Đông Bắc (tx - tz > 8, ngay sát cánh phải Hải Vân Quan) sụt thẳng xuống vực sóng Biển Đông & biển mây!
        if (tx - tz > 8) {
          wallKind[k] = WALL_KIND_ABYSS;
        } else if (Math.hypot(tx - midCx, tz - midCz) < 9.5) {
          wallKind[k] = n2 < 0.35 ? WALL_KIND_LOW : WALL_KIND_HIGH;
        } else {
          wallKind[k] = n1 > 0.76 ? WALL_KIND_LOW : WALL_KIND_JUNGLE;
        }
      } else if (isFloodClash) {
        // Map 9 Chân Núi Tản Viên: Cánh phải màn hình (tx - tz > 9) là biển lũ đen cuộn sóng bị Tường Kim Quang Sơn Tinh chặn đứng!
        if (tx - tz > 9 || (tx > W - 14 && tz > H * 0.32)) {
          wallKind[k] = WALL_KIND_ABYSS;
        } else if (n1 > 0.42) {
          wallKind[k] = n2 < 0.58 ? WALL_KIND_LOW : WALL_KIND_HIGH;
        } else {
          wallKind[k] = WALL_KIND_JUNGLE;
        }
      } else if (biome === 'bach_dang' || biome === 'hang_con_moong') {
        // Bãi cọc Bạch Đằng & Hang Con Moong: Gần như không có tường gạch nhân tạo — toàn bộ là cồn bùn / lạch sông hoặc vách đá vôi tiền sử!
        if (biome === 'bach_dang' && n1 < 0.38) {
          wallKind[k] = WALL_KIND_ABYSS; // các lạch nước sông triều rút xen giữa bãi cọc lim
        } else {
          wallKind[k] = WALL_KIND_JUNGLE;
        }
      } else if (biome === 'mai_chau') {
        // Thung lũng Mai Châu: bờ kè đá thấp quanh bản nhà sàn & sườn đồi ruộng bậc thang (nhìn xuyên thoáng đãng!)
        const nearVillage = Math.hypot(tx - midCx, tz - midCz) < 18 || Math.hypot(tx - sx, tz - sz) < 13;
        wallKind[k] = nearVillage && n1 > 0.48 ? WALL_KIND_LOW : WALL_KIND_JUNGLE;
      } else if (isArchipelago) {
        // Hồi 3 Biển Đảo (Map 21 -> 28): Quần đảo vịnh biển, rạn san hô, hải đăng & núi lửa ngầm (0% tường gạch đỏ!)
        const rdx = tx - midCx;
        const rdz = tz - midCz;
        const acrossSea = (rdx + rdz) * Math.SQRT1_2;
        const alongSea = (rdx - rdz) * Math.SQRT1_2;
        const seaWave = Math.sin(alongSea * 0.15) * 2.5;
        if (biome === 'dao_hai_dang' || biome === 'dao_hoa_da') {
          // Mũi Đảo Hải Đăng & Vách Đảo Hòn Vọng Phu: toàn bộ sườn Đông Bắc và rìa đảo mở thẳng ra mặt biển Đông sóng vỗ
          const openCoast = tx - tz > 8 || tx < 13 || tz < 13 || tx > W - 14 || tz > H - 14;
          wallKind[k] = openCoast || dBoss <= bossRad + 7.8 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else if (isWaterCross) {
          // Cửa biển Rừng Đước / Lạch ghềnh Nghĩa Địa Thuyền / Khe Dung Nham Núi Lửa Ngầm
          const inChannel = Math.abs(acrossSea + seaWave) <= 7.4 || tx < 12 || tz < 12 || tx > W - 13 || tz > H - 13;
          wallKind[k] = inChannel || dBoss <= bossRad + 7.8 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else {
          // Vịnh núi đá vôi Hạ Long / Rừng San Hô / Vườn Rong Biển Sâu: các đảo đá vảy rồng & gò san hô nổi giữa mặt biển/lòng vịnh
          const seaLagoon =
            tx < 14 ||
            tz < 14 ||
            tx > W - 15 ||
            tz > H - 15 ||
            n1 < 0.36 ||
            Math.abs(acrossSea + seaWave) <= 4.8;
          wallKind[k] = seaLagoon || dBoss <= bossRad + 7.8 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        }
      } else if (isOpenRiverland) {
        // Hồi 2 Sông Nước (Map 11 -> 19): Tạo lòng sông / kênh / hào nước liền dải mềm mại (KHÔNG tạo ô vũng lẻ tẻ răng cưa!),
        // hai bên bờ là triền cát / gò đất tự nhiên liền mạch (WALL_KIND_JUNGLE) nối khít C0 xuống mặt nước!
        const rdx = tx - midCx;
        const rdz = tz - midCz;
        const acrossRiver = (rdx + rdz) * Math.SQRT1_2;
        const alongRiver = (rdx - rdz) * Math.SQRT1_2;
        const meander = Math.sin(alongRiver * 0.14) * 2.4;
        if (biome === 'thanh_co_loa' || biome === 'gom_bat_trang') {
          // Hào nước thành Cổ Loa & bến sông Hồng Bát Tràng ôm dọc mạn Đông Bắc và vòng quanh Huyệt Boss
          wallKind[k] = tx - tz > 10 || dBoss <= bossRad + 7.5 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else if (isWaterCross) {
          // Sông Tam Giang Bạch Hạc / Cửa Đê Vỡ / Kênh Phố Hiến / Lục Đầu Giang: dải sông rộng 26m-30m uốn lượn xuyên qua cầu
          const inMainRiver = Math.abs(acrossRiver + meander) <= 7.2;
          const inConfluenceBranch = biome === 'bach_hac' && alongRiver > 6 && Math.abs(acrossRiver - 8.5) <= 5.5;
          wallKind[k] = inMainRiver || inConfluenceBranch || dBoss <= bossRad + 7.5 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else {
          // Bãi Bồi Chôn Làng, Bãi Dâu Tơ Trắng, Đầm Dạ Trạch: nước bao quanh rìa bãi bồi / gò đầm lớn mượt mà
          const outerMarsh = tx < 14 || tz < 14 || tx > W - 15 || tz > H - 15 || (biome === 'dam_da_trach' && Math.abs(acrossRiver + meander) <= 5.6);
          wallKind[k] = outerMarsh || dBoss <= bossRad + 7.5 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        }
      } else {
        // Map 2 Suối Đá Bạc & Map 5 Thủy Động Tràng An: vách đá rêu hoang vu xen vài cụm phế tích đá cổ sập thấp
        const nearRuin = Math.hypot(tx - sx, tz - sz) < 11 || Math.hypot(tx - nex, tz - nez) < 10;
        if (biome === 'trang_an' && n1 < 0.3) {
          wallKind[k] = WALL_KIND_ABYSS; // mặt nước đầm đen xen kẽ chân núi đá vôi Tràng An
        } else if (nearRuin && n1 > 0.58) {
          wallKind[k] = n2 < 0.65 ? WALL_KIND_LOW : WALL_KIND_HIGH;
        } else {
          wallKind[k] = WALL_KIND_JUNGLE;
        }
      }
    }
  }

  const smoothedWild = new Uint8Array(W * H);
  for (let tz = 1; tz < H - 1; tz++) {
    for (let tx = 1; tx < W - 1; tx++) {
      let sum = 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) sum += floorWild[idx(tx + dx, tz + dz)];
      }
      const jitter = (fbm2(tx * 1.7, tz * 1.7) - 0.5) * 48;
      smoothedWild[idx(tx, tz)] = Math.max(0, Math.min(255, Math.round(sum / 9 + jitter)));
    }
  }

  for (const r of rooms) {
    if (r === startRoom) {
      r.dist = 0;
      continue;
    }
    if (r === bossRoom) {
      r.dist = 28;
      continue;
    }
    const [rtx, rtz] = cOf(r);
    const d = tileDist[idx(rtx, rtz)];
    r.dist = d > 0 ? Math.max(2, Math.round(d / 6)) : 10;
  }

  const corridorNodes = [];
  for (const [tx, tz] of rawSamples) {
    if (!inBounds(tx, tz, 4)) continue;
    const k = idx(tx, tz);
    if (tiles[k] !== FLOOR || tileDist[k] < 9) continue;
    if (Math.hypot(tx - bossCx, tz - bossCz) < bossRad + 5) continue;
    const wx = (tx + 0.5) * ts;
    const wz = (tz + 0.5) * ts;
    if (corridorNodes.some((n) => Math.hypot(n.center[0] - wx, n.center[1] - wz) < 10.5)) continue;
    corridorNodes.push({
      i: tx,
      j: tz,
      dist: Math.max(3, Math.round(tileDist[k] / 6)),
      center: [wx, wz],
    });
  }
  for (const al of secretAlcoves) {
    const [tx, tz] = al.to;
    const k = idx(tx, tz);
    if (tiles[k] === FLOOR && tileDist[k] > 0) {
      corridorNodes.push({
        i: tx,
        j: tz,
        dist: Math.max(5, Math.round(tileDist[k] / 6)),
        center: [(tx + 0.5) * ts, (tz + 0.5) * ts],
        isAlcove: true,
      });
    }
  }

  const dragonWaypoints = [
    startRoom.center,
    crossSE.center,
    landmarkRoom.center,
    crossNW.center,
    [(bossCx + 0.5) * ts, preBossZ * ts],
    bossGate.center,
    bossRoom.center,
  ];

  // Nội suy trục X trung tâm theo Z thế giới để tương thích mọi cơ chế gọi maze.spineXAt(z)
  const spineXAt = (worldZ) => {
    const u = Math.max(0, Math.min(1, (worldZ - bossRoom.center[1]) / Math.max(1, startRoom.center[1] - bossRoom.center[1])));
    return bossRoom.center[0] + (startRoom.center[0] - bossRoom.center[0]) * u;
  };

  // Điểm ngắm Kỳ Quan Trung Tâm chuẩn (để ?map=map_XX&xem_trong=1 đặt nhân vật tại x+4.8, z+4.8 nhìn thẳng vào Đại Cảnh!)
  let viewX = landmarkRoom.center[0] + 1.2;
  let viewZ = landmarkRoom.center[1] + 2.2;
  if (bridgeZone) {
    viewX = bridgeZone.cx + 1.4;
    viewZ = bridgeZone.cz + 1.4;
  } else if (isCaveRing) {
    viewX = pillarWorldCenter.x + 6.4;
    viewZ = pillarWorldCenter.z + 6.4;
  } else if (fortressGate) {
    viewX = fortressGate.cx + 4.4;
    viewZ = fortressGate.cz + 4.4;
  } else if (isCutaway) {
    viewX = landmarkRoom.center[0] + 0.2;
    viewZ = landmarkRoom.center[1] + 3.6;
  }

  return {
    seed,
    biome,
    W,
    H,
    tileSize: ts,
    tiles,
    wallKind,
    floorWild: smoothedWild,
    rooms,
    startRoom,
    bossRoom,
    landmarkRoom,
    bossGate,
    corridorNodes,
    nodeDist: new Int32Array(rooms.length).map((_, i) => rooms[i].dist),
    isPrimeval: true,
    isMythic: true,
    bossCrater: { cx: (bossCx + 0.5) * ts, cz: (bossCz + 0.5) * ts, radius: bossRad * ts },
    landmarkCenter: pillarWorldCenter,
    landmarkDrum: { x: viewX - 4.8, z: viewZ - 4.8 },
    bridgeZone,
    fortressGate,
    ruinedArch: isCutaway || isSummit ? null : { x: bossCx * ts, z: (gateTz + 1.7) * ts },
    dragonWaypoints,
    spineXAt,
    rng,
  };
}

export function generateMaze(seed, L) {
  if (L.generator === 'primeval_ruin_maze') return generatePrimevalRuinMaze(seed, L);
  if (L.generator === 'co_loa_citadel') return generateCoLoaMaze(seed, L);
  if (L.generator === 'mythic_biome_maze' || L.generator === 'scenic_valley') return generateMythicBiomeMaze(seed, L);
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
