import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

export default {
  id: 'tt_cg_attack3',
  budget: { low: 8, mid: 20, high: 32 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 3.3, rong: 0.46, kieu: TEN.mui }, no: 1.1, tu: 70, so: this.budget, mat: 1.8, rung: 0.08 });
  },
};
