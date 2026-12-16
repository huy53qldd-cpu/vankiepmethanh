import * as THREE from 'three';
import elements from '../data/elements.json';

// HỆ THỐNG VFX NHÁT CHÉM NGUYÊN TỐ NGŨ HÀNH V2 (ĐÃ TINH CHỈNH THEO REVIEW THỰC CHIẾN Ở CỰ LY 15.1M):
// 1. Vệt lưu 3D 64-đoạn nội suy cung cực (64-Segment Polar-Arc 3D Slash Ribbons, lưu 0.48s–0.64s):
//    - Dùng NormalBlending bão hòa màu sâu (uDark -> uPrimary đậm -> viền lưỡi HDR uSecondary), triệt tiêu hoàn toàn hiện tượng cháy trắng nhạt & gãy khúc đa giác!
// 2. Hạt nguyên tố lưu lại cỡ lớn rõ nét ở 15.1m (0.36m–0.65m, giữ sáng 1.05s–1.50s, 1 InstancedMesh 768 slot):
//    - Hỏa: Đốm lửa đỏ cam rực cháy & than hồng âm ỉ lập lòe dưới đất.
//    - Kim: Tia kim khí vàng kim kéo đuôi dài nảy giòn 2 nhịp trên đá.
//    - Mộc: Lá linh quang ngọc bích viền sáng tương phản cao & bào tử lượn gió.
//    - Thủy: Giọt băng lam ngọc & vòng sóng nước nở rộng 1.25m trên mặt sàn.
//    - Thổ: Mảnh tinh thể hổ phách & đá nung đỏ rực văng lăn trên đất.
// 3. Vết chém nguyên tố khắc trên mặt sàn (NormalBlending có nền xém/băng tối + khe nứt phát sáng rộng 1.45m, lưu 1.35s).
// 4. Quầng sáng nguyên tố hắt sàn (1 InstancedMesh 24 slot bán kính 3.6m–4.8m thay cho PointLight, sáng rực mặt gạch mà tốn 0ms chi phí đèn!).

const EL_MODE = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const QUALITY_MUL = { low: 0.45, mid: 0.8, high: 1.0 };

// Bảng màu bão hòa sâu chuyên trị cháy trắng ở cự ly 15.1m
const VIVID_PAL = {
  kim: { dark: '#6e4708', pri: '#f5b82e', sec: '#fff3a8', rim: '#ffffff' },
  moc: { dark: '#054a29', pri: '#12e878', sec: '#9effc8', rim: '#e6fff0' },
  thuy: { dark: '#042e6e', pri: '#149eff', sec: '#7ce8ff', rim: '#e0fbff' },
  hoa: { dark: '#5e0800', pri: '#ff3d08', sec: '#ff9e22', rim: '#ffe89e' },
  tho: { dark: '#4a2404', pri: '#e67e12', sec: '#ffd058', rim: '#fff2b8' },
};

const MAX_RIBBONS = 8;
const RIBBON_SEGS = 64;
const MAX_PARTICLES = 768;
const MAX_SCARS = 32;
const MAX_GLOW_POOLS = 24;

