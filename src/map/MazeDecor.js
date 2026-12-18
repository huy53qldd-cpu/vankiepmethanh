import * as THREE from 'three';

function poolTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.75)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.26)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Quầng sáng hắt xuống đất theo đúng cao độ 3D. spots: [x, z, đường kính, màu, cao_độ_sàn?]
export function glowPools(spots) {
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    spots.length,
  );
  spots.forEach(([x, z, s, color, y = 0], i) => {
    m.setMatrixAt(i, new THREE.Matrix4().makeScale(s, 1, s).setPosition(x, y + 0.075, z));
    m.setColorAt(i, new THREE.Color(color));
  });
  m.computeBoundingSphere();
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
}
