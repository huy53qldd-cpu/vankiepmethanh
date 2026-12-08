# Phiên 16, góp ý lượt 1

Đã gửi 2026-12-08 trong cùng cuộc trò chuyện (https://gemini.google.com/app/7a7c579c7298d480).

=====

Đã chạy thử trong game: Mộc, Thủy, Hỏa, Thổ rất đẹp, đúng màu, đuôi liền, mảnh vỡ tốt. Giữ nguyên các phần đó. Chỉ sửa 2 lỗi trong nhánh hiện có:

1. Hành Kim cháy thành cục trắng kem khi có bloom, không ra màu vàng kim. Lý do: primary #f4e3a8 quá sáng, gần bằng glow. Hãy xử lý chung theo độ sáng, KHÔNG viết riêng cho tên hành: khi primary rất sáng (độ sáng linear trên khoảng 0,6) thì kéo màu thân viên, đuôi và hạt về phía secondary (Kim: #d9a441) tới khi thân là vàng kim ấm rõ ràng, chỉ lõi nhỏ ở tâm còn kem sáng. Tính một lần lúc create, đưa vào uniform uPrimary. Bốn hành kia phải giữ y như bây giờ.

2. Nhịp fade: đuôi đứt khỏi điểm trúng. Game dời ctx.origin tới chỗ trúng rồi gọi release ngay trong cùng khung hình, nên đoạn bay cuối (khoảng 0,4 m) chưa được ghi vào quỹ đạo. Khi vào fade, hãy thêm ctx.origin vào quỹ đạo trước (kể cả khi nhịp burst chưa kịp update lần nào), rồi mới thu đuôi: đầu đuôi nằm đúng điểm trúng, chót đuôi chạy dần về đầu. Hiện chót và đầu nhìn như một vệt nhạt đứng riêng phía sau; hãy thu nhanh hơn, xong trong khoảng 45% nhịp fade.

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ, trong một khối code, dòng đầu là đường dẫn. Vẫn không dùng backtick, comment chỉ dùng //.
