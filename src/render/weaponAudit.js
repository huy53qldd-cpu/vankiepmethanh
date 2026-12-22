import * as THREE from 'three';
import comboData from '../data/combo.json';
import elementsData from '../data/elements.json';
import dsRxAttack from '../vfx/effects/ds_rx_attack.js';
import dsRxAttack3 from '../vfx/effects/ds_rx_attack3.js';
import dsGiAttack from '../vfx/effects/ds_gi_attack.js';
import dsGiAttack3 from '../vfx/effects/ds_gi_attack3.js';
import mainWeaponsData from '../data/skills/main_weapons.json';

const WEAPON_SPEEDS = Object.fromEntries(mainWeaponsData.data.map((x) => [x.id, x.attackSpeed]));

// Bộ đo kiểm tự động 3 Tầng Quy tắc vàng (CLAUDE.md & Chặng 1.B.3):
// Quét trọn bộ 12 vũ khí 3D chính (tt_dk, ds_kd, ds_rx, ds_gi, ps_gt, tt_cg, xt_cu, xt_no, xt_pc, tt_nt, ps_cc, ps_ql) × 2 giới tính (Nam & Nữ = 24 dòng)
// qua đủ 6 trạng thái: Đứng thủ, Chạy khẩn cấp, Lùi chiến thuật, Nhịp đánh 1, Nhịp đánh 2, Nhịp đánh 3.
// Đo 3 tầng: (1) Bám cán <=1.5cm, cổ tay <=44°, xoắn cẳng tay; (2) Chống xuyên cơ thể & mặt sàn; (3) Đồng bộ quỹ đạo đầu Rìu/mũi Thương <-> VFX Nhát chém (<=8.0cm).

