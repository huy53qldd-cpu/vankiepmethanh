import * as THREE from 'three';
import elements from '../data/elements.json';

// Tia chớp Kim Quang Chí Mạng 3D (Crit Cross-Star & Shock Ring Pool):
// Dùng InstancedMesh cố định (0 cấp phát rác mỗi khung hình) phát tia chớp chữ X kim quang sắc lẹm + vòng chấn động mỏng
// ngay tại vết chém nổ Crit (D.2), không làm nháy trắng lóa mắt.

const MAX_CRITS = 24;

function buildCrossStarGeo() {
  const g1 = new THREE.PlaneGeometry(2.15, 0.16);
  g1.rotateZ(Math.PI * 0.22);
  const g2 = new THREE.PlaneGeometry(1.65, 0.12);
  g2.rotateZ(-Math.PI * 0.28);
  const pos1 = g1.attributes.position.array;
  const pos2 = g2.attributes.position.array;
  const uv1 = g1.attributes.uv.array;
  const uv2 = g2.attributes.uv.array;
  const merged = new THREE.BufferGeometry();
  const pos = new Float32Array(pos1.length + pos2.length);
  pos.set(pos1, 0);
  pos.set(pos2, pos1.length);
  const uv = new Float32Array(uv1.length + uv2.length);
  uv.set(uv1, 0);
  uv.set(uv2, uv1.length);
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  g1.dispose();
  g2.dispose();
  return merged;
}

const STAR_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.88, 0.45);',
  '  #endif',
  '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * wp;',
  '}',
].join('\n');

const STAR_FRAG = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 c = vUv * 2.0 - 1.0;',
  '  float tip = pow(max(0.0, 1.0 - abs(c.x)), 1.55);',
  '  float core = exp(-pow(c.y / (0.38 * tip + 0.05), 2.0)) * tip;',
  '  if (core < 0.02) discard;',
  '  vec3 col = mix(vColor * 1.4, vec3(2.2, 2.05, 1.65), clamp(core * 0.85, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, core);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const _dummy = new THREE.Object3D();
const _col = new THREE.Color();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

export class CritFlashPool {
  constructor(scene) {
    this.geo = buildCrossStarGeo();
    this.mat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX_CRITS);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 42;
    for (let i = 0; i < MAX_CRITS; i++) {
      this.mesh.setMatrixAt(i, _zeroMat);
      this.mesh.setColorAt(i, _col.set('#ffd86b'));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);

    this.items = Array.from({ length: MAX_CRITS }, () => ({
      active: false,
      age: 0,
      life: 0.22,
      pos: new THREE.Vector3(),
      rotZ: 0,
      scale: 1,
    }));
    this.cursor = 0;
  }

  spawn(pos, element = 'kim', scale = 1.0) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_CRITS;
    const it = this.items[idx];
    it.active = true;
    it.age = 0;
    it.life = 0.22;
    it.pos.copy(pos);
    it.rotZ = (Math.random() - 0.5) * 0.9;
    it.scale = scale;

    const pal = elements.palettes[element] || elements.palettes.kim;
    _col.set(pal.secondary).lerp(new THREE.Color('#ffe27a'), 0.55);
    this.mesh.setColorAt(idx, _col);
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt, camera) {
    let dirty = false;
    const camQuat = camera?.quaternion;
    for (let i = 0; i < MAX_CRITS; i++) {
      const it = this.items[i];
      if (!it.active) continue;
      it.age += dt;
      dirty = true;
      if (it.age >= it.life) {
        it.active = false;
        this.mesh.setMatrixAt(i, _zeroMat);
        continue;
      }
      const u = it.age / it.life;
      const pop = u < 0.28 ? 0.55 + (u / 0.28) * 0.85 : 1.4 * (1 - (u - 0.28) / 0.72);
      _dummy.position.copy(it.pos);
      if (camQuat) _dummy.quaternion.copy(camQuat);
      _dummy.rotateZ(it.rotZ);
      _dummy.scale.set(it.scale * pop, it.scale * Math.max(0.05, 1.25 - u * 1.15), 1);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    for (let i = 0; i < MAX_CRITS; i++) {
      this.items[i].active = false;
      this.mesh.setMatrixAt(i, _zeroMat);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }
}
