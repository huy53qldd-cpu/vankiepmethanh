import data from '../data/looks.json';

// Bộ màu đang dùng (src/data/looks.json). Thêm ?look=tên vào địa chỉ để xem thử bộ khác.
const pick = new URLSearchParams(window.location.search).get('look');
export const look = data.looks[pick] || data.looks[data.active];

// Đổi đèn khi chuyển giữa mê cung và làng
export function applyLights({ ambient, sun, rim }, c) {
  ambient.color.set(c.sky);
  ambient.groundColor.set(c.earth);
  ambient.intensity = c.ambient;
  sun.color.set(c.sunColor);
  sun.intensity = c.sun;
  rim.color.set(c.rimColor);
  rim.intensity = c.rim;
}
