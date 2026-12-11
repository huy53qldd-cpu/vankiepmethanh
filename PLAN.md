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
| 1.8 | Tinh anh có thuộc tính ngẫu nhiên, rơi ấn triện, mở phòng boss; nút Bình HP đã bỏ 2026-12-07 | CLAUDE | ✅ |
| 1.9 | Boss 2 giai đoạn, giai đoạn 2 đổi hành | CLAUDE | ✅ |
| 1.10 | Bẫy dạng cột, câu đố xoay vòng trống đồng, kho báu ẩn | CLAUDE | ✅ |
| 1.11 | Âm thanh tối thiểu (tạo bằng code, không dùng file ngoài) | CLAUDE | ✅ |
| 1.12 | Chết thì chơi lại map, lưu game cơ bản | CLAUDE | ✅. Chưa có tiền đồng nên chưa trừ 10% khi chết |
| 1.13 | Ghép VFX thật, đo FPS, làm 3 mức đồ họa | CLAUDE | ✅ HUY đo trên iPhone, FPS ổn (2026-12-07) |
| 1.14 | Chơi thử trên điện thoại, nhờ 2–3 người bạn chơi, ghi lỗi | HUY | ⬜ |

**Chỗ GDD chưa ghi, Claude tạm chọn ở 1.9–1.13, chờ HUY duyệt (duyệt xong mới ghi vào GDD):**
1. Rời phòng boss quá 3 giây: boss về chỗ cũ thành tượng, hồi đầy máu, về giai đoạn 1. Boss không ra khỏi phòng.
2. Mỗi bẫy là cụm 3 cột chắn ngang hành lang, trồi lên lần lượt; dính 1 cột mất 12 máu; chỉ người chơi dính.
3. Giải câu đố trống đồng thì lộ vị trí kho báu trên minimap.
4. Kho báu: từ việc 2.1 cho 1 món trang bị phẩm Huyền trở lên (đúng GDD 7.3).
5. Qua map: chưa có map 2 nên hiện bảng "Qua map!" rồi chơi lại map 1 từ đầu.

**XONG giai đoạn 1 khi:** đạt toàn bộ tiêu chí ở GDD mục 13, Giai đoạn 1.

---

## Giai đoạn 2 – Trang bị, ngũ hành, rơi đồ, làng Thát Đoài và NPC cơ bản
Cách chia dưới đây do Claude đề xuất 2026-12-07, chờ HUY duyệt.

