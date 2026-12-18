import * as THREE from 'three';
import elements from '../data/elements.json';
import renderCfg from '../data/render.json';

// Vòng Định Vị Nguyên Tố & Hào Quang Trang Bị 5 Phẩm Giai dưới chân & quanh thân nhân vật:
// - Giai 0 (Tân Thủ): vòng định vị thanh gọn sắc nét chỉ hướng mặt.
// - Giai 1 (Hoàng): thêm vòng răng cưa Trống Đồng ánh đồng ấm.
// - Giai 2 (Huyền): vân linh khí xoay ngược chiều quanh chân.
// - Giai 3 (Địa): trận pháp phù văn kim tử quang + 12 tinh tú bay lượn quanh người.
// - Giai 4 (Thiên): Đại Trận Đông Sơn Hoàng Kim + Màn Cực Quang Lưu Ly 7 Màu (Prismatic Iridescent Mantle) & Tinh Tú Thất Sắc!

const { yaw, pitch } = renderCfg.camera;
const _camQ = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(yaw), 0, 'YXZ'),
);

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv * 2.0 - 1.0;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uTime;',
  'uniform float uDashGlow;',
  'uniform float uGiai;',
  'varying vec2 vUv;',
  '',
  'vec3 prismatic7(float h) {',
  '  return 0.56 + 0.44 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  '',
  'void main() {',
  '  float r = length(vUv);',
  '  if (r > 1.0) discard;',
  '  float ring = exp(-pow((r - 0.68) / 0.036, 2.0));',
  '  float inner = exp(-pow((r - 0.56) / 0.018, 2.0)) * 0.45;',
  '  float ang = atan(vUv.x, vUv.y);',
  '  float arrowMask = smoothstep(0.36, 0.0, abs(ang)) * smoothstep(0.68, 0.94, r) * (1.0 - smoothstep(0.93, 0.99, r));',
  '  float tipLine = exp(-pow(abs(vUv.x) / (0.13 * (1.02 - r) + 0.012), 2.0)) * smoothstep(0.66, 0.95, vUv.y) * step(vUv.y, 0.97);',
  '  float rotA = atan(vUv.y, vUv.x) + uTime * 0.45;',
  '  float ticks = smoothstep(0.86, 0.98, abs(cos(rotA * 2.0))) * exp(-pow((r - 0.62) / 0.025, 2.0)) * 0.55;',
  '',
  '  // Họa tiết tiến hóa theo 5 Phẩm Giai',
  '  float sunTeeth = uGiai >= 0.5 ? step(0.15, sin((rotA - uTime * 0.8) * 18.0)) * exp(-pow((r - 0.78) / 0.02, 2.0)) * 0.52 : 0.0;',
  '  float spiritSwirl = uGiai >= 1.5 ? pow(0.5 + 0.5 * sin(rotA * 4.0 + r * 12.0 - uTime * 3.2), 4.0) * smoothstep(0.35, 0.65, r) * (1.0 - smoothstep(0.75, 0.92, r)) * 0.48 : 0.0;',
  '  float sunStar12 = uGiai >= 2.5 ? pow(abs(cos((rotA - uTime * 0.35) * 6.0)), 10.0) * smoothstep(0.24, 0.48, r) * (1.0 - smoothstep(0.66, 0.82, r)) * 0.62 : 0.0;',
  '  float outerCrown = uGiai >= 3.5 ? exp(-pow((r - 0.88) / 0.022, 2.0)) * (0.65 + 0.35 * sin(rotA * 8.0 + uTime * 3.0)) : 0.0;',
  '',
  '  float pulse = 0.88 + 0.12 * sin(uTime * 4.2);',
  '  float shape = (ring + inner + ticks + sunTeeth + spiritSwirl + sunStar12 + outerCrown) * pulse + max(arrowMask * 0.65, tipLine * 1.15);',
  '  float softGlow = smoothstep(0.78, 0.2, r) * (0.07 + 0.025 * uGiai);',
  '',
  '  vec3 col = mix(uPrimary, uSecondary, clamp(tipLine + ring * 0.55 + uDashGlow * 0.5, 0.0, 1.0));',
  '  if (uGiai >= 3.5) {',
  '    vec3 prism = prismatic7(rotA / 6.2831853 + r * 0.75 - uTime * 0.28);',
  '    vec3 gold = vec3(1.0, 0.86, 0.42);',
  '    col = mix(col, prism * 1.2, clamp(outerCrown + spiritSwirl + 0.38, 0.0, 0.82));',
  '    col = mix(col, gold * 1.25, clamp(sunStar12 + tipLine * 0.65, 0.0, 1.0));',
  '  } else if (uGiai >= 2.5) {',
  '    col = mix(col, vec3(0.84, 0.52, 1.0), clamp(sunStar12 * 0.85, 0.0, 0.75));',
  '  }',
  '  float alpha = clamp((shape * 0.78 + softGlow) * (1.0 + uDashGlow * 0.45), 0.0, 0.90);',
  '  if (alpha < 0.015) discard;',
  '  gl_FragColor = vec4(col * (1.12 + uDashGlow * 0.45), alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const MANTLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

