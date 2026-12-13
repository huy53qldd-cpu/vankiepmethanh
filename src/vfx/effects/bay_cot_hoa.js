// src/vfx/effects/bay_cot_hoa.js
// Bẫy cột hành Hỏa: mạch dung nham đỏ cam rạn nứt báo trước 1.0s -> cột lửa cuộn cao 4.8m kèm tàn lửa bay lên.

import { createCotBayNguHanh } from './_khoi/cot_bay_ngu_hanh.js';

export default {
  id: 'bay_cot_hoa',
  budget: { low: 4, mid: 16, high: 30 },
  create(ctx) {
    return createCotBayNguHanh(ctx, { styleIndex: 2, height: 4.8 });
  },
};
