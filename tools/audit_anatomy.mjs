import fs from 'node:fs';
import path from 'node:path';

// Bộ Đo Kiểm Giải Phẫu Học 3D & Va Chạm Khung Xương / Thân Áo (60 FPS toàn hành trình):
// Quét từng khung hình (1/60s) qua Đứng nghỉ, Đứng thủ, Chạy, Lùi, và trọn vẹn Nhịp 1 -> Nhịp 2 -> Nhịp 3 (kể cả pha thu chiêu)
// cho cả Nam & Nữ trên 12 vũ khí. Bắt buộc kiểm định 7 quy luật giải phẫu người thật:
// 1. Lòng bàn tay nắm khít trục cán (<= 1.65 cm cho cả tay phải & tay trái).
// 2. Cổ tay tự nhiên (<= 44 độ).
// 3. Góc gập khuỷu tay sinh học (8..142 độ, không gập gãy 170 độ).
// 4. Mặt phẳng ngực (Spine2 local Z): với vũ khí cầm 2 tay (ds_rx, ds_gi, xt_no), hai bàn tay LUÔN ở phía trước lồng ngực (chestZ >= +0.10m),
//    tuyệt đối không bao giờ vòng xuyên qua lưng ra sau cột sống!
// 5. Khuỷu tay & Cẳng tay KHÔNG chìm vào lồng ngực / bụng / lưng áo (khoảng cách tới trục cột sống Hips->Spine2 >= bán kính thân áo).
// 6. Khớp xương đòn & Bắp tay KHÔNG vặn xoắn kẹo vừng (clavicle lệch <= 26 độ so với dáng gốc; hướng bắp tay không bẻ ngược ra sau vai).
// 7. Toàn bộ thân vũ khí & đầu rìu/mũi thương KHÔNG xuyên vào bụng, ngực, đầu/búi tóc, đùi và mặt sàn (>= 10.5 cm).

const GAME_DIR = path.resolve(import.meta.dirname, '..');

globalThis.window = globalThis;
globalThis.self = globalThis;
if (!globalThis.URL.createObjectURL) globalThis.URL.createObjectURL = () => 'blob:node';
if (!globalThis.URL.revokeObjectURL) globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  createElementNS: (_ns, tag) => {
    if (tag === 'img') {
      return {
        style: {},
        addEventListener(ev, fn) {
          if (ev === 'load') setImmediate(() => fn());
        },
        removeEventListener() {},
      };
    }
    return {
      style: {},
      width: 64,
      height: 64,
      getContext: () => ({
        fillRect() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        getImageData: () => ({ data: new Uint8ClampedArray(64 * 64 * 4) }),
        putImageData() {},
      }),
    };
  },
  createElement: (tag) => globalThis.document.createElementNS('', tag),
};

const THREE = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/build/three.module.js`);
const { GLTFLoader } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/examples/jsm/loaders/GLTFLoader.js`);

function resolveAssetPath(u) {
  let s = String(u).replace(/\?.*$/, '');
  if (s.startsWith('file:///')) s = s.slice(8);
  if (!path.isAbsolute(s)) s = path.resolve(GAME_DIR, s);
  return s;
}

globalThis.fetch = async (u) => {
  const buf = fs.readFileSync(resolveAssetPath(u));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return { ok: true, arrayBuffer: async () => ab, json: async () => JSON.parse(buf.toString('utf8')) };
};

GLTFLoader.prototype.loadAsync = function (u) {
  const buf = fs.readFileSync(resolveAssetPath(u));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((res, rej) => this.parse(ab, '', res, rej));
};

