import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Mảnh ngọc (Tán tu): quả cầu linh khí đặc màu kéo đuôi.
export default {
  id: 'tt_nt_attack',
  budget: { low: 6, mid: 14, high: 22 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 2, rong: 0.34, kieu: TEN.cau }, no: 0.8, tu: 60, so: this.budget, mat: 1.6 });
  },
};
