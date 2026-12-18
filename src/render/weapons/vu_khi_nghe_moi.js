import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlNo from '../../assets/vu-khi/xt_no.glb?url';
import urlPhiCham from '../../assets/vu-khi/xt_pc.glb?url';
import urlQuatLong from '../../assets/vu-khi/ps_ql.glb?url';
import { bodyIk } from '../bodyIk.js';

// Ba vũ khí nghề chuyên biệt (model 3D .glb thật từ Tencent HY 3D):
// 1. ps_ql — Quạt Lông Chim Hạc & Trĩ (Pháp sư): ps_ql.glb gắn cán đồng Đông Sơn tay phải + đồng bộ quạt 3D xoay boomerang khi phóng.
// 2. xt_no — Nỏ Liên Châu Âu Lạc (Xạ tiễn): xt_no.glb tích hợp dây nỏ 3D co giãn đàn hồi thật khi kéo & bắn + tên đồng phát quang.
// 3. xt_pc — Phi Châm Đồng Đuôi Chỉ Đỏ (Xạ tiễn): xt_pc.glb kẹp gọn trên tay phải + phi châm 3D bay sắc lẹm khi phóng.

let fanProto = null;
let crossbowProto = null;
let needleProto = null;
let profLoadJob = null;

function extractSingleMesh(scene) {
  let src = null;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isMesh && !src) src = o;
  });
  return src;
}

function makeRichPbrMat(baseMat) {
  return new THREE.MeshStandardMaterial({
    map: baseMat?.map || null,
    normalMap: baseMat?.normalMap || null,
    emissiveMap: baseMat?.map || null,
    color: new THREE.Color(1.42, 1.36, 1.28),
    emissive: new THREE.Color(0.34, 0.31, 0.27),
    roughness: 0.54,
    metalness: 0.24,
  });
}

export function loadProfWeapons() {
  if (profLoadJob) return profLoadJob;
  const loader = new GLTFLoader();
  profLoadJob = Promise.all([
    loader.loadAsync(urlQuatLong).catch(() => null),
    loader.loadAsync(urlNo).catch(() => null),
    loader.loadAsync(urlPhiCham).catch(() => null),
  ]).then(([qlGltf, noGltf, pcGltf]) => {
    if (qlGltf) {
      const mesh = extractSingleMesh(qlGltf.scene);
      if (mesh) {
        const handGeo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        // Cán đồng nằm ở y = 0.072..0.216 -> dịch tâm nắm tay về đúng gốc (0, 0, 0), xoay mặt quạt mở dọc lòng bàn tay
        handGeo.translate(0, -0.145, 0);
        handGeo.rotateY(Math.PI * 0.46);
        handGeo.computeBoundingBox();
        handGeo.computeVertexNormals();

        const boomGeo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        boomGeo.translate(0, -0.37, 0);
        boomGeo.rotateX(-Math.PI * 0.5);
        boomGeo.computeBoundingBox();
        boomGeo.computeVertexNormals();

        fanProto = { handGeo, boomGeo, mat: makeRichPbrMat(mesh.material) };
      }
    }
    if (noGltf) {
      const mesh = extractSingleMesh(noGltf.scene);
      if (mesh) {
        const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        // Đưa tay cầm cò nỏ sau về đúng gốc (0, 0, 0) và báng đỡ trước khớp (0, 0.032, 0.27)
        geo.translate(0, -0.032, 0.185);
        geo.computeBoundingBox();
        geo.computeVertexNormals();

        // Đo tự động tọa độ 2 đầu mút cánh nỏ đồng để buộc dây nỏ 3D co giãn chính xác 100%
        const pos = geo.attributes.position;
        const maxX = geo.boundingBox.max.x;
        let rx = 0, ry = 0, rz = 0, rn = 0;
        let lx = 0, ly = 0, lz = 0, ln = 0;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          if (x > maxX * 0.92) {
            rx += x; ry += y; rz += z; rn++;
          } else if (x < -maxX * 0.92) {
            lx += x; ly += y; lz += z; ln++;
          }
        }
        const tipX = rn && ln ? (rx / rn - lx / ln) * 0.5 : 0.398;
        const tipY = rn && ln ? (ry / rn + ly / ln) * 0.5 : 0.092;
        const tipZ = rn && ln ? (rz / rn + lz / ln) * 0.5 : 0.334;
        crossbowProto = {
          geo,
          mat: makeRichPbrMat(mesh.material),
          tipR: new THREE.Vector3(tipX * 0.985, tipY, tipZ),
          tipL: new THREE.Vector3(-tipX * 0.985, tipY, tipZ),
        };
      }
    }
    if (pcGltf) {
      const mesh = extractSingleMesh(pcGltf.scene);
      if (mesh) {
        const baseGeo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        const handGeo = baseGeo.clone();
        // Tâm thân 3 mũi phi châm tại (0, 0, 0), thu thanh mảnh 0.78x vừa khít kẽ tay, mũi hướng +Y, đuôi chỉ đỏ phía sau -Y
        handGeo.translate(0, -0.0375, -0.015);
        handGeo.scale(0.76, 0.76, 0.78);
        handGeo.rotateX(-Math.PI * 0.5);
        handGeo.rotateY(Math.PI * 0.46);
        handGeo.computeBoundingBox();
        handGeo.computeVertexNormals();

        // Tách riêng 1 mũi phi châm trung tâm (|x| < 0.036) hướng mũi nhọn về +Z để phóng trên không trung
        let flyGeo = null;
        const pos = baseGeo.attributes.position;
        const idx = baseGeo.index ? baseGeo.index.array : null;
        if (idx) {
          const kept = [];
          for (let t = 0; t < idx.length; t += 3) {
            const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2];
            if (Math.abs(pos.getX(i0)) < 0.038 && Math.abs(pos.getX(i1)) < 0.038 && Math.abs(pos.getX(i2)) < 0.038) {
              kept.push(i0, i1, i2);
            }
          }
          if (kept.length >= 300) {
            flyGeo = baseGeo.clone();
            flyGeo.setIndex(kept);
            flyGeo.translate(0, -0.0375, 0);
            flyGeo.scale(1.35, 1.35, 1.42);
            flyGeo.computeBoundingBox();
          }
        }
        if (!flyGeo) {
          flyGeo = baseGeo.clone();
          flyGeo.translate(0, -0.0375, 0);
          flyGeo.scale(0.55, 1.15, 1.35);
          flyGeo.computeBoundingBox();
        }
        needleProto = { handGeo, flyGeo, mat: makeRichPbrMat(mesh.material) };
      }
    }
  });
  return profLoadJob;
}

