import { dienDat } from './_khoi/thien_phat.js';

// Gậy thần hành Thổ nhịp 3: đài gai đá hai tầng
export default {
  id: 'ps_gt_t_attack3',
  budget: { low: 28, mid: 60, high: 96 },
  create(ctx) {
    return dienDat(ctx, true, this.budget[ctx.quality] || 60);
  },
};
