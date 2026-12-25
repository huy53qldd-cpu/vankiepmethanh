import * as THREE from 'three';
import { khongKhiCua } from '../render/khongKhi.js';

// Lưới Độ Cao Địa Hình 3D Liên Tục (C1-Differentiable Heightfield) & Pháp Tuyến Mặt Dốc cho 10 Map Vùng 1:
// - Mọi nhân vật, quái, Boss, bóng đổ, cọc trấn yểm, đèn bản địa, sương mù và quỹ đạo chiêu thức đều bám chuẩn heightAt(x, z) & normalAt(x, z).
// - Độ dốc lối đi luôn mượt (<= 30°), mặt đấu trường Boss & mặt cầu/chiến thuyền khớp khít 1:1 với hình khối 3D.

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth01(v) {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
}

function smoothstep(edge0, edge1, x) {
  if (Math.abs(edge1 - edge0) < 1e-6) return x >= edge1 ? 1 : 0;
  return smooth01((x - edge0) / (edge1 - edge0));
}

function hash2(ix, iz) {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x, z, scale) {
  const u = x / scale;
  const v = z / scale;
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
}

function ridgeFbm(x, z) {
  return (valueNoise(x, z, 18.0) - 0.5) * 0.65 + (valueNoise(x + 31.7, z + 19.3, 8.5) - 0.5) * 0.35;
}

