# SỐ LIỆU CHƯA CHỐT TRONG BẢNG SKILL

> TỰ SINH mỗi lần chạy `python tools\excel_sang_json.py`. Không sửa tay file này.
> **Ô vàng** = Claude điền nháp, chờ anh xác nhận. Duyệt xong ô nào thì bỏ màu vàng ô đó trong Excel rồi chạy lại công cụ.
> **Ô trống** = chưa có số liệu, cần điền (ô ghi “—” là không áp dụng, không tính là trống).

## Tổng hợp

| Sheet | Ô vàng chờ xác nhận | Ô trống |
|---|---|---|
| Vũ khí chính | 130 | 0 |
| Vũ khí phụ | 89 | 0 |
| Hiệu ứng hành | 13 | 0 |
| **Tổng** | **232** | **0** |

## Thông tin chưa có cột trong Excel

- `timing` (thời gian 3 nhịp VFX, mili giây) của mọi skill và hiệu ứng hành: đang để `null`, sẽ chốt ở việc 0.9 (đơn hàng VFX) rồi thêm cột vào Excel.
- Các sheet Tuyệt chiêu, Nội tại, Ultimate, Đặc tính nghề, Thanh nộ chưa đổi sang JSON (GDD còn ⚠, làm khi tới giai đoạn cần).

## Sheet “Vũ khí chính”

Không có ô trống.

### Ô vàng chờ xác nhận (gom theo cột)

