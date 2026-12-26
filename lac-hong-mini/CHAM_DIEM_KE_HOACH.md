# Chấm điểm kế hoạch bản chibi

Ngày chấm: 2026-12-25. Bản được chấm: [KE_HOACH.md](KE_HOACH.md), bản 1.

Kế hoạch do Claude viết và Claude cũng là người chấm. Để không tự khen, mọi điểm cộng và điểm trừ đều kèm số đo hoặc ảnh chụp.

## 1. Kết quả: 54/100, chưa duyệt

Hướng đi đúng, nhưng kế hoạch nhìn bản hiện tại quá lạc quan và bỏ trống những chỗ khó nhất.

**Chặng 0 làm được ngay. Muốn vào Chặng 1 phải sửa xong 7 chỗ ở mục 3.**

Đã kiểm bằng:

- 2.550 trận do máy tự chơi: 1.800 trận đúng luật hiện tại, 750 trận trên bản sao để thử cách sửa.
- Bộ xương nhân vật và hiệu ứng thật của game chính, thử ngay trong trình duyệt.
- Giao diện ở 5 cỡ màn hình.

Chưa kiểm được: độ mượt trên iPhone thật, âm thanh, cảm giác của người chơi thật. Máy tự chơi nhìn thấy mọi viên đạn và không lỡ tay, nên **người thật sẽ thấy khó hơn** các con số dưới đây.

## 2. Bảng điểm

| Ghế chấm | Điểm /10 | Trọng số | Lý do chính |
|---|---|---|---|
| Thiết kế trận đấu | 6,5 | 15 | Lối chơi có chiều sâu thật. Long Khí, hợp kích, tiền nâng cấp chưa có con số nào |
| Mỹ thuật | 6 | 15 | Phong cách rõ, nhất quán. Đặt chuẩn nhìn hình ở 80 điểm ảnh, trong khi trên iPhone nhân vật chỉ cao 56 |
| Chiêu và hiệu ứng | 7,5 | 15 | Công thức 5 nhịp tốt, hiệu ứng có sẵn dùng lại được. Luật màu tự mâu thuẫn |
| Nhân vật, động tác | 4 | 10 | Ghi là dùng lại được cách cũ, thử thì tay rời cán và cán xuyên đầu |
| Độ khó, cân bằng | 3,5 | 10 | Kết luận rút từ 12 trận mỗi nhóm |
| Giao diện, điện thoại | 5 | 10 | Chọn cầm dọc là đúng. Không có bản vẽ màn hình, không có phần dạy chơi |
| Kỹ thuật | 6 | 10 | Tách riêng và đưa số liệu ra JSON là đúng. Chưa tính bộ nhớ hình và hạn chế của iPhone |
| Kiểm thử | 3 | 7 | Không có phần này. Câu "chạy ổn, không lỗi" là sai |
| Sản xuất | 5 | 5 | Có điểm dừng sau mỗi chặng. Đếm thiếu ít nhất 64 hình |
| Âm thanh | 4 | 3 | Chỉ một dòng, chưa có nguồn tiếng nào |
| **Tổng** | | **100** | **54/100** |

## 3. Bảy lỗi chặn

### 3.1. Đòn quái lẫn vào mọi thứ khác

- Đạn của quái và trùm gây **67% lượng máu mất**, kết liễu **58% số trận thua**. Kế hoạch không nói gì về cỡ và hình của viên đạn.
- Trên iPhone, lõi viên đạn rộng 7 điểm ảnh, tròn, phát sáng, gần giống hệt hạt linh khí phải nhặt.
- Kế hoạch dành màu đỏ cam cho đòn quái, nhưng mệnh Hỏa, Thiên Phạt và Hồng Bàng Cung cũng đỏ cam. Độ cách màu chỉ 8 tới 9; dưới 10 là dễ lẫn, từ 20 trở lên mới tách rõ.
- Người mù màu lục nhìn đạn quái và chiêu mệnh Thổ gần như cùng một màu.

![Đạn quái giống hạt linh khí](anh-kiem/1_dan_quai_giong_linh_khi.jpg)

