# Bàn giao tiến độ (cập nhật 2026-12-14)

File này để chuyển sang máy khác, đổi tài khoản Pro (`huy53qldd@gmail.com` và `vutrannhatdi@gmail.com`), hoặc mở phiên AI mới. AI đọc file này cùng với `GDD.md`, `PLAN.md` và chạy `git status` trước khi làm việc. Khi HUY báo "chốt ca" (sắp hết lưu lượng tài khoản), cập nhật file này rồi commit và push thẳng lên nhánh `main`.

## 1. Đang ở đâu
- **2026-12-16 — Thiên kiếp (việc 3.8), HUY chuyển dự án sang Antigravity (Gemini 4 Carbon, gói Ultra) để tiết kiệm token Claude:**
  - `loi_kiep_giang` ĐẠT. `loi_kiep_troi` (bầu trời bão + trống đồng, 6 chim Lạc đục xuyên) đã sửa thành trống Ô-VAN bởi Carbon (tỉ lệ 0.74, tâm NDC y +0.51). Xem trong vfx-lab bấm nút `loi_kiep_troi` (đã thêm nút tạm). CHỜ HUY XEM.
  - Còn: mây bão còn nhạt (nhờ Carbon làm dày, tối hơn); nối vào `src/core/Tribulation.js` (play `loi_kiep_troi` radius 9, gọi lại `onPhase('burst')` mỗi tia, kết thúc bằng fade); thêm `timing` cho `loi_kiep_giang`. Chim Lạc phải rõ, đẹp, đục xuyên trong mọi VFX (xem memory `chim-lac-trong-dong`).
  - Quy tắc VFX: file trong `src/vfx/effects/` và `src/vfx/shaders/` do AI VFX viết, không có backtick, shader dạng mảng `join`.
- **2026-12-14 (máy công ty) — hoàn thiện MP, đặt đơn làm lại VFX 9 vũ khí phụ:**
  - **MP xong, đã thử trong game:** dòng đồ MP (`affixes.json`: `maxMp`, `mpRegen`), bình MP hồi thêm dần, tinh anh rơi bình, báo thiếu MP. Dòng đồ MP chỉ có trên đồ từ map 11, vì MP mở ở Tụ Khí; 10 map hiện có chưa rơi. Ảnh `3.9_mp_thieu.jpg`.
  - **ĐỔI CÁCH LÀM (HUY 2026-12-14):** KHÔNG dán đơn phiên 23 vào Antigravity nữa. Làm động tác ra chiêu của 18 vũ khí trước, VFX sau cùng. Gemini vẽ tranh 6 tư thế, HUY duyệt, rồi chỉnh khung xương: `docs/hinh-dich/DonHang_DongTac.md` (tiến độ ở mục Nhật ký).
  - **Rìu xéo động tác mới (bản đầu theo tranh, đã thay bằng bản theo video ở dòng dưới):** `can_dai.js` `AXE.beats`, mỗi nhịp là chuỗi `keys` [mốc, dáng] nối mượt, góc xoay người tự tính để lưỡi rìu khớp góc trúng đòn. Dáng có thêm `lift`, `liftL`, `wide`, `back` cho chân. `rear`: tay trái nắm đuôi cán. `combo.json` đổi thứ tự nhịp 1 và 2. Dò thế tay: `tools/do_the_riu.js` (đã viết lại, phạt cả tay xuyên người). Đo nam, nữ, mọi trạng thái: lòng bàn tay cách tâm cán tối đa 1,6 cm, cổ tay tối đa 46°.
  - **Làm lại lần 2 theo video HUY gửi (2026-12-14, HUY chê bản theo tranh không đẹp):** video mẫu `Downloads\2aOboRJPx3BXJxD8oWP8rfn9MgLltl9ufxbsSnPE.mp4` (game Hiệp Khách Giang Hồ, ngoài repo). Tay duỗi hết, tấn rộng thấp, văng quá đà (`over`), nhảy cao 1,15 m xoay một vòng, vệt sáng TẠM bám lưỡi trong `can_dai.js` (`drawTrail`, chờ Gemini làm VFX thật). Đo: tay cách cán tối đa 1,6 cm; cổ tay tối đa 45° khi đứng đánh, 57° khi vừa chạy vừa đánh. Dựng ảnh động: `tools/anh_dong.js`. **HUY DUYỆT 2026-12-14.** Cách làm cho các món còn lại: xin HUY video mẫu trước, rồi mới dựng. Vẫn chờ video cho Kiếm đồng, Giáo, Dao găm, Khiên đồng, Tù và.
- **Giáo múa thương theo video (2026-12-14, CHƯA commit, chờ HUY xem):** video mẫu `Downloads\6632710286677249833.mp4` (ngoài repo). Keys trong `SPEAR` (`can_dai.js`), vệt sáng tạm, chặn góc cổ tay phải (`unbend`, `BEND_MAX`), cán nối dài. `combo.json` ds_gi thêm `time`, `damage` từng nhịp (BasicAttack đọc) để sát thương mỗi giây như cũ. Đo nam, nữ: tay cách cán tối đa 1,6 cm; cổ tay phải tối đa 43°, trái tối đa 67° (95% dưới 34°). Ảnh `docs/anh-chup/3.11_giao_3_choc.gif`, `3.11_giao_trong_game.jpg`.
  - **2026-12-15 HUY: KHÔNG ĐẠT, DỪNG** ("nhìn như que ghép", nhìn sau lưng thấy cả tay khi đâm). Đã tìm nguyên nhân (ảnh `docs/anh-chup/3.11_giao_loi_dam.jpg`): lúc đâm hết sức hai nắm tay cao hơn vai 28–38 cm, khuỷu tay sau gập 60°, tay trước 127° (không duỗi); điểm đặt tay tính theo gốc nhân vật nên người hạ tấn thì tay thành giơ quá đầu; máy dò chỉ chấm cổ tay, tay nắm nên đã đẩy tay lên cao; vai (xương đòn) gần như đứng yên, khung xương không có xương xoắn cẳng tay. Chờ HUY chọn hướng sửa.
  - **2026-12-15 Thương / Đại đao (hướng B, CHƯA commit, chờ HUY xem):** bộ máy cán dài thêm `body` (chỗ nắm tay theo vai: hạ tấn, lao tới, vặn lưng thì tay theo) và `protract` (xương đòn đẩy ra khi với xa); dáng mới trong `SPEAR` (`can_dai.js`), nghỉ một tay chéo thấp (`nat`). Đòn 2 dùng máy quét của rìu (arc, sweep). `combo.json` ds_gi: đâm 3,5 m rộng 1,2; chém bán nguyệt [-100, 100] 3 m; bổ 5 m rộng 1,6, ripple 0,25 (vết nứt lan, quái trúng lần lượt), shake. `BasicAttack`: nhịp có arc thì chém nón, width riêng từng nhịp, ripple cho đòn thẳng. maxTargets 5. VFX đòn 2, 3 mượn của rìu, cần đặt Gemini vết nứt thẳng 5 m. Chưa có model Đại đao (HUY dựng). Đo nam, nữ lúc đánh: tay cách cán ≤ 1,6 cm, cổ tay phải ≤ 32°, trái ≤ 53° (95% ≤ 45°). Thử game: đòn 1 trúng 5/6 quái (con 4,6 m ngoài tầm), đòn 2 trúng 5, đòn 3 trúng lần lượt 5, không lỗi. Ảnh `docs/anh-chup/3.11_thuong_3_don.gif`, `3.11_thuong_trong_game.jpg`. Bản cũ lưu ở `$TEMP/can_dai_giao_v2.js`.
  - Giáo lúc vừa đánh vừa chạy: tay trái có khung lệch 4,2 cm (đo 2026-12-14). Chưa sửa, làm cùng lúc dựng lại động tác Giáo.
  - **VFX vũ khí phụ:** đơn `docs/gemini/Phien23_VFX_VuKhiPhu.md` (có sẵn câu lệnh để HUY dán vào Antigravity, chọn Carbon). Chưa gửi. Ảnh bản cũ: `3.11_vfx_vu_khi_phu_truoc.jpg`. `SubSkill.js` đã truyền thêm `kind`, `targetPoint`; `vfx-lab.html` có tham số đúng như game và 2 nút `ps_bu_skill#hien_ra`, `ps_mt_skill#no`.
  - **Antigravity ở máy công ty** đang ở commit cũ 33e86ec, có 2 thứ chưa commit: `dai_kiem_dong.glb` và một dòng trong `tools/nen_do_vat.mjs`. Đơn hàng mục 1 có cách kéo code mới mà không mất.
  - **HUY chốt hướng VFX "rõ vũ khí 3D".** Đơn đã thêm bảng hình mẫu từng món. `src/render/mon_phu.js` đưa model thật cho VFX: hiện có Dao găm, Bùa, Áo tơi lá; thêm `src/assets/vu-khi/<id>.glb` là tự nhận. Đừng để file này trong `src/render/weapons/` (hero.js tự nạp mọi file ở đó làm vũ khí cầm tay, game sẽ không mở được).
  - **Áo tơi lá:** nhân vật mờ còn 35% khi tàng hình, rõ lại khi hết giờ, ra đòn hoặc về làng. Ảnh `3.11_ao_toi_la_mo.jpg`.
