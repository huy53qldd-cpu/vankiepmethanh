import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../../assets/vu-khi/ngoc_tho.glb?url';
import urlChuoiCuom from '../../assets/vu-khi/ps_cc.glb?url';
import renderCfg from '../../data/render.json';
import { bodyIk } from '../bodyIk.js';

// Mảnh ngọc tàn phiến của Tán tu (tt_nt, GDD 5.2.1). Kiểu đánh của mọi vũ khí ngọc (HUY 2026-12-08): pháp sư thần bí tung chưởng.
// Tay trái giữ ngọc lơ lửng trên lòng bàn tay. Linh khí từ ngọc chạy qua hai cánh tay tới lòng bàn tay phải, tay sáng lên rồi tung chưởng.
// Nhịp 1 chưởng từ hông, nhịp 2 chưởng từ trên vai, nhịp 3 vận lâu, linh khí ra cả hai tay, hai tay cùng đẩy (ngọc lơ lửng trước ngực).
// Đang chạy thì chân giữ nhịp chạy, đứng thì xuống tấn và dồn người theo chưởng.

// Mặt khắc chim Lạc luôn ngả về phía camera (camera đứng yên một hướng) để thấy được trên điện thoại
const FACE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, THREE.MathUtils.degToRad(renderCfg.camera.yaw), 0, 'YXZ'));
const GLOW = 0.52; // ánh sáng linh bảo rõ nét ở cự ly camera 15.1m
const MODELS = {
  tt_nt: { url, mesh: null, radius: 0.068, scale: 1.42, tiltX: 0 },
  ps_cc: { url: urlChuoiCuom, mesh: null, radius: 0.15, scale: 0.42, tiltX: 0.75 },
};

