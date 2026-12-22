import * as THREE from 'three';
import data from '../data/village.json';
import { geometry } from '../render/assets.js';
import { look } from '../render/Look.js';
import { glowPools } from './MazeDecor.js';
import { placeRoomModel } from './RoomModels.js';
import { makeGeomancer } from '../render/geomancer.js';
import * as M from '../render/villageModels.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';

// Làng Thát Đoài — Phương án 1: Nắng Chiều Vàng Mật Xứ Đoài (GDD 8).
// Toàn bộ sân gạch Bát Tràng, Mặt Trống Đồng, Đình Làng 5 gian, Cây Đa + Miếu, Giếng Đá Ong, Cổng Làng + Tường Đá Ong,
// Sạp Chợ Tre, Lò Rèn Đa Sỹ, Hiên Thuốc Nam 5 mẹt thảo dược, Ao Sen Cô Lái Đò Lam, núi Tản Viên và đôi chó cỏ Quýt & Cụp
// được bố trí trong hệ trục sân đình xoay 51° để khớp ≥ 95% góc máy 15.1m sau lưng của ảnh đích Phương án 1.

const DAY = look.lang.background;
const [CX, CZ] = data.center || [18, 18];
const COURTYARD_DEG = data.courtyardDeg ?? 51;
const THETA = (COURTYARD_DEG * Math.PI) / 180;
const SIN = Math.sin(THETA);
const COS = Math.cos(THETA);

const rnd = (i) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1;

// Chuyển đổi chính xác giữa tọa độ Sân Đình (u: phải màn hình, v: gần camera) và Thế giới (x, z)
function uvToXZ(u, v) {
  return [CX + u * COS + v * SIN, CZ - u * SIN + v * COS];
}

function xzToUV(x, z) {
  const dx = x - CX;
  const dz = z - CZ;
  return [dx * COS - dz * SIN, dx * SIN + dz * COS];
}

function canvas(w, h, k) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  return [c, g];
}

