// src/vfx/effects/tt_nt_attack3.js
import ttNtAttack from './tt_nt_attack.js';

const OPTS_ATTACK3 = {
  tailMul: 22.0,
  orbBoost: 0.34,
  tailBoost: 0.24,
  chargeGlowPeak: 0.65,
  dustRateMul: 1.35
};

export default {
  id: 'tt_nt_attack3',
  budget: ttNtAttack.budget,

  create(ctx) {
    return ttNtAttack.create(ctx, OPTS_ATTACK3);
  }
};
