# Vũ khí nghề: file gốc HUY làm (2026-12-12)

HUY tải ảnh từ Gemini (theo đơn `docs/hinh-dich/DonHang_VuKhiNghe.md`) và tạo model 3D bằng Tencent HY 3D. Thư mục này là **file gốc**, chưa nén, game KHÔNG đọc trực tiếp từ đây.
Khi ghép: nén bằng `node tools/nen_do_vat.mjs <id> "nguon-hinh/vu-khi-nghe/<file>.glb"` (thêm món vào bảng MON, `muc: 'vu-khi'`), ra `src/assets/vu-khi/<id>.glb`, rồi ghi CREDITS (Tencent HY 3D).

| File ảnh | Món | id trong game | GLB |
|---|---|---|---|
| kiem dong.png | Kiếm đồng (đại kiếm) | ds_kd | chưa |
| riu.png | Rìu xéo | ds_rx | riu.glb ✔ (HUY gửi 2026-12-13) |
| giao.png | Giáo | ds_gi | giao.glb ✔ |
| dao gam.png | Dao găm | ds_dg | truong.glb ✔ (tên file bị đổi chỗ với gậy, Claude phát hiện khi xem model 2026-12-13) |
| khien.png | Khiên đồng (khiên tròn) | ds_kh | chưa |
| tu va.png | Tù và | ds_tv | chưa |
| cung.png | Cung (sơn đỏ, đầu chim Lạc) | xt_cu | cung.glb ✔ |
| no.png | Nỏ | xt_no | chưa |
| phi cham.png | Phi châm | xt_pc | chưa |
| phi tien.png | Phi tiễn | xt_pt | chưa |
| phich lich.png | Lôi châu | xt_lc | chưa |
| ao toi.png | Áo tơi lá | xt_at | ao toi.glb ✔ |
| chuoi cuom.png | Chuỗi cườm | ps_cc | chuoi cuom.glb ✔ |
| quat.png | Quạt lông | ps_ql | chưa |
| gay phep.png | Gậy thần | ps_gt | dao gam.glb ✔ (hình gậy chim Lạc) |
| ho lo.png | Quả bầu | ps_qb | chưa |
| bua chu.png | Bùa | ps_bu | bua.glb ✔ |
| hinh nhan.png | Hình nhân thế mạng | ps_mt | chưa |

Đủ 18 ảnh, 8/18 GLB (2026-12-13). File GLB gốc 25–45 MB mỗi file.
