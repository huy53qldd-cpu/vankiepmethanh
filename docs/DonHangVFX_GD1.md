# ĐƠN HÀNG VFX – GIAI ĐOẠN 1 (việc 0.9)

> Trạng thái: **ĐÃ DUYỆT 2026-12-06** (chủ dự án chọn 1A 2A 3A ở mục 6). Gửi cho AI VFX (Gemini) theo `docs/PROMPT_VFX_GEMINI.md`, mỗi phiên 2–4 mục (xem mục 5).
> Phạm vi bản thử (GDD 13): Tán tu hành Kim cầm đoản kiếm, 1 map Kim, Hổ xám, Tinh linh cây, tinh anh Hổ thành tinh, boss Đồng Nhân 2 giai đoạn, bẫy cột, kết giới phòng boss, kho báu.
> Không có trong đơn này: cung gỗ, mảnh ngọc tàn phiến, vũ khí phụ, Ultimate, hiệu ứng 4 hành còn lại (làm ở giai đoạn sau).

---

## 1. Ai làm phần nào

| Việc | Ai làm |
|---|---|
| Mọi hiệu ứng trong danh sách mục 4 (file `src/vfx/effects/<vfxId>.js`) | AI VFX (Gemini) |
| Khối hiệu ứng dùng chung (mục 3) | AI VFX (Gemini) |
| Rung màn hình, khựng hình (hit-stop), bloom, giới hạn hạt toàn cục | AI chính, trong `VfxManager.js` |
| Số sát thương bật lên, quái chớp trắng khi trúng, vòng đỏ cam dưới chân quái bị nhắm, mây mù, minimap | AI chính (thuộc giao diện / render, không phải VFX) |
| Hiệu ứng tạm cho mọi vfxId dưới đây, trang thử `vfx-lab.html` | AI chính (việc 1.6) |

---

## 2. Quy ước chung cho mọi hiệu ứng (bổ sung cho GDD 11.5)

1. **Thời gian và màu:** lấy từ `ctx.timing` (mili giây) và `ctx.palette`. Số timing ở mục 4 là số đề xuất, sẽ ghi vào JSON; hiệu ứng phải trông ổn khi các số này đổi ±50%.
2. **Hiệu ứng duy trì** (ghi "DUY TRÌ" ở mục 4, ví dụ phá giáp, kết giới, hào quang tinh anh): nhịp `burst` lặp lại liên tục, không có điểm kết thúc riêng. VfxManager có thể kéo dài nhịp `burst` (ví dụ quái dính lại phá giáp thì làm mới 2s) rồi mới gọi `onPhase('fade')`. Hiệu ứng không được tự chuyển sang `fade`.
3. **Hiệu ứng bám theo quái** (ghi "BÁM"): `ctx.origin` là vị trí chân quái, VfxManager cập nhật mỗi khung hình. Hiệu ứng đọc lại `ctx.origin` trong `update()`, không chép một lần lúc `create()`.
4. **Vòng cảnh báo của quái:** luôn màu TÍM, đơn giản, dễ đọc, nằm trên mọi hiệu ứng dưới đất của người chơi. Hiệu ứng của người chơi và bẫy KHÔNG dùng tím (GDD 9.2).
5. **Trường ctx bổ sung** (ngoài danh sách ở GDD 11.5): `ctx.angle` (góc nón, độ), `ctx.range` (tầm / chiều dài, m), `ctx.swing` (chiều chém, 1 hoặc -1). Hiệu ứng không dùng thì bỏ qua.
6. **Hiệu ứng theo hành:** dùng `ctx.element` và `ctx.palette`. Boss đổi hành ở giai đoạn 2 thì cùng một vfxId nhưng `ctx.palette` đổi màu, không cần file riêng.
7. **Văn hóa (GDD 10.1):** hoa văn trống đồng Đông Sơn cho hành Kim; quái chết tan thành hạt sáng, không máu me.
8. **Khung nhìn:** camera chéo trên cao, màn hình điện thoại 6,7 inch nằm ngang. Hiệu ứng nhỏ (tia trúng đòn) phải đủ sáng để thấy; hiệu ứng lớn không che kín nhân vật.

---

## 3. Khối hiệu ứng dùng chung (làm TRƯỚC, GDD 11.2)

Để trong thư mục `src/vfx/effects/_khoi/` (thuộc Gemini; tên bắt đầu bằng `_` nên không phải vfxId). Shader dùng chung để trong `src/vfx/shaders/`.

