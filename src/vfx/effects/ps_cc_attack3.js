import { buildChuoiCuomEffect } from './ps_cc_attack.js';

// Chuỗi hạt cườm nhịp 3 "Bách Châu Quy Tông": bản lớn của cùng một chiêu, xem ps_cc_attack.js
export default {
  id: 'ps_cc_attack3',
  budget: { low: 30, mid: 70, high: 110 },
  create(ctx) {
    return buildChuoiCuomEffect(ctx, true, this.budget[ctx.quality] || 70);
  },
};
