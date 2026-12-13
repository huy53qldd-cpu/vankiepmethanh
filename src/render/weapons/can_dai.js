import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlGiao from '../../assets/vu-khi/ds_gi.glb?url';
import urlGay from '../../assets/vu-khi/ps_gt.glb?url';
import urlRiu from '../../assets/vu-khi/ds_rx.glb?url';
import comboData from '../../data/combo.json';
import { bodyIk } from '../bodyIk.js';

// Vũ khí cán dài của nghề: Giáo (ds_gi), Rìu xéo (ds_rx) của Đấu sĩ và Gậy thần (ps_gt) của Pháp sư. Cùng một bộ máy, khác dáng.
// Mỗi dáng cho: tay phải nắm ở đâu (r), cán chĩa hướng nào (d), tay trái cũng nắm cán cách tay phải bao xa (span, 0 là tay trái buông),
// cùng vặn lưng (yaw) và cúi (bend). Cán đi qua hai nắm tay nên luôn nằm trong tay, không lệch.
// Tọa độ theo nhân vật, chưa nhân SCALE của hero.js: x+ bên trái, y+ lên, z+ phía trước.
// Hai món chỉ đổi hình, nhịp đánh mượn của vũ khí cùng kiểu (combo.json: borrow), nên tên nhịp là của đoản kiếm (cheo_trai, cheo_phai, ngang) hoặc của ngọc (nhip_1..3).

