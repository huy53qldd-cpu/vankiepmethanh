import { donChem } from './_khoi/don_chem.js';

// Đại Kiếm Đồng nhịp 1, 2: một nhát trăng khuyết lớn kín tầm chém, nét gió mảnh chạy ngoài, bóng mực đuổi trong. Hai nhịp nghiêng ngược nhau thành chữ X.
export const NET_KIEM = [
  { ng: 24, R: 1.08, w: 0.56, tu: 100, quet: -196, giay: 0.08, tan: 0.26 },
  { ng: 30, R: 1.22, w: 0.09, tu: 78, quet: -150, tre: 0.03, giay: 0.08, tan: 0.2, no: 0.12 },
  { ng: 15, R: 0.72, w: 0.2, tu: 84, quet: -170, tre: 0.035, giay: 0.08, tan: 0.2, no: 0.16 },
];
export default {
  id: 'ds_kd_attack',
  budget: { low: 12, mid: 24, high: 38 },
  create(ctx) {
    return donChem(ctx, { net: NET_KIEM, so: this.budget, chop: { co: 0.55, u: 0.62 } });
  },
};
