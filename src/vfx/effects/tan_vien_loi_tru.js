// src/vfx/effects/tan_vien_loi_tru.js
// Cửu Thiên Lôi Trụ Giáng Mắt Trận 3D (Tuyệt kỹ giai đoạn 2 của Đại Boss Cự Thần Lôi Ấn Map 10):
// - Thay thế kiểu giọt phẳng 2D cũ bằng Trụ Sấm Sét 3D khối trụ xoắn kép (depthTest: true) + màn khói giông tối tạo tương phản 1A + Mắt Trận Bát Quái Đông Sơn 3D dưới đất + 12 tia sét con văng tỏa trên sàn!

import * as THREE from 'three';

const SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const THUNDER_PILLAR_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uStrike;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  if (1.0 - y > uStrike) discard;',
  '  float jag1 = sin(y * 28.0 + uTime * 36.0) * 0.55 + cos(y * 54.0 - uTime * 28.0) * 0.28;',
  '  float bolt1 = exp(-abs(sin(ang + jag1)) * 11.5);',
  '  float bolt2 = exp(-abs(sin(ang * 2.0 - jag1 * 1.3 + 1.2)) * 13.0);',
  '  float core = 0.22 + 0.45 * pow(0.5 + 0.5 * sin(ang * 3.0 - y * 12.0 + uTime * 24.0), 2.0);',
  '  float topFade = 1.0 - smoothstep(0.75, 1.0, y);',
  '  // Lớp vỏ khói giông sẫm bao ngoài + kìm độ sáng tia sét không gây lóa trắng (anti-whiteout) nhân vật bên trong!',
  '  float darkShroud = (0.52 + 0.22 * core) * topFade * uOpacity;',
  '  float hotBolt = clamp((bolt1 * 0.88 + bolt2 * 0.68) * topFade, 0.0, 0.95) * uOpacity;',
  '  float alpha = clamp(max(darkShroud * 0.78, hotBolt * 0.86), 0.0, 0.92);',
  '  if (alpha < 0.01) discard;',
  '  vec3 stormDark = vec3(0.035, 0.04, 0.09);',
  '  vec3 boltCol = mix(uPrimary * 0.96, mix(uPrimary, uGlow, 0.58), clamp(bolt1 * 0.78 + bolt2 * 0.4, 0.0, 1.0));',
  '  gl_FragColor = vec4(stormDark * darkShroud + boltCol * hotBolt, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const SEAL_EYE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uCool;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  // Mắt trận bát giác Đông Sơn + 12 cánh sao mặt trời',
  '  float octR = r / max(0.72, cos(mod(a + 0.392699, 0.785398) - 0.392699));',
  '  float octBorder = smoothstep(0.82, 0.87, octR) * (1.0 - smoothstep(0.92, 0.98, octR));',
  '  float sun12 = pow(abs(cos((a - uTime * 2.0) * 6.0)), 10.0) * smoothstep(0.18, 0.36, r) * (1.0 - smoothstep(0.74, 0.86, r));',
  '  float groundArcs = exp(-abs(sin(a * 5.0 + sin(r * 22.0 - uTime * 20.0) * 1.4)) * 9.0) * (1.0 - smoothstep(0.25, 0.98, r)) * (1.0 - uCool);',
  '  float scorch = (1.0 - smoothstep(0.18, 0.96, r)) * 0.78;',
  '',
  '  float hot = (octBorder * 0.95 + sun12 * 0.82 + groundArcs * 1.05 + (1.0 - smoothstep(0.0, 0.28, r)) * 0.52) * (1.0 - uCool * 0.72);',
  '  float alpha = clamp(max(scorch, min(1.0, hot)) * uOpacity, 0.0, 0.94);',
  '  if (alpha < 0.01) discard;',
  '  vec3 darkGround = vec3(0.04, 0.03, 0.06);',
  '  vec3 hotCol = mix(uPrimary, mix(uPrimary, uGlow, 0.62), clamp(groundArcs * 0.75 + octBorder * 0.45, 0.0, 1.0));',
  '  vec3 col = mix(darkGround, hotCol, clamp(hot, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const ARC_RIBBON_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const ARC_RIBBON_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float y = vUv.y;',
  '  float jag = sin(y * 22.0 - uTime * 32.0) * 0.24 + cos(y * 41.0 + uTime * 24.0) * 0.12;',
  '  float d = abs((vUv.x - 0.5) * 2.0 - jag);',
  '  float core = exp(-d * 11.0) * (1.0 - smoothstep(0.65, 1.0, y));',
  '  float alpha = clamp(core * uOpacity, 0.0, 0.95);',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow * 1.3, clamp(core, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

let _pillarGeo = null;
let _coreGeo = null;
let _sealGeo = null;
let _arcGeo = null;
let _basePillarMat = null;
let _baseSealMat = null;
let _baseArcMat = null;

function ensureShared() {
  if (_pillarGeo) return;
  _pillarGeo = new THREE.CylinderGeometry(0.55, 0.72, 7.6, 18, 1, true);
  _pillarGeo.translate(0, 3.8, 0);

  _coreGeo = new THREE.CylinderGeometry(0.18, 0.28, 7.6, 12, 1, true);
  _coreGeo.translate(0, 3.8, 0);

  _sealGeo = new THREE.PlaneGeometry(2, 2);
  _sealGeo.rotateX(-Math.PI / 2);

  _arcGeo = new THREE.PlaneGeometry(0.32, 1.25);
  _arcGeo.translate(0, 0.625, 0);

  _basePillarMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: THUNDER_PILLAR_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffb438) },
      uGlow: { value: new THREE.Color(0xd8f8ff) },
      uTime: { value: 0 },
      uStrike: { value: 0 },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  _baseSealMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: SEAL_EYE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffa830) },
      uGlow: { value: new THREE.Color(0xe6fbff) },
      uTime: { value: 0 },
      uCool: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  _baseArcMat = new THREE.ShaderMaterial({
    vertexShader: ARC_RIBBON_VERT,
    fragmentShader: ARC_RIBBON_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffbe42) },
      uGlow: { value: new THREE.Color(0xe6fcff) },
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
  id: 'tan_vien_loi_tru',
  budget: { low: 12, mid: 24, high: 40 },

  create(ctx) {
    ensureShared();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const radius = ctx.radius || 1.75;
    const target = ctx.targetPoint ? ctx.targetPoint.clone() : ctx.origin.clone();

    const chargeMs = Math.max(30, timing?.charge ?? 110);
    const burstMs = Math.max(80, timing?.burst ?? 280);
    const fadeMs = Math.max(150, timing?.fade ?? 680);

    const root = new THREE.Group();
    root.position.set(target.x, target.y || 0, target.z);
    scene.add(root);

    const pillarMat = _basePillarMat.clone();
    if (palette?.primary) pillarMat.uniforms.uPrimary.value.copy(palette.primary);
    const pillarOuter = new THREE.Mesh(_pillarGeo, pillarMat);
    const wScale = Math.max(0.75, radius * 0.62);
    pillarOuter.scale.set(wScale, 1, wScale);
    pillarOuter.renderOrder = 26;
    const pillarInner = new THREE.Mesh(_coreGeo, pillarMat);
    pillarInner.scale.set(wScale, 1, wScale);
    pillarInner.rotation.y = 1.2;
    pillarInner.renderOrder = 27;
    root.add(pillarOuter, pillarInner);

    const sealMat = _baseSealMat.clone();
    if (palette?.primary) sealMat.uniforms.uPrimary.value.copy(palette.primary);
    const sealMesh = new THREE.Mesh(_sealGeo, sealMat);
    sealMesh.position.y = 0.042;
    sealMesh.scale.set(radius, 1, radius);
    sealMesh.renderOrder = 18;
    root.add(sealMesh);

    const arcCount = quality === 'low' ? 6 : quality === 'mid' ? 10 : 14;
    const arcMat = _baseArcMat.clone();
    if (palette?.primary) arcMat.uniforms.uPrimary.value.copy(palette.primary);
    const arcMesh = new THREE.InstancedMesh(_arcGeo, arcMat, arcCount);
    arcMesh.frustumCulled = false;
    arcMesh.visible = false;
    arcMesh.renderOrder = 28;
    root.add(arcMesh);

    const arcs = [];
    for (let i = 0; i < arcCount; i++) {
      const ang = (i / arcCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      arcs.push({
        ang,
        tilt: 0.45 + Math.random() * 0.65,
        len: (0.75 + Math.random() * 0.7) * (radius / 1.5),
      });
    }

    let time = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          arcMesh.visible = true;
          return { shake: 0.22 };
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (disposed || done) return;
        time += dt;
        pillarMat.uniforms.uTime.value = time;
        sealMat.uniforms.uTime.value = time;
        arcMat.uniforms.uTime.value = time;

        if (phase === 'charge') {
          const cp = Math.min(1, tMs / chargeMs);
          pillarMat.uniforms.uStrike.value = cp;
          pillarMat.uniforms.uOpacity.value = 0.65 + 0.35 * cp;
          sealMat.uniforms.uOpacity.value = cp * 0.6;
          sealMat.uniforms.uCool.value = 0;
          return;
        }

        if (phase === 'burst') {
          const bp = Math.min(1, (tMs - chargeMs) / burstMs);
          pillarMat.uniforms.uStrike.value = 1.0;
          pillarMat.uniforms.uOpacity.value = 1.0 - bp * 0.18;
          const pulseW = wScale * (1.18 - bp * 0.25);
          pillarOuter.scale.set(pulseW, 1, pulseW);
          pillarOuter.rotation.y = time * 8.0;

          sealMat.uniforms.uOpacity.value = 0.98;
          sealMat.uniforms.uCool.value = bp * 0.15;
          arcMat.uniforms.uOpacity.value = 1.0 - bp * 0.25;

          for (let i = 0; i < arcCount; i++) {
            const a = arcs[i];
            const dist = radius * (0.18 + bp * 0.55);
            _dummy.position.set(Math.cos(a.ang) * dist, 0.05, Math.sin(a.ang) * dist);
            _dummy.rotation.set(0, -a.ang, -a.tilt);
            _dummy.scale.set(1, a.len * (0.65 + 0.55 * Math.sin(bp * Math.PI)), 1);
            _dummy.updateMatrix();
            arcMesh.setMatrixAt(i, _dummy.matrix);
          }
          arcMesh.instanceMatrix.needsUpdate = true;
        } else if (phase === 'fade') {
          const fp = Math.min(1, (tMs - chargeMs - burstMs) / fadeMs);
          const inv = 1 - fp;
          const pShrink = Math.max(0.01, wScale * Math.max(0, 1 - fp * 2.4));
          pillarOuter.scale.set(pShrink, 1, pShrink);
          pillarInner.scale.set(pShrink, 1, pShrink);
          pillarMat.uniforms.uOpacity.value = Math.max(0, 1 - fp * 2.4);
          pillarOuter.visible = fp < 0.45;
          pillarInner.visible = fp < 0.45;

          arcMat.uniforms.uOpacity.value = Math.max(0, 1 - fp * 2.8);
          arcMesh.visible = fp < 0.38;

          sealMat.uniforms.uCool.value = 0.15 + fp * 0.85;
          sealMat.uniforms.uOpacity.value = inv;
          if (fp >= 1) done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        arcMesh.dispose();
        pillarMat.dispose();
        sealMat.dispose();
        arcMat.dispose();
      },
    };
  },
};