- 2026-12-15 THỬ HƯỚNG A (gói Human Melee Animations FREE, kevdev, giấy phép Asset Store: dùng thương mại được, không cần ghi tên, cấm bán lại tệp): lắp đòn AttackPolearm01 + CombatIdlePolearm01 lên nhân vật bằng trang TẠM `thu_lap.html` (tệp gói để ở `public/_thu_melee/`, KHÔNG commit, xóa khi xong). Cách lắp: đổi góc xương theo thế giới so với tư thế gốc, rồi nắn hướng từng đoạn xương theo nguồn (bù lệch T/A); cán đi qua hai lòng bàn tay, hai tay sát nhau thì lấy hướng cán của gói; kéo tay trái áp cán. HUY bắt lỗi bản đầu: cán lệch khỏi tay (đặt cán theo tọa độ thế giới trong khi cán là con của nhân vật bị thu tỉ lệ; phép đo cũng sai theo nên báo 0 cm). Bản sửa: bàn tay nắm theo đúng cách nắm của game (chụp quan hệ tay-cán và ngón tay lúc động cơ game đang cầm hai tay), tay phải xoay cho cán trùng hướng cán của gói, tay trái IK hai đoạn, được xoay quanh trục cán và trượt dọc cán để cổ tay ít gập nhất. Số đo (đo theo cán thật đang vẽ): lòng bàn tay tới trục cán không đổi so với cách nắm của game (phải 3,9 cm, trái 5,8 cm, gồm cả bán kính cán), tay trái luôn với tới (0 cm); cổ tay phải ≤48°, trái thường ≤75°, đỉnh 91° ở một khung. HUY bắt lỗi lần 2: tay trái ngược cổ tay. Quy tắc tay trước cầm cán dài (HUY 2026-12-15): lòng bàn tay ĐỠ DƯỚI cán, 4 ngón đỡ dưới, ngón cái TRÊN cán để điều hướng, ngón cái chĩa về phía mũi. Đã thêm ràng buộc này và kiểu nắm lật đầu: lòng tay lệch tối đa 23° so với thẳng xuống, ngón cái luôn cao hơn tâm cán ≥3,7 cm, tay trái luôn với tới; cổ tay trái ≤53° lúc đứng, tối đa 105° lúc hai tay chụm cuối cán khi đâm. Ảnh cận tay: `thu_lap_can_tay.png`. Lần 3 (HUY xin đâm nhanh hơn + đủ đòn): gói FREE chỉ có 1 đòn thương; đã ghép chuỗi đâm nhanh 1,6 lần + mượn Attack2H01 (giơ cao bổ chéo xuống, tốc 1,4) có chuyển mượt 0,12 s, ảnh `thu_lap_dam_bo.gif`. Tay trái luôn với tới, ngón cái luôn trên cán; 2 khung lúc vung qua đầu lòng tay nghiêng ra cạnh cán (69–92°). Hai đòn một tay của gói cầm thương thì tay trái hụt 16–21 cm, bỏ. Lần 4 – ĐÒN QUÉT theo mô tả HUY (tay phải cầm GIỮA cán, quét trái→phải ~300°, tay trái nắm đấm duỗi ra sau giữ thăng bằng, người chúi trước, chân trái tấn gối 90°, chân phải thẳng): gói không có khung nào như vậy nên dựng tay bằng IK trong `thu_lap.html` (`sweepPose`, `SW` = lấy đà 0,26 s, quét 0,36 s, giữ 0,16 s, về 0,34 s). Sửa thêm: gắn cán CỨNG theo bàn tay (trước đó cán bị méo tỉ lệ do ma trận có tỉ lệ không đều, tay xê dịch 4–8 cm); giải lại chân sau khi hòa tư thế cho bàn chân không lún. Số đo: tay phải tới trục cán 3,9 cm mọi khung (= cách nắm của game), cổ tay phải ≤45°, gối trái 88°, gối phải 168°, chân chạm đất. Ảnh `thu_lap_quet.gif`. HUY sửa (lần 5): '300° là THƯƠNG quét, không phải eo' – bản trước có LỖI quên đổi độ→radian nên eo xoay hàng chục vòng. Chốt mới: thương quét 200° (±100°), eo chỉ xoay nhẹ (hông ±6°, ngực ±15°), vai phải đưa theo tay, đầu luôn nhìn thẳng (0°). Bàn tay đi vòng quanh thân bán kính 0,5 m, luôn lệch 40° về phía quét tới so với mũi để đuôi cán không xuyên người (trục cán cách giữa thân ≥31 cm). Cổ tay phải ≤45°, tay tới cán 3,9 cm mọi khung, gối trái 88°, gối phải 168°. Trang bán gói đầy đủ chỉ ghi '4 Polearm attacks', không mô tả; có người xin thêm đòn xoay người nên nhiều khả năng gói KHÔNG có đòn xoay. Ảnh: `thu_lap_don_dam.gif` (ngoài repo). Chờ HUY: mua gói đầy đủ 23 USD (4 đòn polearm, gốc là đại đao) hay không.
- **2026-12-13 (đêm, máy nhà) — sửa gậy thần, thiết kế rìu, 50 map đã duyệt, số liệu rìu và thứ tự map đã vào game:**
  - **Đã sửa:** Gậy thần chọn hệ nào cũng ra Thổ. Nguyên nhân: `Player.attackElement` lấy hành của món ở ô vũ khí, mà hiện chỉ có Đoản kiếm rơi ra; mặc kiếm Thổ thì mọi vũ khí nghề và skill phụ đều ra Thổ. Nay có nghề mà món đang mặc là đồ Tán tu (`weaponSkill` bắt đầu `tt_`) thì theo hệ nhân vật. Tán tu giữ luật cũ. Đổi vũ khí khác hành cũng cập nhật dạng đòn gậy (`Game.js`). Ảnh `3.10_gay_than_dung_5_he.jpg`.
  - **Khi làm đồ rơi cho vũ khí nghề:** đặt `weaponSkill` là id nghề (ví dụ `ps_gt`) thì hành của món đó tự có tác dụng.
  - **HUY chốt hướng vũ khí Đấu sĩ:** giáo đánh dọc nhanh ít mục tiêu; rìu/bổng vung vòng cung dọn bầy, chậm hơn kiếm khoảng 10%; kiếm ở giữa. Đo cân bằng trong game bằng `tools/do_can_bang.js` (dùng lại được cho vũ khí khác).
  - **HUY duyệt hết** thiết kế rìu, cốt truyện 50 map, hình ảnh map. Đã vào game: số liệu và vùng trúng 3 nhịp của rìu, Giáo 30% công, thứ tự và tên 10 map đầu. `BangSkill.xlsx` đã bổ sung phần thiên thạch của Gậy thần (trước đó chỉ sửa trong JSON, chạy lại công cụ là mất).
  - **Rìu xéo đã xong trên máy, CHỜ HUY XEM:**
    - Model HUY dựng: `nguon-hinh/vu-khi-nghe/riu.glb` → `src/assets/vu-khi/ds_rx.glb` (1,45 m, 262 KB). Cán gốc dày 12 cm nên tay không ôm được; `can_dai.js` (`slimShaft`) nắn thẳng và thon cán còn khoảng 5 cm, đầu rìu giữ nguyên.
    - Động tác (`can_dai.js`: `AXE`): nhịp 1 xoay người 300°, nhịp 2 xoay ngược, nhịp 3 nhảy 0,75 m rồi đập. Lưỡi rìu luôn hướng theo chiều vung.
    - Trúng đòn (`BasicAttack.js`, `combo.json` `sweep`, `ripple`): quái trúng lần lượt lúc lưỡi rìu quét tới; nhịp 3 lan từ gần ra xa trong 0,12 giây. Hết lóe trắng cả bầy ở nhịp 1, 2.
    - Đo quy tắc vàng, từng khung, nam và nữ: đứng nghỉ, thủ, chạy, đứng đánh: hai tay cách tâm cán tối đa 1,6 cm; vừa chạy vừa đánh tối đa 2,5 cm. Cổ tay: nghỉ và chạy dưới 25°, đứng đánh tối đa 40°, vừa chạy vừa đánh tối đa 51°. Công cụ: `tools/do_tay_can.js` (đo, dùng lại được cho vũ khí cán dài khác), `tools/do_the_riu.js` (dò thế tay).
    - Sát thương mỗi giây với 1/3/5/10 quái: 7,3/21/33/67; dọn 10 hổ 3,8 giây: khớp số đã duyệt.
    - VFX phiên 22 (Gemini, đã dùng 2 trong 3 lượt góp ý): xem `docs/gemini/p22_traloi_2.md`. Hệ Kim, Thủy ở cú đập còn hơi nhạt.
  - **Việc tiếp theo:** (1) HUY xem rìu trong game. (2) HUY duyệt tấm tổng 10 map `docs/hinh-dich/10_map_tam_tong.jpg` rồi mới gửi đơn 2, 3 trong `docs/hinh-dich/DonHang_10Map.md` (Suối Ngọc, Hang Con Moong). Gemini chỉ có 4 Hydrogen và 4 Neon, không có Carbon.
- **2026-12-13 (tối, máy nhà) — Cung đỏ (Xạ tiễn), đo theo quy tắc vàng — đã commit theo lệnh HUY:**
  - Cung đỏ dùng chung bộ 3 nhịp bắn HUY đã duyệt của Cung gỗ (không làm động tác mới). Sửa trong `src/render/weapons/cung_go.js`, áp cho cả hai cây cung.
  - Sửa 1: phát đầu dây kéo trước khi tay phải tới (lệch 7,7 cm trong 3 khung) → đang kéo thì dây gãy đúng ở ngón tay.
  - Sửa 2: giữa hai phát cổ tay trái gập 62° → khuỷu nâng ngang vai khi thu cung, còn tối đa 47°.
  - Đo (đứng, chạy 4 hướng, vừa chạy vừa bắn, 400 khung bắn đứng): tay trái cách tim cán 1,6 cm; tay phải lúc kéo cách dây ~0 cm; cổ tay trái nghỉ/chạy 1°, bắn tối đa 47°; cổ tay phải lúc kéo 5–54°.
  - Ảnh: `3.10_cung_do_dong_tac.jpg`, `3.10_cung_do_can_tay.jpg`, `3.10_cung_do_nhip3_quy.jpg`.