function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Phù điêu Mặt Trống Đồng Đông Sơn khắc chìm giữa sân gạch Bát Tràng chuẩn Phương án 1
function drawDongSonDrumRelief(g, x, z, radius = 3.05) {
  g.save();
  g.translate(x, z);

  // Vành đá & đồng cổ trầm mặc hòa quyện cùng gạch đỏ Bát Tràng
  const rings = [
    [radius, '#5f523a'],
    [radius * 0.95, '#a88a52'],
    [radius * 0.84, '#6d5a3b'],
    [radius * 0.79, '#bc9a5c'],
    [radius * 0.56, '#6a5738'],
    [radius * 0.51, '#b69355'],
    [radius * 0.34, '#685436'],
  ];
  for (const [r, col] of rings) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
  }

  // Vòng răng cưa mặt trời & 12 Chim Lạc bay ngược chiều kim đồng hồ
  g.fillStyle = '#534229';
  for (let i = 0; i < 36; i++) {
    g.save();
    g.rotate((i * Math.PI) / 18);
    g.fillRect(radius * 0.85, -0.045, radius * 0.08, 0.09);
    if (i % 3 === 0) {
      // Chim Lạc sải cánh cổ đại
      const br = radius * 0.66;
      g.beginPath();
      g.moveTo(br, -0.26);
      g.lineTo(br + 0.24, 0.02);
      g.lineTo(br, 0.28);
      g.lineTo(br + 0.07, 0.02);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  // Ngôi sao Mặt Trời 14 cánh Đông Sơn ở chính tâm
  g.fillStyle = '#dfba6e';
  g.beginPath();
  const points = 14;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? radius * 0.13 : radius * 0.33;
    const a = (i * Math.PI) / points;
    if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.restore();
}

// Mặt đất Làng Thát Đoài: cỏ nắng vàng ấm, sân gạch Bát Tràng đỏ nung so le, khung đá xanh & Trống Đồng
function groundTexture([w, h]) {
  const [c, g] = canvas(w, h, 30);

  // 1. Nền đất cỏ đồng quê Bắc Bộ dưới nắng chiều vàng mật (xóa sạch tông xanh lạnh cũ!)
  g.fillStyle = '#627938';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) {
    g.fillStyle = ['rgba(114, 134, 58, 0.28)', 'rgba(148, 126, 62, 0.24)', 'rgba(74, 96, 40, 0.26)'][i % 3];
    g.beginPath();
    g.ellipse(rnd(i) * w, rnd(i + 300) * h, 0.7 + rnd(i + 600) * 2.1, 0.5 + rnd(i + 900) * 1.3, i, 0, Math.PI * 2);
    g.fill();
  }

  // 2. Vẽ Sân Đình Gạch Bát Tràng Đỏ Nung trong hệ trục xoay chuẩn Phương án 1 (-THETA)
  g.save();
  g.translate(CX, CZ);
  g.rotate(-THETA);

  // Lối lát đá ong dẫn ra Bến Nước Ao Sen bên phải hậu đình
  g.fillStyle = '#8b5230';
  g.fillRect(4.5, -7.8, 5.4, 3.4);

  // Bờ bó vỉa đá ong & đá xanh quanh sân đình rộng
  const u0 = -9.4;
  const v0 = -8.1;
  const cw = 18.8;
  const ch = 16.9;
  g.fillStyle = '#7e796d';
  g.fillRect(u0 - 0.28, v0 - 0.28, cw + 0.56, ch + 0.56);

  // Nền vữa đất nung sẫm dưới mạch gạch
  g.fillStyle = '#563222';
  g.fillRect(u0, v0, cw, ch);

  // Lát từng viên gạch Bát Tràng đỏ nung hình chữ nhật mạch chữ công (running-bond) ấm áp chuẩn Phương án 1!
  const bw = 0.48;
  const bh = 0.25;
  const brickTones = ['#b85b3a', '#a64d2f', '#c56744', '#984327', '#ae5435', '#be603e'];
  let rowIdx = 0;
  for (let v = v0; v < v0 + ch - 0.05; v += bh, rowIdx++) {
    const shift = (rowIdx % 2) * (bw * 0.5);
    for (let u = u0 - shift; u < u0 + cw - 0.05; u += bw) {
      const rx = Math.max(u0, u + 0.018);
      const rw = Math.min(u + bw - 0.018, u0 + cw) - rx;
      const rh = Math.min(v + bh - 0.018, v0 + ch) - (v + 0.018);
      if (rw <= 0.02 || rh <= 0.02) continue;
      const idx = Math.floor(rnd(rowIdx * 43 + Math.round((u + 20) * 10)) * brickTones.length);
      g.fillStyle = brickTones[idx];
      g.fillRect(rx, v + 0.018, rw, rh);
    }
  }

  // Vệt rêu ẩm nhẹ dưới gốc đa, quanh giếng đá ong & dọc chân tường đá ong
  for (const [mx, mz, mr, col] of [
    [-6.0, -5.8, 3.6, 'rgba(72, 92, 42, 0.34)'],
    [-4.3, 0.8, 2.3, 'rgba(68, 88, 44, 0.28)'],
    [-8.8, 0.5, 2.4, 'rgba(74, 86, 44, 0.24)'],
  ]) {
    const grd = g.createRadialGradient(mx, mz, 0.2, mx, mz, mr);
    grd.addColorStop(0, col);
    grd.addColorStop(1, 'rgba(72, 92, 42, 0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(mx, mz, mr, 0, Math.PI * 2);
    g.fill();
  }

  // Khung đá xanh viền vuông chạm khắc bao quanh Mặt Trống Đồng Đông Sơn (chuẩn Phương án 1!)
  const frameHalf = 4.15;
  const barW = 0.26;
  g.fillStyle = '#8d8a7e';
  g.fillRect(-frameHalf, -frameHalf, frameHalf * 2, barW);
  g.fillRect(-frameHalf, frameHalf - barW, frameHalf * 2, barW);
  g.fillRect(-frameHalf, -frameHalf, barW, frameHalf * 2);
  g.fillRect(frameHalf - barW, -frameHalf, barW, frameHalf * 2);
  g.strokeStyle = 'rgba(54, 48, 40, 0.65)';
  g.lineWidth = 0.03;
  g.strokeRect(-frameHalf, -frameHalf, frameHalf * 2, frameHalf * 2);
  g.strokeRect(-frameHalf + barW, -frameHalf + barW, (frameHalf - barW) * 2, (frameHalf - barW) * 2);

  // Phù điêu Mặt Trống Đồng Đông Sơn ở chính tâm (0, 0)
  drawDongSonDrumRelief(g, 0, 0, 3.05);

  // Lá đa vàng rụng lác đác trên mặt sân gạch Bát Tràng
  for (let i = 0; i < 140; i++) {
    const lu = u0 + 0.4 + rnd(i * 7) * (cw - 0.8);
    const lv = v0 + 0.4 + rnd(i * 11 + 50) * (ch - 0.8);
    g.fillStyle = i % 3 === 0 ? 'rgba(186, 146, 58, 0.65)' : 'rgba(138, 98, 42, 0.55)';
    g.beginPath();
    g.ellipse(lu, lv, 0.09, 0.05, rnd(i) * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();
  return texture(c);
}

// Đồng lúa chín vàng óng Xứ Đoài bao quanh làng
function fieldTexture() {
  const [c, g] = canvas(16, 16, 16);
  g.fillStyle = '#7d6e3a';
  g.fillRect(0, 0, 16, 16);
  ['#cfa84c', '#be973e', '#d9b55a', '#9ea648'].forEach((color, i) => {
    g.fillStyle = color;
    g.fillRect((i % 2) * 8 + 0.28, Math.floor(i / 2) * 8 + 0.28, 7.44, 7.44);
  });
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = i % 2 ? 'rgba(110, 86, 28, 0.22)' : 'rgba(255, 238, 164, 0.26)';
    g.fillRect(Math.floor(rnd(i) * 32) / 2 + 0.1, rnd(i + 2000) * 16, 0.12, 0.35);
  }
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(11, 11);
  return t;
}

const POND_UV = { u: 11.2, v: -7.0, a: 4.4, b: 3.3 };

export class Village {
  constructor() {
    const [w, h] = data.size;
    this.active = false;
    this.name = data.name;
    this.spawn = data.spawn;
    this.spawnYaw = ((data.spawnYawDeg ?? -129) * Math.PI) / 180;
    this.t = 0;
    this.forceShowLam = typeof location !== 'undefined' && new URLSearchParams(location.search).has('show_lam');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(DAY);
    this.scene.fog = new THREE.Fog(DAY, 44, 132);

    const put = (obj, x, z, deg = 0) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = (deg * Math.PI) / 180;
      this.scene.add(obj);
      return obj;
    };

    const putUV = (obj, u, v, localDeg = 0) => {
      const [x, z] = uvToXZ(u, v);
      return put(obj, x, z, COURTYARD_DEG + localDeg);
    };

    const flat = (pw, ph, map, y) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map, roughness: 0.96 }));
      m.userData.isGround = true;
      m.rotation.x = -Math.PI / 2;
      m.position.set(w / 2, y, h / 2);
      m.receiveShadow = true;
      this.scene.add(m);
    };

    flat(190, 190, fieldTexture(), -0.06);
    flat(w, h, groundTexture(data.size), 0);

    // 1. ĐÌNH LÀNG 5 GIAN (Chính Bắc / Hậu sân trống đồng, mặt nhìn thẳng ra sân +v)
    putUV(M.makeDinh(), 1.6, -11.4, 0);

    // 2. CÂY ĐA CỔ THỤ NGHÌN NĂM + MIẾU GỐC ĐA + NẮNG CHIỀU XIÊN GOD-RAYS (Trái - Hậu sân)
    this.banyan = putUV(M.makeBanyan(), -6.3, -6.4, 12);

    // 3. GIẾNG NƯỚC ĐÁ ONG TRÒN RÊU PHONG (Trái - Giữa sân gạch)
    this.well = putUV(M.makeWell(), -4.5, 1.0, 25);
    const [wellX, wellZ] = uvToXZ(-4.5, 1.0);

    // 4. CỔNG LÀNG ĐÁ ONG VÒM CUỐN MỞ THÔNG + VÒNG XOÁY LINH QUANG + TƯỜNG ĐÁ ONG XỨ ĐOÀI
    // Xoay chếch 54° mở hướng ống kính để ngay từ Spawn thấy rõ trọn vòm cuốn & xoáy linh quang rực rỡ chuẩn Phương án 1!
    const [gateArchX, gateArchZ] = uvToXZ(-8.95, -2.0);
    const gateDirX = COS;
    const gateDirZ = -SIN;
    putUV(M.makeOpenVillageGate(), -8.95, -2.0, 56);
    this.mist = M.makeGateMist();
    putUV(this.mist, -8.95, -2.0, 56);

    // Tường đá ong thấp 1.45m nối hai bên cánh cổng (đủ thấp để lộ rõ Cây Rơm Vàng & Đồng Lúa Chín phía sau!)
    putUV(M.makeLateriteWall(3.2, 1.42), -8.25, -5.25, -28);
    putUV(M.makeLateriteWall(4.2, 1.42), -9.35, 1.95, 4);

    // 5. SẠP CHỢ TRE BÀ HÀNG (Tiền cảnh Trái sân gạch, lùi nhẹ mở lối đi rộng >3.4m cạnh Giếng Đá Ong)
    putUV(M.makeStall(), -7.7, 5.3, 90);

    // 6. LÒ RÈN ĐA SỸ (Phải sân gạch: Mái tranh, ống khói gạch, lò lửa bễ đỏ rực, đe sắt, giá thương — quay -u vào sân)
    const forge = M.makeForge();
    putUV(forge.root, 8.2, -1.6, -90);
    this.fire = forge.fire;
    this.forgeRoot = forge.root;
    this.forgeChimneyLocal = forge.chimneyOffset;

    // 7. HIÊN THUỐC NAM ÔNG LANG (Tiền cảnh Phải sân gạch: 5 mẹt thảo dược & bầu hồ lô — quay -u vào sân)
    putUV(M.makeHerbPorch(), 8.1, 4.2, -90);

    // 8. HẬU CẢNH ĐỒNG QUÊ: 2 ĐỐNG RƠM VÀNG XỨ ĐOÀI (hiện rõ hai bên gốc Đa ngay từ Spawn!), AO SEN BẾN ĐÒ LAM & NÚI TẢN VIÊN
    putUV(M.makeHaystack(1.08), -9.4, -7.2, 0);
    putUV(M.makeHaystack(1.02), -3.2, -8.8, 20);
    putUV(M.makePond(POND_UV.a, POND_UV.b), POND_UV.u, POND_UV.v, -25);
    putUV(M.makeHouse(), 17.5, -13.5, -35);

    const [tanVienX, tanVienZ] = uvToXZ(4, -6);
    put(M.makeTanVienBackdrop(), tanVienX, tanVienZ, COURTYARD_DEG);

    const buffalo = M.makeBuffalo();
    putUV(buffalo.root, -13.5, -11.5, 65);
    this.buffalo = buffalo.mixer;

    // 9. QUẦNG SÁNG ẤM NẮNG CHIỀU, LỬA LÒ RÈN & VÒM CỔNG LINH QUANG
    const [forgeGlowX, forgeGlowZ] = uvToXZ(6.8, -1.6);
    const [dinhGlowX, dinhGlowZ] = uvToXZ(1.6, -8.6);
    const [shrineGlowX, shrineGlowZ] = uvToXZ(-4.7, -4.5);
    const [pondGlowX, pondGlowZ] = uvToXZ(POND_UV.u, POND_UV.v);
    this.scene.add(
      glowPools([
        [dinhGlowX, dinhGlowZ, 6.5, '#ffb454'],
        [forgeGlowX, forgeGlowZ, 5.8, '#ff6e20'],
        [shrineGlowX, shrineGlowZ, 3.8, '#ffaa44'],
        [gateArchX + gateDirX * 0.8, gateArchZ + gateDirZ * 0.8, 5.5, '#ffe08a'],
        [pondGlowX, pondGlowZ, 7.5, '#3b9b88'],
      ]),
    );
    this.wellGlow = glowPools([[wellX, wellZ, 4.8, '#28a89e']]);
    this.wellGlow.visible = false;
    this.scene.add(this.wellGlow);

    // 10. LŨY TRE XANH RÌ RÀO HAI BÊN CỔNG LÀNG & HẬU ĐÌNH + ĐỒNG LÚA CHÍN VÀNG
    this.plant(w, h);

    // 11. HIỆU ỨNG SỐNG ĐỘNG TRONG LÀNG: LÁ ĐA RƠI TRONG NẮNG CHIỀU + KHÓI ỐNG KHÓI LÒ RÈN & KHÓI HƯƠNG MIẾU GỐC ĐA
    this._buildAtmosphereParticles();

    // 12. VẬT CẢN OBB CHÍNH XÁC TRONG HỆ TRỤC SÂN ĐÌNH (u, v) — Mượt 100%, không khe kẹt sau Miếu Gốc Đa!
    this.uvBoxes = [
      [-5.1, -15.0, 8.3, -7.8], // Đình Làng 5 gian
      [-9.9, -9.2, -8.85, 5.4], // Dải Tường đá ong & Cổng Làng bên trái phẳng mượt
      [-9.6, 3.1, -6.1, 7.5], // Sạp Chợ Tre Bà Hàng (cách xa Giếng Đá Ong > 3.4m)
      [6.3, -4.4, 10.5, 1.2], // Lò Rèn Đa Sỹ
      [6.1, 1.8, 10.6, 6.8], // Hiên Thuốc Nam Ông Lang
    ];
    this.uvCircles = [
      [-6.3, -6.4, 2.45], // Gốc Cây Đa Cổ Thụ
      [-5.35, -5.3, 1.55], // Đệm liền mạch nối gốc Đa -> Miếu Gốc Đa (chống kẹt góc chữ V phía sau miếu!)
      [-4.6, -4.4, 1.05], // Miếu Gốc Đa
      [-4.5, 1.0, 1.52], // Giếng Nước Đá Ong
      [-10.8, -8.8, 1.35], // Cây rơm 1
      [-3.8, -10.2, 1.25], // Cây rơm 2
      [POND_UV.u, POND_UV.v, 3.25], // Lòng Ao Sen
    ];
    this._lastNearId = null;

    // 13. CÁC NPC LÀNG THÁT ĐOÀI & CÔ LÁI ĐÒ LAM
    this.people = [];
    this.questMarks = null; // dấu ! / ? trên đầu người giao nhiệm vụ
    this.spots = [{ ...data.gate, id: 'gate' }];
    this.lamEntry = null;

    const addFloatingLabel = (name, role, x, y, z, compact = false) => {
      const s = M.makeLabel(name, role, compact);
      s.position.set(x, y, z);
      this.scene.add(s);
      return s;
    };

    addFloatingLabel('Cổng Làng', 'Vào Huyệt Mê Thành', data.gate.x, 2.15, data.gate.z);

    for (const n of data.npcs) {
      const npc = n.id === 'thay_dia_ly' ? makeGeomancer() : M.makeNpc(n.model || n.id);
      put(npc.root, n.x, n.z, n.face);
      const lblX = n.id === 'lam' ? n.x + 0.52 : n.x;
      const lblY = n.id === 'lam' ? 3.16 : n.id === 'tho_ren' ? 2.34 : 2.68;
      const lblZ = n.id === 'lam' ? n.z - 0.48 : n.z;
      const lbl = addFloatingLabel(n.name, n.role, lblX, lblY, lblZ);
      this.people.push(npc);
      if (n.id === 'tien_chi') {
        this.questMarks = { nhan: M.makeMark('!', '#ffd84a'), tra: M.makeMark('?', '#8dff7a') };
        for (const s of Object.values(this.questMarks)) {
          s.position.set(n.x, lblY - 0.13 + lbl.scale.y, n.z);
          s.visible = false;
          this.scene.add(s);
        }
      }

      if (n.id === 'lam') {
        this.lamEntry = { npc, label: lbl, spot: n };
        const showNow = this.forceShowLam;
        npc.root.visible = showNow;
        lbl.visible = showNow;
        this.spots.push({ ...n, disabled: !showNow });
      } else {
        const [nu, nv] = xzToUV(n.x, n.z);
        this.uvCircles.push([nu, nv, 0.48]);
        this.spots.push(n);
      }
    }

    // 14. ĐÔI CHÓ CỎ VIỆT NAM SỐNG ĐỘNG: "QUÝT" (Đen vàng tai vểnh) & "CỤP" (Cún con 1 tháng đen đốm trắng tai cụp mặt hiền)
    this._initVillageDogs(addFloatingLabel);

    // Chỉ làm mờ xuyên thấu cho các mái nhà, tán cây cao (> 2.25m) xen giữa camera và nhân vật;
    // giữ nguyên 100% vật thể thấp (chum sành, thành giếng, nghê đá, bếp thuốc, đe sắt) để không bao giờ bị cắt rỗng ruột!
    this.scene.updateMatrixWorld(true);
    const tmpBox = new THREE.Box3();
    this.scene.traverse((o) => {
      if (!o.isMesh || o.userData.isGround || o.isSkinnedMesh || o.userData.isGodRay || o.userData.noOcclusion) return;
      tmpBox.setFromObject(o);
      if (tmpBox.max.y < 2.25) return;
      for (const mat of [].concat(o.material)) {
        if (mat && !mat.isShaderMaterial && !mat.transparent) patchWallOcclusion(mat);
      }
    });
  }

  _initVillageDogs(addFloatingLabel) {
    // Lộ trình tuần sân đình của anh Quýt: Trống Đồng -> Cổng Làng -> Giếng Đá Ong -> Chợ Tre -> Hiên Thuốc -> Bậc Đình
    const waypointsUV = [
      [-1.8, 1.8],
      [-5.6, -1.0],
      [-2.8, -2.4],
      [2.4, -2.2],
      [3.6, 1.6],
      [0.8, 3.2],
    ];
    const [qx0, qz0] = uvToXZ(...waypointsUV[0]);
    const [cx0, cz0] = uvToXZ(waypointsUV[0][0] + 0.9, waypointsUV[0][1] + 0.7);

    const quytModel = M.makeVillageDog('quyt');
    quytModel.root.position.set(qx0, 0, qz0);
    this.scene.add(quytModel.root);
    const quytLabel = addFloatingLabel('Quýt', 'Chó cỏ sân đình', qx0, 1.08, qz0, true);

    const cupModel = M.makeVillageDog('cup');
    cupModel.root.position.set(cx0, 0, cz0);
    this.scene.add(cupModel.root);
    const cupLabel = addFloatingLabel('Cụp', 'Cún con 1 tháng tuổi', cx0, 0.78, cz0, true);

    const quytSpot = {
      id: 'quyt',
      isDog: true,
      name: 'Quýt',
      x: qx0,
      z: qz0,
      use: 2.35,
      action: 'Xoa đầu Quýt',
    };
    const cupSpot = {
      id: 'cup',
      isDog: true,
      name: 'Cụp',
      x: cx0,
      z: cz0,
      use: 2.35,
      action: 'Xoa đầu Cụp',
    };
    this.spots.push(quytSpot, cupSpot);

    this.dogs = {
      waypointsUV,
      quyt: {
        id: 'quyt',
        model: quytModel,
        label: quytLabel,
        spot: quytSpot,
        x: qx0,
        z: qz0,
        yaw: 0.5,
        wpIdx: 1,
        pauseT: 0,
        idleAct: 'sniff',
        petT: 0,
      },
      cup: {
        id: 'cup',
        model: cupModel,
        label: cupLabel,
        spot: cupSpot,
        x: cx0,
        z: cz0,
        yaw: 0.5,
        napTimer: 11.0,
        nappingT: 0,
        petT: 0,
      },
    };
  }

  // 'nhan': còn việc nhận được; 'tra': có việc xong chờ trả; null: không hiện
  setQuestMark(kind) {
    for (const [k, s] of Object.entries(this.questMarks || {})) s.visible = k === kind;
  }

  petDog(dogId, heroName = '') {
    const d = this.dogs?.[dogId];
    if (!d) return '';
    d.petT = 1.9;
    if (dogId === 'cup') d.nappingT = 0;
    const call = heroName ? `${heroName}` : 'bạn';
    if (dogId === 'quyt') {
      return `Quýt dụi đầu vào tay ${call}, đôi tai vểnh lên và cái đuôi đen vàng vẫy tít mù!`;
    }
    return `Cụp lăn tròn dưới chân ${call}, ngoáy cái đuôi đốm trắng bé xíu và ngước đôi mắt tròn hiền khô nhìn!`;
  }

  _buildAtmosphereParticles() {
    // 1. 28 chiếc lá đa vàng xanh đung đưa rơi từ tán đa xuống sân gạch
    const leafCount = 28;
    const leafGeo = new THREE.PlaneGeometry(0.16, 0.1);
    const leafMat = new THREE.MeshBasicMaterial({
      color: 0xd8a848,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    this.leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    this.leafMesh.userData.noOcclusion = true;
    const [bx, bz] = uvToXZ(-6.0, -6.0);
    this.leavesData = [];
    for (let i = 0; i < leafCount; i++) {
      this.leavesData.push({
        ox: bx + (rnd(i * 3) - 0.5) * 8.2,
        oz: bz + (rnd(i * 5 + 10) - 0.5) * 8.2,
        y: 0.3 + rnd(i * 7 + 20) * 6.2,
        vy: 0.35 + rnd(i * 11) * 0.28,
        phase: rnd(i * 13) * Math.PI * 2,
      });
    }
    this.scene.add(this.leafMesh);

    // 2. Làn khói trắng ấm bay lên từ ống khói gạch Lò Rèn Đa Sỹ & khói hương Miếu Gốc Đa
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xf4ead8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.smokePuffs = [];
    this.forgeRoot.updateMatrixWorld(true);
    const chimneyWorld = this.forgeChimneyLocal.clone().applyMatrix4(this.forgeRoot.matrixWorld);
    this.banyan.updateMatrixWorld(true);
    const incenseWorld = this.banyan.userData.incenseOrigin.clone().applyMatrix4(this.banyan.matrixWorld);

    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), smokeMat);
      m.userData.noOcclusion = true;
      this.scene.add(m);
      this.smokePuffs.push({ mesh: m, origin: chimneyWorld, speed: 0.36, height: 2.8, spread: 0.45, scale0: 0.65, scale1: 2.2, offset: i / 7 });
    }
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), smokeMat);
      m.userData.noOcclusion = true;
      this.scene.add(m);
      this.smokePuffs.push({ mesh: m, origin: incenseWorld, speed: 0.42, height: 1.35, spread: 0.16, scale0: 0.5, scale1: 1.5, offset: i / 4 });
    }
    this._leafDummy = new THREE.Object3D();
  }

  plant(w, h) {
    const bamboo = [];
    const beyond = [];

    // Khóm tre xanh cao vút hai bên Cổng Làng Đá Ong, sau Cây Đa, bên phải Lò Rèn & Hiên Thuốc (tránh hoàn toàn cầu bến đò Ao Sen!)
    const bambooUVs = [
      [-10.2, 6.4, 1.15],
      [-10.5, 4.6, 1.1],
      [-10.4, -4.8, 1.12],
      [-10.1, -6.8, 1.08],
      [-8.8, -9.8, 1.05],
      [-5.6, -11.4, 1.0],
      [14.5, -4.8, 1.12],
      [10.8, -2.4, 1.15],
      [10.9, 0.4, 1.18],
      [10.8, 2.2, 1.14],
      [14.2, -9.2, 1.05],
    ];
    for (let i = 0; i < bambooUVs.length; i++) {
      const [bu, bv, bs] = bambooUVs[i];
      const [bx, bz] = uvToXZ(bu, bv);
      bamboo.push([bx, bz, bs, i * 1.1]);
    }

    // Cây xanh lúp xúp ngoài đồng lúa (đặt sát mặt đất, loại bỏ cây lệch trái trông như lơ lửng trước sườn đồi)
    for (const [tu, tv, ts] of [
      [-1.5, -16.2, 1.8],
      [9.5, -15.2, 1.75],
      [15.6, -7.8, 1.85],
    ]) {
      const [tx, tz] = uvToXZ(tu, tv);
      beyond.push([tx, tz, ts, tu]);
    }

    // Cỏ non & hoa dại ngoài sân gạch
    const lawn = [];
    const flowers = [];
    for (let i = 0; i < 650; i++) {
      const x = 0.8 + rnd(i) * (w - 1.6);
      const z = 0.8 + rnd(i + 1000) * (h - 1.6);
      const [u, v] = xzToUV(x, z);
      // Chừa sạch toàn bộ lòng sân gạch Bát Tràng, lối ra bến đò và mặt Ao Sen
      if (u > -9.9 && u < 10.2 && v > -11.5 && v < 9.2) continue;
      if (Math.hypot(u - POND_UV.u, v - POND_UV.v) < POND_UV.a + 0.8) continue;
      const s = 0.65 + rnd(i + 2000) * 0.55;
      if (i % 12) lawn.push([x, z, s, i]);
      else flowers.push([x, z, s * 0.6, i]);
    }

    // Những vạt lúa chín vàng óng rập rờn phía sau tường đá ong & sau đình làng chuẩn Phương án 1
    const rice = [];
    for (let u = -16; u <= 16; u += 1.05) {
      for (let v = -18.5; v <= -11.8; v += 1.05) {
        if (u > -5.5 && u < 8.8 && v > -15.5) continue;
        const [rx, rz] = uvToXZ(u + rnd(u * 13 + v) * 0.3, v + rnd(v * 17) * 0.3);
        rice.push([rx, rz, 0.88 + rnd(u * 7 + v) * 0.28, u + v]);
      }
    }
    for (let v = -11; v <= 5; v += 1.05) {
      for (let u = -16.5; u <= -11.2; u += 1.05) {
        const [rx, rz] = uvToXZ(u + rnd(u * 9) * 0.3, v + rnd(v * 11) * 0.3);
        rice.push([rx, rz, 0.88 + rnd(u + v * 5) * 0.28, u - v]);
      }
    }

    this.scene.add(
      M.scatter(geometry('khom_tre'), bamboo),
      M.scatter(geometry('cay_1'), beyond, false),
      M.scatter(M.tuft(5, 0.28, 0.16, 0x4c6628, 0x9ab44c), lawn, false),
      M.scatter(geometry('hoa'), flowers, false),
      M.scatter(M.tuft(9, 0.78, 0.3, 0x8a7c32, 0xf2c85b), rice, false),
    );
  }

  near(pos) {
    let best = null;
    let min = Infinity;
    for (const s of this.spots) {
      if (s.disabled) continue;
      const rawD = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (rawD > s.use) continue;
      // Độ trễ hysteresis 0.38m giúp nút #btn-act ổn định tuyệt đối, không nhấp nháy nhảy qua lại giữa Quýt và Cụp!
      const effD = s.id === this._lastNearId ? rawD - 0.38 : rawD;
      if (effD < min) {
        min = effD;
        best = s;
      }
    }
    this._lastNearId = best ? best.id : null;
    return best;
  }

  resolveCircle(pos, r) {
    let [u, v] = xzToUV(pos.x, pos.z);

    for (const [cu, cv, cr] of this.uvCircles) {
      const du = u - cu;
      const dv = v - cv;
      const d = Math.hypot(du, dv);
      if (d >= cr + r || d < 1e-4) continue;
      u = cu + (du / d) * (cr + r);
      v = cv + (dv / d) * (cr + r);
    }

    for (const [u0, v0, u1, v1] of this.uvBoxes) {
      const left = u - (u0 - r);
      const right = u1 + r - u;
      const top = v - (v0 - r);
      const bottom = v1 + r - v;
      const m = Math.min(left, right, top, bottom);
      if (m <= 0) continue;
      if (m === left) u -= left;
      else if (m === right) u += right;
      else if (m === top) v -= top;
      else v += bottom;
    }

    // Giới hạn vùng sân gạch + lối ra bến đò Ao Sen an toàn mượt mà
    u = Math.min(Math.max(u, -8.8 + r), 9.6 - r);
    v = Math.min(Math.max(v, -8.2 + r), 8.2 - r);

    const [nx, nz] = uvToXZ(u, v);
    pos.x = nx;
    pos.z = nz;
  }

  setWellRestored(restored) {
    const on = !!restored;
    if (this.well?.userData?.wellWater) this.well.userData.wellWater.visible = on;
    if (this.wellGlow) this.wellGlow.visible = on;

    // Cô Lái Đò Lam xuất hiện bên Bến Nước Ao Sen khi mạch nước đã thông (hoặc ?show_lam=1)
    if (this.lamEntry) {
      const showLam = on || this.forceShowLam;
      this.lamEntry.npc.root.visible = showLam;
      this.lamEntry.label.visible = showLam;
      const sp = this.spots.find((s) => s.id === 'lam');
      if (sp) sp.disabled = !showLam;
    }
  }

  _updateDogs(dt, playerPos) {
    if (!this.dogs) return;
    const { quyt, cup, waypointsUV } = this.dogs;
    const tmpPos = { x: 0, z: 0 };

    // --- 1. AI CHÓ CỎ "QUÝT" (Tuần sân đình, ngửi đất, gãi tai, chạy ra đứng chếch bên trái người chơi mừng rỡ) ---
    if (quyt.petT > 0) quyt.petT = Math.max(0, quyt.petT - dt);
    const distPlayerQ = playerPos ? Math.hypot(playerPos.x - quyt.x, playerPos.z - quyt.z) : 99;
    let qSpeed = 0;
    let qMode = 'idle';

    if (quyt.petT > 0) {
      qMode = 'pet';
      if (playerPos) quyt.yaw = Math.atan2(playerPos.x - quyt.x, playerPos.z - quyt.z);
    } else if (distPlayerQ < 4.6 && playerPos) {
      // Đứng đón ở góc lệch trái (+0.52 rad) cách 1.55m để không trùng vị trí với Cụp!
      const angFromP = Math.atan2(quyt.x - playerPos.x, quyt.z - playerPos.z);
      const greetX = playerPos.x + Math.sin(angFromP + 0.35) * 1.55;
      const greetZ = playerPos.z + Math.cos(angFromP + 0.35) * 1.55;
      const gdx = greetX - quyt.x;
      const gdz = greetZ - quyt.z;
      const gd = Math.hypot(gdx, gdz);
      if (distPlayerQ > 1.75 && gd > 0.25) {
        qSpeed = 2.25;
        qMode = 'walk';
        quyt.x += (gdx / gd) * qSpeed * dt;
        quyt.z += (gdz / gd) * qSpeed * dt;
        quyt.yaw = Math.atan2(gdx, gdz);
      } else {
        qMode = 'greet';
        quyt.yaw = Math.atan2(playerPos.x - quyt.x, playerPos.z - quyt.z);
      }
    } else if (quyt.pauseT > 0) {
      quyt.pauseT -= dt;
      qMode = quyt.idleAct;
    } else {
      const [tu, tv] = waypointsUV[quyt.wpIdx];
      const [tx, tz] = uvToXZ(tu, tv);
      const dx = tx - quyt.x;
      const dz = tz - quyt.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        quyt.wpIdx = (quyt.wpIdx + 1) % waypointsUV.length;
        quyt.pauseT = 2.4 + (quyt.wpIdx % 2) * 1.1;
        quyt.idleAct = quyt.wpIdx % 2 === 0 ? 'sniff' : 'scratch';
        qMode = quyt.idleAct;
      } else {
        qSpeed = 1.75;
        qMode = 'walk';
        const wantYaw = Math.atan2(dx, dz);
        quyt.x += (dx / dist) * qSpeed * dt;
        quyt.z += (dz / dist) * qSpeed * dt;
        quyt.yaw = wantYaw;
      }
    }

    // Chống Quýt đi xuyên vào Giếng Đá Ong, Miếu Gốc Đa hoặc đè lên người chơi
    tmpPos.x = quyt.x;
    tmpPos.z = quyt.z;
    this.resolveCircle(tmpPos, 0.38);
    if (playerPos) {
      const pdx = tmpPos.x - playerPos.x;
      const pdz = tmpPos.z - playerPos.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < 1.1 && pd > 1e-4) {
        tmpPos.x = playerPos.x + (pdx / pd) * 1.1;
        tmpPos.z = playerPos.z + (pdz / pd) * 1.1;
      }
    }
    quyt.x = tmpPos.x;
    quyt.z = tmpPos.z;

    // --- 2. AI CÚN CON "CỤP" (~1 tháng tuổi: lạch bạch chạy theo anh Quýt hoặc nằm phơi nắng chiều trước hiên thuốc) ---
    if (cup.petT > 0) cup.petT = Math.max(0, cup.petT - dt);
    const distPlayerC = playerPos ? Math.hypot(playerPos.x - cup.x, playerPos.z - cup.z) : 99;
    let cSpeed = 0;
    let cMode = 'idle';

    if (cup.petT > 0) {
      cMode = 'pet';
      if (playerPos) cup.yaw = Math.atan2(playerPos.x - cup.x, playerPos.z - cup.z);
    } else if (distPlayerC < 3.1 && playerPos) {
      cup.nappingT = 0;
      // Cụp đứng đón ở hướng tách biệt với anh Quýt (>= 1.15m cách Quýt) để không bao giờ đè mesh hay đè tên!
      const qAng = Math.atan2(quyt.x - playerPos.x, quyt.z - playerPos.z);
      const targetAng = qAng + 1.15;
      const greetX = playerPos.x + Math.sin(targetAng) * 1.32;
      const greetZ = playerPos.z + Math.cos(targetAng) * 1.32;
      const gdx = greetX - cup.x;
      const gdz = greetZ - cup.z;
      const gd = Math.hypot(gdx, gdz);
      if (gd > 0.22) {
        cSpeed = 1.38;
        cMode = 'walk';
        cup.x += (gdx / gd) * cSpeed * dt;
        cup.z += (gdz / gd) * cSpeed * dt;
        cup.yaw = Math.atan2(gdx, gdz);
      } else {
        cMode = 'greet';
        cup.yaw = Math.atan2(playerPos.x - cup.x, playerPos.z - cup.z);
      }
    } else if (cup.nappingT > 0) {
      cup.nappingT -= dt;
      cMode = 'nap';
    } else {
      cup.napTimer -= dt;
      if (cup.napTimer <= 0 && qSpeed < 0.1) {
        cup.nappingT = 5.5;
        cup.napTimer = 16.0;
        cMode = 'nap';
      } else {
        const followX = quyt.x - Math.sin(quyt.yaw - 0.55) * 1.28;
        const followZ = quyt.z - Math.cos(quyt.yaw - 0.55) * 1.28;
        const dx = followX - cup.x;
        const dz = followZ - cup.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          cSpeed = Math.min(1.62, 0.85 + dist * 0.6);
          cMode = 'walk';
          cup.x += (dx / dist) * cSpeed * dt;
          cup.z += (dz / dist) * cSpeed * dt;
          cup.yaw = Math.atan2(dx, dz);
        } else {
          cMode = 'idle';
        }
      }
    }

    // Lực tách đôi chó (Separation >= 1.1m) + chống Cụp đi xuyên vào Giếng Đá Ong!
    const sepDx = cup.x - quyt.x;
    const sepDz = cup.z - quyt.z;
    const sepD = Math.hypot(sepDx, sepDz);
    if (sepD < 1.12) {
      const nx = sepD > 1e-4 ? sepDx / sepD : 0.707;
      const nz = sepD > 1e-4 ? sepDz / sepD : 0.707;
      cup.x = quyt.x + nx * 1.12;
      cup.z = quyt.z + nz * 1.12;
    }
    tmpPos.x = cup.x;
    tmpPos.z = cup.z;
    this.resolveCircle(tmpPos, 0.34);
    if (playerPos) {
      const pdx = tmpPos.x - playerPos.x;
      const pdz = tmpPos.z - playerPos.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < 0.95 && pd > 1e-4) {
        tmpPos.x = playerPos.x + (pdx / pd) * 0.95;
        tmpPos.z = playerPos.z + (pdz / pd) * 0.95;
      }
    }
    cup.x = tmpPos.x;
    cup.z = tmpPos.z;

    quyt.model.root.position.set(quyt.x, 0, quyt.z);
    quyt.model.root.rotation.y = quyt.yaw;
    quyt.label.position.set(quyt.x, 0.98, quyt.z);
    quyt.spot.x = quyt.x;
    quyt.spot.z = quyt.z;
    quyt.model.animate(this.t, dt, { speed: qSpeed, mode: qMode, petT: quyt.petT });

    cup.model.root.position.set(cup.x, 0, cup.z);
    cup.model.root.rotation.y = cup.yaw;
    cup.label.position.set(cup.x, 0.66, cup.z);
    cup.spot.x = cup.x;
    cup.spot.z = cup.z;
    cup.model.animate(this.t, dt, { speed: cSpeed, mode: cMode, petT: cup.petT });
  }

  update(dt, playerPos = null) {
    this.t += dt;
    for (const s of Object.values(this.questMarks || {})) s.scale.setScalar(0.72 + Math.sin(this.t * 4) * 0.05);
    for (const p of this.people) {
      if (p.root.visible) p.animate(this.t);
    }
    this.buffalo.update(dt);
    this._updateDogs(dt, playerPos);

    // Vòm xoáy Cổng Mê Thành & Lửa Lò Rèn Đa Sỹ
    this.mist.material.opacity = 0.68 + Math.sin(this.t * 2.1) * 0.14;
    this.fire.material.emissiveIntensity = 1.65 + Math.sin(this.t * 9.5) * 0.28 + Math.sin(this.t * 23) * 0.16;

    // Nhịp thở tia nắng chiều God-Rays dưới tán đa cổ thụ
    if (this.banyan?.userData?.rayMat) {
      this.banyan.userData.rayMat.opacity = 0.072 + Math.sin(this.t * 1.2) * 0.018;
    }

    // Cập nhật lá đa rơi lả tả trong nắng chiều
    if (this.leafMesh) {
      const dummy = this._leafDummy;
      for (let i = 0; i < this.leavesData.length; i++) {
        const lf = this.leavesData[i];
        lf.y -= lf.vy * dt;
        if (lf.y < 0.04) lf.y = 6.2;
        const swayX = Math.sin(this.t * 1.6 + lf.phase) * 0.48;
        const swayZ = Math.cos(this.t * 1.3 + lf.phase) * 0.38;
        dummy.position.set(lf.ox + swayX, lf.y, lf.oz + swayZ);
        dummy.rotation.set(this.t * 1.8 + lf.phase, this.t * 1.2 + i, Math.sin(this.t * 2.2 + i) * 0.6);
        dummy.updateMatrix();
        this.leafMesh.setMatrixAt(i, dummy.matrix);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    // Cập nhật khói ống khói Lò Rèn Đa Sỹ & khói hương Miếu Gốc Đa
    if (this.smokePuffs) {
      for (let i = 0; i < this.smokePuffs.length; i++) {
        const sp = this.smokePuffs[i];
        const u = (this.t * sp.speed + sp.offset) % 1;
        const drift = u * sp.spread;
        sp.mesh.position.set(
          sp.origin.x + Math.sin(this.t * 1.4 + i) * drift * 0.4 + drift * 0.55,
          sp.origin.y + u * sp.height,
          sp.origin.z + Math.cos(this.t * 1.1 + i) * drift * 0.3 - drift * 0.35,
        );
        sp.mesh.scale.setScalar(sp.scale0 + u * (sp.scale1 - sp.scale0));
      }
    }
  }
}
