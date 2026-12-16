import * as THREE from 'three';
// Đếm khung hình lưỡi kiếm cắt qua thân khi đứng, đi, chạy, chém (tính trên lưới thật, trừ bàn tay và cẳng tay phải).
// Cách chạy: mở xem-nhan-vat.html trên máy, trong console: __nv.stop(); (await import('/tools/do_kiem.js')).measure(__nv.hero)
export function measure(hero, log = false, FPS = 60) {
  const { skin, sword, bones } = hero;
  const g = skin.geometry;
  const idx = g.index.array;
  const n = g.attributes.position.count;
  const ji = g.attributes.skinIndex;
  const jw = g.attributes.skinWeight;
  const off = new Uint8Array(n);
  const zone = new Array(n);
  for (let i = 0; i < n; i++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (jw.getComponent(i, k) > jw.getComponent(i, best)) best = k;
    const name = skin.skeleton.bones[ji.getComponent(i, best)].name.replace('mixamorig', '');
    zone[i] = name;
    if (/Right(Hand|ForeArm)|Bone_028/.test(name)) off[i] = 1;
  }
  const P = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const t = [0, 0, 0].map(() => new THREE.Vector3());
  const ray = new THREE.Ray();
  const prev = new THREE.Vector3();
  const res = {};
  let time = 0;
  const DT = 1 / FPS;
  function step(phase, opt) {
    hero.update(DT, opt);
    time += DT;
    hero.root.updateMatrixWorld(true);
    const r = (res[phase] ||= { frames: 0, hit: 0, zones: {}, maxTurn: 0, at: [] });
    r.frames++;
    const isGreat = hero.lookId === 'ds_kd';
    const zTip = isGreat ? 1.15 : 0.97;
    const zRay = isGreat ? 1.1 : 0.9;
    const yHalf = isGreat ? 0.055 : 0.035;
    sword.localToWorld(a.set(0, 0, 0.12));
    sword.localToWorld(b.set(0, 0, zTip));
    ray.direction.copy(b).sub(a).normalize();
    if (prev.lengthSq()) r.maxTurn = Math.max(r.maxTurn, Math.round((ray.direction.angleTo(prev) * 180) / Math.PI));
    prev.copy(ray.direction);
    skin.skeleton.update();
    for (let i = 0; i < n; i++) {
      if (off[i]) continue;
      v.fromBufferAttribute(g.attributes.position, i);
      skin.applyBoneTransform(i, v).applyMatrix4(skin.matrixWorld).toArray(P, i * 3);
    }
    const seen = new Set();
    for (const y of [-yHalf, 0, yHalf]) {
      sword.localToWorld(a.set(0, y, 0.14));
      sword.localToWorld(b.set(0, y * 0.7, zRay));
      ray.origin.copy(a);
      ray.direction.copy(b).sub(a);
      const len = ray.direction.length();
      ray.direction.normalize();
      for (let i = 0; i < idx.length; i += 3) {
        if (off[idx[i]] || off[idx[i + 1]] || off[idx[i + 2]]) continue;
        for (let k = 0; k < 3; k++) t[k].fromArray(P, idx[i + k] * 3);
        if (ray.intersectTriangle(t[0], t[1], t[2], false, v) && v.distanceTo(a) < len) seen.add(zone[idx[i]]);
      }
    }
    if (seen.size) {
      r.hit++;
      if (log) r.at.push(+time.toFixed(2));
      for (const z of seen) r.zones[z] = (r.zones[z] || 0) + 1;
    }
  }
  const go = (phase, sec, opt, hits) => {
    const CH = ['cheo_trai', 'cheo_phai', 'ngang'];
    for (let f = 0, next = 0, k = 0; f < sec * FPS; f++) {
      if (hits && f / FPS >= next && k < hits) {
        const w = k % 3 === 2 ? 0.075 : 0;
        hero.play(CH[k % 3], w, 0.5 + w, k + 1 < hits ? CH[(k + 1) % 3] : undefined);
        next += 0.5 + w;
        k++;
      }
      step(phase, opt);
    }
  };
  const RUN = { run: 1, speed: 5 };
  go('yen', 8, { calm: true });
  go('yen>chay', 1.5, { ...RUN, calm: true });
  go('chay>yen', 1, { calm: true });
  for (let i = 0; i < 4; i++) {
    go('nhap chay', 0.15 + i * 0.07, { ...RUN, calm: true });
    go('nhap dung', 0.15 + i * 0.05, { calm: true });
  }
  go('thu', 6, {});
  go('thu>chay', 1.2, RUN);
  go('chay>thu', 0.8, {});
  go('chem dung 3 nhip', 2.4, {}, 3);
  for (const h of [1, 2, 3]) {
    go('chem dung roi chay ' + h, h * 0.5, {}, h);
    go('chay sau chem ' + h, 0.8, RUN);
    go('dung lai', 0.5, {});
  }
  go('vua chay vua chem', 3.6, RUN, 6);
  for (const h of [1, 2, 3]) {
    go('chay chem roi dung ' + h, h * 0.5, RUN, h);
    go('dung sau chem ' + h, 0.8, {});
    go('chay tiep', 0.5, RUN);
  }
  go('chay lau', 2, RUN);
  // Kéo cần điều khiển nửa chừng: đi chậm
  for (const calm of [true, false]) for (let k = 1; k < 10; k++) go(`di ${k * 10}% ${calm ? 'yen' : 'thu'}`, 1.2, { run: k / 10, speed: k / 2, calm });
  const all = Object.values(res);
  return { tong: [all.reduce((s, r) => s + r.hit, 0), all.reduce((s, r) => s + r.frames, 0)], res };
}
