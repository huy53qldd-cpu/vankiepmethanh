// src/vfx/effects/canh_bao_tron.js
import { createVongCanhBao } from './_khoi/vong_canh_bao.js';

export default {
  id: 'canh_bao_tron',
  budget: { low: 0, mid: 10, high: 20 },
  create(ctx) {
    return createVongCanhBao(ctx, { shape: 'circle' });
  },
};