*Ảnh 1. Cọc 8, cầm dọc. Hai chấm đỏ là đạn, ba chấm vàng là linh khí.*

![Vùng báo đòn của trùm và chiêu mệnh Hỏa cùng màu](anh-kiem/2_trum_man_ngang.jpg)

*Ảnh 2. Hình quạt là đòn của trùm, hình tròn là chiêu của mình. Cùng một màu cam.*

**Sửa:** đòn quái dùng hồng tím `#e0119d`, viền trắng, hình nhọn, lõi từ 14 điểm ảnh, luôn vẽ trên cùng. Màu này cách mọi màu chính của năm mệnh từ 37 trở lên và tách rõ trên cả 20 nền map. Người mù màu đỏ vẫn có thể lẫn với xanh đậm của mệnh Thủy, nên phải có thêm viền trắng và hình nhọn, không dựa vào mỗi màu.

### 3.2. Nhân vật quá nhỏ để thấy mặt

- iPhone cầm dọc: nhân vật cao 56 điểm ảnh, đầu chibi cao 22, tức khoảng 3,6 mm. Năm nét mặt vẽ ra sẽ không ai thấy trong trận.

**Sửa:** ở Chặng 0, đặt hình vào đúng cảnh trận, đúng cỡ điện thoại rồi mới chọn kiểu. Thử kéo gần 1,4 lần để nhân vật cao khoảng 80. Trong trận chỉ cần 2 nét mặt (thường, đau), đủ 5 nét để dành cho làng và hội thoại.

### 3.3. Tay cầm vũ khí: phép thử đầu tiên đã hỏng

- Tôi co bộ xương hiện có thành dáng 2,5 đầu rồi chạy động tác rìu, giáo, gậy. Lòng bàn tay lệch cán tối đa **10 tới 14 cm**, dáng thường chỉ 1,6 cm. Bộ giữ tay hiện có viết cho dáng thường, nên với chibi phải làm lại.
- Với rìu, cán xuyên qua đầu ở 17% số khung hình, tay chìm trong đầu ở 21%.
- Cuối trận nhân vật ra **5,7 chiêu mỗi giây**. Luật 17/12 của HUY đòi tay vung tới đúng điểm rồi chiêu mới bay ra. Tay không thể vung kịp cho cả bốn món.
- Kế hoạch không nói lúc có bốn món thì tay cầm món nào.

![Dáng thường ở trên, dáng chibi ở dưới](anh-kiem/4_chibi_cam_vu_khi.jpg)

*Ảnh 4. Trên là dáng thường, dưới là dáng chibi. Tay che kín mặt khi giơ rìu, cán gậy xuyên qua cằm.*

**Sửa:** tay chỉ cầm món của nghề (kiếm, cung, gậy) và theo đúng luật. Ba món còn lại bay quanh người như pháp bảo, tự ra chiêu. Từ 14 kiểu cầm còn 3. Việc này đụng luật của HUY nên phải HUY gật.

### 3.4. Số cân bằng lấy từ quá ít trận

Thắng 2/12 trận nghĩa là tỉ lệ thật nằm đâu đó giữa 5% và 45%, không kết luận được gì. Câu "Xạ tiễn và Pháp sư thua cả 8 trận" cũng chỉ là xui: đo lại 100 trận mỗi nghề thì thắng 22% và 20%.

| | Kế hoạch ghi | Đo lại, 300 trận mỗi nhóm | Thử tối đa 12 viên đạn cùng bay | Mục tiêu trong kế hoạch |
|---|---|---|---|---|
| Chơi khéo | 9/12 | 74% | 77% | 67 tới 83% |
| Chơi vụng | 2/12 | 27% | 38% | 33 tới 42% |

