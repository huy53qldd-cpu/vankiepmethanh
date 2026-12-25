import * as THREE from 'three';
import data from '../data/khong_khi.json';

// Không khí riêng của từng map (src/data/khong_khi.json, sinh từ tools/khong_khi.py):
// trời, sương, nắng, màu đất, bố cục, địa hình, thời tiết và cảnh vật. HUY 2026-12-25: vibe một map không được lặp lại.
// ?canh_cu=1: tắt để so trước và sau.
const TAT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('canh_cu');

export const khongKhiCua = (biome) => (TAT && !data[biome]?.rieng ? null : data[biome] || null);

const toi = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

// Đè bộ màu của map lên theme. Gần Huyệt Boss chỉ tối đi, không đổi sang màu khác, để map giữ nguyên chất riêng.
export function ganKhongKhi(theme, biome) {
  const k = khongKhiCua(biome);
  if (!k) return theme;
  const out = { ...theme };
  for (const [key, v] of Object.entries(k.canh || {})) {
    out[key] = v && typeof v === 'object' && !Array.isArray(v) ? { ...theme[key], ...v } : v;
  }
  const c = k.canh?.colors;
  if (c) {
    out.dread = {
      radius: 40,
      background: toi(k.canh.background, 0.5),
      sky: c.sky,
      earth: toi(c.earth, 0.7),
      ambient: c.ambient * 0.78,
      sunColor: c.sunColor,
      sun: c.sun * 0.7,
      rimColor: c.rimColor,
      rim: c.rim * 1.25,
    };
  }
  // Vân đất đã sáng lên nên đèn nướng sẵn phải bớt, không thì mép đường cháy trắng
  if (!k.canh?.light?.power && k.nen?.sang) out.light = { ...out.light, power: out.light.power * 0.3, hero: out.light.hero * 0.6 };
  out.tienCanhPreset = {
    ...theme.tienCanhPreset,
    sunbeamColor: k.tia || null,
    moteColor: k.hat,
    ...(k.nuoc ? { waterDeep: k.nuoc[0], waterShallow: k.nuoc[1], waterFoam: k.nuoc[2], kieuNuoc: k.kieuNuoc || 0 } : {}),
  };
  return out;
}

// Vân mặt đất vẽ bằng code có màu rất đậm nên map nào cũng ra nâu xanh. Rút bớt màu và đưa về độ sáng định trước,
// để màu đất do bảng không khí quyết định, vân vẫn giữ nguyên.
export function chinhVanDat(g, W, H, biome) {
  const nen = khongKhiCua(biome)?.nen;
  if (!nen || !nen.sang) return;
  const im = g.getImageData(0, 0, W, H);
  const d = im.data;
  let tong = 0;
  for (let i = 0; i < d.length; i += 4) tong += d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
  const tb = tong / (d.length / 4);
  const dich = nen.sang * 255;
  for (let i = 0; i < d.length; i += 4) {
    const xam = d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
    for (let j = 0; j < 3; j++) d[i + j] = dich + (xam - tb) * (nen.net || 1.35) + (d[i + j] - xam) * nen.giuMau;
  }
  g.putImageData(im, 0, 0);
}