const MODELS = {
  ds_gi: { url: urlGiao, grip: 0.3, tint: 0.55 }, // grip: chỗ tay phải nắm, tính từ chân cán theo phần chiều dài
  ps_gt: { url: urlGay, grip: 0.4, tint: 0.55 },
  ds_rx: { url: urlRiu, grip: 0.17, tint: 0.45, slim: true },
};
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 }; // ngón tay gập ở 3 khớp (radian), ngón cái
const Y = new THREE.Vector3(0, 1, 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

// r: 3 số, d: 3 số, span, yaw, bend, low (hông hạ, m), go (hông lao tới trước, m), foot (chân trước bước tới, m) → một mảng để pha trộn
// x (tùy chọn, toàn thân): roll (nghiêng sườn, + ngả sang phải), head (cúi đầu, âm là ngửa), shrug (nhún vai lên, radian),
// l (chỗ cổ tay trái khi tay trái buông cán), claw (ngón tay trái co bao nhiêu: 0 xòe thẳng, 1 nắm)
const LEFT0 = [0.08, 1.15, 0.2];
const P = (r, d, span = 0, yaw = 0, bend = 0, low = 0, go = 0, foot = 0.2, x = {}) => [
  ...r, ...d, span, yaw, bend, low, go, foot, x.roll || 0, x.head || 0, x.shrug || 0, ...(x.l || LEFT0), x.claw ?? 0.55, x.spin || 0,
];
const [RX, DX, SPAN, YAW, BEND, LOW, GO, FOOT, ROLL, HEAD, SHRUG, LX, CLAW, SPIN] = [0, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19];
const REACH = 0.54; // m, tay với tới từ vai
const HOLD = 0.16; // giây giữ thế sau khi ra đòn
// Lúc nghỉ, chạy: vũ khí đi theo tay của hoạt ảnh (quy tắc vàng bổ sung, HUY 2026-12-13: chạy mà gậy đứng cứng là sai).
// SWAY: nắm tay dời theo bao nhiêu phần dao động của cổ tay hoạt ảnh; TILT: cán nghiêng theo bao nhiêu phần góc lắc cẳng tay
const SWAY = 0.5;
const TILT = 0.8;
const NAT = 0.7; // cầm một tay: cán theo hướng nắm tay tự nhiên bao nhiêu phần (còn lại theo dáng đặt sẵn)

// Giáo (làm lại 2026-12-13, HUY chê dáng cũ quái: hai tay giơ quá đầu). Kiểu thương thủ ngang hông:
// tay phải (tay đẩy) nắm phía sau ở ngang hông, tay trái (tay dẫn) đỡ cán phía trước, cán gần nằm ngang, mũi hơi ngẩng.
// Đứng nghiêng như thế thương: vai trái, chân trái ở trước (yaw âm), tay trái đỡ cán phía trước. Mỗi đòn: giật cán về
// sau ngắn (gather), rồi đâm thẳng thật nhanh: tay phải đẩy cán từ hông lên trước, hông lao tới, người nghiêng thêm.
// Không vặn vai phải lên trước kiểu đấm: vai trái sẽ lùi xa cán, tay trái không nắm được (đã đo 2026-12-13).
// Tay không bao giờ cao quá vai (vai ~1,37 m chưa nhân cỡ); cán đi bên hông phải, không xuyên người.
// Đòn 1 đâm ngang ngực (mũi ngẩng ~6°), đòn 2 đâm ngang bụng (mũi chúc ~6°), đòn 3 đâm giữa, lao người xa nhất.
const SPEAR = {
  // Nghỉ, chạy: cầm chéo trước người (tay phải ở hông phải, cán chéo lên qua ngực sang trái, tay trái nắm trước ngực).
  // Dựng cán ở hông phải thì tay trái phải vòng qua người: khuất sau thân, lòi ra sau lưng (HUY chê 2026-12-13)
  calm: P([-0.17, 0.95, 0.2], [0.42, 0.8, 0.35], 0.4),
  guard: P([-0.2, 1.0, 0.05], [0.12, 0.1, 1], 0.45, -0.15, 0.02, 0.06),
  run: P([-0.17, 0.97, 0.22], [0.45, 0.75, 0.4], 0.4, 0, 0.05),
  beats: {
    cheo_trai: { gather: 0.5, pull: P([-0.24, 0.9, -0.06], [0.12, 0.1, 1], 0.45, -0.1, 0.02, 0.1, -0.08, 0.15), push: P([-0.2, 1.04, 0.66], [0.1, 0.08, 1], 0.45, -0.8, 0.06, 0.12, 0.2, 0.45), power: 0.6 },
    cheo_phai: { gather: 0.5, pull: P([-0.24, 0.87, -0.06], [0.12, 0.06, 1], 0.45, -0.1, 0.04, 0.12, -0.08, 0.15), push: P([-0.2, 0.95, 0.62], [0.1, -0.08, 1], 0.45, -0.8, 0.1, 0.16, 0.2, 0.45), power: 0.6 },
    ngang: { gather: 0.55, pull: P([-0.25, 0.9, -0.1], [0.12, 0.08, 1], 0.45, -0.1, 0.04, 0.16, -0.14, 0.1), push: P([-0.19, 1.0, 0.8], [0.1, 0.02, 1], 0.45, -0.8, 0.1, 0.2, 0.35, 0.6), power: 1 },
  },
};
// Gậy thần (làm lại lần 3, 2026-12-13 theo HUY): cast phải thần bí, tà dị, dùng cả thân chứ không chỉ tay.
// Mỗi nhịp: thu người (gather: hạ trụ, khom lưng, cúi đầu, tay trái quắp lấy khí) rồi bung ra (push: đứng dậy, ưỡn ngực,
// ngửa đầu nhìn trời, gậy giơ chéo 45° về phía địch, tay trái hất ra xòe ngón). Gậy không bắn đạn, gọi thiên thạch (BasicAttack: meteor).
// Nhịp 3 (chiêu to): khom sâu ôm gậy ngang trước hông, rồi hai tay giơ thẳng gậy ngang lên trời, lưng ưỡn, hông đẩy tới,
// đầu ngửa như đang chỉ huy ngũ hành.
const STAFF = {
  calm: P([-0.28, 1.04, 0.27], [0.05, 1, 0.1]), // cẳng tay gần ngang, nắm tay dựng: cán đứng, cổ tay thẳng
  guard: P([-0.27, 1.06, 0.28], [0.03, 1, 0.15], 0, 0.1),
  run: P([-0.27, 1.13, 0.3], [0.05, 1, 0], 0, 0, 0.04),
  beats: {
    nhip_1: {
      gather: 0.45,
      pull: P([-0.3, 0.97, 0.2], [0.1, 1, -0.05], 0, -0.35, 0.25, 0.14, -0.04, 0.3, { roll: 0.08, head: 0.18, l: [0.24, 0.98, 0.36], claw: 0.8 }),
      push: P([-0.2, 1.5, 0.68], [0, 1, 1], 0, 0.3, -0.2, 0.05, 0.12, 0.42, { roll: -0.06, head: -0.28, shrug: 0.1, l: [0.5, 1.02, -0.22], claw: 0.2 }),
    },
    nhip_2: {
      gather: 0.45,
      pull: P([-0.16, 1.0, 0.26], [-0.3, 1, 0.2], 0, 0.2, 0.18, 0.11, -0.03, 0.28, { roll: 0.12, head: 0.12, l: [0.22, 1.36, 0.42], claw: 0.7 }),
      push: P([-0.28, 1.48, 0.66], [0.12, 1, 1], 0, -0.15, -0.25, 0.05, 0.1, 0.42, { roll: 0.1, head: -0.3, shrug: 0.08, l: [0.42, 1.4, 0.36], claw: 0.3 }),
    },
    nhip_3: {
      gather: 0.5,
      pull: P([-0.22, 0.9, 0.3], [1, 0.05, 0], 0.48, 0, 0.35, 0.22, -0.05, 0.36, { head: 0.3 }),
      push: P([-0.24, 2.0, -0.05], [1, 0, 0], 0.48, 0, -0.32, 0.04, 0.12, 0.42, { head: -0.45, shrug: 0.25 }),
    },
  },
  // Tay trái lúc đánh: cổ tay trước ngực lệch trái (theo nhân vật, chưa nhân cỡ), lòng bàn tay hướng ra trước, ngón co một nửa
  chest: [0.08, 1.15, 0.2],
  claw: 0.55,
};
SPEAR.stance = true; // đứng tấn, dồn người theo đòn. Mũi giáo sáng, vệt xé gió: VFX ds_gi_attack(3), BasicAttack phát
SPEAR.tilt = true;
STAFF.stance = true;
// Đổi thế cao thấp (hông ↔ quá đầu): nắm tay đi vòng cung ra trước người, không đi thẳng sát vai (khuỷu gập còn 14°, cổ tay bẻ
// tới 157° ở khung chuyển, đo 2026-12-13). arc: m ra trước cho mỗi m tay đổi độ cao
STAFF.arc = 0.35;
// Rìu xéo / Bổng (HUY duyệt 2026-12-13): nhịp 1 xoay người vung 300° từ trái sang phải, nhịp 2 xoay ngược lại, nhịp 3 nhảy lên đập xuống đất.
// spin: cả người (hông, chân, tay, rìu) xoay quanh trục đứng (radian, + sang trái), làm sau cùng nên tay không rời cán.
// Nhịp có sweep (combo.json): lấy đà tới lúc chạm (release), quét trong sweep giây rồi giữ thế tới nhịp sau.
// edge: lưỡi rìu hướng về đâu: 'trai' | 'phai' theo chiều quét, không ghi là bổ xuống / hướng ra trước.
// Số đo dò bằng máy (tools/do_the_riu.js) cho cổ tay gập ít nhất mà vẫn đủ góc quét: hướng cán + spin = ±150°.
const AXE_L = P([-0.27, 0.85, 0.28], [0.92, 0.25, 0.22], 0.24, 0.8, 0.08, 0.14, 0, 0.3, { spin: 1.28, roll: -0.04 }); // rìu ở bên trái, ra sau
const AXE_R = P([-0.06, 1.05, 0.28], [-0.3, 0.25, 1], 0.24, -0.8, 0.1, 0.16, 0, 0.3, { spin: -2.33, roll: -0.07 }); // rìu ở bên phải, ra sau
const AXE = {
  calm: P([-0.17, 0.93, 0.2], [0.42, 0.8, 0.35], 0.4),
  guard: P([-0.19, 0.93, 0.14], [0.3, 0.6, 0.75], 0.4, -0.1, 0.04, 0.08),
  run: P([-0.17, 0.95, 0.22], [0.45, 0.75, 0.4], 0.4, 0, 0.05),
  beats: {
    cheo_trai: { edge: 'phai', pull: AXE_L, push: AXE_R },
    cheo_phai: { edge: 'trai', pull: AXE_R, push: AXE_L },
    ngang: { gather: 0.62, jump: 0.75, pull: P([0.04, 1.4, 0.2], [-0.02, 1, -0.3], 0.25, -0.14, -0.2, 0.16, 0, 0.2, { shrug: 0.15, head: 0.1 }), push: P([0.02, 0.55, 0.35], [0.15, -0.4, 1], 0.4, -0.6, 0.59, 0.32, 0.1, 0.45, { head: -0.2 }) },
  },
  stance: true,
  arc: 0.35,
};
export const SETS = { ds_gi: SPEAR, ps_gt: STAFF, ds_rx: AXE };
const SWEEP = Object.fromEntries(Object.entries(comboData.weapons).map(([id, steps]) => [id, Object.fromEntries(steps.map((s) => [s.pose, s.sweep || 0]))]));
export const SWEEP_EASE = 0.82; // lưỡi rìu, vệt sáng (ds_rx_attack) và thứ tự trúng đòn cùng một nhịp quét

// Cán rìu HUY dựng dày ~12 cm, tay không ôm được: nắn thẳng và thon phần cán còn ~5 cm, đầu rìu giữ nguyên.
// Số đo theo phần chiều dài model; tâm cán ở từng độ cao đo trên lưới 2026-12-13.
const SHAFT = [[0, 0.049], [0.075, 0.056], [0.125, 0.069], [0.175, 0.077], [0.25, 0.084], [1, 0.084]];
function slimShaft(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const at = o.geometry.attributes.position;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    const L = max.y - min.y;
    for (let i = 0; i < at.count; i++) {
      const h = (at.getY(i) - min.y) / L;
      const n = Math.max(1, SHAFT.findIndex(([y]) => y >= h));
      const [[y0, c0], [y1, c1]] = [SHAFT[n - 1], SHAFT[n]];
      const x = at.getX(i) - (c0 + ((c1 - c0) * (h - y0)) / (y1 - y0)) * L;
      const z = at.getZ(i);
      const r = Math.hypot(x, z);
      const keep = smooth(clamp01((h - 0.6) / 0.09)); // từ đai đồng trở lên giữ nguyên
      const R = 0.055 * L;
      const slim = r <= R ? r * 0.36 : r - R * 0.64; // dải khăn đỏ ngoài cán chỉ dời vào
      const k = r > 1e-5 ? (slim + (r - slim) * keep) / r : 1;
      at.setX(i, x * k);
      at.setZ(i, z * k);
    }
    o.geometry.computeVertexNormals();
  });
}