// Một dáng. Hướng tính theo nhân vật: x+ bên trái, y+ lên, z+ phía trước.
// R, L: [cánh tay, cẳng tay, ngón tay, lòng bàn tay hướng về đâu]; r, l: tay theo dáng này bao nhiêu phần (0 là theo thân)
// turn: vặn lưng (dương là quay sang trái); bend: cúi tới; at: mảnh ngọc ở lòng bàn tay trái 0, trước ngực 1
// low: hông hạ (m); go: hông dời tới trước (m); foot: chân trước bước tới (m)
const REST_L = [[0.35, -0.85, 0.25], [-0.25, 0.05, 1], [-0.2, 0.25, 1], [-0.1, 1, -0.1]];
const REST_R = [[-0.4, -0.85, 0.15], [0.3, 0.1, 0.9], [0.2, 0.75, 0.6], [0.5, 0, 0.85]];
const pose = (o) => {
  const { R = REST_R, L = REST_L, r = 0, l = 0, turn = 0, bend = 0, at = 0, open = 0, low = 0, go = 0, foot = 0.2 } = o;
  return [...R.flat(), ...L.flat(), r, l, turn, bend, at, open, low, go, foot];
};
const DOWN = pose({}); // gục: tay theo thân
const CALM = pose({ l: 0.9, open: 0.6 });
const GUARD = pose({ l: 0.9, r: 0.5, open: 0.6 });
// Nữ cầm mảnh ngọc: đứng Idle vẫn giữ thế thủ sẵn sàng tụ linh (tay phải nâng chưởng hộ thân vừa phải, còn lại thở theo Alert); khi chạy tay phải để r=0 đánh nhịp chạy tự nhiên 100%
const REST_L_NU = [[0.28, -0.82, 0.2], [-0.22, 0.12, 0.96], [-0.16, 0.26, 0.95], [-0.08, 1, -0.08]];
const GUARD_R_NU = [[-0.32, -0.8, 0.14], [0.26, 0.16, 0.92], [0.18, 0.74, 0.64], [0.52, 0.04, 0.85]];
const STAND_NU = pose({ L: REST_L_NU, R: GUARD_R_NU, l: 0.9, r: 0.62, open: 0.72 });
const RUN_NU = pose({ L: REST_L_NU, l: 0.86, r: 0, open: 0.52 });
const both = { r: 1, l: 1, open: 1 };
// Tay trái nâng ngọc ngang ngực lúc vận, kéo về sát sườn lúc tung chưởng
const LIFT = [[0.45, -0.45, 0.75], [-0.65, 0.35, 0.65], [-0.35, 0.1, 0.9], [0, 1, 0]];
const TUCK = [[0.55, -0.7, -0.45], [-0.1, 0.15, 1], [-0.1, 0.1, 1], [-0.1, 1, 0]];
const PALM = [[0, 1, 0.3], [0, -0.25, 1]]; // lòng bàn tay đẩy ra trước, ngón chĩa lên
// Mỗi nhịp: gather: tới thế vận ở phần nào của lúc ra chiêu; strike: từ phần nào thì tung; pull, push: hai dáng
const MOVES = {
  nhip_1: {
    gather: 0.5,
    strike: 0.66,
    pull: pose({ ...both, R: [[-0.5, -0.65, -0.6], [0.1, 0.05, 1], [0.1, 0.1, 1], [0.15, 1, 0.1]], L: LIFT, turn: -0.75, bend: -0.06, low: 0.16, go: -0.14, foot: 0.12 }),
    push: pose({ ...both, R: [[0.08, 0.02, 1], [0.04, 0.04, 1], ...PALM], L: TUCK, turn: 0.7, bend: 0.14, low: 0.17, go: 0.15, foot: 0.4 }),
  },
  nhip_2: {
    gather: 0.5,
    strike: 0.66,
    pull: pose({ ...both, R: [[-0.85, 0.2, -0.5], [0.15, 0.9, 0.35], [0, 1, -0.2], [0.1, 0.2, 1]], L: LIFT, turn: -0.65, bend: -0.12, low: 0.1, go: -0.16, foot: 0.16 }),
    push: pose({ ...both, R: [[0.12, -0.06, 1], [0.06, -0.04, 1], ...PALM], L: TUCK, turn: 0.75, bend: 0.2, low: 0.2, go: 0.17, foot: 0.4 }),
  },
  // Hai tay dang rộng vẽ vòng (wind), thu về ôm viên ngọc trước ngực như ôm quả cầu, rồi cùng đẩy
  nhip_3: {
    gather: 0.66,
    wide: 0.34,
    wind: pose({ ...both, R: [[-1, 0.1, 0.2], [-0.45, 0.85, 0.35], [-0.2, 1, 0.2], [0.35, 0.1, 1]], L: [[1, 0.1, 0.2], [0.45, 0.85, 0.35], [0.2, 1, 0.2], [-0.35, 0.1, 1]], bend: -0.2, at: 1, low: 0.08, go: -0.1, foot: 0.14 }),
    strike: 0.86,
    pull: pose({ ...both, R: [[-0.7, -0.35, 0.35], [0.65, 0.35, 0.6], [0.45, 0.25, 0.85], [0.75, -0.55, 0]], L: [[0.65, -0.6, 0.35], [-0.65, 0.1, 0.7], [-0.4, 0.1, 0.9], [-0.4, 0.9, 0]], bend: -0.14, at: 1, low: 0.2, go: -0.15, foot: 0.14 }),
    push: pose({ ...both, R: [[0.06, 0.02, 1], [0.1, 0.04, 1], [0.25, 1, 0.3], [0, -0.2, 1]], L: [[-0.06, 0.02, 1], [-0.1, 0.04, 1], [-0.25, 1, 0.3], [0, -0.2, 1]], bend: 0.2, at: 1, low: 0.22, go: 0.18, foot: 0.44 }),
  },
};
const FLOW = [0.04, 0.55]; // linh khí chạy từ ngọc tới lòng bàn tay trong khoảng nào của lúc ra chiêu
const HOLD = 0.16; // giây giữ thế sau khi tung chưởng
const [IR, IL, TURN, BEND, AT, OPEN, LOW, GO, FOOT] = [24, 25, 26, 27, 28, 29, 30, 31, 32];
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (out, a, b, k) => {
  for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
};