- **Đổi đúng một con số là đạt cả hai mục tiêu** (thử trên bản sao, 150 trận mỗi nhóm). Riêng Pháp sư chơi vụng vẫn chỉ 22%, phải giúp thêm.
- Cách chọn thẻ còn mạnh hơn cả tay nghề. Phản xạ chậm mà biết chọn thẻ để rèn thần binh thì thắng 80%, chọn bừa thì 23% (60 trận mỗi nhóm). Vậy phải làm nổi bật thẻ nào giúp rèn thần binh.
- Vũ khí mạnh nhất gấp 5,6 lần món yếu nhất ở cấp 1, gấp 4,3 lần ở cấp 3. Kế hoạch đòi dưới 2.
- Đã thử và **không ăn thua**: làm mượt số quái ở cọc 3 và cọc 7. Tỉ lệ thắng gần như không đổi, chỗ chết chỉ dời sang cọc 5.

### 3.5. Đếm thiếu khối lượng

- Kế hoạch ghi 108 hình. Tôi ước còn thiếu ít nhất 64: 37 biểu tượng vũ khí và món phụ, 9 hình cho làng, 6 món khung giao diện, 5 cảnh truyện, 3 chân dung, 2 cọc, 2 trang sổ. Tổng khoảng **172 hình, chưa tính vẽ lại**.
- Duyệt theo lô 5 hình thì HUY phải duyệt khoảng **35 lượt**. Kế hoạch không ghi điều này.
- 5 lượt dựng miễn phí mỗi ngày của Tencent đang dùng chung với quái của game chính.

**Sửa:** làm bản gọn trước, xem mục 8.

### 3.6. Không có kiểm thử, tiêu chí "xong" không đo được

- "Chạy ổn, không lỗi" là sai. Tôi tìm thấy 11 lỗi mới (mục 6), có lỗi hiện ngay giây đầu của Hồi 2.
- "HUY muốn chơi lại" không đo được. HUY là người làm ra game nên không thể là người chơi thử duy nhất.

**Sửa:** dùng bảng kiểm thử ở mục 7.

### 3.7. Chặng 1 gánh sáu thứ chưa biết cùng lúc

- Khung vẽ mới, gắn xương chibi, dùng lại hiệu ứng, âm thanh, tách số liệu, iPhone. Nếu kết quả xấu thì không biết hỏng ở đâu.
- Nhân vật thử là Pháp sư, và ba chiêu thử không có món chém gần nào. Phần khó nhất bị đẩy về cuối.

**Sửa:** chia thành bốn phép thử nhỏ, xem mục 8.

## 4. Điểm trừ nhỏ hơn

