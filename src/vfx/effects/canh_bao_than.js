// src/vfx/effects/canh_bao_than.js
// Canh bao tren than quai can chien thuong (Ho xam vo, Ho xam cao):
// - Khong ve o chu nhat hay vong duoi san, khong treo dom flare lo lung lech mat.
// - Gan truc tiep 2 nhan cau 3D nho gon vao dung hoc mat tren xuong Head cua ho_xam.glb (depthTest: true, quay dau che khuat tu nhien).
// - Lay vi tri 4 xuong ban chan that de hat soi dat 3D va bui dat boi nguoc ve sau khi ho thu nguoi nen lo xo.
import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';

const EYE_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vLocal;',
  'void main() {',
  '  vUv = uv;',
  '  vLocal = position;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const EYE_FRAG = [
  'precision highp float;',
  'varying vec2 vUv;',
  'varying vec3 vLocal;',
  'uniform float uIntensity;',
  'uniform float uOpacity;',
  'void main() {',
  '  // Hinh con nguoi ho: sang ruc ho phach - chu sa, khe dong tu doc o giua sang vang trang',
  '  float rx = abs(vLocal.x);',
  '  float ry = abs(vLocal.y);',
  '  float rim = clamp(1.0 - (rx * rx * 0.75 + ry * ry * 1.15), 0.0, 1.0);',
  '  float slit = exp(-rx * 7.5) * (1.0 - smoothstep(0.15, 0.92, ry));',
  '  vec3 outerCol = vec3(0.92, 0.18, 0.03);',
  '  vec3 irisCol = vec3(1.0, 0.52, 0.08);',
  '  vec3 pupilCol = vec3(1.0, 0.95, 0.68);',
  '  vec3 col = mix(outerCol, irisCol, pow(rim, 0.65));',
  '  col = mix(col, pupilCol, clamp(slit * (0.65 + 0.35 * uIntensity), 0.0, 1.0));',
  '  float alpha = clamp((0.55 + 0.45 * rim) * uOpacity, 0.0, 1.0);',
  '  if (alpha < 0.02) discard;',
  '  gl_FragColor = vec4(col * (0.85 + 0.35 * uIntensity), alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const DUST_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vColor = instanceColor;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const DUST_FRAG = [
  'precision highp float;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.12, 1.0, r), 1.65);',
  '  float alpha = soft * vAlpha;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(vColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const BILLBOARD_QUAT = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ')
);

let sharedEyeGeo = null;
let sharedPebbleGeo = null;
let sharedPebbleMat = null;
let sharedQuadGeo = null;
let sharedDustMat = null;

function getEyeGeo() {
  if (!sharedEyeGeo) {
    sharedEyeGeo = new THREE.SphereGeometry(1, 10, 8);
  }
  return sharedEyeGeo;
}

function getPebbleGeo() {
  if (!sharedPebbleGeo) {
    sharedPebbleGeo = new THREE.DodecahedronGeometry(0.032, 0);
  }
  return sharedPebbleGeo;
}

function getPebbleMat() {
  if (!sharedPebbleMat) {
    sharedPebbleMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: false,
      depthWrite: true
    });
  }
  return sharedPebbleMat;
}

