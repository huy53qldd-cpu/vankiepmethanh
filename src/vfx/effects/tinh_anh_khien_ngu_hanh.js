// src/vfx/effects/tinh_anh_khien_ngu_hanh.js
// Khien ngu hanh (DUY TRI, BAM) bao quanh Ho thanh tinh nam ngang

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var _sphereGeo = null;
var _glyphGeo = null;
var _shardGeo = null;
var _wispGeo = null;

var _darkShellMatBase = null;
var _shellMatBase = null;
var _glyphMatBase = null;
var _shardMatBase = null;
var _wispMatBase = null;

var _dummy = new THREE.Object3D();

var SHELL_VERT = [
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'varying vec3 vLocalPos;',
  'varying float vWorldY;',
  'void main() {',
  '  vLocalPos = position;',
  '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
  '  vWorldY = worldPos.y;',
  '  vNormalW = normalize(mat3(modelMatrix) * normal);',
  '  vViewDirW = normalize(cameraPosition - worldPos.xyz);',
  '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
  '}'
].join('\n');

var DARK_SHELL_FRAG = [
  'uniform vec3 uDarkColor;',
  'uniform float uOpacity;',
  'uniform float uOriginY;',
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'varying float vWorldY;',
  'void main() {',
  '  float relY = vWorldY - uOriginY;',
  '  if (relY < 0.0) discard;',
  '  float ndv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));',
  '  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.4);',
  '  float groundRim = 1.0 - smoothstep(0.0, 0.16, relY);',
  '  float a = clamp(fres * 0.34 + groundRim * 0.25, 0.0, 0.5) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(uDarkColor, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SHELL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uRipple;',
  'uniform float uFlash;',
  'uniform float uOriginY;',
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'varying vec3 vLocalPos;',
  'varying float vWorldY;',
  'void main() {',
  '  float relY = vWorldY - uOriginY;',
  '  if (relY < 0.0) discard;',
  '  float ndv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));',
  '  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.6);',
  '  // Giua khien rat trong (toi da ~0.08) de nhin ro ho',
  '  float bodyAlpha = 0.055 * (1.0 - fres);',
  '  // Van sang chay cham (toi da ~0.15)',
  '  float ang = atan(vLocalPos.x, vLocalPos.z);',
  '  float vein1 = sin(ang * 5.0 + vLocalPos.y * 6.0 - uTime * 2.0);',
  '  float vein2 = sin(ang * 3.0 - vLocalPos.y * 7.5 + uTime * 1.4);',
  '  float vein = smoothstep(0.68, 0.96, 0.5 * (vein1 + vein2) + 0.5);',
  '  // Vien sang ro noi khien cham mat dat',
  '  float groundRim = 1.0 - smoothstep(0.0, 0.18, relY);',
  '  // Gon sang lan khi bi danh trung (uRipple: 0..1)',
  '  float ripActive = smoothstep(0.0, 0.05, uRipple) * (1.0 - smoothstep(0.75, 1.0, uRipple));',
  '  float ripWave = 1.0 - smoothstep(0.0, 0.22, abs((vLocalPos.y * 0.5 + 0.5) - uRipple));',
  '  float ripGlow = ripWave * ripActive * 0.85;',
  '  float alpha = clamp(bodyAlpha + fres * 0.72 + vein * 0.15 + groundRim * 0.68 + ripGlow + uFlash * 0.85, 0.0, 0.96) * uOpacity;',
  '  if (alpha < 0.005) discard;',
  '  // Mau chu dao: secondary pha primary de giu ro sac hanh (Kim ra vang, khong trang)',
  '  vec3 baseCol = mix(uSecondary, uPrimary, 0.45);',
  '  vec3 col = mix(baseCol, uPrimary, clamp(fres * 0.6 + groundRim * 0.5, 0.0, 1.0));',
  '  // Chi dung uGlow cho chop / gon sang',
  '  col = mix(col, uGlow, clamp(uFlash * 0.85 + ripGlow * 0.55, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var GLYPH_VERT = [
  'attribute float aSymbol;',
  'varying vec2 vUv;',
  'varying float vSymbol;',
  'void main() {',
  '  vUv = uv;',
  '  vSymbol = aSymbol;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var GLYPH_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'uniform float uFlash;',
  'varying vec2 vUv;',
  'varying float vSymbol;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  // Nen toi mo phia sau de doc ro ky hieu tren moi nen map',
  '  float bg = (1.0 - smoothstep(0.84, 0.98, r)) * 0.62;',
  '  float ring = 1.0 - smoothstep(0.08, 0.16, abs(r - 0.82));',
  '  float sym = 0.0;',
  '  if (vSymbol < 0.5) {',
  '    // Kim: hinh thoi dam net',
  '    float d = abs(p.x) + abs(p.y);',
  '    sym = 1.0 - smoothstep(0.08, 0.16, abs(d - 0.48));',
  '  } else if (vSymbol < 1.5) {',
  '    // Moc: than thang + 2 nhanh chu V',
  '    float stem = (1.0 - smoothstep(0.07, 0.14, abs(p.x))) * smoothstep(-0.56, -0.48, p.y) * (1.0 - smoothstep(0.46, 0.54, p.y));',
  '    float br = (1.0 - smoothstep(0.07, 0.14, abs(abs(p.x) - (p.y + 0.16) * 0.88))) * smoothstep(-0.14, -0.02, p.y) * (1.0 - smoothstep(0.38, 0.48, p.y));',
  '    sym = max(stem, br);',
  '  } else if (vSymbol < 2.5) {',
  '    // Thuy: 2 duong song ngang dam',
  '    float w1 = 1.0 - smoothstep(0.07, 0.14, abs(p.y - 0.20 - sin(p.x * 5.0) * 0.11));',
  '    float w2 = 1.0 - smoothstep(0.07, 0.14, abs(p.y + 0.20 - sin(p.x * 5.0) * 0.11));',
  '    sym = max(w1, w2) * (1.0 - smoothstep(0.48, 0.58, abs(p.x)));',
  '  } else if (vSymbol < 3.5) {',
  '    // Hoa: tam giac huong len',
  '    float tri = max(abs(p.x) * 0.866 + p.y * 0.5, -p.y);',
  '    sym = 1.0 - smoothstep(0.08, 0.16, abs(tri - 0.36));',
  '  } else {',
  '    // Tho: hinh vuong + chu thap',
  '    float sq = max(abs(p.x), abs(p.y));',
  '    float box = 1.0 - smoothstep(0.08, 0.15, abs(sq - 0.44));',
  '    float cr = max(1.0 - smoothstep(0.06, 0.12, abs(p.x)), 1.0 - smoothstep(0.06, 0.12, abs(p.y))) * (1.0 - smoothstep(0.36, 0.44, sq));',
  '    sym = max(box, cr);',
  '  }',
  '  float ink = clamp(max(ring, sym), 0.0, 1.0);',
  '  float a = clamp(max(bg, ink), 0.0, 1.0) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  vec3 lineCol = mix(uSecondary, uPrimary, 0.55);',
  '  lineCol = mix(lineCol, uGlow, clamp(uFlash * 0.8 + sym * 0.2, 0.0, 1.0));',
  '  vec3 col = mix(uDark * 0.65, lineCol, ink);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SHARD_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var SHARD_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  // vUv.x = 0 o mep ngoai, 1 o tam manh kinh vo',
  '  float rim = 1.0 - smoothstep(0.0, 0.35, vUv.x);',
  '  float a = (0.35 + rim * 0.65) * vAlpha;',
  '  if (a < 0.005) discard;',
  '  vec3 baseCol = mix(uSecondary, uPrimary, 0.5);',
  '  vec3 col = mix(baseCol, uGlow, rim * 0.85);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var WISP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float a = 1.0 - smoothstep(0.0, 1.0, r);',
  '  a = a * a * vAlpha;',
  '  if (a < 0.005) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, 1.0 - r * 0.6);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function buildGlassShardGeometry() {
  // Manh kinh da giac nhon mong, dai ~0.32m, rong ~0.13m; uv.x = 0 o canh ngoai, 1 o tam
  var geo = new THREE.BufferGeometry();
  var verts = new Float32Array([
    // Tam (0) -> 4 dinh xung quanh tao thanh 4 tam giac
    0.00,  0.00, 0.0,   0.00,  0.19, 0.0,   0.07,  0.03, 0.0,
    0.00,  0.00, 0.0,   0.07,  0.03, 0.0,   0.02, -0.15, 0.0,
    0.00,  0.00, 0.0,   0.02, -0.15, 0.0,  -0.06, -0.02, 0.0,
    0.00,  0.00, 0.0,  -0.06, -0.02, 0.0,   0.00,  0.19, 0.0
  ]);
  var uvs = new Float32Array([
    1.0, 0.5,  0.0, 0.0,  0.0, 0.5,
    1.0, 0.5,  0.0, 0.5,  0.0, 1.0,
    1.0, 0.5,  0.0, 1.0,  0.0, 0.5,
    1.0, 0.5,  0.0, 0.5,  0.0, 0.0
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function ensureShared() {
  if (_sphereGeo) return;
  _sphereGeo = new THREE.SphereGeometry(1, 24, 16);
  _glyphGeo = new THREE.PlaneGeometry(0.52, 0.52);
  _shardGeo = buildGlassShardGeometry();
  _wispGeo = new THREE.PlaneGeometry(0.18, 0.18);

  _darkShellMatBase = new THREE.ShaderMaterial({
    vertexShader: SHELL_VERT,
    fragmentShader: DARK_SHELL_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uDarkColor: { value: new THREE.Color(0x1a140d) },
      uOpacity: { value: 1.0 },
      uOriginY: { value: 0.0 }
    }
  });

  _shellMatBase = new THREE.ShaderMaterial({
    vertexShader: SHELL_VERT,
    fragmentShader: SHELL_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffc63a) },
      uSecondary: { value: new THREE.Color(0xd99018) },
      uGlow: { value: new THREE.Color(0xfff5d6) },
      uTime: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uRipple: { value: 0.0 },
      uFlash: { value: 0.0 },
      uOriginY: { value: 0.0 }
    }
  });

  _glyphMatBase = new THREE.ShaderMaterial({
    vertexShader: GLYPH_VERT,
    fragmentShader: GLYPH_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffc63a) },
      uSecondary: { value: new THREE.Color(0xd99018) },
      uGlow: { value: new THREE.Color(0xfff5d6) },
      uDark: { value: new THREE.Color(0x1a1208) },
      uOpacity: { value: 1.0 },
      uFlash: { value: 0.0 }
    }
  });

  _shardMatBase = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT,
    fragmentShader: SHARD_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffc63a) },
      uSecondary: { value: new THREE.Color(0xd99018) },
      uGlow: { value: new THREE.Color(0xfff5d6) }
    }
  });

  _wispMatBase = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT,
    fragmentShader: WISP_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xffc63a) },
      uSecondary: { value: new THREE.Color(0xd99018) }
    }
  });
}