| # | Việc | Người làm | Trạng thái |
|---|---|---|---|
| 2.1 | Trang bị: 6 ô, phẩm cấp, dòng phụ, hợp mệnh; quái / tinh anh / boss / kho báu rơi đồ; túi đồ, mặc, tháo, so sánh | CLAUDE | ✅ HUY chơi thử, ổn (2026-12-07) |
| 2.1b | Đánh thường 3 nhịp (GDD 5.2.1): đoản kiếm, VFX phiên 11. Vũ khí khác làm khi đưa vào game | CLAUDE + GEMINI (VFX) | ✅ HUY chơi thử, ổn (2026-12-07) |
| 2.2 | Chọn hành & giới tính (Nam/Nữ) nhân vật; hiệu ứng đòn của Mộc, Thủy, Hỏa, Thổ; vũ khí đủ 5 hành. VFX phiên 12 | CLAUDE + GEMINI (VFX) | 🔄 đã làm xong (thêm chọn Nam/Nữ ở màn khởi tạo 2026-12-10), chờ HUY chơi thử và duyệt |
| 2.3 | Tiền đồng: quái rơi, chết mất 10% | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 2.4 | Làng Thát Đoài: cổng làng, cây đa, giếng, sân đình; đi từ làng vào map, hồi thành | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 2.5 | Thợ rèn: tôi luyện, phân giải; Ông thủ từ: kho đồ; Bà hàng chợ phiên: mua bán | CLAUDE | 🔄 đã làm xong, chờ HUY chơi thử và duyệt |
| 2.5b | Thay hình khối tạm bằng model 3D CC0 (HUY chọn phương án B): nhân vật, hổ, tinh linh cây, Đồng Nhân, người làng, trâu, cây cỏ; dựng lại đình, cổng, lò rèn, quán chợ; thêm ao sen, nhà tranh, ruộng lúa | CLAUDE | 🔄 đã làm xong, chờ HUY xem và đo FPS trên iPhone |
| 2.5c | HUY chê 2026-12-07: màu xưa cũ, chém hời hợt, nón chém nhỏ, quái như đồ chơi. Bản thử: 3 bộ màu (`src/data/looks.json`), động tác chém mới, nón 120° tầm 3,2m (2026-12-08 HUY chê dài hơn kiếm, đổi theo đúng đường kiếm: 180° tầm 2,2 m, nhịp 3 300° tầm 2,4 m, `combo.json`), hổ và tinh linh cây mới, camera gần hơn | CLAUDE, sau đó GEMINI làm vệt chém thật | 🔄 HUY chọn bộ A Tiên cảnh; mê cung, làng, boss đã làm trên máy; vệt chém thật (phiên 13) đã xong; chờ HUY chơi thử và duyệt |
| 2.5d | Làm lại nhân vật chính (Nam & Nữ): Tiểu tướng Đại Việt + Nữ tân thủ áo cánh chàm (Gemini vẽ, Meshy cấp xương/9 động tác, Tencent HY 3D dựng thân gốc & đồ mặc, hạ sống mũi đúng nét người Việt cho cả Nam và Nữ; riêng Nữ nắn dáng chữ S thắt đáy lưng ong + bộ hoạt cảnh đứng/chạy/kiếm vũ có nội lực riêng 2026-12-11, đo `do_kiem.js` 0/3.832 khung chạm), chém 3 nhịp, trụ chân khi ra đòn kiểu LMHT (HUY chốt 2026-12-10), gục, đứng thủ; đòn trúng đúng lúc kiếm chạm (`combo.json`: contact) | CLAUDE | 🔄 đã ghép đủ cả Nam và Nữ vào game + trang xem `xem-nhan-vat.html`, chờ HUY duyệt và đo iPhone |
| 2.5e | Làm lại hình ảnh theo hình đích bức 2 (`docs/hinh-dich/`): dựng 1 phòng mẫu, đo FPS iPhone, HUY ưng mới làm cả map | GEMINI (hình mẫu, vân bề mặt) + HUY (tạo model 3D) + CLAUDE (ghép) | 🔄 phòng thử `phong-mau.html` (sàn, tường, phù điêu, ánh lửa) HUY duyệt 2026-12-08; cả map 1 đã thay gạch, ánh lửa, trụ đèn (tạm), phù điêu và nhân vật mới, nhưng HUY thấy giống hầm mộ, đổi thành phế tích trong rừng (`docs/hinh-dich/DonHang_PheTich.md`), HUY duyệt hình đích mới; cả map 1 đã ghép sàn vỡ, tường rêu, cây cối, ánh trăng, chờ HUY duyệt và đo FPS; lửa đèn (Gemini, vfxId `lua_den`) hổ xám, tinh linh cây, trụ biểu, rễ đa (map 1) và cổng làng (làng) HUY duyệt 2026-12-08, đã ghép hết (`docs/hinh-dich/DoVat3D.md`), chờ HUY đo FPS; giao diện sơn mài theo bức 2 đã ghép vào cả game, chờ HUY duyệt; đồ mặc kiểu MU (thân gốc, mũ, giáp tay) mặc và tháo được trong phòng thử và trong game (theo túi đồ), chờ HUY duyệt |
| 2.6 | Bộ đồ: thưởng 4 món cùng hành và bộ có tên | CLAUDE + HUY (chốt số) | ⛔ HUY cho tạm dừng (2026-12-08), làm 2.5e trước |
| 2.7 | Chơi thử trên iPhone, cân lại số | HUY | ⬜ |
| 2.8 | Cung gỗ và mảnh ngọc tàn phiến của Tán tu (HUY giao 2026-12-08): đạn bay, đổi vũ khí ngoài giao tranh, động tác 3 nhịp, VFX phiên 15 (`tt_cg_attack`), 16 (`tt_nt_attack`) , 17 (`hao_quang_ngoc`) và 18 (tung chưởng ngọc) | CLAUDE (code, động tác) + GEMINI (hình mẫu, VFX) + HUY (duyệt hình, tạo 3D) | 🔄 bắn được trong game, HUY duyệt hình và động tác 2026-12-08, đã lên git. Cây cung và mảnh ngọc tàn phiến thật (Gemini vẽ, HUY duyệt hình và tạo 3D 2026-12-08) đã ghép vào game. HUY chê cách cầm, tư thế bắn, bắn thiếu lực, mũi tên to: đã làm lại theo tư thế chuẩn HUY tả 2026-12-08 (mũi tên 70%, nhịp 3 hơn 20%, VFX phiên 15b), HUY duyệt. Ngọc làm lại kiểu pháp sư tung chưởng, số sát thương vật lý vàng kim, phép tím (HUY duyệt 2026-12-08). HUY chốt sát thương 2026-12-08: kiếm 0,4, cung và ngọc 0,22 (đo: hổ xám chết sau 2, 3, 3 đòn). Lệch luật Excel mục 6, chờ HUY quyết máu quái: kiếm nhịp 3 hạ tinh linh cây 1 đòn; tinh anh chết sau 5 giây (kiếm), 19 giây (cung), 10,5 giây (ngọc), luật 8–15 giây. Chưa đo iPhone |
| 2.9 | Đánh bầy quái, đợt đầu (HUY duyệt số 2026-12-08): 90–110 quái theo bầy, lối đi 10 m, thủ lĩnh, tăng máu tinh anh và boss. Đợt 2 (chiêu mới, chống thả diều) làm sau khi HUY chơi thử | CLAUDE + HUY (chơi thử) | 🔄 đã làm xong cả hổ tỏa vây quanh, kiểm thử đủ tình huống và chụp ảnh `2.9_*.jpg`; chờ HUY duyệt push và chơi thử / đo FPS trên iPhone |

