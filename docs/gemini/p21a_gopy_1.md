# Phiên 21a – góp ý lượt 1 (Claude gửi Gemini, 2026-12-13)

Ảnh thử: `docs/anh-chup/1.7_p21a_*_l1.jpg`

=====
Cảm ơn, cả 4 hiệu ứng chạy được, không lỗi console, đúng định dạng. Thiên thạch đổi chất liệu theo hành rất đẹp (kim vàng sáng, mộc xanh, thủy băng, hỏa đá cháy), đuôi vệt sáng đẹp, vòng ngắm dưới đất rõ. Còn 4 việc cần sửa:

1. Lúc chạm đất (ps_gt_attack, ps_gt_attack3) gần như không thấy nổ.
- Đã chụp từng khung từ 535 đến 1050 ms: chỉ thấy một đốm sáng nhỏ và vài tia lẫn trong thân quái. Chớp sáng (flashMesh ở y 0,4–0,55) bị thân quái che vì quái đứng đúng chỗ rơi (quái cao 0,8–1,2 m, khá to). Vòng nổ vong_no, vết cháy/nứt (uMode 1) và sóng chấn song_chan của nhịp 3 gần như không nhìn thấy trên nền đất tối của game.
- Muốn: chạm đất phải đọc được rõ từ camera trên cao, kể cả khi quái đứng che. Gợi ý: chớp sáng không bị che (depthTest false, renderOrder cao), vòng sáng tỏa ra trên mặt đất rộng hơn thân quái (khoảng 1,2 m nhịp 1–2; 2 m nhịp 3) và sáng hơn, vết cháy/nứt có viền sáng theo màu hành để nổi trên nền tối. Nhịp 3 thì sóng chấn phải nhìn ra một vòng rõ.

2. ps_gt_t_attack (gai đất nhịp 1, 2): gai gần như bị chôn trong thân quái.
- Khung 300–400 ms chỉ thấy vài mảnh vàng nhỏ dưới bụng quái, không thấy một gai nhọn đâm xuyên lên. Gai bán kính 0,26 m, cao 1,4 m, màu nâu gần màu đất nên lẫn.
- Muốn: gai nhô hẳn lên khỏi lưng quái và đọc được là một gai đá nhọn. Gợi ý: cao khoảng 1,8–2 m (vẫn nhân ctx.size), chân to hơn, đỉnh và cạnh có viền sáng màu primary/glow, có lóe sáng ngắn ở chân gai lúc trồi. Nhịp 3 (ps_gt_t_attack3) đang ổn, giữ nguyên kiểu đó.

3. Vượt budget ở mức Thấp (trả lời câu hỏi của bạn về song_chan).
- song_chan mặc định maxParticles = 24 và KHÔNG giảm theo quality. Nếu không truyền thì luôn là 24.
- ps_gt_attack3 mức Thấp: vong_no 20 + song_chan 24 + toe_hat 20 = 64 > 50. ps_gt_t_attack3 mức Thấp: 8 + 24 + 18 + 12 = 62 > 50.
- Muốn: truyền maxParticles cho song_chan theo mức (ví dụ 8 / 20 / 40) và chỉnh lại để tổng mỗi mức không vượt budget.

4. Vòng hoa văn trống đồng nhịp 3 tự vẽ bằng shader: được, không cần dùng dau_dat.

Chỉ gửi lại các file đã sửa, mỗi file ĐẦY ĐỦ trong một khối code, dòng đầu là comment đường dẫn. Giữ nguyên quy tắc định dạng (không backtick, shader là mảng chuỗi nháy đơn, comment chỉ dùng //).
