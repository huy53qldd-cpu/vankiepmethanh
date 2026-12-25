import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Lạc Hồng Thần Nỗ nhịp 3: tên to gần gấp đôi, miệng nỗ phụt lửa mạnh.
export default {
  id: 'xt_no_attack3',
  budget: { low: 5, mid: 11, high: 18 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 2.7, rong: 0.42, kieu: TEN.mui }, no: 1.6, tu: 80, so: this.budget, mat: 1.1, rung: 0.1 });
  },
};
