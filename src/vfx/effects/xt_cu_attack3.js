// src/vfx/effects/xt_cu_attack3.js
// Cung đỏ Xạ tiễn nhịp 3: mũi tên xuyên dương cực đại, phễu xoáy khí kép và đuôi sao chổi dài.

import { buildCungDoEffect } from './xt_cu_attack.js';

export default {
  id: 'xt_cu_attack3',
  budget: { low: 18, mid: 40, high: 80 },
  create(ctx) {
    return buildCungDoEffect(ctx, true);
  },
};
