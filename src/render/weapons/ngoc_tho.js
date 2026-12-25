import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../../assets/vu-khi/ngoc_tho.glb?url';
import urlChuoiCuom from '../../assets/vu-khi/ps_cc.glb?url';
import renderCfg from '../../data/render.json';
import { bodyIk } from '../bodyIk.js';
import { VO } from '../bien_dao.js';
import { taoDien, taoNghi, taoThan } from '../vo_thuat.js';

// Mảnh ngọc tàn phiến (tt_nt) và Chuỗi cườm linh châu (ps_cc):
// - Đứng, chạy, đánh đều theo bộ biên đạo riêng trong bien_dao.js, chân bước thật (vo_thuat.js).
// - Lúc không ra chiêu: tay trái ngửa đỡ linh bảo lơ lửng trên lòng bàn tay.
// - Lúc vừa chạy vừa đánh: chân giữ nguyên bước chạy, chỉ thân trên ra chiêu.

const FACE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, THREE.MathUtils.degToRad(renderCfg.camera.yaw), 0, 'YXZ'));
const GLOW = 0.52;
const MODELS = {
  tt_nt: { url, mesh: null, radius: 0.068, scale: 1.42, tiltX: 0 },
  ps_cc: { url: urlChuoiCuom, mesh: null, radius: 0.15, scale: 0.42, tiltX: 0.75 },
};

// duo: nhịp 3 phóng bằng cả hai tay
const NHIP = { nhip_1: { duo: false }, nhip_2: { duo: false }, nhip_3: { duo: true } };

const FLOW = [0.04, 0.55];
const BACK_BLEND = 0.24;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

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
  return m;
}

