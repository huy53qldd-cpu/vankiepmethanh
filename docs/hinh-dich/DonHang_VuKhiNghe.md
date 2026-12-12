# Đơn hàng: vũ khí 3 nghề và skill vũ khí phụ (việc 3.10, 3.11)

Trạng thái: **CHỜ HUY DUYỆT ĐƠN**. Mọi hình ảnh, model, VFX ở đây do Gemini (và Tencent cho 3D) làm; Claude chỉ ghép.

## Đang chạy tạm trong game (chỉ để thử lối chơi, sẽ thay hết)
- Đánh thường 9 vũ khí nghề: mượn model, động tác, VFX của vũ khí Tán tu cùng kiểu (`src/data/combo.json` mục `borrow`).
- 9 skill vũ khí phụ: dùng lại các hiệu ứng tạm có sẵn (vòng sáng, vệt chém) trong `src/vfx/placeholder/index.js`.
- Nút skill và nút Bình MP: hình tròn CSS tạm (`src/giao-dien.css`).
- Ảnh: `docs/anh-chup/3.10_no_xa_tien.jpg`, `docs/anh-chup/3.11_loi_chau_binh_mp.jpg`.

## A. Model 3D vũ khí (Gemini vẽ mẫu → HUY duyệt → Tencent dựng 3D)
| Nghề | Vũ khí chính | Vũ khí phụ |
|---|---|---|
| Đấu sĩ | ds_kd Kiếm đồng, ds_rx Rìu xéo, ds_gi Giáo | ds_dg Dao găm, ds_kh Khiên đồng, ds_tv Tù và |
| Xạ tiễn | xt_cu Cung, xt_no Nỏ, xt_pc Phi châm | xt_pt Phi tiễn, xt_lc Lôi châu, xt_at Áo tơi lá |
| Pháp sư | ps_cc Chuỗi cườm, ps_ql Quạt lông, ps_gt Gậy thần | ps_qb Quả bầu, ps_bu Bùa, ps_mt Hình nhân thế mạng (thay Mặt trống, HUY 2026-12-12) |

Phong cách: theo mẫu vũ khí Tán tu đã duyệt (`VuKhi_CungGo.md`, `VuKhi_NgocTho.md`), hoa văn Đông Sơn.

## B. VFX (AI VFX, giao diện GDD 11.5, thư mục `src/vfx/effects/`)
Đánh thường 3 nhịp mỗi vũ khí chính: `<id>_attack` (ví dụ `ds_kd_attack`), riêng Gậy thần mệnh Thổ `ps_gt_t_attack` (gai đá dưới chân).
Skill vũ khí phụ (mô tả chi tiết ở `vfxDesc` trong `src/data/skills/sub_weapons.json`):
| vfxId | Ý chính |
|---|---|
| ds_dg_skill | Lao tới, 2 nhát dao |
| ds_kh_skill | Khiên đồng hộ thân 5 giây |
| ds_tv_skill | Sóng âm tù và lan ra, hút quái |
| xt_pt_skill | Phi tiễn có dây trói mục tiêu |
| xt_lc_skill | Viên lôi châu nảy 2 lần rồi nổ sét |
| xt_at_skill | Áo lá phủ người, mờ dần (tàng hình) |
| ps_qb_skill | Quả bầu mở miệng hút quái |
| ps_bu_skill | Bùa cháy, biến mất chỗ cũ, hiện ra chỗ mới |
| ps_mt_skill | Hình nhân rơm dán bùa dưới đất (người chơi thấy mờ), bốc cháy nổ khi quái bước vào |

## C. Giao diện
- Biểu tượng 9 nút skill vũ khí phụ (tròn, cùng bộ với nút Đánh trong `DonHang_GiaoDien.md`).
- Biểu tượng nút Bình MP (Nước giếng Ngọc) và nút Mật ong.

---

## BƯỚC 1 (gửi Gemini 4 Neon 2026-12-12): 3 tấm mẫu, mỗi nghề một tấm 6 món

