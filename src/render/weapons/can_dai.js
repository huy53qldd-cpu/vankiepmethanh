import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlGiao from '../../assets/vu-khi/ds_gi.glb?url';
import urlGay from '../../assets/vu-khi/ps_gt.glb?url';
import { bodyIk } from '../bodyIk.js';

// Vũ khí cán dài của nghề: Giáo (ds_gi, Đấu sĩ) và Gậy thần (ps_gt, Pháp sư). Cùng một bộ máy, khác dáng.
// Mỗi dáng cho: tay phải nắm ở đâu (r), cán chĩa hướng nào (d), tay trái cũng nắm cán cách tay phải bao xa (span, 0 là tay trái buông),
// cùng vặn lưng (yaw) và cúi (bend). Cán đi qua hai nắm tay nên luôn nằm trong tay, không lệch.
// Tọa độ theo nhân vật, chưa nhân SCALE của hero.js: x+ bên trái, y+ lên, z+ phía trước.
// Hai món chỉ đổi hình, nhịp đánh mượn của vũ khí cùng kiểu (combo.json: borrow), nên tên nhịp là của đoản kiếm (cheo_trai, cheo_phai, ngang) hoặc của ngọc (nhip_1..3).

const MODELS = {
  ds_gi: { url: urlGiao, grip: 0.3, tint: 0.55 }, // grip: chỗ tay phải nắm, tính từ chân cán theo phần chiều dài
  ps_gt: { url: urlGay, grip: 0.4, tint: 0.55 },
};
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 }; // ngón tay gập ở 3 khớp (radian), ngón cái
const Y = new THREE.Vector3(0, 1, 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

// r: 3 số, d: 3 số, span, yaw, bend, low (hông hạ, m), go (hông lao tới trước, m), foot (chân trước bước tới, m) → một mảng để pha trộn
const P = (r, d, span = 0, yaw = 0, bend = 0, low = 0, go = 0, foot = 0.2) => [...r, ...d, span, yaw, bend, low, go, foot];
const [RX, DX, SPAN, YAW, BEND, LOW, GO, FOOT] = [0, 3, 6, 7, 8, 9, 10, 11];
const REACH = 0.54; // m, tay với tới từ vai
const HOLD = 0.16; // giây giữ thế sau khi ra đòn

// Giáo: tay phải giữ cuối cán, tay trái dẫn phía trước. Đòn 1 đâm lên cao, đòn 2 đâm xuống thấp, đòn 3 đâm giữa, lao cả người, mạnh nhất.
// Hông dời tới trước (go) và hạ xuống (low) để tay với xa hơn vai, người dồn trọng lượng vào mũi giáo.
const SPEAR = {
  calm: P([-0.2, 0.95, 0.15], [0.2, 0.45, 0.85], 0.4),
  guard: P([-0.15, 1.0, 0.2], [0.08, 0.2, 1], 0.45, 0.1, 0.02),
  run: P([-0.25, 0.98, 0.03], [0.1, 0.8, 0.6], 0.4, 0, 0.05),
  beats: {
    cheo_trai: { gather: 0.62, pull: P([-0.22, 1.2, -0.12], [0.05, 0.05, 1], 0.4, -0.25, 0, 0.12, -0.12, 0.1), push: P([-0.04, 1.5, 0.5], [0.02, 0.2, 1], 0.4, 0.25, 0.12, 0.14, 0.28, 0.42), power: 0.6 },
    cheo_phai: { gather: 0.62, pull: P([-0.22, 1.18, -0.1], [0.05, 0.05, 1], 0.4, -0.25, 0, 0.14, -0.1, 0.1), push: P([-0.06, 0.85, 0.5], [0.02, -0.2, 1], 0.4, 0.25, 0.3, 0.3, 0.3, 0.44), power: 0.6 },
    ngang: { gather: 0.72, pull: P([-0.3, 1.1, -0.3], [0.12, 0.05, 1], 0.4, -0.35, 0.04, 0.18, -0.2, 0.08), push: P([-0.02, 1.2, 0.55], [0, 0.04, 1], 0.4, 0.3, 0.28, 0.2, 0.42, 0.5), power: 1 },
  },
};
// Gậy thần: tay phải cầm giữa cán, tay trái buông; cast ngắn. Nhịp 3 hai tay nâng quá đầu rồi bổ xuống
const STAFF = {
  calm: P([-0.3, 0.95, 0.15], [0.05, 1, 0.2]),
  guard: P([-0.28, 1.1, 0.2], [0.05, 1, 0.3], 0, 0.1),
  run: P([-0.3, 0.98, 0.04], [0.05, 1, -0.1], 0, 0, 0.04),
  beats: {
    nhip_1: { gather: 0.6, pull: P([-0.25, 1.38, 0.05], [-0.2, 0.9, -0.4], 0, -0.4, -0.04), push: P([-0.15, 1.3, 0.46], [0, 0.25, 1], 0, 0.3, 0.08) },
    nhip_2: { gather: 0.6, pull: P([0.05, 1.32, 0.12], [0.55, 0.8, -0.1], 0, 0.3, -0.04), push: P([-0.18, 1.28, 0.46], [-0.15, 0.2, 1], 0, -0.1, 0.08) },
    nhip_3: { gather: 0.7, pull: P([-0.15, 1.7, 0.05], [0, 1, -0.3], 0.4, -0.2, -0.12), push: P([-0.08, 1.38, 0.55], [0, 0.1, 1], 0.4, 0.2, 0.2) },
  },
};
SPEAR.stance = true; // đứng tấn, dồn người theo đòn
SPEAR.sparkle = true; // mũi giáo sáng theo màu hệ khi đâm, kèm vệt xé gió (hiệu ứng tạm, bản thật do Gemini)
const SETS = { ds_gi: SPEAR, ps_gt: STAFF };

const scenes = {};
async function load(id) {
  scenes[id] ||= (await new GLTFLoader().loadAsync(MODELS[id].url)).scene;
}

// Vệt mờ dần từ mũi giáo ra phía trước
function fadeTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 64, 0, 0);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

