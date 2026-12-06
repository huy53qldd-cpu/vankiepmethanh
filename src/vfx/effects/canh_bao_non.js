// src/vfx/effects/canh_bao_non.js
import { createVongCanhBao } from './_khoi/vong_canh_bao.js';

export default {
  id: 'canh_bao_non',
  budget: { low: 0, mid: 10, high: 20 },
  create(ctx) {
    return createVongCanhBao(ctx, { shape: 'cone' });
  },
};
