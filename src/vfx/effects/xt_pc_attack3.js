import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Táng Tinh Châm nhịp 3: kim lớn, đuôi sao băng dài.
export default {
  id: 'xt_pc_attack3',
  budget: { low: 7, mid: 16, high: 26 },
  create(ctx) {
    return donBay(ctx, {
      ten: { dai: 3.8, rong: 0.28, kieu: TEN.kim },
      them: [{ dai: 2.6, rong: 0.12, kieu: TEN.kim, lech: [0.26, 0.12], tre: 0.6 }, { dai: 2.6, rong: 0.12, kieu: TEN.kim, lech: [-0.26, -0.08], tre: 0.95 }],
      no: 1.25, tu: 70, so: this.budget, mat: 1.8, rung: 0.08,
    });
  },
};
