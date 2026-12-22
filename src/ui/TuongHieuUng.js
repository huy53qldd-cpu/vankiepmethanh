import * as THREE from 'three';

// Hiệu ứng quanh hai nhân vật ở màn chọn tướng: vòng vàng trơn, rồng (Nam), đàn hạc (Nữ), ánh mắt.
// Hình rồng, hạc, vòng do Gemini vẽ: src/assets/thien-than-binh/fx_{rong,hac,vong}.webp (tách nền bằng tools/tach_hinh_fx.py).
// Thiếu file nào thì vẽ hình tạm bằng code để thử, không dùng cho bản chính thức.
const FILE = import.meta.glob('../assets/thien-than-binh/fx_*.webp', { eager: true, query: '?url', import: 'default' });
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));

function veTam(w, h, ve) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  ve(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const TAM = {
  rong: () => veTam(1024, 150, (g) => {
    g.fillStyle = '#ffb52e';
    g.beginPath();
    g.moveTo(0, 75);
    g.lineTo(880, 40);
    g.lineTo(1020, 70);
    g.lineTo(940, 120);
    g.lineTo(880, 110);
    g.fill();
  }),
  hac: () => veTam(512, 288, (g) => {
    g.fillStyle = '#ffe9a8';
    [-50, -8, 45, 8].forEach((c, i) => {
      const x = 128 + (i % 2) * 256, y = 72 + (i >> 1) * 144;
      g.fillRect(x - 60, y - 4, 120, 8);
      g.beginPath();
      g.moveTo(x - 22, y);
      g.lineTo(x - 10, y + c);
      g.lineTo(x + 22, y);
      g.fill();
    });
  }),
  vong: () => veTam(512, 512, (g) => {
    g.strokeStyle = '#ffcf5a';
    g.lineWidth = 16;
    g.beginPath();
    g.arc(256, 256, 236, 0, 7);
    g.stroke();
  }),
};
async function hinh(ten) {
  const url = FILE[`../assets/thien-than-binh/fx_${ten}.webp`];
  if (!url) return TAM[ten]();
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export async function taiHieuUng() {
  const [rong, hac, vong] = await Promise.all(['rong', 'hac', 'vong'].map(hinh));
  return { rong, hac, vong };
}

const vatLieu = (map, sang) => new THREE.MeshBasicMaterial({
  map, color: new THREE.Color(sang, sang, sang), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
});

// Dải nhiều ô vuông, mỗi khung hình tự đặt lại vị trí, uv, độ trong
function daiHinh(soDinh, chiSo, map, sang) {
  const g = new THREE.BufferGeometry();
  for (const [n, k] of [['position', 3], ['uv', 2], ['color', 4]]) {
    g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(soDinh * k).fill(n === 'color' ? 1 : 0), k).setUsage(THREE.DynamicDrawUsage));
  }
  g.setIndex(chiSo);
  const m = new THREE.Mesh(g, vatLieu(map, sang));
  m.frustumCulled = false;
  m.visible = false;
  return m;
}

// ===== Vòng vàng trơn sau lưng =====
export class Vong {
  constructor(tex) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.25, 1.25, 1.25), transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.mesh.position.set(0, 1.32, -0.46);
    this.mesh.renderOrder = 1;
  }

  dat(k, giay) {
    const e = smooth(k);
    this.mesh.visible = e > 0.001;
    this.mesh.material.opacity = e;
    this.mesh.scale.setScalar(1.36 * (0.55 + 0.45 * e));
    this.mesh.rotation.z = giay * 0.12;
  }
}

