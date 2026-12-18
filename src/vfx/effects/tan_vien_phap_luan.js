// src/vfx/effects/tan_vien_phap_luan.js
// Pháp Luân Lôi Điện 3D xoay lơ lửng sau lưng Đại Boss Cự Thần Lôi Ấn (Map 10 Đỉnh Đầu Rồng Tản Viên):
// - Vành Pháp Luân đồng đen viền hoàng kim 3D (TorusGeometry) + đĩa cổ ngữ Trống Đồng xoay ngược chiều + 8 Mũi Kim Cang Chử 3D (InstancedMesh) + hồ quang sét giật quanh vành.

import * as THREE from 'three';

const SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const WHEEL_DISC_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0 || r < 0.24) discard;',
  '  float a = atan(p.y, p.x);',
  '  float rot1 = a + uTime * 1.35;',
  '  float rot2 = a - uTime * 2.1;',
  '  float outerBand = smoothstep(0.76, 0.80, r) * (1.0 - smoothstep(0.92, 0.96, r));',
  '  float innerBand = smoothstep(0.38, 0.42, r) * (1.0 - smoothstep(0.46, 0.50, r));',
  '  float runes = step(0.18, sin(rot1 * 16.0)) * smoothstep(0.80, 0.83, r) * (1.0 - smoothstep(0.88, 0.91, r));',
  '  float spokes12 = pow(abs(cos(rot1 * 6.0)), 14.0) * smoothstep(0.38, 0.46, r) * (1.0 - smoothstep(0.78, 0.84, r));',
  '  // Tia hồ quang sét giật chạy quanh vành Pháp Luân',
  '  float arcJitter = sin(rot2 * 7.0 + sin(rot2 * 19.0 + uTime * 22.0) * 1.4);',
  '  float arcR = 0.64 + arcJitter * 0.11;',
  '  float lightning = exp(-abs(r - arcR) * 34.0) * step(0.15, sin(rot2 * 3.0 + uTime * 9.0));',
  '',
  '  float darkMask = (outerBand * 0.85 + innerBand * 0.65) * uOpacity;',
  '  float hotMask = (runes * 0.95 + spokes12 * 0.82 + lightning * 1.25 + innerBand * 0.55) * uOpacity;',
  '  float alpha = clamp(max(darkMask * 0.78, min(1.0, hotMask * 0.85)), 0.0, 0.95);',
  '  if (alpha < 0.01) discard;',
  '  vec3 darkCol = uDark * 0.45;',
  '  vec3 hotCol = mix(uPrimary, uGlow * 1.25, clamp(lightning * 0.85 + runes * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkCol * darkMask + hotCol * hotMask, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const VAJRA_VERT = [
  'varying vec3 vNorm;',
  'varying float vY;',
  'void main() {',
  '  vNorm = normalize(mat3(instanceMatrix) * normal);',
  '  vY = position.y;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const VAJRA_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec3 vNorm;',
  'varying float vY;',
  'void main() {',
  '  float lit = clamp(dot(normalize(vNorm), normalize(vec3(0.4, 0.85, 0.4))) * 0.5 + 0.5, 0.0, 1.0);',
  '  float tip = smoothstep(0.05, 0.48, vY);',
  '  float pulse = 0.78 + 0.22 * sin(uTime * 8.0 + vY * 10.0);',
  '  vec3 base = mix(uDark * 0.55, uPrimary, smoothstep(0.18, 0.82, lit));',
  '  vec3 col = mix(base, uGlow * 1.2, tip * 0.78 * pulse);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

let _torusGeo = null;
let _discGeo = null;
let _vajraGeo = null;
let _baseDiscMat = null;
let _baseRingMat = null;
let _baseVajraMat = null;

function ensureShared() {
  if (_torusGeo) return;
  _torusGeo = new THREE.TorusGeometry(1.0, 0.055, 10, 36);
  _discGeo = new THREE.PlaneGeometry(2.35, 2.35);

  // Mũi chùy kim cang 3D hai đầu nhọn
  const top = new THREE.ConeGeometry(0.095, 0.52, 6);
  top.translate(0, 0.26, 0);
  _vajraGeo = top;

  _baseRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xd8a23c),
    emissive: new THREE.Color(0x5a3608),
    metalness: 0.72,
    roughness: 0.32,
    transparent: true,
    opacity: 1,
  });

  _baseDiscMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: WHEEL_DISC_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffbe3b) },
      uGlow: { value: new THREE.Color(0xb8f4ff) },
      uDark: { value: new THREE.Color(0x1c1208) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  _baseVajraMat = new THREE.ShaderMaterial({
    vertexShader: VAJRA_VERT,
    fragmentShader: VAJRA_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffbe3b) },
      uGlow: { value: new THREE.Color(0xd8f8ff) },
      uDark: { value: new THREE.Color(0x26180a) },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
  });
}

