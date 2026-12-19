import * as THREE from 'three';

// Mây mù (GDD 2.1): che phần map chưa khám phá. Đi tới đâu tan tới đó, bám sát cao độ địa hình 3D (heightAt).
// explored[tz*W+tx] = 0..255 (mức đã khám phá của từng ô), dùng chung cho minimap
// và cho việc "chỉ tự nhắm quái nhìn thấy được" (GDD 9.2).

const vert = [
  'varying vec3 vWorld;',
  'void main() {',
  '  vec4 wp = modelMatrix * vec4(position, 1.0);',
  '  vWorld = wp.xyz;',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}',
].join('\n');

const frag = [
  'uniform sampler2D uMask;',
  'uniform vec2 uMapSize;',
  'uniform float uTime;',
  'uniform vec3 uColorA;',
  'uniform vec3 uColorB;',
  'uniform float uCloudAlpha;',
  'varying vec3 vWorld;',
  '',
  'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float noise(vec2 p) {',
  '  vec2 i = floor(p); vec2 f = fract(p);',
  '  vec2 u = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
  '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
  '}',
  'float fbm(vec2 p) {',
  '  float v = 0.0; float a = 0.5;',
  '  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }',
  '  return v;',
  '}',
  '',
  'void main() {',
  '  vec2 uv = vWorld.xz / uMapSize;',
  '  float m = texture2D(uMask, uv).r;',
  '  float n = fbm(vWorld.xz * 0.09 + vec2(uTime * 0.03, uTime * 0.017));',
  '  float edge = smoothstep(0.05, 0.95, m + (n - 0.5) * 0.35);',
  '  float a = (1.0 - edge) * (0.9 + 0.1 * n) * uCloudAlpha;',
  '  if (a < 0.01) discard;',
  '  vec3 col = mix(uColorA, uColorB, n);',
  '  gl_FragColor = vec4(col, a);',
  '}',
].join('\n');

export class Fog {
  constructor(scene, mapView, layout, mist, cloudAlpha = 1) {
    this.map = mapView;
    this.W = mapView.W;
    this.H = mapView.H;
    this.radius = layout.revealRadius;
    this.enabled = layout.fog !== false;
    this.explored = new Uint8Array(this.W * this.H);
    this.version = 0;
    this.lastTile = '';

    this.texture = new THREE.DataTexture(this.explored, this.W, this.H, THREE.RedFormat, THREE.UnsignedByteType);
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;

    const margin = 30;
    const cx = mapView.sizeX * 0.5;
    const cz = mapView.sizeZ * 0.5;
    const geo = new THREE.PlaneGeometry(mapView.sizeX + margin * 2, mapView.sizeZ + margin * 2, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    const isCutaway = mapView.cutawayCrustY !== null && mapView.cutawayCrustY !== undefined;
    for (let i = 0; i < posAttr.count; i++) {
      const wx = cx + posAttr.getX(i);
      const wz = cz + posAttr.getZ(i);
      const gy = isCutaway
        ? mapView.cutawayCrustY + 0.18
        : (mapView.heightAt ? mapView.heightAt(wx, wz) : 0) + 0.32;
      posAttr.setY(i, gy);
    }
    geo.computeBoundingSphere();

    this.material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      uniforms: {
        uMask: { value: this.texture },
        uMapSize: { value: new THREE.Vector2(mapView.sizeX, mapView.sizeZ) },
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(mist[0]) },
        uColorB: { value: new THREE.Color(mist[1]) },
        uCloudAlpha: { value: cloudAlpha },
      },
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.set(cx, 0, cz);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 22;
    this.mesh.visible = this.enabled;
    scene.add(this.mesh);
  }

  // Mở sương mù tròn đều 360° quanh nhân vật kèm vạt mở rộng theo hướng ống kính chéo 45°;
  // khi đứng trên Gò Cao / Đài Đá (cao độ > 1.1m), tầm nhìn vén mây tự mở rộng thêm tới +28% để nhìn trọn bãi quái dưới thung lũng!
  reveal(x, z) {
    const ts = this.map.ts;
    const [ptx, ptz] = this.map.tileAt(x, z);
    const key = `${ptx},${ptz}`;
    if (key === this.lastTile) return false;
    this.lastTile = key;
    const elev = this.map.heightAt ? Math.max(0, this.map.heightAt(x, z)) : 0;
    const highViewBoost = 1 + Math.min(0.28, Math.max(0, elev - 0.85) * 0.11);
    const rT = (Math.max(this.radius, 20) * highViewBoost) / ts;
    const rFwd = (Math.max(this.radius + 10, 28) * highViewBoost) / ts;
    const span = Math.ceil(rFwd + 2);
    const invSqrt2 = Math.SQRT1_2;
    let changed = false;
    for (let dz = -span; dz <= span; dz++) {
      for (let dx = -span; dx <= span; dx++) {
        const tx = ptx + dx;
        const tz = ptz + dz;
        if (tx < 0 || tz < 0 || tx >= this.W || tz >= this.H) continue;
        const fwdProj = (-dx - dz) * invSqrt2;
        const sideProj = (dx - dz) * invSqrt2;
        const effFwd = fwdProj > 0 ? fwdProj * (rT / rFwd) : fwdProj;
        const d = Math.hypot(sideProj, effFwd);
        const v = Math.max(0, Math.min(1, (rT - d) / 1.8));
        const val = Math.round(v * 255);
        const i = tz * this.W + tx;
        if (val > this.explored[i]) {
          this.explored[i] = val;
          changed = true;
        }
      }
    }
    if (changed) {
      this.texture.needsUpdate = true;
      this.version++;
    }
    return changed;
  }

  refresh() {
    this.lastTile = '';
    this.texture.needsUpdate = true;
    this.version++;
  }

  isExploredAt(x, z) {
    if (!this.enabled) return true;
    const [tx, tz] = this.map.tileAt(x, z);
    if (tx < 0 || tz < 0 || tx >= this.W || tz >= this.H) return false;
    return this.explored[tz * this.W + tx] > 128;
  }

  reset() {
    this.explored.fill(0);
    this.refresh();
  }

  update(dt) {
    this.material.uniforms.uTime.value += dt;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
    this.mesh.removeFromParent();
  }
}