// ==================== 1. SHADER VỆT KIẾM KHÍ 3D 64-ĐOẠN BÃO HÒA MÀU ====================
const RIBBON_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const RIBBON_FRAG = [
  'uniform vec3 uDark;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uRim;',
  'uniform float uMode;',
  'uniform float uAgeRatio;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  '',
  'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float noise(vec2 p) {',
  '  vec2 i = floor(p); vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),',
  '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'float fbm(vec2 p) {',
  '  float v = 0.0; float a = 0.5;',
  '  for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.15; a *= 0.5; }',
  '  return v;',
  '}',
  '',
  'void main() {',
  '  float headFade = smoothstep(0.0, 0.06, vUv.x);',
  '  float tailFade = pow(max(0.0, 1.0 - vUv.x), 0.95);',
  '  float bodyMask = smoothstep(0.02, 0.35, vUv.y) * (1.0 - smoothstep(0.94, 1.0, vUv.y));',
  '  float razorEdge = exp(-pow((vUv.y - 0.89) / 0.055, 2.0));',
  '  float innerVein = exp(-pow((vUv.y - 0.56) / 0.14, 2.0)) * 0.55;',
  '  float n = fbm(vec2(vUv.x * 8.0 - uTime * 3.8, vUv.y * 5.5 + uMode * 2.7));',
  '',
  '  float pat = 1.0;',
  '  if (uMode < 0.5) {',
  '    float lines = 0.6 + 0.4 * pow(abs(sin(vUv.y * 26.0 + vUv.x * 5.0)), 2.5);',
  '    pat = lines * (0.85 + 0.35 * n);',
  '  } else if (uMode < 1.5) {',
  '    float swirl = fbm(vec2(vUv.x * 9.5 - uTime * 4.2, vUv.y * 6.0 + sin(vUv.x * 9.0) * 0.6));',
  '    pat = 0.72 + 0.68 * swirl;',
  '  } else if (uMode < 2.5) {',
  '    float wave = 0.5 + 0.5 * sin((vUv.x * 12.0 - uTime * 5.0) + n * 4.5);',
  '    pat = 0.68 + 0.68 * wave;',
  '  } else if (uMode < 3.5) {',
  '    float flame = fbm(vec2(vUv.x * 12.0 - uTime * 7.0, vUv.y * 4.5 - uTime * 2.8));',
  '    pat = smoothstep(0.14, 0.86, flame + vUv.y * 0.44) * 1.3;',
  '  } else {',
  '    float crack = pow(1.0 - abs(n * 2.0 - 1.0), 2.4);',
  '    pat = 0.62 + 0.88 * crack;',
  '  }',
  '',
  '  float erode = smoothstep(uAgeRatio * 1.08 - 0.14, uAgeRatio * 1.08 + 0.2, n * 0.52 + tailFade * 0.62 + razorEdge * 0.3);',
  '  float alpha = headFade * tailFade * clamp(bodyMask * 0.92 + razorEdge * 0.95, 0.0, 1.0) * pat * erode * (1.0 - uAgeRatio * 0.72);',
  '  if (alpha < 0.02) discard;',
  '',
  '  // Phối màu 4 tầng: bụng vệt chém đậm màu nguyên tố (Đỏ Lửa / Xanh Lam / Ngọc Bích), chỉ mép lưỡi mới bừng sáng HDR!',
  '  vec3 col = mix(uDark, uPrimary * 1.32, clamp(vUv.y * 1.15 * pat, 0.0, 1.0));',
  '  col = mix(col, uSecondary * 1.45, clamp(innerVein * pat + razorEdge * 0.65, 0.0, 1.0));',
  '  col = mix(col, uRim * 1.85, clamp(razorEdge * (1.0 - vUv.x * 0.55) * 0.78, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, min(0.95, alpha));',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// ==================== 2. SHADER HẠT NGUYÊN TỐ LƯU LẠI & TÓE TRÚNG ĐÒN (RÕ NÉT Ở 15.1M) ====================
const PARTICLE_VERT = [
  'attribute vec4 aMeta;', // x: mode (0..4), y: progress (0..1), z: seed, w: grounded (0..1)
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec4 vMeta;',
  'void main() {',
  '  vUv = uv * 2.0 - 1.0;',
  '  vMeta = aMeta;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.45, 0.1);',
  '  #endif',
  '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * wp;',
  '}',
].join('\n');

const PARTICLE_FRAG = [
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec4 vMeta;',
  'void main() {',
  '  float mode = vMeta.x;',
  '  float prog = vMeta.y;',
  '  float seed = vMeta.z;',
  '  float grounded = vMeta.w;',
  '  vec2 p = vUv;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '',
  '  float shape = 0.0;',
  '  float coreHot = 0.0;',
  '  if (mode < 0.5) {',
  '    // KIM: Tia kim khí hình thoi 4 cánh sắc lẹm',
  '    float diamond = 1.0 - (abs(p.x) * 0.78 + abs(p.y) * 1.35);',
  '    float glint = exp(-abs(p.y) * 8.5) * (1.0 - abs(p.x));',
  '    shape = clamp(smoothstep(0.0, 0.42, diamond) + glint * 0.95, 0.0, 1.0);',
  '    coreHot = exp(-r * r * 9.0);',
  '  } else if (mode < 1.5) {',
  '    // MỘC: Cánh lá linh quang xanh ngọc có viền sáng & gân lá rõ nét trên nền rêu',
  '    if (seed > 0.35) {',
  '      float leafW = (1.0 - p.x * p.x) * 0.56;',
  '      float leaf = smoothstep(leafW, leafW * 0.18, abs(p.y)) * step(abs(p.x), 0.96);',
  '      float vein = exp(-abs(p.y) * 14.0) * (1.0 - abs(p.x));',
  '      shape = clamp(leaf * 0.95 + vein * 0.85, 0.0, 1.0);',
  '      coreHot = vein * 0.85;',
  '    } else {',
  '      shape = exp(-r * r * 3.2);',
  '      coreHot = exp(-r * r * 10.0);',
  '    }',
  '  } else if (mode < 2.5) {',
  '    // THỦY: Giọt băng lam ngọc & vòng sóng nước kép khi chạm mặt sàn',
  '    float ring1 = exp(-pow((r - mix(0.36, 0.82, grounded)) / 0.12, 2.0));',
  '    float ring2 = grounded * exp(-pow((r - 0.46) / 0.09, 2.0)) * 0.75;',
  '    float drop = exp(-r * r * 4.2);',
  '    shape = clamp(mix(drop + ring1 * 0.5, ring1 * 1.2 + ring2 + drop * 0.3, grounded), 0.0, 1.0);',
  '    coreHot = exp(-length(p - vec2(-0.16, 0.16)) * 5.0) * 0.75;',
  '  } else if (mode < 3.5) {',
  '    // HỎA: Ngọn tàn lửa đỏ cam & đốm than hồng đập nhịp lập lòe trên sàn đá',
  '    vec2 fp = vec2(p.x * (1.0 + 0.42 * p.y), p.y);',
  '    float ember = exp(-dot(fp, fp) * 3.1);',
  '    float flick = 0.74 + 0.26 * sin(uTime * 24.0 + seed * 61.0);',
  '    shape = ember * flick;',
  '    coreHot = exp(-r * r * 9.5) * flick;',
  '  } else {',
  '    // THỔ: Mảnh tinh thể hổ phách đa diện góc cạnh phát sáng mạch dung nham',
  '    float hex = max(abs(p.x) * 0.866 + abs(p.y) * 0.5, abs(p.y));',
  '    float shard = smoothstep(0.88, 0.48, hex);',
  '    float seam = exp(-abs(p.x * 0.68 - p.y * 0.72) * 9.0) * shard;',
  '    shape = shard;',
  '    coreHot = seam * 0.9 + exp(-r * r * 8.0) * 0.45;',
  '  }',
  '',
  '  // Giữ độ rực rỡ 100% suốt 65% đầu vòng đời (0.8s–1.1s), sau đó mới lụi dần mượt mà!',
  '  float appear = smoothstep(0.0, 0.06, prog);',
  '  float holdFade = 1.0 - smoothstep(0.62, 1.0, prog);',
  '  float alpha = shape * appear * holdFade;',
  '  if (alpha < 0.02) discard;',
  '  vec3 col = mix(vColor * 1.38, vec3(2.1, 1.92, 1.45), clamp(coreHot * 0.62, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, min(0.98, alpha));',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// ==================== 3. SHADER VẾT CHÉM NGUYÊN TỐ KHẮC TRÊN SÀN (CÓ NỀN TƯƠNG PHẢN CAO) ====================
const SCAR_VERT = [
  'attribute vec2 aScarMeta;', // x: mode, y: progress
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec2 vMeta;',
  'void main() {',
  '  vUv = uv * 2.0 - 1.0;',
  '  vMeta = aScarMeta;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0, 0.4, 0.1);',
  '  #endif',
  '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * modelViewMatrix * wp;',
  '}',
].join('\n');

const SCAR_FRAG = [
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying vec2 vMeta;',
  'void main() {',
  '  float mode = vMeta.x;',
  '  float prog = vMeta.y;',
  '  float bendY = vUv.y + (vUv.x * vUv.x - 0.36) * 0.34;',
  '  float lenMask = 1.0 - smoothstep(0.42, 0.98, abs(vUv.x));',
  '  // Nền vệt xém đen / nứt đá tạo độ tương phản rõ nét trên gạch ở cự ly 15.1m + khe nguyên tố phát sáng ở tâm!',
  '  float bed = exp(-abs(bendY) * 3.4) * lenMask;',
  '  float coreLine = exp(-abs(bendY) * 7.2) * lenMask;',
  '  float crackle = 0.72 + 0.28 * sin(vUv.x * 16.0 + uTime * 11.0 + mode * 2.0);',
  '  float holdFade = 1.0 - smoothstep(0.52, 1.0, prog);',
  '  float alpha = clamp(bed * 0.68 + coreLine * 0.95, 0.0, 0.95) * holdFade;',
  '  if (alpha < 0.015) discard;',
  '  vec3 darkBed = vColor * 0.14;',
  '  vec3 hotSeam = mix(vColor * 1.55, vec3(2.1, 1.85, 1.3), clamp(coreLine * 0.55, 0.0, 1.0)) * crackle;',
  '  vec3 col = mix(darkBed, hotSeam, clamp(coreLine * 1.25, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// ==================== 4. SHADER QUẦNG SÁNG NGUYÊN TỐ HẮT SÀN (0 CHI PHÍ POINTLIGHT!) ====================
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
  '  float falloff = pow(max(0.0, 1.0 - r), 2.1);',
  '  float a = falloff * vAlpha;',
  '  if (a < 0.008) discard;',
  '  gl_FragColor = vec4(vColor * 1.45, a);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const _dummy = new THREE.Object3D();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _col = new THREE.Color();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _camQ = new THREE.Quaternion();
const _flatQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

// Nội suy điểm theo cung trụ tròn quanh tâm nhân vật để vệt kiếm cong mượt tuyệt đối dù vung cực nhanh
function polarArcLerp(pivot, pA, pB, k, out) {
  const dxA = pA.x - pivot.x;
  const dzA = pA.z - pivot.z;
  const dxB = pB.x - pivot.x;
  const dzB = pB.z - pivot.z;
  const rA = Math.hypot(dxA, dzA);
  const rB = Math.hypot(dxB, dzB);
  if (rA < 0.05 || rB < 0.05) return out.lerpVectors(pA, pB, k);
  const a0 = Math.atan2(dxA, dzA);
  let da = Math.atan2(dxB, dzB) - a0;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  const ang = a0 + da * k;
  const rad = rA + (rB - rA) * k;
  const y = pA.y + (pB.y - pA.y) * k;
  return out.set(pivot.x + Math.sin(ang) * rad, y, pivot.z + Math.cos(ang) * rad);
}

export class ElementalWakePool {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'elemental_wake_vfx';
    scene.add(this.group);
    this.time = 0;
    this.quality = 'mid';

    // --- A. Pool 8 dải Vệt kiếm khí 3D (64 đoạn mịn, NormalBlending màu nguyên tố bão hòa sâu) ---
    this.ribbons = [];
    this.ribbonCursor = 0;
    this.activeRibbon = null;
    for (let i = 0; i < MAX_RIBBONS; i++) {
      const geo = new THREE.BufferGeometry();
      const posArr = new Float32Array(RIBBON_SEGS * 2 * 3);
      const uvArr = new Float32Array(RIBBON_SEGS * 2 * 2);
      const indices = [];
      for (let s = 0; s < RIBBON_SEGS; s++) {
        const u = s / (RIBBON_SEGS - 1);
        uvArr[s * 4 + 0] = u;
        uvArr[s * 4 + 1] = 0;
        uvArr[s * 4 + 2] = u;
        uvArr[s * 4 + 3] = 1;
        if (s < RIBBON_SEGS - 1) {
          const k = s * 2;
          indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      geo.setIndex(indices);

      const mat = new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERT,
        fragmentShader: RIBBON_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uDark: { value: new THREE.Color('#5e0800') },
          uPrimary: { value: new THREE.Color('#ff3d08') },
          uSecondary: { value: new THREE.Color('#ff9e22') },
          uRim: { value: new THREE.Color('#ffe89e') },
          uMode: { value: 0 },
          uAgeRatio: { value: 0 },
          uTime: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 32;
      this.group.add(mesh);
      this.ribbons.push({
        mesh,
        geo,
        mat,
        knots: [],
        pivot: new THREE.Vector3(),
        recordingT: 0,
        fadeAge: 0,
        fadeLife: 0.54,
        active: false,
        element: 'kim',
        emitAcc: 0,
      });
    }

    // --- B. Pool 1 InstancedMesh (768 Hạt nguyên tố lưu lại + Tóe trúng đòn) ---
    this.partGeo = new THREE.PlaneGeometry(1, 1);
    this.partMeta = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 4), 4);
    this.partMeta.setUsage(THREE.DynamicDrawUsage);
    this.partGeo.setAttribute('aMeta', this.partMeta);
    this.partMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
    });
    this.partMesh = new THREE.InstancedMesh(this.partGeo, this.partMat, MAX_PARTICLES);
    this.partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.partMesh.frustumCulled = false;
    this.partMesh.renderOrder = 34;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.partMesh.setMatrixAt(i, _zeroMat);
      this.partMesh.setColorAt(i, _col.set('#ffd27a'));
    }
    this.partMesh.instanceMatrix.needsUpdate = true;
    this.partMesh.instanceColor.needsUpdate = true;
    this.group.add(this.partMesh);

    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      mode: 0,
      age: 0,
      life: 1.2,
      seed: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.42,
      stretch: 1.0,
      rot: 0,
      spin: 0,
      grounded: 0,
      bounces: 0,
    }));
    this.partCursor = 0;

    // --- C. Pool 1 InstancedMesh (32 Vết chém nguyên tố khắc trên mặt sàn) ---
    this.scarGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.scarMeta = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SCARS * 2), 2);
    this.scarMeta.setUsage(THREE.DynamicDrawUsage);
    this.scarGeo.setAttribute('aScarMeta', this.scarMeta);
    this.scarMat = new THREE.ShaderMaterial({
      vertexShader: SCAR_VERT,
      fragmentShader: SCAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
    });
    this.scarMesh = new THREE.InstancedMesh(this.scarGeo, this.scarMat, MAX_SCARS);
    this.scarMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scarMesh.frustumCulled = false;
    this.scarMesh.renderOrder = 16;
    for (let i = 0; i < MAX_SCARS; i++) {
      this.scarMesh.setMatrixAt(i, _zeroMat);
      this.scarMesh.setColorAt(i, _col.set('#ff4d12'));
    }
    this.scarMesh.instanceMatrix.needsUpdate = true;
    this.scarMesh.instanceColor.needsUpdate = true;
    this.group.add(this.scarMesh);

    this.scars = Array.from({ length: MAX_SCARS }, () => ({
      active: false,
      mode: 0,
      age: 0,
      life: 1.32,
      x: 0,
      z: 0,
      yaw: 0,
      len: 2.8,
      wid: 1.45,
    }));
    this.scarCursor = 0;

    // --- D. Pool 1 InstancedMesh (24 Quầng sáng nguyên tố hắt sàn 3.8m–4.8m — 0ms chi phí đèn!) ---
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
      z: 0,
      radius: 3.8,
      peak: 0.55,
    }));
    this.poolCursor = 0;
  }

  flashFloorPool(x, z, element, radius = 3.8, peak = 0.58, life = 0.52) {
    const idx = this.poolCursor;
    this.poolCursor = (this.poolCursor + 1) % MAX_GLOW_POOLS;
    const g = this.glowPools[idx];
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;
    g.active = true;
    g.age = 0;
    g.life = life;
    g.x = x;
    g.z = z;
    g.radius = radius;
    g.peak = peak;
    _col.set(vp.pri);
    this.poolMesh.setColorAt(idx, _col);
    this.poolMesh.instanceColor.needsUpdate = true;
  }

  spawnScar(x, z, yaw, len, wid, element = 'kim', life = 1.35) {
    const idx = this.scarCursor;
    this.scarCursor = (this.scarCursor + 1) % MAX_SCARS;
    const s = this.scars[idx];
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;
    s.active = true;
    s.mode = EL_MODE[element] ?? 0;
    s.age = 0;
    s.life = life;
    s.x = x;
    s.z = z;
    s.yaw = yaw;
    s.len = len;
    s.wid = wid;

    _col.set(vp.pri).lerp(new THREE.Color(vp.sec), 0.28);
    this.scarMesh.setColorAt(idx, _col);
    this.scarMesh.instanceColor.needsUpdate = true;
  }

  emitParticle({ x, y, z, vx, vy, vz, element = 'kim', size = 0.42, stretch = 1.0, life = 1.25 }) {
    const idx = this.partCursor;
    this.partCursor = (this.partCursor + 1) % MAX_PARTICLES;
    const p = this.particles[idx];
    const mode = EL_MODE[element] ?? 0;
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;

    p.active = true;
    p.mode = mode;
    p.age = 0;
    p.life = life;
    p.seed = Math.random();
    p.x = x;
    p.y = Math.max(0.05, y);
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.size = size;
    p.stretch = stretch;
    p.rot = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * (mode === 1 ? 6.5 : 9.5);
    p.grounded = 0;
    p.bounces = 0;

    _col.set(vp.pri).lerp(new THREE.Color(vp.sec), Math.random() * 0.45);
    this.partMesh.setColorAt(idx, _col);
    this.partMesh.instanceColor.needsUpdate = true;
  }

  beginSwing({ player, dir, element = 'kim', range = 2.4, angleDeg = 120, swing = 1, duration = 0.24, isFinisher = false, isRanged = false }) {
    const qMul = QUALITY_MUL[this.quality] ?? 0.8;
    const vp = VIVID_PAL[element] || VIVID_PAL.kim;
    const mode = EL_MODE[element] ?? 0;
    const yaw = Math.atan2(dir.x, dir.z);

    // 1. Dải Vệt kiếm khí 3D 64 đoạn mịn bám theo vũ khí thật
    if (!isRanged) {
      const r = this.ribbons[this.ribbonCursor];
      this.ribbonCursor = (this.ribbonCursor + 1) % MAX_RIBBONS;
      r.knots.length = 0;
      r.pivot.copy(player.pos);
      r.recordingT = Math.max(0.18, Math.min(0.38, duration));
      r.fadeAge = 0;
      r.fadeLife = isFinisher ? 0.64 : 0.52;
      r.active = true;
      r.element = element;
      r.emitAcc = 0;
      r.mat.uniforms.uDark.value.set(vp.dark);
      r.mat.uniforms.uPrimary.value.set(vp.pri);
      r.mat.uniforms.uSecondary.value.set(vp.sec);
      r.mat.uniforms.uRim.value.set(vp.rim);
      r.mat.uniforms.uMode.value = mode;
      r.mat.uniforms.uAgeRatio.value = 0;
      r.mesh.visible = false;
      this.activeRibbon = r;
    }

    // 2. Vết chém nguyên tố khắc trên mặt sàn + Quầng sáng hắt sàn rộng 4.2m!
    const scarDist = isRanged ? Math.min(3.4, range * 0.48) : range * 0.75;
    const sx = player.pos.x + dir.x * scarDist;
    const sz = player.pos.z + dir.z * scarDist;
    // Xoay ngang vuông góc hướng chém để vết chém trải dài dọc cung lưỡi kiếm
    this.spawnScar(
      sx,
      sz,
      yaw + (isRanged ? 0 : Math.PI * 0.5),
      isRanged ? 3.2 : Math.max(2.9, range * (isFinisher ? 1.55 : 1.25)),
      isFinisher ? 1.85 : 1.42,
      element,
      isFinisher ? 1.55 : 1.32,
    );
    this.flashFloorPool(sx, sz, element, isFinisher ? 4.8 : 3.7, isFinisher ? 0.62 : 0.46, 0.55);

    // 3. Hạt nguyên tố tàn dư cỡ lớn rõ nét ở 15.1m (0.36m–0.62m), lưu lại 1.05s–1.55s!
    const baseCount = isFinisher ? 26 : isRanged ? 16 : 18;
    const count = Math.max(6, Math.round(baseCount * qMul));
    const halfRad = THREE.MathUtils.degToRad(isRanged ? 22 : Math.min(165, Math.max(55, angleDeg))) * 0.5;

    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5;
      let px, py, pz, tx, tz;
      if (isRanged) {
        const d = 0.9 + u * Math.min(6.8, range * 0.85);
        const spread = (Math.random() - 0.5) * 0.7;
        px = player.pos.x + dir.x * d - dir.z * spread;
        pz = player.pos.z + dir.z * d + dir.x * spread;
        py = 0.85 + (Math.random() - 0.5) * 0.45;
        tx = dir.x;
        tz = dir.z;
      } else {
        const theta = yaw + (-halfRad + u * halfRad * 2) * (swing || 1);
        const rad = range * (0.55 + 0.46 * Math.random());
        px = player.pos.x + Math.sin(theta) * rad;
        pz = player.pos.z + Math.cos(theta) * rad;
        py = 0.42 + Math.random() * 0.95;
        tx = Math.cos(theta) * (swing || 1);
        tz = -Math.sin(theta) * (swing || 1);
      }

      const spd = 1.2 + Math.random() * 2.8;
      const upVel =
        mode === 3
          ? 0.9 + Math.random() * 1.8
          : mode === 1
            ? 0.4 + Math.random() * 1.0
            : mode === 0
              ? 1.0 + Math.random() * 2.4
              : 0.6 + Math.random() * 1.6;

      const baseSize = mode === 1 ? 0.48 : mode === 3 ? 0.44 : mode === 2 ? 0.46 : 0.38;
      this.emitParticle({
        x: px,
        y: py,
        z: pz,
        vx: tx * spd + (Math.random() - 0.5) * 1.4,
        vy: (Math.random() < 0.48 ? -0.9 : 1) * upVel,
        vz: tz * spd + (Math.random() - 0.5) * 1.4,
        element,
        size: baseSize * (0.82 + Math.random() * 0.52) * (isFinisher ? 1.22 : 1),
        stretch: mode === 0 ? 2.4 : mode === 3 ? 1.35 : 1.15,
        life: 1.05 + Math.random() * 0.52,
      });
    }
  }

  // C.2: Tóe bùng nguyên tố rực rỡ ngay trên thân mục tiêu bị đánh + Quầng sáng nguyên tố hắt sàn 4.4m!
  spawnHitBurst(hitPos, dir, element = 'kim', isCrit = false) {
    const qMul = QUALITY_MUL[this.quality] ?? 0.8;
    const mode = EL_MODE[element] ?? 0;
    const count = Math.max(8, Math.round((isCrit ? 32 : 20) * qMul));

    this.flashFloorPool(hitPos.x, hitPos.z, element, isCrit ? 5.2 : 4.1, isCrit ? 0.78 : 0.58, isCrit ? 0.62 : 0.48);
    this.spawnScar(
      hitPos.x + dir.x * 0.25,
      hitPos.z + dir.z * 0.25,
      Math.atan2(dir.x, dir.z) + (Math.random() - 0.5) * 0.8,
      isCrit ? 3.1 : 2.35,
      isCrit ? 1.7 : 1.3,
      element,
      1.28,
    );

    for (let i = 0; i < count; i++) {
      const ang = Math.atan2(dir.x, dir.z) + (Math.random() - 0.5) * 2.7;
      const spd = (2.4 + Math.random() * 5.4) * (isCrit ? 1.25 : 1.0);
      const vy =
        mode === 3
          ? 1.8 + Math.random() * 3.8
          : mode === 0
            ? 1.5 + Math.random() * 4.4
            : mode === 1
              ? 1.1 + Math.random() * 2.8
              : 1.5 + Math.random() * 3.6;

      const baseSize = mode === 1 ? 0.5 : mode === 3 ? 0.48 : 0.42;
      this.emitParticle({
        x: hitPos.x + (Math.random() - 0.5) * 0.42,
        y: hitPos.y + (Math.random() - 0.5) * 0.36,
        z: hitPos.z + (Math.random() - 0.5) * 0.42,
        vx: Math.sin(ang) * spd,
        vy,
        vz: Math.cos(ang) * spd,
        element,
        size: baseSize * (isCrit ? 1.28 : 1.0) * (0.78 + Math.random() * 0.55),
        stretch: mode === 0 ? 2.8 : mode === 3 ? 1.5 : 1.18,
        life: 0.98 + Math.random() * 0.55,
      });
    }
  }

  sampleWeaponBlade(dt, playerModel, playerPos) {
    const r = this.activeRibbon;
    if (!r || !r.active) return;
    if (r.recordingT <= 0) {
      this.activeRibbon = null;
      return;
    }
    r.recordingT -= dt;
    if (playerPos) r.pivot.copy(playerPos);
    if (!playerModel?.bladeSegment?.(_p0, _p1)) return;

    // Mở rộng bề bản dải kiếm khí (từ sát tay cầm ra vượt mũi vũ khí 18%) để dải 3D dày, hùng tráng ở 15.1m!
    const dirBlade = _tan.subVectors(_p1, _p0);
    const bladeLen = dirBlade.length();
    if (bladeLen > 0.05) {
      dirBlade.divideScalar(bladeLen);
      _p0.addScaledVector(dirBlade, -bladeLen * 0.25);
      _p1.addScaledVector(dirBlade, bladeLen * 0.22);
    }

    const last = r.knots[0];
    if (!last || last.b.distanceToSquared(_p1) > 0.002) {
      if (last) {
        // Chia nhỏ 7 mốc nội suy theo CUNG TRÒN CỰC (polarArcLerp) quanh nhân vật -> cong mịn 64 đoạn, 0 gãy khúc!
        const steps = 6;
        for (let s = 1; s < steps; s++) {
          const k = s / steps;
          r.knots.unshift({
            a: polarArcLerp(r.pivot, last.a, _p0, k, new THREE.Vector3()),
            b: polarArcLerp(r.pivot, last.b, _p1, k, new THREE.Vector3()),
          });
        }
      }
      r.knots.unshift({ a: _p0.clone(), b: _p1.clone() });
      if (r.knots.length > RIBBON_SEGS) r.knots.length = RIBBON_SEGS;
      this.rebuildRibbonGeometry(r);

      r.emitAcc += dt;
      if (r.emitAcc >= 0.022) {
        r.emitAcc = 0;
        _mid.lerpVectors(_p0, _p1, 0.82);
        _tan.subVectors(_p1, last ? last.b : _p0).normalize();
        this.emitParticle({
          x: _mid.x + (Math.random() - 0.5) * 0.16,
          y: _mid.y + (Math.random() - 0.5) * 0.16,
          z: _mid.z + (Math.random() - 0.5) * 0.16,
          vx: _tan.x * 2.1 + (Math.random() - 0.5) * 1.1,
          vy: (r.element === 'hoa' ? 1.4 : 0.25) + (Math.random() - 0.5) * 1.2,
          vz: _tan.z * 2.1 + (Math.random() - 0.5) * 1.1,
          element: r.element,
          size: 0.38 + Math.random() * 0.18,
          stretch: r.element === 'kim' ? 2.4 : 1.25,
          life: 1.05 + Math.random() * 0.45,
        });
      }
    }
  }

  rebuildRibbonGeometry(r) {
    const n = r.knots.length;
    if (n < 2) {
      r.mesh.visible = false;
      return;
    }
    const pos = r.geo.attributes.position;
    for (let s = 0; s < RIBBON_SEGS; s++) {
      const fIdx = (s / (RIBBON_SEGS - 1)) * (n - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(n - 1, i0 + 1);
      const t = fIdx - i0;
      const k0 = r.knots[i0];
      const k1 = r.knots[i1];
      pos.setXYZ(
        s * 2,
        k0.a.x + (k1.a.x - k0.a.x) * t,
        k0.a.y + (k1.a.y - k0.a.y) * t,
        k0.a.z + (k1.a.z - k0.a.z) * t,
      );
      pos.setXYZ(
        s * 2 + 1,
        k0.b.x + (k1.b.x - k0.b.x) * t,
        k0.b.y + (k1.b.y - k0.b.y) * t,
        k0.b.z + (k1.b.z - k0.b.z) * t,
      );
    }
    pos.needsUpdate = true;
    r.mesh.visible = true;
  }

  update(dt, camera, quality = 'mid', playerModel = null, playerPos = null) {
    this.quality = quality || 'mid';
    this.time += dt;
    this.partMat.uniforms.uTime.value = this.time;
    this.scarMat.uniforms.uTime.value = this.time;

    if (playerModel) this.sampleWeaponBlade(dt, playerModel, playerPos);

    for (const r of this.ribbons) {
      if (!r.active) continue;
      r.mat.uniforms.uTime.value = this.time;
      if (r.recordingT <= 0) {
        r.fadeAge += dt;
        if (r.fadeAge >= r.fadeLife) {
          r.active = false;
          r.mesh.visible = false;
          continue;
        }
        r.mat.uniforms.uAgeRatio.value = r.fadeAge / r.fadeLife;
      } else {
        r.mat.uniforms.uAgeRatio.value = 0.03;
      }
    }

    if (camera) _camQ.copy(camera.quaternion);
    let partDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      partDirty = true;
      if (p.age >= p.life) {
        p.active = false;
        this.partMesh.setMatrixAt(i, _zeroMat);
        continue;
      }

      const u = p.age / p.life;
      if (p.mode === 3) {
        if (p.seed > 0.5) {
          p.vy += 1.25 * dt;
          p.vx += Math.sin(this.time * 8.5 + p.seed * 31) * 3.4 * dt;
          p.vz += Math.cos(this.time * 7.8 + p.seed * 27) * 3.4 * dt;
          p.vx *= 1 - 1.8 * dt;
          p.vz *= 1 - 1.8 * dt;
        } else {
          p.vy -= 6.2 * dt;
          p.vx *= 1 - 2.5 * dt;
          p.vz *= 1 - 2.5 * dt;
        }
      } else if (p.mode === 1) {
        p.vy -= 1.25 * dt;
        p.vx += Math.cos(this.time * 5.2 + p.seed * 20) * 2.5 * dt;
        p.vz += Math.sin(this.time * 5.2 + p.seed * 20) * 2.5 * dt;
        p.vx *= 1 - 2.1 * dt;
        p.vz *= 1 - 2.1 * dt;
      } else if (p.mode === 0) {
        p.vy -= 11.2 * dt;
        p.vx *= 1 - 1.8 * dt;
        p.vz *= 1 - 1.8 * dt;
      } else if (p.mode === 2) {
        p.vy -= 7.8 * dt;
        p.vx *= 1 - 2.2 * dt;
        p.vz *= 1 - 2.2 * dt;
      } else {
        p.vy -= 12.8 * dt;
        p.vx *= 1 - 2.4 * dt;
        p.vz *= 1 - 2.4 * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt * (1 - p.grounded * 0.85);

      if (p.y <= 0.042) {
        p.y = 0.042;
        if (p.mode === 0 && p.bounces < 2 && Math.abs(p.vy) > 0.8) {
          p.vy = -p.vy * 0.54;
          p.bounces++;
        } else if (p.mode === 4 && p.bounces < 1 && Math.abs(p.vy) > 1.0) {
          p.vy = -p.vy * 0.34;
          p.bounces++;
        } else {
          p.vy = 0;
          p.vx *= 0.82;
          p.vz *= 0.82;
          p.grounded = Math.min(1, p.grounded + dt * 9);
        }
      }

      _dummy.position.set(p.x, p.y, p.z);
      if (p.grounded > 0.65 && (p.mode === 2 || p.mode === 1 || p.mode === 3)) {
        _dummy.quaternion.copy(_flatQ);
        _dummy.rotateZ(p.rot);
      } else {
        _dummy.quaternion.copy(_camQ);
        _dummy.rotateZ(p.rot);
      }
      const grow = p.mode === 2 && p.grounded > 0.45 ? 1 + p.grounded * 1.45 : 1;
      _dummy.scale.set(p.size * p.stretch * grow, p.size * grow, 1);
      _dummy.updateMatrix();
      this.partMesh.setMatrixAt(i, _dummy.matrix);
      this.partMeta.setXYZW(i, p.mode, u, p.seed, p.grounded);
    }
    if (partDirty) {
      this.partMesh.instanceMatrix.needsUpdate = true;
      this.partMeta.needsUpdate = true;
    }

    let scarDirty = false;
    for (let i = 0; i < MAX_SCARS; i++) {
      const s = this.scars[i];
      if (!s.active) continue;
      s.age += dt;
      scarDirty = true;
      if (s.age >= s.life) {
        s.active = false;
        this.scarMesh.setMatrixAt(i, _zeroMat);
        continue;
      }
      const u = s.age / s.life;
      _dummy.position.set(s.x, 0.038, s.z);
      _dummy.rotation.set(0, s.yaw, 0);
      _dummy.scale.set(s.len * (0.94 + 0.1 * u), 1, s.wid * (1 - 0.18 * u));
      _dummy.updateMatrix();
      this.scarMesh.setMatrixAt(i, _dummy.matrix);
      this.scarMeta.setXY(i, s.mode, u);
    }
    if (scarDirty) {
      this.scarMesh.instanceMatrix.needsUpdate = true;
      this.scarMeta.needsUpdate = true;
    }

    let poolDirty = false;
    for (let i = 0; i < MAX_GLOW_POOLS; i++) {
      const g = this.glowPools[i];
      if (!g.active) continue;
      g.age += dt;
      poolDirty = true;
      if (g.age >= g.life) {
        g.active = false;
        this.poolMesh.setMatrixAt(i, _zeroMat);
        this.poolAlpha.setX(i, 0);
        continue;
      }
      const k = 1 - g.age / g.life;
      _dummy.position.set(g.x, 0.034, g.z);
      _dummy.rotation.set(0, 0, 0);
      const rNow = g.radius * (0.88 + (1 - k) * 0.24);
      _dummy.scale.set(rNow * 2, 1, rNow * 2);
      _dummy.updateMatrix();
      this.poolMesh.setMatrixAt(i, _dummy.matrix);
      this.poolAlpha.setX(i, g.peak * k * k);
    }
    if (poolDirty) {
      this.poolMesh.instanceMatrix.needsUpdate = true;
      this.poolAlpha.needsUpdate = true;
    }
  }

  clear() {
    this.activeRibbon = null;
    for (const r of this.ribbons) {
      r.active = false;
      r.mesh.visible = false;
      r.knots.length = 0;
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles[i].active = false;
      this.partMesh.setMatrixAt(i, _zeroMat);
    }
    this.partMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_SCARS; i++) {
      this.scars[i].active = false;
      this.scarMesh.setMatrixAt(i, _zeroMat);
    }
    this.scarMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_GLOW_POOLS; i++) {
      this.glowPools[i].active = false;
      this.poolMesh.setMatrixAt(i, _zeroMat);
      this.poolAlpha.setX(i, 0);
    }
    this.poolMesh.instanceMatrix.needsUpdate = true;
    this.poolAlpha.needsUpdate = true;
  }

  dispose() {
    this.clear();
    for (const r of this.ribbons) {
      r.geo.dispose();
      r.mat.dispose();
    }
    this.partGeo.dispose();
    this.partMat.dispose();
    this.scarGeo.dispose();
    this.scarMat.dispose();
    this.poolGeo.dispose();
    this.poolMat.dispose();
    this.group.removeFromParent();
  }
}
