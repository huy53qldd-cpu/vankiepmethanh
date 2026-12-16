# SỔ TAY BÀN GIAO DỰNG HÌNH 3D BẰNG TENCENT HY 3D — VÙNG 1: KHỞI NGUYÊN (MAP 1 → MAP 10)

> **Mục đích:** Toàn bộ **20 Quái đặc hữu**, **Đại Boss Đỉnh Tản Viên (Map 10)** và **22 Cảnh quan / Cơ chế tương tác 3D** của 10 Map Vùng 1 hiện đã được dựng hoàn chỉnh và chạy mượt 60 FPS bằng Procedural 3D / Rig kết hợp trong `src/render/regionalMonsters.js`, `src/map/BiomeDecor.js` và `src/ui/WeaponCarousel3D.js`.  
> Tài liệu này liệt kê chuẩn xác tên file `.glb`, kích thước thực (mét), vị trí tâm gốc (`pivot`), tư thế gắn xương (`pose`), giới hạn mặt tam giác (`triangles`) và **Prompt chi tiết** để anh Huy đưa vào **Tencent Hunyuan 3D (HY 3D)** dựng model `.glb` chất lượng cao thay thế dần mà không cần sửa lại logic gameplay.

---

## QUY CHUẨN KỸ THUẬT CHUNG KHI XUẤT `.GLB` TỪ TENCENT HY 3D
1. **Hệ trục & Hướng mặt:** Trục **`+Y`** hướng lên trời, mặt chính diện của quái / công trình quay về **`+Z`**.
2. **Tâm gốc (`Pivot / Origin`):**
   - **Quái bộ hành / Bò sát / Công trình đặt sàn:** `Pivot (0, 0, 0)` đặt chính giữa hai bàn chân / đáy bệ tiếp đất (`minY = 0.0m`).
   - **Quái bay lơ lửng (Dơi, Ma Trơi, Ưng Yêu, Linh Thể, Vân Lôi Điểu):** `Pivot (0, 0, 0)` đặt tại **tâm ngực / lõi thân** (code tự nâng độ cao bay `y = 1.38m – 1.62m`).
   - **Vật treo (Chiêng Đồng, Chuông Đồng, Thạch Nhũ rơi):** Đĩnh móc treo tại `(0, 0, 0)` hoặc đáy khung chân tại `y = 0` theo cột quy cách bên dưới.
3. **Ngân sách Đa giác & Texture (Chuẩn giữ vững 60 FPS trên điện thoại):**
   - Quái thường (xuất hiện theo bầy 8–12 con): **`2.500 – 4.500 triangles`**, Texture `512×512` hoặc `1024×1024` (WebP nén trong GLB).
   - Boss Trấn Ải Map 10: **`8.000 – 12.000 triangles`**, Texture `1024×1024`.
   - Cảnh quan lặp lại (cây, trụ, nấm, chiêng): **`600 – 2.200 triangles`**. Công trình điểm nhấn lớn (Nhà sàn, Cổng Tam Quan): **`3.500 – 6.500 triangles`**.
4. **Quy tắc Văn hóa Bất di bất dịch:**
   - **Hang Con Moong (Map 4) & Động Người Xưa (Map 8) & Ma Trơi (Map 5):** Tuyệt đối **KHÔNG** tạo hình hộp sọ hay bộ xương người. Chỉ dùng họa tiết thú cổ tiền sử (hươu, trâu cổ), chim Lạc, trống đồng, đèn sen cổ và tinh thể thạch anh.
   - **Đền Thượng Tản Viên (Map 9):** Giữ nét kiến trúc đá rêu phong cổ kính, trang nghiêm, tôn kính Đức Thánh Tản Viên; tuyệt đối không dựng tượng thờ bị hư hại.

---

## PHẦN I — 20 QUÁI ĐẶC HỮU VÙNG KHỞI NGUYÊN & ĐẠI BOSS MAP 10

> Thư mục đích khi thay thế: `src/assets/quai-vat/<ten_file>.glb`

