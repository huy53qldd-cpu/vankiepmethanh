# Phiên 9 – góp ý lượt 1 (Claude gửi Gemini)

GÓP Ý PHIÊN 9, LƯỢT 1. Code chạy không lỗi. cong_qua_map và bay_cot_kim đẹp, đạt, KHÔNG sửa. Chỉ sửa boss_chet:
- Khối vong_no vừa được sửa (phía phiên khác): khi ground = true không còn vòng quay về camera. Hiện vụ nổ chạy chậm vì progress trải đều burst + fade; cho progress đạt 0,85 ở cuối nhịp burst, phần còn lại trong 20% đầu fade. Phải là NỔ, dứt khoát.
- Cuối nhịp tụ lực (khoảng 980 ms) vỏ nứt gần như biến mất, chỉ còn mảng trắng lẻ, mất đà. Cần: càng gần cuối thân càng sáng, 80 ms cuối toàn vỏ lóe trắng vàng và co lại 0,9 lần ngay trước khi nổ.
- Thêm sau vụ nổ: 8–14 mảnh vỡ lớn phát sáng (đa giác dẹt 0,25–0,5 m, mặt sáng mặt tối, NormalBlending, mép sáng màu palette) bắn tỏa rồi chậm lại, lơ lửng và tan thành hạt bay lên. Tính vào budget.
- Cột sáng hiện hơi đặc ở gốc, che chỗ boss vừa chết (nơi vật phẩm sẽ rơi): giảm độ mờ phần dưới 2 m còn khoảng một nửa từ giữa nhịp tan biến.

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).