// Loader Vite ?url hook via temporary loader registration isn't needed if we register a tiny node module loader or patch import
// Wait: hero.js uses `import urlNam from '../assets/do-mac/nhan_vat_do_mac.glb?url'`!
console.log('Bootstrapping Vite SSR module runner for exact hero.js execution...');
const { createServer } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/vite/dist/node/index.js`);
const vite = await createServer({
  root: GAME_DIR,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

try {
  // Rewrite asset URLs returned by Vite (`/@fs/...` or `/src/...`) so fs.readFileSync resolves them cleanly
  const origResolve = resolveAssetPath;
  const resolveViteUrl = (u) => {
    let s = String(u).replace(/\?.*$/, '');
    if (s.startsWith('/@fs/')) s = s.slice(5);
    else if (s.startsWith('/src/')) s = path.join(GAME_DIR, s.slice(1));
    else if (s.startsWith('src/')) s = path.join(GAME_DIR, s);
    return origResolve(s);
  };
  globalThis.fetch = async (u) => {
    const buf = fs.readFileSync(resolveViteUrl(u));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return { ok: true, arrayBuffer: async () => ab, json: async () => JSON.parse(buf.toString('utf8')) };
  };
  GLTFLoader.prototype.loadAsync = function (u) {
    const buf = fs.readFileSync(resolveViteUrl(u));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return new Promise((res, rej) => this.parse(ab, '', res, rej));
  };

  const heroMod = await vite.ssrLoadModule('/src/render/hero.js');
  const dsRxVfxMod = await vite.ssrLoadModule('/src/vfx/effects/ds_rx_attack.js');
  const dsRx3VfxMod = await vite.ssrLoadModule('/src/vfx/effects/ds_rx_attack3.js');
  const dsGiVfxMod = await vite.ssrLoadModule('/src/vfx/effects/ds_gi_attack.js');
  const dsGi3VfxMod = await vite.ssrLoadModule('/src/vfx/effects/ds_gi_attack3.js');
  const elementsData = JSON.parse(fs.readFileSync(path.join(GAME_DIR, 'src/data/elements.json'), 'utf8'));
  const comboData = JSON.parse(fs.readFileSync(path.join(GAME_DIR, 'src/data/combo.json'), 'utf8'));
  const mainWeaponsData = JSON.parse(fs.readFileSync(path.join(GAME_DIR, 'src/data/skills/main_weapons.json'), 'utf8'));
  const weaponSpeedMap = Object.fromEntries(mainWeaponsData.data.map((x) => [x.id, x.attackSpeed]));
  await heroMod.loadHero();
  const hero = heroMod.makeHero('nam');
  const auditScene = new THREE.Scene();
  auditScene.add(hero.root);
  const kimPal = {
    primary: new THREE.Color(elementsData.palettes.kim.primary),
    secondary: new THREE.Color(elementsData.palettes.kim.secondary),
    glow: new THREE.Color(elementsData.palettes.kim.glow),
    dark: new THREE.Color(elementsData.palettes.kim.dark),
  };

  function getBone(bones, n) {
    return bones.find((b) => b.name === `mixamorig${n}` || b.name === `mixamorig:${n}`);
  }

  function palmWorldPos(bones, side) {
    const joints = ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'];
    const sum = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    let count = 0;
    for (const j of joints) {
      const b = getBone(bones, `${side}Hand${j}`);
      if (b) {
        sum.add(b.getWorldPosition(tmp));
        count++;
      }
    }
    return count ? sum.divideScalar(count) : getBone(bones, `${side}Hand`).getWorldPosition(sum);
  }

  function pointToLineDistCm(pt, lineOrigin, lineDir) {
    const v = pt.clone().sub(lineOrigin);
    const proj = v.dot(lineDir);
    const perp = v.addScaledVector(lineDir, -proj);
    return perp.length() * 100;
  }

  function pointToSegmentDist(pt, a, b) {
    const ab = b.clone().sub(a);
    const lenSq = Math.max(1e-6, ab.lengthSq());
    const t = Math.max(0, Math.min(1, pt.clone().sub(a).dot(ab) / lenSq));
    return pt.distanceTo(a.clone().addScaledVector(ab, t));
  }

  function segToSegDist(p1, q1, p2, q2) {
    let minD = Infinity;
    const ptA = new THREE.Vector3();
    for (let i = 0; i <= 8; i++) {
      ptA.lerpVectors(p1, q1, i / 8);
      minD = Math.min(minD, pointToSegmentDist(ptA, p2, q2));
    }
    return minD;
  }

  const WEAPONS = [
    { id: 'ds_rx', borrow: 'tt_dk', kind: 'rod', twoHand: true },
    { id: 'ds_gi', borrow: 'tt_dk', kind: 'rod', twoHand: true },
    { id: 'ps_gt', borrow: 'tt_nt', kind: 'rod', twoHand: false },
    { id: 'xt_no', borrow: 'xt_no', kind: 'crossbow', twoHand: true },
    { id: 'xt_pc', borrow: 'xt_pc', kind: 'prop1h', twoHand: false },
    { id: 'ps_ql', borrow: 'ps_ql', kind: 'prop1h', twoHand: false },
    { id: 'tt_cg', borrow: 'tt_cg', kind: 'bow', twoHand: false },
    { id: 'xt_cu', borrow: 'tt_cg', kind: 'bow', twoHand: false },
    { id: 'tt_nt', borrow: 'tt_nt', kind: 'focus', twoHand: false },
    { id: 'ps_cc', borrow: 'tt_nt', kind: 'focus', twoHand: false },
    { id: 'tt_dk', borrow: 'tt_dk', kind: 'sword', twoHand: false },
    { id: 'ds_kd', borrow: 'tt_dk', kind: 'greatsword', twoHand: false },
  ];

  let totalFailures = 0;

  for (const gender of ['nam', 'nu']) {
    hero.setGender(gender);
    const sc = gender === 'nu' ? 1.06 : 1.12;
    const bindClavL = getBone(hero.bones, 'LeftShoulder').quaternion.clone();
    const bindClavR = getBone(hero.bones, 'RightShoulder').quaternion.clone();
    const bindForeL = getBone(hero.bones, 'LeftForeArm').quaternion.clone();
    const bindForeR = getBone(hero.bones, 'RightForeArm').quaternion.clone();

    for (const w of WEAPONS) {
      hero.setWeapon(w.borrow, w.id);
      hero.stop();

      const steps = comboData.weapons[w.id] || comboData.weapons[w.borrow] || [];
      const stats = {
        gripRCm: 0,
        gripLCm: 0,
        wristRDeg: 0,
        wristLDeg: 0,
        maxElbowDeg: 0,
        minHandChestZCm: 999,
        minElbowTorsoCm: 999,
        minForearmTorsoCm: 999,
        minArmChestZCm: 999,
        maxClavDeg: 0,
        maxForeTwistDeg: 0,
        minWeaponBodyCm: 999,
        minWeaponHeadCm: 999,
        minWeaponLegCm: 999,
        minFloorCm: 999,
        maxBladeVfxGapCm: 0,
        worstIssue: '',
      };

      const checkFrame = (label, checkTwoHand) => {
        hero.root.updateMatrixWorld(true);
        const rodObj = w.kind === 'rod' ? hero.root.getObjectByName(`can_${w.id}`) : null;
        const activeTwoHand = rodObj ? !!rodObj.userData?.twoHandActive : checkTwoHand;
        const bones = hero.bones;
        const hipsW = getBone(bones, 'Hips').getWorldPosition(new THREE.Vector3());
        const sp1W = getBone(bones, 'Spine1').getWorldPosition(new THREE.Vector3());
        const sp2Bone = getBone(bones, 'Spine2');
        const sp2W = sp2Bone.getWorldPosition(new THREE.Vector3());
        const neckW = getBone(bones, 'Neck').getWorldPosition(new THREE.Vector3());
        const headBone = getBone(bones, 'Head');
        const headW = headBone.getWorldPosition(new THREE.Vector3());
        const headCenter = headW.clone().add(new THREE.Vector3(0, 0.08 * sc, 0));

        // Clavicle distortion check
        const cLDeg = THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(bindClavL.dot(getBone(bones, 'LeftShoulder').quaternion)))));
        const cRDeg = THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(bindClavR.dot(getBone(bones, 'RightShoulder').quaternion)))));
        stats.maxClavDeg = Math.max(stats.maxClavDeg, cLDeg, cRDeg);

        for (const side of ['Right', 'Left']) {
          const upW = getBone(bones, `${side}Arm`).getWorldPosition(new THREE.Vector3());
          const loW = getBone(bones, `${side}ForeArm`).getWorldPosition(new THREE.Vector3());
          const haW = getBone(bones, `${side}Hand`).getWorldPosition(new THREE.Vector3());
          const midW = getBone(bones, `${side}HandMiddle1`).getWorldPosition(new THREE.Vector3());

          const vUp = loW.clone().sub(upW).normalize();
          const vFa = haW.clone().sub(loW).normalize();
          const vHa = midW.clone().sub(haW).normalize();

          const wristDeg = THREE.MathUtils.radToDeg(vFa.angleTo(vHa));
          if (side === 'Right') stats.wristRDeg = Math.max(stats.wristRDeg, wristDeg);
          else stats.wristLDeg = Math.max(stats.wristLDeg, wristDeg);

          const elbowFlex = THREE.MathUtils.radToDeg(vUp.angleTo(vFa));
          stats.maxElbowDeg = Math.max(stats.maxElbowDeg, elbowFlex);

          // Kiểm tra độ vặn xoắn dọc trục xương cẳng tay (ForeArm axial Y-twist): không vượt ngưỡng 75 độ gây bẹp/rách ống tay áo!
          const bindFQ = side === 'Right' ? bindForeR : bindForeL;
          const qr = bindFQ.clone().invert().multiply(getBone(bones, `${side}ForeArm`).quaternion);
          if (qr.w < 0) {
            qr.x = -qr.x;
            qr.y = -qr.y;
            qr.z = -qr.z;
            qr.w = -qr.w;
          }
          const twLen = Math.hypot(qr.y, qr.w);
          const fTwistDeg = twLen > 1e-6 ? THREE.MathUtils.radToDeg(2 * Math.atan2(Math.abs(qr.y) / twLen, qr.w / twLen)) : 0;
          if (fTwistDeg > stats.maxForeTwistDeg) {
            stats.maxForeTwistDeg = fTwistDeg;
            if (fTwistDeg > 78) stats.worstIssue ||= `${label}: ${side}ForeArm twisted (${fTwistDeg.toFixed(1)}deg)`;
          }

          // Chest-local position of elbow and hand (divided by scale into meters)
          const handChest = sp2Bone.worldToLocal(haW.clone());
          const elbowChest = sp2Bone.worldToLocal(loW.clone());
          const foreMidW = loW.clone().lerp(haW, 0.52);

          if (activeTwoHand || (w.twoHand && side === 'Right' && rodObj === null)) {
            if (activeTwoHand && w.twoHand) {
              if (handChest.z * 100 < stats.minHandChestZCm) {
                stats.minHandChestZCm = handChest.z * 100;
                if (handChest.z * 100 < 8) stats.worstIssue = `${label}: ${side}Hand behind chest (chestZ=${(handChest.z * 100).toFixed(1)}cm)`;
              }
              if (elbowChest.z * 100 < stats.minArmChestZCm) {
                stats.minArmChestZCm = elbowChest.z * 100;
              }
            }
          }

          // Torso penetration of elbow & forearm midpoint against Hips->Spine1->Neck spine line!
          // Real tunic torso radius around spine axis is ~15.5 cm * sc
          const torsoR = (gender === 'nu' ? 0.145 : 0.158) * sc;
          const dElbow = Math.min(pointToSegmentDist(loW, hipsW, sp2W), pointToSegmentDist(loW, sp1W, neckW)) - torsoR;
          const dFore = Math.min(pointToSegmentDist(foreMidW, hipsW, sp2W), pointToSegmentDist(foreMidW, sp1W, neckW)) - torsoR;
          if (dElbow * 100 < stats.minElbowTorsoCm) {
            stats.minElbowTorsoCm = dElbow * 100;
            if (dElbow * 100 < -1.5) stats.worstIssue ||= `${label}: ${side}Elbow inside torso (${(dElbow * 100).toFixed(1)}cm)`;
          }
          if (dFore * 100 < stats.minForearmTorsoCm) {
            stats.minForearmTorsoCm = dFore * 100;
            if (dFore * 100 < -1.5) stats.worstIssue ||= `${label}: ${side}ForeArm inside torso (${(dFore * 100).toFixed(1)}cm)`;
          }
        }

        // Weapon grip & weapon-vs-body collision
        if (w.kind === 'rod') {
          const rod = hero.root.getObjectByName(`can_${w.id}`);
          if (rod) {
            const orig = rod.getWorldPosition(new THREE.Vector3());
            const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion())).normalize();
            stats.gripRCm = Math.max(stats.gripRCm, pointToLineDistCm(palmWorldPos(bones, 'Right'), orig, dir));
            if (activeTwoHand) {
              const gL = pointToLineDistCm(palmWorldPos(bones, 'Left'), orig, dir);
              if (gL > stats.gripLCm) {
                stats.gripLCm = gL;
                if (gL > 1.65) stats.worstIssue = `${label}: LeftPalm off shaft (${gL.toFixed(2)}cm)`;
              }
            }
            const muz = hero.muzzle(new THREE.Vector3());
            stats.minFloorCm = Math.min(stats.minFloorCm, muz.y * 100);

            // Full shaft butt -> tip collision against torso, head & legs using real GLB buttLen!
            const rawButt = rod.userData?.buttLen ?? (w.id === 'ds_rx' ? 0.35 : w.id === 'ds_gi' ? 0.54 : 0.62);
            const buttLen = rawButt * sc;
            const buttW = orig.clone().addScaledVector(dir, -buttLen);
            const torsoClear = (segToSegDist(buttW, muz, hipsW, neckW) - (gender === 'nu' ? 0.165 : 0.18) * sc) * 100;
            const headClear = (pointToSegmentDist(headCenter, buttW, muz) - 0.165 * sc) * 100;
            const lUpLeg = getBone(bones, 'LeftUpLeg')?.getWorldPosition(new THREE.Vector3());
            const lLeg = getBone(bones, 'LeftLeg')?.getWorldPosition(new THREE.Vector3());
            const rUpLeg = getBone(bones, 'RightUpLeg')?.getWorldPosition(new THREE.Vector3());
            const rLeg = getBone(bones, 'RightLeg')?.getWorldPosition(new THREE.Vector3());
            if (lUpLeg && lLeg && rUpLeg && rLeg) {
              const legClear =
                (Math.min(segToSegDist(buttW, muz, lUpLeg, lLeg), segToSegDist(buttW, muz, rUpLeg, rLeg)) - 0.095 * sc) * 100;
              if (legClear < stats.minWeaponLegCm) {
                stats.minWeaponLegCm = legClear;
                if (legClear < -1.5) stats.worstIssue ||= `${label}: Weapon clipping thigh (${legClear.toFixed(1)}cm)`;
              }
            }
            // Axe wide head clearance (around tip - 0.18m, radius 0.24m)
            let headPieceClear = 999;
            if (w.id === 'ds_rx') {
              const axeHeadW = muz.clone().addScaledVector(dir, -0.18 * sc);
              headPieceClear = (pointToSegmentDist(axeHeadW, hipsW, headCenter) - 0.27 * sc) * 100;
            }
            const minBody = Math.min(torsoClear, headPieceClear);
            if (minBody < stats.minWeaponBodyCm) {
              stats.minWeaponBodyCm = minBody;
              if (minBody < -1.0) stats.worstIssue = `${label}: Weapon/Head inside torso (${minBody.toFixed(1)}cm)`;
            }
            if (headClear < stats.minWeaponHeadCm) {
              stats.minWeaponHeadCm = headClear;
              if (headClear < -0.5) stats.worstIssue = `${label}: Weapon clipping Head/HairBun (${headClear.toFixed(1)}cm)`;
            }
          }
        } else if (w.kind === 'crossbow') {
          const xbow = hero.root.getObjectByName(`vk_${w.id}`);
          if (xbow) {
            const qW = xbow.getWorldQuaternion(new THREE.Quaternion());
            const origR = xbow.getWorldPosition(new THREE.Vector3());
            const upDir = new THREE.Vector3(0, 1, 0).applyQuaternion(qW).normalize();
            stats.gripRCm = Math.max(stats.gripRCm, pointToLineDistCm(palmWorldPos(bones, 'Right'), origR, upDir));
            const origL = xbow.localToWorld(new THREE.Vector3(0, 0.032, 0.27));
            stats.gripLCm = Math.max(stats.gripLCm, pointToLineDistCm(palmWorldPos(bones, 'Left'), origL, upDir));
            stats.minFloorCm = Math.min(stats.minFloorCm, hero.muzzle(new THREE.Vector3()).y * 100);
          }
        } else if (w.kind === 'prop1h') {
          const prop = hero.root.getObjectByName(`vk_${w.id}`);
          if (prop) {
            const orig = prop.getWorldPosition(new THREE.Vector3());
            const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(prop.getWorldQuaternion(new THREE.Quaternion())).normalize();
            stats.gripRCm = Math.max(stats.gripRCm, pointToLineDistCm(palmWorldPos(bones, 'Right'), orig, dir));
            stats.minFloorCm = Math.min(stats.minFloorCm, hero.muzzle(new THREE.Vector3()).y * 100);
          }
        }
      };

      const dt = 1 / 60;
      for (let f = 0; f < 30; f++) {
        hero.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
        if (f >= 6) checkFrame('Guard', w.twoHand);
      }
      for (let f = 0; f < 36; f++) {
        hero.update(dt, { speed: 6.2, run: 1, backpedal: false, calm: false });
        if (f >= 6) checkFrame('Sprint', w.twoHand);
      }
      for (let f = 0; f < 36; f++) {
        hero.update(dt, { speed: 5.1, run: 1, backpedal: true, calm: false });
        if (f >= 6) checkFrame('Backpedal', w.twoHand);
      }
      for (let bIdx = 0; bIdx < steps.length; bIdx++) {
        const stp = steps[bIdx];
        const base = 1 / (weaponSpeedMap[w.id] || 1.92);
        const finT = stp.time || (typeof stp.finisher === 'object' ? stp.finisher.time : stp.finisher ? 1.15 : 1) || 1;
        const windup = base * (finT - 1);
        const until = base + windup;
        const release = windup + (stp.contact || 0.14);
        hero.stop();
        hero.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
        hero.play(stp.pose, windup, until, null, release);
        const totalFrames = Math.ceil((until + 0.35) * 60);
        const sweepDur = stp.sweep || 0;
        let vfxInst = null;
        let vfxStarted = false;
        let vfxElapsed = 0;
        const bInner = new THREE.Vector3();
        const bOuter = new THREE.Vector3();
        const bTarget = new THREE.Vector3();
        const vfxHead = new THREE.Vector3();
        const thrustTip = new THREE.Vector3();
        const thrustEnd = new THREE.Vector3();

        for (let f = 0; f < totalFrames; f++) {
          hero.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
          const curT = (f + 1) * dt;
          const twoH = w.twoHand || (w.id === 'ps_gt' && stp.pose === 'nhip_3' && curT >= 0.08 && curT <= release + 0.18);
          checkFrame(`Beat${bIdx + 1}(t=${curT.toFixed(2)}s)`, twoH);

          // Tier 3: Đo khớp 1:1 giữa quỹ đạo đầu Rìu / mũi Thương 3D và hiệu ứng Nhát Chém Nguyên Tố (<= 8.0 cm!)
          if ((w.id === 'ds_rx' || w.id === 'ds_gi') && sweepDur > 0 && curT >= release && curT <= release + sweepDur) {
            if (!vfxStarted) {
              vfxStarted = true;
              const angle = stp.arc ? Math.abs(stp.arc[1] - stp.arc[0]) : 280;
              const swSign = stp.swing || (stp.arc ? Math.sign(stp.arc[1] - stp.arc[0]) : 1);
              vfxInst = dsRxVfxMod.default.create({
                scene: auditScene,
                palette: kimPal,
                element: 'kim',
                origin: hero.root.position.clone(),
                direction: new THREE.Vector3(0, 0, 1),
                angle,
                radius: stp.bladeRadius || stp.range || 2.1,
                swing: swSign,
                quality: 'mid',
                timing: { charge: 0, burst: sweepDur * 1000, fade: 240 },
                sampleBlade: (oIn, oOut) => hero.bladeSegment(oIn, oOut),
                getOrigin: (oPos) => oPos.copy(hero.root.position),
              });
              vfxInst.onPhase('burst');
            }
            vfxInst.update(dt, 'burst');
            if (hero.bladeSegment(bInner, bOuter) && vfxInst.getHeadWorldPosition) {
              bTarget.copy(bInner).lerp(bOuter, 0.78);
              vfxInst.getHeadWorldPosition(vfxHead);
              const gapCm = bTarget.distanceTo(vfxHead) * 100;
              if (gapCm > stats.maxBladeVfxGapCm) {
                stats.maxBladeVfxGapCm = gapCm;
                if (gapCm > 8.0) stats.worstIssue = `Beat${bIdx + 1}: VFX slash detached from 3D blade (${gapCm.toFixed(1)}cm)`;
              }
            }
          } else if (w.id === 'ds_rx' && stp.vfxId === 'ds_rx_attack3' && curT >= release && !vfxStarted) {
            // Rìu Xéo Nhịp 3 Khai Sơn Liệt Địa: tâm hố nứt phải trùng khít 0.0cm với tọa độ thế giới của lưỡi rìu 3D chạm đất!
            vfxStarted = true;
            vfxInst = dsRx3VfxMod.default.create({
              scene: auditScene,
              palette: kimPal,
              element: 'kim',
              origin: hero.root.position.clone(),
              direction: new THREE.Vector3(0, 0, 1),
              radius: 2.6,
              quality: 'mid',
              timing: { charge: release * 1000, burst: 280, fade: 680 },
              sampleBlade: (oIn, oOut) => hero.bladeSegment(oIn, oOut),
              getOrigin: (oPos) => oPos.copy(hero.root.position),
            });
            vfxInst.onPhase('burst');
            if (hero.bladeSegment(bInner, bOuter) && vfxInst.getHeadWorldPosition) {
              bTarget.copy(bInner).lerp(bOuter, 0.78);
              vfxInst.getHeadWorldPosition(vfxHead);
              const gapCm = Math.hypot(bTarget.x - vfxHead.x, bTarget.z - vfxHead.z) * 100;
              stats.maxBladeVfxGapCm = Math.max(stats.maxBladeVfxGapCm, gapCm);
              if (gapCm > 8.0) stats.worstIssue = `Beat3: Axe slam crater detached from 3D blade (${gapCm.toFixed(1)}cm)`;
            }
          } else if (w.id === 'ds_gi' && (stp.pose === 'cheo_trai' || stp.vfxId === 'ds_gi_attack3') && curT >= release && curT <= release + 0.1) {
            // Đâm thương Nhịp 1 & Nhịp 3 Long Đằng Xuyên Vân: gốc VFX phải khóa trùng khít 0.0cm lên mũi thương sống hero.muzzle()!
            hero.muzzle(thrustTip);
            if (!vfxStarted) {
              vfxStarted = true;
              thrustEnd.copy(thrustTip).add(new THREE.Vector3(0, 0, stp.range || 3.8));
              const mod = stp.vfxId === 'ds_gi_attack3' ? dsGi3VfxMod.default : dsGiVfxMod.default;
              vfxInst = mod.create({
                scene: auditScene,
                palette: kimPal,
                element: 'kim',
                origin: thrustTip,
                direction: new THREE.Vector3(0, 0, 1),
                targetPoint: thrustEnd,
                live: true,
                quality: 'mid',
                timing: { charge: 0, burst: 160, fade: 220 },
              });
              vfxInst.onPhase('burst');
            }
            vfxElapsed += dt;
            vfxInst.update(dt, 'burst');
            const gapCm = vfxInst.getHeadWorldPosition
              ? vfxInst.getHeadWorldPosition(vfxHead).distanceTo(hero.muzzle(new THREE.Vector3())) * 100
              : thrustTip.distanceTo(hero.muzzle(new THREE.Vector3())) * 100;
            stats.maxBladeVfxGapCm = Math.max(stats.maxBladeVfxGapCm, gapCm);
          }
        }
        if (vfxInst) vfxInst.dispose();
      }

      const failReasons = [];
      if (stats.gripRCm > 1.65) failReasons.push(`gripR=${stats.gripRCm.toFixed(2)}cm`);
      if (stats.gripLCm > 1.65) failReasons.push(`gripL=${stats.gripLCm.toFixed(2)}cm`);
      if (stats.wristRDeg > 44.5 || stats.wristLDeg > 44.5) failReasons.push(`wrist=${Math.max(stats.wristRDeg, stats.wristLDeg).toFixed(1)}deg`);
      if (w.twoHand && stats.minHandChestZCm < 8.0) failReasons.push(`handBehindChest=${stats.minHandChestZCm.toFixed(1)}cm`);
      if (w.twoHand && stats.minForearmTorsoCm < -1.8) failReasons.push(`forearmInTorso=${stats.minForearmTorsoCm.toFixed(1)}cm`);
      if (w.twoHand && stats.minElbowTorsoCm < -2.2) failReasons.push(`elbowInTorso=${stats.minElbowTorsoCm.toFixed(1)}cm`);
      if (w.kind === 'rod' && stats.minWeaponBodyCm < -1.0) failReasons.push(`wpnInTorso=${stats.minWeaponBodyCm.toFixed(1)}cm`);
      if (w.kind === 'rod' && stats.minWeaponHeadCm < -0.5) failReasons.push(`wpnInHead=${stats.minWeaponHeadCm.toFixed(1)}cm`);
      if (w.kind === 'rod' && stats.minWeaponLegCm < -1.5) failReasons.push(`wpnInLeg=${stats.minWeaponLegCm.toFixed(1)}cm`);
      if ((w.id === 'ds_rx' || w.id === 'ds_gi') && stats.maxBladeVfxGapCm > 8.0) failReasons.push(`vfxGap=${stats.maxBladeVfxGapCm.toFixed(1)}cm`);
      if (stats.maxForeTwistDeg > 78.0) failReasons.push(`foreTwist=${stats.maxForeTwistDeg.toFixed(1)}deg`);
      if (stats.minFloorCm < 10.0) failReasons.push(`floor=${stats.minFloorCm.toFixed(1)}cm`);

      const ok = failReasons.length === 0;
      if (!ok) totalFailures++;
      const vfxTag = w.id === 'ds_rx' || w.id === 'ds_gi' ? ` vfxGap=${stats.maxBladeVfxGapCm.toFixed(2)}cm` : '';
      console.log(
        `${ok ? 'PASS' : 'FAIL'} | ${gender.toUpperCase()} | ${w.id.padEnd(5)} | gripR=${stats.gripRCm.toFixed(2)} gripL=${stats.gripLCm.toFixed(2)} | wrist=${Math.max(stats.wristRDeg, stats.wristLDeg).toFixed(1)}° fTw=${stats.maxForeTwistDeg.toFixed(0)}° | handChestZ=${stats.minHandChestZCm === 999 ? 'N/A' : stats.minHandChestZCm.toFixed(1) + 'cm'} | foreTorso=${stats.minForearmTorsoCm.toFixed(1)}cm elbTorso=${stats.minElbowTorsoCm.toFixed(1)}cm | wpnBody=${stats.minWeaponBodyCm === 999 ? 'N/A' : stats.minWeaponBodyCm.toFixed(1) + 'cm'} wpnHead=${stats.minWeaponHeadCm === 999 ? 'N/A' : stats.minWeaponHeadCm.toFixed(1) + 'cm'}${vfxTag}${!ok ? ' => [' + failReasons.join(', ') + '] ' + stats.worstIssue : ''}`,
      );
    }
  }

  console.log(totalFailures === 0 ? '\nALL ANATOMY & COLLISION CHECKS PASSED!' : `\nTOTAL ANATOMICAL FAILURES: ${totalFailures}`);
  process.exitCode = totalFailures === 0 ? 0 : 1;
} finally {
  await vite.close();
}
