import { donChem } from './_khoi/don_chem.js';

// Kiếm đồng (Tán tu) nhịp 1, 2: nhát gọn và mảnh hơn Đại Kiếm, hai nét song song chạy sát nhau.
export default {
  id: 'tt_dk_attack',
  budget: { low: 10, mid: 20, high: 32 },
  create(ctx) {
    return donChem(ctx, {
      net: [
        { ng: 26, R: 1.04, w: 0.42, tu: 96, quet: -186, giay: 0.07, tan: 0.24 },
        { ng: 20, R: 0.8, w: 0.16, tu: 80, quet: -160, tre: 0.03, giay: 0.07, tan: 0.2, no: 0.14 },
        { ng: 31, R: 1.16, w: 0.07, tu: 70, quet: -140, tre: 0.035, giay: 0.07, tan: 0.18, no: 0.12 },
      ],
      so: this.budget,
      chop: { co: 0.48, u: 0.62 },
    });
  },
};
