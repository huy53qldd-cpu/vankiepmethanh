# Vạn Kiếp Mê Thành

Game nhập vai web 3D tiên hiệp Việt, chơi trên điện thoại.

- `GDD.md` – thiết kế game
- `PLAN.md` – kế hoạch và tiến độ
- `CLAUDE.md` – hướng dẫn cho Claude Code
- `docs/BangSkill.xlsx` – bảng skill, MP và quy tắc cân bằng
- `docs/PROMPT_VFX_GEMINI.md` – prompt giao việc VFX cho Gemini
- `docs/SoLieuChuaChot.md` – danh sách ô Excel còn chờ xác nhận (tự sinh)
- `tools/excel_sang_json.py` – đổi Excel sang JSON: chạy `python tools\excel_sang_json.py`
- `src/data/` – số liệu game dạng JSON (`skills/`, `element_effects.json` tự sinh từ Excel, không sửa tay; `render.json` là thông số camera, ánh sáng)
- `docs/CanBangEXP_v2.xlsx` – bảng cân bằng EXP 50 cấp (bản chính)
- `docs/DonHangVFX_GD1.md` – đơn hàng VFX giai đoạn 1 gửi AI VFX (Gemini)
- `docs/BAN_GIAO.md` – tiến độ mới nhất và cách cài đặt trên máy mới

## Chạy thử game trên máy

Lần đầu (hoặc khi có thư viện mới), mở PowerShell trong thư mục dự án rồi chạy:

```
npm install
```

Mỗi lần chạy thử:

```
npm run dev
```

- Trên máy tính: mở http://localhost:5173
- Trên điện thoại (cùng mạng Wi-Fi với máy tính): mở link `Network` mà lệnh trên in ra, ví dụ http://192.168.1.91:5173
- Trang thử hiệu ứng (VFX Lab): http://localhost:5173/vfx-lab.html
- Trên máy tính: phím W A S D để đi, phím Cách (Space) để đánh.
- Tắt: bấm `Ctrl + C` trong cửa sổ PowerShell.

## Bản trên mạng

Mỗi lần push lên nhánh `main`, GitHub tự build và đưa game lên: https://huy53qldd-cpu.github.io/vankiepmethanh/

## Nối với Gemini (AI VFX)

Claude tự gửi đơn hàng VFX cho Gemini 4 Neon trên trang web gemini.google.com, trong trình duyệt có sẵn của ứng dụng Claude (khung bên phải), bằng tài khoản Google AI Pro của anh Huy. Quy trình ghi trong skill `.claude/skills/vfx-gemini`.

- Lần đầu: anh Huy đăng nhập Google một lần trong khung trình duyệt đó (đã làm 2026-12-07). Trình duyệt tự nhớ.
- Đơn hàng, câu trả lời, góp ý của từng phiên: thư mục `docs/gemini/`.
- `scripts/gemini.mjs` là cách gọi qua Gemini API, chỉ dùng được nếu sau này bật thanh toán API trong Google AI Studio (gói Pro không có hạn mức API miễn phí cho Neon). Khóa API (nếu có) để trong biến môi trường Windows `GEMINI_API_KEY`, không bao giờ để trong repo.