export function createBoomerangFanMesh() {
  if (!fanProto) return null;
  const mat = fanProto.mat.clone();
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(fanProto.boomGeo, mat);
  mesh.scale.setScalar(1.32);
  mesh.renderOrder = 17;
  return { mesh, mat };
}

export function createFlyingNeedleMesh() {
  if (!needleProto) return null;
  const mat = needleProto.mat.clone();
  const mesh = new THREE.Mesh(needleProto.flyGeo, mat);
  mesh.renderOrder = 14;
  return { mesh, mat };
}

const FIST = { fingers: [1.02, 1.25, 0.88], thumb: 0.48, back: -0.012 };
const PINCH = { fingers: [0.55, 0.72, 0.45], thumb: 0.62, back: -0.008 };
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const BEND_MAX = 0.73;
const HOLD_AFTER = 0.13;
const BACK_BLEND = 0.22;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

// 1. Dựng mô hình 3D Quạt Lông Chim Hạc & Trĩ (ưu tiên ps_ql.glb thật; gốc nắm tay tại (0,0,0), trục cán dọc +Y)
export function buildFeatherFanModel() {
  const group = new THREE.Group();
  const glowTipMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9a,
    emissive: 0xd9a441,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  if (fanProto) {
    const fanMat = fanProto.mat.clone();
    fanMat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(fanProto.handGeo, fanMat);
    mesh.castShadow = true;
    group.add(mesh);
    return { group, glowMat: glowTipMat, pbrMat: fanMat };
  }

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd8a243,
    emissive: 0x3b2608,
    metalness: 0.52,
    roughness: 0.36,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x352216,
    emissive: 0x120a05,
    roughness: 0.65,
  });
  const vaneMat = new THREE.MeshStandardMaterial({
    color: 0xe9dfd0,
    emissive: 0x2c251c,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  // Chuôi quạt đồng Đông Sơn dọc trục +Y qua đúng tâm lòng bàn tay (0,0,0)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.22, 10), darkWoodMat);
  handle.position.y = 0.01;
  handle.castShadow = true;
  group.add(handle);

  const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 8, 16), bronzeMat);
  pommel.position.y = -0.105;
  pommel.rotation.y = Math.PI * 0.5;
  group.add(pommel);

  // Đinh tán mặt trời Đông Sơn tại khớp xòe quạt (y = 0.12), xoay mặt quạt mở rộng theo mặt phẳng lòng bàn tay (X-Y) như quạt lông thật
  const pivotY = 0.12;
  const fanHead = new THREE.Group();
  fanHead.rotation.y = Math.PI * 0.46;
  group.add(fanHead);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 14), bronzeMat);
  hub.rotation.z = Math.PI * 0.5;
  hub.position.y = pivotY;
  fanHead.add(hub);

  // 9 nan quạt đồng + 9 lông vũ Chim Lạc xòe cung 116 độ
  const count = 9;
  const spanRad = THREE.MathUtils.degToRad(116);
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1) - 0.5;
    const ang = u * spanRad;
    const len = 0.44 - Math.abs(u) * 0.075;
    const featherGroup = new THREE.Group();
    featherGroup.position.set(u * 0.008, pivotY, 0);
    featherGroup.rotation.x = ang;

    // Sống nan đồng
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.005, len * 0.88, 6), bronzeMat);
    rib.position.y = len * 0.44;
    featherGroup.add(rib);

    // Phiến lông trong (trắng ngà viền tro)
    const vaneGeo = new THREE.ConeGeometry(0.042, len * 0.68, 4);
    vaneGeo.scale(0.16, 1, 1);
    const vane = new THREE.Mesh(vaneGeo, vaneMat);
    vane.position.y = len * 0.5;
    vane.castShadow = true;
    featherGroup.add(vane);

    // Chóp mắt lông Chim Lạc phát quang Ngũ Hành
    const tipGeo = new THREE.ConeGeometry(0.034, len * 0.34, 4);
    tipGeo.scale(0.15, 1, 0.95);
    const tip = new THREE.Mesh(tipGeo, glowTipMat);
    tip.position.y = len * 0.86;
    featherGroup.add(tip);

    fanHead.add(featherGroup);
  }

  return { group, glowMat: glowTipMat };
}

