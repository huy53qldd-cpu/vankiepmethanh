import { makeRng } from '../core/rng.js';
import { generateCoLoaMaze } from './CoLoaLayout.js';
import { khongKhiCua } from '../render/khongKhi.js';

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
// Vị trí các bãi (phần trăm bề rộng map) và đường nối của từng kiểu bố cục (khong_khi.json, boCuc.kieu).
// Boss luôn ở phía Bắc với cổng mở về phía Nam; guong: 1 lật trái phải cả map.
const KIEU_BO_CUC = {
  // Hẻm: hai nhánh dài men hai bên, khe chính đi xuyên qua giữa
  hem: {
    vt: { start: [0.84, 0.85], se: [0.85, 0.6], ne: [0.8, 0.3], n: [0.56, 0.2], mid: [0.54, 0.52], nw: [0.32, 0.6], sw: [0.14, 0.76], s: [0.52, 0.86] },
    noi: ['start-se', 'se-ne', 'ne-n', 'n-pre', 'start-s', 's-sw', 'sw-nw', 'nw-pre', 's-mid', 'mid-n', 'se-mid'],
  },
  // Rắn: con đường uốn chữ S băng ngang map
  ran: {
    vt: { start: [0.82, 0.86], s: [0.52, 0.86], sw: [0.18, 0.84], nw: [0.24, 0.6], mid: [0.55, 0.6], se: [0.85, 0.6], ne: [0.84, 0.32], n: [0.55, 0.3] },
    noi: ['start-s', 's-sw', 'sw-nw', 'nw-mid', 'mid-se', 'se-ne', 'ne-n', 'n-pre', 'start-se'],
  },
  // Vành: các bãi nằm trên một vòng tròn lớn quanh kỳ quan
  vanh: {
    vt: { start: [0.8, 0.8], se: [0.86, 0.5], ne: [0.76, 0.22], n: [0.5, 0.15], mid: [0.52, 0.52], nw: [0.17, 0.56], sw: [0.24, 0.8], s: [0.52, 0.87] },
    noi: ['start-se', 'se-ne', 'ne-n', 'start-s', 's-sw', 'sw-nw', 'nw-pre', 'n-pre', 'se-mid', 's-mid', 'mid-n', 'mid-pre'],
  },
  // Đại lộ: một trục thẳng tắp từ cổng vào tới Boss, sân phụ hai bên
  dai_lo: {
    vt: { start: [0.86, 0.86], se: [0.7, 0.7], mid: [0.52, 0.52], nw: [0.36, 0.42], ne: [0.8, 0.4], n: [0.6, 0.22], s: [0.42, 0.8], sw: [0.18, 0.66] },
    noi: ['start-se', 'se-mid', 'mid-nw', 'nw-pre', 'se-ne', 'ne-n', 'n-nw', 'se-s', 's-sw', 'sw-pre'],
  },
  // Lưới phố: đường vuông góc, sân chữ nhật
  luoi: {
    vt: { start: [0.82, 0.86], s: [0.52, 0.86], sw: [0.2, 0.86], se: [0.82, 0.55], mid: [0.52, 0.55], nw: [0.22, 0.6], ne: [0.82, 0.22], n: [0.52, 0.22] },
    noi: ['start-s', 's-sw', 'start-se', 's-mid', 'sw-nw', 'se-mid', 'mid-nw', 'se-ne', 'ne-n', 'mid-n', 'nw-pre'],
  },
  // Đồng trống: các bãi rất rộng, đường to, gần như một mặt bằng
  dong: {
    vt: { start: [0.8, 0.8], se: [0.8, 0.56], ne: [0.78, 0.28], n: [0.54, 0.22], mid: [0.52, 0.52], nw: [0.28, 0.58], sw: [0.24, 0.8], s: [0.52, 0.8] },
    noi: ['start-se', 'se-ne', 'ne-n', 'start-s', 's-sw', 'sw-nw', 'se-mid', 's-mid', 'mid-n', 'mid-nw', 'nw-pre', 'n-pre', 'start-mid'],
  },
  // Quần đảo: đảo tròn rời nhau nối bằng dải đất hẹp, thêm đảo nhỏ
  dao: {
    vt: { start: [0.86, 0.82], se: [0.72, 0.6], ne: [0.87, 0.3], n: [0.6, 0.18], mid: [0.5, 0.48], nw: [0.26, 0.64], sw: [0.16, 0.86], s: [0.52, 0.86] },
    noi: ['start-se', 'se-ne', 'ne-n', 'start-s', 's-sw', 's-nw', 'sw-nw', 'se-mid', 'mid-nw', 'mid-n', 'n-pre', 'nw-pre'],
    dao: 7,
  },
  // Cung điện: trục chính thẳng, hai cánh đối xứng
  cung: {
    vt: { start: [0.86, 0.86], se: [0.69, 0.69], mid: [0.52, 0.52], nw: [0.36, 0.4], ne: [0.84, 0.5], n: [0.64, 0.24], s: [0.5, 0.84], sw: [0.2, 0.68] },
    noi: ['start-se', 'se-mid', 'mid-nw', 'nw-pre', 'se-ne', 'se-s', 'ne-n', 's-sw', 'n-mid', 'sw-mid', 'sw-nw', 'n-nw'],
  },
  // Xoắn ốc: một con đường cuốn dần vào tâm
  xoan: {
    cong: [0.56, 0.56],
    vt: { start: [0.843, 0.843], s: [0.53, 0.885], sw: [0.283, 0.72], nw: [0.288, 0.433], n: [0.583, 0.291], ne: [0.776, 0.435], se: [0.725, 0.655], mid: [0.56, 0.56] },
    noi: ['start-s', 's-sw', 'sw-nw', 'nw-n', 'n-ne', 'ne-se', 'se-mid', 'nw-pre'],
  },
  // Vòng san hô: các đảo nằm trên vành tròn quanh đầm nước
  vong: {
    cong: [0.55, 0.55],
    vt: { start: [0.8, 0.8], se: [0.885, 0.52], ne: [0.762, 0.285], n: [0.51, 0.2], nw: [0.215, 0.48], sw: [0.25, 0.73], s: [0.51, 0.885], mid: [0.55, 0.55] },
    noi: ['start-se', 'se-ne', 'ne-n', 'start-s', 's-sw', 'sw-nw', 'nw-pre', 'n-pre', 's-mid', 'ne-mid'],
    dao: 6,
  },
  // Các đĩa tròn quanh một tâm, nối bằng cầu hẹp
  tam: {
    vt: { start: [0.85, 0.85], se: [0.87, 0.57], ne: [0.8, 0.26], n: [0.53, 0.19], mid: [0.54, 0.54], nw: [0.24, 0.52], sw: [0.23, 0.82], s: [0.55, 0.87] },
    noi: ['start-mid', 'se-mid', 'ne-mid', 'n-mid', 'nw-mid', 'sw-mid', 's-mid', 'nw-pre', 'start-se', 'ne-n', 'sw-s'],
  },
  // Đất nước hình chữ S, đi từ Bắc vào Nam; tính bằng kinh độ, vĩ độ rồi xoay nửa vòng cho phương Bắc nằm trên
  chuS: {
    diaLy: { start: [21.2, 105.3], n: [21.9, 103.4], s: [21.9, 106.3], se: [18.9, 105.2], mid: [13.7, 108.3], nw: [11.7, 108.3], ne: [16.4, 111.9], sw: [10.4, 112.2], boss: [10.5, 105.9] },
    noi: ['start-se', 'start-n', 'start-s', 'se-mid', 'mid-nw', 'mid-pre', 'mid-ne', 'nw-sw', 'nw-pre'],
  },
};

