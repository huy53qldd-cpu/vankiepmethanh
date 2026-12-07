Tốt hơn hẳn. song_chan, ho_tinh_gam, ho_xam_vo: ĐẠT, giữ nguyên. Chỉ còn sửa tinh_linh_cay_goi_re.js:

1. Màu: nền map thật là gạch nâu vàng sáng (khoảng 0x7a5730), sáng hơn nền trang thử, nên rễ 0x9a7448 bị trùng màu nền. Đổi sang tương phản cả với nền sáng lẫn nền tối: thân gỗ nâu đen ngả lạnh (khoảng 0x2e231c ở gốc, 0x4a3a2c ở giữa), 45% phía ngọn chuyển nhanh sang rêu sáng (khoảng 0xa9c95a), đầu nhọn gần 0xd8ec9a. Thêm emissive nhẹ nếu cần để ngọn không bị tối khi khuất nắng. Không dùng màu tím.
2. Dáng: gốc rễ đang tròn và khép lại như tép tỏi đặt trên sàn. Cho ống bắt đầu từ dưới đất (điểm đầu của đường cong ở y = -0,3 theo chiều cao chuẩn) để mặt đất cắt ngang thân rễ, không thấy đáy. Khi ẩn, rễ phải hạ đủ sâu để ngọn cũng chìm hẳn dưới đất. Bán kính gốc giảm còn khoảng 0,17 m, thuôn đều tới ngọn, thân hơi vặn và gồ ghề (lệch bán kính theo đỉnh 10–18%) cho ra chất rễ cây.
3. Thêm rễ phụ: mỗi rễ chính có 1 rễ con thấp hơn (cao khoảng 45%, mảnh hơn) mọc sát bên, dùng chung geometry và material. Mức Thấp bỏ rễ con.

Những phần khác (vết nứt, đất đá, bụi, timing, budget) giữ nguyên. Gửi lại ĐẦY ĐỦ một file tinh_linh_cay_goi_re.js, cùng định dạng như trước (không backtick, dòng đầu là đường dẫn, comment chỉ dùng //).
