import { donChem } from './_khoi/don_chem.js';

// Trường giáo nhịp 2 "Hoành Tảo Thiên Quân": một nhát quét rất rộng và dẹt, vươn dài nhất trong các vũ khí, bụi bốc theo mép ngoài.
export default {
  id: 'ds_gi_attack2',
  budget: { low: 14, mid: 28, high: 44 },
  create(ctx) {
    return donChem(ctx, {
      theoQuet: true,
      cao: 0.95,
      net: [
        { ng: 7, R: 1.0, w: 0.34, tu: 134, quet: -274, giay: 0.95, tan: 0.32 },
        { ng: 13, R: 0.76, w: 0.13, tu: 116, quet: -240, tre: 0.15, giay: 0.95, tan: 0.26, no: 0.14 },
        { ng: 2, R: 1.08, w: 0.05, tu: 110, quet: -220, tre: 0.2, giay: 0.9, tan: 0.24, no: 0.08 },
      ],
      so: this.budget,
      manh: 1.2,
      khoi: 8,
      chop: { co: 0.7, u: 0.5 },
    });
  },
};
