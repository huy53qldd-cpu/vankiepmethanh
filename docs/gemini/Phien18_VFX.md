# GEMINI – PHIÊN 18: vũ khí ngọc, vận linh khí rồi tung chưởng

> HUY yêu cầu 2026-12-08. Gửi tiếp trong cuộc trò chuyện phiên 16 (https://gemini.google.com/app/7a7c579c7298d480), model 4 Neon. Phần dưới `=====` là nội dung gửi đi.

=====
Chỉ cần mã nguồn dạng văn bản (JavaScript, GLSL), không tạo ảnh hay video. Mọi quy tắc của đơn hàng đầu cuộc trò chuyện này giữ nguyên: hợp đồng giao diện, không backtick, comment chỉ dùng //, colorspace_fragment, màu lấy từ ctx.palette, không tím, chống cháy trắng vì bloom.

PHIÊN 18: làm lại đòn đánh của vũ khí ngọc. Nhân vật giờ là một pháp sư thần bí: tay trái giữ mảnh ngọc, linh khí từ ngọc chạy qua cánh tay trái, qua ngực, sang cánh tay phải; bàn tay phải sáng lên một thoáng, rồi tung chưởng, một quả cầu bay ra như sao chổi. Quả cầu vừa rời tay thì bàn tay tắt sáng NGAY. Nhịp 1 và 2 như vậy. Nhịp 3 vận lâu hơn, linh khí chạy qua cả hai tay, hai tay cùng đẩy ra, quả cầu sáng hơn.

Cần 4 hiệu ứng:

1. src/vfx/effects/dan_khi.js (id 'dan_khi', DUY TRÌ và BÁM): dòng linh khí chạy trên cánh tay.
- Game tự di chuyển ctx.origin mỗi khung dọc theo cánh tay, quãng đường khoảng 1,9 m trong 150 ms (nhịp 3: khoảng 380 ms), tức tới 25 cm mỗi khung hình, có gấp khúc ở khuỷu tay. Hiệu ứng vẽ một đốm sáng ở đầu và một dải sáng mềm đi qua các vị trí origin đã qua (tối đa khoảng 0,6 m gần nhất), bo mượt chỗ gấp, quay về camera, rộng khoảng 1 * radius, thon và mờ về đuôi. Cảm giác: mạch linh khí phát sáng dưới da, không phải tia laser.
- Origin đứng yên thì đuôi tự thu về đầu trong khoảng 80 ms.
- ctx.radius = 0,07 m. timing 20 / 400 / 60 ms. Trong fade tắt hẳn. Tối đa 2 bản cùng lúc. Tối đa 2 draw call, không hạt: budget { low: 0, mid: 0, high: 0 }.

2. src/vfx/effects/sang_tay.js (id 'sang_tay', DUY TRÌ và BÁM): bàn tay sáng lên.
- ctx.origin = tâm bàn tay, ctx.direction = hướng từ cổ tay ra đầu ngón tay (KHÔNG nằm ngang, thường chếch lên), cả hai đổi mỗi khung. ctx.radius = 0,09 m (nửa chiều dài bàn tay).
- Quầng sáng mềm ôm hình bàn tay (thuôn theo direction), làm bàn tay trông như tự phát sáng màu hành: vẫn phải thấy được bàn tay, không thành quả bóng sáng che mất tay. Quầng ngoài tới khoảng 2,2 * radius.
- charge 60 ms: sáng vọt lên. burst: giữ, rung nhẹ như năng lượng bị nén. fade 40 ms: TẮT NGAY, không để lại gì.
- 1 draw call, không hạt, budget 0.

3. src/vfx/effects/tt_nt_attack.js (sửa lại): quả cầu như SAO CHỔI.
- charge (nay khoảng 80 ms, chỉ là lúc chưởng đang đẩy ra): quả cầu tụ rất nhanh ngay trước lòng bàn tay, không còn hạt hút vào.
- burst: đầu là quả cầu tròn sáng rõ khối, màu hành; đuôi sao chổi dài khoảng 14 * radius, gốc ôm lấy quả cầu, thuôn nhọn, có vài sợi sáng mảnh chạy dọc. Rơi lại dọc đường bay là bụi sáng mịn, mỗi hạt sống CỰC NGẮN (120–180 ms), gần như đứng yên tại chỗ rồi tắt. Đuôi vẫn không dài hơn quãng đường đã bay.
- fade: giữ ý cũ nhưng gọn: cầu vỡ thành ít mảnh và bụi sáng, tắt nhanh.
- ctx.radius 0,15. budget { low: 8, mid: 16, high: 28 }, tối đa 3 draw call. Bay 25 m/s, tối đa 10 m.

4. src/vfx/effects/tt_nt_attack3.js (id 'tt_nt_attack3'): quả cầu nhịp 3. Import tt_nt_attack.js và gọi create(ctx, opts) với opts riêng, không chép lại code.
- ctx.radius 0,1875. charge khoảng 250 ms: quả cầu lớn dần giữa hai lòng bàn tay và SÁNG LÊN rõ rệt, sáng nhất ngay trước khi bắn, nhưng vẫn ra màu hành chứ không trắng bệt.
- burst: sáng hơn, đuôi dài hơn (khoảng 22 * radius), bụi nhiều hơn một chút trong cùng budget.

Shader: thêm hoặc sửa trong src/vfx/shaders/linh_khi_shader.js (hao_quang_ngoc không dùng file này).

Trả về code ĐẦY ĐỦ của cả 5 file, mỗi file MỘT khối code, dòng đầu là comment ghi đường dẫn. Sau đó mô tả ngắn và câu hỏi nếu có.