| STT | Map | Tên Quái trong Game | File `.glb` đích | Vai trò | Kích thước `(Rộng × Cao × Dài)` | Pivot & Tư thế Rigging | Giới hạn Poly |
|---:|---|---|---|---|---|---|---|
| 01 | Map 1 | **Mãnh Hổ Xám** | `quai_m1_manh_ho.glb` | Cận chiến | `0.85m × 1.15m × 2.10m` | Đáy 4 chân `y=0`, đứng 4 chân thẳng tự nhiên (`Quadruped Neutral`) | `3.800 tris` |
| 02 | Map 1 | **Ma Cây Cổ Thụ** | `quai_m1_ma_cay.glb` | Đánh xa | `1.35m × 2.35m × 1.10m` | Gốc rễ `y=0`, thân người gỗ `A-pose` 2 cành tay dang 35° | `3.500 tris` |
| 03 | Map 2 | **Giáp Giải Đá (Thuồng Luồng Nước Cạn)** | `quai_m2_giap_giai.glb` | Cận chiến | `1.55m × 1.15m × 2.20m` | Bụng/chân chạm đất `y=0`, 2 càng mở 30° phía trước, đuôi duỗi thẳng `-Z` | `3.600 tris` |
| 04 | Map 2 | **Tinh Linh Suối Bạc** | `quai_m2_tinh_linh_suoi.glb` | Đánh xa | `0.95m × 1.95m × 0.95m` | Đáy chân váy nước `y=0`, dáng tiên nữ/linh thể nước `A-pose` | `3.200 tris` |
| 05 | Map 3 | **Sơn Miêu Trúc Lâm** | `quai_m3_son_mieu.glb` | Cận chiến | `0.70m × 1.02m × 1.95m` | Đáy 4 chân `y=0`, linh miêu thon dài `Quadruped Neutral` | `3.500 tris` |
| 06 | Map 3 | **Trúc Tiễn Hầu Yêu** | `quai_m3_truc_tien_hau.glb` | Đánh xa | `1.05m × 1.75m × 0.90m` | Giữa 2 bàn chân `y=0`, chiến binh khỉ chuẩn `A-pose` (lao tre xuất file rời `vk_lao_tre.glb`) | `3.800 tris` |
| 07 | Map 4 | **Thạch Giáp Khôi Lỗi** | `quai_m4_thach_giap.glb` | Cận chiến | `1.65m × 2.35m × 1.25m` | Giữa 2 bàn chân `y=0`, người đá vạm vỡ chuẩn `A-pose` để gắn xương Mixamo | `4.200 tris` |
| 08 | Map 4 | **Dơi Huyết Cổ** | `quai_m4_doi_huyet.glb` | Đánh xa | `2.20m × 0.95m × 1.05m` | Tâm ngực `(0,0,0)`, **2 cánh dang phẳng ngang trục X (`T-wing`)** để gắn xương vỗ cánh | `2.800 tris` |
| 09 | Map 5 | **Ngạc Ngư Đầm Lầy** | `quai_m5_ngac_ngu.glb` | Cận chiến | `1.15m × 0.78m × 3.10m` | Bụng/4 chân `y=0`, hàm khép hờ 10° để tách xương hàm trên/dưới, đuôi thẳng `-Z` | `3.800 tris` |
| 10 | Map 5 | **Ma Trơi Vân Long** | `quai_m5_ma_troi.glb` | Đánh xa | `0.90m × 1.45m × 0.90m` | Tâm lồng đèn sen `(0,0,0)`, khối đối xứng lơ lửng (tách lồng đồng & lõi lửa lạnh) | `2.400 tris` |
| 11 | Map 6 | **Cuồng Phong Chiến Binh** | `quai_m6_cuong_phong.glb` | Cận chiến | `1.30m × 2.10m × 0.95m` | Giữa 2 bàn chân `y=0`, chuẩn `A-pose` (rìu gió tách rời hoặc cầm sẵn tay phải) | `4.200 tris` |
| 12 | Map 6 | **Ưng Yêu Đỉnh Đèo** | `quai_m6_ung_yeu.glb` | Đánh xa | `2.60m × 1.15m × 1.40m` | Tâm ức chim `(0,0,0)`, **2 cánh sải thẳng ngang trục X (`T-wing`)** | `3.400 tris` |
| 13 | Map 7 | **Bù Nhìn Hắc Hóa** | `quai_m7_bu_nhin.glb` | Cận chiến | `1.85m × 2.05m × 0.85m` | Đáy chân cọc gỗ `y=0`, 2 cánh tay đòn ngang dang chữ `T` cầm sẵn đôi liềm gặt | `3.200 tris` |
| 14 | Map 7 | **Cổ Trùng Vu Sư** | `quai_m7_co_trung_su.glb` | Đánh xa | `1.10m × 1.92m × 0.90m` | Giữa 2 bàn chân `y=0`, pháp sư chuẩn `A-pose` | `4.000 tris` |
| 15 | Map 8 | **Hộ Pháp Đá Cổ** | `quai_m8_ho_phap_da.glb` | Cận chiến | `1.45m × 2.20m × 1.10m` | Giữa 2 bàn chân `y=0`, hộ pháp đá chuẩn `A-pose` (khiên đá rời `vk_khien_da.glb`) | `4.200 tris` |
| 16 | Map 8 | **Linh Thể Cổ Ngữ** | `quai_m8_linh_the_co_ngu.glb` | Đánh xa | `1.35m × 1.75m × 1.35m` | Tâm lõi tinh thể `(0,0,0)`, tách 3 mesh con: lõi ngọc + vòng đồng trong + vòng ngoài | `2.600 tris` |
| 17 | Map 9 | **Yêu Binh Xâm Lăng** | `quai_m9_yeu_binh.glb` | Cận chiến | `1.28m × 2.12m × 0.95m` | Giữa 2 bàn chân `y=0`, chiến binh giáp hắc thiết chuẩn `A-pose` | `4.200 tris` |
| 18 | Map 9 | **Hắc Pháp Sư Phá Trận** | `quai_m9_hac_phap_su.glb` | Đánh xa | `1.20m × 2.10m × 0.95m` | Đáy tà áo `y=0`, chuẩn `A-pose`, vòng pháp luân sét đen gắn rời sau lưng | `4.000 tris` |
| 19 | Map 10 | **Thiên Lôi Giáp Sĩ** | `quai_m10_thien_loi_si.glb` | Cận chiến | `1.45m × 2.25m × 1.05m` | Giữa 2 bàn chân `y=0`, thần giáp vàng kim chuẩn `A-pose` (chùy lôi điện rời) | `4.500 tris` |
| 20 | Map 10 | **Vân Lôi Điểu Tinh** | `quai_m10_van_loi_dieu.glb` | Đánh xa | `2.90m × 1.35m × 1.75m` | Tâm ngực `(0,0,0)`, **đại bàng sấm sét sải phẳng 2 cánh ngang trục X (`T-wing`)** | `3.800 tris` |
| 21 | Map 10 | **Đại Boss Trấn Ải Đỉnh Tản Viên** | `boss_dinh_tan_vien.glb` | Đại Boss | `2.80m × 5.40m × 2.10m` | Giữa 2 bàn chân `y=0`, cự thần đồng lôi chuẩn `A-pose` + Pháp luân lôi trống sau lưng | `10.000 tris` |

