// src/vfx/effects/xt_no_attack3.js
// Nỏ Liên Châu nhịp 3: loạt 5 tên nỏ cường hóa rực sáng.

import { buildNoBoltEffect } from './xt_no_attack.js';

export default {
  id: 'xt_no_attack3',
  budget: { low: 6, mid: 12, high: 24 },
  create(ctx) {
    return buildNoBoltEffect(ctx, true);
  },
};
