// src/vfx/effects/bay_cot_tho.js
// Bẫy cột hành Thổ: vết nứt địa chấn vàng đất báo trước 1.0s -> trụ thạch nhũ đá ong trồi cao 3.8m.

import { createCotBayNguHanh } from './_khoi/cot_bay_ngu_hanh.js';

export default {
  id: 'bay_cot_tho',
  budget: { low: 4, mid: 16, high: 30 },
  create(ctx) {
    return createCotBayNguHanh(ctx, { styleIndex: 3, height: 3.8 });
  },
};
