import * as THREE from 'three';

// Lớp sáng lan (bloom, GDD 11.2, 12.3). Cảnh vẫn vẽ thẳng ra màn hình như cũ, sau đó chép ảnh,
// lọc phần sáng, làm nhòe rồi CỘNG thêm lên trên: màu gốc của hiệu ứng đã duyệt không bị đổi.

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
const addFrag = /* glsl */ `
  uniform sampler2D uTex; uniform sampler2D uWide; uniform float uStrength; varying vec2 vUv;
  void main() { gl_FragColor = vec4((texture2D(uTex, vUv).rgb + texture2D(uWide, vUv).rgb) * uStrength, 1.0); }
`;

const mat = (fragmentShader, uniforms, extra) =>
  new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });

export class Bloom {
  constructor(renderer) {
    this.renderer = renderer;
    this.cfg = null;
    this.size = new THREE.Vector2();
    this.bright = mat(brightFrag, { uTex: { value: null }, uThreshold: { value: 0.8 } });
    this.blur = mat(blurFrag, { uTex: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.add = mat(addFrag, { uTex: { value: null }, uWide: { value: null }, uStrength: { value: 0.4 } }, { transparent: true, blending: THREE.AdditiveBlending });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bright);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);
    this.cam = new THREE.Camera();
    this.targets = null;
  }

  setConfig(cfg) {
    this.cfg = cfg;
    this.free();
  }

  free() {
    if (!this.targets) return;
    this.screen.dispose();
    for (const t of this.targets) t.dispose();
    this.targets = null;
  }

  build(w, h) {
    this.free();
    this.size.set(w, h);
    this.screen = new THREE.FramebufferTexture(w, h);
    this.screen.minFilter = this.screen.magFilter = THREE.LinearFilter;
    const k = this.cfg.scale / 2;
    const rt = (s) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), { depthBuffer: false });
    this.targets = [rt(k), rt(k), rt(k / 2), rt(k / 2)];
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  render() {
    if (!this.cfg) return;
    const r = this.renderer;
    const { width: w, height: h } = r.domElement;
    if (!this.targets || this.size.x !== w || this.size.y !== h) this.build(w, h);
    const [a, b, c, d] = this.targets;
    const auto = r.autoClear;
    const shadow = r.shadowMap.autoUpdate;
    r.autoClear = false;
    r.shadowMap.autoUpdate = false;
    r.copyFramebufferToTexture(this.screen);
    this.bright.uniforms.uTex.value = this.screen;
    this.bright.uniforms.uThreshold.value = this.cfg.threshold;
    this.pass(this.bright, a);
    const u = this.blur.uniforms;
    const gauss = (src, tmp, out) => {
      u.uTex.value = src.texture;
      u.uStep.value.set(1 / src.width, 0);
      this.pass(this.blur, tmp);
      u.uTex.value = tmp.texture;
      u.uStep.value.set(0, 1 / tmp.height);
      this.pass(this.blur, out);
    };
    gauss(a, b, a);
    gauss(a, c, d);
    this.add.uniforms.uTex.value = a.texture;
    this.add.uniforms.uWide.value = d.texture;
    this.add.uniforms.uStrength.value = this.cfg.strength;
    this.pass(this.add, null);
    r.autoClear = auto;
    r.shadowMap.autoUpdate = shadow;
  }
}
