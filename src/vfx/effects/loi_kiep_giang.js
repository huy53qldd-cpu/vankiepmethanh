// src/vfx/effects/loi_kiep_giang.js
// Tia set giang xuong cho canh Thien Kiep (Van Kiep Me Thanh)

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';
import { createSongChan } from './_khoi/song_chan.js';
import { createDauDat } from './_khoi/dau_dat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

// Tai nguyen dung chung cap module (khong dispose trong instance)
var _sharedPlaneGeo = null;
var _sharedGroundGeo = null;

function getSharedPlaneGeo() {
  if (!_sharedPlaneGeo) {
    _sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);
  }
  return _sharedPlaneGeo;
}

function getSharedGroundGeo() {
  if (!_sharedGroundGeo) {
    _sharedGroundGeo = new THREE.PlaneGeometry(2, 2);
    _sharedGroundGeo.rotateX(-Math.PI * 0.5);
  }
  return _sharedGroundGeo;
}

// Bo sinh so ngau nhien co seed cho hinh dang tung tia set
function createRng(seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Shader cho dai set gap khuc + nhanh phu + ho quang bo mat da (1 draw call)
var BOLT_VERT = [
  'attribute vec3 aTangent;',
  'attribute float aSide;',
  'attribute float aHalfWidth;',
  'attribute float aBranch;',
  'attribute float aSegRand;',
  'uniform float uTime;',
  'uniform float uSeed;',
  'uniform float uJitterAmp;',
  'uniform float uWidthScale;',
  'varying vec2 vUv;',
  'varying float vBranch;',
  'varying float vSegRand;',
  'float hash11(float p) {',
  '  p = fract(p * 0.1031);',
  '  p *= p + 33.33;',
  '  p *= p + p;',
  '  return fract(p);',
  '}',
  'void main() {',
  '  vUv = uv;',
  '  vBranch = aBranch;',
  '  vSegRand = aSegRand;',
  '  // Giat nhanh 38 lan/giay trong luc burst',
  '  float stepT = floor(uTime * 38.0);',
  '  float pin = smoothstep(0.0, 0.12, uv.y) * (1.0 - smoothstep(0.92, 1.0, uv.y));',
  '  float jx = (hash11(stepT * 1.37 + uSeed * 19.1 + aSegRand * 41.7) - 0.5) * 2.0;',
  '  float jz = (hash11(stepT * 2.11 + uSeed * 27.3 + aSegRand * 53.9) - 0.5) * 2.0;',
  '  float branchAtten = aBranch < 0.5 ? 1.0 : (aBranch > 3.5 ? 0.35 : 0.65);',
  '  vec3 displaced = position;',
  '  displaced.x += jx * uJitterAmp * pin * branchAtten;',
  '  displaced.z += jz * uJitterAmp * pin * branchAtten;',
  '  vec4 worldPos = modelMatrix * vec4(displaced, 1.0);',
  '  vec3 worldTan = normalize((modelMatrix * vec4(aTangent, 0.0)).xyz);',
  '  vec3 toCam = normalize(cameraPosition - worldPos.xyz);',
  '  vec3 rightVec = cross(worldTan, toCam);',
  '  float rLen = length(rightVec);',
  '  rightVec = rLen > 0.0001 ? rightVec / rLen : vec3(1.0, 0.0, 0.0);',
  '  float pulseW = 0.82 + 0.36 * hash11(stepT * 3.1 + uSeed * 7.0 + aBranch * 5.0);',
  '  worldPos.xyz += rightVec * (aSide * aHalfWidth * uWidthScale * pulseW);',
  '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
  '}'
].join('\n');

var BOLT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uSeed;',
  'uniform float uMainAlpha;',
  'uniform float uBranchAlpha;',
  'uniform float uArcAlpha;',
  'varying vec2 vUv;',
  'varying float vBranch;',
  'varying float vSegRand;',
  'float hash11(float p) {',
  '  p = fract(p * 0.1031);',
  '  p *= p + 33.33;',
  '  p *= p + p;',
  '  return fract(p);',
  '}',
  'void main() {',
  '  float d = abs(vUv.x - 0.5) * 2.0;',
  '  // Loi trang manh + vien vang chong chay bloom',
  '  float core = exp(-d * d * 18.0);',
  '  float mid = exp(-d * d * 5.2);',
  '  float halo = exp(-d * d * 1.9);',
  '  float stepT = floor(uTime * 40.0);',
  '  float flicker = 0.68 + 0.32 * hash11(stepT * 1.73 + uSeed * 13.7 + vBranch * 9.3);',
  '  // Nhanh phu va ho quang tat som hon than chinh',
  '  float groupAlpha = uMainAlpha;',
  '  if (vBranch > 0.5 && vBranch < 3.5) {',
  '    float subFlicker = step(0.22, hash11(stepT * 2.41 + uSeed * 5.1 + vBranch * 17.3));',
  '    groupAlpha = uBranchAlpha * (0.45 + 0.55 * subFlicker);',
  '  } else if (vBranch >= 3.5) {',
  '    groupAlpha = uArcAlpha;',
  '  }',
  '  // Mo nhe o dinh ngon nhanh',
  '  float tipFade = 1.0 - smoothstep(0.86, 1.0, vUv.y);',
  '  float endFade = vBranch < 0.5 ? (1.0 - smoothstep(0.95, 1.0, vUv.y)) : tipFade;',
  '  vec3 col = mix(uSecondary, uPrimary, mid);',
  '  col = mix(col, uGlow, core * 0.92);',
  '  col *= (0.95 + 0.38 * core);',
  '  float alpha = clamp((halo * 0.42 + mid * 0.58 + core * 0.45) * flicker * groupAlpha * endFade, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '  // AdditiveBlending: khong nhan alpha vao RGB lan hai',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Shader chop sang mat dat + vong song dien + tia ho quang bo mat da
var GROUND_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var GROUND_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uSeed;',
  'uniform float uFlash;',
  'uniform float uRingProgress;',
  'uniform float uArcIntensity;',
  'varying vec2 vUv;',
  'float hash11(float p) {',
  '  p = fract(p * 0.1031);',
  '  p *= p + 33.33;',
  '  p *= p + p;',
  '  return fract(p);',
  '}',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float angle = atan(p.y, p.x);',
  '  float stepT = floor(uTime * 36.0);',
  '  // Tam chop sang gon, khong che kin nhan vat dung gan',
  '  float centerCore = exp(-r * r * 14.0) * uFlash;',
  '  float midGlow = exp(-r * r * 3.8) * uFlash * 0.55;',
  '  // Vong dien lan nhanh ra ria radius',
  '  float ringR = mix(0.12, 0.92, uRingProgress);',
  '  float ringDist = abs(r - ringR);',
  '  float ringBand = exp(-ringDist * ringDist * 110.0) * (1.0 - smoothstep(0.55, 1.0, uRingProgress));',
  '  // Tia ho quang bo ngoan ngoeo tren mat da (6 tia)',
  '  float rayCount = 6.0;',
  '  float aShift = angle + uSeed * 6.2831;',
  '  float jitter = (hash11(floor(r * 9.0) + stepT * 1.9 + uSeed * 11.0) - 0.5) * 0.42;',
  '  float wave = abs(sin((aShift + jitter) * rayCount * 0.5));',
  '  float arcLine = (1.0 - smoothstep(0.0, 0.085, wave)) * smoothstep(0.08, 0.22, r) * (1.0 - smoothstep(0.68, 0.98, r));',
  '  float arcFlicker = 0.55 + 0.45 * hash11(stepT * 2.7 + uSeed * 3.3);',
  '  float arcs = arcLine * uArcIntensity * arcFlicker;',
  '  vec3 col = uSecondary * 0.85;',
  '  col = mix(col, uPrimary, clamp(midGlow + ringBand + arcs, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(centerCore * 0.85 + arcs * 0.55, 0.0, 1.0));',
  '  float edgeFade = 1.0 - smoothstep(0.76, 1.0, r);',
  '  float alpha = clamp((centerCore * 0.72 + midGlow * 0.48 + ringBand * 0.62 + arcs * 0.78) * edgeFade, 0.0, 0.85);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Shader loa sao nho tai diem cham dat (face camera)
var FLARE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uAlpha;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 16.0);',
  '  float crossX = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.8);',
  '  float crossY = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.8);',
  '  float star = clamp(core + (crossX + crossY) * 0.52, 0.0, 1.0);',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.9);',
  '  float alpha = clamp(star * uAlpha * (1.0 - smoothstep(0.75, 1.0, r)), 0.0, 0.85);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Ham noi mot chuoi diem gap khuc thanh dai ribbon 2D huong camera trong BufferGeometry
