import { dienSao } from './_khoi/thien_phat.js';

// Gậy thần nhịp 1, 2: một khối sao lao chéo từ trời xuống đúng chỗ địch
export default {
  id: 'ps_gt_attack',
  budget: { low: 18, mid: 36, high: 60 },
  create(ctx) {
    return dienSao(ctx, false, this.budget[ctx.quality] || 36);
  },
};