// 2. Dựng mô hình 3D Nỏ Liên Châu Âu Lạc (xt_no.glb thật + dây nỏ 3D co giãn đàn hồi thật & mũi tên đồng phát sáng)
export function buildCrossbowModel() {
  const group = new THREE.Group();
  const bronze = new THREE.MeshStandardMaterial({
    color: 0xd8a03e,
    emissive: 0x3d2808,
    metalness: 0.58,
    roughness: 0.34,
  });
  const hemp = new THREE.MeshStandardMaterial({
    color: 0xf4ead2,
    emissive: 0x6e6048,
    roughness: 0.72,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xd9a441,
    emissiveIntensity: 0.95,
    roughness: 0.28,
  });

  if (crossbowProto) {
    const xbowMat = crossbowProto.mat.clone();
    const xbowMesh = new THREE.Mesh(crossbowProto.geo, xbowMat);
    xbowMesh.castShadow = true;
    group.add(xbowMesh);

    const strandGeo = new THREE.CylinderGeometry(0.0052, 0.0052, 1, 6);
    const strL = new THREE.Mesh(strandGeo, hemp);
    const strR = new THREE.Mesh(strandGeo, hemp);
    group.add(strL, strR);

    const tipL = crossbowProto.tipL.clone();
    const tipR = crossbowProto.tipR.clone();
    tipL.y += 0.012;
    tipR.y += 0.012;
    const railY = tipR.y + 0.012;

    const boltGroup = new THREE.Group();
    boltGroup.position.set(0, railY, 0.31);
    const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.34, 6).rotateX(Math.PI * 0.5), bronze);
    const boltHead = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.072, 4).rotateX(Math.PI * 0.5), glowMat);
    boltHead.position.z = 0.195;
    boltGroup.add(boltShaft, boltHead);
    group.add(boltGroup);

    const restNockZ = tipR.z - 0.012;
    function updateString(drawZ, ring = 0) {
      // Cánh nỏ hơi ép nhẹ vào trong khi kéo căng dây, và bật rung tần số cao sau khi nhả lẫy
      const flex = drawZ * 0.11 - ring * 0.025;
      xbowMesh.scale.set(1 - Math.abs(flex) * 0.28, 1, 1 + flex * 0.08);
      const nock = new THREE.Vector3(0, tipR.y + 0.002, restNockZ - drawZ * 1.15 + ring * 0.046);
      for (const [mesh, tip] of [
        [strL, tipL],
        [strR, tipR],
      ]) {
        const tScaled = new THREE.Vector3(tip.x * xbowMesh.scale.x, tip.y, tip.z * xbowMesh.scale.z);
        const seg = tScaled.clone().sub(nock);
        mesh.scale.y = Math.max(0.02, seg.length());
        mesh.position.copy(nock).addScaledVector(seg, 0.5);
        mesh.quaternion.setFromUnitVectors(Y, seg.normalize());
      }
      boltGroup.position.z = restNockZ + 0.04 - drawZ * 0.72;
    }
    updateString(0.16, 0);
    return { group, glowMat, pbrMat: xbowMat, boltGroup, updateString };
  }

  const ironwood = new THREE.MeshStandardMaterial({
    color: 0x3b2314,
    emissive: 0x140a04,
    roughness: 0.62,
    metalness: 0.12,
  });

  // Tay cầm cò nỏ sau (RightHand nắm tại (0,0,0), trục dọc +Y để khớp chuẩn lòng bàn tay <= 1.1 cm!)
  const rearGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.18, 10), ironwood);
  rearGrip.position.set(0, 0, 0);
  rearGrip.castShadow = true;
  group.add(rearGrip);

  // Lẫy đồng Cổ Loa
  const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 12, Math.PI), bronze);
  triggerGuard.rotation.y = Math.PI * 0.5;
  triggerGuard.position.set(0, 0.03, 0.035);
  group.add(triggerGuard);

  // Thân báng nỏ gỗ lim chạy từ báng tỳ vai (-0.16) ra đầu cánh nỏ (+0.52)
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.68), ironwood);
  stock.position.set(0, 0.095, 0.18);
  stock.castShadow = true;
  group.add(stock);

  // Báng tỳ vai bọc đồng phía sau
  const butt = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.08), bronze);
  butt.position.set(0, 0.075, -0.16);
  group.add(butt);

  // Tay nắm đỡ trước (LeftHand nắm tại foreGripSpot = (0, 0.03, 0.27))
  const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.13, 10), ironwood);
  foreGrip.position.set(0, 0.032, 0.27);
  foreGrip.rotation.x = 0.22;
  group.add(foreGrip);

  // Hộp tên Liên Châu bằng gỗ lim nẹp đồng đặt gọn trên rãnh nỏ (độ cao tinh gọn để mắt xạ thủ ngắm thẳng qua đỉnh hộp!)
  const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.064, 0.26), ironwood);
  magBox.position.set(0, 0.15, 0.19);
  magBox.castShadow = true;
  group.add(magBox);

  for (const zBand of [0.085, 0.19, 0.295]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.07, 0.017), bronze);
    band.position.set(0, 0.15, zBand);
    group.add(band);
  }

  // Đầu nỏ khắc đồng + Hai cánh nỏ đồng uốn cong ngang sang hai bên (sải rộng 0.66m)
  const prodMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.064, 0.065), bronze);
  prodMount.position.set(0, 0.098, 0.49);
  group.add(prodMount);

  const limbs = new THREE.Group();
  limbs.position.set(0, 0.1, 0.5);
  for (const sx of [-1, 1]) {
    const innerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.034), bronze);
    innerLimb.position.set(sx * 0.1, 0, -0.025);
    innerLimb.rotation.y = sx * -0.28;
    innerLimb.castShadow = true;
    limbs.add(innerLimb);

    const outerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.026), bronze);
    outerLimb.position.set(sx * 0.255, 0, -0.088);
    outerLimb.rotation.y = sx * -0.56;
    outerLimb.castShadow = true;
    limbs.add(outerLimb);
  }
  group.add(limbs);

  // Dây nỏ co giãn thật + Mũi tên đồng phát sáng Ngũ Hành nằm trên rãnh
  const strandGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 1, 5);
  const strL = new THREE.Mesh(strandGeo, hemp);
  const strR = new THREE.Mesh(strandGeo, hemp);
  group.add(strL, strR);

  const boltGroup = new THREE.Group();
  boltGroup.position.set(0, 0.132, 0.36);
  const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 6).rotateX(Math.PI * 0.5), bronze);
  const boltHead = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.075, 4).rotateX(Math.PI * 0.5), glowMat);
  boltHead.position.z = 0.21;
  boltGroup.add(boltShaft, boltHead);
  group.add(boltGroup);

  const tipL = new THREE.Vector3(0.325, 0.1, 0.365);
  const tipR = new THREE.Vector3(-0.325, 0.1, 0.365);
  function updateString(drawZ, ring = 0) {
    limbs.scale.set(1 - Math.abs(drawZ) * 0.08, 1, 1 + drawZ * 0.25);
    const nock = new THREE.Vector3(0, 0.105, 0.35 - drawZ + ring * 0.04);
    for (const [mesh, tip] of [
      [strL, tipL],
      [strR, tipR],
    ]) {
      const tScaled = new THREE.Vector3(tip.x * limbs.scale.x, tip.y, 0.5 + (tip.z - 0.5) * limbs.scale.z);
      const seg = tScaled.clone().sub(nock);
      mesh.scale.y = seg.length();
      mesh.position.copy(nock).addScaledVector(seg, 0.5);
      mesh.quaternion.setFromUnitVectors(Y, seg.normalize());
    }
    boltGroup.position.z = 0.34 - drawZ * 0.65;
  }
  updateString(0.16, 0);

  return { group, glowMat, boltGroup, updateString };
}

