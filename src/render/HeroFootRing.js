import * as THREE from 'three';
import elements from '../data/elements.json';

// Vòng định vị nguyên tố dưới chân nhân vật (theo chuẩn Video mẫu 1 ở cự ly camera 15.1m):
// Vòng sáng mỏng tinh tế + mũi nhọn hướng mặt (+Z local = hướng nhân vật đang nhìn) giúp đọc vị trí chân và hướng né thảm đỏ cực chuẩn.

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
  'varying vec2 vUv;',
  'void main() {',
  '  float r = length(vUv);',
  '  if (r > 1.0) discard;',
  '  // Vành tròn mảnh chính + hào quang mềm bên trong',
  '  float ring = exp(-pow((r - 0.68) / 0.038, 2.0));',
  '  float inner = exp(-pow((r - 0.56) / 0.018, 2.0)) * 0.45;',
  '  // Mũi nhọn chỉ hướng trước mặt (+Y của mặt phẳng sau khi xoay ngang = +Z của nhân vật)',
  '  float ang = atan(vUv.x, vUv.y);',
  '  float arrowMask = smoothstep(0.36, 0.0, abs(ang)) * smoothstep(0.68, 0.94, r) * (1.0 - smoothstep(0.93, 0.99, r));',
  '  float tipLine = exp(-pow(abs(vUv.x) / (0.13 * (1.02 - r) + 0.012), 2.0)) * smoothstep(0.66, 0.95, vUv.y) * step(vUv.y, 0.97);',
  '  // Họa tiết 4 khấc Đông Sơn quay chậm',
  '  float rotA = atan(vUv.y, vUv.x) + uTime * 0.45;',
  '  float ticks = smoothstep(0.86, 0.98, abs(cos(rotA * 2.0))) * exp(-pow((r - 0.62) / 0.025, 2.0)) * 0.55;',
  '  float pulse = 0.88 + 0.12 * sin(uTime * 4.2);',
  '  float shape = (ring + inner + ticks) * pulse + max(arrowMask * 0.65, tipLine * 1.15);',
  '  float softGlow = smoothstep(0.75, 0.2, r) * 0.08;',
  '  vec3 col = mix(uPrimary, uSecondary, clamp(tipLine + ring * 0.55 + uDashGlow * 0.5, 0.0, 1.0));',
  '  float alpha = clamp((shape * 0.78 + softGlow) * (1.0 + uDashGlow * 0.45), 0.0, 0.92);',
  '  if (alpha < 0.015) discard;',
  '  gl_FragColor = vec4(col * (1.15 + uDashGlow * 0.5), alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

export class HeroFootRing {
  constructor(scene) {
    this.geo = new THREE.PlaneGeometry(2.15, 2.15);
    // Sau khi xoay -PI/2 quanh X: local +Y của Plane thành -Z; xoay thêm PI quanh Z để +Y chỉ đúng +Z (mặt trước nhân vật)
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
      },
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.renderOrder = 28;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.lastEl = '';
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
    const el = player.attackElement || player.element || 'kim';
    if (el !== this.lastEl) {
      this.lastEl = el;
      const pal = elements.palettes[el] || elements.palettes.kim;
      this.mat.uniforms.uPrimary.value.set(pal.primary);
      this.mat.uniforms.uSecondary.value.set(pal.secondary);
    }
    this.mat.uniforms.uTime.value += dt;
    this.mat.uniforms.uDashGlow.value = player.dashActiveT > 0 ? 1.0 : Math.max(0, this.mat.uniforms.uDashGlow.value - dt * 4);
    this.mesh.position.set(player.pos.x, 0.032, player.pos.z);
    this.mesh.rotation.y = player.facing;
  }
}