function pushPolylineRibbon(buffers, pts, widths, branchId, segRandBase) {
  var pos = buffers.positions;
  var tan = buffers.tangents;
  var sides = buffers.sides;
  var halfWidths = buffers.halfWidths;
  var branches = buffers.branches;
  var segRands = buffers.segRands;
  var uvs = buffers.uvs;
  var indices = buffers.indices;

  var count = pts.length;
  if (count < 2) return;
  var baseVertex = pos.length / 3;
  var tmpTan = new THREE.Vector3();

  for (var i = 0; i < count; i++) {
    var p = pts[i];
    if (i === 0) {
      tmpTan.subVectors(pts[1], pts[0]);
    } else if (i === count - 1) {
      tmpTan.subVectors(pts[i], pts[i - 1]);
    } else {
      tmpTan.subVectors(pts[i + 1], pts[i - 1]);
    }
    if (tmpTan.lengthSq() < 0.00001) {
      tmpTan.set(0, 1, 0);
    } else {
      tmpTan.normalize();
    }

    var vCoord = i / (count - 1);
    var hw = widths[i];
    var sr = segRandBase + i * 0.073;

    // Dinh ben trai (-1)
    pos.push(p.x, p.y, p.z);
    tan.push(tmpTan.x, tmpTan.y, tmpTan.z);
    sides.push(-1);
    halfWidths.push(hw);
    branches.push(branchId);
    segRands.push(sr);
    uvs.push(0, vCoord);

    // Dinh ben phai (+1)
    pos.push(p.x, p.y, p.z);
    tan.push(tmpTan.x, tmpTan.y, tmpTan.z);
    sides.push(1);
    halfWidths.push(hw);
    branches.push(branchId);
    segRands.push(sr);
    uvs.push(1, vCoord);

    if (i < count - 1) {
      var v0 = baseVertex + i * 2;
      var v1 = v0 + 1;
      var v2 = v0 + 2;
      var v3 = v0 + 3;
      indices.push(v0, v1, v2, v1, v3, v2);
    }
  }
}

