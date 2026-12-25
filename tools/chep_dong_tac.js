// Chép một đoạn động tác người thật (FBX, xương Mixamo) sang bộ xương nhân vật trong game. Chạy ngay trong trang xem-nhan-vat.html (xưởng), cần window.__nv.
// Thân và chân lấy nguyên từ bản mẫu; chỉ ghim bàn chân đang trụ cho khỏi trượt. Hướng cán suy từ hai bàn tay của bản mẫu.
// o: { url, fps,
//   doan: [[từ, tới], ...] các đoạn của bản mẫu nối liền nhau (giây trong bản mẫu), noi: giây hòa hai dáng ở chỗ nối,
//   xoay: [[giây, độ], ...] xoay cả người quanh trục đứng để đòn hướng thẳng trước mặt,
//   goc: [[từ, tới, 'Left' | 'Right']] chân đang gánh người: cả thân đi theo chân đó nên chân không trượt,
//   tru: { Left: [[từ, tới]], Right: [...] } lúc mũi chân ghim xuống đất } (trừ doan, mọi giây tính trên bản đã nối)
export async function chepDongTac(hero, T, FBXLoader, bodyIk, o) {
  const src = (chepDongTac.nho ||= {})[o.url] || (chepDongTac.nho[o.url] = new FBXLoader().parse(await (await fetch(o.url)).arrayBuffer(), ''));
  const mx = new T.AnimationMixer(src);
  mx.clipAction(src.animations[0]).play();
  const root = hero.root;
  const V = () => new T.Vector3();
  const Q = () => new T.Quaternion();
  const ten = (b) => b.name.replace(/mixamorig:?/, '');
  const gom = (r) => { const m = {}; r.traverseVisible((b) => { if (b.isBone && !m[ten(b)]) m[ten(b)] = b; }); return m; };
  const goc = (r) => { let s; r.traverseVisible((n) => { if (n.isSkinnedMesh && !s) s = n; }); const m = {}; s.skeleton.bones.forEach((b, i) => { const p = V(), q = Q(); s.skeleton.boneInverses[i].clone().invert().decompose(p, q, V()); m[ten(b)] = { p, q }; }); return m; };
  const [A, B, a0, b0] = [gom(src), gom(root), goc(src), goc(root)];
  const XUONG = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap((s) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => s + n))];
  const CON = { Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', Hand: 'HandMiddle1', UpLeg: 'Leg', Leg: 'Foot', Foot: 'ToeBase' };
  const chan = (m) => m.LeftUpLeg.p.distanceTo(m.LeftLeg.p) + m.LeftLeg.p.distanceTo(m.LeftFoot.p);
  const tyLe = chan(b0) / chan(a0);
  const Y = Q();
  const TRUC = new T.Vector3(0, 1, 0);
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const xoayLuc = (t) => { const b = o.xoay; if (t <= b[0][0]) return b[0][1]; for (let i = 1; i < b.length; i++) if (t < b[i][0]) return b[i - 1][1] + (b[i][1] - b[i - 1][1]) * smooth((t - b[i - 1][0]) / (b[i][0] - b[i - 1][0])); return b.at(-1)[1]; };
  const moc = []; let tong = 0;
  for (const [a, b] of o.doan) { moc.push({ a, b, t: tong }); tong += b - a; }
  const inv = root.getWorldQuaternion(Q()).invert();
  const cho = (b) => root.worldToLocal(b.getWorldPosition(V()));
  const sw = V(); // cỡ thật của bản mẫu lúc đang chạy so với dáng gốc
  mx.setTime(0); src.updateMatrixWorld(true);
  const co = a0.LeftUpLeg.p.distanceTo(a0.LeftLeg.p) / A.LeftUpLeg.getWorldPosition(V()).distanceTo(A.LeftLeg.getWorldPosition(sw));
  const pA = (n) => A[n].getWorldPosition(V()).multiplyScalar(co);
  const fps = o.fps || 60;
  const n = Math.round(tong * fps) + 1;
  const giu = hero.bones.map((b) => b.quaternion.clone());
  const hipGiu = B.Hips.position.clone();
  const kq = { fps, xuong: XUONG, hong: [], q: [], tay: [], cui: [], can: [], chan: [], cai: [] };
  const tam = (m, s) => ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'].map((k) => m(`${s}Hand${k}`)).reduce((x, y) => x.add(y), V()).divideScalar(6);
  const khung = [];
  // Dựng dáng bản mẫu ở giây ts, hông đặt tại chỗ (chỉ giữ độ cao)
  const dung = (ts, t) => {
    mx.setTime(Math.min(ts, src.animations[0].duration - 1e-3)); src.updateMatrixWorld(true);
    Y.setFromAxisAngle(TRUC, (xoayLuc(t) * Math.PI) / 180);
    const h = pA('Hips');
    const hp = V().setY(b0.Hips.p.y + (h.y - a0.Hips.p.y) * tyLe);
    B.Hips.position.copy(B.Hips.parent.worldToLocal(root.localToWorld(hp))); B.Hips.updateMatrixWorld(true);
    for (const x of XUONG) {
      const q = Y.clone().multiply(A[x].getWorldQuaternion(Q())).multiply(a0[x].q.clone().invert()).multiply(b0[x].q);
      const c = Object.entries(CON).find(([k]) => x === 'Left' + k || x === 'Right' + k)?.[1];
      if (c) {
        const s = x.startsWith('Left') ? 'Left' : 'Right';
        const d0 = b0[s + c].p.clone().sub(b0[x].p).applyQuaternion(b0[x].q.clone().invert()).applyQuaternion(q).normalize();
        const d1 = pA(s + c).sub(pA(x)).applyQuaternion(Y).normalize();
        q.premultiply(Q().setFromUnitVectors(d0, d1));
      }
      q.premultiply(root.getWorldQuaternion(Q()));
      B[x].quaternion.copy(B[x].parent.getWorldQuaternion(Q()).invert().multiply(q)).normalize();
      B[x].updateMatrixWorld(true);
    }
    return { q: XUONG.map((x) => B[x].quaternion.clone()), y: hpY(), h };
  };
  const hpY = () => cho(B.Hips).y;
  const datHong = (v) => { B.Hips.position.copy(B.Hips.parent.worldToLocal(root.localToWorld(v.clone()))); B.Hips.updateMatrixWorld(true); };
  const noi = o.noi || 0.14;
  const di = V(); // chỗ hông đi tới
  let cu = null;
  for (let f = 0; f < n; f++) {
    const t = f / fps;
    let i = moc.length - 1; while (i > 0 && t < moc[i].t - 1e-6) i--;
    const m = moc[i];
    const d = dung(m.a + t - m.t, t);
    const k = i && t < m.t + noi ? smooth((t - m.t) / noi) : 1;
    if (k < 1) { // chỗ nối: hòa từ dáng cuối đoạn trước
      const e = dung(moc[i - 1].b, t);
      d.q.forEach((q, j) => q.copy(e.q[j].slerp(q, k)));
      d.y = e.y + (d.y - e.y) * k;
    }
    XUONG.forEach((x, j) => B[x].quaternion.copy(d.q[j])); datHong(V().setY(d.y));
    const mui = { Left: cho(B.LeftToeBase), Right: cho(B.RightToeBase) };
    if (cu) {
      const buoc = cu.i === i ? d.h.clone().sub(cu.h).setY(0).multiplyScalar(tyLe).applyQuaternion(Y) : V();
      const g = (o.goc || []).find(([a, b]) => t > a && t <= b);
      if (g) buoc.lerp(cu.mui[g[2]].clone().sub(mui[g[2]]).setY(0), Math.min(smooth((t - g[0]) / 0.04 + 0.3), 1));
      di.add(buoc);
    }
    cu = { h: d.h, i, mui };
    const p = di.clone().setY(d.y);
    datHong(p);
    const cai = (S) => { const w = cho(B[S + 'Hand']), m1 = cho(B[S + 'HandMiddle1']).sub(w).normalize(); const c = cho(B[S + 'HandIndex1']).sub(cho(B[S + 'HandMiddle1'])); return c.addScaledVector(m1, -c.dot(m1)).normalize(); };
    khung.push({ q: d.q, p: B.Hips.position.clone(), mui: { Left: cho(B.LeftToeBase), Right: cho(B.RightToeBase) }, R: tam((x) => cho(B[x]), 'Right'), L: tam((x) => cho(B[x]), 'Left'), cai: cai('Right') });
  }
  // Bàn chân trụ: mũi chân đứng yên một chỗ, sát đất; vào và ra trong 0,05 giây
  const datMui = b0.LeftToeBase.p.y;
  const ik = bodyIk(root);
  const ghim = {};
  for (const s of ['Left', 'Right']) ghim[s] = (o.tru?.[s] || []).map(([a, b]) => {
    const ds = khung.filter((_, f) => f / fps >= a - 1e-6 && f / fps <= b + 1e-6);
    return { a, b, at: ds.reduce((x, k) => x.add(k.mui[s]), V()).divideScalar(ds.length).setY(datMui) };
  });
  khung.forEach((k, f) => {
    const t = f / fps;
    XUONG.forEach((x, i) => B[x].quaternion.copy(k.q[i])); B.Hips.position.copy(k.p); B.Hips.updateMatrixWorld(true);
    for (const s of ['Left', 'Right']) {
      const day = ['UpLeg', 'Leg', 'Foot'].map((x) => B[s + x]);
      const dich = V();
      for (const g of ghim[s]) dich.addScaledVector(g.at.clone().sub(k.mui[s]), smooth((t - g.a + 0.05) / 0.05) * smooth((g.b + 0.05 - t) / 0.05));
      if (k.mui[s].y + dich.y < datMui) dich.y = datMui - k.mui[s].y;
      if (dich.length() < 1e-4) continue;
      const [H, K, F] = day.map(cho);
      const qF = day[2].getWorldQuaternion(Q());
      const pole = K.clone().sub(H.clone().lerp(F, 0.5)).normalize();
      const mui = k.mui[s].clone().add(dich);
      const co_ = F.clone().add(dich);
      // Chân duỗi hết tầm mà vẫn thiếu thì kiễng gót: bàn chân xoay quanh mũi, mũi chân không xê dịch
      for (let i = 0; i < 8; i++) {
        ik.reach(day, co_, pole, 1, 0.998);
        day[2].quaternion.copy(day[2].parent.getWorldQuaternion(Q()).invert().multiply(qF)); day[2].updateMatrixWorld(true);
        const [f0, m0] = [cho(day[2]), cho(B[s + 'ToeBase'])];
        const sai = mui.clone().sub(m0);
        if (sai.length() < 0.002) break;
        qF.premultiply(Q().setFromUnitVectors(m0.clone().sub(f0).normalize(), mui.clone().sub(f0).normalize()));
        co_.add(sai);
      }
    }
    kq.cai.push(k.cai.toArray());
    kq.hong.push(B.Hips.position.toArray());
    kq.q.push(XUONG.map((x) => B[x].quaternion.toArray()));
    kq.tay.push([...k.R.toArray(), ...k.L.toArray()]);
    kq.cui.push(['Right', 'Left'].flatMap((s) => { const [a, b, c] = ['Arm', 'ForeArm', 'Hand'].map((x) => cho(B[s + x])); return b.sub(a.lerp(c, 0.5)).normalize().toArray(); }));
    kq.chan.push([...cho(B.LeftToeBase).toArray(), ...cho(B.RightToeBase).toArray()]);
  });
  // Hướng cán: từ tay trái (đuôi) sang tay phải (gần lưỡi), làm mượt 0,03 giây vì hai tay sát nhau
  for (let f = 0; f < n; f++) {
    const d = V();
    for (let g = 0; g < n; g++) { const w = Math.exp(-(((g - f) / fps / 0.03) ** 2) / 2); if (w > 1e-3) d.addScaledVector(khung[g].R.clone().sub(khung[g].L).clampLength(0, 0.2), w); }
    kq.can.push(d.normalize().toArray());
  }
  hero.bones.forEach((b, i) => b.quaternion.copy(giu[i])); B.Hips.position.copy(hipGiu); root.updateMatrixWorld(true);
  const tron = (x) => (Array.isArray(x) ? x.map(tron) : typeof x === 'number' ? +x.toFixed(5) : x);
  return { ...tron({ ...kq, xuong: 0 }), xuong: XUONG, inv: undefined };
}