const load = (id) => async () => {
  const cfg = MODELS[id];
  if (cfg.mesh) return;
  const { scene } = await new GLTFLoader().loadAsync(cfg.url);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isMesh && !cfg.mesh) cfg.mesh = o;
  });
};

  function makeFocusItem(id) {
  const cfg = MODELS[id];
  const src = cfg.mesh;
  const { map, normalMap } = src.material;
  const geo = src.geometry.clone().applyMatrix4(src.matrixWorld).center();
  if (cfg.tiltX) geo.rotateX(cfg.tiltX);
  if (cfg.scale !== 1) geo.scale(cfg.scale, cfg.scale, cfg.scale);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({
    map,
    normalMap,
    emissiveMap: map,
    color: new THREE.Color(1.45, 1.38, 1.25),
    emissive: new THREE.Color('#d9a441'),
    emissiveIntensity: 0.65,
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  if (id === 'ps_cc') {
    // Vòng linh quang mảnh bao quanh Chuỗi cườm giúp nhìn rõ từ mọi góc kể cả trong trang xem-nhan-vat
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(cfg.radius * 0.82, cfg.radius * 1.06, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe298, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    m.add(halo);
  }
  return m;
}

function make(id, { root, bones, bone, isFemale = false }) {
  const cfg = MODELS[id];
  const jade = makeFocusItem(id);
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
  const hips = bone('Hips');
  const { here, reach: limb } = bodyIk(root);
  const legs = ['Left', 'Right'].map((n) => ['UpLeg', 'Leg', 'Foot'].map((o) => bone(n + o)));
  const goal = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const foot = new THREE.Quaternion();
  let stance = 0;
  // Đứng tấn: hông hạ và dời theo chưởng, hai bàn chân bám đất, chân trái phía trước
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
      if (i === 0) limb(l, goal.set(fxL, 0.09, cur[FOOT]), pole.set(isFemale ? 0.1 : 0.2, 0, 1).normalize(), w);
      else limb(l, goal.set(fxR, 0.09, -0.34), pole.set(isFemale ? -0.32 : -0.45, 0, 0.9).normalize(), w);
      l[2].quaternion.copy(l[2].parent.getWorldQuaternion(foot).invert().multiply(feet[i]));
      l[2].updateMatrixWorld(true);
    });
  }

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
  const rMidBone = bone('RightHandMiddle1');
  const lMidBone = bone('LeftHandMiddle1');
  const [wP0, wP1, wP2, wFaDir, wHdDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const wFixQ = new THREE.Quaternion();
  function clampFocusWrist(s, midB, maxRad = 0.73) {
    if (!midB) return;
    s.fore.updateMatrixWorld(true);
    s.hand.updateMatrixWorld(true);
    midB.updateMatrixWorld(true);
    wFaDir.copy(s.hand.getWorldPosition(wP1)).sub(s.fore.getWorldPosition(wP0)).normalize();
    wHdDir.copy(midB.getWorldPosition(wP2)).sub(wP1).normalize();
    const ang = wHdDir.angleTo(wFaDir);
    if (ang <= maxRad) return;
    wFixQ.setFromUnitVectors(wHdDir, wFaDir);
    q2.identity().slerp(wFixQ, 1 - maxRad / ang);
    setWorld(s.hand, s.hand.getWorldQuaternion(q).premultiply(q2));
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
    clampFocusWrist(s, s === right ? rMidBone : lMidBone, 0.73);
    // Chỗ mảnh ngọc: lơ lửng ngay trên lòng bàn tay
    s.hand.getWorldQuaternion(q);
    s.hand.getWorldPosition(s.spot).addScaledVector(v.copy(s.fingers).applyQuaternion(q), 0.1).addScaledVector(v.copy(s.palm).applyQuaternion(q), 0.13);
  }

  const cur = [...CALM];
  const from = [...CALM];
  const rest = [...CALM];
  let last = null;
  let lastT = 0;
  let turn = 0;
  let clock = 0;
  const sway = new THREE.Euler();
  const axis = new THREE.Vector3();
  // Hào quang và linh khí trên tay (src/vfx/WeaponGlow.js). at: tâm mảnh ngọc; radius: nửa chiều cao; shots tăng mỗi lần tung chưởng.
  // cast: đang vận chiêu thì có { id, k: 0..1 tới lúc đạn rời tay, both: ra cả hai tay }.
  // flow(i, out): đốm linh khí thứ i (0 sang tay phải, 1 ra tay trái) đang ở đâu, chưa xuất phát thì null.
  // palm(i, out, dir): tâm bàn tay và hướng ngón tay (0 phải, 1 trái)
  const hands = [right, left];
  const chest = bone('Spine2');
  const trail = [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3());
  const glow = {
    at: (out) => jade.getWorldPosition(out),
    radius: cfg.radius,
    shots: 0,
    cast: null,
    flow(i, out) {
      let k = clamp01((glow.cast.k - FLOW[0]) / (FLOW[1] - FLOW[0]));
      // Ra tay trái: đi từ ngực, lúc dòng kia vừa qua ngực
      if (i === 1) k = (k - 0.5) * 2;
      if (k < 0) return null;
      const path = i === 1 ? [chest, left.arm, left.fore, left.hand] : [left.hand, left.fore, left.arm, right.arm, right.fore, right.hand];
      path.forEach((o, j) => o.getWorldPosition(trail[j]));
      let n = path.length;
      glow.palm(i, trail[n++], null);
      let far = 0;
      for (let j = 1; j < n; j++) far += trail[j].distanceTo(trail[j - 1]);
      far *= k;
      for (let j = 1; j < n; j++) {
        const step = trail[j].distanceTo(trail[j - 1]);
        if (far <= step || j === n - 1) return out.lerpVectors(trail[j - 1], trail[j], Math.min(1, far / step));
        far -= step;
      }
      return out;
    },
    palm(i, out, dir) {
      const { hand, fingers } = hands[i];
      v.copy(fingers).applyQuaternion(hand.getWorldQuaternion(q));
      dir?.copy(v);
      return hand.getWorldPosition(out).addScaledVector(v, 0.09);
    },
  };
  let casts = 0;
  let duo = false; // nhịp 3: đạn ra giữa hai lòng bàn tay
  const spare = new THREE.Vector3();

  return {
    show(on) {
      jade.visible = on;
      glow.cast = null;
    },
    glow,
    muzzle(out) {
      glow.palm(0, out, null);
      if (duo) out.lerp(glow.palm(1, spare, null), 0.5);
      return out.addScaledVector(v.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(q)), 0.16);
    },
    update(dt, s) {
      // Tay trái luôn ngửa đỡ linh bảo; cả Nam và Nữ khi đứng yên hoặc lùi chiến thuật đều giữ tay phải thế thủ chưởng pháp chiến binh
      const fwdRun = s.backpedal ? 0 : s.run;
      if (s.dead) mix(rest, DOWN, DOWN, 0);
      else if (isFemale) mix(rest, STAND_NU, RUN_NU, fwdRun);
      else mix(rest, GUARD, CALM, fwdRun);
      const m = s.dead ? null : MOVES[s.move];
      let charge = 0;
      let firm = 0;
      glow.cast = null;
      if (m) {
        if (s.move !== last || s.t < lastT) {
          for (let i = 0; i < cur.length; i++) from[i] = cur[i];
          casts++;
        }
        duo = s.move === 'nhip_3';
        const k = Math.max(0, s.t / s.release);
        if (k >= 1 && s.t - dt < s.release) glow.shots++;
        const wide = m.wide || 0;
        if (k < wide) mix(cur, from, m.wind, smooth(k / wide));
        else if (k < m.strike) mix(cur, wide ? m.wind : from, m.pull, smooth(clamp01((k - wide) / (m.gather - wide))));
        else if (k < 1) mix(cur, m.pull, m.push, ((k - m.strike) / (1 - m.strike)) ** 1.6);
        else if (s.t < s.release + HOLD) mix(cur, m.push, m.push, 0);
        else mix(cur, m.push, rest, smooth(clamp01((s.t - s.release - HOLD) / Math.max(0.15, s.until - s.release))));
        charge = k < 1 ? k : Math.max(0, 1 - (s.t - s.release) / 0.2);
        if (k < 1) glow.cast = { id: casts, k, both: duo };
        firm = s.t < s.until ? 1 - s.run : 0;
      } else mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
      stance += (firm - stance) * (1 - Math.exp(-dt * (firm ? 22 : 9)));
      last = s.move;
      lastT = s.t;

      root.updateMatrixWorld(true);
      root.getWorldQuaternion(rootQ);
      plant(stance);
      // Vừa chạy vừa tung chưởng (Chuỗi cườm / Quạt lông): giảm bớt độ vặn và gập cột sống để thân trên hòa mượt với nhịp bước chân
      const runDamp = 1 - 0.34 * s.run;
      const spineTurn = cur[TURN] * runDamp;
      const spineBend = cur[BEND] * runDamp;
      for (const o of spine) {
        spin(o, axis.set(0, 1, 0).applyQuaternion(rootQ), spineTurn / spine.length);
        spin(o, axis.set(1, 0, 0).applyQuaternion(rootQ), spineBend / spine.length);
      }
      // Mặt vẫn nhìn thẳng mục tiêu
      spin(head, axis.set(1, 0, 0).applyQuaternion(rootQ), -spineBend * 0.7);
      spin(head, axis.set(0, 1, 0).applyQuaternion(rootQ), -spineTurn * 0.85);
      for (const [o, rested] of open) o.quaternion.slerp(rested, cur[OPEN]);
      reach(right, cur[IR]);
      reach(left, cur[IL]);

      // Trước ngực: ngay trước xương ức, hơi cao hơn hai cổ tay
      chest.getWorldPosition(spare).addScaledVector(v.set(0, 0.12, 0.36).applyQuaternion(rootQ), 1);
      root.worldToLocal(jade.position.lerpVectors(left.spot, spare, cur[AT]));
      // Đánh thì xoay tròn như bánh xe, thôi đánh thì chim Lạc quay về chiều đứng; lúc nghỉ đung đưa nhẹ
      clock += dt;
      if (charge > 0) turn += dt * charge * 16;
      else turn += (Math.round(turn / (Math.PI * 2)) * Math.PI * 2 - turn) * (1 - Math.exp(-dt * 8));
      sway.set(0, Math.sin(clock * 1.3) * 0.35, -turn);
      jade.quaternion.copy(rootQ).invert().multiply(FACE).multiply(q.setFromEuler(sway));
      jade.material.emissive.set(s.glow || '#d9a441').multiplyScalar(GLOW + charge * 0.45);
    },
  };
}

export default Object.keys(MODELS).map((id) => ({ id, load: load(id), make: (a) => make(id, a) }));
