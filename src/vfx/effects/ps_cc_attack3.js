// src/vfx/effects/ps_cc_attack3.js
// Chuỗi cườm nhịp 3: thập nhị linh châu hợp nhất thành đại luồng xuyên thấu.

import { buildChuoiCuomEffect } from './ps_cc_attack.js';

export default {
  id: 'ps_cc_attack3',
  budget: { low: 20, mid: 42, high: 80 },
  create(ctx) {
    return buildChuoiCuomEffect(ctx, true);
  },
};
