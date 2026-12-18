import * as THREE from 'three';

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
  const progDenom = Math.max(20, (startC[0] - bossC[0]) + (startC[1] - bossC[1]));
  const progressNW = (x, z) => clamp01(((startC[0] - x) + (startC[1] - z)) / progDenom);

  // Hệ số làm phẳng nhẹ mặt sàn đấu trường Boss (để vòng cảnh báo & chân Boss 5.5m tiếp đất khít 100%)
  const bossFlatMask = (x, z) => {
    const d = Math.hypot(x - bossC[0], z - bossC[1]);
    return 1 - smoothstep(bossR - 2.5, bossR + 11.0, d);
  };

  function rawHeight(x, z) {
    const und = ridgeFbm(x, z);
    const bMask = bossFlatMask(x, z);

    switch (biome) {
      case 'cuc_phuong': {
        // Map 1: Gò rễ đại thụ & tiền đồn cao (+0.82m), lòng Hố Cổ Trống Đồng Chìm trũng sâu (-0.78m), Tử Địa Huyệt Boss trũng (-0.65m)
        const dStart = Math.hypot(x - startC[0], z - startC[1]);
        const dDrum = Math.hypot(x - drumC[0], z - drumC[1]);
        const outpostHill = (1 - smoothstep(8, 34, dStart)) * 0.72;
        const drumBasin = (1 - smoothstep(5.5, 19.5, dDrum)) * -0.92;
        const jungleMounds = und * 0.78 * (1 - bMask * 0.85);
        const h = 0.18 + outpostHill + drumBasin + jungleMounds;
        return THREE.MathUtils.lerp(h, -0.65 + und * 0.08, bMask);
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
        // Map 10: Sống Trán Hóa Thạch Đầu Rồng Khổng Lồ trồi giữa Biển Mây (-5.8m):
        // Sống mũi Đông Nam (+0.25m) leo dần dọc các kẽ đá dung nham qua Trán Giữa (+1.95m)
        // vươn thẳng lên Đỉnh Sọ Rồng & Đại Đinh Phong Ấn (+3.75m)! Hốc Mắt Rồng bên vách trái sụt sâu (-1.65m).
        const u = progressNW(x, z);
        const spineClimb = smoothstep(0.05, 0.50, u) * 1.85 + smoothstep(0.50, 0.88, u) * 1.65;
        // Sống đầu rồng vồng cao ở trục giữa xương sống, thoải dần ra hai gờ vách biển mây
        const spineX = bossC[0] + (startC[0] - bossC[0]) * (1 - u);
        const spineZ = bossC[1] + (startC[1] - bossC[1]) * (1 - u);
        const offSpine = Math.hypot(x - spineX, z - spineZ);
        const crownArch = (1 - smoothstep(6.0, 36.0, offSpine)) * 0.42;
        const h = 0.22 + spineClimb + crownArch + und * 0.34;
        return THREE.MathUtils.lerp(h, 3.75 + und * 0.05, bMask);
      }

      default:
        return und * 0.35;
    }
  }

  function heightAt(x, z) {
    return rawHeight(x, z);
  }

  function normalAt(x, z, out = new THREE.Vector3()) {
    const eps = 0.4;
    const hL = rawHeight(x - eps, z);
    const hR = rawHeight(x + eps, z);
    const hD = rawHeight(x, z - eps);
    const hU = rawHeight(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
  }

  // Độ cao tuyệt đối của đỉnh mặt cắt lớp đất rừng (chỉ dùng cho Map 8 Địa Đạo Củ Chi)
  const cutawayCrustY = biome === 'dia_dao_cu_chi' || biome === 'dong_nguoi_xua' ? 0.55 : null;

  return { heightAt, normalAt, cutawayCrustY };
}
