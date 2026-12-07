// src/vfx/effects/tt_dk_attack3.js
// Hieu ung danh thuong doan kiem nhip 3: don toan than chem ngang manh.
// Bam theo ctx.origin trong nhip charge, chot vi tri vet chem luc onPhase('burst').

import * as THREE from 'three';
import { createVetChem } from './_khoi/vet_chem.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

// --- Tai nguyen dung chung cap module ---

function createBigGlintGeometry() {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    // Canh ngang dai sac
    -0.85, 0, 0,   0, 0.11, 0,   0.85, 0, 0,
    -0.85, 0, 0,   0.85, 0, 0,   0, -0.11, 0,
    // Canh doc
    0, -0.62, 0,   0.1, 0, 0,    0, 0.62, 0,
    0, -0.62, 0,   0, 0.62, 0,  -0.1, 0, 0,
    // Canh cheo phu tang do ruc
    -0.38, -0.38, 0,   0.06, -0.06, 0,   0.38, 0.38, 0,
    -0.38, -0.38, 0,   0.38, 0.38, 0,   -0.06, 0.06, 0,
    -0.38, 0.38, 0,   -0.06, -0.06, 0,   0.38, -0.38, 0,
    -0.38, 0.38, 0,    0.38, -0.38, 0,   0.06, 0.06, 0,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  return geo;
}

const sharedGlintGeo = createBigGlintGeometry();
const baseGlintMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

// Hat khi tu luc hut nhanh ve dau luoi kiem
const sharedQiGeo = new THREE.PlaneGeometry(1, 1);

const QI_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPosition;',
  '}',
].join('\n');

const QI_FRAG = [
  'uniform vec3 uCoreColor;',
  'uniform vec3 uEdgeColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = 1.0 - smoothstep(0.0, 1.0, r);',
  '  float core = 1.0 - smoothstep(0.0, 0.45, r);',
  '  vec3 col = mix(uEdgeColor, uCoreColor, core);',
  '  float alpha = pow(soft, 1.6) * uOpacity;',
  '  gl_FragColor = vec4(col, alpha);',
  '}',
].join('\n');