export default {
  id: 'tinh_anh_khien_ngu_hanh',
  budget: { low: 15, mid: 40, high: 100 },
  create: function (ctx) {
    ensureShared();

    var quality = ctx.quality || 'mid';
    var shardCount = quality === 'low' ? 10 : (quality === 'mid' ? 28 : 70);
    var wispCount = quality === 'low' ? 5 : (quality === 'mid' ? 12 : 30);

    var pal = ctx.palette || {};
    var cPrimary = pal.primary || new THREE.Color(0xffc63a);
    var cSecondary = pal.secondary || new THREE.Color(0xd99018);
    var cGlow = pal.glow || new THREE.Color(0xfff5d6);
    var cDark = pal.dark || new THREE.Color(0x1f170c);

    // Ellipsoid om tron ho (ngang 1.15, doc 2.1, dinh cao 2.0m, tam z 0.1)
    var hScale = (ctx.range || 1.65) / 1.65;
    var rScale = (ctx.radius || 0.9) / 0.9;
    var rx = 1.15 * rScale;
    var ry = 1.25 * hScale;
    var rz = 2.10 * rScale;
    var fwdOffset = 0.10 * rScale;
    var centerY = 0.75 * hScale;

    var root = new THREE.Group();
    ctx.scene.add(root);

    // Lop toi lot duoi (NormalBlending)
    var darkMat = _darkShellMatBase.clone();
    darkMat.uniforms.uDarkColor.value.copy(cDark);
    var darkShell = new THREE.Mesh(_sphereGeo, darkMat);
    darkShell.scale.set(rx * 0.985, ry * 0.985, rz * 0.985);
    darkShell.position.set(0, centerY, fwdOffset);
    darkShell.renderOrder = 22;
    darkShell.frustumCulled = false;
    root.add(darkShell);

    // Vo khien Fresnel chinh
    var shellMat = _shellMatBase.clone();
    shellMat.uniforms.uPrimary.value.copy(cPrimary);
    shellMat.uniforms.uSecondary.value.copy(cSecondary);
    shellMat.uniforms.uGlow.value.copy(cGlow);
    var shellMesh = new THREE.Mesh(_sphereGeo, shellMat);
    shellMesh.scale.set(rx, ry, rz);
    shellMesh.position.set(0, centerY, fwdOffset);
    shellMesh.renderOrder = 23;
    shellMesh.frustumCulled = false;
    root.add(shellMesh);

    // 5 dau ngu hanh (duong kinh ~0.52m, nen toi mo + net dam, quay ve camera)
    var glyphGeo = _glyphGeo.clone();
    var symArr = new Float32Array([0, 1, 2, 3, 4]);
    glyphGeo.setAttribute('aSymbol', new THREE.InstancedBufferAttribute(symArr, 1));
    var glyphMat = _glyphMatBase.clone();
    glyphMat.uniforms.uPrimary.value.copy(cPrimary);
    glyphMat.uniforms.uSecondary.value.copy(cSecondary);
    glyphMat.uniforms.uGlow.value.copy(cGlow);
    glyphMat.uniforms.uDark.value.copy(cDark);
    var glyphMesh = new THREE.InstancedMesh(glyphGeo, glyphMat, 5);
    glyphMesh.renderOrder = 25;
    glyphMesh.frustumCulled = false;
    ctx.scene.add(glyphMesh);

    // Hat bui nang luong bay quanh khien
    var wispGeo = _wispGeo.clone();
    var wispAlphas = new Float32Array(wispCount);
    var wispAlphaAttr = new THREE.InstancedBufferAttribute(wispAlphas, 1);
    wispGeo.setAttribute('aAlpha', wispAlphaAttr);
    var wispMat = _wispMatBase.clone();
    wispMat.uniforms.uPrimary.value.copy(cPrimary);
    wispMat.uniforms.uSecondary.value.copy(cSecondary);
    var wispMesh = new THREE.InstancedMesh(wispGeo, wispMat, wispCount);
    wispMesh.renderOrder = 24;
    wispMesh.frustumCulled = false;
    ctx.scene.add(wispMesh);

    var wispAng = new Float32Array(wispCount);
    var wispSpd = new Float32Array(wispCount);
    var wispY = new Float32Array(wispCount);
    var wispPh = new Float32Array(wispCount);
    for (var wi = 0; wi < wispCount; wi++) {
      wispAng[wi] = (wi / wispCount) * Math.PI * 2;
      wispSpd[wi] = 0.5 + Math.random() * 0.6;
      wispY[wi] = Math.random();
      wispPh[wi] = Math.random() * Math.PI * 2;
    }

    // Manh kinh vo nhon mong (dai 0.2-0.4m) khi khien tan bien
    var shardGeo = _shardGeo.clone();
    var shardAlphas = new Float32Array(shardCount);
    var shardAlphaAttr = new THREE.InstancedBufferAttribute(shardAlphas, 1);
    shardGeo.setAttribute('aAlpha', shardAlphaAttr);
    var shardMat = _shardMatBase.clone();
    shardMat.uniforms.uPrimary.value.copy(cPrimary);
    shardMat.uniforms.uSecondary.value.copy(cSecondary);
    shardMat.uniforms.uGlow.value.copy(cGlow);
    var shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    shardMesh.renderOrder = 26;
    shardMesh.frustumCulled = false;
    shardMesh.visible = false;
    ctx.scene.add(shardMesh);

    var sPos = new Float32Array(shardCount * 3);
    var sVel = new Float32Array(shardCount * 3);
    var sRot = new Float32Array(shardCount * 3);
    var sSpin = new Float32Array(shardCount * 3);
    var sScaleX = new Float32Array(shardCount);
    var sScaleY = new Float32Array(shardCount);

    var loopTime = 0;
    var curPhase = 'charge';
    var burstCount = 0;
    var rippleAge = -1;
    var fadeElapsed = 0;
    var shattered = false;
    var done = false;
    var yaw = 0;

    function syncTransform() {
      var ox = ctx.origin.x;
      var oy = ctx.origin.y;
      var oz = ctx.origin.z;
      var dx = ctx.direction.x;
      var dz = ctx.direction.z;
      if (dx * dx + dz * dz > 0.0001) {
        yaw = Math.atan2(dx, dz);
      }
      root.position.set(ox, oy, oz);
      root.rotation.y = yaw;
      shellMat.uniforms.uOriginY.value = oy;
      darkMat.uniforms.uOriginY.value = oy;
    }

    function spawnShards() {
      shattered = true;
      shardMesh.visible = true;
      var cosY = Math.cos(yaw);
      var sinY = Math.sin(yaw);
      var ox = ctx.origin.x;
      var oy = ctx.origin.y;
      var oz = ctx.origin.z;
      for (var i = 0; i < shardCount; i++) {
        var u = Math.random() * Math.PI * 2;
        var v = -0.25 + Math.random() * 1.45;
        var lx = Math.cos(v) * Math.sin(u) * rx;
        var ly = Math.sin(v) * ry;
        var lz = Math.cos(v) * Math.cos(u) * rz + fwdOffset;
        var wx = ox + lx * cosY + lz * sinY;
        var wy = Math.max(0.10, oy + centerY + ly);
        var wz = oz - lx * sinY + lz * cosY;
        var i3 = i * 3;
        sPos[i3] = wx;
        sPos[i3 + 1] = wy;
        sPos[i3 + 2] = wz;

        var nx = lx * cosY + (lz - fwdOffset) * sinY;
        var ny = ly + 0.45;
        var nz = -lx * sinY + (lz - fwdOffset) * cosY;
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        var spd = 2.8 + Math.random() * 3.6;
        sVel[i3] = (nx / nl) * spd;
        sVel[i3 + 1] = (ny / nl) * spd + 1.3;
        sVel[i3 + 2] = (nz / nl) * spd;

        sRot[i3] = Math.random() * 6.28;
        sRot[i3 + 1] = Math.random() * 6.28;
        sRot[i3 + 2] = Math.random() * 6.28;
        sSpin[i3] = (Math.random() - 0.5) * 16;
        sSpin[i3 + 1] = (Math.random() - 0.5) * 16;
        sSpin[i3 + 2] = (Math.random() - 0.5) * 16;
        // Dai 0.2-0.4m (geometry goc dai ~0.34m)
        sScaleX[i] = 0.7 + Math.random() * 0.65;
        sScaleY[i] = 0.65 + Math.random() * 0.6;
        shardAlphas[i] = 1.0;
      }
      shardAlphaAttr.needsUpdate = true;
    }

    syncTransform();

    return {
      onPhase: function (phase) {
        if (phase === 'burst') {
          burstCount++;
          if (burstCount >= 2) {
            rippleAge = 0;
          }
          curPhase = 'burst';
        } else if (phase === 'fade') {
          curPhase = 'fade';
          fadeElapsed = 0;
          return { shake: 0.25 };
        } else {
          curPhase = phase;
        }
      },
      update: function (dt, phase, tMs) {
        if (done) return;
        syncTransform();
        loopTime += dt;
        shellMat.uniforms.uTime.value = loopTime;

        var chargeMs = Math.max(1, ctx.timing.charge || 300);
        var fadeMs = Math.max(1, ctx.timing.fade || 400);
        var shellOpacity = 1.0;
        var shellScaleMul = 1.0;
        var flashVal = 0.0;

        if (curPhase === 'charge') {
          var p = Math.min(1, tMs / chargeMs);
          var ease = 1 - Math.pow(1 - p, 3);
          shellOpacity = ease;
          shellScaleMul = 0.55 + 0.45 * ease;
        } else if (curPhase === 'burst') {
          shellOpacity = 1.0;
          if (rippleAge >= 0) {
            rippleAge += dt;
            var rp = rippleAge / 0.25;
            if (rp >= 1.0) {
              rippleAge = -1;
              shellMat.uniforms.uRipple.value = 0.0;
            } else {
              shellMat.uniforms.uRipple.value = rp;
            }
          }
        } else if (curPhase === 'fade') {
          fadeElapsed += dt * 1000;
          var flashDur = Math.min(80, fadeMs * 0.25);
          if (fadeElapsed < flashDur) {
            var fp = fadeElapsed / flashDur;
            flashVal = Math.sin(fp * Math.PI);
            shellScaleMul = 1.0 + fp * 0.1;
            shellOpacity = 1.0;
          } else {
            if (!shattered) {
              spawnShards();
              shellMesh.visible = false;
              darkShell.visible = false;
              glyphMesh.visible = false;
            }
            shellOpacity = 0.0;
            var sp = Math.min(1, (fadeElapsed - flashDur) / Math.max(1, fadeMs - flashDur));
            var fadeAlpha = 1.0 - sp * sp;
            for (var si = 0; si < shardCount; si++) {
              var i3 = si * 3;
              sVel[i3 + 1] -= 9.5 * dt;
              sVel[i3] *= Math.max(0, 1 - 1.6 * dt);
              sVel[i3 + 2] *= Math.max(0, 1 - 1.6 * dt);
              sPos[i3] += sVel[i3] * dt;
              sPos[i3 + 1] = Math.max(0.04, sPos[i3 + 1] + sVel[i3 + 1] * dt);
              sPos[i3 + 2] += sVel[i3 + 2] * dt;
              sRot[i3] += sSpin[i3] * dt;
              sRot[i3 + 1] += sSpin[i3 + 1] * dt;
              sRot[i3 + 2] += sSpin[i3 + 2] * dt;

              _dummy.position.set(sPos[i3], sPos[i3 + 1], sPos[i3 + 2]);
              _dummy.rotation.set(sRot[i3], sRot[i3 + 1], sRot[i3 + 2]);
              var shrink = 1.0 - sp * 0.35;
              _dummy.scale.set(sScaleX[si] * shrink, sScaleY[si] * shrink, 1.0);
              _dummy.updateMatrix();
              shardMesh.setMatrixAt(si, _dummy.matrix);
              shardAlphas[si] = fadeAlpha;
            }
            shardMesh.instanceMatrix.needsUpdate = true;
            shardAlphaAttr.needsUpdate = true;
            if (fadeElapsed >= fadeMs) {
              done = true;
            }
          }
        }

        if (shellMesh.visible) {
          shellMesh.scale.set(rx * shellScaleMul, ry * shellScaleMul, rz * shellScaleMul);
          darkShell.scale.set(rx * 0.985 * shellScaleMul, ry * 0.985 * shellScaleMul, rz * 0.985 * shellScaleMul);
          shellMat.uniforms.uOpacity.value = shellOpacity;
          shellMat.uniforms.uFlash.value = flashVal;
          darkMat.uniforms.uOpacity.value = shellOpacity;
        }

        var cosY = Math.cos(yaw);
        var sinY = Math.sin(yaw);
        var ox = ctx.origin.x;
        var oy = ctx.origin.y;
        var oz = ctx.origin.z;

        // Cap nhat 5 dau ngu hanh quay quanh mat khien
        if (glyphMesh.visible) {
          glyphMat.uniforms.uOpacity.value = shellOpacity;
          glyphMat.uniforms.uFlash.value = flashVal;
          for (var gi = 0; gi < 5; gi++) {
            var ga = loopTime * 0.6 + (gi / 5) * Math.PI * 2;
            var lx = Math.sin(ga) * rx * 1.06 * shellScaleMul;
            var lz = Math.cos(ga) * rz * 1.06 * shellScaleMul + fwdOffset;
            var ly = 0.95 * hScale + Math.sin(ga * 2.0 + loopTime * 1.1) * 0.25 * hScale;
            _dummy.position.set(ox + lx * cosY + lz * sinY, oy + ly, oz - lx * sinY + lz * cosY);
            faceFixedCamera(_dummy, 0);
            var gs = shellScaleMul * (0.96 + 0.08 * Math.sin(loopTime * 3.0 + gi));
            _dummy.scale.set(gs, gs, gs);
            _dummy.updateMatrix();
            glyphMesh.setMatrixAt(gi, _dummy.matrix);
          }
          glyphMesh.instanceMatrix.needsUpdate = true;
        }

        // Cap nhat hat bui nang luong
        var wispFade = curPhase === 'fade' ? Math.max(0, 1 - fadeElapsed / Math.max(1, fadeMs * 0.6)) : shellOpacity;
        for (var wi = 0; wi < wispCount; wi++) {
          wispAng[wi] += wispSpd[wi] * dt;
          wispY[wi] = (wispY[wi] + dt * 0.32) % 1.0;
          var wy = wispY[wi];
          var radMul = Math.sin(wy * Math.PI) * 1.06 * shellScaleMul;
          var wlx = Math.sin(wispAng[wi]) * rx * radMul;
          var wlz = Math.cos(wispAng[wi]) * rz * radMul + fwdOffset;
          _dummy.position.set(
            ox + wlx * cosY + wlz * sinY,
            oy + 0.15 + wy * (1.85 * hScale),
            oz - wlx * sinY + wlz * cosY
          );
          faceFixedCamera(_dummy, 0);
          var ws = 0.65 + 0.4 * Math.sin(loopTime * 3.5 + wispPh[wi]);
          _dummy.scale.set(ws, ws, ws);
          _dummy.updateMatrix();
          wispMesh.setMatrixAt(wi, _dummy.matrix);
          wispAlphas[wi] = Math.sin(wy * Math.PI) * 0.65 * wispFade;
        }
        wispMesh.instanceMatrix.needsUpdate = true;
        wispAlphaAttr.needsUpdate = true;
      },
      isDone: function () {
        return done;
      },
      dispose: function () {
        ctx.scene.remove(root);
        ctx.scene.remove(glyphMesh); glyphMesh.dispose();
        ctx.scene.remove(wispMesh); wispMesh.dispose();
        ctx.scene.remove(shardMesh); shardMesh.dispose();
        darkMat.dispose();
        shellMat.dispose();
        glyphGeo.dispose();
        glyphMat.dispose();
        wispGeo.dispose();
        wispMat.dispose();
        shardGeo.dispose();
        shardMat.dispose();
      }
    };
  }
};