// 3. Dựng mô hình 3D Phi Châm Đồng Đuôi Chỉ Đỏ (xt_pc.glb thật kẹp gọn qua tâm lòng bàn tay phải (0,0,0))
export function buildSilverNeedlesModel() {
  const group = new THREE.Group();
  const glowTipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xd9a441,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  if (needleProto) {
    const nMat = needleProto.mat.clone();
    const mesh = new THREE.Mesh(needleProto.handGeo, nMat);
    mesh.castShadow = true;
    group.add(mesh);
    return { group, glowMat: glowTipMat, pbrMat: nMat };
  }

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xeef4ff,
    emissive: 0x354052,
    metalness: 0.72,
    roughness: 0.22,
  });
  const bronzeRingMat = new THREE.MeshStandardMaterial({
    color: 0xd8a243,
    emissive: 0x3b2608,
    metalness: 0.55,
    roughness: 0.34,
  });
  const tasselMat = new THREE.MeshStandardMaterial({
    color: 0xb82920,
    emissive: 0x3a0906,
    roughness: 0.75,
  });

  // 3 mũi ngân châm xòe -14, 0, +14 độ; thân châm chính chạy dọc trục +Y của nắm tay phải
  for (const deg of [-14, 0, 14]) {
    const needle = new THREE.Group();
    needle.rotation.x = THREE.MathUtils.degToRad(deg);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0065, 0.2, 6), silverMat);
    body.position.y = 0.04;
    body.castShadow = true;
    needle.add(body);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.045, 8), bronzeRingMat);
    ring.position.y = -0.01;
    needle.add(ring);

    const point = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.085, 5), glowTipMat);
    point.position.y = 0.18;
    needle.add(point);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.055, 5).rotateX(Math.PI), tasselMat);
    tassel.position.y = -0.085;
    needle.add(tassel);

    group.add(needle);
  }

  return { group, glowMat: glowTipMat };
}

const MOCAP_CONFIG = {
  ps_ql: {
    beats: {
      // Đỉnh bung quạt (beat.to) căn khớp 1:1 khoảnh khắc bàn tay phải duỗi hết tầm ra phía trước (+Z ~ 0.8..1.05m)
      nhip_1: { clip: 'mx_mage_1h1', ready: 0.24, from: 0.44, to: 0.73, end: 1.26, pin: 0.62, step: 0.2, recoverDur: 0.28 },
      nhip_2: { clip: 'mx_mage_1h2', ready: 0.2, from: 0.36, to: 0.62, end: 1.12, pin: 0.52, step: 0.2, recoverDur: 0.28 },
      nhip_3: { clip: 'mx_mage_2h_beam', ready: 0.62, from: 0.82, to: 1.06, end: 1.46, pin: 0.96, step: 0.22, recoverDur: 0.32 },
    },
  },
  xt_no: {
    idleClip: 'mx_xbow_idle',
    idleWeight: 0.94,
    beats: {
      nhip_1: { clip: 'mx_xbow_fire', recoil: 1.05 },
      nhip_2: { clip: 'mx_xbow_fire', recoil: 1.05 },
      nhip_3: { clip: 'mx_xbow_fire', recoil: 1.52 },
    },
  },
  xt_pc: {
    beats: {
      // Thân pháp ám khí: tay giương cao rồi quất vòng xuống cực gắt (0.105s), vừa chớm điểm thấp phía trước (beat.to) là phi châm rời tay bay ngay!
      // Thu tay dứt khoát trong 0.22s (recoverDur), tuyệt đối không kéo giãn slow-motion theo hồi chiêu 1.25s!
      nhip_1: { clip: 'mx_throw', ready: 0.4, from: 0.48, to: 0.74, end: 0.95, pin: 0.62, step: 0.26, recoverDur: 0.22 },
      nhip_2: { clip: 'mx_mage_1h2', ready: 0.2, from: 0.27, to: 0.58, end: 0.82, pin: 0.48, step: 0.22, recoverDur: 0.22 },
      nhip_3: { clip: 'mx_throw', ready: 0.36, from: 0.46, to: 0.75, end: 0.98, pin: 0.62, step: 0.32, recoverDur: 0.25 },
    },
  },
};

