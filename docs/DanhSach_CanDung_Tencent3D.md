# SỔ TAY BÀN GIAO DỰNG HÌNH 3D BẰNG TENCENT HY 3D — VÙNG 1: 10 ĐẠI HUYỆT HUYỀN SỬ (MAP 1 → MAP 10)

> **Mục đích:** Toàn bộ **20 Quái đặc hữu (Billboard 2.5D Nano Banana đổ bóng 3D thật)**, **Đại Boss Cự Thần Lôi Ấn (Map 10)**, **8 Đại Kỳ Quan 2.5D Nano Banana**, **9 Đèn Bản Địa riêng biệt thay thế hoàn toàn trụ biểu gạch** và **28 Kỳ quan / Cơ chế tương tác 3D** trên **Lưới Độ Cao 3D thật (`heightAt / normalAt`)** của 10 Map Vùng 1 (**Mạch Giếng Cổ Thát Đoài xuyên 10 Đại Huyệt Huyền Sử Bắc – Trung – Nam**) hiện đã được dựng hoàn chỉnh, đồng bộ góc nhìn chéo 45° và khóa cứng **60 FPS** trong `src/render/regionalMonsters.js`, `src/map/BiomeDecor.js`, `src/map/FireDecor.js`, `src/map/TerrainHeight.js` và `src/core/BossRoom.js`.
> Tài liệu này liệt kê chính xác tên file `.glb` đích, file `.webp` Nano Banana 2.5D đang trám tạm, kích thước thực (mét), vị trí tâm gốc (`pivot`), tư thế gắn xương (`pose`), ngân sách tam giác (`triangles`) và **Prompt tiếng Anh chi tiết** để anh Huy đưa vào **Tencent Hunyuan 3D (HY 3D)** dựng model `.glb` chất lượng cao thay thế dần mà không cần sửa lại logic gameplay hay độ cao địa hình.

---

## QUY CHUẨN KỸ THUẬT & VĂN HÓA KHI XUẤT `.GLB` TỪ TENCENT HY 3D
1. **Hệ trục & Hướng mặt:** Trục **`+Y`** hướng lên trời, mặt chính diện của quái / công trình quay về **`+Z`**.
2. **Tâm gốc (`Pivot / Origin`):**
   - **Quái bộ hành / Bò sát / Công trình đặt sàn:** `Pivot (0, 0, 0)` đặt chính giữa hai bàn chân / đáy bệ tiếp đất (`minY = 0.0m`).
   - **Quái bay / Bơi lơ lửng (Tinh Linh Suối, Dơi Huyết, Ma Trơi Hoa Đăng, Hải Đông Thanh, Vân Lôi Điểu):** `Pivot (0, 0, 0)` đặt tại **tâm ngực / lõi thân** (code tự nâng độ cao bay `y = 1.38m – 1.65m`).
   - **Vật treo / Xoay trục (Guồng Nước, Chiêng Đồng, Chuông Đồng, Thạch Nhũ rơi):** Đặt tâm theo đúng cột quy cách bên dưới.
3. **Ngân sách Đa giác & Texture (Chuẩn giữ vững 60 FPS trên cả PC & Mobile):**
   - Quái thường (xuất hiện theo bầy 8–12 con): **`2.500 – 4.500 triangles`**, Texture `512×512` hoặc `1024×1024` (WebP nén trong GLB).
   - Đại Boss Map 10 (`boss_dinh_tan_vien.glb`): **`8.000 – 12.000 triangles`**, Texture `1024×1024`.
   - Đạo cụ lặp lại (cọc gỗ lim, đèn hoa đăng, chiêng, nắp hầm): **`600 – 2.200 triangles`**.
   - Đại kỳ quan điểm nhấn (Xác chiến thuyền Bạch Đằng, Thuyền Rồng Tràng An, Hải Vân Quan, Nhà sàn Mai Châu, Cổng Tam Quan, Sừng Rồng Hóa Thạch): **`4.000 – 8.500 triangles`**.
4. **Quy tắc Văn hóa & Lịch sử Bất di bất dịch:**
   - **Hang Con Moong (Map 4), Bạch Đằng (Map 3), Tràng An (Map 5), Địa đạo Củ Chi (Map 8):** Tuyệt đối **KHÔNG** tạo hình hộp sọ người hay bộ xương người. Chỉ dùng họa tiết hươu tiền sử, chim Lạc, ốc suối hóa thạch, trống đồng, đèn hoa đăng sen đồng và đất thép đá ong.
   - **Cổ địa đạo Đất Thép · Củ Chi (Map 8):** Tuyệt đối **KHÔNG** dùng súng đạn, mũ sắt hay quân trang hiện đại; giữ đúng mỹ thuật Tiên Hiệp Huyền Sử cổ đại (đất sét nung đỏ lửa lò, khiên đá ong Đông Sơn, chông tre, bẫy cổ, giếng đá ong, bếp âm hoàng cầm).
   - **Chân núi Tản Viên · Trận đồ Sơn Tinh (Map 9):** Tuyệt đối **TÔN KÍNH ĐỨC THÁNH TẢN VIÊN** — kiến trúc Tam Quan, bậc thang rồng, lư đồng, chuông đồng phải nguyên vẹn, uy nghiêm; quái trong map 100% là quân Thủy Ma ngoại xâm dưới vực lũ.

---

## PHẦN 0 — 5 MÔ HÌNH `.GLB` ĐÃ TÍCH HỢP SẴN TRONG GAME (`src/assets/do-vat/`)
Các model dưới đây đã có sẵn bản nén WebP + Meshopt và đang chạy trực tiếp xuyên suốt Map 1 → Map 10:
1. `1_trong_dong_co_chim_dat.glb` — Cổ Trống Đồng Đông Sơn nằm nghiêng nửa chìm đất bùn (Quảng trường trung tâm Map 1).
2. `2_cong_thanh_da_ong_sap.glb` — Cổng Thành Đá Ong Đổ Sập trước cầu Tử Khí vào Huyệt Boss.
3. `3_goc_da_co_thu_re_banh.glb` — Gốc Đa Cổ Thụ Rễ Bạnh Bám Đá Vôi dọc triền núi / bờ rừng.
4. `4_bia_da_tran_yem_gay.glb` — Tám Bia Đá Trấn Yểm Gãy Quấn Xích Sắt bao quanh mép vực Tử Địa Huyệt Boss.
5. `5_than_cay_muc_da_reu.glb` — Khúc Gỗ Lim Cổ Thụ Mục & Đá Rêu Phong.

---

## PHẦN I — 20 QUÁI ĐẶC HỮU 10 ĐẠI HUYỆT HUYỀN SỬ & ĐẠI BOSS MAP 10

> Thư mục đích khi thay thế: `src/assets/quai-vat/<ten_file>.glb` (giữ nguyên ID tương thích trong `src/data/monsters.json` & `src/render/regionalMonsters.js`).

