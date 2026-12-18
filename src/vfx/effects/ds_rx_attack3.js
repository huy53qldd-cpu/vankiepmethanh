// src/vfx/effects/ds_rx_attack3.js
// Hieu ung nhay len dap vo dat Riu xeo / Bong (nhip 3, don manh nhat)

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { SLASH_VERT, SLASH_FRAG, GLINT_FRAG, RING_FRAG, CRACK_MESH_VERT, CRACK_MESH_FRAG } from '../shaders/ds_rx_shaders.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';

var _sharedGeos = null;
var _crackNodes = null;

function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildCrackGeometryAndNodes() {
  var rng = createSeededRng(22031987);
  var maxRefR = 3.2;
  var positions = [];
  var uvs = [];
  var dists = [];
  var indices = [];
  var nodes = [];
  var vCount = 0;

  function addQuadRibbon(pts, widths, isPit) {
    if (pts.length < 2) return;
    var startV = vCount;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var dx = 0;
      var dz = 0;
      if (i === 0) {
        dx = pts[1].x - p.x;
        dz = pts[1].z - p.z;
      } else if (i === pts.length - 1) {
        dx = p.x - pts[i - 1].x;
        dz = p.z - pts[i - 1].z;
      } else {
        dx = pts[i + 1].x - pts[i - 1].x;
        dz = pts[i + 1].z - pts[i - 1].z;
      }
      var len = Math.sqrt(dx * dx + dz * dz) || 1.0;
      var nx = -dz / len;
      var nz = dx / len;
      var hw = widths[i] * 0.5;
      var nd = Math.min(1.0, Math.sqrt(p.x * p.x + p.z * p.z) / maxRefR);

      positions.push(p.x - nx * hw, 0.0, p.z - nz * hw);
      uvs.push(isPit ? 1.0 : 0.0, -1.0);
      dists.push(nd);

      positions.push(p.x, 0.0, p.z);
      uvs.push(isPit ? 1.0 : 0.0, 0.0);
      dists.push(nd);

      positions.push(p.x + nx * hw, 0.0, p.z + nz * hw);
      uvs.push(isPit ? 1.0 : 0.0, 1.0);
      dists.push(nd);

      vCount += 3;
    }
    for (var j = 0; j < pts.length - 1; j++) {
      var row0 = startV + j * 3;
      var row1 = startV + (j + 1) * 3;
      indices.push(row0, row1, row0 + 1);
      indices.push(row0 + 1, row1, row1 + 1);
      indices.push(row0 + 1, row1 + 1, row0 + 2);
      indices.push(row0 + 2, row1 + 1, row1 + 2);
    }
  }

  // 1. Ho vo toi o tam, mep lom chom, ban kinh ~0.45 m
  var pitSegs = 14;
  var centerIdx = vCount;
  positions.push(0.0, 0.0, 0.0);
  uvs.push(1.0, 0.0);
  dists.push(0.0);
  vCount += 1;

  for (var pIdx = 0; pIdx < pitSegs; pIdx++) {
    var pa = (pIdx / pitSegs) * Math.PI * 2;
    var pr = 0.34 + rng() * 0.19;
    positions.push(Math.cos(pa) * pr, 0.0, Math.sin(pa) * pr);
    uvs.push(1.0, 0.98);
    dists.push(pr / maxRefR);
    vCount += 1;
  }
  for (var pTri = 0; pTri < pitSegs; pTri++) {
    var a1 = centerIdx + 1 + pTri;
    var a2 = centerIdx + 1 + ((pTri + 1) % pitSegs);
    indices.push(centerIdx, a2, a1);
  }

  // 2. 9 duong khe chinh gap khuc
  var mainCount = 9;
  var mainLines = [];
  for (var m = 0; m < mainCount; m++) {
    var baseAng = (m / mainCount) * Math.PI * 2 + (rng() - 0.5) * 0.24;
    var curAng = baseAng;
    var segCount = 5 + Math.floor(rng() * 3);
    var totalLen = 2.25 + rng() * 0.85;
    var stepLen = (totalLen - 0.32) / segCount;

    var pts = [];
    var widths = [];
    var cx = Math.cos(baseAng) * 0.30;
    var cz = Math.sin(baseAng) * 0.30;
    pts.push({ x: cx, z: cz });
    widths.push(0.18 + rng() * 0.04);

    var sign = rng() < 0.5 ? 1 : -1;
    for (var s = 1; s <= segCount; s++) {
      var bend = (15 + rng() * 30) * Math.PI / 180 * sign;
      if (rng() < 0.72) sign = -sign;
      curAng += bend;
      var diffFromBase = Math.atan2(Math.sin(curAng - baseAng), Math.cos(curAng - baseAng));
      if (Math.abs(diffFromBase) > 0.75) {
        curAng = baseAng + (diffFromBase > 0 ? 0.55 : -0.55);
      }
      var segL = stepLen * (0.78 + rng() * 0.44);
      cx += Math.cos(curAng) * segL;
      cz += Math.sin(curAng) * segL;
      pts.push({ x: cx, z: cz });

      var t = s / segCount;
      var w = s === segCount ? 0.015 : (0.06 + rng() * 0.16) * (1.0 - t * 0.62);
      widths.push(w);

      if (s >= 1 && s <= segCount - 1) {
        var rDist = Math.sqrt(cx * cx + cz * cz);
        nodes.push({
          x: cx,
          z: cz,
          dirX: Math.cos(curAng),
          dirZ: Math.sin(curAng),
          dist: rDist
        });
      }
    }

    addQuadRibbon(pts, widths, false);
    mainLines.push(pts);

    // 3. 2..3 nhanh con moi duong chinh
    var subCount = 2 + (m % 2);
    for (var b = 0; b < subCount; b++) {
      var anchorIdx = 1 + Math.floor(rng() * (pts.length - 2));
      var ap = pts[anchorIdx];
      var subSign = b % 2 === 0 ? 1 : -1;
      var subAng = baseAng + subSign * (28 + rng() * 32) * Math.PI / 180;
      var subSegs = 2 + Math.floor(rng() * 2);
      var subPts = [{ x: ap.x, z: ap.z }];
      var subW = [0.09 + rng() * 0.04];
      var sx = ap.x;
      var sz = ap.z;
      for (var bs = 1; bs <= subSegs; bs++) {
        subAng += (rng() < 0.5 ? 1 : -1) * (15 + rng() * 22) * Math.PI / 180;
        var sl = 0.28 + rng() * 0.26;
        sx += Math.cos(subAng) * sl;
        sz += Math.sin(subAng) * sl;
        subPts.push({ x: sx, z: sz });
        subW.push(bs === subSegs ? 0.012 : (0.045 + rng() * 0.055));
      }
      addQuadRibbon(subPts, subW, false);
    }
  }

  // 4. Duong noi ngang 2 khe ke nhau
  for (var c = 0; c < mainCount; c += 2) {
    var lineA = mainLines[c];
    var lineB = mainLines[(c + 1) % mainCount];
    var idxA = 2;
    var idxB = Math.min(3, lineB.length - 2);
    var pA = lineA[idxA];
    var pB = lineB[idxB];
    var midX = (pA.x + pB.x) * 0.5 + (rng() - 0.5) * 0.22;
    var midZ = (pA.z + pB.z) * 0.5 + (rng() - 0.5) * 0.22;
    addQuadRibbon(
      [pA, { x: midX, z: midZ }, pB],
      [0.06, 0.075, 0.055],
      false
    );
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aDist', new THREE.Float32BufferAttribute(dists, 1));
  geo.setIndex(indices);
  return { geo: geo, nodes: nodes };
}

