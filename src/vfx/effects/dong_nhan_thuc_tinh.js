// src/vfx/effects/dong_nhan_thuc_tinh.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createDauDat } from './_khoi/dau_dat.js';
import { createSongChan } from './_khoi/song_chan.js';
import { NUT_THAN_VERT, NUT_THAN_FRAG } from '../shaders/nut_dong_nhan_shader.js';

const BUDGET = { low: 40, mid: 120, high: 300 };

const EYE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const EYE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float d = length(p);',
  '  if (d > 1.0) discard;',
  '  float core = 1.0 - smoothstep(0.0, 0.32, d);',
  '  float halo = 1.0 - smoothstep(0.12, 1.0, d);',
  '  float flare = (1.0 - smoothstep(0.0, 0.16, abs(p.y))) * (1.0 - smoothstep(0.0, 0.95, abs(p.x)));',
  '  float a = clamp(halo * 0.55 + core * 0.85 + flare * 0.5, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlowColor, clamp(core + flare * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const DUST_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const DUST_FRAG = [
  'uniform vec3 uColor;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  float d = length(vUv * 2.0 - 1.0);',
  '  if (d > 1.0) discard;',
  '  float a = (1.0 - smoothstep(0.15, 1.0, d)) * vAlpha;',
  '  if (a <= 0.005) discard;',
  '  gl_FragColor = vec4(uColor, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const CHUNK_VERT = [
  'varying vec3 vWorldNorm;',
  'varying vec3 vLocal;',
  'void main() {',
  '  vLocal = position;',
  '  vWorldNorm = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const CHUNK_FRAG = [
  'uniform vec3 uLightCol;',
  'uniform vec3 uMidCol;',
  'uniform vec3 uDarkCol;',
  'uniform float uOpacity;',
  'varying vec3 vWorldNorm;',
  'varying vec3 vLocal;',
  'void main() {',
  '  vec3 n = normalize(vWorldNorm);',
  '  float ndl = dot(n, normalize(vec3(0.5, 0.82, 0.35)));',
  '  float lit = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);',
  '  vec3 bronzeFace = mix(uDarkCol, uMidCol, smoothstep(0.12, 0.68, lit));',
  '  float fractureRim = smoothstep(0.28, 0.52, length(vLocal));',
  '  vec3 col = mix(bronzeFace, uLightCol, clamp(fractureRim * 0.82 + smoothstep(0.75, 0.98, lit) * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SEAL_RING_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'void main() {',
  '  vUv = uv;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SEAL_RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform vec3 uDark;',
  'uniform float uHeat;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float rune = step(0.38, fract(vUv.x * 16.0 + uTime * 0.8));',
  '  float pulse = 0.65 + 0.35 * sin(vUv.x * 37.699 + uTime * 7.0);',
  '  float rim = clamp(abs(vNormal.y) * 0.6 + 0.4, 0.0, 1.0);',
  '  vec3 base = mix(uDark * 0.45, uPrimary, clamp(uHeat * 0.85 + rune * 0.35, 0.0, 1.0));',
  '  vec3 col = mix(base, uGlowColor, clamp(rune * pulse * uHeat * rim, 0.0, 1.0));',
  '  float a = clamp((0.58 + rune * 0.42) * uOpacity, 0.0, 1.0);',
  '  gl_FragColor = vec4(col * a, a * 0.72);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedShellGeo = null;
let sharedShellMat = null;
let sharedEyeGeo = null;
let sharedEyeMat = null;
let sharedDustGeo = null;
let sharedDustMat = null;
let sharedChunkGeo = null;
let sharedChunkMat = null;
let sharedSealHoopGeo = null;
let sharedSealRingMat = null;
let sharedSealArcGeo = null;

function buildAngularShardGeo() {
  const base = new THREE.OctahedronGeometry(0.5, 0);
  const nonIndexed = base.toNonIndexed();
  base.dispose();
  const pos = nonIndexed.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Lam det va meo goc canh co dinh
    const skewX = x > 0 ? 1.18 : 0.86;
    const skewZ = z > 0 ? 1.12 : 0.82;
    x *= skewX;
    y *= 0.42;
    z *= skewZ;
    if (y > 0.05) {
      x += 0.08;
      z -= 0.06;
    }
    pos.setXYZ(i, x, y, z);
  }
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function ensureShared() {
  if (!sharedShellGeo) {
    sharedShellGeo = new THREE.CapsuleGeometry(0.92, 1.16, 8, 16);
    sharedShellMat = new THREE.ShaderMaterial({
      vertexShader: NUT_THAN_VERT,
      fragmentShader: NUT_THAN_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uGlow: { value: 0 },
        uFlash: { value: 0 },
        uOpacity: { value: 0 },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uDark: { value: new THREE.Color(0x6b5320) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide
    });
  }
  if (!sharedEyeGeo) {
    sharedEyeGeo = new THREE.PlaneGeometry(0.42, 0.42);
    sharedEyeMat = new THREE.ShaderMaterial({
      vertexShader: EYE_VERT,
      fragmentShader: EYE_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }
  if (!sharedDustGeo) {
    sharedDustGeo = new THREE.PlaneGeometry(1, 1);
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x8e8679) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
  }
  if (!sharedChunkGeo) {
    sharedChunkGeo = buildAngularShardGeo();
    sharedChunkMat = new THREE.ShaderMaterial({
      vertexShader: CHUNK_VERT,
      fragmentShader: CHUNK_FRAG,
      uniforms: {
        uLightCol: { value: new THREE.Color(0xffb43a) },
        uMidCol: { value: new THREE.Color(0x5c3e18) },
        uDarkCol: { value: new THREE.Color(0x181007) },
        uOpacity: { value: 1 }
      },
      transparent: true,
      depthWrite: true,
      blending: THREE.NormalBlending
    });
  }
  if (!sharedSealHoopGeo) {
    sharedSealHoopGeo = new THREE.TorusGeometry(0.98, 0.052, 8, 32);
    sharedSealArcGeo = new THREE.TorusGeometry(0.46, 0.052, 6, 10, Math.PI * 0.34);
    sharedSealRingMat = new THREE.ShaderMaterial({
      vertexShader: SEAL_RING_VERT,
      fragmentShader: SEAL_RING_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uDark: { value: new THREE.Color(0x3a280c) },
        uHeat: { value: 0 },
        uTime: { value: 0 },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  }
}

function getCounts(quality) {
  if (quality === 'low') {
    return { dust: 12, chunks: 16, wave: 12 };
  }
  if (quality === 'mid') {
    return { dust: 35, chunks: 50, wave: 35 };
  }
  return { dust: 80, chunks: 130, wave: 90 };
}

const _dummy = new THREE.Object3D();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _eyeBase = new THREE.Vector3();

export default {
  id: 'dong_nhan_thuc_tinh',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const counts = getCounts(quality);
    const origin = ctx.origin.clone();
    _dir.copy(ctx.direction || new THREE.Vector3(0, 0, 1));
    _dir.y = 0;
    if (_dir.lengthSq() < 0.0001) {
      _dir.set(0, 0, 1);
    } else {
      _dir.normalize();
    }
    const facing = _dir.clone();
    const radius = ctx.radius || 1.0;
    const height = ctx.range || 3.0;
    const timing = ctx.timing || { charge: 1500, burst: 500, fade: 800 };
    const chargeMs = Math.max(100, timing.charge || 1500);
    const burstMs = Math.max(100, timing.burst || 500);
    const fadeMs = Math.max(100, timing.fade || 800);
    const totalMs = chargeMs + burstMs + fadeMs;

    const palette = ctx.palette || {};
    const primaryCol = palette.primary || new THREE.Color(0xf4e3a8);
    const secondaryCol = palette.secondary || new THREE.Color(0xd9a441);
    const glowCol = palette.glow || new THREE.Color(0xfffbe6);
    const darkCol = palette.dark || new THREE.Color(0x6b5320);

    // 1. Vo nut than tuong
    const shellMat = sharedShellMat.clone();
    shellMat.uniforms.uPrimary.value.copy(primaryCol);
    shellMat.uniforms.uGlowColor.value.copy(glowCol);
    shellMat.uniforms.uDark.value.copy(darkCol);
    const shellMesh = new THREE.Mesh(sharedShellGeo, shellMat);
    shellMesh.position.set(origin.x, origin.y + height * 0.5, origin.z);
    shellMesh.scale.set(radius, height / 3.0, radius);
    shellMesh.renderOrder = 15;
    scene.add(shellMesh);

    // 2. Hoa van trong dong duoi chan (nen toi 0.72 de noi khoi tren moi nen da)
    const dauDat = createDauDat(scene, {
      origin: origin,
      radius: radius * 2.95,
      color: primaryCol,
      coreColor: glowCol,
      opacity: 0,
      additive: true,
      darkUnder: 0.72,
      rotSpeed: 0.26,
      yOffset: 0.03
    });

    // 2b. 3 Vong xich dong phong an 3D siet quanh than tuong -> vo tung khi thuc tinh
    const sealRingMat = sharedSealRingMat.clone();
    sealRingMat.uniforms.uPrimary.value.copy(secondaryCol);
    sealRingMat.uniforms.uGlowColor.value.copy(glowCol);
    sealRingMat.uniforms.uDark.value.copy(darkCol);
    const sealHoops = [];
    const hoopSpecs = [
      { yFrac: 0.27, scale: 1.06, tiltX: 1.36, tiltZ: 0.24, spd: 1.35 },
      { yFrac: 0.53, scale: 1.16, tiltX: 1.78, tiltZ: -0.28, spd: -1.65 },
      { yFrac: 0.77, scale: 1.02, tiltX: 1.42, tiltZ: 0.19, spd: 1.95 }
    ];
    for (let i = 0; i < hoopSpecs.length; i++) {
      const hs = hoopSpecs[i];
      const hm = new THREE.Mesh(sharedSealHoopGeo, sealRingMat);
      hm.position.set(origin.x, origin.y + height * hs.yFrac, origin.z);
      hm.rotation.set(hs.tiltX, i * 1.05, hs.tiltZ);
      hm.scale.setScalar(radius * hs.scale);
      hm.renderOrder = 20;
      scene.add(hm);
      sealHoops.push({ mesh: hm, spec: hs });
    }

    const arcCount = quality === 'low' ? 9 : (quality === 'mid' ? 15 : 21);
    const sealArcMat = sharedChunkMat.clone();
    sealArcMat.uniforms.uLightCol.value.copy(glowCol);
    sealArcMat.uniforms.uMidCol.value.copy(secondaryCol);
    sealArcMat.uniforms.uDarkCol.value.copy(darkCol).multiplyScalar(0.55);
    const sealArcMesh = new THREE.InstancedMesh(sharedSealArcGeo, sealArcMat, arcCount);
    sealArcMesh.frustumCulled = false;
    sealArcMesh.visible = false;
    sealArcMesh.renderOrder = 21;
    scene.add(sealArcMesh);
    const sealArcState = [];
    for (let i = 0; i < arcCount; i++) {
      sealArcState.push({
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
        sc: radius * 0.85, age: 0, life: 1
      });
    }

    // 3. Hai mat bung sang (depthTest bat)
    const eyeMat = sharedEyeMat.clone();
    eyeMat.uniforms.uPrimary.value.copy(primaryCol);
    eyeMat.uniforms.uGlowColor.value.copy(glowCol);
    const eyeMesh = new THREE.InstancedMesh(sharedEyeGeo, eyeMat, 2);
    eyeMesh.frustumCulled = false;
    eyeMesh.renderOrder = 25;
    scene.add(eyeMesh);

    _right.crossVectors(_up, facing).normalize();
    _eyeBase.set(
      origin.x + facing.x * (radius * 0.42),
      origin.y + height * (2.78 / 3.0),
      origin.z + facing.z * (radius * 0.42)
    );
    const eyeOffset = 0.14 * (radius / 1.0);
    const eyePos0 = new THREE.Vector3(
      _eyeBase.x + _right.x * eyeOffset,
      _eyeBase.y,
      _eyeBase.z + _right.z * eyeOffset
    );
    const eyePos1 = new THREE.Vector3(
      _eyeBase.x - _right.x * eyeOffset,
      _eyeBase.y,
      _eyeBase.z - _right.z * eyeOffset
    );

    function updateEyes(scale, opacity) {
      eyeMat.uniforms.uOpacity.value = opacity;
      eyeMesh.visible = opacity > 0.005;
      if (!eyeMesh.visible) return;
      _dummy.position.copy(eyePos0);
      faceFixedCamera(_dummy, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      eyeMesh.setMatrixAt(0, _dummy.matrix);

      _dummy.position.copy(eyePos1);
      faceFixedCamera(_dummy, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      eyeMesh.setMatrixAt(1, _dummy.matrix);
      eyeMesh.instanceMatrix.needsUpdate = true;
    }
    updateEyes(0.01, 0);

    // 4. Bui da xam roi la ta trong nhip tu luc
    const dustGeo = sharedDustGeo.clone();
    const dustAlphaArr = new Float32Array(counts.dust);
    dustGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(dustAlphaArr, 1));
    const dustMat = sharedDustMat.clone();
    const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, counts.dust);
    dustMesh.frustumCulled = false;
    dustMesh.renderOrder = 18;
    scene.add(dustMesh);

    const dustState = [];
    const chargeSec = chargeMs * 0.001;
    for (let i = 0; i < counts.dust; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = radius * (0.75 + Math.random() * 0.35);
      dustState.push({
        x: origin.x + Math.cos(ang) * r,
        y: origin.y + 0.3 + Math.random() * (height * 0.85),
        z: origin.z + Math.sin(ang) * r,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.45 + Math.random() * 0.65),
        vz: (Math.random() - 0.5) * 0.35,
        size: 0.22 + Math.random() * 0.28,
        age: Math.random() * chargeSec * 0.7,
        life: Math.max(0.35, chargeSec * (0.35 + Math.random() * 0.35)),
        roll: Math.random() * Math.PI * 2
      });
    }

    // 5. Manh da goc canh det vang ra trong nhip bung no
    const chunkMat = sharedChunkMat.clone();
    const chunkMesh = new THREE.InstancedMesh(sharedChunkGeo, chunkMat, counts.chunks);
    chunkMesh.frustumCulled = false;
    chunkMesh.visible = false;
    chunkMesh.renderOrder = 16;
    scene.add(chunkMesh);

    const chunkState = [];
    for (let i = 0; i < counts.chunks; i++) {
      chunkState.push({
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        sx: 0.2, sy: 0.15, sz: 0.2,
        life: 1,
        age: 0
      });
    }

    let chunksActive = false;
    let songChan = null;
    let done = false;

    function spawnChunks() {
      chunksActive = true;
      chunkMesh.visible = true;
      const totalBurstFadeSec = (burstMs + fadeMs) * 0.001;
      for (let i = 0; i < counts.chunks; i++) {
        const c = chunkState[i];
        const ang = Math.random() * Math.PI * 2;
        const hNorm = 0.12 + Math.random() * 0.82;
        const r = radius * (0.8 + Math.random() * 0.18);
        c.x = origin.x + Math.cos(ang) * r;
        c.y = origin.y + hNorm * height;
        c.z = origin.z + Math.sin(ang) * r;
        const spd = 2.4 + Math.random() * 3.6;
        c.vx = Math.cos(ang) * spd;
        c.vy = 1.6 + Math.random() * 3.4;
        c.vz = Math.sin(ang) * spd;
        c.rx = Math.random() * Math.PI * 2;
        c.ry = Math.random() * Math.PI * 2;
        c.rz = Math.random() * Math.PI * 2;
        c.vrx = (Math.random() - 0.5) * 11;
        c.vry = (Math.random() - 0.5) * 11;
        c.vrz = (Math.random() - 0.5) * 11;
        const baseSize = 0.12 + Math.random() * 0.23;
        c.sx = baseSize * (0.9 + Math.random() * 0.35);
        c.sy = baseSize * (0.55 + Math.random() * 0.45);
        c.sz = baseSize * (0.8 + Math.random() * 0.35);
        c.age = 0;
        c.life = totalBurstFadeSec * (0.55 + Math.random() * 0.32);
      }

      sealArcMesh.visible = true;
      for (let i = 0; i < arcCount; i++) {
        const sa = sealArcState[i];
        const ringIdx = i % hoopSpecs.length;
        const hs = hoopSpecs[ringIdx];
        const ang = (i / arcCount) * Math.PI * 2 + Math.random() * 0.35;
        const r = radius * hs.scale;
        sa.x = origin.x + Math.cos(ang) * r;
        sa.y = origin.y + height * hs.yFrac;
        sa.z = origin.z + Math.sin(ang) * r;
        const spd = 3.6 + Math.random() * 4.2;
        sa.vx = Math.cos(ang) * spd;
        sa.vy = 1.4 + Math.random() * 2.8;
        sa.vz = Math.sin(ang) * spd;
        sa.rx = hs.tiltX + (Math.random() - 0.5) * 0.5;
        sa.ry = ang;
        sa.rz = hs.tiltZ + (Math.random() - 0.5) * 0.5;
        sa.vrx = (Math.random() - 0.5) * 12.0;
        sa.vry = (Math.random() - 0.5) * 12.0;
        sa.vrz = (Math.random() - 0.5) * 12.0;
        sa.sc = radius * (0.68 + Math.random() * 0.36);
        sa.age = 0;
        sa.life = totalBurstFadeSec * (0.62 + Math.random() * 0.32);
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          spawnChunks();
          if (!songChan) {
            songChan = createSongChan(scene, {
              origin: origin,
              direction: facing,
              angle: 360,
              maxRadius: radius * 3.5,
              waveHeight: 0.45,
              waveCount: quality === 'low' ? 1 : 2,
              waveColor: secondaryCol,
              debrisColor: darkCol,
              maxParticles: counts.wave,
              particleLife: (burstMs + fadeMs) * 0.001 * 0.85,
              quality: quality,
              yOffset: 0.04,
              edgeLine: 0.65,
              debrisMode: 'up',
              debrisShape: 'rock',
              additive: false
            });
          }
          return { shake: 0.5 };
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (done) return;
        const safeDt = Math.min(dt, 0.05);

        if (phase === 'charge') {
          const p = Math.min(1, Math.max(0, tMs / chargeMs));
          shellMesh.visible = true;
          shellMat.uniforms.uProgress.value = p;
          shellMat.uniforms.uGlow.value = p * p;
          shellMat.uniforms.uFlash.value = 0;
          shellMat.uniforms.uOpacity.value = Math.min(1, p * 4.0);

          sealRingMat.uniforms.uTime.value = tMs * 0.001;
          sealRingMat.uniforms.uHeat.value = p * p;
          sealRingMat.uniforms.uOpacity.value = Math.min(1, p * 3.2);
          const jitter = p > 0.65 ? Math.sin(tMs * 0.09) * 0.035 * radius * ((p - 0.65) / 0.35) : 0;
          for (let i = 0; i < sealHoops.length; i++) {
            const h = sealHoops[i];
            h.mesh.visible = true;
            h.mesh.position.set(origin.x + jitter, origin.y + height * h.spec.yFrac, origin.z - jitter);
            h.mesh.rotation.z = h.spec.tiltZ + (tMs * 0.001) * h.spec.spd * (0.6 + p * 1.4);
            const squeeze = 1.0 - p * 0.08 + Math.sin(tMs * 0.025 + i) * 0.025 * p;
            h.mesh.scale.setScalar(radius * h.spec.scale * squeeze);
          }

          dauDat.setProgress(p);
          dauDat.setOpacity(p * 0.92);
          dauDat.setHeat(p * 0.32);

          if (p > 0.85) {
            const ep = (p - 0.85) / 0.15;
            updateEyes(0.45 + ep * 0.35, ep * 0.55);
          } else {
            updateEyes(0.01, 0);
          }
        } else if (phase === 'burst') {
          const bp = Math.min(1, Math.max(0, (tMs - chargeMs) / burstMs));
          const flash = Math.sin(bp * Math.PI);
          for (let i = 0; i < sealHoops.length; i++) sealHoops[i].mesh.visible = false;
          shellMesh.visible = bp < 0.75;
          shellMat.uniforms.uProgress.value = 1;
          shellMat.uniforms.uGlow.value = 1;
          shellMat.uniforms.uFlash.value = flash;
          shellMat.uniforms.uOpacity.value = Math.max(0, 1 - bp * 1.45);

          dauDat.setProgress(1);
          dauDat.setOpacity(0.88);
          dauDat.setHeat(0.22 + flash * 0.38);

          const eyeScale = 1.0 + Math.sin(Math.min(1, bp * 2.0) * Math.PI) * 0.65;
          updateEyes(eyeScale, 1.0);

          if (songChan) {
            songChan.setProgress(Math.min(1, bp * 1.1));
            songChan.setOpacity(1.0 - bp * 0.25);
          }
        } else if (phase === 'fade') {
          const fp = Math.min(1, Math.max(0, (tMs - chargeMs - burstMs) / fadeMs));
          const inv = 1 - fp;
          shellMesh.visible = false;

          dauDat.setOpacity(0.95 * inv);
          dauDat.setHeat(0.35 * inv);

          updateEyes(0.85 + 0.15 * inv, inv);

          if (songChan) {
            songChan.setProgress(1.0);
            songChan.setOpacity(0.75 * inv);
          }
          chunkMat.uniforms.uOpacity.value = Math.max(0, 1.0 - fp * 1.25);
          sealArcMat.uniforms.uOpacity.value = Math.max(0, 1.0 - fp * 1.2);
          if (tMs >= totalMs) {
            done = true;
          }
        }

        dauDat.update(safeDt);
        if (songChan) {
          songChan.update(safeDt);
        }

        // Cap nhat bui da roi
        const allowRespawn = phase === 'charge';
        const dustAttr = dustGeo.getAttribute('aAlpha');
        for (let i = 0; i < counts.dust; i++) {
          const d = dustState[i];
          d.age += safeDt;
          if (d.age >= d.life) {
            if (allowRespawn) {
              const cp = Math.min(1, Math.max(0.15, tMs / chargeMs));
              const ang = Math.random() * Math.PI * 2;
              const r = radius * (0.75 + Math.random() * 0.32);
              d.x = origin.x + Math.cos(ang) * r;
              d.y = origin.y + (0.15 + Math.random() * cp * 0.85) * height;
              d.z = origin.z + Math.sin(ang) * r;
              d.age = 0;
            } else {
              dustAlphaArr[i] = 0;
              _dummy.scale.setScalar(0.0001);
              _dummy.updateMatrix();
              dustMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
          }
          d.x += d.vx * safeDt;
          d.y = Math.max(origin.y + 0.05, d.y + d.vy * safeDt);
          d.z += d.vz * safeDt;
          const u = d.age / d.life;
          const fadeIn = Math.min(1, u * 4.0);
          const fadeOut = 1.0 - Math.max(0, (u - 0.5) * 2.0);
          dustAlphaArr[i] = fadeIn * fadeOut * 0.58;

          _dummy.position.set(d.x, d.y, d.z);
          faceFixedCamera(_dummy, d.roll);
          _dummy.scale.setScalar(d.size * (0.8 + u * 0.5));
          _dummy.updateMatrix();
          dustMesh.setMatrixAt(i, _dummy.matrix);
        }
        dustAttr.needsUpdate = true;
        dustMesh.instanceMatrix.needsUpdate = true;

        // Cap nhat manh da goc canh det
        if (chunksActive) {
          const gravity = 11.5;
          for (let i = 0; i < counts.chunks; i++) {
            const c = chunkState[i];
            c.age += safeDt;
            const u = Math.min(1, c.age / c.life);
            if (u >= 1) {
              _dummy.scale.setScalar(0.0001);
              _dummy.updateMatrix();
              chunkMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            c.vy -= gravity * safeDt;
            c.x += c.vx * safeDt;
            c.y += c.vy * safeDt;
            c.z += c.vz * safeDt;
            if (c.y < origin.y + 0.04) {
              c.y = origin.y + 0.04;
              c.vy *= -0.22;
              c.vx *= 0.62;
              c.vz *= 0.62;
              c.vrx *= 0.7;
              c.vry *= 0.7;
              c.vrz *= 0.7;
            }
            c.rx += c.vrx * safeDt;
            c.ry += c.vry * safeDt;
            c.rz += c.vrz * safeDt;

            const shrink = 1.0 - Math.max(0, (u - 0.65) / 0.35);
            _dummy.position.set(c.x, c.y, c.z);
            _dummy.rotation.set(c.rx, c.ry, c.rz);
            _dummy.scale.set(
              Math.max(0.0001, c.sx * shrink),
              Math.max(0.0001, c.sy * shrink),
              Math.max(0.0001, c.sz * shrink)
            );
            _dummy.updateMatrix();
            chunkMesh.setMatrixAt(i, _dummy.matrix);
          }
          chunkMesh.instanceMatrix.needsUpdate = true;

          for (let i = 0; i < arcCount; i++) {
            const sa = sealArcState[i];
            sa.age += safeDt;
            const u = Math.min(1, sa.age / sa.life);
            if (u >= 1) {
              _dummy.scale.setScalar(0.0001);
              _dummy.updateMatrix();
              sealArcMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            sa.vy -= gravity * 0.88 * safeDt;
            sa.x += sa.vx * safeDt;
            sa.y = Math.max(origin.y + 0.05, sa.y + sa.vy * safeDt);
            sa.z += sa.vz * safeDt;
            sa.rx += sa.vrx * safeDt;
            sa.ry += sa.vry * safeDt;
            sa.rz += sa.vrz * safeDt;
            const shrink = 1.0 - Math.max(0, (u - 0.62) / 0.38);
            _dummy.position.set(sa.x, sa.y, sa.z);
            _dummy.rotation.set(sa.rx, sa.ry, sa.rz);
            _dummy.scale.setScalar(Math.max(0.0001, sa.sc * shrink));
            _dummy.updateMatrix();
            sealArcMesh.setMatrixAt(i, _dummy.matrix);
          }
          sealArcMesh.instanceMatrix.needsUpdate = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(shellMesh);
        shellMat.dispose();
        scene.remove(eyeMesh); eyeMesh.dispose();
        eyeMat.dispose();
        scene.remove(dustMesh); dustMesh.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        scene.remove(chunkMesh); chunkMesh.dispose();
        chunkMat.dispose();
        for (let i = 0; i < sealHoops.length; i++) scene.remove(sealHoops[i].mesh);
        sealRingMat.dispose();
        scene.remove(sealArcMesh); sealArcMesh.dispose();
        sealArcMat.dispose();
        dauDat.dispose();
        if (songChan) {
          songChan.dispose();
          songChan = null;
        }
      }
    };
  }
};
