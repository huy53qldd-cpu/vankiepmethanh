import * as THREE from 'three';

// Cảnh thử của việc 1.1: sân đá có vòng hoa văn trống đồng, vài cột đá để
// thấy rõ góc camera chéo, và một nhân vật tạm (khối hình). Map thật làm ở 1.3,
// model thật ở các việc sau.

function drumTexture(size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const m = size / 2;

  g.fillStyle = '#5b4a36';
  g.fillRect(0, 0, size, size);

  // Vân đá ngẫu nhiên nhẹ
  for (let i = 0; i < 2500; i++) {
    const v = 70 + Math.random() * 40;
    g.fillStyle = `rgba(${v + 20},${v + 8},${v - 10},0.12)`;
    g.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }

  g.strokeStyle = '#d9a441';
  g.fillStyle = '#d9a441';
  g.lineCap = 'round';

  // Ngôi sao nhiều cánh ở tâm (mặt trống đồng Đông Sơn)
  const rays = 14;
  g.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const a = (i / (rays * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? size * 0.11 : size * 0.035;
    g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  g.closePath();
  g.globalAlpha = 0.85;
  g.fill();

  // Các vành đồng tâm
  g.globalAlpha = 0.7;
  const rings = [0.13, 0.17, 0.24, 0.28, 0.4, 0.44, 0.48];
  for (const r of rings) {
    g.lineWidth = size * 0.006;
    g.beginPath();
    g.arc(m, m, size * r, 0, Math.PI * 2);
    g.stroke();
  }

  // Vành chấm tròn
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    g.beginPath();
    g.arc(m + Math.cos(a) * size * 0.205, m + Math.sin(a) * size * 0.205, size * 0.008, 0, Math.PI * 2);
    g.fill();
  }

  // Vành chim Lạc cách điệu (hình mũi tên bay theo vòng)
  const birds = 10;
  for (let i = 0; i < birds; i++) {
    const a = (i / birds) * Math.PI * 2;
    g.save();
    g.translate(m + Math.cos(a) * size * 0.34, m + Math.sin(a) * size * 0.34);
    g.rotate(a + Math.PI / 2);
    g.lineWidth = size * 0.006;
    g.beginPath();
    g.moveTo(-size * 0.045, size * 0.012);
    g.lineTo(0, -size * 0.012);
    g.lineTo(size * 0.045, size * 0.012);
    g.moveTo(0, -size * 0.012);
    g.lineTo(0, size * 0.03);
    g.stroke();
    g.restore();
  }

  // Vành răng cưa ngoài
  g.lineWidth = size * 0.004;
  g.beginPath();
  const teeth = 72;
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = size * (i % 2 === 0 ? 0.455 : 0.47);
    g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function tileTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#4a3c2c';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const v = 60 + Math.random() * 30;
    g.fillStyle = `rgba(${v + 15},${v + 5},${v - 8},0.25)`;
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  g.strokeStyle = 'rgba(20,14,8,0.8)';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, size - 3, size - 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(30, 30);
  tex.anisotropy = 4;
  return tex;
}

export function buildTestScene(scene) {
  // Sân lát đá
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Mặt trống đồng giữa sân
  const drum = new THREE.Mesh(
    new THREE.CircleGeometry(6, 64),
    new THREE.MeshStandardMaterial({ map: drumTexture(), roughness: 0.6, metalness: 0.25 }),
  );
  drum.rotation.x = -Math.PI / 2;
  drum.position.y = 0.01;
  drum.receiveShadow = true;
  scene.add(drum);

  // Cột đá quanh sân (dùng instancing theo GDD 12.3)
  const pillarGeo = new THREE.BoxGeometry(1, 4, 1);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x6d5a44, roughness: 0.9 });
  const count = 12;
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, count);
  pillars.castShadow = true;
  pillars.receiveShadow = true;
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    mtx.makeTranslation(Math.cos(a) * 10, 2, Math.sin(a) * 10);
    pillars.setMatrixAt(i, mtx);
  }
  scene.add(pillars);

  // Nhân vật tạm: thân trụ màu chàm, đầu, nón lá, thanh đoản kiếm
  const hero = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.9, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x2c3e66, roughness: 0.8 }),
  );
  body.position.y = 0.8;
  body.castShadow = true;
  hero.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe0b48a, roughness: 0.7 }),
  );
  head.position.y = 1.62;
  head.castShadow = true;
  hero.add(head);

  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 0.32, 20),
    new THREE.MeshStandardMaterial({ color: 0xd8c08a, roughness: 0.9 }),
  );
  hat.position.y = 1.86;
  hat.castShadow = true;
  hero.add(hat);

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.06, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xf2e7c4, metalness: 0.8, roughness: 0.25 }),
  );
  blade.position.set(0.45, 0.9, 0.35);
  blade.castShadow = true;
  hero.add(blade);

  scene.add(hero);

  let t = 0;
  return {
    hero,
    parts: { body },
    update(dt) {
      t += dt;
      // Thở nhẹ cho thấy cảnh đang chạy
      body.scale.y = 1 + Math.sin(t * 2.2) * 0.02;
      blade.rotation.z = Math.sin(t * 1.5) * 0.08;
    },
  };
}
