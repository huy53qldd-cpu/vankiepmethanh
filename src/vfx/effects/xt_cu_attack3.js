import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Hồng Bàng Cung nhịp 3: mũi tên lớn gấp rưỡi, hai luồng gió kẹp hai bên.
export default {
  id: 'xt_cu_attack3',
  budget: { low: 12, mid: 28, high: 44 },
  create(ctx) {
    return donBay(ctx, {
      ten: { dai: 4.6, rong: 0.72, kieu: TEN.mui },
      them: [{ dai: 3.2, rong: 0.13, kieu: TEN.kim, lech: [0.42, 0.05], tre: 0.6 }, { dai: 3.2, rong: 0.13, kieu: TEN.kim, lech: [-0.42, 0.05], tre: 0.6 }],
      no: 1.6, tu: 110, so: this.budget, mat: 2.6, rung: 0.12,
    });
  },
};
