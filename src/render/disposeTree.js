// Trả lại GPU mọi thứ của một nhánh cảnh: hình khối, vật liệu, ảnh, bộ xương.
// Dùng khi bỏ cả một map. Hình hay ảnh dùng chung với chỗ khác vẫn an toàn:
// Three.js tự nạp lại lên GPU lần sau còn vẽ tới, chỉ tốn một chút thời gian.

function disposeMaterial(m, seen) {
  if (!m || seen.has(m)) return;
  seen.add(m);
  for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
  if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u?.value?.isTexture) u.value.dispose();
  m.dispose();
}

export function disposeTree(root) {
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) {
      seen.add(o.geometry);
      o.geometry.dispose();
    }
    if (Array.isArray(o.material)) for (const m of o.material) disposeMaterial(m, seen);
    else disposeMaterial(o.material, seen);
    o.skeleton?.dispose();
    o.shadow?.map?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}
