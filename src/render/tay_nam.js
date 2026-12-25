import * as THREE from 'three';
import { bodyIk } from './bodyIk.js';

// Hai bàn tay nắm vũ khí riêng rẽ, dùng cho song đao, phi luân, đàn (src/render/weapons/bo_vo.js).
// Tọa độ theo nhân vật: x+ bên trái, y+ lên, z+ phía trước. Gọi lúc thân đang ở dáng gốc.
// Khung nắm tay: Y là hướng ngón cái (dọc cán, về phía lưỡi), Z là hướng các đốt ngón (cạnh sắc quay về đây).
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 };
const GAP_MAX = 0.735; // cổ tay gập tối đa ~42 độ

export function boTay({ root, bone }) {
  const [v1, v2, v3, v4, goal, pole, khuyu, fa, bx, by, bz] = Array.from({ length: 11 }, () => new THREE.Vector3());
  const [q, q1, q2, muonQ, dichQ, xoan, fix] = Array.from({ length: 7 }, () => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const ik = bodyIk(root);
  const { here, turn, reach } = ik;

  const khung = (up, out, o) => {
    by.copy(up).normalize();
    bx.crossVectors(by, out).normalize();
    if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
    return o.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
  };

  function taoTay(ben, dau) {
    const hand = bone(`${ben}Hand`);
    const get = (n) => here(bone(`${ben}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const ngon = [];
    const gap = (n, truc, goc) => {
      const b = bone(`${ben}Hand${n}`);
      const mo = b.quaternion.clone();
      turn(b, q.setFromAxisAngle(truc, goc));
      ngon.push([b, b.quaternion.clone(), mo]);
    };
    for (const f of ['Index', 'Middle']) FIST.fingers.forEach((g, i) => gap(`${f}${i + 1}`, up, g * dau));
    for (const i of [1, 2, 3]) gap(`Thumb${i}`, out, -FIST.thumb * dau);
    const giu = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) giu.add(get(n));
    const f = khung(up, out, new THREE.Quaternion());
    giu.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(f).invert());
    giu.z += FIST.back;
    f.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      ben,
      dau,
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(ben + n)),
      mid1: bone(`${ben}HandMiddle1`),
      f,
      nguoc: f.clone().invert(),
      giu,
      // k = 1 nắm chặt, 0 duỗi thẳng
      ngon: (k) => ngon.forEach(([b, nam, mo]) => b.quaternion.copy(mo).slerp(nam, k)),
    };
  }
  const phai = taoTay('Right', 1);
  const trai = taoTay('Left', -1);

  function datBan(h, muon) {
    dichQ.copy(root.getWorldQuaternion(q1)).multiply(muon).multiply(h.nguoc);
    h.hand.getWorldPosition(v1).sub(h.arm[1].getWorldPosition(v2)).normalize();
    xoan.copy(dichQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    if (xoan.w < 0) xoan.set(-xoan.x, -xoan.y, -xoan.z, -xoan.w);
    let lan = 2 * Math.atan2(xoan.x * v1.x + xoan.y * v1.y + xoan.z * v1.z, xoan.w);
    lan = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(lan), Math.cos(lan))));
    h.arm[1].getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, lan * 0.42));
    h.arm[1].quaternion.copy(h.arm[1].parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.arm[1].updateMatrixWorld(true);
    h.hand.quaternion.copy(h.arm[1].getWorldQuaternion(q1).invert().multiply(dichQ));
    h.hand.updateMatrixWorld(true);
  }

  // Cổ tay không gập quá mức; gập quá thì bẻ thẳng bớt theo cẳng tay
  function thang(h) {
    fa.copy(h.arm[2].getWorldPosition(v2)).sub(h.arm[1].getWorldPosition(v1)).normalize();
    v3.copy(h.mid1.getWorldPosition(v4)).sub(v2).normalize();
    const g = v3.angleTo(fa);
    if (g <= GAP_MAX) return false;
    fix.setFromUnitVectors(v3, fa);
    q1.identity().slerp(fix, 1 - GAP_MAX / g);
    q2.copy(h.hand.getWorldQuaternion(q)).premultiply(q1);
    h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
    return true;
  }

  // Nắm cán: lòng bàn tay ở at, ngón cái chỉ dir. mu: hướng mong muốn của các đốt ngón (cạnh sắc)
  function nam(h, at, dir, chi, mu = null) {
    if (mu) v3.copy(mu);
    else v3.copy(at).sub(here(h.arm[0], khuyu));
    v3.addScaledVector(dir, -v3.dot(dir));
    if (v3.lengthSq() < 1e-5) v3.set(0, 0, 1).addScaledVector(dir, -dir.z);
    const goc0 = v3.normalize().clone();
    khung(dir, goc0, muonQ);
    reach(h.arm, goal.copy(at).sub(v2.copy(h.giu).applyQuaternion(muonQ)), pole.copy(chi).normalize(), 1);
    for (let i = 0; i < 4; i++) {
      here(h.arm[2], fa).sub(here(h.arm[1], khuyu)).normalize();
      v4.copy(fa).addScaledVector(dir, -fa.dot(dir));
      v3.copy(v4.lengthSq() > 0.09 && v4.dot(goc0) > -0.15 ? v4.normalize() : goc0);
      if (mu) v3.lerp(goc0, 0.45).normalize();
      v3.addScaledVector(fa, 1.05).normalize();
      v4.copy(dir).addScaledVector(v3, -v3.dot(dir)).normalize();
      khung(v4, v3, muonQ);
      reach(h.arm, goal.copy(at).sub(v2.copy(h.giu).applyQuaternion(muonQ)), pole.copy(chi).normalize(), 1);
    }
    datBan(h, muonQ);
    thang(h);
  }

  // Bàn tay mở: đầu ngón chạm at, ngón chỉ theo ngon, lòng bàn tay quay về long
  function cham(h, at, ngonChi, long, chi, xa = 0.15, ho = 0.03) {
    v3.copy(ngonChi).normalize();
    v4.copy(long).addScaledVector(v3, -long.dot(v3)).normalize();
    goal.copy(at).addScaledVector(v3, -xa).addScaledVector(v4, -ho);
    by.copy(v4).multiplyScalar(h.dau);
    v1.crossVectors(v3, by);
    khung(v1.clone(), v3.clone(), muonQ);
    reach(h.arm, goal, pole.copy(chi).normalize(), 1);
    datBan(h, muonQ);
    thang(h);
  }

  // Vị trí lòng bàn tay và khung nắm tay đang có thật (tọa độ nhân vật)
  function doc(h, at, o) {
    root.getWorldQuaternion(q1).invert();
    o.copy(q1).multiply(h.hand.getWorldQuaternion(q2)).multiply(h.f);
    here(h.hand, at).add(v2.copy(h.giu).applyQuaternion(o));
  }

  return { ik, here, phai, trai, nam, cham, doc, khung };
}
