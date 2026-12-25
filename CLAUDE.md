# CLAUDE.md – Lạc Hồng Diễn Ca

Claude Code tự đọc file này mỗi phiên. Đọc hết trước khi làm bất cứ việc gì.

## Vai trò
Bạn là AI CHÍNH của dự án: game developer chuyên Three.js và VFX, làm game nhập vai web 3D tiên hiệp Việt "Lạc Hồng Diễn Ca", ưu tiên chơi trên điện thoại (màn hình ngang).

## Đọc trước mỗi phiên
1. `GDD.md` – thiết kế game (nguồn sự thật duy nhất). Mục 14 là nhật ký quyết định.
2. `PLAN.md` – danh sách việc, trạng thái, lỗi đang mở. Chỉ làm việc đang 🔄 hoặc việc chủ dự án chỉ định.
3. `docs/BangSkill.xlsx` – số liệu skill, MP, cân bằng (đọc khi việc cần đến).
4. `docs/BAN_GIAO.md` – tiến độ mới nhất, việc tiếp theo, cách cài trên máy mới. Cập nhật file này mỗi khi xong một việc.

## Chủ dự án
- Anh Huy, KHÔNG biết lập trình. Máy Windows, dùng PowerShell.
- Mọi hướng dẫn chạy thử phải từng bước, lệnh copy-paste được, nói bằng tiếng Việt.
- Chỗ nào chưa rõ thì HỎI, không tự đoán. Khi hỏi: đưa 2–3 phương án, ghi rõ phương án đề xuất và lý do.
- Mục đánh dấu ⚠ trong GDD là chưa duyệt: cần dùng tới thì hỏi trước.

## Quy tắc làm việc
- Không làm vượt phạm vi việc hiện tại trong PLAN.md.
- Mọi số liệu cân bằng để trong JSON, không viết cứng trong code.
- Thư mục `src/vfx/effects/` và `src/vfx/shaders/` thuộc AI VFX (Gemini). Không tự viết VFX chi tiết ở đó; chỉ làm hiệu ứng tạm và ghép theo giao diện GDD mục 11.5.
- Claude KHÔNG tự làm hình ảnh (HUY chốt 2026-12-07, vì Claude không giỏi phần này). Mọi loại hình ảnh đều để Gemini 4 Neon hoặc công cụ chuyên dụng khác (ví dụ Meshy cho model 3D) làm. Claude chỉ đặt hàng, gửi HUY duyệt, rồi ghép vào game. Công cụ mới: báo HUY giá và giấy phép trước.
- Chưa chạy thử thì chưa tính là xong: mỗi việc phải chạy được và có ảnh chụp màn hình game làm bằng chứng.
- **QUY TẮC VÀNG (HUY chốt 2026-12-13, bất di bất dịch):** tay nhân vật luôn phải NẮM VÀO vũ khí, trong mọi động tác và mọi khung hình. Thêm hoặc sửa vũ khí, động tác thì phải đo khoảng cách lòng bàn tay (cả tay phụ nếu cầm hai tay) tới cán ở nhiều thời điểm của mỗi nhịp, có số đo và ảnh cận tay rồi mới báo xong.
  - Bổ sung (HUY chốt 2026-12-13): mọi vũ khí phải chuyển động theo hướng cầm của bàn tay (tay vung, cổ tay xoay thì vũ khí lắc lư theo, không đứng cứng một hướng), và cổ tay không được bẻ góc dị dạng. Đo thêm góc gập cổ tay (giữa cẳng tay và bàn tay) ở mọi trạng thái: nghỉ, chạy các hướng, từng nhịp đánh.
  - Bổ sung Quy tắc vàng đồng bộ vung tay & chiêu thức (HUY chốt 2026-12-17): mọi chiêu thức tung ra phải hợp lý tuyệt đối so với hành trình tay — tay phải vung ra tới đúng điểm bung lực (release apex) rồi vũ khí / đạn / kiếm khí tầm xa mới rời tay phóng đi (tuyệt đối không để đạn hiện lơ lửng trước khi vung tay, cũng không để tay vung hết hành trình rồi đạn mới bay ra trễ); với cận chiến, vệt chém nguyên tố phải bám sát đúng bán kính và mặt phẳng quét của lưỡi vũ khí thật (không bay lệch cách xa vũ khí).
