import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

export default {
  id: 'tt_nt_attack3',
  budget: { low: 9, mid: 20, high: 32 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 3, rong: 0.56, kieu: TEN.cau }, no: 1.25, tu: 100, so: this.budget, mat: 2.4, rung: 0.08 });
  },
};
