import * as THREE from 'three';
import { getLandmarkSpriteTex } from './BiomeDecor.js';

// Bộ Sinh Kết Cấu Vật Liệu Mặt Đất & Vách Chắn Riêng Biệt cho 10 Map Vùng 1 (512x512 Seamless Procedural Textures):
// - Xóa bỏ 100% tình trạng lặp lại gạch đỏ (san.jpg / tuong.jpg) ở các map tự nhiên, sông biển, hang động, đèo núi, địa đạo, đền đá và đỉnh Đầu Rồng.
// - Cache cố định trên GPU, 0 tải thêm file nặng, giữ cứng 60 FPS.

const _cache = new Map();

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Vẽ hình lặp biên 4 phía (seamless wrap-around) trên canvas WxH
function drawWrapped(ctx, W, H, x, y, pad, fn) {
  const xs = [0];
  const ys = [0];
  if (x < pad) xs.push(W);
  if (x > W - pad) xs.push(-W);
  if (y < pad) ys.push(H);
  if (y > H - pad) ys.push(-H);
  for (const dx of xs) {
    for (const dy of ys) {
      ctx.save();
      ctx.translate(x + dx, y + dy);
      fn();
      ctx.restore();
    }
  }
}

function addGrain(ctx, W, H, rnd, darkAlpha = 0.14, lightAlpha = 0.09, count = 3400) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const sz = 1 + rnd() * 2.4;
    ctx.fillStyle = i % 2 === 0 ? `rgba(12,10,8,${darkAlpha * rnd()})` : `rgba(245,240,228,${lightAlpha * rnd()})`;
    ctx.fillRect(x, y, sz, sz);
  }
}

import { nhatMauNen } from '../render/tachMau.js';
import { chinhVanDat, khongKhiCua } from '../render/khongKhi.js';
import { vanDatRieng } from './VanDatRieng.js';

let biomeDangVe = null; // vân đất của map đang vẽ được chỉnh theo khong_khi.json

function buildCanvasTexture(key, painter, repeat = 1) {
  if (_cache.has(key)) return _cache.get(key);
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  painter(g, W, H);
  chinhVanDat(g, W, H, biomeDangVe);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (repeat !== 1) t.repeat.set(repeat, repeat);
  _cache.set(key, t);
  return t;
}

