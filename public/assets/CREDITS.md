# Nguồn asset bên ngoài

## Nhân vật chính

"Crimson Sun Guardian" (Tiểu tướng Đại Việt), model 3D và động tác tạo bằng **Meshy** (https://www.meshy.ai), giấy phép **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), **bắt buộc ghi nguồn**.
Đã sửa: giảm số mặt, thu nhỏ ảnh da, tô lại mảnh vải lưng, thêm kiếm, cắt ghép động tác. Tạo ngày 2026-12-07.

## Thân gốc Nam, thân gốc Nữ và đồ mặc (mũ, giáp tay), nhân vật đang dùng trong game

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-08 (Nam) và 2026-12-10 (Nữ) từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_DoMac3D.md`, `docs/nhan-vat/nu_1_ao_canh_cham.jpg`). Xương và động tác vẫn của **Meshy**, CC BY 4.0, như mục Nhân vật chính.
Đã sửa: giảm số mặt, thu nhỏ ảnh, hạ sống mũi/đầu mũi cho đúng nét người Việt, gắn xương (`tools/gan_do_mac.py`, `tools/gan_nhan_vat_nu.py`).

## Hổ xám, Hổ thành tinh, Tinh linh cây, trụ biểu, cổng làng

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-08 từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_PhongMau.md`). Hổ: xương và động tác đứng, đi, chạy, vồ của **Quaternius**, CC0, như mục Các model khác; động tác cào làm thêm. Tinh linh cây: xương và động tác tự làm.
Đã sửa: giảm số mặt, thu nhỏ ảnh, gắn xương (`tools/gan_xuong_ho.py`, `tools/gan_xuong_cay.py`), nén (`tools/nen_do_vat.mjs`).

## Thầy địa lý (người làng chọn tầng)

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-12 từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_ThayDiaLy.md`, mẫu 4). Xương và động tác đứng (Idle) của **Meshy**, CC BY 4.0, như mục Nhân vật chính; chân nắn thẳng hơn bằng code.
Đã sửa: giảm số mặt, thu nhỏ ảnh, gắn xương (`tools/gan_thay_dia_ly.py`).

## Boss Đồng Nhân Hộ Cọc (Chiến Thần Trống Đồng Ngọc Lũ) và Đại Kiếm Đồng Đông Sơn

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-11 từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_BossDongNhan.md`, mẫu 1 `boss_1_chuan_3d.jpg` và `boss_kiem_1_chuan_3d.jpg`). Xương và hoạt ảnh nền của **Meshy**, CC BY 4.0, như mục Nhân vật chính; động tác chém đại kiếm, dậm chấn địa, triệu mưa đồng và shader 3 trạng thái (tượng đá rêu, đồng cổ gỉ xanh, đồng nung rạn lửa) viết trong `src/render/bronzeBoss.js`.
Đã sửa: giảm còn 10.000 mặt, thu nhỏ ảnh, khóa cứng mũ chim Lạc và mặt trống đồng trước ngực, gắn xương (`tools/gan_xuong_boss.py`), nén kiếm (`tools/nen_do_vat.mjs`).

## Cung gỗ, Mảnh ngọc tàn phiến

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-08 từ hình **Google Gemini** vẽ (`docs/hinh-dich/VuKhi_CungGo.md`, `VuKhi_NgocTho.md`). Đã sửa: giảm số mặt, thu nhỏ ảnh (`tools/nen_do_vat.mjs`). Dây cung vẽ bằng code.

## Vũ khí nghề (Giáo, Rìu xéo, Cung đỏ, Gậy thần, Chuỗi cườm, Quạt lông, Nỏ liên châu, Phi châm) và Pháp bảo phụ (Ngọc bội hộ tâm, Dao găm, Khiên đồng Đông Sơn, Tù và sừng trâu, Lôi châu đất nung, Áo tơi lá, Quả bầu hồ lô, Bùa chú)

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-12, 2026-12-13, 2026-12-18 và 2026-12-19 từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_VuKhiNghe.md`, `docs/hinh-dich/tencent-3d/`). Đã sửa: giảm còn 1.200–3.222 mặt, thu nhỏ ảnh `512×512` (`tools/nen_do_vat.mjs` -> `src/assets/vu-khi/tt_dk.glb`, `xt_no.glb`, `xt_pc.glb`, `ps_ql.glb`, `ds_kh.glb`, `tt_nb.glb`, `ds_tv.glb`, `xt_lc.glb`, `ps_qb.glb`, `ds_gi.glb`, `ds_rx.glb`, `xt_cu.glb`, `ps_gt.glb`, `ps_cc.glb`, `ds_dg.glb`, `xt_at.glb`, `ps_bu.glb`); dây cung và dây nỏ 3D co giãn đàn hồi dựng bằng code.

## 11 Quái đặc hữu 3D Map 2 -> Map 7 (Giáp Giải Đá, Tinh Linh Suối Bạc, Thủy Quỷ Giáp Sắt, Giao Ngư Cửa Biển, Thạch Giáp Khôi Lỗi, Dơi Huyết Cổ, Ngạc Ngư Cổ Động, Ma Trơi Hoa Đăng, Thiết Giáp Trấn Quan, Hải Đông Thanh Ưng Yêu, Bù Nhìn Hắc Hóa)

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), HUY tạo ngày 2026-12-18 và 2026-12-19 từ bộ ảnh mẫu nền xám `docs/hinh-dich/tencent-3d/quai_m2..m7_*.png`. Đã sửa: giảm còn 2.700–6.856 mặt, thu nhỏ ảnh `512×512` (`tools/nen_do_vat.mjs` -> `src/assets/quai-vat/quai_m*.glb`) và gắn shader chuyển động sinh học 3D GPU trong `src/render/regionalMonsters.js`.

## Quái và boss dân gian (Map 11, 12, 16, 17, 20, 21, 22, 24, 25, 26, 28, 30)

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), tạo ngày 2026-12-22 bằng tài khoản HUY từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_QuaiDanGian.md`). Đã sửa: giảm còn 5.000–12.000 mặt, thu nhỏ ảnh, xoay mặt về trước (`tools/nen_do_vat.mjs`). File: `quai_m12_sa_giap_giai.glb`, `quai_m17_dam_trach_xa.glb`, `quai_m21_cua_bien_giap.glb`, `quai_m22_hai_au_da.glb`, `quai_m28_nham_giap_giai.glb`, `quai_m24_san_ho_giap.glb`, `quai_m25_thanh_hoa_ve.glb`, `quai_m26_thach_hoa_binh.glb`, `quai_m30_long_ve_vuc.glb`, `boss_ngu_tinh_tran_hai.glb`.

