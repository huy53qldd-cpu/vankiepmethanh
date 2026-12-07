# Bàn giao tiến độ (cập nhật 2026-12-07)

File này để chuyển sang máy khác hoặc mở phiên Claude mới. Claude đọc file này cùng với `GDD.md` và `PLAN.md` trước khi làm việc.

## 1. Đang ở đâu
- Giai đoạn 1 (bản thử): việc 1.2–1.6 đã xong.
- **Việc đang làm: 1.7 – VFX thật do Gemini viết.** Đã xong phiên 1, 2, 3, 4 trên 10 phiên (bảng phiên ở `docs/DonHangVFX_GD1.md` mục 5).
  - Phiên 1: `tt_dk_attack` (vệt chém đoản kiếm), `tia_trung_don` (tia tóe khi trúng), cùng các khối `vet_chem`, `toe_hat`, `camera_facing`. Làm bằng Gemini 4 Neon.
  - Phiên 2: `canh_bao_tron`, `canh_bao_duong`, `canh_bao_non`, cùng khối `vong_canh_bao`. Làm bằng 4 Hydrogen vì hôm đó Neon từ chối mọi yêu cầu.
  - Phiên 3: `hieu_ung_kim` (phá giáp), `quai_chet`, cùng khối `hao_quang`. Làm bằng 4 Hydrogen.
  - Phiên 4: `ho_xam_vo`, `tinh_linh_cay_goi_re`, `ho_tinh_gam`, cùng khối `song_chan`. Làm bằng 4 Neon.
  - HUY đã duyệt phiên 1–4. Quyết định ghi trong GDD mục 14 (2026-12-07).
- **Việc tiếp theo: phiên 5**: `tinh_anh_cuong_bao`, `tinh_anh_phan_don`, `tinh_anh_hut_mau`, `tinh_anh_tach_doi` (dùng khối `hao_quang`). Thông số từng hiệu ứng lấy ở `docs/DonHangVFX_GD1.md` mục 4. Đơn hàng soạn theo mẫu `docs/gemini/Phien4_VFX.md`, thêm các bài học cuối file `docs/gemini/p4_traloi_1.md`.
- Các hiệu ứng chưa làm vẫn chạy bằng hiệu ứng tạm (nhãn "tạm" trên trang VFX Lab).
- Lỗi đang mở: Safari phóng to khi bấm Đánh nhanh, đã sửa, chờ HUY thử lại trên iPhone (`PLAN.md` mục cuối).

## 2. Cách làm VFX với Gemini (tóm tắt, chi tiết ở skill `.claude/skills/vfx-gemini/SKILL.md`)
- Claude điều khiển trang gemini.google.com trong **trình duyệt có sẵn của ứng dụng Claude** (khung bên phải), bằng tài khoản Google AI Pro của HUY. Không dùng Gemini API (gói Pro không có hạn mức API cho Neon).
- Mỗi phiên một cuộc trò chuyện mới, model **4 Neon**. Nếu Neon lỗi thì hỏi HUY trước khi đổi sang model khác. 4 Carbon cần nâng cấp gói trả phí, không bấm.
- Dán đơn hàng bằng sự kiện `paste` qua JavaScript, không gõ phím. Lấy code bằng cách đọc khối code trên trang. Bắt buộc so khớp checksum từng file.
- Đơn hàng phải yêu cầu: **không dùng dấu backtick trong code** (shader viết bằng mảng chuỗi `[...].join('\n')`). Nếu không, khối code trên trang bị vỡ.
- Ghi chép từng phiên: `docs/gemini/` (đơn hàng `PhienN_VFX.md`, câu trả lời `pN_traloi_*.md`, góp ý `pN_gopy_*.md`). Ảnh chụp: `docs/anh-chup/1.7_pN_*`.
- Phía game (Claude làm): quái truyền chiều cao thân vào `ctx.range` cho `hieu_ung_kim` và `quai_chet` (`src/ai/Monster.js`).

## 3. Cài đặt trên máy mới (Windows, PowerShell)
1. Cài **Git**, **Node.js** (bản 26 trở lên) và **Python 3** (để chạy `tools/excel_sang_json.py`).
2. Tải dự án về:
   ```powershell
   git clone https://github.com/huy53qldd-cpu/vankiepmethanh.git
   ```
   ```powershell
   cd vankiepmethanh
   ```
   ```powershell
   npm install
   ```
3. Chạy thử: `npm run dev`, rồi mở http://localhost:5173 (game) hoặc http://localhost:5173/vfx-lab.html (trang thử hiệu ứng).
4. Mở thư mục dự án trong ứng dụng Claude (tab Code). Lần đầu, đăng nhập Google một lần trong khung trình duyệt của ứng dụng Claude (trang gemini.google.com) để Claude gửi đơn hàng cho Gemini.
5. Lần push đầu từ máy mới, Git có thể hỏi đăng nhập GitHub: làm theo cửa sổ hiện ra.
6. Không cần khóa API Gemini. Nếu sau này dùng thì để trong biến môi trường Windows `GEMINI_API_KEY`, không bao giờ để trong repo.

## 4. Bản trên mạng
- Đã bật GitHub Pages (2026-12-07). Mỗi lần push lên `main`, GitHub tự build, khoảng 2 phút sau là có bản mới:
  - Game: https://huy53qldd-cpu.github.io/vankiepmethanh/
  - Trang thử hiệu ứng: https://huy53qldd-cpu.github.io/vankiepmethanh/vfx-lab.html

## 5. Việc còn nhắc HUY
- Chưa đo FPS trên iPhone thật. Shader vết nứt của `hieu_ung_kim` khá nặng, cần đo.
- Lỗi nhỏ ghi trong `docs/gemini/p3_traloi_1.md`: vòng dưới đất lúc quái chết sáng lệch hướng; khối sáng lúc quái chết có dạng trụ. Chưa sửa, để góp ý sau.
