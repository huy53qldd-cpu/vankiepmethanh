import * as THREE from 'three';

// Vẽ cảnh và lớp sáng lan (bloom, GDD 11.2, 12.3). Cảnh vẽ vào một ảnh khử răng cưa, lọc phần sáng, làm nhòe,
// rồi ghép cả hai ra màn hình trong MỘT lần vẽ. Không chép ngược màn hình giữa khung hình vì việc đó rất nặng trên iPhone.
// Ảnh giữ màu sRGB 8 bit y như vẽ thẳng ra màn hình, nên phép cộng sáng và màu hiệu ứng đã duyệt không đổi.

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const brightFrag = /* glsl */ `
  uniform sampler2D uTex; uniform float uThreshold; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(uTex, vUv).rgb;
    float m = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(c * smoothstep(uThreshold, 1.0, m), 1.0);
  }
`;
const blurFrag = /* glsl */ `
  uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(uTex, vUv).rgb * 0.227;
    c += (texture2D(uTex, vUv + uStep * 1.385).rgb + texture2D(uTex, vUv - uStep * 1.385).rgb) * 0.316;
    c += (texture2D(uTex, vUv + uStep * 3.231).rgb + texture2D(uTex, vUv - uStep * 3.231).rgb) * 0.0703;
    gl_FragColor = vec4(c, 1.0);
  }
`;
const joinFrag = /* glsl */ `
  uniform sampler2D uScene; uniform sampler2D uTex; uniform sampler2D uWide; uniform float uStrength; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(uScene, vUv).rgb;
    vec3 b = (texture2D(uTex, vUv).rgb + texture2D(uWide, vUv).rgb) * uStrength;
    vec3 sum = c + b;
    // Nén mềm vùng sáng vượt ngưỡng 0.82 để giữ sắc màu ngũ hành ở quầng sáng, chỉ lõi cực mạnh mới trắng rực
    vec3 over = max(vec3(0.0), sum - vec3(0.82));
    vec3 mapped = sum / (vec3(1.0) + over * 0.52);
    float peak = max(sum.r, max(sum.g, sum.b));
    vec3 outCol = mix(mapped, vec3(1.0), smoothstep(1.45, 2.35, peak) * 0.32);
    gl_FragColor = vec4(outCol, 1.0);
  }
`;
const copyFrag = /* glsl */ `
  uniform sampler2D uScene; varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(uScene, vUv).rgb, 1.0); }
`;

const mat = (fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export class Bloom {
  constructor(renderer) {
    this.renderer = renderer;
    this.cfg = null;
    this.size = new THREE.Vector2();
    this.bright = mat(brightFrag, { uTex: { value: null }, uThreshold: { value: 0.8 } });
    this.blur = mat(blurFrag, { uTex: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.join = mat(joinFrag, { uScene: { value: null }, uTex: { value: null }, uWide: { value: null }, uStrength: { value: 0.4 } });
    this.copy = mat(copyFrag, { uScene: { value: null } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bright);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);
    this.cam = new THREE.Camera();
    this.image = null;
    this.targets = [];
  }

  setConfig(cfg) {
    this.cfg = cfg;
    this.free();
  }

  free() {
    this.image?.dispose();
    for (const t of this.targets) t.dispose();
    this.image = null;
    this.targets = [];
  }

  build(w, h) {
    this.free();
    this.size.set(w, h);
    this.image = new THREE.WebGLRenderTarget(w, h, { samples: 4, resolveDepthBuffer: false, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' });
    this.image.isXRRenderTarget = true; // three chỉ ghi màu sRGB vào ảnh có cờ này
    if (!this.cfg) return;
    const k = this.cfg.scale / 2;
    const rt = (s) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), { depthBuffer: false });
    this.targets = [rt(k), rt(k), rt(k / 2), rt(k / 2)];
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  // Chuẩn bị trước chất liệu của obj để lúc vẽ thật không đứng hình; đèn lấy theo những đèn đang hiện trong scene.
  // Phải đặt đúng ảnh đích như render(), khác ảnh đích là three coi như chất liệu khác và làm lại từ đầu.
  compile(obj, scene, camera) {
    const r = this.renderer;
    const { width: w, height: h } = r.domElement;
    if (this.cfg && (!this.image || this.size.x !== w || this.size.y !== h)) this.build(w, h);
    r.setRenderTarget(this.cfg ? this.image : null);
    const xong = r.compileAsync(obj, camera, scene);
    r.setRenderTarget(null);
    return xong;
  }

  // Vẽ cảnh vào ảnh đệm, không đưa ra màn hình: để hình khối, bóng đổ lên GPU sẵn. Mức Thấp không có ảnh đệm thì bỏ qua.
  renderHidden(scene, camera) {
    if (!this.cfg || !this.image) return;
    this.renderer.setRenderTarget(this.image);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  render(scene, camera) {
    const r = this.renderer;
    if (!this.cfg) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }
    const { width: w, height: h } = r.domElement;
    if (!this.image || this.size.x !== w || this.size.y !== h) this.build(w, h);
    r.setRenderTarget(this.image);
    r.render(scene, camera);

    const auto = r.autoClear;
    const shadow = r.shadowMap.autoUpdate;
    r.autoClear = false;
    r.shadowMap.autoUpdate = false;
    const out = this.join;
    out.uniforms.uScene.value = this.image.texture;
    const [a, b, c, d] = this.targets;
    this.bright.uniforms.uTex.value = this.image.texture;
    this.bright.uniforms.uThreshold.value = this.cfg.threshold;
    this.pass(this.bright, a);
    const u = this.blur.uniforms;
    const gauss = (src, tmp, to) => {
      u.uTex.value = src.texture;
      u.uStep.value.set(1 / src.width, 0);
      this.pass(this.blur, tmp);
      u.uTex.value = tmp.texture;
      u.uStep.value.set(0, 1 / tmp.height);
      this.pass(this.blur, to);
    };
    gauss(a, b, a);
    gauss(a, c, d);
    out.uniforms.uTex.value = a.texture;
    out.uniforms.uWide.value = d.texture;
    out.uniforms.uStrength.value = this.cfg.strength;
    this.pass(out, null);
    r.autoClear = auto;
    r.shadowMap.autoUpdate = shadow;
  }
}