const scenes = {};
async function load(id) {
  if (scenes[id]) return;
  const { scene } = await new GLTFLoader().loadAsync(MODELS[id].url);
  if (MODELS[id].slim) slimShaft(scene);
  scenes[id] = scene;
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
  const blade = new THREE.Group(); // xoay quanh cán để lưỡi rìu hướng theo chiều vung
  blade.add(model);
  rod.add(blade);
  rod.name = `can_${id}`;
  root.add(rod);
  const tipAt = length * (1 - cfg.grip); // từ chỗ tay phải nắm tới mũi (m)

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
  const neck = ['Neck', 'Head'].map(bone).filter(Boolean);
  const clavs = ['RightShoulder', 'LeftShoulder'].map(bone);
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
      const b0 = bone(`${side}Hand${n}`).quaternion.clone();
      curl(n, axis, angle);
      saved.push([bone(`${side}Hand${n}`), bone(`${side}Hand${n}`).quaternion.clone(), b0]);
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
      // Ngón co k phần (0 duỗi như lúc dựng, 1 nắm chặt)
      claw: (k, w) => saved.forEach(([o, f, b0]) => o.quaternion.slerp(q2.copy(b0).slerp(f, k), w)),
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
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3(); // hướng vai → chỗ nắm (vuông góc cán), dùng khi cẳng tay gần song song cán
  // steady (tay trái): hướng cổ tay → khớp ngón lấy từ vai trỏ ra chỗ nắm, vuông góc cán, và dùng CÙNG một hướng
  // cho cả lúc đặt cổ tay lẫn lúc xoay bàn tay. Theo cẳng tay như tay phải thì hướng đổi sau khi với tới, bàn tay
  // trái lật ngược ra ngoài, nắm tay lệch khỏi cán tới 20 cm (quy tắc vàng HUY 2026-12-13: tay luôn nắm vũ khí)
  function grip(h, at, dir, sign, hint, w, steady = false) {
    if (w < 0.01) return;
    if (steady) {
      v3.copy(at).sub(here(h.arm[0], elbow));
      v3.addScaledVector(dir, -v3.dot(dir)).normalize();
      side0.copy(v3);
      face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
      reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
      // Lượt 2, 3: bàn tay theo cẳng tay vừa đặt, không gục ở cổ tay (HUY 2026-12-13: cổ tay lỏng lẻo). Lúc đâm cẳng tay
      // chạy gần dọc cán, bàn tay vuông góc cán thì cổ tay gập tới 107°: cho bàn tay nghiêng nửa đường theo cẳng tay,
      // cán đi chéo qua lòng bàn tay như tay người thật nắm (tâm nắm tay vẫn nằm trên cán)
      for (let i = 0; i < 2; i++) {
        here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
        v4.copy(fa).addScaledVector(dir, -fa.dot(dir));
        v3.copy(v4.lengthSq() > 0.04 ? v4.normalize() : side0);
        v3.add(fa).normalize();
        v4.copy(dir).multiplyScalar(sign).addScaledVector(v3, -v3.dot(dir) * sign).normalize();
        face(v4, v3, wantQ);
        reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
      }
      pose(h, wantQ, w);
      return;
    }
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
  let twistW = 0; // vặn lưng theo đòn: đủ cả khi vừa chạy vừa đánh, để vai trái lên kịp và tay trái nắm được cán
  let slide = -1; // chỗ tay trái nắm trên cán (m từ tay phải), trượt êm chứ không nhảy theo từng khung
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const frameNow = new THREE.Quaternion();
  const shoulder = new THREE.Vector3();
  // Dao động của tay hoạt ảnh quanh vị trí trung bình (cổ tay so với vai, hướng cẳng tay)
  const animRel = new THREE.Vector3();
  const animAvg = new THREE.Vector3();
  const animFa = new THREE.Vector3();
  const faAvg = new THREE.Vector3();
  const swayQ = new THREE.Quaternion();
  let swayInit = false;
  let bulgeNow = 0;

  // Cán gắn vào nắm tay phải: đi qua tâm nắm tay, theo hướng dáng muốn (rodDir) vì bàn tay có thể nắm chéo cán
  const rodDir = new THREE.Vector3();
  let aim = false;
  // Lưỡi rìu: edgeNow (theo nhân vật, chưa tính spin) xoay êm quanh cán tới hướng cần, rồi đổi ra góc của blade
  const edgeNow = new THREE.Vector3(0, 0, 1);
  const edgeTo = new THREE.Vector3();
  const axis = new THREE.Vector3();
  function turnBlade(dt, side) {
    axis.set(0, 1, 0).applyQuaternion(rod.quaternion);
    if (side) edgeTo.crossVectors(Y, axis).multiplyScalar(side === 'trai' ? 1 : -1);
    else edgeTo.crossVectors(v1.set(1, 0, 0), axis);
    if (edgeTo.lengthSq() < 0.01) return;
    edgeTo.normalize();
    edgeNow.addScaledVector(axis, -edgeNow.dot(axis));
    if (edgeNow.lengthSq() < 1e-4) edgeNow.copy(edgeTo);
    edgeNow.normalize();
    const angle = Math.atan2(v1.crossVectors(edgeNow, edgeTo).dot(axis), edgeNow.dot(edgeTo));
    edgeNow.applyAxisAngle(axis, angle * (1 - Math.exp(-dt * 28)));
    v1.copy(edgeNow).applyQuaternion(q.copy(rod.quaternion).invert());
    blade.rotation.y = Math.atan2(v1.z, -v1.x);
  }
  // Xoay cả người và rìu quanh trục đứng, nhấc lên khi nhảy. Làm sau khi tay đã nắm cán nên tay không lệch
  function whirl(angle, up) {
    if (Math.abs(angle) < 1e-4 && up < 1e-4) return;
    const spinQ = new THREE.Quaternion().setFromAxisAngle(Y, angle);
    here(hips, goal).applyQuaternion(spinQ);
    goal.y += up;
    turn(hips, spinQ);
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    rod.position.applyQuaternion(spinQ);
    rod.position.y += up;
    rod.quaternion.premultiply(spinQ);
  }
  let faceYaw = null; // hướng nhân vật khung trước: quay sang quái khác giữa chuỗi thì người xoay tiếp từ chỗ cũ, không giật
  function placeRod() {
    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    rod.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    if (aim) frameNow.premultiply(q2.setFromUnitVectors(v4.set(0, 1, 0).applyQuaternion(frameNow), rodDir));
    rod.quaternion.copy(frameNow);
  }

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
    let twist = 0;
    let jump = 0;
    let edge = null;
    root.getWorldDirection(v1);
    const yawNow = Math.atan2(v1.x, v1.z);
    let bulge = 0; // nắm tay đi vòng ra trước (m) lúc đổi thế
    const arc = set.arc || 0;
    // Chỉ khi đường thẳng đi ngang tầm vai (một đầu quá đầu, một đầu dưới ngực)
    const swing = (a, b, t) =>
      Math.max(a[RX + 1], b[RX + 1]) > 1.6 && Math.min(a[RX + 1], b[RX + 1]) < 1.2 ? arc * Math.abs(b[RX + 1] - a[RX + 1]) * Math.sin(Math.PI * t) : 0;
    if (beat) {
      if (s.move !== last || s.t < lastT) {
        for (let i = 0; i < cur.length; i++) from[i] = cur[i];
        from[RX + 2] += bulgeNow; // nắm tay đang đi vòng ra trước: nối tiếp từ đó, không giật về
        if (faceYaw !== null && set === AXE) {
          const d = from[SPIN] - (yawNow - faceYaw) - beat.pull[SPIN];
          from[SPIN] = beat.pull[SPIN] + Math.atan2(Math.sin(d), Math.cos(d));
        }
      }
      const k = Math.max(0, s.t / release);
      const sweep = Math.min(SWEEP[id]?.[s.move] || 0, s.until * 0.42);
      edge = beat.edge || null;
      if (beat.jump && k < 1) jump = beat.jump * Math.sin(Math.PI * clamp01((k - 0.1) / 0.9));
      if (sweep) {
        // Rìu: lấy đà, quét vòng, giữ thế tới nhịp sau; chạy đi thì về thế chạy ngay
        const t = s.t - release;
        if (t < 0) mix(cur, from, beat.pull, smooth(k));
        else if (t < sweep) mix(cur, beat.pull, beat.push, (t / sweep) ** SWEEP_EASE);
        else if (s.run > 0.3 || s.t > s.until) mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
        else mix(cur, cur, beat.push, 1 - Math.exp(-dt * 30));
      } else if (k < 1) {
        const g = clamp01(k / beat.gather);
        const hit = k < beat.gather ? 0 : ((k - beat.gather) / (1 - beat.gather)) ** 1.6;
        mix(cur, from, beat.pull, smooth(g));
        if (hit > 0) mix(cur, beat.pull, beat.push, hit);
        bulge = hit > 0 ? swing(beat.pull, beat.push, hit) : swing(from, beat.pull, smooth(g));
      } else if (s.t < release + HOLD) mix(cur, beat.push, beat.push, 0);
      else {
        const back = smooth(clamp01((s.t - release - HOLD) / Math.max(0.15, s.until - release)));
        mix(cur, beat.push, rest, back);
        bulge = swing(beat.push, rest, back);
      }
      busy = s.t < Math.max(release + HOLD, s.until) ? 1 - s.run : 0;
      twist = s.t < Math.max(release + HOLD, s.until) ? 1 : 0;
    } else mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
    last = s.move;
    lastT = s.t;
    faceYaw = yawNow;
    busyW += (busy - busyW) * (1 - Math.exp(-dt * 14));
    twistW += (twist - twistW) * (1 - Math.exp(-dt * 30));

    const w = s.dead ? 0 : 1;
    right.close();
    if (!s.dead && cur[SPAN] > 0.01) left.close();
    holding += ((!s.dead && cur[SPAN] > 0.01 ? 1 : 0) - holding) * (1 - Math.exp(-dt * 24));

    if (w && set.stance) plant(busyW);
    if (w) {
      // Lưng xoay, cúi theo đòn
      for (const o of spine) {
        turn(o, q.setFromAxisAngle(Y, (cur[YAW] * twistW) / spine.length));
        turn(o, q.setFromAxisAngle(v1.set(1, 0, 0), cur[BEND] / spine.length));
        if (cur[ROLL]) turn(o, q.setFromAxisAngle(v1.set(0, 0, 1), cur[ROLL] / spine.length));
      }
      // Đầu cúi / ngửa theo thế (ngửa nhìn trời lúc gọi thiên thạch), vai nhún lên khi giơ tay cao
      if (cur[HEAD]) for (const o of neck) turn(o, q.setFromAxisAngle(v1.set(1, 0, 0), cur[HEAD] / neck.length));
      if (cur[SHRUG] && clavs[0] && clavs[1]) {
        turn(clavs[0], q.setFromAxisAngle(v1.set(0, 0, 1), -cur[SHRUG]));
        turn(clavs[1], q.setFromAxisAngle(v1.set(0, 0, 1), cur[SHRUG]));
      }
      dir.set(cur[DX], cur[DX + 1], cur[DX + 2]).normalize();
      bulgeNow = bulge;
      at.set(cur[RX], cur[RX + 1], cur[RX + 2] + bulge);
      // Ngoài lúc đánh: nắm tay đưa theo tay hoạt ảnh (vung khi chạy, nhấp nhô khi thở), cán nghiêng theo cẳng tay
      const sw = 1 - twistW;
      here(right.arm[2], animRel).sub(here(right.arm[0], v4));
      if (!swayInit) {
        here(right.arm[2], animFa).sub(here(right.arm[1], v4)).normalize();
        animAvg.copy(animRel);
        faAvg.copy(animFa);
        swayInit = true;
      }
      if (sw > 0.5) {
        const k = 1 - Math.exp(-dt * 2);
        animAvg.lerp(animRel, k);
        faAvg.lerp(animFa, k).normalize();
      }
      if (sw > 0.01) {
        // Giới hạn biên độ: lúc vừa đổi đứng ↔ chạy, trung bình chưa theo kịp thì không văng tay, không lật cán
        v4.copy(animRel).sub(animAvg).clampLength(0, 0.12);
        at.addScaledVector(v4, SWAY * sw);
        if (cur[SPAN] > 0.01) {
          // Cầm hai tay: cán quay theo góc lắc của cẳng tay (tối đa ~26°)
          swayQ.setFromUnitVectors(faAvg, animFa);
          const tilt = 2 * Math.acos(Math.min(1, Math.abs(swayQ.w)));
          dir.applyQuaternion(q2.identity().slerp(swayQ, TILT * sw * Math.min(1, 0.45 / Math.max(tilt, 1e-6)))).normalize();
        } else {
          // Cầm một tay: cán ngả theo hướng ngón cái của nắm tay thẳng cổ tay (vuông góc cẳng tay, chếch lên),
          // nên cẳng tay vung tới đâu cán lắc theo tới đó, cổ tay không phải bẻ
          v4.copy(Y).addScaledVector(animFa, -animFa.y);
          if (v4.lengthSq() > 0.01) dir.lerp(v4.normalize(), NAT * sw).normalize();
        }
      }
      rodDir.copy(dir);
      aim = !!set.stance;
      grip(right, at, dir, 1, v1.set(-0.6, -0.4, -0.7), 1, !!set.stance);
      // Cẳng tay sau IK (khung sau dùng để nghiêng cán theo): cán quay cùng cẳng tay nên cổ tay giữ nguyên góc
      here(right.arm[2], animFa).sub(here(right.arm[1], v4)).normalize();
      // Tay phải có lúc không vươn tới đích (đâm hết tầm), nên cán thật lệch khỏi at, dir: tay trái nắm theo cán thật
      placeRod();
      at.copy(rod.position);
      dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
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
        slide = slide < 0 ? best : slide + (best - slide) * (1 - Math.exp(-dt * 8));
        if (v2.copy(at).addScaledVector(dir, slide).distanceTo(shoulder) > REACH + 0.01) slide = best; // trượt chậm mà hụt tầm thì theo ngay
        at.addScaledVector(dir, slide);
        grip(left, at, dir, -1, v1.set(0.6, -0.4, -0.7), holding, true);
      } else if (set.chest && twistW > 0.01) {
        // Tay trái tụ khí trước ngực: tính từ vai trái nên theo người khi vặn, lao tới
        here(left.arm[0], shoulder);
        goal.set(cur[LX], cur[LX + 1], cur[LX + 2]).add(shoulder).sub(v2.set(0.18, 1.37, 0));
        reach(left.arm, goal, pole.set(0.7, -0.5, -0.5).normalize(), twistW);
        // Bàn tay nối thẳng cẳng tay (hơi ngửa lên ~20°), không gục ở cổ tay; ngón cái chếch lên
        here(left.arm[2], fa).sub(here(left.arm[1], elbow)).normalize();
        v3.copy(fa).addScaledVector(Y, 0.35).normalize();
        v4.set(-0.3, 1, 0).addScaledVector(v3, -v3.y + 0.3 * v3.x).normalize();
        face(v4, v3, wantQ);
        pose(left, wantQ, twistW);
        left.claw(cur[CLAW], twistW);
      }
      if (set === AXE) {
        turnBlade(dt, edge);
        whirl(cur[SPIN], jump);
      }
    } else {
      aim = false;
      placeRod();
    }

    // Chạm sàn khi gục thì không lún xuống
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
    // Giáo: góc chếch của cán lúc đâm hết (đòn 1 lên, đòn 2 xuống, đòn 3 ngang), để VFX ds_gi_attack bay đúng hướng
    thrust: set.tilt
      ? (move) => {
          const b = set.beats[move];
          return b ? Math.atan2(b.push[DX + 1], b.push[DX + 2]) : null;
        }
      : undefined,
  };
}

export default ['ds_gi', 'ps_gt', 'ds_rx'].map((id) => ({ id, load: () => load(id), make: (a) => make(id, a) }));
