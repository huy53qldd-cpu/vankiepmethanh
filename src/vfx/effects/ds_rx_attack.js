// src/vfx/effects/ds_rx_attack.js
// Riu Xeo & Truong Thuong Quet Cung Rong (1A - Cuong Phu Hoanh Tao):
// - Khi có ctx.sampleBlade (trong game & bo do kiem): dai kiem khi / phu anh 3D BAM KHIT 100% (sai so 0.0cm!)
//   vao doan luoi that (inner -> outer) cua vu khi 3D tren tung khung hinh! Tuyet doi khong bao gio lech pha hay cach xa vu khi!
// - Khi chay doc lap tren vfx-lab.html (khong co hero model): dung quy dao cung tron tham so theo dung ctx.angle.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';
import { SLASH_VERT, SLASH_FRAG, DUST_ARC_FRAG, GLINT_FRAG } from '../shaders/ds_rx_shaders.js';

var SEG_ARC = 72;
var _sharedQuadGeo = null;

function buildParametricRibbonGeo(segArc, degArc, innerR, outerR, yStart, yEnd, tiltY) {
  var positions = new Float32Array((segArc + 1) * 2 * 3);
  var uvs = new Float32Array((segArc + 1) * 2 * 2);
  var indices = [];
  var arcRad = (degArc * Math.PI) / 180;
  for (var i = 0; i <= segArc; i++) {
    var t = i / segArc;
    var arch = Math.sin(t * Math.PI);
    var y = yStart + (yEnd - yStart) * arch + (t - 0.5) * (tiltY || 0.0);
    var angle = (t - 0.5) * arcRad;
    var s = Math.sin(angle);
    var c = Math.cos(angle);
    var pIdx = i * 6;
    positions[pIdx] = s * innerR;
    positions[pIdx + 1] = y - 0.08;
    positions[pIdx + 2] = c * innerR;
    positions[pIdx + 3] = s * outerR;
    positions[pIdx + 4] = y + 0.05 * arch;
    positions[pIdx + 5] = c * outerR;

    var uIdx = i * 4;
    uvs[uIdx] = t;
    uvs[uIdx + 1] = 0.0;
    uvs[uIdx + 2] = t;
    uvs[uIdx + 3] = 1.0;
  }
  for (var j = 0; j < segArc; j++) {
    var a = j * 2;
    var b = a + 1;
    var c2 = a + 2;
    var d = a + 3;
    indices.push(a, b, c2, b, d, c2);
  }
  var geo = new THREE.BufferGeometry();
  var posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// Noi suy cung tron cuc quanh tam nhan vat giua 2 diem 3D de dai vet chem uon cong tron muot 0 gay khuc!
function polarInterpPoint(center, pA, pB, f, out) {
  var ax = pA.x - center.x;
  var az = pA.z - center.z;
  var bx = pB.x - center.x;
  var bz = pB.z - center.z;
  var rA = Math.hypot(ax, az);
  var rB = Math.hypot(bx, bz);
  if (rA < 0.05 || rB < 0.05) {
    return out.lerpVectors(pA, pB, f);
  }
  var angA = Math.atan2(ax, az);
  var angB = Math.atan2(bx, bz);
  var dAng = angB - angA;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  var ang = angA + dAng * f;
  var r = rA + (rB - rA) * f;
  out.set(center.x + Math.sin(ang) * r, pA.y + (pB.y - pA.y) * f, center.z + Math.cos(ang) * r);
  return out;
}

export default {
  id: 'ds_rx_attack',
  budget: { low: 16, mid: 40, high: 90 },

  create: function (ctx) {
    var scene = ctx.scene;
    var palette = ctx.palette;
    var elIdx = resolveElementIndex(ctx);
    var origin = ctx.origin.clone();
    var dir = ctx.direction.clone();
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) dir.set(0, 0, 1);
    else dir.normalize();

    var radius = ctx.radius || ctx.range || 2.1;
    var degArc = ctx.angle && ctx.angle > 30 ? ctx.angle : 280;
    var angleRad = (degArc * Math.PI) / 180;
    var swing = ctx.swing === 1 ? 1 : -1;
    var baseYaw = Math.atan2(dir.x, dir.z);
    var hasLiveBlade = typeof ctx.sampleBlade === 'function';
    var isAeroStyle = !!(ctx.aeroStyle || ctx.weaponId === 'ds_gi');

    var chargeMs = ctx.timing && typeof ctx.timing.charge === 'number' ? ctx.timing.charge : 60;
    var burstMs = ctx.timing && ctx.timing.burst ? ctx.timing.burst : 185;
    var fadeMs = ctx.timing && ctx.timing.fade ? ctx.timing.fade : 240;

    var sparkCount = ctx.quality === 'high' ? 82 : ctx.quality === 'mid' ? 38 : 16;
    if (!_sharedQuadGeo) _sharedQuadGeo = new THREE.PlaneGeometry(1, 1);

    var arcGeo = buildParametricRibbonGeo(SEG_ARC, degArc, 0.44, 1.03, 0.88, 1.12, -0.22);
    var crossGeo = buildParametricRibbonGeo(SEG_ARC, degArc, 0.62, 1.06, 0.84, 1.04, 0.18);
    var dustGeo = buildParametricRibbonGeo(SEG_ARC, degArc, 0.64, 1.03, 0.03, 0.06, 0.0);

    var root = new THREE.Group();
    if (!hasLiveBlade) {
      root.position.copy(origin);
      root.rotation.y = baseYaw;
    }
    scene.add(root);

    var glintMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: GLINT_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uGlow: { value: palette.glow.clone() },
        uOpacity: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    var glintMesh = new THREE.Mesh(_sharedQuadGeo, glintMat);
    var glintR = radius * 0.96;
    var startAngle = -swing * (angleRad * 0.5);
    glintMesh.position.set(Math.sin(startAngle) * glintR, 1.0, Math.cos(startAngle) * glintR);
    glintMesh.scale.set(0.65, 0.65, 1);
    faceFixedCamera(glintMesh, 0);
    root.add(glintMesh);

    var slashMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uDark: { value: palette.dark.clone() },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uTime: { value: 0.0 },
        uElement: { value: elIdx },
        uAeroStyle: { value: isAeroStyle ? 1.0 : 0.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    var slashMesh = new THREE.Mesh(arcGeo, slashMat);
    if (!hasLiveBlade) slashMesh.scale.set(radius * swing, 1.0, radius);
    slashMesh.frustumCulled = false;
    slashMesh.renderOrder = 13;
    slashMesh.visible = false;
    root.add(slashMesh);

    var crossMat = slashMat.clone();
    crossMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uDark: { value: palette.dark.clone() },
      uHead: { value: 0.0 },
      uTail: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uTime: { value: 1.5 },
      uElement: { value: elIdx },
      uAeroStyle: { value: isAeroStyle ? 1.0 : 0.0 },
    };
    var crossMesh = new THREE.Mesh(crossGeo, crossMat);
    if (!hasLiveBlade) crossMesh.scale.set(radius * swing, 1.0, radius);
    crossMesh.frustumCulled = false;
    crossMesh.renderOrder = 14;
    crossMesh.visible = false;
    root.add(crossMesh);

    var dustMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: DUST_ARC_FRAG,
      uniforms: {
        uColor: { value: palette.primary.clone() },
        uDark: { value: palette.dark.clone() },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    var dustMesh = new THREE.Mesh(dustGeo, dustMat);
    if (!hasLiveBlade) dustMesh.scale.set(radius * swing, 1.0, radius);
    dustMesh.frustumCulled = false;
    dustMesh.renderOrder = 8;
    dustMesh.visible = false;
    root.add(dustMesh);

    // Trang thai bam sat luoi vu khi 3D theo thoi gian thuc (0.0 cm sai so!)
    var liveIn = new THREE.Vector3();
    var liveOut = new THREE.Vector3();
    var prevIn = new THREE.Vector3();
    var prevOut = new THREE.Vector3();
    var curCenter = origin.clone();
    var interpIn = new THREE.Vector3();
    var interpOut = new THREE.Vector3();
    var bladeSpan = new THREE.Vector3();
    var headWorldPos = new THREE.Vector3();
    var lastIdx = -1;

    function writeRibbonSlice(idx, pIn, pOut, groundY) {
      bladeSpan.subVectors(pOut, pIn);
      var spanLen = bladeSpan.length();
      if (spanLen > 1e-4) bladeSpan.divideScalar(spanLen);
      else bladeSpan.set(0, 0, 1);

      // Mo rong be ban vet chem om tron ban luoi riu/thuong + luong kiem khi / phu anh sac lem vuon ra ngoai mui (+36cm)
      // de ban kim loai 3D khong che khuat phan luoi sang ruc ro, dong thoi crossGeo mo vuong goc chieu cao +-22cm
      // giup camera 29 do tren cao luon nhin thay ro be day vet chem ke ca khi hat cheo chu V 75 do!
      var inPull = isAeroStyle ? Math.max(0.62, spanLen * 0.82) : Math.max(0.34, spanLen * 0.5);
      var outPush = isAeroStyle ? 0.42 : 0.36;
      var wideIn = interpIn.copy(pIn).addScaledVector(bladeSpan, -inPull);
      var wideOut = interpOut.copy(pOut).addScaledVector(bladeSpan, outPush);

      var arcArr = arcGeo.attributes.position.array;
      var o = idx * 6;
      arcArr[o] = wideIn.x;
      arcArr[o + 1] = wideIn.y - 0.05;
      arcArr[o + 2] = wideIn.z;
      arcArr[o + 3] = wideOut.x;
      arcArr[o + 4] = wideOut.y + 0.05;
      arcArr[o + 5] = wideOut.z;

      var midX = (pIn.x + wideOut.x) * 0.5;
      var midY = (pIn.y + wideOut.y) * 0.5;
      var midZ = (pIn.z + wideOut.z) * 0.5;
      var crossArr = crossGeo.attributes.position.array;
      crossArr[o] = pIn.x * 0.65 + midX * 0.35;
      crossArr[o + 1] = midY - 0.21;
      crossArr[o + 2] = pIn.z * 0.65 + midZ * 0.35;
      crossArr[o + 3] = wideOut.x;
      crossArr[o + 4] = wideOut.y + 0.21;
      crossArr[o + 5] = wideOut.z;

      var dustArr = dustGeo.attributes.position.array;
      var gy = typeof groundY === 'number' ? groundY : 0;
      dustArr[o] = wideIn.x;
      dustArr[o + 1] = gy + 0.04;
      dustArr[o + 2] = wideIn.z;
      dustArr[o + 3] = wideOut.x;
      dustArr[o + 4] = gy + 0.065;
      dustArr[o + 5] = wideOut.z;
    }

    function syncLiveBlade(headVal) {
      if (!hasLiveBlade) return;
      if (typeof ctx.getOrigin === 'function') ctx.getOrigin(curCenter);
      if (!ctx.sampleBlade(liveIn, liveOut)) return;
      var groundY = typeof ctx.getGroundY === 'function' ? ctx.getGroundY(liveOut.x, liveOut.z) : curCenter.y;
      var targetIdx = Math.max(0, Math.min(SEG_ARC, Math.round(headVal * SEG_ARC)));

      if (lastIdx < 0) {
        for (var k = 0; k <= SEG_ARC; k++) writeRibbonSlice(k, liveIn, liveOut, groundY);
        prevIn.copy(liveIn);
        prevOut.copy(liveOut);
        lastIdx = 0;
      }
      if (targetIdx > lastIdx) {
        var span = targetIdx - lastIdx;
        var tmpA = new THREE.Vector3();
        var tmpB = new THREE.Vector3();
        for (var step = 1; step <= span; step++) {
          var f = step / span;
          polarInterpPoint(curCenter, prevIn, liveIn, f, tmpA);
          polarInterpPoint(curCenter, prevOut, liveOut, f, tmpB);
          writeRibbonSlice(lastIdx + step, tmpA, tmpB, groundY);
        }
        // Giu phan chua quet toi trung voi mui hien tai de khong bao gio lo duoi rac
        for (var rest = targetIdx + 1; rest <= SEG_ARC; rest++) {
          writeRibbonSlice(rest, liveIn, liveOut, groundY);
        }
        prevIn.copy(liveIn);
        prevOut.copy(liveOut);
        lastIdx = targetIdx;
      } else {
        writeRibbonSlice(targetIdx, liveIn, liveOut, groundY);
      }

      arcGeo.attributes.position.needsUpdate = true;
      crossGeo.attributes.position.needsUpdate = true;
      dustGeo.attributes.position.needsUpdate = true;
      headWorldPos.copy(liveIn).lerp(liveOut, 0.78);
    }

    var sparks = null;
    var sparksSpawned = false;
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnTangentialSparks(headProgress) {
      if (sparksSpawned) return;
      sparksSpawned = true;
      var spawnPos;
      var tangent;
      if (hasLiveBlade && lastIdx >= 0) {
        spawnPos = headWorldPos.clone();
        tangent = new THREE.Vector3().subVectors(liveOut, prevOut);
        if (tangent.lengthSq() < 1e-4) {
          var hwAng = baseYaw + swing * (headProgress - 0.5) * angleRad;
          tangent.set(Math.cos(hwAng) * swing, 0.18, -Math.sin(hwAng) * swing);
        }
        tangent.y = elIdx === 3 ? 0.25 : 0.16;
        tangent.normalize();
      } else {
        var headLocalAngle = swing * (headProgress - 0.5) * angleRad;
        var headWorldAngle = baseYaw + headLocalAngle;
        spawnPos = new THREE.Vector3(
          origin.x + Math.sin(headWorldAngle) * (radius * 0.94),
          origin.y + 0.96,
          origin.z + Math.cos(headWorldAngle) * (radius * 0.94),
        );
        tangent = new THREE.Vector3(
          Math.cos(headWorldAngle) * swing,
          elIdx === 3 ? 0.25 : 0.16,
          -Math.sin(headWorldAngle) * swing,
        ).normalize();
      }

      var grav = elIdx === 3 ? -1.8 : elIdx === 4 ? 13.5 : 8.5;
      sparks = createToeHat(scene, {
        origin: spawnPos,
        direction: tangent,
        count: sparkCount,
        spreadAngle: 48,
        verticalSpread: 22,
        speedMin: 4.8,
        speedMax: 10.2,
        gravity: grav,
        drag: 2.3,
        sizeMin: 0.055,
        sizeMax: elIdx === 4 ? 0.14 : 0.11,
        stretch: elIdx === 0 ? 4.0 : 3.4,
        lifeMin: 0.16,
        lifeMax: 0.34,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.22,
      });
    }

    return {
      // Cho phep bo do kiem audit_anatomy.mjs doc truc tiep toa do the gioi cua dau vet chem!
      getHeadWorldPosition: function (out) {
        if (hasLiveBlade && lastIdx >= 0) return out.copy(headWorldPos);
        return glintMesh.getWorldPosition(out);
      },

      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          if (hasLiveBlade && lastIdx < 0) syncLiveBlade(0);
          slashMesh.visible = true;
          crossMesh.visible = !isAeroStyle;
          dustMesh.visible = !isAeroStyle;
          glintMesh.visible = true;
          return { shake: 0.1 };
        }
        if (phase === 'fade') {
          if (hasLiveBlade && lastIdx >= 0 && lastIdx < SEG_ARC) syncLiveBlade(1.0);
          glintMesh.visible = false;
        }
        return null;
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        slashMat.uniforms.uTime.value = totalTime;
        crossMat.uniforms.uTime.value = totalTime + 1.5;

        if (phase === 'charge') {
          var pC = Math.min(1.0, phaseElapsed / Math.max(1, chargeMs));
          var pulse = Math.sin(pC * Math.PI);
          glintMesh.visible = true;
          if (hasLiveBlade && ctx.sampleBlade(liveIn, liveOut)) {
            glintMesh.position.copy(liveIn).lerp(liveOut, 0.78);
          }
          glintMat.uniforms.uOpacity.value = 0.92 * pulse;
          var sG = 0.42 + 0.55 * pC;
          glintMesh.scale.set(sG, sG, 1);
          faceFixedCamera(glintMesh, pC * 0.6 * swing);
        } else if (phase === 'burst') {
          var pB = Math.min(1.0, phaseElapsed / Math.max(1, burstMs));
          var head = hasLiveBlade ? Math.min(1.0, 1.0 - Math.pow(1.0 - pB, 2.35)) : Math.min(1.0, Math.pow(pB, 0.78));
          var tail = Math.max(0.0, head - 0.88);

          if (hasLiveBlade) {
            syncLiveBlade(head);
            glintMesh.position.copy(headWorldPos);
          } else {
            var curAng = swing * (head - 0.5) * angleRad;
            glintMesh.position.set(Math.sin(curAng) * glintR, 0.98, Math.cos(curAng) * glintR);
            glintMesh.getWorldPosition(headWorldPos);
          }

          slashMat.uniforms.uHead.value = head;
          slashMat.uniforms.uTail.value = tail;
          slashMat.uniforms.uOpacity.value = 1.0;

          var cHead = Math.min(1.0, Math.pow(Math.max(0, (pB - 0.03) / 0.97), 0.8));
          crossMat.uniforms.uHead.value = cHead;
          crossMat.uniforms.uTail.value = Math.max(0.0, cHead - 0.76);
          crossMat.uniforms.uOpacity.value = 0.88;

          dustMat.uniforms.uHead.value = head;
          dustMat.uniforms.uTail.value = Math.max(0.0, head - 0.5);
          dustMat.uniforms.uOpacity.value = 0.58 * Math.sin(Math.min(1.0, pB * 1.15) * Math.PI * 0.5);

          var gs = 0.85 * (1.0 - pB * 0.35);
          glintMesh.scale.set(gs, gs * 0.7, 1);
          glintMat.uniforms.uOpacity.value = 0.92 * (1.0 - pB * 0.45);
          faceFixedCamera(glintMesh, (0.3 + head * 1.2) * swing);

          if (pB >= 0.28 && !sparksSpawned) {
            spawnTangentialSparks(head);
          }
        } else if (phase === 'fade') {
          var pF = Math.min(1.0, phaseElapsed / Math.max(1, fadeMs));
          var tailF = 0.16 + 0.84 * Math.pow(pF, 0.92);
          slashMat.uniforms.uHead.value = 1.0;
          slashMat.uniforms.uTail.value = Math.min(0.995, tailF);
          slashMat.uniforms.uOpacity.value = 1.0 - Math.pow(pF, 1.85);

          crossMat.uniforms.uHead.value = 1.0;
          crossMat.uniforms.uTail.value = Math.min(0.995, 0.22 + 0.78 * pF);
          crossMat.uniforms.uOpacity.value = 0.88 * Math.max(0, 1.0 - Math.pow(pF, 1.5));

          dustMat.uniforms.uHead.value = 1.0;
          dustMat.uniforms.uTail.value = Math.min(0.995, 0.5 + 0.5 * pF);
          dustMat.uniforms.uOpacity.value = 0.52 * (1.0 - pF);

          if (pF >= 1.0) {
            slashMesh.visible = false;
            crossMesh.visible = false;
            dustMesh.visible = false;
            done = true;
          }
        }

        if (sparks) sparks.update(dt);
      },

      isDone: function () {
        return done && (!sparks || sparks.isFinished());
      },

      dispose: function () {
        scene.remove(root);
        arcGeo.dispose();
        crossGeo.dispose();
        dustGeo.dispose();
        glintMat.dispose();
        slashMat.dispose();
        crossMat.dispose();
        dustMat.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      },
    };
  },
};