// Đường bờ Việt Nam rút gọn [vĩ độ, kinh độ]
const BO_VIET_NAM = [[22.4, 102.2], [22.8, 103.3], [23.3, 105.3], [22.9, 106.6], [21.9, 107], [21.5, 108], [20.9, 107.2], [20.2, 106.6], [19.6, 105.9], [18.8, 105.75], [18.1, 106.4], [17.5, 106.65], [16.6, 107.45], [16.1, 108.4], [15.2, 108.95], [13.9, 109.3], [12.8, 109.45], [11.9, 109.2], [11.2, 108.7], [10.6, 108], [10.35, 107.1], [9.9, 106.7], [9.2, 106], [8.55, 104.8], [9.4, 104.8], [10.2, 104.6], [10.5, 104.45], [10.9, 105.2], [11.1, 105.9], [11.9, 106.2], [12.2, 107.4], [13.5, 107.5], [14.7, 107.5], [15.4, 107.2], [16.4, 106.6], [17.2, 105.9], [17.8, 105.6], [18.5, 105.1], [19.4, 104.2], [20.2, 104.6], [20.8, 103.2], [21.7, 102.9]];
// Vĩ độ, kinh độ -> ô (đã xoay: Bắc ở góc trên màn hình)
function oDiaLy([vi, kinh]) {
  const d = 42 + (23.4 - vi) * 8.4;
  const e = (kinh - 105.8) * 8.4 - 0.22 * (d - 50);
  return [(d + e) * Math.SQRT1_2, (d - e) * Math.SQRT1_2];
}
// Xoay cả map nửa vòng
function xoayNuaVong(m) {
  const { W, H, tileSize: ts } = m;
  const [X, Z] = [W * ts, H * ts];
  const p = ([x, z]) => [X - x, Z - z];
  const q = (o) => (o.cx !== undefined ? { ...o, cx: X - o.cx, cz: Z - o.cz } : { ...o, x: X - o.x, z: Z - o.z });
  for (const k of ['tiles', 'wallKind', 'floorWild']) m[k].reverse();
  for (const r of m.rooms) {
    const [a, b, c, d] = r.tileRect;
    r.tileRect = [W - 1 - c, H - 1 - d, W - 1 - a, H - 1 - b];
    r.center = p(r.center);
  }
  for (const n of m.corridorNodes) Object.assign(n, { i: W - 1 - n.i, j: H - 1 - n.j, center: p(n.center) });
  m.dragonWaypoints = m.dragonWaypoints.map(p);
  Object.assign(m.bossGate, { tiles: m.bossGate.tiles.map((k) => W * H - 1 - k), center: p(m.bossGate.center), dir: m.bossGate.dir.map((v) => -v) });
  for (const k of ['bossCrater', 'landmarkCenter', 'landmarkDrum', 'ruinedArch']) if (m[k]) m[k] = q(m[k]);
  const truc = m.spineXAt;
  m.spineXAt = (z) => X - truc(Z - z);
  return m;
}

