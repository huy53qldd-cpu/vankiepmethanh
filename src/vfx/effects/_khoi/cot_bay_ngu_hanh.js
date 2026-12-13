// src/vfx/effects/_khoi/cot_bay_ngu_hanh.js
// Khối dùng chung cho 4 Bẫy cột Ngũ Hành (Mộc, Thủy, Hỏa, Thổ) theo chuẩn GDD 2.4:
// - Mặt đất phải RÕ NHẤT (vòng trống đồng tụ sáng 1.0s + vết nứt phát sáng báo trước).
// - Thân cột cao 4–5m có độ trong suốt cao để KHÔNG che nhân vật & quái.
// - Mức đồ họa Thấp ('low') chỉ vẽ mặt đất + 1 lớp cột đơn giản để chống overdraw trên iPhone.

import * as THREE from 'three';
import { createToeHat } from './toe_hat.js';

const GROUND_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const GROUND_WARN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uCharge;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float outer = smoothstep(0.86, 0.92, r) * (1.0 - smoothstep(0.95, 1.0, r));',
  '  float teeth = step(0.0, sin(a * 20.0 - uTime * 2.5)) * smoothstep(0.73, 0.77, r) * (1.0 - smoothstep(0.82, 0.85, r));',
  '  float fillWave = (1.0 - smoothstep(max(0.02, uCharge * 0.92 - 0.08), uCharge * 0.92 + 0.02, r)) * 0.24;',
  '  float waveEdge = (1.0 - smoothstep(0.0, 0.055, abs(r - uCharge * 0.92))) * step(0.02, uCharge);',
  '  float cracks = pow(abs(sin(a * 6.0 + sin(r * 10.0) * 0.5)), 12.0) * (1.0 - smoothstep(0.1, 0.9, r)) * uCharge;',
  '  float mask = clamp(outer * 0.95 + teeth * 0.65 + fillWave + waveEdge * 0.95 + cracks * 0.85, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(outer + waveEdge + cracks, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(waveEdge * 0.75 + cracks * 0.5, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const COLUMN_VERT = [
  'uniform float uStyle;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main() {',
  '  vUv = uv;',
  '  vec3 pos = position;',
  '  if (uStyle > 2.5) {',
  '    // Thổ: trụ đá ong vát nhọn đỉnh',
  '    float rockTaper = mix(1.08, 0.28, pow(uv.y, 1.25));',
  '    pos.xz *= rockTaper;',
  '  } else if (uStyle < 0.5) {',
  '    // Mộc: thân gai dây leo uốn xoắn nhẹ',
  '    pos.x += sin(uv.y * 8.0 + uTime * 5.0) * 0.08;',
  '    pos.z += cos(uv.y * 8.0 + uTime * 5.0) * 0.08;',
  '  }',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vec4 mv = modelViewMatrix * vec4(pos, 1.0);',
  '  vView = normalize(-mv.xyz);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');

