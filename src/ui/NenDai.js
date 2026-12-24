import * as THREE from 'three';
import urlChonNhanVat from '../assets/nen-dai/chon_nhan_vat.webp?url';
import urlDaiThanBinh from '../assets/nen-dai/dai_than_binh.webp?url';

// Nền vẽ sau lưng sảnh chọn nhân vật (A) và Đài Thần Binh (B). Hình được "chiếu" từ đúng chỗ đứng của ống kính
// lên một vách cong thật, nên nhìn thẳng thì không méo, còn ống kính đưa qua lại thì nền trôi có chiều sâu.
// eye: chỗ đứng của ống kính ở bước đó; half: nửa khung hình (theo tang góc nhìn);
// chan: điểm nào của hình (0 = mép trên, 1 = mép dưới) nằm đúng chân vách. Đặt trên 0.8 là lộ dấu sao của Gemini.
const A = { url: urlChonNhanVat, eye: [0, 1.48, 4.55], half: [0.77, 0.4], chan: 0.75, lech: 0 };
const B = { url: urlDaiThanBinh, eye: [0.56, 2.75, 5.85], half: [0.77, 0.4], chan: 0.74, lech: 0 };
const R = 8.3;

const loader = new THREE.TextureLoader();
function loadTex(url) {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.MirroredRepeatWrapping; // màn hình rất dài: soi gương phần đá tối ngoài mép hình
  return t;
}
// Dốc nhìn từ ống kính tới mép trên của hình
const topSlope = (c) => -c.eye[1] / (c.eye[2] + R) + c.chan * 2 * c.half[1];

// Độ trong của sàn 3D (bán kính 10.2): tan dần vào sàn vẽ, từ 6.9 tới 8.2
export function makeFloorEdgeFade() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, (6.9 / 10.2) * 128, 128, 128, (8.2 / 10.2) * 128);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(1, '#000');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export class NenDai {
  constructor() {
    this.mix = 0;
    this.time = 0;
    this.texA = loadTex(A.url);
    this.texB = loadTex(B.url);
  }

  build(isWeapon) {
    this.mix = isWeapon ? 1 : 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        texA: { value: this.texA },
        texB: { value: this.texB },
        eyeA: { value: new THREE.Vector3(...A.eye) },
        eyeB: { value: new THREE.Vector3(...B.eye) },
        frameA: { value: new THREE.Vector4(...A.half, topSlope(A), A.lech) },
        frameB: { value: new THREE.Vector4(...B.half, topSlope(B), B.lech) },
        uMix: { value: this.mix },
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uSang: { value: 1 }, // món thần binh có hào quang riêng thì nền tối đi
      },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          vP = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D texA, texB;
        uniform vec3 eyeA, eyeB;
        uniform vec4 frameA, frameB;
        uniform float uMix, uTime, uOpacity, uSang;
        varying vec3 vP;
        vec3 nen(sampler2D tex, vec3 eye, vec4 f) {
          vec3 d = vP - eye;
          vec2 s = d.xy / max(-d.z, 0.2);
          vec2 uv = vec2(0.5 + (s.x - f.w) / (2.0 * f.x), 1.0 - (f.z - s.y) / (2.0 * f.y));
          vec3 c = texture2D(tex, uv).rgb;
          // Lửa trong hình bập bùng: chỉ chỗ cam rực mới nháy, hai bên lệch nhịp
          float lua = smoothstep(0.25, 0.8, c.r - c.b);
          float nhip = sin(uTime * 11.4 + uv.x * 9.0) * 0.6 + sin(uTime * 19.7 + uv.x * 17.0) * 0.4;
          c *= 1.0 + lua * (0.12 + 0.2 * nhip);
          // Ngoài mép hình tối dần
          return c * (1.0 - 0.75 * smoothstep(0.44, 0.62, abs(uv.x - 0.5)));
        }
        void main() {
          // Đài Thần Binh dịu bớt để vũ khí nổi lên trước nền
          vec3 c = mix(nen(texA, eyeA, frameA), nen(texB, eyeB, frameB) * 0.62, uMix);
          gl_FragColor = vec4(c * uSang, uOpacity);
          #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide,
      transparent: true,
    });
    // Vách cong + mặt nền: sàn trong hình nối tiếp ra dưới mép sàn 3D
    const vach = new THREE.CylinderGeometry(R, R, 9, 48, 1, true).translate(0, 4.5, 0);
    const san = new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2);
    const group = new THREE.Group();
    group.name = 'nen_dai';
    for (const geo of [vach, san]) {
      const mesh = new THREE.Mesh(geo, this.mat);
      mesh.renderOrder = -10; // vẽ trước mọi thứ trong suốt khác (sàn, tượng, vũ khí, hào quang)
      mesh.onBeforeRender = () => {
        this.mat.uniforms.uOpacity.value = this.mat.opacity;
        this.mat.uniformsNeedUpdate = true;
      };
      group.add(mesh);
    }
    return group;
  }

  update(dt, isWeapon) {
    this.time += dt;
    this.mix = THREE.MathUtils.clamp(this.mix + (isWeapon ? dt : -dt) / 0.7, 0, 1);
    const u = this.mat.uniforms;
    u.uTime.value = this.time;
    u.uMix.value = this.mix * this.mix * (3 - 2 * this.mix);
  }
}
