import { camera } from '../data/render.json';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { khongKhiCua } from '../render/khongKhi.js';
import { hasRoomModel, placeRoomModel } from './RoomModels.js';

// Mốc cảnh ở chỗ xuất phát: vào tầng là thấy ngay một công trình cổ phía trước, không phải bãi đất trống.
// Dùng lại 6 món đồ đá đã có sẵn trong game (đã tải từ đầu), mỗi tầng thêm 2 - 4 lượt vẽ.
// Mỗi món: [tên, đi lên màn hình (m), sang phải (m), cỡ, xoay (độ), bán kính chặn đường]
const CONG = '2_cong_thanh_da_ong_sap';
const TRONG = '1_trong_dong_co_chim_dat';
const GOC = '3_goc_da_co_thu_re_banh';
const BIA = '4_bia_da_tran_yem_gay';
const CAY = '5_than_cay_muc_da_reu';
const TRU = 'tru_bieu';

const BO_CUC = {
  // Cổng thành đá ong sập, hai trụ biểu dẫn lối
  cong: [[CONG, 8.6, 0.4, 1.12, 8, 0], [TRU, 5.0, -4.3, 1, 0, 0.42], [TRU, 5.0, 4.9, 1, 0, 0.42], [CAY, 6.4, -7.4, 0.95, 35, 1.3]],
  // Trống đồng khổng lồ chìm nghiêng dưới đất
  trong: [[TRONG, 8.4, -2.6, 1.05, 20, 2.3], [BIA, 6.6, 4.6, 1, -18, 0.95], [BIA, 9.6, 2.6, 0.86, 24, 0.85]],
  // Gốc đa cổ thụ và bia trấn yểm
  goc: [[GOC, 8.2, 3.0, 1.05, -20, 2.2], [BIA, 6.4, -3.6, 1.05, 16, 0.95], [CAY, 9.4, -6.2, 1.05, -30, 1.4]],
  // Lối thần đạo: hai hàng trụ biểu chạy về phía bia lớn
  thanDao: [[BIA, 10.4, 0.2, 1.5, 0, 1.4], [TRU, 5.2, -2.9, 1, 0, 0.42], [TRU, 5.2, 3.3, 1, 0, 0.42], [TRU, 8.0, -2.9, 1.08, 0, 0.42], [TRU, 8.0, 3.3, 1.08, 0, 0.42]],
};
const THU_TU = ['goc', 'thanDao', 'trong', 'cong', 'goc', 'thanDao', 'trong', 'cong'];

export function datMocXuatPhat(map, mapDef) {
  if (!mapDef || mapDef.biome === 'thanh_co_loa') return; // Cổ Loa đã có cổng thành riêng
  // Chỉ vài map hợp cảnh mới dựng mốc đá; map khác đã có cảnh vật riêng ngay chỗ xuất phát
  const kk = khongKhiCua(mapDef.biome);
  const bo = BO_CUC[kk ? kk.moc : THU_TU[(mapDef.index - 1) % THU_TU.length]];
  if (!bo) return;
  const [cx, cz] = map.maze.startRoom.center;
  const goc = (camera.yaw * Math.PI) / 180;
  const len = [-Math.sin(goc), -Math.cos(goc)];
  const phai = [Math.cos(goc), -Math.sin(goc)];
  const vat = map.biome.solidObstacles;
  const theo = {};
  for (const [ten, xa, ngang, scale, xoay, r] of bo) {
    if (!hasRoomModel(ten)) continue;
    const x = cx + len[0] * xa + phai[0] * ngang;
    const z = cz + len[1] * xa + phai[1] * ngang;
    // Vướng tường hoặc cảnh sẵn có của tầng thì bỏ món đó
    const rong = Math.max(r, 0.6);
    if (map.isWallAt(x, z) || vat.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rong)) continue;
    const a = goc + (xoay * Math.PI) / 180;
    (theo[ten] ||= []).push({ x, z, y: map.heightAt(x, z) - 0.1, dx: Math.sin(a), dz: Math.cos(a), scale });
    if (r) vat.push({ x, z, r });
    else for (const s of [-1, 1]) vat.push({ x: x + Math.cos(a) * s * 2.8 * scale, z: z - Math.sin(a) * s * 2.8 * scale, r: 0.9 });
  }
  for (const [ten, cho] of Object.entries(theo)) {
    const m = placeRoomModel(ten, cho, { color: '#ded2ba', emissive: '#2a2116', shadow: true });
    m.material = patchWallOcclusion(m.material);
    map.group.add(m);
  }
}
