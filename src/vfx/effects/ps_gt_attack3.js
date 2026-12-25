import { dienSao } from './_khoi/thien_phat.js';

// Gậy thần nhịp 3: sao lớn kèm ba mảnh nhỏ, tinh thể mọc thành vành quanh hố
export default {
  id: 'ps_gt_attack3',
  budget: { low: 28, mid: 60, high: 96 },
  create(ctx) {
    return dienSao(ctx, true, this.budget[ctx.quality] || 60);
  },
};
