import { donChem } from './_khoi/don_chem.js';

// Rìu xéo nhịp 1, 2: nhát bổ ngang to bản và nặng nhất trong các vũ khí, thân nét dày gấp rưỡi kiếm, kéo bụi và vụn đá sát đất.
export default {
  id: 'ds_rx_attack',
  budget: { low: 16, mid: 32, high: 52 },
  create(ctx) {
    return donChem(ctx, {
      theoQuet: true,
      cao: 1.2,
      net: [
        { ng: 10, R: 1.0, w: 0.62, tu: 116, quet: -226, giay: 0.8, tan: 0.34, day: -0.25 },
        { ng: 5, R: 0.7, w: 0.3, tu: 100, quet: -200, tre: 0.14, giay: 0.8, tan: 0.28, no: 0.2 },
        { ng: 13, R: 1.12, w: 0.1, tu: 90, quet: -180, tre: 0.16, giay: 0.8, tan: 0.24, no: 0.1 },
      ],
      so: this.budget,
      manh: 1.15,
      khoi: 7,
      chop: { co: 0.75, u: 0.55 },
    });
  },
};
