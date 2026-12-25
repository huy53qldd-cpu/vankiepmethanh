import { donChem } from './_khoi/don_chem.js';

// Kiếm đồng (Tán tu) nhịp 3: một vòng chém khép kín, vòng chấn mảnh dưới đất.
export default {
  id: 'tt_dk_attack3',
  budget: { low: 16, mid: 32, high: 50 },
  create(ctx) {
    return donChem(ctx, {
      net: [
        { ng: 9, R: 1.08, w: 0.5, tu: 150, quet: -350, giay: 0.14, tan: 0.3, no: 0.06 },
        { ng: -9, R: 0.8, w: 0.22, tu: 60, quet: -320, tre: 0.04, giay: 0.14, tan: 0.26, no: 0.2 },
      ],
      so: this.budget,
      manh: 1.2,
      khoi: 5,
      dat: { R: 1.4, theoTam: true, tia: 0, doi: 0.42, tre: 0.03 },
      rung: 0.18,
    });
  },
};