const _dummy = new THREE.Object3D();
const _dir = new THREE.Vector3();

export default {
  id: 'tan_vien_phap_luan',
  budget: { low: 10, mid: 18, high: 28 },

  create(ctx) {
    ensureShared();
    const { scene, palette, timing } = ctx;
    const R = ctx.radius || 1.5;
    const H = ctx.range || 4.8;
    const wheelScale = Math.min(1.22, Math.max(0.88, R * 0.78));

    const root = new THREE.Group();
    scene.add(root);

    const wheelGroup = new THREE.Group();
    wheelGroup.scale.setScalar(wheelScale);
    root.add(wheelGroup);

    const ringMat = _baseRingMat.clone();
    const ringMesh = new THREE.Mesh(_torusGeo, ringMat);
    ringMesh.renderOrder = 22;
    wheelGroup.add(ringMesh);

    const innerRing = new THREE.Mesh(_torusGeo, ringMat);
    innerRing.scale.setScalar(0.52);
    innerRing.renderOrder = 22;
    wheelGroup.add(innerRing);

    const discMat = _baseDiscMat.clone();
    if (palette?.primary) discMat.uniforms.uPrimary.value.copy(palette.primary);
    const discMesh = new THREE.Mesh(_discGeo, discMat);
    discMesh.renderOrder = 23;
    wheelGroup.add(discMesh);

    const spikeCount = 8;
    const vajraMat = _baseVajraMat.clone();
    if (palette?.primary) vajraMat.uniforms.uPrimary.value.copy(palette.primary);
    const vajraMesh = new THREE.InstancedMesh(_vajraGeo, vajraMat, spikeCount);
    vajraMesh.frustumCulled = false;
    vajraMesh.renderOrder = 24;
    wheelGroup.add(vajraMesh);

    const chargeSec = Math.max(0.05, (timing?.charge ?? 450) / 1000);
    const fadeSec = Math.max(0.05, (timing?.fade ?? 450) / 1000);

    let time = 0;
    let phaseT = 0;
    let curPhase = 'charge';
    let done = false;
    let disposed = false;

    return {
      onPhase(p) {
        curPhase = p;
        phaseT = 0;
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        if (phase !== curPhase) {
          curPhase = phase;
          phaseT = 0;
        }
        time += dt;
        phaseT += dt;

        let op = 1.0;
        if (curPhase === 'charge') op = Math.min(1, phaseT / chargeSec);
        else if (curPhase === 'fade') {
          op = Math.max(0, 1 - phaseT / fadeSec);
          if (phaseT >= fadeSec) done = true;
        }

        if (ctx.direction && ctx.direction.lengthSq() > 1e-4) _dir.copy(ctx.direction).normalize();
        else _dir.set(0, 0, 1);

        // Treo Pháp Luân gọn gàng sau vai Cự Thần Lôi Ấn (không vướng kiếm, không đâm lên thanh máu đỉnh màn hình)
        const backDist = R * 0.74;
        root.position.set(
          ctx.origin.x - _dir.x * backDist,
          (ctx.origin.y || 0) + H * 0.56 + Math.sin(time * 2.4) * 0.07,
          ctx.origin.z - _dir.z * backDist,
        );
        root.rotation.y = Math.atan2(_dir.x, _dir.z);

        ringMesh.rotation.z = time * 0.95;
        innerRing.rotation.z = -time * 1.65;
        ringMat.opacity = op;
        discMat.uniforms.uTime.value = time;
        discMat.uniforms.uOpacity.value = op * 0.94;
        vajraMat.uniforms.uTime.value = time;
        vajraMat.uniforms.uOpacity.value = op;

        const sc = wheelScale * (0.65 + 0.35 * op);
        wheelGroup.scale.setScalar(sc);

        for (let i = 0; i < spikeCount; i++) {
          const ang = (i / spikeCount) * Math.PI * 2 + time * 0.95;
          const pulseOut = 1.04 + 0.06 * Math.sin(time * 5.0 + i * 1.5);
          _dummy.position.set(Math.cos(ang) * pulseOut, Math.sin(ang) * pulseOut, 0);
          _dummy.rotation.set(0, 0, ang - Math.PI * 0.5);
          _dummy.scale.setScalar(1.0);
          _dummy.updateMatrix();
          vajraMesh.setMatrixAt(i, _dummy.matrix);
        }
        vajraMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        vajraMesh.dispose();
        ringMat.dispose();
        discMat.dispose();
        vajraMat.dispose();
      },
    };
  },
};
