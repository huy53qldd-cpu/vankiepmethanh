import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlDai from '../assets/thien-than-binh/ttb_dai.glb?url';
import urlMatTrong from '../assets/thien-than-binh/mat_trong.webp?url';
import urlMatTrongSang from '../assets/thien-than-binh/mat_trong_sang.webp?url';

// Đài trống đồng Kim Quy (HUY duyệt 2026-12-21, docs/DeXuat_ThienThanBinh.md mục 1, phương án A):
// đế vuông đá ong, bốn rùa đội tầng tám cạnh chạm rồng Lý, trên cùng là mặt trống.
// Ánh sáng trong lòng trống lọt qua Chim Lạc và ngôi sao, đổi màu theo hành. Đổi vũ khí thì mặt trống xoay, chim bay lên một vòng.
const TO = 1.15; // phóng to model (model gốc rộng 1 m, cao 1.05 m)
const MAT = 1.053; // độ cao mặt trống trong model
const R = 0.447; // bán kính mặt trống trong model
export const DAI = { z: 1.55, cao: MAT * TO }; // chỗ đặt đài và độ cao mặt trống trong sảnh

const LOP = 18; // số lớp chồng lên nhau thành luồng sáng hình chim
const CHIM_BAY = 1.7; // giây

let nguon = null;
export async function taiDai() {
  if (nguon) return;
  const anh = new THREE.TextureLoader();
  const [gltf, map, sang] = await Promise.all([new GLTFLoader().loadAsync(urlDai), anh.loadAsync(urlMatTrong), anh.loadAsync(urlMatTrongSang)]);
  map.colorSpace = THREE.SRGBColorSpace;
  let than = null;
  gltf.scene.traverse((o) => { if (o.isMesh) than = o; });
  for (const t of [map, sang, than.material.map]) t.anisotropy = 8;
  nguon = { than, map, sang };
}

// Đĩa tròn hoặc vành khăn nằm ngang, ảnh trải theo mặt trống
function vanh(trong) {
  const g = trong ? new THREE.RingGeometry(trong, R, 64) : new THREE.CircleGeometry(R, 64);
  return g.rotateX(-Math.PI / 2);
}

