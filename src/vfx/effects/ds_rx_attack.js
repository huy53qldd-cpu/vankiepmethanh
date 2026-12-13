// src/vfx/effects/ds_rx_attack.js
// Hieu ung vung vong Riu xeo / Bong (nhip 1 va nhip 2)

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { SLASH_VERT, SLASH_FRAG, DUST_ARC_FRAG, GLINT_FRAG } from '../shaders/ds_rx_shaders.js';

var _sharedArcGeo = null;
var _sharedDustArcGeo = null;
var _sharedQuadGeo = null;

function buildArcRibbonGeo(segArc, innerR, outerR, yStart, yEnd) {
  var positions = [];
  var uvs = [];
  var indices = [];
  for (var i = 0; i <= segArc; i++) {
    var t = i / segArc;
    var y = yStart + (yEnd - yStart) * Math.sin(t * Math.PI);
    var angle = (t - 0.5) * (300 * Math.PI / 180);
    var s = Math.sin(angle);
    var c = Math.cos(angle);
    positions.push(s * innerR, y - 0.06, c * innerR);
    uvs.push(t, 0.0);
    positions.push(s * outerR, y, c * outerR);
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
    _sharedArcGeo = buildArcRibbonGeo(48, 0.48, 1.0, 0.84, 0.98);
    _sharedDustArcGeo = buildArcRibbonGeo(36, 0.68, 1.02, 0.03, 0.05);
    _sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return {
    arc: _sharedArcGeo,
    dust: _sharedDustArcGeo,
    quad: _sharedQuadGeo
  };
}

export default {
  id: 'ds_rx_attack',
  budget: { low: 16, mid: 40, high: 90 },

  create(ctx) {
    var scene = ctx.scene;
    var palette = ctx.palette;
    var origin = ctx.origin.clone();
    var dir = ctx.direction.clone();
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }

    var radius = ctx.radius || ctx.range || 2.6;
    var angleRad = 300 * Math.PI / 180;
    var swing = ctx.swing === 1 ? 1 : -1;
    var baseYaw = Math.atan2(dir.x, dir.z);

    var chargeMs = (ctx.timing && ctx.timing.charge) ? ctx.timing.charge : 80;
    var burstMs = (ctx.timing && ctx.timing.burst) ? ctx.timing.burst : 170;
    var fadeMs = (ctx.timing && ctx.timing.fade) ? ctx.timing.fade : 220;

    var sparkCount = ctx.quality === 'high' ? 76 : (ctx.quality === 'mid' ? 34 : 14);
    var geos = getSharedGeos();

    var root = new THREE.Group();
    root.position.copy(origin);
    root.rotation.y = baseYaw;
    scene.add(root);

    // 1. Chop tu luc o dau cung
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
    var glintR = radius * 0.88;
    glintMesh.position.set(Math.sin(startAngle) * glintR, 0.9, Math.cos(startAngle) * glintR);
    glintMesh.scale.set(0.55, 0.55, 1);
    faceFixedCamera(glintMesh, 0);
    root.add(glintMesh);

    // 2. Vet quet chinh
    var slashMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uHead: { value: 0.0 },
        uTail: { value: 0.0 },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    var slashMesh = new THREE.Mesh(geos.arc, slashMat);
    slashMesh.scale.set(radius * swing, 1.0, radius);
    slashMesh.visible = false;
    root.add(slashMesh);

    // 3. Vet bui mong duoi dat
    var dustMat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: DUST_ARC_FRAG,
      uniforms: {
        uColor: { value: palette.secondary.clone() },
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
    dustMesh.visible = false;
    root.add(dustMesh);

    // 4. Tia vang tai dung dau vet luc sinh
    var sparks = null;
    var sparksSpawned = false;

    var phaseElapsed = 0;
    var done = false;

    function spawnTangentialSparks(headProgress) {
      if (sparksSpawned) return;
      sparksSpawned = true;
      var headLocalAngle = swing * (headProgress - 0.5) * angleRad;
      var headWorldAngle = baseYaw + headLocalAngle;
      var spawnPos = new THREE.Vector3(
        origin.x + Math.sin(headWorldAngle) * (radius * 0.9),
        origin.y + 0.9,
        origin.z + Math.cos(headWorldAngle) * (radius * 0.9)
      );
      var tangent = new THREE.Vector3(
        Math.cos(headWorldAngle) * swing,
        0.18,
        -Math.sin(headWorldAngle) * swing
      ).normalize();

      sparks = createToeHat(scene, {
        origin: spawnPos,
        direction: tangent,
        count: sparkCount,
        spreadAngle: 42,
        verticalSpread: 18,
        speedMin: 4.5,
        speedMax: 9.5,
        gravity: 9.0,
        drag: 2.2,
        sizeMin: 0.04,
        sizeMax: 0.09,
        stretch: 3.4,
        lifeMin: 0.14,
        lifeMax: 0.28,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.25
      });
    }

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          slashMesh.visible = true;
          dustMesh.visible = true;
          return { shake: 0.06 };
        }
        if (phase === 'fade') {
          glintMesh.visible = false;
        }
      },

      update(dt, phase, tMs) {
        if (done) return;
        phaseElapsed += dt * 1000;

        if (phase === 'charge') {
          var pC = Math.min(1.0, phaseElapsed / Math.max(1, chargeMs));
          var pulse = Math.sin(pC * Math.PI);
          glintMesh.visible = true;
          glintMat.uniforms.uOpacity.value = 0.85 * pulse;
          var sG = 0.35 + 0.45 * pC;
          glintMesh.scale.set(sG, sG, 1);
          faceFixedCamera(glintMesh, pC * 0.6 * swing);
        } else if (phase === 'burst') {
          var pB = Math.min(1.0, phaseElapsed / Math.max(1, burstMs));
          if (pB < 0.25) {
            glintMat.uniforms.uOpacity.value = 0.7 * (1.0 - pB / 0.25);
          } else {
            glintMesh.visible = false;
          }

          var head = Math.min(1.0, Math.pow(pB, 0.82));
          var tail = Math.max(0.0, head - 0.52);

          slashMat.uniforms.uHead.value = head;
          slashMat.uniforms.uTail.value = tail;
          slashMat.uniforms.uOpacity.value = 0.95;

          dustMat.uniforms.uHead.value = head;
          dustMat.uniforms.uTail.value = Math.max(0.0, head - 0.45);
          dustMat.uniforms.uOpacity.value = 0.48 * Math.sin(Math.min(1.0, pB * 1.15) * Math.PI * 0.5);

          if (pB >= 0.35 && !sparksSpawned) {
            spawnTangentialSparks(head);
          }
        } else if (phase === 'fade') {
          var pF = Math.min(1.0, phaseElapsed / Math.max(1, fadeMs));
          var tailF = 0.48 + 0.52 * Math.pow(pF, 0.85);
          slashMat.uniforms.uHead.value = 1.0;
          slashMat.uniforms.uTail.value = Math.min(0.995, tailF);
          slashMat.uniforms.uOpacity.value = 0.95 * (1.0 - Math.pow(pF, 1.8));

          var dustTailF = 0.55 + 0.45 * pF;
          dustMat.uniforms.uHead.value = 1.0;
          dustMat.uniforms.uTail.value = Math.min(0.995, dustTailF);
          dustMat.uniforms.uOpacity.value = 0.45 * (1.0 - pF);

          if (pF >= 1.0) {
            slashMesh.visible = false;
            dustMesh.visible = false;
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
        glintMat.dispose();
        slashMat.dispose();
        dustMat.dispose();
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      }
    };
  }
};
