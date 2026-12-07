# Phiên 9 – góp ý lượt 2 (Claude gửi Gemini)

GÓP Ý PHIÊN 9, LƯỢT 2. cong_qua_map, bay_cot_kim: ĐẠT. boss_chet: từ burst trở đi (nổ, trống đồng, cột sáng, mảnh đồng) ĐẠT, rất đẹp, giữ nguyên. Chỉ sửa nhịp charge (0–1000 ms):

Vỏ cầu bầu dục trùm ngoài boss nhìn như quả trứng vàng, cuối nhịp thành quả trứng trắng đặc. Bỏ hẳn vỏ này (cả viền rim lẫn phần tô sáng). Thay bằng ánh sáng nứt ra từ trong thân:
- Vết nứt trên thân: dùng shader có sẵn của dự án (đã đẹp ở dong_nhan_thuc_tinh): import { NUT_THAN_VERT, NUT_THAN_FRAG } from '../shaders/nut_dong_nhan_shader.js'; gắn lên CapsuleGeometry(0.92, 1.16, 8, 16) đặt tâm ở 1/2 chiều cao boss, scale theo radius và range / 3. ShaderMaterial transparent, depthWrite false, NormalBlending. Uniform: uProgress (0..1,1 nứt lan từ chân lên đầu), uGlow (0..1 độ rộng và sáng), uFlash (để 0, tối đa 0,15, vì cao hơn sẽ tô đặc cả vỏ), uOpacity, uPrimary, uGlowColor, uDark (THREE.Color). Giữa các vết nứt phải trong suốt, vẫn thấy boss.
- Tia sáng: 8 / 12 / 18 tia mảnh dài 1–2,4 m, phụt ra từ các điểm trên thân theo nhiều hướng, lần lượt từng tia xuất hiện từ 250 ms, dày dần tới cuối nhịp; gốc sáng, ngọn mờ về 0, AdditiveBlending. Dùng lại phần tia đang có nếu hợp.
- 150 ms cuối: đốm sáng tròn mềm ở ngực boss lớn dần (bán kính 0,3 đến 0,9 m, mờ dần ra rìa), nối liền vào chớp nổ.
- Giữ hạt sáng bị hút vào, vòng trống dưới đất. Không vượt budget cũ.

Chỉ gửi lại boss_chet.js (và file shader của phiên 9 nếu có đổi), ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).
