import * as THREE from 'three';

// Chốt khớp tay cuối mỗi khung hình (docs/QUY_TAC_ANIMATION.md mục 2). Bàn tay đã nắm đúng chỗ thì GIỮ NGUYÊN (tay không rời vũ khí),
// chỉ tìm lại xương đòn, bắp tay, khuỷu, cẳng tay sao cho đúng khớp người thật.
// Khi vẫn gượng thì nắm tay được lăn quanh cán, và nằm chéo cán trong lòng bàn tay không quá LECH. Tâm lòng bàn tay không xê dịch.
// - Khuỷu gập đúng một trục bản lề. Tìm chỗ đặt khuỷu quanh trục vai - cổ tay để cẳng tay, bắp tay, cổ tay đều trong mức, gần dáng biên đạo nhất.
// - Khuỷu đi liền mạch, không lật giữa hai khung hình.
// - Tay giơ quá ngang vai thì xương đòn nâng theo; tay quá gần hoặc quá xa thì xương đòn đưa vai ra bù, không quá 26 độ so với dáng gốc.
const RAD = Math.PI / 180;
const MUC = { cang: 66, bap: 66, coTay: 40, cai: 17, ut: 27, sau: 38, don: 25.5, gapMax: 138, gapMin: 9 };
const NANH = 38; // khuỷu xoay quanh trục vai - cổ tay, nắm tay lăn quanh cán: nhanh nhất bấy nhiêu rad mỗi giây
const LAN = 115 * RAD; // nắm tay lăn quanh cán tối đa
const LECH = 40 * RAD; // cán nằm chéo trong lòng bàn tay tối đa: quá nữa là tay không còn nắm (QUY TẮC VÀNG)
const NHANH = 50 * RAD; // khung nào đi từ từ mà cổ tay gãy thì khuỷu được đi nhanh tới bấy nhiêu một khung
const CHIA = 0.4; // phần xoay sấp ngửa đặt ở xương cẳng tay, còn lại rải qua xương phụ gần cổ tay
const LAN_THU = [0, 0.7, -0.7, 1.5, -1.5];
const BUOC = [0.36, 0.15, 0.06];
const kep = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const vuot = (x, m) => (x > m ? ((x - m) / 10) ** 2 : 0);