| STT | Map | Tên Quái (Bản Duyệt V2) | Mã ID / File `.glb` đích | Vai trò & Hệ | Kích thước `(Rộng × Cao × Dài)` | Pivot & Tư thế Rigging | Giới hạn Poly |
|---:|---|---|---|---|---|---|---|
| 01 | Map 1 · Cúc Phương | **Mãnh Hổ Xám** *(Đã có GLB)* | `quai_m1_manh_ho.glb` | Cận chiến · Kim | `0.85m × 1.15m × 2.10m` | Đáy 4 chân `y=0`, `Quadruped Neutral` | `3.800 tris` |
| 02 | Map 1 · Cúc Phương | **Ma Cây Cổ Thụ** *(Đã có GLB)* | `quai_m1_ma_cay.glb` | Đánh xa · Mộc | `1.35m × 2.35m × 1.10m` | Gốc rễ `y=0`, thân người gỗ `A-pose` | `3.500 tris` |
| 03 | Map 2 · Suối Đá Bạc | **Giáp Giải Đá** | `quai_m2_giap_giai.glb` | Cận chiến · Thủy | `1.65m × 1.22m × 1.85m` | Đáy 6 chân `y=0`, cua đá tảng phủ rêu 2 càng mở 30° | `3.600 tris` |
| 04 | Map 2 · Suối Đá Bạc | **Tinh Linh Suối Bạc** | `quai_m2_tinh_linh_suoi.glb` | Đánh xa · Thủy | `1.05m × 1.95m × 1.05m` | Đáy xoáy nước `y=0`, lõi ngọc lam + 3 dải lụa nước xoắn | `3.200 tris` |
| 05 | Map 3 · Bạch Đằng | **Thủy Quỷ Giáp Sắt** | `quai_m3_son_mieu.glb` | Cận chiến · Thủy | `1.28m × 2.08m × 0.95m` | Giữa 2 bàn chân `y=0`, giáp vảy sắt gỉ + nón sắt + đại đao mẻ (`A-pose`) | `4.000 tris` |
| 06 | Map 3 · Bạch Đằng | **Giao Ngư Cửa Biển** | `quai_m3_truc_tien_hau.glb` | Đánh xa · Thủy | `1.10m × 1.35m × 2.65m` | Bụng/vây `y=0`, thuồng luồng cá giáp gai vây lưng phát lam quang, thân thẳng `-Z` | `3.600 tris` |
| 07 | Map 4 · Con Moong | **Thạch Giáp Khôi Lỗi** | `quai_m4_thach_giap.glb` | Cận chiến · Thổ | `1.65m × 2.35m × 1.25m` | Giữa 2 bàn chân `y=0`, người đá khắc ấn Hươu Cổ vàng đồng trên ngực (`A-pose`) | `4.200 tris` |
| 08 | Map 4 · Con Moong | **Dơi Huyết Cổ** | `quai_m4_doi_huyet.glb` | Đánh xa · Hỏa | `2.30m × 0.95m × 1.05m` | Tâm ngực `(0,0,0)`, **màng cánh da dơi 3 xương ngón sải ngang `T-wing`** | `2.800 tris` |
| 09 | Map 5 · Tràng An | **Ngạc Ngư Cổ Động** | `quai_m5_ngac_ngu.glb` | Cận chiến · Thủy | `1.18m × 0.82m × 3.15m` | Bụng/4 chân `y=0`, cá sấu đá vôi gai lưng kép, hàm hé 10°, đuôi thẳng `-Z` | `3.800 tris` |
| 10 | Map 5 · Tràng An | **Ma Trơi Hoa Đăng** | `quai_m5_ma_troi.glb` | Đánh xa · Thủy | `0.95m × 1.50m × 0.95m` | Tâm lồng đèn `(0,0,0)`, đài đèn hoa sen đồng 8 cánh + lõi lửa lạnh lam tím | `2.500 tris` |
| 11 | Map 6 · Đèo Hải Vân | **Thiết Giáp Trấn Quan** | `quai_m6_cuong_phong.glb` | Cận chiến · Kim | `1.35m × 2.15m × 1.00m` | Giữa 2 bàn chân `y=0`, giáp trụ cổ Việt + áo choàng đỏ + trường phủ lưỡi kép (`A-pose`) | `4.200 tris` |
| 12 | Map 6 · Đèo Hải Vân | **Hải Đông Thanh Ưng Yêu** | `quai_m6_ung_yeu.glb` | Đánh xa · Kim | `2.70m × 1.15m × 1.45m` | Tâm ức chim `(0,0,0)`, đại bàng biển sải phẳng 2 cánh lông sắt ngang trục X (`T-wing`) | `3.400 tris` |
| 13 | Map 7 · Mai Châu | **Bù Nhìn Hắc Hóa** | `quai_m7_bu_nhin.glb` | Cận chiến · Mộc | `1.85m × 2.05m × 0.85m` | Đáy cọc gỗ `y=0`, đội nón lá rách, 2 tay dang chữ `T` cầm đôi liềm gặt tím ma mị | `3.200 tris` |
| 14 | Map 7 · Mai Châu | **Cổ Trùng Vu Sư** | `quai_m7_co_trung_su.glb` | Đánh xa · Hỏa | `1.15m × 1.95m × 0.95m` | Giữa 2 bàn chân `y=0`, vu sư khăn xếp + trượng gỗ xoắn + 5 bướm lửa bay quanh (`A-pose`) | `4.000 tris` |
| 15 | Map 8 · Địa Đạo Củ Chi | **Địa Giáp Đất Thép** | `quai_m8_ho_phap_da.glb` | Cận chiến · Thổ | `1.55m × 2.25m × 1.15m` | Giữa 2 bàn chân `y=0`, hộ pháp đất sét nung nứt mạch lửa lò + đại khiên đá ong Đông Sơn (`A-pose`) | `4.300 tris` |
| 16 | Map 8 · Địa Đạo Củ Chi | **Hỏa Ngô Công Địa Đạo** | `quai_m8_linh_the_co_ngu.glb` | Đánh xa · Hỏa | `0.95m × 0.72m × 2.85m` | Bụng chạm đất `y=0`, rết lửa giáp đồng đỏ 7 đốt thân thẳng trục `-Z` để uốn sóng | `3.600 tris` |
| 17 | Map 9 · Chân Tản Viên | **Thủy Ma Xâm Lăng** | `quai_m9_yeu_binh.glb` | Cận chiến · Thủy | `1.30m × 2.12m × 0.95m` | Giữa 2 bàn chân `y=0`, yêu binh vảy cá biển sâu cầm đinh ba lam quang (`A-pose`) | `4.200 tris` |
| 18 | Map 9 · Chân Tản Viên | **Cuồng Thủy Vu Sư** | `quai_m9_hac_phap_su.glb` | Đánh xa · Thủy | `1.22m × 2.10m × 1.05m` | Đáy xoáy nước đen `y=0`, vu sư biển thẳm khoác vòng xoáy thủy triều sau lưng (`A-pose`) | `4.000 tris` |
| 19 | Map 10 · Đỉnh Đầu Rồng | **Thiên Lôi Giáp Sĩ** | `quai_m10_thien_loi_si.glb` | Cận chiến · Kim | `1.45m × 2.28m × 1.05m` | Giữa 2 bàn chân `y=0`, thần giáp đồng vàng Đông Sơn cầm trường thương sấm sét (`A-pose`) | `4.500 tris` |
| 20 | Map 10 · Đỉnh Đầu Rồng | **Vân Lôi Điểu Tinh** | `quai_m10_van_loi_dieu.glb` | Đánh xa · Kim | `2.95m × 1.35m × 1.75m` | Tâm ngực `(0,0,0)`, đại điểu Chim Lạc vàng kim chóp cánh điện lam sải phẳng `T-wing` | `3.800 tris` |
| 21 | Map 10 · Đỉnh Đầu Rồng | **Đại Boss Cự Thần Lôi Ấn** | `boss_dinh_tan_vien.glb` | Đại Boss · Kim | `2.90m × 5.50m × 2.20m` | Giữa 2 bàn chân `y=0`, cự thần đồng đen nứt mạch vàng + Pháp Luân Trống Đồng 12 Tia Lôi Điện sau lưng | `11.000 tris` |

