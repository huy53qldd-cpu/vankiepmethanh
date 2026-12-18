# Sổ Tay Đặc Tả Mô Hình 3D Trang Bị & Vũ Khí 5 Phẩm Giai (Bàn Giao Tencent HY 3D)

> ⚡ **BẢNG DỰNG 3D NHANH (CLICK TÊN FILE HIỆN ẢNH + CHUỘT PHẢI COPY ĐƯỜNG DẪN):** Mở **[danh-sach-3d.html](../danh-sach-3d.html)** (`http://localhost:5173/danh-sach-3d.html`) → Tab **"Vũ Khí & Giáp (15)"** để xem ngay ảnh mẫu nền xám và copy đường dẫn Windows chỉ bằng 1 cú click chuột phải!

Tài liệu này liệt kê đầy đủ **100% danh mục mô hình 3D (`.glb`) cần dựng** cho hệ thống Trang bị 50 Tầng của **Vạn Kiếp Mê Thành**, đồng bộ trực tiếp với `src/data/items/rarities.json` và `src/data/items/bases.json`.

---

## 1. Thống Kê Tổng Quan Số Lượng Mô Hình 3D Cần Dựng (`160` Models, Đã Có Sẵn `12` GLB)

| Nhóm trang bị | Số dòng gốc | Số Phẩm Giai | Tổng số Model 3D | Đã có GLB thật | Còn cần dựng trên Tencent HY 3D |
|---|---:|---:|---:|---:|---:|
| **Vũ khí chính (`vu_khi_chinh`)** | 12 dòng | 5 Giai (`Tân Thủ → Thiên`) | **60** | **9** (`Hoàng Giai`: `ds_kd`, `ds_rx`, `ds_gi`, `xt_cu`, `tt_cg`, `ps_gt`, `ps_cc`, `tt_nt` + `tt_dk` code) | **51** |
| **Pháp bảo / Vũ khí phụ (`vu_khi_phu`)** | 10 dòng | 5 Giai (`Tân Thủ → Thiên`) | **50** | **3** (`ds_dg`, `xt_at`, `ps_bu`) | **47** |
| **Phòng cụ Nhánh Chiến Giáp (`chien_giap`)** | 5 ô (`Mũ, Áo, Quần, Uyển, Ngoa`) | 5 Giai (`Tân Thủ → Thiên`) | **25** (5 bộ × 5 mảnh) | **2** (`mu`, `giap_tay` cơ bản trong GLB nhân vật) | **23** (hoặc 5 bộ Full-Body Nam/Nữ) |
| **Phòng cụ Nhánh Đạo Bào / Pháp Y (`dao_bao`)** | 5 ô (`Quan, Bào, Thường, Tụ, Hài`) | 5 Giai (`Tân Thủ → Thiên`) | **25** (5 bộ × 5 mảnh) | **0** (đang dùng vải thô Tân Thủ + đổi sắc độ shader) | **25** (hoặc 5 bộ Full-Body Nam/Nữ) |
| **TỔNG CỘNG TOÀN GAME (50 MAP)** | **32 dòng** | **5 Giai** | **160** | **14** | **146** |

---

## 2. Quy Chuẩn Kỹ Thuật Chung Khi Xuất `.glb` Từ Tencent HY 3D

1. **Hệ trục & Tâm cầm nắm (`Pivot`):**
   - **Vũ khí cầm 1 tay (`Đoản kiếm, Đại kiếm, Quạt lông, Phi châm, Dao găm, Tù và, Hồ lô, Bùa`):** Gốc `(0, 0, 0)` đặt ngay **tâm nắm lòng bàn tay phải**, thân/lưỡi hướng dọc trục `+Y` (hoặc `+Z`), mặt bén hướng `+X`.
   - **Vũ khí cán dài cầm 2 tay (`Rìu xéo, Trường thương, Gậy thần`):** Gốc `(0, 0, 0)` đặt tại tâm cán, trục cán chạy dọc `+Y` (tổng chiều dài Rìu `1.38m`, Thương `2.05m`, Gậy `1.65m`).
   - **Cung & Nỏ (`Cung gỗ, Cung đỏ, Nỏ liên châu`):** Gốc `(0, 0, 0)` đặt tại **báng cầm tay trái**, cánh cung mở dọc trục `Y`, hướng bắn `+Z`.
   - **Trang phục / Giáp trụ (`Chiến Giáp` & `Đạo Bào`):** Dựng ở tư thế **Standard Mixamo A-Pose / T-Pose đối xứng**, chân chạm `Y = 0`, chiều cao chuẩn Nam `1.74m` / Nữ `1.64m` để khớp trực tiếp lên bộ xương chuẩn `mixamorig:*` đã chuẩn hóa ở Chặng 1.