Dặn chung (đầu mỗi tin):
```text
Generate ONE wide 16:9 weapon concept sheet in a semi-stylized hand-painted 3D game asset style (clean chunky forms readable on a phone, soft painterly shading), matching a Vietnamese fantasy ARPG set in the Dong Son bronze age (Văn Lang era). Plain flat light-grey background (#d9dde2), 6 separate objects laid out in two rows of three, evenly spaced, each fully visible with margin, seen from the side, no hands, no characters, no floor, no cast shadow, no glow, no text, no numbers, no watermark. Materials: dark bronze with green patina, Dong Son sun-star and bird motifs engraved, ironwood, rattan, faded red and indigo cloth, bamboo. Strictly Vietnamese: NO Chinese dao/jian, NO Japanese katana, NO European designs, no gems, no spikes.
```

Tấm 1, Đấu sĩ (dòng trên vũ khí chính, dòng dưới vũ khí phụ):
```text
Top row (main weapons of the Warrior): 1. a short broad Dong Son bronze sword with a leaf-shaped blade and a cast hilt shaped like a small human figure; 2. a Dong Son bronze crescent battle-axe (rìu xéo) with a boot-shaped asymmetric blade on a long ironwood haft wrapped in rattan; 3. a long bronze spear (giáo) with a wide leaf-shaped spearhead and a red cloth tassel tied tight under the head.
Bottom row (off-hand items): 4. a short bronze dagger with a simple wrapped grip; 5. a round bronze shield with a raised Dong Son sun-star centre and rings of engraved birds; 6. a curved buffalo-horn war horn (tù và) with bronze bands and a short cord.
```

Tấm 2, Xạ tiễn:
```text
Top row (main weapons of the Archer): 1. a tall Vietnamese hunting bow of dark ironwood with bronze tip caps, shown as one smooth D-shaped arc, NO bowstring; 2. a Vietnamese Âu Lạc crossbow (nỏ) with a long ironwood stock and a bronze trigger box, bow arms shown without string; 3. a small bundle of three bronze throwing needles (phi châm) with red thread tails, laid side by side.
Bottom row (off-hand items): 4. a single heavy throwing dart (phi tiễn) with a bronze head and a coiled rope tied to its tail; 5. a round clay thunder ball (lôi châu) wrapped in rattan net, with a short fuse and faint bronze rivets; 6. a Vietnamese palm-leaf rain cape (áo tơi lá), layered dried leaves, laid flat like a short shoulder cape.
```

Tấm 3, Pháp sư:
```text
Top row (main weapons of the Mage): 1. a long string of carved prayer beads (chuỗi cườm) of jade-green stone and bronze beads, hanging in a loose loop; 2. a large feather fan (quạt lông) of white crane and pheasant feathers fixed on a carved bronze handle; 3. a sacred shaman staff (gậy thần) of twisted ironwood with a bronze bird finial on top.
Bottom row (off-hand items): 4. a dried calabash gourd (quả bầu) with a wooden stopper and red cord around its waist; 5. a stack of three yellow paper talismans (bùa) with red brush marks, no readable letters; 6. a Dong Son bronze drum face (mặt trống) seen from the top, a flat disc with the central sun-star and rings of flying birds.
```

Sau khi HUY chọn: Bước 2 tách từng món thành ảnh 3:4 riêng (như Cung gỗ) để HUY dựng 3D trên Tencent.

## Kết quả bước 1 (2026-12-12)
- Gemini 4 Neon, cuộc trò chuyện https://gemini.google.com/app/b4f075aa8d59e232 (3 tin liên tiếp, bản gốc 2720x1530 ở đó).
- Bản xem: `docs/hinh-dich/vu_khi_dau_si_6_mon.jpg`, `vu_khi_xa_tien_6_mon.jpg`, `vu_khi_phap_su_6_mon.jpg`.
- Claude soát: đủ 18 món, đúng chất liệu đồng Đông Sơn, nền xám, không chữ. Lệch đơn: Rìu xéo vẽ thành rìu thường (lưỡi chưa xéo hình mũi giày), Tù và vẽ giống tù và săn châu Âu. **HUY duyệt cả 3 tấm 2026-12-12** (giữ nguyên cả Rìu và Tù và).