function make(id, { root, bones, bone, isFemale = false, mocap }) {
  const cfg = MODELS[id];
  const jade = makeFocusItem(id);
  jade.name = `ngoc_${id}`;
  root.add(jade);
  root.updateMatrixWorld(true);

  const [v, a, b, goal, pole] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q2, rootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const ik = bodyIk(root);
  const { reach: reachLimb } = ik;
  const than = mocap ? taoThan({ root, bones, bone, mocap, ik }) : null;
  const dien = than ? taoDien(VO.truoc?.[id]) : null;
  const theNghi = than ? taoNghi(() => VO.dung[id]) : null;
  let kenh = null;
  let dangVo = false;
  let voW = 0;

  const frame = (fingers, palm, out) => {
    const f = a.copy(fingers).normalize();
    const n = b.copy(palm).addScaledVector(f, -b.dot(f)).normalize();
    return out.setFromRotationMatrix(basis.makeBasis(v.crossVectors(f, n), f, n));
  };
  const atWorld = (n) => bone(n).getWorldPosition(new THREE.Vector3());

  const side = (name, sign) => {
    const hand = bone(`${name}Hand`);
    const wrist = atWorld(`${name}Hand`);
    const fingers = atWorld(`${name}HandMiddle1`).sub(wrist).normalize();
    const thumb = atWorld(`${name}HandIndex1`).sub(atWorld(`${name}HandMiddle1`));
    const palm = new THREE.Vector3().crossVectors(thumb, fingers).multiplyScalar(sign).normalize();
    const inv = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    return {
      chain: [bone(`${name}Arm`), bone(`${name}ForeArm`), hand],
      arm: bone(`${name}Arm`),
      fore: bone(`${name}ForeArm`),
      hand,
      mid1: bone(`${name}HandMiddle1`),
      grip: frame(fingers, palm, new THREE.Quaternion()).premultiply(inv).invert(),
      fingers: fingers.clone().applyQuaternion(inv),
      palm: palm.clone().applyQuaternion(inv),
      spot: new THREE.Vector3(),
    };
  };

  const right = side('Right', 1);
  const left = side('Left', -1);
  const openFingers = bones.filter((o) => /Hand(Index|Middle|Thumb)/.test(o.name)).map((o) => [o, o.quaternion.clone()]);
  const chest = bone('Spine2');

  const setWorld = (o, world) => {
    o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(world));
    o.updateMatrixWorld(true);
  };

  const [wP0, wP1, wP2, wFaDir, wHdDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const wFixQ = new THREE.Quaternion();
  function clampFocusWrist(s, maxRad = 0.72) {
    if (!s.mid1) return;
    s.fore.updateMatrixWorld(true);
    s.hand.updateMatrixWorld(true);
    s.mid1.updateMatrixWorld(true);
    wFaDir.copy(s.hand.getWorldPosition(wP1)).sub(s.fore.getWorldPosition(wP0)).normalize();
    wHdDir.copy(s.mid1.getWorldPosition(wP2)).sub(wP1).normalize();
    const ang = wHdDir.angleTo(wFaDir);
    if (ang <= maxRad) return;
    wFixQ.setFromUnitVectors(wHdDir, wFaDir);
    q2.identity().slerp(wFixQ, 1 - maxRad / ang);
    setWorld(s.hand, s.hand.getWorldQuaternion(q).premultiply(q2));
  }

  let lastMove = null;
  let lastT = 999;
  let curAtkW = 0;

  // Nữ: tấn cao hơn, lưng thẳng hơn, cằm nâng nhẹ
  function nuTinh(k) {
    if (!isFemale) return k;
    k.h[1] *= 0.82;
    k.sx *= 0.6;
    k.lx -= 3;
    k.l[0] *= 0.86;
    k.r[0] *= 0.86;
    return k;
  }

  function applyBodyMocap(cur, base, s) {
    if (!than) return;
    if (!NHIP[s.move]) {
      curAtkW = 0;
      lastMove = null;
      if (!s.dead) {
        const dt = s.dt || 1 / 60;
        if (voW < 0.02) dien.quen();
        kenh = nuTinh(dien.buoc(dt, dien.the(theNghi(s)), 0, dangVo, 9));
        dangVo = false;
        voW = clamp01(voW + Math.max(-dt / 0.13, Math.min(dt / 0.16, 1 - s.run - voW)));
        curAtkW = than.dien(cur, base, kenh, { w: smooth(voW), run: s.run });
        return;
      }
      voW = 0;
      dangVo = false;
      than.thoi();
      return;
    }

    const moi = s.move !== lastMove || s.t < lastT;
    lastMove = s.move;
    lastT = s.t;
    const dt = s.dt || 1 / 60;
    const cham = s.release > 0 ? s.release : 0.23;
    const het = s.until || 0.5;
    const trong = s.t <= het + dt * 0.5;
    if (trong && !dangVo && voW < 0.05) dien.quen();
    if (trong) kenh = dien.buoc(dt, dien.don(VO.don[id][s.move], cham, VO.quet[id][s.move], het), s.t, moi || !dangVo, Math.max(18, Math.min(40, 4.6 / cham)));
    else kenh = dien.buoc(dt, dien.the(theNghi(s)), 0, dangVo, 9);
    dangVo = trong;
    nuTinh(kenh);
    voW = clamp01(voW + (trong ? dt / 0.09 : -dt / BACK_BLEND));
    curAtkW = than.dien(cur, base, kenh, { w: smooth(voW), run: s.run });
  }

  const hands = [right, left];
  const trail = [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3());
  const glow = {
    at: (out) => jade.getWorldPosition(out),
    radius: cfg.radius,
    shots: 0,
    cast: null,
    flow(i, out) {
      let k = clamp01((glow.cast.k - FLOW[0]) / (FLOW[1] - FLOW[0]));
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
  let duo = false;
  let lastCastMove = null;
  let lastCastT = 999;
  let turnAngle = 0;
  let clock = 0;
  let chestBlend = 0;
  let noiNgoc = 0;
  let ngocW = 0;
  let ngocTo = 1;
  const sway = new THREE.Euler();
  const spare = new THREE.Vector3();
  const palmUpQ = new THREE.Quaternion();
  const fingerGoal = new THREE.Vector3();
  const palmGoal = new THREE.Vector3();

  return {
    show(on) {
      jade.visible = on;
      glow.cast = null;
      lastMove = null;
      curAtkW = 0;
      chestBlend = 0;
    },
    applyBodyMocap,
    idleMocapWeight: () => curAtkW,
    glow,
    muzzle(out) {
      root.updateMatrixWorld(true);
      glow.palm(0, out, null);
      if (duo) out.lerp(glow.palm(1, spare, null), 0.5);
      out.addScaledVector(v.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(q)), 0.16);
      if (out.y < 0.25) out.y = 0.25;
      return out;
    },
    update(dt, s) {
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(rootQ);
      const vo = than && !s.dead && curAtkW > 0.001 ? kenh : null;
      if (vo) than.datChan(vo, { w: curAtkW, run: s.run, groundN: s.groundN, dt });

      const beat = s.dead ? null : NHIP[s.move];
      const release = s.release > 0 ? s.release : 0.23;
      let charge = 0;
      glow.cast = null;

      if (beat) {
        if (s.move !== lastCastMove || s.t < lastCastT) casts++;
        lastCastMove = s.move;
        lastCastT = s.t;
        duo = !!beat.duo;
        const k = Math.max(0, s.t / release);
        if (k >= 1 && s.t - dt < release) glow.shots++;
        charge = k < 1 ? k : Math.max(0, 1 - (s.t - release) / 0.22);
        if (k < 1) glow.cast = { id: casts, k, both: duo };
      } else {
        lastCastMove = null;
        duo = false;
      }

      if (!s.dead) {
        // Mở bàn tay kết ấn tiên hiệp tự nhiên, không nắm đấm cứng
        const openW = 0.62 + 0.34 * curAtkW;
        for (const [o, rested] of openFingers) o.quaternion.slerp(rested, openW);

        // Khi không thi triển: nâng nhẹ bàn tay trái ngửa đỡ linh bảo bên sườn trước, vẫn nhún thở theo Alert/Running
        const cupW = (1 - curAtkW) * (s.run > 0.2 ? 0.58 : 0.78);
        if (cupW > 0.01) {
          const swayY = Math.sin(clock * 2.3) * 0.018;
          goal.set(isFemale ? 0.22 : 0.25, (isFemale ? 1.04 : 1.06) + swayY, 0.26);
          pole.set(0.55, -0.45, -0.7).normalize();
          reachLimb(left.chain, goal, pole, cupW);
          frame(fingerGoal.set(-0.14, 0.22, 0.96), palmGoal.set(-0.08, 1, 0.05), palmUpQ)
            .premultiply(rootQ)
            .multiply(left.grip);
          setWorld(left.hand, left.hand.getWorldQuaternion(q).slerp(palmUpQ, cupW));
        }

        if (vo) {
          for (const [h, d] of [[right, 'r'], [left, 'l']]) {
            than.quanhThan(vo[d === 'r' ? 't' : 'tl'], goal);
            pole.set(d === 'r' ? -0.62 : 0.62, -0.62, -0.42).applyAxisAngle(v.set(0, 1, 0), THREE.MathUtils.degToRad(vo.hy + vo.sy)).normalize();
            reachLimb(h.chain, goal, pole, curAtkW);
            const [fy, fp, py, pp] = vo[d === 'r' ? 'br' : 'bl'];
            frame(than.huong([fy, fp], fingerGoal), than.huong([py, pp], palmGoal), palmUpQ);
            setWorld(h.hand, h.hand.getWorldQuaternion(q).slerp(palmUpQ.premultiply(rootQ).multiply(h.grip), curAtkW));
          }
        }

        clampFocusWrist(right, 0.72);
        clampFocusWrist(left, 0.72);
      }

      // Tính vị trí linh bảo lơ lửng trên lòng bàn tay trái hoặc tụ giữa song chưởng trước ngực ở Nhịp 3
      left.hand.getWorldQuaternion(q);
      left.hand
        .getWorldPosition(left.spot)
        .addScaledVector(v.copy(left.fingers).applyQuaternion(q), 0.095)
        .addScaledVector(v.copy(left.palm).applyQuaternion(q), 0.13);
      if (left.spot.y < 0.22) left.spot.y = 0.22;

      const wantChest = !s.dead && beat ? (duo ? curAtkW * 0.95 : curAtkW * 0.28) : 0;
      chestBlend += (wantChest - chestBlend) * (1 - Math.exp(-dt * 16));

      chest.getWorldPosition(spare).addScaledVector(v.set(0, 0.1, 0.38).applyQuaternion(rootQ), 1);
      if (duo && curAtkW > 0.2) {
        glow.palm(0, a, null);
        glow.palm(1, b, null);
        a.lerp(b, 0.5).addScaledVector(v.set(0, 0.05, 0.14).applyQuaternion(rootQ), 1);
        spare.lerp(a, 0.65);
      }
      if (vo) {
        // Chuỗi hạt trôi theo biên đạo: ôm trong tay, nâng qua đầu, dựng mặt trước lòng bàn tay lúc phóng
        root.localToWorld(than.quanhThan(vo.ng, spare));
        noiNgoc += (curAtkW - noiNgoc) * (1 - Math.exp(-dt * 18));
        ngocW += ((vo.nx || 0) * curAtkW - ngocW) * (1 - Math.exp(-dt * 26));
        ngocTo += (1 + (vo.nt - 1) * curAtkW - ngocTo) * (1 - Math.exp(-dt * 26));
      } else if (than) {
        noiNgoc += (0 - noiNgoc) * (1 - Math.exp(-dt * 10));
        ngocW += (0 - ngocW) * (1 - Math.exp(-dt * 12));
        ngocTo += (1 - ngocTo) * (1 - Math.exp(-dt * 10));
      }
      root.worldToLocal(jade.position.lerpVectors(left.spot, spare, than ? noiNgoc : chestBlend));
      if (jade.position.y < 0.18) jade.position.y = 0.18;

      clock += dt;
      if (charge > 0) turnAngle += dt * (4 + charge * 15);
      else turnAngle += (Math.round(turnAngle / (Math.PI * 2)) * Math.PI * 2 - turnAngle) * (1 - Math.exp(-dt * 8));
      sway.set(0, Math.sin(clock * 1.4) * 0.32, -turnAngle);
      jade.quaternion.copy(rootQ).invert().multiply(FACE);
      if (ngocW > 0.01) jade.quaternion.slerp(q2.identity(), ngocW);
      jade.quaternion.multiply(q.setFromEuler(sway));
      if (than) jade.scale.setScalar(ngocTo);
      jade.material.emissive.set(s.glow || '#d9a441').multiplyScalar(GLOW + charge * 0.48);
    },
  };
}

export default Object.keys(MODELS).map((id) => ({ id, load: load(id), make: (a) => make(id, a) }));