| Khối | Tham số chính | Dùng cho (giai đoạn 1) | Dùng lại sau này |
|---|---|---|---|
| `vet_chem` – vệt chém hình cung | góc, bán kính, độ dày, màu, chiều chém | tt_dk_attack, ho_xam_vo, dong_nhan_chem | Mọi vũ khí cận chiến |
| `vong_no` – vòng nổ tròn | bán kính, màu, số tia | dong_nhan_mua_dong, kho_bao_mo, boss_chet | Lôi châu, Mặt trống, Hỏa ấn |
| `song_chan` – sóng chấn đất | bán kính, độ cao sóng, màu đá vụn | dong_nhan_dam_dat, ho_tinh_gam | Rìu xéo, Ultimate Tản Viên |
| `toe_hat` – tóe tia / hạt | số hạt, hướng, màu, trọng lực | tia_trung_don, quai_chet | Mọi đòn trúng |
| `vong_canh_bao` – vùng cảnh báo tím | hình (tròn / đường / nón), kích thước, thời gian lấp đầy | 3 hiệu ứng canh_bao_* | Mọi đòn quái, boss |
| `dau_dat` – dấu hoa văn trên đất | bán kính, hoa văn, màu, độ mờ | bay_cot_kim, ket_gioi_phong_boss, cong_qua_map | Mọi skill vùng |
| `hao_quang` – hào quang quanh thân | bán kính, màu, kiểu (bốc lên / xoay / chớp) | 5 tinh_anh_*, boss_cuong_no, hieu_ung_kim | Hiệu ứng hành, buff |

---

## 4. Danh sách vfxId (29 hiệu ứng)

Cách đọc: **Ưu tiên 1** = cần cho tiêu chí XONG của bản thử; **Ưu tiên 2** = cần cho map chơi trọn vẹn.
Timing ghi dạng `tụ lực / bùng nổ / tan biến` (ms). Budget hạt ghi dạng `Thấp / Trung / Cao`.

### 4.1 Người chơi (4)

**1. `tt_dk_attack` – Đánh thường đoản kiếm Tán tu** · Ưu tiên 1
- aimType `direction`, nón 60°, tầm 2,5m. `origin` = tay cầm kiếm, `direction` = hướng chém. Tốc đánh 2 đòn/giây: hai đòn liền nhau chồng lên nhau, phải trông gọn.
- Chém luân phiên phải → trái rồi trái → phải: VfxManager truyền `ctx.swing` = 1 (phải → trái) hoặc -1 (trái → phải).
- Timing **60 / 120 / 200**. Budget 40 / 100 / 250.
- Tụ lực: lưỡi kiếm lóe sáng màu hành.
- Bùng nổ: vệt chém hình cung màu hành (khối `vet_chem`), lõi sáng trắng, viền màu hành.
- Tan biến: vệt chém mờ dần, vài hạt rơi.

**2. `tia_trung_don` – Tia tóe khi đòn trúng quái** · Ưu tiên 1
- Phát tại MỖI quái bị trúng (nón 60° trúng tối đa 5 quái). `origin` = điểm trúng, `direction` = hướng đòn. Màu theo hành người đánh.
- Timing **20 / 80 / 150**. Budget 10 / 25 / 60 (mỗi lần).
- Tụ lực: chấm sáng nhỏ.  Bùng nổ: tia tóe hình quạt theo hướng đòn (khối `toe_hat`).  Tan biến: tia rơi tắt.

**3. `hieu_ung_kim` – Phá giáp (giảm 20% giáp trong 2s)** · Ưu tiên 1 · DUY TRÌ · BÁM
- Phát trên quái dính phá giáp. `radius` = bán kính thân quái.
- Timing **150 / 1650 / 200** (tổng 2s; dính lại thì kéo dài nhịp bùng nổ). Budget 15 / 40 / 80.
- Tụ lực: vết nứt kim loại vàng trắng lóe lên trên thân quái.
- Bùng nổ (lặp): vết nứt lấp lánh, mảnh kim loại nhỏ bong ra rơi xuống; trên đầu quái có biểu tượng khiên vỡ nhỏ.
- Tan biến: vết nứt mờ đi.