## Thiên Thần Binh trên Đài Thần Binh

Model 3D do AI tạo: **Tencent HY 3D** (https://hy3d.tencent.ai), tạo ngày 2026-12-21 và 2026-12-22 bằng tài khoản HUY từ hình **Google Gemini** vẽ (`docs/hinh-dich/DonHang_ThienThanBinh.md`): Tịch Diệt, Đồ Thần Kích, Tinh Hà Phiến, Lạc Hồng Thần Nỗ, Tản Viên Phủ, Hồng Bàng Cung, Thiên Phạt Trượng, Táng Tinh Châm, Vô Vi, Nghịch Lân, Thái Sơ. Đã sửa: giảm còn 3.000 đến 17.000 mặt, thu nhỏ ảnh, dựng thẳng, đục lỗ Chim Lạc trên quạt (`tools/nen_do_vat.mjs`, `dung_dung_vu_khi.py`, `duc_chim_quat.py`, `duc_chim_phi_luan.py`). Dây cung vẽ bằng code.

## Rễ đa

Hình do AI tạo: **Google Gemini** vẽ ngày 2026-12-08 (`docs/hinh-dich/DoVat3D.md`). Đã sửa: tách nền (`tools/anh_do_vat.py`).

## Sàn, tường, bụi rậm, lá và cây đa của map 1

Hình do **Google Gemini** vẽ ngày 2026-12-08 (`docs/hinh-dich/DonHang_PheTich.md`), ghép bằng `tools/van_phe_tich.py`. File ở `src/assets/phe-tich/`.

## Vân gạch của phòng mẫu, mặt trống đồng

Hình do AI tạo: **Google Gemini** vẽ ngày 2026-12-08 theo đơn hàng ở `docs/hinh-dich/DonHang_PhongMau.md`. Đã sửa: cắt từng viên gạch, xếp lại, chỉnh sáng (`tools/van_phong_mau.py`).

## Hình giao diện (khung, nút, biểu tượng đồ)

Hình do AI tạo: **Google Gemini** vẽ ngày 2026-12-08 theo đơn hàng ở `docs/hinh-dich/DonHang_GiaoDien.md`. Đã sửa: bỏ nền xanh, cắt rời từng món (`tools/cat_giao_dien.py`).

## Các model khác

Mọi model dưới đây của **Quaternius** (https://quaternius.com), giấy phép **CC0 1.0** (dùng tự do, kể cả thương mại, không bắt buộc ghi công).
Tải ngày 2026-12-07 từ bản lưu https://github.com/trebeljahr/quaternius-showcase (`public/glb/`, giấy phép từng gói ở `LICENSES.md` của kho đó).

| Gói | Model đã dùng | Dùng làm gì | Trang gốc |
|---|---|---|---|
| Ultimate Modular Men | Beach, Casual, Suit, King, Worker | Thợ rèn, ông thủ từ, Đồng Nhân (Casual tải về nhưng chưa dùng) | https://quaternius.com/packs/ultimatemodularcharacters.html |
| Ultimate Modular Women | Suit | Bà hàng | https://quaternius.com/packs/ultimatemodularwomen.html |
| Ultimate Animated Animals | Wolf, Bull | Xương và động tác hổ, hổ cũ ở trang thử VFX, trâu | https://quaternius.com/packs/ultimateanimatedanimals.html |
| Ultimate Crops | Bamboo_1–4, Rice_2–3, PalmTree_4 | Lũy tre, cây dừa (mới dùng Bamboo_4, PalmTree_4) | https://quaternius.com/packs/ultimatecrops.html |
| Ultimate Nature | CommonTree_1, 3, 5; CommonTree_Dead_1, 3; Bush_1–2; Grass; Flowers; Lilypad; Rock_1–3 | Cây, hoa, sen, đá, tinh linh cây | https://quaternius.com/packs/ultimatenature.html |
| Medieval Village | Hay, Cart, Crate, Bag, Bench_1, Cauldron | Đồ đạc trong làng | https://quaternius.com/packs/medievalvillage.html |

Model được ghép, đổi màu, thêm khăn áo Việt rồi gom vào `src/assets/models.bin` bằng `tools/gom_model.mjs`.
Muốn gom lại: tải các file `.glb` trên vào một thư mục, đặt tên dạng `goi__Model.glb` (ví dụ `modular_men__Suit.glb`), chạy `node tools/gom_model.mjs <thư mục>`.

Đình, cổng làng, nhà tranh, lò rèn, quán chợ, ao, giếng, cây đa, mái ngói, sân gạch: tự dựng bằng code.

## Nền màn chọn nhân vật và Đài Thần Binh

Hình do AI tạo: **Google Gemini** vẽ ngày 2026-12-19 theo đơn hàng ở `docs/hinh-dich/DonHang_NenDaiThanBinh.md`. File ở `src/assets/nen-dai/`, đã nén sang WebP.