## Bước 2: tách 18 món thành ảnh 3:4 riêng (2026-12-12)
- Cùng cuộc trò chuyện trên, mỗi món một tin (bật công cụ "Tạo hình ảnh"). Gemini thường báo lỗi lần đầu, nhắn "try again" thì vẽ. Bản gốc 1752x2336, mỗi món là ảnh trong câu trả lời ngay sau lời đặt món đó (Dao găm có 2 ảnh giống nhau).
- Thứ tự: Kiếm đồng, Rìu xéo, Giáo, Dao găm, Khiên đồng, Tù và, Cung, Nỏ, Phi châm, Phi tiễn, Lôi châu, Áo tơi lá, Chuỗi cườm, Quạt lông, Gậy thần, Quả bầu, Bùa, Mặt trống.
- Bản xem chung: `docs/hinh-dich/vu_khi_18_mon_tach_rieng.jpg`.
- Claude soát: khác tấm mẫu ở 2 món: Bùa mất nét bùa đỏ (giấy vàng trơn), Quạt lông thành trắng toàn bộ (mất lông trĩ nâu). CHỜ HUY DUYỆT, rồi HUY dựng 3D trên Tencent.

## Góp ý HUY 2026-12-12 sau bước 2
- Kiếm đồng là ĐẠI KIẾM: vẽ lại lưỡi dài khoảng 1,6 lần, giữ chuôi tượng người (tin cuối thứ 3 từ dưới lên trong cuộc trò chuyện).
- Bùa, Quạt lông: HUY không cho vẽ lại, lấy đúng hình trong tấm mẫu Pháp sư đã duyệt. Gemini vẽ lại 2 lần đều lệch (Bùa thẳng hàng hoa văn rườm, Quạt thành bầu dục), nên KHÔNG dùng. Ảnh dựng 3D sẽ cắt trực tiếp từ tấm mẫu Pháp sư bản gốc 2720x1530 (HUY tải tấm đó về, Claude cắt bằng Python ra `docs/hinh-dich/vu_khi_3d/ps_bu.jpg`, `ps_ql.jpg`).
- So sánh: `docs/hinh-dich/vu_khi_sua_kiem_bua_quat.jpg`.
- **HUY duyệt Kiếm đồng đại kiếm 2026-12-12.** Ảnh dựng 3D Kiếm đồng: bản đại kiếm (không dùng bản ngắn ở bước 2).
- Khiên đồng: HUY chê giống mặt trống đồng (2026-12-12). Gemini vẽ 3 mẫu mới (cùng cuộc trò chuyện): 1 bầu dục mây đan + da trâu, 2 chữ nhật gỗ sống giữa, 3 hình giọt nước da + viền đồng. Bản xem `docs/hinh-dich/khien_dong_3_mau.jpg`. CHỜ HUY CHỌN.
- Lần 1 HUY chê "y hệt khiên châu Âu". Lần 2 (dựa khiên thật): 1 khiên mây Tây Sơn hình nón, 2 khiên chiến binh trống Ngọc Lũ (cao hẹp, thắt eo, cắm lông chim), 3 khiên gỗ Tây Nguyên chạm mặt người. Bản xem `docs/hinh-dich/khien_dong_3_mau_lan2.jpg`. CHỜ HUY CHỌN.
- Lần 2 HUY chê: mẫu 1 như cái nón, mẫu 2 không có đồng. Lần 3: giữ dáng khiên chiến binh Ngọc Lũ (cao, hẹp, thắt eo, cong) nhưng đúc đồng xanh rỉ: 1 cắm lông chim Lạc, 2 khắc thuyền chiến binh, 3 sống giữa + hươu + 2 chuông đồng. Bản xem `docs/hinh-dich/khien_dong_3_mau_lan3.jpg`. CHỜ HUY CHỌN.
- **HUY chọn Khiên đồng mẫu 2 (khắc thuyền chiến binh) 2026-12-12.** Gemini đã tách riêng ảnh dọc 3:4 để dựng 3D (tin cuối trong cuộc trò chuyện). Bản xem `docs/hinh-dich/khien_dong_chot.jpg`. Thay ảnh khiên tròn ở bước 2.
- Cung (xt_cu): HUY chê giống Cung gỗ tân thủ (2026-12-12). Gemini vẽ 3 mẫu cung chiến Đông Sơn: 1 tre sơn mài đỏ + đầu chim Lạc đồng, 2 quấn vòng đồng + báng chim Lạc dang cánh, 3 báng đồng khắc thuyền + vải đỏ chàm. Bản xem `docs/hinh-dich/cung_xa_tien_3_mau.jpg`. CHỜ HUY CHỌN.
- **HUY chọn Cung mẫu 1 (tre sơn mài đỏ, đầu chim Lạc đồng) 2026-12-12.** Gemini đã tách ảnh dọc 3:4 không dây (tin cuối trong cuộc trò chuyện). Thay ảnh cung ở bước 2.
- HUY đổi ý: Khiên đồng giữ khiên tròn ở bước 2 (2026-12-12). HUY tự tải 17 ảnh về máy (thiếu Mặt trống).
- **Hình nhân thế mạng thay Mặt trống (HUY 2026-12-12)**, bẫy vô hình với mọi kẻ địch. Đã đổi tên/mô tả trong `docs/BangSkill.xlsx` (chỉ sửa chữ, giữ công thức) → `sub_weapons.json`, `classes.json`, GDD 4.3/5.2/9.2/14. Gemini vẽ 3 mẫu: 1 rơm buộc dây đỏ, 2 giấy hàng mã áo đỏ chàm, 3 gỗ quấn rơm có chuông đồng. Bản xem `docs/hinh-dich/hinh_nhan_3_mau.jpg`. CHỜ HUY CHỌN.
- **HUY chọn Hình nhân mẫu 1 (rơm, dây đỏ, bùa vàng) 2026-12-12.** Gemini đã tách ảnh dọc 3:4 (tin cuối trong cuộc trò chuyện). Bản xem `docs/hinh-dich/hinh_nhan_chot.jpg`. Đủ 18 ảnh dựng 3D.