2. **Ngân sách Đa giác & Texture PBR:**
   - Vũ khí chính: `1,800 – 3,500 tris`, texture `1024×1024` (`BaseColor + Normal + Roughness/Metallic + Emissive`).
   - Pháp bảo phụ: `800 – 1,800 tris`, texture `512×512`.
   - Bộ trang phục (5 mảnh gộp hoặc tách `mu_*, ao_*, quan_*, giap_tay_*, giap_chan_*`): `6,000 – 10,000 tris` trọn bộ, texture `1024×1024` nén WebP qua `tools/nen_do_vat.mjs`.
3. **Quy luật Thẩm mỹ 5 Phẩm Giai (Tăng dần độ lộng lẫy — chỉ nhìn thoáng qua là nhận ra ngay cấp độ):**
   - **Giai 1 — Tân Thủ / Phàm Giai (Map 1–10):** Vật liệu mộc mạc dân gian Việt cổ (tre già, gỗ rừng, sắt rèn thô, đá mài, vải thô nâu/chàm, dây gai, rơm cói). Bề mặt nhám (`roughness 0.78–0.90`), không chạm vàng, không phát sáng.
   - **Giai 2 — Hoàng Giai (Map 11–20):** Đồng thau Đông Sơn đúc hoa văn mặt trời – chim Lạc, da thuộc dày nẹp đồng, vải gai/lụa đạo sĩ sơ cấp viền chỉ đồng ấm (`roughness 0.50`, ánh kim đồng ấm).
   - **Giai 3 — Huyền Giai (Map 21–30):** Hàn thiết tinh luyện ánh thép xanh đen khảm vân bạc (`ngân văn`), huyền y chàm sẫm thêu linh phù phát quang lam ngọc (`emissive cyan`).
   - **Giai 4 — Địa Giai (Map 31–40):** Cổ đồng mạ kim nạm bảo ngọc Lạc Việt, giáp vảy linh thú Giao Long, thiên tằm pháp y tím kim tôn quý có chi tiết phù văn lơ lửng quanh vai/chuôi.
   - **Giai 5 — Thiên Giai (Map 41–50):** Thần binh hộ quốc hoàng kim chạm rồng Lạc Hồng, long lân thần giáp & tiên gia vũ y nửa thực nửa linh quang; chừa rãnh mạch sáng (`emissive mask` trắng tinh) để game tự phủ shader **Ánh Kim Hoàng Gia + Cực Quang Lưu Ly 7 Màu (7-Color Prismatic Iridescence)**.

---

## 3. Bảng Đặc Tả 60 Mô Hình Vũ Khí Chính (`12 Dòng × 5 Giai`)