function make(id, { root, bones = [], bone, isFemale = false, mocap }) {
  const cfg = MOCAP_CONFIG[id];
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);
  const { here, turn, reach } = bodyIk(root);

  const bIdx = (n) => {
    const b = bone(n);
    return b ? bones.indexOf(b) : -1;
  };
  const iHips = bIdx('Hips');
  const iSpine = bIdx('Spine');
  const iSpine1 = bIdx('Spine1');
  const iSpine2 = bIdx('Spine2');
  const iNeck = bIdx('Neck');
  const iHead = bIdx('Head');
  const iRSh = bIdx('RightShoulder');
  const clavL = bone('LeftShoulder');
  const clavR = bone('RightShoulder');
  const X_AXIS = new THREE.Vector3(1, 0, 0);

  const built =
    id === 'ps_ql' ? buildFeatherFanModel() : id === 'xt_no' ? buildCrossbowModel() : buildSilverNeedlesModel();
  const prop = built.group;
  prop.name = `vk_${id}`;
  root.add(prop);
  root.updateMatrixWorld(true);

  function makeHand(sideName, sign, curlSpec) {
    const hand = bone(`${sideName}Hand`);
    const get = (n) => here(bone(`${sideName}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const saved = [];
    const fold = (n, axis, angle) => {
      const b = bone(`${sideName}Hand${n}`);
      turn(b, q.setFromAxisAngle(axis, angle));
      saved.push([b, b.quaternion.clone()]);
    };
    for (const f of ['Index', 'Middle']) curlSpec.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -curlSpec.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) hold.add(get(n));
    const frame = face(up, out, new THREE.Quaternion());
    hold.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += curlSpec.back || 0;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(sideName + n)),
      fore: bone(`${sideName}ForeArm`),
      mid1: bone(`${sideName}HandMiddle1`),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
    };
  }

  const right = makeHand('Right', 1, id === 'xt_pc' ? PINCH : FIST);
  const left = makeHand('Left', -1, FIST);
  const head = bone('Head');
  const aheadHead = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(head.getWorldQuaternion(new THREE.Quaternion()));

  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function poseHand(h, atQ, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(atQ).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.fore.getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    if (part.w < 0) {
      part.x = -part.x;
      part.y = -part.y;
      part.z = -part.z;
      part.w = -part.w;
    }
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(roll), Math.cos(roll))));
    h.fore.getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.42 * w));
    h.fore.quaternion.copy(h.fore.parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.fore.updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.fore.getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3();
  function gripTo(h, atPos, upAxis, fwdHint, poleHint, w) {
    if (w < 0.01) return;
    v3.copy(fwdHint).addScaledVector(upAxis, -fwdHint.dot(upAxis));
    if (v3.lengthSq() < 1e-4) v3.set(0, 0, 1);
    v3.normalize();
    side0.copy(v3);
    face(upAxis, v3, wantQ);
    reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(poleHint).normalize(), w);
    for (let i = 0; i < 3; i++) {
      here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
      v4.copy(fa).addScaledVector(upAxis, -fa.dot(upAxis));
      v3.copy(v4.lengthSq() > 0.04 ? v4.normalize() : side0).addScaledVector(fa, 1.15).normalize();
      const bent = v3.angleTo(fa);
      if (bent > BEND_MAX) v3.lerp(fa, 1 - BEND_MAX / bent).normalize();
      v4.copy(upAxis).addScaledVector(v3, -v3.dot(upAxis)).normalize();
      face(v4, v3, wantQ);
      reach(h.arm, goal.copy(atPos).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(poleHint).normalize(), w);
    }
    poseHand(h, wantQ, w);
  }

  const clavPos = new THREE.Vector3();
  function protractClav(clav, h, target, w) {
    if (!clav || w < 0.01) return;
    here(clav, clavPos);
    const armLen = here(h.arm[0], v1).distanceTo(here(h.arm[1], v2)) + v2.distanceTo(here(h.arm[2], v3));
    const d = here(h.arm[0], v1).distanceTo(target);
    const k = clamp01((d - armLen * 0.74) / (armLen * 0.4)) * w;
    if (k < 0.01) return;
    v1.sub(clavPos).normalize();
    v2.copy(target).sub(clavPos).normalize();
    const full = new THREE.Quaternion().setFromUnitVectors(v1, v2);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(full.w)));
    turn(clav, new THREE.Quaternion().slerp(full, (k * Math.min(angle, 0.3)) / Math.max(angle, 1e-6)));
  }

  // Đường bao xung giật cơ học của Thần Nỏ Cổ Loa: bật ngược cực gắt trong 26ms ngay khi bật lẫy rồi ghìm hồi phục đầm chắc
  function xbowRecoilEnv(afterSec) {
    if (afterSec <= 0) return 0;
    const rise = clamp01(afterSec / 0.026);
    const decay = Math.exp(-Math.max(0, afterSec - 0.022) * 8.2);
    return rise * decay;
  }

  const idlePose = mocap ? mocap.makePose() : null;
  const atkPose = mocap ? mocap.makePose() : null;
  const snapPose = mocap ? mocap.makePose() : null;
  let lastMove = null;
  let lastT = 999;
  let curIdleW = 0;
  let curAtkW = 0;

  function applyBodyMocap(cur, base, s) {
    if (!mocap) return;
    const fwdRun = s.backpedal ? 0 : s.run;

    if (id === 'xt_no') {
      // Nỏ Liên Châu: Thế đứng xạ thủ nghiêng vai phải tỳ báng chuẩn Rifle Aiming Idle + giật cả thân trên & vai phải cực đanh khi nhả lẫy!
      if (mocap.clips.mx_xbow_idle) {
        const tIdle = mocap.loop('mx_xbow_idle', s.idleT * 0.8);
        mocap.samplePinned('mx_xbow_idle', tIdle, 0, 0, idlePose);
        const beat = s.move ? cfg.beats[s.move] : null;
        const release = s.release > 0 ? s.release : 0.08;
        const recPow = beat ? beat.recoil || 1.05 : 1.0;
        const after = beat && s.t >= release ? s.t - release : 0;
        const rec = beat && s.t >= release ? xbowRecoilEnv(after) * recPow : 0;
        const busy = beat && s.t < Math.max(release + 0.38, Math.min(s.until || 0.45, release + 0.45));

        if (busy && s.t >= release && mocap.clips.mx_xbow_fire) {
          const fireT = Math.min(mocap.clips.mx_xbow_fire.duration - 1e-4, after * 1.15);
          mocap.samplePinned('mx_xbow_fire', fireT, 0, 0, atkPose);
          idlePose.mix(atkPose, Math.min(1, 0.9 * recPow));
        }

        // Tư thế xạ thủ chuyên nghiệp: hơi xoay nghiêng hông/vai 16 độ thêm để vai trái dẫn hướng, báng nỏ tỳ sát hõm vai phải (xóa hẳn dáng đứng vuông ôm bình nước!)
        const aimStance = busy ? 1 : 1 - fwdRun * 0.72;
        if (iHips >= 0 && aimStance > 0.02) {
          idlePose.q[iHips].multiply(q.setFromAxisAngle(Y, -0.22 * aimStance));
          idlePose.p.y -= 0.024 * aimStance;
        }
        if (iSpine >= 0 && aimStance > 0.02) {
          idlePose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, 0.06 * aimStance));
        }

        // XUNG GIẬT THÂN TRÊN MẠNH MẼ KHI BẮN NỎ LIÊN CHÂU: báng nỏ thúc thẳng vào vai phải làm ngực ngửa giật về sau + xoắn vai phải!
        if (rec > 0.004) {
          idlePose.p.z -= 0.048 * rec;
          idlePose.p.y -= 0.018 * rec;
          if (iSpine >= 0) {
            idlePose.q[iSpine].multiply(q.setFromAxisAngle(X_AXIS, -0.085 * rec));
            idlePose.q[iSpine].multiply(q.setFromAxisAngle(Y, -0.055 * rec));
          }
          if (iSpine1 >= 0) {
            idlePose.q[iSpine1].multiply(q.setFromAxisAngle(X_AXIS, -0.115 * rec));
            idlePose.q[iSpine1].multiply(q.setFromAxisAngle(Y, -0.075 * rec));
          }
          if (iSpine2 >= 0) {
            idlePose.q[iSpine2].multiply(q.setFromAxisAngle(X_AXIS, -0.125 * rec));
            idlePose.q[iSpine2].multiply(q.setFromAxisAngle(Y, -0.085 * rec));
          }
          if (iRSh >= 0) {
            idlePose.q[iRSh].multiply(q.setFromAxisAngle(Y, -0.14 * rec));
          }
          if (iNeck >= 0) idlePose.q[iNeck].multiply(q.setFromAxisAngle(X_AXIS, -0.075 * rec));
          if (iHead >= 0) idlePose.q[iHead].multiply(q.setFromAxisAngle(X_AXIS, -0.085 * rec));
        }

        const legKeep = busy ? s.run : s.backpedal ? 0.88 : fwdRun;
        mocap.keepLegs(idlePose, base, legKeep, false);
        const w = busy ? 0.96 : (1 - fwdRun * 0.62) * cfg.idleWeight;
        curIdleW = w;
        curAtkW = busy ? 0.96 : 0;
        if (w > 0.01) cur.mix(idlePose, w);
      }
      return;
    }

    // Quạt Lông (ps_ql) và Phi Châm (xt_pc)
    const beat = s.move ? cfg.beats[s.move] : null;
    if (!beat || !mocap.clips[beat.clip]) {
      curAtkW = 0;
      lastMove = null;
      return;
    }

    if (s.move !== lastMove || s.t < lastT) {
      snapPose.copy(cur);
    }
    lastMove = s.move;
    lastT = s.t;

    const isNeedle = id === 'xt_pc';
    const release = s.release > 0 ? s.release : isNeedle ? 0.105 : 0.16;
    const windup = isNeedle ? Math.min(release * 0.3, 0.032) : Math.min(release * 0.34, 0.055);
    const strikeDur = Math.max(0.055, release - windup);
    // Tuyệt đối KHÔNG kéo giãn pha thu tay theo s.until (1.25s của Phi Châm) gây hiệu ứng slow-motion!
    const recovSpan = beat.recoverDur || (isNeedle ? 0.22 : 0.28);
    const restEnd = release + recovSpan;
    const backSpan = isNeedle ? 0.16 : BACK_BLEND;

    let clipT;
    if (s.t < windup) {
      clipT = beat.ready + (beat.from - beat.ready) * smooth(clamp01(s.t / Math.max(0.01, windup)));
    } else if (s.t < release) {
      // Tăng tốc quất tay xuyên tới đúng đỉnh bung lực tại s.t === release (không hãm phanh sớm trước khi phóng đạn!)
      const u = clamp01((s.t - windup) / strikeDur);
      const whipU = isNeedle ? u ** 1.18 : u ** 1.08;
      clipT = beat.from + (beat.to - beat.from) * whipU;
    } else {
      const u = 1 - (1 - clamp01((s.t - release) / Math.max(0.1, recovSpan))) ** 1.85;
      clipT = beat.to + (beat.end - beat.to) * u;
    }

    mocap.samplePinned(beat.clip, clipT, beat.pin, beat.step, atkPose);
    mocap.keepLegs(atkPose, base, s.run, false);

    if (s.t < windup) {
      const k = smooth(clamp01(s.t / Math.max(0.01, windup)));
      cur.copy(snapPose);
      cur.mix(atkPose, k);
      curAtkW = k;
    } else {
      const w = 1 - smooth(clamp01((s.t - restEnd) / backSpan));
      cur.mix(atkPose, w);
      curAtkW = w;
    }
  }

  const frameNow = new THREE.Quaternion();
  const xbowGripPos = new THREE.Vector3();
  const xbowForePos = new THREE.Vector3();
  const xbowUp = new THREE.Vector3();
  const xbowFwd = new THREE.Vector3();
  // Khép gọn hai khuỷu tay chuẩn xạ thủ tỳ vai: tay phải ép dọc sườn, tay trái trụ thẳng từ dưới báng trước (xóa bỏ khuỷu tay khuỳnh ôm bình nước!)
  const xbowPoleR = new THREE.Vector3(-0.3, -0.88, -0.36);
  const xbowPoleL = new THREE.Vector3(0.14, -0.94, -0.3);
  const lShLocal = new THREE.Vector3();
  const rShLocal = new THREE.Vector3();
  const [wElbow, wWrist, wMid, wFa, wHandDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [wFixQ, savedWorldHandQ, invRootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  const muzzleLocal = new THREE.Vector3(0, 1.2, 0.6);
  let kick = 0;

  function unbendRecenter(h, recenterAt, poleVec) {
    if (!h.mid1) return;
    h.fore.updateMatrixWorld(true);
    h.hand.updateMatrixWorld(true);
    h.mid1.updateMatrixWorld(true);
    wFa.copy(h.hand.getWorldPosition(wWrist)).sub(h.fore.getWorldPosition(wElbow)).normalize();
    wHandDir.copy(h.mid1.getWorldPosition(wMid)).sub(wWrist).normalize();
    const bent = wHandDir.angleTo(wFa);
    const maxRad = 0.725;
    if (bent <= maxRad) return;
    wFixQ.setFromUnitVectors(wHandDir, wFa);
    q1.identity().slerp(wFixQ, 1 - maxRad / bent);
    savedWorldHandQ.copy(h.hand.getWorldQuaternion(q2)).premultiply(q1);
    for (let pass = 0; pass < 3; pass++) {
      invRootQ.copy(root.getWorldQuaternion(q)).invert();
      q2.copy(invRootQ).multiply(savedWorldHandQ).multiply(h.frame);
      goal.copy(recenterAt).sub(v2.copy(h.hold).applyQuaternion(q2));
      reach(h.arm, goal, pole.copy(poleVec).normalize(), 1);
      h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
      h.hand.updateMatrixWorld(true);
      wFa.copy(h.hand.getWorldPosition(wWrist)).sub(h.fore.getWorldPosition(wElbow)).normalize();
      wHandDir.copy(h.mid1.getWorldPosition(wMid)).sub(wWrist).normalize();
      const b2 = wHandDir.angleTo(wFa);
      if (b2 <= 0.74) break;
      wFixQ.setFromUnitVectors(wHandDir, wFa);
      q1.identity().slerp(wFixQ, 1 - 0.735 / b2);
      savedWorldHandQ.premultiply(q1);
      h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
      h.hand.updateMatrixWorld(true);
    }
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const glowHex = s.glow || '#d9a441';
    built.glowMat.emissive.set(glowHex);
    if (built.pbrMat) {
      built.pbrMat.emissive.set(glowHex).multiplyScalar(0.18);
      built.pbrMat.emissive.r += 0.28;
      built.pbrMat.emissive.g += 0.25;
      built.pbrMat.emissive.b += 0.22;
    }

    if (id === 'xt_no') {
      right.close();
      left.close();
      if (s.dead) {
        root.getWorldQuaternion(q1).invert();
        frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
        prop.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
        prop.quaternion.copy(frameNow);
        if (prop.position.y < 0.08) prop.position.y = 0.08;
        return;
      }

      const release = s.release > 0 ? s.release : 0.08;
      const beat = s.move ? cfg.beats[s.move] : null;
      const busy = beat && s.t < Math.max(release + 0.36, Math.min(s.until || 0.45, release + 0.45));
      const flying = beat && s.t >= release;
      const after = flying ? s.t - release : 0;
      const targetKick = flying ? xbowRecoilEnv(after) * (beat.recoil || 1.05) : 0;
      kick = targetKick > kick ? targetKick : kick + (targetKick - kick) * (1 - Math.exp(-dt * 18));

      const fwdRun = s.backpedal ? 0 : s.run;
      const carryK = busy ? 0 : fwdRun;
      const aimW = 1 - carryK * 0.75;

      // Xạ thủ áp má ngắm dọc rãnh nỏ (cheek-weld) + hơi hất cằm theo cú giật nòng nỏ
      q.copy(head.parent.getWorldQuaternion(q2)).invert().multiply(root.getWorldQuaternion(q1)).multiply(aheadHead);
      q.multiply(q1.setFromEuler(new THREE.Euler(0.06 * aimW - 0.11 * kick, 0, -0.07 * aimW, 'YXZ')));
      head.quaternion.slerp(q, aimW * 0.88);

      // Báng nỏ (butt tại z - 0.16, y + 0.075) tỳ thẳng vào hõm vai phải (cao ngang vai-cằm, không hạ thấp trước bụng!)
      // Khi chạy xung kích (carryK > 0): hạ chéo nỏ ôm gọn ngang ngực kiểu High/Low-Ready tác chiến linh hoạt
      here(right.arm[0], rShLocal);
      const runBob = carryK > 0.05 ? Math.sin((s.idleT || 0) * 10.5) * 0.016 * carryK : 0;
      const baseX = (isFemale ? -0.155 : -0.185) + 0.075 * carryK;
      const baseY = Math.max(isFemale ? 1.195 : 1.245, rShLocal.y - 0.1) - 0.1 * carryK + runBob + kick * 0.024;
      const baseZ = (isFemale ? 0.195 : 0.215) + 0.068 * carryK - kick * 0.115;
      xbowGripPos.set(baseX, baseY, baseZ);

      // Góc nòng nỏ: khi bắn giật hất mũi nỏ lên đanh gọn (+15..22 độ); khi chạy xoay chéo 28 độ ngang ngực
      const pitchUp = kick * 0.27 - carryK * 0.22;
      const yawCarry = -0.04 * (1 - carryK) + carryK * 0.48;
      const rollCant = -0.05 * (1 - carryK) + carryK * 0.14;
      const xbowQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitchUp, yawCarry, rollCant, 'YXZ'));

      xbowUp.set(0, 1, 0).applyQuaternion(xbowQ);
      xbowFwd.set(0, 0, 1).applyQuaternion(xbowQ);

      // Đảm bảo tay trái luôn vươn tới đúng tay cầm trước (foreGrip) với độ gập khuỷu tự nhiên trên cả Nam & Nữ
      xbowForePos.set(0, 0.032, 0.27).applyQuaternion(xbowQ).add(xbowGripPos);
      protractClav(clavL, left, xbowForePos, 0.95);
      protractClav(clavR, right, xbowGripPos, 0.55);
      here(left.arm[0], lShLocal);
      const leftMaxReach =
        here(left.arm[0], v1).distanceTo(here(left.arm[1], v2)) + v2.distanceTo(here(left.arm[2], v3)) - 0.028;
      const foreDist = xbowForePos.distanceTo(lShLocal);
      if (foreDist > leftMaxReach) {
        v1.subVectors(lShLocal, xbowForePos).normalize();
        xbowGripPos.addScaledVector(v1, foreDist - leftMaxReach + 0.004);
      }
      here(right.arm[0], rShLocal);
      const rDist = v1.subVectors(xbowGripPos, rShLocal).length();
      if (rDist < 0.185) {
        if (rDist < 1e-4) v1.set(-0.1, -0.2, 0.95);
        xbowGripPos.copy(rShLocal).addScaledVector(v1.normalize(), 0.185);
      }

      // Khóa tay phải vào tay cầm cò nỏ (0,0,0) và khóa cổ tay <= 42 độ kèm recenter
      gripTo(right, xbowGripPos, xbowUp, xbowFwd, xbowPoleR, 1);
      unbendRecenter(right, xbowGripPos, xbowPoleR);

      // Đặt thân nỏ bám khít tâm lòng bàn tay phải (0.0 cm trôi cán!)
      root.getWorldQuaternion(q1).invert();
      frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
      prop.position.copy(here(right.hand, v3)).add(v4.copy(right.hold).applyQuaternion(frameNow));
      prop.quaternion.copy(xbowQ);

      // Khóa tay trái đỡ thẳng từ dưới thân nỏ phía trước (foreGrip tại (0, 0.032, 0.27))
      xbowForePos.set(0, 0.032, 0.27).applyQuaternion(prop.quaternion).add(prop.position);
      gripTo(left, xbowForePos, xbowUp, xbowFwd, xbowPoleL, 1);
      unbendRecenter(left, xbowForePos, xbowPoleL);

      // Co giãn cánh đồng & dây nỏ + rung dây tần số cao sau khi bật lẫy
      const drawAmt = busy && !flying ? 0.16 * clamp01(s.t / Math.max(0.04, release * 0.8)) : !busy ? 0.15 : 0;
      const ring = flying ? Math.exp(-after * 14) * Math.cos(after * 105) : 0;
      built.updateString(drawAmt, ring);
      built.boltGroup.visible = !flying || after > 0.2;

      muzzleLocal.set(0, 0.13, 0.58).applyQuaternion(prop.quaternion).add(prop.position);
      return;
    }

    // Quạt Lông Chim Lạc (ps_ql) & Chùm Phi Châm Bạc (xt_pc): gắn trực tiếp vào lòng bàn tay phải Mocap
    right.close();
    if (!s.dead && mocap) {
      mocap.clampWrist(right.fore, right.hand, right.mid1, 0.72);
      mocap.clampWrist(left.fore, left.hand, left.mid1, 0.72);
    }

    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    prop.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    prop.quaternion.copy(frameNow);

    if (!s.dead && prop.position.y < 0.22) prop.position.y = 0.22;
    if (s.dead && prop.position.y < 0.06) prop.position.y = 0.06;

    const release = s.release > 0 ? s.release : id === 'xt_pc' ? 0.105 : 0.16;
    const charge = s.move && s.t < release ? clamp01(s.t / release) : 0;
    built.glowMat.emissiveIntensity = 0.78 + charge * 0.95;

    // Quy tắc vàng đồng bộ tay & vũ khí phóng: ngay khoảnh khắc tay quất tới release, chùm phi châm rời khỏi kẽ tay phóng đi,
    // sau 0.24s thu tay qua tà áo mới rút chùm ngân châm mới ra kẹp giữa ngón tay!
    if (id === 'xt_pc') {
      const inFlightHide = s.move && s.t >= release && s.t < release + 0.28;
      if (inFlightHide) {
        const redraw = clamp01((s.t - (release + 0.2)) / 0.08);
        const sc = Math.max(0.001, redraw);
        prop.scale.setScalar(sc);
      } else {
        prop.scale.setScalar(1);
      }
    }

    muzzleLocal.set(0, id === 'ps_ql' ? 0.36 : 0.2, 0.14).applyQuaternion(prop.quaternion).add(prop.position);
    if (muzzleLocal.y < 0.28) muzzleLocal.y = 0.28;
  }

  return {
    show(on) {
      prop.visible = on;
      lastMove = null;
      curIdleW = 0;
      curAtkW = 0;
      kick = 0;
    },
    applyBodyMocap,
    idleMocapWeight: () => Math.max(curIdleW, curAtkW),
    update,
    muzzle: (out) => {
      root.updateMatrixWorld(true);
      return root.localToWorld(out.copy(muzzleLocal));
    },
    bladeSegment:
      id === 'ps_ql'
        ? (outBase, outTip) => {
            prop.updateMatrixWorld(true);
            prop.localToWorld(outBase.set(0, 0.14, 0));
            prop.localToWorld(outTip.set(0, 0.54, 0));
            return true;
          }
        : undefined,
  };
}

export default ['ps_ql', 'xt_no', 'xt_pc'].map((id) => ({
  id,
  load: loadProfWeapons,
  make: (a) => make(id, a),
}));
