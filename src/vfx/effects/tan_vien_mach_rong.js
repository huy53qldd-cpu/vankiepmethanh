// src/vfx/effects/tan_vien_mach_rong.js
// Sóng Nứt Mạch Rồng Dung Nham 3D (Tuyệt kỹ dậm chấn đỉnh của Đại Boss Cự Thần Lôi Ấn Map 10):
// - Nền đá đen bazan Sọ Rồng nứt toác thành mạng Mạch Rồng dung nham hoàng kim - chu sa (tương phản tối sắc nét).
// - 24 Trụ Đá Bazan Rạn Lửa 3D (InstancedMesh hình lăng trụ vát nhọn thật) trồi bật nối tiếp từ tâm ra rìa 5.2m.
// - Vòm sóng xung kích lôi-hỏa 3D (CylinderGeometry) bung tỏa kèm đá vụn nảy trên mặt sàn.

import * as THREE from 'three';

const SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const DRAGON_VEIN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uHeat;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0 || r > uProgress + 0.04) discard;',
  '  float reveal = 1.0 - smoothstep(max(0.0, uProgress - 0.08), uProgress + 0.04, r);',
  '  if (reveal <= 0.005) discard;',
  '  float a = atan(p.y, p.x);',
  '  // 8 nhánh Long Mạch chính uốn khúc tia sét từ tâm tỏa ra (tối ưu fill-rate 60 FPS)',
  '  float zig1 = sin(r * 16.0 - uTime * 3.0) * 0.14;',
  '  float branch8 = abs(sin((a + zig1) * 4.0));',
  '  float mainVein = 1.0 - smoothstep(0.0, 0.18 * (1.15 - r * 0.55), branch8);',
  '  float rimRing = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.93, 0.99, r));',
  '  float charScorch = (1.0 - smoothstep(0.15, 0.96, r)) * 0.78;',
  '',
  '  float hot = clamp((mainVein * 1.15 + rimRing * 0.92) * uHeat, 0.0, 1.25);',
  '  float alpha = clamp(max(charScorch, min(1.0, hot * 0.95)) * reveal * uOpacity, 0.0, 0.96);',
  '  if (alpha < 0.01) discard;',
  '  vec3 basalt = vec3(0.04, 0.025, 0.02);',
  '  vec3 magma = mix(vec3(0.92, 0.24, 0.03), vec3(1.0, 0.68, 0.14), clamp(hot * 0.78, 0.0, 1.0));',
  '  magma = mix(magma, vec3(1.0, 0.95, 0.72), clamp(mainVein * uHeat * 0.65, 0.0, 1.0));',
  '  vec3 col = mix(basalt, magma, clamp(hot, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const SPIKE_VERT = [
  'varying vec3 vNorm;',
  'varying vec3 vLocal;',
  'varying float vH;',
  'void main() {',
  '  vLocal = position;',
  '  vNorm = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  vH = clamp(position.y, 0.0, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const SPIKE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uHeat;',
  'uniform float uOpacity;',
  'varying vec3 vNorm;',
  'varying vec3 vLocal;',
  'varying float vH;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float ndl = clamp(dot(normalize(vNorm), normalize(vec3(0.45, 0.85, 0.35))) * 0.5 + 0.5, 0.0, 1.0);',
  '  // Đá Hắc Diện Thạch (Obsidian) đen sẫm tương phản mạnh với gân dung nham đỏ cam - hoàng kim',
  '  vec3 obsidian = mix(vec3(0.035, 0.024, 0.02), vec3(0.13, 0.085, 0.06), ndl);',
  '  float ang = atan(vLocal.z, vLocal.x);',
  '  float ridgeVein = pow(abs(sin(ang * 2.5 + vH * 4.5)), 6.0) * (1.0 - smoothstep(0.75, 1.0, vH));',
  '  float baseMagma = (1.0 - smoothstep(0.0, 0.52, vH));',
  '  float tipGlow = smoothstep(0.68, 0.99, vH) * 0.65;',
  '  float veinMask = clamp((baseMagma * 0.95 + ridgeVein * 0.92 + tipGlow) * uHeat, 0.0, 1.0);',
  '  vec3 lavaOrange = vec3(0.98, 0.32, 0.04);',
  '  vec3 lavaGold = mix(vec3(1.0, 0.76, 0.22), uPrimary, 0.35);',
  '  vec3 hotCol = mix(lavaOrange, lavaGold, clamp(veinMask * 0.85 + tipGlow, 0.0, 1.0));',
  '  vec3 col = mix(obsidian, hotCol, veinMask);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const DOME_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.01) discard;',
  '  float y = vUv.y;',
  '  if (y > 0.85) discard;',
  '  float ang = vUv.x * 6.2831853;',
  '  float s = 0.5 + 0.5 * sin(ang * 8.0 + y * 10.0 - uTime * 18.0);',
  '  float bolt = s * s * s * s;',
  '  float rim = (1.0 - smoothstep(0.0, 0.28, y)) * 0.72;',
  '  float vFade = 1.0 - smoothstep(0.22, 0.85, y);',
  '  float mask = (bolt * 0.9 + rim) * vFade;',
  '  float alpha = clamp(mask * uOpacity, 0.0, 0.86);',
  '  if (alpha < 0.015) discard;',
  '  vec3 col = mix(vec3(1.0, 0.45, 0.08), uPrimary, clamp(bolt * 0.85, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