## Bước 3: biểu tượng nút (2026-12-12)
- Cuộc trò chuyện "bức 2" (giao diện cũ) nằm ở tài khoản Google kia, không mở được; vẽ trong cuộc trò chuyện vũ khí, tả kiểu giao diện bằng lời (sơn mài đen nâu, viền vàng đồng kép, nền xanh #00FF00 để tách nền như `tools/cat_giao_dien.py`).
- 1 tấm 4x3 (2336x1752): Dao găm, Khiên, Tù và, Phi tiễn / Lôi châu, Áo tơi, Quả bầu, Bùa / Hình nhân, Bình MP, Mật ong, Đột phá đan. Bản xem `docs/hinh-dich/nut_skill_12_bieu_tuong.jpg`.
- Claude soát: ô Dao găm vẽ nhầm thành Kiếm đồng (chuôi tượng người). CHỜ HUY DUYỆT.
- **HUY duyệt tấm 12 nút 2026-12-12**, vẽ lại riêng nút Dao găm (2048x2048, tin cuối trong cuộc trò chuyện; bản xem `docs/hinh-dich/nut_dao_gam.jpg`). Khi ghép: dùng nút Dao găm riêng này thay ô đầu tiên của tấm 12 nút.
- HUY duyệt nút Dao găm vẽ lại 2026-12-12.

## VFX (2026-12-12)
- Phiên 19 Đấu sĩ (6 hiệu ứng: ds_kd/rx/gi_attack, ds_dg/kh/tv_skill): Gemini làm, Claude thử vfx-lab đạt sau 1 lần góp ý. Chi tiết `docs/gemini/Phien19_VFX.md`. CHỜ HUY XEM.
- Còn: phiên 20 Xạ tiễn, phiên 21 Pháp sư.