// uStyle: 0 = Mộc (dây leo gai), 1 = Thủy (cột nước sương xoáy), 2 = Hỏa (cột lửa dung nham), 3 = Thổ (trụ đá ong nứt sáng)
const COLUMN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uStyle;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main() {',
  '  float facing = abs(dot(normalize(vNormal), normalize(vView)));',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  float vertMask = smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.58, 1.0, y));',
  '  float baseHot = 1.0 - smoothstep(0.0, 0.32, y);',
  '  float pattern = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (uStyle < 0.5) {',
  '    // Mộc: 3 sợi dây leo xoắn ốc + gai nhọn sắc',
  '    float vine = pow(0.5 + 0.5 * sin(ang * 3.0 - y * 14.0 + uTime * 7.0), 3.0);',
  '    float thorns = smoothstep(0.84, 0.98, sin(ang * 12.0 + y * 32.0)) * vine;',
  '    pattern = (0.14 + vine * 0.72 + thorns * 0.55) * mix(0.45, 1.0, 1.0 - facing * 0.55);',
  '    col = mix(uSecondary, uPrimary, vine);',
  '    col = mix(col, uGlow, thorns * 0.75 + baseHot * 0.35);',
  '  } else if (uStyle < 1.5) {',
  '    // Thủy: vòi rồng nước - sương băng xoáy mượt',
  '    float wave1 = sin(ang * 4.0 + y * 12.0 - uTime * 14.0) * 0.5 + 0.5;',
  '    float wave2 = cos(ang * 7.0 - y * 18.0 - uTime * 10.0) * 0.5 + 0.5;',
  '    float foam = smoothstep(0.55, 0.95, wave1 * 0.6 + wave2 * 0.4);',
  '    pattern = (0.16 + foam * 0.68) * smoothstep(0.05, 0.7, facing);',
  '    col = mix(uSecondary, uPrimary, wave1);',
  '    col = mix(col, uGlow, foam * 0.7 + baseHot * 0.4);',
  '  } else if (uStyle < 2.5) {',
  '    // Hỏa: lưỡi lửa cuộn bốc cao từ mạch dung nham',
  '    float f1 = sin(ang * 3.0 - y * 10.0 - uTime * 16.0) * 0.5 + 0.5;',
  '    float f2 = sin(ang * 6.0 + y * 15.0 - uTime * 22.0) * 0.5 + 0.5;',
  '    float tongues = smoothstep(0.25, 0.88, f1 * 0.65 + f2 * 0.35 - y * 0.28);',
  '    pattern = (0.15 + tongues * 0.78) * smoothstep(0.05, 0.65, facing);',
  '    col = mix(uSecondary, uPrimary, tongues);',
  '    col = mix(col, uGlow, clamp(baseHot * 0.65 + tongues * baseHot * 0.5, 0.0, 1.0));',
  '  } else {',
  '    // Thổ: trụ thạch nhũ đá ong bán trong suốt để không che người chơi, khe đá phát sáng ở chân',
  '    float facet = abs(sin(ang * 3.0));',
  '    float crack = pow(0.5 + 0.5 * sin(ang * 5.0 + y * 16.0), 8.0) * (1.0 - smoothstep(0.0, 0.65, y));',
  '    pattern = (0.24 + facet * 0.34 + crack * 0.72) * (1.0 - smoothstep(0.75, 1.0, y));',
  '    col = mix(uDark, uSecondary, facet * 0.8);',
  '    col = mix(col, uPrimary, clamp(crack + baseHot * 0.55, 0.0, 1.0));',
  '    col = mix(col, uGlow, crack * 0.55);',
  '  }',
  '  // Giới hạn độ đục thân cột trên cao <= 0.46 đúng chuẩn GDD 2.4 chống overdraw & không che nhân vật',
  '  float alpha = clamp(pattern * vertMask * (0.42 + baseHot * 0.45), 0.0, 0.68) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _groundGeo = null;
let _colGeo = null;
let _baseGroundMat = null;
let _baseColMat = null;