let _groundGeo = null;
let _spikeGeo = null;
let _domeGeo = null;
let _baseGroundMat = null;
let _baseSpikeMat = null;
let _baseDomeMat = null;

function buildJaggedBasaltSpike() {
  const geo = new THREE.CylinderGeometry(0.06, 0.34, 1.0, 5, 2, false);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const asym = 0.82 + 0.28 * Math.sin(a * 2.0 + 0.6);
    pos.setX(i, x * asym + y * 0.14);
    pos.setZ(i, z * asym - y * 0.08);
  }
  geo.computeVertexNormals();
  return geo;
}

function ensureShared() {
  if (_groundGeo) return;
  _groundGeo = new THREE.PlaneGeometry(2, 2);
  _groundGeo.rotateX(-Math.PI / 2);
  _spikeGeo = buildJaggedBasaltSpike();
  _domeGeo = new THREE.CylinderGeometry(1.04, 0.96, 1.0, 28, 1, true);
  _domeGeo.translate(0, 0.5, 0);

  _baseGroundMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: DRAGON_VEIN_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff9a28) },
      uGlow: { value: new THREE.Color(0xfff4c2) },
      uProgress: { value: 0 },
      uHeat: { value: 1 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  _baseSpikeMat = new THREE.ShaderMaterial({
    vertexShader: SPIKE_VERT,
    fragmentShader: SPIKE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff8c22) },
      uGlow: { value: new THREE.Color(0xfff2be) },
      uHeat: { value: 1 },
      uOpacity: { value: 1 },
    },
    transparent: false,
    depthWrite: true,
  });

  _baseDomeMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: DOME_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffb838) },
      uGlow: { value: new THREE.Color(0xd8f8ff) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

const _dummy = new THREE.Object3D();

export default {
  id: 'tan_vien_mach_rong',
  budget: { low: 20, mid: 36, high: 56 },

  create(ctx) {
    ensureShared();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const radius = ctx.radius || 5.0;
    const origin = ctx.origin.clone();

    const chargeMs = Math.max(20, timing?.charge ?? 60);
    const burstMs = Math.max(100, timing?.burst ?? 340);
    const fadeMs = Math.max(150, timing?.fade ?? 680);
    const totalMs = chargeMs + burstMs + fadeMs;

    const root = new THREE.Group();
    root.position.copy(origin);
    scene.add(root);

    const groundMat = _baseGroundMat.clone();
    if (palette?.primary) groundMat.uniforms.uPrimary.value.copy(palette.primary);
    if (palette?.glow) groundMat.uniforms.uGlow.value.copy(palette.glow);
    const groundMesh = new THREE.Mesh(_groundGeo, groundMat);
    groundMesh.position.y = 0.036;
    groundMesh.scale.set(radius, 1, radius);
    groundMesh.renderOrder = 15;
    root.add(groundMesh);

    const domeMat = _baseDomeMat.clone();
    if (palette?.primary) domeMat.uniforms.uPrimary.value.copy(palette.primary);
    const domeMesh = new THREE.Mesh(_domeGeo, domeMat);
    domeMesh.visible = false;
    domeMesh.renderOrder = 22;
    root.add(domeMesh);

    // 24 Trụ đá bazan rạn mạch rồng trồi lên theo 3 vòng đồng tâm
    const spikeCount = quality === 'low' ? 12 : quality === 'mid' ? 20 : 28;
    const spikeMat = _baseSpikeMat.clone();
    if (palette?.primary) spikeMat.uniforms.uPrimary.value.copy(palette.primary);
    const spikeMesh = new THREE.InstancedMesh(_spikeGeo, spikeMat, spikeCount);
    spikeMesh.frustumCulled = false;
    spikeMesh.visible = false;
    spikeMesh.renderOrder = 18;
    root.add(spikeMesh);

    const spikes = [];
    for (let i = 0; i < spikeCount; i++) {
      const ringIdx = i < spikeCount * 0.35 ? 0 : i < spikeCount * 0.7 ? 1 : 2;
      const rFrac = [0.34, 0.62, 0.88][ringIdx] + (Math.random() - 0.5) * 0.08;
      const ang = (i / spikeCount) * Math.PI * 2 * 2.4 + Math.random() * 0.35;
      spikes.push({
        x: Math.cos(ang) * radius * rFrac,
        z: Math.sin(ang) * radius * rFrac,
        yaw: ang,
        tilt: 0.16 + ringIdx * 0.09,
        delay: ringIdx * 0.14 + Math.random() * 0.06,
        maxH: (1.15 + ringIdx * 0.42 + Math.random() * 0.38) * Math.min(1.4, radius / 4.0),
        w: 0.95 + Math.random() * 0.45,
      });
    }

    let time = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          spikeMesh.visible = true;
          domeMesh.visible = true;
          return { shake: 0.68 };
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (disposed || done) return;
        time += dt;
        groundMat.uniforms.uTime.value = time;
        domeMat.uniforms.uTime.value = time;

        if (phase === 'charge') {
          const cp = Math.min(1, tMs / chargeMs);
          groundMat.uniforms.uProgress.value = cp * 0.25;
          groundMat.uniforms.uHeat.value = cp;
          groundMat.uniforms.uOpacity.value = cp * 0.65;
          return;
        }

        const afterChargeSec = Math.max(0, (tMs - chargeMs) / 1000);
        const totalActSec = (burstMs + fadeMs) / 1000;

        if (phase === 'burst') {
          const bp = Math.min(1, (tMs - chargeMs) / burstMs);
          const ease = 1 - Math.pow(1 - bp, 2.4);
          groundMat.uniforms.uProgress.value = 0.25 + ease * 0.75;
          groundMat.uniforms.uHeat.value = 1.15;
          groundMat.uniforms.uOpacity.value = 0.98;
          spikeMat.uniforms.uHeat.value = 1.1;
          spikeMat.uniforms.uOpacity.value = 1.0;

          const domeR = radius * (0.25 + ease * 0.76);
          const domeH = 0.72 + (1 - ease) * 0.45;
          domeMesh.scale.set(domeR, domeH, domeR);
          domeMat.uniforms.uOpacity.value = (1 - bp * 0.45) * 0.78;
        } else if (phase === 'fade') {
          const fp = Math.min(1, (tMs - chargeMs - burstMs) / fadeMs);
          const inv = 1 - fp;
          groundMat.uniforms.uProgress.value = 1.0;
          groundMat.uniforms.uHeat.value = inv * inv;
          groundMat.uniforms.uOpacity.value = inv;
          spikeMat.uniforms.uHeat.value = 0.45 + 0.55 * inv;
          spikeMat.uniforms.uOpacity.value = 1.0;
          domeMat.uniforms.uOpacity.value = Math.max(0, (1 - fp * 2.6) * 0.65);
          if (tMs >= totalMs) done = true;
        }

        // Trồi các trụ đá bazan 3D từ dưới lòng đất lên rồi lún sụp xuống cuối nhịp fade
        for (let i = 0; i < spikeCount; i++) {
          const s = spikes[i];
          const localT = afterChargeSec - s.delay;
          if (localT <= 0) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.setScalar(0.001);
          } else {
            const riseK = Math.min(1, localT / 0.11);
            const riseEase = 1 - Math.pow(1 - riseK, 3);
            const sinkStart = totalActSec * 0.44;
            const sinkK = localT > sinkStart ? Math.min(1, (localT - sinkStart) / Math.max(0.12, totalActSec * 0.94 - sinkStart)) : 0;
            const hCur = s.maxH * riseEase * (1 - sinkK * sinkK);
            if (hCur <= 0.02) {
              _dummy.position.set(0, -50, 0);
              _dummy.scale.setScalar(0.001);
            } else {
              _dummy.position.set(s.x, -0.08 - sinkK * 0.35, s.z);
              _dummy.rotation.set(0, -s.yaw, -s.tilt);
              _dummy.scale.set(s.w * (1 - sinkK * 0.25), hCur, s.w * (1 - sinkK * 0.25));
            }
          }
          _dummy.updateMatrix();
          spikeMesh.setMatrixAt(i, _dummy.matrix);
        }
        spikeMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        spikeMesh.dispose();
        groundMat.dispose();
        spikeMat.dispose();
        domeMat.dispose();
      },
    };
  },
};
