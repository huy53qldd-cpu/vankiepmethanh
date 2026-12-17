import * as THREE from 'three';

// Bộ đo kiểm tự động Quy tắc vàng (CLAUDE.md & Mục D.1):
// Quét trọn bộ 12 vũ khí 3D chính (tt_dk, ds_kd, ds_rx, ds_gi, ps_gt, tt_cg, xt_cu, xt_no, xt_pc, tt_nt, ps_cc, ps_ql) × 2 giới tính (Nam & Nữ = 24 dòng)
// qua đủ 6 trạng thái: Đứng thủ, Chạy khẩn cấp, Lùi chiến thuật, Nhịp đánh 1, Nhịp đánh 2, Nhịp đánh 3.
// Đo chính xác: khoảng cách tâm lòng bàn tay tới trục cán (cm), góc gập cổ tay (độ), và độ hở mặt sàn (cm).

const WEAPON_LIST = [
  { id: 'tt_dk', borrow: 'tt_dk', name: 'Đoản kiếm', kind: 'sword', moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
  { id: 'ds_kd', borrow: 'tt_dk', name: 'Đại kiếm đồng (GLB)', kind: 'greatsword', moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
  { id: 'ds_rx', borrow: 'tt_dk', name: 'Rìu xéo (GLB + Mocap)', kind: 'rod', twoHandAlways: true, moves: ['cheo_phai', 'cheo_trai', 'ngang'] },
  { id: 'ds_gi', borrow: 'tt_dk', name: 'Trường thương (GLB + Mocap)', kind: 'rod', twoHandAttack: true, moves: ['cheo_trai', 'cheo_phai', 'ngang'] },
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

function wristAngleDeg(bones, side) {
  const fore = getBone(bones, `${side}ForeArm`)?.getWorldPosition(new THREE.Vector3());
  const hand = getBone(bones, `${side}Hand`)?.getWorldPosition(new THREE.Vector3());
  const mid = getBone(bones, `${side}HandMiddle1`)?.getWorldPosition(new THREE.Vector3());
  if (!fore || !hand || !mid) return 0;
  const v1 = hand.clone().sub(fore).normalize();
  const v2 = mid.clone().sub(hand).normalize();
  return THREE.MathUtils.radToDeg(v1.angleTo(v2));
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
    for (const w of WEAPON_LIST) {
      heroModel.setWeapon(w.borrow, w.id);
      heroModel.stop();

      let maxGripRCm = 0;
      let maxGripLCm = 0;
      let maxWristRDeg = 0;
      let maxWristLDeg = 0;
      let minFloorCm = 999;

      const sampleFrame = (checkLeftGrip = false) => {
        heroModel.root.updateMatrixWorld(true);
        const bones = heroModel.bones;
        maxWristRDeg = Math.max(maxWristRDeg, wristAngleDeg(bones, 'Right'));
        maxWristLDeg = Math.max(maxWristLDeg, wristAngleDeg(bones, 'Left'));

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
            if (checkLeftGrip) {
              const pL = palmWorldPos(bones, 'Left');
              maxGripLCm = Math.max(maxGripLCm, pointToLineDistCm(pL, orig, dir));
            }
            const muz = heroModel.muzzle(new THREE.Vector3());
            minFloorCm = Math.min(minFloorCm, muz.y * 100);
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
      for (let f = 0; f < 18; f++) {
        heroModel.update(0.033, { speed: 6.2, run: 1, backpedal: false, calm: false });
        if (f >= 4) sampleFrame(!!w.twoHandAlways);
      }
      // 3. Lùi chiến thuật (18 frames)
      for (let f = 0; f < 18; f++) {
        heroModel.update(0.033, { speed: 5.1, run: 1, backpedal: true, calm: false });
        if (f >= 4) sampleFrame(!!w.twoHandAlways || !!w.twoHandAttack);
      }
      // 4. Đánh đủ 3 nhịp Combo
      for (const mv of w.moves) {
        heroModel.play(mv, 0.08, 0.46, null, 0.22);
        for (let f = 0; f < 16; f++) {
          heroModel.update(0.03, { speed: 0, run: 0, backpedal: false, calm: false });
          const twoH = !!w.twoHandAlways || !!w.twoHandAttack || (w.id === 'ps_gt' && mv === 'nhip_3' && f >= 3 && f <= 11);
          sampleFrame(twoH);
        }
      }

      rows.push({
        gender: gender === 'nu' ? 'Nữ' : 'Nam',
        id: w.id,
        name: w.name,
        gripRCm: Number(maxGripRCm.toFixed(2)),
        gripLCm: Number(maxGripLCm.toFixed(2)),
        wristRDeg: Number(maxWristRDeg.toFixed(1)),
        wristLDeg: Number(maxWristLDeg.toFixed(1)),
        minFloorCm: Number((minFloorCm === 999 ? 80 : minFloorCm).toFixed(1)),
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
