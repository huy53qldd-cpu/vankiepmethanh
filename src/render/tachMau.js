import * as THREE from 'three';
import data from '../data/tach_mau.json';

// Tách màu theo vai trò (src/data/tach_mau.json): nền trầm, nhân vật và quái có viền, đòn địch một màu đỏ.
// Map không có trong file thì giữ nguyên như cũ. ?mau_cu=1: tắt để so trước và sau.
const TAT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mau_cu');

export const tachMauCua = (biome) => (TAT ? null : data[biome] || null);

// Viền quái: một uniform chung cho mọi con, đổi khi vào map (0 = không viền)
export const uVienQuai = { value: new THREE.Color(0, 0, 0) };

export function ganTachMau(theme, biome) {
  const t = tachMauCua(biome);
  uVienQuai.value.set(t?.vienQuai?.mau || '#000000').multiplyScalar(t?.vienQuai?.manh || 0);
  if (!t) return theme;
  const out = { ...theme, tachMau: t };
  for (const [k, v] of Object.entries(t.canh || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...theme[k], ...v } : v;
  }
  return out;
}

// Làm nhạt hình mặt đất vẽ bằng code (không dùng canvas filter vì Safari trên iPhone không có)
export function nhatMauNen(g, W, H, biome) {
  const nen = tachMauCua(biome)?.nen;
  if (!nen) return;
  const im = g.getImageData(0, 0, W, H);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const xam = d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
    for (let j = 0; j < 3; j++) d[i + j] = (xam + (d[i + j] - xam) * nen.giuMau) * nen.sang;
  }
  g.putImageData(im, 0, 0);
}