// Gọi lúc thân đang ở dáng gốc
export function taoKhopTay({ root, bone }) {
  const V = () => new THREE.Vector3();
  const Q = () => new THREE.Quaternion();
  const [v1, v2, v3, S, W, E, truc, u, f, o, oTot, oMuon, e1, e2, c, a, h, P, W0, caiR, h1, hMuon, Wg, e1g] = Array.from({ length: 24 }, V);
  const [q, rootInv, rootQ, C, Ci, DU, DF, DH, R, T, DH0, L, DHg] = Array.from({ length: 13 }, Q);
  const m = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  const xuong = new THREE.Vector3(0, -1, 0);
  const inv0 = root.getWorldQuaternion(Q()).invert();
  const goc = (b) => inv0.clone().multiply(b.getWorldQuaternion(Q()));
  const cho = (b, out) => root.worldToLocal(b.getWorldPosition(out));
  // Khung (trục xương, hướng mỏm khuỷu)
  const khung = (truc_, mom, out) => {
    v1.copy(mom).addScaledVector(truc_, -mom.dot(truc_)).normalize();
    v2.crossVectors(truc_, v1);
    return out.setFromRotationMatrix(m.makeBasis(v2, truc_, v1));
  };
  const xoan = (d, tr) => {
    let g = 2 * Math.atan2(d.x * tr.x + d.y * tr.y + d.z * tr.z, d.w);
    if (g > Math.PI) g -= 2 * Math.PI;
    if (g < -Math.PI) g += 2 * Math.PI;
    return g;
  };
  // phần xoay của d quanh trục tr sau khi bỏ phần đổi hướng
  const xoanQuanh = (d, tr) => {
    v3.copy(tr).applyQuaternion(d);
    T.setFromUnitVectors(tr, v3).invert().multiply(d);
    return xoan(T, tr);
  };

  const nguc = bone('Spine2');
  const choNguc = V();
  const G2i = goc(nguc).invert();
  const tay = [['Right', 1], ['Left', -1]].map(([ben, dau]) => {
    const [don, up, low, end, giua, tro] = ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'HandMiddle1', 'HandIndex1'].map((n) => bone(ben + n));
    const [pd, pu, pl, pe, pg, pt] = [don, up, low, end, giua, tro].map((b) => cho(b, V()));
    const u0 = pl.clone().sub(pu);
    const f0 = pe.clone().sub(pl);
    const [l1, l2] = [u0.length(), f0.length()];
    u0.normalize();
    f0.normalize();
    const mom = f0.clone().addScaledVector(u0, -f0.dot(u0)).negate().normalize();
    const h0 = pg.clone().sub(pe).normalize();
    const cai0 = pt.clone().sub(pg);
    cai0.addScaledVector(h0, -cai0.dot(h0)).normalize();
    return {
      dau, dot: ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'].map((n) => bone(`${ben}Hand${n}`)), cuH: V(),
      don, up, low, end, l1, l2, u0, f0, h0, cai0,
      c0: pu.clone().sub(pd).normalize(),
      Gd: goc(don), Gu: goc(up), Gl: goc(low), Gei: goc(end).invert(),
      Ku: khung(u0, mom, Q()).invert(),
      Kf: khung(f0, mom, Q()).invert(),
      S0: Q().setFromUnitVectors(u0, xuong).invert(),
      cu: V(), co: false, nang: 0,
    };
  });

  const datRoot = (b, quay) => {
    b.quaternion.copy(q.copy(rootQ).multiply(quay).premultiply(b.parent.getWorldQuaternion(R).invert()));
    b.updateMatrixWorld(true);
  };

  let tau = 0;
  let vui = 0;
  let ho = 0; // tay với không tới chỗ nắm bao nhiêu mét
  // Điểm p nằm sâu trong thân bao nhiêu (đơn vị 10 cm); thân coi như trụ bầu dục quanh ngực và bụng
  function vuiThan(p, t) {
    v1.subVectors(p, choNguc).applyQuaternion(Ci);
    if (v1.y < -0.48 || v1.y > 0.12) return 0;
    const r = Math.hypot(v1.x / 0.19, (v1.z - 0.01) / 0.15);
    return r < 1 ? (1 - r) * 1.6 : 0;
  }
  // Đặt khuỷu theo hướng mỏm o (vuông góc trục vai - cổ tay), trả về mức gượng
  function thu(t, x, cao) {
    E.copy(S).addScaledVector(truc, x).addScaledVector(o, cao);
    u.subVectors(E, S).normalize();
    f.subVectors(W, E).normalize();
    khung(u, o, DU).multiply(t.Ku);
    khung(f, o, DF).multiply(t.Kf);
    tau = xoanQuanh(R.copy(DF).invert().multiply(DH), t.f0);
    let g = 3 * vuot(Math.abs(tau) / RAD, MUC.cang);
    a.copy(u).applyQuaternion(Ci);
    if (a.y < 0.5) g += 3 * vuot(Math.abs(xoanQuanh(R.copy(Ci).multiply(DU).multiply(t.S0), xuong)) / RAD, MUC.bap);
    g += 2 * vuot(Math.asin(kep(-a.z)) / RAD, MUC.sau);
    // cổ tay: h là hướng bàn tay, cai0 là phía ngón cái
    h.copy(t.h0).applyQuaternion(DH);
    const gap = Math.acos(kep(h.dot(f))) / RAD;
    g += 3 * vuot(gap, MUC.coTay) + 14 * vuot(gap, MUC.coTay + 18);
    v1.copy(f).applyQuaternion(R.copy(DH).invert());
    const cai = -Math.asin(kep(v1.dot(t.cai0))) / RAD;
    g += vuot(cai, MUC.cai) + 6 * vuot(-cai, MUC.ut);
    // khuỷu và giữa cẳng tay không vùi vào thân
    vui = Math.max(vuiThan(E, t), vuiThan(v2.lerpVectors(E, W, 0.45), t));
    g += 100 * vui * vui;
    return g;
  }

  function mot(t, dt) {
    // Bàn tay: chốt cứng chỗ và hướng
    cho(t.end, W);
    DH.copy(rootInv).multiply(t.end.getWorldQuaternion(q)).multiply(t.Gei);
    W0.copy(W);
    DH0.copy(DH);
    P.set(0, 0, 0);
    for (const b of t.dot) P.add(cho(b, v1));
    P.divideScalar(t.dot.length);
    caiR.copy(t.cai0).applyQuaternion(DH);
    cho(t.low, E);
    cho(t.don, c);
    // Xương đòn trong hệ ngực
    cho(t.up, S);
    const dai = S.distanceTo(c);
    a.subVectors(S, c).normalize().applyQuaternion(Ci);
    u.subVectors(E, S).normalize().applyQuaternion(Ci);
    const muonNang = kep((Math.acos(kep(-u.y)) / RAD - 62) * 0.3, 0, 22);
    t.nang += (muonNang - t.nang) * (t.co ? 1 - Math.exp(-dt * 22) : 1);
    if (t.nang > 0.05) {
      v1.crossVectors(a, v2.set(0, 1, 0)).normalize();
      a.applyAxisAngle(v1, t.nang * RAD);
    }
    const kepDon = () => {
      const g = a.angleTo(t.c0);
      if (g > MUC.don * RAD) a.lerp(t.c0, 1 - Math.sin(MUC.don * RAD) / (Math.sin(MUC.don * RAD) + Math.sin(g - MUC.don * RAD))).normalize();
    };
    kepDon();
    const tam = (g) => Math.sqrt(t.l1 * t.l1 + t.l2 * t.l2 + 2 * t.l1 * t.l2 * Math.cos(g * RAD));
    const [gan, xa] = [tam(MUC.gapMax), tam(MUC.gapMin)];
    for (let i = 0; i < 5; i++) {
      S.copy(a).applyQuaternion(C).multiplyScalar(dai).add(c);
      truc.subVectors(W, S);
      const d = truc.length();
      const thieu = d < gan ? d - gan : d > xa ? d - xa : 0;
      if (Math.abs(thieu) < 5e-4) break;
      v1.copy(truc).multiplyScalar((thieu * 1.3) / Math.max(d, 1e-4)).applyQuaternion(Ci);
      a.addScaledVector(v1, 1 / dai).normalize();
      kepDon();
    }
    v1.copy(t.c0);
    R.copy(C).multiply(T.setFromUnitVectors(v1, a)).multiply(t.Gd);
    datRoot(t.don, DF.copy(R));
    cho(t.up, S);

    // Hướng khuỷu biên đạo muốn, và hướng khuỷu, hướng nắm tay khung trước (nhớ theo ngực)
    truc.subVectors(W, S).normalize();
    oMuon.subVectors(E, S);
    oMuon.addScaledVector(truc, -oMuon.dot(truc));
    if (oMuon.lengthSq() < 1e-5) oMuon.set(-0.5 * t.dau, -0.8, -0.3).applyQuaternion(C);
    oMuon.normalize();
    e1.copy(t.co ? h1.copy(t.cu).applyQuaternion(C) : oMuon);
    let lan0 = 0;
    if (t.co) {
      hMuon.copy(t.h0).applyQuaternion(DH0);
      h1.copy(t.cuH).applyQuaternion(C);
      h1.addScaledVector(caiR, -h1.dot(caiR));
      if (h1.lengthSq() > 0.05) lan0 = kep(Math.atan2(v1.crossVectors(hMuon, h1).dot(caiR), hMuon.dot(h1)), -LAN, LAN);
    }
    // Một cách đặt: nắm tay lăn quanh cán góc l, khuỷu xoay góc g quanh trục vai - cổ tay
    const xet = (g, l) => {
      L.setFromAxisAngle(caiR, l);
      DH.copy(L).multiply(DH0);
      W.subVectors(W0, P).applyQuaternion(L).add(P);
      truc.subVectors(W, S);
      const dThat = Math.max(1e-4, truc.length());
      truc.divideScalar(dThat);
      const d = kep(dThat, Math.abs(t.l1 - t.l2) + 0.01, (t.l1 + t.l2) * 0.9995);
      const x = (t.l1 * t.l1 - t.l2 * t.l2 + d * d) / (2 * d);
      const cao = Math.sqrt(Math.max(1e-6, t.l1 * t.l1 - x * x));
      o.copy(e1).addScaledVector(truc, -e1.dot(truc));
      if (o.lengthSq() < 0.004) o.copy(oMuon).addScaledVector(truc, -oMuon.dot(truc));
      o.normalize();
      e2.crossVectors(truc, o);
      o.multiplyScalar(Math.cos(g)).addScaledVector(e2, Math.sin(g));
      ho = Math.abs(dThat - d);
      let k = thu(t, x, cao);
      k += 1200 * Math.max(0, ho - 0.002) + vuot(gan - dThat > 0 ? (gan - dThat) * 400 : 0, 0);
      k += 2 * (o.angleTo(oMuon) / 0.5) ** 2 + 0.05 * (l / 0.5) ** 2;
      // khuỷu buông xuống mới tự nhiên: chổng lên hơn dáng biên đạo thì bị trừ điểm
      const chong = v1.copy(o).applyQuaternion(Ci).y - Math.max(-0.2, v2.copy(oMuon).applyQuaternion(Ci).y);
      if (chong > 0) k += 100 * chong * chong;
      if (t.co) k += 0.3 * (g / 0.35) ** 2 + 0.3 * ((l - lan0) / 0.35) ** 2;
      return k;
    };
    let [tot, lan, it] = [0, lan0, Infinity];
    const thuGoc = (g, l) => {
      if (Math.abs(l) > LAN) return;
      const k = xet(g, l);
      if (k < it) [it, tot, lan] = [k, g, l];
    };
    const tinh = () => {
      for (const b of BUOC) {
        const [g, l] = [tot, lan];
        thuGoc(g - b, l); thuGoc(g + b, l); thuGoc(g, l - b); thuGoc(g, l + b);
      }
    };
    thuGoc(0, lan0);
    thuGoc(0, 0);
    tinh();
    if (!t.co || it > 7) {
      for (const l of LAN_THU) for (let i = -5; i < 5; i++) thuGoc((i * Math.PI) / 5, l);
      tinh();
    }
    const [totTuDo, lanTuDo] = [tot, lan];
    if (t.co) {
      tot = kep(tot, -NANH * dt, NANH * dt);
      lan = lan0 + kep(lan - lan0, -NANH * dt, NANH * dt);
    }
    // Phần còn gượng: nghiêng bàn tay quanh tâm lòng bàn tay (không quá LECH), rồi đặt lại khuỷu. Trả về: cổ tay còn gãy, hoặc tay với không tới cán.
    const dat = (g0, l0) => {
      DH0.copy(DHg);
      W0.copy(Wg);
      e1.copy(e1g);
      xet(g0, l0);
      oTot.copy(o);
      for (let i = 0; i < 5; i++) {
        h.copy(t.h0).applyQuaternion(DH);
        const du = h.angleTo(f) - 0.735;
        if (du > 0.002) L.setFromAxisAngle(v1.crossVectors(h, f).normalize(), du);
        else if (Math.abs(tau) > 1.3) L.setFromAxisAngle(f, -Math.sign(tau) * (Math.abs(tau) - 1.3));
        else break;
        T.copy(L).multiply(DH);
        v1.copy(t.cai0).applyQuaternion(T);
        const lech = v1.angleTo(caiR);
        const het = lech > LECH;
        if (het) L.premultiply(R.setFromAxisAngle(v2.crossVectors(v1, caiR).normalize(), lech - LECH));
        DH0.copy(L).multiply(DH);
        W0.subVectors(W, P).applyQuaternion(L).add(P);
        e1.copy(oTot);
        xet(0, 0);
        oTot.copy(o);
        if (het) break;
      }
      h.copy(t.h0).applyQuaternion(DH);
      return h.angleTo(f) > 0.762 || ho > 0.004 || vui > vuiMax;
    };
    DHg.copy(DH0);
    Wg.copy(W0);
    e1g.copy(e1);
    // Đi từ từ mà cổ tay vẫn gãy thì cho khuỷu đi nhanh hơn ở riêng khung đó
    let vuiMax = 9;
    let gay = dat(tot, lan);
    if (gay && t.co) gay = dat(kep(totTuDo, -NHANH, NHANH), lan0 + kep(lanTuDo - lan0, -NHANH, NHANH));
    if (gay) {
      // Vẫn gãy: dò từ gần ra xa, lấy chỗ đặt khuỷu gần khung trước nhất mà cổ tay không gãy
      for (const v of [0.35, 9]) for (let i = ((vuiMax = v), 1); i <= 24 && gay; i++) {
        const g = (i >> 1) * (i & 1 ? 1 : -1) * 0.262;
        gay = LAN_THU.every((l) => dat(g, l));
      }
      if (gay) dat(totTuDo, lanTuDo);
    }
    t.cuH.copy(t.h0).applyQuaternion(DH).applyQuaternion(Ci);
    t.nghieng = v1.copy(t.cai0).applyQuaternion(DH).angleTo(caiR) / RAD; // số đo: cán lệch trong lòng bàn tay bao nhiêu độ
    t.cu.copy(oTot).applyQuaternion(Ci);
    t.co = true;
    datRoot(t.up, T.copy(DU).multiply(t.Gu));
    datRoot(t.low, T.copy(DF).multiply(q.setFromAxisAngle(t.f0, tau * CHIA)).multiply(t.Gl));
    datRoot(t.end, T.copy(DH).multiply(q.copy(t.Gei).invert()));
  }

  return {
    quen() {
      for (const t of tay) t.co = false;
    },
    tay,
    sua(dt) {
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(rootQ);
      rootInv.copy(rootQ).invert();
      C.copy(rootInv).multiply(nguc.getWorldQuaternion(q)).multiply(G2i);
      Ci.copy(C).invert();
      cho(nguc, choNguc);
      for (const t of tay) mot(t, Math.min(0.05, Math.max(dt, 0.001)));
    },
  };
}
