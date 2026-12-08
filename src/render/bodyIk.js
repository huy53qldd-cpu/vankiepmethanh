import * as THREE from 'three';

// Kéo tay chân và giữ lưng bằng code, dùng chung cho các vũ khí trong weapons/. Tọa độ theo nhân vật: x+ bên trái, y+ lên, z+ phía trước.
// Gọi lúc thân đang ở dáng gốc. straight: các xương mà upright sẽ dựng thẳng.
const Y = new THREE.Vector3(0, 1, 0);

export function bodyIk(root, straight = []) {
  const [v1, v2] = [0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  root.updateMatrixWorld(true);
  // Thân thẳng đứng như dáng đứng gốc, chỉ xoay quanh trục dọc
  const still = new Map(straight.map((b) => [b, root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()))]));
  function upright(b, yaw, w) {
    root.getWorldQuaternion(q1).multiply(q.setFromAxisAngle(Y, yaw)).multiply(still.get(b));
    b.quaternion.slerp(b.parent.getWorldQuaternion(q2).invert().multiply(q1), w);
    b.updateMatrixWorld(true);
  }
  const here = (b, out) => root.worldToLocal(b.getWorldPosition(out));
  // Xoay xương b một góc tính theo tọa độ nhân vật
  function turn(b, by) {
    root.getWorldQuaternion(q1);
    q2.copy(q1).multiply(by).multiply(q1.invert());
    b.getWorldQuaternion(q1).premultiply(q2);
    b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q1));
    b.updateMatrixWorld(true);
  }
  const [a, b, c, way, bend] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  // Với đầu chi (cổ tay, cổ chân) tới goal, khuỷu hoặc gối chĩa về pole; w: 0 giữ dáng cũ, 1 tới hẳn
  function reach([up, low, end], goal, pole, w, most = 0.995) {
    here(up, a);
    here(low, b);
    here(end, c);
    const l1 = a.distanceTo(b);
    const l2 = b.distanceTo(c);
    way.copy(c).lerp(goal, w).sub(a);
    const d = Math.min(way.length(), (l1 + l2) * most);
    way.normalize();
    // Khuỷu đang chĩa hướng nào thì xoay dần sang pole
    v1.subVectors(b, a);
    v1.addScaledVector(way, -v1.dot(way)).normalize();
    bend.copy(v1).multiplyScalar(1 - w).addScaledVector(pole, w);
    bend.addScaledVector(way, -bend.dot(way)).normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    v2.copy(way).multiplyScalar(x).addScaledVector(bend, h).normalize();
    turn(up, q.setFromUnitVectors(v1.subVectors(b, a).normalize(), v2));
    here(low, b);
    here(end, c);
    v2.copy(a).addScaledVector(way, d).sub(b).normalize();
    turn(low, q.setFromUnitVectors(v1.subVectors(c, b).normalize(), v2));
  }

  return { here, turn, reach, upright };
}
