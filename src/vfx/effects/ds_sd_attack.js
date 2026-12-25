import { donChem } from './_khoi/don_chem.js';

// Song đao Nghịch Lân nhịp 1 (tay trái), 2 (tay phải): nhát chéo dốc và hẹp như vuốt rồng, hai vệt vuốt mảnh chạy kèm. Đánh liền hai nhịp thành chữ X.
export default {
  id: 'ds_sd_attack',
  budget: { low: 8, mid: 18, high: 28 },
  create(ctx) {
    return donChem(ctx, {
      net: [
        { ng: 44, R: 0.94, w: 0.42, tu: 96, quet: -186, giay: 0.065, tan: 0.22 },
        { ng: 50, R: 1.08, w: 0.1, tu: 80, quet: -156, tre: 0.02, giay: 0.065, tan: 0.2, no: 0.08 },
        { ng: 37, R: 0.74, w: 0.13, tu: 80, quet: -160, tre: 0.03, giay: 0.065, tan: 0.2, no: 0.12 },
      ],
      so: this.budget,
      chop: { co: 0.5, u: 0.7 },
    });
  },
};
