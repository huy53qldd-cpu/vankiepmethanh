import story from '../data/story.json';

// Ai đang nói bên tai người chơi: thường là tàn hồn sư phụ, riêng quãng mất ngọc bội (map 35–40) là lời khác.
// luc: 'enter' | 'after' | 'boss'
export function nguoiNoi(mapId, luc = 'enter') {
  const m = story.maps[mapId];
  return m?.speakers?.[luc] || 'Tàn hồn Sư phụ (Ngọc bội)';
}
