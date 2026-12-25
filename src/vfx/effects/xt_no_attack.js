import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Lạc Hồng Thần Nỗ: loạt tên ngắn, mập và đanh; phát giữa kéo theo một dấu nổ lớn ở miệng nỗ.
export default {
  id: 'xt_no_attack',
  budget: { low: 3, mid: 7, high: 11 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 1.7, rong: 0.24, kieu: TEN.mui }, no: 1.05, tu: 40, so: this.budget, mat: 0.6 });
  },
};
