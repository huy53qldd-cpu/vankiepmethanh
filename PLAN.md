# PLAN – VẠN KIẾP MÊ THÀNH

> File theo dõi tiến độ. GDD.md trả lời "game là gì", PLAN.md trả lời "đang làm đến đâu, ai làm, việc tiếp theo là gì".
> Mỗi việc phải đủ nhỏ để làm xong và chạy thử được trong 1 phiên.
> Trạng thái: ⬜ chưa làm · 🔄 đang làm · ✅ xong · ⛔ đang chờ quyết định
> Người làm: CLAUDE (AI chính) · GEMINI (AI VFX) · HUY (chủ dự án)
> Thư mục máy: C:\Users\PC\Desktop\VanKiepMeThanh · GitHub: https://github.com/huy53qldd-cpu/vankiepmethanh

---

## Quy trình mỗi việc

1. HUY chọn việc tiếp theo trong file này, đổi trạng thái sang 🔄.
2. CLAUDE (hoặc GEMINI) làm, rồi báo cáo theo mẫu ở GDD mục 13.
3. HUY chạy thử trên điện thoại theo hướng dẫn trong báo cáo.
4. Đạt: lưu phiên bản (git commit), đổi sang ✅, ghi quyết định mới (nếu có) vào GDD mục 14.
5. Chưa đạt: ghi lỗi vào mục "Lỗi đang mở" cuối file, làm lại.

---

## Giai đoạn 0 – Chuẩn bị và thiết kế (chưa code game)

| # | Việc | Người làm | Trạng thái |
|---|---|---|---|
| 0.1 | Cài công cụ: Node.js, VS Code, Git, tài khoản GitHub, Claude Code (CLAUDE hướng dẫn từng bước) | HUY | ✅ Node 26.13.1, Git 2.56.1; dùng Claude Code trong ứng dụng Claude trên máy (không cài bản dòng lệnh) |
| 0.2 | Tạo kho code (repo) trên GitHub, đưa GDD.md, PLAN.md, CLAUDE.md, file Excel skill vào | HUY + CLAUDE | ✅ |
| 0.3 | Đề xuất cấu trúc thư mục và định dạng các file JSON (kèm mẫu) | CLAUDE | ✅ `docs/CauTrucDuAn.md`, mẫu ở `docs/mau-json/` |
| 0.4 | Chuyển bảng skill vũ khí (Excel) sang JSON | CLAUDE | ✅ `tools/excel_sang_json.py` → `src/data/`; ô chưa chốt ở `docs/SoLieuChuaChot.md` |
| 0.5 | Bảng mô phỏng cân bằng EXP 50 cấp | CLAUDE + HUY | ✅ Bản chính `docs/CanBangEXP_v2.xlsx` (HUY lập, Dẫn Linh 30 phút) |
| 0.6 | Gom mọi mục ⚠ trong GDD thành danh sách câu hỏi lựa chọn | CLAUDE | ✅ `docs/CauHoiCanQuyet.md` (25 câu), HUY đã trả lời 2026-12-06; còn ⚠: boss 4 hành, quái các vùng, tên 2 vũ khí hiếm |
| 0.7 | Duyệt các mục ở 0.3–0.6 | HUY | ✅ Đã duyệt hết, kể cả 5 nội tại (2026-12-06) |
| 0.8 | Chọn điện thoại kiểm tra chuẩn, điền vào GDD mục 12.3 | HUY | ✅ iPhone 13 Pro Max |
| 0.9 | Lập "đơn hàng VFX" giai đoạn 1: danh sách vfxId, mỗi cái có mô tả 3 nhịp, timing. Kết quả: `docs/DonHangVFX_GD1.md` (29 vfxId), HUY duyệt 2026-12-06 | CLAUDE | ✅ |

**XONG giai đoạn 0 khi:** 0.1–0.9 đều ✅.

---

## Giai đoạn 1 – Bản thử (1 map, 1 boss, Tán tu hành Kim cầm đoản kiếm)