| Cột | Ô | Giá trị nháp |
|---|---|---|
| Mặt mạnh (tối đa 2 trong 4) | AE5 (tt_dk) | Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE6 (tt_cg) | Tầm, Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE7 (tt_nt) | Tầm |
| Mặt mạnh (tối đa 2 trong 4) | AE8 (ds_kd) | Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE9 (ds_rx) | Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE10 (ds_gi) | Sát thương (đánh nhanh), Diện tích (xuyên 3) |
| Mặt mạnh (tối đa 2 trong 4) | AE11 (xt_cu) | Tầm, Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE12 (xt_no) | Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE13 (xt_pc) | Sát thương, Tầm |
| Mặt mạnh (tối đa 2 trong 4) | AE14 (ps_cc) | Tầm, Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AE15 (ps_ql) | Diện tích, An toàn (vừa đi vừa đánh) |
| Mặt mạnh (tối đa 2 trong 4) | AE16 (ps_gt) | Sát thương, Tầm |
| Mặt mạnh (tối đa 2 trong 4) | AE17 (ps_gt_t) | Tầm, An toàn (chắc chắn trúng) |
| Khống chế cứng | AD5 (tt_dk) | Không |
| Khống chế cứng | AD6 (tt_cg) | Không |
| Khống chế cứng | AD7 (tt_nt) | Không |
| Khống chế cứng | AD8 (ds_kd) | Không |
| Khống chế cứng | AD9 (ds_rx) | Không |
| Khống chế cứng | AD10 (ds_gi) | Không |
| Khống chế cứng | AD11 (xt_cu) | Không |
| Khống chế cứng | AD12 (xt_no) | Không |
| Khống chế cứng | AD13 (xt_pc) | Không |
| Khống chế cứng | AD14 (ps_cc) | Không |
| Khống chế cứng | AD15 (ps_ql) | Không |
| Khống chế cứng | AD16 (ps_gt) | Không |
| Khống chế cứng | AD17 (ps_gt_t) | Không |
| Số mục tiêu tối đa mỗi đòn | Q5 (tt_dk) | 5 |
| Số mục tiêu tối đa mỗi đòn | Q8 (ds_kd) | 5 |
| Số mục tiêu tối đa mỗi đòn | Q9 (ds_rx) | 10 |
| Số mục tiêu tối đa mỗi đòn | Q10 (ds_gi) | 3 |
| Số mục tiêu tối đa mỗi đòn | Q11 (xt_cu) | 5 |
| Loại sát thương | S5 (tt_dk) | Vật lý |
| Loại sát thương | S6 (tt_cg) | Vật lý |
| Loại sát thương | S7 (tt_nt) | Phép |
| Loại sát thương | S8 (ds_kd) | Vật lý |
| Loại sát thương | S9 (ds_rx) | Vật lý |
| Loại sát thương | S10 (ds_gi) | Vật lý |
| Loại sát thương | S11 (xt_cu) | Vật lý |
| Loại sát thương | S12 (xt_no) | Vật lý |
| Loại sát thương | S13 (xt_pc) | Vật lý |
| Loại sát thương | S14 (ps_cc) | Phép |
| Loại sát thương | S15 (ps_ql) | Phép |
| Loại sát thương | S16 (ps_gt) | Phép |
| Loại sát thương | S17 (ps_gt_t) | Phép |
| Animation (mô tả động tác) | X5 (tt_dk) | Chém chéo nhanh, luân phiên phải sang trái rồi trái sang ... |
| Animation (mô tả động tác) | X6 (tt_cg) | Giương cung gỗ, buông dây nhanh |
| Animation (mô tả động tác) | X7 (tt_nt) | Giơ mảnh ngọc ra trước ngực rồi phóng |
| Animation (mô tả động tác) | X8 (ds_kd) | Chuỗi 3 đòn: chém dọc, chém ngang, chém dọc |
| Animation (mô tả động tác) | X9 (ds_rx) | Nhịp 1 xoay người vung 300°, nhịp 2 xoay ngược 300°, nhịp... |
| Animation (mô tả động tác) | X10 (ds_gi) | Thủ thế, đâm xiên liên tục, thu giáo về nhanh |
| Animation (mô tả động tác) | X11 (xt_cu) | Kéo căng cung, bắn |
| Animation (mô tả động tác) | X12 (xt_no) | Nâng nỏ ngang hông, bóp lẫy, giật nhẹ người |
| Animation (mô tả động tác) | X13 (xt_pc) | Vẩy tay phóng liên tiếp 3 lần |
| Animation (mô tả động tác) | X14 (ps_cc) | Lần chuỗi cườm, đưa tay ra trước (vẫn bước đi được) |
| Animation (mô tả động tác) | X15 (ps_ql) | Phẩy quạt, quạt lông rời tay bay ra |
| Animation (mô tả động tác) | X16 (ps_gt) | Giơ gậy chéo 45° lên trời hướng về địch; nhịp 3 hai tay g... |
| Animation (mô tả động tác) | X17 (ps_gt_t) | Gõ gậy thần xuống đất |
| VFX – Tụ lực | Y5 (tt_dk) | Lưỡi kiếm lóe sáng màu hành |
| VFX – Tụ lực | Y6 (tt_cg) | Đầu mũi tên sáng màu hành |
| VFX – Tụ lực | Y7 (tt_nt) | Mảnh ngọc tàn phiến sáng dần, vài hạt linh khí hút vào |
| VFX – Tụ lực | Y8 (ds_kd) | Hoa văn trống đồng sáng dọc lưỡi kiếm |
| VFX – Tụ lực | Y9 (ds_rx) | Vũ khí rực sáng, bụi bốc quanh chân |
| VFX – Tụ lực | Y10 (ds_gi) | Mũi giáo bừng sáng màu hành |
| VFX – Tụ lực | Y11 (xt_cu) | Hạt màu hành hút về đầu mũi tên |
| VFX – Tụ lực | Y12 (xt_no) | Lẫy nỏ phát sáng màu hành |
| VFX – Tụ lực | Y13 (xt_pc) | Kim sáng lóe giữa các ngón tay |
| VFX – Tụ lực | Y14 (ps_cc) | Hạt cườm lần lượt sáng, vòng năng lượng tụ trước tay tron... |
| VFX – Tụ lực | Y15 (ps_ql) | 3 quạt lông xoay quanh thân, lông vũ phát sáng |
| VFX – Tụ lực | Y16 (ps_gt) | Đầu gậy sáng theo hành, trên trời phía sau mục tiêu hiện ... |
| VFX – Tụ lực | Y17 (ps_gt_t) | Vòng nứt nhỏ hiện dưới chân quái trong 0.2s |
| VFX – Bùng nổ | Z5 (tt_dk) | Vệt chém hình cung màu hành, tóe tia nhỏ khi trúng |
| VFX – Bùng nổ | Z6 (tt_cg) | Mũi tên bay để vệt sáng mảnh, trúng thì tóe hạt |
| VFX – Bùng nổ | Z7 (tt_nt) | Viên linh khí bay có đuôi sáng, trúng thì vỡ vụn |
| VFX – Bùng nổ | Z8 (ds_kd) | Vệt chém hình nón màu hành, khựng hình nhẹ khi trúng |
| VFX – Bùng nổ | Z9 (ds_rx) | Sóng chấn hình quạt trên mặt đất, vết nứt, rung màn hình vừa |
| VFX – Bùng nổ | Z10 (ds_gi) | Vệt xé gió ngắn đâm thẳng, chớp sáng chỗ đâm |
| VFX – Bùng nổ | Z11 (xt_cu) | Mũi tên để vệt dài, trúng thì nổ tia nhỏ |
| VFX – Bùng nổ | Z12 (xt_no) | 5 mũi tên tỏa hình quạt, vệt ngắn |
| VFX – Bùng nổ | Z13 (xt_pc) | 3 tia kim mảnh, trúng thì lóe điểm sáng |
| VFX – Bùng nổ | Z14 (ps_cc) | Luồng sáng thẳng xuyên qua quái, dày ở gốc mỏng ở ngọn |
| VFX – Bùng nổ | Z15 (ps_ql) | Quạt xoay tròn bay đi về, để lại vệt lông vũ |
| VFX – Bùng nổ | Z16 (ps_gt) | Thiên thạch xả chéo 45° xuống mục tiêu, có đuôi theo hành |
| VFX – Bùng nổ | Z17 (ps_gt_t) | Gai đá trồi lên đâm mục tiêu |
| VFX – Tan biến | AA5 (tt_dk) | Vệt chém mờ dần trong 0.2s |
| VFX – Tan biến | AA6 (tt_cg) | Hạt sáng rơi xuống đất rồi tắt |
| VFX – Tan biến | AA7 (tt_nt) | Mảnh vỡ sáng mờ dần |
| VFX – Tan biến | AA8 (ds_kd) | Vệt chém tan thành hạt sáng |
| VFX – Tan biến | AA9 (ds_rx) | Bụi đất và vết nứt mờ dần trong 0.5s |
| VFX – Tan biến | AA10 (ds_gi) | Tắt nhanh |
| VFX – Tan biến | AA11 (xt_cu) | Đuôi vệt tan dần |
| VFX – Tan biến | AA12 (xt_no) | Mũi tên cắm xuống đất rồi mờ dần |
| VFX – Tan biến | AA13 (xt_pc) | Điểm sáng tắt nhanh |
| VFX – Tan biến | AA14 (ps_cc) | Luồng co lại thành sợi mảnh rồi tắt |
| VFX – Tan biến | AA15 (ps_ql) | Lông vũ rơi lả tả rồi tan |
| VFX – Tan biến | AA16 (ps_gt) | Chạm đất nổ theo chất liệu, mảnh vỡ tan thành hạt |
| VFX – Tan biến | AA17 (ps_gt_t) | Gai đá vỡ vụn, chìm xuống đất |
| Nhóm mục tiêu | AC5 (tt_dk) | Diện lớn |
| Nhóm mục tiêu | AC6 (tt_cg) | Diện nhỏ |
| Nhóm mục tiêu | AC7 (tt_nt) | Đơn |
| Nhóm mục tiêu | AC8 (ds_kd) | Diện lớn |
| Nhóm mục tiêu | AC9 (ds_rx) | Diện lớn |
| Nhóm mục tiêu | AC10 (ds_gi) | Diện nhỏ |
| Nhóm mục tiêu | AC11 (xt_cu) | Diện nhỏ |
| Nhóm mục tiêu | AC12 (xt_no) | Diện lớn |
| Nhóm mục tiêu | AC13 (xt_pc) | Đơn |
| Nhóm mục tiêu | AC14 (ps_cc) | Diện nhỏ |
| Nhóm mục tiêu | AC15 (ps_ql) | Diện nhỏ |
| Nhóm mục tiêu | AC16 (ps_gt) | Đơn |
| Nhóm mục tiêu | AC17 (ps_gt_t) | Đơn |
| Rộng đường (m) | J6 (tt_cg) | 0.3 |
| Rộng đường (m) | J7 (tt_nt) | 0.3 |
| Rộng đường (m) | J11 (xt_cu) | 0.3 |
| Rộng đường (m) | J13 (xt_pc) | 0.25 |
| Rộng đường (m) | J15 (ps_ql) | 0.8 |
| Rộng đường (m) | J16 (ps_gt) | 0.3 |
| Tốc độ đạn (m/s) | R6 (tt_cg) | 28 |
| Tốc độ đạn (m/s) | R11 (xt_cu) | 32 |
| Tốc độ đạn (m/s) | R12 (xt_no) | 26 |
| Tốc độ đạn (m/s) | R13 (xt_pc) | 35 |
| Tốc độ đạn (m/s) | R14 (ps_cc) | Tức thì |
| Di chuyển khi cast | M7 (tt_nt) | Có |
| Di chuyển khi cast | M16 (ps_gt) | Có |
| Hệ số sát thương mỗi đòn (% công) | T8 (ds_kd) | 0.25 |
| Hệ số sát thương mỗi đòn (% công) | T9 (ds_rx) | 0.22 |
| Hệ số sát thương mỗi đòn (% công) | T10 (ds_gi) | 0.3 |
| Hệ số sát thương mỗi đòn (% công) | T11 (xt_cu) | 0.41 |
| Hệ số sát thương mỗi đòn (% công) | T12 (xt_no) | 0.2 |
| Hệ số sát thương mỗi đòn (% công) | T14 (ps_cc) | 0.65 |
| Hệ số sát thương mỗi đòn (% công) | T15 (ps_ql) | 0.13 |
| Cast (s) | L9 (ds_rx) | 0.35 |