// Ảnh nền lát liền trong src/assets/canh-2d/ (nạp sẵn cùng kỳ quan của map); chưa có file thì dùng vân vẽ bằng code
function imageTexture(id) {
  const t = getLandmarkSpriteTex(id);
  if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function drawIrregularPoly(g, rx, ry, sides, rnd, jitter = 0.24) {
  g.beginPath();
  const a0 = rnd() * Math.PI * 2;
  for (let i = 0; i < sides; i++) {
    const a = a0 + (i / sides) * Math.PI * 2;
    const jr = 1 + (rnd() - 0.5) * jitter * 2;
    const px = Math.cos(a) * rx * jr;
    const py = Math.sin(a) * ry * jr;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
}

export function getBiomeTextureSet(biome, baseTex) {
  if (!biome || biome === 'cuc_phuong') return baseTex;
  biomeDangVe = biome;

  switch (biome) {
    // MAP 2: KHE SUỐI ĐÁ BẠC — Đá cuội bạc ướt lấp lánh & phiến đá suối rêu phong (không gạch đỏ!)
    case 'suoi_da_bac':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m2_pebble_slate', (g, W, H) => {
          const rnd = seededRand(20201);
          g.fillStyle = '#33464f';
          g.fillRect(0, 0, W, H);
          // Phiến đá suối phẳng xen cuội tròn bạc
          for (let i = 0; i < 62; i++) {
            const rx = 22 + rnd() * 28;
            const ry = 16 + rnd() * 22;
            const rot = rnd() * Math.PI;
            const shade = Math.round(92 + rnd() * 54);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 60, () => {
              g.rotate(rot);
              drawIrregularPoly(g, rx, ry, 7, rnd, 0.18);
              g.fillStyle = `rgb(${shade - 8},${shade + 4},${shade + 12})`;
              g.fill();
              g.lineWidth = 3;
              g.strokeStyle = 'rgba(16, 28, 34, 0.72)';
              g.stroke();
            });
          }
          // Cuội suối bạc bóng nước
          for (let i = 0; i < 165; i++) {
            const rx = 6 + rnd() * 13;
            const ry = 5 + rnd() * 10;
            const rot = rnd() * Math.PI;
            const l = Math.round(122 + rnd() * 68);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 24, () => {
              g.rotate(rot);
              g.beginPath();
              g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
              g.fillStyle = `rgb(${l - 6},${l + 5},${l + 14})`;
              g.fill();
              g.lineWidth = 1.8;
              g.strokeStyle = 'rgba(18, 30, 36, 0.65)';
              g.stroke();
              g.beginPath();
              g.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.35, ry * 0.22, 0, 0, Math.PI * 2);
              g.fillStyle = 'rgba(225, 248, 255, 0.26)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.12, 0.1);
        }),
        wildFloor: buildCanvasTexture('m2_stream_gravel', (g, W, H) => {
          const rnd = seededRand(20202);
          g.fillStyle = '#3c5259';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 90; i++) {
            const r = 14 + rnd() * 34;
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 45, () => {
              g.beginPath();
              g.arc(0, 0, r, 0, Math.PI * 2);
              g.fillStyle = i % 3 === 0 ? 'rgba(54, 108, 92, 0.28)' : 'rgba(118, 146, 158, 0.24)';
              g.fill();
            });
          }
          for (let i = 0; i < 320; i++) {
            const r = 2.5 + rnd() * 6.5;
            const v = Math.round(105 + rnd() * 75);
            g.fillStyle = `rgba(${v - 6},${v + 6},${v + 12},0.78)`;
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, r, 0, Math.PI * 2);
            g.fill();
          }
          addGrain(g, W, H, rnd, 0.14, 0.1);
        }),
        wall: buildCanvasTexture('m2_river_stone_wall', (g, W, H) => {
          const rnd = seededRand(20203);
          g.fillStyle = '#26343b';
          g.fillRect(0, 0, W, H);
          for (let y = 16; y < H; y += 38) {
            let x = (y % 76 === 0 ? 0 : 24);
            while (x < W) {
              const bw = 44 + rnd() * 36;
              const bh = 30 + rnd() * 6;
              const l = Math.round(88 + rnd() * 44);
              drawWrapped(g, W, H, x + bw * 0.5, y, 50, () => {
                drawIrregularPoly(g, bw * 0.48, bh * 0.48, 8, rnd, 0.14);
                g.fillStyle = `rgb(${l - 6},${l + 4},${l + 10})`;
                g.fill();
                g.lineWidth = 3;
                g.strokeStyle = '#182328';
                g.stroke();
              });
              x += bw + 4;
            }
          }
          for (let i = 0; i < 42; i++) {
            g.fillStyle = 'rgba(56, 118, 94, 0.34)';
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, 10 + rnd() * 20, 0, Math.PI * 2);
            g.fill();
          }
          addGrain(g, W, H, rnd, 0.15, 0.08);
        }),
      };

    // MAP 3: BÃI CỌC NGẦM BẠCH ĐẰNG — 100% Bùn đen ướt bóng sóng triều rút & vỏ hàu/cát sông (0% gạch!)
    case 'bach_dang':
    case 'rung_truc':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m3_tidal_mud', (g, W, H) => {
          const rnd = seededRand(30301);
          g.fillStyle = '#3d3932';
          g.fillRect(0, 0, W, H);
          // Gợn sóng bùn triều rút chéo tự nhiên
          for (let i = 0; i < 85; i++) {
            const y = rnd() * H;
            const amp = 6 + rnd() * 10;
            g.strokeStyle = i % 2 === 0 ? 'rgba(22, 24, 26, 0.48)' : 'rgba(116, 118, 112, 0.28)';
            g.lineWidth = 4 + rnd() * 7;
            g.beginPath();
            for (let x = -20; x <= W + 20; x += 24) {
              const py = y + Math.sin((x / W) * Math.PI * 4 + i * 0.7) * amp;
              if (x === -20) g.moveTo(x, py);
              else g.lineTo(x, py);
            }
            g.stroke();
          }
          // Vũng nước đọng loáng ánh trăng & xác vỏ sò/mảnh gỗ mục
          for (let i = 0; i < 48; i++) {
            const rx = 18 + rnd() * 34;
            const ry = 10 + rnd() * 20;
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 50, () => {
              g.rotate(rnd() * Math.PI);
              g.beginPath();
              g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
              g.fillStyle = i % 3 === 0 ? 'rgba(34, 58, 66, 0.44)' : 'rgba(84, 78, 68, 0.34)';
              g.fill();
            });
          }
          for (let i = 0; i < 120; i++) {
            g.fillStyle = i % 4 === 0 ? 'rgba(196, 204, 198, 0.45)' : 'rgba(46, 34, 22, 0.55)';
            g.fillRect(rnd() * W, rnd() * H, 3 + rnd() * 8, 2 + rnd() * 3);
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m3_estuary_silt', (g, W, H) => {
          const rnd = seededRand(30302);
          g.fillStyle = '#33342f';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 95; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 46, () => {
              g.beginPath();
              g.arc(0, 0, 14 + rnd() * 32, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(24, 42, 46, 0.38)' : 'rgba(92, 88, 76, 0.28)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.08, 4000);
        }),
        wall: buildCanvasTexture('m3_tidal_bank', (g, W, H) => {
          const rnd = seededRand(30303);
          g.fillStyle = '#2d2a24';
          g.fillRect(0, 0, W, H);
          for (let y = 0; y < H; y += 16) {
            g.fillStyle = y % 32 === 0 ? 'rgba(68, 62, 50, 0.38)' : 'rgba(18, 20, 22, 0.42)';
            g.fillRect(0, y, W, 10);
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 4: HANG CON MOONG — Nền đá vôi xanh đen ẩm ướt trong lòng hang tiền sử, đọng vũng nước phản chiếu & vách măng đá (0% gạch!)
    case 'hang_con_moong':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m4_cave_limestone', (g, W, H) => {
          const rnd = seededRand(40401);
          g.fillStyle = '#222830';
          g.fillRect(0, 0, W, H);
          // Mảng phiến đá vôi ẩm lạnh tự nhiên đa giác bất quy tắc + vũng nước đọng phản chiếu trong hang
          for (let i = 0; i < 48; i++) {
            const rx = 30 + rnd() * 44;
            const ry = 24 + rnd() * 36;
            const l = Math.round(52 + rnd() * 38);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 78, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 7, rnd, 0.28);
              g.fillStyle = `rgb(${l - 6},${l},${l + 9})`;
              g.fill();
              g.lineWidth = 2.4;
              g.strokeStyle = 'rgba(10, 14, 18, 0.78)';
              g.stroke();
            });
          }
          for (let i = 0; i < 18; i++) {
            const rx = 18 + rnd() * 28;
            const ry = 12 + rnd() * 20;
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 48, () => {
              g.rotate(rnd() * Math.PI);
              g.beginPath();
              g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
              g.fillStyle = 'rgba(18, 48, 62, 0.56)';
              g.fill();
              g.strokeStyle = 'rgba(110, 175, 198, 0.25)';
              g.lineWidth = 1.5;
              g.stroke();
            });
          }
          // Khe nứt địa chất tự nhiên
          g.strokeStyle = 'rgba(10, 13, 17, 0.76)';
          for (let i = 0; i < 34; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.lineWidth = 1.2 + rnd() * 2.2;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 5; s++) {
              cx += (rnd() - 0.5) * 46;
              cy += (rnd() - 0.5) * 46;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m4_cave_ochre', (g, W, H) => {
          const rnd = seededRand(40402);
          g.fillStyle = '#272e36';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 95; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 48, () => {
              g.beginPath();
              g.arc(0, 0, 12 + rnd() * 32, 0, Math.PI * 2);
              g.fillStyle = i % 3 === 0 ? 'rgba(38, 72, 82, 0.34)' : 'rgba(18, 22, 28, 0.40)';
              g.fill();
            });
          }
          // Vụn vỏ ốc suối tiền sử trắng ngà lấm tấm
          for (let i = 0; i < 160; i++) {
            g.fillStyle = 'rgba(202, 212, 216, 0.38)';
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, 1.4 + rnd() * 2.4, 0, Math.PI * 2);
            g.fill();
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wall: buildCanvasTexture('m4_stalagmite_wall', (g, W, H) => {
          const rnd = seededRand(40403);
          g.fillStyle = '#1d232b';
          g.fillRect(0, 0, W, H);
          // Rãnh chảy thạch nhũ dọc vách hang ẩm lạnh
          for (let x = 0; x < W; x += 14) {
            const w = 8 + rnd() * 10;
            const l = Math.round(44 + rnd() * 36);
            g.fillStyle = `rgba(${l - 6},${l},${l + 10},0.68)`;
            g.fillRect(x, 0, w, H);
            g.fillStyle = 'rgba(8, 12, 16, 0.62)';
            g.fillRect(x + w, 0, 3, H);
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 5: THỦY ĐỘNG HÀM RỒNG · TRÀNG AN — Đá vôi ngập nước xanh ngọc lục bảo & rêu đầm đen (0% gạch!)
    case 'trang_an':
    case 'dam_van_long':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m5_karst_limestone', (g, W, H) => {
          const rnd = seededRand(50501);
          g.fillStyle = '#334547';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 54; i++) {
            const rx = 28 + rnd() * 42;
            const ry = 22 + rnd() * 34;
            const l = Math.round(74 + rnd() * 46);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 75, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 8, rnd, 0.24);
              g.fillStyle = `rgb(${l - 10},${l + 6},${l + 8})`;
              g.fill();
              g.lineWidth = 2.5;
              g.strokeStyle = 'rgba(12, 24, 26, 0.74)';
              g.stroke();
            });
          }
          for (let i = 0; i < 45; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 36, () => {
              g.beginPath();
              g.arc(0, 0, 10 + rnd() * 24, 0, Math.PI * 2);
              g.fillStyle = 'rgba(44, 112, 92, 0.30)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wildFloor: buildCanvasTexture('m5_karst_silt', (g, W, H) => {
          const rnd = seededRand(50502);
          g.fillStyle = '#293b3d';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 95; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 45, () => {
              g.beginPath();
              g.arc(0, 0, 14 + rnd() * 30, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(42, 96, 84, 0.28)' : 'rgba(92, 116, 118, 0.24)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
        wall: buildCanvasTexture('m5_karst_wall', (g, W, H) => {
          const rnd = seededRand(50503);
          g.fillStyle = '#263436';
          g.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 18) {
            const l = Math.round(54 + rnd() * 38);
            g.fillStyle = `rgb(${l - 8},${l + 4},${l + 6})`;
            g.fillRect(x, 0, 13, H);
            g.fillStyle = '#152022';
            g.fillRect(x + 13, 0, 5, H);
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
      };

    // MAP 6: ĐÈO HẢI VÂN · HẢI VÂN QUAN — Đá tảng hoa cương xám lát đường đèo & tường đá pháo đài (0% gạch đỏ!)
    case 'deo_hai_van':
    case 'deo_da_deo':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m6_pass_flagstone', (g, W, H) => {
          const rnd = seededRand(60601);
          g.fillStyle = '#383f47';
          g.fillRect(0, 0, W, H);
          // Đá phiến xanh xám đa giác lớn lát đường thiên lý vượt đèo (không phải gạch nung nhỏ!)
          const rows = 6;
          const rowH = H / rows;
          for (let r = 0; r < rows; r++) {
            const cols = 4 + (r % 2);
            const colW = W / cols;
            const shift = (r % 2) * (colW * 0.45);
            for (let c = 0; c < cols; c++) {
              const cx = (c + 0.5) * colW + shift;
              const cy = (r + 0.5) * rowH;
              const l = Math.round(104 + rnd() * 38);
              drawWrapped(g, W, H, cx % W, cy, 90, () => {
                drawIrregularPoly(g, colW * 0.51, rowH * 0.51, 6, rnd, 0.12);
                g.fillStyle = `rgb(${l - 4},${l},${l + 8})`;
                g.fill();
                g.lineWidth = 4;
                g.strokeStyle = '#20262c';
                g.stroke();
              });
            }
          }
          addGrain(g, W, H, rnd, 0.15, 0.11, 4200);
        }),
        wildFloor: buildCanvasTexture('m6_mountain_scree', (g, W, H) => {
          const rnd = seededRand(60602);
          g.fillStyle = '#4c545e';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 110; i++) {
            const rx = 10 + rnd() * 24;
            const ry = 8 + rnd() * 18;
            const l = Math.round(92 + rnd() * 56);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 40, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 5, rnd, 0.25);
              g.fillStyle = `rgb(${l - 4},${l},${l + 6})`;
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wall: buildCanvasTexture('m6_fortress_granite', (g, W, H) => {
          const rnd = seededRand(60603);
          g.fillStyle = '#252b33';
          g.fillRect(0, 0, W, H);
          // Vách đá Trường Sơn gồ ghề tự nhiên phủ rêu núi (0% ô gạch chữ nhật!)
          for (let i = 0; i < 64; i++) {
            const rx = 28 + rnd() * 46;
            const ry = 22 + rnd() * 38;
            const l = Math.round(68 + rnd() * 44);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 76, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 6, rnd, 0.28);
              g.fillStyle = `rgb(${l - 5},${l},${l + 7})`;
              g.fill();
              g.strokeStyle = 'rgba(14, 18, 23, 0.78)';
              g.lineWidth = 3;
              g.stroke();
            });
          }
          for (let i = 0; i < 36; i++) {
            g.fillStyle = 'rgba(54, 96, 68, 0.28)';
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, 10 + rnd() * 22, 0, Math.PI * 2);
            g.fill();
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
      };

    // MAP 7: THUNG LŨNG MAI CHÂU — Đường đá phiến rêu xanh bản làng & bờ cỏ rơm lúa chín vàng (không đỏ cam!)
    case 'mai_chau':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m7_village_slate_earth', (g, W, H) => {
          const rnd = seededRand(70701);
          g.fillStyle = '#33362f';
          g.fillRect(0, 0, W, H);
          // Loang đất bản ẩm rêu xanh & cỏ thung lũng
          for (let i = 0; i < 85; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 52, () => {
              g.beginPath();
              g.arc(0, 0, 16 + rnd() * 34, 0, Math.PI * 2);
              g.fillStyle = i % 3 === 0 ? 'rgba(62, 86, 52, 0.34)' : 'rgba(72, 68, 56, 0.34)';
              g.fill();
            });
          }
          // Đá phiến xanh xám tự nhiên lát lối đi bản cổ
          for (let i = 0; i < 42; i++) {
            const rx = 20 + rnd() * 26;
            const ry = 14 + rnd() * 20;
            const l = Math.round(92 + rnd() * 38);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 52, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 7, rnd, 0.22);
              g.fillStyle = `rgb(${l - 4},${l + 2},${l})`;
              g.fill();
              g.lineWidth = 2.4;
              g.strokeStyle = 'rgba(22, 26, 20, 0.68)';
              g.stroke();
            });
          }
          // Sợi rơm lúa chín vàng rơi
          g.strokeStyle = 'rgba(228, 192, 86, 0.48)';
          g.lineWidth = 1.6;
          for (let i = 0; i < 135; i++) {
            const sx = rnd() * W;
            const sy = rnd() * H;
            const a = rnd() * Math.PI;
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx + Math.cos(a) * 11, sy + Math.sin(a) * 11);
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.14, 0.09);
        }),
        wildFloor: buildCanvasTexture('m7_highland_soil', (g, W, H) => {
          const rnd = seededRand(70702);
          g.fillStyle = '#3a422c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 95; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 48, () => {
              g.beginPath();
              g.arc(0, 0, 14 + rnd() * 32, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(154, 134, 52, 0.34)' : 'rgba(52, 74, 42, 0.36)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wall: buildCanvasTexture('m7_drystone_wall', (g, W, H) => {
          const rnd = seededRand(70703);
          g.fillStyle = '#382e22';
          g.fillRect(0, 0, W, H);
          // Kè đá cuội xếp khan truyền thống miền núi Tây Bắc
          for (let y = 18; y < H; y += 34) {
            let x = (y % 68 === 0 ? 0 : 20);
            while (x < W) {
              const rx = 20 + rnd() * 18;
              const ry = 13 + rnd() * 4;
              const l = Math.round(98 + rnd() * 42);
              drawWrapped(g, W, H, x + rx, y, 44, () => {
                g.beginPath();
                g.ellipse(0, 0, rx, ry, (rnd() - 0.5) * 0.18, 0, Math.PI * 2);
                g.fillStyle = `rgb(${l + 6},${l},${l - 8})`;
                g.fill();
                g.lineWidth = 2.6;
                g.strokeStyle = '#241c14';
                g.stroke();
              });
              x += rx * 2 + 3;
            }
          }
          addGrain(g, W, H, rnd, 0.15, 0.08);
        }),
      };

    // MAP 8: CỔ ĐỊA ĐẠO ĐẤT THÉP · CỦ CHI — Nền đất sét đá ong đào tay, vách mặt cắt đất thép có rễ cây & thảm lá rừng mặt trên (0% gạch!)
    case 'dia_dao_cu_chi':
    case 'dong_nguoi_xua':
      return {
        ...baseTex,
        floor: buildCanvasTexture(`m8_laterite_floor_${biome}`, (g, W, H) => {
          const rnd = seededRand(80801);
          g.fillStyle = '#6e3b22';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 95; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 52, () => {
              g.beginPath();
              g.arc(0, 0, 16 + rnd() * 36, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(138, 76, 44, 0.36)' : 'rgba(72, 34, 18, 0.36)';
              g.fill();
            });
          }
          // Lỗ rỗ tổ ong đặc trưng của đất sét đá ong Củ Chi & vết cuốc đào hầm
          for (let i = 0; i < 240; i++) {
            g.fillStyle = i % 3 === 0 ? 'rgba(38, 16, 8, 0.52)' : 'rgba(168, 98, 56, 0.36)';
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, 2 + rnd() * 5.5, 0, Math.PI * 2);
            g.fill();
          }
          addGrain(g, W, H, rnd, 0.18, 0.08, 4200);
          nhatMauNen(g, W, H, biome);
        }),
        wildFloor: buildCanvasTexture(`m8_earth_steel_clay_${biome}`, (g, W, H) => {
          const rnd = seededRand(80802);
          g.fillStyle = '#5c301b';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 110; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 45, () => {
              g.beginPath();
              g.arc(0, 0, 12 + rnd() * 28, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(124, 66, 36, 0.34)' : 'rgba(54, 24, 12, 0.38)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
          nhatMauNen(g, W, H, biome);
        }),
        wall: buildCanvasTexture('m8_cutaway_laterite_wall', (g, W, H) => {
          const rnd = seededRand(80803);
          // Địa tầng đất thép cắt lớp: đỉnh trên là lớp mùn rừng sẫm, giữa là đất sét đỏ có rễ cây đâm xuống, đáy là đá ong sẫm cứng
          const grad = g.createLinearGradient(0, 0, 0, H);
          grad.addColorStop(0.0, '#36281b');
          grad.addColorStop(0.16, '#6b3820');
          grad.addColorStop(0.65, '#7d4124');
          grad.addColorStop(1.0, '#4a2212');
          g.fillStyle = grad;
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 280; i++) {
            g.fillStyle = i % 2 === 0 ? 'rgba(32, 13, 6, 0.50)' : 'rgba(156, 86, 48, 0.34)';
            g.beginPath();
            g.arc(rnd() * W, rnd() * H, 2.5 + rnd() * 7, 0, Math.PI * 2);
            g.fill();
          }
          // Rễ cây rừng trắng ngà xuyên từ đỉnh mặt cắt xuống lòng vách hầm
          g.strokeStyle = 'rgba(182, 146, 102, 0.58)';
          for (let r = 0; r < 28; r++) {
            let rx = rnd() * W;
            let ry = 0;
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(rx, ry);
            for (let s = 0; s < 6; s++) {
              rx += (rnd() - 0.5) * 26;
              ry += 22 + rnd() * 28;
              g.lineTo(rx, ry);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.18, 0.07);
        }),
        top: buildCanvasTexture('m8_forest_crust_top', (g, W, H) => {
          const rnd = seededRand(80804);
          g.fillStyle = '#2b2419';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 110; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 42, () => {
              g.beginPath();
              g.arc(0, 0, 12 + rnd() * 26, 0, Math.PI * 2);
              g.fillStyle = i % 3 === 0 ? 'rgba(58, 76, 42, 0.34)' : 'rgba(78, 56, 34, 0.32)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.07);
        }),
      };

    // MAP 9: CHÂN NÚI TẢN VIÊN · TRẬN ĐỒ SƠN TINH — Đá xanh Tản Viên bản lớn chạm vân mây trang nghiêm (0% gạch đỏ!)
    case 'chan_nui_tan_vien':
    case 'den_thuong':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m9_temple_bluestone', (g, W, H) => {
          const rnd = seededRand(90901);
          g.fillStyle = '#333b3d';
          g.fillRect(0, 0, W, H);
          // Phiến đá xanh lớn vuông vức cổ kính của sân đền Thượng Tản Viên (4x4 tấm lớn / 512px)
          const step = 128;
          for (let y = 0; y < H; y += step) {
            const shift = ((y / step) % 2) * 64;
            for (let x = 0; x < W; x += step) {
              const l = Math.round(108 + rnd() * 26);
              drawWrapped(g, W, H, (x + shift + 64) % W, y + 64, 72, () => {
                g.fillStyle = `rgb(${l - 8},${l + 2},${l + 4})`;
                g.fillRect(-61, -61, 122, 122);
                g.strokeStyle = 'rgba(74, 98, 78, 0.38)';
                g.lineWidth = 2;
                g.strokeRect(-53, -53, 106, 106);
                g.strokeStyle = '#1f2628';
                g.lineWidth = 4;
                g.strokeRect(-61, -61, 122, 122);
              });
            }
          }
          for (let i = 0; i < 36; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 32, () => {
              g.beginPath();
              g.arc(0, 0, 8 + rnd() * 18, 0, Math.PI * 2);
              g.fillStyle = 'rgba(72, 108, 74, 0.24)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.13, 0.1);
        }),
        wildFloor: buildCanvasTexture('m9_sacred_terrace', (g, W, H) => {
          const rnd = seededRand(90902);
          g.fillStyle = '#4e5956';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 85; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 45, () => {
              g.beginPath();
              g.arc(0, 0, 14 + rnd() * 30, 0, Math.PI * 2);
              g.fillStyle = i % 2 === 0 ? 'rgba(74, 102, 76, 0.26)' : 'rgba(116, 126, 124, 0.26)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.14, 0.09);
        }),
        wall: buildCanvasTexture('m9_bluestone_wall', (g, W, H) => {
          const rnd = seededRand(90903);
          g.fillStyle = '#283032';
          g.fillRect(0, 0, W, H);
          for (let y = 0; y < H; y += 64) {
            const shift = ((y / 64) % 2) * 64;
            for (let x = 0; x < W; x += 128) {
              const l = Math.round(100 + rnd() * 28);
              drawWrapped(g, W, H, (x + shift + 64) % W, y + 32, 74, () => {
                g.fillStyle = `rgb(${l - 8},${l + 2},${l + 4})`;
                g.fillRect(-61, -29, 122, 58);
                g.strokeStyle = '#192022';
                g.lineWidth = 4;
                g.strokeRect(-61, -29, 122, 58);
              });
            }
          }
          addGrain(g, W, H, rnd, 0.14, 0.09);
        }),
      };

    // MAP 10: ĐỈNH ĐẦU RỒNG · ĐẠI PHONG ẤN TẢN VIÊN — Vảy Đá Bazan Sọ Rồng Hóa Đá nứt mạch dung nham vàng kim (0% gạch!)
    case 'dinh_tan_vien':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m10_dragon_skull_basalt', (g, W, H) => {
          const rnd = seededRand(101001);
          g.fillStyle = '#2a2e38';
          g.fillRect(0, 0, W, H);
          // Mảng vảy đá sọ rồng hóa thạch đa giác sẫm
          for (let i = 0; i < 58; i++) {
            const rx = 28 + rnd() * 38;
            const ry = 22 + rnd() * 32;
            const l = Math.round(58 + rnd() * 38);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 72, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, rx, ry, 6, rnd, 0.22);
              g.fillStyle = `rgb(${l - 4},${l},${l + 10})`;
              g.fill();
              g.lineWidth = 3;
              g.strokeStyle = '#151820';
              g.stroke();
            });
          }
          // Mạch rạn dung nham vàng cam âm ỉ dưới lớp đá sọ rồng
          for (let i = 0; i < 24; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = 'rgba(235, 132, 28, 0.52)';
            g.lineWidth = 2.2;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
              cx += (rnd() - 0.5) * 44;
              cy += (rnd() - 0.5) * 44;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wildFloor: buildCanvasTexture('m10_dragon_magma_crag', (g, W, H) => {
          const rnd = seededRand(101002);
          g.fillStyle = '#242832';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 85; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 45, () => {
              drawIrregularPoly(g, 16 + rnd() * 26, 14 + rnd() * 22, 6, rnd, 0.26);
              g.fillStyle = i % 5 === 0 ? 'rgba(186, 92, 22, 0.28)' : 'rgba(68, 76, 92, 0.34)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wall: buildCanvasTexture('m10_dragon_wall', (g, W, H) => {
          const rnd = seededRand(101003);
          g.fillStyle = '#1f232c';
          g.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 22) {
            const l = Math.round(52 + rnd() * 34);
            g.fillStyle = `rgb(${l - 4},${l},${l + 8})`;
            g.fillRect(x, 0, 16, H);
            g.fillStyle = 'rgba(210, 108, 24, 0.25)';
            g.fillRect(x + 16, 0, 2, H);
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
      };

    // ================= HỒI 2: SÔNG NƯỚC (MAP 11 -> MAP 20 · MẠCH MÁU SÔNG HỒNG) =================
    // MAP 11: NGÃ BA BẠCH HẠC — Bãi bồi phù sa đỏ nâu giao thoa cát bạc & sỏi cuội Tam Giang (hữu cơ đa hướng, 0% sọc kẻ!)
    case 'bach_hac':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m11_alluvial_confluence', (g, W, H) => {
          const rnd = seededRand(111101);
          g.fillStyle = '#4a382c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 64; i++) {
            const l = Math.round(74 + rnd() * 38);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 62, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 30, 14 + rnd() * 20, 7, rnd, 0.26);
              g.fillStyle = i % 3 === 0 ? 'rgba(92, 122, 124, 0.34)' : `rgba(${l + 18},${l},${l - 10},0.58)`;
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m11_river_bank_mud', (g, W, H) => {
          const rnd = seededRand(111102);
          g.fillStyle = '#332822';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 55; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 52, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 32, 14 + rnd() * 18, 6, rnd, 0.28);
              g.fillStyle = i % 2 === 0 ? 'rgba(104, 62, 42, 0.32)' : 'rgba(48, 82, 82, 0.28)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wall: buildCanvasTexture('m11_silt_bank_wall', (g, W, H) => {
          const rnd = seededRand(111103);
          g.fillStyle = '#3b2b22';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.07);
        }),
      };

    // MAP 12: BÃI BỒI CHÔN LÀNG — Gò cát phù sa vàng ấm đa hướng xen mảnh ngói mũi hài cổ (0% vạch kẻ song song!)
    case 'bai_boi_chon_lang':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m12_sandbar_dunes', (g, W, H) => {
          const rnd = seededRand(121201);
          g.fillStyle = '#6e5539';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 72; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 64, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 26 + rnd() * 34, 15 + rnd() * 20, 7, rnd, 0.28);
              g.fillStyle = i % 2 === 0 ? 'rgba(154, 122, 80, 0.34)' : 'rgba(84, 60, 36, 0.34)';
              g.fill();
            });
          }
          // Mảnh ngói đình cổ rải rác lộ khỏi cát
          for (let i = 0; i < 24; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 36, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 10 + rnd() * 9, 6 + rnd() * 6, 5, rnd, 0.18);
              g.fillStyle = 'rgba(118, 60, 38, 0.56)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.11, 4200);
        }),
        wildFloor: buildCanvasTexture('m12_deep_silt_sand', (g, W, H) => {
          const rnd = seededRand(121202);
          g.fillStyle = '#57422b';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 58; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 56, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 22 + rnd() * 30, 14 + rnd() * 18, 6, rnd, 0.26);
              g.fillStyle = i % 2 === 0 ? 'rgba(132, 102, 66, 0.28)' : 'rgba(62, 44, 26, 0.32)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.1, 4000);
        }),
        wall: buildCanvasTexture('m12_dune_wall', (g, W, H) => {
          const rnd = seededRand(121203);
          g.fillStyle = '#523e29';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.1);
        }),
      };

    // MAP 13: BÃI DÂU TƠ TRẮNG — Đất mùn bãi dâu xanh rêu đan chằng chịt sợi tơ tằm bạc óng ánh
    case 'bai_dau_to_trang':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m13_mulberry_silk_soil', (g, W, H) => {
          const rnd = seededRand(131301);
          g.fillStyle = '#2d3a2c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 56; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 54, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 20 + rnd() * 26, 14 + rnd() * 20, 6, rnd, 0.25);
              g.fillStyle = i % 2 === 0 ? 'rgba(58, 82, 52, 0.46)' : 'rgba(42, 54, 44, 0.52)';
              g.fill();
            });
          }
          // Các sợi tơ tằm trắng bạc đan nhẹ trên đất bãi dâu
          for (let i = 0; i < 38; i++) {
            const x0 = rnd() * W;
            const y0 = rnd() * H;
            const ang = rnd() * Math.PI;
            const len = 45 + rnd() * 75;
            g.strokeStyle = 'rgba(226, 234, 240, 0.26)';
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(x0, y0);
            g.quadraticCurveTo(x0 + Math.cos(ang) * len * 0.5 + 12, y0 + Math.sin(ang) * len * 0.5 - 10, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m13_silk_web_ground', (g, W, H) => {
          const rnd = seededRand(131302);
          g.fillStyle = '#263327';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 46; i++) {
            const x0 = rnd() * W;
            const y0 = rnd() * H;
            g.strokeStyle = 'rgba(218, 226, 232, 0.22)';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x0, y0);
            g.lineTo(x0 + (rnd() - 0.5) * 90, y0 + (rnd() - 0.5) * 90);
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wall: buildCanvasTexture('m13_mulberry_hedge_wall', (g, W, H) => {
          const rnd = seededRand(131303);
          g.fillStyle = '#253324';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 14: THÀNH CỔ LOA — Phiến đá ong đỏ sẫm xen đường gân đồng xoáy ốc Âu Lạc
    case 'thanh_co_loa':
      return {
        ...baseTex,
        floor: imageTexture('co_loa_da_ong') || buildCanvasTexture('m14_coloa_laterite_bronze', (g, W, H) => {
          const rnd = seededRand(141401);
          g.fillStyle = '#6e543c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            const l = Math.round(122 + rnd() * 40);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 68, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 32, 22 + rnd() * 24, 6, rnd, 0.18);
              g.fillStyle = `rgb(${l + 18},${l - 2},${l - 18})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = 'rgba(28, 18, 12, 0.78)';
              g.stroke();
            });
          }
          // Khảm mảnh đồng xanh gỉ cổ đại đa hướng
          for (let i = 0; i < 22; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 28, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 10 + rnd() * 10, 5 + rnd() * 6, 5, rnd, 0.22);
              g.fillStyle = 'rgba(84, 162, 138, 0.34)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.2, 0.08);
        }),
        wildFloor: imageTexture('co_loa_dat_co') || buildCanvasTexture('m14_coloa_rammed_earth', (g, W, H) => {
          const rnd = seededRand(141402);
          g.fillStyle = '#8c7c58';
          g.fillRect(0, 0, W, H);
          // Loang cỏ khô, cỏ xanh trên nền đất nện
          for (let i = 0; i < 90; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 56, () => {
              drawIrregularPoly(g, 14 + rnd() * 36, 10 + rnd() * 26, 9, rnd, 0.4);
              g.fillStyle = ['rgba(104, 124, 62, 0.26)', 'rgba(160, 144, 96, 0.22)', 'rgba(98, 78, 50, 0.2)'][i % 3];
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.2, 0.12, 4200);
        }),
        wall: buildCanvasTexture('m14_coloa_rampart_wall', (g, W, H) => {
          const rnd = seededRand(141403);
          g.fillStyle = '#422d20';
          g.fillRect(0, 0, W, H);
          for (let y = 0; y < H; y += 26) {
            g.fillStyle = 'rgba(110, 72, 46, 0.36)';
            g.fillRect(0, y, W, 14);
          }
          addGrain(g, W, H, rnd, 0.22, 0.07);
        }),
      };

    // MAP 15: LÀNG GỐM BÁT TRÀNG — Sân gạch nung xếp xương cá cổ truyền & mảnh sứ men lam rạn lửa
    case 'gom_bat_trang':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m15_battrang_herringbone', (g, W, H) => {
          const rnd = seededRand(151501);
          g.fillStyle = '#3d261e';
          g.fillRect(0, 0, W, H);
          // Sân phơi gốm lát đá nung đa giác sẫm xen mảnh gốm men lam trắng xanh
          for (let i = 0; i < 52; i++) {
            const l = Math.round(68 + rnd() * 36);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 62, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 26, 18 + rnd() * 20, 6, rnd, 0.2);
              g.fillStyle = `rgb(${l + 24},${l - 4},${l - 10})`;
              g.fill();
              g.lineWidth = 2.4;
              g.strokeStyle = '#1f110c';
              g.stroke();
            });
          }
          for (let i = 0; i < 28; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 24, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 7 + rnd() * 8, 5 + rnd() * 6, 5, rnd, 0.22);
              g.fillStyle = i % 2 === 0 ? 'rgba(210, 224, 238, 0.55)' : 'rgba(62, 106, 168, 0.55)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m15_kiln_ash_slag', (g, W, H) => {
          const rnd = seededRand(151502);
          g.fillStyle = '#2b1d19';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 20; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = 'rgba(235, 112, 32, 0.38)';
            g.lineWidth = 2.0;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 3; s++) {
              cx += (rnd() - 0.5) * 42;
              cy += (rnd() - 0.5) * 42;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wall: buildCanvasTexture('m15_kiln_wall', (g, W, H) => {
          const rnd = seededRand(151503);
          g.fillStyle = '#38211a';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 16: ĐÊ VỠ — Đất đê sét nâu đỏ nứt toạc thấm bùn lũ & bao tải cát gia cố đê
    case 'de_vo':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m16_breached_dike_clay', (g, W, H) => {
          const rnd = seededRand(161601);
          g.fillStyle = '#473428';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 50; i++) {
            const l = Math.round(68 + rnd() * 34);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 64, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 26 + rnd() * 30, 18 + rnd() * 24, 7, rnd, 0.25);
              g.fillStyle = `rgb(${l + 16},${l - 2},${l - 12})`;
              g.fill();
              g.lineWidth = 2.8;
              g.strokeStyle = 'rgba(26, 16, 12, 0.75)';
              g.stroke();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wildFloor: buildCanvasTexture('m16_flood_mud_wash', (g, W, H) => {
          const rnd = seededRand(161602);
          g.fillStyle = '#3b281e';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 52; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 54, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 22 + rnd() * 28, 14 + rnd() * 18, 6, rnd, 0.26);
              g.fillStyle = i % 2 === 0 ? 'rgba(132, 78, 52, 0.32)' : 'rgba(54, 34, 24, 0.36)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wall: buildCanvasTexture('m16_dike_earth_wall', (g, W, H) => {
          const rnd = seededRand(161603);
          g.fillStyle = '#3a291f';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.2, 0.07);
        }),
      };

    // MAP 17: ĐẦM DẠ TRẠCH — Bùn than bùn đầm sen xanh sẫm xen ván tre & lá lau rụng
    case 'dam_da_trach':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m17_reed_marsh_peat', (g, W, H) => {
          const rnd = seededRand(171701);
          g.fillStyle = '#25362e';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 54; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 58, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 28, 16 + rnd() * 20, 7, rnd, 0.26);
              g.fillStyle = i % 2 === 0 ? 'rgba(46, 78, 62, 0.48)' : 'rgba(34, 52, 48, 0.55)';
              g.fill();
            });
          }
          // Lá lau sậy khô rơi trên mặt đầm
          for (let i = 0; i < 42; i++) {
            const x = rnd() * W;
            const y = rnd() * H;
            const a = rnd() * Math.PI;
            g.strokeStyle = 'rgba(168, 156, 112, 0.34)';
            g.lineWidth = 2.2;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
        wildFloor: buildCanvasTexture('m17_marsh_moss_mud', (g, W, H) => {
          const rnd = seededRand(171702);
          g.fillStyle = '#1f2e28';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.07);
        }),
        wall: buildCanvasTexture('m17_reed_bank_wall', (g, W, H) => {
          const rnd = seededRand(171703);
          g.fillStyle = '#22332a';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 18: CHỢ ĐÊM PHỐ HIẾN — Đá xanh bến thương cảng & sàn gỗ lim phản chiếu ánh đèn lồng đỏ
    case 'cho_dem_pho_hien':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m18_phohien_slate_boardwalk', (g, W, H) => {
          const rnd = seededRand(181801);
          g.fillStyle = '#2f2b33';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            const l = Math.round(62 + rnd() * 34);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 66, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 30, 22 + rnd() * 24, 6, rnd, 0.16);
              g.fillStyle = `rgb(${l + 4},${l - 2},${l + 8})`;
              g.fill();
              g.lineWidth = 2.5;
              g.strokeStyle = '#17141a';
              g.stroke();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wildFloor: buildCanvasTexture('m18_phohien_canal_stone', (g, W, H) => {
          const rnd = seededRand(181802);
          g.fillStyle = '#221c28';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 52; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 56, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 22 + rnd() * 28, 16 + rnd() * 20, 6, rnd, 0.22);
              g.fillStyle = i % 2 === 0 ? 'rgba(68, 52, 74, 0.36)' : 'rgba(28, 22, 34, 0.42)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.08);
        }),
        wall: buildCanvasTexture('m18_phohien_balustrade_wall', (g, W, H) => {
          const rnd = seededRand(181803);
          g.fillStyle = '#34241e';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
      };

    // MAP 19: BẾN BÌNH THAN · LỤC ĐẦU GIANG — Đá tảng quân cảng Đông A & ván chiến thuyền nẹp đồng
    case 'luc_dau_giang':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m19_binhthan_naval_stone', (g, W, H) => {
          const rnd = seededRand(191901);
          g.fillStyle = '#36383d';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 50; i++) {
            const l = Math.round(68 + rnd() * 36);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 68, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 32, 20 + rnd() * 24, 6, rnd, 0.18);
              g.fillStyle = `rgb(${l + 6},${l + 2},${l - 2})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = '#191b1f';
              g.stroke();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m19_binhthan_river_cobble', (g, W, H) => {
          const rnd = seededRand(191902);
          g.fillStyle = '#2a2624';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 54; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 58, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 22 + rnd() * 28, 16 + rnd() * 20, 6, rnd, 0.24);
              g.fillStyle = i % 2 === 0 ? 'rgba(84, 72, 62, 0.36)' : 'rgba(38, 34, 32, 0.42)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
        wall: buildCanvasTexture('m19_naval_stone_wall', (g, W, H) => {
          const rnd = seededRand(191903);
          g.fillStyle = '#2f3238';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 20: CỬA BIỂN NGƯ TINH — Đá bazan đen cửa biển bám hà biển trắng & mạch huyết phù sa đỏ cam
    case 'cua_bien_ngu_tinh':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m20_abyssal_reef_basalt', (g, W, H) => {
          const rnd = seededRand(202001);
          g.fillStyle = '#1e2830';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 52; i++) {
            const l = Math.round(48 + rnd() * 34);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 70, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 34, 20 + rnd() * 28, 7, rnd, 0.24);
              g.fillStyle = `rgb(${l - 6},${l + 6},${l + 14})`;
              g.fill();
              g.lineWidth = 2.8;
              g.strokeStyle = '#0d141a';
              g.stroke();
            });
          }
          // Gân huyết mạch sông Hồng đỏ rực len qua ghềnh đá cửa biển
          for (let i = 0; i < 20; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = 'rgba(218, 78, 44, 0.42)';
            g.lineWidth = 2.2;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
              cx += (rnd() - 0.5) * 46;
              cy += (rnd() - 0.5) * 46;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wildFloor: buildCanvasTexture('m20_sea_foam_silt_rock', (g, W, H) => {
          const rnd = seededRand(202002);
          g.fillStyle = '#1a232b';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 45; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 46, () => {
              drawIrregularPoly(g, 16 + rnd() * 24, 12 + rnd() * 18, 6, rnd, 0.26);
              g.fillStyle = i % 3 === 0 ? 'rgba(176, 68, 42, 0.28)' : 'rgba(54, 92, 112, 0.34)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wall: buildCanvasTexture('m20_reef_cliff_wall', (g, W, H) => {
          const rnd = seededRand(202003);
          g.fillStyle = '#182028';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // ================= HỒI 3: BIỂN ĐẢO (MAP 21 -> MAP 30) =================
    // MAP 21: RỪNG ĐƯỚC CỬA SÔNG — Bùn phù sa mặn đan chằng chịt rễ đước nâu đỏ & vệt hàu trắng
    case 'rung_duoc_cua_song':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m21_mangrove_root_mud', (g, W, H) => {
          const rnd = seededRand(212101);
          g.fillStyle = '#2d2b24';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 62, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 28, 16 + rnd() * 20, 7, rnd, 0.28);
              g.fillStyle = i % 2 === 0 ? 'rgba(64, 74, 52, 0.45)' : 'rgba(42, 34, 26, 0.5)';
              g.fill();
            });
          }
          // Gân rễ đước bò ngang mặt bùn cửa sông
          for (let i = 0; i < 28; i++) {
            let rx = rnd() * W;
            let ry = rnd() * H;
            g.strokeStyle = 'rgba(112, 74, 48, 0.52)';
            g.lineWidth = 3.2;
            g.beginPath();
            g.moveTo(rx, ry);
            for (let s = 0; s < 4; s++) {
              rx += (rnd() - 0.5) * 52;
              ry += (rnd() - 0.5) * 52;
              g.lineTo(rx, ry);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
        wildFloor: buildCanvasTexture('m21_tidal_estuary_silt', (g, W, H) => {
          const rnd = seededRand(212102);
          g.fillStyle = '#222b26';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wall: buildCanvasTexture('m21_mangrove_bank_wall', (g, W, H) => {
          const rnd = seededRand(212103);
          g.fillStyle = '#2a3328';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 22: MÊ CUNG NÚI ĐÁ VÔI — Phiến đá vôi xám bạc xếp lớp như vảy lưng rồng & rêu ngọc vịnh biển
    case 'nui_da_voi_ha_long':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m22_dragon_scale_karst', (g, W, H) => {
          const rnd = seededRand(222201);
          g.fillStyle = '#333d42';
          g.fillRect(0, 0, W, H);
          // Họa tiết phiến đá xếp lớp hình vảy rồng tự nhiên
          for (let row = 0; row < 8; row++) {
            const y = (row / 8) * H;
            for (let col = 0; col < 6; col++) {
              const x = ((col + (row % 2) * 0.5) / 6) * W;
              drawWrapped(g, W, H, x, y, 56, () => {
                const l = Math.round(74 + rnd() * 34);
                drawIrregularPoly(g, 28, 20, 7, rnd, 0.16);
                g.fillStyle = `rgb(${l - 4},${l + 4},${l + 8})`;
                g.fill();
                g.lineWidth = 2.4;
                g.strokeStyle = '#1b2428';
                g.stroke();
              });
            }
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wildFloor: buildCanvasTexture('m22_karst_emerald_moss', (g, W, H) => {
          const rnd = seededRand(222202);
          g.fillStyle = '#26383a';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.17, 0.08);
        }),
        wall: buildCanvasTexture('m22_layered_limestone_wall', (g, W, H) => {
          const rnd = seededRand(222203);
          g.fillStyle = '#2c363c';
          g.fillRect(0, 0, W, H);
          for (let y = 8; y < H; y += 22) {
            g.fillStyle = 'rgba(18, 24, 28, 0.55)';
            g.fillRect(0, y, W, 3);
          }
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 23: NGHĨA ĐỊA THUYỀN CỔ — Đá ngầm bám hàu xen ván gỗ lim mục & đinh đồng gỉ xanh
    case 'nghia_dia_thuyen_co':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m23_shipwreck_plank_reef', (g, W, H) => {
          const rnd = seededRand(232301);
          g.fillStyle = '#2a2e34';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 36; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 72, () => {
              g.rotate((rnd() - 0.5) * 0.45);
              g.fillStyle = i % 3 === 0 ? '#4e3928' : '#3a424a';
              g.fillRect(-32, -10, 64, 20);
              g.strokeStyle = '#181c20';
              g.lineWidth = 2;
              g.strokeRect(-32, -10, 64, 20);
            });
          }
          addGrain(g, W, H, rnd, 0.17, 0.09);
        }),
        wildFloor: buildCanvasTexture('m23_barnacle_shoal', (g, W, H) => {
          const rnd = seededRand(232302);
          g.fillStyle = '#22282e';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.1);
        }),
        wall: buildCanvasTexture('m23_shoal_rock_wall', (g, W, H) => {
          const rnd = seededRand(232303);
          g.fillStyle = '#242b32';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 24: RỪNG SAN HÔ ĐÁY VỊNH — Cát xà cừ trắng lam xen mảnh san hô hồng đỏ & vân lưu ly
    case 'rung_san_ho':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m24_coral_pearl_seabed', (g, W, H) => {
          const rnd = seededRand(242401);
          g.fillStyle = '#203c4c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 54; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 58, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 20 + rnd() * 26, 15 + rnd() * 20, 7, rnd, 0.25);
              g.fillStyle = i % 4 === 0 ? 'rgba(186, 84, 118, 0.36)' : 'rgba(64, 138, 162, 0.42)';
              g.fill();
            });
          }
          addGrain(g, W, H, rnd, 0.14, 0.1);
        }),
        wildFloor: buildCanvasTexture('m24_biolum_coral_sand', (g, W, H) => {
          const rnd = seededRand(242402);
          g.fillStyle = '#1a3242';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wall: buildCanvasTexture('m24_coral_reef_wall', (g, W, H) => {
          const rnd = seededRand(242403);
          g.fillStyle = '#1c3444';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.09);
        }),
      };

    // MAP 25: ĐẢO HẢI ĐĂNG LỬA XANH — Phiến đá bazan đen ướt sóng phản chiếu mạch lửa xanh lam ngọc
    case 'dao_hai_dang':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m25_lighthouse_basalt_flagstone', (g, W, H) => {
          const rnd = seededRand(252501);
          g.fillStyle = '#1e2832';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            const l = Math.round(52 + rnd() * 32);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 68, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 28, 20 + rnd() * 22, 6, rnd, 0.16);
              g.fillStyle = `rgb(${l - 6},${l + 6},${l + 12})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = '#0e161e';
              g.stroke();
            });
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wildFloor: buildCanvasTexture('m25_wet_headland_rock', (g, W, H) => {
          const rnd = seededRand(252502);
          g.fillStyle = '#18222c';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wall: buildCanvasTexture('m25_headland_cliff_wall', (g, W, H) => {
          const rnd = seededRand(252503);
          g.fillStyle = '#1a242e';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 26: ĐẢO HÓA ĐÁ · HÒN VỌNG PHU — Đá xám hóa thạch trầm mặc đan mạch kim quang ấm áp
    case 'dao_hoa_da':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m26_petrified_village_stone', (g, W, H) => {
          const rnd = seededRand(262601);
          g.fillStyle = '#383a40';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 50; i++) {
            const l = Math.round(78 + rnd() * 32);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 66, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 26 + rnd() * 28, 20 + rnd() * 22, 6, rnd, 0.2);
              g.fillStyle = `rgb(${l},${l},${l + 4})`;
              g.fill();
              g.lineWidth = 2.4;
              g.strokeStyle = '#202228';
              g.stroke();
            });
          }
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wildFloor: buildCanvasTexture('m26_ashen_shingle', (g, W, H) => {
          const rnd = seededRand(262602);
          g.fillStyle = '#2c2e34';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
        wall: buildCanvasTexture('m26_monolith_cliff_wall', (g, W, H) => {
          const rnd = seededRand(262603);
          g.fillStyle = '#303238';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 27: VƯỜN RONG BIỂN SÂU — Cát biển xanh ngọc bích vương lá tảo bẹ & đốm nắng lọt từ mặt nước
    case 'vuon_rong_sau':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m27_deep_kelp_seabed', (g, W, H) => {
          const rnd = seededRand(272701);
          g.fillStyle = '#1b3a34';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 60, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 24 + rnd() * 28, 16 + rnd() * 20, 7, rnd, 0.26);
              g.fillStyle = i % 2 === 0 ? 'rgba(46, 114, 96, 0.44)' : 'rgba(28, 76, 68, 0.48)';
              g.fill();
            });
          }
          for (let i = 0; i < 30; i++) {
            const x = rnd() * W;
            const y = rnd() * H;
            g.strokeStyle = 'rgba(116, 224, 172, 0.32)';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + 14, y - 12, x + 28, y + 4);
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.15, 0.09);
        }),
        wildFloor: buildCanvasTexture('m27_kelp_moss_sand', (g, W, H) => {
          const rnd = seededRand(272702);
          g.fillStyle = '#152e2a';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.08);
        }),
        wall: buildCanvasTexture('m27_kelp_trench_wall', (g, W, H) => {
          const rnd = seededRand(272703);
          g.fillStyle = '#18342e';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 28: NÚI LỬA NGẦM NGOÀI KHƠI — Đá hắc diện thạch đen bóng rạn khe dung nham đỏ cam dưới đáy biển
    case 'nui_lua_ngam':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m28_submarine_magma_obsidian', (g, W, H) => {
          const rnd = seededRand(282801);
          g.fillStyle = '#1e1616';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 50; i++) {
            const l = Math.round(42 + rnd() * 28);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 68, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 30, 20 + rnd() * 24, 6, rnd, 0.24);
              g.fillStyle = `rgb(${l + 6},${l - 2},${l - 2})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = '#0d0808';
              g.stroke();
            });
          }
          for (let i = 0; i < 24; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = 'rgba(255, 98, 32, 0.56)';
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
              cx += (rnd() - 0.5) * 44;
              cy += (rnd() - 0.5) * 44;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wildFloor: buildCanvasTexture('m28_volcanic_ash_crust', (g, W, H) => {
          const rnd = seededRand(282802);
          g.fillStyle = '#281814';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.09);
        }),
        wall: buildCanvasTexture('m28_obsidian_crag_wall', (g, W, H) => {
          const rnd = seededRand(282803);
          g.fillStyle = '#1c1212';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 29: MẮT BÃO BIỂN ĐÔNG — Đá phiến xanh lam sẫm khắc vết sét cháy kim quang
    case 'mat_bao_bien_dong':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m29_storm_eye_lightning_slate', (g, W, H) => {
          const rnd = seededRand(292901);
          g.fillStyle = '#1a2232';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 48; i++) {
            const l = Math.round(54 + rnd() * 34);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 68, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 30, 20 + rnd() * 24, 6, rnd, 0.2);
              g.fillStyle = `rgb(${l - 6},${l + 2},${l + 16})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = '#0c121c';
              g.stroke();
            });
          }
          for (let i = 0; i < 18; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = 'rgba(130, 224, 255, 0.45)';
            g.lineWidth = 2.0;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 3; s++) {
              cx += (rnd() - 0.5) * 42;
              cy += (rnd() - 0.5) * 42;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.15, 0.1);
        }),
        wildFloor: buildCanvasTexture('m29_tempest_wet_slate', (g, W, H) => {
          const rnd = seededRand(292902);
          g.fillStyle = '#151c2a';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.09);
        }),
        wall: buildCanvasTexture('m29_storm_basalt_wall', (g, W, H) => {
          const rnd = seededRand(292903);
          g.fillStyle = '#161e2c';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    // MAP 30: VỰC HẠ LONG · LONG CHÂU ĐÁY VỰC — Đá ngọc bích thâm hải khảm vân Long Châu vàng kim & lam quang
    case 'vuc_ha_long':
      return {
        ...baseTex,
        floor: buildCanvasTexture('m30_halong_abyss_jade_stone', (g, W, H) => {
          const rnd = seededRand(303001);
          g.fillStyle = '#142636';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 52; i++) {
            const l = Math.round(52 + rnd() * 36);
            drawWrapped(g, W, H, rnd() * W, rnd() * H, 70, () => {
              g.rotate(rnd() * Math.PI);
              drawIrregularPoly(g, 28 + rnd() * 32, 22 + rnd() * 26, 7, rnd, 0.2);
              g.fillStyle = `rgb(${l - 10},${l + 10},${l + 22})`;
              g.fill();
              g.lineWidth = 2.6;
              g.strokeStyle = '#09141e';
              g.stroke();
            });
          }
          // Vân linh mạch Long Châu ánh vàng kim & lam ngọc dưới đáy vực
          for (let i = 0; i < 20; i++) {
            let cx = rnd() * W;
            let cy = rnd() * H;
            g.strokeStyle = i % 2 === 0 ? 'rgba(92, 238, 255, 0.44)' : 'rgba(246, 198, 92, 0.38)';
            g.lineWidth = 2.2;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
              cx += (rnd() - 0.5) * 46;
              cy += (rnd() - 0.5) * 46;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          addGrain(g, W, H, rnd, 0.15, 0.1);
        }),
        wildFloor: buildCanvasTexture('m30_dragon_pearl_abyss_floor', (g, W, H) => {
          const rnd = seededRand(303002);
          g.fillStyle = '#10202e';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.16, 0.1);
        }),
        wall: buildCanvasTexture('m30_abyssal_trench_wall', (g, W, H) => {
          const rnd = seededRand(303003);
          g.fillStyle = '#101e2c';
          g.fillRect(0, 0, W, H);
          addGrain(g, W, H, rnd, 0.18, 0.08);
        }),
      };

    default: {
      const rieng = khongKhiCua(biome)?.rieng; // map 31–50
      return rieng ? { ...baseTex, ...vanDatRieng(buildCanvasTexture, biome, rieng) } : baseTex;
    }
  }
}