| Mã gốc (`base`) | Kỹ năng | Giai 1: Tân Thủ (Map 1–10) | Giai 2: Hoàng Giai (Map 11–20) | Giai 3: Huyền Giai (Map 21–30) | Giai 4: Địa Giai (Map 31–40) | Giai 5: Thiên Giai (Map 41–50) |
|---|---|---|---|---|---|---|
| `doan_kiem` | `tt_dk` | `vk_tt_dk_1.glb` — Đoản Kiếm Sắt Thô (chuôi quấn dây gai) | `vk_tt_dk_2.glb` — Đoản Kiếm Đồng Thau Đông Sơn | `vk_tt_dk_3.glb` — Hàn Thiết Đoản Kiếm ngân văn | `vk_tt_dk_4.glb` — Ngọc Lũ Linh Kiếm khảm ngọc | `vk_tt_dk_5.glb` — Thiên Quang Thần Kiếm lưu ly 7 màu |
| `cung_go` | `tt_cg` | `vk_tt_cg_1.glb` — Cung Tre Dây Gai | *(Đã có `cung_go.glb`)* Cung Gỗ Sơn Thau | `vk_tt_cg_3.glb` — Thiết Thai Linh Cung | `vk_tt_cg_4.glb` — Bích Ngọc Trường Cung | `vk_tt_cg_5.glb` — Nhật Nguyệt Thần Cung |
| `manh_ngoc` | `tt_nt` | `vk_tt_nt_1.glb` — Đá Cuội Linh Khí | *(Đã có `ngoc_tho.glb`)* Mảnh Ngọc Tàn Phiến | `vk_tt_nt_3.glb` — Hàn Ngọc Linh Phiến | `vk_tt_nt_4.glb` — Cổ Ngọc Giao Long Ấn | `vk_tt_nt_5.glb` — Hồng Hoang Thiên Ngọc |
| `kiem_dong` | `ds_kd` | `vk_ds_kd_1.glb` — Trọng Kiếm Sắt Rèn Thô | *(Đã có `dai_kiem_dong.glb`)* Đại Kiếm Đồng Tượng Người | `vk_ds_kd_3.glb` — Huyền Thiết Trọng Kiếm | `vk_ds_kd_4.glb` — Trấn Nhạc Bảo Kiếm nạm ngọc | `vk_ds_kd_5.glb` — Thuận Thiên Thần Kiếm rồng vàng |
| `riu_xeo` | `ds_rx` | `vk_ds_rx_1.glb` — Rìu Đá Thô Sơ buộc dây mây | *(Đã có `ds_rx.glb`)* Rìu Xéo Đồng Đông Sơn | `vk_ds_rx_3.glb` — Hàn Thiết Chiến Phủ | `vk_ds_rx_4.glb` — Cổ Đồng Bảo Ngọc Phủ | `vk_ds_rx_5.glb` — Khai Thiên Thần Phủ cực quang |
| `thuong_dong` | `ds_gi` | `vk_ds_gi_1.glb` — Giáo Tre Mũi Sắt Thô | *(Đã có `ds_gi.glb`)* Trường Thương Đồng Lạc Việt | `vk_ds_gi_3.glb` — Ngân Văn Hàn Thương | `vk_ds_gi_4.glb` — Long Lân Phá Trận Thương | `vk_ds_gi_5.glb` — Thiên Uy Thần Thương long vũ |
| `cung_do` | `xt_cu` | `vk_xt_cu_1.glb` — Cung Gỗ Cánh Ngắn mộc | *(Đã có `xt_cu.glb`)* Cung Đỏ Chim Lạc | `vk_xt_cu_3.glb` — Ngân Dực Huyền Cung | `vk_xt_cu_4.glb` — Chu Tước Bảo Cung | `vk_xt_cu_5.glb` — Cửu Nhật Lạc Hồng Cung |
| `no_lien_chau` | `xt_no` | `vk_xt_no_1.glb` — Nỏ Tre Đơn Sơ | `vk_xt_no_2.glb` — Nỏ Đồng Liên Châu | `vk_xt_no_3.glb` — Hàn Thiết Liên Nỏ | `vk_xt_no_4.glb` — Kim Quy Thần Cơ Nỏ | `vk_xt_no_5.glb` — Cổ Loa Thiên Cơ Thần Nỏ |
| `phi_cham` | `xt_pc` | `vk_xt_pc_1.glb` — Gai Tre Vót Nhọn | `vk_xt_pc_2.glb` — Phi Châm Đồng Thau | `vk_xt_pc_3.glb` — Ngân Quang Điểm Huyệt Châm | `vk_xt_pc_4.glb` — Tử Ngọc Truy Hồn Châm | `vk_xt_pc_5.glb` — Thất Sắc Lưu Ly Thần Châm |
| `chuoi_cuom` | `ps_cc` | `vk_ps_cc_1.glb` — Chuỗi Hạt Gỗ Mộc | *(Đã có `ps_cc.glb`)* Chuỗi Cườm Đồng Cổ | `vk_ps_cc_3.glb` — Ngân Châu Tụ Linh Tràng | `vk_ps_cc_4.glb` — Lưu Ly Bảo Châu | `vk_ps_cc_5.glb` — Thái Cực Hỗn Nguyên Châu |
| `quat_long` | `ps_ql` | `vk_ps_ql_1.glb` — Quạt Lá Cọ Khô | `vk_ps_ql_2.glb` — Quạt Lông Chim Lạc | `vk_ps_ql_3.glb` — Ngân Vũ Phong Phiến | `vk_ps_ql_4.glb` — Khổng Tước Linh Vũ Phiến | `vk_ps_ql_5.glb` — Cửu Thiên Phượng Vũ Thần Phiến |
| `gay_than` | `ps_gt` | `vk_ps_gt_1.glb` — Gậy Gỗ Rừng Già cong tự nhiên | *(Đã có `ps_gt.glb`)* Trượng Đồng Khắc Phù | `vk_ps_gt_3.glb` — Hàn Thiết Linh Trượng | `vk_ps_gt_4.glb` — Bích Ngọc Long Đầu Trượng | `vk_ps_gt_5.glb` — Vạn Pháp Thiên Tôn Quyền Trượng |

