import { donBay } from './_khoi/don_bay.js';
import { TEN } from './_khoi/dam_net.js';

// Hồng Bàng Cung: một mũi tên khí dài hai mét rưỡi, đầu tên trắng nóng, đuôi rách; buông dây có dấu nổ xuyên ngay đầu cung.
export default {
  id: 'xt_cu_attack',
  budget: { low: 8, mid: 18, high: 28 },
  create(ctx) {
    return donBay(ctx, { ten: { dai: 3, rong: 0.42, kieu: TEN.mui }, no: 0.95, tu: 60, so: this.budget, mat: 1.6 });
  },
};