- **2026-12-13 (chiều, máy nhà – Tổng nâng cấp & hoàn thiện toàn bộ 83/83 VFX thật, HUY đã duyệt, đã commit + push):**
  - **Còn treo (HUY nhờ 17:11, Antigravity hết quota, CHƯA làm):** làm nốt VFX còn thiếu rồi tự soát; làm lại hiệu ứng Thiên Kiếp thành 3D (bản hiện tại HUY thấy như 2D).
  - **Sửa nền tảng đồ họa, màu sắc, đồng hồ VFX & bộ nhớ GPU:**
    - Chuẩn hóa `#include <colorspace_fragment>` cho toàn bộ 34 file shader/hiệu ứng cũ (riêng `chem_rong_shader.js` chuyển sRGB trước rồi mới nhân `alpha` ở nhánh Premultiplied Alpha nên không bị viền xám), giúp vệt chém, vòng nổ, sóng chấn, quái chết và tia hạt `toe_hat` đồng nhất đúng bảng màu Ngũ Hành.
    - Nén mềm vùng sáng cao (`> 0.82`) trong `src/render/Bloom.js` để giữ màu hành rực ở quầng sáng, chỉ tâm cực mạnh mới trắng rực, khắc phục hiện tượng cháy trắng lóa.
    - Gắn `Quality` + `Bloom.js` + nền đá phế tích tối + khung canvas 100% vào `src/vfx-lab.js` để xem trên `vfx-lab.html` giống hệt trong game.
    - Tách đồng hồ `VfxManager.update(simDt, realDt)` trong `VfxManager.js`, `Game.js`, `main.js`: khi `hitStop` (70ms), chỉ nhóm phản hồi tức thời (`tia_trung_don`, `quai_chet`, `boss_chet`, rung camera...) vẫn chạy, còn vòng cảnh báo quái (`canh_bao_*`) và đòn đánh dừng khớp 100% với AI quái.
    - Vá toàn bộ **19 file** thiếu `InstancedMesh.dispose()` (gồm cả 2 khối dùng chung `_khoi/vong_no.js` và `_khoi/khi_than.js`); chuyển `_khoi/toe_hat.js` và `tia_trung_don.js` sang **Pool dùng chung** không tạo/xóa VBO liên tục; nâng `tia_trung_don.js` thành 4 biến thể chất liệu đòn (`slash`, `pierce`, `blunt`, `magic`) nổ đúng tầm ngực quái/boss; cất `binh_hp.js` → `_binh_hp.js`.
  - **Nâng chất 6 VFX cũ & thêm nhịp 3 Đấu sĩ:**
    - Giảm chói thân gai đá Thổ (`ps_gt_shaders.js` `SPIKE_FRAG`), giữ khối đá tối và chỉ sáng khe nứt/đỉnh nhọn.
    - Sửa kén linh hồn bo thon tự nhiên + sửa góc sáng vòng đất `Math.atan2(-dir.z, dir.x)` cho `quai_chet.js`; nâng `ho_xam_vo.js` và `dong_nhan_chem.js` từ `vet_chem` cũ lên `chem_rong`.
    - Làm lại Tù và `ds_tv_skill.js` (sóng âm trống đồng co xoáy hút ngược từ 9m vào tâm), thêm gợn sóng đồng lục giác khi đỡ đòn (`retrigger`) cho Khiên đồng `ds_kh_skill.js`, thêm cung bổ dày nặng cho Rìu xéo `ds_rx_attack.js`.
    - Thêm mới 2 VFX nhịp 3 Đấu sĩ: `ds_kd_attack3.js` (Kiếm đồng quét 300° kiếm khí kép + ấn mặt trời) và `ds_rx_attack3.js` (Rìu xéo bổ chấn địa 150°).
  - **Làm mới trọn bộ VFX Xạ tiễn (Phiên 20 – 9 hiệu ứng + `xa_tien_shaders.js`):**
    - `xt_cu_attack.js`, `xt_cu_attack3.js` (Cung đỏ xoáy gió xuyên dương); `xt_no_attack.js`, `xt_no_attack3.js` (Nỏ liên châu 5 mũi cắm đất); `xt_pc_attack.js`, `xt_pc_attack3.js` (Phi châm kim ảnh điểm huyệt); `xt_pt_skill.js` (Phi tiễn cắm khóa + 6 dây sáng kéo quái); `xt_lc_skill.js` (Lôi châu nảy 2 lần tóe lửa rồi nổ vòm cầu sét 3m); `xt_at_skill.js` (Áo tơi lá lốc lá rừng ẩn thân, bung lá khi đánh đòn đầu). Sửa luôn lỗi đạn phụ của Nỏ/Phi châm thiếu `loop: true` trong `BasicAttack.js`.
  - **Làm mới trọn bộ VFX Pháp sư còn lại (Phiên 21b – 6 hiệu ứng + `phap_su_shaders.js`):**
    - `ps_cc_attack.js`, `ps_cc_attack3.js` (Chuỗi cườm 9–12 hạt xoay sáng lần lượt → luồng linh quang xuyên 10m → co thành sợi chỉ sáng); `ps_ql_attack.js` (Quạt lông chim Lạc xoay boomerang rải lông vũ); `ps_qb_skill.js` (Quả bầu hồ lô 3D nghiêng miệng hút xoáy 7m + nổ choáng); `ps_bu_skill.js` (Bùa giấy dó chữ phù văn bốc cháy dịch chuyển); `ps_mt_skill.js` (Hình nhân thế mạng rơm 3D buộc dây đỏ dán bùa ẩn hiện 15s + bốc hỏa nổ 3m khi quái dẫm).
  - **Làm cảnh Thiên Kiếp & 4 Bẫy cột Ngũ Hành + 6 VFX Gia vị ARPG:**
    - Nâng cấp `src/core/Tribulation.js` (biển mây giông cuộn chớp sáng, mặt Trống Đồng Đông Sơn khổng lồ xoay trên mây, bóng Lôi Công ẩn hiện) + `loi_kiep_giang.js` (dải thiên lôi đa nhánh cao 15m giật 45Hz + hố rạn cổ ngữ).
    - Khối `_khoi/cot_bay_ngu_hanh.js` + `bay_cot_moc.js`, `bay_cot_thuy.js`, `bay_cot_hoa.js`, `bay_cot_tho.js` (đế trống đồng rõ nét 1.0s, thân cột bán trong suốt chống overdraw).
    - 6 VFX phản hồi ARPG: `len_tang.js` (lên tầng/đột phá), `uong_mat_ong.js` (dải gió mật ong tốc đánh 15s), `hoi_linh_luc.js` (suối linh tuyền hồi MP), `cot_sang_do_quy.js` (cột sáng đồ rơi phẩm Huyền trở lên qua `NearVfx`), `nhat_tien.js` (kim quang nhặt tiền/đồ), `tho_ren_dap_de.js` (tia lửa đập đe / khói xám khi tôi hỏng ở làng).
  - **Kiểm thử:** `vite build` sạch (`273 modules`, `478ms`), kiểm thử tự động trên `vfx-lab.html` đủ **83 / 83 hiệu ứng `THẬT` (0 `tạm`)**, **0 lỗi console / WebGL**, đạt **57–60 FPS** trên máy tính; ảnh chụp: `docs/anh-chup/vfx_83_chuoi_cuom_moc.png`, `docs/anh-chup/vfx_83_loi_kiep_giang.png`.
