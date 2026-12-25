import { dienDat } from './_khoi/thien_phat.js';

// Gậy thần hành Thổ nhịp 1, 2: gai đá trồi dưới chân địch
export default {
  id: 'ps_gt_t_attack',
  budget: { low: 18, mid: 36, high: 60 },
  create(ctx) {
    return dienDat(ctx, false, this.budget[ctx.quality] || 36);
  },
};