---

## 4. Bảng Đặc Tả 50 Mô Hình Pháp Bảo / Vũ Khí Phụ (`10 Dòng × 5 Giai`)

| Mã gốc (`base`) | Kỹ năng | Giai 1: Tân Thủ | Giai 2: Hoàng Giai | Giai 3: Huyền Giai | Giai 4: Địa Giai | Giai 5: Thiên Giai |
|---|---|---|---|---|---|---|
| `phu_ngoc_boi` | Tán Tu | `pb_tt_1.glb` — Bùa Gỗ Bình An | `pb_tt_2.glb` — Ngọc Bội Thô Đông Sơn | `pb_tt_3.glb` — Huyền Ngọc Hộ Tâm Bội | `pb_tt_4.glb` — Địa Linh Giao Long Bội | `pb_tt_5.glb` — Thiên Mệnh Hồng Hoang Ấn |
| `phu_dao_gam` | `ds_dg` | `pb_dg_1.glb` — Dao Găm Sắt Thô | *(Đã có `ds_dg.glb`)* Dao Găm Đồng Đông Sơn | `pb_dg_3.glb` — Hàn Thiết Song Đoản Đao | `pb_dg_4.glb` — Bích Huyết Linh Đao | `pb_dg_5.glb` — Phá Không Thần Chủy |
| `phu_khien_dong` | `ds_kh` | `pb_kh_1.glb` — Khiên Gỗ Bọc Da | `pb_kh_2.glb` — Khiên Trống Đồng | `pb_kh_3.glb` — Huyền Thiết Hộ Thuẫn | `pb_kh_4.glb` — Kim Quy Trấn Nhạc Thuẫn | `pb_kh_5.glb` — Bất Động Thiên Cang Thần Thuẫn |
| `phu_tu_va` | `ds_tv` | `pb_tv_1.glb` — Tù Và Sừng Trâu | `pb_tv_2.glb` — Tù Và Bọc Đồng | `pb_tv_3.glb` — Ngân Văn Chiến Giốc | `pb_tv_4.glb` — Long Ngâm Cổ Giốc | `pb_tv_5.glb` — Chấn Thiên Hống Thần Giốc |
| `phu_phi_tien` | `xt_pt` | `pb_pt_1.glb` — Phi Tiêu Tre Sắt | `pb_pt_2.glb` — Phi Tiễn Đồng Lạc Việt | `pb_pt_3.glb` — Hàn Tinh Tỏa Hồn Tiễn | `pb_pt_4.glb` — Tử Kim Truy Mệnh Tiễn | `pb_pt_5.glb` — Thiên La Địa Võng Thần Tiễn |
| `phu_loi_chau` | `xt_lc` | `pb_lc_1.glb` — Hỏa Cầu Đá Lửa | `pb_lc_2.glb` — Lôi Châu Đồng Thau | `pb_lc_3.glb` — Huyền Lôi Tinh Châu | `pb_lc_4.glb` — Tử Điện Chấn Thiên Châu | `pb_lc_5.glb` — Cửu Tiêu Thần Lôi Châu |
| `phu_ao_toi` | `xt_at` | *(Đã có `xt_at.glb`)* Áo Tơi Lá Cọ | `pb_at_2.glb` — Áo Tơi Kết Tơ Đồng | `pb_at_3.glb` — Vân Vụ Ẩn Hình Y | `pb_at_4.glb` — Ám Ảnh Linh Vũ Y | `pb_at_5.glb` — Vô Ảnh Hư Không Thần Y |
| `phu_qua_bau` | `ps_qb` | `pb_qb_1.glb` — Quả Bầu Khô Buộc Dây | `pb_qb_2.glb` — Hồ Lô Khảm Đồng | `pb_qb_3.glb` — Ngân Văn Thu Yêu Hồ Lô | `pb_qb_4.glb` — Tử Kim Linh Lung Bầu | `pb_qb_5.glb` — Thôn Thiên Tạo Hóa Hồ Lô |
| `phu_bua_chu` | `ps_bu` | *(Đã có `ps_bu.glb`)* Bùa Giấy Dó Mực Than | `pb_bu_2.glb` — Linh Phù Chu Sa | `pb_bu_3.glb` — Ngân Triện Độn Không Phù | `pb_bu_4.glb` — Tử Kim Thông Thiên Phù | `pb_bu_5.glb` — Thái Thượng Tiên Thiên Thần Phù |
| `phu_hinh_nhan` | `ps_mt` | `pb_mt_1.glb` — Hình Nhân Rơm Bện | `pb_mt_2.glb` — Hình Nhân Gỗ Khắc Phù | `pb_mt_3.glb` — Huyền Mộc Thế Mạng Ngẫu | `pb_mt_4.glb` — Ngọc Cốt Linh Hồn Ngẫu | `pb_mt_5.glb` — Tiên Thiên Hóa Thân Thần Ngẫu |

