// src/vfx/effects/quai_chet.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createToeHat } from './_khoi/toe_hat.js';
import {
  QUAI_CHET_SHELL_VERT,
  QUAI_CHET_SHELL_FRAG,
  QUAI_CHET_RING_VERT,
  QUAI_CHET_RING_FRAG,
} from '../shaders/quai_chet_shader.js';
import {
  HAO_QUANG_PARTICLE_VERT,
  HAO_QUANG_PARTICLE_FRAG,
} from '../shaders/hao_quang_shader.js';

// Phan bo hat chat che khong vuot budget: 20 / 50 / 120
const BUDGET_SPLIT = {
  low: { sparks: 6, motes: 14 },     // Tong: 20
  mid: { sparks: 16, motes: 34 },    // Tong: 50
  high: { sparks: 38, motes: 82 },   // Tong: 120
};

let _sharedShellGeo = null;
let _sharedRingGeo = null;
let _sharedMoteGeo = null;
let _baseShellMat = null;
let _baseRingMat = null;
let _baseMoteMat = null;

function ensureSharedResources() {
  if (!_sharedShellGeo) {
    _sharedShellGeo = new THREE.CylinderGeometry(0.86, 1.0, 1.0, 24, 1, true);
  }
  if (!_sharedRingGeo) {
    _sharedRingGeo = new THREE.PlaneGeometry(2, 2);
    _sharedRingGeo.rotateX(-Math.PI / 2);
  }
  if (!_sharedMoteGeo) {
    _sharedMoteGeo = new THREE.PlaneGeometry(1, 1);
  }
  if (!_baseShellMat) {
    _baseShellMat = new THREE.ShaderMaterial({
      vertexShader: QUAI_CHET_SHELL_VERT,
      fragmentShader: QUAI_CHET_SHELL_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uDissolve: { value: 0 },
        uFlash: { value: 1 },
        uColor: { value: new THREE.Color(0xf4c95d) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
  if (!_baseRingMat) {
    _baseRingMat = new THREE.ShaderMaterial({
      vertexShader: QUAI_CHET_RING_VERT,
      fragmentShader: QUAI_CHET_RING_FRAG,
      uniforms: {
        uOpacity: { value: 0 },
        uDirAngle: { value: 0 },
        uColor: { value: new THREE.Color(0xf4c95d) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      blending: THREE.AdditiveBlending,
    });
  }
  if (!_baseMoteMat) {
    _baseMoteMat = new THREE.ShaderMaterial({
      vertexShader: HAO_QUANG_PARTICLE_VERT,
      fragmentShader: HAO_QUANG_PARTICLE_FRAG,
      uniforms: {
        uOpacity: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
}

function getPaletteColor(c, fallbackHex) {
  if (!c) return new THREE.Color(fallbackHex);
  return c.isColor ? c : new THREE.Color(c);
}

const _dummy = new THREE.Object3D();
const _moteColor = new THREE.Color();

export default {
  id: 'quai_chet',
  budget: { low: 20, mid: 50, high: 120 },

  create(ctx) {
    ensureSharedResources();

    const { scene, quality = 'mid', palette } = ctx;
    const origin = ctx.origin
      ? ctx.origin.clone()
      : new THREE.Vector3(0, 0, 0);

    // Huong vang nam ngang chuan hoa tu nguoi choi toi quai
    const dir = new THREE.Vector3(
      ctx.direction?.x ?? 0.7071,
      0,
      ctx.direction?.z ?? 0.7071
    );
    if (dir.lengthSq() > 1e-6) {
      dir.normalize();
    } else {
      dir.set(0.7071, 0, 0.7071);
    }

    const radius = Math.max(0.2, ctx.radius ?? 0.58);
    const range = Math.max(0.4, ctx.range ?? 1.4);

    const chargeSec = Math.max(0.01, (ctx.timing?.charge ?? 50) / 1000);
    const burstSec = Math.max(0.01, (ctx.timing?.burst ?? 200) / 1000);
    const fadeSec = Math.max(0.01, (ctx.timing?.fade ?? 600) / 1000);
    const totalSec = chargeSec + burstSec + fadeSec;

    const primaryCol = getPaletteColor(palette?.primary, 0xf2c65a);
    const secondaryCol = getPaletteColor(palette?.secondary, 0xffffff);
    const glowCol = getPaletteColor(palette?.glow, 0xffe082);

    const split = BUDGET_SPLIT[quality] ?? BUDGET_SPLIT.mid;

    let phase = 'charge';
    let elapsed = 0;
    let burstSpawned = false;
    let done = false;
    let disposed = false;

    // Lop 1: Khoi sang om than quai (chop sang tu luc -> tan ra tu duoi len)
    const shellMat = _baseShellMat.clone();
    shellMat.uniforms.uColor.value.copy(glowCol);
    shellMat.uniforms.uCoreColor.value.copy(secondaryCol);

    const shellMesh = new THREE.Mesh(_sharedShellGeo, shellMat);
    shellMesh.position.set(origin.x, origin.y + range * 0.5, origin.z);
    shellMesh.scale.set(radius * 1.14, range * 1.02, radius * 1.14);
    shellMesh.renderOrder = 26;
    shellMesh.frustumCulled = false;
    scene.add(shellMesh);

    // Lop 2: Vong xung chan tan xac mat dat (an toan tren vong canh bao y=0.035)
    const ringMat = _baseRingMat.clone();
    ringMat.uniforms.uColor.value.copy(primaryCol);
    ringMat.uniforms.uCoreColor.value.copy(secondaryCol);
    // PlaneGeometry xoay -PI/2 quanh truc X nen truc +Y cua UV tro ve -Z the gioi
    ringMat.uniforms.uDirAngle.value = Math.atan2(-dir.z, dir.x);

    const ringMesh = new THREE.Mesh(_sharedRingGeo, ringMat);
    ringMesh.position.set(origin.x, origin.y + 0.055, origin.z);
    ringMesh.scale.set(radius * 0.9, 1, radius * 0.9);
    ringMesh.renderOrder = 23;
    ringMesh.frustumCulled = false;
    scene.add(ringMesh);

    // Lop 3: Tia toe xung luc vang theo huong danh (dung lai khoi toe_hat)
    let toeHat = null;

    // Lop 4: Hat linh quang tan ra tu the tich than quai, bay len va troi nhe theo ctx.direction
    const moteCount = split.motes;
    const moteMesh = new THREE.InstancedMesh(_sharedMoteGeo, _baseMoteMat, moteCount);
    moteMesh.renderOrder = 27;
    moteMesh.frustumCulled = false;
    moteMesh.visible = false;

    const motes = new Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * Math.sqrt(Math.random()) * 1.05;
      const h = range * (0.08 + Math.random() * 0.88);
      const outBias = 0.25 + Math.random() * 0.65;
      const dirPush = 0.65 + Math.random() * 1.25;

      motes[i] = {
        x: origin.x + Math.cos(a) * r,
        y: origin.y + h,
        z: origin.z + Math.sin(a) * r,
        vx: Math.cos(a) * outBias + dir.x * dirPush,
        vy: 1.35 + Math.random() * 1.85,
        vz: Math.sin(a) * outBias + dir.z * dirPush,
        swirlAngle: a,
        swirlSpeed: (i % 2 === 0 ? 1 : -1) * (1.8 + Math.random() * 2.2),
        delay: (h / range) * (burstSec * 0.65),
        life: burstSec * 0.55 + fadeSec * (0.65 + Math.random() * 0.35),
        size: (0.07 + Math.random() * 0.075) * Math.max(0.85, radius * 1.35),
        hotMix: Math.random(),
      };
      moteMesh.setColorAt(i, primaryCol);
    }
    if (moteMesh.instanceColor) {
      moteMesh.instanceColor.needsUpdate = true;
    }
    scene.add(moteMesh);

    function triggerBurst() {
      if (burstSpawned || disposed) return;
      burstSpawned = true;

      moteMesh.visible = true;

      if (split.sparks > 0) {
        const sparkOrigin = new THREE.Vector3(
          origin.x,
          origin.y + range * 0.45,
          origin.z
        );
        const sparkDir = new THREE.Vector3(dir.x, 0.32, dir.z).normalize();

        toeHat = createToeHat(scene, {
          origin: sparkOrigin,
          direction: sparkDir,
          count: split.sparks,
          spreadAngle: 68,
          verticalSpread: 48,
          speedMin: 2.2,
          speedMax: 4.8,
          gravity: -1.4, // Hoi nang nhe len khong trung
          drag: 3.1,
          sizeMin: 0.055,
          sizeMax: 0.11,
          stretch: 2.3,
          lifeMin: Math.min(0.35, (burstSec + fadeSec) * 0.55),
          lifeMax: Math.min(0.75, (burstSec + fadeSec) * 0.92),
          coreColor: secondaryCol,
          color: glowCol,
          spawnRadius: radius * 0.55,
        });
      }
    }

    function onPhase(nextPhase) {
      if (disposed) return;
      phase = nextPhase;
      if (nextPhase === 'burst') {
        triggerBurst();
      }
    }

    function updateMotes(dt, timeSinceBurst) {
      if (!burstSpawned) return;

      for (let i = 0; i < moteCount; i++) {
        const m = motes[i];
        const localT = timeSinceBurst - m.delay;

        if (localT <= 0 || localT >= m.life) {
          _dummy.position.set(0, -100, 0);
          _dummy.scale.set(0.0001, 0.0001, 0.0001);
          _dummy.updateMatrix();
          moteMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        const dragFactor = Math.max(0, 1 - 1.6 * dt);
        m.vx *= dragFactor;
        m.vz *= dragFactor;
        m.vy += 0.45 * dt; // Bay bong nhe len tren
        m.swirlAngle += m.swirlSpeed * dt;

        m.x += (m.vx + Math.cos(m.swirlAngle) * 0.22) * dt;
        m.y += m.vy * dt;
        m.z += (m.vz + Math.sin(m.swirlAngle) * 0.22) * dt;

        const lifeT = localT / m.life;
        const fadeIn = THREE.MathUtils.smoothstep(lifeT, 0.0, 0.14);
        const fadeOut = 1.0 - THREE.MathUtils.smoothstep(lifeT, 0.35, 1.0);
        const env = fadeIn * fadeOut;

        const sc = m.size * (0.55 + 0.55 * (1.0 - lifeT));
        _dummy.position.set(m.x, m.y, m.z);
        faceFixedCamera(_dummy, 0);
        _dummy.scale.set(sc * 0.85, sc * 1.45, 1);
        _dummy.updateMatrix();
        moteMesh.setMatrixAt(i, _dummy.matrix);

        _moteColor
          .copy(primaryCol)
          .lerp(secondaryCol, m.hotMix * (1.0 - lifeT * 0.6))
          .multiplyScalar(env * 1.25);
        moteMesh.setColorAt(i, _moteColor);
      }

      moteMesh.instanceMatrix.needsUpdate = true;
      if (moteMesh.instanceColor) {
        moteMesh.instanceColor.needsUpdate = true;
      }
    }

    function update(dt, mgrPhase) {
      if (disposed || done) return;

      const safeDt = Math.min(0.1, Math.max(0, dt));
      elapsed += safeDt;

      if (mgrPhase && mgrPhase !== phase) {
        onPhase(mgrPhase);
      }
      if (elapsed >= chargeSec && !burstSpawned) {
        triggerBurst();
      }

      shellMat.uniforms.uTime.value = elapsed;

      if (elapsed < chargeSec) {
        // Nhip 1: Tu luc (50 ms) - than quai chop sang bung len
        const p = elapsed / chargeSec;
        const flare = THREE.MathUtils.smoothstep(p, 0.0, 1.0);
        shellMat.uniforms.uOpacity.value = flare * 0.95;
        shellMat.uniforms.uDissolve.value = 0.0;
        shellMat.uniforms.uFlash.value = 1.0;

        ringMat.uniforms.uOpacity.value = flare * 0.65;
        const rScale = radius * (0.85 + 0.25 * flare);
        ringMesh.scale.set(rScale, 1, rScale);
      } else if (elapsed < chargeSec + burstSec) {
        // Nhip 2: Bung no (200 ms) - khoi sang no nhe va tan ra thanh hat bay len
        const p = (elapsed - chargeSec) / burstSec;
        shellMat.uniforms.uOpacity.value = (1.0 - p * 0.35) * 0.92;
        shellMat.uniforms.uDissolve.value = p;
        shellMat.uniforms.uFlash.value = 1.0 - p * 0.65;

        const expand = 1.14 + p * 0.26;
        shellMesh.scale.set(radius * expand, range * (1.02 + p * 0.08), radius * expand);

        ringMat.uniforms.uOpacity.value = 0.85 * (1.0 - p * 0.35);
        const rScale = radius * (1.1 + p * 0.95);
        ringMesh.scale.set(rScale, 1, rScale);
      } else {
        // Nhip 3: Tan bien (600 ms) - vo tat han, hat linh quang bay len va mo dan
        const p = Math.min(1, (elapsed - chargeSec - burstSec) / fadeSec);
        shellMesh.visible = false;

        ringMat.uniforms.uOpacity.value = 0.55 * (1.0 - p);
        const rScale = radius * (2.05 + p * 0.35);
        ringMesh.scale.set(rScale, 1, rScale);
        ringMesh.visible = p < 0.95;
      }

      if (burstSpawned) {
        const timeSinceBurst = Math.max(0, elapsed - chargeSec);
        updateMotes(safeDt, timeSinceBurst);
      }

      if (toeHat) {
        toeHat.update(safeDt);
      }

      if (elapsed >= totalSec) {
        done = true;
      }
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      done = true;

      if (toeHat) {
        toeHat.dispose();
        toeHat = null;
      }

      scene.remove(shellMesh);
      scene.remove(ringMesh);
      scene.remove(moteMesh);

      shellMat.dispose();
      ringMat.dispose();
      moteMesh.dispose();
    }

    return {
      update,
      onPhase,
      isDone,
      dispose,
    };
  },
};