const baseQiMat = new THREE.ShaderMaterial({
  vertexShader: QI_VERT,
  fragmentShader: QI_FRAG,
  uniforms: {
    uCoreColor: { value: new THREE.Color(0xffffff) },
    uEdgeColor: { value: new THREE.Color(0xffd27d) },
    uOpacity: { value: 0 },
  },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

// Vet gio mo mong sat dat theo cung chem (tao tuong phan tren nen gach nau vang)
function createGroundWindGeometry() {
  const segs = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    // Luu goc chuan hoa [0..1] vao uv.x, ban kinh trong/ngoai vao uv.y
    positions.push(u, 0, 0);
    uvs.push(u, 0);
    positions.push(u, 0, 1);
    uvs.push(u, 1);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

const sharedWindGeo = createGroundWindGeometry();

const WIND_VERT = [
  'uniform float uHalfAngle;',
  'uniform float uInnerRadius;',
  'uniform float uOuterRadius;',
  'uniform float uDirSign;',
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  float theta = mix(-uHalfAngle, uHalfAngle, uv.x) * uDirSign;',
  '  float rad = mix(uInnerRadius, uOuterRadius, uv.y);',
  '  vec3 pos = vec3(sin(theta) * rad, 0.0, cos(theta) * rad);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
  '}',
].join('\n');

const WIND_FRAG = [
  'uniform vec3 uDarkColor;',
  'uniform vec3 uAccentColor;',
  'uniform float uProgress;',
  'uniform float uFade;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float head = uProgress;',
  '  float tail = max(0.0, head - 0.78 + uFade * 0.78);',
  '  float inArc = smoothstep(tail, tail + 0.16, vUv.x) * (1.0 - smoothstep(head - 0.06, head + 0.02, vUv.x));',
  '  float radial = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));',
  '  float streak = 0.65 + 0.35 * sin(vUv.y * 18.0 - vUv.x * 8.0);',
  '  vec3 col = mix(uDarkColor, uAccentColor, smoothstep(0.35, 0.85, vUv.y) * 0.55);',
  '  float alpha = inArc * radial * streak * (1.0 - uFade) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '}',
].join('\n');

const baseWindMat = new THREE.ShaderMaterial({
  vertexShader: WIND_VERT,
  fragmentShader: WIND_FRAG,
  uniforms: {
    uHalfAngle: { value: 0.7 },
    uInnerRadius: { value: 1.5 },
    uOuterRadius: { value: 2.5 },
    uDirSign: { value: -1 },
    uDarkColor: { value: new THREE.Color(0x2a1e12) },
    uAccentColor: { value: new THREE.Color(0xffd27d) },
    uProgress: { value: 0 },
    uFade: { value: 0 },
    uOpacity: { value: 0.45 },
  },
  transparent: true,
  depthWrite: false,
  blending: THREE.NormalBlending,
  side: THREE.DoubleSide,
});

const QI_COUNT = { low: 10, mid: 24, high: 48 };
const SPARK_COUNT = { low: 28, mid: 68, high: 150 };

const WHITE_COLOR = new THREE.Color(0xffffff);
const _dummy = new THREE.Object3D();
const _tmpOrigin = new THREE.Vector3();

export default {
  id: 'tt_dk_attack3',
  budget: { low: 60, mid: 140, high: 320 },

  create(ctx) {
    const {
      scene,
      quality = 'mid',
      palette,
      direction,
      angle = 75,
      range = 2.5,
      radius = range,
      swing = -1,
      timing,
    } = ctx;

    const rawRadius = radius || range || 2.5;
    // Mep ngoai khong vuot qua 2.7 m, goc ve khong qua 85 do de khop vung trung don that
    const mainRadius = Math.min(2.68, rawRadius * 1.04);
    const drawAngle = Math.min(85, Math.max(angle, 82));
    const halfDrawRad = THREE.MathUtils.degToRad(drawAngle * 0.5);
    const dirSign = swing >= 0 ? 1 : -1;
    const yaw = Math.atan2(direction.x, direction.z);
    const slashHeight = 0.95;

    const startTheta = yaw - halfDrawRad * dirSign;
    const glintOffsetX = Math.sin(startTheta) * (mainRadius * 0.56);
    const glintOffsetZ = Math.cos(startTheta) * (mainRadius * 0.56);

    // 1. Lop tu luc: tia loe sang manh hon nhip thuong, bam theo ctx.origin luc charge
    const glintMat = baseGlintMat.clone();
    glintMat.color.copy(palette.glow).lerp(WHITE_COLOR, 0.35);
    const glintMesh = new THREE.Mesh(sharedGlintGeo, glintMat);
    glintMesh.position.set(
      ctx.origin.x + glintOffsetX,
      ctx.origin.y + slashHeight,
      ctx.origin.z + glintOffsetZ
    );
    faceFixedCamera(glintMesh, 0);
    glintMesh.scale.setScalar(0.01);
    scene.add(glintMesh);

    // 2. Lop khi mau hanh hut nhanh ve dau luoi kiem trong nhip charge
    const qiCount = QI_COUNT[quality] ?? QI_COUNT.mid;
    const qiMat = baseQiMat.clone();
    qiMat.uniforms.uCoreColor.value.copy(palette.glow).lerp(WHITE_COLOR, 0.4);
    qiMat.uniforms.uEdgeColor.value.copy(palette.primary);
    const qiMesh = new THREE.InstancedMesh(sharedQiGeo, qiMat, qiCount);
    qiMesh.frustumCulled = false;

    const qiDirsX = new Float32Array(qiCount);
    const qiDirsY = new Float32Array(qiCount);
    const qiDirsZ = new Float32Array(qiCount);
    const qiDist = new Float32Array(qiCount);
    const qiSize = new Float32Array(qiCount);
    const qiDelay = new Float32Array(qiCount);

    for (let i = 0; i < qiCount; i++) {
      const a = (i / qiCount) * Math.PI * 2 + (i % 3) * 0.41;
      const elev = ((i * 37) % 100) / 100 * 1.1 - 0.35;
      const dx = Math.cos(a);
      const dy = elev;
      const dz = Math.sin(a);
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      qiDirsX[i] = dx / len;
      qiDirsY[i] = dy / len;
      qiDirsZ[i] = dz / len;
      qiDist[i] = 0.65 + ((i * 53) % 100) / 100 * 0.85;
      qiSize[i] = 0.1 + ((i * 29) % 100) / 100 * 0.11;
      qiDelay[i] = ((i * 19) % 100) / 100 * 0.25;

      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      qiMesh.setMatrixAt(i, _dummy.matrix);
    }
    qiMesh.instanceMatrix.needsUpdate = true;
    scene.add(qiMesh);

    // Cac lop bung no tao o onPhase('burst') de chot dung vi tri ctx.origin luc burst
    let mainArc = null;
    let innerArc = null;
    let windMesh = null;
    let windMat = null;
    let sparks = null;

    const mainThickness = mainRadius * 0.56;
    const innerRadius = mainRadius * 0.88;
    const innerThickness = mainRadius * 0.34;

    let currentPhase = 'charge';
    let elapsedMs = 0;
    let chargeLockedMs = timing.charge || 75;

    return {
      update(dt, phase, tMs) {
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 75);
        const burstMs = Math.max(1, timing.burst || 140);
        const fadeMs = Math.max(1, timing.fade || 260);

        if (mainArc) mainArc.update(dt);
        if (innerArc) innerArc.update(dt);
        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const u = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          const ease = 1 - (1 - u) * (1 - u);

          // Bam theo ctx.origin moi khung trong luc charge
          const gx = ctx.origin.x + glintOffsetX;
          const gy = ctx.origin.y + slashHeight;
          const gz = ctx.origin.z + glintOffsetZ;

          glintMesh.position.set(gx, gy, gz);
          glintMat.opacity = ease * 1.0;
          glintMesh.scale.setScalar(0.14 + ease * 0.62);
          faceFixedCamera(glintMesh, u * 1.15 * dirSign);

          qiMat.uniforms.uOpacity.value = Math.sin(u * Math.PI) * 0.95;
          for (let i = 0; i < qiCount; i++) {
            const localU = THREE.MathUtils.clamp((u - qiDelay[i]) / (1 - qiDelay[i]), 0, 1);
            const pull = 1 - localU * localU;
            const d = qiDist[i] * pull;
            _dummy.position.set(
              gx + qiDirsX[i] * d,
              gy + qiDirsY[i] * d,
              gz + qiDirsZ[i] * d
            );
            faceFixedCamera(_dummy, 0);
            const sc = qiSize[i] * (0.45 + 0.75 * (1 - localU * 0.65));
            _dummy.scale.set(sc * (1 + localU * 0.9), sc * 0.7, 1);
            _dummy.updateMatrix();
            qiMesh.setMatrixAt(i, _dummy.matrix);
          }
          qiMesh.instanceMatrix.needsUpdate = true;
        } else if (p === 'burst') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeLockedMs) / burstMs, 0, 1);
          const sweep = 1 - Math.pow(1 - u, 3);

          glintMat.opacity = Math.max(0, 1 - u * 4.5);
          glintMesh.scale.setScalar(0.76 * (1 - u * 0.55));
          qiMat.uniforms.uOpacity.value = Math.max(0, 1 - u * 5) * 0.5;
          qiMesh.visible = u < 0.25;

          if (mainArc) {
            mainArc.setProgress(sweep);
            mainArc.setOpacity(1.0);
          }
          if (innerArc) {
            const innerSweep = THREE.MathUtils.clamp((sweep - 0.09) / 0.91, 0, 1);
            innerArc.setProgress(innerSweep);
            innerArc.setOpacity(0.72);
          }
          if (windMat) {
            windMat.uniforms.uProgress.value = sweep;
            windMat.uniforms.uFade.value = 0;
          }
        } else if (p === 'fade') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeLockedMs - burstMs) / fadeMs, 0, 1);
          const mainFade = Math.pow(1 - u, 1.55);
          const innerFade = Math.pow(1 - u, 1.25);

          glintMat.opacity = 0;
          qiMesh.visible = false;

          if (mainArc) {
            mainArc.setProgress(1);
            mainArc.setRadius(mainRadius, mainThickness * (1 - u * 0.42));
            mainArc.setOpacity(1.0 * mainFade);
          }
          if (innerArc) {
            innerArc.setProgress(1);
            innerArc.setRadius(innerRadius, innerThickness * (1 - u * 0.48));
            innerArc.setOpacity(0.72 * innerFade);
          }
          if (windMat) {
            windMat.uniforms.uProgress.value = 1;
            windMat.uniforms.uFade.value = u;
          }
        }
      },

      onPhase(phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          chargeLockedMs = elapsedMs > 0 ? elapsedMs : (timing.charge || 75);
          // Chot vi tri origin luc burst
          _tmpOrigin.copy(ctx.origin);

          // 3. Vet chem ngang chinh: day, sang ~1.4x nhip 1-2, loi trang sac
          mainArc = createVetChem(scene, {
            origin: _tmpOrigin,
            direction,
            angle: drawAngle,
            radius: mainRadius,
            thickness: mainThickness,
            swing: dirSign,
            height: slashHeight,
            tilt: -0.02,
            trailLength: 0.92,
            coreColor: WHITE_COLOR,
            edgeColor: palette.glow,
            trailColor: palette.primary,
            quality,
          });

          // 4. Lop du anh thu hai cham hon mot chut phia trong
          if (quality !== 'low') {
            innerArc = createVetChem(scene, {
              origin: _tmpOrigin,
              direction,
              angle: drawAngle - 4,
              radius: innerRadius,
              thickness: innerThickness,
              swing: dirSign,
              height: slashHeight - 0.04,
              tilt: 0.03,
              trailLength: 0.82,
              coreColor: palette.glow,
              edgeColor: palette.primary,
              trailColor: palette.secondary,
              quality,
            });
          }

          // 5. Vet gio mo mong sat dat theo cung cung (NormalBlending tao tuong phan)
          windMat = baseWindMat.clone();
          windMat.uniforms.uHalfAngle.value = halfDrawRad;
          windMat.uniforms.uInnerRadius.value = mainRadius * 0.48;
          windMat.uniforms.uOuterRadius.value = mainRadius * 0.96;
          windMat.uniforms.uDirSign.value = dirSign;
          windMat.uniforms.uDarkColor.value.copy(palette.dark).multiplyScalar(0.55);
          windMat.uniforms.uAccentColor.value.copy(palette.primary);
          windMat.uniforms.uOpacity.value = quality === 'low' ? 0.34 : 0.46;

          windMesh = new THREE.Mesh(sharedWindGeo, windMat);
          windMesh.position.set(_tmpOrigin.x, _tmpOrigin.y + 0.06, _tmpOrigin.z);
          windMesh.rotation.y = yaw;
          windMesh.renderOrder = 2;
          scene.add(windMesh);

          // 6. Tia kim vang theo chieu chem ngang roi roi
          const latX = Math.cos(yaw) * dirSign;
          const latZ = -Math.sin(yaw) * dirSign;
          const sparkDir = new THREE.Vector3(
            direction.x * 0.62 + latX * 0.78,
            0.14,
            direction.z * 0.62 + latZ * 0.78
          ).normalize();

          const sparkOrigin = new THREE.Vector3(
            _tmpOrigin.x + direction.x * (mainRadius * 0.62),
            _tmpOrigin.y + slashHeight,
            _tmpOrigin.z + direction.z * (mainRadius * 0.62)
          );
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalFadeSec = ((timing.burst || 140) + (timing.fade || 260)) / 1000;

          sparks = createToeHat(scene, {
            origin: sparkOrigin,
            direction: sparkDir,
            count,
            spreadAngle: drawAngle * 0.85,
            verticalSpread: 26,
            speedMin: 2.2,
            speedMax: 5.6,
            gravity: 7.5,
            drag: 2.3,
            sizeMin: 0.07,
            sizeMax: 0.15,
            stretch: 2.8,
            lifeMin: totalFadeSec * 0.55,
            lifeMax: totalFadeSec * 0.95,
            coreColor: WHITE_COLOR,
            color: palette.glow,
            spawnRadius: 0.35,
          });

          return { shake: 0.08 };
        }
        return null;
      },

      isDone() {
        return false;
      },

      dispose() {
        glintMesh.removeFromParent();
        glintMat.dispose();
        qiMesh.removeFromParent();
        qiMesh.dispose();
        qiMat.dispose();
        if (mainArc) mainArc.dispose();
        if (innerArc) innerArc.dispose();
        if (windMesh) windMesh.removeFromParent();
        if (windMat) windMat.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
