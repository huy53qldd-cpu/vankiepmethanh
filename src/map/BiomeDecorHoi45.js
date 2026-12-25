import * as THREE from 'three';
import { camera } from '../data/render.json';
import { khongKhiCua } from '../render/khongKhi.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';
import { WALL_KIND_ABYSS } from './MazeGen.js';
import { addHoi3SeaSheet, getLandmarkSpot, makeRingFloor, nhipDich, nhipPhun, spawnStrikeTargets } from './BiomeDecorHoi3.js';

// Hồi 4, 5 (map 31–50): một bộ dựng chung, mỗi map khác nhau hoàn toàn nhờ dữ liệu "rieng" trong khong_khi.json
// (sinh từ tools/khong_khi.py): mặt nước, kỳ quan, lan can, đèn ven đường, cơ chế, ánh sáng đổi theo số ấn đã phá.

export const riengCua = (d) => khongKhiCua(d.biome)?.rieng;

// Đường viền trơn của lối đi (đơn vị mét): dò đường mức 0,5 trên lưới sàn đã làm mờ, chỉ lấy đoạn giáp vực
function duongVien(map, buoc) {
  const { W, H, ts, maze } = map;
  const o = (x, z) => (x < 0 || z < 0 || x >= W || z >= H || map.isWallTile(x, z) ? 0 : 1);
  const f = new Float32Array(W * H);
  for (let z = 1; z < H - 1; z++)
    for (let x = 1; x < W - 1; x++) {
      let s = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += o(x + i, z + j) * (2 - Math.abs(i)) * (2 - Math.abs(j));
      f[z * W + x] = s / 16;
    }
  const doan = new Map(); // điểm đầu -> [điểm, điểm sau]
  const muc = 0.42;
  const giua = (x0, z0, x1, z1) => {
    const [a, b] = [f[z0 * W + x0], f[z1 * W + x1]];
    const u = (muc - a) / (b - a || 1e-6);
    return { k: `${x0},${z0},${x1},${z1}`, x: (x0 + (x1 - x0) * u + 0.5) * ts, z: (z0 + (z1 - z0) * u + 0.5) * ts };
  };
  for (let z = 0; z < H - 1; z++)
    for (let x = 0; x < W - 1; x++) {
      const g = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
      const t = g.map(([a, b]) => f[b * W + a] >= muc);
      const vao = [];
      const ra = [];
      for (let e = 0; e < 4; e++) {
        const [a, b] = [e, (e + 1) % 4];
        if (t[a] === t[b]) continue;
        const [p, q] = e === 0 || e === 1 ? [g[a], g[b]] : [g[b], g[a]];
        (t[a] ? ra : vao).push(giua(...p, ...q));
      }
      ra.forEach((p, i) => vao[i] && doan.set(p.k, [p, vao[i]]));
    }
  const vong = [];
  while (doan.size) {
    let [k] = doan.keys();
    const pts = [];
    while (doan.has(k)) {
      const [p, n] = doan.get(k);
      doan.delete(k);
      pts.push(p);
      k = n.k;
    }
    if (pts.length < 8) continue;
    const deu = [];
    let du = 0;
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      for (; du < L; du += buoc) deu.push([a.x + ((b.x - a.x) * du) / L, a.z + ((b.z - a.z) * du) / L]);
      du -= L;
    }
    vong.push(deu);
  }
  const kind = (x, z) => {
    const [tx, tz] = [Math.floor(x / ts), Math.floor(z / ts)];
    return tx < 0 || tz < 0 || tx >= W || tz >= H || maze.wallKind[tz * W + tx] === WALL_KIND_ABYSS;
  };
  const cong = maze.bossGate?.center || [-99, -99];
  return { vong, thoang: ([x, z]) => kind(x, z) || kind(x - 2, z - 2) || kind(x + 2, z + 2), cong: ([x, z]) => Math.hypot(x - cong[0], z - cong[1]) < 5 };
}