- **2026-12-13 (máy nhà):**
  - Đã commit + push:
    - sửa lỗi 8 và lỗi 10; lỗi 7 là tính năng;
    - gắn giáo, gậy thần và cung đỏ (GLB) vào tay;
    - động tác giáo (đâm trên, dưới, giữa) và gậy;
    - sửa tay méo khi cầm ngọc.
  - **Phiên 19b VFX giáo** (đơn `docs/gemini/Phien19b_VFX.md`, cuộc trò chuyện https://gemini.google.com/app/82c2f7defb7d74b8):
    - Gemini đã làm lại `ds_gi_attack.js` và làm mới `ds_gi_attack3.js`. Có 1 lượt góp ý (thiếu dispose InstancedMesh), đã sửa.
    - HUY duyệt và đã gắn vào game: `combo.json` có chuỗi `ds_gi` riêng (tầm 4 m, nhịp 3 tầm 5 m, phát `ds_gi_attack3`). `BasicAttack.js` cho VFX mọc từ mũi giáo thật (`model.muzzle`, bám theo tới khi hiệu ứng tắt) và chếch theo góc đâm (`model.thrust`, lấy từ dáng push trong `can_dai.js`). Đã bỏ VFX tạm trong `can_dai.js`.
    - Ảnh: `docs/anh-chup/1.7_p19b_*.png` (vfx-lab) và `1.7_p19b_trong_game*.jpg`. Đã commit + push.
  - **QUY TẮC VÀNG (HUY chốt, ghi ở CLAUDE.md và GDD 14):** tay nhân vật luôn nắm vào vũ khí trong mọi khung hình. Phải đo tay–cán trước khi báo xong.
  - **Giáo làm lại (CHƯA commit, chờ HUY xem):**
    - Số liệu, phương án A:
      - tầm 2,5 m, nhịp 3 là 3,1 m;
      - 2,4 đòn/giây, mỗi đòn 25% công, xuyên 3 quái;
      - sửa thẳng XML dòng 10 trong Excel (openpyxl làm mất số cache), chạy lại `tools/excel_sang_json.py`.
    - **Sửa tay trái không nắm cán** (`can_dai.js`):
      - Nguyên nhân: lúc đâm hết tầm, tay phải vươn không tới nên cán thật lệch khỏi đích; tay trái lại nắm theo đích nên lệch 20–26 cm.
      - Cách sửa: `placeRod()` đặt cán ngay sau tay phải, tay trái nắm theo cán thật; tay trái lấy hướng bàn tay cố định từ vai (`steady`).
      - Đo trong game 300 khung (11 đòn): tay trái lệch trung bình 1,6 cm, lớn nhất 3 cm; tay phải 1,6 cm. Gậy thần nhịp 3: 1–3 cm.
      - Ảnh cận tay ở cả 3 đòn: `docs/anh-chup/1.7_p19c_giao_vfx_va_tay.jpg`.
    - **VFX phiên 19c** (cùng cuộc trò chuyện 82c2f7defb7d74b8, 3 lượt):
      - Lượt 1 (ngắn gọn, glow đậm): HUY chê quá bé, đã bỏ.
      - Lượt 2 (`p19c_gopy_1.md`): quay về bản 19b, mọi kích thước nhân 0,8, vệt dài tới điểm cuối đường đâm, timing 45/100/155 và 60/160/200.
      - Lượt 3 (`p19c_gopy_2.md`): đọc `ctx.targetPoint` lúc vào burst. Game truyền targetPoint dạng live (`BasicAttack.tipEnd` cập nhật mỗi khung theo mũi giáo thật).
      - Checksum cuối: `ds_gi_attack` 2d82e75b:14291, `ds_gi_attack3` 498a3a84:19386.
      - Đo trong game: vệt 0,6 m (đòn 1, 2) và 0,92 m (đòn 3); chớp cuối lệch đường đâm 0 cm; điểm cuối cách chân 2,65–2,72 m (đòn 3: 3,1 m).
      - Ảnh: `docs/anh-chup/1.7_p19c_giao_vfx_va_tay.jpg`, `1.7_p19c_giao_9_khung.jpg`.
      - CHỜ HUY xem. Đạt thì commit + push.
    - **Dáng giáo làm lại** (HUY chê dáng cũ: hai tay giơ quá đầu, quái):
      - Bảng `SPEAR` trong `can_dai.js`: thế đứng nghiêng (yaw âm, vai trái trước), cán ngang hông, giật về rồi đâm thẳng, hông lao tới.
      - Hai tay đều dùng cách nắm "steady" (hướng bàn tay tính từ vai).
      - Bài học: vặn vai phải lên trước kiểu đấm thì vai trái lùi xa cán 0,8 m, tay trái không nắm được.
      - Đo 200 khung: tay trái cách cán 1,4 cm; tay phải tới đúng đích; cán cách xương sống ít nhất 14 cm; tay thấp hơn vai ít nhất 9,6 cm.
      - Ảnh: `docs/anh-chup/3.10_giao_dang_moi_nhin_ngang.jpg`, `3.10_giao_dang_moi_camera_game.jpg`.
    - **Tay trái lúc nghỉ, chạy** (HUY chê: trượt lên xuống khi đứng, khuất hoặc lòi sau lưng khi chạy):
      - Nghỉ và chạy giờ cầm giáo chéo trước người: tay phải ở hông phải, tay trái nắm cán trước ngực.
      - Chỗ nắm của tay trái trượt êm (biến `slide`), không còn nhảy theo từng khung; hụt tầm với thì theo ngay.
      - Menu tạm dừng có thêm nút "Đổi nghề để thử" (main.js), để chưa có nghề vẫn xem được giáo.
      - Đo: tay trái cách tâm cán 1,4 cm ở mọi khung (nghỉ, chạy 4 hướng, đánh 240 khung); nắm tay ở trước ngực 33–35 cm.
      - Ảnh: `docs/anh-chup/3.10_giao_nghi_va_chay.jpg`.
    - **Cổ tay lỏng lẻo** (HUY: cổ tay trái loẻo khoẻo, ngón phải hướng lên):
      - `grip` steady: sau lượt đặt đầu, 2 lượt nữa lấy hướng bàn tay theo cẳng tay vừa đặt, nghiêng nửa đường theo cẳng tay (cán đi chéo qua lòng bàn tay như tay thật).
      - `placeRod`: cán đi qua tâm nắm tay phải theo hướng dáng muốn (`rodDir`), không theo trục bàn tay nữa.
      - Dáng đâm: giật về ở hông (y 0,87–0,9), đâm hết tay phải z 0,62–0,8, vặn lưng -0,8 (âm = vai trái lên trước, đã đo). Vặn lưng dùng `twistW` riêng, lên nhanh, đủ cả khi vừa chạy vừa đánh.
      - Đo: cổ tay trái gập 5–32° (trước 55–71°), tay phải 3–49° (trước tới 157°); tay trái trên cán qua 1.200 khung đánh (lệch tối đa 1,4 cm, một lượt đo khác có 1 khung 3,6 cm).
      - Ảnh: `3.10_giao_tay_ca_dong_tac.jpg`, `3.10_giao_can_tay_nghi_chay.jpg`. CHỜ HUY xem.
    - **Gậy thần làm lại lần 2** (HUY chê lần 1: không bắn đạn từ gậy; chạy mà gậy đứng cứng):
      - Đòn đánh thành THIÊN THẠCH (`main_weapons.json` ps_gt shape `meteor`, `combo.json` meteor {fall 0,3 s, height 5 m, noTarget 5 m} SỐ TẠM): rơi chéo 45° từ trời xuống, bám mục tiêu, quái đang vồ (state `lunge`) thì thôi bám nên né được (HUY chọn). `BasicAttack.aimMeteor/updateFalls`. Đã thử: trúng đúng chân quái (lệch 0–2 cm); ép quái vồ giữa lúc rơi thì trượt. Hành Thổ (ps_gt_t, ground_instant) giữ gai đất, giờ truyền targetPoint chân quái + tip đầu gậy.
      - `combo.json` thêm chuỗi nhịp riêng ps_gt, ps_gt_t (cùng số tt_nt) để nhịp 3 dùng VFX riêng; borrow vẫn giữ (để mượn hoạt ảnh). VfxManager ctx thêm `tip` (đầu vũ khí, sống) và `size`. `vfx_timing.json` thêm 4 id ps_gt_*. vfx-lab thêm preset (meteor tự dời origin như game).
      - Dáng (`can_dai.js` STAFF): nhịp 1, 2 giơ gậy chéo 45° lên trời về phía địch; nhịp 3 hai tay nắm ngang gậy rồi giơ ngang lên trời. Tay trái nhịp 1, 2 tụ khí trước ngực.
      - Vũ khí đi theo tay (quy tắc vàng bổ sung, đã ghi CLAUDE.md): lúc nghỉ/chạy nắm tay đưa theo dao động cổ tay hoạt ảnh (SWAY), cầm một tay thì cán theo hướng nắm tay thẳng cổ tay (NAT), cầm hai tay thì cán quay theo cẳng tay (TILT). `grip` sửa lỗi dùng vector cũ khi cẳng tay gần song song cán.
      - Đo (1.200 khung đánh + nghỉ + chạy 4 hướng): tay phải cách tâm gậy 1,0–1,4 cm; nhịp 3 tay trái 1,3–2 cm; cổ tay phải nghỉ 4–6°, chạy 6–26°, đánh phần lớn dưới 30° (vài khung chuyển đòn 56–67°); cổ tay trái 0–34°. Gậy lắc khi chạy 18–40° theo nhịp tay.
      - Ảnh: `3.10_gay_than_nghi_chay_lac_theo_tay.jpg`, `3.10_gay_than_cast_3_nhip.jpg` (mảng xanh trong ảnh là hiệu ứng tạm bị phóng to theo tầm 11 m, ĐÃ sửa sau khi chụp).
      - **Động tác cast làm lại lần 3 (2026-12-13, HUY chê lần 2 "sai hoàn toàn": phải thần bí, tà dị, toàn thân động; nhịp 3 tay thẳng, lưng ưỡn, khí thế chỉ huy ngũ hành) — HUY DUYỆT 2026-12-13:**
        - Bộ dáng `P()` trong `can_dai.js` thêm thông số toàn thân (tùy chọn, vũ khí khác không đổi): nghiêng sườn (roll), cúi/ngửa đầu (head, xương Neck+Head), nhún vai (shrug, xương xương đòn), chỗ tay trái và độ co ngón tay trái theo từng nhịp.
        - Mỗi nhịp 1, 2: thu người (hạ trụ 11–14 cm, khom lưng, cúi đầu, vặn lưng, tay trái quắp như hút khí) rồi bung ra (đứng dậy, ưỡn ngực, ngửa đầu nhìn trời, gậy chéo 45° về phía địch, tay trái hất ra sau/xòe ngón). Nhịp 2 ngược chiều vặn với nhịp 1.
        - Nhịp 3: khom sâu (hạ trụ 22 cm, cúi đầu) ôm gậy ngang trước bụng, rồi hai tay giơ thẳng gậy ngang lên trời (khuỷu 169°), lưng ưỡn, hông đẩy tới, đầu ngửa, vai nhún.
        - Đổi thế từ quá đầu xuống thấp (và ngược lại): nắm tay đi vòng cung ra trước người (`STAFF.arc`), không kéo thẳng sát vai (trước đó cổ tay bẻ tới 157° ở khung chuyển).
        - Đo (500 khung đánh liên tục, từng khung): tay phải cách tâm gậy 1,2–1,4 cm; nhịp 3 tay trái 1,2–1,4 cm (2–3 khung đầu nhịp 3 tay trái đang vươn tới nắm); cổ tay phải 1–39°, cổ tay trái 0–28°. Nghỉ: cổ tay phải 5–8°; chạy: 6–24°, gậy lắc 19–40° theo tay.
        - Ảnh: `3.10_gay_than_cast_toan_than.jpg` (6 thế × 2 góc), `3.10_gay_than_cast_can_tay.jpg` (cận tay), `3.10_gay_than_cast_camera_game.jpg`.
      - VFX phiên 21a (Gemini, https://gemini.google.com/app/7f3af49468e9be12): XONG, CHỜ HUY DUYỆT. 5 file (`shaders/ps_gt_shaders.js` + ps_gt_attack, ps_gt_attack3, ps_gt_t_attack, ps_gt_t_attack3), khớp checksum, build được, nhãn THẬT trên vfx-lab, chạy trong game (hỏa: thiên thạch rơi trúng quái, nổ có vòng sáng; nhịp 3 hiện vòng trống đồng trên trời; thổ: gai đất trồi sáng rõ giữa đàn quái). 1 lượt góp ý (`p21a_gopy_1.md`: chỗ nổ bị quái che, gai đất bị chôn, mức Thấp vượt budget), Gemini sửa đạt. Ảnh `docs/anh-chup/1.7_p21a_*_l1.jpg` (trước sửa), `*_l2.jpg` (sau sửa). Hiệu ứng mượn tạm tt_nt_attack cho Gậy thần không còn dùng (đã có VFX thật).
- **CHỐT CA 2026-12-12 (máy công ty → máy nhà). ĐỌC MỤC NÀY TRƯỚC.** Đã commit + push toàn bộ việc 3.1–3.11 (trừ 3.4, 3.5) cùng các mục dưới.
  - **Vũ khí nghề, file gốc HUY làm:** `nguon-hinh/vu-khi-nghe/` (18 ảnh Gemini + 7 GLB Tencent, bảng đối chiếu tên file ↔ id trong `README.md` của thư mục). HUY về nhà làm tiếp 11 GLB còn thiếu (kiếm đồng, rìu, khiên, tù và, nỏ, phi châm, phi tiễn, lôi châu, quạt, quả bầu, hình nhân). Làm xong bỏ vào cùng thư mục. Hỏi HUY: `truong.glb` có phải Gậy thần (ảnh `gay phep.png`) không.
  - **Việc tiếp của AI với GLB:** nén từng món bằng `tools/nen_do_vat.mjs` (thêm vào bảng MON, `muc: 'vu-khi'`, cao theo món), ra `src/assets/vu-khi/`, gắn vào tay nhân vật thay vũ khí mượn (`combo.json` borrow / `BORROW` trong `Game.js`), ghi `public/assets/CREDITS.md`, chụp ảnh. Chưa làm món nào.
  - **Biểu tượng 12 nút:** HUY duyệt tấm 12 nút + nút Dao găm vẽ lại (cuộc trò chuyện Gemini https://gemini.google.com/app/b4f075aa8d59e232, 2 ảnh cuối). Ảnh gốc CHƯA tải: HUY tải về, AI cắt nền xanh (kiểu `tools/cat_giao_dien.py`) ra `src/assets/giao-dien/`, gắn vào `#btn-skill`, `#btn-mpot`, `#btn-pill` (đang là vòng tròn CSS). Ô đầu tấm 12 nút thay bằng nút Dao găm riêng. Bản xem: `docs/hinh-dich/nut_skill_12_bieu_tuong.jpg`, `nut_dao_gam.jpg`.
  - **VFX vũ khí nghề:** phiên 19 Đấu sĩ XONG (6 hiệu ứng ds_kd/rx/gi_attack, ds_dg/kh/tv_skill, cuộc trò chuyện https://gemini.google.com/app/f3dcf7a40e882ba3, nhật ký cuối `docs/gemini/Phien19_VFX.md`, ảnh `docs/anh-chup/vfx19/`), CHỜ HUY XEM. Tiếp: phiên 20 Xạ tiễn (xt_cu/no/pc_attack, xt_pt/lc/at_skill), phiên 21 Pháp sư (ps_cc/ql/gt_attack, ps_gt_t_attack, ps_qb/bu/mt_skill), soạn theo mẫu Phien19 (chép hợp đồng giao diện, bảng màu, khối dùng chung; đánh cận chiến thì dùng khối `chem_rong` như `tt_dk_attack.js`, KHÔNG dùng `vet_chem`; nhắc `toe_hat` nhận góc bằng ĐỘ). Thêm timing vào `src/data/vfx_timing.json` và preset vào `src/vfx-lab.js`. Game tự dùng hiệu ứng thật khi có file (`BasicAttack.baseVfx`).
  - **Cách lấy code Gemini về máy (mới):** trong tab Gemini chạy JS trả về `JSON.stringify(các khối code)`; kết quả quá dài nên công cụ tự lưu ra file trong tool-results, dùng Python đọc file đó và tách theo dòng đầu `// src/...`. Gửi localhost và clipboard đều bị Gemini chặn.
  - **Đang chờ HUY:** xem VFX Đấu sĩ; 3.4 (G8 duyệt quái); 3.5 boss ⚠ chưa duyệt; câu G1–G14 `docs/CauHoiCanQuyet.md` Phần 4 (G14 giá bình MP tạm 40). Còn tạm: Quạt lông chưa bay đi về, Lôi châu chưa nảy 2 lần.

- 2026-12-12 (khuya): xong thêm trên máy (chưa commit): 3.8 thiên kiếp tạm, 3.9 chọn nghề + thanh MP, 3.10 đánh thường 9 vũ khí nghề (VFX mượn của vũ khí Tán tu, `combo.json` borrow), 3.11 skill vũ khí phụ (`src/skills/SubSkill.js`, nút F) + Bình MP (nút R, mua ở Ông lang) + 3 đặc tính nghề. 3.5 boss chưa làm (boss chưa duyệt, chờ HUY). Câu hỏi G1–G14 ở `docs/CauHoiCanQuyet.md` Phần 4.

- 2026-12-12 (tối): HUY bảo làm liên tục 3.2 trở đi, để 3.5 cuối, đẩy sau. Xong trên máy (chưa commit): 3.2 cảnh giới/EXP, 3.3 phần tạm (màu theo hành, cột bẫy tạm, đơn Gemini), 3.6 map 2–10, 3.7 Ông lang + đan dược. 3.4 chờ HUY duyệt quái. Câu hỏi gom ở `docs/CauHoiCanQuyet.md` Phần 4 (G1–G8).

- 2026-12-12 (chiều): ghép NPC Thầy địa lý (model Tencent HUY tạo, gắn xương bằng `tools/gan_thay_dia_ly.py`, `src/render/geomancer.js`). Ông đứng cạnh cổng làng, nói chuyện mở bảng chọn tầng; cổng làng vào thẳng tầng đang đi. Chưa commit, chờ HUY thử.
- **Giai đoạn 3 bắt đầu (HUY duyệt bảng chia việc 2026-12-12, xem PLAN.md).** Rà soát toàn bộ logic và giao diện 2026-12-12: 22 lỗi và 8 đề xuất ghi ở PLAN.md mục "Lỗi đang mở" (HUY sẽ sửa sau, trừ lỗi 6 và 12 đã sửa trong 3.1).
- **Việc 3.1 (nền nhiều map): làm xong trên máy công ty 2026-12-12, CHƯA commit, chờ HUY thử.**
  - `Game.loadMap(id, tiến độ)` / `unloadMap()` (`src/core/Game.js`): mọi thứ của một map nằm trong nhóm `game.world`; đổi map thì bỏ cả nhóm và trả lại GPU (`src/render/disposeTree.js`). Nhân vật, VFX, vòng nhắm vẫn ở cảnh chính (`game.root`).
  - Lỗi 6: quái trả lại bộ xương khi bị bỏ (`Monster.dispose`). Đo: trước đây mỗi lần chơi lại thêm 100 ảnh GPU, nay đứng yên. `MapView.dispose` trả cả ảnh và bộ xương rễ đa.
  - Bản lưu (`src/save/Save.js`): thêm `maps` (tiến độ từng map) và `cleared` (map đã qua); vẫn giữ `mapId` + `map` như cũ nên bản game cũ trên máy kia đọc được, không cần đổi `saveVersion`.
  - `src/main.js`: map mở khi map ngay trước đã qua; qua map thì mở map sau; cổng làng có từ 2 map trở lên thì hiện bảng chọn (`#maps`, dùng lại `Menu`); đổi theme thì nạp ảnh tường mới (`loadBricks`). `Minimap.setMap` để bản đồ nhỏ theo map mới.
  - `src/data/maps.json`: `map_02` là map TẠM (chép map 1, seed 10002) chỉ để thử chuyển map; nội dung thật làm ở 3.6.
  - Chờ HUY: chọn cách làm Trận pháp sư (hiện bảng chọn map nằm ở cổng làng), có giữ map 2 tạm khi đưa lên mạng không.
- **Mới sửa xong trên máy (2026-12-10, Antigravity, nhánh `main`, chờ chốt ca hoặc HUY duyệt push):** Đã sửa 7 lỗi kỹ thuật và đã kiểm tra `npx vite build` thành công, không lỗi console:
  1. Đòn đánh chính và mũi tên người chơi không còn bị tàng hình khi chạm trần hạt hiệu ứng (`src/vfx/VfxManager.js`, `src/skills/BasicAttack.js`).
  2. Tách bầy quái `separateMonsters()` không còn đẩy quái xuyên vào trong tường và bỏ qua quái đang ngủ ngoài màn hình (`src/core/Game.js`).
  3. Mức đồ họa Thấp (`Low`) vẽ thẳng ra màn hình không qua bộ đệm 4x MSAA thừa và bỏ lệnh `invalidateFramebuffer` sai thứ tự trên iOS WebGL2 (`src/render/Bloom.js`).
  4. Chặn nguy cơ văng game khi bầy quái có thủ lĩnh nhưng không có quái đánh xa trong `planSpawns()` (`src/core/Game.js`).
  5. Sửa lỗi #5 trong `PLAN.md`: khi nhân vật cầm cung gỗ bị gục nằm xuống, tay trái và thân cung nằm phẳng trên mặt đất, không còn lún xuyên sàn (`src/render/weapons/cung_go.js`).
  6. Động tác hổ xám vồ (`vo`) khớp trọn 0,15 giây lao tới trước khi chuyển sang đòn cào (`src/ai/Monster.js`, `src/render/tiger.js`).
  7. Cấu hình `shadow: 0` tắt hẳn bóng đổ an toàn thay vì tạo shadow map kích thước 0 gây lỗi WebGL (`src/render/Quality.js`).
- **ĐÃ LÀM XONG TRÊN MÁY ĐỢT 1 VIỆC 2.9 (2026-12-10, Antigravity, nhánh `main`, chờ HUY duyệt commit/push và chơi thử trên iPhone):**
  - Đã thêm cơ chế chia góc cho hổ xám và thủ lĩnh cận chiến tỏa ra vây tròn quanh người chơi thay vì xếp hàng dồn một phía (`assignSurround` trong `src/core/Game.js` và di chuyển tách cánh trong `src/ai/Monster.js`, tự chừa phía bị tường chắn sát lưng).
  - Đã kiểm thử thực tế trên trình duyệt (0 lỗi console, `npx vite build` sạch) và chụp đủ 6 ảnh vào `docs/anh-chup/2.9_*.jpg`:
    - Map 1 (seed 10001): 110x110 m, lối đi 10 m, 96 quái thường chia 9 bầy (8–12 con/bầy), 2 thủ lĩnh (`Thủ lĩnh Tinh linh cây` 60 máu, `Thủ lĩnh Hổ xám` 72 máu), 3 tinh anh (100 máu), boss Đồng Nhân (600 máu), 4 cụm bẫy x 5 cột lôi điện (dính 1 cột mất đúng 12 máu).
    - Vây quanh: bầy 7 hổ (có Thủ lĩnh Hổ xám) tự tách hai cánh bao phủ các góc quanh người chơi (`-89°` đến `+162°`, phủ 3–4 góc phần tư tùy độ thoáng).
    - Lùa vòng góc tường & bỏ về: bầy 10 con đi vòng qua tường khuất tầm nhìn theo `Nav.js` (0 con kẹt tường), kéo xa quá 40 m thì quay về chỗ cũ và hồi máu.
    - Thời gian hạ Tinh anh 100 máu (nhân vật gốc 20 công hệ Kim, chưa mặc đồ, bỏ affix khiên/tách đôi): Đoản kiếm **7,6 giây**, Cung gỗ **20,2 giây**, Mảnh ngọc **18,3 giây**.
    - Cổng kết giới & Phòng Boss Đồng Nhân 600 máu: đủ 3 ấn triện mở kết giới bình thường; rời phòng quá 3 giây boss về tượng hồi đầy 600 máu; hạ 50% máu chuyển giai đoạn 2 hành Hỏa + gọi 2 Hổ xám; hạ xong sau 2,6 giây mở cổng qua map. Thời gian hạ Boss 600 máu (nhân vật gốc 20 công hệ Kim chưa mặc đồ, giai đoạn 2 Hỏa khắc Kim giảm 30% sát thương): Đoản kiếm **58,4 giây**, Cung gỗ **145,6 giây**, Mảnh ngọc **134,4 giây**.
    - Đứng yên một chỗ đánh bầy 12 con (9 hổ + 3 cây) sau khi hổ vây quanh: Đoản kiếm chém sạch 9 hổ áp sát (còn 3 cây đứng xa 5,5 m ngoài tầm kiếm, đứng yên 18,1 giây mất 126 máu), Cung gỗ 18,1 giây còn 1 con (mất 278 máu), Mảnh ngọc 20 giây còn 4 con (mất 311 máu).
    - Ảnh chụp: `2.9_vay_quanh_thu_linh.jpg`, `2.9_vong_goc_tuong.jpg`, `2.9_bay_5_cot.jpg`, `2.9_tinh_anh_100_mau.jpg`, `2.9_boss_600_mau_hoa.jpg`, `2.9_cung_guc_phang.jpg`.
  - Đã cập nhật GDD mục 2.1, 2.2, 7.3 (giữ ký hiệu ⚠ cho các số tạm Claude chọn chờ HUY duyệt: 25% quái đánh xa mỗi bầy, 2 bầy cách nhau 15 m, thủ lĩnh to 1,35 lần, quái vây sát 1,9 m, đuổi xa 40 m, tầm nhìn mở mây 12 m, tiền quái thường 25% rơi 2–5 đồng và thủ lĩnh 6–12 đồng, bẫy 5 cột, tối đa 3 quái cận chiến thường và 2 quái xa thường ra đòn cùng lúc).
  - Việc chờ HUY: duyệt commit/push lên GitHub Pages, chơi thử đợt 1 và đo FPS trên iPhone 13 Pro Max (nếu giật thì giảm số con mỗi bầy).
  - Đợt 2, CHỈ làm sau khi HUY chơi đợt đầu (mới là đề xuất): hổ bị bắn từ xa thì chạy nhanh hơn người 2 giây; tinh anh vồ 1–3 lần khó đoán, nhảy tới người đứng xa quá 2 giây; boss có cú lao, móc xích kéo người ở xa, đòn nổ vòng ngoài (đứng sát boss thì an toàn); cung và ngọc vừa chạy vừa bắn chậm hơn 30%. Cảnh báo vẫn tối thiểu 0,8 giây, VFX chiêu mới giao Gemini.
- **ĐÃ COMMIT & PUSH LÊN `main` (chiều 2026-12-11, HUY đã duyệt nhân vật Nữ):**
  0. **Tinh chỉnh vóc dáng gọn săn chắc & Hoạt cảnh chiến đấu tự nhiên cho nhân vật Nữ (chiều 2026-12-11):**
     - Giữ nguyên model GLB gốc `nu_1_ao_canh_cham.jpg` của HUY, dùng `tools/gan_nhan_vat_nu.py` thu xuôi nhẹ bờ vai, chiết gọn vòng eo vừa vặn và giữ khuôn ngực **nhỏ gọn, săn chắc** đúng dáng nữ võ sĩ trẻ đánh võ (bỏ phần nâng ngực to trước đó), đồng thời sửa dải khóa tóc mai `h_locks` lên trên `y > 1.522` để không giật cổ áo.
     - Chỉnh dáng Nữ kiểu **cộng thêm (additive) trên nền mocap sống động** trong `src/render/hero.js`, `src/render/weapons/ngoc_tho.js` và `cung_go.js` (không dùng `ik.upright` hay khóa IK tay làm đơ thân trên):
       - **Đứng Idle & Đứng thủ:** Giữ 72% nền thế thủ sống động có nhịp thở của `Alert` ngay cả khi đứng Idle để luôn có tư thái sẵn sàng chiến đấu; cộng thêm góc mở vai - thẳng ngực vừa phải, thế chân tấn thu gọn thanh mảnh có đàn hồi, vũ khí (Kiếm, Ngọc, Cung) và tay phụ đều ở thế hộ thủ linh hoạt.
       - **Chạy tự nhiên khỏe khoắn:** Trả lại 100% cử động xoay vai - ngực, đánh tay và nhịp nhún bước tự nhiên của clip `Running` (không đơ thân trên kiểu robot, không bắt chéo chân đi catwalk), chỉ mở nhẹ ngực/vai và thu gọn khuỷu tay ~12% cho thanh thoát.
       - **Chém kiếm 3 nhịp, Bắn cung gỗ, Tung chưởng ngọc:** Giữ nguyên 100% động tác chiến đấu đã được HUY duyệt.
     - Kiểm định va chạm kiếm bằng `tools/do_kiem.js`: **`0 / 3.832` khung chạm thân** qua toàn bộ 43 pha; `npx vite build` sạch, 0 lỗi console. Ảnh: `docs/anh-chup/2.5d_nu_dung_chay_yeu_dieu.jpg`, `docs/anh-chup/2.5d_nu_goc_game_3_vu_khi.jpg`, `docs/anh-chup/2.5d_nu_kiem_vu_6_khung.jpg`.
- **CÙNG ĐỢT COMMIT & PUSH LÊN `main` (2026-12-10 → 2026-12-11):**
  1. **Nhân vật Nữ + Chọn Nam/Nữ ngay từ màn khởi tạo + Hạ sống mũi 3D cho cả Nam lẫn Nữ:**
     - HUY tạo model 3D Nữ trên **Tencent HY 3D** từ mẫu `docs/nhan-vat/nu_1_ao_canh_cham.jpg` (0 tốn thêm credit Meshy).
     - Công cụ `tools/gan_nhan_vat_nu.py` đã nắn hạ độ nhô sống mũi và chóp mũi trên lưới 3D của **cả nhân vật Nam hiện tại** (`src/assets/do-mac/nhan_vat_do_mac.glb`, đỉnh mũi `0.1619 → 0.1505`) lẫn **nhân vật Nữ mới** (`0.1650 → 0.1452`) cho mềm mại đúng dáng mũi người Việt, giữ nguyên 100% UV màu da, mắt, môi; ảnh so sánh 3 góc trước/sau: `docs/anh-chup/2.5d_nu_so_sanh_ha_mui.jpg`, `2.5d_nam_so_sanh_ha_mui.jpg`.
     - Đã gắn bộ xương + toàn bộ 9 động tác + chống phồng nách áo + khóa cứng đầu/tóc mai + mũ và giáp tay kiểu MU (đội mũ tự ẩn gọn búi tóc) cho Nữ → `src/assets/do-mac/nhan_vat_nu_do_mac.glb` (14.000 mặt, ~1,75 MB).
     - Đã ghép chọn **Nam / Nữ** ngay trên màn Khởi tạo nhân vật (`src/ui/ElementPicker.js`, `src/giao-dien.css`), thêm nút đổi `Giới tính: Nam / Nữ` ngoài giao tranh trong menu Tạm dừng (`src/main.js`) để tiện thử, lưu `gender` vào bản lưu nhân vật (`src/core/Game.js`, `src/core/Player.js`, `src/render/hero.js`) và thêm nút `Đổi Nam/Nữ`, `Mặc mũ/giáp` ở `xem-nhan-vat.html`.
     - Ảnh kiểm thử trong game & trang xem: `2.2_khoi_tao_nam_nu.jpg`, `2.5d_nu_chem_kiem.jpg`, `2.5d_nu_mac_mu_giap.jpg`, `2.5d_nam_nghieng_ha_mui.jpg`, `2.5d_nu_trong_lang.jpg`.
  2. **Trụ chân đứng yên khi ra đòn (Phương án A – kiểu Liên Minh Huyền Thoại, HUY chốt 2026-12-10):**
     - Khi chém, giương cung bắn tên, tung chưởng ngọc hay dùng skill có thời gian ra đòn, nhân vật khóa di chuyển đứng trụ chân tại chỗ (`castLockT` trong `src/core/Player.js`, `src/skills/BasicAttack.js`) tới lúc đòn phát ra xong nhịp đánh rồi mới bước tiếp được (trừ vũ khí có `moveWhileCast` như Chuỗi cườm). Nhờ vậy dáng đứng tấn bắn cung, hạ gối bắn nhịp 3 và xuống tấn đẩy chưởng ngọc đều hiển thị trọn vẹn, đồng thời bỏ hẳn tình trạng vừa chạy lùi 100% tốc độ vừa xả đạn.
  3. **Chặng 1 – Hệ thống cảnh báo chiêu thức quái & boss 3 tầng (xong mã & kiểm thử 2026-12-11, chờ HUY xem duyệt):**
     - Bỏ hoàn toàn màu tím neon `#b04cff` và mảng tô đặc che vân gạch cổ.
     - Tầng 1 (`src/vfx/effects/canh_bao_than.js`, `src/render/tiger.js`): Hổ xám vồ/cào không còn vẽ ô/nón dưới sàn và bỏ đốm flare lơ lửng; hổ nén thấp người rung gân cơ, hai nhãn cầu 3D gắn trực tiếp vào đúng hốc mắt trên xương `Head` của `ho_xam.glb` (`depthTest: true` nên quay lưng tự khuất sau đầu), 4 xương bàn chân bới sỏi đất 3D + bụi ngược về sau.
     - Tầng 2 (`src/vfx/effects/canh_bao_dat_troi.js`): Tinh linh cây gọi rễ (`moc`) và Đồng Nhân mưa đồng (`hoa`) bỏ sạch mọi vòng tròn/viền đứt nét; thay bằng cụm mảng đất đá 3D phồng rộp lên tại chỗ, rung bần bật 38–52 Hz, sỏi đá 3D nảy lăn tăn, khe nứt tối toác dần bất đối xứng và bụi đất rung ra (kèm giọt đồng nóng rơi xuống với hệ Hỏa).
     - Tầng 3 (`src/vfx/shaders/canh_bao.js`, `src/vfx/effects/_khoi/vong_canh_bao.js`): Đòn diện rộng Tinh anh & Boss (`canh_bao_tron`, `canh_bao_duong`, `canh_bao_non`) đổi sang viền rạn chu sa `#d9381e` mảnh 4–6 cm (chuẩn sRGB + lót bóng sơn đen), lòng trong suốt 95% và sóng nhiệt mảnh quét từ gốc tới mép.
     - Toàn bộ 45/45 hiệu ứng trong `vfx-lab.html` hiện nhãn `THẬT` (`vfx-lab.js` đã đổi sang dùng model hổ xám thật `ho_xam.glb`), 0 lỗi console, `npx vite build` sạch. Ảnh chụp nghiệm thu bản sửa lần 2: `docs/anh-chup/canh_bao_tang1_than_ho.jpg`, `canh_bao_tang1_vfx_lab.jpg`, `canh_bao_tang2_re_dat_troi.jpg`, `canh_bao_tang2_vfx_lab.jpg`, `canh_bao_tang3_non_chu_sa.jpg`, `canh_bao_tang3_duong_chu_sa.jpg`.
     - Lộ trình tiếp theo sau Chặng 1: **Chặng 2** (vẽ hình mẫu 2D chữ A & dựng model 3D mới cho Boss Đồng Nhân ~3,5 m + Đại Kiếm Đồng Đông Sơn) → **Chặng 3** (làm lại Hang ổ Boss "Lò Đúc & Tế Đàn Trống Đồng Cổ" + bộ chiêu Boss áp sát / vòng đồng cộng hưởng chống đánh xa thả diều).
- **Việc 2.9 đợt 1 đã được commit và push cùng lượt chốt ca 2026-12-10** (xem mục đầu của phần này).
- **Lời dặn của HUY, áp dụng trên mọi máy:**
  - KHÔNG tự đặt số cân bằng. Trước khi sửa số sát thương phải đọc dòng vũ khí (cả cột mô tả D) và sheet "Quy tắc cân bằng" trong `docs/BangSkill.xlsx`, nêu số cũ và số mới cho HUY chọn. Đánh xa phải yếu hơn đánh gần. Phát 3 của cung và ngọc chỉ hơn phát thường 20%.
  - Đăng nhập Google rất phiền: không đăng xuất, không xóa cookie của khung trình duyệt. Bị thoát thì đề xuất dùng Claude in Chrome.
  - Trang hy3d.tencent.ai cấm công cụ tự động, HUY tự bấm.
  - HUY đã bỏ qua đề xuất tăng máu tinh linh cây 10 lên 13: không đổi, không hỏi lại.
- Giai đoạn 1 (bản thử): việc 1.1–1.7 đã xong.
- **Việc 1.7 – VFX thật do Gemini viết: XONG.** HUY đã duyệt cả 10 phiên (bảng phiên ở `docs/DonHangVFX_GD1.md` mục 5).
  - Phiên 1: `tt_dk_attack` (vệt chém đoản kiếm), `tia_trung_don` (tia tóe khi trúng), cùng các khối `vet_chem`, `toe_hat`, `camera_facing`. Làm bằng Gemini 4 Neon.
  - Phiên 2: `canh_bao_tron`, `canh_bao_duong`, `canh_bao_non`, cùng khối `vong_canh_bao`. Làm bằng 4 Hydrogen vì hôm đó Neon từ chối mọi yêu cầu.
  - Phiên 3: `hieu_ung_kim` (phá giáp), `quai_chet`, cùng khối `hao_quang`. Làm bằng 4 Hydrogen.
  - Phiên 4: `ho_xam_vo`, `tinh_linh_cay_goi_re`, `ho_tinh_gam`, cùng khối `song_chan`. Làm bằng 4 Neon.
  - Quyết định ghi trong GDD mục 14 (2026-12-07).
- **Phiên 5–10** làm bằng 4 Neon, duyệt ngày 2026-12-07. Cả 29 vfxId đều có bản thật. Kết quả từng phiên ở `docs/gemini/p5_traloi_1.md` … `p10_traloi_1.md`.
- **Việc 1.8–1.13: XONG**, HUY đã chơi trên iPhone, FPS ổn (2026-12-07). Bình HP đã bỏ, thay bằng tự hồi chậm ngoài giao tranh (`player.json`: `regen`).
  - 1.8: `src/core/SealQuest.js` (ấn triện, đồ rơi, kết giới), `src/ai/Monster.js` (tinh anh), `src/data/elite_affixes.json`, `src/vfx/NearVfx.js`.
  - 1.9: `src/ai/Boss.js`, `src/core/BossRoom.js` (cổng qua map), số liệu `src/data/bosses.json`.
  - 1.10: `src/map/Traps.js`, `src/core/Secrets.js` (trống đồng, kho báu), `src/ui/DrumPuzzle.js`, số liệu trong `maps.json`.
  - 1.11: `src/audio/Sound.js` và `src/data/sounds.json`. VfxManager báo (vfxId, nhịp) thì phát tiếng tương ứng.
  - 1.12: `src/save/Save.js` (localStorage, có `saveVersion`); `progress()` / `applyProgress()` trong `Game.js`.
  - 1.13: `src/render/Quality.js`, `src/render/Bloom.js` (cộng sáng lên trên ảnh gốc, không đổi màu hiệu ứng đã duyệt), `src/ui/Menu.js`, số liệu `src/data/quality.json`.
- **Giai đoạn 2, việc 2.1 (trang bị, rơi đồ, túi đồ): XONG, HUY chơi thử ổn (2026-12-07).** Code: `src/items/`, `src/ui/BagPanel.js`, số liệu `src/data/items/`. Bản lưu lên `saveVersion` 2. Bảng việc giai đoạn 2 ở `PLAN.md`.
- **Việc 2.1b (đánh thường 3 nhịp): logic HUY đã duyệt, code đoản kiếm XONG, HUY chơi thử ổn.** Số liệu `src/data/combo.json`, logic `src/skills/BasicAttack.js`, động tác `src/core/swingPose.js`, hiệu ứng `tt_dk_attack` (nhịp 1, 2) và `tt_dk_attack3` (phiên 11, `docs/gemini/p11_traloi_1.md`). Quạt lông không theo luật này.
- **Việc 2.2 (5 hành): code xong, đã đưa lên mạng, chờ HUY chơi thử.** Luật hiệu ứng `src/combat/Status.js`, số liệu `src/data/status_rules.json` và `element_effects.json` (sinh từ Excel, không sửa tay), bảng chọn hành `src/ui/ElementPicker.js`, VFX phiên 12 (`docs/gemini/p12_traloi_1.md`). Hỏa ấn nổ 0.4 (HUY chốt).
- **Việc 2.3–2.5 (tiền đồng, làng, người làng): code xong, đã đưa lên mạng, chờ HUY chơi thử.** Giá cả `src/data/economy.json` + `src/items/economy.js`; tiền, đồng vụn, kho, hàng chợ nằm trong `src/items/Inventory.js`. Làng là cảnh riêng: `src/map/Village.js`, `src/render/villageModels.js`, `src/data/village.json`; chuyển cảnh ở `src/main.js` (`goHome`, `enterMap`), lưu `place` trong bản lưu. Màn người làng `src/ui/NpcPanel.js`.
- **Việc 2.5b (model 3D CC0): code xong, chờ HUY duyệt.** Model gom trong `src/assets/models.bin` bằng `tools/gom_model.mjs` (cách gom lại và nguồn: `public/assets/CREDITS.md`). Đọc model: `src/render/assets.js`. Người tạo dáng bằng code: `src/render/Humanoid.js` (model gốc không kèm hoạt ảnh); hổ, trâu dùng hoạt ảnh có sẵn. Nhân vật, quái: `src/render/models.js`; làng: `src/render/villageModels.js`, `src/map/Village.js`. Tường và sàn mê cung chưa đổi.
- **Việc 2.5c (làm lại đồ họa theo góp ý của HUY): HUY chọn bộ A "Tiên cảnh".** Mê cung, làng, boss, vệt chém thật (phiên 13, `docs/gemini/p13_traloi_1.md`) đã làm, chờ HUY duyệt. Vùng trúng và vệt chém theo đúng đường kiếm: `arc`, `range` từng nhịp trong `combo.json` (thay góc 60 và tầm 2.5 trong Excel), đổi kiếm hoặc động tác thì đo lại.
- **Luật mới (HUY 2026-12-07):** Claude không tự làm hình ảnh, để Gemini 4 Neon hoặc công cụ khác làm (xem CLAUDE.md). Hình đang do code dựng mà HUY chưa yêu cầu thay: thanh kiếm của nhân vật chính (`src/render/hero.js`), tinh linh cây, nhà cửa trong làng.
- **Nút bấm đã phóng to (HUY yêu cầu 2026-12-07):** cuối `src/style.css` và `src/data/input.json`; chờ HUY thử trên điện thoại.
- **Làm lại nhân vật chính và động tác chém (HUY yêu cầu 2026-12-07):** HUY muốn dáng thanh tú, linh hoạt, khỏe, không cởi trần, không bặm trợn; duyệt hình trước khi đưa vào game. HUY chọn cách A: Gemini vẽ mẫu, HUY chọn, AI chuyên 3D dựng model, động tác lấy từ Mixamo. 4 hình ở `docs/nhan-vat/`, bản gốc ở https://gemini.google.com/app/dcae3ac043adfce1, HUY chọn mẫu 3 (Tiểu tướng Đại Việt), bản chuẩn tư thế chữ A: `docs/nhan-vat/3_ban_chuan_dung_3d.png`. TRELLIS.2 (Hugging Face) không chạy được khi chưa có tài khoản. Đề xuất Meshy gói Free (100 credit/tháng, giấy phép CC BY 4.0: dùng thương mại được nhưng phải ghi nguồn), HUY đã tạo tài khoản. Model đã dựng xong bằng Meshy 6 Lite , HUY duyệt model 2026-12-07. Đã gắn xương (Mixamo) và lấy 9 động tác ngay trên Meshy, không cần tài khoản Adobe. File gốc 12 MB ở `Downloads\Meshy_AI_Crimson_Sun_Guardian_20261207_animate.glb` (không có trong repo). Nén bằng `tools/anh_nhan_vat.py` rồi `tools/nen_nhan_vat.mjs` ra `src/assets/nhan_vat.glb` (14.000 mặt, 1,35 MB). `src/render/hero.js` ghép 3 nhịp chém từ động tác người thật; trang xem: `xem-nhan-vat.html`; ảnh động `docs/nhan-vat/3_dong_tac_chem.gif`. HUY duyệt động tác 2026-12-07, ĐÃ GHÉP vào game (việc 2.5d): `src/core/Player.js` gọi thẳng `src/render/hero.js`, bỏ `swingPose.js`. Đòn trúng sau 0,1 giây, lúc kiếm chạm (`combo.json`: contact). 60 FPS với 15 quái trên máy tính, chưa đo iPhone. Ảnh: `docs/anh-chup/2.5d_*`. Đã lưu lên GitHub (fe61adf). Sau đó HUY chê tay không nắm vào kiếm và dáng chạy giả: đã sửa trên máy (chuôi luồn giữa nắm tay, chém bằng cổ tay, chạy chúi người kéo kiếm ra sau, nhịp chân khớp tốc độ), ảnh `2.5d_nam_kiem.jpg`, `2.5d_chay_moi.jpg`, HUY đồng ý lưu lên GitHub. Nguồn Meshy ghi ở CREDITS.md và trong bảng Tạm dừng. Trước khi đăng ký công cụ 3D phải báo HUY giá và giấy phép. Bản người dựng bằng code HUY chê đã xóa.
- Việc tiếp theo: 2.5e (làm lại hình ảnh theo hình đích bức 2, HUY chọn 2026-12-08), xem `docs/hinh-dich/PhongMau.md`. Map 1 là phế tích trong rừng (theme `phe_tich`, hình đích `docs/hinh-dich/4_phe_tich.jpg`, đơn hàng `DonHang_PheTich.md`, ghép hình bằng `tools/van_phe_tich.py`, cây cối ở `src/map/Jungle.js`); kiểu hầm gạch (`gach_lua`) để dành map sau và phòng mẫu. Số liệu ở `src/data/themes.json` (maps.json chọn bằng `theme`), dựng ở `src/map/FireDecor.js` và `BrickWalls.js`, dùng chung với phòng mẫu; trụ biểu, rễ đa, cổng làng là hàng thật (`src/map/RoomModels.js`), trụ sát tường và không va chạm; lửa trong ô đèn là hiệu ứng `lua_den` của Gemini, chỉ đốt ngọn gần nhân vật (`FireDecor.js`, hàm `burn`); hổ xám mới ở `src/render/tiger.js`, tinh linh cây mới ở `src/render/treeSpirit.js`, cách làm ở `docs/hinh-dich/DoVat3D.md`; làng mới thay cổng. Giao diện sơn mài (thanh máu, cần điều khiển, bản đồ, túi đồ, các bảng): `src/giao-dien.css`, hình ở `src/assets/giao-dien/`, đơn hàng `docs/hinh-dich/DonHang_GiaoDien.md`. Đồ mặc kiểu MU (một bộ xương, mặc món nào hiện món đó): đã gắn thử thân gốc, mũ, giáp tay vào xương, mặc và tháo được trong `phong-mau.html` và trong game (theo đồ đang mặc trong túi), chờ HUY duyệt; xem `docs/hinh-dich/DonHang_DoMac3D.md`. 2.6 tạm dừng. 1.14 (nhờ bạn bè chơi thử) vẫn để mở cho HUY.
- **Việc 2.8 (cung gỗ, mảnh ngọc tàn phiến): HUY duyệt hình và động tác, đã lên git (2026-12-08).** Cây cung và mảnh ngọc đã là model thật. Ngọc bé bằng hai ngón tay, có hào quang `hao_quang_ngoc` (phiên 17, `src/vfx/WeaponGlow.js`).
  - HUY chê cách cầm cung, tư thế bắn và mặt méo (2026-12-08): đã sửa, HUY duyệt, đã lưu GitHub 2026-12-08. Còn lỗi: lúc nhân vật gục nằm, bàn tay cầm cung và một phần cung lún xuống đất. Ảnh `docs/anh-chup/2.8_mat_da_sua.jpg`.
  - Cung làm lại lần 4 theo tư thế chuẩn HUY tả (2026-12-08, `SHOTS` trong `cung_go.js`), mũi tên 70% (`combo.json`: `arrowScale`), nhịp 3 giữ lâu, sát thương chỉ hơn 20% (HUY chốt, cả ngọc), đuôi dài (`tt_cg_attack3`). Áo phồng khi giơ tay: sửa trong `nhan_vat_do_mac.glb` và `tools/nach_ao.py`. Ảnh `2.8_cung_tu_the_chuan.jpg`, `2.8_ao_khong_phong.jpg`, `2.8_cung_duoi_sang_dai.jpg`. HUY duyệt, đã lưu GitHub 2026-12-08.
  - Ngọc làm lại kiểu pháp sư tung chưởng (2026-12-08, bản thử 2.8 lần 7): `MOVES` trong `ngoc_tho.js`, linh khí trên tay ở `WeaponGlow.js`, khớp xương dùng chung `src/render/bodyIk.js`, VFX phiên 18. Số sát thương: vật lý vàng kim, phép tím (`style.css`). Ảnh `2.8_ngoc_chuong_1.jpg`, `2.8_ngoc_chuong_3.jpg`. HUY duyệt, đã lưu GitHub 2026-12-08.
  - Cung gỗ xuyên 3 con (HUY chốt 2026-12-08, Excel Q6), đã lưu GitHub 2026-12-09.
  - Chờ HUY: quyết máu quái (sát thương đã chốt: kiếm 0,4, cung và ngọc 0,22; xem PLAN 2.8), đo FPS iPhone.
  - Đổi model: `node tools/nen_do_vat.mjs cung_go <file.glb>` hoặc `ngoc_tho`, ghi nguồn vào `public/assets/CREDITS.md`. Ghi chép: `docs/hinh-dich/VuKhi_CungGo.md`, `VuKhi_NgocTho.md`.
  - Code: đạn `src/skills/Projectiles.js`, ra đòn `src/skills/BasicAttack.js`, vũ khí cầm tay `src/render/weapons/*.js` (cách viết ở đầu `src/render/hero.js`), số liệu `combo.json` (`projectile`, `tt_cg`, `tt_nt`). Đổi vũ khí: menu Tạm dừng, ngoài giao tranh.
  - Món vũ khí trong túi đồ vẫn tên "Đoản kiếm" dù cầm cung hay ngọc; chưa hỏi HUY có làm món riêng không.
- Lỗi đang mở: Safari phóng to khi bấm Đánh nhanh, đã sửa, chờ HUY thử lại trên iPhone (`PLAN.md` mục cuối).

## 2. Cách làm VFX với Gemini (tóm tắt, chi tiết ở skill `.claude/skills/vfx-gemini/SKILL.md`)
- Claude điều khiển trang gemini.google.com trong **trình duyệt có sẵn của ứng dụng Claude** (khung bên phải), bằng tài khoản Google AI Pro của HUY. Không dùng Gemini API (gói Pro không có hạn mức API cho Neon).
- Mỗi phiên một cuộc trò chuyện mới, model **4 Neon**. Nếu Neon lỗi thì hỏi HUY trước khi đổi sang model khác. 4 Carbon cần nâng cấp gói trả phí, không bấm.
- Dán đơn hàng bằng sự kiện `paste` qua JavaScript, không gõ phím. Lấy code bằng cách đọc khối code trên trang. Bắt buộc so khớp checksum từng file.
- Đơn hàng phải yêu cầu: **không dùng dấu backtick trong code** (shader viết bằng mảng chuỗi `[...].join('\n')`). Nếu không, khối code trên trang bị vỡ.
- Ghi chép từng phiên: `docs/gemini/` (đơn hàng `PhienN_VFX.md`, câu trả lời `pN_traloi_*.md`, góp ý `pN_gopy_*.md`). Ảnh chụp: `docs/anh-chup/1.7_pN_*`.
- Phía game (Claude làm): quái truyền chiều cao thân vào `ctx.range` cho `hieu_ung_kim` và `quai_chet` (`src/ai/Monster.js`).

## 3. Cài đặt trên máy mới (Windows, PowerShell)
1. Cài **Git**, **Node.js** (bản 26 trở lên) và **Python 3** (để chạy `tools/excel_sang_json.py`).
2. Tải dự án về:
   ```powershell
   git clone https://github.com/huy53qldd-cpu/vankiepmethanh.git
   ```
   ```powershell
   cd vankiepmethanh
   ```
   ```powershell
   npm install
   ```
3. Chạy thử: `npm run dev`, rồi mở http://localhost:5173 (game) hoặc http://localhost:5173/vfx-lab.html (trang thử hiệu ứng).
4. Mở thư mục dự án trong ứng dụng Claude (tab Code). Lần đầu, đăng nhập Google một lần trong khung trình duyệt của ứng dụng Claude (trang gemini.google.com) để Claude gửi đơn hàng cho Gemini.
5. Lần push đầu từ máy mới, Git có thể hỏi đăng nhập GitHub: làm theo cửa sổ hiện ra.
6. Không cần khóa API Gemini. Nếu sau này dùng thì để trong biến môi trường Windows `GEMINI_API_KEY`, không bao giờ để trong repo.

## 4. Bản trên mạng
- Đã bật GitHub Pages (2026-12-07). Mỗi lần push lên `main`, GitHub tự build, khoảng 2 phút sau là có bản mới:
  - Game: https://huy53qldd-cpu.github.io/vankiepmethanh/
  - Trang thử hiệu ứng: https://huy53qldd-cpu.github.io/vankiepmethanh/vfx-lab.html

## 5. Việc còn nhắc HUY
- Lỗi nhỏ ghi trong `docs/gemini/p3_traloi_1.md`: vòng dưới đất lúc quái chết sáng lệch hướng; khối sáng lúc quái chết có dạng trụ. Chưa sửa, để góp ý sau.

## 2026-12-15 BÀN GIAO CHO GEMINI: Thương / Đại đao (đánh thường Đấu sĩ, cán dài) — CHƯA ĐẠT

HUY dừng phía Claude, nhờ Gemini làm tiếp. Tóm tắt để không phải đọc lại các mục dài ở trên:

**Thiết kế HUY chốt (bắt buộc giữ):**
- Thương và Đại đao: hai món khác ngoại hình, CHUNG động tác, cách tính sát thương, tầm. Combo 3 đòn, mỗi đòn tối đa 5 quái:
  1. Đâm thẳng phía trước, tầm 3,5 m. HUY muốn đâm NHANH hơn bản gói (đã thử 1,6 lần tốc độ).
  2. Đòn QUÉT (HUY tả lại 2026-12-15): tay phải cầm khoảng GIỮA cán, MỘT tay; THƯƠNG quét từ trái sang phải **200°** (không phải người xoay); eo chỉ xoay nhẹ; vai đưa theo hợp lý; ĐẦU luôn nhìn thẳng phía trước; tay trái nắm đấm duỗi ra sau giữ thăng bằng; người chúi trước; chân trái tấn gối vuông 90°, chân phải duỗi thẳng. Tầm 3 m, vùng bán nguyệt.
  3. Xoay người cực nhanh lấy đà, hai tay bổ mạnh xuống, tiếng xé gió, đất nứt chạy về trước 5 m.
- Quy tắc vàng (CLAUDE.md) + bổ sung của HUY: tay TRƯỚC cầm cán dài thì lòng bàn tay ĐỠ DƯỚI cán, 4 ngón đỡ dưới, ngón cái TRÊN cán, ngón cái chĩa về phía mũi. Cổ tay không bẻ ngược.

**Trạng thái code:**
- Trong game (`src/render/weapons/can_dai.js`, `src/data/combo.json` ds_gi): bản "hướng B" do Claude tự tính (đâm, chém bán nguyệt, xoay bổ). HUY chê "nhìn vẫn chán". Số thời gian/sát thương đòn 2, 3 là SỐ TẠM. Đòn 2, 3 đang mượn VFX rìu.
- Trang thử `thu_lap.html` (không thuộc game, cần tự tải gói FREE vào `public/_thu_melee/`, xem chú thích đầu tệp): lắp hoạt ảnh gói Human Melee Animations lên nhân vật mình (đổi góc xương theo thế giới + nắn hướng xương, cán gắn CỨNG theo bàn tay phải theo cách nắm của game, tay trái IK hai đoạn có ràng buộc đỡ dưới cán/ngón cái trên). Phần này chạy ĐÚNG, dùng lại được cho dữ liệu chuyển động khác.
  - Gói FREE chỉ có 1 đòn thương (đâm) + 1 đòn hai tay (giơ cao bổ chéo). Gói đầy đủ 23 USD có '4 Polearm attacks' nhưng trang bán không mô tả; có người mua xin thêm đòn xoay → nhiều khả năng KHÔNG có đòn xoay. HUY CHƯA quyết mua.
  - Đòn quét tự dựng bằng IK (`sweepPose`, `SW`): đã đúng số đo (thương 200°, hông ±6°, ngực ±15°, đầu 0°, gối trái 88°, gối phải 168°, tay phải cách trục cán 3,9 cm mọi khung, cổ tay phải ≤45°, đuôi cán cách giữa thân ≥31 cm) NHƯNG Claude tự đánh giá CHƯA ĐẠT: (1) lúc về thế thủ thương lật loạn cắm xuống đất vì chỉ hòa góc bàn tay; (2) chân trượt trên đất khi vào/ra thế tấn; (3) đòn không có lực: thân đứng yên, tay vung tròn đều, không dồn trọng tâm, không giật, không quán tính; (4) lấy đà + về thế 0,6 s quá dài so với quét 0,36 s.
- Ảnh: `docs/anh-chup/3.10_thuong_quet_thu.gif` (đòn quét bản cuối), `3.10_thuong_lap_goi_dam.gif` (đòn đâm của gói lắp lên nhân vật), `3.10_thuong_lap_goi_can_tay.png` (cận tay).

**Đề xuất của Claude cho bước tiếp:** lấy chuyển động THẬT thay vì tự dựng bằng công thức (tự dựng chỉ ra "đúng tư thế", không ra "có hồn"): quay video người thật làm đúng 3 đòn → công cụ AI đổi video thành dữ liệu chuyển động (vd Rokoko Vision, phải báo HUY giá và giấy phép trước) → lắp bằng `thu_lap.html`; hoặc mua gói đầy đủ nếu HUY đồng ý.
