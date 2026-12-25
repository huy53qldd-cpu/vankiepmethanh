import { donChem } from './_khoi/don_chem.js';

// Đại Kiếm Đồng nhịp 3: xoay người chém trọn vòng. Hai nhát trăng lồng nhau khép kín quanh thân, vòng chấn răng cưa bật ra dưới đất.
export default {
  id: 'ds_kd_attack3',
  budget: { low: 18, mid: 38, high: 60 },
  create(ctx) {
    return donChem(ctx, {
      net: [
        { ng: 9, R: 1.12, w: 0.62, tu: 150, quet: -350, giay: 0.15, tan: 0.32, no: 0.06 },
        { ng: -10, R: 0.82, w: 0.3, tu: 60, quet: -330, tre: 0.04, giay: 0.15, tan: 0.28, no: 0.22 },
        { ng: 14, R: 1.3, w: 0.09, tu: 120, quet: -300, tre: 0.05, giay: 0.14, tan: 0.26, no: 0.12 },
      ],
      so: this.budget,
      manh: 1.25,
      khoi: 6,
      dat: { R: 1.55, theoTam: true, tia: 0, doi: 0.46, tre: 0.03 },
      rung: 0.22,
    });
  },
};