**4. `binh_hp` – Uống bình máu** · Ưu tiên 2 · BÁM
- Phát trên người chơi. Timing **100 / 300 / 500**. Budget 20 / 50 / 120.
- Tụ lực: vầng sáng đỏ ấm dưới chân.  Bùng nổ: hạt sáng đỏ hồng bốc lên quanh thân.  Tan biến: hạt tan dần.
- Màu đỏ hồng ấm (không theo hành), khác hẳn tím cảnh báo.

### 4.2 Vòng cảnh báo của quái và boss (3)

Dùng cho mọi đòn quái. Tụ lực = thời gian cảnh báo `warningTime` của đòn (tối thiểu 800ms, GDD 9.3). Vùng tím lấp đầy dần từ tâm ra ngoài, đầy là lúc đòn đánh xuống.

**5. `canh_bao_tron` – Vùng tròn** · Ưu tiên 1
- aimType `area`. `targetPoint` = tâm, `radius` = bán kính (1,5–5m).
- Timing **(= warningTime) / 100 / 150**. Budget 0 / 10 / 20 (chủ yếu là mặt phẳng, gần như không cần hạt).
- Tụ lực: viền tím nét, bên trong lấp đầy dần.  Bùng nổ: chớp sáng một lần.  Tan biến: mờ nhanh.

**6. `canh_bao_duong` – Đường thẳng** · Ưu tiên 1
- aimType `direction`. `origin` = điểm đầu, `direction`, `radius` = nửa bề rộng; chiều dài = `ctx.range` hoặc khoảng cách tới `targetPoint`.
- Giống `canh_bao_tron` nhưng hình chữ nhật, lấp đầy từ điểm đầu tới điểm cuối.

**7. `canh_bao_non` – Hình nón** · Ưu tiên 1
- aimType `direction`. `origin`, `direction`, `radius` = tầm, góc nón trong `ctx.angle`.
- Giống `canh_bao_tron` nhưng hình nón, lấp đầy từ gốc ra ngoài.

### 4.3 Quái thường và tinh anh (10)

**8. `ho_xam_vo` – Hổ xám vồ** · Ưu tiên 1
- Đi sau `canh_bao_duong` (rộng 1,2m, dài 4m). `origin` = điểm hổ dừng, `direction` = hướng lao.
- Timing **50 / 150 / 200**. Budget 15 / 40 / 80.
- Tụ lực: bụi tung sau chân hổ.  Bùng nổ: 3 vệt vuốt cào màu trắng xám ở điểm dừng (khối `vet_chem`).  Tan biến: vệt mờ, bụi lắng.
- Tinh anh Hổ thành tinh dùng lại hiệu ứng này, `radius` lớn hơn 1,5 lần.

**9. `tinh_linh_cay_goi_re` – Tinh linh cây gọi rễ** · Ưu tiên 1
- Đi sau `canh_bao_tron` (bán kính 1,5m) đặt tại vị trí người chơi. `targetPoint`, `radius`.
- Timing **100 / 400 / 400**. Budget 20 / 50 / 120.
- Tụ lực: đất nứt nhẹ.  Bùng nổ: 4–6 rễ cây nhọn trồi lên, đất đá văng.  Tan biến: rễ rút xuống, đất lắng.
- Màu: nâu gỗ, xanh rêu (màu quái, không theo màu hành Mộc của người chơi để tránh nhầm).

**10. `ho_tinh_gam` – Hổ thành tinh gầm** · Ưu tiên 1
- Đi sau `canh_bao_non` (nón 90°, tầm 5m). `origin`, `direction`, `radius`.
- Timing **150 / 300 / 300**. Budget 20 / 60 / 150.
- Tụ lực: hổ hít vào, không khí trước miệng gợn sóng.  Bùng nổ: sóng âm hình nón lan ra (khối `song_chan`, dạng nón), cỏ lá bay.  Tan biến: sóng tan.

**11. `quai_xuat_hien` – Quái hiện ra (boss gọi quái con)** · Ưu tiên 2
- `origin`, `radius`. Timing **400 / 200 / 300**. Budget 15 / 40 / 100.
- Tụ lực: vòng khói đen xám xoáy trên đất.  Bùng nổ: khói bùng lên, quái hiện ra.  Tan biến: khói tan.

