// src/vfx/effects/bay_cot_moc.js
// Bẫy cột hành Mộc: vòng trống đồng rạn xanh ngọc báo trước 1.0s -> cột gai dây leo xoắn trồi cao 4.2m.

import { createCotBayNguHanh } from './_khoi/cot_bay_ngu_hanh.js';

export default {
  id: 'bay_cot_moc',
  budget: { low: 4, mid: 16, high: 30 },
  create(ctx) {
    return createCotBayNguHanh(ctx, { styleIndex: 0, height: 4.2 });
  },
};
