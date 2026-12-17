import * as THREE from 'three';
import { VfxManager } from './VfxManager.js';
import renderCfg from '../data/render.json';

// Nhich ve phia camera de canh tay khong che mat linh khi chay trong tay
const { yaw, pitch } = renderCfg.camera;
const [YAW, PITCH] = [yaw, pitch].map(THREE.MathUtils.degToRad);
const FRONT = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)).multiplyScalar(0.12);

const EL_IDX = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const UP_Y = new THREE.Vector3(0, 1, 0);

const SHEATH_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

// Mang Linh Khi 3D om doc than luoi vu khi (vUv.y: 0 = chuoi luoi -> 1 = mui nhon; vUv.x: 0..1 be ngang)
const SHEATH_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uElement;',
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
  '',
  'void main() {',
  '  float across = abs(vUv.x * 2.0 - 1.0);',
  '  float along = vUv.y;',
  '  float taper = smoothstep(0.0, 0.16, along) * (1.0 - smoothstep(0.84, 1.0, along));',
  '  if (taper < 0.005) discard;',
  '',
  '  float n = vnoise(vec2(along * 7.5 - uTime * 3.8, across * 3.5 + uElement * 2.1));',
  '  float n2 = vnoise(vec2(along * 15.0 - uTime * 6.5, across * 6.0 + 4.3));',
  '',
  '  float spine = exp(-across * 10.5);',
  '  float aura = 0.0;',
  '  if (uElement < 0.5) {',
  '    // KIM: Tia sac kim khi luot doc song kiem + anh chop mui kiem',
  '    float glintWave = exp(-pow((along - fract(uTime * 0.75)) * 6.5, 2.0));',
  '    aura = exp(-across * 5.2) * (0.42 + 0.85 * glintWave);',
  '  } else if (uElement < 1.5) {',
  '    // MOC: Dai lua gio luc bao xoan quanh luoi vu khi',
  '    float ribbon = exp(-abs(across - (0.25 + 0.35 * abs(sin(along * 9.0 - uTime * 5.2)))) * 8.5);',
  '    aura = exp(-across * 4.0) * 0.45 + ribbon * 0.78;',
  '  } else if (uElement < 2.5) {',
  '    // THUY: Suong han bang va van tinh the lap lanh',
  '    float frost = pow(1.0 - abs(n2 * 2.0 - 1.0), 3.0);',
  '    aura = exp(-across * 3.6) * (0.48 + 0.65 * frost);',
  '  } else if (uElement < 3.5) {',
  '    // HOA: Ngon lua liem doc than kiem len mui kiem',
  '    float flameW = 0.35 + (n * 0.65 + n2 * 0.35) * 0.62;',
  '    aura = (1.0 - smoothstep(flameW * 0.25, flameW, across)) * 0.92;',
  '  } else {',
  '    // THO: Mach dung nham ho phach am i doc luoi da dong',
  '    float magma = pow(1.0 - abs(n * 2.0 - 1.0), 3.4);',
  '    aura = exp(-across * 4.6) * (0.42 + 0.88 * magma);',
  '  }',
  '',
  '  float intensity = (0.58 + uSurge * 0.85) * taper;',
  '  float alpha = clamp((spine * 0.75 + aura * 0.68) * intensity, 0.0, 0.92);',
  '  if (alpha < 0.012) discard;',
  '',
  '  vec3 col = mix(uSecondary, uPrimary * 1.28, clamp(aura + spine * 0.5, 0.0, 1.0));',
  '  col = mix(col, uGlow * 1.25, clamp(spine * (0.55 + uSurge * 0.4), 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// Hai tam phang giao nhau chu thap doc truc +Y (tu y=0 chuoi -> y=1 mui), be ngang 1.0
function createBladeSheathGeometry() {
  const positions = new Float32Array([
    -0.5, 0, 0,   0.5, 0, 0,   0.5, 1, 0,  -0.5, 1, 0,
    0, 0, -0.5,   0, 0,  0.5,  0, 1,  0.5,  0, 1, -0.5,
  ]);
  const uvs = new Float32Array([
    0, 0,  1, 0,  1, 1,  0, 1,
    0, 0,  1, 0,  1, 1,  0, 1,
  ]);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

const SHARED_SHEATH_GEO = createBladeSheathGeometry();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _bladeDir = new THREE.Vector3();
const _sheathQ = new THREE.Quaternion();

// Hao quang cua vu khi cam tay (hao_quang_ngoc cho phap khi/cung, + Mang Linh Khi 3D om doc luoi vu khi can chien!).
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
    this.hands = [0, 1].map(() => ({ flow: null, light: null, at: new THREE.Vector3(), palm: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) }));
    this.castId = 0;

    // Mang Linh Khi 3D om doc luoi kiem / riu / giao / dao gam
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
        uTime: { value: 0 },
        uSurge: { value: 0 },
      },
    });
    this.sheathMesh = new THREE.Mesh(SHARED_SHEATH_GEO, this.sheathMat);
    this.sheathMesh.frustumCulled = false;
    this.sheathMesh.renderOrder = 22;
    this.sheathMesh.visible = false;
    this.sheathElem = '';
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
    if (!scene || player.dead || !player.obj.visible || !player.model?.bladeSegment?.(_p0, _p1)) {
      this.sheathMesh.visible = false;
      return;
    }
    if (this.sheathMesh.parent !== scene) {
      scene.add(this.sheathMesh);
    }

    _bladeDir.subVectors(_p1, _p0);
    const len = _bladeDir.length();
    if (len < 0.08) {
      this.sheathMesh.visible = false;
      return;
    }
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
    const width = Math.max(0.16, Math.min(0.36, len * 0.24)) * (1.0 + swingWeight * 0.45);
    _sheathQ.setFromUnitVectors(UP_Y, _bladeDir);

    this.sheathMesh.position.copy(_p0).addScaledVector(_bladeDir, -0.04);
    this.sheathMesh.quaternion.copy(_sheathQ);
    this.sheathMesh.scale.set(width, len + 0.12, width);
    this.sheathMat.uniforms.uTime.value = this.time;
    this.sheathMat.uniforms.uSurge.value = swingWeight;
    this.sheathMesh.visible = true;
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