**12. `quai_chet` – Quái chết** · Ưu tiên 1
- `origin`, `radius` = cỡ quái. Timing **50 / 200 / 600**. Budget 20 / 50 / 120.
- Tụ lực: thân quái chớp sáng.  Bùng nổ: thân tan thành hạt sáng bay lên (khối `toe_hat`).  Tan biến: hạt tắt dần. Không máu me (GDD 10.1).
- AI chính tự làm mờ / ẩn model quái; hiệu ứng chỉ vẽ phần hạt.

**13–17. Thuộc tính tinh anh** · Ưu tiên 1 · DUY TRÌ · BÁM · cùng khối `hao_quang`
Timing chung **300 / (lặp) / 400**. Budget 15 / 40 / 100 mỗi cái. Tinh anh chỉ có 1 thuộc tính nên chỉ 1 hào quang cùng lúc.

| vfxId | Thuộc tính | Bùng nổ (lặp) |
|---|---|---|
| `tinh_anh_cuong_bao` | Cuồng bạo | Hơi đỏ sẫm bốc lên quanh thân, mắt quái sáng đỏ |
| `tinh_anh_phan_don` | Phản đòn | Vỏ gai mờ quanh thân; người chơi đánh trúng thì gai chớp sáng (AI chính gọi lại `onPhase('burst')`) |
| `tinh_anh_hut_mau` | Hút máu | Sợi sáng đỏ mảnh từ mục tiêu bị đánh chảy về quái |
| `tinh_anh_tach_doi` | Tách đôi | Thân quái có viền nhòe như 2 bóng chồng nhau; lúc tách: tia sáng xé đôi |
| `tinh_anh_khien_ngu_hanh` | Khiên ngũ hành | Quả cầu khiên mờ màu theo `ctx.element`, hoa văn ngũ hành chạy trên mặt khiên; vỡ thì bùng sáng |

### 4.4 Boss Đồng Nhân (7)

Đồng Nhân là tượng chiến binh đồng thức tỉnh. Giai đoạn 1 hành Kim (vàng đồng); giai đoạn 2 (dưới 50% máu) đổi sang hành **Hỏa** (đồng nung đỏ), màu theo `ctx.palette` của hành Hỏa.

**18. `dong_nhan_thuc_tinh` – Thức tỉnh khi người chơi vào phòng boss** · Ưu tiên 1
- `origin`, `radius` = cỡ boss (khoảng 2m). Timing **1500 / 500 / 800**. Budget 40 / 120 / 300.
- Tụ lực: vết nứt sáng chạy trên thân tượng, bụi đá rơi.  Bùng nổ: hai mắt bừng sáng, lớp đá vỡ văng ra, vòng hoa văn trống đồng sáng dưới chân.  Tan biến: bụi lắng.

**19. `dong_nhan_chem` – Chém kiếm đồng** · Ưu tiên 1
- Đi sau `canh_bao_non` (nón 120°, tầm 4m, cảnh báo 1,0s). Timing **50 / 200 / 300**. Budget 30 / 80 / 200.
- Tụ lực: lưỡi kiếm đồng sáng.  Bùng nổ: vệt chém lớn (khối `vet_chem`), tia lửa kim loại tóe.  Tan biến: vệt mờ.

**20. `dong_nhan_dam_dat` – Dậm đất** · Ưu tiên 1
- Đi sau `canh_bao_tron` quanh boss (bán kính 4m, cảnh báo 1,2s). Timing **50 / 300 / 500**. Budget 40 / 120 / 300.
- Tụ lực: boss nhấc chân, bụi tụ.  Bùng nổ: sóng chấn đất lan tròn, đá vụn bay (khối `song_chan`).  Tan biến: vết nứt trên đất mờ dần.

**21. `dong_nhan_doi_hanh` – Chuyển sang giai đoạn 2** · Ưu tiên 1
- Timing **1200 / 400 / 800**. Budget 60 / 150 / 400.
- Tụ lực: thân tượng đổi màu dần sang màu hành mới (đồng nung đỏ rực), khí nóng gợn.  Bùng nổ: luồng sáng màu hành mới bung ra quanh thân.  Tan biến: hào quang mới ổn định.

**22. `dong_nhan_mua_dong` – Mưa đồng chảy (chỉ giai đoạn 2)** · Ưu tiên 1
- Mỗi giọt rơi đi sau 1 `canh_bao_tron` (bán kính 1,5m, cảnh báo 1,0s); 3–5 giọt liên tiếp. `targetPoint`, `radius`.
- Timing **100 / 250 / 600** (mỗi giọt). Budget 15 / 40 / 100 mỗi giọt.
- Tụ lực: vệt sáng rơi từ trên cao.  Bùng nổ: giọt đồng chảy chạm đất, vòng nổ nhỏ (khối `vong_no`), tóe hạt.  Tan biến: vũng sáng nguội dần.