## Sheet “Vũ khí phụ”

Không có ô trống.

### Ô vàng chờ xác nhận (gom theo cột)

| Cột | Ô | Giá trị nháp |
|---|---|---|
| Mặt mạnh (tối đa 2 trong 4) | AC5 (ds_dg) | Sát thương, Tầm (áp sát) |
| Mặt mạnh (tối đa 2 trong 4) | AC6 (ds_kh) | An toàn |
| Mặt mạnh (tối đa 2 trong 4) | AC7 (ds_tv) | Diện tích, An toàn |
| Mặt mạnh (tối đa 2 trong 4) | AC8 (xt_pt) | Diện tích, Tầm |
| Mặt mạnh (tối đa 2 trong 4) | AC9 (xt_lc) | Sát thương, Diện tích |
| Mặt mạnh (tối đa 2 trong 4) | AC10 (xt_at) | An toàn |
| Mặt mạnh (tối đa 2 trong 4) | AC11 (ps_qb) | Diện tích, An toàn |
| Mặt mạnh (tối đa 2 trong 4) | AC12 (ps_bu) | An toàn |
| Mặt mạnh (tối đa 2 trong 4) | AC13 (ps_mt) | Sát thương, Diện tích |
| Khống chế cứng | AB5 (ds_dg) | Không |
| Khống chế cứng | AB6 (ds_kh) | Không |
| Khống chế cứng | AB7 (ds_tv) | Không |
| Khống chế cứng | AB8 (xt_pt) | Có (trói 1 mục tiêu) |
| Khống chế cứng | AB9 (xt_lc) | Không |
| Khống chế cứng | AB10 (xt_at) | Không |
| Khống chế cứng | AB11 (ps_qb) | Có (choáng 1s) |
| Khống chế cứng | AB12 (ps_bu) | Không |
| Khống chế cứng | AB13 (ps_mt) | Không |
| Loại sát thương | O5 (ds_dg) | Vật lý |
| Loại sát thương | O8 (xt_pt) | Vật lý |
| Loại sát thương | O9 (xt_lc) | Vật lý |
| Loại sát thương | O11 (ps_qb) | Phép |
| Loại sát thương | O12 (ps_bu) | Phép |
| Loại sát thương | O13 (ps_mt) | Phép |
| Animation (mô tả động tác) | V5 (ds_dg) | Lướt nhanh tới, đâm 2 nhát chéo |
| Animation (mô tả động tác) | V6 (ds_kh) | Giơ khiên đồng trước ngực |
| Animation (mô tả động tác) | V7 (ds_tv) | Nâng tù và lên miệng thổi, ngửa người |
| Animation (mô tả động tác) | V8 (xt_pt) | Phóng mạnh một tay |
| Animation (mô tả động tác) | V9 (xt_lc) | Tung lôi châu từ dưới lên |
| Animation (mô tả động tác) | V10 (xt_at) | Kéo áo tơi lá trùm người |
| Animation (mô tả động tác) | V11 (ps_qb) | Mở quả bầu, chĩa miệng bầu ra trước |
| Animation (mô tả động tác) | V12 (ps_bu) | Kẹp lá bùa giữa 2 ngón, phẩy |
| Animation (mô tả động tác) | V13 (ps_mt) | Úp lòng bàn tay xuống đất |
| VFX – Tụ lực | W5 (ds_dg) | Thân nhân vật kéo bóng mờ |
| VFX – Tụ lực | W6 (ds_kh) | Hoa văn trống đồng hiện sáng trên mặt khiên |
| VFX – Tụ lực | W7 (ds_tv) | Hơi thở tụ thành ánh sáng ở miệng tù và |
| VFX – Tụ lực | W8 (xt_pt) | Phi tiễn sáng trong tay |
| VFX – Tụ lực | W9 (xt_lc) | Viên châu lóe tia điện nhỏ |
| VFX – Tụ lực | W10 (xt_at) | Lá cọ xào xạc bay quanh người |
| VFX – Tụ lực | W11 (ps_qb) | Xoáy gió nhỏ ở miệng bầu |
| VFX – Tụ lực | W12 (ps_bu) | Lá bùa cháy sáng chữ Nôm |
| VFX – Tụ lực | W13 (ps_mt) | Hình nhân rơm buộc dây đỏ dán bùa cắm dưới chân, người ch... |
| VFX – Bùng nổ | X5 (ds_dg) | 2 vệt đâm chéo màu hành |
| VFX – Bùng nổ | X6 (ds_kh) | 3 tấm khiên đồng bán trong suốt xoay quanh thân; quái đán... |
| VFX – Bùng nổ | X7 (ds_tv) | Sóng âm vòng tròn lan rộng, quái bị kéo về để vệt bụi |
| VFX – Bùng nổ | X8 (xt_pt) | Phi tiễn xoay quanh mục tiêu, dây sáng nối tới các quái đ... |
| VFX – Bùng nổ | X9 (xt_lc) | Nảy 2 lần tóe tia lửa, nổ thành cầu sét tròn |
| VFX – Bùng nổ | X10 (xt_at) | Nhân vật mờ thành bóng xanh trong suốt |
| VFX – Bùng nổ | X11 (ps_qb) | Xoáy lớn kéo quái về, vệt khí hút |
| VFX – Bùng nổ | X12 (ps_bu) | Tan thành khói, hiện ra ở điểm đến kèm nổ nhỏ |
| VFX – Bùng nổ | X13 (ps_mt) | Khi kích: hình nhân bốc cháy màu hành, nổ tung thành sóng... |
| VFX – Tan biến | Y5 (ds_dg) | Bóng mờ tan dần |
| VFX – Tan biến | Y6 (ds_kh) | Khiên vỡ thành mảnh đồng rồi tan |
| VFX – Tan biến | Y7 (ds_tv) | Vòng sóng nhạt dần |
| VFX – Tan biến | Y8 (xt_pt) | Dây sáng đứt, phi tiễn rơi xuống |
| VFX – Tan biến | Y9 (xt_lc) | Tia điện tỏa ra rồi tắt |
| VFX – Tan biến | Y10 (xt_at) | Lá rơi xuống khi lộ diện |
| VFX – Tan biến | Y11 (ps_qb) | Xoáy thu nhỏ chui vào bầu, đậy nắp |
| VFX – Tan biến | Y12 (ps_bu) | Tàn giấy bùa bay lả tả |
| VFX – Tan biến | Y13 (ps_mt) | Hết giờ: hình nhân cháy thành tro rồi biến mất |
| MP tốn (gốc, tại Tụ Khí) | AD5 (ds_dg) | 8 |
| MP tốn (gốc, tại Tụ Khí) | AD6 (ds_kh) | 12 |
| MP tốn (gốc, tại Tụ Khí) | AD7 (ds_tv) | 12 |
| MP tốn (gốc, tại Tụ Khí) | AD8 (xt_pt) | 16 |
| MP tốn (gốc, tại Tụ Khí) | AD9 (xt_lc) | 14 |
| MP tốn (gốc, tại Tụ Khí) | AD10 (xt_at) | 14 |
| MP tốn (gốc, tại Tụ Khí) | AD11 (ps_qb) | 22 |
| MP tốn (gốc, tại Tụ Khí) | AD12 (ps_bu) | 10 |
| MP tốn (gốc, tại Tụ Khí) | AD13 (ps_mt) | 20 |
| Nhóm mục tiêu | AA5 (ds_dg) | Đơn |
| Nhóm mục tiêu | AA6 (ds_kh) | — |
| Nhóm mục tiêu | AA7 (ds_tv) | Diện lớn |
| Nhóm mục tiêu | AA8 (xt_pt) | Diện lớn |
| Nhóm mục tiêu | AA9 (xt_lc) | Diện lớn |
| Nhóm mục tiêu | AA10 (xt_at) | — |
| Nhóm mục tiêu | AA11 (ps_qb) | Diện lớn |
| Nhóm mục tiêu | AA12 (ps_bu) | Diện nhỏ |
| Nhóm mục tiêu | AA13 (ps_mt) | Diện lớn |
| Cast (s) | H7 (ds_tv) | 0.3 |
| Cast (s) | H8 (xt_pt) | 0.1 |
| Cast (s) | H9 (xt_lc) | 0.2 |
| Cast (s) | H11 (ps_qb) | 0.3 |
| Cast (s) | H13 (ps_mt) | 0.3 |
| Mô tả cơ chế | D10 (xt_at) | Tàng hình: quái mất mục tiêu. Kích hoạt thì tự dừng đánh ... |
| Mô tả cơ chế | D11 (ps_qb) | Mở quả bầu, hút quái con về phía bản thân; khi tới nơi qu... |
| Hệ số sát thương mỗi đòn (% công) | M11 (ps_qb) | 0.3 |
| Số đòn | N11 (ps_qb) | 1 |
| Tỷ lệ kích hoạt hiệu ứng hành | P11 (ps_qb) | 1 |
| Buff / debuff đi kèm | Q11 (ps_qb) | Choáng 1s sau khi hút (tinh anh, boss không bị hút) |

