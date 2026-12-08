# Phiên 15b: mũi tên nhịp 3 của cung gỗ có đuôi sáng dài hơn (`tt_cg_attack3`)

HUY yêu cầu 2026-12-08. Gửi tiếp trong cuộc trò chuyện phiên 15 (https://gemini.google.com/app/9cf240d07bf66eec), model 4 Neon.

=====
Chỉ cần mã nguồn dạng văn bản (JavaScript, Three.js), không tạo ảnh hay video.

Mũi tên tt_cg_attack của bạn đang chạy tốt trong game. Cần thêm một hiệu ứng mới: tt_cg_attack3, mũi tên của nhịp 3 (kéo căng giữ lâu, sát thương lớn). Yêu cầu của chủ dự án: "mũi tên có đuôi sáng dài hơn".

Thông số thật trong game bây giờ: ctx.radius = 0,105 (nhịp 1, 2) và 0,131 (nhịp 3). Nhịp 3: charge khoảng 500 ms (người chơi ghì dây), bay 28 m/s, tối đa 11 m, fade 250 ms.

tt_cg_attack3 khác tt_cg_attack ở:
- Vệt sáng dài tối đa 50 * radius (khoảng 6,5 m; mũi tên thường là 22 * radius), đầu vệt rộng khoảng 1,7 * radius, thon dần và mờ dần về đuôi, vẫn mảnh và sắc, không thành dải băng. Vẫn không mọc ngược ra sau cung.
- Trong fade, vệt dài phải tan mượt, có thể lâu hơn một chút nhưng hết trong nhịp fade.
- Khi charge, đầu tên sáng dần rõ hơn mũi tên thường, sáng nhất lúc sắp buông. Không che mặt nhân vật.
- Thân tên, màu theo hành, số hạt tối đa (low 8, mid 16, high 28), số draw call: giữ như cũ. Không dùng màu tím.

Cách làm: KHÔNG chép lại cả file. Để create của tt_cg_attack nhận thêm tham số thứ hai tùy chọn, create(ctx, opts = {}); không truyền opts thì mũi tên thường phải giống hệt hiện nay. File mới src/vfx/effects/tt_cg_attack3.js import tt_cg_attack.js và gọi create với opts riêng. Giữ giao diện export default { id, budget, create(ctx) }. Không sửa file shader trừ khi thật cần.

Trả về:
1. Danh sách thay thế cho src/vfx/effects/tt_cg_attack.js: mỗi chỗ gồm một khối code CŨ (chép đúng nguyên văn, chỉ xuất hiện một lần trong file) và ngay sau đó một khối code MỚI. Khối cũ và mới luôn đi theo cặp.
2. Một khối code cuối cùng: toàn bộ file src/vfx/effects/tt_cg_attack3.js.
Không dùng dấu backtick trong code, comment chỉ dùng //.