### Prompt Chi Tiết Dựng Quái Mới / Cập Nhật V2 Trên Tencent HY 3D
- **`quai_m2_giap_giai.glb` (Giáp Giải Đá):** `"3D game asset, giant armored river boulder crab monster, wide layered slate-grey rock carapace overgrown with wet green stream moss, two massive jagged stone pincer claws in front, six segmented rock legs, glowing cyan eyes, stylized dark fantasy PBR, isolated"`
- **`quai_m2_tinh_linh_suoi.glb` (Tinh Linh Suối Bạc):** `"3D game asset, floating mountain stream water elemental spirit, three swirling helical translucent sapphire-cyan water ribbons orbiting a blazing white-blue crystal diamond core, foamy water vortex base, magical ARPG monster PBR"`
- **`quai_m3_son_mieu.glb` (Thủy Quỷ Giáp Sắt — Map 3 Bạch Đằng):** `"3D game asset, cursed sunken naval invader ghost warrior risen from estuary mud, corroded barnacle-crusted dark iron lamellar armor, spiked conical iron war hat, glowing ghostly teal eyes and chest core, holding heavy notched iron broadsword, NO human skull or bones, A-pose, dark historical fantasy PBR"`
- **`quai_m3_truc_tien_hau.glb` (Giao Ngư Cửa Biển — Map 3 Bạch Đằng):** `"3D game asset, fierce armored estuary sea-serpent leviathan fish, dark slate-teal scales, glowing bioluminescent cyan dorsal fin spines, whiskered fanged dragon-fish head, straight body aligned along Z axis for swimming rig, dark fantasy PBR"`
- **`quai_m4_thach_giap.glb` (Thạch Giáp Khôi Lỗi — Map 4 Con Moong):** `"3D game asset, colossal prehistoric cavern limestone golem, angular wet stalactite shoulder spikes, glowing golden-bronze Dong Son deer petroglyph engraved on dark rock chest plate, heavy boulder fists, standing in A-pose, strictly NO human skulls or bones, PBR"`
- **`quai_m4_doi_huyet.glb` (Dơi Huyết Cổ — Map 4 Con Moong):** `"3D game asset, giant prehistoric cave vampire bat demon, dark crimson webbed leathery bat-membrane wings with three finger bones stretched flat horizontally in T-pose, pointed radar ears, glowing ruby sonic orb at throat, PBR"`
- **`quai_m5_ngac_ngu.glb` (Ngạc Ngư Cổ Động — Map 5 Tràng An):** `"3D game asset, ancient karst cavern crocodile monster, dark moss-covered black-olive limestone scales, double row of sharp dorsal rock ridges, glowing amber reptile eyes, jaws cracked open 10 degrees, straight tail, PBR"`
- **`quai_m5_ma_troi.glb` (Ma Trơi Hoa Đăng — Map 5 Tràng An):** `"3D game asset, haunted floating antique Vietnamese bronze lotus lantern spirit, eight sculpted verdigris bronze lotus petals enclosing a cold blazing cyan-violet ghostly flame core, trailing mist tassels, NO skull, PBR"`
- **`quai_m6_cuong_phong.glb` (Thiết Giáp Trấn Quan — Map 6 Hải Vân):** `"3D game asset, elite ancient Vietnamese mountain-pass iron guardian warrior, heavy dark iron and bronze sun-emblem chest armor, feathered iron war helmet, tattered crimson cape, wielding long double-crescent battle halberd axe, A-pose, PBR"`
- **`quai_m6_ung_yeu.glb` (Hải Đông Thanh Ưng Yêu — Map 6 Hải Vân):** `"3D game asset, giant coastal storm sea-eagle demon, dark slate-blue and silver-cyan wind feathers, golden hooked beak and talons, wings stretched flat horizontally in T-pose for rigging, glowing cyan storm eyes, PBR"`
- **`quai_m7_bu_nhin.glb` (Bù Nhìn Hắc Hóa — Map 7 Mai Châu):** `"3D game asset, cursed highland rice-field scarecrow monster, weathered wooden cross-pole body wrapped in tattered straw tunic, worn Vietnamese conical bamboo hat non-la, glowing violet eyes, holding twin curved iron harvest sickles with purple aura, PBR"`
- **`quai_m7_co_trung_su.glb` (Cổ Trùng Vu Sư — Map 7 Mai Châu):** `"3D game asset, mysterious highland tribal hex shaman in dark indigo brocade robes and coiled cloth turban, holding spiral wooden root staff, surrounded by glowing orange two-winged fire butterflies, standing in A-pose, PBR"`
- **`quai_m8_ho_phap_da.glb` (Địa Giáp Đất Thép — Map 8 Địa Đạo Củ Chi):** `"3D game asset, subterranean kiln-fired red terracotta and dark laterite clay golem guardian, glowing molten furnace cracks across chest, carrying a massive rectangular red-laterite tower shield embossed with golden Dong Son sun emblem, strictly NO modern weapons and NO human bones, A-pose, PBR"`
- **`quai_m8_linh_the_co_ngu.glb` (Hỏa Ngô Công Địa Đạo — Map 8 Địa Đạo Củ Chi):** `"3D game asset, giant subterranean armored fire centipede monster, seven articulated dark bronze-red carapace segments with glowing magma seams, curved fiery mandibles and paired legs, straight horizontal posture along Z axis for undulating rig, PBR"`
- **`quai_m9_yeu_binh.glb` (Thủy Ma Xâm Lăng — Map 9 Chân Tản Viên):** `"3D game asset, abyssal flood-demon trident invader soldier, dark midnight-blue sea-scale armor with coral spikes and glowing cyan fins, wielding a three-pronged glowing aqua sea trident, standing in A-pose, dark fantasy PBR"`
- **`quai_m9_hac_phap_su.glb` (Cuồng Thủy Vu Sư — Map 9 Chân Tản Viên):** `"3D game asset, abyssal tsunami warlock invader, tattered deep-sea kelp and dark indigo robes rising from a swirling black water vortex base, ring of floating dark-water orbs behind shoulders, glowing cyan eyes, A-pose, PBR"`
- **`quai_m10_thien_loi_si.glb` (Thiên Lôi Giáp Sĩ — Map 10 Đỉnh Đầu Rồng):** `"3D game asset, celestial Dong Son thunder-armor sentinel, burnished antique gold and dark slate heavy plate armor, winged lightning pauldrons, wielding crackling cyan-gold thunder lance, A-pose, PBR"`
- **`quai_m10_van_loi_dieu.glb` (Vân Lôi Điểu Tinh — Map 10 Đỉnh Đầu Rồng):** `"3D game asset, mythical Vietnamese golden Lac-bird thunder spirit, gleaming bronze-gold plumage with electric cyan wingtips and triple crest crown, wings spread flat horizontally in T-pose, epic fantasy PBR"`
- **`boss_dinh_tan_vien.glb` (Đại Boss Cự Thần Lôi Ấn — Map 10):** `"3D game asset, colossal 5.5m ancient Vietnamese Dong Son bronze storm colossus boss, dark oxidized black-bronze body riven with molten gold fissures, Lac-bird war crown, massive 12-ray Dong Son thunder-drum sun halo wheel floating behind back, wielding giant bronze greatsword, A-pose, AAA ARPG boss PBR"`

---

## PHẦN II — 28 KỲ QUAN ĐỊA HÌNH & ĐẠO CỤ TƯƠNG TÁC 10 MAP (BẢN DUYỆT V2)

> Thư mục đích khi thay thế: `src/assets/canh-quan/<ten_file>.glb` (`Pivot (0, 0, 0)` tại chính tâm mặt đế `minY = 0`, riêng bánh xe guồng nước đặt tâm tại trục quay).

