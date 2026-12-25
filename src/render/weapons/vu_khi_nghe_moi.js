import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlNo from '../../assets/vu-khi/xt_no.glb?url';
import urlPhiCham from '../../assets/vu-khi/xt_pc.glb?url';
import urlQuatLong from '../../assets/vu-khi/ps_ql.glb?url';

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

const Y = new THREE.Vector3(0, 1, 0);
export function createFlyingNeedleMesh() {
  if (!needleProto) return null;
  const mat = needleProto.mat.clone();
  const mesh = new THREE.Mesh(needleProto.flyGeo, mat);
  mesh.renderOrder = 14;
  return { mesh, mat };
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

// Động tác của ba món ở bo_vo.js, bảng biên đạo ở bien_dao.js
export default [];
