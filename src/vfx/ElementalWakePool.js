import * as THREE from 'three';

// HE THONG BUI HAT NGUYEN TO LI TI (1.5 GIAY) & QUANG SANG MAT DAT (0MS POINTLIGHT):
// - Hat linh khi li ti (3.8cm - 8.5cm) bay lo lung ~1.5 giay theo dung mau Ngu Hanh.
// - Ho tro day du flashFloorPool & emitParticle cho WeaponCarousel3D, BossRoom va BiomeDecor.

const EL_MODE = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const QUALITY_MUL = { low: 0.5, mid: 0.85, high: 1.0 };

const VIVID_PAL = {
  kim: { pri: '#f6be3b', sec: '#fff2ad', pool: '#d99b26' },
  moc: { pri: '#19e882', sec: '#a6ffd0', pool: '#12b862' },
  thuy: { pri: '#1cc8ff', sec: '#ccf8ff', pool: '#0a66f2' },
  hoa: { pri: '#ff420a', sec: '#ff9e24', pool: '#d93206' },
  tho: { pri: '#c95b14', sec: '#ff9e42', pool: '#a84a10' },
};

const MAX_MOTES = 900;
const MAX_GLOW_POOLS = 24;

const MOTE_VERT = [
  'attribute vec4 aMeta;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec4 vMeta;',
  'void main() {',
  '  vUv = uv * 2.0 - 1.0;',
  '  vMeta = aMeta;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.6, 0.2);',
  '  #endif',
  '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * wp;',
  '}',
].join('\n');

const MOTE_FRAG = [
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec4 vMeta;',
  'void main() {',
  '  float prog = vMeta.y;',
  '  float seed = vMeta.z;',
  '  float twSpeed = vMeta.w;',
  '  float r2 = dot(vUv, vUv);',
  '  if (r2 > 1.0) discard;',
  '  float core = exp(-r2 * 18.0);',
  '  float halo = exp(-r2 * 4.4);',
  '  float twinkle = 0.68 + 0.32 * sin(uTime * twSpeed + seed * 57.0);',
  '  float appear = smoothstep(0.0, 0.05, prog);',
  '  float fade = 1.0 - smoothstep(0.58, 1.0, prog);',
  '  float alpha = clamp((halo * 0.78 + core * 0.95) * twinkle * appear * fade, 0.0, 1.0);',
  '  if (alpha < 0.015) discard;',
  '  vec3 col = mix(vColor * 1.35, vec3(1.95, 1.9, 1.75), clamp(core * 0.72, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const POOL_VERT = [
  'attribute float aPoolAlpha;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv * 2.0 - 1.0;',
  '  vAlpha = aPoolAlpha;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.5, 0.15);',
  '  #endif',
  '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * wp;',
  '}',
].join('\n');

const POOL_FRAG = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  float r = length(vUv);',
  '  if (r > 1.0) discard;',
  '  float falloff = pow(max(0.0, 1.0 - r), 2.2);',
  '  float a = falloff * vAlpha;',
  '  if (a < 0.008) discard;',
  '  gl_FragColor = vec4(vColor * 1.35, a);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const _dummy = new THREE.Object3D();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _col = new THREE.Color();
const _secCol = new THREE.Color();
const _camQ = new THREE.Quaternion();

export class ElementalWakePool {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'elemental_wake_vfx';
    scene.add(this.group);
    this.time = 0;
    this.quality = 'mid';

