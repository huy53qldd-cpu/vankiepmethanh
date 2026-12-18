// src/vfx/effects/dong_nhan_chem.js
import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH, faceFixedCamera } from './_khoi/camera_facing.js';
import { createChemRongMesh } from './_khoi/chem_rong.js';

const BUDGET = { low: 30, mid: 80, high: 200 };

const GLINT_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const GLINT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float d = length(p);',
  '  if (d > 1.0) discard;',
  '  float core = 1.0 - smoothstep(0.0, 0.28, d);',
  '  float hRay = (1.0 - smoothstep(0.0, 0.14, abs(p.y))) * (1.0 - smoothstep(0.0, 0.98, abs(p.x)));',
  '  float vRay = (1.0 - smoothstep(0.0, 0.14, abs(p.x))) * (1.0 - smoothstep(0.0, 0.98, abs(p.y)));',
  '  float a = clamp(core * 0.95 + max(hRay, vRay) * 0.75, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlowColor, clamp(core + 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const ARC_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const DARK_SLASH_FRAG = [
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform float uSwing;',
  'uniform vec3 uBronze;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.001) discard;',
  '  float s = uSwing > 0.0 ? (1.0 - vUv.x) : vUv.x;',
  '  float head = uProgress;',
  '  float tail = max(0.0, head - 0.62);',
  '  float inArc = smoothstep(tail, tail + 0.24, s) * (1.0 - smoothstep(head - 0.08, head + 0.03, s));',
  '  float radMask = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));',
  '  float a = inArc * radMask * 0.35 * uOpacity;',
  '  if (a <= 0.005) discard;',
  '  gl_FragColor = vec4(uBronze, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const FAN_SWEEP_FRAG = [
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform float uSwing;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.001) discard;',
  '  float s = uSwing > 0.0 ? (1.0 - vUv.x) : vUv.x;',
  '  float reveal = 1.0 - smoothstep(max(0.0, uProgress - 0.08), uProgress + 0.02, s);',
  '  float tailFade = smoothstep(max(0.0, uProgress - 0.85), max(0.05, uProgress - 0.15), s);',
  '  float radMask = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));',
  '  float edgeBoost = smoothstep(0.7, 0.96, vUv.y) * 0.35;',
  '  float a = reveal * (0.45 + 0.55 * tailFade) * radMask * 0.25 * uOpacity;',
  '  if (a <= 0.005) discard;',
  '  vec3 col = mix(uPrimary, uGlowColor, edgeBoost);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const GOUGE_FRAG = [
  'uniform float uProgress;',
  'uniform float uHeat;',
  'uniform float uOpacity;',
  'uniform float uSwing;',
  'uniform vec3 uDark;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.001) discard;',
  '  float s = uSwing > 0.0 ? (1.0 - vUv.x) : vUv.x;',
  '  float reveal = 1.0 - smoothstep(max(0.0, uProgress - 0.06), uProgress + 0.02, s);',
  '  float endFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));',
  '  float centerDist = abs(vUv.y - 0.55);',
  '  float trench = 1.0 - smoothstep(0.12, 0.48, centerDist);',
  '  float ember = 1.0 - smoothstep(0.02, 0.22, centerDist);',
  '  float a = trench * reveal * endFade * 0.85 * uOpacity;',
  '  if (a <= 0.01) discard;',
  '  vec3 hot = mix(uPrimary, uGlowColor, clamp(uHeat * 0.85, 0.0, 1.0));',
  '  vec3 col = mix(uDark * 0.35, hot, clamp(ember * (0.35 + 0.65 * uHeat), 0.0, 1.0));',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SPARK_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SPARK_FRAG = [
  'uniform vec3 uHeadColor;',
  'uniform vec3 uTailColor;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  float yDist = abs(vUv.y * 2.0 - 1.0);',
  '  float taper = smoothstep(0.0, 0.85, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));',
  '  float core = 1.0 - smoothstep(0.0, max(0.08, taper), yDist);',
  '  float a = core * smoothstep(0.0, 0.18, vUv.x) * vAlpha;',
  '  if (a <= 0.005) discard;',
  '  vec3 col = mix(uTailColor, uHeadColor, smoothstep(0.25, 0.88, vUv.x));',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SLAG_VERT = [
  'varying vec3 vNormal;',
  'varying float vH;',
  'void main() {',
  '  vH = clamp(position.y, 0.0, 1.0);',
  '  vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SLAG_FRAG = [
  'uniform vec3 uDark;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform float uHeat;',
  'uniform float uOpacity;',
  'varying vec3 vNormal;',
  'varying float vH;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float lit = clamp(dot(normalize(vNormal), normalize(vec3(0.45, 0.85, 0.3))) * 0.5 + 0.5, 0.0, 1.0);',
  '  vec3 rock = mix(vec3(0.05, 0.03, 0.015), vec3(0.18, 0.11, 0.05), lit);',
  '  float tip = smoothstep(0.24, 0.96, vH);',
  '  vec3 ember = mix(vec3(0.98, 0.42, 0.06), mix(vec3(1.0, 0.82, 0.28), uPrimary, 0.45), tip);',
  '  vec3 col = mix(rock, ember, clamp((tip * 0.95 + 0.18) * uHeat, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedGlintGeo = null;
let sharedGlintMat = null;
let sharedDarkSlashMat = null;
let sharedFanMat = null;
let sharedGougeMat = null;
let sharedSparkGeo = null;
let sharedSparkMat = null;
let sharedSlagGeo = null;
let sharedSlagMat = null;

// Truc camera co dinh de chieu van toc tia lua thanh goc xoay tren man hinh
const _camQuat = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ')
);
const _camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(_camQuat);
const _camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(_camQuat);

function ensureShared() {
  if (!sharedGlintGeo) {
    sharedGlintGeo = new THREE.PlaneGeometry(1.15, 1.15);
    sharedGlintMat = new THREE.ShaderMaterial({
      vertexShader: GLINT_VERT,
      fragmentShader: GLINT_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }
  if (!sharedDarkSlashMat) {
    sharedDarkSlashMat = new THREE.ShaderMaterial({
      vertexShader: ARC_VERT,
      fragmentShader: DARK_SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uSwing: { value: 1 },
        uBronze: { value: new THREE.Color(0x5a3a12) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
  }
  if (!sharedFanMat) {
    sharedFanMat = new THREE.ShaderMaterial({
      vertexShader: ARC_VERT,
      fragmentShader: FAN_SWEEP_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uSwing: { value: 1 },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  if (!sharedGougeMat) {
    sharedGougeMat = new THREE.ShaderMaterial({
      vertexShader: ARC_VERT,
      fragmentShader: GOUGE_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uHeat: { value: 1 },
        uOpacity: { value: 0 },
        uSwing: { value: 1 },
        uDark: { value: new THREE.Color(0x6b5320) },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
  }
  if (!sharedSparkGeo) {
    sharedSparkGeo = new THREE.PlaneGeometry(1, 1);
    sharedSparkMat = new THREE.ShaderMaterial({
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      uniforms: {
        uHeadColor: { value: new THREE.Color(0xfffbe6) },
        uTailColor: { value: new THREE.Color(0xff7722) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }
  if (!sharedSlagGeo) {
    sharedSlagGeo = new THREE.ConeGeometry(0.24, 1.0, 5);
    sharedSlagGeo.translate(0, 0.42, 0);
    sharedSlagMat = new THREE.ShaderMaterial({
      vertexShader: SLAG_VERT,
      fragmentShader: SLAG_FRAG,
      uniforms: {
        uDark: { value: new THREE.Color(0x3a2812) },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uHeat: { value: 1 },
        uOpacity: { value: 1 }
      },
      transparent: false,
      depthWrite: true
    });
  }
}

function buildSectorGeo(innerR, outerR, angleRad, segments) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const uvs = [];
  const indices = [];
  const half = angleRad * 0.5;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const a = -half + u * angleRad;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    verts.push(ca * innerR, 0, sa * innerR);
    uvs.push(u, 0);
    verts.push(ca * outerR, 0, sa * outerR);
    uvs.push(u, 1);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2);
      indices.push(k + 1, k + 3, k + 2);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

const _dummy = new THREE.Object3D();
const _dir = new THREE.Vector3();
const _vel = new THREE.Vector3();

export default {
  id: 'dong_nhan_chem',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const sparkCount = BUDGET[quality] || BUDGET.mid;
    const origin = ctx.origin.clone();
    _dir.copy(ctx.direction || new THREE.Vector3(1, 0, 0));
    _dir.y = 0;
    if (_dir.lengthSq() < 0.0001) {
      _dir.set(1, 0, 0);
    } else {
      _dir.normalize();
    }
    const dir = _dir.clone();
    const baseYaw = Math.atan2(dir.z, dir.x);
    const angleDeg = ctx.angle || 120;
    const angleRad = THREE.MathUtils.degToRad(angleDeg);
    const range = ctx.range || ctx.radius || 4.0;
    const swing = ctx.swing === -1 ? -1 : 1;

    const timing = ctx.timing || { charge: 50, burst: 200, fade: 300 };
    const chargeMs = Math.max(20, timing.charge || 50);
    const burstMs = Math.max(60, timing.burst || 200);
    const fadeMs = Math.max(80, timing.fade || 300);
    const totalMs = chargeMs + burstMs + fadeMs;

    const palette = ctx.palette || {};
    const primaryCol = palette.primary || new THREE.Color(0xf4e3a8);
    const secondaryCol = palette.secondary || new THREE.Color(0xd9a441);
    const glowCol = palette.glow || new THREE.Color(0xfffbe6);
    const darkCol = palette.dark || new THREE.Color(0x6b5320);

    // 1. Chop loe sang luoi kiem o dung dau cung bat dau quet
    const glintMat = sharedGlintMat.clone();
    glintMat.uniforms.uPrimary.value.copy(primaryCol);
    glintMat.uniforms.uGlowColor.value.copy(glowCol);
    const glintMesh = new THREE.Mesh(sharedGlintGeo, glintMat);
    const startAng = baseYaw + swing * (angleRad * 0.5);
    glintMesh.position.set(
      origin.x + Math.cos(startAng) * (range * 0.82),
      origin.y + 1.08,
      origin.z + Math.sin(startAng) * (range * 0.82)
    );
    faceFixedCamera(glintMesh, 0);
    glintMesh.renderOrder = 26;
    scene.add(glintMesh);

    // 2. Vet chem chinh (nang cap len khoi chem_rong sac net co vien sang va duoi rach)
    const slashYaw = Math.atan2(dir.x, dir.z);
    const vetChem = createChemRongMesh(scene, {
      angleRad: angleRad,
      radius: range,
      width: 1.85,
      swing: swing,
      taper: 0.56,
      palette: { primary: primaryCol, secondary: secondaryCol, glow: glowCol, dark: darkCol },
      edgeBoost: 1.32,
      streakFreq: 11.0,
      additive: false,
      renderOrder: 22
    });
    vetChem.mesh.position.set(origin.x, origin.y + 1.0, origin.z);
    vetChem.mesh.rotation.set(0, slashYaw, -0.08 * swing);
    vetChem.mesh.visible = true;

    // 2b. Lop kiem khi 3D nghieng cheo +19 do giao nhau tao do day khong gian 3D
    const vetChemSub = createChemRongMesh(scene, {
      angleRad: angleRad * 0.96,
      radius: range * 1.04,
      width: 1.48,
      swing: swing,
      taper: 0.58,
      palette: { primary: secondaryCol, secondary: primaryCol, glow: glowCol, dark: darkCol },
      edgeBoost: 1.55,
      streakFreq: 14.0,
      additive: true,
      renderOrder: 23
    });
    vetChemSub.mesh.position.set(origin.x, origin.y + 1.16, origin.z);
    vetChemSub.mesh.rotation.set(0.16, slashYaw, 0.42 * swing);
    vetChemSub.mesh.visible = true;

    // 3. Dai sang mo quet kin hinh quat tu 1.0 m ra toi mep (opacity 0.25, chi trong nhip burst)
    const fanGeo = buildSectorGeo(1.0, range, angleRad, 28);
    const fanMat = sharedFanMat.clone();
    fanMat.uniforms.uSwing.value = swing;
    fanMat.uniforms.uPrimary.value.copy(primaryCol);
    fanMat.uniforms.uGlowColor.value.copy(glowCol);
    const fanMesh = new THREE.Mesh(fanGeo, fanMat);
    fanMesh.position.set(origin.x, origin.y + 0.94, origin.z);
    fanMesh.rotation.y = -baseYaw;
    fanMesh.renderOrder = 19;
    scene.add(fanMesh);

    // 4. Lop vet dong sam lot duoi (NormalBlending, nau dong 0x5a3a12, do mo 0.35, vien mem)
    const darkSlashGeo = buildSectorGeo(Math.max(1.2, range - 1.85), range * 0.99, angleRad, 28);
    const darkSlashMat = sharedDarkSlashMat.clone();
    darkSlashMat.uniforms.uSwing.value = swing;
    const darkSlashMesh = new THREE.Mesh(darkSlashGeo, darkSlashMat);
    darkSlashMesh.position.set(origin.x, origin.y + 0.86, origin.z);
    darkSlashMesh.rotation.y = -baseYaw;
    darkSlashMesh.renderOrder = 18;
    scene.add(darkSlashMesh);

    // 5. Vet cay sang tren mat dat theo cung ngoai
    const gougeGeo = buildSectorGeo(Math.max(0.5, range - 0.65), range, angleRad, 28);
    const gougeMat = sharedGougeMat.clone();
    gougeMat.uniforms.uSwing.value = swing;
    gougeMat.uniforms.uDark.value.copy(darkCol);
    gougeMat.uniforms.uPrimary.value.copy(primaryCol);
    gougeMat.uniforms.uGlowColor.value.copy(glowCol);
    const gougeMesh = new THREE.Mesh(gougeGeo, gougeMat);
    gougeMesh.position.set(origin.x, origin.y + 0.032, origin.z);
    gougeMesh.rotation.y = -baseYaw;
    gougeMesh.renderOrder = 14;
    scene.add(gougeMesh);

    // 5b. Gai da xi dong 3D troi doc cung cay dat (InstancedMesh 14 gai)
    const slagCount = quality === 'low' ? 8 : (quality === 'mid' ? 14 : 20);
    const slagMat = sharedSlagMat.clone();
    slagMat.uniforms.uDark.value.copy(darkCol);
    slagMat.uniforms.uPrimary.value.copy(primaryCol);
    slagMat.uniforms.uGlowColor.value.copy(glowCol);
    const slagMesh = new THREE.InstancedMesh(sharedSlagGeo, slagMat, slagCount);
    slagMesh.frustumCulled = false;
    slagMesh.renderOrder = 16;
    scene.add(slagMesh);
    const slagItems = [];
    for (let i = 0; i < slagCount; i++) {
      const u = (i + 0.5) / slagCount;
      const a = baseYaw + swing * (angleRad * 0.48 - u * angleRad * 0.96);
      const r = range * (0.87 + (i % 3) * 0.045);
      slagItems.push({
        u: u,
        x: origin.x + Math.cos(a) * r,
        z: origin.z + Math.sin(a) * r,
        ang: a,
        tilt: 0.36 + (i % 2) * 0.16,
        h: 0.88 + (i % 4) * 0.22,
        w: 0.96 + (i % 3) * 0.24
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      slagMesh.setMatrixAt(i, _dummy.matrix);
    }
    slagMesh.instanceMatrix.needsUpdate = true;

    // 6. Tia lua kim loai manh, tap trung o mui kiem, keo theo van toc
    const sparkGeo = sharedSparkGeo.clone();
    const sparkAlphaArr = new Float32Array(sparkCount);
    sparkGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(sparkAlphaArr, 1));
    const sparkMat = sharedSparkMat.clone();
    sparkMat.uniforms.uHeadColor.value.copy(glowCol);
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparkMesh.frustumCulled = false;
    sparkMesh.renderOrder = 24;
    scene.add(sparkMesh);

    const sparks = [];
    const maxSparkLife = Math.min(0.28, (burstMs + fadeMs) * 0.001 * 0.55);
    for (let i = 0; i < sparkCount; i++) {
      sparks.push({
        active: false,
        spawnAt: Math.pow(i / Math.max(1, sparkCount), 0.92),
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        width: 0.03 + Math.random() * 0.02,
        length: 0.2 + Math.random() * 0.4,
        age: 0,
        life: Math.max(0.09, maxSparkLife * (0.4 + Math.random() * 0.6))
      });
    }

    const maxSparkRadius = range + 0.45;
    let done = false;

    function spawnSpark(sp, progress) {
      sp.active = true;
      sp.age = 0;
      // Dong bo goc quet voi vet_chem: swing = 1 quet tu +half ve -half
      const a = baseYaw + swing * (angleRad * 0.5 - progress * angleRad) + (Math.random() - 0.5) * 0.08;
      const r = range * (0.82 + Math.random() * 0.17);
      sp.x = origin.x + Math.cos(a) * r;
      sp.y = origin.y + 0.65 + Math.random() * 0.5;
      sp.z = origin.z + Math.sin(a) * r;
      const tangAng = a - swing * (Math.PI * 0.5);
      const tangSpd = 3.8 + Math.random() * 4.4;
      const outSpd = 0.5 + Math.random() * 1.3;
      sp.vx = Math.cos(tangAng) * tangSpd + Math.cos(a) * outSpd;
      sp.vy = 0.8 + Math.random() * 2.4;
      sp.vz = Math.sin(tangAng) * tangSpd + Math.sin(a) * outSpd;
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          return { shake: 0.25 };
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (done) return;
        const safeDt = Math.min(dt, 0.05);
        let sweepP = 0;

        if (phase === 'charge') {
          const cp = Math.min(1, Math.max(0, tMs / chargeMs));
          glintMesh.visible = true;
          glintMat.uniforms.uOpacity.value = cp;
          glintMesh.scale.setScalar(0.5 + cp * 0.9);
          vetChem.uniforms.uOpacity.value = 0;
          vetChemSub.uniforms.uOpacity.value = 0;
          fanMat.uniforms.uOpacity.value = 0;
          darkSlashMat.uniforms.uOpacity.value = 0;
          gougeMat.uniforms.uOpacity.value = 0;
          slagMesh.visible = false;
        } else if (phase === 'burst') {
          const bp = Math.min(1, Math.max(0, (tMs - chargeMs) / burstMs));
          sweepP = bp;
          const glintFade = Math.max(0, 1.0 - bp * 3.5);
          glintMesh.visible = glintFade > 0.01;
          glintMat.uniforms.uOpacity.value = glintFade;

          const easeOut = 1.0 - Math.pow(1.0 - bp, 2.3);
          vetChem.uniforms.uHead.value = easeOut * 1.14;
          vetChem.uniforms.uTail.value = Math.max(0, (bp - 0.62) * 0.35);
          vetChem.uniforms.uErode.value = 0;
          vetChem.uniforms.uOpacity.value = Math.min(1, bp * 5.0);

          vetChemSub.uniforms.uHead.value = Math.min(1.16, easeOut * 1.18);
          vetChemSub.uniforms.uTail.value = Math.max(0, (bp - 0.54) * 0.42);
          vetChemSub.uniforms.uErode.value = 0;
          vetChemSub.uniforms.uOpacity.value = Math.min(0.88, bp * 4.5);

          fanMesh.visible = true;
          fanMat.uniforms.uProgress.value = bp;
          fanMat.uniforms.uOpacity.value = Math.sin(bp * Math.PI);

          const delayed = Math.max(0, Math.min(1, (bp - 0.1) / 0.9));
          darkSlashMat.uniforms.uProgress.value = delayed;
          darkSlashMat.uniforms.uOpacity.value = delayed > 0 ? Math.min(1, delayed * 4.0) : 0;

          gougeMat.uniforms.uProgress.value = bp;
          gougeMat.uniforms.uHeat.value = 1.0;
          gougeMat.uniforms.uOpacity.value = 1.0;

          slagMesh.visible = true;
          slagMat.uniforms.uHeat.value = 1.0;
          slagMat.uniforms.uOpacity.value = 1.0;
          for (let i = 0; i < slagCount; i++) {
            const sl = slagItems[i];
            const local = Math.min(1, Math.max(0, (bp - sl.u * 0.78) / 0.22));
            const pop = local <= 0 ? 0.0001 : Math.sin(Math.min(1, local) * Math.PI * 0.5);
            _dummy.position.set(sl.x, origin.y - 0.05, sl.z);
            _dummy.rotation.set(Math.sin(sl.ang) * sl.tilt, -sl.ang, -Math.cos(sl.ang) * sl.tilt);
            _dummy.scale.set(sl.w * pop, Math.max(0.0001, sl.h * pop), sl.w * pop);
            _dummy.updateMatrix();
            slagMesh.setMatrixAt(i, _dummy.matrix);
          }
          slagMesh.instanceMatrix.needsUpdate = true;
        } else if (phase === 'fade') {
          const fp = Math.min(1, Math.max(0, (tMs - chargeMs - burstMs) / fadeMs));
          const inv = 1.0 - fp;
          sweepP = 1.0;
          glintMesh.visible = false;
          fanMesh.visible = false;

          vetChem.uniforms.uHead.value = 1.15;
          vetChem.uniforms.uTail.value = 0.14 + fp * 1.02;
          vetChem.uniforms.uErode.value = fp * 1.05;
          vetChem.uniforms.uOpacity.value = inv * inv;

          vetChemSub.uniforms.uHead.value = 1.16;
          vetChemSub.uniforms.uTail.value = 0.18 + fp * 1.02;
          vetChemSub.uniforms.uErode.value = fp * 1.1;
          vetChemSub.uniforms.uOpacity.value = inv * inv * 0.85;

          darkSlashMat.uniforms.uProgress.value = 1.0;
          darkSlashMat.uniforms.uOpacity.value = inv;

          gougeMat.uniforms.uProgress.value = 1.0;
          gougeMat.uniforms.uHeat.value = inv * inv;
          gougeMat.uniforms.uOpacity.value = inv;

          slagMat.uniforms.uHeat.value = 0.45 + 0.55 * inv;
          slagMat.uniforms.uOpacity.value = 1.0;
          for (let i = 0; i < slagCount; i++) {
            const sl = slagItems[i];
            const sink = Math.max(0, 1.0 - Math.max(0, (fp - 0.14) / 0.80));
            if (sink <= 0.02) {
              _dummy.position.set(0, -50, 0);
              _dummy.scale.setScalar(0.0001);
            } else {
              _dummy.position.set(sl.x, origin.y - 0.05 - (1.0 - sink) * 0.45, sl.z);
              _dummy.rotation.set(Math.sin(sl.ang) * sl.tilt, -sl.ang, -Math.cos(sl.ang) * sl.tilt);
              _dummy.scale.set(sl.w * (0.7 + 0.3 * sink), sl.h * sink, sl.w * (0.7 + 0.3 * sink));
            }
            _dummy.updateMatrix();
            slagMesh.setMatrixAt(i, _dummy.matrix);
          }
          slagMesh.instanceMatrix.needsUpdate = true;

          if (tMs >= totalMs) {
            done = true;
          }
        }

        vetChem.uniforms.uTime.value += safeDt;
        vetChemSub.uniforms.uTime.value += safeDt;

        const sparkAttr = sparkGeo.getAttribute('aAlpha');
        const gravity = 10.5;
        for (let i = 0; i < sparkCount; i++) {
          const sp = sparks[i];
          if (!sp.active && phase === 'burst' && sweepP >= sp.spawnAt) {
            spawnSpark(sp, sp.spawnAt);
          }
          if (!sp.active || sp.age >= sp.life) {
            sparkAlphaArr[i] = 0;
            _dummy.scale.setScalar(0.0001);
            _dummy.updateMatrix();
            sparkMesh.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          sp.age += safeDt;
          sp.vy -= gravity * safeDt;
          sp.x += sp.vx * safeDt;
          sp.y = Math.max(origin.y + 0.04, sp.y + sp.vy * safeDt);
          sp.z += sp.vz * safeDt;

          const dx = sp.x - origin.x;
          const dz = sp.z - origin.z;
          const distSq = dx * dx + dz * dz;
          if (distSq > maxSparkRadius * maxSparkRadius) {
            const invDist = maxSparkRadius / Math.sqrt(distSq);
            sp.x = origin.x + dx * invDist;
            sp.z = origin.z + dz * invDist;
          }

          const u = Math.min(1, sp.age / sp.life);
          sparkAlphaArr[i] = (1.0 - u) * (1.0 - u);

          _vel.set(sp.vx, sp.vy, sp.vz);
          const vxScreen = _vel.dot(_camRight);
          const vyScreen = _vel.dot(_camUp);
          const roll = Math.atan2(vyScreen, vxScreen);

          _dummy.position.set(sp.x, sp.y, sp.z);
          faceFixedCamera(_dummy, roll);
          const lenScale = sp.length * (1.0 - u * 0.45);
          _dummy.scale.set(lenScale, sp.width, 1);
          _dummy.updateMatrix();
          sparkMesh.setMatrixAt(i, _dummy.matrix);
        }
        sparkAttr.needsUpdate = true;
        sparkMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(glintMesh);
        glintMat.dispose();
        vetChem.dispose();
        vetChemSub.dispose();
        scene.remove(fanMesh);
        fanGeo.dispose();
        fanMat.dispose();
        scene.remove(darkSlashMesh);
        darkSlashGeo.dispose();
        darkSlashMat.dispose();
        scene.remove(gougeMesh);
        gougeGeo.dispose();
        gougeMat.dispose();
        scene.remove(slagMesh); slagMesh.dispose();
        slagMat.dispose();
        scene.remove(sparkMesh); sparkMesh.dispose();
        sparkGeo.dispose();
        sparkMat.dispose();
      }
    };
  }
};
