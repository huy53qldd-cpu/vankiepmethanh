// src/vfx/effects/ds_rx_attack.js
// Riu Xương / Bua Chan Dia nhip 1 & 2 (1A - Cuong Phu Hoanh Tao 300 do):
// Dung Premultiplied Alpha co loi toi dam luc + 5 van vat chat Ngu Hanh + Song khi phu giao cheo 3D.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';
import { SLASH_VERT, SLASH_FRAG, DUST_ARC_FRAG, GLINT_FRAG } from '../shaders/ds_rx_shaders.js';

var _sharedArcGeo = null;
var _sharedCrossGeo = null;
var _sharedDustArcGeo = null;
var _sharedQuadGeo = null;

function buildArcRibbonGeo(segArc, innerR, outerR, yStart, yEnd, tiltY) {
  var positions = [];
  var uvs = [];
  var indices = [];
  for (var i = 0; i <= segArc; i++) {
    var t = i / segArc;
    var arch = Math.sin(t * Math.PI);
    var y = yStart + (yEnd - yStart) * arch + (t - 0.5) * (tiltY || 0.0);
    var angle = (t - 0.5) * (300 * Math.PI / 180);
    var s = Math.sin(angle);
    var c = Math.cos(angle);
    positions.push(s * innerR, y - 0.08, c * innerR);
    uvs.push(t, 0.0);
    positions.push(s * outerR, y + 0.05 * arch, c * outerR);
    uvs.push(t, 1.0);
  }
  for (var j = 0; j < segArc; j++) {
    var a = j * 2;
    var b = a + 1;
    var c2 = a + 2;
    var d = a + 3;
    indices.push(a, b, c2);
    indices.push(b, d, c2);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function getSharedGeos() {
  if (!_sharedArcGeo) {
    _sharedArcGeo = buildArcRibbonGeo(52, 0.42, 1.04, 0.80, 1.04, -0.32);
    _sharedCrossGeo = buildArcRibbonGeo(44, 0.62, 1.08, 0.78, 0.96, 0.24);
    _sharedDustArcGeo = buildArcRibbonGeo(36, 0.66, 1.04, 0.03, 0.06, 0.0);
    _sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return {
    arc: _sharedArcGeo,
    cross: _sharedCrossGeo,
    dust: _sharedDustArcGeo,
    quad: _sharedQuadGeo
  };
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
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }

    var radius = ctx.radius || ctx.range || 2.7;
    var angleRad = 300 * Math.PI / 180;
    var swing = ctx.swing === 1 ? 1 : -1;
    var baseYaw = Math.atan2(dir.x, dir.z);

    var chargeMs = (ctx.timing && ctx.timing.charge) ? ctx.timing.charge : 80;
    var burstMs = (ctx.timing && ctx.timing.burst) ? ctx.timing.burst : 175;
    var fadeMs = (ctx.timing && ctx.timing.fade) ? ctx.timing.fade : 230;

    var sparkCount = ctx.quality === 'high' ? 82 : (ctx.quality === 'mid' ? 38 : 16);
    var geos = getSharedGeos();

    var root = new THREE.Group();
    root.position.copy(origin);
    root.rotation.y = baseYaw;
    scene.add(root);

    var startAngle = -swing * (angleRad * 0.5);
    var glintMat = new THREE.ShaderMaterial({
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
    var glintMesh = new THREE.Mesh(geos.quad, glintMat);
    var glintR = radius * 0.96;
    glintMesh.position.set(Math.sin(startAngle) * glintR, 0.9, Math.cos(startAngle) * glintR);
    glintMesh.scale.set(0.65, 0.65, 1);
    faceFixedCamera(glintMesh, 0);
    root.add(glintMesh);

    // 2. Vet bo riu chinh (Premultiplied Alpha: loi toi dam + van 5 hanh + mep HDR)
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
        uElement: { value: elIdx }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
    var slashMesh = new THREE.Mesh(geos.arc, slashMat);
    slashMesh.scale.set(radius * swing, 1.0, radius);
    slashMesh.renderOrder = 13;
    slashMesh.visible = false;
    root.add(slashMesh);

    // 2b. Song chan phu giao cheo 3D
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
      uElement: { value: elIdx }
    };
    var crossMesh = new THREE.Mesh(geos.cross, crossMat);
    crossMesh.scale.set(radius * swing, 1.0, radius);
    crossMesh.renderOrder = 14;
    crossMesh.visible = false;
    root.add(crossMesh);

    // 3. Vet bui xoi mat dat
    var dustMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: DUST_ARC_FRAG,
      uniforms: {
        uColor: { value: palette.primary.clone() },
        uDark: { value: palette.dark.clone() },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
    var dustMesh = new THREE.Mesh(geos.dust, dustMat);
    dustMesh.scale.set(radius * swing, 1.0, radius);
    dustMesh.renderOrder = 8;
    dustMesh.visible = false;
    root.add(dustMesh);

    var sparks = null;
    var sparksSpawned = false;
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnTangentialSparks(headProgress) {
      if (sparksSpawned) return;
      sparksSpawned = true;
      var headLocalAngle = swing * (headProgress - 0.5) * angleRad;
      var headWorldAngle = baseYaw + headLocalAngle;
      var spawnPos = new THREE.Vector3(
        origin.x + Math.sin(headWorldAngle) * (radius * 0.94),
        origin.y + 0.88,
        origin.z + Math.cos(headWorldAngle) * (radius * 0.94)
      );
      var tangent = new THREE.Vector3(
        Math.cos(headWorldAngle) * swing,
        elIdx === 3 ? 0.25 : 0.16,
        -Math.sin(headWorldAngle) * swing
      ).normalize();

      var grav = elIdx === 3 ? -1.8 : (elIdx === 4 ? 13.5 : 8.5);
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
        spawnRadius: 0.28
      });
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          slashMesh.visible = true;
          crossMesh.visible = true;
          dustMesh.visible = true;
          glintMesh.visible = true;
          return { shake: 0.10 };
        }
        if (phase === 'fade') {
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
          glintMat.uniforms.uOpacity.value = 0.92 * pulse;
          var sG = 0.42 + 0.55 * pC;
          glintMesh.scale.set(sG, sG, 1);
          faceFixedCamera(glintMesh, pC * 0.6 * swing);
        } else if (phase === 'burst') {
          var pB = Math.min(1.0, phaseElapsed / Math.max(1, burstMs));
          var head = Math.min(1.0, Math.pow(pB, 0.78));
          var tail = Math.max(0.0, head - 0.62);

          slashMat.uniforms.uHead.value = head;
          slashMat.uniforms.uTail.value = tail;
          slashMat.uniforms.uOpacity.value = 1.0;

          var cHead = Math.min(1.0, Math.pow(Math.max(0, (pB - 0.06) / 0.94), 0.8));
          crossMat.uniforms.uHead.value = cHead;
          crossMat.uniforms.uTail.value = Math.max(0.0, cHead - 0.48);
          crossMat.uniforms.uOpacity.value = 0.72;

          dustMat.uniforms.uHead.value = head;
          dustMat.uniforms.uTail.value = Math.max(0.0, head - 0.50);
          dustMat.uniforms.uOpacity.value = 0.58 * Math.sin(Math.min(1.0, pB * 1.15) * Math.PI * 0.5);

          // Chop luoi riu chay bam sat dau uHead!
          var curAng = swing * (head - 0.5) * angleRad;
          glintMesh.position.set(Math.sin(curAng) * glintR, 0.92, Math.cos(curAng) * glintR);
          var gs = 0.85 * (1.0 - pB * 0.35);
          glintMesh.scale.set(gs, gs * 0.7, 1);
          glintMat.uniforms.uOpacity.value = 0.92 * (1.0 - pB * 0.45);
          faceFixedCamera(glintMesh, (0.3 + head * 1.2) * swing);

          if (pB >= 0.28 && !sparksSpawned) {
            spawnTangentialSparks(head);
          }
        } else if (phase === 'fade') {
          var pF = Math.min(1.0, phaseElapsed / Math.max(1, fadeMs));
          var tailF = 0.38 + 0.62 * Math.pow(pF, 0.82);
          slashMat.uniforms.uHead.value = 1.0;
          slashMat.uniforms.uTail.value = Math.min(0.995, tailF);
          slashMat.uniforms.uOpacity.value = 1.0 - Math.pow(pF, 1.6);

          crossMat.uniforms.uHead.value = 1.0;
          crossMat.uniforms.uTail.value = Math.min(0.995, 0.45 + 0.55 * pF);
          crossMat.uniforms.uOpacity.value = 0.72 * Math.max(0, 1.0 - pF * 1.15);

          dustMat.uniforms.uHead.value = 1.0;
          dustMat.uniforms.uTail.value = Math.min(0.995, 0.50 + 0.50 * pF);
          dustMat.uniforms.uOpacity.value = 0.52 * (1.0 - pF);

          if (pF >= 1.0) {
            slashMesh.visible = false;
            crossMesh.visible = false;
            dustMesh.visible = false;
            done = true;
          }
        }

        if (sparks) {
          sparks.update(dt);
        }
      },

      isDone: function () {
        return done && (!sparks || sparks.isFinished());
      },

      dispose: function () {
        scene.remove(root);
        glintMat.dispose();
        slashMat.dispose();
        crossMat.dispose();
        dustMat.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      }
    };
  }
};
