# Phiên 10 – góp ý lượt 2 (Claude gửi Gemini)

GÓP Ý PHIÊN 10, LƯỢT 2. binh_hp, kho_bao_mo: ĐẠT, không sửa nữa. Chỉ còn quai_xuat_hien:

Khói đã dày nhưng nhìn ra từng cục đen hình đa giác giống hoa, cùng cỡ, rời nhau, đen đặc một màu. Cần sửa phần khói:
- Mỗi cụm khói là quad mềm: alpha = falloff tròn smoothstep(1.0, 0.0, r) nhân với value-noise 2–3 tầng (lấy mẫu theo uv + hạt giống riêng + thời gian), KHÔNG dùng hàm theo góc atan (đó là thứ tạo ra hình cánh hoa). Alpha về 0 hẳn trước mép quad.
- Alpha mỗi cụm chỉ 0,25–0,4; nhiều cụm to nhỏ khác nhau (0,5–1,5 m) chồng lên nhau thành một khối khói liền, đậm ở giữa sát đất, loãng ra ngoài.
- Màu chuyển từ tím đen 0x1a1026 ở lõi sang xám tím 0x4a3f5c ở rìa, phía trên hơi ánh xanh ma 0x3f8f7a.
- Chuyển động: charge khói xoáy từ ngoài vào quanh chân và dâng lên thành cột cao khoảng 1,6 m che kín chỗ quái hiện; burst bung ra ngang sát đất; fade loãng dần và tan, không cụm nào còn đậm khi hết giờ.
- Giữ hai đốm mắt xanh và thời lượng cũ.

Chỉ gửi lại quai_xuat_hien.js ĐẦY ĐỦ, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).
