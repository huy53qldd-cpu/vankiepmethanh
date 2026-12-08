// src/vfx/effects/tt_cg_attack3.js
// Hieu ung mui ten cung go nhip 3 (keo cang giu lau, duoi sang dai hon)

import ttCgAttack from './tt_cg_attack.js';

const OPTS_ATTACK3 = {
  chargeFallback: 500,
  maxTrailMult: 50.0,
  trailWidthMult: 1.7,
  trailOpacity: 0.84,
  trailFadeRatio: 0.85,
  trailSmoothFade: true,
  chargeEaseIn: true,
  chargeHaloMax: 0.76,
  chargeHaloScaleMin: 1.15,
  chargeHaloScaleSpan: 1.2,
  chargeTipBoost: 1.35,
  burstHaloOpacity: 0.62
};

export default {
  id: 'tt_cg_attack3',
  budget: ttCgAttack.budget,

  create(ctx) {
    return ttCgAttack.create(ctx, OPTS_ATTACK3);
  }
};