// Màn lụa cực quang lưu ly 7 màu thanh mảnh bao quanh thân nhân vật ở Thiên Giai (không gây lóa mặt nhân vật)
const MANTLE_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'vec3 prismatic7(float h) {',
  '  return 0.56 + 0.44 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  float silk1 = pow(0.5 + 0.5 * sin(ang * 3.0 - y * 6.2 + uTime * 2.8), 3.0);',
  '  float silk2 = pow(0.5 + 0.5 * sin(ang * 5.0 + y * 4.5 - uTime * 2.2), 3.4);',
  '  float ribbon = exp(-abs(sin(ang * 2.0 - y * 3.8 + uTime * 2.5)) * 5.5);',
  '  float vFade = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.52, 1.0, y));',
  '  float mask = (silk1 * 0.55 + silk2 * 0.45 + ribbon * 0.85) * vFade;',
  '  float alpha = clamp(mask * 0.68 * uOpacity, 0.0, 0.74);',
  '  if (alpha < 0.008) discard;',
  '  vec3 prism = prismatic7(vUv.x * 2.4 - y * 0.85 - uTime * 0.34);',
  '  vec3 col = mix(prism * 1.15, vec3(1.0, 0.88, 0.48), silk2 * 0.32);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const STAR_VERT = [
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

