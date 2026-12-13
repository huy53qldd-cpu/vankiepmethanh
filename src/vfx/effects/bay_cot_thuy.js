// src/vfx/effects/bay_cot_thuy.js
// Bẫy cột hành Thủy: vòng cổ ngữ lam băng báo trước 1.0s -> vòi rồng nước - sương băng xoáy cao 4.5m.

import { createCotBayNguHanh } from './_khoi/cot_bay_ngu_hanh.js';

export default {
  id: 'bay_cot_thuy',
  budget: { low: 4, mid: 16, high: 30 },
  create(ctx) {
    return createCotBayNguHanh(ctx, { styleIndex: 1, height: 4.5 });
  },
};
