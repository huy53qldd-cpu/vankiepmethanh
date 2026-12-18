import * as THREE from 'three';
import { VfxManager } from './VfxManager.js';
import renderCfg from '../data/render.json';

// Nhích nhẹ về phía camera để cánh tay không che khuất linh khí chạy trong lòng bàn tay
const { yaw, pitch } = renderCfg.camera;
const [YAW, PITCH] = [yaw, pitch].map(THREE.MathUtils.degToRad);
const FRONT = new THREE.Vector3(
  Math.sin(YAW) * Math.cos(PITCH),
  Math.sin(PITCH),
  Math.cos(YAW) * Math.cos(PITCH),
).multiplyScalar(0.12);

const EL_IDX = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const UP_Y = new THREE.Vector3(0, 1, 0);

const SHEATH_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

// Màng Linh Khí 3D ôm dọc thân lưỡi vũ khí theo 5 Lớp Phẩm Giai:
// Giai 0 (Tân Thủ): sắc đanh mộc mạc tiết chế;
// Giai 1 (Hoàng): ánh kim đồng Đông Sơn ấm;
// Giai 2 (Huyền): vân linh khí lưu chuyển;
// Giai 3 (Địa): vòng phù văn tím kim tôn quý;
// Giai 4 (Thiên): Ánh Kim Hoàng Gia + Cực Quang Lưu Ly Thất Sắc (7-Color Prismatic Iridescence)!
const SHEATH_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uElement;',
  'uniform float uGiai;',
  'uniform float uTime;',
  'uniform float uSurge;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),',
  '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'vec3 prismatic7(float h) {',
  '  return 0.56 + 0.44 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  '',
  'void main() {',
  '  float across = abs(vUv.x * 2.0 - 1.0);',
  '  float along = vUv.y;',
  '  float taper = smoothstep(0.0, 0.14, along) * (1.0 - smoothstep(0.84, 1.0, along));',
  '  if (taper < 0.005) discard;',
  '',
  '  float n = vnoise(vec2(along * 7.5 - uTime * 3.8, across * 3.5 + uElement * 2.1));',
  '  float n2 = vnoise(vec2(along * 15.0 - uTime * 6.5, across * 6.0 + 4.3));',
  '',
  '  float spine = exp(-across * 11.0);',
  '  float aura = 0.0;',
  '  if (uElement < 0.5) {',
  '    float glintWave = exp(-pow((along - fract(uTime * 0.75)) * 6.5, 2.0));',
  '    aura = exp(-across * 5.2) * (0.42 + 0.85 * glintWave);',
  '  } else if (uElement < 1.5) {',
  '    float ribbon = exp(-abs(across - (0.25 + 0.35 * abs(sin(along * 9.0 - uTime * 5.2)))) * 8.5);',
  '    aura = exp(-across * 4.0) * 0.45 + ribbon * 0.78;',
  '  } else if (uElement < 2.5) {',
  '    float frost = pow(1.0 - abs(n2 * 2.0 - 1.0), 3.0);',
  '    aura = exp(-across * 3.6) * (0.48 + 0.65 * frost);',
  '  } else if (uElement < 3.5) {',
  '    float flameW = 0.35 + (n * 0.65 + n2 * 0.35) * 0.62;',
  '    aura = (1.0 - smoothstep(flameW * 0.25, flameW, across)) * 0.92;',
  '  } else {',
  '    float magma = pow(1.0 - abs(n * 2.0 - 1.0), 3.4);',
  '    aura = exp(-across * 4.6) * (0.42 + 0.88 * magma);',
  '  }',
  '',
  '  // Hệ số tiến hóa theo 5 Phẩm Giai (0 = Tân Thủ mộc mạc -> 4 = Thiên Giai rực rỡ)',
  '  float giaiScale = mix(0.42, 1.18, clamp(uGiai / 4.0, 0.0, 1.0));',
  '  float runeBands = uGiai >= 2.5 ? pow(0.5 + 0.5 * sin(along * 26.0 - uTime * 6.0), 6.0) * exp(-across * 3.2) * 0.55 : 0.0;',
  '  float intensity = (0.52 * giaiScale + uSurge * 0.88) * taper;',
  '  float alpha = clamp((spine * 0.74 + (aura + runeBands) * 0.68) * intensity, 0.0, 0.90);',
  '  if (alpha < 0.012) discard;',
  '',
  '  vec3 col = mix(uSecondary, uPrimary * 1.22, clamp(aura + spine * 0.5, 0.0, 1.0));',
  '  if (uGiai >= 0.5 && uGiai < 1.5) {',
  '    // Hoàng Giai: ánh đồng thau Đông Sơn ấm',
  '    col = mix(col, vec3(0.95, 0.70, 0.28), 0.32 * spine);',
  '  } else if (uGiai >= 1.5 && uGiai < 2.5) {',
  '    // Huyền Giai: vân linh khí lam ngọc lưu chuyển',
  '    float vein = pow(0.5 + 0.5 * sin(along * 18.0 - uTime * 7.5 + across * 5.0), 4.0);',
  '    col = mix(col, vec3(0.32, 0.86, 1.0), vein * 0.42);',
  '  } else if (uGiai >= 2.5 && uGiai < 3.5) {',
  '    // Địa Giai: kim tử quang tôn quý',
  '    col = mix(col, vec3(0.84, 0.48, 1.0), runeBands * 0.75);',
  '  } else if (uGiai >= 3.5) {',
  '    // Thiên Giai: Ánh Kim Hoàng Gia + Dải Lụa Xoắn Cực Quang Lưu Ly Thất Sắc dọc suốt thân & cán vũ khí',
  '    float silkHelix = exp(-abs(across - (0.18 + 0.48 * abs(sin(along * 11.0 - uTime * 5.2)))) * 7.0);',
  '    aura = max(aura, silkHelix * 1.15);',
  '    vec3 prism = prismatic7(along * 2.2 - uTime * 0.72 + across * 0.55 + n * 0.22);',
  '    vec3 royalGold = vec3(1.0, 0.84, 0.36);',
  '    col = mix(col, prism * 1.28, clamp(0.68 + 0.28 * sin(along * 14.0 - uTime * 4.5), 0.0, 0.94));',
  '    col = mix(col, royalGold * 1.18, clamp(spine * 0.62 + runeBands * 0.4, 0.0, 0.85));',
  '  }',
  '  col = mix(col, uGlow * 1.05, clamp(spine * (0.28 + uSurge * 0.35), 0.0, 0.85));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const MOTE_VERT = [
  'attribute float aAlpha;',
  'attribute float aHue;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vHue;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  vHue = aHue;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const MOTE_FRAG = [
  'uniform vec3 uBaseCol;',
  'uniform float uPrismatic;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vHue;',
  'vec3 prismatic7(float h) {',
  '  return 0.58 + 0.42 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  'void main() {',
  '  if (vAlpha <= 0.005) discard;',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float star = exp(-abs(p.x) * 9.0) * exp(-abs(p.y) * 2.2) + exp(-abs(p.y) * 9.0) * exp(-abs(p.x) * 2.2);',
  '  float core = exp(-r * r * 11.0);',
  '  float mask = clamp(core * 0.9 + star * 0.65, 0.0, 1.0);',
  '  float a = mask * vAlpha;',
  '  if (a < 0.008) discard;',
  '  vec3 tint = uPrismatic > 0.5 ? prismatic7(vHue + uTime * 0.55) : uBaseCol;',
  '  vec3 col = mix(tint, vec3(1.0, 0.96, 0.82), core * 0.72);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function createBladeSheathGeometry() {
  const positions = new Float32Array([
    -0.5, 0, 0,  0.5, 0, 0,  0.5, 1, 0, -0.5, 1, 0,
     0, 0, -0.5, 0, 0, 0.5,  0, 1, 0.5,  0, 1, -0.5,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

const SHARED_SHEATH_GEO = createBladeSheathGeometry();
const SHARED_MOTE_QUAD = new THREE.PlaneGeometry(0.16, 0.16);
const MOTE_COUNT = 14;

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _bladeDir = new THREE.Vector3();
const _orthoA = new THREE.Vector3();
const _orthoB = new THREE.Vector3();
const _sheathQ = new THREE.Quaternion();
const _dummy = new THREE.Object3D();
const _camQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PITCH, YAW, 0, 'YXZ'));

export class WeaponGlow {
  constructor(player, mainVfx = null) {
    this.player = player;
    this.mainVfx = mainVfx;
    this.pos = new THREE.Vector3();
    this.vfx = null;
    this.key = '';
    this.shots = 0;
    this.time = 0;

    this.body = new THREE.Group();
    this.arms = new VfxManager(this.body);
    this.hands = [0, 1].map(() => ({
      flow: null,
      light: null,
      at: new THREE.Vector3(),
      palm: new THREE.Vector3(),
      dir: new THREE.Vector3(0, 1, 0),
    }));
    this.castId = 0;

    this.sheathMat = new THREE.ShaderMaterial({
      vertexShader: SHEATH_VERT,
      fragmentShader: SHEATH_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uPrimary: { value: new THREE.Color('#f5c43d') },
        uSecondary: { value: new THREE.Color('#b87b16') },
        uGlow: { value: new THREE.Color('#fff6cc') },
        uElement: { value: 0 },
        uGiai: { value: 0 },
        uTime: { value: 0 },
        uSurge: { value: 0 },
      },
    });
    this.sheathMesh = new THREE.Mesh(SHARED_SHEATH_GEO, this.sheathMat);
    this.sheathMesh.frustumCulled = false;
    this.sheathMesh.renderOrder = 22;
    this.sheathMesh.visible = false;
    this.sheathElem = '';

    // Hạt Tinh Tú & Lưu Ly Thất Sắc bay quanh thần binh khi đạt Địa Giai (3) / Thiên Giai (4)
    const moteGeo = SHARED_MOTE_QUAD.clone();
    this.moteAlphas = new Float32Array(MOTE_COUNT);
    const moteHues = new Float32Array(MOTE_COUNT);
    for (let i = 0; i < MOTE_COUNT; i++) moteHues[i] = i / MOTE_COUNT;
    moteGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(this.moteAlphas, 1));
    moteGeo.setAttribute('aHue', new THREE.InstancedBufferAttribute(moteHues, 1));

    this.moteMat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT,
      fragmentShader: MOTE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uBaseCol: { value: new THREE.Color('#d08bff') },
        uPrismatic: { value: 0 },
        uTime: { value: 0 },
      },
    });
    this.moteMesh = new THREE.InstancedMesh(moteGeo, this.moteMat, MOTE_COUNT);
    this.moteMesh.frustumCulled = false;
    this.moteMesh.renderOrder = 24;
    this.moteMesh.visible = false;
  }

  cast(glow, element) {
    const c = glow?.cast;
    const { arms, body } = this;
    body.position.copy(this.player.obj.position);
    body.updateMatrixWorld(true);
    this.hands.forEach((h, i) => {
      if (c?.id !== this.castId || (i === 1 && !c?.both)) {
        arms.release(h.flow);
        arms.release(h.light);
        h.flow = h.light = null;
      }
      if (!c || (i === 1 && !c.both)) return;
      if (!glow.flow(i, h.at)) return;
      h.at.sub(body.position).add(FRONT);
      h.flow ||= arms.play('dan_khi', { element, origin: h.at, radius: 0.13 });
      glow.palm(i, h.palm, h.dir);
      const arrived = h.at.distanceTo(h.palm.sub(body.position).add(FRONT)) < 0.06;
      if (arrived) h.light ||= arms.play('sang_tay', { element, origin: h.palm, direction: h.dir, radius: 0.14, live: true });
    });
    this.castId = c?.id || 0;
  }

  updateBladeSheath(dt, scene, element) {
    const { player } = this;
    const giaiRank = player.weaponGiaiRank ?? 0;
    const hasBlade = !!player.model?.bladeSegment?.(_p0, _p1);

    if (!scene || player.dead || !player.obj.visible) {
      this.sheathMesh.visible = false;
      this.moteMesh.visible = false;
      return;
    }

    if (hasBlade) {
      if (this.sheathMesh.parent !== scene) scene.add(this.sheathMesh);
      _bladeDir.subVectors(_p1, _p0);
      const len = _bladeDir.length();
      if (len >= 0.08) {
        _bladeDir.divideScalar(len);
        if (this.sheathElem !== element) {
          this.sheathElem = element;
          const pal = VfxManager.palette(element);
          this.sheathMat.uniforms.uPrimary.value.copy(pal.primary);
          this.sheathMat.uniforms.uSecondary.value.copy(pal.secondary);
          this.sheathMat.uniforms.uGlow.value.copy(pal.glow);
          this.sheathMat.uniforms.uElement.value = EL_IDX[element] ?? 0;
        }
        const swingWeight = player.model.st?.w || 0;
        // Với Trường Thương / Rìu cán dài (lưỡi ngắn < 0.95m), ở phẩm giai cao (Huyền/Địa/Thiên) kéo dải cực quang quấn dọc xuống thân cán!
        const shaftBack = len < 0.95 && giaiRank >= 2 ? (0.35 + (giaiRank - 1) * 0.28) : 0.05;
        const fullLen = len + shaftBack + 0.10;
        const giaiWidthBoost = 0.86 + giaiRank * 0.14;
        const width = Math.max(0.18, Math.min(0.48, Math.max(len, 0.72) * 0.28 * giaiWidthBoost)) * (1.0 + swingWeight * 0.45);
        _sheathQ.setFromUnitVectors(UP_Y, _bladeDir);

        this.sheathMesh.position.copy(_p0).addScaledVector(_bladeDir, -shaftBack);
        this.sheathMesh.quaternion.copy(_sheathQ);
        this.sheathMesh.scale.set(width, fullLen, width);
        // Mở rộng _p0 lùi xuống cán cho hạt tinh tú Thất Sắc bay xoắn dọc toàn bộ thân thương / rìu
        if (shaftBack > 0.1) _p0.addScaledVector(_bladeDir, -shaftBack * 0.92);
        this.sheathMat.uniforms.uGiai.value = giaiRank;
        this.sheathMat.uniforms.uTime.value = this.time;
        this.sheathMat.uniforms.uSurge.value = swingWeight;
        this.sheathMesh.visible = true;
      } else {
        this.sheathMesh.visible = false;
      }
    } else {
      this.sheathMesh.visible = false;
    }

    // Hạt tinh tú lơ lửng quanh vũ khí (cận chiến lẫn cung/pháp khí) từ Địa Giai (3) & Thiên Giai (4)
    if (giaiRank >= 3) {
      if (this.moteMesh.parent !== scene) scene.add(this.moteMesh);
      this.moteMesh.visible = true;
      this.moteMat.uniforms.uPrismatic.value = giaiRank >= 4 ? 1.0 : 0.0;
      this.moteMat.uniforms.uTime.value = this.time;

      if (!hasBlade) {
        if (player.model?.muzzle) {
          player.model.muzzle(_p0);
        } else {
          _p0.copy(player.obj.position).setY(player.obj.position.y + 1.15);
        }
        _p1.copy(_p0).setY(_p0.y + 0.45);
        _bladeDir.set(0, 1, 0);
      }
      if (Math.abs(_bladeDir.y) < 0.9) _orthoA.crossVectors(_bladeDir, UP_Y).normalize();
      else _orthoA.set(1, 0, 0);
      _orthoB.crossVectors(_bladeDir, _orthoA).normalize();

      const span = Math.max(0.35, _p0.distanceTo(_p1));
      const activeN = giaiRank >= 4 ? MOTE_COUNT : 6;
      for (let i = 0; i < MOTE_COUNT; i++) {
        if (i >= activeN) {
          this.moteAlphas[i] = 0;
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          this.moteMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const phase = this.time * (1.8 + (i % 3) * 0.45) + i * 1.95;
        const along = 0.12 + ((i / activeN + this.time * 0.22) % 1.0) * 0.84;
        const orbitR = 0.08 + 0.055 * Math.sin(phase * 0.7 + i);
        _dummy.position
          .copy(_p0)
          .addScaledVector(_bladeDir, along * span)
          .addScaledVector(_orthoA, Math.cos(phase) * orbitR)
          .addScaledVector(_orthoB, Math.sin(phase) * orbitR);
        _dummy.quaternion.copy(_camQ);
        const sc = (giaiRank >= 4 ? 1.15 : 0.85) * (0.75 + 0.35 * Math.sin(phase * 2.1));
        _dummy.scale.setScalar(sc);
        _dummy.updateMatrix();
        this.moteMesh.setMatrixAt(i, _dummy.matrix);
        this.moteAlphas[i] = (0.55 + 0.4 * Math.sin(phase * 1.7)) * Math.sin(along * Math.PI);
      }
      this.moteMesh.geometry.getAttribute('aAlpha').needsUpdate = true;
      this.moteMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.moteMesh.visible = false;
    }
  }

  update(dt) {
    this.time += dt;
    const { player, pos } = this;
    const scene = player.obj.parent;
    const glow = player.dead ? null : player.model.glow;
    const element = player.attackElement;
    const key = glow ? element : '';
    const q = this.mainVfx?.quality || 'mid';
    this.arms.quality = q;
    if (scene !== this.vfx?.scene) {
      this.vfx?.clear();
      this.vfx = new VfxManager(scene, { quality: q });
      scene.add(this.body);
      this.key = '';
    } else if (this.vfx) {
      this.vfx.quality = q;
    }
    if (key !== this.key) {
      this.vfx.release(this.handle);
      this.handle = glow ? this.vfx.play('hao_quang_ngoc', { element, origin: pos, radius: glow.radius }) : null;
      this.key = key;
    }
    if (glow) {
      player.obj.updateMatrixWorld(true);
      glow.at(pos);
      if (glow.shots !== this.shots) this.vfx.retrigger(this.handle);
      this.shots = glow.shots;
    }
    this.updateBladeSheath(dt, scene, element);
    this.cast(glow, element);
    this.arms.update(dt);
    this.vfx.update(dt);
  }
}
