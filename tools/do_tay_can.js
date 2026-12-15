import * as THREE from 'three';
// Đo quy tắc vàng cho vũ khí cán dài: khoảng cách lòng bàn tay tới tâm cán (cm) và góc gập cổ tay (độ), từng khung hình.
// Cách chạy: mở xem-nhan-vat.html, trong console:
//   const T = await import('/tools/do_tay_can.js'); __nv.stop(); T.do(__nv.hero, 'ds_rx', T.RIU)
//   T.bang(__nv, T.RIU, [giây...], số cột, góc nhìn): bảng ảnh nhiều khung.
// Mỗi nhịp: [tên, vận sức, cả nhịp, lúc chạm] (giây), theo combo.json và tốc đánh.
export const RIU = [['cheo_phai', 0, 0.556, 0.12], ['cheo_trai', 0, 0.556, 0.12], ['ngang', 0.222, 0.778, 0.362]];

export const GIAO = [['cheo_trai', 0, 0.417, 0.16], ['cheo_phai', 0.063, 0.479, 0.163], ['ngang', 0.292, 0.708, 0.432]]; // thương 2026-12-15

function runner(hero, beats) {
  let i = 0;
  let next = 0;
  let t = 0;
  return (dt, opt, attack) => {
    if (attack && t >= next - 1e-6) {
      const [n, w, u, r] = beats[i % beats.length];
      hero.play(n, w, u, beats[(i + 1) % beats.length][0], r);
      next = t + u;
      i++;
    }
    hero.update(dt, opt);
    t += dt;
    hero.root.updateMatrixWorld(true);
  };
}

function doo(hero, id, beats, sec = 12) {
  hero.setWeapon('tt_dk', id);
  const { root } = hero;
  const rod = root.getObjectByName(`can_${id}`);
  const bone = (n) => hero.bones.find((b) => b.name.replace('mixamorig', '') === n);
  const get = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const stat = () => ({ xa: [], gap: [] });
  const out = {};
  const look = (key) => {
    const o = (out[key] ||= { Right: stat(), Left: stat() });
    const a = rod.getWorldPosition(new THREE.Vector3());
    const d = new THREE.Vector3(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion()));
    for (const s of ['Right', 'Left']) {
      const c = new THREE.Vector3();
      for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) c.add(get(`${s}Hand${n}`));
      c.divideScalar(6).sub(a);
      o[s].xa.push(c.addScaledVector(d, -c.dot(d)).length() * 100);
      const w = get(`${s}Hand`);
      const fa = w.clone().sub(get(`${s}ForeArm`));
      const ha = get(`${s}HandMiddle1`).sub(w);
      o[s].gap.push(THREE.MathUtils.radToDeg(fa.angleTo(ha)));
    }
  };
  const go = (key, n, opt, attack) => {
    hero.stop();
    const step = runner(hero, beats);
    for (let f = 0; f < n; f++) {
      step(1 / 60, opt, attack);
      if (f > 20) look(key);
    }
  };
  go('nghi', 240, { calm: true });
  go('thu', 240, {});
  go('chay', 240, { run: 1, speed: 5 });
  go('danh', sec * 60, {}, true);
  go('danh_chay', sec * 60, { run: 1, speed: 5 }, true);
  const sum = (v) => {
    const s = [...v].sort((x, y) => x - y);
    return `giữa ${s[s.length >> 1].toFixed(1)} · 95% ${s[Math.floor(s.length * 0.95)].toFixed(1)} · max ${s.at(-1).toFixed(1)}`;
  };
  return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, { phai_cm: sum(o.Right.xa), trai_cm: sum(o.Left.xa), phai_do: sum(o.Right.gap), trai_do: sum(o.Left.gap) }]));
}
export { doo as do };

export function bang(nv, beats, times, cols, opt = {}) {
  const { hero, view, W, H } = nv;
  nv.stop();
  hero.stop();
  for (let i = 0; i < 30; i++) hero.update(1 / 60, {});
  const step = runner(hero, beats);
  const rows = Math.ceil(times.length / cols);
  let now = 0;
  times.forEach((t, i) => {
    while (now < t - 1e-6) {
      step(1 / 120, {}, true);
      now += 1 / 120;
    }
    view(opt, (i % cols) * (W / cols), H - (H / rows) * (Math.floor(i / cols) + 1), W / cols, H / rows);
  });
}
