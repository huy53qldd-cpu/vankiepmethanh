// src/vfx/effects/_khoi/toe_hat.js
// Khối dùng chung: tóe tia / hạt có tham số, tối ưu bằng InstancedMesh dùng chung geometry & material.
//
// API:
//   const sparks = createToeHat(scene, {
//     origin: THREE.Vector3,       // vị trí phát (đã tính độ cao Y)
//     direction: THREE.Vector3,    // hướng phun chính (chuẩn hóa)
//     count: 20,                   // số hạt
//     spreadAngle: 65,             // góc quạt ngang (độ)
//     verticalSpread: 35,          // góc tản lên/xuống (độ)
//     speedMin: 3.0,               // tốc độ tối thiểu (m/s)
//     speedMax: 7.5,               // tốc độ tối đa (m/s)
//     gravity: 9.5,                // trọng lực kéo xuống (m/s^2)
//     drag: 2.5,                   // lực cản không khí
//     sizeMin: 0.08,               // kích thước hạt nhỏ nhất (m)
//     sizeMax: 0.18,               // kích thước hạt lớn nhất (m)
//     stretch: 2.8,                // độ kéo dài tia theo vận tốc
//     lifeMin: 0.15,               // thời gian sống tối thiểu (giây)
//     lifeMax: 0.32,               // thời gian sống tối đa (giây)
//     coreColor: THREE.Color,      // màu sáng (palette.glow)
//     color: THREE.Color,          // màu chính (palette.primary)
//     spawnRadius: 0.05,           // bán kính lệch điểm xuất phát (m)
//   });
//   sparks.update(dt);             // cập nhật vị trí, vận tốc, mờ dần
//   sparks.isFinished();           // true khi mọi hạt đã tắt
//   sparks.dispose();              // gỡ khỏi scene, giải phóng buffer instance (KHÔNG dispose geo/mat chung)
//
// Quản lý tài nguyên:
//   - Dùng chung 1 hình thoi 2 tam giác (sharedSparkGeo) và 1 MeshBasicMaterial (sharedSparkMat) ở cấp module.
//   - Không clone material: mỗi hạt mờ dần bằng cách nhân instanceColor về đen (0,0,0) với AdditiveBlending.

import * as THREE from 'three';