// KIM: luoi dong hep (rong 0.22 m), dai nhon nhu la lua, mat sang/mat toi ro rang
function buildBronzeBladeGeo() {
  var verts = new Float32Array([
    // Mat phai truoc (sang)
    0.0, 0.0, 0.055,   0.11, 0.34, 0.0,   0.0, 1.0, 0.0,
    // Mat trai truoc (toi)
    0.0, 0.0, 0.055,   0.0, 1.0, 0.0,    -0.11, 0.34, 0.0,
    // Mat phai sau (toi)
    0.0, 0.0, -0.055,  0.0, 1.0, 0.0,     0.11, 0.34, 0.0,
    // Mat trai sau (sang)
    0.0, 0.0, -0.055, -0.11, 0.34, 0.0,   0.0, 1.0, 0.0,
    // Day
    0.0, 0.0, 0.055,   0.11, 0.34, 0.0,   0.0, 0.0, -0.055,
    0.0, 0.0, 0.055,   0.0, 0.0, -0.055, -0.11, 0.34, 0.0
  ]);
  // Mat sang dung he so 1.0 (primary sang), mat toi giam xuong ~0.72/0.58/0.35 (huong ve secondary)
  var cols = new Float32Array([
    1.0, 1.0, 1.0,    1.0, 1.0, 1.0,    1.0, 1.0, 1.0,
    0.82, 0.66, 0.36, 0.82, 0.66, 0.36, 0.82, 0.66, 0.36,
    0.82, 0.66, 0.36, 0.82, 0.66, 0.36, 0.82, 0.66, 0.36,
    1.0, 1.0, 1.0,    1.0, 1.0, 1.0,    1.0, 1.0, 1.0,
    0.75, 0.60, 0.32, 0.75, 0.60, 0.32, 0.75, 0.60, 0.32,
    0.75, 0.60, 0.32, 0.75, 0.60, 0.32, 0.75, 0.60, 0.32
  ]);
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

// MOC: re to, cong hinh moc, goc day, quat ra ngoai
function buildCurvedRootGeo() {
  var pts = [
    [0.0, 0.0, 0.0, 0.22],
    [0.0, 0.25, 0.12, 0.18],
    [0.0, 0.56, 0.32, 0.14],
    [0.0, 0.84, 0.50, 0.09],
    [0.0, 1.00, 0.42, 0.045],
    [0.0, 0.92, 0.24, 0.015]
  ];
  var sides = 6;
  var positions = [];
  var indices = [];
  for (var i = 0; i < pts.length; i++) {
    var cx = pts[i][0];
    var cy = pts[i][1];
    var cz = pts[i][2];
    var r = pts[i][3];
    for (var s = 0; s < sides; s++) {
      var ang = (s / sides) * Math.PI * 2;
      positions.push(cx + Math.cos(ang) * r, cy, cz + Math.sin(ang) * r);
    }
  }
  for (var j = 0; j < pts.length - 1; j++) {
    for (var k = 0; k < sides; k++) {
      var kNext = (k + 1) % sides;
      var a = j * sides + k;
      var b = j * sides + kNext;
      var c = (j + 1) * sides + k;
      var d = (j + 1) * sides + kNext;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// THUY: cot nuoc phun hinh loa hep (ngon rong toi da 0.45 m -> r <= 0.22 m), mep ngon rach, goc primary -> ngon glow
function buildWaterJetGeo() {
  var segs = 12;
  var rings = 5;
  var positions = [];
  var colors = [];
  var indices = [];
  for (var r = 0; r <= rings; r++) {
    var t = r / rings;
    // Goc hep 0.065, ngon xoe toi da 0.215 (duong kinh <= 0.43 m)
    var rad = 0.065 + 0.15 * Math.pow(t, 1.5);
    // Gradient mau tu goc (primary khi nhan voi glow) len ngon (glow 1.0)
    var cr = 0.42 + 0.58 * Math.pow(t, 1.2);
    var cg = 0.72 + 0.28 * Math.pow(t, 1.1);
    var cb = 1.0;
    for (var s = 0; s < segs; s++) {
      var ang = (s / segs) * Math.PI * 2;
      var jag = r === rings ? ((s % 2 === 0 ? 0.11 : -0.07) + Math.sin(s * 2.3) * 0.04) : 0.0;
      var y = t * 0.90 + jag;
      var wobble = 1.0 + 0.09 * Math.sin(s * 3.0 + t * 4.0);
      positions.push(Math.cos(ang) * rad * wobble, Math.max(0.0, y), Math.sin(ang) * rad * wobble);
      colors.push(cr, cg, cb);
    }
  }
  for (var ri = 0; ri < rings; ri++) {
    for (var si = 0; si < segs; si++) {
      var sNext = (si + 1) % segs;
      var a = ri * segs + si;
      var b = ri * segs + sNext;
      var c = (ri + 1) * segs + si;
      var d = (ri + 1) * segs + sNext;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // 3 giot nuoc nho roi o phia tren ngon
  var drops = [
    [0.14, 1.05, 0.09, 0.045],
    [-0.13, 1.11, 0.10, 0.04],
    [0.02, 1.16, -0.14, 0.042]
  ];
  var baseV = positions.length / 3;
  for (var di = 0; di < drops.length; di++) {
    var dx = drops[di][0];
    var dy = drops[di][1];
    var dz = drops[di][2];
    var dr = drops[di][3];
    var topIdx = baseV;
    positions.push(dx, dy + dr * 1.4, dz);
    positions.push(dx + dr, dy, dz);
    positions.push(dx, dy, dz + dr);
    positions.push(dx - dr, dy, dz);
    positions.push(dx, dy, dz - dr);
    positions.push(dx, dy - dr * 1.1, dz);
    for (var cv = 0; cv < 6; cv++) {
      colors.push(0.95, 0.98, 1.0);
    }
    var botIdx = baseV + 5;
    for (var f = 0; f < 4; f++) {
      var p1 = baseV + 1 + f;
      var p2 = baseV + 1 + ((f + 1) % 4);
      indices.push(topIdx, p2, p1);
      indices.push(botIdx, p1, p2);
    }
    baseV += 6;
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// HOA: 3 luoi dung nham nhon chum goc, goc sang ngon toi
function buildLavaTonguesGeo() {
  var positions = [];
  var colors = [];
  var indices = [];
  var vOff = 0;

  var tongues = [
    { leanX: 0.0, leanZ: 0.16, h: 1.0, w: 0.22 },
    { leanX: 0.24, leanZ: -0.10, h: 0.78, w: 0.18 },
    { leanX: -0.22, leanZ: -0.12, h: 0.72, w: 0.17 }
  ];

  for (var t = 0; t < tongues.length; t++) {
    var tg = tongues[t];
    var b0 = vOff;
    positions.push(tg.w, 0.0, 0.0);
    colors.push(1.0, 0.95, 0.85);
    positions.push(0.0, 0.0, tg.w);
    colors.push(1.0, 0.95, 0.85);
    positions.push(-tg.w, 0.0, 0.0);
    colors.push(1.0, 0.95, 0.85);
    positions.push(0.0, 0.0, -tg.w);
    colors.push(1.0, 0.95, 0.85);

    var midH = tg.h * 0.45;
    var mw = tg.w * 0.55;
    var mx = tg.leanX * 0.45;
    var mz = tg.leanZ * 0.45;
    positions.push(mx + mw, midH, mz);
    colors.push(0.75, 0.45, 0.35);
    positions.push(mx, midH, mz + mw);
    colors.push(0.75, 0.45, 0.35);
    positions.push(mx - mw, midH, mz);
    colors.push(0.75, 0.45, 0.35);
    positions.push(mx, midH, mz - mw);
    colors.push(0.75, 0.45, 0.35);

    positions.push(tg.leanX, tg.h, tg.leanZ);
    colors.push(0.18, 0.08, 0.06);

    var tip = b0 + 8;
    for (var s = 0; s < 4; s++) {
      var sN = (s + 1) % 4;
      indices.push(b0 + s, b0 + 4 + s, b0 + sN);
      indices.push(b0 + sN, b0 + 4 + s, b0 + 4 + sN);
      indices.push(b0 + 4 + s, tip, b0 + 4 + sN);
    }
    vOff += 9;
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// THO: khoi da ong giam con 70% co
function buildLateriteBlockGeo() {
  var geo = new THREE.BoxGeometry(0.39, 1.0, 0.34);
  geo.translate(0, 0.5, 0);
  return geo;
}

// Phien dat vo mong det, dai nhat ~0.48 m (thu con ~45% co cu)
function buildEarthSlabGeo() {
  var geo = new THREE.DodecahedronGeometry(0.175, 0);
  geo.scale(1.38, 0.22, 0.86);
  return geo;
}

function getSharedGeos() {
  if (!_sharedGeos) {
    var disc = new THREE.PlaneGeometry(2, 2);
    disc.rotateX(-Math.PI * 0.5);
    var built = buildCrackGeometryAndNodes();
    _crackNodes = built.nodes;
    _sharedGeos = {
      disc: disc,
      quad: new THREE.PlaneGeometry(1, 1),
      crack: built.geo,
      slab: buildEarthSlabGeo(),
      dust: new THREE.OctahedronGeometry(0.06, 0),
      kim: buildBronzeBladeGeo(),
      moc: buildCurvedRootGeo(),
      thuy: buildWaterJetGeo(),
      hoa: buildLavaTonguesGeo(),
      tho: buildLateriteBlockGeo()
    };
  }
  return _sharedGeos;
}

export default {
  id: 'ds_rx_attack3',
  budget: { low: 40, mid: 100, high: 220 },

  create(ctx) {
    var scene = ctx.scene;
    var palette = ctx.palette;
    var element = ctx.element || 'tho';
    var origin = ctx.origin.clone();
    var dir = ctx.direction.clone();
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }

    var radius = ctx.radius || ctx.range || 3.2;
    var hasLiveBlade = typeof ctx.sampleBlade === 'function';
    var liveIn = new THREE.Vector3();
    var liveOut = new THREE.Vector3();
    var impactDist = 1.72;
    var impactPoint = origin.clone().addScaledVector(dir, impactDist);
    var headWorldPos = impactPoint.clone();
    var playerClearR = 0.85;

    var chargeMs = (ctx.timing && ctx.timing.charge) ? ctx.timing.charge : 220;
    var burstMs = (ctx.timing && ctx.timing.burst) ? ctx.timing.burst : 260;
    var fadeMs = (ctx.timing && ctx.timing.fade) ? ctx.timing.fade : 650;

    var isHigh = ctx.quality === 'high';
    var isMid = ctx.quality === 'mid';
    var isWater = element === 'thuy';

    var dustCount = isHigh ? 14 : (isMid ? 8 : 4);
    var slabCount = isHigh ? 14 : (isMid ? 10 : 6);
    var elemCount = isWater
      ? (isHigh ? 6 : (isMid ? 6 : 5))
      : (isHigh ? 21 : (isMid ? 15 : 9));
    // Can doi hat toe_hat gon gang, khong tao chum trang loe che mat riu cam dat va giu FPS muot
    var sparkCount = isHigh ? 46 : (isMid ? 28 : 14);

    var geos = getSharedGeos();
    var dummy = new THREE.Object3D();

    var crackYaw = Math.random() * Math.PI * 2;
    var cosY = Math.cos(crackYaw);
    var sinY = Math.sin(crackYaw);
    var crackScale = radius / 3.2;

    var root = new THREE.Group();
    root.position.copy(origin);
    scene.add(root);

    // Nhom tam chan neo TRUC TIEP tai toa do the gioi cua luoi riu 3D khi cam xuong dat (sai so 0.0 cm!)
    var impactGroup = new THREE.Group();
    impactGroup.position.set(dir.x * impactDist, 0, dir.z * impactDist);
    root.add(impactGroup);

    // 1. Khe nut gap khuc + ho tam + khe dai nguyen to xe thang 4.5m ve truoc (2 DC)
    var crackMat = new THREE.ShaderMaterial({
      vertexShader: CRACK_MESH_VERT,
      fragmentShader: CRACK_MESH_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uDark: { value: palette.dark.clone() },
        uSpread: { value: 0.0 },
        uFadeInward: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uTime: { value: 0.0 },
        uSmolder: { value: element === 'hoa' || element === 'tho' ? 1.0 : 0.45 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
    var crackMesh = new THREE.Mesh(geos.crack, crackMat);
    crackMesh.position.set(0, 0.035, 0);
    crackMesh.rotation.y = crackYaw;
    crackMesh.scale.set(crackScale, 1.0, crackScale);
    crackMesh.visible = false;
    impactGroup.add(crackMesh);

    // Vet nut nguyen to chu luc xe thang tu luoi riu chay dai 2.8m nua ve phia truoc (tong tam 4.5m tu chan nhan vat!)
    var fissureMesh = new THREE.Mesh(geos.crack, crackMat);
    fissureMesh.position.set(dir.x * 1.15, 0.038, dir.z * 1.15);
    fissureMesh.rotation.y = Math.atan2(dir.x, dir.z);
    fissureMesh.scale.set(0.42, 1.0, 0.96);
    fissureMesh.visible = false;
    impactGroup.add(fissureMesh);

    // 2. Vong sang tu luc -> song chan bung ra tu chinh luoi riu (1 DC)
    var ringMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: RING_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uGlow: { value: palette.glow.clone() },
        uInner: { value: 0.972 },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var ringMesh = new THREE.Mesh(geos.disc, ringMat);
    ringMesh.position.set(0, 0.05, 0);
    ringMesh.scale.set(radius, 1, radius);
    impactGroup.add(ringMesh);

    // 3. Sao sang tu quang tren ban riu khi giuong qua dinh dau -> bung chop khi cam dat (1 DC)
    var flashMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: GLINT_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uGlow: { value: palette.glow.clone() },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var flashMesh = new THREE.Mesh(geos.quad, flashMat);
    flashMesh.position.set(origin.x + dir.x * impactDist, origin.y + 1.85, origin.z + dir.z * impactDist);
    flashMesh.scale.set(1.2, 1.2, 1);
    faceFixedCamera(flashMesh, 0);
    flashMesh.visible = true;
    scene.add(flashMesh);

    // 3b. Dải Vệt Bổ Dọc Từ Đỉnh Đầu Xuống Đất (Vertical Overhead Blade-Smear Ribbon — Clip 1 00:04, 1 DC)
    var SMEAR_SAMPLES = 40;
    var smearPosArr = new Float32Array((SMEAR_SAMPLES + 1) * 2 * 3);
    var smearUvArr = new Float32Array((SMEAR_SAMPLES + 1) * 2 * 2);
    var smearIdxArr = [];
    for (var smI = 0; smI <= SMEAR_SAMPLES; smI++) {
      var smU = smI / SMEAR_SAMPLES;
      smearUvArr[smI * 4] = smU;
      smearUvArr[smI * 4 + 1] = 0.0;
      smearUvArr[smI * 4 + 2] = smU;
      smearUvArr[smI * 4 + 3] = 1.0;
      if (smI < SMEAR_SAMPLES) {
        var sb0 = smI * 2;
        var sb1 = sb0 + 1;
        var sb2 = sb0 + 2;
        var sb3 = sb0 + 3;
        smearIdxArr.push(sb0, sb2, sb1, sb1, sb2, sb3);
      }
    }
    var vertSmearGeo = new THREE.BufferGeometry();
    var vertSmearPosAttr = new THREE.BufferAttribute(smearPosArr, 3);
    vertSmearPosAttr.setUsage(THREE.DynamicDrawUsage);
    vertSmearGeo.setAttribute('position', vertSmearPosAttr);
    vertSmearGeo.setAttribute('uv', new THREE.BufferAttribute(smearUvArr, 2));
    vertSmearGeo.setIndex(smearIdxArr);

    var vertSmearMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uDark: { value: palette.dark.clone() },
        uElement: { value: resolveElementIndex(element) },
        uTime: { value: 0.0 },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uSwing: { value: 1.0 },
        uFinisher: { value: 1.0 },
        uAeroStyle: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
    var vertSmearMesh = new THREE.Mesh(vertSmearGeo, vertSmearMat);
    vertSmearMesh.frustumCulled = false;
    vertSmearMesh.renderOrder = 10;
    vertSmearMesh.visible = false;
    scene.add(vertSmearMesh);
    var smearCursor = -1;

    function pushSmearSample(inPt, outPt) {
      var targetIdx = Math.min(SMEAR_SAMPLES, smearCursor + 1);
      // Vuốt nhọn đầu trên đỉnh nhảy (taper 0.18 -> 1.0) rồi mở rộng bản lưỡi chém dọc dày đầm khi bổ xuống đất (Clip 1 00:04)
      var taper = Math.min(1.0, 0.18 + (targetIdx / (SMEAR_SAMPLES * 0.42)) * 0.82);
      var dxS = outPt.x - inPt.x;
      var dyS = outPt.y - inPt.y;
      var dzS = outPt.z - inPt.z;
      var bLen = Math.sqrt(dxS * dxS + dyS * dyS + dzS * dzS) || 0.001;
      var invBLen = 1.0 / bLen;
      var ux = dxS * invBLen;
      var uy = dyS * invBLen;
      var uz = dzS * invBLen;
      var innerShift = -bLen * (1.0 - taper) + 0.40 * taper;
      var outerBoost = 0.09 * taper;
      var ix = inPt.x - ux * innerShift;
      var iy = Math.max(origin.y + 0.03, inPt.y - uy * innerShift);
      var iz = inPt.z - uz * innerShift;
      var ox = outPt.x + ux * outerBoost;
      var oy = Math.max(origin.y + 0.04, outPt.y + uy * outerBoost);
      var oz = outPt.z + uz * outerBoost;
      var fillFrom = smearCursor < 0 ? 0 : targetIdx;
      for (var k = fillFrom; k <= SMEAR_SAMPLES; k++) {
        var o6 = k * 6;
        smearPosArr[o6] = ix;
        smearPosArr[o6 + 1] = iy;
        smearPosArr[o6 + 2] = iz;
        smearPosArr[o6 + 3] = ox;
        smearPosArr[o6 + 4] = oy;
        smearPosArr[o6 + 5] = oz;
      }
      smearCursor = targetIdx;
      vertSmearPosAttr.needsUpdate = true;
    }

    function buildParametricOverheadSmear() {
      // Fallback cho vfx-lab.html khi không có nhân vật 3D: dựng cung bổ dọc 125° từ đỉnh đầu (cao 2.85m) bổ sập xuống hố nứt 1.72m trước mặt
      var pivY = origin.y + 0.95;
      var pivX = origin.x + dir.x * 0.22;
      var pivZ = origin.z + dir.z * 0.22;
      for (var k = 0; k <= SMEAR_SAMPLES; k++) {
        var u = k / SMEAR_SAMPLES;
        var ang = THREE.MathUtils.lerp(1.92, -0.46, u); // ~110° trên đỉnh sau đầu -> cắm xuống sàn trước mặt
        var sinC = Math.cos(ang);
        var cosC = Math.sin(ang);
        var rIn = 1.02;
        var rOut = 1.92;
        var o6 = k * 6;
        smearPosArr[o6] = pivX + dir.x * sinC * rIn;
        smearPosArr[o6 + 1] = Math.max(origin.y + 0.04, pivY + cosC * rIn);
        smearPosArr[o6 + 2] = pivZ + dir.z * sinC * rIn;
        smearPosArr[o6 + 3] = pivX + dir.x * sinC * rOut;
        smearPosArr[o6 + 4] = Math.max(origin.y + 0.05, pivY + cosC * rOut);
        smearPosArr[o6 + 5] = pivZ + dir.z * sinC * rOut;
      }
      vertSmearPosAttr.needsUpdate = true;
    }
    if (!hasLiveBlade) {
      buildParametricOverheadSmear();
    }

    // 4. Hat bui bay len khi tu luc (1 DC)
    var dustMat = new THREE.MeshBasicMaterial({
      color: palette.secondary.clone(),
      transparent: true,
      opacity: 0.6,
      depthWrite: false
    });
    var chargeDustMesh = new THREE.InstancedMesh(geos.dust, dustMat, dustCount);
    chargeDustMesh.frustumCulled = false;
    var dustData = [];
    for (var i = 0; i < dustCount; i++) {
      var angD = (i / dustCount) * Math.PI * 2 + (i % 3) * 0.4;
      var radD = radius * (0.35 + ((i * 37) % 100) / 160);
      dustData.push({
        x: Math.cos(angD) * radD,
        z: Math.sin(angD) * radD,
        speed: 0.65 + ((i * 19) % 10) * 0.08,
        scale: 0.6 + ((i * 13) % 10) * 0.06
      });
    }
    root.add(chargeDustMesh);

    // Loc diem gay khe: nam trong vung trung va NGOAI vong 0.9 m quanh nhan vat
    var worldNodes = [];
    for (var nIdx = 0; nIdx < _crackNodes.length; nIdx++) {
      var nd = _crackNodes[nIdx];
      var lx = (nd.x * cosY + nd.z * sinY) * crackScale;
      var lz = (-nd.x * sinY + nd.z * cosY) * crackScale;
      var rx = lx;
      var rz = lz;
      var wpX = dir.x * impactDist + lx;
      var wpZ = dir.z * impactDist + lz;
      var rSqPlayer = wpX * wpX + wpZ * wpZ;
      var rSqImpact = lx * lx + lz * lz;
      if (rSqPlayer >= playerClearR * playerClearR && rSqImpact <= (radius - 0.15) * (radius - 0.15)) {
        var rdx = nd.dirX * cosY + nd.dirZ * sinY;
        var rdz = -nd.dirX * sinY + nd.dirZ * cosY;
        worldNodes.push({
          x: rx,
          z: rz,
          dirX: rdx,
          dirZ: rdz,
          dist: nd.dist * crackScale
        });
      }
    }
    if (worldNodes.length === 0) {
      worldNodes.push({ x: dir.x * 0.65, z: dir.z * 0.65, dirX: dir.x, dirZ: dir.z, dist: 0.6 });
    }

    function pushOutsidePlayer(px, pz) {
      var wx = dir.x * impactDist + px;
      var wz = dir.z * impactDist + pz;
      var dSq = wx * wx + wz * wz;
      if (dSq < (playerClearR + 0.05) * (playerClearR + 0.05)) {
        var d = Math.sqrt(dSq) || 0.001;
        var scaleOut = (playerClearR + 0.08) / d;
        return { x: wx * scaleOut - dir.x * impactDist, z: wz * scaleOut - dir.z * impactDist };
      }
      return { x: px, z: pz };
    }

    // 5. Phien dat vo (mau dat nau xam toi, pha ~12% secondary, khong de len khe) (1 DC)
    var slabColor = new THREE.Color(0x3a322a).lerp(palette.secondary, 0.12);
    var slabMat = new THREE.MeshStandardMaterial({
      color: slabColor,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true
    });
    var slabMesh = new THREE.InstancedMesh(geos.slab, slabMat, slabCount);
    slabMesh.frustumCulled = false;
    slabMesh.visible = false;
    var slabData = [];
    for (var s = 0; s < slabCount; s++) {
      var sn = worldNodes[(s * 3) % worldNodes.length];
      var sideSign = s % 2 === 0 ? 1 : -1;
      var perpX = -sn.dirZ * sideSign;
      var perpZ = sn.dirX * sideSign;
      // Dat lech ra ngoai mep khe (0.28..0.38 m) de khong che duong khe
      var offset = 0.28 + ((s * 17) % 10) * 0.011;
      var posS = pushOutsidePlayer(sn.x + perpX * offset, sn.z + perpZ * offset);
      slabData.push({
        x: posS.x,
        z: posS.z,
        yaw: Math.atan2(perpX, perpZ),
        tilt: 0.58 + ((s * 23) % 10) * 0.036,
        scale: 0.85 + ((s * 19) % 10) * 0.03,
        delay: Math.min(0.38, sn.dist / (radius * 1.35))
      });
    }
    impactGroup.add(slabMesh);

    // 6. Khoi troi theo he (1 DC)
    var elemGeo = geos[element] || geos.tho;
    var useVertCol = element === 'hoa' || element === 'kim' || isWater;
    var elemColor = palette.primary.clone();
    if (isWater) {
      elemColor.copy(palette.glow);
    } else if (element === 'tho') {
      // Mau dat do nau ong: tron primary voi dark 35%
      elemColor.lerp(palette.dark, 0.35);
    }

    var elemMat = new THREE.MeshStandardMaterial({
      color: elemColor,
      emissive: isWater ? palette.primary.clone() : palette.secondary.clone(),
      emissiveIntensity: element === 'hoa' ? 0.62 : (element === 'kim' ? 0.28 : (isWater ? 0.14 : (element === 'tho' ? 0.08 : 0.16))),
      roughness: isWater ? 0.18 : (element === 'kim' ? 0.24 : 0.78),
      metalness: element === 'kim' ? 0.72 : 0.06,
      flatShading: !isWater,
      vertexColors: useVertCol,
      transparent: isWater,
      opacity: isWater ? 0.55 : 1.0,
      depthWrite: true,
      side: THREE.FrontSide
    });

    var elemMesh = new THREE.InstancedMesh(elemGeo, elemMat, elemCount);
    elemMesh.frustumCulled = false;
    elemMesh.visible = false;
    var elemData = [];

    if (isWater) {
      // He Thuy: 5..6 cot doc lap, moi diem 1 cot, khong chum
      for (var wIdx = 0; wIdx < elemCount; wIdx++) {
        var wn = worldNodes[Math.floor((wIdx / elemCount) * worldNodes.length) % worldNodes.length];
        var posW = pushOutsidePlayer(wn.x, wn.z);
        var wYaw = Math.atan2(posW.x, posW.z);
        elemData.push({
          x: posW.x,
          z: posW.z,
          yaw: wYaw,
          height: 1.12 + ((wIdx * 23) % 10) * 0.018,
          width: 0.92 + ((wIdx * 11) % 10) * 0.012,
          delay: Math.min(0.28, wn.dist / (radius * 1.5))
        });
      }
    } else {
      var clusterPoints = Math.max(3, Math.floor(elemCount / 3));
      for (var e = 0; e < elemCount; e++) {
        var cIdx = Math.floor(e / 3) % clusterPoints;
        var member = e % 3;
        var en = worldNodes[(cIdx * 5 + 1) % worldNodes.length];

        var memAng = (member / 3) * Math.PI * 2 + cIdx * 0.9;
        var memOff = member === 0 ? 0.0 : (0.18 + member * 0.09);
        var posE = pushOutsidePlayer(en.x + Math.cos(memAng) * memOff, en.z + Math.sin(memAng) * memOff);
        var outYaw = Math.atan2(posE.x, posE.z) + (member - 1) * 0.24;

        var sizeFactor = member === 0 ? 1.0 : (member === 1 ? 0.80 : 0.68);
        var baseH = 0.95 + ((cIdx * 29 + member * 17) % 10) * 0.05;
        if (element === 'kim') {
          // Luoi dong cao 1.1..1.4 m
          baseH = 1.15 + ((cIdx * 29 + member * 17) % 10) * 0.028;
          sizeFactor = member === 0 ? 1.0 : (member === 1 ? 0.92 : 0.84);
        } else if (element === 'tho') {
          // Da ong giam con ~70% co
          baseH = 0.72 + ((cIdx * 29 + member * 17) % 10) * 0.035;
        }

        elemData.push({
          x: posE.x,
          z: posE.z,
          yaw: outYaw,
          height: baseH * sizeFactor,
          width: (0.95 + ((e * 13) % 10) * 0.03) * sizeFactor,
          delay: Math.min(0.32, en.dist / (radius * 1.45)) + member * 0.04
        });
      }
    }
    impactGroup.add(elemMesh);

    // 7. Hat no / giot nuoc / manh vo (1 DC)
    var sparks = null;

    var phaseElapsed = 0;
    var totalSec = 0;
    var done = false;

    function updateSlabs(burstP, fadeP, isFade) {
      for (var i = 0; i < slabCount; i++) {
        var sd = slabData[i];
        var rise = 0;
        if (!isFade) {
          var local = Math.max(0, (burstP - sd.delay) / Math.max(0.1, 1.0 - sd.delay));
          rise = Math.min(1.0, Math.pow(local, 0.42));
        } else {
          var sink = Math.max(0, Math.min(1.0, (fadeP - 0.18) / 0.52));
          rise = 1.0 - sink * sink;
        }
        dummy.position.set(sd.x, -0.02 + 0.16 * rise, sd.z);
        dummy.rotation.set(sd.tilt * rise, sd.yaw, 0);
        var sc = sd.scale * (0.25 + 0.75 * rise);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        slabMesh.setMatrixAt(i, dummy.matrix);
      }
      slabMesh.instanceMatrix.needsUpdate = true;
    }

    function updateElementals(burstP, fadeP, isFade) {
      for (var i = 0; i < elemCount; i++) {
        var ed = elemData[i];
        var prog = 0;
        var tiltX = 0;
        var scaleY = 0;
        var scaleXZ = ed.width;

        if (!isFade) {
          var local = Math.max(0, (burstP - ed.delay) / Math.max(0.1, 1.0 - ed.delay));
          prog = Math.min(1.0, Math.pow(local, 0.48));
          scaleY = ed.height * prog;
          if (element === 'kim') {
            // Nghieng ra ngoai 20..25 do (0.35..0.44 rad)
            tiltX = 0.35 + (i % 3) * 0.042;
          } else if (element === 'moc') {
            tiltX = -0.25 + 0.42 * prog;
          } else if (isWater) {
            scaleY = ed.height * Math.sin(Math.min(1.0, prog * 1.15) * Math.PI * 0.5);
          } else if (element === 'hoa') {
            scaleY = ed.height * Math.sin(Math.min(1.0, prog * 1.2) * Math.PI * 0.5);
          } else {
            tiltX = 0.18 + (i % 3) * 0.06;
          }
        } else {
          var out = Math.min(1.0, fadeP / 0.48);
          var remain = 1.0 - out;
          if (element === 'kim') {
            scaleY = ed.height * Math.pow(remain, 1.8);
            scaleXZ = ed.width * remain;
            tiltX = 0.40 + out * 0.22;
          } else if (element === 'moc') {
            scaleY = ed.height * remain;
            tiltX = 0.17 + out * 0.85;
          } else if (isWater) {
            scaleY = ed.height * Math.pow(remain, 1.6);
            scaleXZ = ed.width * (1.0 - out * 0.2);
          } else if (element === 'hoa') {
            var outH = Math.min(1.0, fadeP / 0.32);
            scaleY = ed.height * (1.0 - outH);
            scaleXZ = ed.width * (1.0 - outH * 0.45);
          } else {
            scaleY = ed.height * (1.0 - out * out);
            tiltX = 0.22;
          }
        }

        if (scaleY < 0.01) {
          dummy.scale.set(0.0001, 0.0001, 0.0001);
        } else {
          dummy.position.set(ed.x, 0.0, ed.z);
          dummy.rotation.set(tiltX, ed.yaw, 0);
          dummy.scale.set(scaleXZ, scaleY, scaleXZ);
        }
        dummy.updateMatrix();
        elemMesh.setMatrixAt(i, dummy.matrix);
      }
      elemMesh.instanceMatrix.needsUpdate = true;
    }

    return {
      getHeadWorldPosition(out) {
        return out.copy(headWorldPos);
      },

      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          if (typeof ctx.getOrigin === 'function') ctx.getOrigin(origin);
          root.position.copy(origin);
          if (hasLiveBlade && ctx.sampleBlade(liveIn, liveOut)) {
            pushSmearSample(liveIn, liveOut);
            headWorldPos.copy(liveIn).lerp(liveOut, 0.78);
            var gy = typeof ctx.getGroundY === 'function' ? ctx.getGroundY(headWorldPos.x, headWorldPos.z) : origin.y;
            impactPoint.set(headWorldPos.x, gy, headWorldPos.z);
          } else {
            var gy2 = typeof ctx.getGroundY === 'function' ? ctx.getGroundY(origin.x + dir.x * impactDist, origin.z + dir.z * impactDist) : origin.y;
            impactPoint.set(origin.x + dir.x * impactDist, gy2, origin.z + dir.z * impactDist);
            headWorldPos.copy(impactPoint);
          }
          if (smearCursor >= 2 || !hasLiveBlade) {
            vertSmearMesh.visible = true;
            vertSmearMat.uniforms.uHead.value = hasLiveBlade ? Math.max(0.15, smearCursor / SMEAR_SAMPLES) : 1.0;
          }
          impactGroup.position.set(impactPoint.x - origin.x, impactPoint.y - origin.y, impactPoint.z - origin.z);

          chargeDustMesh.visible = false;
          crackMesh.visible = true;
          fissureMesh.visible = true;
          flashMesh.visible = true;
          slabMesh.visible = true;
          elemMesh.visible = true;

          flashMesh.position.set(impactPoint.x, impactPoint.y + 0.32, impactPoint.z);
          ringMesh.position.set(0, 0.06, 0);

          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(impactPoint.x, impactPoint.y + 0.16, impactPoint.z),
            direction: new THREE.Vector3(dir.x * 0.28, 0.96, dir.z * 0.28).normalize(),
            count: sparkCount,
            spreadAngle: 78,
            verticalSpread: 38,
            speedMin: isWater ? 4.2 : 4.8,
            speedMax: isWater ? 9.0 : 11.2,
            gravity: isWater ? 14.0 : 12.5,
            drag: 1.6,
            sizeMin: 0.05,
            sizeMax: 0.12,
            stretch: isWater ? 2.8 : 2.4,
            lifeMin: 0.24,
            lifeMax: 0.52,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.38
          });

          return { shake: 0.34 };
        }
        if (phase === 'fade') {
          flashMesh.visible = false;
          ringMesh.visible = false;
          vertSmearMesh.visible = false;
        }
      },

      update(dt, phase, tMs) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalSec += dt;
        crackMat.uniforms.uTime.value = totalSec;
        vertSmearMat.uniforms.uTime.value = totalSec;

        if (phase === 'charge') {
          var pC = Math.min(1.0, phaseElapsed / Math.max(1, chargeMs));
          if (typeof ctx.getOrigin === 'function') ctx.getOrigin(origin);
          root.position.copy(origin);
          if (hasLiveBlade && ctx.sampleBlade(liveIn, liveOut)) {
            headWorldPos.copy(liveIn).lerp(liveOut, 0.78);
            flashMesh.position.copy(headWorldPos);
            if (pC >= 0.44) {
              pushSmearSample(liveIn, liveOut);
              if (smearCursor >= 2) {
                var headFrac = smearCursor / SMEAR_SAMPLES;
                vertSmearMesh.visible = true;
                vertSmearMat.uniforms.uHead.value = headFrac;
                vertSmearMat.uniforms.uTail.value = Math.max(0.0, headFrac - 0.82);
                vertSmearMat.uniforms.uOpacity.value = Math.min(0.96, (pC - 0.44) / 0.16);
              }
            }
          } else {
            flashMesh.position.set(origin.x + dir.x * 0.5, origin.y + 1.4 + pC * 0.65, origin.z + dir.z * 0.5);
            if (pC >= 0.46) {
              var downFrac = Math.min(1.0, (pC - 0.46) / 0.54);
              vertSmearMesh.visible = true;
              vertSmearMat.uniforms.uHead.value = downFrac;
              vertSmearMat.uniforms.uTail.value = Math.max(0.0, downFrac - 0.78);
              vertSmearMat.uniforms.uOpacity.value = Math.min(0.96, downFrac * 2.4);
            }
          }
          flashMesh.visible = true;
          flashMat.uniforms.uOpacity.value = 0.35 + 0.62 * Math.sin(pC * Math.PI * 0.92);
          var gSc = 0.55 + 0.95 * pC;
          flashMesh.scale.set(gSc, gSc, 1);
          faceFixedCamera(flashMesh, pC * 1.4);

          var rScale = (radius * 0.82) * (1.0 - 0.12 * pC);
          ringMesh.scale.set(rScale, 1, rScale);
          ringMat.uniforms.uInner.value = 0.972;
          ringMat.uniforms.uOpacity.value = 0.28 * Math.sin(pC * Math.PI * 0.85);

          for (var i = 0; i < dustCount; i++) {
            var dd = dustData[i];
            dummy.position.set(dd.x, 0.05 + dd.speed * pC * 0.55, dd.z);
            dummy.rotation.set(totalSec * 2.0 + i, totalSec * 1.5, 0);
            var sD = dd.scale * Math.sin(pC * Math.PI);
            dummy.scale.set(sD, sD, sD);
            dummy.updateMatrix();
            chargeDustMesh.setMatrixAt(i, dummy.matrix);
          }
          chargeDustMesh.instanceMatrix.needsUpdate = true;
        } else if (phase === 'burst') {
          var pB = Math.min(1.0, phaseElapsed / Math.max(1, burstMs));
          var spreadP = Math.min(1.0, phaseElapsed / 90.0);
          crackMat.uniforms.uSpread.value = spreadP;
          crackMat.uniforms.uFadeInward.value = 0.0;
          crackMat.uniforms.uOpacity.value = 0.96;

          if (phaseElapsed < 220 && vertSmearMesh.visible) {
            var smE = phaseElapsed / 220;
            var curH = vertSmearMat.uniforms.uHead.value;
            vertSmearMat.uniforms.uTail.value = Math.min(curH, smE * curH);
            vertSmearMat.uniforms.uOpacity.value = 0.94 * (1.0 - smE * smE);
          } else {
            vertSmearMesh.visible = false;
          }

          if (phaseElapsed < 80) {
            var fP = phaseElapsed / 80;
            flashMat.uniforms.uOpacity.value = 0.9 * (1.0 - fP);
            var fS = 1.2 + 1.0 * fP;
            flashMesh.scale.set(fS, fS, 1);
            faceFixedCamera(flashMesh, 0);
          } else {
            flashMesh.visible = false;
          }

          var waveR = 0.4 + (radius * 1.05) * Math.pow(pB, 0.65);
          ringMesh.scale.set(waveR, 1, waveR);
          ringMat.uniforms.uInner.value = 0.89 + 0.07 * pB;
          ringMat.uniforms.uOpacity.value = 0.72 * (1.0 - pB);

          if (element === 'kim') {
            elemMat.emissiveIntensity = 0.55 * (1.0 - pB * 0.5);
          }

          updateSlabs(pB, 0, false);
          updateElementals(pB, 0, false);
        } else if (phase === 'fade') {
          var pF = Math.min(1.0, phaseElapsed / Math.max(1, fadeMs));

          if (isWater) {
            // Giam dan opacity va emissive ngay dau fade de tranh chay sang trang xanh
            var wOut = Math.min(1.0, pF / 0.45);
            elemMat.opacity = 0.55 * (1.0 - wOut);
            elemMat.emissiveIntensity = 0.14 * (1.0 - wOut);
          }

          updateElementals(1.0, pF, true);
          updateSlabs(1.0, pF, true);

          if (pF > 0.5) {
            elemMesh.visible = false;
          }
          if (pF > 0.72) {
            slabMesh.visible = false;
          }

          var startCrackFade = element === 'hoa' ? 0.52 : 0.34;
          var cFade = Math.max(0.0, (pF - startCrackFade) / (1.0 - startCrackFade));
          crackMat.uniforms.uSpread.value = 1.0;
          crackMat.uniforms.uFadeInward.value = Math.pow(cFade, 0.9);
          crackMat.uniforms.uOpacity.value = 0.96 * (1.0 - Math.pow(cFade, 2.2));

          if (pF >= 1.0) {
            crackMesh.visible = false;
            fissureMesh.visible = false;
            done = true;
          }
        }

        if (sparks) {
          sparks.update(dt);
        }
      },

      isDone() {
        return done && (!sparks || sparks.isFinished());
      },

      dispose() {
        scene.remove(root);
        scene.remove(flashMesh);
        scene.remove(vertSmearMesh);
        vertSmearGeo.dispose();
        vertSmearMat.dispose();
        crackMat.dispose();
        ringMat.dispose();
        flashMat.dispose();
        dustMat.dispose();
        slabMat.dispose();
        elemMat.dispose();
        chargeDustMesh.dispose();
        slabMesh.dispose();
        elemMesh.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      }
    };
  }
};
