// src/vfx/effects/ps_ql_attack.js
// Quạt Lông Chim Lạc (Đại tu Chặng 3):
// - Đĩa phong luân 3D kèm vành xoáy gió nghiêng cắt không khí.
// - Hệ hạt Lông Vũ Linh Khí BẤT QUY TẮC: trộn rõ Lông Cánh Lớn (1.28x–1.56x) và Lông Tơ Nhỏ / Tinh Linh Vũ (0.28x–0.54x),
//   chịu nhiễu loạn khí động học 3 chiều (turbulence curl + chao liệng nghiêng cánh + lực nâng gió bất đối xứng),
//   lơ lửng lập lòe và tan dần mượt mà sau đúng 1.5 giây giống hệt hạt tinh linh nguyên tố!

import * as THREE from 'three';
import {
  getPhapSuGeos,
  PS_SIMPLE_VERT,
  PS_FAN_DISC_FRAG,
} from '../shaders/phap_su_shaders.js';
import { createBoomerangFanMesh } from '../../render/weapons/vu_khi_nghe_moi.js';

const FEATHER_VERT = [
  'attribute float aAlpha;',
  'attribute float aKind;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vKind;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  vKind = aKind;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const FEATHER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vKind;',
  'void main() {',
  '  if (vAlpha <= 0.004) discard;',
  '  // Lông hơi uốn cong tự nhiên dọc sống lông để không bị đơ thẳng',
  '  float bend = sin(vUv.y * 3.14159265) * (0.09 - 0.04 * vKind);',
  '  float x = abs((vUv.x - 0.5) + bend) * 2.0;',
  '  float y = clamp(vUv.y, 0.0, 1.0);',
  '  // Bầu cánh bất đối xứng: gốc thon cuống, bụng lông phình ở 62%, chóp nhọn sắc Chim Lạc',
  '  float profile = pow(sin(y * 3.14159265), 0.76) * (0.68 + 0.44 * y);',
  '  float notch = 1.0 - 0.22 * step(0.82, fract(y * 7.0 + vKind * 3.1)) * smoothstep(0.35, 0.85, x);',
  '  float vane = 1.0 - smoothstep(profile * 0.56 * notch, max(profile * 0.58 * notch + 0.02, profile * notch), x);',
  '  if (vane < 0.015) discard;',
  '',
  '  float barbs = 0.68 + 0.32 * sin(y * 46.0 - x * 11.0);',
  '  float quill = (1.0 - smoothstep(0.0, 0.14, x)) * (1.0 - smoothstep(0.88, 0.99, y));',
  '  float tipGlow = smoothstep(0.48, 0.96, y);',
  '  float shimmer = 0.84 + 0.16 * sin(uTime * 11.0 + vKind * 19.0 + y * 8.0);',
  '',
  '  vec3 darkBase = vec3(0.09, 0.04, 0.02);',
  '  vec3 bodyCol = mix(darkBase, uPrimary * 1.15, clamp(0.48 + barbs * 0.42 + (1.0 - vKind) * 0.22, 0.0, 1.0));',
  '  vec3 hotCol = mix(bodyCol, uGlow * 1.12, clamp(quill * 0.92 + tipGlow * 0.62 + (1.0 - vKind) * 0.35, 0.0, 1.0));',
  '  float rimDark = smoothstep(profile * 0.38 * notch, profile * 0.56 * notch, x);',
  '  vec3 finalCol = mix(hotCol, darkBase, rimDark * 0.42);',
  '  float alpha = clamp(vane * vAlpha * shimmer, 0.0, 0.98);',
  '  if (alpha < 0.008) discard;',
  '  gl_FragColor = vec4(finalCol * alpha, alpha * 0.78);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const WIND_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0 || r < 0.42) discard;',
  '  float a = atan(p.y, p.x) - uTime * 16.0;',
  '  float streak = pow(0.5 + 0.5 * sin(a * 3.0 - r * 7.0), 3.0);',
  '  float band = smoothstep(0.45, 0.72, r) * (1.0 - smoothstep(0.84, 1.0, r));',
  '  float alpha = band * streak * 0.62 * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uPrimary, uGlow, streak * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

let _baseFanMat = null;
let _baseWindMat = null;
let _baseFeatherMat = null;
let _curvedFeatherGeo = null;

function ensureMats() {
  if (_baseFanMat) return;
  const geos = getPhapSuGeos();
  // Uốn cong nhẹ lưới lông vũ 3D theo chiều dọc để khi nghiêng lật thấy rõ độ cong không gian
  _curvedFeatherGeo = geos.feather.clone();
  const pos = _curvedFeatherGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const u = (py + 0.22) / 0.44;
    pos.setZ(i, Math.sin(u * Math.PI) * 0.036);
  }
  _curvedFeatherGeo.computeVertexNormals();

  _baseFanMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: PS_FAN_DISC_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color(0x140a04) },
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

  _baseWindMat = new THREE.ShaderMaterial({
    vertexShader: PS_SIMPLE_VERT,
    fragmentShader: WIND_RING_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  _baseFeatherMat = new THREE.ShaderMaterial({
    vertexShader: FEATHER_VERT,
    fragmentShader: FEATHER_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color(0x140a04) },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

const _dummy = new THREE.Object3D();
const _prevOrigin = new THREE.Vector3();
const _travelDir = new THREE.Vector3(0, 0, 1);

export default {
  id: 'ps_ql_attack',
  budget: { low: 4, mid: 8, high: 12 },

  create(ctx) {
    ensureMats();
    const geos = getPhapSuGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const discSize = Math.max(1.18, (ctx.radius || 0.4) * 2.85);

    const discGroup = new THREE.Group();
    discGroup.position.copy(ctx.origin);
    scene.add(discGroup);

    // Gắn trực tiếp model 3D quạt lông hạc & trĩ (ps_ql.glb) xoay tít boomerang giữa tâm đĩa gió
    const realFan = createBoomerangFanMesh();
    if (realFan) {
      realFan.mat.emissive.copy(palette.primary).multiplyScalar(0.28);
      realFan.mat.emissive.r += 0.24;
      realFan.mat.emissive.g += 0.21;
      realFan.mat.emissive.b += 0.18;
      discGroup.add(realFan.mesh);
    }

    const fanMat = _baseFanMat.clone();
    fanMat.uniforms.uPrimary.value.copy(palette.primary);
    fanMat.uniforms.uSecondary.value.copy(palette.secondary);
    fanMat.uniforms.uGlow.value.copy(palette.glow);
    if (palette.dark) fanMat.uniforms.uDark.value.copy(palette.dark);
    const fanMesh = new THREE.Mesh(geos.groundPlane, fanMat);
    fanMesh.renderOrder = 15;
    fanMesh.scale.setScalar(discSize * 0.74);
    discGroup.add(fanMesh);

    const fanCross = new THREE.Mesh(geos.groundPlane, fanMat);
    fanCross.rotation.set(0.26, 0.78, -0.22);
    fanCross.scale.setScalar(discSize * 0.64);
    fanCross.renderOrder = 15;
    discGroup.add(fanCross);

    // Vành xoáy gió nghiêng 3D tạo chiều sâu khối khi nhìn từ camera chéo 36°
    const windMat = _baseWindMat.clone();
    windMat.uniforms.uPrimary.value.copy(palette.primary);
    windMat.uniforms.uGlow.value.copy(palette.glow);
    const windRingA = new THREE.Mesh(geos.groundPlane, windMat);
    windRingA.rotation.set(0.32, 0, -0.24);
    windRingA.scale.setScalar(discSize * 0.72);
    windRingA.renderOrder = 16;
    const windRingB = new THREE.Mesh(geos.groundPlane, windMat);
    windRingB.rotation.set(-0.28, 0.6, 0.26);
    windRingB.scale.setScalar(discSize * 0.66);
    windRingB.renderOrder = 16;
    discGroup.add(windRingA, windRingB);

    // Hệ hạt Lông Vũ Linh Khí bất quy tắc: giảm xuống đúng 1/4 (4 / 8 / 12) để đường quạt 3D thoáng đãng, thanh thoát
    const fCount = quality === 'low' ? 4 : quality === 'mid' ? 8 : 12;
    const fGeo = _curvedFeatherGeo.clone();
    const alphaArr = new Float32Array(fCount);
    const kindArr = new Float32Array(fCount);
    fGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(alphaArr, 1));
    fGeo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kindArr, 1));

    const fMat = _baseFeatherMat.clone();
    fMat.uniforms.uPrimary.value.copy(palette.primary);
    fMat.uniforms.uSecondary.value.copy(palette.secondary);
    fMat.uniforms.uGlow.value.copy(palette.glow);
    if (palette.dark) fMat.uniforms.uDark.value.copy(palette.dark);
    const fMesh = new THREE.InstancedMesh(fGeo, fMat, fCount);
    fMesh.frustumCulled = false;
    fMesh.renderOrder = 20;
    scene.add(fMesh);

    const feathers = [];
    for (let i = 0; i < fCount; i++) {
      // Trộn rõ 2 nhóm kích thước: ~34% Lông Cánh Lớn (1.36x–1.72x) và ~66% Lông Tơ Tinh Linh (0.44x–0.72x, đủ rõ sắc nét như đốm tinh linh)
      const isLarge = i % 3 === 0;
      kindArr[i] = isLarge ? 1.0 : 0.0;
      const baseScale = isLarge
        ? 1.36 + Math.random() * 0.36
        : 0.44 + Math.random() * 0.28;
      feathers.push({
        active: false,
        isLarge,
        baseScale,
        aspectW: isLarge ? 0.92 + Math.random() * 0.28 : 0.75 + Math.random() * 0.45,
        x: ctx.origin.x,
        y: ctx.origin.y,
        z: ctx.origin.z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: Math.random() * 6.28,
        ry: Math.random() * 6.28,
        rz: Math.random() * 6.28,
        vrx: 0,
        vry: 0,
        vrz: 0,
        seed: Math.random() * 31.4,
        curlFreq: isLarge ? 2.4 + Math.random() * 1.4 : 4.2 + Math.random() * 2.8,
        curlAmp: isLarge ? 1.05 + Math.random() * 0.75 : 1.75 + Math.random() * 1.15,
        drag: isLarge ? 2.1 + Math.random() * 0.7 : 2.9 + Math.random() * 0.9,
        sinkSpd: isLarge ? 0.24 + Math.random() * 0.18 : 0.10 + Math.random() * 0.15,
        age: 0,
        life: 1.46 + Math.random() * 0.16, // chuẩn ~1.5 giây tồn tại rõ nét rồi mới tan như hạt tinh linh!
        nextSpawnDelay: (i / fCount) * 0.16,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      fMesh.setMatrixAt(i, _dummy.matrix);
    }
    fGeo.getAttribute('aKind').needsUpdate = true;
    fMesh.instanceMatrix.needsUpdate = true;

    _prevOrigin.copy(ctx.origin);
    if (ctx.direction && ctx.direction.lengthSq() > 1e-4) _travelDir.copy(ctx.direction).normalize();

    function emitFeather(f, burstScatter = false) {
      f.active = true;
      f.age = 0;
      f.life = 1.42 + Math.random() * 0.18;
      // Vị trí văng bất quy tắc quanh rìa xoáy cánh quạt (không xếp vòng tròn đều)
      const randAng = Math.random() * Math.PI * 2;
      const rad = discSize * (0.14 + Math.pow(Math.random(), 0.7) * (burstScatter ? 0.65 : 0.52));
      f.x = ctx.origin.x + Math.cos(randAng) * rad + (Math.random() - 0.5) * 0.18;
      f.y = ctx.origin.y + (Math.random() - 0.38) * 0.44;
      f.z = ctx.origin.z + Math.sin(randAng) * rad + (Math.random() - 0.5) * 0.18;

      // Vận tốc ban đầu hỗn loạn: thành phần tiếp tuyến xoáy + văng ngang bất đối xứng + bốc nhẹ lên không trung
      const tangA = randAng + (Math.random() > 0.22 ? 1.35 : -1.2) + (Math.random() - 0.5) * 0.85;
      const outSpd = (f.isLarge ? 1.55 : 2.35) * (0.55 + Math.random() * 1.15) * (burstScatter ? 1.35 : 1.0);
      f.vx = Math.cos(tangA) * outSpd - _travelDir.x * (0.4 + Math.random() * 0.9);
      f.vz = Math.sin(tangA) * outSpd - _travelDir.z * (0.4 + Math.random() * 0.9);
      f.vy = (f.isLarge ? 0.55 : 0.95) + Math.random() * 1.35;

      f.rx = Math.random() * 6.28;
      f.ry = Math.random() * 6.28;
      f.rz = Math.random() * 6.28;
      const spinMul = f.isLarge ? 2.6 : 5.4;
      f.vrx = (Math.random() - 0.5) * spinMul;
      f.vry = (Math.random() - 0.5) * spinMul * 1.25;
      f.vrz = (Math.random() - 0.5) * spinMul;
    }

    const chargeSec = Math.max(0.01, (timing?.charge ?? 60) / 1000);
    // Đĩa quạt thu gọn nhanh trong 0.24s khi chạm đích, còn lông vũ bay lơ lửng suốt 1.5s!
    const discCollapseSec = 0.24;

    let curPhase = (timing?.charge ?? 0) > 10 ? 'charge' : 'burst';
    let elapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        const wasActive = curPhase !== 'fade';
        curPhase = phase;
        if (phase === 'fade') {
          fadeElapsed = 0;
          // Khi quạt thu về / tan biến: bung nốt một chùm lông to - nhỏ bất quy tắc lơ lửng lại giữa không trung 1.5s
          if (wasActive) {
            let burstLeft = Math.ceil(fCount * 0.78);
            for (let i = 0; i < fCount && burstLeft > 0; i++) {
              const f = feathers[i];
              if (!f.active || f.age > f.life * 0.28) {
                emitFeather(f, true);
                burstLeft--;
              }
            }
          }
        }
        return null;
      },

      update(dt) {
        if (disposed || done) return;
        const safeDt = Math.min(dt, 0.05);
        elapsed += safeDt;
        fanMat.uniforms.uTime.value = elapsed;
        windMat.uniforms.uTime.value = elapsed;
        fMat.uniforms.uTime.value = elapsed;

        const dx = ctx.origin.x - _prevOrigin.x;
        const dz = ctx.origin.z - _prevOrigin.z;
        const moved = Math.hypot(dx, dz);
        if (moved > 0.002) {
          _travelDir.set(dx / moved, 0, dz / moved);
          _prevOrigin.copy(ctx.origin);
        }

        if (curPhase === 'charge') {
          const p = Math.min(1, elapsed / chargeSec);
          discGroup.position.copy(ctx.origin);
          if (realFan) {
            realFan.mesh.rotation.z = elapsed * 14.0;
            realFan.mesh.scale.setScalar(0.75 + 0.55 * p);
          }
          fanMesh.scale.setScalar(discSize * (0.24 + 0.34 * p));
          fanMat.uniforms.uOpacity.value = p * 0.72;
          windMat.uniforms.uOpacity.value = p * 0.66;
        } else if (curPhase === 'burst') {
          discGroup.position.copy(ctx.origin);
          discGroup.rotation.y = elapsed * 4.2;
          if (realFan) {
            realFan.mesh.rotation.z = elapsed * 21.0;
            realFan.mesh.scale.setScalar(1.32);
          }
          fanMesh.scale.setScalar(discSize * 0.60);
          fanMat.uniforms.uOpacity.value = realFan ? 0.68 : 0.92;
          windMat.uniforms.uOpacity.value = 0.84;
        } else if (curPhase === 'fade') {
          fadeElapsed += safeDt;
          const dp = Math.min(1, fadeElapsed / discCollapseSec);
          const invD = 1 - dp;
          discGroup.visible = dp < 1;
          if (discGroup.visible) {
            if (realFan) {
              realFan.mesh.rotation.z = elapsed * 21.0;
              realFan.mesh.scale.setScalar(1.32 * invD);
            }
            fanMesh.scale.setScalar(discSize * (0.60 - dp * 0.42));
            fanMat.uniforms.uOpacity.value = invD * invD * (realFan ? 0.68 : 0.92);
            windMat.uniforms.uOpacity.value = invD * invD * 0.85;
          }
        }

        const allowSpawn = curPhase !== 'fade';
        let aliveCount = 0;

        for (let i = 0; i < fCount; i++) {
          const f = feathers[i];
          if (!f.active) {
            if (allowSpawn) {
              f.nextSpawnDelay -= safeDt;
              if (f.nextSpawnDelay <= 0) emitFeather(f, false);
            }
            if (!f.active) {
              alphaArr[i] = 0;
              continue;
            }
          }

          f.age += safeDt;
          if (f.age >= f.life) {
            if (allowSpawn) {
              emitFeather(f, false);
            } else {
              f.active = false;
              alphaArr[i] = 0;
              _dummy.position.set(0, -100, 0);
              _dummy.scale.setScalar(0.0001);
              _dummy.updateMatrix();
              fMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
          }

          aliveCount++;
          const u = f.age / f.life; // 0..1 trên vòng đời ~1.5 giây

          // Vật lý khí động học bất quy tắc: lực cản không khí lớn làm lông hãm gắt sau cú bung đầu, rồi trôi lơ lửng theo dòng xoáy curl 3 chiều
          const airDamp = Math.exp(-f.drag * safeDt);
          f.vx *= airDamp;
          f.vz *= airDamp;
          f.vy = f.vy * airDamp - f.sinkSpd * safeDt;

          const ph = elapsed * f.curlFreq + f.seed;
          const curlX = (Math.sin(ph + f.y * 2.7) + 0.55 * Math.cos(ph * 1.73 - f.z * 1.9)) * f.curlAmp;
          const curlZ = (Math.cos(ph * 1.13 + f.x * 2.3) - 0.55 * Math.sin(ph * 1.61 + f.y * 2.1)) * f.curlAmp;
          const flutterLift = Math.sin(ph * 2.1 + f.seed) * (f.isLarge ? 0.42 : 0.68);

          f.x += (f.vx + curlX * 0.52) * safeDt;
          f.z += (f.vz + curlZ * 0.52) * safeDt;
          f.y = Math.max(0.06, f.y + (f.vy + flutterLift * 0.45) * safeDt);

          // Chao liệng nghiêng cánh kiểu lá/lông thật (rocking pendulum + yaw drift)
          const spinDamp = Math.exp(-1.4 * safeDt);
          f.vrx *= spinDamp;
          f.vry *= spinDamp;
          f.vrz *= spinDamp;
          f.rx += (f.vrx + Math.sin(ph * 1.4) * 1.8) * safeDt;
          f.ry += (f.vry + curlX * 0.65) * safeDt;
          f.rz += (f.vrz + Math.cos(ph * 1.6) * 2.1) * safeDt;

          // Đường cong tinh linh 1.5s: sáng rõ rực rỡ suốt 0..1.22s (82% vòng đời), nhấp nháy tinh linh rồi tan mượt ở 1.22s..1.52s!
          const fadeIn = Math.min(1, u * 12.0);
          const fadeOut = 1.0 - Math.pow(Math.max(0, (u - 0.78) / 0.22), 1.45);
          const twinkle = u > 0.45 ? 0.80 + 0.20 * Math.sin(elapsed * 16.0 + f.seed * 3.7) : 1.0;
          alphaArr[i] = fadeIn * fadeOut * twinkle * (f.isLarge ? 0.98 : 0.94);

          const shrinkTail = u > 0.82 ? 1.0 - ((u - 0.82) / 0.18) * 0.48 : 1.0;
          const sc = f.baseScale * shrinkTail;
          _dummy.position.set(f.x, f.y, f.z);
          _dummy.rotation.set(f.rx, f.ry, f.rz);
          _dummy.scale.set(sc * f.aspectW, sc, sc);
          _dummy.updateMatrix();
          fMesh.setMatrixAt(i, _dummy.matrix);
        }

        fGeo.getAttribute('aAlpha').needsUpdate = true;
        fMesh.instanceMatrix.needsUpdate = true;

        if (curPhase === 'fade' && fadeElapsed >= discCollapseSec && (aliveCount === 0 || fadeElapsed >= 1.68)) {
          done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(discGroup);
        scene.remove(fMesh);
        fMesh.dispose();
        fGeo.dispose();
        fanMat.dispose();
        windMat.dispose();
        fMat.dispose();
        if (realFan) realFan.mat.dispose();
      },
    };
  },
};
