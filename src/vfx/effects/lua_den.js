// src/vfx/effects/lua_den.js

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  LUA_DEN_FLAME_VERT,
  LUA_DEN_FLAME_FRAG,
  LUA_DEN_GLOW_VERT,
  LUA_DEN_GLOW_FRAG,
  LUA_DEN_EMBER_VERT,
  LUA_DEN_EMBER_FRAG
} from '../shaders/lua_den_shader.js';

var BUDGET = { low: 3, mid: 6, high: 12 };
var TIME_WRAP = 64.0;

var sharedFlameGeo = null;
var sharedGlowGeo = null;
var sharedEmberGeos = { low: null, mid: null, high: null };

var baseFlameMat = null;
var baseGlowMat = null;
var baseEmberMat = null;

function getSharedFlameGeo() {
  if (sharedFlameGeo) return sharedFlameGeo;
  var geo = new THREE.PlaneGeometry(1, 1, 1, 6);
  geo.translate(0, 0.5, 0);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.9);
  sharedFlameGeo = geo;
  return geo;
}

function getSharedGlowGeo() {
  if (sharedGlowGeo) return sharedGlowGeo;
  var geo = new THREE.PlaneGeometry(1, 1);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 0.75);
  sharedGlowGeo = geo;
  return geo;
}

function getSharedEmberGeo(quality) {
  var q = quality === 'low' || quality === 'high' ? quality : 'mid';
  if (sharedEmberGeos[q]) return sharedEmberGeos[q];

  var count = BUDGET[q];
  var positions = new Float32Array(count * 3);
  var seeds = new Float32Array(count);
  var offsets = new Float32Array(count * 2);

  var i, ang, rad;
  for (i = 0; i < count; i++) {
    seeds[i] = (i + 0.37) / count;
    ang = (i * 2.39996) % 6.2831853;
    rad = 0.25 + ((i * 0.61803) % 1.0) * 0.65;
    offsets[i * 2] = Math.cos(ang) * rad;
    offsets[i * 2 + 1] = Math.sin(ang) * rad;
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 2));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 2.8);
  sharedEmberGeos[q] = geo;
  return geo;
}

