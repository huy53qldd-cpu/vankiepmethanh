// src/vfx/effects/boss_chet.js
import * as THREE from 'three';
import { createVongNo } from './_khoi/vong_no.js';
import { createDauDat } from './_khoi/dau_dat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { NUT_THAN_VERT, NUT_THAN_FRAG } from '../shaders/nut_dong_nhan_shader.js';
import {
  SOFT_PARTICLE_VERT,
  SOFT_PARTICLE_FRAG
} from '../shaders/vfx_session9_shaders.js';

const BUDGET = { low: 60, mid: 150, high: 400 };
const VONG_NO_PARTICLES = { low: 22, mid: 55, high: 136 };
const SHARD_COUNTS = { low: 8, mid: 11, high: 14 };
const CUSTOM_PARTICLES = { low: 30, mid: 84, high: 250 };
const RAY_COUNTS = { low: 8, mid: 12, high: 18 };

const BOSS_PILLAR_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vViewPos;',
  'void main() {',
  '  vUv = uv;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  vViewPos = -mvPos.xyz;',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const BOSS_PILLAR_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uHeight;',
  'uniform float uBottomClear;',
  'uniform float uFlash;',
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vViewPos;',
  '',
  'void main() {',
  '  vec3 n = normalize(vNormal);',
  '  vec3 v = normalize(vViewPos);',
  '  float facing = abs(dot(n, v));',
  '  float edgeSoft = smoothstep(0.05, 0.55, facing);',
  '  float ang = vUv.x * 6.2831853;',
  '  float spiral1 = sin(ang * 3.0 - vUv.y * 5.0 + uTime * 3.2) * 0.5 + 0.5;',
  '  float spiral2 = sin(ang * 5.0 - vUv.y * 7.5 + uTime * 5.0) * 0.5 + 0.5;',
  '  float streaks = pow(spiral1, 2.0) * 0.65 + pow(spiral2, 3.0) * 0.35;',
  '  float vertFade = (1.0 - smoothstep(0.45, 1.0, vUv.y)) * smoothstep(0.0, 0.08, vUv.y);',
  '  float yMeters = vUv.y * uHeight;',
  '  float lowZone = 1.0 - smoothstep(1.2, 2.2, yMeters);',
  '  float bottomMul = mix(1.0, 0.5, uBottomClear * lowZone);',
  '  float body = (0.24 + 0.76 * streaks) * vertFade * edgeSoft * bottomMul;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(streaks * 0.55 + uFlash, 0.0, 1.0));',
  '  float alpha = clamp(body * uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.005) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SHARD_VERT = [
  'varying vec3 vNormal;',
  'varying vec3 vLocalPos;',
  'void main() {',
  '  vLocalPos = position;',
  '  vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SHARD_FRAG = [
  'uniform float uOpacity;',
  'uniform vec3 uDarkColor;',
  'uniform vec3 uLightColor;',
  'uniform vec3 uEdgeColor;',
  'uniform vec3 uCoreColor;',
  'varying vec3 vNormal;',
  'varying vec3 vLocalPos;',
  '',
  'void main() {',
  '  vec3 n = normalize(vNormal);',
  '  vec3 lightDir = normalize(vec3(0.55, 0.78, 0.45));',
  '  float ndl = dot(n, lightDir) * 0.5 + 0.5;',
  '  vec3 faceCol = mix(uDarkColor, uLightColor, smoothstep(0.2, 0.85, ndl));',
  '  float radial = length(vLocalPos.xz) * 2.0;',
  '  float edgeMask = smoothstep(0.58, 0.96, radial);',
  '  vec3 rimCol = mix(uEdgeColor, uCoreColor, smoothstep(0.75, 1.0, radial));',
  '  vec3 col = mix(faceCol, rimCol, edgeMask * 0.9);',
  '  float alpha = clamp(uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SPIRIT_DRUM_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float bandTop = smoothstep(0.76, 0.82, vUv.y) * (1.0 - smoothstep(0.92, 0.98, vUv.y));',
  '  float bandBot = smoothstep(0.06, 0.12, vUv.y) * (1.0 - smoothstep(0.22, 0.28, vUv.y));',
  '  float fret = step(0.45, fract(vUv.x * 24.0 + uTime * 0.6));',
  '  float lacBird = step(0.55, fract(vUv.x * 8.0 - uTime * 0.35)) * smoothstep(0.32, 0.45, vUv.y) * (1.0 - smoothstep(0.58, 0.7, vUv.y));',
  '  float bodyMask = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));',
  '  float pattern = clamp(bandTop + bandBot + fret * (bandTop + bandBot) + lacBird * 0.95, 0.0, 1.0);',
  '  vec3 bronzeDark = uDark * 0.35;',
  '  vec3 goldCol = mix(uPrimary, uGlow, pattern * 0.72);',
  '  vec3 col = mix(bronzeDark, goldCol, 0.25 + pattern * 0.75);',
  '  float a = clamp(bodyMask * (0.38 + pattern * 0.62) * uOpacity, 0.0, 1.0);',
  '  gl_FragColor = vec4(col * a, a * 0.72);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedCrackGeo = null;