    this.moteGeo = new THREE.PlaneGeometry(1, 1);
    this.moteMeta = new THREE.InstancedBufferAttribute(new Float32Array(MAX_MOTES * 4), 4);
    this.moteMeta.setUsage(THREE.DynamicDrawUsage);
    this.moteGeo.setAttribute('aMeta', this.moteMeta);
    this.moteMat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT,
      fragmentShader: MOTE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
    });
    this.moteMesh = new THREE.InstancedMesh(this.moteGeo, this.moteMat, MAX_MOTES);
    this.moteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.moteMesh.frustumCulled = false;
    this.moteMesh.renderOrder = 35;
    for (let i = 0; i < MAX_MOTES; i++) {
      this.moteMesh.setMatrixAt(i, _zeroMat);
      this.moteMesh.setColorAt(i, _col.set('#ffd27a'));
    }
    this.moteMesh.instanceMatrix.needsUpdate = true;
    this.moteMesh.instanceColor.needsUpdate = true;
    this.group.add(this.moteMesh);

    this.motes = Array.from({ length: MAX_MOTES }, () => ({
      active: false,
      mode: 0,
      age: 0,
      life: 1.5,
      seed: 0,
      twinkle: 14,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      buoyancy: 0,
      swayAmp: 0.4,
      floorMinY: -99,
      size: 0.06,
      stretch: 1.0,
    }));
    this.moteCursor = 0;

    // Pool 24 Quang sang nguyen to hat san (dung cho BossRoom heartbeat, BiomeDecor chieng/tru, WeaponCarousel3D)
    this.poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.poolAlpha = new THREE.InstancedBufferAttribute(new Float32Array(MAX_GLOW_POOLS), 1);
    this.poolAlpha.setUsage(THREE.DynamicDrawUsage);
    this.poolGeo.setAttribute('aPoolAlpha', this.poolAlpha);
    this.poolMat = new THREE.ShaderMaterial({
      vertexShader: POOL_VERT,
      fragmentShader: POOL_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.poolMesh = new THREE.InstancedMesh(this.poolGeo, this.poolMat, MAX_GLOW_POOLS);
    this.poolMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.poolMesh.frustumCulled = false;
    this.poolMesh.renderOrder = 15;
    for (let i = 0; i < MAX_GLOW_POOLS; i++) {
      this.poolMesh.setMatrixAt(i, _zeroMat);
      this.poolMesh.setColorAt(i, _col.set('#ff5518'));
    }
    this.poolMesh.instanceMatrix.needsUpdate = true;
    this.poolMesh.instanceColor.needsUpdate = true;
    this.group.add(this.poolMesh);

    this.glowPools = Array.from({ length: MAX_GLOW_POOLS }, () => ({
      active: false,
      age: 0,
      life: 0.48,
      x: 0,
      y: 0,
      z: 0,
      radius: 3.6,
      peak: 0.44,
    }));
    this.poolCursor = 0;
    this.activeBladeWakes = [];
    this._wakeBase = new THREE.Vector3();
    this._wakeTip = new THREE.Vector3();
  }

  flashFloorPool(x, z, element, radius = 3.6, peak = 0.42, life = 0.48, y = 0) {
    const idx = this.poolCursor;
    this.poolCursor = (this.poolCursor + 1) % MAX_GLOW_POOLS;
    const g = this.glowPools[idx];
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;
    g.active = true;
    g.age = 0;
    g.life = life;
    g.x = x;
    g.y = y;
    g.z = z;
    g.radius = radius;
    g.peak = peak;
    _col.set(vp.pool);
    this.poolMesh.setColorAt(idx, _col);
    this.poolMesh.instanceColor.needsUpdate = true;
  }

  spawnScar() {}

  emitMote({ x, y, z, vx, vy, vz, element = 'kim', size = 0.06, stretch = 1.0, life = 1.5, floorY = null }) {
    const idx = this.moteCursor;
    this.moteCursor = (this.moteCursor + 1) % MAX_MOTES;
    const p = this.motes[idx];
    const mode = EL_MODE[element] ?? 0;
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;

    p.active = true;
    p.mode = mode;
    p.age = 0;
    p.life = life;
    p.seed = Math.random();
    p.twinkle = mode === 0 ? 22 + Math.random() * 12 : mode === 3 ? 16 + Math.random() * 10 : 9 + Math.random() * 7;
    const minFloor = typeof floorY === 'number' ? floorY + 0.06 : Math.min(0.06, y - 0.65);
    p.floorMinY = minFloor;
    p.x = x;
    p.y = Math.max(minFloor, y);
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.buoyancy = mode === 3 ? 0.42 : mode === 1 ? 0.12 : mode === 2 ? -0.05 : mode === 4 ? -0.22 : -0.08;
    p.swayAmp = mode === 1 ? 0.85 : mode === 3 ? 0.65 : 0.42;
    p.size = size;
    p.stretch = stretch;

    _col.set(vp.pri).lerp(_secCol.set(vp.sec), Math.random() * 0.45);
    this.moteMesh.setColorAt(idx, _col);
    this.moteMesh.instanceColor.needsUpdate = true;
  }

  // Tuong thich nguoc voi WeaponCarousel3D._emitCinemaSparks (ep co hat li ti tinh te <= 9cm)
  emitParticle(opts = {}) {
    this.emitMote({
      ...opts,
      size: Math.min(opts.size || 0.07, 0.09),
      life: opts.life || 1.45,
    });
  }

  beginSwing({ player, dir, element = 'kim', range = 2.4, angleDeg = 120, swing = 1, duration = 0.2, isFinisher = false, isRanged = false, isPierce = false }) {
    const qMul = QUALITY_MUL[this.quality] ?? 0.85;
    const sw = swing >= 0 ? 1 : -1;
    const yaw = Math.atan2(dir.x, dir.z);
    const effRange = Math.max(2.0, range);
    const baseY = player?.pos?.y || 0;

    const poolDist = isRanged ? Math.min(3.0, effRange * 0.45) : effRange * 0.65;
    this.flashFloorPool(
      player.pos.x + dir.x * poolDist,
      player.pos.z + dir.z * poolDist,
      element,
      isFinisher ? 4.2 : 3.1,
      isFinisher ? 0.36 : 0.24,
      isFinisher ? 0.46 : 0.36,
      baseY,
    );

    const baseCount = isFinisher ? 56 : isRanged ? 24 : 38;
    const count = Math.max(12, Math.round(baseCount * qMul));

    // Voi vu khi can chien co bladeSegment: hat nguyen to tan du duoc gieo TRUC TIEP tu luoi vu khi 3D dang quet!
    if (!isRanged && player?.model?.bladeSegment && player.model.bladeSegment(this._wakeBase, this._wakeTip)) {
      this.activeBladeWakes.push({
        player,
        element,
        isFinisher,
        elapsed: 0,
        dur: Math.max(0.12, duration),
        budget: count,
        emitted: 0,
        prevTip: this._wakeTip.clone(),
        prevBase: this._wakeBase.clone(),
      });
      return;
    }

    const halfRad = THREE.MathUtils.degToRad(isRanged || isPierce ? 20 : Math.min(160, Math.max(70, angleDeg))) * 0.5;

    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5;
      let px, py, pz, tx, tz;
      if (isRanged || isPierce) {
        const d = 0.7 + u * Math.min(6.4, effRange * 0.95);
        const spread = (Math.random() - 0.5) * (isPierce ? 0.6 : 0.5);
        px = player.pos.x + dir.x * d - dir.z * spread;
        pz = player.pos.z + dir.z * d + dir.x * spread;
        py = baseY + 0.62 + Math.random() * 0.68;
        tx = dir.x;
        tz = dir.z;
      } else {
        const theta = yaw + (-halfRad + u * halfRad * 2) * sw + (Math.random() - 0.5) * 0.14;
        const rad = effRange * (0.58 + 0.46 * Math.random());
        px = player.pos.x + Math.sin(theta) * rad;
        pz = player.pos.z + Math.cos(theta) * rad;
        py = baseY + 0.52 + Math.random() * 0.8;
        tx = Math.cos(theta) * sw;
        tz = -Math.sin(theta) * sw;
      }

      const spd = 1.0 + Math.random() * 2.2;
      const moteSize = (0.038 + Math.random() * 0.042) * (isFinisher ? 1.1 : 1.0);
      this.emitMote({
        x: px,
        y: py,
        z: pz,
        vx: tx * spd + (Math.random() - 0.5) * 0.85,
        vy: (Math.random() - 0.38) * 0.85,
        vz: tz * spd + (Math.random() - 0.5) * 0.85,
        element,
        size: moteSize,
        stretch: element === 'kim' ? 1.55 : element === 'thuy' ? 1.48 : 1.1,
        life: 1.38 + Math.random() * 0.28,
        floorY: baseY,
      });
    }
  }

  spawnHitBurst(hitPos, dir, element = 'kim', isCrit = false, groundY = null) {
    const qMul = QUALITY_MUL[this.quality] ?? 0.85;
    const count = Math.max(10, Math.round((isCrit ? 36 : 22) * qMul));
    const gy = typeof groundY === 'number' ? groundY : hitPos.y - 0.85;
    this.flashFloorPool(hitPos.x, hitPos.z, element, isCrit ? 3.8 : 2.8, isCrit ? 0.38 : 0.26, 0.38, gy);

    for (let i = 0; i < count; i++) {
      const ang = Math.atan2(dir.x, dir.z) + (Math.random() - 0.5) * 2.8;
      const spd = (1.4 + Math.random() * 3.2) * (isCrit ? 1.18 : 1.0);
      this.emitMote({
        x: hitPos.x + (Math.random() - 0.5) * 0.34,
        y: hitPos.y + (Math.random() - 0.5) * 0.32,
        z: hitPos.z + (Math.random() - 0.5) * 0.34,
        vx: Math.sin(ang) * spd,
        vy: 0.35 + Math.random() * 1.7,
        vz: Math.cos(ang) * spd,
        element,
        size: (0.04 + Math.random() * 0.045) * (isCrit ? 1.12 : 1.0),
        stretch: element === 'kim' ? 1.65 : 1.12,
        life: 1.36 + Math.random() * 0.3,
        floorY: gy,
      });
    }
  }

  update(dt, camera, quality = 'mid') {
    this.quality = quality || 'mid';
    this.time += dt;
    this.moteMat.uniforms.uTime.value = this.time;

    // Gieo hat nguyen to tan du doc theo quy dao luoi vu khi 3D that tren tung frame quet
    for (let w = this.activeBladeWakes.length - 1; w >= 0; w--) {
      const sw = this.activeBladeWakes[w];
      sw.elapsed += dt;
      const u = Math.min(1, sw.elapsed / sw.dur);
      const wantCount = Math.round(u * sw.budget);
      if (sw.player && !sw.player.dead && sw.player.model?.bladeSegment?.(this._wakeBase, this._wakeTip)) {
        const vxBlade = (this._wakeTip.x - sw.prevTip.x) / Math.max(dt, 0.008);
        const vyBlade = (this._wakeTip.y - sw.prevTip.y) / Math.max(dt, 0.008);
        const vzBlade = (this._wakeTip.z - sw.prevTip.z) / Math.max(dt, 0.008);
        const vLen = Math.hypot(vxBlade, vyBlade, vzBlade) || 1;
        const tx = vxBlade / vLen;
        const ty = vyBlade / vLen;
        const tz = vzBlade / vLen;
        const toEmit = Math.max(0, wantCount - sw.emitted);
        for (let k = 0; k < toEmit; k++) {
          const f = toEmit > 1 ? (k + 1) / toEmit : 1;
          const bLerp = 0.25 + Math.random() * 0.78;
          const ix = THREE.MathUtils.lerp(sw.prevBase.x, this._wakeBase.x, f);
          const iy = THREE.MathUtils.lerp(sw.prevBase.y, this._wakeBase.y, f);
          const iz = THREE.MathUtils.lerp(sw.prevBase.z, this._wakeBase.z, f);
          const ox = THREE.MathUtils.lerp(sw.prevTip.x, this._wakeTip.x, f);
          const oy = THREE.MathUtils.lerp(sw.prevTip.y, this._wakeTip.y, f);
          const oz = THREE.MathUtils.lerp(sw.prevTip.z, this._wakeTip.z, f);
          const px = ix + (ox - ix) * bLerp + (Math.random() - 0.5) * 0.08;
          const py = iy + (oy - iy) * bLerp + (Math.random() - 0.5) * 0.08;
          const pz = iz + (oz - iz) * bLerp + (Math.random() - 0.5) * 0.08;
          const spd = 0.55 + Math.random() * 1.45;
          this.emitMote({
            x: px,
            y: py,
            z: pz,
            vx: tx * spd + (Math.random() - 0.5) * 0.65,
            vy: ty * spd * 0.5 + (Math.random() - 0.35) * 0.7,
            vz: tz * spd + (Math.random() - 0.5) * 0.65,
            element: sw.element,
            size: (0.04 + Math.random() * 0.044) * (sw.isFinisher ? 1.15 : 1.0),
            stretch: sw.element === 'kim' ? 1.55 : sw.element === 'thuy' ? 1.48 : 1.1,
            life: 1.42 + Math.random() * 0.26,
            floorY: sw.player.pos?.y ?? 0,
          });
        }
        sw.emitted = wantCount;
        sw.prevBase.copy(this._wakeBase);
        sw.prevTip.copy(this._wakeTip);
      }
      if (u >= 1) this.activeBladeWakes.splice(w, 1);
    }

    if (camera) _camQ.copy(camera.quaternion);
    const drag = Math.exp(-dt * 3.8);
    let anyMote = false;
    for (let i = 0; i < MAX_MOTES; i++) {
      const p = this.motes[i];
      if (!p.active) continue;
      anyMote = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.moteMesh.setMatrixAt(i, _zeroMat);
        continue;
      }

      const prog = p.age / p.life;
      p.vx *= drag;
      p.vy = p.vy * drag + p.buoyancy * dt;
      p.vz *= drag;

      const swayX = Math.sin(this.time * 3.4 + p.seed * 29.0) * p.swayAmp * dt;
      const swayZ = Math.cos(this.time * 3.1 + p.seed * 41.0) * p.swayAmp * dt;
      p.x += p.vx * dt + swayX;
      p.y = Math.max(p.floorMinY ?? -99, p.y + p.vy * dt);
      p.z += p.vz * dt + swayZ;

      const k = Math.max(0, Math.min(1, (prog - 0.55) / 0.45));
      const shrink = 1.0 - k * k * (3 - 2 * k) * 0.45;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.quaternion.copy(_camQ);
      _dummy.scale.set(p.size * shrink, p.size * p.stretch * shrink, 1);
      _dummy.updateMatrix();
      this.moteMesh.setMatrixAt(i, _dummy.matrix);
      this.moteMeta.setXYZW(i, p.mode, prog, p.seed, p.twinkle);
    }
    if (anyMote) {
      this.moteMesh.instanceMatrix.needsUpdate = true;
      this.moteMeta.needsUpdate = true;
    }

    let anyPool = false;
    for (let i = 0; i < MAX_GLOW_POOLS; i++) {
      const g = this.glowPools[i];
      if (!g.active) continue;
      anyPool = true;
      g.age += dt;
      if (g.age >= g.life) {
        g.active = false;
        this.poolMesh.setMatrixAt(i, _zeroMat);
        this.poolAlpha.setX(i, 0);
        continue;
      }
      const k = g.age / g.life;
      const env = Math.sin(Math.min(1, k * 3.2) * Math.PI * 0.5) * (1 - Math.pow(k, 1.5));
      _dummy.position.set(g.x, (g.y || 0) + 0.032, g.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(g.radius * 2, 1, g.radius * 2);
      _dummy.updateMatrix();
      this.poolMesh.setMatrixAt(i, _dummy.matrix);
      this.poolAlpha.setX(i, g.peak * Math.max(0, env));
    }
    if (anyPool) {
      this.poolMesh.instanceMatrix.needsUpdate = true;
      this.poolAlpha.needsUpdate = true;
    }
  }

  clear() {
    if (this.activeBladeWakes) this.activeBladeWakes.length = 0;
    for (let i = 0; i < MAX_MOTES; i++) {
      this.motes[i].active = false;
      this.moteMesh.setMatrixAt(i, _zeroMat);
    }
    this.moteMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_GLOW_POOLS; i++) {
      this.glowPools[i].active = false;
      this.poolMesh.setMatrixAt(i, _zeroMat);
    }
    this.poolMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.clear();
    this.moteGeo.dispose();
    this.moteMat.dispose();
    this.poolGeo.dispose();
    this.poolMat.dispose();
    this.group.removeFromParent();
  }
}