export class DaiKimQuy {
  constructor(hex) {
    this.nhom = new THREE.Group();
    this.nhom.name = 'dai_kim_quy';
    this.nhom.position.z = DAI.z;
    this.nhom.scale.setScalar(TO);
    this.len = 0; // 0: chìm dưới sàn, 1: đã trồi lên hẳn
    this.xoay = 0;
    this.xoayToi = 0;
    this.bay = 0;
    this.mau = new THREE.Color(hex);
    if (!nguon) return;

    const { than, map, sang } = nguon;
    // Cảnh không có ảnh phản chiếu nên để kim loại cao là đồng thành đen
    const mThan = than.material.clone();
    mThan.metalness = 0.42;
    mThan.emissive = new THREE.Color(0xffffff);
    mThan.emissiveMap = mThan.map;
    mThan.emissiveIntensity = 0.2;
    const thanDai = new THREE.Mesh(than.geometry.clone(), mThan);
    thanDai.rotation.y = Math.PI / 4; // một góc đế và một đầu rùa quay ra trước, như hình đã duyệt
    this.nhom.add(thanDai);

    this.matXoay = new THREE.Group();
    this.matXoay.position.y = MAT;
    this.nhom.add(this.matXoay);
    this.mMat = new THREE.MeshStandardMaterial({ map, emissiveMap: sang, emissive: this.mau, emissiveIntensity: 1, metalness: 0.3, roughness: 0.5 });
    // Chỗ sáng trong tranh vốn đã vàng: làm tối đi để ánh sáng theo màu hành hiện đúng màu
    this.mMat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= 1.0 - 0.88 * texture2D(emissiveMap, vEmissiveMapUv).g;`);
    };
    this.matXoay.add(new THREE.Mesh(vanh(0), this.mMat));

    // Luồng sáng: nhiều lớp hình chim và sao chồng lên, lớp càng cao càng loe và mờ. Gộp một lưới, một lần vẽ
    const vt = [], uv = [], cs = [], mo = [];
    for (let i = 0; i < LOP; i++) {
      const k = (i + 1) / LOP;
      const r = R * (1 + k * 0.32);
      const y = 0.012 + k ** 1.25 * 0.62;
      const d = i * 4;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        vt.push(a * r, y, b * r);
        uv.push((a + 1) / 2, (1 - b) / 2);
        mo.push((1 - k) ** 1.5 * 0.4 + 0.008);
      }
      cs.push(d, d + 2, d + 1, d, d + 3, d + 2);
    }
    const gLuong = new THREE.BufferGeometry();
    gLuong.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
    gLuong.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gLuong.setAttribute('aMo', new THREE.Float32BufferAttribute(mo, 1));
    gLuong.setIndex(cs);
    const dungSang = (thuoc) => new THREE.ShaderMaterial({
      uniforms: { uAnh: { value: sang }, uMau: { value: this.mau }, uManh: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying float vMo; ${thuoc ? 'attribute float aMo;' : ''}
        void main() { vUv = uv; vMo = ${thuoc ? 'aMo' : '1.0'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uAnh; uniform vec3 uMau; uniform float uManh; varying vec2 vUv; varying float vMo;
        void main() { float a = texture2D(uAnh, vUv).g; gl_FragColor = vec4(mix(uMau, vec3(1.0, 0.95, 0.8), a * 0.35) * a * vMo * uManh, 1.0); }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.mLuong = dungSang(true);
    this.matXoay.add(new THREE.Mesh(gLuong, this.mLuong));

    // Đàn chim tách khỏi mặt trống khi đổi vũ khí
    this.mChim = dungSang(false);
    this.chim = new THREE.Mesh(vanh(R * 0.52), this.mChim);
    this.chim.visible = false;
    this.nhom.add(this.chim);
  }

  doiMau(hex) {
    this.mau.setHex(hex);
    this.mMat?.emissive.setHex(hex);
  }

  doiVuKhi(chieu = 1) {
    this.xoayToi += (chieu * Math.PI) / 4; // tám chim: xoay một phần tám vòng là khớp lại như cũ
    this.bay = 0.001;
  }

  // hien: bước chọn vũ khí đang mở; chim: đang xuất chiến thì đài lặn nhanh xuống sàn
  update(dt, time, hien) {
    this.len = THREE.MathUtils.clamp(this.len + (hien ? dt / 0.75 : -dt / 0.42), 0, 1);
    this.nhom.visible = this.len > 0;
    if (!this.nhom.visible || !this.mMat) return;
    const e = 1 - (1 - this.len) ** 3;
    this.nhom.position.y = -(1 - e) * (DAI.cao + 0.75);
    this.xoay += (this.xoayToi - this.xoay) * (1 - Math.exp(-4.5 * dt));
    this.matXoay.rotation.y = this.xoay;
    let manh = 0.85 + 0.15 * Math.sin(time * 1.7);
    if (this.bay > 0) {
      this.bay += dt;
      const u = Math.min(1, this.bay / CHIM_BAY);
      const cao = Math.sin(u * Math.PI);
      this.chim.visible = u < 1;
      this.chim.position.y = MAT + 0.02 + cao * 0.62;
      this.chim.scale.setScalar(1 + cao * 0.75);
      this.chim.rotation.y = this.xoay + (1 - (1 - u) ** 2) * Math.PI * 2;
      this.mChim.uniforms.uManh.value = Math.min(1, u * 8, (1 - u) * 5) * 2.6;
      manh += (1 - u) * 0.9;
      if (u >= 1) this.bay = 0;
    }
    this.mMat.emissiveIntensity = 1.5 * manh;
    this.mLuong.uniforms.uManh.value = manh * e;
  }
}