let sharedPillarGeo = null;
let sharedFlashGeo = null;
let sharedPlaneGeo = null;
let sharedRayGeo = null;
let sharedShardGeo = null;
let sharedShockTorusGeo = null;
let sharedSpiritDrumGeo = null;

let sharedCrackMat = null;
let sharedPillarMat = null;
let sharedFlashMat = null;
let sharedParticleMat = null;
let sharedRayMat = null;
let sharedShardMat = null;
let sharedShockTorusMat = null;
let sharedSpiritDrumMat = null;

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _rayDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

function createFlatShardGeometry() {
  // Flat 6-sided irregular polygon slab, diameter ~1.0, thickness ~0.16
  const geo = new THREE.CylinderGeometry(0.48, 0.42, 0.16, 6, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const warp = 0.85 + 0.25 * Math.sin(a * 3.0 + 0.7);
    pos.setX(i, x * warp);
    pos.setZ(i, z * warp);
  }
  geo.computeVertexNormals();
  return geo;
}

function ensureShared() {
  if (sharedCrackGeo) return;

  sharedCrackGeo = new THREE.CapsuleGeometry(0.92, 1.16, 8, 16);
  sharedPillarGeo = new THREE.CylinderGeometry(0.85, 0.6, 1, 20, 1, true);
  sharedPillarGeo.translate(0, 0.5, 0);
  sharedFlashGeo = new THREE.PlaneGeometry(2, 2);
  sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);
  sharedRayGeo = new THREE.PlaneGeometry(0.14, 1);
  sharedRayGeo.translate(0, 0.5, 0);
  sharedShardGeo = createFlatShardGeometry();
  sharedShockTorusGeo = new THREE.TorusGeometry(1.0, 0.065, 8, 40);
  sharedShockTorusGeo.rotateX(Math.PI * 0.5);
  sharedSpiritDrumGeo = new THREE.CylinderGeometry(1.18, 1.18, 0.92, 28, 1, true);

  sharedCrackMat = new THREE.ShaderMaterial({
    vertexShader: NUT_THAN_VERT,
    fragmentShader: NUT_THAN_FRAG,
    uniforms: {
      uProgress: { value: 0 },
      uGlow: { value: 0 },
      uFlash: { value: 0 },
      uOpacity: { value: 1 },
      uPrimary: { value: new THREE.Color(0xff7722) },
      uGlowColor: { value: new THREE.Color(0xfff5d6) },
      uDark: { value: new THREE.Color(0x2a1810) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  sharedPillarMat = new THREE.ShaderMaterial({
    vertexShader: BOSS_PILLAR_VERT,
    fragmentShader: BOSS_PILLAR_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHeight: { value: 12.0 },
      uBottomClear: { value: 0 },
      uFlash: { value: 0 },
      uColor: { value: new THREE.Color(0xff7722) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedFlashMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'uniform vec3 uColor;',
      'varying vec2 vUv;',
      'void main() {',
      '  float d = length(vUv * 2.0 - 1.0);',
      '  float core = 1.0 - smoothstep(0.0, 0.42, d);',
      '  float halo = 1.0 - smoothstep(0.15, 1.0, d);',
      '  vec3 col = mix(uColor, vec3(1.0), core);',
      '  float alpha = clamp((halo * 0.75 + core * 0.6) * uOpacity, 0.0, 1.0);',
      '  if (alpha < 0.01) discard;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xfff2cc) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedParticleMat = new THREE.ShaderMaterial({
    vertexShader: SOFT_PARTICLE_VERT,
    fragmentShader: SOFT_PARTICLE_FRAG,
    uniforms: {
      uOpacity: { value: 1 },
      uShape: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedRayMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'uniform vec3 uColor;',
      'uniform vec3 uCoreColor;',
      'varying vec2 vUv;',
      'void main() {',
      '  float across = 1.0 - abs(vUv.x - 0.5) * 2.0;',
      '  float along = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.18, 1.0, vUv.y));',
      '  float baseBright = 1.0 - smoothstep(0.0, 0.35, vUv.y);',
      '  vec3 col = mix(uColor, uCoreColor, clamp(across * 0.75 + baseBright * 0.4, 0.0, 1.0));',
      '  float alpha = clamp(across * along * uOpacity, 0.0, 1.0);',
      '  if (alpha < 0.01) discard;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xff9933) },
      uCoreColor: { value: new THREE.Color(0xffffff) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedShardMat = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT,
    fragmentShader: SHARD_FRAG,
    uniforms: {
      uOpacity: { value: 1 },
      uDarkColor: { value: new THREE.Color(0x2a1c16) },
      uLightColor: { value: new THREE.Color(0x6e4a35) },
      uEdgeColor: { value: new THREE.Color(0xff7722) },
      uCoreColor: { value: new THREE.Color(0xfff2cc) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide
  });

  sharedShockTorusMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'uniform vec3 uPrimary;',
      'uniform vec3 uGlow;',
      'varying vec2 vUv;',
      'void main() {',
      '  if (uOpacity <= 0.005) discard;',
      '  float pulse = 0.65 + 0.35 * sin(vUv.x * 37.699);',
      '  vec3 col = mix(uPrimary, uGlow, pulse * 0.78);',
      '  float a = clamp(uOpacity, 0.0, 1.0);',
      '  gl_FragColor = vec4(col * a, a * 0.55);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uOpacity: { value: 0 },
      uPrimary: { value: new THREE.Color(0xff7722) },
      uGlow: { value: new THREE.Color(0xfff5d6) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedSpiritDrumMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: SPIRIT_DRUM_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPrimary: { value: new THREE.Color(0xff9933) },
      uGlow: { value: new THREE.Color(0xfff5d6) },
      uDark: { value: new THREE.Color(0x2a1810) }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
}

export default {
  id: 'boss_chet',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const quality = ctx.quality || 'mid';
    const radius = ctx.radius > 0 ? ctx.radius : 1.0;
    const range = ctx.range > 0 ? ctx.range : 3.0;
    const timing = ctx.timing || { charge: 1000, burst: 600, fade: 1500 };
    const chargeMs = Math.max(100, timing.charge || 1000);
    const burstMs = Math.max(100, timing.burst || 600);
    const fadeMs = Math.max(200, timing.fade || 1500);

    const pal = ctx.palette || {};
    const primary = pal.primary ? pal.primary.clone() : new THREE.Color(0xff6622);
    const secondary = pal.secondary ? pal.secondary.clone() : new THREE.Color(0xffbb44);
    const glow = pal.glow ? pal.glow.clone() : new THREE.Color(0xfff0cc);
    const dark = pal.dark ? pal.dark.clone() : new THREE.Color(0x2c1b14);

    const origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();
    const centerPos = new THREE.Vector3(origin.x, origin.y + range * 0.5, origin.z);

    const root = new THREE.Group();
    root.position.copy(origin);
    ctx.scene.add(root);

    // Body cracks using existing project shader (transparent between cracks)
    const crackMat = sharedCrackMat.clone();
    crackMat.uniforms.uPrimary.value.copy(primary);
    crackMat.uniforms.uGlowColor.value.copy(glow);
    crackMat.uniforms.uDark.value.copy(dark);
    const crackMesh = new THREE.Mesh(sharedCrackGeo, crackMat);
    crackMesh.position.set(0, range * 0.5, 0);
    crackMesh.scale.set(radius, range / 3.0, radius);
    root.add(crackMesh);

    // Light rays bursting from body points (8 / 12 / 18), staggered from 250 ms onward
    const rayCount = RAY_COUNTS[quality] || 12;
    const rayMat = sharedRayMat.clone();
    rayMat.uniforms.uColor.value.copy(secondary);
    rayMat.uniforms.uCoreColor.value.copy(glow);
    const rayMesh = new THREE.InstancedMesh(sharedRayGeo, rayMat, rayCount);
    rayMesh.frustumCulled = false;

    const rayData = [];
    for (let i = 0; i < rayCount; i++) {
      const theta = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const yFrac = 0.2 + (i / Math.max(1, rayCount - 1)) * 0.65 + (Math.random() - 0.5) * 0.08;
      const elev = (yFrac - 0.5) * 1.1 + (Math.random() - 0.5) * 0.5;
      const bodyR = radius * (0.45 + Math.random() * 0.25);
      const startP = 0.25 + (i / rayCount) * 0.55;
      rayData.push({
        bx: Math.cos(theta) * bodyR,
        by: Math.min(0.92, Math.max(0.15, yFrac)) * range,
        bz: Math.sin(theta) * bodyR,
        dx: Math.cos(theta) * Math.cos(elev),
        dy: Math.sin(elev),
        dz: Math.sin(theta) * Math.cos(elev),
        startP: startP,
        len: (1.0 + Math.random() * 1.4) * radius,
        width: (0.7 + Math.random() * 0.5) * radius
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      rayMesh.setMatrixAt(i, _dummy.matrix);
    }
    rayMesh.instanceMatrix.needsUpdate = true;
    root.add(rayMesh);

    // Sky pillar
    const pillarMat = sharedPillarMat.clone();
    pillarMat.uniforms.uColor.value.copy(primary);
    pillarMat.uniforms.uCoreColor.value.copy(glow);
    const pillarMesh = new THREE.Mesh(sharedPillarGeo, pillarMat);
    pillarMesh.visible = false;
    root.add(pillarMesh);

    // 3D Supernova Shock Torus + Ascending 3D Dong Son Golden Spirit Drum Cylinder
    const shockTorusMat = sharedShockTorusMat.clone();
    shockTorusMat.uniforms.uPrimary.value.copy(primary);
    shockTorusMat.uniforms.uGlow.value.copy(glow);
    const shockTorusA = new THREE.Mesh(sharedShockTorusGeo, shockTorusMat);
    const shockTorusB = new THREE.Mesh(sharedShockTorusGeo, shockTorusMat);
    shockTorusA.position.set(0, range * 0.46, 0);
    shockTorusB.position.set(0, range * 0.48, 0);
    shockTorusB.rotation.z = 0.42;
    shockTorusA.visible = false;
    shockTorusB.visible = false;
    root.add(shockTorusA);
    root.add(shockTorusB);

    const spiritDrumMat = sharedSpiritDrumMat.clone();
    spiritDrumMat.uniforms.uPrimary.value.copy(secondary);
    spiritDrumMat.uniforms.uGlow.value.copy(glow);
    spiritDrumMat.uniforms.uDark.value.copy(dark);
    const spiritDrumMesh = new THREE.Mesh(sharedSpiritDrumGeo, spiritDrumMat);
    spiritDrumMesh.position.set(0, range * 0.35, 0);
    spiritDrumMesh.visible = false;
    root.add(spiritDrumMesh);

    // Chest glow in last 150 ms of charge -> transitions seamlessly into burst flash
    const flashMat = sharedFlashMat.clone();
    flashMat.uniforms.uColor.value.copy(glow);
    const flashMesh = new THREE.Mesh(sharedFlashGeo, flashMat);
    flashMesh.position.set(0, range * 0.56, 0);
    faceFixedCamera(flashMesh, 0);
    flashMesh.visible = false;
    root.add(flashMesh);

    // Large glowing polygon shards (NormalBlending, lit/dark faces + palette glowing edge)
    const shardCount = SHARD_COUNTS[quality] || 11;
    const shardMat = sharedShardMat.clone();
    shardMat.uniforms.uDarkColor.value.copy(dark);
    shardMat.uniforms.uLightColor.value.copy(dark).lerp(primary, 0.45);
    shardMat.uniforms.uEdgeColor.value.copy(primary);
    shardMat.uniforms.uCoreColor.value.copy(glow);
    const shardMesh = new THREE.InstancedMesh(sharedShardGeo, shardMat, shardCount);
    shardMesh.frustumCulled = false;
    shardMesh.visible = false;
    const shardData = [];
    for (let i = 0; i < shardCount; i++) {
      shardData.push({
        x: 0,
        y: range * 0.5,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 7.0,
        vry: (Math.random() - 0.5) * 7.0,
        vrz: (Math.random() - 0.5) * 7.0,
        size: (0.25 + Math.random() * 0.25) * radius,
        dissolveStart: 0.22 + Math.random() * 0.18,
        dissolveEnd: 0.55 + Math.random() * 0.2
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      shardMesh.setMatrixAt(i, _dummy.matrix);
    }
    shardMesh.instanceMatrix.needsUpdate = true;
    root.add(shardMesh);

    // Custom particles (suck-in during charge -> sparks & rising motes during burst/fade)
    const pCount = CUSTOM_PARTICLES[quality] || 84;
    const pMat = sharedParticleMat.clone();
    const pMesh = new THREE.InstancedMesh(sharedPlaneGeo, pMat, pCount);
    pMesh.frustumCulled = false;

    const pData = [];
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = radius * (1.8 + Math.random() * 2.4);
      const y = (Math.random() * 1.15) * range;
      const size = (0.14 + Math.random() * 0.2) * radius;
      pData.push({
        startX: Math.cos(a) * dist,
        startY: y,
        startZ: Math.sin(a) * dist,
        x: Math.cos(a) * dist,
        y: y,
        z: Math.sin(a) * dist,
        vx: 0,
        vy: 0,
        vz: 0,
        swirlAngle: a,
        swirlSpeed: (Math.random() > 0.5 ? 1 : -1) * (1.4 + Math.random() * 1.8),
        riseSpeed: (1.2 + Math.random() * 2.0) * (range / 3.0),
        size: size,
        lifeOffset: Math.random() * 0.25,
        chargeDelay: Math.random() * 0.45
      });

      const mixT = Math.random();
      _tmpColor.copy(primary).lerp(secondary, mixT).lerp(glow, mixT * 0.35);
      pMesh.setColorAt(i, _tmpColor);
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      pMesh.setMatrixAt(i, _dummy.matrix);
    }
    pMesh.instanceColor.needsUpdate = true;
    pMesh.instanceMatrix.needsUpdate = true;
    root.add(pMesh);

    // Ground Dong Son pattern (fades out last)
    const dauDat = createDauDat(ctx.scene, {
      origin: origin,
      radius: 2.5 * radius,
      color: primary,
      coreColor: glow,
      opacity: 0,
      additive: true,
      darkUnder: 0.45,
      rotSpeed: 0.28,
      yOffset: 0.03
    });

    let vongNo = null;
    let elapsed = 0;
    let burstElapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    function initBurstShardsAndParticles() {
      for (let i = 0; i < shardCount; i++) {
        const s = shardData[i];
        const theta = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const elev = (Math.random() - 0.25) * 0.85;
        const speed = (4.2 + Math.random() * 4.5) * radius;
        s.x = Math.cos(theta) * radius * 0.35;
        s.y = range * 0.48 + (Math.random() - 0.5) * range * 0.35;
        s.z = Math.sin(theta) * radius * 0.35;
        s.vx = Math.cos(theta) * Math.cos(elev) * speed;
        s.vy = Math.sin(elev) * speed + 1.6 * radius;
        s.vz = Math.sin(theta) * Math.cos(elev) * speed;
      }

      for (let i = 0; i < pCount; i++) {
        const d = pData[i];
        const theta = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.35) * Math.PI * 0.85;
        const speed = (3.5 + Math.random() * 6.5) * radius;
        d.x = (Math.random() - 0.5) * radius * 0.6;
        d.y = range * 0.5 + (Math.random() - 0.5) * range * 0.45;
        d.z = (Math.random() - 0.5) * radius * 0.6;
        d.vx = Math.cos(theta) * Math.cos(elev) * speed;
        d.vy = Math.sin(elev) * speed + 1.8 * radius;
        d.vz = Math.sin(theta) * Math.cos(elev) * speed;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          burstElapsed = 0;
          crackMesh.visible = false;
          rayMesh.visible = false;
          pillarMesh.visible = true;
          shockTorusA.visible = true;
          shockTorusB.visible = true;
          spiritDrumMesh.visible = true;
          flashMesh.position.set(0, range * 0.5, 0);
          flashMesh.visible = true;
          shardMesh.visible = true;

          initBurstShardsAndParticles();

          const vnParticles = VONG_NO_PARTICLES[quality] || 55;
          const vnLifeSec = Math.max(0.4, (burstMs + fadeMs * 0.45) / 1000);
          vongNo = createVongNo(ctx.scene, {
            origin: centerPos,
            radius: 5.0 * radius,
            color: primary,
            coreColor: glow,
            rayCount: quality === 'low' ? 6 : (quality === 'mid' ? 10 : 14),
            flashSize: 2.2 * radius,
            ground: true,
            maxParticles: vnParticles,
            particleLife: vnLifeSec,
            gravity: 2.5,
            quality: quality
          });

          dauDat.setProgress(1.0);
          dauDat.setHeat(0.6);
          return { shake: 0.8 };
        }
        if (phase === 'fade') {
          fadeElapsed = 0;
          flashMesh.visible = false;
        }
      },

      update(dt, phase, tMs) {
        if (disposed) return;
        elapsed += dt;
        const burstSec = burstMs / 1000;
        const fadeSec = fadeMs / 1000;

        if (phase === 'charge') {
          const p = Math.min(1, Math.max(0, tMs / chargeMs));
          const pulseFreq = 4.0 + p * 16.0;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * pulseFreq);

          // Body cracks spread from feet to head (0..1.1), flash capped at 0.15
          crackMat.uniforms.uProgress.value = p * 1.1;
          crackMat.uniforms.uGlow.value = Math.min(1.0, 0.25 + p * 0.65 + pulse * 0.15 * p);
          crackMat.uniforms.uFlash.value = Math.min(0.15, Math.max(0, (p - 0.75) / 0.25) * 0.15);
          crackMat.uniforms.uOpacity.value = Math.min(1.0, p * 3.0);

          // Staggered light rays shooting out from body points starting from 250 ms
          rayMat.uniforms.uOpacity.value = p > 0.24 ? Math.min(1.0, (p - 0.24) / 0.35) : 0;
          for (let i = 0; i < rayCount; i++) {
            const r = rayData[i];
            if (p < r.startP) {
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
            } else {
              const rp = Math.min(1, (p - r.startP) / Math.max(0.12, 1.0 - r.startP));
              const ease = 1.0 - (1.0 - rp) * (1.0 - rp);
              const len = r.len * (0.25 + 0.75 * ease) * (0.9 + 0.18 * pulse);
              _rayDir.set(r.dx, r.dy, r.dz).normalize();
              _quat.setFromUnitVectors(_upVec, _rayDir);
              _dummy.position.set(r.bx, r.by, r.bz);
              _dummy.quaternion.copy(_quat);
              _dummy.scale.set(r.width * (0.6 + 0.5 * ease), Math.max(0.01, len), 1);
            }
            _dummy.updateMatrix();
            rayMesh.setMatrixAt(i, _dummy.matrix);
          }
          rayMesh.instanceMatrix.needsUpdate = true;

          // Last 150 ms: soft circular glow at boss chest grows 0.3 m -> 0.9 m into burst flash
          const glowDur = Math.min(150, chargeMs * 0.25);
          const remainMs = Math.max(0, chargeMs - tMs);
          if (remainMs < glowDur) {
            const gp = 1.0 - remainMs / glowDur;
            const chestR = (0.3 + gp * 0.6) * radius;
            flashMesh.visible = true;
            flashMesh.position.set(0, range * 0.56, 0);
            faceFixedCamera(flashMesh, 0);
            flashMesh.scale.set(chestR, chestR, 1);
            flashMat.uniforms.uOpacity.value = 0.2 + gp * 0.8;
          } else {
            flashMesh.visible = false;
          }

          // Suck-in particles
          pMat.uniforms.uShape.value = 0.2;
          pMat.uniforms.uOpacity.value = Math.min(1, p * 2.0);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            const localP = Math.min(1, Math.max(0, (p - d.chargeDelay * 0.5) / Math.max(0.2, 1.0 - d.chargeDelay * 0.5)));
            const ease = localP * localP;
            const px = d.startX * (1.0 - ease);
            const py = d.startY + (range * 0.5 - d.startY) * ease;
            const pz = d.startZ * (1.0 - ease);
            const s = d.size * (1.0 - ease * 0.6) * (localP > 0.01 ? 1 : 0.001);
            _dummy.position.set(px, py, pz);
            faceFixedCamera(_dummy, d.swirlAngle);
            _dummy.scale.set(s, s, s);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;

          dauDat.setProgress(p * 0.5);
          dauDat.setOpacity(p * 0.35);
          dauDat.update(dt);
          return;
        }

        if (phase === 'burst') {
          burstElapsed += dt;
          const p = Math.min(1, burstElapsed / burstSec);

          // Punchy explosion: vong_no reaches 0.85 by end of burst
          if (vongNo) {
            vongNo.setProgress(p * 0.85);
            vongNo.setOpacity(1.0);
            vongNo.update(dt);
          }

          // White flash max 120 ms
          const flashSec = Math.min(0.12, burstSec * 0.28);
          if (burstElapsed < flashSec) {
            const fp = burstElapsed / flashSec;
            const fScale = radius * (1.6 + fp * 1.8);
            flashMesh.visible = true;
            flashMesh.scale.set(fScale, fScale, 1);
            flashMat.uniforms.uOpacity.value = (1.0 - fp) * 0.95;
          } else {
            flashMesh.visible = false;
          }

          // Sky pillar shoots up
          const pillarH = range * 4.5 * Math.min(1, p * 3.5);
          const pillarR = radius * (0.95 + Math.sin(p * Math.PI) * 0.35);
          pillarMesh.scale.set(pillarR, Math.max(0.01, pillarH), pillarR);
          pillarMat.uniforms.uTime.value = elapsed;
          pillarMat.uniforms.uHeight.value = Math.max(0.01, pillarH);
          pillarMat.uniforms.uBottomClear.value = 0;
          pillarMat.uniforms.uOpacity.value = Math.min(0.85, p * 3.8) * (1.0 - p * 0.2);
          pillarMat.uniforms.uFlash.value = Math.max(0, 1.0 - p * 4.0) * 0.6;

          const torusEase = 1.0 - Math.pow(1.0 - p, 2.8);
          const torusR = radius * (0.7 + 4.2 * torusEase);
          shockTorusA.scale.setScalar(torusR);
          shockTorusB.scale.setScalar(torusR * 0.86);
          shockTorusB.rotation.y = elapsed * 2.2;
          shockTorusMat.uniforms.uOpacity.value = (1.0 - p * 0.55) * 0.95;

          spiritDrumMesh.position.set(0, range * (0.32 + p * 0.72), 0);
          spiritDrumMesh.rotation.y = elapsed * 1.45;
          spiritDrumMesh.scale.set(radius * (1.15 + p * 0.22), 1.0 + p * 0.18, radius * (1.15 + p * 0.22));
          spiritDrumMat.uniforms.uTime.value = elapsed;
          spiritDrumMat.uniforms.uOpacity.value = Math.min(1.0, p * 3.5);

          // Large polygon shards blast outward and decelerate
          shardMat.uniforms.uOpacity.value = 1.0;
          const shardDrag = Math.exp(-3.4 * dt);
          for (let i = 0; i < shardCount; i++) {
            const s = shardData[i];
            s.vx *= shardDrag;
            s.vy = s.vy * shardDrag - 1.2 * dt;
            s.vz *= shardDrag;
            s.x += s.vx * dt;
            s.y = Math.max(0.25, s.y + s.vy * dt);
            s.z += s.vz * dt;
            s.rx += s.vrx * dt;
            s.ry += s.vry * dt;
            s.rz += s.vrz * dt;
            _dummy.position.set(s.x, s.y, s.z);
            _dummy.rotation.set(s.rx, s.ry, s.rz);
            _dummy.scale.set(s.size, s.size, s.size);
            _dummy.updateMatrix();
            shardMesh.setMatrixAt(i, _dummy.matrix);
          }
          shardMesh.instanceMatrix.needsUpdate = true;

          // Glowing spark particles
          pMat.uniforms.uShape.value = 0.85;
          pMat.uniforms.uOpacity.value = 1.0;
          const drag = Math.exp(-2.8 * dt);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            d.vx *= drag;
            d.vy = d.vy * drag - 1.5 * dt;
            d.vz *= drag;
            d.x += d.vx * dt;
            d.y = Math.max(0.08, d.y + d.vy * dt);
            d.z += d.vz * dt;
            const sz = d.size * 1.15;
            _dummy.position.set(d.x, d.y, d.z);
            faceFixedCamera(_dummy, Math.atan2(d.vy, d.vx));
            _dummy.scale.set(sz, sz * 1.5, sz);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;

          dauDat.setOpacity(Math.min(0.85, 0.35 + p * 0.5));
          dauDat.setHeat(Math.max(0, 0.6 - p * 0.5));
          dauDat.update(dt);
          return;
        }

        if (phase === 'fade') {
          fadeElapsed += dt;
          const p = Math.min(1, fadeElapsed / fadeSec);

          // Remaining 15% of vong_no progress completes in first 20% of fade
          if (vongNo) {
            const vnProg = Math.min(1.0, 0.85 + (p / 0.2) * 0.15);
            vongNo.setProgress(vnProg);
            vongNo.setOpacity(Math.max(0, 1.0 - Math.max(0, (p - 0.12) / 0.45)));
            vongNo.update(dt);
          }

          // Sky pillar narrows and clears lower 2 m to half opacity from mid-fade
          const pFade = Math.min(1, p / 0.7);
          if (pFade < 1) {
            const pillarH = range * 4.5;
            const pillarR = radius * 0.95 * (1.0 - pFade * 0.65);
            const bottomClear = Math.min(1, Math.max(0, (p - 0.35) / 0.2));
            pillarMesh.scale.set(Math.max(0.01, pillarR), pillarH, Math.max(0.01, pillarR));
            pillarMat.uniforms.uTime.value = elapsed;
            pillarMat.uniforms.uHeight.value = pillarH;
            pillarMat.uniforms.uBottomClear.value = bottomClear;
            pillarMat.uniforms.uOpacity.value = (1.0 - pFade) * 0.68;
          } else {
            pillarMesh.visible = false;
          }

          if (p < 0.35) {
            const tp = p / 0.35;
            shockTorusA.scale.setScalar(radius * (4.9 + tp * 1.4));
            shockTorusB.scale.setScalar(radius * (4.2 + tp * 1.2));
            shockTorusMat.uniforms.uOpacity.value = 0.42 * (1.0 - tp);
          } else {
            shockTorusA.visible = false;
            shockTorusB.visible = false;
          }

          if (p < 0.85) {
            const dp = p / 0.85;
            spiritDrumMesh.position.set(0, range * (1.04 + dp * 1.65), 0);
            spiritDrumMesh.rotation.y = elapsed * 1.25;
            spiritDrumMesh.scale.set(radius * (1.37 - dp * 0.35), 1.18, radius * (1.37 - dp * 0.35));
            spiritDrumMat.uniforms.uTime.value = elapsed;
            spiritDrumMat.uniforms.uOpacity.value = Math.pow(1.0 - dp, 1.35);
          } else {
            spiritDrumMesh.visible = false;
          }

          // Large polygon shards slow to a hover, then dissolve into rising motes
          let anyShardVisible = false;
          const shardDrag = Math.exp(-5.0 * dt);
          for (let i = 0; i < shardCount; i++) {
            const s = shardData[i];
            s.vx *= shardDrag;
            s.vy *= shardDrag;
            s.vz *= shardDrag;
            s.x += s.vx * dt;
            s.y += (s.vy + 0.35 * radius) * dt;
            s.z += s.vz * dt;
            s.rx += s.vrx * 0.25 * dt;
            s.ry += s.vry * 0.25 * dt;
            s.rz += s.vrz * 0.25 * dt;

            const dp = Math.min(1, Math.max(0, (p - s.dissolveStart) / Math.max(0.05, s.dissolveEnd - s.dissolveStart)));
            const sc = s.size * (1.0 - dp);
            if (sc > 0.005) {
              anyShardVisible = true;
              _dummy.position.set(s.x, s.y, s.z);
              _dummy.rotation.set(s.rx, s.ry, s.rz);
              _dummy.scale.set(sc, sc, sc);
            } else {
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
            }
            _dummy.updateMatrix();
            shardMesh.setMatrixAt(i, _dummy.matrix);
          }
          shardMesh.instanceMatrix.needsUpdate = true;
          shardMat.uniforms.uOpacity.value = Math.max(0, 1.0 - Math.max(0, (p - 0.3) / 0.45));
          shardMesh.visible = anyShardVisible;

          // Particles slow down, become soft motes, drift up and fade out cleanly
          pMat.uniforms.uShape.value = Math.max(0, 0.85 * (1.0 - p * 2.5));
          const drag = Math.exp(-4.5 * dt);
          for (let i = 0; i < pCount; i++) {
            const d = pData[i];
            d.vx *= drag;
            d.vz *= drag;
            d.swirlAngle += d.swirlSpeed * dt;
            d.x += (d.vx + Math.cos(d.swirlAngle) * 0.45 * radius) * dt;
            d.z += (d.vz + Math.sin(d.swirlAngle) * 0.45 * radius) * dt;
            d.y += d.riseSpeed * (0.4 + 0.6 * p) * dt;

            const lifeEnd = 0.72 + d.lifeOffset;
            const pAlpha = Math.max(0, 1.0 - Math.max(0, (p - 0.15) / Math.max(0.1, lifeEnd - 0.15)));
            const sz = d.size * (0.45 + 0.55 * pAlpha);
            _dummy.position.set(d.x, d.y, d.z);
            faceFixedCamera(_dummy, d.swirlAngle * 0.3);
            _dummy.scale.set(pAlpha > 0.01 ? sz : 0.001, pAlpha > 0.01 ? sz : 0.001, 1);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }
          pMesh.instanceMatrix.needsUpdate = true;
          pMat.uniforms.uOpacity.value = Math.max(0, 1.0 - Math.max(0, (p - 0.65) / 0.32));

          // Ground Dong Son pattern fades out last
          const dauAlpha = p < 0.45 ? 0.8 : Math.max(0, 0.8 * (1.0 - (p - 0.45) / 0.55));
          dauDat.setOpacity(dauAlpha);
          dauDat.update(dt);

          if (p >= 1) {
            done = true;
          }
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(root);
        crackMat.dispose();
        rayMat.dispose();
        pillarMat.dispose();
        flashMat.dispose();
        shardMat.dispose();
        pMat.dispose();
        shockTorusMat.dispose();
        spiritDrumMat.dispose();
        rayMesh.dispose();
        shardMesh.dispose();
        pMesh.dispose();
        dauDat.dispose();
        if (vongNo) {
          vongNo.dispose();
          vongNo = null;
        }
      }
    };
  }
};
