// src/vfx/effects/_khoi/toe_hat.js
// Khoi hat toe tia nang luong the he moi (Pool InstancedMesh dung chung):
// - Thay tam giac phang bet mau cu bang Luoi Tia Cheo 3D (Crossed Dual-Fin Spark) nhin ro tu moi goc 3D.
// - Shader rieng co Nhan Nong Ruc o dau mui tia + Duoi Keo Muot + Quang Mau Nguyen To mem min, 0 canh cung.

import * as THREE from 'three';

const SPARK_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.75, 0.35);',
  '  #endif',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SPARK_FRAG = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  // vUv.y: 0.0 = duoi tia, 1.0 = dau mui tia; vUv.x: 0..1 be ngang',
  '  float across = abs(vUv.x * 2.0 - 1.0);',
  '  float along = vUv.y;',
  '  // Dau mui tia thon nhon o 0.78..1.0, duoi vuot manh mem ve 0.0',
  '  float widthProfile = sin(clamp(along, 0.0, 1.0) * 3.14159265);',
  '  widthProfile = pow(max(0.001, widthProfile), 0.62) * mix(0.45, 1.0, smoothstep(0.0, 0.72, along));',
  '  float normAcross = across / max(0.06, widthProfile);',
  '  if (normAcross > 1.0) discard;',
  '',
  '  float core = exp(-normAcross * normAcross * 14.0) * smoothstep(0.08, 0.78, along) * (1.0 - smoothstep(0.90, 1.0, along));',
  '  float glow = exp(-normAcross * normAcross * 3.6) * smoothstep(0.0, 0.35, along) * (1.0 - smoothstep(0.86, 1.0, along));',
  '  float alpha = clamp(glow * 0.82 + core * 0.98, 0.0, 1.0);',
  '  if (alpha < 0.012) discard;',
  '',
  '  // vColor da nhan san he so fade; day nhan sang o tam tia nhung giu nguyen sac do nguyen to o ria',
  '  float mag = max(vColor.r, max(vColor.g, vColor.b));',
  '  vec3 hotWhite = vec3(1.0, 0.97, 0.90) * mag * 1.35;',
  '  vec3 col = mix(vColor * 1.22, hotWhite, clamp(core * 0.76, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// 2 mat phang giao nhau chu thap quanh truc +Z (4 tam giac): bay huong nao cung thay day dan, khong bao gio bi nghieng mong!
function createCrossedSparkGeometry() {
  const hw = 0.36;
  const positions = new Float32Array([
    // Mat XZ (nam ngang)
    -hw, 0, -0.5,   hw, 0, -0.5,   hw, 0, 0.5,  -hw, 0, 0.5,
    // Mat YZ (dung doc)
    0, -hw, -0.5,   0,  hw, -0.5,  0,  hw, 0.5,   0, -hw, 0.5
  ]);
  const uvs = new Float32Array([
    0, 0,  1, 0,  1, 1,  0, 1,
    0, 0,  1, 0,  1, 1,  0, 1
  ]);
  const indices = [
    0, 1, 2,  0, 2, 3,
    4, 5, 6,  4, 6, 7
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

const sharedSparkGeo = createCrossedSparkGeometry();
const sharedSparkMat = new THREE.ShaderMaterial({
  vertexShader: SPARK_VERT,
  fragmentShader: SPARK_FRAG,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide
});

const BUCKETS = [16, 40, 96, 192];
const MAX_POOL_PER_BUCKET = 12;
const _pools = new Map(BUCKETS.map(function (b) { return [b, []]; }));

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
  instanced.renderOrder = 24;
  _tmpColor.setRGB(0, 0, 0);
  for (let i = 0; i < cap; i++) instanced.setColorAt(i, _tmpColor);
  return {
    cap: cap,
    instanced: instanced,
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
    cb: new Float32Array(cap)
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

export function createToeHat(scene, opts) {
  const cfg = opts || {};
  const origin = cfg.origin || new THREE.Vector3();
  const direction = cfg.direction || new THREE.Vector3(0, 0, 1);
  const count = cfg.count !== undefined ? cfg.count : 16;
  const spreadAngle = cfg.spreadAngle !== undefined ? cfg.spreadAngle : 60;
  const verticalSpread = cfg.verticalSpread !== undefined ? cfg.verticalSpread : 35;
  const speedMin = cfg.speedMin !== undefined ? cfg.speedMin : 3.0;
  const speedMax = cfg.speedMax !== undefined ? cfg.speedMax : 7.0;
  const gravity = cfg.gravity !== undefined ? cfg.gravity : 9.8;
  const drag = cfg.drag !== undefined ? cfg.drag : 2.2;
  const sizeMin = cfg.sizeMin !== undefined ? cfg.sizeMin : 0.08;
  const sizeMax = cfg.sizeMax !== undefined ? cfg.sizeMax : 0.16;
  const stretch = cfg.stretch !== undefined ? cfg.stretch : 2.8;
  const lifeMin = cfg.lifeMin !== undefined ? cfg.lifeMin : 0.14;
  const lifeMax = cfg.lifeMax !== undefined ? cfg.lifeMax : 0.28;
  const coreColor = cfg.coreColor;
  const color = cfg.color;
  const spawnRadius = cfg.spawnRadius !== undefined ? cfg.spawnRadius : 0.04;

  const safeCount = Math.max(1, Math.floor(count));
  const cap = pickBucket(safeCount);
  const slot = acquireSlot(cap);
  const instanced = slot.instanced;
  const px = slot.px, py = slot.py, pz = slot.pz;
  const vx = slot.vx, vy = slot.vy, vz = slot.vz;
  const age = slot.age, maxLife = slot.maxLife, size = slot.size;
  const cr = slot.cr, cg = slot.cg, cb = slot.cb;

  instanced.count = safeCount;
  instanced.visible = true;

  const baseYaw = Math.atan2(direction.x, direction.z);
  const halfSpread = THREE.MathUtils.degToRad(spreadAngle * 0.5);
  const halfVert = THREE.MathUtils.degToRad(verticalSpread * 0.5);

  const colA = color || coreColor || _tmpColor.setRGB(1, 0.7, 0.3);
  const colB = coreColor || color || _tmpColor.setRGB(1, 0.9, 0.6);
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

    // Giu 70% sac mau nguyen to dam (color), chi pha nhe 30% coreColor de khong bac trang
    const mixT = Math.random() * 0.34;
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
        vy[i] *= -0.32;
      }

      const fade = 1.0 - t * t;
      const spd = Math.hypot(vx[i], vy[i], vz[i]);
      const s = size[i] * (0.48 + 0.52 * fade);
      const len = s * (1.25 + Math.min(spd * 0.45, stretch * 1.25));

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
    update: update,
    isFinished: function () {
      return aliveCount <= 0;
    },
    dispose: function () {
      if (disposed) return;
      disposed = true;
      releaseSlot(slot);
    }
  };
}