| STT | Map | Tên Kỳ Quan / Đạo Cụ Tương Tác | File `.glb` đích | Kích thước `(R × C × S)` | Giới hạn Poly | Prompt Tencent HY 3D |
|---:|---|---|---|---|---|---|
| 01 | Map 2 | Vách Đá Thác Đá Bạc Thượng Nguồn | `m02_vach_thac_da_bac.glb` | `11.0m × 7.8m × 4.5m` | `3.600 tris` | `"Craggy wet dark-slate waterfall cliff rock formation covered in lush green moss with stepped cascade ledges, game environment asset PBR"` |
| 02 | Map 2 | Cầu Gỗ Dây Thừng Rêu Phong | `m02_cau_go_day_thung.glb` | `7.6m × 1.5m × 16.0m` | `2.800 tris` | `"Ancient weathered dark ironwood plank bridge overgrown with wet moss, thick timber posts with bronze bands and sagging hemp rope handrails, PBR"` |
| 03 | Map 2 | Bệ Đá Cuội Mạch Linh Tuyền *(Tương tác)* | `m02_mach_linh_tuyen.glb` | `4.6m × 0.45m × 4.6m` | `1.200 tris` | `"Circular silver river-cobble spring basin inlaid with ancient Vietnamese Dong Son bronze wave runes, glowing turquoise water pool, PBR"` |
| 04 | Map 3 | Cọc Gỗ Lim Bạch Đằng Bịt Đồng | `m03_coc_go_lim_bach_dang.glb` | `0.55m × 3.4m × 0.55m` | `650 tris` | `"Sharpened ancient Vietnamese Bạch Đằng ironwood river stake, wet dark bark, verdigris oxidized bronze reinforcing collar band near sharp conical tip, PBR"` |
| 05 | Map 3 | Xác Chiến Thuyền Cổ Vỡ Đôi Mắc Cọc | `m03_xac_chien_thuyen_vo.glb` | `8.2m × 5.8m × 17.2m` | `7.500 tris` | `"Shattered ancient wooden naval warship wreck impaled on giant sharpened ironwood river stakes, walkable dark planked battle deck, broken wooden mast with torn rigging, woven rattan shields on gunwales, iron fire braziers, dark historical fantasy PBR"` |
| 06 | Map 3 | Trụ Cọc Đồng Trấn Giang *(Tương tác)* | `m03_tru_coc_dong_tran_giang.glb` | `1.8m × 2.1m × 1.8m` | `1.400 tris` | `"Master river-sealing wooden stake capped with heavy octagonal verdigris Dong Son bronze head engraved with Lac birds, muddy estuary stone base, PBR"` |
| 07 | Map 4 | Đại Trụ Thạch Nhũ Chống Trời & Ốc Hóa Thạch | `m04_dai_tru_thach_nhu.glb` | `9.2m × 9.0m × 9.2m` | `4.200 tris` | `"Colossal prehistoric wet limestone cavern floor-to-ceiling stalagmite-stalactite column with fluted mineral ribs and fossilized spiral river snail shells around base, NO human bones, PBR"` |
| 08 | Map 4 | Bia Đá Khắc Hươu Cổ & Chim Lạc Phát Sáng | `m04_vach_khac_thu_co.glb` | `1.9m × 2.8m × 0.95m` | `1.500 tris` | `"Prehistoric dark limestone cave stele monolith engraved with glowing golden-amber ancient deer, sun-star and Lac bird petroglyphs, small stone fire bowl at base, strictly NO human skulls, PBR"` |
| 09 | Map 4 | Cụm Thạch Nhũ Rung Chấn *(Bẫy rơi)* | `m04_thach_nhu_roi.glb` | `1.0m × 2.3m × 1.0m` | `700 tris` | `"Jagged cluster of wet cave limestone stalactite spikes pointing downward, pivot at flat top base, glowing amber mineral cracks, PBR"` |
| 10 | Map 5 | Vòm Thủy Động Hàm Rồng Tràng An | `m05_vom_dong_ham_rong.glb` | `14.5m × 7.2m × 5.5m` | `5.800 tris` | `"Colossal Vietnamese Ninh Binh karst limestone water-cavern archway shaped like a fanged dragon jaw overhanging black water, stalactite fangs and glowing emerald mineral eyes, PBR"` |
| 11 | Map 5 | Thuyền Rồng Gỗ Cổ 25m Neo Xích Đồng | `m05_thuyen_rong_co_xich.glb` | `8.6m × 3.2m × 19.5m` | `7.200 tris` | `"Ancient 25m half-sunken carved dark wooden Vietnamese ceremonial Dragon Boat with walkable planked deck, sculpted bronze-trimmed dragon figurehead prow, upturned tail stern, heavy oxidized bronze anchor chains, PBR"` |
| 12 | Map 5 | Đèn Hoa Đăng Đồng Cổ & Hoa Súng Tím | `m05_hoa_dang_hoa_sung.glb` | `1.4m × 0.45m × 1.4m` | `900 tris` | `"Floating antique bronze lotus lantern glowing with warm golden candlelight beside glowing violet water-lily blossoms on dark green lily pads, PBR"` |
| 13 | Map 6 | Cửa Ải Hải Vân Quan & Vọng Hải Lâu | `m06_hai_van_quan.glb` | `19.5m × 5.8m × 5.2m` | `7.800 tris` | `"Historic Vietnamese Hai Van Quan mountain-pass brick and granite fortress gatehouse, wide central stone archway, gold-inlaid stone plaque HAI VAN QUAN, crenellated battlements, two-tier curved yin-yang clay tile watchtower pavilion on top, weathered moss patina, PBR"` |
| 14 | Map 6 | Thần Công Đồng Xanh Cổ Trên Bờ Thành | `m06_than_cong_dong_xanh.glb` | `1.2m × 1.3m × 2.6m` | `1.900 tris` | `"Antique 19th-century Vietnamese oxidized verdigris green-bronze coastal fortress cannon mounted on weathered dark ironwood wheeled carriage, PBR"` |
| 15 | Map 6 | Đại Kỳ Đỏ Đông Sơn Phần Phật | `m06_dai_ky_dong_son.glb` | `1.8m × 3.9m × 0.35m` | `800 tris` | `"Tattered ancient crimson Vietnamese war banner emblazoned with golden 12-ray Dong Son sun-drum emblem on tall dark wooden spear pole, PBR"` |
| 16 | Map 7 | Nhà Sàn Gỗ Mái Lá Khau Cút Mai Châu | `m07_nha_san_mai_chau.glb` | `4.6m × 4.1m × 3.4m` | `4.400 tris` | `"Authentic Vietnamese Thai/Muong traditional wooden stilt house, dark timber stilts, notched wooden ladder, woven bamboo walls, steep palm-thatch gable roof with crossed khau-cut wooden horn finials and glowing red paper lantern, PBR"` |
| 17 | Map 7 | Guồng Nước 12 Ống Tre Bản Cổ | `m07_guong_nuoc_tre.glb` | `1.8m × 4.8m × 4.8m` | `2.400 tris` | `"Traditional Vietnamese highland bamboo and dark timber waterwheel with 12 bamboo water tubes and woven paddles, A-frame timber stand and bamboo aqueduct flume, PBR"` |
| 18 | Map 7 | Chiêng Đồng Đầu Bản *(Tương tác)* | `m07_chieng_dong_dau_ban.glb` | `2.7m × 2.5m × 0.75m` | `1.600 tris` | `"Ornate Dong Son sun-star bronze gong with raised central boss suspended on carved dark timber gateway frame, PBR"` |
| 19 | Map 8 | Nắp Hầm Gỗ Ngụy Trang Lá Khô & Ụ Mối Thông Hơi | `m08_nap_ham_u_moi.glb` | `1.4m × 1.2m × 1.4m` | `1.100 tris` | `"Camouflaged slatted dark-wood subterranean trapdoor hatch covered in dry forest leaves cracked slightly open with warm firelight, paired with conical red-clay termite mound air vent, PBR"` |
| 20 | Map 8 | Giếng Nước Ngầm Đá Ong & Bếp Âm Hoàng Cầm | `m08_gieng_ngam_bep_am.glb` | `3.2m × 1.9m × 3.2m` | `2.400 tris` | `"Ancient subterranean round red-laterite brick water well with wooden windlass beam beside a recessed smokeless red-clay earth hearth glowing with embers and clay pot, NO modern items, PBR"` |
| 21 | Map 8 | Bẫy Hầm Chông Tre Bật Nắp *(Bẫy địa đạo)* | `m08_bay_ham_chong_tre.glb` | `2.0m × 0.85m × 2.0m` | `1.300 tris` | `"Ancient subterranean split woven-bamboo pitfall trapdoor grate opening over sharpened bamboo punji stakes in dark red-clay pit, NO bones, PBR"` |
| 22 | Map 8 | Ống Thông Khói Phụt Linh Hỏa *(Tương tác)* | `m08_ong_thong_khoi_hoa.glb` | `1.1m × 1.7m × 1.1m` | `1.100 tris` | `"Ancient banded red-terracotta and bronze subterranean kiln fire-vent chimney glowing with molten ember core at top, PBR"` |
| 23 | Map 9 | Cổng Tam Quan Đá & Thành Rồng Đền Thượng *(Tôn nghiêm)* | `m09_tam_quan_den_thuong.glb` | `16.0m × 5.5m × 9.5m` | `6.800 tris` | `"Majestic intact ancient Vietnamese mossy grey-stone Tam Quan triple-arch temple gate with two-tier curved yin-yang tile roofs, golden lotus finials, carved stone dragon staircase balustrades and bronze tripod incense censers, dignified and sacred, PBR"` |
| 24 | Map 9 | Núi Đá Phù Văn Sơn Tinh Đè Xúc Tu Hóa Đá | `m09_nui_son_tinh_chan_lu.glb` | `5.8m × 5.6m × 5.2m` | `3.400 tris` | `"Colossal craggy mountain boulder engraved with glowing golden Dong Son sun runes hurled down to crush giant petrified dark-stone sea-monster tentacles, mythic Vietnamese epic prop PBR"` |
| 25 | Map 9 | Gác Chuông Đồng Hộ Thánh *(Hào quang Kim Quang)* | `m09_chuong_dong_ho_thanh.glb` | `2.8m × 3.8m × 2.8m` | `2.600 tris` | `"Sacred four-pillar stone temple belfry with curved yin-yang tile roof housing a gleaming golden-bronze Vietnamese temple bell embossed with dragons, PBR"` |
| 26 | Map 10 | Đôi Sừng Rồng Hóa Thạch Nứt Mạch Vàng (16m) | `m10_sung_rong_hoa_thach.glb` | `7.5m × 16.5m × 9.5m` | `4.800 tris` | `"Colossal 16m curved petrified dark-basalt stone dragon horn sweeping skyward from mountain cliff, riven with glowing molten-gold dragon-vein fissures, epic boss arena landmark PBR"` |
| 27 | Map 10 | Gờ Đá Mắt Rồng Nóng Chảy Thức Tỉnh | `m10_mat_rong_thuc_tinh.glb` | `7.2m × 2.4m × 4.8m` | `2.200 tris` | `"Massive petrified dark basalt dragon brow ridge framing a colossal glowing molten-gold vertical-slit dragon eye fissure embedded in mountain stone, PBR"` |
| 28 | Map 10 | Đại Trụ Lục Giác Đông Sơn & Xích Đồng Trấn Thiên | `m10_dai_tru_xich_dong.glb` | `3.1m × 7.0m × 3.1m` | `2.600 tris` | `"Towering 7m hexagonal dark basalt totem pillar engraved with glowing golden Dong Son thunder runes, heavy burnished bronze shackle collar and giant golden-bronze chain links, PBR"` |

