// src/vfx/effects/xt_pc_attack3.js
// Phi châm nhịp 3: tuyệt kỹ kim châm đoạt mệnh rực sáng.

import { buildPhiChamEffect } from './xt_pc_attack.js';

export default {
  id: 'xt_pc_attack3',
  budget: { low: 8, mid: 16, high: 30 },
  create(ctx) {
    return buildPhiChamEffect(ctx, true);
  },
};
