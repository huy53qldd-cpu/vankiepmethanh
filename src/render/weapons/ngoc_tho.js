import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Ngọc thô của Tán tu (tt_nt, GDD 5.2.1). Viên ngọc lơ lửng sát lòng bàn tay và bay sang tay đang đẩy.
// Nhịp 1 tay phải đẩy, nhịp 2 tay trái đẩy, nhịp 3 hai tay gom trước ngực rồi đẩy mạnh.
// Chỉ xoay lưng và tay, chân giữ nguyên dáng đứng hoặc nhịp chạy của thân.

const url = Object.values(import.meta.glob('../../assets/vu-khi/ngoc_tho.glb', { query: '?url', import: 'default', eager: true }))[0];
const SIZE = 0.16; // m, chiều cao viên ngọc
let stone = null;

// Một dáng. Hướng tính theo nhân vật: x+ bên trái, y+ lên, z+ phía trước.
// R, L: [cánh tay, cẳng tay, ngón tay, lòng bàn tay hướng về đâu]; r, l: tay theo dáng này bao nhiêu phần (0 là theo thân)
// turn: vặn lưng (dương là quay sang trái); bend: cúi tới; at: viên ngọc ở tay phải 0, tay trái 1
const REST_R = [[-0.35, -0.85, 0.25], [0.25, 0.05, 1], [0.2, 0.25, 1], [0.1, 1, -0.1]];
const REST_L = [[0.4, -0.85, 0.15], [-0.3, 0.1, 0.9], [-0.3, 0.5, 0.8], [-0.7, 0.2, 0.3]];
const pose = (o) => {
  const { R = REST_R, L = REST_L, r = 0, l = 0, turn = 0, bend = 0, at = 0, open = 0 } = o;
  return [...R.flat(), ...L.flat(), r, l, turn, bend, at, open];
};
const CALM = pose({});
const GUARD = pose({ r: 0.9, l: 0.35, open: 0.6 });
const PUSH_R = [[-0.2, -0.12, 1], [0.12, 0.08, 1], [0, 1, 0.25], [0.05, -0.2, 1]];
const PUSH_L = [[0.2, -0.12, 1], [-0.12, 0.08, 1], [0, 1, 0.25], [-0.05, -0.2, 1]];
const PULL_R = [[-0.65, -0.65, -0.45], [0.15, 0.35, 1], [0, 1, 0.3], [0.1, 0, 1]];
const PULL_L = [[0.65, -0.65, -0.45], [-0.15, 0.35, 1], [0, 1, 0.3], [-0.1, 0, 1]];
const both = { r: 1, l: 1, open: 1 };
// Mỗi nhịp: [phần thời gian tới lúc đạn rời tay, dáng]
const MOVES = {
  nhip_1: [[0.5, pose({ ...both, R: PULL_R, L: PUSH_L, l: 0.5, turn: -0.5, at: 0 })], [1, pose({ ...both, R: PUSH_R, L: PULL_L, turn: 0.45, bend: 0.12, at: 0 })]],
  nhip_2: [[0.5, pose({ ...both, R: PUSH_R, L: PULL_L, r: 0.5, turn: 0.5, at: 1 })], [1, pose({ ...both, R: PULL_R, L: PUSH_L, turn: -0.45, bend: 0.12, at: 1 })]],
  nhip_3: [
    [
      0.6,
      pose({
        ...both,
        R: [[-0.75, -0.55, 0.1], [0.75, 0.2, 0.75], [0.2, 0.5, 0.85], [1, 0, -0.1]],
        L: [[0.75, -0.55, 0.1], [-0.75, 0.2, 0.75], [-0.2, 0.5, 0.85], [-1, 0, -0.1]],
        bend: -0.22,
        at: 0.5,
      }),
    ],
    [
      1,
      pose({
        ...both,
        R: [[-0.1, -0.1, 1], [0.12, 0.05, 1], [-0.35, 1, 0.2], [0.1, -0.15, 1]],
        L: [[0.1, -0.1, 1], [-0.12, 0.05, 1], [0.35, 1, 0.2], [-0.1, -0.15, 1]],
        bend: 0.3,
        at: 0.5,
      }),
    ],
  ],
};
const HOLD = 0.12; // giây giữ tay sau khi đẩy
const [IR, IL, TURN, BEND, AT, OPEN] = [24, 25, 26, 27, 28, 29];
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (out, a, b, k) => {
  for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
};

async function load() {
  if (stone || !url) return;
  const { scene } = await new GLTFLoader().loadAsync(url);
  scene.traverse((o) => {
    if (o.isMesh) stone = o;
  });
}