---

## PHẦN III — BẢNG ÁNH XẠ 28 SPRITE NANO BANANA 2.5D & 9 ĐÈN BẢN ĐỊA 3D ĐANG TRÁM TẠM TRONG CODE

### 3.1. Ánh xạ 20 Sprite Quái 2.5D (`src/assets/quai-2d/*.webp`) → Model `.glb` Đích (`src/assets/quai-vat/*.glb`)
Toàn bộ 20 quái vùng hiện dùng tấm cắt nền sắc nét `512×512 WebP` từ Nano Banana dựng trong `buildBillboardMonsterRig()` (`src/render/regionalMonsters.js` — tự đổ bóng `alphaTest`, nhận sáng 3D, chớp nguyên tố `flashMats`, nhịp thở & nghiêng lao chiến đấu). Khi có `.glb` từ Phần I, chỉ cần trỏ loader theo bảng ánh xạ 1:1 sau:

| Map | File Sprite Nano Banana 2.5D hiện tại | Mã Quái (`monsters.json`) | File `.glb` thay thế đích |
|---|---|---|---|
| Map 1 · Cúc Phương | `src/assets/quai-2d/m1_manh_ho.webp` | `manh_ho` (`m1_manh_ho`) | `quai_m1_manh_ho.glb` |
| Map 1 · Cúc Phương | `src/assets/quai-2d/m1_ma_cay.webp` | `tinh_linh` (`m1_ma_cay`) | `quai_m1_ma_cay.glb` |
| Map 2 · Suối Đá Bạc | `src/assets/quai-2d/m2_giap_giai.webp` | `m2_giap_giai` | `quai_m2_giap_giai.glb` |
| Map 2 · Suối Đá Bạc | `src/assets/quai-2d/m2_tinh_linh_suoi.webp` | `m2_tinh_linh_suoi` | `quai_m2_tinh_linh_suoi.glb` |
| Map 3 · Bạch Đằng | `src/assets/quai-2d/m3_son_mieu.webp` | `m3_son_mieu` | `quai_m3_son_mieu.glb` |
| Map 3 · Bạch Đằng | `src/assets/quai-2d/m3_truc_tien_hau.webp` | `m3_truc_tien_hau` | `quai_m3_truc_tien_hau.glb` |
| Map 4 · Con Moong | `src/assets/quai-2d/m4_thach_giap.webp` | `m4_thach_giap` | `quai_m4_thach_giap.glb` |
| Map 4 · Con Moong | `src/assets/quai-2d/m4_doi_huyet.webp` | `m4_doi_huyet` | `quai_m4_doi_huyet.glb` |
| Map 5 · Tràng An | `src/assets/quai-2d/m5_ngac_ngu.webp` | `m5_ngac_ngu` | `quai_m5_ngac_ngu.glb` |
| Map 5 · Tràng An | `src/assets/quai-2d/m5_ma_troi.webp` | `m5_ma_troi` | `quai_m5_ma_troi.glb` |
| Map 6 · Đèo Hải Vân | `src/assets/quai-2d/m6_cuong_phong.webp` | `m6_cuong_phong` | `quai_m6_cuong_phong.glb` |
| Map 6 · Đèo Hải Vân | `src/assets/quai-2d/m6_ung_yeu.webp` | `m6_ung_yeu` | `quai_m6_ung_yeu.glb` |
| Map 7 · Mai Châu | `src/assets/quai-2d/m7_bu_nhin.webp` | `m7_bu_nhin` | `quai_m7_bu_nhin.glb` |
| Map 7 · Mai Châu | `src/assets/quai-2d/m7_co_trung_su.webp` | `m7_co_trung_su` | `quai_m7_co_trung_su.glb` |
| Map 8 · Địa Đạo Củ Chi | `src/assets/quai-2d/m8_ho_phap_da.webp` | `m8_ho_phap_da` | `quai_m8_ho_phap_da.glb` |
| Map 8 · Địa Đạo Củ Chi | `src/assets/quai-2d/m8_linh_the_co_ngu.webp` | `m8_linh_the_co_ngu` | `quai_m8_linh_the_co_ngu.glb` |
| Map 9 · Chân Tản Viên | `src/assets/quai-2d/m9_yeu_binh.webp` | `m9_yeu_binh` | `quai_m9_yeu_binh.glb` |
| Map 9 · Chân Tản Viên | `src/assets/quai-2d/m9_hac_phap_su.webp` | `m9_hac_phap_su` | `quai_m9_hac_phap_su.glb` |
| Map 10 · Đỉnh Đầu Rồng | `src/assets/quai-2d/m10_thien_loi_si.webp` | `m10_thien_loi_si` | `quai_m10_thien_loi_si.glb` |
| Map 10 · Đỉnh Đầu Rồng | `src/assets/quai-2d/m10_van_loi_dieu.webp` | `m10_van_loi_dieu` | `quai_m10_van_loi_dieu.glb` |

### 3.2. Ánh xạ 8 Tấm Kỳ Quan 2.5D Nano Banana (`src/assets/canh-2d/*.webp`) → Model `.glb` Đích
Các tấm cảnh quan điểm nhấn 2.5D dựng trong `BiomeDecor._makeLandmark25D()` để bám sát 95% ảnh duyệt V2 ngay lập tức:

