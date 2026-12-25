import * as THREE from 'three';

// Kéo tay chân và giữ lưng bằng code, dùng chung cho các vũ khí trong weapons/. Tọa độ theo nhân vật: x+ bên trái, y+ lên, z+ phía trước.
// Gọi lúc thân đang ở dáng gốc. straight: các xương mà upright sẽ dựng thẳng.
const Y = new THREE.Vector3(0, 1, 0);

export function bodyIk(root, straight = []) {
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2, q3] = [0, 0, 0, 0].map(() => new THREE.Quaternion());
  const m1 = new THREE.Matrix4();
  const m2 = new THREE.Matrix4();
  const [bx1, by1, bz1, bx2, by2, bz2] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  root.updateMatrixWorld(true);

  const here = (b, out) => root.worldToLocal(b.getWorldPosition(out));
  const invRootInit = root.getWorldQuaternion(new THREE.Quaternion()).invert();

  // Lưu hệ quy chiếu giải phẫu gốc (bind pose) của toàn bộ xương để giải IK khớp bản lề KHÔNG VẶN XOẮN ỐNG TAY ÁO!
  const bindLocalQ = new Map();
  const bindRootQ = new Map();
  const bindRootPos = new Map();
  root.traverse((o) => {
    if (!o.isBone) return;
    bindLocalQ.set(o, o.quaternion.clone());
    bindRootQ.set(o, invRootInit.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())));
    bindRootPos.set(o, here(o, new THREE.Vector3()));
  });

  // Thân thẳng đứng như dáng đứng gốc, chỉ xoay quanh trục dọc
  const still = new Map(straight.map((b) => [b, bindRootQ.get(b)?.clone() || invRootInit.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()))]));
  function upright(b, yaw, w) {
    root.getWorldQuaternion(q1).multiply(q.setFromAxisAngle(Y, yaw)).multiply(still.get(b));
    b.quaternion.slerp(b.parent.getWorldQuaternion(q2).invert().multiply(q1), w);
    b.updateMatrixWorld(true);
  }

  // Xoay xương b một góc tính theo tọa độ nhân vật
  function turn(b, by) {
    root.getWorldQuaternion(q1);
    q2.copy(q1).multiply(by).multiply(q1.invert());
    b.getWorldQuaternion(q1).premultiply(q2);
    b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q1));
    b.updateMatrixWorld(true);
  }

  const limbCache = new WeakMap();
  function getLimbBind(up, low, end) {
    let info = limbCache.get(up);
    if (info) return info;
    const pUp = bindRootPos.get(up) || here(up, new THREE.Vector3());
    const pLow = bindRootPos.get(low) || here(low, new THREE.Vector3());
    const pEnd = bindRootPos.get(end) || here(end, new THREE.Vector3());
    const qUp = bindRootQ.get(up) || new THREE.Quaternion();
    const qLow = bindRootQ.get(low) || new THREE.Quaternion();

    const uUpRoot = pLow.clone().sub(pUp).normalize();
    const uLowRoot = pEnd.clone().sub(pLow).normalize();
    // Hướng mỏm khuỷu/đầu gối tự nhiên ở bind pose (ngược chiều gập của cẳng tay/cẳng chân)
    const olecRoot = uLowRoot.clone().addScaledVector(uUpRoot, -uLowRoot.dot(uUpRoot)).multiplyScalar(-1);
    if (olecRoot.lengthSq() < 1e-5) olecRoot.set(0, 0, -1).addScaledVector(uUpRoot, -uUpRoot.z * -1);
    // Chân ở dáng gốc gần như thẳng nên không suy được hướng gối từ độ gập (từng ra phía sau, cẳng chân vặn ngược): gối luôn ở phía trước
    if (/UpLeg/.test(up.name)) olecRoot.set(0, 0, 1).addScaledVector(uUpRoot, -uUpRoot.z);
    olecRoot.normalize();

    const invUp = qUp.clone().invert();
    const upAxisLocal = uUpRoot.clone().applyQuaternion(invUp).normalize();
    const upPoleLocal = olecRoot.clone().applyQuaternion(invUp);
    upPoleLocal.addScaledVector(upAxisLocal, -upPoleLocal.dot(upAxisLocal)).normalize();

    const invLow = qLow.clone().invert();
    const lowAxisLocal = uLowRoot.clone().applyQuaternion(invLow).normalize();
    const olecLow = olecRoot.clone().addScaledVector(uLowRoot, -olecRoot.dot(uLowRoot));
    if (olecLow.lengthSq() < 1e-5) olecLow.copy(olecRoot);
    olecLow.normalize();
    const lowPoleLocal = olecLow.applyQuaternion(invLow);
    lowPoleLocal.addScaledVector(lowAxisLocal, -lowPoleLocal.dot(lowAxisLocal)).normalize();

    info = {
      upAxisLocal,
      upPoleLocal,
      lowAxisLocal,
      lowPoleLocal,
      upBindLocalQ: bindLocalQ.get(up)?.clone() || up.quaternion.clone(),
      lowBindLocalQ: bindLocalQ.get(low)?.clone() || low.quaternion.clone(),
    };
    limbCache.set(up, info);
    return info;
  }

  function alignFrameRoot(axisLocal, poleLocal, targetAxis, targetPole, outQ) {
    by1.copy(axisLocal).normalize();
    bz1.copy(poleLocal).addScaledVector(by1, -poleLocal.dot(by1)).normalize();
    bx1.crossVectors(by1, bz1).normalize();
    m1.makeBasis(bx1, by1, bz1);

    by2.copy(targetAxis).normalize();
    bz2.copy(targetPole).addScaledVector(by2, -targetPole.dot(by2));
    if (bz2.lengthSq() < 1e-6) bz2.set(0, 0, -1).addScaledVector(by2, -by2.z * -1);
    bz2.normalize();
    bx2.crossVectors(by2, bz2).normalize();
    m2.makeBasis(bx2, by2, bz2);

    m2.multiply(m1.transpose());
    return outQ.setFromRotationMatrix(m2);
  }

  // Giới hạn góc xoắn dọc trục xương (axial Y-twist) để da vai và ống tay áo không bao giờ bị vặn xoắn kẹo vừng!
  function clampBoneAxialTwist(bone, bindQ, maxTwistRad) {
    q3.copy(bindQ).invert().multiply(bone.quaternion);
    if (q3.w < 0) {
      q3.x = -q3.x;
      q3.y = -q3.y;
      q3.z = -q3.z;
      q3.w = -q3.w;
    }
    const len = Math.hypot(q3.y, q3.w);
    if (len < 1e-6) return;
    const twistAngle = 2 * Math.atan2(q3.y / len, q3.w / len);
    if (Math.abs(twistAngle) <= maxTwistRad) return;
    const clamped = Math.sign(twistAngle) * maxTwistRad;
    const fix = clamped - twistAngle;
    bone.quaternion.multiply(q.setFromAxisAngle(Y, fix));
  }

  const [a, b, c, way, bend, prevUpQ, prevLowQ] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Quaternion(),
    new THREE.Quaternion(),
  ];

  // Giải IK 2 xương chuẩn giải phẫu học khớp bản lề (Twist-Free Anatomical Hinge 2-Bone IK):
  // Đưa đầu chi tới goal, khuỷu/gối chĩa về pole, khóa đồng phẳng trục bản lề khuỷu tay & chống xoắn bắp tay 100%!
  function reach([up, low, end], goal, pole, w, most = 0.995) {
    if (w <= 0.001) return;
    const info = getLimbBind(up, low, end);
    prevUpQ.copy(up.quaternion);
    prevLowQ.copy(low.quaternion);

    here(up, a);
    here(low, b);
    here(end, c);
    const l1 = a.distanceTo(b);
    const l2 = b.distanceTo(c);
    way.copy(c).lerp(goal, w).sub(a);
    const rawLen = way.length();
    if (rawLen < 1e-5) return;
    const d = Math.min(rawLen, (l1 + l2) * most);
    way.divideScalar(rawLen);

    v1.subVectors(b, a);
    v1.addScaledVector(way, -v1.dot(way));
    if (v1.lengthSq() > 1e-6) v1.normalize();
    else v1.copy(pole);
    bend.copy(v1).multiplyScalar(1 - w).addScaledVector(pole, w);
    bend.addScaledVector(way, -bend.dot(way));
    if (bend.lengthSq() < 1e-6) bend.copy(pole).addScaledVector(way, -pole.dot(way));
    if (bend.lengthSq() < 1e-6) bend.set(0, -1, 0).addScaledVector(way, -way.y * -1);
    bend.normalize();

    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    // Hướng bắp tay (v2) và hướng mỏm khuỷu trực giao chính xác (v3) trong mặt phẳng tam giác IK
    v2.copy(way).multiplyScalar(x).addScaledVector(bend, h).normalize();
    v3.copy(bend).multiplyScalar(x).addScaledVector(way, -h).normalize();

    root.getWorldQuaternion(q1);
    alignFrameRoot(info.upAxisLocal, info.upPoleLocal, v2, v3, q2);
    q2.premultiply(q1);
    up.quaternion.copy(up.parent.getWorldQuaternion(q).invert().multiply(q2));
    clampBoneAxialTwist(up, info.upBindLocalQ, 0.94); // <= 53.8 độ: triệt tiêu hoàn toàn rách/xoắn ống tay áo ở bả vai!
    if (w < 0.999) up.quaternion.slerp(prevUpQ, 1 - w);
    up.updateMatrixWorld(true);

    here(low, b);
    v4.copy(a).addScaledVector(way, d).sub(b).normalize();
    v3.copy(bend).addScaledVector(v4, -bend.dot(v4));
    if (v3.lengthSq() < 1e-6) v3.copy(pole).addScaledVector(v4, -pole.dot(v4));
    v3.normalize();

    alignFrameRoot(info.lowAxisLocal, info.lowPoleLocal, v4, v3, q2);
    q2.premultiply(q1);
    low.quaternion.copy(low.parent.getWorldQuaternion(q).invert().multiply(q2));
    clampBoneAxialTwist(low, info.lowBindLocalQ, 0.82); // <= 47 độ tại khớp khuỷu bản lề
    if (w < 0.999) low.quaternion.slerp(prevLowQ, 1 - w);
    low.updateMatrixWorld(true);
  }

  // Chốt cuối: cẳng tay không xoắn quá max quanh trục của nó; bàn tay giữ nguyên hướng nên vẫn nắm đúng cán
  function gioiHanXoan([up, low, end], max) {
    const info = limbCache.get(up);
    if (!info) return;
    end.getWorldQuaternion(q2);
    clampBoneAxialTwist(low, info.lowBindLocalQ, max);
    low.updateMatrixWorld(true);
    end.quaternion.copy(low.getWorldQuaternion(q1).invert().multiply(q2));
    end.updateMatrixWorld(true);
  }

  return { here, turn, reach, upright, gioiHanXoan };
}
