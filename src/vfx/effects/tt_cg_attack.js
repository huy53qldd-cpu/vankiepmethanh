import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Cung gỗ (Tán tu): mũi tên khí gọn, đủ rõ mà không lấn cung thần.
export default {
  id: 'tt_cg_attack',
  budget: { low: 6, mid: 14, high: 22 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 2.3, rong: 0.3, kieu: TEN.mui }, no: 0.7, tu: 40, so: this.budget, mat: 1 });
  },
};