| Map | File Sprite Cảnh Quan 2.5D hiện tại | Vị trí đặt trên Lưới Độ Cao 3D | File `.glb` thay thế đích |
|---|---|---|---|
| Map 3 | `src/assets/canh-2d/lm_m3_cot_dong.webp` | Bãi cọc trung tâm & bờ chiến thuyền Bạch Đằng | `m03_tru_coc_dong_tran_giang.glb` |
| Map 4 | `src/assets/canh-2d/lm_m4_bia_huou.webp` | Đài thạch nhũ trung tâm Hang Con Moong (`+0.92m`) | `m04_vach_khac_thu_co.glb` |
| Map 5 | `src/assets/canh-2d/lm_m5_vom_ham_rong.webp` | Đỉnh mũi Thuyền Rồng 25m dẫn vào Động Hàm Rồng (`+1.48m`) | `m05_vom_dong_ham_rong.glb` |
| Map 6 | `src/assets/canh-2d/lm_m6_hai_van_quan.webp` | Đỉnh đèo cửa ải Hải Vân Quan & pháo đài (`+3.85m`) | `m06_hai_van_quan.glb` + `m06_than_cong_dong_xanh.glb` |
| Map 7 | `src/assets/canh-2d/lm_m7_nha_san_chieng.webp` | Bản nhà sàn & suối guồng nước Mai Châu (`-0.25m..+1.75m`) | `m07_nha_san_mai_chau.glb` + `m07_guong_nuoc_tre.glb` |
| Map 8 | `src/assets/canh-2d/lm_m8_gieng_bep.webp` | Phòng chỉ huy ngầm Địa đạo Củ Chi (`-1.55m`) | `m08_gieng_ngam_bep_am.glb` |
| Map 9 | `src/assets/canh-2d/lm_m9_tam_quan_chuong.webp` | Thềm rồng Tam Quan (`+2.55m`) & bờ vực chắn lũ (`-1.85m`) | `m09_tam_quan_den_thuong.glb` + `m09_nui_son_tinh_chan_lu.glb` |
| Map 10 | `src/assets/canh-2d/lm_m10_sung_rong_tru.webp` | Vách vực Đỉnh Đầu Rồng Tản Viên (`+1.95m..+3.75m`) | `m10_sung_rong_hoa_thach.glb` + `m10_dai_tru_xich_dong.glb` |

### 3.3. 9 Mẫu Đèn Nguồn Sáng Bản Địa Thay Thế Hoàn Toàn Trụ Biểu Hoa Sen (`src/map/FireDecor.js`)
Đã xóa bỏ 100% sự lặp lại của `tru_bieu.glb` từ Map 2 → Map 10. Dưới đây là 9 mẫu đèn thủ tục 3D đang chạy ở 60 FPS nếu anh Huy muốn dựng `.glb` chi tiết cao thay thế:

| STT | Map | Mã `fixture` (`themes.json`) | File `.glb` đích (`src/assets/canh-quan/`) | Kích thước & Độ cao tâm lửa | Giới hạn Poly & Prompt Tencent HY 3D |
|---:|---|---|---|---|---|
| 01 | Map 2 | `cairn_torch` | `den_m02_chong_cuoi_duoc.glb` | `0.85m × 2.15m × 0.85m` (`fireY = 2.18m`) | `700 tris` — `"Stacked wet river-cobble stone cairn holding a resinous ironwood bamboo torch wrapped in hemp rope, moss accents, PBR"` |
| 02 | Map 3 | `bach_dang_lantern` | `den_m03_coc_treo_den_bao.glb` | `0.90m × 2.55m × 0.70m` (`fireY = 2.02m`) | `850 tris` — `"Tilted sharpened Bạch Đằng ironwood river stake with bronze band and iron hook suspending an antique bronze storm lantern, PBR"` |
| 03 | Map 4 | `cave_brazier` | `den_m04_chau_lua_da_co.glb` | `0.95m × 1.55m × 0.95m` (`fireY = 1.58m`) | `800 tris` — `"Prehistoric rough carved limestone stalagmite pedestal topped with round stone ember fire bowl engraved with amber petroglyph lines, NO bones, PBR"` |
| 04 | Map 5 | `lotus_pedestal` | `den_m05_dai_sen_dong.glb` | `0.85m × 1.68m × 0.85m` (`fireY = 1.72m`) | `950 tris` — `"Weathered karst stone pillar crowned with an 8-petal verdigris Dong Son bronze lotus fire bowl, Vietnamese water-temple prop PBR"` |
| 05 | Map 6 | `fortress_brazier` | `den_m06_chau_lua_thanh_diep.glb` | `0.92m × 1.82m × 0.92m` (`fireY = 1.86m`) | `900 tris` — `"Heavy granite fortress battlement plinth supporting a blackened wrought-iron tripod war brazier basket with bronze rivets, PBR"` |
| 06 | Map 7 | `village_lantern` | `den_m07_cot_tre_den_long.glb` | `0.95m × 2.65m × 0.65m` (`fireY = 2.12m`) | `750 tris` — `"Curved highland bamboo lantern pole tied with rattan lashing suspending a warm glowing red Vietnamese silk-and-bamboo lantern with tassel, PBR"` |
| 07 | Map 8 | `tunnel_lamp` | `den_m08_hoc_den_dau_dia_dao.glb` | `0.58m × 1.32m × 0.58m` (`fireY = 1.28m`) | `650 tris` — `"Low subterranean laterite-brick and dark timber tunnel support post holding an antique Vietnamese terracotta coconut-oilwick lamp, NO modern items, PBR"` |
| 08 | Map 9 | `temple_censer` | `den_m09_dinh_dong_ho_thanh.glb` | `0.95m × 1.85m × 0.95m` (`fireY = 1.88m`) | `1.100 tris` — `"Sacred Vietnamese bluestone pedestal supporting an ornate golden-bronze tripod temple incense-and-fire censer embossed with dragon clouds, PBR"` |
| 09 | Map 10 | `dragon_brazier` | `den_m10_tru_lua_vay_rong.glb` | `1.00m × 2.08m × 1.00m` (`fireY = 2.12m`) | `1.000 tris` — `"Hexagonal dark basalt dragon-scale obsidian pillar riven with glowing molten-gold cracks, crowned with 3 bronze dragon claws holding lightning fire bowl, PBR"` |


---

## PHẦN IV — HỒI 2: SÔNG NƯỚC · MẠCH MÁU SÔNG HỒNG (MAP 11 → MAP 20 · CẢNH GIỚI TỤ KHÍ / HOÀNG GIAI)

Toàn bộ 32 tài nguyên của Hồi 2 (`Map 11 → Map 20`) hiện đã được trám bằng bộ cắt nền PBR 2.5D chất lượng cao từ Nano Banana (`512×512 WebP`, `alphaTest: 0.32`, `0%` viền hồng/xanh, `0%` xương sọ người, nạp lười theo từng Map qua `preloadSpritesForMap` ở `60 FPS`). Khi anh Huy dựng `.glb` 3D trên Tencent HY 3D, chỉ cần lưu đúng tên file theo 3 bảng dưới đây:

### 4.1. 20 Quái Đặc Hữu Hồi 2 (`src/assets/quai-2d/m11..m20_*.webp` → `src/assets/quai-vat/*.glb`)

