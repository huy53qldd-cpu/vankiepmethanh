// src/vfx/effects/_khoi/toe_hat.js
// Khối dùng chung: tóe tia / hạt có tham số, tối ưu bằng Pool InstancedMesh dùng chung geometry & material
// để khi đánh bầy 10–12 quái không phải tạo/hủy VBO hay cấp phát Float32Array liên tục mỗi khung hình.

import * as THREE from 'three';

function createDiamondSparkGeometry() {
  const positions = new Float32Array([
    0, 0, 0.5,
    0.18, 0, 0,
    0, 0, -0.5,
    -0.18, 0, 0,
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

const BUCKETS = [16, 40, 96, 192];
const MAX_POOL_PER_BUCKET = 10;
const _pools = new Map(BUCKETS.map((b) => [b, []]));

const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _velDir = new THREE.Vector3();
const _forward = new THREE.Vector3(0, 0, 1);
const _tmpColor = new THREE.Color();

function pickBucket(n) {
  for (let i = 0; i < BUCKETS.length; i++) {
    if (n <= BUCKETS[i]) return BUCKETS[i];
  }
  return n;
}

function acquireSlot(cap) {
  const list = _pools.get(cap);
  if (list && list.length > 0) return list.pop();
  const instanced = new THREE.InstancedMesh(sharedSparkGeo, sharedSparkMat, cap);
  instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instanced.frustumCulled = false;
  // Khởi tạo sẵn buffer màu instance một lần duy nhất
  _tmpColor.setRGB(0, 0, 0);
  for (let i = 0; i < cap; i++) instanced.setColorAt(i, _tmpColor);
  return {
    cap,
    instanced,
    px: new Float32Array(cap),
    py: new Float32Array(cap),
    pz: new Float32Array(cap),
    vx: new Float32Array(cap),
    vy: new Float32Array(cap),
    vz: new Float32Array(cap),
    age: new Float32Array(cap),
    maxLife: new Float32Array(cap),
    size: new Float32Array(cap),
    cr: new Float32Array(cap),
    cg: new Float32Array(cap),
    cb: new Float32Array(cap),
  };
}

function releaseSlot(slot) {
  slot.instanced.removeFromParent();
  const list = _pools.get(slot.cap);
  if (list && list.length < MAX_POOL_PER_BUCKET) {
    list.push(slot);
  } else {
    slot.instanced.dispose();
  }
}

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
  const cap = pickBucket(safeCount);
  const slot = acquireSlot(cap);
  const { instanced, px, py, pz, vx, vy, vz, age, maxLife, size, cr, cg, cb } = slot;
  instanced.count = safeCount;
  instanced.visible = true;

  const baseYaw = Math.atan2(direction.x, direction.z);
  const halfSpread = THREE.MathUtils.degToRad(spreadAngle * 0.5);
  const halfVert = THREE.MathUtils.degToRad(verticalSpread * 0.5);

  const colA = coreColor || color || _tmpColor.setRGB(1, 1, 1);
  const colB = color || coreColor || _tmpColor.setRGB(1, 1, 1);
  const ar = colA.r, ag = colA.g, ab = colA.b;
  const br = colB.r, bg = colB.g, bb = colB.b;

  for (let i = 0; i < safeCount; i++) {
    const yaw = baseYaw + (Math.random() * 2 - 1) * halfSpread;
    const pitch = (Math.random() * 2 - 1) * halfVert + 0.18;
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

    const mixT = Math.random();
    const r = ar + (br - ar) * mixT;
    const g = ag + (bg - ag) * mixT;
    const b = ab + (bb - ab) * mixT;
    cr[i] = r;
    cg[i] = g;
    cb[i] = b;
    _tmpColor.setRGB(r, g, b);
    instanced.setColorAt(i, _tmpColor);
  }

  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

  scene.add(instanced);
  let aliveCount = safeCount;
  let disposed = false;

  function update(dt) {
    if (disposed || aliveCount <= 0) return;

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
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }

  update(0.001);

  return {
    mesh: instanced,
    update,
    isFinished() {
      return aliveCount <= 0;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      releaseSlot(slot);
    },
  };
}