const STAR_FRAG = [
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
  '  float crossRay = exp(-abs(p.x) * 10.0) * exp(-abs(p.y) * 2.0) + exp(-abs(p.y) * 10.0) * exp(-abs(p.x) * 2.0);',
  '  float core = exp(-r * r * 12.0);',
  '  float a = clamp(core * 0.9 + crossRay * 0.7, 0.0, 1.0) * vAlpha;',
  '  if (a < 0.008) discard;',
  '  vec3 tint = uPrismatic > 0.5 ? prismatic7(vHue + uTime * 0.42) : uBaseCol;',
  '  vec3 col = mix(tint, vec3(1.0, 0.96, 0.84), core * 0.7);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const STAR_COUNT = 14;
const _dummy = new THREE.Object3D();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _slopeQ = new THREE.Quaternion();
const _yawQ = new THREE.Quaternion();

export class HeroFootRing {
  constructor(scene) {
    // Nhóm gốc để main.js có thể chuyển cảnh mượt giữa Map và Làng Thát Đoài qua footRing.mesh
    this.mesh = new THREE.Group();
    this.mesh.name = 'hero_foot_aura_5giai';

    this.geo = new THREE.PlaneGeometry(2.25, 2.25);
    this.geo.rotateX(-Math.PI / 2);
    this.geo.rotateY(Math.PI);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uPrimary: { value: new THREE.Color('#d9a441') },
        uSecondary: { value: new THREE.Color('#fff2b8') },
        uTime: { value: 0 },
        uDashGlow: { value: 0 },
        uGiai: { value: 0 },
      },
    });
    this.ringMesh = new THREE.Mesh(this.geo, this.mat);
    this.ringMesh.position.y = 0.032;
    this.ringMesh.renderOrder = 28;
    this.ringMesh.frustumCulled = false;
    this.mesh.add(this.ringMesh);

    // Màn cực quang lưu ly 7 màu dành riêng cho Thiên Giai (rank 4)
    const mantleGeo = new THREE.CylinderGeometry(0.86, 0.68, 1.65, 20, 1, true);
    mantleGeo.translate(0, 0.85, 0);
    this.mantleMat = new THREE.ShaderMaterial({
      vertexShader: MANTLE_VERT,
      fragmentShader: MANTLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
    });
    this.mantleMesh = new THREE.Mesh(mantleGeo, this.mantleMat);
    this.mantleMesh.renderOrder = 26;
    this.mantleMesh.frustumCulled = false;
    this.mantleMesh.visible = false;
    this.mesh.add(this.mantleMesh);

    // Tinh tú linh khí bay quanh thân nhân vật ở Địa Giai (rank 3) & Thiên Giai (rank 4)
    const starGeo = new THREE.PlaneGeometry(0.19, 0.19);
    this.starAlphas = new Float32Array(STAR_COUNT);
    const starHues = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) starHues[i] = i / STAR_COUNT;
    starGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(this.starAlphas, 1));
    starGeo.setAttribute('aHue', new THREE.InstancedBufferAttribute(starHues, 1));
    this.starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uBaseCol: { value: new THREE.Color('#c878ff') },
        uPrismatic: { value: 0 },
        uTime: { value: 0 },
      },
    });
    this.starMesh = new THREE.InstancedMesh(starGeo, this.starMat, STAR_COUNT);
    this.starMesh.renderOrder = 29;
    this.starMesh.frustumCulled = false;
    this.starMesh.visible = false;
    this.mesh.add(this.starMesh);

    scene.add(this.mesh);
    this.lastEl = '';
    this.time = 0;
  }

  attachTo(scene) {
    if (this.mesh.parent !== scene) scene.add(this.mesh);
  }

  update(dt, player) {
    if (!player || player.dead) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = player.fade > 0.45;
    if (!this.mesh.visible) return;

    this.time += dt;
    const el = player.attackElement || player.element || 'kim';
    if (el !== this.lastEl) {
      this.lastEl = el;
      const pal = elements.palettes[el] || elements.palettes.kim;
      this.mat.uniforms.uPrimary.value.set(pal.primary);
      this.mat.uniforms.uSecondary.value.set(pal.secondary);
    }

    const giaiRank = player.equippedGiaiRank ?? 0;
    this.mat.uniforms.uTime.value = this.time;
    this.mat.uniforms.uGiai.value = giaiRank;
    this.mat.uniforms.uDashGlow.value =
      player.dashActiveT > 0 ? 1.0 : Math.max(0, this.mat.uniforms.uDashGlow.value - dt * 4);

    const ringScale = 1.0 + giaiRank * 0.055;
    this.ringMesh.scale.setScalar(ringScale);
    if (player.groundNormal) {
      _slopeQ.setFromUnitVectors(_upAxis, player.groundNormal);
      _yawQ.setFromAxisAngle(_upAxis, player.facing);
      this.ringMesh.quaternion.copy(_slopeQ).multiply(_yawQ);
    } else {
      this.ringMesh.rotation.set(0, player.facing, 0);
    }
    this.mesh.position.set(player.pos.x, player.pos.y || 0, player.pos.z);

    // Màn Cực Quang Lưu Ly 7 Màu ở Thiên Giai
    if (giaiRank >= 4) {
      this.mantleMesh.visible = true;
      this.mantleMat.uniforms.uTime.value = this.time;
      this.mantleMat.uniforms.uOpacity.value = 0.85;
      this.mantleMesh.rotation.y = -this.time * 0.55;
    } else {
      this.mantleMesh.visible = false;
    }

    // Hạt Tinh Tú bay quanh thân nhân vật ở Địa Giai (3) & Thiên Giai (4)
    if (giaiRank >= 3) {
      this.starMesh.visible = true;
      this.starMat.uniforms.uPrismatic.value = giaiRank >= 4 ? 1.0 : 0.0;
      this.starMat.uniforms.uTime.value = this.time;
      const activeN = giaiRank >= 4 ? STAR_COUNT : 8;
      for (let i = 0; i < STAR_COUNT; i++) {
        if (i >= activeN) {
          this.starAlphas[i] = 0;
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          this.starMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const cycle = (this.time * (0.34 + (i % 4) * 0.07) + i / activeN) % 1.0;
        const ang = this.time * (1.25 + (i % 3) * 0.25) * (i % 2 === 0 ? 1 : -1) + i * 1.7;
        const rad = 0.52 + 0.22 * Math.sin(cycle * Math.PI) + (i % 3) * 0.07;
        const y = 0.16 + cycle * 1.48;
        _dummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        _dummy.quaternion.copy(_camQ);
        const sc = (giaiRank >= 4 ? 1.15 : 0.88) * Math.sin(cycle * Math.PI);
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.updateMatrix();
        this.starMesh.setMatrixAt(i, _dummy.matrix);
        this.starAlphas[i] = Math.sin(cycle * Math.PI) * (giaiRank >= 4 ? 0.92 : 0.78);
      }
      this.starMesh.geometry.getAttribute('aAlpha').needsUpdate = true;
      this.starMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.starMesh.visible = false;
    }
  }
}