| STT | Map | Tên Quái & Vai trò | Sprite 2.5D hiện tại | File `.glb` đích | Kích thước (`R×C×S`), Tư thế & Giới hạn Poly | Prompt Tencent HY 3D (Copy-Paste) |
|---:|---|---|---|---|---|---|
| 01 | Map 11 · Ngã ba Bạch Hạc | **Thủy Giao Tam Giang** (Cận chiến) | `m11_thuy_giao.webp` | `quai_m11_thuy_giao.glb` | `1.5m × 2.5m × 2.6m`, Coiled S-pose, `6.000 tris` | `"Vietnamese dark-fantasy river flood serpent-drake with teal-jade scales, bronze dorsal fins and glowing cyan whiskers, coiled battle stance, NO human bones, 3D game asset PBR"` |
| 02 | Map 11 · Ngã ba Bạch Hạc | **Phù Sa Thủy Tinh** (Đánh xa) | `m11_phu_sa_linh.webp` | `quai_m11_phu_sa_linh.glb` | `1.3m × 2.3m × 1.3m`, Floating A-pose, `5.000 tris` | `"Floating elemental river-silt water spirit formed from swirling reddish alluvial water and glowing cyan jade ribbons wearing verdigris Dong Son bronze bracers, PBR"` |
| 03 | Map 12 · Bãi bồi chôn làng | **Sa Giáp Cự Giải** (Cận chiến) | `m12_sa_giap_giai.webp` | `quai_m12_sa_giap_giai.glb` | `2.4m × 1.8m × 2.0m`, Symmetrical stance, `5.500 tris` | `"Giant armored alluvial river-crab monster carrying sunken ancient Vietnamese terracotta roof tiles and mossy stone fragments fused onto its shell, glowing amber eyes, PBR"` |
| 04 | Map 12 · Bãi bồi chôn làng | **Tượng Đất Phù Sa** (Đánh xa) | `m12_tuong_dat_phu_sa.webp` | `quai_m12_tuong_dat_phu_sa.glb` | `1.5m × 2.4m × 1.3m`, A-pose, `5.500 tris` | `"Animated ancient Vietnamese communal-house terracotta guardian statue half-crusted in golden river sand with glowing amber earth vortex core in chest, NO skulls, PBR"` |
| 05 | Map 13 · Bãi dâu tơ trắng | **Thiên Tằm Độc Yêu** (Cận chiến) | `m13_thien_tam_yeu.webp` | `quai_m13_thien_tam_yeu.glb` | `1.8m × 1.9m × 2.6m`, Reared stance, `5.500 tris` | `"Monstrous giant jade-and-ivory demonic silkworm beast wrapped in glowing silver silk threads and dark bronze mandibles, dark fantasy Vietnamese folklore monster, PBR"` |
| 06 | Map 13 · Bãi dâu tơ trắng | **Bạch Điệp Tơ Nữ** (Đánh xa) | `m13_bach_diep_nu.webp` | `quai_m13_bach_diep_nu.glb` | `2.3m × 2.4m × 1.2m`, Floating T-wing A-pose, `6.000 tris` | `"Mystical Vietnamese silkmoth spirit maiden with luminous pearl-white and emerald moth wings, flowing silk robe and bronze hairpin, hovering gracefully, PBR"` |
| 07 | Map 14 · Thành Cổ Loa | **Cổ Loa Đồng Giáp Vệ** (Cận chiến) | `m14_co_loa_giap_ve.webp` | `quai_m14_co_loa_giap_ve.glb` | `1.5m × 2.4m × 1.3m`, A-pose, `6.500 tris` | `"Ancient Au Lac Co Loa bronze automaton sentinel wearing green-patina Dong Son spiral armor, enclosed bronze bird-crest helmet, carrying round bronze shield and halberd, NO bones, PBR"` |
| 08 | Map 14 · Thành Cổ Loa | **Thần Cơ Xạ Thủ** (Đánh xa) | `m14_than_co_xa_thu.webp` | `quai_m14_than_co_xa_thu.glb` | `1.4m × 2.3m × 1.4m`, A-pose, `6.000 tris` | `"Ancient Co Loa mechanical bronze crossbowman automaton with enclosed Dong Son bronze face-mask and repeating multi-bolt bronze crossbow, glowing golden core, PBR"` |
| 09 | Map 15 · Làng gốm Bát Tràng | **Hỏa Đào Khôi Lỗi** (Cận chiến) | `m15_hoa_dao_khoi_loi.webp` | `quai_m15_hoa_dao_khoi_loi.glb` | `1.9m × 2.6m × 1.6m`, A-pose, `6.500 tris` | `"Heavy Bat Trang blue-and-white crackled porcelain kiln golem with molten orange kiln-fire glowing inside ceramic cracks, wielding a giant kiln brick war-mallet, PBR"` |
| 10 | Map 15 · Làng gốm Bát Tràng | **Huyết Men Hỏa Linh** (Đánh xa) | `m15_huyet_men_linh.webp` | `quai_m15_huyet_men_linh.glb` | `1.5m × 2.4m × 1.4m`, Floating A-pose, `5.000 tris` | `"Swirling kiln-fire elemental spirit armored in floating cobalt-blue and white Vietnamese porcelain shards, blazing orange flame core, PBR"` |
| 11 | Map 16 · Đê vỡ | **Thiết Ngưu Lũ Ma** (Cận chiến) | `m16_thiet_nguu_ma.webp` | `quai_m16_thiet_nguu_ma.glb` | `2.1m × 2.7m × 2.2m`, Heavy A-pose, `6.800 tris` | `"hulking corrupted mud-and-stone water-buffalo minotaur juggernaut bound in broken iron dike chains and mossy dike stones, glowing amber eyes, Vietnamese dark fantasy PBR"` |
| 12 | Map 16 · Đê vỡ | **Xoáy Lũ Thủy Quái** (Đánh xa) | `m16_xoay_lu_quai.webp` | `quai_m16_xoay_lu_quai.glb` | `1.8m × 2.5m × 1.8m`, Floating vortex pose, `5.200 tris` | `"Raging muddy Red River flood-vortex elemental monster with swirling silt-red water tentacles and broken bamboo dike stakes orbiting its glowing core, PBR"` |
| 13 | Map 17 · Đầm Dạ Trạch | **Đầm Trạch Độc Xà** (Cận chiến) | `m17_dam_trach_xa.webp` | `quai_m17_dam_trach_xa.glb` | `1.7m × 2.5m × 2.4m`, Coiled strike pose, `5.800 tris` | `"Giant Da Trach marsh cobra monster with dark emerald-moss scales, lotus-leaf hood frills and glowing venomous green fangs, coiled strike stance, PBR"` |
| 14 | Map 17 · Đầm Dạ Trạch | **Hồ Điệp Chướng Khí** (Đánh xa) | `m17_ho_diep_suong.webp` | `quai_m17_ho_diep_suong.glb` | `2.2m × 2.3m × 1.4m`, T-wing hover, `5.200 tris` | `"Bioluminescent marsh miasma phantom butterfly monster with tattered jade-and-violet lotus wings trailing glowing swamp spores, dark fantasy PBR"` |
| 15 | Map 18 · Chợ đêm Phố Hiến | **Âm Dương Thương Khách** (Cận chiến) | `m18_am_duong_khach.webp` | `quai_m18_am_duong_khach.glb` | `1.6m × 2.4m × 1.3m`, A-pose, `6.500 tris` | `"Corrupted Pho Hien night-market phantom swordsman wearing dark brocade merchant-warrior coat and theatrical bronze demon half-mask (NO skull), dual glowing flame sabers, PBR"` |
| 16 | Map 18 · Chợ đêm Phố Hiến | **Linh Đèn Kéo Quân** (Đánh xa) | `m18_linh_den_keo_quan.webp` | `quai_m18_linh_den_keo_quan.glb` | `1.4m × 2.5m × 1.4m`, Floating upright, `5.000 tris` | `"Possessed Vietnamese hexagonal spinning shadow-lantern spirit (Den Keo Quan) crafted of dark lacquered wood, bronze frame and glowing crimson paper silhouette panels, PBR"` |
| 17 | Map 19 · Bến Bình Than | **Đông A Thủy Quân Tà Hóa** (Cận chiến) | `m19_thuy_quan_ta_hoa.webp` | `quai_m19_thuy_quan_ta_hoa.glb` | `1.6m × 2.5m × 1.4m`, A-pose, `6.800 tris` | `"Possessed ancient Tran-dynasty heavy naval halberdier in dark bronze lamellar armor and FULL ENCLOSED bronze tiger-dragon war mask (ZERO skull/skeleton), wielding bronze polearm, PBR"` |
| 18 | Map 19 · Bến Bình Than | **Hỏa Tiễn Xa Binh** (Đánh xa) | `m19_hoa_tien_xa.webp` | `quai_m19_hoa_tien_xa.glb` | `1.4m × 2.3m × 1.5m`, A-pose, `6.200 tris` | `"Ancient Vietnamese naval fire-lance gunner wearing iron conical war hat, FULL ENCLOSED dark bronze face-guard mask (ZERO skull) and bronze dragon-mouth hand-cannon, PBR"` |
| 19 | Map 20 · Cửa biển Ngư Tinh | **Ngư Tinh Chiến Giáp** (Cận chiến) | `m20_ngu_tinh_chien_giap.webp` | `quai_m20_ngu_tinh_chien_giap.glb` | `2.0m × 2.7m × 1.8m`, Heavy A-pose, `7.000 tris` | `"Towering abyssal fish-man warrior armored in barnacle-crusted ancient bronze plates and shark-fin pauldrons, wielding a heavy corroded bronze sea-trident, NO human bones, PBR"` |
| 20 | Map 20 · Cửa biển Ngư Tinh | **Hải Yêu Cửa Sông** (Đánh xa) | `m20_hai_yeu_cua_song.webp` | `quai_m20_hai_yeu_cua_song.glb` | `1.8m × 2.5m × 1.6m`, Floating A-pose, `6.000 tris` | `"Abyssal estuary siren-elemental with bioluminescent cyan jellyfish fins, coral crown and swirling crimson-and-cyan water orbs, dark fantasy Vietnamese sea monster PBR"` |