- **Tự mâu thuẫn:** mục 1 đòi mỗi lần lên cấp phải khác về hình, mục 5 chỉ có hình mới ở cấp 1, 3, 5.
- **"8 phút" chưa tính lúc chọn thẻ:** đồng hồ trận thắng là 7,3 phút, nhưng game dừng 44 lần để chọn thẻ, hơn nửa số lần cách lần trước chưa tới 5 giây. Mỗi lần nghĩ 5 giây thì một trận thật là 11 phút.
- **Phần mới chưa có số:** Long Khí bao lâu thì đầy, thợ rèn giá bao nhiêu. Hợp kích mới nêu 2 trong 6 cặp. Tính nết quái mới nêu 4 kiểu cho 20 loài.
- **Đường lùi tốn bộ nhớ:** chụp hết chiêu thành dải hình cỡ 512 thì chiếm khoảng 940 MB khi mở ra. Chỉ nạp 4 món đang dùng thì còn khoảng 67 MB.
- **iPhone tiết kiệm pin:** [Safari khóa ở 30 khung hình mỗi giây](https://bugs.webkit.org/show_bug.cgi?id=215745). Lúc đo độ mượt phải tắt chế độ này.
- **Mất tiến trình:** Safari có thể [xóa dữ liệu lưu của trang sau 7 ngày không mở](https://groups.google.com/g/tiddlywiki/c/-SX3TiRPVaY/m/Bd39oeP7AgAJ). Làng và nâng cấp vĩnh viễn cần một mã để lưu và khôi phục.
- **Âm thanh:** tôi tìm chưa ra tiếng đàn bầu miễn phí loại CC0. Đường lùi là tạo tiếng bằng code như hiện nay.
- **Giấy phép Tencent:** [một nguồn tin](https://www.i-scoop.eu/tencent-hy3d-3-6/) nói người dùng sở hữu model tạo ra, nhưng tôi chưa đọc được điều khoản gốc. Phải xác nhận trước khi công khai.
- **Chưa sao lưu:** thư mục `lac-hong-mini/` chưa đưa lên GitHub nên máy nhà chưa có. Repo đang công khai, đưa lên là công khai luôn hình vẽ.
- **Phình quá ý ban đầu:** HUY muốn một game vui vui để giải trí, kế hoạch lại thành một game lớn thứ hai.

## 5. Những thứ đáng giữ

- **Hiệu ứng của Gemini dùng lại được.** Đây là câu "chưa biết" lớn nhất của kế hoạch, nay đã có lời đáp về phần đẹp. Đo 24 hiệu ứng, mỗi chiêu chỉ thêm 3 tới 25 lần vẽ, tức là nhẹ. Độ mượt trên iPhone vẫn phải đo.

![Hiệu ứng thật của Gemini trên nền map 2D](anh-kiem/5_hieu_ung_gemini_len_nen_2d.jpg)

*Ảnh 5. Hiệu ứng thật của game chính đặt lên nền map 2D, phóng gấp đôi so với trên iPhone.*

- **Không có mẹo lười để thắng.** Đứng yên 0/60 trận, chạy thẳng 5/60, chạy vòng tròn 4/60, chỉ chạy trốn 3/60.
- **Cầm dọc không bị thiệt.** Chơi khéo thắng 69% so với 74% khi cầm ngang, chơi vụng 38% so với 27%.
- **Ngũ hành công bằng.** Năm mệnh thắng từ 46% tới 57%, chưa thấy mệnh nào lệch rõ.
- **Có điểm dừng sau mỗi chặng**, và tách hẳn khỏi game chính.

## 6. Lỗi trong bản đang chơi được

| # | Mức | Lỗi | Bằng chứng |
|---|---|---|---|
| 1 | Nặng | Đạn quái giống hạt linh khí, chìm vào nền đỏ map 8 | Ảnh 1 |
| 2 | Nặng | Vùng báo đòn của trùm trùng màu chiêu mệnh Hỏa, lại bị vẽ dưới cùng | Ảnh 2 |
| 3 | Vừa | Hồi 2 mở đầu bằng "Dẫn Linh tầng -1" rồi "tầng 0" | [Ảnh 3](anh-kiem/3_hoi_2_tang_am.jpg), 300/300 trận |
| 4 | Vừa | "Chơi lại" ăn ngay cú chạm đầu tiên, lỡ tay là mất bảng kết quả | Bấm thử |
| 5 | Vừa | Cầm dọc: ô vũ khí đè thanh máu trùm, tên map dài đè tên trùm | Ảnh 1 |
| 6 | Vừa | Điện thoại cầm ngang: dòng dạy cách chơi bị ẩn | Mở thử |
| 7 | Vừa | Thắng rồi vẫn phải chọn trung bình 2,9 thẻ nâng cấp vô dụng | 301 trận thắng |
| 8 | Vừa | Cầm dọc: nút Dừng và Tắt tiếng cao 38 điểm ảnh, dễ bấm phải từ 44 | Đo thử |
| 9 | Nhẹ | Cầm ngang: tên trùm chữ to đè lên thanh máu trùm | Ảnh 2 |
| 10 | Nhẹ | Máy nhỏ cầm ngang phải cuộn mới thấy hết thẻ | Đo thử |
| 11 | Nhẹ | Tên chiêu trùm xóa mất tin hồi máu và tin khắc mệnh | Đọc mã |
| 12 | Nhẹ | Trùm map 10 mượn hình map 5 | Đã biết từ trước |

Nghi ngờ, cần iPhone thật để biết: chạm đúp nhanh có thể làm phóng to trang. Game chính từng bị lỗi này.

## 7. Kế hoạch kiểm thử đề xuất

| Kiểm gì | Cách kiểm | Đạt khi | Ai làm | Lúc nào |
|---|---|---|---|---|
| Độ khó | Máy tự chơi, ít nhất 300 trận mỗi nhóm | Khéo 67 tới 83%, vụng 33 tới 42%, không nghề nào lệch quá 10 điểm | Claude | Mỗi lần đổi số |
| Cân vũ khí | Đo từng món ở cấp 1, 3, 5 và thần binh | Mạnh nhất không quá 2 lần yếu nhất | Claude | Chặng 2, và mỗi lần thêm món |
| Đọc được đòn quái | Cho người lạ xem ảnh lúc đông nhất trong 2 giây, hỏi đâu là đạn | 4/5 người chỉ đúng | 5 người lạ | Chặng 0, 1 |
| Hiểu vì sao chết | Hỏi ngay sau khi thua | 4/5 người nói đúng thứ hạ mình | 5 người lạ | Chặng 1, 3 |
| Muốn chơi lại | Hết trận đầu thì để yên, không gợi ý | 3/5 người tự bấm chơi lại | 5 người lạ | Chặng 1, 3 |
| Tay cầm vũ khí | Đo lòng bàn tay tới cán ở mọi khung hình | Không quá 1,5 cm, cán không xuyên đầu | Claude | Mỗi động tác |
| Độ mượt | iPhone của HUY và một máy Android tầm trung, chơi liền 10 phút, cảnh 200 quái | Không dưới 45 khung hình mỗi giây, không nóng dần rồi giật | HUY chơi, Claude đọc số | Chặng 1, 3, 5 |
| Tiết kiệm pin | Bật chế độ nguồn điện thấp | Game chạy đúng tốc độ, chỉ kém mượt | HUY | Chặng 1 |
| Bị ngắt giữa trận | Có cuộc gọi, khóa máy, xoay máy, đổi ứng dụng | Tự tạm dừng, quay lại không mất trận | HUY | Chặng 1, 4 |
| Giao diện | 5 cỡ màn hình, cả dọc và ngang | Không gì đè nhau, chọn thẻ không phải cuộn, nút từ 44 điểm ảnh | Claude | Mỗi chặng |
| Dữ liệu lưu | Đóng mở lại, lên bản mới, bỏ 8 ngày không mở | Tiền và nâng cấp còn nguyên | Claude, HUY | Chặng 4 |

Máy tự chơi đang nằm ở thư mục tạm. Nếu HUY duyệt bản 2, tôi chuyển nó vào dự án để dùng lâu dài.

## 8. Đề xuất cho kế hoạch bản 2

1. **Vá bản hiện tại trước, chưa vẽ hình nào.** Sửa lỗi 1 tới 11, giới hạn 12 viên đạn, làm nổi thẻ giúp rèn thần binh. Rồi cho 5 người lạ chơi thử. Đây là cách rẻ nhất để biết game có vui không.
2. **Chặng 0, chốt gu.** Như cũ, thêm bước đặt hình vào cảnh trận đúng cỡ điện thoại.
3. **Chặng 1, bốn phép thử nhỏ:**

| Phép thử | Câu hỏi | Hỏng thì sao |
|---|---|---|
| 1a | Hiệu ứng Gemini trên nền 2D có đẹp không? | Đã trả lời: đẹp |
| 1b | iPhone của HUY vẽ nổi 200 quái cùng 4 chiêu lớn không? | Hạ mức hiệu ứng, vẫn giật thì chụp thành dải hình |
| 1c | Nhân vật chibi cầm kiếm, cầm gậy có chắc tay không? | Sửa 2 lần không xong thì chuyển sang cách B |
| 1d | Ba phút chơi đủ hình đủ tiếng có ai muốn chơi lại không? | Dừng, sửa, chưa làm thêm số lượng |

4. **Bản gọn (đề xuất).** 3 nhân vật (mỗi nghề một), 5 map, 10 quái, 1 trùm, đủ 14 chiêu, chưa có làng. Khoảng 38 hình nếu giữ biểu tượng vũ khí hiện có, so với 172. Dừng ở đây vẫn là một game chơi trọn.
5. **Mở rộng sau.** Làng, linh thú, Hồi 2 chỉ làm khi bản gọn có người muốn chơi tiếp.

Ba điều bản 2 sẽ cần HUY gật thêm: tay chỉ cầm món của nghề (mục 3.3), làm bản gọn trước, và có đưa thư mục này lên GitHub công khai hay không.