| # | Việc | Người làm | Trạng thái |
|---|---|---|---|
| 1.1 | Khung dự án Vite + Three.js; camera chéo; mở được bằng link trên điện thoại, khóa ngang | CLAUDE | ✅ |
| 1.2 | Nhân vật di chuyển bằng joystick ảo | CLAUDE | ✅ |
| 1.3 | Map mê cung sinh theo seed (khối tường, sàn), mây mù, minimap, la bàn thầy địa lý | CLAUDE | ✅ |
| 1.4 | Đánh thường đoản kiếm, máu, số sát thương, hit-stop, rung màn hình | CLAUDE | ✅ |
| 1.5 | 2 loại quái thường có AI và đòn có vòng cảnh báo | CLAUDE | ✅ |
| 1.6 | VfxManager + hiệu ứng tạm + trang thử vfx-lab.html | CLAUDE | ✅ |
| 1.7 | VFX thật theo đơn hàng (2–4 hiệu ứng mỗi phiên); Claude điều phối Gemini trên web (skill `vfx-gemini`) | GEMINI | ✅ phiên 1 ✅ (HUY duyệt 2026-12-07); phiên 2, 3 ✅ (làm bằng Hydrogen vì Neon lỗi, HUY duyệt 2026-12-07); phiên 4 ✅ (Neon, HUY duyệt 2026-12-07); phiên 5–10 ✅ (Neon, HUY duyệt 2026-12-07); đủ 29/29 vfxId |
| 1.8 | Tinh anh có thuộc tính ngẫu nhiên, rơi ấn triện, mở phòng boss; kèm nút Bình HP | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 1.9 | Boss 2 giai đoạn, giai đoạn 2 đổi hành | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 1.10 | Bẫy dạng cột, câu đố xoay vòng trống đồng, kho báu ẩn | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 1.11 | Âm thanh tối thiểu (tạo bằng code, không dùng file ngoài) | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 1.12 | Chết thì chơi lại map, lưu game cơ bản | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt. Chưa có tiền đồng nên chưa trừ 10% khi chết |
| 1.13 | Ghép VFX thật, đo FPS, làm 3 mức đồ họa | CLAUDE | 🔄 code xong, chờ HUY đo FPS trên iPhone (menu → Đo FPS) |
| 1.14 | Chơi thử trên điện thoại, nhờ 2–3 người bạn chơi, ghi lỗi | HUY | ⬜ |

**Chỗ GDD chưa ghi, Claude tạm chọn ở 1.9–1.13, chờ HUY duyệt (duyệt xong mới ghi vào GDD):**
1. Rời phòng boss quá 3 giây: boss về chỗ cũ thành tượng, hồi đầy máu, về giai đoạn 1. Boss không ra khỏi phòng.
2. Mỗi bẫy là cụm 3 cột chắn ngang hành lang, trồi lên lần lượt; dính 1 cột mất 12 máu; chỉ người chơi dính.
3. Giải câu đố trống đồng thì lộ vị trí kho báu trên minimap.
4. Kho báu (chưa có trang bị): +2 bình HP và +15% công tới hết map.
5. Qua map: chưa có map 2 nên hiện bảng "Qua map!" rồi chơi lại map 1 từ đầu.

**XONG giai đoạn 1 khi:** đạt toàn bộ tiêu chí ở GDD mục 13, Giai đoạn 1.

---

## Giai đoạn 2 – Trang bị, ngũ hành, rơi đồ, làng Thát Đoài và NPC cơ bản
Chia việc chi tiết khi xong giai đoạn 1.

## Giai đoạn 3 – Map 1–10 đầy đủ, thiên kiếp lên Tụ Khí, chọn nghề
Chia việc chi tiết khi xong giai đoạn 2.

## Giai đoạn 4 – Đủ 3 nghề x 5 hành, map 11–50
Chia việc chi tiết khi xong giai đoạn 3.

**Bản phát hành đầu tiên:** ⛔ chưa chốt (đề xuất: sau giai đoạn 3).

---

## Lỗi đang mở

| # | Mô tả lỗi | Phát hiện ở việc | Trạng thái |
|---|---|---|---|
| 1 | Safari iPhone phóng to trang khi bấm Đánh nhanh 2 lần | Chơi thử 2026-12-07 | Đã sửa (`src/input/blockBrowserZoom.js`), chờ HUY thử lại trên iPhone |
