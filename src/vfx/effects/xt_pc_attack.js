import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Táng Tinh Châm: kim sáng như sao băng, ba vệt chập chờn lệch nhau.
export default {
  id: 'xt_pc_attack',
  budget: { low: 5, mid: 12, high: 18 },
  create(ctx) {
    return donBay(ctx, {
      ten: { dai: 2.6, rong: 0.17, kieu: TEN.kim },
      them: [{ dai: 1.9, rong: 0.09, kieu: TEN.kim, lech: [0.17, 0.1], tre: 0.45 }, { dai: 1.9, rong: 0.09, kieu: TEN.kim, lech: [-0.17, -0.06], tre: 0.75 }],
      no: 0.75, tu: 40, so: this.budget, mat: 1,
    });
  },
};
