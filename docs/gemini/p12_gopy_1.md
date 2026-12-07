Đã chạy thử trong game. hieu_ung_moc, hieu_ung_hoa, hoa_an_no ĐẠT, giữ nguyên, không gửi lại.
Cần sửa 2 file hieu_ung_tho.js và hieu_ung_thuy.js, cùng một lỗi: khối đá / tinh thể quá nhỏ và nằm sát chân nên bị thân quái che gần hết, nhất là con hổ (nhìn từ camera chéo trên cao chỉ thấy vài mẩu vụn).

Số đo thật của con hổ: thân dài 2,2 m theo ctx.direction (từ -1,1 tới +1,1 m), rộng 0,7 m, bụng cao 0,35 m, lưng cao 0,95 m, radius = 0,55, range = 1,1. Con cây: thân trụ, tán rộng 1,5 m ở trên, radius = 0,55, range = 2,4.

Sửa ở CẢ HAI file:
1. Xếp khối theo HÌNH BẦU DỤC xoay theo ctx.direction (đọc lại mỗi khung, góc = atan2): nếu range < radius * 3 (quái bốn chân) thì bán trục dọc = radius * 1,9, bán trục ngang = radius * 1,25; còn lại thì tròn, bán kính = radius * 1,35. Khối phải LÒI RA NGOÀI bóng thân quái khi nhìn từ trên xuống.
2. To hơn hẳn, tính theo kích thước THẬT sau khi nhân scale (khối gốc của bạn có đường kính khoảng 1). Với radius 0,55: đá Thổ cao 0,7–1,0 m, rộng 0,42–0,6 m; tinh thể băng cao 0,7–1,1 m, rộng 0,24–0,34 m. Boss radius 1,2 thì to khoảng 1,7 lần. Đáy khối chạm đất, không lơ lửng.
3. Ưu tiên phía camera (+X +Z): có ít nhất 3 khối ở nửa phía đó. Khối phía camera thấp hơn (khoảng 75%) để không che kín thân quái.

Riêng hieu_ung_tho: đá đang cùng màu với nền gạch nâu vàng nên chìm. Mặt trên sáng hẳn (primary pha 45% glow, gần màu đá sa thạch nhạt), mặt bên tối hẳn (dark), chân đá có khe sáng vàng rõ. Đá nghiêng chụm VÀO trong như hàm kẹp. Thêm bụi đất màu sáng hơn nền lúc trồi lên.
Riêng hieu_ung_thuy: mặt sáng của tinh thể gần trắng xanh, mặt tối xanh lam đậm. Bông tuyết giảm một nửa số lượng (mức cao 12), to gấp rưỡi. Sương sát đất rõ hơn một chút (alpha khoảng 0,35).

Giữ nguyên mọi quy tắc cũ (không backtick, mỗi file dưới 230 dòng, budget, tối đa 3 draw call, không tím, dispose đủ). Trả về code ĐẦY ĐỦ 2 file, mỗi file một khối code, dòng đầu là comment đường dẫn.