// Dung hinh hoc tia set chinh + nhanh phu + ho quang mat dat trong 1 BufferGeometry
function buildLightningGeometry(rng, radius, quality) {
  var buffers = {
    positions: [],
    tangents: [],
    sides: [],
    halfWidths: [],
    branches: [],
    segRands: [],
    uvs: [],
    indices: []
  };

  var topY = 15.5;
  var mainSegs = quality === 'low' ? 12 : quality === 'mid' ? 16 : 20;
  var tiltAngle = rng() * Math.PI * 2;
  var topOffsetR = 0.8 + rng() * 1.4;
  var topX = Math.cos(tiltAngle) * topOffsetR;
  var topZ = Math.sin(tiltAngle) * topOffsetR;

  var mainPts = [];
  var mainWidths = [];
  var jitterScale = 0.62;

  for (var i = 0; i <= mainSegs; i++) {
    var t = i / mainSegs;
    var y = t * topY;
    var env = Math.sin(t * Math.PI);
    var jx = (rng() - 0.5) * 2.0 * jitterScale * env;
    var jz = (rng() - 0.5) * 2.0 * jitterScale * env;
    var x = topX * t + jx;
    var z = topZ * t + jz;
    if (i === 0) {
      x = 0;
      z = 0;
      y = 0.04;
    }
    mainPts.push(new THREE.Vector3(x, y, z));
    // Day hon mot chut o phan cham dat, thon dan len cao
    var w = 0.24 * (1.08 - 0.38 * t);
    mainWidths.push(w);
  }
  pushPolylineRibbon(buffers, mainPts, mainWidths, 0.0, rng());

  // Nhanh phu tach ra tu than set chinh
  var branchCount = quality === 'low' ? 2 : quality === 'mid' ? 3 : 4;
  for (var b = 0; b < branchCount; b++) {
    var startIdx = Math.floor(mainSegs * (0.26 + b * 0.17 + rng() * 0.08));
    if (startIdx >= mainSegs - 1) startIdx = mainSegs - 2;
    var startP = mainPts[startIdx];
    var bSegs = quality === 'low' ? 4 : 6;
    var bAngle = rng() * Math.PI * 2;
    var bLenH = 1.4 + rng() * 2.2;
    var bDropY = 2.2 + rng() * 3.0;

    var bPts = [startP.clone()];
    var bWidths = [0.14];
    for (var j = 1; j <= bSegs; j++) {
      var bt = j / bSegs;
      var bx = startP.x + Math.cos(bAngle) * bLenH * bt + (rng() - 0.5) * 0.55 * bt;
      var bz = startP.z + Math.sin(bAngle) * bLenH * bt + (rng() - 0.5) * 0.55 * bt;
      var by = Math.max(0.25, startP.y - bDropY * bt + (rng() - 0.5) * 0.35);
      bPts.push(new THREE.Vector3(bx, by, bz));
      bWidths.push(0.14 * (1.0 - bt * 0.78));
    }
    pushPolylineRibbon(buffers, bPts, bWidths, 1.0 + (b % 3), rng() + b * 0.31);
  }

  // Ho quang 3D bo ra mat da quanh diem danh (ghep cung geometry -> 0 them draw call)
  var arcCount = quality === 'low' ? 3 : quality === 'mid' ? 4 : 6;
  for (var a = 0; a < arcCount; a++) {
    var aAngle = (a / arcCount) * Math.PI * 2 + (rng() - 0.5) * 0.55;
    var aLen = radius * (0.72 + rng() * 0.34);
    var aSegs = 5;
    var aPts = [];
    var aWidths = [];
    for (var k = 0; k <= aSegs; k++) {
      var at = k / aSegs;
      var rDist = at * aLen;
      var sway = (rng() - 0.5) * 0.36 * Math.sin(at * Math.PI);
      var ax = Math.cos(aAngle) * rDist - Math.sin(aAngle) * sway;
      var az = Math.sin(aAngle) * rDist + Math.cos(aAngle) * sway;
      var ay = 0.06 + Math.sin(at * Math.PI) * (0.14 + rng() * 0.16);
      aPts.push(new THREE.Vector3(ax, ay, az));
      aWidths.push(0.1 * (1.0 - at * 0.7));
    }
    pushPolylineRibbon(buffers, aPts, aWidths, 4.0, rng() + a * 0.19);
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buffers.positions, 3));
  geo.setAttribute('aTangent', new THREE.Float32BufferAttribute(buffers.tangents, 3));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(buffers.sides, 1));
  geo.setAttribute('aHalfWidth', new THREE.Float32BufferAttribute(buffers.halfWidths, 1));
  geo.setAttribute('aBranch', new THREE.Float32BufferAttribute(buffers.branches, 1));
  geo.setAttribute('aSegRand', new THREE.Float32BufferAttribute(buffers.segRands, 1));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buffers.uvs, 2));
  geo.setIndex(buffers.indices);
  geo.computeBoundingSphere();
  return geo;
}

