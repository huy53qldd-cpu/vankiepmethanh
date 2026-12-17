// src/vfx/effects/hieu_ung_kim.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createHaoQuang } from './_khoi/hao_quang.js';
import {
  PHA_GIAP_CRACK_VERT,
  PHA_GIAP_CRACK_FRAG,
  PHA_GIAP_SHIELD_VERT,
  PHA_GIAP_SHIELD_FRAG,
} from '../shaders/pha_giap_shader.js';
import {
  HAO_QUANG_PARTICLE_VERT,
  HAO_QUANG_PARTICLE_FRAG,
} from '../shaders/hao_quang_shader.js';

// Phan bo hat chat che khong vuot budget: 15 / 40 / 80
const BUDGET_SPLIT = {
  low: { aura: 8, shards: 7 },     // Tong: 15
  mid: { aura: 22, shards: 18 },   // Tong: 40
  high: { aura: 44, shards: 36 },  // Tong: 80
};

let _sharedCrackGeo = null;
let _sharedShieldGeo = null;
let _sharedShardGeo = null;
let _baseCrackMat = null;
let _baseShieldMat = null;
let _baseShardMat = null;

function ensureSharedResources() {
  if (!_sharedCrackGeo) {
    _sharedCrackGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
  }
  if (!_sharedShieldGeo) {
    _sharedShieldGeo = new THREE.PlaneGeometry(1, 1);
  }
  if (!_sharedShardGeo) {
    _sharedShardGeo = new THREE.PlaneGeometry(1, 1);
  }
  if (!_baseCrackMat) {
    _baseCrackMat = new THREE.ShaderMaterial({
      vertexShader: PHA_GIAP_CRACK_VERT,
      fragmentShader: PHA_GIAP_CRACK_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uFlash: { value: 0 },
        uDissolve: { value: 0 },
        uColor: { value: new THREE.Color(0xf4c95d) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
  if (!_baseShieldMat) {
    _baseShieldMat = new THREE.ShaderMaterial({
      vertexShader: PHA_GIAP_SHIELD_VERT,
      fragmentShader: PHA_GIAP_SHIELD_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uSplit: { value: 0 },
        uFlash: { value: 0 },
        uColor: { value: new THREE.Color(0xf4c95d) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
        uDarkColor: { value: new THREE.Color(0x3a2808) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
  }
  if (!_baseShardMat) {
    _baseShardMat = new THREE.ShaderMaterial({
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
const _shardColor = new THREE.Color();

export default {
  id: 'hieu_ung_kim',
  loop: true,
  budget: { low: 15, mid: 40, high: 80 },

  create(ctx) {
    ensureSharedResources();

    const { scene, quality = 'mid', palette, origin } = ctx;
    const radius = Math.max(0.2, ctx.radius ?? 0.58);
    const range = Math.max(0.4, ctx.range ?? 1.4);

    const chargeSec = Math.max(0.01, (ctx.timing?.charge ?? 150) / 1000);
    const fadeSec = Math.max(0.01, (ctx.timing?.fade ?? 200) / 1000);

    const primaryCol = getPaletteColor(palette?.primary, 0xf2c65a);
    const secondaryCol = getPaletteColor(palette?.secondary, 0xfffdf5);
    const glowCol = getPaletteColor(palette?.glow, 0xffe082);
    const darkCol = getPaletteColor(palette?.dark, 0x3b2a0a);

    const split = BUDGET_SPLIT[quality] ?? BUDGET_SPLIT.mid;

    let phase = 'charge';
    let totalDt = 0;
    let phaseDt = 0;
    let lastTMs = 0;
    let flashPulse = 0;
    let released = false;
    let done = false;
    let disposed = false;

    // Lop 1: Hao quang kiem khi xoay quanh than (dung lai khoi hao_quang)
    const haoQuang = createHaoQuang(scene, {
      origin,
      radius,
      height: range,
      color: glowCol,
      coreColor: secondaryCol,
      style: 'xoay',
      intensity: 0.72,
      quality,
      maxParticles: split.aura,
    });

    // Lop 2: Luoi vet nut kim loai & dai trong dong om than (trong suot khoang giua de thay ro quai)
    const crackMat = _baseCrackMat.clone();
    crackMat.uniforms.uColor.value.copy(primaryCol);
    crackMat.uniforms.uCoreColor.value.copy(secondaryCol);

    const crackMesh = new THREE.Mesh(_sharedCrackGeo, crackMat);
    crackMesh.scale.set(radius * 1.13, range * 0.78, radius * 1.13);
    crackMesh.renderOrder = 27;
    crackMesh.frustumCulled = false;
    scene.add(crackMesh);

    // Lop 3: Bieu tuong khien vo nho tren dinh dau (origin.y + range + 0.3) quay ve camera
    const shieldMat = _baseShieldMat.clone();
    shieldMat.uniforms.uColor.value.copy(primaryCol);
    shieldMat.uniforms.uCoreColor.value.copy(secondaryCol);
    shieldMat.uniforms.uDarkColor.value.copy(darkCol);

    const shieldMesh = new THREE.Mesh(_sharedShieldGeo, shieldMat);
    const shieldSize = Math.max(0.44, Math.min(0.62, radius * 0.88));
    shieldMesh.scale.set(shieldSize, shieldSize, 1);
    shieldMesh.renderOrder = 30;
    shieldMesh.frustumCulled = false;
    scene.add(shieldMesh);

    // Lop 4: Manh giap kim loai bong ra roi xuong (InstancedMesh)
    const shardCount = split.shards;
    const shardMesh = new THREE.InstancedMesh(_sharedShardGeo, _baseShardMat, shardCount);
    shardMesh.renderOrder = 28;
    shardMesh.frustumCulled = false;

    const shards = new Array(shardCount);
    for (let i = 0; i < shardCount; i++) {
      shards[i] = {
        age: (i / shardCount) * 0.85,
        life: 0.65 + (i % 5) * 0.08,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        spin: (i % 2 === 0 ? 1 : -1) * (4.0 + (i % 4) * 1.5),
        roll0: i * 1.1,
        size: 0.065 + (i % 3) * 0.022,
        active: false,
      };
      shardMesh.setColorAt(i, primaryCol);
    }
    if (shardMesh.instanceColor) {
      shardMesh.instanceColor.needsUpdate = true;
    }
    scene.add(shardMesh);

    function respawnShard(s, idx) {
      if (!origin) return;
      const angle = (idx * 2.39996 + totalDt * 3.7) % (Math.PI * 2);
      const r = radius * (0.98 + ((idx * 17) % 10) * 0.018);
      const hRatio = 0.22 + ((idx * 31) % 10) * 0.062;

      s.x = origin.x + Math.cos(angle) * r;
      s.y = origin.y + range * hRatio;
      s.z = origin.z + Math.sin(angle) * r;

      const outSpeed = 0.45 + (idx % 4) * 0.16;
      s.vx = Math.cos(angle) * outSpeed;
      s.vy = 0.45 + (idx % 3) * 0.22;
      s.vz = Math.sin(angle) * outSpeed;
      s.age = 0;
      s.active = true;
    }

    function syncTransforms() {
      if (!origin) return;
      crackMesh.position.set(origin.x, origin.y + range * 0.46, origin.z);

      const bob = phase === 'burst' ? Math.sin(totalDt * 4.5) * 0.025 : 0;
      shieldMesh.position.set(origin.x, origin.y + range + 0.3 + bob, origin.z);
      faceFixedCamera(shieldMesh, 0);
    }

    function triggerRefreshFlash() {
      flashPulse = 1.0;
      haoQuang.pulse(1.0);
    }

    function onPhase(nextPhase) {
      if (disposed) return;

      if (nextPhase === 'fade') {
        if (phase !== 'fade') {
          phase = 'fade';
          phaseDt = 0;
          released = true;
        }
        return;
      }

      if (phase !== nextPhase) {
        phase = nextPhase;
        phaseDt = 0;
        if (nextPhase === 'burst') {
          flashPulse = 0.9;
          haoQuang.pulse(0.85);
        }
      }
    }

    function release() {
      onPhase('fade');
    }

    function refresh() {
      if (phase === 'burst') {
        triggerRefreshFlash();
      }
    }

    function updateShards(dt, allowSpawn, globalFade) {
      const groundFloor = (origin?.y ?? 0) + 0.08;

      for (let i = 0; i < shardCount; i++) {
        const s = shards[i];
        s.age += dt;

        if (s.age >= s.life) {
          if (allowSpawn) {
            respawnShard(s, i);
          } else {
            s.active = false;
          }
        }

        if (!s.active) {
          _dummy.position.set(0, -100, 0);
          _dummy.scale.set(0.0001, 0.0001, 0.0001);
          _dummy.updateMatrix();
          shardMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        // Roi tu do kem luc can khong khi nhe
        s.vy -= 4.8 * dt;
        s.vx *= Math.max(0, 1 - 1.8 * dt);
        s.vz *= Math.max(0, 1 - 1.8 * dt);

        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;

        if (s.y < groundFloor) {
          s.y = groundFloor;
          s.vy = Math.abs(s.vy) * 0.25;
        }

        const t = Math.min(1, s.age / s.life);
        const env = Math.sin(t * Math.PI) * globalFade;
        const sc = s.size * (0.65 + 0.45 * env);

        _dummy.position.set(s.x, s.y, s.z);
        faceFixedCamera(_dummy, s.roll0 + s.age * s.spin);
        _dummy.scale.set(sc * 1.25, sc * 0.72, 1);
        _dummy.updateMatrix();
        shardMesh.setMatrixAt(i, _dummy.matrix);

        const glint = 0.65 + 0.35 * Math.sin(s.age * 18.0 + i);
        _shardColor
          .copy(primaryCol)
          .lerp(secondaryCol, glint * 0.75)
          .multiplyScalar(env * (1.05 + flashPulse * 0.45));
        shardMesh.setColorAt(i, _shardColor);
      }

      shardMesh.instanceMatrix.needsUpdate = true;
      if (shardMesh.instanceColor) {
        shardMesh.instanceColor.needsUpdate = true;
      }
    }

    function update(dt, mgrPhase, tMs) {
      if (disposed || done) return;

      const safeDt = Math.min(0.1, Math.max(0, dt));
      totalDt += safeDt;
      phaseDt += safeDt;

      // Dong bo chuyen pha neu VfxManager truyen phase truc tiep
      if (mgrPhase && mgrPhase !== phase && !released) {
        onPhase(mgrPhase);
      }

      // Phat hien refresh khi tMs bi keo lui ve 150 trong luc burst
      if (
        phase === 'burst' &&
        typeof tMs === 'number' &&
        lastTMs > 0 &&
        tMs < lastTMs - 5
      ) {
        triggerRefreshFlash();
      }
      if (typeof tMs === 'number') {
        lastTMs = tMs;
      }

      if (flashPulse > 0) {
        flashPulse = Math.max(0, flashPulse - safeDt * 3.8);
      }

      syncTransforms();

      let crackOpacity = 0;
      let crackDissolve = 0;
      let shieldOpacity = 0;
      let shieldSplit = 0.055;
      let shieldScaleMult = 1.0;
      let auraIntensity = 0.75;
      let allowShardSpawn = false;
      let shardGlobalFade = 1.0;

      if (phase === 'charge') {
        const p = Math.min(1, phaseDt / chargeSec);
        // Vet nut loe len nhanh trong 150 ms
        crackOpacity = Math.sin(p * Math.PI * 0.5) * 0.95;
        flashPulse = Math.max(flashPulse, 1.0 - p * 0.45);
        // Khien hien ra va bat dau nut doi o cuoi tu luc
        shieldOpacity = THREE.MathUtils.smoothstep(p, 0.25, 0.95);
        shieldSplit = THREE.MathUtils.smoothstep(p, 0.55, 1.0) * 0.055;
        shieldScaleMult = 0.78 + 0.22 * shieldOpacity;
        auraIntensity = 0.45 + 0.45 * p;
      } else if (phase === 'burst') {
        // Nhip duy tri vo thoi han cho toi khi goi release()
        crackOpacity = 0.82;
        shieldOpacity = 0.95;
        shieldSplit = 0.058 + Math.sin(totalDt * 5.0) * 0.01 + flashPulse * 0.03;
        shieldScaleMult = 1.0 + flashPulse * 0.14;
        auraIntensity = 0.72 + flashPulse * 0.28;
        allowShardSpawn = true;
      } else {
        // fade (200 ms): vet nut mo di, khien tach nhe va tan bien
        const p = Math.min(1, phaseDt / fadeSec);
        const rem = 1.0 - p;
        crackOpacity = 0.82 * rem;
        crackDissolve = p;
        shieldOpacity = 0.95 * rem;
        shieldSplit = 0.06 + p * 0.09;
        shieldScaleMult = 1.0 - p * 0.18;
        auraIntensity = 0.72 * rem;
        shardGlobalFade = rem;

        if (phaseDt >= fadeSec) {
          done = true;
        }
      }

      crackMat.uniforms.uTime.value = totalDt;
      crackMat.uniforms.uOpacity.value = crackOpacity;
      crackMat.uniforms.uFlash.value = flashPulse;
      crackMat.uniforms.uDissolve.value = crackDissolve;
      crackMesh.visible = crackOpacity > 0.005;

      shieldMat.uniforms.uTime.value = totalDt;
      shieldMat.uniforms.uOpacity.value = shieldOpacity;
      shieldMat.uniforms.uSplit.value = shieldSplit;
      shieldMat.uniforms.uFlash.value = flashPulse;
      shieldMesh.scale.set(
        shieldSize * shieldScaleMult,
        shieldSize * shieldScaleMult,
        1
      );
      shieldMesh.visible = shieldOpacity > 0.005;

      haoQuang.setIntensity(auraIntensity);
      haoQuang.update(safeDt);

      updateShards(safeDt, allowShardSpawn, shardGlobalFade);
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      done = true;

      haoQuang.dispose();

      scene.remove(crackMesh);
      scene.remove(shieldMesh);
      scene.remove(shardMesh);

      crackMat.dispose();
      shieldMat.dispose();
      shardMesh.dispose();
    }

    syncTransforms();

    return {
      update,
      onPhase,
      release,
      refresh,
      isDone,
      dispose,
    };
  },
};