function rai(d, geo, mat, ds, ten) {
  if (!ds.length) return;
  const m = new THREE.InstancedMesh(geo, mat, ds.length);
  const o = new THREE.Object3D();
  ds.forEach((v, i) => {
    o.position.set(v[0], v[1], v[2]);
    o.rotation.set(0, v[3] || 0, v[4] || 0, 'YXZ');
    o.scale.set(v[5] || 1, v[6] || 1, v[6] || 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.name = ten;
  const g = splitInstances(m, 40);
  g.traverse((c) => d._markDynamic(c));
  d.group.add(g);
}

// Lan can: 1 lan can vàng trên Cầu Vàng · 2 cọc gỗ dây thừng quanh bè · 3 xích đồng quanh đĩa lò
function lanCan(d, loai) {
  const K = {
    1: { buoc: 2, cot: new THREE.CylinderGeometry(0.1, 0.15, 1.05, 8).translate(0, 0.5, 0), mauCot: 0xffd04c, day: 0.075, cao: [0.95, 0.5], mauDay: 0xffc038, phat: 0x7a4c08, chop: new THREE.SphereGeometry(0.17, 10, 8).translate(0, 1.12, 0) },
    2: { buoc: 2.6, cot: new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6).translate(0, -0.1, 0), mauCot: 0x8a6238, day: 0.035, cao: [0.45], mauDay: 0xd8b880, phat: 0x1c1006 },
    3: { buoc: 2.8, cot: new THREE.CylinderGeometry(0.13, 0.2, 0.95, 8).translate(0, 0.45, 0), mauCot: 0x5c9484, day: 0.07, cao: [0.72], mauDay: 0x7cb0a0, phat: 0x0c1c18, chop: new THREE.OctahedronGeometry(0.2).translate(0, 1.05, 0) },
  }[loai];
  const { vong, thoang, cong } = duongVien(d.map, K.buoc);
  const matCot = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: K.mauCot, emissive: K.phat }));
  const matDay = patchWallOcclusion(new THREE.MeshLambertMaterial({ color: K.mauDay, emissive: K.phat }));
  const cot = [];
  const day = [];
  for (const v of vong) {
    const y = v.map((p) => d._groundY(...p));
    v.forEach((p, i) => {
      if (!thoang(p) || cong(p)) return;
      cot.push([p[0], y[i], p[1]]);
      const j = (i + 1) % v.length;
      const q = v[j];
      if (!thoang(q) || cong(q)) return;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L > K.buoc * 1.6) return;
      for (const c of K.cao)
        day.push([(p[0] + q[0]) / 2, (y[i] + y[j]) / 2 + c, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), Math.atan2(y[j] - y[i], L), Math.hypot(L, y[j] - y[i])]);
    });
  }
  rai(d, K.cot, matCot, cot, 'lan_can_cot');
  if (K.chop) rai(d, K.chop, matCot, cot, 'lan_can_chop');
  rai(d, new THREE.BoxGeometry(1, K.day * 2, K.day * 2), matDay, day, 'lan_can_day');
}

let texSang = null;
function vetSang() {
  if (texSang) return texSang;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,255,255,.75)');
  r.addColorStop(0.5, 'rgba(255,255,255,.18)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  texSang = new THREE.CanvasTexture(c);
  return texSang;
}

// Đèn trời núi Bà Đen: hai hàng đèn nhỏ chạy suốt con đường xoắn lên đỉnh. Map 50: chỉ hai cầu ánh sáng ra đảo.
function denVenDuong(d, chiDao) {
  const { vong, cong } = duongVien(d.map, 2.4);
  const yaw = THREE.MathUtils.degToRad(camera.yaw);
  const ds = [];
  for (const v of vong) for (const p of v) if (!cong(p) && (!chiDao || p[0] - p[1] > d.map.sizeX * chiDao)) ds.push([p[0], d._groundY(...p) + 0.3, p[1]]);
  rai(d, new THREE.CylinderGeometry(0.15, 0.11, 0.3, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc860').multiplyScalar(1.7) }), ds, 'den_duong');
  const quang = new THREE.MeshBasicMaterial({ map: vetSang(), color: '#ff9c30', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  rai(d, new THREE.PlaneGeometry(1.7, 1.7).rotateX(-0.6).rotateY(yaw), quang, ds, 'den_duong_quang');
}

// Bia chủ quyền: chữ khắc bằng code cho đúng dấu tiếng Việt, áp lên mặt bia của tranh
export function khacBia(d, x, z, chu, { rong = 1.9, cao = 2.6, lech = 2.6, ngang = 0, xien = 0, mau = '#a81c14' } = {}) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 512;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Ngôi sao vàng năm cánh trên nền cờ đỏ
  g.fillStyle = '#d01c14';
  g.fillRect(107, 20, 170, 114);
  g.fillStyle = '#ffd820';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 15 : 39;
    g.lineTo(192 + Math.cos(a) * r, 79 + Math.sin(a) * r);
  }
  g.fill();
  const dong = [[chu, 218, 82], ['VIỆT NAM', 330, 74]];
  for (const [t, y, co] of dong) {
    g.font = `800 ${co}px 'Be Vietnam Pro', Arial, sans-serif`;
    const w = g.measureText(t).width;
    if (w > 366) g.font = `800 ${Math.floor((co * 366) / w)}px 'Be Vietnam Pro', Arial, sans-serif`;
    g.fillStyle = 'rgba(255,250,235,.9)';
    g.fillText(t, 194, y + 3);
    g.fillStyle = mau;
    g.fillText(t, 192, y);
  }
  g.fillStyle = mau;
  g.fillRect(92, 392, 200, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const yaw = THREE.MathUtils.degToRad(camera.yaw || 45);
  const geo = new THREE.PlaneGeometry(rong, (rong * 4) / 3).rotateZ(xien).translate(ngang, lech, 0.06).rotateX(-0.22).rotateY(yaw);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, transparent: false }));
  m.position.set(x, cao, z);
  m.name = 'chu_bia';
  d._markDynamic(m);
  d.group.add(m);
  return m;
}