## Sheet “Hiệu ứng hành”

Không có ô trống.

### Ô vàng chờ xác nhận (gom theo cột)

| Cột | Ô | Giá trị nháp |
|---|---|---|
| VFX trên mục tiêu | M5 (kim) | Vết nứt kim loại vàng trắng bao quanh giáp quái, lấp lánh |
| VFX trên mục tiêu | M6 (moc) | Bọt khí xanh lá bốc lên, gân lá độc lan trên thân quái |
| VFX trên mục tiêu | M7 (thuy) | Lớp sương băng lam phủ chân quái, hạt băng rơi |
| VFX trên mục tiêu | M8 (hoa) | 1–3 ấn lửa hình hoa văn trống đồng xoay trên đầu quái; đủ... |
| VFX trên mục tiêu | M9 (tho) | Đá vàng đất bám chặt quanh chân, bụi đất bay |
| Icon trạng thái | N5 (kim) | Khiên vỡ màu vàng |
| Icon trạng thái | N6 (moc) | Giọt độc xanh lá |
| Icon trạng thái | N7 (thuy) | Bông tuyết lam |
| Icon trạng thái | N8 (hoa) | Ngọn lửa đỏ kèm số ấn |
| Icon trạng thái | N9 (tho) | Bàn chân bị đá giữ |
| Boss, tinh anh: % thời gian còn lại | L7 (thuy) | Tinh anh, boss: 50% thời gian |
| Boss, tinh anh: % thời gian còn lại | L9 (tho) | Tinh anh: 100% / 50% / 25% rồi miễn nhiễm 5s. Boss: không... |
| Mô tả | C8 (hoa) | Lần kích hoạt đầu (35% với đánh thường) gắn ấn 1; 2 đòn đ... |