function getQuadGeo() {
  if (!sharedQuadGeo) {
    sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedQuadGeo;
}

function getDustMat() {
  if (!sharedDustMat) {
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }
  return sharedDustMat;
}

const PAW_BONE_NAMES = ['IKBackLegL', 'IKBackLegR', 'IKFrontLegL', 'IKFrontLegR'];
const _pos = new THREE.Vector3();
const _scl = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _col = new THREE.Color();
const _pawWorld = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export default {
  id: 'canh_bao_than',
  budget: { low: 8, mid: 18, high: 28 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const timing = ctx.timing || { charge: 800, burst: 100, fade: 150 };
    const chargeMs = Math.max(40, timing.charge || 800);
    const burstMs = Math.max(20, timing.burst || 100);
    const fadeMs = Math.max(30, timing.fade || 150);

    const h = Math.max(0.8, ctx.range || 1.485);
    const rad = Math.max(0.4, ctx.radius || 0.7);

    const host = ctx.host || null;
    const headBone = host ? host.getObjectByName('Head') : null;
    const pawBones = [];
    if (host) {
      for (let i = 0; i < PAW_BONE_NAMES.length; i++) {
        const b = host.getObjectByName(PAW_BONE_NAMES[i]);
        if (b) pawBones.push(b);
      }
    }

    // 1. Hai nhan cau 3D khop chinh xac hoc mat tren xuong Head cua ho_xam.glb (depthTest: true!)
    const eyeMat = new THREE.ShaderMaterial({
      vertexShader: EYE_VERT,
      fragmentShader: EYE_FRAG,
      uniforms: {
        uIntensity: { value: 0.0 },
        uOpacity: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });

    const leftEye = new THREE.Mesh(getEyeGeo(), eyeMat);
    const rightEye = new THREE.Mesh(getEyeGeo(), eyeMat);
    leftEye.renderOrder = 26;
    rightEye.renderOrder = 26;

    let fallbackGroup = null;
    if (headBone) {
      // Toa do do chinh xac tren luoi ho_xam.glb trong khong gian cuc bo cua xuong Head ([0, 0.900, 0.745])
      leftEye.position.set(0.088, 0.015, 0.197);
      leftEye.rotation.set(0.08, 0.24, -0.14);
      rightEye.position.set(-0.092, 0.012, 0.197);
      rightEye.rotation.set(0.08, -0.24, 0.14);
      headBone.add(leftEye, rightEye);
    } else {
      fallbackGroup = new THREE.Group();
      const sc = h / 1.1;
      leftEye.position.set(0.088 * sc, 0.915 * sc, 0.942 * sc);
      leftEye.rotation.set(0.08, 0.24, -0.14);
      rightEye.position.set(-0.092 * sc, 0.912 * sc, 0.942 * sc);
      rightEye.rotation.set(0.08, -0.24, 0.14);
      fallbackGroup.add(leftEye, rightEye);
      scene.add(fallbackGroup);
    }

    // 2. Soi dat 3D va bui dat boi nguoc duoi 4 ban chan khi ho nen nguoi lay da
    const totalBudget = quality === 'low' ? 8 : (quality === 'mid' ? 18 : 28);
    const pebbleCount = Math.max(3, Math.floor(totalBudget * 0.45));
    const dustCount = Math.max(4, totalBudget - pebbleCount);

    const pebbleMesh = new THREE.InstancedMesh(getPebbleGeo(), getPebbleMat(), pebbleCount);
    pebbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pebbleMesh.frustumCulled = false;
    pebbleMesh.renderOrder = 22;

    const cSoilDark = new THREE.Color(0x523e2a);
    const cSoilLight = new THREE.Color(0x7c6246);
    const pebbles = new Array(pebbleCount);
    _mat4.makeScale(0, 0, 0);
    for (let i = 0; i < pebbleCount; i++) {
      pebbles[i] = {
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0,
        scale: 0.8,
        age: 0,
        life: 0.35
      };
      pebbleMesh.setMatrixAt(i, _mat4);
      _col.copy(i % 2 === 0 ? cSoilDark : cSoilLight).multiplyScalar(0.8 + Math.random() * 0.35);
      pebbleMesh.setColorAt(i, _col);
    }
    pebbleMesh.instanceMatrix.needsUpdate = true;
    if (pebbleMesh.instanceColor) pebbleMesh.instanceColor.needsUpdate = true;
    scene.add(pebbleMesh);

    const dGeo = new THREE.InstancedBufferGeometry();
    const baseG = getQuadGeo();
    dGeo.setIndex(baseG.getIndex());
    dGeo.setAttribute('position', baseG.getAttribute('position'));
    dGeo.setAttribute('uv', baseG.getAttribute('uv'));

    const alphaArr = new Float32Array(dustCount);
    const alphaAttr = new THREE.InstancedBufferAttribute(alphaArr, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    dGeo.setAttribute('aAlpha', alphaAttr);

    const dustMesh = new THREE.InstancedMesh(dGeo, getDustMat(), dustCount);
    dustMesh.renderOrder = 23;
    dustMesh.frustumCulled = false;

    const cDust = new THREE.Color(0x8e7658);
    const dusts = new Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dusts[i] = {
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        size: 0.22,
        age: 0,
        life: 0.32
      };
      dustMesh.setMatrixAt(i, _mat4);
      _col.copy(cDust).multiplyScalar(0.82 + Math.random() * 0.3);
      dustMesh.setColorAt(i, _col);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
    if (dustMesh.instanceColor) dustMesh.instanceColor.needsUpdate = true;
    scene.add(dustMesh);

    let pebbleCursor = 0;
    let dustCursor = 0;
    let pebbleAcc = 0;
    let dustAcc = 0;
    let phase = 'charge';
    let phaseMs = 0;
    let timeSec = 0;
    let done = false;
    let disposed = false;

    function getDirYaw() {
      if (host) return host.rotation.y;
      const d = ctx.direction;
      if (!d) return 0;
      const dx = d.x || 0;
      const dz = d.z || 0;
      if (dx * dx + dz * dz < 1e-8) return 0;
      return Math.atan2(dx, dz);
    }

    function samplePawOrigin(yaw, out) {
      if (pawBones.length > 0) {
        const b = pawBones[Math.floor(Math.random() * pawBones.length)];
        b.getWorldPosition(out);
        out.y = Math.max(0.03, Math.min(0.12, out.y));
        return;
      }
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const side = (Math.random() < 0.5 ? -1 : 1) * rad * 0.28;
      const fb = (Math.random() < 0.65 ? -1 : 0.7) * rad * 0.55;
      out.set(ox + side * cosY + fb * sinY, 0.04, oz - side * sinY + fb * cosY);
    }

    function spawnPebble(yaw, intensity) {
      const p = pebbles[pebbleCursor];
      pebbleCursor = (pebbleCursor + 1) % pebbleCount;
      samplePawOrigin(yaw, _pawWorld);
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const kickBack = -(1.5 + Math.random() * 2.1) * (0.65 + 0.55 * intensity);
      const spread = (Math.random() - 0.5) * 1.1;

      p.active = true;
      p.age = 0;
      p.x = _pawWorld.x;
      p.y = _pawWorld.y;
      p.z = _pawWorld.z;
      p.vx = spread * cosY + kickBack * sinY;
      p.vz = -spread * sinY + kickBack * cosY;
      p.vy = 1.3 + Math.random() * 1.5;
      p.rx = Math.random() * 6.28;
      p.ry = Math.random() * 6.28;
      p.rz = Math.random() * 6.28;
      p.vrx = (Math.random() - 0.5) * 12;
      p.vry = (Math.random() - 0.5) * 12;
      p.scale = (0.7 + Math.random() * 0.65) * (h / 1.485);
      p.life = 0.28 + Math.random() * 0.16;
    }

    function spawnDust(yaw, intensity) {
      const d = dusts[dustCursor];
      dustCursor = (dustCursor + 1) % dustCount;
      samplePawOrigin(yaw, _pawWorld);
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const kickBack = -(1.1 + Math.random() * 1.5) * (0.65 + 0.5 * intensity);
      const spread = (Math.random() - 0.5) * 0.85;

      d.active = true;
      d.age = 0;
      d.x = _pawWorld.x;
      d.y = 0.06 + Math.random() * 0.05;
      d.z = _pawWorld.z;
      d.vx = spread * cosY + kickBack * sinY;
      d.vz = -spread * sinY + kickBack * cosY;
      d.vy = 0.35 + Math.random() * 0.55;
      d.size = (0.22 + Math.random() * 0.16) * (h / 1.485);
      d.life = 0.26 + Math.random() * 0.14;
    }

    function updateEyes(progress, masterAlpha) {
      const pulse = 0.88 + 0.12 * Math.sin(timeSec * 32.0);
      const baseSc = headBone ? 1.0 : (h / 1.1);
      const grow = (0.92 + 0.16 * progress) * pulse * baseSc;
      leftEye.scale.set(0.023 * grow, 0.0125 * grow, 0.013 * grow);
      rightEye.scale.set(0.023 * grow, 0.0125 * grow, 0.013 * grow);

      if (fallbackGroup) {
        const ox = ctx.origin ? ctx.origin.x : 0;
        const oy = ctx.origin ? ctx.origin.y : 0;
        const oz = ctx.origin ? ctx.origin.z : 0;
        fallbackGroup.position.set(ox, oy, oz);
        fallbackGroup.rotation.y = getDirYaw();
      }

      const ramp = THREE.MathUtils.smoothstep(progress, 0.0, 0.18);
      eyeMat.uniforms.uIntensity.value = progress;
      eyeMat.uniforms.uOpacity.value = Math.min(1.0, ramp * masterAlpha);
    }

    function updateParticles(dt, masterAlpha) {
      let pDirty = false;
      for (let i = 0; i < pebbleCount; i++) {
        const p = pebbles[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          _mat4.makeScale(0, 0, 0);
          pebbleMesh.setMatrixAt(i, _mat4);
          pDirty = true;
          continue;
        }
        p.vy -= 11.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.022) {
          p.y = 0.022;
          p.vy = Math.abs(p.vy) * 0.28;
          p.vx *= 0.55;
          p.vz *= 0.55;
        }
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        const shrink = 1.0 - THREE.MathUtils.smoothstep(p.age / p.life, 0.7, 1.0);
        const s = p.scale * shrink * masterAlpha;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.rx, p.ry, p.rz);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        pebbleMesh.setMatrixAt(i, _dummy.matrix);
        pDirty = true;
      }
      if (pDirty) pebbleMesh.instanceMatrix.needsUpdate = true;

      let dDirty = false;
      const damp = Math.exp(-3.6 * dt);
      for (let i = 0; i < dustCount; i++) {
        const d = dusts[i];
        if (!d.active) {
          if (alphaArr[i] !== 0) {
            alphaArr[i] = 0;
            alphaAttr.needsUpdate = true;
          }
          continue;
        }
        d.age += dt;
        if (d.age >= d.life) {
          d.active = false;
          alphaArr[i] = 0;
          alphaAttr.needsUpdate = true;
          _mat4.makeScale(0, 0, 0);
          dustMesh.setMatrixAt(i, _mat4);
          dDirty = true;
          continue;
        }
        d.vx *= damp;
        d.vz *= damp;
        d.vy -= 1.0 * dt;
        d.x += d.vx * dt;
        d.y = Math.max(0.03, d.y + d.vy * dt);
        d.z += d.vz * dt;

        const t = d.age / d.life;
        alphaArr[i] = Math.sin(Math.min(1, t * 3.5) * Math.PI * 0.5) * (1 - t) * 0.34 * masterAlpha;
        alphaAttr.needsUpdate = true;

        const s = d.size * (0.65 + 0.85 * t);
        _pos.set(d.x, d.y, d.z);
        _scl.set(s, s, s);
        _mat4.compose(_pos, BILLBOARD_QUAT, _scl);
        dustMesh.setMatrixAt(i, _mat4);
        dDirty = true;
      }
      if (dDirty) dustMesh.instanceMatrix.needsUpdate = true;
    }

    function enterPhase(next) {
      phase = next;
      phaseMs = 0;
      if (next === 'burst') {
        const yaw = getDirYaw();
        const burstP = Math.min(pebbleCount, quality === 'low' ? 3 : 6);
        const burstD = Math.min(dustCount, quality === 'low' ? 3 : 6);
        for (let i = 0; i < burstP; i++) spawnPebble(yaw, 1.25);
        for (let i = 0; i < burstD; i++) spawnDust(yaw, 1.25);
      }
    }

    updateEyes(0, 0);

    return {
      onPhase(next) {
        if (!disposed) enterPhase(next);
        return undefined;
      },

      update(dt, nextPhase) {
        if (disposed || done) return;
        const safeDt = Math.max(0, dt || 0);
        if (nextPhase && nextPhase !== phase) enterPhase(nextPhase);

        phaseMs += safeDt * 1000;
        timeSec += safeDt;

        let progress = 1;
        let masterAlpha = 1;
        if (phase === 'charge') {
          progress = THREE.MathUtils.clamp(phaseMs / chargeMs, 0, 1);
          masterAlpha = 1;
          const yaw = getDirYaw();
          pebbleAcc += safeDt * pebbleCount * (1.2 + 1.8 * progress);
          while (pebbleAcc >= 1) {
            pebbleAcc -= 1;
            spawnPebble(yaw, progress);
          }
          dustAcc += safeDt * dustCount * (1.2 + 1.6 * progress);
          while (dustAcc >= 1) {
            dustAcc -= 1;
            spawnDust(yaw, progress);
          }
        } else if (phase === 'burst') {
          const bt = THREE.MathUtils.clamp(phaseMs / burstMs, 0, 1);
          progress = 1;
          masterAlpha = 1 - bt * 0.45;
        } else {
          const ft = THREE.MathUtils.clamp(phaseMs / fadeMs, 0, 1);
          progress = 1;
          masterAlpha = 0.55 * (1 - ft);
          if (ft >= 1) done = true;
        }

        updateEyes(progress, masterAlpha);
        updateParticles(safeDt, Math.min(1, masterAlpha * 1.35));
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        if (leftEye.parent) leftEye.parent.remove(leftEye);
        if (rightEye.parent) rightEye.parent.remove(rightEye);
        if (fallbackGroup) scene.remove(fallbackGroup);
        scene.remove(pebbleMesh);
        scene.remove(dustMesh);
        eyeMat.dispose();
        pebbleMesh.dispose();
        dustMesh.dispose();
        dGeo.dispose();
      }
    };
  }
};