function generateMythicBiomeMaze(seed, L) {
  const rng = makeRng(seed);
  const biome = L.biome || 'suoi_da_bac';
  const BC = khongKhiCua(biome)?.boCuc || {};
  const RIENG = khongKhiCua(biome)?.rieng || null; // map 31–50
  let kieu = KIEU_BO_CUC[BC.kieu] || null;
  let oBoss = null;
  if (kieu?.diaLy) {
    const [w, h] = [L.mazeW, L.mazeH];
    const o = (p) => oDiaLy(p).map((v, i) => (i ? h : w) - 1 - v);
    oBoss = o(kieu.diaLy.boss).map(Math.round);
    kieu = { ...kieu, vt: Object.fromEntries(Object.entries(kieu.diaLy).map(([k, p]) => [k, o(p).map((v, i) => v / (i ? h : w))])) };
  }
  const guong = !!BC.guong;
  const sg = guong ? -1 : 1;
  const kPhong = BC.phong || 1;
  const ts = L.tileSize || 2;
  const W = L.mazeW || 108;
  const H = L.mazeH || 108;
  const tiles = new Uint8Array(W * H);
  const wallKind = new Uint8Array(W * H).fill(WALL_KIND_JUNGLE);
  // Vị trí theo phần trăm: lấy của kiểu bố cục, không có thì dùng mặc định; lật gương nếu cần
  const px = (ten, fx) => Math.round(W * (guong ? 1 - (kieu?.vt[ten][0] ?? fx) : kieu?.vt[ten][0] ?? fx));
  const pz = (ten, fz) => Math.round(H * (kieu?.vt[ten][1] ?? fz));
  const latX = (tx) => (guong ? W - 1 - tx : tx); // đưa về hệ chưa lật để xét biển, sông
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
        const n = BC.tron ? 0 : isCutaway ? (fbm2(tx * 1.6, tz * 1.6) - 0.5) * 0.42 : (fbm2(tx * 1.35, tz * 1.35) - 0.5) * 0.82;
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
          const jitter = BC.tron ? 0 : (fbm2(tx * 1.15 + 23, tz * 1.15 + 13) - 0.5) * (isCutaway ? 0.14 : 0.24);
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

  const sBaseX = px('start', 0.815);
  const sBaseZ = pz('start', 0.815);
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
  const bossCx = oBoss ? oBoss[0] : guong ? W - (isSummit ? 25 : 24) : isSummit ? 25 : 24;
  const bossCz = oBoss ? oBoss[1] : isSummit ? 24 : 22;
  const bossRad = isSummit ? 12.0 : 11.2;
  const bossRoom = registerRoom(bossCx, bossCz, Math.floor(bossRad), Math.floor(bossRad), 'boss', true, isSummit ? 150 : 192);
  carveDisc(bossCx, bossCz, bossRad, isSummit ? 145 : 188);

  // Quảng trường Kỳ Quan Trung Tâm & các Bãi Săn Mở (nới thoáng tầm nhìn đồng/rừng cho các bãi quái)
  const midCx = px('mid', 0.52);
  const midCz = pz('mid', 0.52);
  const midR = (isCaveRing ? 11.5 : isCutaway ? 6.8 : 10.6) * (BC.giua || (isCaveRing ? 1 : Math.min(1.25, kPhong)));
  const landmarkRoom = registerRoom(
    midCx,
    midCz,
    midR,
    midR,
    'normal',
    !isFloodClash,
    isFloodClash ? 75 : isCoastal ? 95 : 165,
  );

  // 3 Bãi Săn Lớn / Thánh địa Tinh Anh ở 3 cánh (Đông Bắc gò cao / Tây Nam thung lũng / Bắc đài cao) + 3 trảng rộng trung gian
  const tron = !BC.vuong; // lưới phố: sân chữ nhật
  const eliteSW = registerRoom(px('sw', 0.25), pz('sw', 0.8), (isCutaway ? 6.0 : 9.4) * kPhong, (isCutaway ? 6.0 : 9.4) * kPhong, 'normal', tron, 225);
  const eliteNE = registerRoom(
    px('ne', isCoastal || isFloodClash ? 0.74 : 0.82),
    pz('ne', 0.34),
    (isCutaway ? 5.8 : 9.2) * kPhong,
    (isCutaway ? 5.8 : 9.2) * kPhong,
    'normal',
    !isFloodClash && tron,
    isFloodClash ? 92 : 168,
  );
  const eliteN = registerRoom(px('n', 0.52), pz('n', 0.26), (isCutaway ? 6.0 : 9.4) * kPhong, (isCutaway ? 5.8 : 8.8) * kPhong, 'normal', tron, 210);

  const crossSE = registerRoom(px('se', 0.74), pz('se', 0.72), (isCutaway ? 5.4 : 7.4) * kPhong, (isCutaway ? 5.4 : 7.4) * kPhong, 'normal', tron, isFloodClash ? 88 : 172);
  const crossS = registerRoom(px('s', 0.52), pz('s', 0.86), (isCutaway ? 6.0 : 8.4) * kPhong, (isCutaway ? 5.8 : 7.8) * kPhong, 'normal', tron, 228);
  const crossNW = registerRoom(px('nw', 0.39), pz('nw', 0.48), (isCutaway ? 6.0 : 8.0) * kPhong, (isCutaway ? 6.0 : 8.0) * kPhong, 'normal', tron, 195);

  const rawSamples = [];
  // Đường cong quanh một tâm (xoắn ốc, vành san hô)
  const carveCung = ([ax, az], [bx, bz], nua) => {
    const [tx, tz] = [px('mid', 0.5), pz('mid', 0.5)];
    const [a0, r0, r1] = [Math.atan2(az - tz, ax - tx), Math.hypot(ax - tx, az - tz), Math.hypot(bx - tx, bz - tz)];
    let da = Math.atan2(bz - tz, bx - tx) - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const n = Math.ceil(Math.abs(da) * Math.max(r0, r1) * 1.4);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const [a, r] = [a0 + da * u, r0 + (r1 - r0) * u];
      carveDisc(tx + Math.cos(a) * r, tz + Math.sin(a) * r, nua, defaultWild);
      if (i > 2 && i < n - 2 && i % 8 === 0) rawSamples.push([Math.round(tx + Math.cos(a) * r), Math.round(tz + Math.sin(a) * r)]);
    }
  };
  if (kieu?.diaLy) {
    // Đất liền: mọi ô nằm trong đường bờ
    const bo = BO_VIET_NAM.map((p) => oDiaLy(p));
    for (let z = 3; z < H - 3; z++)
      for (let x = 3; x < W - 3; x++) {
        let trong = false;
        for (let i = 0, j = bo.length - 1; i < bo.length; j = i++) {
          const [[xi, zi], [xj, zj]] = [bo[i], bo[j]];
          if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
        }
        if (trong) tiles[idx(W - 1 - x, H - 1 - z)] = FLOOR;
      }
  }
  const pathW = BC.duong || (isCutaway ? 2.15 : isCoastal || isFloodClash ? 3.35 : 3.25);
  const wob = BC.uon ?? (isCutaway ? 1.45 : isFloodClash ? 1.5 : 2.8);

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

  const preBossZ = bossCz + Math.round(bossRad) + 11;
  if (kieu) {
    const diem = { start: [sx, sz], se: [sex, sez], s: [csx, csz], mid: [mx, mz], sw: [swx, swz], ne: [nex, nez], n: [nx, nz], nw: [nwx, nwz], pre: [bossCx, preBossZ + 1] };
    for (const cap of kieu.noi) {
      const [a, b] = cap.split('-').map((t) => diem[t]);
      if (kieu.cong && !/pre|mid/.test(cap)) {
        carveCung(a, b, pathW);
        continue;
      }
      const cau = kieu.diaLy && /ne|sw/.test(cap) ? 0.62 : 1; // cầu ánh sáng ra Hoàng Sa, Trường Sa hẹp hơn đất liền
      carveWindingPath(a[0], a[1], b[0], b[1], pathW * cau, wob * rng.range(0.7, 1.1), defaultWild, defaultWild, rawSamples);
    }
    // Đảo nhỏ rải thêm, nối vào bãi gần nhất
    for (let i = 0, lan = 0; i < (kieu.dao || 0) && lan < 80; lan++) {
      const dx = rng.int(12, W - 13);
      const dz = rng.int(12, H - 13);
      if (Math.hypot(dx - bossCx, dz - bossCz) < bossRad + 13 || tiles[idx(dx, dz)] === FLOOR) continue;
      const gan = Object.values(diem).sort((a, b) => Math.hypot(a[0] - dx, a[1] - dz) - Math.hypot(b[0] - dx, b[1] - dz))[0];
      const xaGan = Math.hypot(gan[0] - dx, gan[1] - dz);
      if (gan === diem.pre || xaGan < 14 || xaGan > 27) continue;
      carveDisc(dx, dz, rng.range(3.6, 5.4), defaultWild);
      carveWindingPath(gan[0], gan[1], dx, dz, 2.2, wob * 0.5, defaultWild, defaultWild, rawSamples);
      i++;
    }
  } else {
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
  }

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
  if (kieu || guong) {
    // Bố cục riêng: ngõ cụt đi từ bãi ra phía rìa map
    [[csx, csz], [swx, swz], [nex, nez], [sex, sez]].forEach(([ax, az], i) => {
      const huong = Math.atan2(az - H / 2, ax - W / 2) + (i % 2 ? 0.55 : -0.55);
      const xaR = 9 * kPhong + 9;
      const den = [Math.round(ax + Math.cos(huong) * xaR), Math.round(az + Math.sin(huong) * xaR)];
      secretAlcoves[i].to = [Math.max(10, Math.min(W - 11, den[0])), Math.max(10, Math.min(H - 11, den[1]))];
    });
  }
  for (const al of secretAlcoves) {
    carveWindingPath(al.from[0], al.from[1], al.to[0], al.to[1], isCutaway ? 1.95 : 2.2, 1.6, al.wild, al.wild, rawSamples);
    carveDisc(al.to[0], al.to[1], 3.6, al.wild);
    rawSamples.push([al.to[0], al.to[1]]);
  }

  // Tiền sảnh & Cầu Đá Tử Khí dẫn vào Huyệt Boss
  carveDisc(bossCx, preBossZ, 5.4, 178);
  if (!kieu) {
    carveWindingPath(nwx, nwz, bossCx, preBossZ + 1, pathW, 1.8, 195, 178, rawSamples);
    carveWindingPath(nx - 4 * sg, nz, bossCx + 3 * sg, preBossZ - 1, pathW * 0.95, 2.2, 210, 178, rawSamples);
  }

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
        const alongRiver = (sg * dx - dz) * Math.SQRT1_2;
        const acrossRiver = (sg * dx + dz) * Math.SQRT1_2;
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
      dirX: -sg * Math.SQRT1_2,
      dirZ: -Math.SQRT1_2,
      riverDirX: sg * Math.SQRT1_2,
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

  // Map 31–50: chỗ nào là vực, nước hay mây do rieng.vuc quyết định
  const laVuc = (() => {
    if (!RIENG) return null;
    const [loai, v] = Array.isArray(RIENG.vuc) ? RIENG.vuc : [RIENG.vuc];
    if (loai === 'het') return () => true;
    const vien = (x, z, n) => x < n || z < n || x > W - 1 - n || z > H - 1 - n;
    if (loai === 'ho') return v ? (x, z) => Math.hypot(x - midCx, z - midCz) < 19 : (x, z) => vien(x, z, 12); // hồ quanh kỳ quan, hoặc hào ngoài thành
    if (loai === 'bac') return (x, z) => Math.sin(((Math.hypot(x - midCx, z - midCz) + (fbm2(x * 0.6, z * 0.6) - 0.5) * 9) / v) * Math.PI * 2) > -0.15; // từng bậc ruộng
    if (loai === 'dam') return (x, z) => fbm2(x * 0.75, z * 0.75) < v;
    if (loai === 'xa') {
      const d = new Uint8Array(W * H).fill(99);
      let q = [];
      tiles.forEach((t, k) => t === FLOOR && ((d[k] = 0), q.push(k)));
      for (let i = 1; i <= v; i++) {
        const n = [];
        for (const k of q) for (const t of [k - 1, k + 1, k - W, k + W]) if (d[t] === 99) (d[t] = i), n.push(t);
        q = n;
      }
      return (x, z) => d[idx(x, z)] > v; // xa đường đi thì sụt xuống vực
    }
    return () => false;
  })();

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

      if (laVuc) {
        wallKind[k] = laVuc(tx, tz) ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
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
        const rdx = sg * (tx - midCx);
        const rdz = tz - midCz;
        const acrossSea = (rdx + rdz) * Math.SQRT1_2;
        const alongSea = (rdx - rdz) * Math.SQRT1_2;
        const seaWave = Math.sin(alongSea * 0.15) * 2.5;
        if (biome === 'dao_hai_dang' || biome === 'dao_hoa_da') {
          // Mũi Đảo Hải Đăng & Vách Đảo Hòn Vọng Phu: toàn bộ sườn Đông Bắc và rìa đảo mở thẳng ra mặt biển Đông sóng vỗ
          const openCoast = latX(tx) - tz > 8 || tx < 13 || tz < 13 || tx > W - 14 || tz > H - 14;
          wallKind[k] = openCoast || dBoss <= bossRad + 7.8 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else if (isWaterCross) {
          // Cửa biển Rừng Đước / Lạch ghềnh Nghĩa Địa Thuyền / Khe Dung Nham Núi Lửa Ngầm
          const inChannel = Math.abs(acrossSea + seaWave) <= (BC.songRong || 7.4) || tx < 12 || tz < 12 || tx > W - 13 || tz > H - 13;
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
        const rdx = sg * (tx - midCx);
        const rdz = tz - midCz;
        const acrossRiver = (rdx + rdz) * Math.SQRT1_2;
        const alongRiver = (rdx - rdz) * Math.SQRT1_2;
        const meander = Math.sin(alongRiver * 0.14) * 2.4;
        if (biome === 'thanh_co_loa' || biome === 'gom_bat_trang') {
          // Hào nước thành Cổ Loa & bến sông Hồng Bát Tràng ôm dọc mạn Đông Bắc và vòng quanh Huyệt Boss
          wallKind[k] = latX(tx) - tz > 10 || dBoss <= bossRad + 7.5 ? WALL_KIND_ABYSS : WALL_KIND_JUNGLE;
        } else if (isWaterCross) {
          // Sông Tam Giang Bạch Hạc / Cửa Đê Vỡ / Kênh Phố Hiến / Lục Đầu Giang: dải sông rộng 26m-30m uốn lượn xuyên qua cầu
          const inMainRiver = Math.abs(acrossRiver + meander) <= (BC.songRong || 7.2);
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

  const map = {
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
  return kieu?.diaLy ? xoayNuaVong(map) : map;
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