function makeStone() {
  // Chưa có model thì dùng cục đá HÀNG TẠM
  const geo = stone ? stone.geometry.clone().center() : new THREE.DodecahedronGeometry(SIZE / 2).scale(0.8, 1, 0.8);
  const map = stone?.material.map || null;
  const mat = new THREE.MeshLambertMaterial({ map, normalMap: stone?.material.normalMap || null, color: map ? '#ffffff' : '#cfcabc', emissiveMap: map, flatShading: !map });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

function make({ root, bones, bone }) {
  const jade = makeStone();
  root.add(jade);
  root.updateMatrixWorld(true);
  const [v, d, want, a, b] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q2, rootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  // Hệ trục bàn tay từ hướng ngón và hướng lòng bàn tay
  const frame = (fingers, palm, out) => {
    const f = a.copy(fingers).normalize();
    const n = b.copy(palm).addScaledVector(f, -b.dot(f)).normalize();
    return out.setFromRotationMatrix(basis.makeBasis(v.crossVectors(f, n), f, n));
  };
  const at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  // Đọc lúc thân đang ở dáng gốc, bàn tay mở
  const side = (name, from, sign) => {
    const hand = bone(`${name}Hand`);
    const wrist = at(`${name}Hand`);
    const fingers = at(`${name}HandMiddle1`).sub(wrist).normalize();
    const thumb = at(`${name}HandIndex1`).sub(at(`${name}HandMiddle1`));
    const palm = new THREE.Vector3().crossVectors(thumb, fingers).multiplyScalar(sign).normalize();
    const inv = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    return {
      arm: bone(`${name}Arm`),
      fore: bone(`${name}ForeArm`),
      hand,
      from,
      grip: frame(fingers, palm, new THREE.Quaternion()).premultiply(inv).invert(), // hệ trục bàn tay → xương
      fingers: fingers.clone().applyQuaternion(inv),
      palm: palm.clone().applyQuaternion(inv),
      spot: new THREE.Vector3(),
    };
  };
  const right = side('Right', 0, 1);
  const left = side('Left', 12, -1);
  const open = bones.filter((o) => /Hand(Index|Middle|Thumb)/.test(o.name)).map((o) => [o, o.quaternion.clone()]);
  const spine = ['Spine', 'Spine1', 'Spine2'].map(bone).filter(Boolean);
  const head = bone('Head');

  const setWorld = (o, world) => {
    o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(world));
    o.updateMatrixWorld(true);
  };
  const spin = (o, axis, angle) => setWorld(o, o.getWorldQuaternion(q).premultiply(q2.setFromAxisAngle(axis, angle)));
  // Quay đoạn xương o → end về hướng trong dáng
  function aim(o, end, i, w) {
    end.getWorldPosition(d).sub(o.getWorldPosition(v)).normalize();
    want.fromArray(cur, i).normalize().applyQuaternion(rootQ);
    q.setFromUnitVectors(d, want);
    q2.identity().slerp(q, w);
    q.copy(q2).multiply(o.getWorldQuaternion(q2));
    setWorld(o, q);
  }
  const palmWant = new THREE.Vector3();
  const now = new THREE.Quaternion();
  function reach(s, w) {
    if (w > 0.01) {
      aim(s.arm, s.fore, s.from, w);
      aim(s.fore, s.hand, s.from + 3, w);
      frame(want.fromArray(cur, s.from + 6), palmWant.fromArray(cur, s.from + 9), q).premultiply(rootQ).multiply(s.grip);
      setWorld(s.hand, s.hand.getWorldQuaternion(now).slerp(q, w));
    }
    // Chỗ viên ngọc: giữa lòng bàn tay
    s.hand.getWorldQuaternion(q);
    s.hand.getWorldPosition(s.spot).addScaledVector(v.copy(s.fingers).applyQuaternion(q), 0.1).addScaledVector(v.copy(s.palm).applyQuaternion(q), 0.1);
  }

  const cur = [...CALM];
  const from = [...CALM];
  const rest = [...CALM];
  let last = null;
  let lastT = 0;
  let turn = 0;
  const axis = new THREE.Vector3();

  return {
    show(on) {
      jade.visible = on;
    },
    muzzle(out) {
      jade.getWorldPosition(out);
      return out.addScaledVector(v.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(q)), 0.1);
    },
    update(dt, s) {
      // Đứng thủ thì nâng ngọc trước bụng; đứng yên hoặc chạy thì tay theo thân
      mix(rest, GUARD, CALM, s.dead ? 1 : Math.max(s.calm, s.run));
      const keys = MOVES[s.move];
      let charge = 0;
      if (keys && !s.dead) {
        if (s.move !== last || s.t < lastT) for (let i = 0; i < cur.length; i++) from[i] = cur[i];
        const [[mid, pull], [, push]] = keys;
        const k = s.t / s.release;
        if (k < mid) mix(cur, from, pull, smooth(k / mid));
        else if (k < 1) mix(cur, pull, push, ((k - mid) / (1 - mid)) ** 2);
        else if (s.t < s.release + HOLD) mix(cur, push, push, 0);
        else mix(cur, push, rest, smooth(Math.min(1, (s.t - s.release - HOLD) / Math.max(0.15, s.until - s.release))));
        charge = k < 1 ? k : Math.max(0, 1 - (s.t - s.release) / 0.2);
      } else mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
      last = s.move;
      lastT = s.t;

      root.updateMatrixWorld(true);
      root.getWorldQuaternion(rootQ);
      for (const o of spine) {
        spin(o, axis.set(0, 1, 0).applyQuaternion(rootQ), cur[TURN] / spine.length);
        spin(o, axis.set(1, 0, 0).applyQuaternion(rootQ), cur[BEND] / spine.length);
      }
      // Mặt vẫn nhìn thẳng mục tiêu
      spin(head, axis.set(1, 0, 0).applyQuaternion(rootQ), -cur[BEND] * 0.7);
      spin(head, axis.set(0, 1, 0).applyQuaternion(rootQ), -cur[TURN] * 0.85);
      for (const [o, rested] of open) o.quaternion.slerp(rested, cur[OPEN]);
      reach(right, cur[IR]);
      reach(left, cur[IL]);

      root.worldToLocal(jade.position.lerpVectors(right.spot, left.spot, cur[AT]));
      turn += dt * (0.6 + charge * 14);
      jade.rotation.set(0.25, turn, 0);
      jade.material.emissive.set(s.glow).multiplyScalar(0.18 + charge * 0.9);
    },
  };
}

export default { id: 'tt_nt', load, make };