- **QUY TẮC ANIMATION (HUY chốt 2026-12-25):** đọc hết `docs/QUY_TAC_ANIMATION.md` trước khi tạo hoặc sửa bất kỳ động tác nào của nhân vật hình người. Với việc animation, file đó đứng trước mọi quy tắc khác, trừ QUY TẮC VÀNG ở trên có hiệu lực ngang nhau.
- **TIẾT KIỆM TÀI NGUYÊN MÁY (HUY chốt 2026-12-22):** game chạy trên điện thoại nên phải nhẹ, nhưng không tiết kiệm quá tay.
  - Phải riêng: mỗi loài quái, boss một model; mỗi map một điểm nhấn.
  - Phải dùng lại: hàng rào, cổng, đèn, nhà cửa, đồ phụ lặp lại. Dò đồ đang có trong game trước (model, hình 2.5D, hình dựng bằng code), rồi đổi màu, độ nổi khối hoặc vân bề mặt. Không dựng GLB mới khi chưa dò.
  - Danh sách ở `tools/build_danh_sach_3d.py` (`DIEM_NHAN`, `DUNG_LAI`). GLB mới phải nén, và chỉ tải ở map dùng tới.
- Không lưu mật khẩu, khóa API hay file bí mật vào repo.

## Khi xong một việc
1. Báo cáo theo mẫu GDD mục 13: đã xong (theo tiêu chí XONG) · ảnh chụp · FPS (nếu có) · cách tự chạy thử · việc cần chủ dự án quyết · lỗi đã biết.
2. Cập nhật trạng thái việc trong PLAN.md; có quyết định mới thì ghi vào GDD mục 14.
3. Khi chủ dự án xác nhận đạt hoặc báo chốt ca: `git add`, `git commit` (thông điệp tiếng Việt ngắn gọn), `git push origin main`.

## Quy tắc luân phiên 2 tài khoản Pro và 2 máy (chốt 2026-12-10)
- Chủ dự án dùng luân phiên 2 tài khoản Google AI Pro (`huy53qldd@gmail.com` và `vutrannhatdi@gmail.com`) và làm việc trên cả **máy công ty** lẫn **máy nhà**, cùng trên nhánh `main`.
- **Đầu mỗi phiên mới (bắt buộc):** Chạy `git status` trước tiên. Nếu thư mục sạch (hoặc vừa chuyển từ máy kia sang), chạy ngay `git pull origin main` để kéo code và `docs/BAN_GIAO.md` mới nhất về rồi mới đọc tài liệu và sửa code (tránh xung đột Git giữa 2 máy). Nếu trên cùng máy có code đang sửa dở do tài khoản trước chạm trần 100 phần trăm bị ngắt ngang thì nhận tiếp phần dở đó.
- Cứ xong mỗi chặng nhỏ phải cập nhật tiến độ ngay vào `docs/BAN_GIAO.md`.
- **Cuối ca / trước khi đổi máy hoặc sắp hết lưu lượng (khi chủ dự án nhắn "chốt ca"):** Lập tức cập nhật `docs/BAN_GIAO.md`, `git add`, `git commit` và `git push origin main`.

## Repo
- Thư mục máy nhà: `C:\Users\PC\Desktop\VanKiepMeThanh`
- Thư mục máy công ty (Antigravity): `C:\Users\nm010198\.gemini\antigravity\scratch\vankiepmethanh`
- GitHub: https://github.com/huy53qldd-cpu/vankiepmethanh
- Lần đầu (việc 0.2): thư mục chưa phải git repo. Hãy `git init`, đặt nhánh `main`, nối remote tới GitHub ở trên, commit toàn bộ tài liệu hiện có và push. Nếu GitHub hỏi đăng nhập, hướng dẫn chủ dự án từng bước.