// ===== Rồng: hình thân thẳng uốn theo đường bay sau lưng =====
const DOAN = 90;
// Đường bay (mét, theo chỗ đứng; x dương là bên phải màn hình): từ sau lưng chui ra, lượn hai bên, đầu ngẩng ở góc trên phải nhìn vào người
const DUONG = new THREE.CatmullRomCurve3([
  V(-0.05, 1.5, -0.5), V(-0.1, 1.1, -0.5), V(0.12, 0.72, -0.48), V(0.42, 0.6, -0.42), V(0.56, 0.82, -0.4), V(0.32, 1.0, -0.42),
  V(-0.2, 0.86, -0.42), V(-0.6, 0.95, -0.38), V(-0.72, 1.3, -0.36), V(-0.4, 1.52, -0.4), V(0.12, 1.36, -0.44), V(0.55, 1.3, -0.4),
  V(0.82, 1.58, -0.34), V(0.72, 1.94, -0.3), V(0.36, 1.98, -0.24),
], false, 'centripetal');
DUONG.arcLengthDivisions = 400;
export class Rong {
  constructor(tex) {
    const id = [];
    for (let i = 0; i < DOAN; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.mesh = daiHinh((DOAN + 1) * 2, id, tex, 1.15);
    this.mesh.renderOrder = 2;
    this.cd = DUONG.getLength();
    this.dai = 3.9; // chiều dài con rồng (m)
    const im = tex.image;
    this.nua = (this.dai * im.height) / im.width / 2;
    const uv = this.mesh.geometry.attributes.uv;
    for (let i = 0; i <= DOAN; i++) {
      uv.setXY(i * 2, i / DOAN, 0);
      uv.setXY(i * 2 + 1, i / DOAN, 1);
    }
    this.d = Array.from({ length: DOAN + 1 }, () => V());
  }

  // k: 0 còn nấp sau lưng, 1 đã ra hết; mo: độ rõ; mat: vị trí ống kính trong hệ của người
  dat(k, mo, giay, mat) {
    this.mesh.visible = k > 0.001 && mo > 0.001;
    if (!this.mesh.visible) return;
    const dau = smooth(k) * this.cd;
    const { position: P, color: C } = this.mesh.geometry.attributes;
    const t = V(), w = V(), nhin = V();
    const cu = this.d;
    for (let i = 0; i <= DOAN; i++) {
      const s = i / DOAN;
      const u = (dau - (1 - s) * this.dai) / this.cd;
      DUONG.getPointAt(Math.min(1, Math.max(0, u)), cu[i]);
      // Thân uốn sóng chạy dọc, đầu lắc nhẹ
      const song = giay * 1.6 - s * 11;
      cu[i].x += Math.sin(song) * 0.028;
      cu[i].y += Math.cos(song * 0.9) * 0.034;
      const a = mo * smooth(u * 14);
      C.setW(i * 2, a);
      C.setW(i * 2 + 1, a);
    }
    for (let i = 0; i <= DOAN; i++) {
      t.subVectors(cu[Math.min(DOAN, i + 2)], cu[Math.max(0, i - 2)]);
      if (t.lengthSq() < 1e-8) t.set(0, 1, 0);
      nhin.subVectors(mat, cu[i]);
      w.crossVectors(t, nhin).normalize().multiplyScalar(this.nua); // sống lưng quay ra phía ngoài vòng uốn
      P.setXYZ(i * 2, cu[i].x - w.x, cu[i].y - w.y, cu[i].z - w.z);
      P.setXYZ(i * 2 + 1, cu[i].x + w.x, cu[i].y + w.y, cu[i].z + w.z);
    }
    P.needsUpdate = C.needsUpdate = true;
  }
}

// ===== Đàn hạc bay vòng quanh đầu =====
const SO_HAC = 7;
const NHIP = [0, 1, 2, 3]; // cánh cao, ngang, thấp, ngang
export class DanHac {
  constructor(tex) {
    const id = [];
    for (let i = 0; i < SO_HAC; i++) id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    this.mesh = daiHinh(SO_HAC * 4, id, tex, 1.12);
    this.mesh.renderOrder = 4;
    this.tiLe = tex.image.height / tex.image.width;
    this.con = Array.from({ length: SO_HAC }, (_, i) => ({ i, p: V() }));
  }

  // giay: số giây từ lúc con đầu tiên bay ra
  dat(giay, mo) {
    this.mesh.visible = giay > 0 && mo > 0.001;
    if (!this.mesh.visible) return;
    const { position: P, uv: U, color: C } = this.mesh.geometry.attributes;
    for (const c of this.con) {
      const { i } = c;
      const ra = smooth((giay - i * 0.28) / 1.6); // từ sau lưng bay ra
      const goc = -Math.PI / 2 + giay * 0.62 - (i * Math.PI * 2) / SO_HAC;
      const r = 0.25 + 0.75 * ra;
      const lech = Math.sin(i * 2.4);
      c.p.set(Math.cos(goc) * 0.92 * r, 1.35 + ra * (0.93 + lech * 0.1) - Math.sin(goc) * 0.2 + Math.sin(giay * 1.3 + i * 1.9) * 0.035, Math.sin(goc) * 0.5 * r - 0.02);
      const vx = -Math.sin(goc);
      c.lat = Math.max(-1, Math.min(1, vx * 3.2)); // tới mép thì liệng người quay đầu
      c.mo = mo * smooth((giay - i * 0.28) / 0.7);
      c.nghieng = -Math.cos(goc) * 0.22;
      c.nhip = NHIP[Math.floor(giay * 6.2 + i * 1.7) % 4];
      c.co = 0.29 * (0.94 + 0.1 * Math.cos(i * 3.1));
    }
    this.con.sort((a, b) => a.p.z - b.p.z);
    this.con.forEach((c, n) => {
      const cs = Math.cos(c.nghieng), sn = Math.sin(c.nghieng);
      const u0 = (c.nhip % 2) * 0.5, v0 = c.nhip < 2 ? 0.5 : 0;
      for (let d = 0; d < 4; d++) {
        const a = d & 1, b = d >> 1;
        const x = (a - 0.5) * 2 * c.co, y = (b - 0.5) * 2 * c.co * this.tiLe;
        P.setXYZ(n * 4 + d, c.p.x + (x * cs - y * sn) * c.lat, c.p.y + x * sn + y * cs, c.p.z);
        U.setXY(n * 4 + d, u0 + a * 0.5, v0 + b * 0.5);
        C.setW(n * 4 + d, c.mo);
      }
    });
    P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
  }
}

// ===== Ánh mắt: tia sáng nhỏ gắn vào xương đầu (tròng mắt sáng nằm trong vật liệu, xem TuongXuong.js) =====
let texTia = null;
export function tiaMat() {
  texTia ??= veTam(128, 128, (g) => {
    for (const [sx, sy, a] of [[1, 0.16, 0.9], [0.42, 0.42, 0.8]]) {
      g.setTransform(sx, 0, 0, sy, 64, 64);
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 62);
      r.addColorStop(0, `rgba(255,240,200,${a})`);
      r.addColorStop(0.25, `rgba(255,196,90,${a * 0.5})`);
      r.addColorStop(1, 'rgba(255,150,30,0)');
      g.fillStyle = r;
      g.fillRect(-64, -64, 128, 128);
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texTia, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }));
  s.renderOrder = 5;
  return s;
}