export function createTerrainSampler(maze, biome = 'cuc_phuong') {
  const ts = maze.tileSize || 2;
  const sizeX = maze.W * ts;
  const sizeZ = maze.H * ts;
  const startC = maze.startRoom?.center || [sizeX * 0.82, sizeZ * 0.82];
  const bossC = maze.bossCrater
    ? [maze.bossCrater.cx, maze.bossCrater.cz]
    : maze.bossRoom?.center || [sizeX * 0.22, sizeZ * 0.22];
  const bossR = maze.bossCrater?.radius || 22.5;
  const midC = maze.landmarkCenter
    ? [maze.landmarkCenter.x, maze.landmarkCenter.z]
    : maze.landmarkRoom?.center || [sizeX * 0.52, sizeZ * 0.52];
  const drumC = maze.landmarkDrum ? [maze.landmarkDrum.x, maze.landmarkDrum.z] : midC;
  const bz = maze.bridgeZone || null;
  const fg = maze.fortressGate || null;

  // Trục tiến chéo Đông Nam -> Tây Bắc (0 tại Start Đông Nam, 1 tại Boss Tây Bắc)
  // Chiếu lên trục xuất phát -> Boss nên map lật gương (Tây Nam -> Đông Bắc) cũng đúng.
  const [trucX, trucZ] = [startC[0] - bossC[0], startC[1] - bossC[1]];
  const progDenom = Math.max(400, trucX * trucX + trucZ * trucZ);
  const progressNW = (x, z) => clamp01(((startC[0] - x) * trucX + (startC[1] - z) * trucZ) / progDenom);
  const kk = khongKhiCua(biome);
  const DH = kk?.diaHinh || {};

  // Hệ số làm phẳng nhẹ mặt sàn đấu trường Boss (để vòng cảnh báo & chân Boss 5.5m tiếp đất khít 100%)
  const bossFlatMask = (x, z) => {
    const d = Math.hypot(x - bossC[0], z - bossC[1]);
    return 1 - smoothstep(bossR - 2.5, bossR + 11.0, d);
  };

  // Hệ thống Gò Cao Đá Cổ & Thung Lũng Trũng 3 Tầng Rõ Mắt (tạo độ chênh 3m -> 6m qua các dốc bậc đá ngắn 10m-13m,
  // tự động trả về 0 ở mặt cầu/thuyền, chân Đại Kỳ Quan trung tâm và Đấu trường Boss để 0% lệch mô hình!)
  let hillNE = [sizeX * 0.8, sizeZ * 0.34];
  let hillN = [sizeX * 0.52, sizeZ * 0.26];
  let valleySW = [sizeX * 0.26, sizeZ * 0.8];
  let valleyS = [sizeX * 0.52, sizeZ * 0.86];
  let bluffNW = [sizeX * 0.39, sizeZ * 0.48];
  // Map có bố cục riêng thì gò và thung lũng đi theo phòng
  if (maze.isMythic && kk?.boCuc) [valleySW, hillNE, hillN, , valleyS, bluffNW] = maze.rooms.slice(3).map((r) => r.center);
  const { go = 1, goDau = 1, song = null } = DH;
  // Sóng đất riêng từng map (đụn cát, luống đồng, gợn bãi): [cao, dài, góc hướng sóng]
  const songDat = !song
    ? () => 0
    : (() => {
        const a = (song[2] * Math.PI) / 180;
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        return (x, z) => {
          const u = x * ca + z * sa + (valueNoise(x, z, 26) - 0.5) * song[1] * 0.9;
          const k = 0.5 + 0.5 * Math.sin((u / song[1]) * Math.PI * 2);
          return song[0] * k * (0.45 + 0.55 * valueNoise(x + 57, z + 13, 34));
        };
      })();

  function tacticalRelief(x, z, bMask, allowNegative = true) {
    if (biome === 'dia_dao_cu_chi' || biome === 'dong_nguoi_xua') return 0;
    const dMid = Math.hypot(x - midC[0], z - midC[1]);
    const midSafe = smoothstep(10.5, 19.5, dMid);
    let bridgeSafe = 1;
    if (bz) {
      const rx = x - bz.cx;
      const rz = z - bz.cz;
      const across = Math.abs(rx * bz.dirX + rz * bz.dirZ);
      const along = Math.abs(rx * bz.riverDirX + rz * bz.riverDirZ);
      const inBridge = (1 - smoothstep(bz.span * 0.48, bz.span * 0.78, across)) * (1 - smoothstep(bz.width * 0.55, bz.width * 0.95, along));
      bridgeSafe = 1 - inBridge;
    }
    let gateSafe = 1;
    if (fg) {
      gateSafe = smoothstep(7.0, 15.0, Math.hypot(x - fg.cx, z - fg.cz));
    }
    const safe = (1 - bMask) * midSafe * bridgeSafe * gateSafe;
    if (safe <= 0.001) return 0;

    // Gò Cao Đông Bắc (+3.65m), Đài Cao Phía Bắc (+3.05m), Gò Đá Tây Bắc (+2.15m), Tiền Đồn Xuất Phát (+2.65m)
    const pStart = (1 - smoothstep(6.0, 18.5, Math.hypot(x - startC[0], z - startC[1]))) * 2.65 * goDau;
    const pNE = (1 - smoothstep(9.5, 22.5, Math.hypot(x - hillNE[0], z - hillNE[1]))) * 3.65;
    const pN = (1 - smoothstep(9.5, 22.0, Math.hypot(x - hillN[0], z - hillN[1]))) * 3.05;
    const pNW = (1 - smoothstep(8.0, 18.5, Math.hypot(x - bluffNW[0], z - bluffNW[1]))) * 2.15;
    // Thung Lũng Trũng Tây Nam & Trảng Nam
    const dipAmp = allowNegative ? -1.85 : 0.0;
    const upAlt = allowNegative ? 0 : (1 - smoothstep(9.5, 21.0, Math.hypot(x - valleySW[0], z - valleySW[1]))) * 2.35;
    const vSW = (1 - smoothstep(10.0, 22.5, Math.hypot(x - valleySW[0], z - valleySW[1]))) * dipAmp + upAlt;
    const vS = (1 - smoothstep(9.0, 20.0, Math.hypot(x - valleyS[0], z - valleyS[1]))) * (allowNegative ? -1.55 : -0.12);

    // Sườn dốc trơn liền mạch (HUY chốt 2026-12-20: không chia bậc kiểu ruộng bậc thang)
    return (pStart + (pNE + pN + pNW + vSW + vS) * go + songDat(x, z)) * safe;
  }

  function rawHeight(x, z) {
    const und = ridgeFbm(x, z);
    const bMask = bossFlatMask(x, z);

    switch (biome) {
      case 'cuc_phuong': {
        // Map 1: Gò Tiền Đồn cao (+3.15m) đổ dốc bậc đá ngay từ rìa sân xuất phát xuống Ngã tư (+0.2m) & Hố Trống Đồng Chìm (-2.05m),
        // Đồn Cổ Đông Bắc cao vút (+3.85m) -> chênh lệch đỉnh đồi - đáy thung lũng gần 6m!
        const dStart = Math.hypot(x - startC[0], z - startC[1]);
        const dDrum = Math.hypot(x - drumC[0], z - drumC[1]);
        const outpostHill = (1 - smoothstep(5.5, 18.5, dStart)) * 2.95;
        const drumBasin = (1 - smoothstep(9.0, 22.5, dDrum)) * -2.05;
        const eastRidge = (1 - smoothstep(10.0, 23.5, Math.hypot(x - 185, z - 69))) * 3.85;
        const northBluff = (1 - smoothstep(10.0, 23.0, Math.hypot(x - 117, z - 57))) * 3.25;
        const southHollow = (1 - smoothstep(10.0, 22.5, Math.hypot(x - 112, z - 196))) * -1.85;
        const westHollow = (1 - smoothstep(10.5, 23.0, Math.hypot(x - 55, z - 176))) * -1.75;
        const jungleMounds = und * 1.25 * (1 - bMask * 0.85);
        const raw = 0.22 + outpostHill + drumBasin + eastRidge + northBluff + southHollow + westHollow + jungleMounds;
        return THREE.MathUtils.lerp(raw, -0.95 + und * 0.08, bMask);
      }

      case 'suoi_da_bac': {
        // Map 2: Thềm phế tích Đông Nam cao (+1.55m) -> Bãi cuội bạc ven suối (-0.32m, mặt nước -0.58m)
        // -> Cầu gỗ dây thừng vồng cao (+1.02m) -> Thềm thượng nguồn thác & Huyệt Boss (+1.45m)
        const u = progressNW(x, z);
        let h = -0.15 + und * 0.42;
        const seTerrace = (1 - smoothstep(0.14, 0.34, u)) * 1.62;
        const nwTerrace = smoothstep(0.62, 0.82, u) * 1.58;
        h += seTerrace + nwTerrace;

        if (bz) {
          const rx = x - bz.cx;
          const rz = z - bz.cz;
          const across = rx * bz.dirX + rz * bz.dirZ; // dọc theo nhịp cầu
          const along = rx * bz.riverDirX + rz * bz.riverDirZ; // dọc theo dòng suối
          const halfSpan = bz.span * 0.56;
          const valleyDip = 1 - smoothstep(halfSpan * 0.55, halfSpan + 11.0, Math.abs(across));
          const onBridge = 1 - smoothstep(bz.width * 0.42, bz.width * 0.64, Math.abs(along));
          // Ngoài cầu: bãi đá cuội là là sát mặt suối (-0.36m); Trên cầu: vồng cong nhịp cầu gỗ (+1.02m)
          const bankY = -0.36 + und * 0.12;
          const arch = Math.cos(clamp01(Math.abs(across) / (halfSpan + 2.2)) * Math.PI * 0.5);
          const deckY = -0.18 + arch * 1.22;
          const crossY = THREE.MathUtils.lerp(bankY, deckY, onBridge);
          h = THREE.MathUtils.lerp(h, crossY, valleyDip);
        }
        return THREE.MathUtils.lerp(h, 1.45 + und * 0.06, bMask);
      }

      case 'bach_dang':
      case 'rung_truc': {
        // Map 3: Bãi bùn triều rút trũng (-0.48m..+0.25m, mặt sông -0.62m) -> Boong Xác Chiến Thuyền Vỡ mắc cạn dốc vồng cao (+1.78m)
        let h = -0.24 + und * 0.52;
        if (bz) {
          const rx = x - bz.cx;
          const rz = z - bz.cz;
          const across = rx * bz.dirX + rz * bz.dirZ;
          const along = rx * bz.riverDirX + rz * bz.riverDirZ;
          const halfSpan = bz.span * 0.58;
          const riverZone = 1 - smoothstep(halfSpan * 0.6, halfSpan + 10.5, Math.abs(across));
          const onShip = 1 - smoothstep(bz.width * 0.44, bz.width * 0.66, Math.abs(along));
          const mudY = -0.44 + und * 0.14;
          // Xác chiến thuyền gỗ mắc cọc nghiêng mũi cao vút ở giữa sông (+1.78m)
          const hullArch = Math.cos(clamp01(Math.abs(across) / (halfSpan + 2.6)) * Math.PI * 0.5);
          const tiltBow = clamp01((across + halfSpan) / Math.max(1, halfSpan * 2)) * 0.36;
          const shipY = -0.25 + hullArch * (1.82 + tiltBow);
          h = THREE.MathUtils.lerp(h, THREE.MathUtils.lerp(mudY, shipY, onShip), riverZone);
        }
        return THREE.MathUtils.lerp(h, 0.28 + und * 0.06, bMask);
      }

      case 'hang_con_moong': {
        // Map 4: Bậc thềm hang đá vôi cổ (Cửa hang Đông Nam +1.55m -> Lòng hang trũng đọng vũng nước -0.46m
        // -> Đài vòng tròn Đại Trụ Thạch Nhũ +0.92m -> Vòm Huyệt Boss Tây Bắc +1.72m)
        const dStart = Math.hypot(x - startC[0], z - startC[1]);
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        const mouthLedge = (1 - smoothstep(10, 34, dStart)) * 1.85;
        const ringAltar = (1 - smoothstep(9.5, 22.0, dMid)) * 1.28;
        const u = progressNW(x, z);
        const deepBossClimb = smoothstep(0.66, 0.88, u) * 2.05;
        const h = -0.38 + mouthLedge + ringAltar + deepBossClimb + und * 0.48;
        return THREE.MathUtils.lerp(h, 1.72 + und * 0.06, bMask);
      }

      case 'trang_an':
      case 'dam_van_long': {
        // Map 5: Bậc đảo đá vôi nhấp nhô (+0.12m..+0.78m) trên sông ngầm đen (-0.60m),
        // leo dọc Thuyền Rồng Gỗ Cổ 25m dốc nghiêng từ lái (+0.25m) lên mũi rồng (+2.08m) dẫn vào cửa động Hàm Rồng (+1.48m)!
        const u = progressNW(x, z);
        let h = 0.08 + smoothstep(0.52, 0.78, u) * 1.22 + und * 0.46;
        if (bz) {
          const rx = x - bz.cx;
          const rz = z - bz.cz;
          const across = rx * bz.dirX + rz * bz.dirZ; // âm = Đông Nam (lái thuyền), dương = Tây Bắc (mũi đầu rồng)
          const along = rx * bz.riverDirX + rz * bz.riverDirZ;
          const halfSpan = bz.span * 0.58;
          const lagoonZone = 1 - smoothstep(halfSpan * 0.65, halfSpan + 11.5, Math.abs(across));
          const onDragonBoat = 1 - smoothstep(bz.width * 0.44, bz.width * 0.66, Math.abs(along));
          const shoreY = -0.34 + und * 0.14;
          const boatU = clamp01((across + halfSpan + 2.0) / Math.max(1, (halfSpan + 2.0) * 2));
          const arch = Math.sin(boatU * Math.PI);
          // Thuyền rồng nghiêng vươn mũi cao về phía Tây Bắc cửa động Hàm Rồng
          const boatY = -0.12 + arch * 1.45 + smooth01(boatU) * 1.18;
          h = THREE.MathUtils.lerp(h, THREE.MathUtils.lerp(shoreY, boatY, onDragonBoat), lagoonZone);
        }
        return THREE.MathUtils.lerp(h, 1.28 + und * 0.05, bMask);
      }

      case 'deo_hai_van':
      case 'deo_da_deo': {
        // Map 6: Đèo Hải Vân leo dốc hùng vĩ liên tục từ chân đèo Đông Nam (0.0m) -> Cổng thành Hải Vân Quan (+3.85m)
        // -> Đỉnh Mây Huyệt Boss Tây Bắc (+7.35m)! Sườn trái Trường Sơn nhô cao, mép phải sụt sát vực Biển Đông.
        const u = progressNW(x, z);
        const passClimb = smoothstep(0.04, 0.48, u) * 3.85 + smoothstep(0.52, 0.92, u) * 3.5;
        // Nghiêng nhẹ mặt cắt ngang đèo: tựa lưng vách núi trái (-X,+Z cao hơn), dốc nhẹ ra mép vực biển phải (+X,-Z)
        const crossSlope = clamp01(((z - x) + 40) / 80) * 0.55 - 0.25;
        let h = passClimb + crossSlope + und * 0.36;
        if (fg) {
          const dGate = Math.hypot(x - fg.cx, z - fg.cz);
          const gateFlat = 1 - smoothstep(5.5, 14.5, dGate);
          h = THREE.MathUtils.lerp(h, 3.85, gateFlat);
        }
        return THREE.MathUtils.lerp(h, 7.35 + und * 0.06, bMask);
      }

      case 'mai_chau': {
        // Map 7: 3 Tầng Thềm Đá Bản Cổ & Ruộng Bậc Thang Mai Châu:
        // Tầng 1 Bến suối Guồng nước Đông Nam (-0.25m) -> Tầng 2 Bản Nhà Sàn & Chiêng Đồng (+1.75m) -> Tầng 3 Đồi Lúa Vàng Boss (+3.45m)
        const u = progressNW(x, z);
        const step1 = smoothstep(0.18, 0.36, u) * 2.0;
        const step2 = smoothstep(0.60, 0.78, u) * 1.7;
        let h = -0.25 + step1 + step2 + und * 0.28;
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        // Phía Đông Bắc quảng trường trung tâm hạ nhẹ xuống mương suối quay Guồng Nước Tre (+0.95m)
        const wheelX = midC[0] + 5.6;
        const wheelZ = midC[1] - 5.2;
        const dWheel = Math.hypot(x - wheelX, z - wheelZ);
        const flumeDip = (1 - smoothstep(3.5, 9.5, dWheel)) * -0.82;
        const plazaFlat = 1 - smoothstep(7.0, 16.0, dMid);
        h = THREE.MathUtils.lerp(h, 1.75, plazaFlat * 0.75) + flumeDip;
        return THREE.MathUtils.lerp(h, 3.45 + und * 0.05, bMask);
      }

      case 'dia_dao_cu_chi':
      case 'dong_nguoi_xua': {
        // Map 8: Góc Cắt Lớp 3D Isometric Cutaway Địa Đạo Củ Chi!
        // Mặt vỏ rừng bên trên cố định ở y = +0.55m; toàn bộ lòng hào địa đạo khoét sâu ở y = -2.35m (sâu gần 3m dưới đất!),
        // riêng các hầm chỉ huy (Start, Giếng & Bếp Hoàng Cầm trung tâm, Hầm Boss) đắp thềm đất đá ong cao hơn (-1.55m..-1.65m)!
        const dStart = Math.hypot(x - startC[0], z - startC[1]);
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        const startChamber = (1 - smoothstep(6.0, 14.0, dStart)) * 0.78;
        const wellChamber = (1 - smoothstep(7.5, 16.5, dMid)) * 0.82;
        const h = -2.35 + startChamber + wellChamber + und * 0.14;
        return THREE.MathUtils.lerp(h, -1.65 + und * 0.04, bMask);
      }

      case 'chan_nui_tan_vien':
      case 'den_thuong': {
        // Map 9: 3 Tầng Sân Đá Xanh & Bậc Thang Rồng Đền Thượng Tản Viên:
        // Tầng 1 Tiền đồn Chặn Lũ Đông Nam (0.0m, sát mặt biển lũ đen -1.65m bên phải)
        // -> Leo Bậc Thang Rồng lên Tầng 2 Sân Cổng Tam Quan & Gác Chuông Đồng (+2.55m)
        // -> Leo tiếp lên Tầng 3 Thượng Điện Huyệt Trấn Yểm (+4.75m)!
        const u = progressNW(x, z);
        const dragonStair1 = smoothstep(0.20, 0.40, u) * 2.55;
        const dragonStair2 = smoothstep(0.60, 0.80, u) * 2.20;
        let h = dragonStair1 + dragonStair2 + und * 0.16;
        if (fg) {
          const dGate = Math.hypot(x - fg.cx, z - fg.cz);
          const courtFlat = 1 - smoothstep(8.5, 17.5, dGate);
          h = THREE.MathUtils.lerp(h, 2.55, courtFlat);
        }
        return THREE.MathUtils.lerp(h, 4.75 + und * 0.03, bMask);
      }

      case 'dinh_tan_vien': {
        // Map 10: Sống Trán Hóa Thạch Đầu Rồng Khổng Lồ trồi giữa Biển Mây (-5.8m)
        const u = progressNW(x, z);
        const spineClimb = smoothstep(0.05, 0.50, u) * 1.85 + smoothstep(0.50, 0.88, u) * 1.65;
        const spineX = bossC[0] + (startC[0] - bossC[0]) * (1 - u);
        const spineZ = bossC[1] + (startC[1] - bossC[1]) * (1 - u);
        const offSpine = Math.hypot(x - spineX, z - spineZ);
        const crownArch = (1 - smoothstep(6.0, 36.0, offSpine)) * 0.42;
        const h = 0.22 + spineClimb + crownArch + und * 0.34;
        return THREE.MathUtils.lerp(h, 3.75 + und * 0.05, bMask);
      }

      // ================= HỒI 2: SÔNG NƯỚC (MAP 11 -> MAP 20) =================
      // Mọi bờ sông & Tử Địa Huyệt Boss Hồi 2 giữ cao độ +0.18m..+1.55m trên mực nước sông/hào/biển (waterY = -0.20m)
      // để vách sụt quanh đảo & Huyệt Boss chìm trọn xuống dưới mặt nước — 0% răng cưa đen lơ lửng!
      case 'bach_hac': {
        const u = progressNW(x, z);
        let h = 0.22 + Math.sin(x * 0.045) * 0.24 + und * 0.32;
        h += smoothstep(0.58, 0.84, u) * 0.65;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.85 && Math.abs(along) < bz.span * 0.65) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.65)) * Math.PI * 0.5);
            h = Math.max(h, 0.32 + arch * 0.88);
          }
        }
        return THREE.MathUtils.lerp(h, 0.92 + und * 0.05, bMask);
      }

      case 'bai_boi_chon_lang': {
        const u = progressNW(x, z);
        const duneWave = Math.sin((x + z) * 0.055) * 0.38 + Math.cos((x - z) * 0.042) * 0.28;
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        const buriedRoofMound = (1 - smoothstep(6.0, 22.0, dMid)) * 0.85;
        const h = 0.28 + duneWave + buriedRoofMound + smoothstep(0.55, 0.86, u) * 0.65 + und * 0.28;
        return THREE.MathUtils.lerp(h, 1.05 + und * 0.05, bMask);
      }

      case 'bai_dau_to_trang': {
        const u = progressNW(x, z);
        const terrace = smoothstep(0.18, 0.45, u) * 0.58 + smoothstep(0.58, 0.82, u) * 0.55;
        const h = 0.18 + terrace + und * 0.28;
        return THREE.MathUtils.lerp(h, 1.12 + und * 0.04, bMask);
      }

      case 'thanh_co_loa': {
        // 3 Vòng Thành Đất Xoáy Ốc nâng dần (+0.25m -> +0.88m Đài Nỏ Thần -> +1.42m Nội Thành Boss) bao quanh bởi Hào Nước Cổ Loa (-0.20m)
        const u = progressNW(x, z);
        const ring2 = smoothstep(0.22, 0.42, u) * 0.62;
        const ring3 = smoothstep(0.62, 0.82, u) * 0.55;
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        let h = 0.24 + ring2 + ring3 + und * 0.18;
        h = THREE.MathUtils.lerp(h, 0.88, 1 - smoothstep(8.0, 17.0, dMid));
        return THREE.MathUtils.lerp(h, 1.38 + und * 0.04, bMask);
      }

      case 'gom_bat_trang': {
        const u = progressNW(x, z);
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        let h = 0.22 + smoothstep(0.12, 0.86, u) * 1.18 + und * 0.22;
        // San phẳng nhẹ sân Lò Gốm Rồng trung tâm để lò gốm & bình gốm tiếp đất khít 100%
        h = THREE.MathUtils.lerp(h, 0.78, 1 - smoothstep(8.5, 17.5, dMid));
        return THREE.MathUtils.lerp(h, 1.35 + und * 0.04, bMask);
      }

      case 'de_vo': {
        const u = progressNW(x, z);
        const breachDip = 1 - Math.abs(u - 0.48) / 0.24;
        const dip = breachDip > 0 ? smooth01(breachDip) * -0.82 : 0;
        let h = 1.05 + dip + smoothstep(0.66, 0.86, u) * 0.35 + und * 0.26;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.85 && Math.abs(along) < bz.span * 0.65) {
            h = Math.max(h, 0.22 + Math.cos(clamp01(Math.abs(along) / (bz.span * 0.65)) * Math.PI * 0.5) * 0.74);
          }
        }
        return THREE.MathUtils.lerp(h, 1.25 + und * 0.05, bMask);
      }

      case 'dam_da_trach': {
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        const sacredIslet = (1 - smoothstep(6.0, 19.0, dMid)) * 0.82;
        const u = progressNW(x, z);
        const h = 0.16 + sacredIslet + smoothstep(0.62, 0.86, u) * 0.62 + und * 0.3;
        return THREE.MathUtils.lerp(h, 0.88 + und * 0.04, bMask);
      }

      case 'cho_dem_pho_hien': {
        const u = progressNW(x, z);
        let h = 0.22 + smoothstep(0.24, 0.52, u) * 0.48 + smoothstep(0.64, 0.85, u) * 0.42 + und * 0.12;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.88 && Math.abs(along) < bz.span * 0.65) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.65)) * Math.PI * 0.5);
            h = Math.max(h, 0.42 + arch * 0.88);
          }
        }
        return THREE.MathUtils.lerp(h, 1.08 + und * 0.03, bMask);
      }

      case 'luc_dau_giang': {
        const u = progressNW(x, z);
        let h = 0.25 + smoothstep(0.20, 0.50, u) * 0.55 + smoothstep(0.62, 0.85, u) * 0.45 + und * 0.2;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.9 && Math.abs(along) < bz.span * 0.7) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.7)) * Math.PI * 0.5);
            h = Math.max(h, 0.45 + arch * 0.85);
          }
        }
        return THREE.MathUtils.lerp(h, 1.18 + und * 0.04, bMask);
      }

      case 'cua_bien_ngu_tinh': {
        // Ghềnh đá bazan cửa biển nhô trên mặt biển Đông cuộn sóng (-0.18m): Bãi cửa sông +0.24m -> Cổng Xương Hàm Cá +0.86m -> Đảo Huyệt Cuống Tim +1.18m!
        const u = progressNW(x, z);
        const reefClimb = smoothstep(0.08, 0.52, u) * 0.56 + smoothstep(0.54, 0.88, u) * 0.42;
        const spineX = bossC[0] + (startC[0] - bossC[0]) * (1 - u);
        const spineZ = bossC[1] + (startC[1] - bossC[1]) * (1 - u);
        const crown = (1 - smoothstep(6.0, 34.0, Math.hypot(x - spineX, z - spineZ))) * 0.24;
        const h = 0.22 + reefClimb + crown + und * 0.26;
        return THREE.MathUtils.lerp(h, 1.15 + und * 0.04, bMask);
      }

      // ================= HỒI 3: BIỂN ĐẢO (MAP 21 -> MAP 30) =================
      case 'rung_duoc_cua_song': {
        // Map 21: Bãi triều bùn cửa biển nhấp nhô gò rễ đước (+0.20m..+0.95m) & Cầu Bè Gỗ Rễ Nơm vồng qua lạch nước mặn
        const u = progressNW(x, z);
        let h = 0.2 + Math.sin(x * 0.05) * 0.18 + smoothstep(0.54, 0.86, u) * 0.62 + und * 0.28;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.88 && Math.abs(along) < bz.span * 0.68) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.68)) * Math.PI * 0.5);
            h = Math.max(h, 0.34 + arch * 0.92);
          }
        }
        return THREE.MathUtils.lerp(h, 0.96 + und * 0.04, bMask);
      }

      case 'nui_da_voi_ha_long': {
        // Map 22: Các bậc đảo đá vôi xếp lớp như vảy lưng rồng (+0.25m -> +1.15m -> +1.85m) nổi giữa Vịnh Hạ Long xanh lục bảo
        const u = progressNW(x, z);
        const scaleStep1 = smoothstep(0.18, 0.38, u) * 0.72;
        const scaleStep2 = smoothstep(0.56, 0.78, u) * 0.74;
        const ridge = Math.sin((x - z) * 0.07) * 0.22;
        const h = 0.26 + scaleStep1 + scaleStep2 + ridge + und * 0.26;
        return THREE.MathUtils.lerp(h, 1.72 + und * 0.05, bMask);
      }

      case 'nghia_dia_thuyen_co': {
        // Map 23: Rạn đá ngầm & xác chiến thuyền cổ làm cầu nghiêng vươn qua lạch biển mù sương
        const u = progressNW(x, z);
        let h = 0.22 + smoothstep(0.22, 0.85, u) * 0.88 + und * 0.28;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.88 && Math.abs(along) < bz.span * 0.68) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.68)) * Math.PI * 0.5);
            h = Math.max(h, 0.42 + arch * 1.12);
          }
        }
        return THREE.MathUtils.lerp(h, 1.18 + und * 0.04, bMask);
      }

      case 'rung_san_ho': {
        // Map 24: Thềm rạn san hô đa tầng dưới đáy vịnh (+0.22m..+1.35m), trũng nhẹ quanh lòng Cự Trai Ngọc trung tâm
        const u = progressNW(x, z);
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        const clamBasin = (1 - smoothstep(4.5, 14.5, dMid)) * -0.22;
        const h = 0.28 + smoothstep(0.16, 0.84, u) * 0.96 + clamBasin + und * 0.26;
        return THREE.MathUtils.lerp(h, 1.24 + und * 0.04, bMask);
      }

      case 'dao_hai_dang': {
        // Map 25: Mũi đá bazan Đảo Hải Đăng leo dốc rõ rệt từ bến đá (+0.25m) -> Sân Tháp Hải Đăng Lửa Xanh (+1.95m) -> Đỉnh Mũi Đảo Boss (+3.15m)
        const u = progressNW(x, z);
        const headland = smoothstep(0.1, 0.48, u) * 1.65 + smoothstep(0.55, 0.88, u) * 1.2;
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        let h = 0.26 + headland + und * 0.24;
        h = THREE.MathUtils.lerp(h, 1.92, (1 - smoothstep(7.0, 16.0, dMid)) * 0.8);
        return THREE.MathUtils.lerp(h, 3.12 + und * 0.05, bMask);
      }

      case 'dao_hoa_da': {
        // Map 26: Ba bậc thềm đá xóm chài cổ leo lên vách núi Hòn Vọng Phu (+0.24m -> +1.65m -> +2.85m)
        const u = progressNW(x, z);
        const t1 = smoothstep(0.18, 0.38, u) * 1.38;
        const t2 = smoothstep(0.58, 0.8, u) * 1.22;
        const dMid = Math.hypot(x - midC[0], z - midC[1]);
        let h = 0.24 + t1 + t2 + und * 0.22;
        h = THREE.MathUtils.lerp(h, 1.62, (1 - smoothstep(7.5, 16.5, dMid)) * 0.78);
        return THREE.MathUtils.lerp(h, 2.84 + und * 0.04, bMask);
      }

      case 'vuon_rong_sau': {
        // Map 27: Đồi cát & thảm tảo biển uốn sóng mềm mại dưới đáy đại dương (+0.22m..+1.32m)
        const u = progressNW(x, z);
        const swell = Math.sin(x * 0.055) * 0.22 + Math.cos(z * 0.052) * 0.2;
        const h = 0.26 + swell + smoothstep(0.2, 0.86, u) * 0.88 + und * 0.24;
        return THREE.MathUtils.lerp(h, 1.18 + und * 0.04, bMask);
      }

      case 'nui_lua_ngam': {
        // Map 28: Sườn đá hắc diện thạch leo lên vành Miệng Núi Lửa Ngầm (+0.26m -> +1.58m cầu nham thạch -> +2.15m Huyệt Đai Đồng 2 Tầng Chữ)
        const u = progressNW(x, z);
        let h = 0.26 + smoothstep(0.12, 0.86, u) * 1.78 + und * 0.28;
        if (bz) {
          const dx = x - bz.cx;
          const dz = z - bz.cz;
          const along = dx * bz.dirX + dz * bz.dirZ;
          const across = dx * bz.riverDirX + dz * bz.riverDirZ;
          if (Math.abs(across) < bz.width * 0.88 && Math.abs(along) < bz.span * 0.68) {
            const arch = Math.cos(clamp01(Math.abs(along) / (bz.span * 0.68)) * Math.PI * 0.5);
            h = Math.max(h, 0.52 + arch * 1.05);
          }
        }
        return THREE.MathUtils.lerp(h, 2.08 + und * 0.05, bMask);
      }

      case 'mat_bao_bien_dong': {
        // Map 29: Bệ đá cổ trồi giữa tâm Mắt Bão biển Đông (+0.30m -> +1.55m Đài Cột Sét Đứng Yên -> +2.45m Đàn Lôi Ấn)
        const u = progressNW(x, z);
        const climb = smoothstep(0.08, 0.5, u) * 1.2 + smoothstep(0.54, 0.88, u) * 0.95;
        const h = 0.28 + climb + und * 0.26;
        return THREE.MathUtils.lerp(h, 2.42 + und * 0.05, bMask);
      }

      case 'vuc_ha_long': {
        // Map 30: Thềm cổ thạch đáy Vực Hạ Long dẫn lên Tế Đàn Long Châu To Bằng Mặt Trăng (+0.28m -> +1.45m -> +2.35m)
        const u = progressNW(x, z);
        const abyssClimb = smoothstep(0.08, 0.48, u) * 1.12 + smoothstep(0.52, 0.88, u) * 0.92;
        const spineX = bossC[0] + (startC[0] - bossC[0]) * (1 - u);
        const spineZ = bossC[1] + (startC[1] - bossC[1]) * (1 - u);
        const crown = (1 - smoothstep(6.0, 34.0, Math.hypot(x - spineX, z - spineZ))) * 0.28;
        const h = 0.26 + abyssClimb + crown + und * 0.24;
        return THREE.MathUtils.lerp(h, 2.32 + und * 0.04, bMask);
      }

      default: {
        const R = kk?.rieng; // map 31–50
        if (!R) return und * 0.35;
        const cao = (a, b) => {
          const u = progressNW(a, b);
          const xaTam = Math.hypot(a - midC[0], b - midC[1]) / (sizeX * 0.4);
          let h = 0.28;
          if (R.doc === 'nui') h += R.leo * (1 - smoothstep(0.1, 1.08, xaTam)); // xoắn ốc leo lên đỉnh
          else if (R.doc === 'chao') h += 3.4 * smoothstep(0.12, 1.05, xaTam); // xoắn ốc xuống lòng chảo
          else h += R.leo * smoothstep(0.08, 0.9, u) - Math.min(0, R.leo);
          if (R.nghieng) h += R.nghieng * (0.5 + (a - b) / (sizeX + sizeZ)); // cả nền nghiêng về một bên
          return h;
        };
        return THREE.MathUtils.lerp(cao(x, z) + und * (R.kin || R.vuc === 'het' ? 0.1 : 0.26), cao(bossC[0], bossC[1]), bMask);
      }
    }
  }

  const WATER_FLOOR_BIOMES = new Set([
    'suoi_da_bac',
    'bach_dang',
    'trang_an',
    'bach_hac',
    'bai_boi_chon_lang',
    'bai_dau_to_trang',
    'thanh_co_loa',
    'gom_bat_trang',
    'de_vo',
    'dam_da_trach',
    'cho_dem_pho_hien',
    'luc_dau_giang',
    'cua_bien_ngu_tinh',
    'rung_duoc_cua_song',
    'nui_da_voi_ha_long',
    'nghia_dia_thuyen_co',
    'rung_san_ho',
    'dao_hai_dang',
    'dao_hoa_da',
    'vuon_rong_sau',
    'nui_lua_ngam',
    'mat_bao_bien_dong',
    'vuc_ha_long',
  ]);

  function heightAt(x, z) {
    if (maze.heightAt) return maze.heightAt(x, z); // map tự nặn địa hình riêng (Cổ Loa)
    const base = rawHeight(x, z);
    if (biome === 'cuc_phuong' || biome === 'dia_dao_cu_chi' || biome === 'dong_nguoi_xua') return base;
    const bMask = bossFlatMask(x, z);
    return base + tacticalRelief(x, z, bMask, !WATER_FLOOR_BIOMES.has(biome) && !kk?.rieng);
  }

  function normalAt(x, z, out = new THREE.Vector3()) {
    const eps = 0.4;
    const hL = heightAt(x - eps, z);
    const hR = heightAt(x + eps, z);
    const hD = heightAt(x, z - eps);
    const hU = heightAt(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
  }

  // Độ cao tuyệt đối của đỉnh mặt cắt lớp đất rừng (chỉ dùng cho Map 8 Địa Đạo Củ Chi)
  const cutawayCrustY = biome === 'dia_dao_cu_chi' || biome === 'dong_nguoi_xua' ? 0.55 : null;

  return { heightAt, normalAt, cutawayCrustY };
}
