// FILE MẪU cho AI VFX (Gemini) – KHÔNG phải hiệu ứng thật, game bỏ qua mọi file bắt đầu bằng "_".
// Chép file này thành src/vfx/effects/<vfxId>.js rồi sửa. Giao diện: GDD mục 11.5.
// ctx = { scene, quality, element, palette:{primary,secondary,glow,dark} (THREE.Color), warningColor,
//         origin (Vector3, hiệu ứng BÁM thì VfxManager cập nhật mỗi khung), direction (Vector3 đã chuẩn hóa),
//         targetPoint, radius, timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1) }
import * as THREE from 'three';

// Dùng lại geometry giữa các lần phát (GDD 11.5)
const sharedGeo = new THREE.RingGeometry(0.85, 1, 48);

export default {
  id: '_mau_hieu_ung',
  budget: { low: 0, mid: 0, high: 0 },
  create(ctx) {
    const mat = new THREE.MeshBasicMaterial({
      color: ctx.palette.primary,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(sharedGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(ctx.origin);
    ring.position.y = 0.05;
    ctx.scene.add(ring);

    let phase = 'charge';
    let t = 0;
    return {
      update(dt) {
        t += dt * 1000;
        const { charge, burst, fade } = ctx.timing;
        if (phase === 'charge') mat.opacity = Math.min(1, t / charge) * 0.4;
        if (phase === 'burst') ring.scale.setScalar(ctx.radius * Math.min(1, (t - charge) / burst));
        if (phase === 'fade') mat.opacity = 1 - Math.min(1, (t - charge - burst) / fade);
      },
      onPhase(p) {
        phase = p;
        if (p === 'burst') {
          mat.opacity = 1;
          return { shake: 0.2 }; // xin VfxManager rung màn hình
        }
        return null;
      },
      isDone() {
        return false;
      },
      dispose() {
        ring.removeFromParent();
        mat.dispose(); // KHÔNG dispose sharedGeo vì dùng chung
      },
    };
  },
};