function kyQuan(d, [id, w, h, r], x, z, y, k = 1) {
  const co = d._addNanoLandmark25D(id, x, z, w * k, h * k, { y, color: riengCua(d).diu ? 0xc4c8cc : 0xffffff, emissive: '#ffffff', emissiveIntensity: riengCua(d).diu ? 0 : 0.14 }); // diu: map nắng gắt, đá trắng khỏi lóa
  if (co) co.material.emissiveMap = co.material.map;
  if (r) d.solidObstacles.push({ x, z, r: r * k });
  return co;
}

export function initHoi45State(d) {
  d.doiK = 0; // 0: ánh sáng gốc của map, 1: đã đổi hẳn sang rieng.moodB
  d.doiDich = 0;
  d.hon = null;
  d.kyQuanA = d.kyQuanB = null;
  d.soAn = -1;
}

export function buildHoi45Biome(d) {
  const R = riengCua(d);
  if (!R) return false;
  const kk = khongKhiCua(d.biome);
  const { maze } = d.map;
  const C = kk.canh.colors;
  const mach = new THREE.Color(C.rimColor);
  d._buildDragonVeinRibbon(mach.clone().multiplyScalar(0.3).toArray(), mach.clone().multiplyScalar(0.85).toArray());
  const vach = new THREE.Color(kk.canh.bricks.wallTint);
  d._buildBossCraterPerimeter({ skipArch: true, obColor: `#${vach.getHexString()}`, obEmissive: `#${vach.clone().multiplyScalar(0.16).getHexString()}` });
  d._buildAtmosphericMist({});
  d._spawnMapMotes(90, new THREE.Color(kk.hat).getHex(), 0.3, 4, 0.22, 0.055);
  if (R.vuc !== 'khong') addHoi3SeaSheet(d, R.mucNuoc ?? -0.3, '#000000', '#000000', '#000000', 0.3, 'sea', kk.kieuNuoc === 6 ? 0.3 : 0);

  // Kỳ quan giữa map, đứng lệch khỏi lối đi chính
  const { lx, lz, ringX, ringZ } = getLandmarkSpot(d, 3);
  const gy = d._groundY(lx, lz) - 0.1;
  d.kyQuanA = kyQuan(d, R.kyQuan, lx, lz, gy - (R.chim || 0)); // chim: vùi chân tranh xuống đất cho khỏi như đang nổi
  if (R.kyQuanB) {
    d.kyQuanB = kyQuan(d, R.kyQuanB, lx, lz, gy);
    if (d.kyQuanB) d.kyQuanB.visible = false;
  }
  // Món phụ lớn đứng ngoài vực, tính từ kỳ quan: [ảnh, rộng, cao, sang phải màn hình, lên trên màn hình]
  for (const [id, w, h, phai, len] of R.phu || []) {
    let [px, pz] = [lx + (phai - len) * Math.SQRT1_2, lz + (-phai - len) * Math.SQRT1_2];
    for (let i = 0; i < 12 && !d.map.isWallAt(px, pz); i++) [px, pz] = [px + (phai > 0 ? 1.2 : -1.2), pz - (phai > 0 ? 1.2 : -1.2)];
    d._addNanoLandmark25D(id, px, pz, w, h, { y: (R.mucNuoc ?? -0.3) - 0.3, shadowDisc: false, emissive: '#ffffff', emissiveIntensity: 0.05 });
  }
  if (R.lanCan) lanCan(d, 1);
  if (R.cocBe) lanCan(d, R.cocBe === 1 ? 2 : 3);
  if (R.denDuong) denVenDuong(d, R.denDuong < 1 && R.denDuong);

  // Bia chủ quyền Hoàng Sa, Trường Sa: không đánh vỡ được, không phải mục tiêu
  if (R.bia) {
    if (d.biome === 'hoang_sa') khacBia(d, lx, lz, 'HOÀNG SA', { cao: gy, ...R.chu });
    else if (d.biome === 'truong_sa') khacBia(d, lx, lz, 'TRƯỜNG SA', { cao: gy, ...R.chu });
    else {
      const R36 = khongKhiCua('hoang_sa').rieng;
      const R41 = khongKhiCua('truong_sa').rieng;
      const dao = maze.rooms.filter((r) => r.kind !== 'boss');
      const xaNhat = (f) => dao.reduce((a, b) => (f(b.center) > f(a.center) ? b : a));
      const phai = ([x, z]) => x - z; // sang phải màn hình là hướng Đông
      const hs = xaNhat((c) => phai(c) - Math.max(0, (c[0] + c[1]) / 2 - d.map.sizeX * 0.55) * 9);
      const ts = xaNhat((c) => phai(c) - Math.max(0, d.map.sizeX * 0.55 - (c[0] + c[1]) / 2) * 9);
      for (const [phong, rr, chu] of [[hs, R36, 'HOÀNG SA'], [ts, R41, 'TRƯỜNG SA']]) {
        const [x, z] = [phong.center[0] - 3.2, phong.center[1] - 3.2];
        const y = d._groundY(x, z) - 0.1;
        const k = 0.72;
        kyQuan(d, rr.kyQuan, x, z, y, k);
        const c = rr.chu || {};
        khacBia(d, x, z, chu, { cao: y, rong: (c.rong || 1.9) * k, lech: (c.lech || 2.6) * k, ngang: (c.ngang || 0) * k });
      }
    }
  }

  if (R.tiaLon) {
    // Cột nắng từ giếng trời rọi xuống lòng hang
    const geo = new THREE.CylinderGeometry(4.6, 7.4, 26, 40, 1, true).translate(0, 13, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMau: { value: new THREE.Color(kk.tia).multiplyScalar(0.42) }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying float vM; void main(){ vUv = uv; vec3 n = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vM = abs(dot(n, normalize(v.xyz))); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform vec3 uMau; uniform float uT; varying vec2 vUv; varying float vM; void main(){ float s = 0.7 + 0.3 * sin(vUv.x * 40.0 + uT * 0.4) * sin(vUv.x * 17.0 - uT * 0.23); gl_FragColor = vec4(uMau * s * smoothstep(0.05, 0.85, vM) * smoothstep(0.0, 0.12, vUv.y) * (1.0 - vUv.y * 0.6), 1.0); }',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    });
    const tia = new THREE.Mesh(geo, mat);
    tia.position.set(lx + 1.5, gy, lz + 1.5);
    tia.renderOrder = 4;
    d.tiaLon = mat;
    d._markDynamic(tia);
    d.group.add(tia);
    // Vũng nắng dưới chân cột: sáng ở giữa, tan dần ra mép
    const vung = makeRingFloor(0.05, 8.6, 0xffffff, 1, d, lx + 1.5, lz + 1.5);
    vung.material.dispose();
    vung.material = new THREE.ShaderMaterial({
      uniforms: { uMau: { value: new THREE.Color(kk.tia).multiplyScalar(0.3) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uMau; varying vec2 vP; void main(){ float k = 1.0 - smoothstep(0.5, 8.4, length(vP)); gl_FragColor = vec4(uMau * k * k, 1.0); }',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    vung.position.set(lx + 1.5, d._groundY(lx + 1.5, lz + 1.5), lz + 1.5);
    d._markDynamic(vung);
    d.group.add(vung);
  }

  if (R.hon) {
    // Những đốm hồn trắng quanh vạc: phá mỗi ấn thì một phần ba bay lên trời
    const n = 60;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.PointsMaterial({ map: vetSang(), color: '#e8fff8', size: 1.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    d._markDynamic(pts);
    d.group.add(pts);
    d.hon = { pts, x: lx, y: gy, z: lz, hat: Array.from({ length: n }, (_, i) => ({ a: d.rng.range(0, 6.28), r: d.rng.range(4, 9), h: d.rng.range(0.8, 5), v: d.rng.range(0.15, 0.5), nhom: i % 3, len: 0 })) };
  }

  const vong = makeRingFloor(3.7, 4.05, mach.getHex(), 0.4, d, ringX, ringZ);
  vong.position.set(ringX, d._groundY(ringX, ringZ), ringZ);
  d._markDynamic(vong);
  d.group.add(vong);
  d.hoi3Zones.push({ kind: R.hoi[0], x: ringX, z: ringZ, r: 6.6, ring: vong, toast: R.hoi[1] });

  const [baseHex, glowHex, toast, stun] = R.danh;
  spawnStrikeTargets(d, 5, { baseHex, glowHex, toast, stun, element: d.mapDef.element, shape: d.biome === 'truong_sa' || d.biome === 'hoang_sa' ? 'anchor' : undefined });
  return true;
}

// Ánh sáng gốc của map tại thời điểm này (main.js đọc mỗi khung hình)
export function mauNenMap(theme, biomeDecor) {
  const k = biomeDecor?.doiK || 0;
  const B = k > 0 && riengCua(biomeDecor)?.moodB;
  if (!B) return { k: 0, nen: theme.background, mau: theme.colors };
  const c = new THREE.Color();
  const c2 = new THREE.Color();
  const tron = (a, b) => `#${c.set(a).lerp(c2.set(b), k).getHexString()}`;
  const mau = { ...theme.colors };
  for (const [key, v] of Object.entries(B)) {
    if (key === 'background') continue;
    mau[key] = typeof v === 'number' ? mau[key] + (v - mau[key]) * k : tron(mau[key], v);
  }
  return { k, nen: tron(theme.background, B.background), mau };
}

// Vườn ngải: giấc mơ rách từng mảng. Mỗi khối cảnh thuộc một phần ba map, tính theo góc quanh kỳ quan.
function rachMong(d, soAn, tong) {
  const canh = d.map.group.getObjectByName('canh_rieng');
  const { x, z } = d.map.maze.landmarkCenter;
  canh?.traverse((m) => {
    if (!m.isInstancedMesh) return;
    const c = m.boundingSphere.center;
    const phan = Math.floor(((Math.atan2(c.z - z, c.x - x) + Math.PI * 2.2) / (Math.PI * 2)) * tong) % tong;
    m.visible = phan < soAn === !!m.userData.an;
  });
  const het = soAn >= tong;
  if (d.kyQuanA) d.kyQuanA.visible = !het || !d.kyQuanB;
  if (d.kyQuanB) d.kyQuanB.visible = het;
}

export function updateHoi45Biome(d, dt, game) {
  const R = riengCua(d);
  if (!R) return;
  const p = game.player;
  for (const w of d.hoi3WaterMats) {
    w.uniforms.uTime.value = d.time;
    w.uniforms.uNguoi?.value.set(p.pos.x, p.pos.z);
  }
  if (d.tiaLon) d.tiaLon.uniforms.uT.value = d.time;
  nhipDich(d, dt);

  const an = game.quest?.seals || 0;
  const can = game.quest?.need || 3;
  if (R.doi) {
    if (an !== d.soAn && R.doi === 'an') rachMong(d, an, can);
    d.doiDich = game.bossRoom?.down ? 1 : (an / can) * (R.doi === 'rang' ? 0.72 : 1);
    d.doiK += (d.doiDich - d.doiK) * Math.min(1, dt * 0.7);
  } else if (R.tho) d.doiK = 0.5 + 0.5 * Math.sin(d.time * 0.9);
  if (d.hon) {
    const { pts, x, y, z, hat } = d.hon;
    const a = pts.geometry.attributes.position;
    hat.forEach((h, i) => {
      if (h.nhom < an) h.len += dt * (1.5 + h.len * 0.6);
      const g = h.a + d.time * h.v;
      a.setXYZ(i, x + Math.cos(g) * h.r, y + h.h + Math.sin(d.time * 0.9 + i) * 0.4 + (h.len > 30 ? 999 : h.len), z + Math.sin(g) * h.r);
    });
    a.needsUpdate = true;
  }
  d.soAn = an;

  for (const zn of d.hoi3Zones) {
    if (zn.ring) zn.ring.material.opacity = 0.34 + 0.12 * Math.sin(d.time * 2.6);
    if (p.dead || Math.hypot(p.pos.x - zn.x, p.pos.z - zn.z) > zn.r) continue;
    if (zn.kind === 'hoi') {
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.045 * dt);
      if (p.maxMp > 0 && p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.05 * dt);
    } else if (zn.kind === 'toc') p.biomeMoveMul = Math.max(p.biomeMoveMul, 1.18);
    else if (zn.kind === 'cong') p.biomeAtkMul = Math.max(p.biomeAtkMul, 1.18);
    else if (zn.kind === 'chi') p.biomeCritBonus = Math.max(p.biomeCritBonus, 0.2);
    d._toastOnce(zn.toast);
  }
  if (R.phun) nhipPhun(d, dt, game, { el: R.phun[0], mau: new THREE.Color(R.phun[1]).getHex(), toast: R.phun[2] });
}