---

## 5. Bảng Đặc Tả 50 Mô Hình Phòng Cụ: 2 Nhánh Chiến Giáp vs Đạo Bào (`10 Dòng × 5 Giai`)

### 5.1. Nhánh Chiến Giáp (`armorType: "chien_giap"` — Chuyên Kháng Vật Lý & Sinh Lực)

| Ô trang bị | Giai 1: Tân Thủ (Map 1–10) | Giai 2: Hoàng Giai (Map 11–20) | Giai 3: Huyền Giai (Map 21–30) | Giai 4: Địa Giai (Map 31–40) | Giai 5: Thiên Giai (Map 41–50) |
|---|---|---|---|---|---|
| **Mũ (`mu_chien_giap`)** | `cg_mu_1.glb` — Nón Rơm Đai Tre đan tay | `cg_mu_2.glb` — Mũ Da Đính Đồng Đông Sơn | `cg_mu_3.glb` — Thiết Khôi Ngân Văn mào chim Lạc | `cg_mu_4.glb` — Linh Thú Lân Giáp Khôi khảm ngọc | `cg_mu_5.glb` — Long Lân Hộ Quốc Thần Khôi |
| **Áo (`ao_chien_giap`)** | `cg_ao_1.glb` — Áo Vải Thô Nẹp Tre trước ngực | `cg_ao_2.glb` — Giáp Đồng Thau Đông Sơn (mặt trời 12 tia) | `cg_ao_3.glb` — Hàn Thiết Chiến Giáp | `cg_ao_4.glb` — Cổ Đồng Linh Lân Giáp | `cg_ao_5.glb` — Long Lân Hoàng Kim Thần Giáp |
| **Quần (`quan_chien_giap`)** | `cg_quan_1.glb` — Quần Vải Chàm Quấn Xà Cạp | `cg_quan_2.glb` — Quần Da Thú Bọc Đồng | `cg_quan_3.glb` — Hàn Thiết Chiến Quần | `cg_quan_4.glb` — Linh Lân Hộ Hạ Giáp | `cg_quan_5.glb` — Long Lân Thiên Uy Chiến Quần |
| **Hộ uyển (`tay_chien_giap`)** | `cg_tay_1.glb` — Băng Tay Dây Gai Da Thô | `cg_tay_2.glb` — Hộ Uyển Đồng Đông Sơn | `cg_tay_3.glb` — Hàn Thiết Hộ Uyển | `cg_tay_4.glb` — Bảo Ngọc Kim Cang Uyển | `cg_tay_5.glb` — Long Trảo Thần Uyển |
| **Giày (`chan_chien_giap`)** | `cg_chan_1.glb` — Giày Cỏ Đế Da Thô | `cg_chan_2.glb` — Ủng Da Bọc Đồng | `cg_chan_3.glb` — Hàn Thiết Chiến Ngoa | `cg_chan_4.glb` — Linh Thú Trấn Địa Ngoa | `cg_chan_5.glb` — Long Hành Đạp Vân Thần Ngoa |

### 5.2. Nhánh Đạo Bào / Pháp Y (`armorType: "dao_bao"` — Chuyên Kháng Phép & Linh Lực / Thân Pháp)

