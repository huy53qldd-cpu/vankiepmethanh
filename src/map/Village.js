import * as THREE from 'three';
import data from '../data/village.json';
import * as M from '../render/villageModels.js';

// Làng Thát Đoài (GDD 8): cảnh riêng, dùng chung đèn và nhân vật với mê cung.
// Cung cấp va chạm (resolveCircle) như MapView, và cổng / người làng đang đứng gần.

const DAY = '#b9c9a0';

function groundTexture([w, h]) {
  const k = 20; // điểm ảnh mỗi mét
  const c = document.createElement('canvas');
  c.width = w * k;
  c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  g.fillStyle = '#7d9350';
  g.fillRect(0, 0, w, h);
  const line = (...pts) => {
    g.beginPath();
    for (const p of pts) g.lineTo(...p);
    g.stroke();
  };
  // Đường đất nối cổng, chợ, đình, lò rèn
  const { gate, npcs } = data;
  const smith = npcs.find((n) => n.id === 'tho_ren');
  const seller = npcs.find((n) => n.id === 'ba_hang');
  g.strokeStyle = '#b3935f';
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 3.2;
  line([0, gate.z], [gate.x, gate.z], [12, 17], [26, 17], [smith.x, smith.z + 1.5]);
  line([12, 17], [seller.x + 1, seller.z]);
  // Sân đình lát gạch
  g.fillStyle = '#a8644a';
  g.fillRect(12, 8, 14, 7.5);
  g.strokeStyle = 'rgba(70,30,20,0.55)';
  g.lineWidth = 0.05;
  for (let y = 8, r = 0; y < 15.5; y += 0.5, r++) {
    line([12, y], [26, y]);
    for (let x = 12 + (r % 2) * 0.5; x < 26; x++) line([x, y], [x, y + 0.5]);
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 2 ? 'rgba(40,50,15,0.14)' : 'rgba(255,245,200,0.1)';
    g.fillRect(Math.random() * w, Math.random() * h, 0.16, 0.16);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Village {
  constructor() {
    const [w, h] = data.size;
    this.active = false;
    this.name = data.name;
    this.spawn = data.spawn;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(DAY);
    this.scene.fog = new THREE.Fog(DAY, 30, 62);
    const put = (obj, x, z, deg = 0) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = (deg * Math.PI) / 180;
      this.scene.add(obj);
    };
    const flat = (pw, ph, mat, y) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(w / 2, y, h / 2);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    flat(160, 160, new THREE.MeshStandardMaterial({ color: 0x8aa352, roughness: 1 }), -0.04); // đồng lúa
    flat(w, h, new THREE.MeshStandardMaterial({ map: groundTexture(data.size), roughness: 1 }), 0);

    put(M.makeDinh(), 19, 4.2);
    put(M.makeBanyan(), 5.5, 5.5);
    put(M.makeWell(), 21, 21.5);
    const forge = M.makeForge();
    put(forge.root, 31, 6);
    this.fire = forge.fire;
    put(M.makeStall(), 5, 24, 90);
    const gate = M.makeGate();
    put(gate.root, 1.2, data.gate.z, 90);
    this.mist = gate.mist;

    // Lũy tre hai mép xa, hàng rào thấp hai mép gần camera
    const bamboo = [];
    for (let x = 0.5; x < w; x += 1.7) bamboo.push([x, -0.8]);
    for (let z = 0.5; z < h; z += 1.7) if (Math.abs(z - data.gate.z) > 3.4) bamboo.push([-0.8, z]);
    this.scene.add(M.makeBamboo(bamboo), M.makeFence([0, h], [w, h]), M.makeFence([w, 0], [w, h]));

    // Vật cản: hộp [x0, z0, x1, z1] và hình tròn [x, z, bán kính]
    this.boxes = [
      [13, 1, 25, 7.5],
      [28.4, 4, 33.6, 7.8],
      [3.2, 21.9, 6.8, 26.1],
      [-9, data.gate.z - 2.7, 1.9, data.gate.z + 2.7],
    ];
    this.circles = [[5.5, 5.5, 2.4], [21, 21.5, 1.25]];
    this.spots = [{ ...data.gate, id: 'gate' }];
    const label = (name, role, x, y, z) => {
      const s = M.makeLabel(name, role);
      s.position.set(x, y, z);
      this.scene.add(s);
    };
    label('Cổng làng', 'Đường vào mê thành', data.gate.x, 1.6, data.gate.z);
    for (const n of data.npcs) {
      put(M.makeNpc(n.id), n.x, n.z, n.face);
      label(n.name, n.role, n.x, 2.75, n.z);
      this.circles.push([n.x, n.z, 0.5]);
      this.spots.push(n);
    }
  }

  // Cổng hoặc người làng gần nhất trong tầm, hoặc null
  near(pos) {
    let best = null;
    let min = Infinity;
    for (const s of this.spots) {
      const d = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (d > s.use || d >= min) continue;
      min = d;
      best = s;
    }
    return best;
  }

  resolveCircle(pos, r) {
    for (const [x, z, cr] of this.circles) {
      const dx = pos.x - x;
      const dz = pos.z - z;
      const d = Math.hypot(dx, dz);
      if (d >= cr + r || d < 1e-4) continue;
      pos.x = x + (dx / d) * (cr + r);
      pos.z = z + (dz / d) * (cr + r);
    }
    // Đẩy ra cạnh gần nhất của hộp
    for (const [x0, z0, x1, z1] of this.boxes) {
      const left = pos.x - (x0 - r);
      const right = x1 + r - pos.x;
      const top = pos.z - (z0 - r);
      const bottom = z1 + r - pos.z;
      const m = Math.min(left, right, top, bottom);
      if (m <= 0) continue;
      if (m === left) pos.x -= left;
      else if (m === right) pos.x += right;
      else if (m === top) pos.z -= top;
      else pos.z += bottom;
    }
    const [w, h] = data.size;
    pos.x = Math.min(Math.max(pos.x, r + 0.3), w - r - 0.3);
    pos.z = Math.min(Math.max(pos.z, r + 0.3), h - r - 0.3);
  }

  update(dt) {
    this.t += dt;
    this.mist.material.opacity = 0.4 + Math.sin(this.t * 1.6) * 0.12;
    this.fire.material.emissiveIntensity = 1.5 + Math.sin(this.t * 9) * 0.25 + Math.sin(this.t * 23) * 0.15;
  }
}
