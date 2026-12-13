// src/vfx/effects/_khoi/dau_dat.js
// Khoi dung chung: dau hoa van trong dong Dong Son nam tren mat dat

import * as THREE from 'three';
import { TRONG_DONG_GLSL } from '../../shaders/trong_dong_shader.js';

var _planeGeo = null;
var _darkMatBase = null;
var _addMatBase = null;
var _normMatBase = null;

var VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var DARK_FRAG = [
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform float uDarkUnder;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float reveal = 1.0 - smoothstep(max(0.001, uProgress - 0.14), max(0.002, uProgress + 0.02), r);',
  '  float edge = 1.0 - smoothstep(0.84, 1.0, r);',
  '  float a = edge * reveal * uDarkUnder * uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(0.08, 0.05, 0.02, a);',
  '}'
].join('\n');

var DRUM_FRAG = [
  'uniform float uTime;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform float uHeat;',
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'varying vec2 vUv;',
  TRONG_DONG_GLSL,
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.01) discard;',
  '  float pat = trongDong(p, uTime);',
  '  float reveal = 1.0 - smoothstep(max(0.001, uProgress - 0.12), max(0.002, uProgress + 0.02), r);',
  '  float frontWave = (1.0 - smoothstep(0.0, 0.09, abs(r - uProgress))) * smoothstep(0.02, 0.15, uProgress) * (1.0 - smoothstep(0.92, 1.0, uProgress));',
  '  float glow = pat * reveal + frontWave * 0.7;',
  '  float a = clamp(glow, 0.0, 1.0) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(pat * 0.45 + uHeat * 0.75 + frontWave * 0.6, 0.0, 1.0));',
  '  col = mix(col, vec3(1.0, 0.99, 0.94), uHeat * 0.55);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function ensureShared() {
  if (_planeGeo) return;
  _planeGeo = new THREE.PlaneGeometry(2, 2);
  _planeGeo.rotateX(-Math.PI * 0.5);

  _darkMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: DARK_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uProgress: { value: 1.0 },
      uOpacity: { value: 1.0 },
      uDarkUnder: { value: 0.45 }
    }
  });

  var drumUniforms = {
    uTime: { value: 0.0 },
    uProgress: { value: 1.0 },
    uOpacity: { value: 1.0 },
    uHeat: { value: 0.0 },
    uColor: { value: new THREE.Color(0xffc857) },
    uCoreColor: { value: new THREE.Color(0xfff5d6) }
  };

  _addMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: DRUM_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: drumUniforms
  });

  _normMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: DRUM_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: drumUniforms
  });
}

export function createDauDat(scene, opts) {
  ensureShared();
  var o = opts || {};
  var origin = o.origin || new THREE.Vector3();
  var radius = o.radius !== undefined ? o.radius : 2.0;
  var additive = o.additive !== undefined ? o.additive : true;
  var darkUnder = o.darkUnder !== undefined ? o.darkUnder : 0.45;
  var rotSpeed = o.rotSpeed !== undefined ? o.rotSpeed : 0.35;
  var yOffset = o.yOffset !== undefined ? o.yOffset : 0.03;
  var opacity = o.opacity !== undefined ? o.opacity : 1.0;

  var group = new THREE.Group();
  group.position.set(origin.x, origin.y + yOffset, origin.z);
  group.scale.set(radius, 1, radius);

  var darkMat = null;
  var darkMesh = null;
  if (darkUnder > 0.001) {
    darkMat = _darkMatBase.clone();
    darkMat.uniforms.uDarkUnder.value = darkUnder;
    darkMat.uniforms.uOpacity.value = opacity;
    darkMesh = new THREE.Mesh(_planeGeo, darkMat);
    darkMesh.position.y = -0.004;
    darkMesh.renderOrder = 18;
    darkMesh.frustumCulled = false;
    group.add(darkMesh);
  }

  var drumMat = (additive ? _addMatBase : _normMatBase).clone();
  if (o.color !== undefined) drumMat.uniforms.uColor.value.set(o.color);
  if (o.coreColor !== undefined) drumMat.uniforms.uCoreColor.value.set(o.coreColor);
  drumMat.uniforms.uOpacity.value = opacity;

  var drumMesh = new THREE.Mesh(_planeGeo, drumMat);
  drumMesh.renderOrder = 19;
  drumMesh.frustumCulled = false;
  group.add(drumMesh);

  scene.add(group);

  var angle = 0;

  return {
    setProgress: function (p) {
      var cp = Math.max(0, Math.min(1, p));
      drumMat.uniforms.uProgress.value = cp;
      if (darkMat) darkMat.uniforms.uProgress.value = cp;
    },
    setOpacity: function (op) {
      var co = Math.max(0, Math.min(1, op));
      drumMat.uniforms.uOpacity.value = co;
      if (darkMat) darkMat.uniforms.uOpacity.value = co;
    },
    setHeat: function (h) {
      drumMat.uniforms.uHeat.value = Math.max(0, Math.min(1, h));
    },
    setOrigin: function (pos) {
      group.position.set(pos.x, pos.y + yOffset, pos.z);
    },
    setRadius: function (r) {
      group.scale.set(r, 1, r);
    },
    update: function (dt) {
      angle += dt * rotSpeed;
      if (angle > 628.3185) angle -= 628.3185;
      drumMat.uniforms.uTime.value = angle;
    },
    dispose: function () {
      scene.remove(group);
      drumMat.dispose();
      if (darkMat) darkMat.dispose();
    }
  };
}