function ensureShared() {
  if (_groundGeo) return;
  _groundGeo = new THREE.PlaneGeometry(2, 2);
  _groundGeo.rotateX(-Math.PI / 2);

  _colGeo = new THREE.CylinderGeometry(0.66, 0.78, 1.0, 16, 8, true);
  _colGeo.translate(0, 0.5, 0);

  _baseGroundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_WARN_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uCharge: { value: 0 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  _baseColMat = new THREE.ShaderMaterial({
    vertexShader: COLUMN_VERT,
    fragmentShader: COLUMN_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uStyle: { value: 0 },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export function createCotBayNguHanh(ctx, { styleIndex = 0, height = 4.4 } = {}) {
  ensureShared();
  const { scene, palette, quality = 'mid', timing } = ctx;
  const radius = ctx.radius || 0.85;

  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  scene.add(root);

  const groundMat = _baseGroundMat.clone();
  groundMat.uniforms.uPrimary.value.copy(palette.primary);
  groundMat.uniforms.uSecondary.value.copy(palette.secondary);
  groundMat.uniforms.uGlow.value.copy(palette.glow);
  const groundMesh = new THREE.Mesh(_groundGeo, groundMat);
  groundMesh.position.y = 0.035;
  groundMesh.scale.setScalar(radius * 1.18);
  groundMesh.renderOrder = 10;
  root.add(groundMesh);

  const colMat = _baseColMat.clone();
  colMat.uniforms.uPrimary.value.copy(palette.primary);
  colMat.uniforms.uSecondary.value.copy(palette.secondary);
  colMat.uniforms.uGlow.value.copy(palette.glow);
  colMat.uniforms.uDark.value.copy(palette.dark);
  colMat.uniforms.uStyle.value = styleIndex;
  if (styleIndex === 3) colMat.blending = THREE.NormalBlending;
  const colMesh = new THREE.Mesh(_colGeo, colMat);
  colMesh.visible = false;
  colMesh.renderOrder = 12;
  root.add(colMesh);

  // Mức Thấp chỉ vẽ 1 lớp cột (GDD 2.4); Trung/Cao thêm 1 lõi xoắn mảnh bên trong
  let innerCol = null;
  let innerMat = null;
  if (quality !== 'low') {
    innerMat = _baseColMat.clone();
    innerMat.uniforms.uPrimary.value.copy(palette.glow);
    innerMat.uniforms.uSecondary.value.copy(palette.primary);
    innerMat.uniforms.uGlow.value.copy(palette.glow);
    innerMat.uniforms.uDark.value.copy(palette.dark);
    innerMat.uniforms.uStyle.value = styleIndex;
    innerCol = new THREE.Mesh(_colGeo, innerMat);
    innerCol.visible = false;
    innerCol.renderOrder = 13;
    root.add(innerCol);
  }

  const chargeMs = Math.max(50, timing?.charge ?? 1000);
  const burstMs = Math.max(80, timing?.burst ?? 600);
  const fadeMs = Math.max(60, timing?.fade ?? 300);

  let sparks = null;
  let phaseElapsed = 0;
  let totalTime = 0;
  let done = false;
  let disposed = false;

  return {
    onPhase(phase) {
      phaseElapsed = 0;
      if (phase === 'burst') {
        colMesh.visible = true;
        if (innerCol) innerCol.visible = true;
        if (quality !== 'low') {
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ctx.origin.x, ctx.origin.y + 0.15, ctx.origin.z),
            direction: new THREE.Vector3(0, 1, 0),
            count: quality === 'high' ? 22 : 12,
            spreadAngle: 55,
            verticalSpread: 35,
            speedMin: 2.8,
            speedMax: 6.5,
            gravity: styleIndex === 2 ? -1.5 : 8.5,
            drag: 2.2,
            sizeMin: 0.05,
            sizeMax: 0.12,
            stretch: 2.2,
            lifeMin: 0.22,
            lifeMax: 0.48,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: radius * 0.45,
          });
        }
        return { shake: 0.06 };
      }
      return null;
    },

    update(dt, phase) {
      if (disposed || done) return;
      phaseElapsed += dt * 1000;
      totalTime += dt;
      groundMat.uniforms.uTime.value = totalTime;
      colMat.uniforms.uTime.value = totalTime;
      if (innerMat) innerMat.uniforms.uTime.value = -totalTime * 1.3;

      if (phase === 'charge') {
        const p = Math.min(1, phaseElapsed / chargeMs);
        groundMat.uniforms.uCharge.value = p;
        groundMat.uniforms.uOpacity.value = 0.55 + p * 0.42;
      } else if (phase === 'burst') {
        const p = Math.min(1, phaseElapsed / burstMs);
        const rise = 1 - Math.pow(1 - Math.min(1, p * 4.2), 3);
        const curH = Math.max(0.1, height * rise);
        colMesh.scale.set(radius, curH, radius);
        colMat.uniforms.uOpacity.value = 0.92;
        if (innerCol && innerMat) {
          innerCol.scale.set(radius * 0.55, curH * 0.95, radius * 0.55);
          innerMat.uniforms.uOpacity.value = 0.55;
        }
        groundMat.uniforms.uCharge.value = 1.0;
        groundMat.uniforms.uOpacity.value = 0.98;
      } else if (phase === 'fade') {
        const p = Math.min(1, phaseElapsed / fadeMs);
        const inv = 1 - p;
        colMat.uniforms.uOpacity.value = inv * inv * 0.9;
        colMesh.scale.set(radius * (1 - p * 0.25), height * (1 - p * 0.15), radius * (1 - p * 0.25));
        if (innerMat) innerMat.uniforms.uOpacity.value = inv * inv * 0.5;
        groundMat.uniforms.uOpacity.value = inv * 0.9;
        if (p >= 1 && (!sparks || sparks.isFinished())) done = true;
      }

      if (sparks) sparks.update(dt);
    },

    isDone() {
      return done;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(root);
      groundMat.dispose();
      colMat.dispose();
      if (innerMat) innerMat.dispose();
      if (sparks) sparks.dispose();
    },
  };
}