**23. `boss_cuong_no` – Boss cuồng nộ sau 15 phút** · Ưu tiên 1 · DUY TRÌ · BÁM
- Dùng chung cho mọi boss. Timing **600 / (lặp) / 500**. Budget 30 / 80 / 200.
- Tụ lực: boss gồng người, hơi đỏ tụ quanh.  Bùng nổ (lặp): hào quang đỏ sẫm cuồn cuộn, mắt sáng đỏ, có tia đỏ bắn lên định kỳ.  Tan biến: (chỉ khi boss chết) hào quang tắt.

**24. `boss_chet` – Boss bị hạ** · Ưu tiên 1
- Dùng chung cho mọi boss. Timing **1000 / 600 / 1500**. Budget 60 / 150 / 400.
- Tụ lực: thân boss nứt sáng từng mảng.  Bùng nổ: nổ sáng lớn (khối `vong_no`), mảnh vỡ thành hạt sáng.  Tan biến: hạt bay lên trời, tắt dần.

### 4.5 Map (4)

**25. `bay_cot_kim` – Bẫy cột lôi điện (map Kim)** · Ưu tiên 1
- `origin` = tâm cột, `radius` = 1m. Timing **1000 / 600 / 300**. Budget 20 / 60 / 150.
- Tụ lực: vòng hoa văn trống đồng trên đất sáng dần, vết nứt phát sáng (đây là cảnh báo của bẫy, màu VÀNG TRẮNG, không phải tím).
- Bùng nổ: cột sét trồi lên. Thân cột trong suốt cao (opacity thấp) để không che nhân vật (GDD 2.4); phần sáng nhất nằm trên mặt đất.
- Tan biến: cột tắt, vòng mờ.
- Mức Thấp: chỉ vẽ vòng trên đất và một lớp cột đơn giản.

**26. `ket_gioi_phong_boss` – Kết giới chắn cửa phòng boss** · Ưu tiên 1 · DUY TRÌ
- `origin` = giữa cửa, `direction` = hướng mặt cửa, `radius` = nửa bề rộng cửa (khoảng 2m). Timing **300 / (lặp) / 1000**. Budget 20 / 50 / 120.
- Bùng nổ (lặp): bức màn sáng vàng nhạt có hoa văn trống đồng chạy chậm, 3 ô trống cho 3 ấn triện.
- Tan biến (khi đủ ấn triện): hoa văn vỡ thành hạt, bức màn tan từ giữa ra.

**27. `cong_qua_map` – Cổng sang map sau (hiện sau khi hạ boss)** · Ưu tiên 1 · DUY TRÌ
- `origin`, `radius` = 1,5m. Timing **800 / (lặp) / 400**. Budget 30 / 80 / 200.
- Tụ lực: vòng hoa văn trên đất sáng lên.  Bùng nổ (lặp): cột sáng xoáy nhẹ, hạt bay lên.  Tan biến: khi người chơi bước vào.

### 4.6 Vật phẩm (2)

**28. `an_trien_roi` – Ấn triện rơi từ tinh anh** · Ưu tiên 1 · DUY TRÌ
- Timing **400 / (lặp) / 300**. Budget 10 / 30 / 80.
- Tụ lực: ấn triện bay lên từ xác tinh anh.  Bùng nổ (lặp): cột sáng mảnh màu vàng kim trên chỗ ấn rơi để nhìn thấy từ xa.  Tan biến: người chơi nhặt, hạt hút vào nhân vật.

**29. `kho_bao_mo` – Mở kho báu ẩn** · Ưu tiên 2
- Timing **300 / 400 / 800**. Budget 20 / 60 / 150.
- Tụ lực: hũ / rương rung, ánh sáng lọt qua khe.  Bùng nổ: ánh vàng bung ra (khối `vong_no`), đồng xu sáng bắn lên.  Tan biến: hạt vàng rơi tắt.

> Tổng: **29 vfxId**, trong đó 26 ưu tiên 1, 3 ưu tiên 2 (`binh_hp`, `quai_xuat_hien`, `kho_bao_mo`).

---

## 5. Thứ tự giao cho Gemini (mỗi phiên 2–4 mục)