| Ô trang bị | Giai 1: Tân Thủ (Map 1–10) | Giai 2: Hoàng Giai (Map 11–20) | Giai 3: Huyền Giai (Map 21–30) | Giai 4: Địa Giai (Map 31–40) | Giai 5: Thiên Giai (Map 41–50) |
|---|---|---|---|---|---|
| **Khăn / Quan (`mu_dao_bao`)** | `db_mu_1.glb` — Khăn Vấn Vải Thô / Nón Lá Mộc | `db_mu_2.glb` — Khăn Xếp Lụa Đạo Sĩ khuy đồng | `db_mu_3.glb` — Huyền Y Linh Phù Quan | `db_mu_4.glb` — Thiên Tằm Bảo Ngọc Quan | `db_mu_5.glb` — Tiên Gia Thất Sắc Vũ Quan |
| **Áo / Bào (`ao_dao_bao`)** | `db_ao_1.glb` — Áo Vải Thô Nâu Sòng cài khuy gỗ | `db_ao_2.glb` — Áo Tăng Đạo Bào Vải Gai cài sen đồng | `db_ao_3.glb` — Huyền Y Thêu Linh Phù lam quang | `db_ao_4.glb` — Thiên Tằm Bảo Ngọc Đạo Bào | `db_ao_5.glb` — Tiên Vũ Lưu Ly Thần Y 7 màu |
| **Quần / Thường (`quan_dao_bao`)** | `db_quan_1.glb` — Quần Vải Thô Mộc Mạc | `db_quan_2.glb` — Quần Lụa Đạo Gia đai vải chàm | `db_quan_3.glb` — Huyền Ti Linh Văn Quần | `db_quan_4.glb` — Thiên Tằm Lưu Quang Thường | `db_quan_5.glb` — Tiên Vũ Thất Sắc Pháp Thường |
| **Ống tay / Tụ (`tay_dao_bao`)** | `db_tay_1.glb` — Vòng Cổ Tay Dây Gai | `db_tay_2.glb` — Ống Tay Lụa Khắc Chú | `db_tay_3.glb` — Huyền Ti Linh Phù Tụ | `db_tay_4.glb` — Thiên Tằm Bảo Ngọc Tụ | `db_tay_5.glb` — Tiên Gia Lưu Ly Thần Tụ |
| **Giày / Hài (`chan_dao_bao`)** | `db_chan_1.glb` — Dép Rơm Giày Cỏ Mềm | `db_chan_2.glb` — Hài Vải Gai Đạo Sĩ | `db_chan_3.glb` — Huyền Vân Linh Hài | `db_chan_4.glb` — Thiên Tằm Ngự Phong Hài | `db_chan_5.glb` — Tiên Vũ Bộ Hư Thần Hài |

---

## 6. Mẫu Prompt Copy-Paste Chuẩn Cho Tencent HY 3D

- **Mẫu Vũ khí Tân Thủ (Giai 1):**
  > `Single 3D game weapon prop, rustic ancient Vietnamese starter polearm / axe / sword, hand-carved aged ironwood and rough forged iron with hemp rope wrapping, matte weathered surface, no gold, no magic glow, centered upright along Y axis, clean topology, neutral #808080 studio background, PBR game asset.`
- **Mẫu Vũ khí Thiên Giai (Giai 5):**
  > `Single 3D legendary Vietnamese Lac Viet divine weapon, royal gilded Dong Son bronze and celestial dragon-scale steel inlaid with glowing prismatic jade channels, Lac bird wings and 12-ray sun star motifs on guard, crisp silhouette, upright along Y axis, clean game-ready topology, neutral #808080 background, PBR asset.`
- **Mẫu Bộ Chiến Giáp (Giai 1 → 5):**
  > `Full-body 3D Vietnamese warrior armor set in symmetrical A-pose (no head/face mesh inside helmet), [Tier 1: rustic coarse brown cloth tunic with split-bamboo chest slats and straw sandals / Tier 2: Dong Son embossed bronze breastplate over cured leather / Tier 5: royal golden dragon-scale celestial battleplate with Lac bird pauldrons], historically inspired Lac Viet motifs, game-ready PBR textures, neutral #808080 background.`
- **Mẫu Bộ Đạo Bào / Pháp Y (Giai 1 → 5):**
  > `Full-body 3D Vietnamese mystic martial scholar / Taoist robe outfit in symmetrical A-pose, [Tier 1: simple coarse indigo-brown linen robe, cloth headscarf khan van, woven straw sandals / Tier 3: dark indigo mystic silk robe embroidered with glowing cyan spirit talismans and bronze lotus clasp / Tier 5: translucent celestial silkworm feather vestments with prismatic iridescent trim], clean sleeve topology for Mixamo rigging, neutral #808080 background.`