**Số Claude tạm chọn ở 2.1, chờ HUY duyệt:**
1. Đủ 6 món Phàm ở map 1 cộng khoảng 110 máu và 5 công.
2. Quái thường rơi đồ 8%; tinh anh 1 món, boss 2 món, đều từ Linh trở lên; 40% món mang hành của map.
3. Túi 24 ô. Từ 2.2 vũ khí rơi đủ 5 hành. Linh thú (Phi hành) và phẩm Tiên chưa rơi.

**Chỗ Claude tạm chọn ở 2.2, chờ HUY duyệt:**
1. Đòn đánh mang hành của vũ khí đang cầm; không cầm vũ khí thì theo hành nhân vật. Bị đánh thì tính theo hành nhân vật.
2. Đổi hành miễn phí trong menu, chỉ để thử (bản thật theo GDD 4.7).
3. Thổ làm bất động thì quái mất luôn cú vồ đang lấy đà. Boss chỉ bị chậm 50%.
4. Tinh anh Phản đòn không phản sát thương độc và nổ Hỏa ấn.
5. Hỏa ấn nổ: HUY chốt 0.4 (2026-12-07), trước là 1.2.

**Chỗ Claude tạm chọn ở 2.3–2.5, chờ HUY duyệt (số ở `src/data/economy.json`):**
1. Dọn hết map 1 được khoảng 360 tiền: quái thường 2–5 (75% có rơi), tinh anh 20–30, boss 90–120, kho báu 50–70.
2. Hồi thành nằm trong menu tạm dừng, chỉ dùng được khi đã 4 giây không đánh nhau (để không dùng thay cho chết).
3. Nguyên liệu tôi luyện tên "đồng vụn", có từ phân giải đồ: Phàm 1, Linh 2, Huyền 4, Địa 8, Thiên 16.
4. Lên cấp n tốn 15 x n tiền và n đồng vụn. Từ +11: 80 / 70 / 60 / 50 / 40% thành công; hỏng thì mất đồng vụn, không mất tiền.
5. Bà hàng bán 6 món mỗi ngày (Phàm 40, Linh 90, Huyền 260, Địa 800 tiền), mua lại đồ giá 8 / 15 / 40 / 120 / 400. Kho 36 ô.
6. Lần đầu mở game và sau khi qua map thì ở làng; đang dở mê cung thì mở lại vẫn ở mê cung.

**Đề xuất cho 2.6 (bộ đồ), chưa làm, chờ HUY chốt:**
1. Mặc 4 món cùng hành: Kim +10% công; Mộc +10% máu; Thủy +10% tốc đánh; Hỏa +20% sát thương bạo kích; Thổ +15% giáp và kháng phép.
2. Làm trước 1 bộ có tên: "Thiên Hàng Hoàng Kim Giáp" (Kim, phẩm Huyền trở lên, rơi từ boss và kho báu). Mặc 4 món: nhịp chém thứ 3 mạnh thêm 20%.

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
| 2 | Kiếm xuyên qua đùi khi đứng nghỉ, khi chạy rồi dừng, khi đi chậm | HUY thử 2026-12-08 | Đã sửa (`src/render/hero.js`), đo bằng `tools/do_kiem.js`, chờ HUY thử lại |
| 3 | Mặt nhân vật méo khi quay đầu (miệng, mũi, hàm bị kéo theo cổ và vai) | HUY thử cung 2026-12-08 | Đã sửa trong `nhan_vat_do_mac.glb` và `tools/gan_do_mac.py`, ảnh `docs/anh-chup/2.8_mat_da_sua.jpg`, HUY duyệt 2026-12-08 |
| 4 | Áo phồng như cánh dơi khi giơ tay | HUY xem cung 2026-12-08 | Đã sửa (`nhan_vat_do_mac.glb`, `tools/nach_ao.py`), HUY duyệt 2026-12-08 |
| 5 | Nhân vật gục khi cầm cung: bàn tay và một phần cung lún xuống đất | Thử 2026-12-08 | Đã sửa (`src/render/weapons/cung_go.js`, đo lưới 3D `minHandY = 0.008m`, `minBowY = 0.008m`), chờ HUY thử lại |