function make(id, { root, bones, bone, isFemale = false }) {
  const set = SETS[id];
  const cfg = MODELS[id];
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2, grasp] = [0, 0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);

  // Cán: gốc ở chỗ tay phải nắm, mũi theo +Y
  const rod = new THREE.Group();
  const model = scenes[id].clone();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(cfg.tint, cfg.tint * 0.92, cfg.tint * 0.85); // tự sáng nhẹ như thân nhân vật
  });
  const box = new THREE.Box3().setFromObject(model);
  const length = box.max.y - box.min.y;
  model.position.y -= box.min.y + length * cfg.grip;
  rod.add(model);
  root.add(rod);
  const tipAt = length * (1 - cfg.grip); // từ chỗ tay phải nắm tới mũi (m)
  // Mũi giáo sáng và vệt xé gió phía trước mũi (cộng sáng, màu theo hệ). Hiệu ứng tạm, bản thật giao Gemini.
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const spark = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), sparkMat);
  spark.scale.set(0.09, 0.26, 0.09);
  spark.position.y = tipAt - 0.16;
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: fadeTexture() });
  const streaks = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1).translate(0, 0.5, 0), streakMat);
    m.rotation.y = (i * Math.PI) / 3;
    streaks.add(m);
  }
  streaks.position.y = tipAt;
  if (set.sparkle) rod.add(spark, streaks);
  const tint = new THREE.Color();

  const { here, turn, reach } = bodyIk(root);
  const hips = bone('Hips');
  const legs = ['Left', 'Right'].map((n) => ['UpLeg', 'Leg', 'Foot'].map((o) => bone(n + o)));
  const foot = new THREE.Quaternion();
  // Đứng tấn: hông hạ và lao tới theo đòn, hai bàn chân bám đất, chân trái bước lên trước
  function plant(w) {
    if (w < 0.01) return;
    const feet = legs.map((l) => l[2].getWorldQuaternion(new THREE.Quaternion()));
    here(hips, goal);
    goal.y -= cur[LOW] * w;
    goal.z += cur[GO] * w;
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    const fxL = isFemale ? 0.08 : 0.13;
    const fxR = isFemale ? -0.12 : -0.18;
    legs.forEach((l, i) => {
      if (i === 0) reach(l, goal.set(fxL, 0.09, cur[FOOT]), pole.set(isFemale ? 0.1 : 0.2, 0, 1).normalize(), w);
      else reach(l, goal.set(fxR, 0.09, -0.34), pole.set(isFemale ? -0.32 : -0.45, 0, 0.9).normalize(), w);
      l[2].quaternion.copy(l[2].parent.getWorldQuaternion(foot).invert().multiply(feet[i]));
      l[2].updateMatrixWorld(true);
    });
  }
  const spine = ['Spine', 'Spine1', 'Spine2'].map(bone).filter(Boolean);
  root.updateMatrixWorld(true);

  // Bàn tay nắm cán: hệ trục +Y về phía ngón cái (dọc cán), +Z từ cổ tay ra khớp ngón; hold: tâm nắm tay tính từ cổ tay theo hệ trục đó
  function makeHand(side, sign) {
    const hand = bone(`${side}Hand`);
    const get = (n) => here(bone(`${side}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const curl = (n, axis, angle) => turn(bone(`${side}Hand${n}`), q.setFromAxisAngle(axis, angle));
    const saved = [];
    const fold = (n, axis, angle) => {
      curl(n, axis, angle);
      saved.push([bone(`${side}Hand${n}`), bone(`${side}Hand${n}`).quaternion.clone()]);
    };
    for (const f of ['Index', 'Middle']) FIST.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -FIST.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) hold.add(get(n));
    const frame = face(up, out, new THREE.Quaternion());
    hold.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += FIST.back;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(side + n)),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
    };
  }
  const right = makeHand('Right', 1);
  const left = makeHand('Left', -1);

  // Xoay bàn tay về hệ trục at (theo nhân vật). Cẳng tay vặn theo một nửa như tay người
  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function pose(h, at, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(at).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.arm[1].getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    h.arm[1].getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.5 * w));
    h.arm[1].quaternion.copy(h.arm[1].parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.arm[1].updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.arm[1].getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  // Đưa nắm tay h tới điểm at (theo nhân vật), cán dọc theo trục dir; w: 0 theo thân, 1 tới hẳn
  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  function grip(h, at, dir, sign, hint, w) {
    if (w < 0.01) return;
    // Cổ tay vuông góc cán: hướng cẳng tay hiện tại bỏ phần dọc theo cán
    here(h.arm[2], v3).sub(here(h.arm[1], elbow)).normalize();
    v3.addScaledVector(dir, -v3.dot(dir)).normalize();
    face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
    reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    here(h.arm[2], v3).sub(here(h.arm[1], elbow)).normalize();
    v3.addScaledVector(dir, -v3.dot(dir)).normalize();
    face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
    pose(h, wantQ, w);
  }

  const cur = [...set.calm];
  const from = [...set.calm];
  const rest = [...set.calm];
  const mix = (out, a, b, k) => {
    for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  };
  let last = null;
  let lastT = 0;
  let holding = 0; // tay trái đang nắm cán: 0 buông, 1 nắm
  let busyW = 0;
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const frameNow = new THREE.Quaternion();
  const shoulder = new THREE.Vector3();

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const beat = s.dead ? null : set.beats[s.move];
    const release = s.release > 0 ? s.release : 0.25; // trang xem nhân vật không báo lúc đòn trúng
    if (s.dead) mix(rest, set.calm, set.calm, 0);
    else {
      mix(rest, set.guard, set.calm, Math.max(s.calm, s.run));
      mix(rest, rest, set.run, s.run);
    }
    let busy = 0;
    if (beat) {
      if (s.move !== last || s.t < lastT) for (let i = 0; i < cur.length; i++) from[i] = cur[i];
      const k = Math.max(0, s.t / release);
      if (k < 1) {
        const g = clamp01(k / beat.gather);
        const hit = k < beat.gather ? 0 : ((k - beat.gather) / (1 - beat.gather)) ** 1.6;
        mix(cur, from, beat.pull, smooth(g));
        if (hit > 0) mix(cur, beat.pull, beat.push, hit);
      } else if (s.t < release + HOLD) mix(cur, beat.push, beat.push, 0);
      else mix(cur, beat.push, rest, smooth(clamp01((s.t - release - HOLD) / Math.max(0.15, s.until - release))));
      busy = s.t < Math.max(release + HOLD, s.until) ? 1 - s.run : 0;
    } else mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
    last = s.move;
    lastT = s.t;
    busyW += (busy - busyW) * (1 - Math.exp(-dt * 14));

    const w = s.dead ? 0 : 1;
    right.close();
    if (!s.dead && cur[SPAN] > 0.01) left.close();
    holding += ((!s.dead && cur[SPAN] > 0.01 ? 1 : 0) - holding) * (1 - Math.exp(-dt * 14));

    if (w && set.stance) plant(busyW);
    if (w) {
      // Lưng xoay, cúi theo đòn
      for (const o of spine) {
        turn(o, q.setFromAxisAngle(Y, (cur[YAW] * busyW) / spine.length));
        turn(o, q.setFromAxisAngle(v1.set(1, 0, 0), cur[BEND] / spine.length));
      }
      dir.set(cur[DX], cur[DX + 1], cur[DX + 2]).normalize();
      at.set(cur[RX], cur[RX + 1], cur[RX + 2]);
      grip(right, at, dir, 1, v1.set(-0.6, -0.4, -0.7), 1);
      if (holding > 0.01) {
        // Tay trái nắm chỗ xa nhất trên cán mà vai với tới, để cán luôn nằm trong cả hai tay
        here(left.arm[0], shoulder);
        let best = 0.12;
        let nearest = Infinity;
        for (let t = cur[SPAN]; t >= 0.1; t -= 0.02) {
          const d = v2.copy(at).addScaledVector(dir, t).distanceTo(shoulder);
          if (d <= REACH) {
            best = t;
            break;
          }
          if (d < nearest) {
            nearest = d;
            best = t;
          }
        }
        at.addScaledVector(dir, best);
        grip(left, at, dir, -1, v1.set(0.6, -0.4, -0.7), holding);
      }
    }

    // Mũi giáo sáng dần lúc vận sức, bùng lên khi đâm rồi tắt; vệt xé gió bay về phía trước. Đòn 3 (power 1) dài và sáng hơn.
    if (set.sparkle) {
      let glowK = 0;
      let wind = 0;
      if (beat && !s.dead) {
        const k = s.t / release;
        const power = beat.power;
        if (k < 1) glowK = smooth(clamp01((k - beat.gather) / (1 - beat.gather))) * 0.45 * power;
        else {
          const f = Math.max(0, 1 - (s.t - release) / 0.3);
          glowK = Math.max(glowK, (0.35 + 0.65 * power) * f);
          wind = power * f;
        }
        tint.set(s.glow || '#d9a441');
        sparkMat.color.copy(tint);
        streakMat.color.copy(tint);
        streaks.scale.set(1, 0.9 + 0.9 * power, 1);
        spark.scale.set(0.09 + 0.05 * power, 0.26 + 0.14 * power, 0.09 + 0.05 * power);
      }
      sparkMat.opacity = glowK * 0.8;
      streakMat.opacity = wind;
      spark.visible = glowK > 0.01;
      streaks.visible = wind > 0.01;
    }

    // Cán gắn cứng vào nắm tay phải; chạm sàn khi gục thì không lún xuống
    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    rod.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    rod.quaternion.copy(frameNow);
    if (s.dead) {
      rod.updateMatrixWorld(true);
      tip.set(0, tipAt, 0).applyQuaternion(rod.quaternion).add(rod.position);
      if (rod.position.y < 0.05 || tip.y < 0.05) rod.position.y += 0.05 - Math.min(rod.position.y, tip.y);
    }
  }

  return {
    show(on) {
      rod.visible = on;
      last = null;
    },
    update,
    // Mũi cán (đạn của Gậy thần bay ra từ đây)
    muzzle: (out) => {
      rod.updateMatrixWorld(true);
      return rod.localToWorld(out.set(0, tipAt, 0));
    },
  };
}

export default ['ds_gi', 'ps_gt'].map((id) => ({ id, load: () => load(id), make: (a) => make(id, a) }));