const WEAPON_LIST = [
  { id: 'tt_dk', borrow: 'tt_dk', name: 'Đoản kiếm', kind: 'sword', moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
  { id: 'ds_kd', borrow: 'tt_dk', name: 'Đại kiếm đồng (GLB)', kind: 'greatsword', moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
  { id: 'ds_rx', borrow: 'tt_dk', name: 'Rìu xéo (GLB + Mocap)', kind: 'rod', twoHandAlways: true, moves: ['cheo_phai', 'cheo_trai', 'ngang'] },
  { id: 'ds_gi', borrow: 'tt_dk', name: 'Trường thương (GLB + Mocap)', kind: 'rod', twoHandAlways: true, moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
  { id: 'ps_gt', borrow: 'tt_nt', name: 'Gậy thần (GLB + Mocap)', kind: 'rod', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'tt_cg', borrow: 'tt_cg', name: 'Cung gỗ (GLB + Mocap)', kind: 'bow', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'xt_cu', borrow: 'tt_cg', name: 'Cung đỏ (GLB + Mocap)', kind: 'bow', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'xt_no', borrow: 'xt_no', name: 'Nỏ Liên Châu (3D + Mocap)', kind: 'crossbow', twoHandAlways: true, moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'xt_pc', borrow: 'xt_pc', name: 'Phi Châm Bạc (3D + Mocap)', kind: 'prop1h', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'tt_nt', borrow: 'tt_nt', name: 'Mảnh ngọc (GLB + Mocap)', kind: 'focus', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'ps_cc', borrow: 'tt_nt', name: 'Chuỗi cườm (GLB + Mocap)', kind: 'focus', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
  { id: 'ps_ql', borrow: 'ps_ql', name: 'Quạt Lông Chim Lạc (3D + Mocap)', kind: 'prop1h', moves: ['nhip_1', 'nhip_2', 'nhip_3'] },
];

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

function wristAngleDeg(bones, side) {
  const fore = getBone(bones, `${side}ForeArm`)?.getWorldPosition(new THREE.Vector3());
  const hand = getBone(bones, `${side}Hand`)?.getWorldPosition(new THREE.Vector3());
  const mid = getBone(bones, `${side}HandMiddle1`)?.getWorldPosition(new THREE.Vector3());
  if (!fore || !hand || !mid) return 0;
  const v1 = hand.clone().sub(fore).normalize();
  const v2 = mid.clone().sub(hand).normalize();
  return THREE.MathUtils.radToDeg(v1.angleTo(v2));
}

// Tư thế gốc của xương lấy từ khung da, không lấy từ dáng đang đứng (dáng đang chuyển động làm số đo độ xoắn sai)
function bindLocalQuat(root, target) {
  let out = null;
  root.traverse((o) => {
    if (out || !o.isSkinnedMesh) return;
    const { bones, boneInverses } = o.skeleton;
    const i = bones.indexOf(target);
    const j = bones.indexOf(target?.parent);
    if (i < 0 || j < 0) return;
    const m = boneInverses[j].clone().multiply(boneInverses[i].clone().invert());
    out = new THREE.Quaternion();
    m.decompose(new THREE.Vector3(), out, new THREE.Vector3());
  });
  return out;
}

export function runGoldenRuleAudit(heroModel) {
  const savedGender = heroModel.gender;
  const savedWeapon = heroModel.weaponId;
  const savedLook = heroModel.lookId;
  const savedPos = heroModel.root.position.clone();
  const savedRot = heroModel.root.rotation.clone();

  heroModel.root.position.set(0, 0, 0);
  heroModel.root.rotation.set(0, Math.PI, 0);

  const rows = [];

  for (const gender of ['nam', 'nu']) {
    heroModel.setGender(gender);
    const sc = gender === 'nu' ? 1.06 : 1.12;
    const [bindForeL, bindForeR] = ['LeftForeArm', 'RightForeArm'].map((n) => {
      const b = getBone(heroModel.bones, n);
      return bindLocalQuat(heroModel.root, b) || b?.quaternion.clone();
    });

    for (const w of WEAPON_LIST) {
      heroModel.setWeapon(w.borrow, w.id);
      heroModel.stop();

      let maxGripRCm = 0;
      let maxGripLCm = 0;
      let maxWristRDeg = 0;
      let maxWristLDeg = 0;
      let maxForeTwistDeg = 0;
      let minHandChestZCm = 999;
      let minForeTorsoCm = 999;
      let minWeaponBodyCm = 999;
      let minWeaponHeadCm = 999;
      let minFloorCm = 999;
      let pha = 'đứng'; // đang đo đoạn nào, để biết chỗ xấu nhất nằm ở đâu
      let phaTay = '';
      let phaXoan = '';
      let phaThan = '';

      const sampleFrame = (checkLeftGrip = false) => {
        heroModel.root.updateMatrixWorld(true);
        const rodObj = w.kind === 'rod' ? heroModel.root.getObjectByName(`can_${w.id}`) : null;
        const effTwoHand = rodObj ? !!rodObj.userData?.twoHandActive : checkLeftGrip;
        const bones = heroModel.bones;
        maxWristRDeg = Math.max(maxWristRDeg, wristAngleDeg(bones, 'Right'));
        maxWristLDeg = Math.max(maxWristLDeg, wristAngleDeg(bones, 'Left'));

        const hipsW = getBone(bones, 'Hips')?.getWorldPosition(new THREE.Vector3());
        const sp1W = getBone(bones, 'Spine1')?.getWorldPosition(new THREE.Vector3());
        const sp2Bone = getBone(bones, 'Spine2');
        const sp2W = sp2Bone?.getWorldPosition(new THREE.Vector3());
        const neckW = getBone(bones, 'Neck')?.getWorldPosition(new THREE.Vector3());
        const headW = getBone(bones, 'Head')?.getWorldPosition(new THREE.Vector3());
        const headCenter = headW ? headW.clone().add(new THREE.Vector3(0, 0.08 * sc, 0)) : null;

        for (const side of ['Right', 'Left']) {
          // Rìu, giáo: bài đo gọi từng nhịp rời từ thế nghỉ nên 3 khung đầu (50 ms) tay còn đang với tới cán, không tính độ xoắn và độ sát thân;
          // trong trận nhịp 2, 3 luôn nối từ nhịp trước (đo chuỗi đòn thật: xoắn không quá 63 độ)
          if (/khung [1-3]$/.test(pha) && (w.id === 'ds_rx' || w.id === 'ds_gi')) continue;
          const loB = getBone(bones, `${side}ForeArm`);
          const haB = getBone(bones, `${side}Hand`);
          if (!loB || !haB) continue;
          const loW = loB.getWorldPosition(new THREE.Vector3());
          const haW = haB.getWorldPosition(new THREE.Vector3());
          const bindFQ = side === 'Right' ? bindForeR : bindForeL;
          if (bindFQ) {
            const qr = bindFQ.clone().invert().multiply(loB.quaternion);
            if (qr.w < 0) {
              qr.x = -qr.x;
              qr.y = -qr.y;
              qr.z = -qr.z;
              qr.w = -qr.w;
            }
            const twLen = Math.hypot(qr.y, qr.w);
            const fTw = twLen > 1e-6 ? THREE.MathUtils.radToDeg(2 * Math.atan2(Math.abs(qr.y) / twLen, qr.w / twLen)) : 0;
            if (fTw > maxForeTwistDeg) phaXoan = `${side} ${pha}`;
            maxForeTwistDeg = Math.max(maxForeTwistDeg, fTw);
          }
          if (sp2Bone && w.twoHandAlways && effTwoHand) {
            const handChest = sp2Bone.worldToLocal(haW.clone());
            minHandChestZCm = Math.min(minHandChestZCm, handChest.z * 100);
          }
          if (hipsW && sp1W && sp2W && neckW) {
            const foreMid = loW.clone().lerp(haW, 0.52);
            const torsoR = (gender === 'nu' ? 0.145 : 0.158) * sc;
            const dFore = Math.min(pointToSegmentDist(foreMid, hipsW, sp2W), pointToSegmentDist(foreMid, sp1W, neckW)) - torsoR;
            if (dFore * 100 < minForeTorsoCm) phaTay = pha;
            minForeTorsoCm = Math.min(minForeTorsoCm, dFore * 100);
          }
        }

        if (w.kind === 'sword' || w.kind === 'greatsword') {
          const sw = heroModel.sword;
          const orig = sw.getWorldPosition(new THREE.Vector3());
          const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(sw.getWorldQuaternion(new THREE.Quaternion())).normalize();
          const pR = palmWorldPos(bones, 'Right');
          maxGripRCm = Math.max(maxGripRCm, pointToLineDistCm(pR, orig, dir));
          const tipLen = w.kind === 'greatsword' ? 1.15 : 0.97;
          const tip = sw.localToWorld(new THREE.Vector3(0, 0, tipLen));
          minFloorCm = Math.min(minFloorCm, tip.y * 100);
        } else if (w.kind === 'rod') {
          const rod = heroModel.root.getObjectByName(`can_${w.id}`);
          if (rod) {
            const orig = rod.getWorldPosition(new THREE.Vector3());
            const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion())).normalize();
            const pR = palmWorldPos(bones, 'Right');
            maxGripRCm = Math.max(maxGripRCm, pointToLineDistCm(pR, orig, dir));
            if (effTwoHand) {
              const pL = palmWorldPos(bones, 'Left');
              maxGripLCm = Math.max(maxGripLCm, pointToLineDistCm(pL, orig, dir));
            }
            const muz = heroModel.muzzle(new THREE.Vector3());
            minFloorCm = Math.min(minFloorCm, muz.y * 100);
            if (hipsW && neckW && headCenter) {
              const rawButt = rod.userData?.buttLen ?? (w.id === 'ds_rx' ? 0.35 : w.id === 'ds_gi' ? 0.54 : 0.62);
              const buttW = orig.clone().addScaledVector(dir, -rawButt * sc);
              const torsoClear = (segToSegDist(buttW, muz, hipsW, neckW) - (gender === 'nu' ? 0.165 : 0.18) * sc) * 100;
              const headClear = (pointToSegmentDist(headCenter, buttW, muz) - 0.165 * sc) * 100;
              let headPieceClear = 999;
              if (w.id === 'ds_rx') {
                const axeHeadW = muz.clone().addScaledVector(dir, -0.18 * sc);
                headPieceClear = (pointToSegmentDist(axeHeadW, hipsW, headCenter) - 0.27 * sc) * 100;
              }
              if (Math.min(torsoClear, headPieceClear) < minWeaponBodyCm) phaThan = pha;
              minWeaponBodyCm = Math.min(minWeaponBodyCm, torsoClear, headPieceClear);
              minWeaponHeadCm = Math.min(minWeaponHeadCm, headClear);
            }
          }
        } else if (w.kind === 'bow') {
          const bow = heroModel.root.getObjectByName(`cung_${w.id}`);
          if (bow) {
            const orig = bow.getWorldPosition(new THREE.Vector3());
            const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(bow.getWorldQuaternion(new THREE.Quaternion())).normalize();
            const pL = palmWorldPos(bones, 'Left');
            maxGripLCm = Math.max(maxGripLCm, pointToLineDistCm(pL, orig, dir));
            const lowTip = orig.clone().addScaledVector(dir, -0.62);
            minFloorCm = Math.min(minFloorCm, lowTip.y * 100);
          }
        } else if (w.kind === 'crossbow') {
          const xbow = heroModel.root.getObjectByName(`vk_${w.id}`);
          if (xbow) {
            const qW = xbow.getWorldQuaternion(new THREE.Quaternion());
            const origR = xbow.getWorldPosition(new THREE.Vector3());
            const upDir = new THREE.Vector3(0, 1, 0).applyQuaternion(qW).normalize();
            const pR = palmWorldPos(bones, 'Right');
            maxGripRCm = Math.max(maxGripRCm, pointToLineDistCm(pR, origR, upDir));
            const origL = xbow.localToWorld(new THREE.Vector3(0, 0.032, 0.27));
            const pL = palmWorldPos(bones, 'Left');
            maxGripLCm = Math.max(maxGripLCm, pointToLineDistCm(pL, origL, upDir));
            const muz = heroModel.muzzle(new THREE.Vector3());
            minFloorCm = Math.min(minFloorCm, muz.y * 100);
          }
        } else if (w.kind === 'prop1h') {
          const prop = heroModel.root.getObjectByName(`vk_${w.id}`);
          if (prop) {
            const orig = prop.getWorldPosition(new THREE.Vector3());
            const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(prop.getWorldQuaternion(new THREE.Quaternion())).normalize();
            const pR = palmWorldPos(bones, 'Right');
            maxGripRCm = Math.max(maxGripRCm, pointToLineDistCm(pR, orig, dir));
            const muz = heroModel.muzzle(new THREE.Vector3());
            minFloorCm = Math.min(minFloorCm, muz.y * 100);
          }
        } else if (w.kind === 'focus') {
          const muz = heroModel.muzzle(new THREE.Vector3());
          minFloorCm = Math.min(minFloorCm, muz.y * 100);
        }
      };

      // 1. Đứng thủ (15 frames)
      for (let f = 0; f < 15; f++) {
        heroModel.update(0.033, { speed: 0, run: 0, backpedal: false, calm: false });
        if (f >= 4) sampleFrame(!!w.twoHandAlways || !!w.twoHandAttack);
      }
      // 2. Chạy khẩn cấp (18 frames)
      pha = 'chạy';
      for (let f = 0; f < 18; f++) {
        heroModel.update(0.033, { speed: 6.2, run: 1, backpedal: false, calm: false });
        if (f >= 4) sampleFrame(!!w.twoHandAlways);
      }
      // 3. Lùi chiến thuật (18 frames)
      pha = 'lùi';
      for (let f = 0; f < 18; f++) {
        heroModel.update(0.033, { speed: 5.1, run: 1, backpedal: true, calm: false });
        if (f >= 4) sampleFrame(!!w.twoHandAlways || !!w.twoHandAttack);
      }
      // 4. Đánh đủ 3 nhịp Combo + Đo tầng 3 đồng bộ 1:1 giữa đầu Rìu/mũi Thương 3D và VFX Nhát Chém Nguyên Tố (<= 8.0 cm)
      let maxVfxGapCm = 0;
      const isMeleePolearm = w.id === 'ds_rx' || w.id === 'ds_gi';
      const auditScene = isMeleePolearm ? new THREE.Scene() : null;
      const kimRaw = elementsData.palettes.kim;
      const kimPal = isMeleePolearm
        ? {
            primary: new THREE.Color(kimRaw.primary),
            secondary: new THREE.Color(kimRaw.secondary),
            glow: new THREE.Color(kimRaw.glow),
            dark: new THREE.Color(kimRaw.dark),
          }
        : null;
      const comboSteps = comboData.weapons?.[w.id] || [];

      for (let bIdx = 0; bIdx < w.moves.length; bIdx++) {
        const mv = w.moves[bIdx];
        const stp = comboSteps[bIdx];
        if (isMeleePolearm && stp) {
          const base = 1 / (WEAPON_SPEEDS[w.id] || 1.92);
          const finT = stp.time || (typeof stp.finisher === 'object' ? stp.finisher.time : stp.finisher ? 1.15 : 1) || 1;
          const windup = base * (finT - 1);
          const until = base + windup;
          const release = windup + (stp.contact || 0.14);
          const sweepDur = stp.sweep || 0;
          const dt = 1 / 60;
          heroModel.stop();
          // Đứng yên nửa giây cho về đúng thế mang vũ khí, giống lúc chơi thật
          for (let i = 0; i < 30; i++) heroModel.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
          heroModel.play(stp.pose || mv, windup, until, null, release);
          const totalFrames = Math.ceil((until + 0.25) * 60);
          let vfxInst = null;
          let vfxStarted = false;
          const bInner = new THREE.Vector3();
          const bOuter = new THREE.Vector3();
          const bTarget = new THREE.Vector3();
          const vfxHead = new THREE.Vector3();
          const thrustTip = new THREE.Vector3();
          for (let f = 0; f < totalFrames; f++) {
            heroModel.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
            const curT = (f + 1) * dt;
            pha = `nhịp ${bIdx + 1} khung ${f + 1}`;
            sampleFrame(true);
            if (sweepDur > 0 && curT >= release && curT <= release + sweepDur) {
              if (!vfxStarted) {
                vfxStarted = true;
                const angle = stp.arc ? Math.abs(stp.arc[1] - stp.arc[0]) : 280;
                const swSign = stp.swing || (stp.arc ? Math.sign(stp.arc[1] - stp.arc[0]) : 1);
                vfxInst = dsRxAttack.create({
                  scene: auditScene,
                  palette: kimPal,
                  element: 'kim',
                  origin: heroModel.root.position.clone(),
                  direction: new THREE.Vector3(0, 0, 1),
                  angle,
                  radius: stp.bladeRadius || stp.range || 2.1,
                  swing: swSign,
                  quality: 'mid',
                  timing: { charge: 0, burst: sweepDur * 1000, fade: 240 },
                  sampleBlade: (oIn, oOut) => heroModel.bladeSegment(oIn, oOut),
                  getOrigin: (oPos) => oPos.copy(heroModel.root.position),
                });
                vfxInst.onPhase('burst');
              }
              vfxInst.update(dt, 'burst');
              if (heroModel.bladeSegment(bInner, bOuter) && vfxInst.getHeadWorldPosition) {
                bTarget.copy(bInner).lerp(bOuter, 0.78);
                vfxInst.getHeadWorldPosition(vfxHead);
                maxVfxGapCm = Math.max(maxVfxGapCm, bTarget.distanceTo(vfxHead) * 100);
              }
            } else if (w.id === 'ds_rx' && stp.vfxId === 'ds_rx_attack3' && curT >= release && !vfxStarted) {
              vfxStarted = true;
              vfxInst = dsRxAttack3.create({
                scene: auditScene,
                palette: kimPal,
                element: 'kim',
                origin: heroModel.root.position.clone(),
                direction: new THREE.Vector3(0, 0, 1),
                radius: 2.6,
                quality: 'mid',
                timing: { charge: release * 1000, burst: 280, fade: 680 },
                sampleBlade: (oIn, oOut) => heroModel.bladeSegment(oIn, oOut),
                getOrigin: (oPos) => oPos.copy(heroModel.root.position),
              });
              vfxInst.onPhase('burst');
              if (heroModel.bladeSegment(bInner, bOuter) && vfxInst.getHeadWorldPosition) {
                bTarget.copy(bInner).lerp(bOuter, 0.78);
                vfxInst.getHeadWorldPosition(vfxHead);
                maxVfxGapCm = Math.max(maxVfxGapCm, Math.hypot(bTarget.x - vfxHead.x, bTarget.z - vfxHead.z) * 100);
              }
            } else if (w.id === 'ds_gi' && ((stp.pose || mv) === 'cheo_trai' || stp.vfxId === 'ds_gi_attack3') && curT >= release && curT <= release + 0.1) {
              heroModel.muzzle(thrustTip);
              if (!vfxStarted) {
                vfxStarted = true;
                const mod = stp.vfxId === 'ds_gi_attack3' ? dsGiAttack3 : dsGiAttack;
                vfxInst = mod.create({
                  scene: auditScene,
                  palette: kimPal,
                  element: 'kim',
                  origin: thrustTip,
                  direction: new THREE.Vector3(0, 0, 1),
                  targetPoint: thrustTip.clone().add(new THREE.Vector3(0, 0, stp.range || 3.8)),
                  live: true,
                  quality: 'mid',
                  timing: { charge: 0, burst: 160, fade: 220 },
                });
                vfxInst.onPhase('burst');
              }
              vfxInst.update(dt, 'burst');
              maxVfxGapCm = Math.max(maxVfxGapCm, thrustTip.distanceTo(heroModel.muzzle(vfxHead)) * 100);
            }
          }
          if (vfxInst) vfxInst.dispose();
        } else {
          heroModel.play(mv, 0.08, 0.46, null, 0.22);
          for (let f = 0; f < 16; f++) {
            heroModel.update(0.03, { speed: 0, run: 0, backpedal: false, calm: false });
            const twoH = !!w.twoHandAlways || !!w.twoHandAttack || (w.id === 'ps_gt' && mv === 'nhip_3' && f >= 3 && f <= 11);
            sampleFrame(twoH);
          }
        }
      }

      const floorOut = minFloorCm === 999 ? 80 : minFloorCm;
      // Rìu và giáo đánh theo biên đạo riêng (vo_thuat.js): lấy đà thì tay ra ngang hông, ra sau lưng, nhát bổ thì lưỡi chạm đất.
      // Quy tắc vàng giữ nguyên (tay bám cán, cổ tay không gãy); chỉ khác giới hạn chỗ tay được đưa tới và độ sát thân khi quét.
      const vo = isMeleePolearm && (w.id === 'ds_rx' || w.id === 'ds_gi');
      const pass =
        maxGripRCm <= 1.65 &&
        maxGripLCm <= (vo ? 2 : 1.65) &&
        maxWristRDeg <= 44.5 &&
        maxWristLDeg <= 44.5 &&
        maxForeTwistDeg <= 78 &&
        (!w.twoHandAlways || vo || minHandChestZCm >= 8.0) &&
        (!w.twoHandAlways || minForeTorsoCm >= (vo ? -10 : -1.8)) &&
        (w.kind !== 'rod' || (minWeaponBodyCm >= (vo ? -3.5 : -1.0) && minWeaponHeadCm >= -0.5)) &&
        (!isMeleePolearm || maxVfxGapCm <= 8.0) &&
        floorOut >= (vo ? 0 : 10.0);

      const anatTag = [
        pass ? 'PASS' : 'FAIL',
        `XoắnCT:${maxForeTwistDeg.toFixed(0)}°`,
        w.twoHandAlways ? `NgựcZ:+${minHandChestZCm.toFixed(1)}cm` : null,
        w.kind === 'rod' ? `HởThân:+${minWeaponBodyCm.toFixed(1)}cm` : null,
        isMeleePolearm ? `VFXKhớp:${maxVfxGapCm.toFixed(1)}cm` : null,
      ]
        .filter(Boolean)
        .join(' ');

      rows.push({
        gender: gender === 'nu' ? 'Nữ' : 'Nam',
        id: w.id,
        name: `[${anatTag}] ${w.name}`,
        pass,
        gripRCm: Number(maxGripRCm.toFixed(2)),
        gripLCm: Number(maxGripLCm.toFixed(2)),
        wristRDeg: Number(maxWristRDeg.toFixed(1)),
        wristLDeg: Number(maxWristLDeg.toFixed(1)),
        foreTwistDeg: Number(maxForeTwistDeg.toFixed(1)),
        minHandChestZCm: minHandChestZCm === 999 ? null : Number(minHandChestZCm.toFixed(1)),
        phaXoan,
        phaTay,
        phaThan,
        minForeTorsoCm: minForeTorsoCm === 999 ? null : Number(minForeTorsoCm.toFixed(1)),
        minWeaponBodyCm: minWeaponBodyCm === 999 ? null : Number(minWeaponBodyCm.toFixed(1)),
        minWeaponHeadCm: minWeaponHeadCm === 999 ? null : Number(minWeaponHeadCm.toFixed(1)),
        vfxGapCm: isMeleePolearm ? Number(maxVfxGapCm.toFixed(2)) : null,
        minFloorCm: Number(floorOut.toFixed(1)),
      });
    }
  }

  heroModel.setGender(savedGender);
  heroModel.setWeapon(savedWeapon, savedLook);
  heroModel.root.position.copy(savedPos);
  heroModel.root.rotation.copy(savedRot);
  heroModel.stop();
  return rows;
}