export default {
  id: 'loi_kiep_giang',
  budget: { low: 40, mid: 90, high: 200 },

  create(ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var radius = typeof ctx.radius === 'number' && ctx.radius > 0 ? ctx.radius : 1.8;
    var timing = ctx.timing || {};
    var chargeDur = Math.max(0, (typeof timing.charge === 'number' ? timing.charge : 0) * 0.001);
    var burstDur = Math.max(0.05, (typeof timing.burst === 'number' ? timing.burst : 220) * 0.001);
    var fadeDur = Math.max(0.1, (typeof timing.fade === 'number' ? timing.fade : 650) * 0.001);

    var origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();
    var seed = Math.random() * 997.0 + 1.0;
    var rng = createRng(Math.floor(seed * 10000));

    var root = new THREE.Group();
    root.position.copy(origin);
    scene.add(root);

    // 1. Than set chinh + nhanh phu + ho quang mat da
    var boltGeo = buildLightningGeometry(rng, radius, quality);
    var boltMat = new THREE.ShaderMaterial({
      vertexShader: BOLT_VERT,
      fragmentShader: BOLT_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uTime: { value: 0 },
        uSeed: { value: seed },
        uJitterAmp: { value: 0.24 },
        uWidthScale: { value: 1.0 },
        uMainAlpha: { value: 0 },
        uBranchAlpha: { value: 0 },
        uArcAlpha: { value: 0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var boltMesh = new THREE.Mesh(boltGeo, boltMat);
    boltMesh.frustumCulled = false;
    boltMesh.renderOrder = 12;
    root.add(boltMesh);

    // 2. Chop sang mat dat + vong song dien + ho quang bo mat da
    var groundMat = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uTime: { value: 0 },
        uSeed: { value: seed },
        uFlash: { value: 0 },
        uRingProgress: { value: 0 },
        uArcIntensity: { value: 0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var groundMesh = new THREE.Mesh(getSharedGroundGeo(), groundMat);
    groundMesh.position.set(0, 0.04, 0);
    groundMesh.scale.set(radius * 1.15, 1, radius * 1.15);
    groundMesh.renderOrder = 6;
    root.add(groundMesh);

    // 3. Loa diem cham dat (quay ve camera)
    var flareMat = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: FLARE_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uGlow: { value: palette.glow.clone() },
        uAlpha: { value: 0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var flareMesh = new THREE.Mesh(getSharedPlaneGeo(), flareMat);
    flareMesh.position.set(0, 0.55, 0);
    flareMesh.scale.set(radius * 1.15, radius * 1.15, 1);
    faceFixedCamera(flareMesh, rng() * Math.PI);
    flareMesh.renderOrder = 13;
    root.add(flareMesh);

    // Khoi dung chung sinh khi burst
    var dauDat = null;
    var vongNo = null;
    var toeHat = null;
    var songChan = null;

    var currentPhase = 'charge';
    var elapsed = 0;
    var phaseElapsed = 0;
    var burstTriggered = false;
    var disposed = false;

    function triggerStrike() {
      if (burstTriggered) return;
      burstTriggered = true;

      // Cap nhat lai origin moi nhat tai thoi diem danh
      if (ctx.origin) {
        origin.copy(ctx.origin);
        root.position.copy(origin);
      }

      var sparkCount = quality === 'low' ? 14 : quality === 'mid' ? 34 : 78;
      var ringMaxP = quality === 'low' ? 10 : quality === 'mid' ? 22 : 44;
      var rayCount = quality === 'low' ? 6 : quality === 'mid' ? 10 : 14;
      var waveMaxP = quality === 'low' ? 12 : quality === 'mid' ? 26 : 56;

      // 4. Vet chay xem hoa van trong dong tren mat dat
      dauDat = createDauDat(scene, {
        origin: origin.clone(),
        radius: radius * 0.9,
        color: palette.secondary,
        coreColor: palette.primary,
        darkColor: palette.dark,
        palette: palette,
        duration: burstDur + fadeDur,
        fadeDuration: fadeDur,
        quality: quality
      });

      // 5. Vong no dien nhe
      vongNo = createVongNo(scene, {
        origin: origin.clone(),
        radius: radius * 0.82,
        color: palette.primary,
        coreColor: palette.glow,
        rayCount: rayCount,
        flashSize: radius * 0.65,
        ground: true,
        maxParticles: ringMaxP,
        particleLife: Math.min(0.45, fadeDur * 0.65),
        gravity: 10.0,
        quality: quality
      });

      // 6. Tia lua dien ban toe
      var sparkOrigin = origin.clone();
      sparkOrigin.y += 0.12;
      toeHat = createToeHat(scene, {
        origin: sparkOrigin,
        direction: new THREE.Vector3(0, 1, 0),
        count: sparkCount,
        spreadAngle: 82,
        verticalSpread: 45,
        speedMin: 4.2,
        speedMax: 11.2,
        gravity: 16.0,
        drag: 1.7,
        sizeMin: 0.05,
        sizeMax: 0.13,
        stretch: 2.6,
        lifeMin: Math.min(0.22, fadeDur * 0.35),
        lifeMax: Math.min(0.62, fadeDur * 0.92),
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: radius * 0.25
      });

      // 7. Song chan nhe + da vun vang len
      songChan = createSongChan(scene, {
        origin: origin.clone(),
        direction: new THREE.Vector3(1, 0, 0),
        angle: 360,
        maxRadius: radius * 1.12,
        waveHeight: 0.28,
        waveCount: 1,
        quality: quality,
        yOffset: 0.03,
        debrisMode: 'up',
        debrisShape: 'rock',
        edgeLine: 1.0,
        particleLife: Math.min(0.55, fadeDur * 0.85),
        maxParticles: waveMaxP,
        waveColor: palette.secondary,
        additive: true
      });
    }

    return {
      onPhase(phase) {
        currentPhase = phase;
        phaseElapsed = 0;
        if (phase === 'burst') {
          triggerStrike();
        }
        // Game da tu rung 0.25 moi tia set nen khong tra them shake
      },

      update(dt, phase) {
        if (disposed) return;
        var safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
        elapsed += safeDt;
        phaseElapsed += safeDt;
        if (phase) {
          currentPhase = phase;
        }

        boltMat.uniforms.uTime.value = elapsed;
        groundMat.uniforms.uTime.value = elapsed;

        if (currentPhase === 'charge') {
          if (chargeDur <= 0.015) {
            // Khong tu luc: an cho den khi burst
            boltMat.uniforms.uMainAlpha.value = 0;
            boltMat.uniforms.uBranchAlpha.value = 0;
            boltMat.uniforms.uArcAlpha.value = 0;
            groundMat.uniforms.uFlash.value = 0;
            flareMat.uniforms.uAlpha.value = 0;
          } else {
            // Truong hop timing.charge > 0: tia dan ion mo o tam
            var cp = Math.min(phaseElapsed / chargeDur, 1.0);
            boltMat.uniforms.uMainAlpha.value = cp * 0.22;
            boltMat.uniforms.uBranchAlpha.value = 0;
            boltMat.uniforms.uArcAlpha.value = cp * 0.25;
            boltMat.uniforms.uWidthScale.value = 0.35 + cp * 0.25;
            groundMat.uniforms.uFlash.value = cp * 0.28;
            groundMat.uniforms.uRingProgress.value = 0;
            groundMat.uniforms.uArcIntensity.value = cp * 0.35;
            flareMat.uniforms.uAlpha.value = cp * 0.22;
          }
        } else if (currentPhase === 'burst') {
          if (!burstTriggered) {
            triggerStrike();
          }
          var bp = Math.min(phaseElapsed / burstDur, 1.0);
          // 2 nhip chop giat manh trong luc burst nhu set thuc
          var restrike = 0.72 + 0.28 * Math.abs(Math.sin(bp * Math.PI * 3.0));
          var decay = 1.0 - bp * 0.25;

          boltMat.uniforms.uMainAlpha.value = restrike * decay;
          boltMat.uniforms.uBranchAlpha.value = restrike * Math.max(0, 1.0 - bp * 0.85);
          boltMat.uniforms.uArcAlpha.value = restrike * (1.0 - bp * 0.2);
          boltMat.uniforms.uWidthScale.value = 1.15 - bp * 0.28;
          boltMat.uniforms.uJitterAmp.value = 0.26;

          groundMat.uniforms.uFlash.value = Math.max(0, 1.0 - bp * 0.55) * restrike;
          groundMat.uniforms.uRingProgress.value = Math.min(bp * 0.82, 1.0);
          groundMat.uniforms.uArcIntensity.value = 0.95 * restrike;

          var flareDecay = Math.max(0, 1.0 - bp * 1.45);
          flareMat.uniforms.uAlpha.value = flareDecay * 0.9;
          var fs = radius * (1.35 - bp * 0.45);
          flareMesh.scale.set(fs, fs, 1);

          if (dauDat) {
            dauDat.setProgress(Math.min(1.0, bp * 1.35));
            dauDat.setHeat(1.0 - bp * 0.35);
            dauDat.setOpacity(0.95);
          }
          if (vongNo) {
            vongNo.setProgress(bp * 0.55);
            vongNo.setOpacity(1.0);
          }
          if (songChan) {
            songChan.setProgress(bp * 0.6);
            songChan.setOpacity(0.92);
          }
        } else if (currentPhase === 'fade') {
          var fp = Math.min(phaseElapsed / fadeDur, 1.0);
          // Than set tat nhanh trong 35% dau cua fade, ho quang tat o 55%
          var mainFade = Math.max(0, 1.0 - fp / 0.32);
          var arcFade = Math.max(0, 1.0 - fp / 0.55);

          boltMat.uniforms.uMainAlpha.value = mainFade * mainFade * 0.7;
          boltMat.uniforms.uBranchAlpha.value = 0;
          boltMat.uniforms.uArcAlpha.value = arcFade * arcFade * 0.65;
          boltMat.uniforms.uWidthScale.value = 0.75 * mainFade + 0.15;
          boltMat.uniforms.uJitterAmp.value = 0.12;

          groundMat.uniforms.uFlash.value = Math.max(0, 1.0 - fp / 0.35) * 0.45;
          groundMat.uniforms.uRingProgress.value = Math.min(0.82 + fp * 0.45, 1.0);
          groundMat.uniforms.uArcIntensity.value = arcFade * 0.55;
          flareMat.uniforms.uAlpha.value = 0;

          if (dauDat) {
            dauDat.setProgress(1.0);
            dauDat.setHeat(Math.max(0, 0.65 * (1.0 - fp * 1.4)));
            dauDat.setOpacity(Math.pow(1.0 - fp, 1.35) * 0.92);
          }
          if (vongNo) {
            vongNo.setProgress(Math.min(1.0, 0.55 + fp * 0.55));
            vongNo.setOpacity(Math.max(0, 1.0 - fp * 1.25));
          }
          if (songChan) {
            songChan.setProgress(Math.min(1.0, 0.6 + fp * 0.45));
            songChan.setOpacity(Math.max(0, (1.0 - fp) * 0.88));
          }
        }

        if (dauDat && typeof dauDat.update === 'function') dauDat.update(safeDt);
        if (vongNo && typeof vongNo.update === 'function') vongNo.update(safeDt);
        if (toeHat && typeof toeHat.update === 'function') toeHat.update(safeDt);
        if (songChan && typeof songChan.update === 'function') songChan.update(safeDt);
      },

      isDone() {
        return currentPhase === 'fade' && phaseElapsed >= fadeDur;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        boltGeo.dispose();
        boltMat.dispose();
        groundMat.dispose();
        flareMat.dispose();
        if (dauDat && typeof dauDat.dispose === 'function') dauDat.dispose();
        if (vongNo && typeof vongNo.dispose === 'function') vongNo.dispose();
        if (toeHat && typeof toeHat.dispose === 'function') toeHat.dispose();
        if (songChan && typeof songChan.dispose === 'function') songChan.dispose();
      }
    };
  }
};
