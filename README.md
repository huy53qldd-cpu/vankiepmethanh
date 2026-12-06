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