function createDiamondSparkGeometry() {
  // Hình thoi kéo dài theo trục +Z để xoay trực tiếp theo vector vận tốc
  const positions = new Float32Array([
    0, 0, 0.5,      // mũi trước
    0.18, 0, 0,     // cánh phải
    0, 0, -0.5,     // đuôi sau
    -0.18, 0, 0,    // cánh trái
  ]);
  const indices = [0, 1, 2, 0, 2, 3];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

const sharedSparkGeo = createDiamondSparkGeometry();
const sharedSparkMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 1,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

// Biến tạm dùng chung để tránh cấp phát rác (GC) mỗi khung hình
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _velDir = new THREE.Vector3();
const _forward = new THREE.Vector3(0, 0, 1);
const _tmpColor = new THREE.Color();

export function createToeHat(scene, opts = {}) {
  const {
    origin = new THREE.Vector3(),
    direction = new THREE.Vector3(0, 0, 1),
    count = 16,
    spreadAngle = 60,
    verticalSpread = 35,
    speedMin = 3.0,
    speedMax = 7.0,
    gravity = 9.8,
    drag = 2.2,
    sizeMin = 0.08,
    sizeMax = 0.16,
    stretch = 2.6,
    lifeMin = 0.14,
    lifeMax = 0.28,
    coreColor,
    color,
    spawnRadius = 0.04,
  } = opts;

  const safeCount = Math.max(1, Math.floor(count));
  const instanced = new THREE.InstancedMesh(sharedSparkGeo, sharedSparkMat, safeCount);
  instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instanced.frustumCulled = false;

  const baseYaw = Math.atan2(direction.x, direction.z);
  const halfSpread = THREE.MathUtils.degToRad(spreadAngle * 0.5);
  const halfVert = THREE.MathUtils.degToRad(verticalSpread * 0.5);

  const px = new Float32Array(safeCount);
  const py = new Float32Array(safeCount);
  const pz = new Float32Array(safeCount);
  const vx = new Float32Array(safeCount);
  const vy = new Float32Array(safeCount);
  const vz = new Float32Array(safeCount);
  const age = new Float32Array(safeCount);
  const maxLife = new Float32Array(safeCount);
  const size = new Float32Array(safeCount);
  const cr = new Float32Array(safeCount);
  const cg = new Float32Array(safeCount);
  const cb = new Float32Array(safeCount);

  const colA = coreColor || color || new THREE.Color(1, 1, 1);
  const colB = color || coreColor || new THREE.Color(1, 1, 1);

  for (let i = 0; i < safeCount; i++) {
    const yaw = baseYaw + (Math.random() * 2 - 1) * halfSpread;
    const pitch = (Math.random() * 2 - 1) * halfVert + 0.18; // hơi hướng lên để nảy đẹp trước khi rơi
    const speed = THREE.MathUtils.lerp(speedMin, speedMax, Math.random());

    const cosP = Math.cos(pitch);
    vx[i] = Math.sin(yaw) * cosP * speed;
    vy[i] = Math.sin(pitch) * speed;
    vz[i] = Math.cos(yaw) * cosP * speed;

    px[i] = origin.x + (Math.random() * 2 - 1) * spawnRadius;
    py[i] = origin.y + (Math.random() * 2 - 1) * spawnRadius;
    pz[i] = origin.z + (Math.random() * 2 - 1) * spawnRadius;

    age[i] = 0;
    maxLife[i] = THREE.MathUtils.lerp(lifeMin, lifeMax, Math.random());
    size[i] = THREE.MathUtils.lerp(sizeMin, sizeMax, Math.random());

    // Trộn màu giữa glow và primary để chùm tia có chiều sâu sáng
    const mixT = Math.random();
    _tmpColor.copy(colA).lerp(colB, mixT);
    cr[i] = _tmpColor.r;
    cg[i] = _tmpColor.g;
    cb[i] = _tmpColor.b;
    instanced.setColorAt(i, _tmpColor);
  }

  if (instanced.instanceColor) {
    instanced.instanceColor.needsUpdate = true;
  }

  scene.add(instanced);
  let aliveCount = safeCount;

  function update(dt) {
    if (aliveCount <= 0) return;

    const damp = Math.exp(-drag * dt);
    let alive = 0;

    for (let i = 0; i < safeCount; i++) {
      age[i] += dt;
      const t = age[i] / maxLife[i];

      if (t >= 1) {
        _dummyScale.set(0, 0, 0);
        _dummyMat.compose(_dummyPos.set(0, -100, 0), _dummyQuat.identity(), _dummyScale);
        instanced.setMatrixAt(i, _dummyMat);
        continue;
      }

      alive++;
      vx[i] *= damp;
      vz[i] *= damp;
      vy[i] = vy[i] * damp - gravity * dt;

      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      pz[i] += vz[i] * dt;

      // Chạm đất nhẹ thì trượt ngang, không xuyên xuống dưới mặt đất
      if (py[i] < 0.03) {
        py[i] = 0.03;
        vy[i] *= -0.25;
      }

      const fade = 1 - t * t;
      const spd = Math.hypot(vx[i], vy[i], vz[i]);
      const s = size[i] * (0.4 + 0.6 * fade);
      const len = s * (1.0 + Math.min(spd * 0.35, stretch));

      _dummyPos.set(px[i], py[i], pz[i]);
      if (spd > 0.01) {
        _velDir.set(vx[i] / spd, vy[i] / spd, vz[i] / spd);
        _dummyQuat.setFromUnitVectors(_forward, _velDir);
      } else {
        _dummyQuat.identity();
      }
      _dummyScale.set(s, s, len);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      instanced.setMatrixAt(i, _dummyMat);

      _tmpColor.setRGB(cr[i] * fade, cg[i] * fade, cb[i] * fade);
      instanced.setColorAt(i, _tmpColor);
    }

    aliveCount = alive;
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) {
      instanced.instanceColor.needsUpdate = true;
    }
  }

  // Khởi tạo khung hình đầu tiên ngay lập tức
  update(0.001);

  return {
    mesh: instanced,
    update,
    isFinished() {
      return aliveCount <= 0;
    },
    dispose() {
      instanced.removeFromParent();
      // InstancedMesh.dispose() chỉ giải phóng instanceMatrix/instanceColor của bản này,
      // không giải phóng sharedSparkGeo và sharedSparkMat.
      instanced.dispose();
    },
  };
}