function getBaseFlameMat() {
  if (baseFlameMat) return baseFlameMat;
  baseFlameMat = new THREE.ShaderMaterial({
    vertexShader: LUA_DEN_FLAME_VERT,
    fragmentShader: LUA_DEN_FLAME_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: 0 },
      uGrowth: { value: 0 },
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uSecondary: { value: new THREE.Color(0xd6311b) },
      uGlow: { value: new THREE.Color(0xfff0c8) }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
  return baseFlameMat;
}

function getBaseGlowMat() {
  if (baseGlowMat) return baseGlowMat;
  baseGlowMat = new THREE.ShaderMaterial({
    vertexShader: LUA_DEN_GLOW_VERT,
    fragmentShader: LUA_DEN_GLOW_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: 0 },
      uGrowth: { value: 0 },
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uGlow: { value: new THREE.Color(0xfff0c8) }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return baseGlowMat;
}

function getBaseEmberMat() {
  if (baseEmberMat) return baseEmberMat;
  baseEmberMat = new THREE.ShaderMaterial({
    vertexShader: LUA_DEN_EMBER_VERT,
    fragmentShader: LUA_DEN_EMBER_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: 0 },
      uGrowth: { value: 0 },
      uRadius: { value: 0.18 },
      uRange: { value: 0.36 },
      uPixelRatio: { value: 1 },
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uGlow: { value: new THREE.Color(0xfff0c8) }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return baseEmberMat;
}

function easeOutCubic(x) {
  var inv = 1.0 - x;
  return 1.0 - inv * inv * inv;
}

export default {
  id: 'lua_den',
  budget: BUDGET,
  create: function (ctx) {
    var quality = ctx.quality || 'mid';
    var radius = ctx.radius > 0 ? ctx.radius : 0.18;
    var range = ctx.range > 0 ? ctx.range : 0.36;
    var timing = ctx.timing || {};
    var chargeMs = timing.charge > 0 ? timing.charge : 400;
    var fadeMs = timing.fade > 0 ? timing.fade : 600;

    var ox = ctx.origin ? ctx.origin.x : 0;
    var oy = ctx.origin ? ctx.origin.y : 0;
    var oz = ctx.origin ? ctx.origin.z : 0;
    var seed = Math.abs(ox * 13.7 + oy * 7.3 + oz * 19.1) % TIME_WRAP;

    var pal = ctx.palette || {};
    var cPrimary = pal.primary || new THREE.Color(0xff7a2e);
    var cSecondary = pal.secondary || new THREE.Color(0xd6311b);
    var cGlow = pal.glow || new THREE.Color(0xfff0c8);

    var root = new THREE.Group();
    root.position.set(ox + radius * 0.8, oy + 0.02, oz + radius * 0.8);

    // Ha chieu cao con 1.55 * range, giu be rong 2.6 * radius
    var flameW = radius * 2.6;
    var flameH = range * 1.55;

    var flameMat = getBaseFlameMat().clone();
    flameMat.uniforms.uSeed.value = seed;
    flameMat.uniforms.uPrimary.value.copy(cPrimary);
    flameMat.uniforms.uSecondary.value.copy(cSecondary);
    flameMat.uniforms.uGlow.value.copy(cGlow);

    var flameMesh = new THREE.Mesh(getSharedFlameGeo(), flameMat);
    flameMesh.scale.set(flameW, flameH, 1);
    faceFixedCamera(flameMesh, 0);
    flameMesh.renderOrder = 2;
    root.add(flameMesh);

    var glowMat = null;
    var glowMesh = null;
    if (quality !== 'low') {
      glowMat = getBaseGlowMat().clone();
      glowMat.uniforms.uSeed.value = seed;
      glowMat.uniforms.uPrimary.value.copy(cPrimary);
      glowMat.uniforms.uGlow.value.copy(cGlow);

      glowMesh = new THREE.Mesh(getSharedGlowGeo(), glowMat);
      var glowDiameter = radius * 5.0;
      glowMesh.scale.set(glowDiameter, glowDiameter, 1);
      faceFixedCamera(glowMesh, 0);
      glowMesh.translateY(flameH * 0.36);
      glowMesh.renderOrder = 1;
      root.add(glowMesh);
    }

    var emberMat = getBaseEmberMat().clone();
    emberMat.uniforms.uSeed.value = seed;
    emberMat.uniforms.uRadius.value = radius;
    emberMat.uniforms.uRange.value = range;
    emberMat.uniforms.uPixelRatio.value = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(window.devicePixelRatio, 2) : 1;
    emberMat.uniforms.uPrimary.value.copy(cPrimary);
    emberMat.uniforms.uGlow.value.copy(cGlow);

    var emberPoints = new THREE.Points(getSharedEmberGeo(quality), emberMat);
    emberPoints.renderOrder = 3;
    root.add(emberPoints);

    ctx.scene.add(root);

    var currentPhase = 'charge';
    var elapsedSec = 0;
    var fadeElapsedMs = 0;
    var done = false;
    var disposed = false;

    return {
      onPhase: function (phase) {
        if (phase === 'burst') {
          if (currentPhase === 'burst') return;
          currentPhase = 'burst';
        } else if (phase === 'fade') {
          if (currentPhase === 'fade') return;
          currentPhase = 'fade';
          fadeElapsedMs = 0;
        } else if (phase === 'charge') {
          currentPhase = 'charge';
        }
      },

      update: function (dt, phase, tMs) {
        if (disposed || done) return;

        var safeDt = dt > 0 ? Math.min(dt, 0.1) : 0;
        elapsedSec = (elapsedSec + safeDt) % TIME_WRAP;

        var growth = 1.0;
        if (currentPhase === 'charge') {
          var pCharge = Math.min(1.0, Math.max(0.0, tMs / chargeMs));
          growth = easeOutCubic(pCharge);
        } else if (currentPhase === 'burst') {
          growth = 1.0;
        } else if (currentPhase === 'fade') {
          fadeElapsedMs += safeDt * 1000.0;
          var pFade = Math.min(1.0, fadeElapsedMs / fadeMs);
          growth = 1.0 - pFade * pFade;
          if (fadeElapsedMs >= fadeMs) {
            growth = 0.0;
            done = true;
          }
        }

        flameMat.uniforms.uTime.value = elapsedSec;
        flameMat.uniforms.uGrowth.value = growth;

        if (glowMat) {
          glowMat.uniforms.uTime.value = elapsedSec;
          glowMat.uniforms.uGrowth.value = growth;
        }

        emberMat.uniforms.uTime.value = elapsedSec;
        emberMat.uniforms.uGrowth.value = growth;
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        if (root.parent) {
          root.parent.remove(root);
        }
        flameMat.dispose();
        if (glowMat) glowMat.dispose();
        emberMat.dispose();
      }
    };
  }
};