### Prompt Chi Tiết Dựng 20 Quái & Boss Trên Tencent HY 3D
1. **`quai_m1_manh_ho.glb`:** `"3D game asset, fierce ancient Vietnamese jungle grey tiger demon, dark charcoal silver fur with subtle glowing amber stripes, jagged pale bone spikes along spine, glowing golden eyes, standing neutral four-legged pose, clean topology, stylized realistic PBR, isolated on plain background"`
2. **`quai_m1_ma_cay.glb`:** `"3D game asset, ancient haunted banyan tree spirit monster, twisted mossy dark bark humanoid body in A-pose, glowing emerald-cyan bioluminescent mushrooms growing on wooden shoulders and head crown, hollow glowing green eyes, stylized dark fantasy PBR"`
3. **`quai_m2_giap_giai.glb`:** `"3D game asset, armored river rock crab-serpent monster, wide flattened river boulder carapace covered in wet green moss, two massive stone pincer claws in front, armored amphibian tail behind, glowing cyan eyes, stylized realistic PBR"`
4. **`quai_m2_tinh_linh_suoi.glb`:** `"3D game asset, silver stream water elemental spirit, graceful floating translucent sapphire-cyan water body shaped like swirling waterfall ribbons, glowing white-blue crystal core in chest, A-pose, fantasy ARPG monster PBR"`
5. **`quai_m3_son_mieu.glb`:** `"3D game asset, bamboo forest demon lynx panther, sleek agile dark jade-green and black striped fur, long sabertooth fangs, tufted pointed ears with glowing emerald tips, blade-like tail, neutral quadruped pose, PBR"`
6. **`quai_m3_truc_tien_hau.glb`:** `"3D game asset, agile demon monkey warrior of bamboo forest, brown fur, wearing carved green bamboo tribal face mask and woven bamboo shoulder armor, curled monkey tail, standing in A-pose, stylized Asian fantasy PBR"`
7. **`quai_m4_thach_giap.glb`:** `"3D game asset, prehistoric cavern stone golem warrior, heavy angular dark basalt boulders and stalactite armor, glowing golden-bronze Dong Son deer petroglyph carved on chest core, huge rock fists, standing in A-pose, NO skulls or bones, PBR"`
8. **`quai_m4_doi_huyet.glb`:** `"3D game asset, giant ancient cave vampire bat monster, dark crimson leathery wings stretched flat horizontally in T-pose, large pointed radar ears, glowing ruby sonic throat sac, fierce fangs, stylized dark fantasy PBR"`
9. **`quai_m5_ngac_ngu.glb`:** `"3D game asset, giant ancient marsh crocodile monster, dark mossy olive-black armored scales, double row of jagged dorsal spikes, glowing yellow reptile eyes, jaws slightly open 10 degrees, straight tail, neutral pose, PBR"`
10. **`quai_m5_ma_troi.glb`:** `"3D game asset, haunted swamp will-o-the-wisp lantern spirit, antique weathered bronze Vietnamese lotus cage floating around a blazing cyan-violet cold flame core, trailing ghostly mist ribbons below, NO human skull, PBR"`
11. **`quai_m6_cuong_phong.glb`:** `"3D game asset, wind-scarred canyon berserker warrior, weathered slate-iron Vietnamese ancient lamellar armor, horned mountain-goat iron helmet, tattered crimson war cape, standing in A-pose, dark fantasy PBR"`
12. **`quai_m6_ung_yeu.glb`:** `"3D game asset, giant storm hawk demon bird, rugged dark brown and silver-cyan wind feathers, golden hooked beak and talons, wings spread flat horizontally for rigging, fierce glowing cyan eyes, PBR"`
13. **`quai_m7_bu_nhin.glb`:** `"3D game asset, possessed dark-cursed village scarecrow monster, wooden pole body dressed in tattered golden rice-straw tunic, wearing worn Vietnamese conical bamboo hat non-la, glowing purple eyes, arms outstretched holding twin curved iron harvest sickles, PBR"`
14. **`quai_m7_co_trung_su.glb`:** `"3D game asset, mysterious ancient highland shaman sorcerer, dark indigo embroidered tribal robes, ornate bronze and feather headdress, glowing amber fire-butterfly talismans on belt, standing in A-pose, PBR"`
15. **`quai_m8_ho_phap_da.glb`:** `"3D game asset, ancient Lac Viet stone temple guardian warrior, carved mossy grey-green stone armor inlaid with glowing emerald quartz crystals and bronze sun patterns, standing in A-pose, NO human bones, PBR"`
16. **`quai_m8_linh_the_co_ngu.glb`:** `"3D game asset, floating ancient rune crystal construct, large glowing emerald quartz octahedron core surrounded by two concentric antique bronze rings engraved with Dong Son Lac birds, magical fantasy PBR"`
17. **`quai_m9_yeu_binh.glb`:** `"3D game asset, dark invading shadow halberdier demon soldier, black obsidian scale armor with glowing crimson cracks, horned dark-iron war mask, standing in A-pose, darkxianxia ARPG PBR"`
18. **`quai_m9_hac_phap_su.glb`:** `"3D game asset, dark hex sorcerer invader, floating tattered black-violet ceremonial robes, glowing purple talisman strips, ornate dark-bronze lightning wheel floating behind shoulders, A-pose, PBR"`
19. **`quai_m10_thien_loi_si.glb`:** `"3D game asset, celestial thunder armor guardian warrior, burnished antique gold and cobalt-blue Dong Son heavy armor, crackling cyan lightning wing pauldrons, glowing electric eyes, standing in A-pose, PBR"`
20. **`quai_m10_van_loi_dieu.glb`:** `"3D game asset, mythical Vietnamese Lac-bird thunder roc, gleaming golden-bronze plumage with glowing cyan lightning wingtips, triple golden crest crown, wings spread flat horizontally for rigging, epic fantasy PBR"`
21. **`boss_dinh_tan_vien.glb`:** `"3D game asset, colossal 5.4m ancient Vietnamese Dong Son bronze storm god boss, massive bronze drum carved into chest armor, Lac bird crown helmet, glowing molten-gold and cyan lightning cracks across dark oxidized bronze body, giant floating thunder drum halo ring on back, A-pose, AAA ARPG boss PBR"`