| Phiên | Nội dung | Kiểm tra được gì |
|---|---|---|
| 1 | Khối `vet_chem`, `toe_hat` + `tt_dk_attack`, `tia_trung_don` | Đòn đánh chính của bản thử |
| 2 | Khối `vong_canh_bao` + `canh_bao_tron`, `canh_bao_duong`, `canh_bao_non` | Mọi vòng cảnh báo |
| 3 | Khối `hao_quang` + `hieu_ung_kim`, `quai_chet` | Đủ tiêu chí "đánh thường Kim đủ 3 nhịp, đủ lớp" |
| 4 | `ho_xam_vo`, `tinh_linh_cay_goi_re`, `ho_tinh_gam` + khối `song_chan` | Đòn quái thường, tinh anh |
| 5 | `tinh_anh_cuong_bao`, `tinh_anh_phan_don`, `tinh_anh_hut_mau`, `tinh_anh_tach_doi` | |
| 6 | `tinh_anh_khien_ngu_hanh`, `an_trien_roi` + khối `dau_dat`, `ket_gioi_phong_boss` | Vòng lặp tinh anh → ấn triện → mở phòng boss |
| 7 | `dong_nhan_thuc_tinh`, `dong_nhan_chem`, `dong_nhan_dam_dat` | Boss giai đoạn 1 |
| 8 | Khối `vong_no` + `dong_nhan_doi_hanh`, `dong_nhan_mua_dong`, `boss_cuong_no` | Boss giai đoạn 2 |
| 9 | `boss_chet`, `cong_qua_map`, `bay_cot_kim` | Kết thúc map, bẫy |
| 10 | `binh_hp`, `quai_xuat_hien`, `kho_bao_mo` | Ưu tiên 2 |

Trước phiên 1, AI chính phải xong việc 1.6 (VfxManager, hiệu ứng tạm, vfx-lab.html), vì Gemini cần các file đó để đính kèm.

---

## 6. Quyết định (đã chốt 2026-12-06: 1A, 2A, 3A)

**Câu 1. Bộ chiêu boss Đồng Nhân và hành giai đoạn 2** (mục 4.4)
Bộ chiêu đề xuất: giai đoạn 1 có Chém kiếm đồng + Dậm đất; giai đoạn 2 giữ 2 chiêu đó, thêm Mưa đồng chảy và gọi 2 Hổ xám.
- **A (đề xuất): giai đoạn 2 đổi sang hành Hỏa** ("đồng nung đỏ"). Lý do: hình ảnh rõ, dễ hiểu (tượng đồng nóng đỏ, mưa đồng chảy); Hỏa khắc Kim nên giai đoạn 2 khó hơn với người chơi hành Kim, đúng nhịp boss.
- B: đổi sang hành Thổ (Thổ sinh Kim, tượng phủ đá). Hiền hơn, mưa đồng đổi thành mưa đá.
- C: hành giai đoạn 2 do seed chọn ngẫu nhiên. Đa dạng hơn nhưng khó làm hiệu ứng đẹp cho cả 4 trường hợp ở bản thử.

**Câu 2. Chiêu của tinh anh Hổ thành tinh** (mục 4.3)
- **A (đề xuất):** Vồ (giống Hổ xám, to hơn 1,5 lần) + Gầm (sóng âm hình nón 90°, tầm 5m). Lý do: thêm được kiểu né mới (né hình nón) mà không tốn hiệu ứng mới nhiều.
- B: Chỉ có Vồ, nhưng vồ 2 lần liên tiếp.

**Câu 3. Bổ sung quy ước kỹ thuật vào GDD 11.5** (mục 2 điểm 2, 3, 5 và mục 3)
Bốn điều: hiệu ứng duy trì lặp nhịp bùng nổ; hiệu ứng bám theo quái đọc lại `ctx.origin` mỗi khung; thêm 3 trường `ctx.angle`, `ctx.range`, `ctx.swing`; khối dùng chung để ở `src/vfx/effects/_khoi/`. Dạng file hiệu ứng giữ nguyên.
- **A (đề xuất):** Duyệt, em ghi vào GDD 11.5. Lý do: GDD quy định bên nào muốn làm rõ / đổi giao diện phải ghi GDD trước; thiếu 4 điều này thì Gemini phải tự đoán.
- B: Không ghi vào GDD, chỉ để trong đơn hàng này.