### 4.2. 2 Đại Boss Hồi 2 (`src/assets/quai-2d/boss_*.webp` → `src/assets/quai-vat/*.glb`)

| STT | Map | Tên Đại Boss | Sprite 2.5D hiện tại | File `.glb` đích | Kích thước (`R×C×S`), Tư thế & Giới hạn Poly | Prompt Tencent HY 3D (Copy-Paste) |
|---:|---|---|---|---|---|---|
| 21 | Map 14 · Thành Cổ Loa | **Hộ Thành Thần Cơ Cự Tượng · Cổ Loa** | `boss_co_loa_cu_tuong.webp` | `boss_co_loa_cu_tuong.glb` | `3.6m × 4.9m × 3.0m`, Heavy A-pose, `14.000 tris` | `"Colossal 5m ancient Vietnamese Co Loa bronze-and-stone mechanical guardian colossus embossed with Dong Son spiral sun runes, giant repeating bronze crossbow mounted on right arm and round Dong Son drum shield on left arm, enclosed horned bronze helmet, PBR"` |
| 22 | Map 20 · Cửa biển Ngư Tinh | **Đại Boss Trấn Ải Cửa Biển · Cự Quái Ngư Tinh** | `boss_ngu_tinh_tran_hai.webp` | `boss_ngu_tinh_tran_hai.glb` | `4.2m × 5.5m × 3.8m`, Heavy A-pose, `16.000 tris` | `"Colossal 5.5m ancient Vietnamese folklore sea-demon leviathan warlord (Ngu Tinh) with dark teal abyssal scales, barnacle-encrusted golden Dong Son bronze war-armor, glowing amber eyes, dorsal fins and massive three-pronged bronze sea trident, NO human skulls, PBR"` |

### 4.3. 10 Đại Kỳ Quan Trung Tâm Hồi 2 (`src/assets/canh-2d/lm_m11..m20_*.webp` → `src/assets/canh-quan/*.glb`)

| STT | Map | Tên Đại Kỳ Quan ("Nhìn là nhớ") | Sprite 2.5D hiện tại | File `.glb` đích | Kích thước (`R×C×S`) & Giới hạn Poly | Prompt Tencent HY 3D (Copy-Paste) |
|---:|---|---|---|---|---|---|
| 01 | Map 11 | Bến Đò Gỗ Cổ & Thuyền Nan Cô Lái Đò Lam | `lm_m11_ben_do_tam_giang.webp` | `m11_ben_do_tam_giang.glb` | `9.4m × 5.2m × 8.6m` (`3.500 tris`) | `"Weathered ancient Vietnamese wooden river ferry pier with bamboo mooring posts, warm hanging oil lantern and traditional wooden sampan ferry boat with oars, PBR"` |
| 02 | Map 12 | Mái Đình Cổ Ngói Mũi Hài Bị Chôn Cát | `lm_m12_mai_dinh_chon_cat.webp` | `m12_mai_dinh_chon_cat.glb` | `11.2m × 5.8m × 8.3m` (`4.500 tris`) | `"Ancient Vietnamese communal temple curved roof (Mai Dinh) with terracotta dragon-crest ridges and mossy fish-scale tiles half-buried emerging out of golden alluvial sand dunes, PBR"` |
| 03 | Map 13 | Đại Kén Tằm Khổng Lồ Trói Xích Đồng | `lm_m13_ken_tam_khong_lo.webp` | `m13_ken_tam_khong_lo.glb` | `8.8m × 9.1m × 8.8m` (`3.800 tris`) | `"House-sized translucent luminous pearl-white silkworm cocoon pulsed with emerald spirit light from within, bound to mossy stone anchors by heavy verdigris Dong Son bronze chains, PBR"` |
| 04 | Map 14 | Đài Nỏ Thần Liên Châu Cổ Loa Khổng Lồ | `lm_m14_no_than_co_loa.webp` | `m14_no_than_co_loa.glb` | `10.2m × 7.8m × 9.2m` (`5.000 tris`) | `"Monumental ancient Vietnamese Co Loa divine multi-shot siege crossbow (No Than Lien Chau) forged from green-patina Dong Son bronze and ironwood on a carved laterite stone altar, PBR"` |
| 05 | Map 15 | Lò Gốm Bầu Hình Thân Rồng Bát Tràng | `lm_m15_lo_gom_rong.webp` | `m15_lo_gom_rong.glb` | `11.2m × 7.4m × 10.0m` (`4.800 tris`) | `"Traditional Vietnamese Bat Trang stepped brick climbing dragon-kiln (Lo Bau) glowing with warm orange fire inside arched stokeholes, surrounded by stacked blue-and-white porcelain jars, PBR"` |
| 06 | Map 16 | Tượng Trâu Đá Trấn Thủy Khổng Lồ | `lm_m16_trau_da_tran_thuy.webp` | `m16_trau_da_tran_thuy.glb` | `9.8m × 7.6m × 9.4m` (`4.200 tris`) | `"Colossal ancient weathered Vietnamese carved bluestone water-buffalo guardian statue engraved with glowing golden flood-sealing Dong Son talismans on a stone dike plinth, PBR"` |
| 07 | Map 17 | Nón Lá & Cây Gậy Thần Chử Đồng Tử Hóa Đá | `lm_m17_non_gay_da_trach.webp` | `m17_non_gay_da_trach.glb` | `8.6m × 11.0m × 8.6m` (`3.800 tris`) | `"Monumental sacred ancient bamboo staff planted upright in a misty lotus-marsh stone shrine crowned with a glowing jade-inlaid Vietnamese conical hat (Chu Dong Tu relic), PBR"` |
| 08 | Map 18 | Tháp Đèn Kéo Quân Khổng Lồ Phố Hiến | `lm_m18_thap_den_keo_quan.webp` | `m18_thap_den_keo_quan.glb` | `7.6m × 12.6m × 7.6m` (`5.200 tris`) | `"Towering 12m Vietnamese hexagonal wooden-and-bronze shadow-carousel lantern pagoda tower (Thap Den Keo Quan) on an octagonal bluestone plinth with warm glowing amber paper warrior silhouettes, PBR"` |
| 09 | Map 19 | Đại Soái Thuyền Đầu Rồng Đông A · Bình Than | `lm_m19_soai_thuyen_binh_than.webp` | `m19_soai_thuyen_binh_than.glb` | `11.4m × 9.6m × 10.0m` (`6.000 tris`) | `"Majestic ancient Vietnamese Tran-dynasty carved golden-bronze dragon-prow flagship warship (Soai Thuyen Binh Than) with crimson Dong Son sun war-banners and bronze war-drum deck, PBR"` |
| 10 | Map 20 | Cổng Vòm Xương Hàm Cự Ngư Trấn Hải | `lm_m20_cong_ham_ngu_tinh.webp` | `m20_cong_ham_ngu_tinh.glb` | `11.6m × 11.2m × 5.4m` (`4.600 tris`) | `"Colossal petrified ancient sea-leviathan jawbone archway encrusted with barnacles, coral and heavy verdigris Dong Son bronze sealing chains at a stormy coastal reef gate, NO human bones, PBR"` |
