# Phiên 6 – góp ý lượt 1 (Claude gửi Gemini)

GÓP Ý PHIÊN 6, LƯỢT 1. Code chạy không lỗi. Hoa văn trống đồng (trong_dong_shader, dau_dat) rất đẹp, giữ nguyên, KHÔNG sửa. Đã xem từ camera thật, cần sửa 3 hiệu ứng:

1. tinh_anh_khien_ngu_hanh:
- Vỏ khiên quá nhỏ, thân hổ lòi ra ngoài. Con hổ thật là các khối hộp (trục z = direction): thân rộng 1,05, cao tới 1,43, dài từ z −1,05 đến 1,05; đầu rộng 0,83, tới z = 1,67, đỉnh y = 1,65; đuôi tới z khoảng −1,9. Ellipsoid cần bán kính ngang khoảng 1,15, dọc khoảng 2,1, đỉnh cao khoảng 2,0 m, tâm z khoảng 0,1; phần dưới đất bị mặt đất cắt là được, nhưng vẽ viền sáng nơi khiên chạm đất.
- Với hành Kim khiên cháy trắng xóa, che mất hổ. Giảm: giữa khiên độ mờ tối đa khoảng 0,08, vân sáng 0,15, chỉ viền ngoài sáng; màu chủ đạo là palette.secondary pha primary để nhìn ra rõ màu hành (kim phải ra VÀNG, không trắng). Glow chỉ dùng cho chớp.
- 5 dấu ngũ hành quá nhỏ: đường kính khoảng 0,5 m, nét đậm, quay về camera, có nền tối mờ phía sau để đọc được.
- Mảnh vỡ hiện là các đốm tròn như bỏng ngô: đổi thành mảnh tam giác / đa giác nhọn mỏng như kính vỡ, cạnh sáng, dài 0,2–0,4 m.
2. an_trien_roi: không nhìn thấy chiếc ấn, vì ấn quá nhỏ và chìm trong cột sáng. Phóng ấn lên 1,7 lần (khoảng 0,55 m), lơ lửng cao 1,0 m; cột sáng bắt đầu mờ dần quanh ấn (đoạn y 0,5–1,7 gần như trong suốt) hoặc vẽ ấn SAU cột sáng (renderOrder cao hơn); đế đỏ son, thân vàng phải tách rõ: thêm viền tối mảnh hoặc quầng tối nhẹ sau ấn. Nghiêng ấn khoảng 15–20° để thấy mặt bên và đế đỏ.
3. ket_gioi_phong_boss: hoa văn đẹp nhưng 3 ô ấn bị chìm, không đọc được ô trống hay ô đã lấp. Ô ấn to 0,75 m, viền vàng dày, ruột trống là nâu đen đặc khoảng 0,85; ô đã lấp là đỏ son tươi sáng có chữ triện vuông cách điệu màu vàng; độ sáng hoa văn trống đồng giảm khoảng một nửa quanh các ô. Nếu chiều cao màn là 2,6 m thì đặt ô ở cao khoảng 1,45 m. Vẽ ô sau màn (renderOrder cao hơn), hai mặt đều thấy (mặt sau không bị màn che).

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).
