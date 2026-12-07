# Phiên 5 – góp ý lượt 3 (Claude gửi Gemini)

GÓP Ý PHIÊN 5, LƯỢT 3 (lượt cuối). tinh_anh_tach_doi: cách làm đúng rồi (hết mặt hộp chồng nhau, cùng cỡ quái), nhưng giờ mờ quá và dính vào thân, người chơi không nhận ra "có hai cái bóng". Chỉ chỉnh thông số:
- Độ lệch hai bên: dao động từ 0,55 đến 0,95 × radius (không về sát thân), hai bên lệch pha nhau.
- Alpha thân bóng 0,42–0,55 ở phía trên, về 0,12 ở chân. Màu sáng hơn: thân 0x2fbfae, phần trên 0x9ff5e0.
- Thêm viền sáng MẢNH, mềm theo hình (fresnel hoặc theo mép mặt hộp, rộng khoảng 4% cạnh, alpha 0,6, màu 0xc8fff0); không dày như lượt đầu.
- Mỗi bóng có hai đốm mắt ngọc sáng ở đầu.
- Khói ngọc: bỏ dạng sợi chữ O nhỏ đang thấy trên lưng; thay bằng createKhiThan mode 'smoke' color 0x1f7f74, coreColor 0x7fe8d4, particleSize 0,55, opacity 0,35, số hạt lấy từ phần hạt khói cũ.
- Lúc release: giữ chuyển động hiện tại, alpha bắt đầu từ 0,7 rồi tan trong cả nhịp fade, hạt to gấp đôi.

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision). Giữ nguyên các export mà hiệu ứng khác đang dùng.