---

## PHẦN II — 22 MÔ HÌNH CẢNH QUAN & CƠ CHẾ TƯƠNG TÁC 10 MAP

> Thư mục đích khi thay thế: `src/assets/canh-quan/<ten_file>.glb` (mọi vật đặt sàn đều để `Pivot (0, 0, 0)` tại chính tâm mặt đế `minY = 0`).

| STT | Map | Tên Cảnh Quan / Đạo Cụ Tương Tác | File `.glb` đích | Kích thước `(R × C × S)` | Giới hạn Poly | Prompt Tencent HY 3D |
|---:|---|---|---|---|---|---|
| 01 | Map 1 | Đại thụ rễ bạnh Cúc Phương | `m01_dai_thu_re_banh.glb` | `5.2m × 8.5m × 5.2m` | `2.800 tris` | `"Ancient giant tropical rainforest tree with massive wide buttress roots, mossy bark, lush dark green canopy, game environment asset PBR"` |
| 02 | Map 1 | Cụm Hoa Nấm Phát Quang *(Tương tác)* | `m01_hoa_nam_phat_quang.glb` | `1.4m × 0.85m × 1.4m` | `900 tris` | `"Cluster of 3 bioluminescent fantasy forest mushrooms, glowing cyan-emerald caps with spore spots, mossy base, PBR"` |
| 03 | Map 2 | Cầu gỗ cổ rêu phong Đá Bạc | `m02_cau_go_reu.glb` | `9.0m × 1.4m × 13.0m` | `2.400 tris` | `"Rustic ancient weathered wooden plank bridge covered in wet green moss and rope posts over mountain stream, game prop PBR"` |
| 04 | Map 2 | Bệ đá Mạch Linh Tuyền *(Tương tác)* | `m02_mach_linh_tuyen.glb` | `4.8m × 0.45m × 4.8m` | `1.100 tris` | `"Circular white river pebble spring basin inlaid with ancient Vietnamese bronze water runes, glowing aqua center, PBR"` |
| 05 | Map 3 | Khóm Trúc Xanh Mộc Châu | `m03_khom_truc_xanh.glb` | `1.2m × 7.5m × 1.2m` | `800 tris` | `"Cluster of tall slender green bamboo stalks with segmented nodes and emerald bamboo leaves at top, stylized realistic PBR"` |
| 06 | Map 3 | Cụm Trúc Linh Khí *(Đánh bật sóng chấn)* | `m03_truc_linh_khi.glb` | `1.1m × 3.5m × 1.1m` | `950 tris` | `"Glowing jade-infused spiritual bamboo cluster with luminous green cracks along nodes and carved bronze ring at base, PBR"` |
| 07 | Map 4 | Vách đá khắc thú đồng *(KHÔNG xương người)* | `m04_vach_khac_thu_co.glb` | `2.6m × 3.0m × 0.65m` | `1.400 tris` | `"Prehistoric dark cave stone monolith engraved with glowing golden-bronze ancient deer and Lac bird petroglyphs, NO skulls, PBR"` |
| 08 | Map 4 | Thạch nhũ rung chấn *(Bẫy rơi)* | `m04_thach_nhu_roi.glb` | `0.95m × 2.2m × 0.95m` | `600 tris` | `"Sharp wet limestone cave stalactite spike pointing downward, pivot at flat top base, glowing amber mineral veins, PBR"` |
| 09 | Map 5 | Núi đá vôi Vân Long | `m05_nui_da_voi.glb` | `5.5m × 9.5m × 5.5m` | `1.800 tris` | `"Jagged Vietnamese Ninh Binh limestone karst rock peak rising from dark marsh water with sparse clinging shrubs, PBR"` |
| 10 | Map 5 | Thuyền nan mục chìm nửa thân | `m05_thuyen_nan_muc.glb` | `1.3m × 0.75m × 3.4m` | `1.200 tris` | `"Old weathered half-sunken traditional Vietnamese woven bamboo sampan boat with swamp moss, dark fantasy prop PBR"` |
| 11 | Map 5 | Khóm Hoa Súng Tím & Lau Sậy | `m05_hoa_sung_lau_say.glb` | `1.6m × 1.7m × 1.6m` | `950 tris` | `"Glowing purple water lily lotus blossom on dark lily pads beside tall white marsh reed plumes, magical swamp prop PBR"` |
| 12 | Map 6 | Cờ phướn cổ rách trong gió | `m06_co_phuon_rach.glb` | `1.6m × 3.8m × 0.35m` | `750 tris` | `"Tattered ancient crimson Vietnamese war banner with bronze sun emblem hanging on weathered wooden spear pole, PBR"` |
| 13 | Map 6 | Tảng đá lăn sườn đèo *(Bẫy lăn)* | `m06_da_lan_deo.glb` | `1.9m × 1.9m × 1.9m` | `650 tris` | `"Jagged heavy grey canyon boulder with scraped rock edges, centered pivot for rolling animation, PBR"` |
| 14 | Map 7 | Nhà sàn gỗ truyền thống Mai Châu | `m07_nha_san_mai_chau.glb` | `5.2m × 5.6m × 4.6m` | `4.500 tris` | `"Traditional Vietnamese Thai/Muong wooden stilt house with palm thatch roof, wooden ladder, warm glowing red paper lantern, PBR"` |
| 15 | Map 7 | Guồng nước / Cối giã gạo nước | `m07_guong_nuoc_go.glb` | `0.8m × 3.5m × 3.5m` | `1.800 tris` | `"Traditional Vietnamese highland bamboo and dark timber waterwheel, pivot at center axle for rotation, PBR"` |
| 16 | Map 7 | Chiêng Đồng Đầu Bản *(Đánh chấn choáng)* | `m07_chieng_dong_dau_ban.glb` | `2.2m × 2.4m × 0.7m` | `1.600 tris` | `"Large ornate Dong Son bronze gong with raised central boss hanging on carved dark timber frame, glowing golden runes, PBR"` |
| 17 | Map 8 | Cụm Tinh Thể Thạch Anh Lục Bảo | `m08_cum_thach_anh_luc.glb` | `1.8m × 3.2m × 1.8m` | `1.100 tris` | `"Cluster of giant translucent glowing emerald green quartz crystal spires growing from dark cavern rock base, PBR"` |
| 18 | Map 8 | Trụ Tinh Thể Cộng Hưởng *(Tương tác)* | `m08_tru_tinh_the.glb` | `1.6m × 2.6m × 1.6m` | `1.500 tris` | `"Ancient carved Lac Viet stone altar pedestal holding a levitating glowing emerald rune crystal obelisk, PBR"` |
| 19 | Map 9 | Cổng Tam Quan Đá Đền Thượng *(Tôn nghiêm)* | `m09_tam_quan_den_thuong.glb` | `11.5m × 5.8m × 2.2m` | `5.200 tris` | `"Solemn ancient Vietnamese mossy grey stone Tam Quan temple triple-arch gate with curved tile roofs and lotus finials, dignified and intact, PBR"` |
| 20 | Map 9 | Cây Đại Cổ Thụ Hoa Trắng & Lư Đồng | `m09_cay_dai_lu_dong.glb` | `3.8m × 4.6m × 3.8m` | `2.600 tris` | `"Gnarled ancient Vietnamese temple frangipani tree blooming with pure white-yellow flowers beside a solemn antique bronze incense censer, PBR"` |
| 21 | Map 9 | Chuông Đồng Hộ Thánh *(Hào quang Bạo Kích)* | `m09_chuong_dong_ho_thanh.glb` | `2.6m × 3.2m × 1.2m` | `2.200 tris` | `"Sacred antique Vietnamese bronze temple bell engraved with dragons and clouds hanging in a stone belfry stand, golden aura, PBR"` |
| 22 | Map 10 | Cột Đá Phù Văn & Xích Phong Ấn Đỉnh Tản Viên | `m10_cot_phu_van_xich.glb` | `2.2m × 7.2m × 2.2m` | `2.400 tris` | `"Towering hexagonal ancient dark stone obelisk carved with glowing golden Vietnamese seal runes, wrapped in heavy glowing bronze chains, PBR"` |
