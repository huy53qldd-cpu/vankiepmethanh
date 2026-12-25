# PLAN – LẠC HỒNG DIỄN CA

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
| 1.7 | VFX thật theo đơn hàng (2–4 hiệu ứng mỗi phiên); Claude điều phối Gemini trên web (skill `vfx-gemini`) | GEMINI | ✅ phiên 1 ✅ (HUY duyệt 2026-12-07); phiên 2, 3 ✅ (làm bằng Hydrogen vì Neon lỗi, HUY duyệt 2026-12-07); phiên 4 ✅ (Neon, HUY duyệt 2026-12-07); phiên 5–10 ✅ (Neon, HUY duyệt 2026-12-07); đủ 29/29 vfxId; phiên 21a Gậy thần (thiên thạch, gai đất; 4 vfxId) xong, chờ HUY duyệt 2026-12-13 |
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
HUY cho chuyển sang giai đoạn 3 ngày 2026-12-12; các việc 🔄 của giai đoạn 2 vẫn chờ HUY chơi thử. Bảng chia việc dưới đây là **ĐỀ XUẤT, chờ HUY duyệt** (thứ tự, gộp, bỏ bớt). Tiêu chí XONG đề xuất: chơi liền một mạch từ map 1 tới map 10, lên tầng 10 Dẫn Linh, vượt thiên kiếp, chọn nghề, đánh được bằng 9 vũ khí chính và 9 vũ khí phụ; mức Trung 60 FPS trên iPhone 13 Pro Max.

| # | Việc | Ai làm | Trạng thái |
|---|---|---|---|
| 3.1 | Nền nhiều map: dọn sạch map cũ khi sang map mới (cần sửa trước lỗi 6, 12 ở mục Lỗi đang mở), quái dùng lại (pool), mở khóa map theo tiến độ, chọn map đã qua ở Trận pháp sư trong làng, bản lưu nhiều map | CLAUDE | 🔄 làm xong trên máy 2026-12-12, chờ HUY thử: đổi map dọn sạch map cũ (đo 12 lần đổi map, bộ nhớ GPU đứng yên), qua map thì mở map sau, cổng làng hiện bảng chọn map đã mở (HUY chọn làm NPC Thầy địa lý ngay: mẫu 4 đã duyệt 2026-12-12, `docs/hinh-dich/DonHang_ThayDiaLy.md`, HUY dựng 3D trên Tencent, Claude đã gắn xương, đứng thở cạnh cổng làng; nói chuyện với ông mở bảng chọn tầng đã mở, cổng làng vào thẳng tầng đang đi), bản lưu nhớ tiến độ từng map và đọc được bản lưu cũ; map 2 là map tạm chép map 1 đổi seed. Chưa làm pool quái (lỗi rò đã hết nhờ trả bộ xương), để sau nếu iPhone khựng khi chơi lại. Ảnh `docs/anh-chup/3.1_*.jpg` |
| 3.2 | Cảnh giới và EXP: tầng 1–10 Dẫn Linh theo `docs/CanBangEXP_v2.xlsx`, thanh tu vi hiện %, chỉ số tăng theo tầng | CLAUDE + HUY (chốt chỉ số mỗi tầng) | 🔄 làm xong trên máy 2026-12-12, chờ HUY thử: `src/data/realms.json` (EXP từng tầng lấy từ bảng), `src/core/Realm.js`, hạ quái/tinh anh/boss cộng tu vi, thanh tu vi dưới thanh máu (%, số nhỏ), lên tầng hồi đầy máu + tiếng báo, tầng 10 dừng 'chờ đột phá', lưu trong bản lưu nhân vật. Chỉ số mỗi tầng đã có trong `realms.json` (máu 10, công 2, giáp 1, kháng phép 1). Ảnh `docs/anh-chup/3.2_thanh_tu_vi.jpg` |
| 3.3 | Map theo hành: bảng màu, chướng ngại, cột bẫy cho Mộc, Thủy, Hỏa, Thổ (Kim đã có) | GEMINI (hình, VFX cột) + CLAUDE (ghép) | 🔄 phần tạm xong 2026-12-12: màu trời, sương, ánh lửa theo hành (`themes.json` `_byElement`), cột bẫy 4 hành dùng hiệu ứng tạm. Đơn Gemini (hình đích 4 hành, VFX 4 cột) ở `docs/hinh-dich/DonHang_MapTheoHanh.md`, chờ HUY duyệt đơn. Ảnh `docs/anh-chup/3.3_mau_tam_4_hanh.png`. **2026-12-13: HUY yêu cầu làm lại tư duy hình ảnh mọi map, HUY đã duyệt `docs/ThietKe_HinhAnhMap.md` và cốt truyện 50 map `docs/CotTruyen_50Map.md`; thứ tự 10 map đầu đã đổi trong game; đơn hình `docs/hinh-dich/DonHang_10Map.md` thay đơn cũ; đơn 1 (tấm tổng 10 map) Gemini đã vẽ `docs/hinh-dich/10_map_tam_tong.jpg`, CHỜ HUY DUYỆT; đơn 2, 3 (Suối Ngọc, Hang Con Moong) chưa gửi** |
| 3.4 | Quái vùng Khởi Nguyên: thêm rắn hổ mang chúa, khỉ đá (⚠ chưa duyệt), quái mang hành của map | GEMINI (hình) + HUY (3D) + CLAUDE (AI, ghép) | 🔄 đổi hướng 2026-12-22: thay bằng bộ quái dân gian HUY đã duyệt hình (`docs/DeXuat_QuaiDanGian.html`); còn model của map 7–10 chưa dựng. Quái đã mang hành của map |
| 3.5 | Boss: Đồng Nhân mới (chặng 2–3 đang làm), 4 boss hành còn lại (⚠ chưa duyệt) và boss cuối vùng Mộc Tinh ở map 10 | GEMINI + HUY + CLAUDE | 🔄 **2026-12-16 đã gắn & nâng cấp Boss Chiến Thần Trống Đồng 3D mocap khổng lồ (Chặng 2):** nén và gắn xương + đủ 9 hoạt cảnh Mixamo từ GLB Tencent HY 3D của HUY bằng `tools/gan_xuong_boss.py` → `src/assets/do-vat/boss_dong_nhan.glb` (10.000 mặt, 1.069 KB, cao 4,63 m), cầm `dai_kiem_dong.glb` (3,08 m) trong `src/render/bronzeBoss.js` theo máy mocap Pose-interpolant (`Alert`, `Running`, 3 nhịp chém + xoay 360°, dậm chấn địa, triệu mưa đồng, gục ngã), `bossZoom` 1,15, shader 3 pha (tượng đá rêu / đồng cổ gỉ xanh / đồng nung sẫm rạn lửa), đo Quy tắc vàng `tools/do_tay_boss.mjs` qua 825 khung đạt 0,00 cm trôi cán, cổ tay tối đa 38,38°, 0 khung chạm thân/đất, ảnh `docs/anh-chup/3.5_boss_trong_dong_can_tay.png`. Còn chờ: 4 boss hành còn lại và Mộc Tinh map 10 |
| 3.6 | Đổ nội dung map 2–10: seed, độ khó tăng dần, câu đố, kho báu, thứ tự hành | CLAUDE + HUY (chốt số) | 🔄 làm xong trên máy 2026-12-12: map 2–10 trong `maps.json` (seed riêng, đủ 5 hành 2 map mỗi hành, map 10 Mộc), cột bẫy theo hành, câu đố và kho báu như map 1, độ khó theo map lấy từ `src/data/items/progression_50maps.json` (`difficulty` trong `maps.json` không dùng), tên map đề xuất (G5). Boss map 2–10 tạm là Đồng Nhân tới việc 3.5 **2026-12-24 chạy thử:** sửa cửa boss Map 1 bị tường chắn; soát 30 map đều tới được mọi chỗ cần tới. Boss Map 10 khó vọt, chờ HUY quyết |
| 3.7 | Ông lang và đan dược vùng Khởi Nguyên: Mật ong rừng, Nấm lim xanh, Đột phá đan | CLAUDE + HUY (chốt số) | 🔄 làm xong trên máy 2026-12-12: Ông lang ở mép sân đình (mượn tạm model ông thủ từ, câu G7), mua Mật ong rừng, luyện Đột phá đan; nút Mật ong trong map (phím Q) tăng tốc đánh, có hồi; Nấm lim xanh rơi từ tinh anh, boss vùng Khởi Nguyên. Số tạm ở `src/data/items/pills.json` (câu G6). Ảnh `docs/anh-chup/3.7_*.jpg` |
| 3.8 | Thiên kiếp: cảnh đỉnh núi, Lôi Công hiện bóng, sống sót 3 đợt lôi kiếp, trống đồng (cảnh VFX đẹp nhất game) | GEMINI (VFX, nhạc) + CLAUDE | ✅ **2026-12-19 hoàn tất Cảnh Độ Thiên Kiếp 3D trên Đỉnh Thiên Trụ (`src/core/Tribulation.js`, `src/vfx/effects/loi_kiep_troi.js`, `src/vfx/effects/loi_kiep_giang.js`, `src/main.js`):** dựng Đỉnh Thiên Trụ đá bazan 3D gồ ghề nhiều tầng, vành bệ đá cổ, 6 Trụ Đá Trấn Lôi Đông Sơn nối xích đồng phát sáng, 8 đỉnh núi viễn cảnh nhô lên từ biển mây giông 2 tầng chiều sâu + nguồn sáng chớp sấm `PointLight` 3D; nối hoàn chỉnh Mặt Trống Đồng Đông Sơn ô-van đục xuyên 6 Chim Lạc 3D (`loi_kiep_troi` neo chuẩn frustum trên bầu trời `NDC y = +0.75` không che nhân vật ở mọi cự ly `11m–19m`) và Cột Sét Thiên Lôi 3D nhiều nhánh (`loi_kiep_giang`), hỗ trợ Lướt Tàn Ảnh né sát đòn sét (`LƯỚT HOÀN HẢO!`), nghiệm thu `60 FPS`, `0` lỗi console/WebGL ⚠ 2026-12-24: lớp mây vàng quanh trống bị thấy mép vuông trái, phải trên màn hình dài (ảnh `docs/anh-chup/kiep_may_ho_mep.jpg`) |
| 3.9 | Chọn nghề khi lên Tụ Khí: Đấu sĩ, Xạ tiễn, Pháp sư; đặc tính nghề; MP, bình MP | CLAUDE | 🔄 làm xong trên máy 2026-12-12: lên Tụ Khí mà chưa có nghề thì ở làng hiện bảng chọn nghề (bắt buộc), lưu trong bản lưu; thanh MP dưới thanh máu, MP tối đa và hồi MP theo nghề và cấp đúng sheet MP (ngoài giao tranh 3 giây hồi gấp 5). Đặc tính nghề và bình MP đã làm cùng 3.11. **2026-12-14 hoàn thiện MP:** dòng đồ MP tối đa và hồi MP (theo cảnh giới của món, trần +50% và +100%, chỉ rơi từ map 11), bình MP hồi 20% ngay và 2% trong 2 giây, tinh anh rơi bình (mang tối đa 5), bấm skill thiếu MP thì báo chữ và thanh MP nháy, vào lại map thì đầy MP. Đã thử trong game, khớp số. Còn chờ HUY: giá bình 40 (G14). `src/data/classes.json`. Ảnh `docs/anh-chup/3.9_*.jpg` **2026-12-24:** chỉ số nghề đã có (máu 1,3 / 1 / 0,85; công 1 / 1,1 / 1,15); máy chơi thử đủ 3 nghề qua thiên kiếp, không lỗi |
| 3.10 | Đánh thường 9 vũ khí chính của 3 nghề (model, động tác, VFX 3 nhịp; Quạt lông theo cơ chế riêng) | GEMINI + HUY (3D) + CLAUDE | 🔄 2026-12-24: thêm Song đao, Phi luân, Đàn và cân lại sát thương mọi vũ khí chính. phần lối đánh xong trên máy 2026-12-12: có nghề thì đổi vũ khí trong 3 vũ khí của nghề; thêm kiểu đánh đâm thẳng (Giáo), luồng xuyên mọi mục tiêu (Chuỗi cườm), loạt 5 mũi hình nón (Nỏ), 3 phi châm nối đuôi, gai đá dưới chân cho Gậy thần mệnh Thổ. Đo trong map: cả 9 món đều trúng, không lỗi. Còn tạm: model, động tác, VFX mượn của vũ khí Tán tu cùng kiểu (`combo.json` borrow); Quạt lông tạm bay như đạn, chưa có lượt đi về và 3 quạt xoay quanh thân. Đơn Gemini + Tencent: `docs/hinh-dich/DonHang_VuKhiNghe.md` (chờ HUY duyệt). Ảnh `docs/anh-chup/3.10_no_xa_tien.jpg`. VFX Đấu sĩ thật (phiên 19 Gemini, `docs/gemini/Phien19_VFX.md`, ảnh `docs/anh-chup/vfx19/`) đã ghép; còn Xạ tiễn (phiên 20), Pháp sư (phiên 21). 2026-12-13: đã nén 7 GLB (giáo, dao găm, cung đỏ, áo tơi, chuỗi cườm, gậy, bùa) ra `src/assets/vu-khi/`; GẮN vào tay: Giáo (ds_gi), Cung đỏ (xt_cu), Gậy thần (ps_gt, lấy từ `dao gam.glb` vì tên file `truong.glb` và `dao gam.glb` bị đổi chỗ); chưa gắn: dao găm, áo tơi, chuỗi cườm, bùa (vũ khí phụ hoặc cần động tác riêng); 2026-12-13: Giáo có VFX thật (ds_gi_attack, ds_gi_attack3, HUY duyệt), chuỗi nhịp riêng, VFX mọc từ mũi giáo.; 2026-12-13 (2): giáo đâm gần nhanh (tầm 2,5 m, 2,4 đòn/s, 25% công, xuyên 3), VFX 19c (bản 19b nhỏ 20%), sửa tay trái nắm cán (quy tắc vàng), chờ HUY xem; 2026-12-13 (3): Gậy thần cast làm lại lần 3 (toàn thân, thần bí; nhịp 3 hai tay thẳng giơ gậy, lưng ưỡn), HUY duyệt; 2026-12-13 (4): Cung đỏ đo tay nắm cung đạt, sửa dây phát đầu và cổ tay trái, đã commit. **2026-12-13: Rìu làm lại, bản thiết kế bản 2 theo ý HUY (vung 300°, vung ngược, nhảy đập) `docs/ThietKe_Riu.md` HUY ĐÃ DUYỆT; số liệu rìu, giáo đã vào game (ảnh `docs/anh-chup/3.10_riu_3_nhip_moi.jpg`); HUY đã dựng model rìu; đã gắn vào tay, động tác 3 nhịp (xoay 300°, xoay ngược, nhảy đập), quái trúng lần lượt theo lưỡi rìu, VFX phiên 22 (Gemini, 3 lượt); đo tay-cán đạt quy tắc vàng. CHỜ HUY XEM. Ảnh `docs/anh-chup/3.10_riu_dong_tac.jpg`, `3.10_riu_can_tay.jpg`, `3.10_riu_danh_that_5_he.jpg`** **2026-12-15: Giáo đổi thành Thương / Đại đao (GDD 14); hướng B, thử gói hoạt ảnh và đòn quét tự dựng đều CHƯA ĐẠT; HUY giao GEMINI làm tiếp, bàn giao trong `docs/BAN_GIAO.md`.** **2026-12-22:** Rìu xéo, Giáo, Chuỗi cườm do Claude làm lại hoạt ảnh và VFX. **2026-12-24:** đo cả 9 món đều trúng, không lỗi; Phi châm mạnh gấp hơn 2 lần các món đánh xa khác, Nỏ yếu nhất, chờ HUY quyết |
| 3.11 | 9 vũ khí phụ có hồi chiêu, nút skill vòng cung quanh nút Đánh | GEMINI (VFX) + CLAUDE | 🔄 2026-12-24: HUY yêu cầu làm lại cả 9 chiêu, HUY duyệt bảng mới `docs/ThietKe_VuKhiPhu.md`, đã làm vào game. phần lối chơi xong trên máy 2026-12-12: `src/skills/SubSkill.js` làm đủ 9 chiêu theo sheet (Dao găm lao 2 đòn, Khiên đồng tăng thủ + phản hiệu ứng, Tù và hút quái, Phi tiễn trói + hút, Lôi châu nổ vùng, Áo tơi lá tàng hình + đòn đầu +50%, Quả bầu hút + choáng, Bùa dịch chuyển, Mặt trống bẫy nổ). Tốn MP theo cảnh giới, hồi chiêu theo sheet; boss không bị kéo/choáng. Nút skill (phím F) và nút Bình MP (phím R, Nước giếng Ngọc hồi 20% MP, hồi chiêu 20 s, mang 5, mua ở Ông lang, giá tạm 40) cạnh nút Đánh; đổi vũ khí phụ trong menu. Gắn luôn 3 Đặc tính nghề GDD 4.4. Đo trong map: cả 9 chiêu chạy, không lỗi. Còn tạm: nút vẽ CSS, VFX vòng tạm (đơn Gemini `docs/hinh-dich/DonHang_VuKhiNghe.md`), Lôi châu chưa nảy 2 lần. Ảnh `docs/anh-chup/3.11_loi_chau_binh_mp.jpg`. Biểu tượng 12 nút Gemini HUY duyệt 2026-12-12 (chờ HUY tải ảnh gốc). VFX 3 skill Đấu sĩ thật đã ghép (phiên 19). **2026-12-14:** HUY yêu cầu làm lại VFX cả 9 món bằng Antigravity (Carbon): đơn `docs/gemini/Phien23_VFX_VuKhiPhu.md`, HUY chốt hướng rõ vũ khí 3D, chờ HUY dán lệnh. Áo tơi lá đã làm nhân vật mờ đi (ảnh `docs/anh-chup/3.11_ao_toi_la_mo.jpg`) **2026-12-14 đổi cách làm:** tranh động tác ra chiêu trước, VFX sau cùng (đơn `docs/hinh-dich/DonHang_DongTac.md`), đơn phiên 23 tạm dừng **2026-12-24:** thử đủ 9 món, trừ MP đúng bảng, chặn đúng khi đang hồi hoặc hết MP |
| 3.12 | Chơi thử cả vùng 1–10 trên iPhone, cân lại số | HUY | 🔄 2026-12-24: Lướt đổi còn 2 lượt, mỗi lượt hồi 4,5 giây. máy đã chơi thử một mạch map 1 tới 11 (2026-12-24), chờ HUY chơi trên iPhone theo `docs/ChoiThu_iPhone_GiaiDoan3.md` |
| 3.13 | Luyện Khí Thuật (+1 đến +15, vũ khí phát sáng theo cấp), bãi quái mở và địa hình cao thấp, Cự Yêu / Yêu Tướng / Đại Yêu toàn vùng (HUY duyệt kế hoạch 2026-12-19) | GEMINI (code chính) + CLAUDE (sửa lỗi, nghiệm thu) | 🔄 làm xong trên máy 2026-12-19, đã commit và push, chờ HUY chơi thử. Ảnh `docs/anh-chup/luyen_khi_*.jpg`. Chưa đo FPS trên iPhone |
| 3.14 | 4 điểm HUY góp ý 2026-12-20: dốc mượt, dáng chạy Giáo, vũ khí phụ đeo trên người, làm lại từng map một có duyệt | CLAUDE + GEMINI (hình) | 🔄 HUY duyệt bố cục Map 14 Cổ Loa và đơn hình `docs/hinh-dich/DonHang_CoLoa.md`; Gemini đã vẽ đủ 7 món và HUY duyệt; nền, cây đã ghép, 5 model 3D đã dựng, lắp vào Map 14, HUY duyệt 2026-12-22; dáng Giáo làm lại theo ảnh mẫu, chờ HUY duyệt; kế tiếp Map 15 Bát Tràng |
| 3.15 | Quái nhỏ lẻ kiểu Võ Lâm, SRO và hệ nhiệm vụ 4 đẳng cấp (HUY 2026-12-22) | CLAUDE + GEMINI (hình Cụ Tiên Chỉ, hai viên đan) | 🔄 code xong, chạy trên máy, chờ HUY chơi thử; thiếu hình |

## Giai đoạn 4 – Đủ 3 nghề x 5 hành, map 11–50
- **2026-12-18 → 2026-12-19 (Đã hoàn tất trên máy & push `main` tới hết Map 30):**
  - ✅ **Hồi 1: Khởi Nguyên (`Map 1 → Map 10` · Dẫn Linh · Đồ Tân Thủ)**, **Hồi 2: Sông Nước (`Map 11 → Map 20` · Tụ Khí · Đồ Hoàng Giai)** và **Hồi 3: Biển Đảo (`Map 21 → Map 30` · Ngưng Thần · Đồ Huyền Giai)** đã hoàn thiện đồng bộ địa hình `TerrainHeight`, vật liệu không lặp, đèn bản địa `InstancedMesh`, 30 Đại Kỳ Quan + cơ chế tương tác môi trường riêng, 60 quái đặc hữu + Đại Boss vùng (`Map 10`, `Map 20`, `Map 30 Giao Long Hộ Châu`), Sổ Long Mạch 30 huyệt chữ S và bảng tham chiếu `danh-sach-3d.html` (`170` hạng mục).
  - ⬜ Việc tiếp theo ở Giai đoạn 4: **Hồi 4: Hỏa Diệm (`Map 31 → Map 40` · Hóa Đạo · Đồ Địa Giai)** và **Hồi 5: Huyền Bí (`Map 41 → Map 50` · Chân Tiên · Đồ Thiên Giai)**: 2026-12-25 đã dựng đủ cảnh 20 map theo bảng HUY duyệt (danh thắng Việt Nam từ Bắc vào Nam, có Hoàng Sa và Trường Sa), chơi được từ đầu tới cuối, chờ HUY xem. 2026-12-26 thêm 40 quái, 20 Tinh Anh, 20 boss riêng và 16 hình vật phẩm. Còn thiếu: đồ Địa Giai và Thiên Giai, cân bằng độ khó, thử trên iPhone.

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
| 6 | Rò bộ nhớ GPU: mỗi lần chết / vào lại mê cung tạo lại ~100 quái, không giải phóng bộ xương (`skeleton.dispose()`), chơi lâu trên iPhone có thể giật rồi văng. Nên dùng pool quái (GDD 12.3) (`src/ai/Monster.js` (dispose), `src/core/Game.js` (startRun)) | Rà soát 2026-12-12 | ✅ đã sửa trong việc 3.1 (2026-12-12), chờ HUY thử |
| 7 | Mất đồ boss: boss chết rơi 2 món + 90–120 tiền, bước vào cổng qua map khi chưa nhặt thì `resetProgress` xóa sạch, không cảnh báo (`src/main.js` (showFinish), `src/core/SealQuest.js`, `src/core/BossRoom.js`) | Rà soát 2026-12-12 | Không phải lỗi: HUY chốt là tính năng (2026-12-13), không sửa |
| 8 | Boss bị thả diều từ ngoài cửa: đứng ngoài phòng bắn cung, thỉnh thoảng bước vào để reset đếm giờ rời phòng, boss không đánh trúng (đọc mã, chưa chơi thử) (`src/ai/Boss.js`) | Rà soát 2026-12-12 | Đã sửa 2026-12-13 (`src/ai/Boss.js`: người chơi đứng ngoài phòng thì boss không nhận sát thương), chờ HUY thử |
| 9 | Quái bị kéo quá xa chỗ ở (leash) đổi đuổi ↔ bỏ về mỗi khung hình, mỗi lần chạy tìm đường cả bản đồ → tụt FPS, quái giật (`src/ai/Monster.js`) | Rà soát 2026-12-12 | Đã sửa 2026-12-16 (`Monster.js`: quái đang rút về ổ phải về gần ổ mới nhận truy kích lại), chờ HUY thử |
| 10 | Mất bản lưu: máy chạy bản game cũ mở bản lưu mới hơn thì coi như hỏng và ghi đè bản trắng (mất đồ, tiền) (`src/save/Save.js`) | Rà soát 2026-12-12 | Đã sửa 2026-12-13 (`src/save/Save.js`: bản lưu mới hơn thì không ghi đè; bản hỏng thì sao lưu ở khóa `vkmt_save_backup`), chờ HUY thử |
| 11 | Khóa nhận diện map chỉ tính `nodes` và `corridorTiles`; đổi seed hay phòng trong `maps.json` thì bản lưu cũ áp sai mây mù, đồ rơi, tinh anh (`src/core/Game.js` (layoutKey)) | Rà soát 2026-12-12 | Đã sửa 2026-12-16 (`Game.js`: `layoutKey` tính đủ seed, tường, phòng và tỉ lệ vòng), chờ HUY thử |
| 12 | Chưa có `Game.dispose()`: bản đồ, mây mù, bẫy, kho báu, VFX không được dọn; cần trước khi làm nhiều map (`src/core/Game.js`, `src/main.js`) | Rà soát 2026-12-12 | ✅ đã sửa trong việc 3.1 (2026-12-12), chờ HUY thử |
| 13 | Cấp phát bộ nhớ mỗi khung hình (tia nhìn, chia góc vây quanh, `.filter`, `new Set`) gây khựng trên iOS (`src/map/MapView.js`, `src/core/Game.js`, `src/ai/Monster.js`, `src/ui/Hud.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19: chuyển toàn bộ `MapView.isWallAt`, `Game.assignSurround`, `Game.separateMonsters`, `Game.damagePlayer`, `Monster.pickAttack`, `Hud.update` sang bộ đệm tĩnh & cờ `_seenFrame` Zero-GC (`0` cấp phát mảng/`Set` mỗi khung) |
| 14 | Đồ rơi dưới đất không bao giờ mất, dồn qua các lượt chơi, mỗi lần nhặt lại ghi hết vào bản lưu (`src/core/SealQuest.js`, `src/core/Game.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`SealQuest.js`, `src/data/rules.json`): tự hút tiền đồng rơi lâu ngày, tự phân giải đồ phẩm thấp tồn đọng thành đồng vụn (giữ vĩnh viễn Ấn Triện & Đồ Quý) và giới hạn `maxSavedDrops = 18` trong bản lưu |
| 15 | Lỗi nhỏ logic: boss bị đánh quá 50% một đòn thì vào giai đoạn 2 với 1 máu; hút máu tính cả phần khiên đỡ; tinh anh đổi thuộc tính mỗi lần chết (có thể chọn lại); độc ngấm làm bỏ qua đếm giờ hiệu ứng khác trong khung đó; đo FPS vẫn rơi ấn triện và lưu (`Boss.js`, `BasicAttack.js`, `SealQuest.js`, `Status.js`, `Game.js`) | Rà soát 2026-12-12 | Đã sửa 2026-12-16 (`Boss.js` giữ mốc 50% máu khi sang giai đoạn 2; hút máu chỉ tính trên máu mất thực tế; `Monster.die` không rơi ấn triện khi đang đo FPS; độc Mộc nhảy đủ 10 nhịp), chờ HUY thử |
| 16 | Số cân bằng viết thẳng trong mã (trái luật): tốc đánh tối đa 3, chí mạng tối đa 0,6 và mặc định 1,5, quái bỏ về hồi 50%/giây, thời gian cổng, tầm dùng đồ… Chuyển ra JSON, giữ nguyên số (`BasicAttack.js`, `damage.js`, `Player.js`, `Monster.js`, `Boss.js`, `BossRoom.js`, `Secrets.js`, `SealQuest.js`, `Game.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19: gom toàn bộ hằng số quy tắc/tương tác ra `src/data/rules.json` giữ nguyên 100% giá trị số (`audit_balance_50maps.mjs` 12.000/12.000 PASS) |
| 17 | Nhân vật bị lẫn mất giữa bầy hổ và sau bụi cây / tường, không có bóng viền (Chơi thử 2026-12-12, `src/render/hero.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`src/render/hero.js`, `Game.syncHeroRim`): tích hợp Fresnel Rim-Light theo màu Bản Mệnh Ngũ Hành + lớp Silhouette X-Ray `GreaterDepth` dùng chung xương GPU khi bị vật cản/quái lớn che khuất |
| 18 | Màn hình nhỏ (iPhone SE/8 ngang, hoặc khi thanh Safari hiện): menu tạm dừng 11 nút bị cắt, không cuộn được; túi đồ tràn; thanh máu boss bị ép ~100 px, tên xuống 3 dòng; đồng hồ Cuồng nộ đè nút tạm dừng; ô túi đồ chỉ ~30 px (`src/input/blockBrowserZoom.js`, `src/style.css`, `src/giao-dien.css`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`giao-dien.css`, `index.html`): cuộn mượt `overflow-y: auto` + `data-native-touch` cho `#menu`, `#nghe`, `#kiep`, `#bag`, chia lưới 2 cột thoáng trên màn nhỏ `<= 740px / <= 440px` và căn gọn `#boss-bar` & `#enrage-clock` |
| 19 | Chết xong chạm bất kỳ đâu là chơi lại ngay, không kịp đọc "Mất N tiền đồng" (`src/main.js`, `src/core/Game.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`index.html`, `Hud.js`, `Game.js`, `main.js`): nâng cấp **Bảng Tổng Kết Tử Trận** (Thời gian, Quái đã hạ, Tiền đồng rơi) kèm khóa `0.9s` đếm ngược chống chạm nhầm và nút chọn Tái Chiến / Về Làng |
| 20 | Nút trong menu, túi đồ, người làng chạy ngay khi chạm (không trượt ra để hủy được), dễ bấm nhầm Hồi thành / Mua (`src/ui/Menu.js`, `BagPanel.js`, `NpcPanel.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`Menu.js`, `BagPanel.js`, `NpcPanel.js`, `HerbalistPanel.js`, `LongMachPanel.js`, `#finish`): chuyển toàn bộ sang `pointerup` có kiểm tra trượt `> 10px` để cuộn mượt không bấm nhầm |
| 21 | Nút Đánh có thể bị kẹt "đang giữ" sau khi rời ứng dụng; ngón thứ hai nhấc lên thì nhả cả ngón thứ nhất (chưa thử trên máy) (`src/ui/Hud.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`Hud.js`): theo dõi tập `attackPointers` đa điểm chạm trên `#btn-attack` và tự xả sạch khi `blur` / `visibilitychange` / xoay dọc |
| 22 | Xoay dọc điện thoại thì game dừng nhưng không mở menu, nhạc vẫn chạy; xoay lại là chơi tiếp ngay (`src/main.js`, `src/ui/OrientationGuard.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`main.js`, `OrientationGuard.js`): xoay dọc tự gọi `sound.suspend()`, nhả nút Đánh/Joystick và tự mở Menu tạm dừng |
| 23 | Bảng đổi hành mở từ menu không có nút Đóng (`src/ui/ElementPicker.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`ElementPicker.js`, `main.js`): có đủ nút `Đóng` và phím `Escape` |
| 24 | Thông báo chỉ hiện một dòng, cái mới đè cái cũ; vẫn đếm giờ khi đang mở bảng nên hết hạn mà chưa thấy (`src/ui/Hud.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`Hud.js`, `giao-dien.css`, `main.js`): nâng cấp **Hàng Đợi Toast Queue 3 dòng** xếp chồng không đè nhau và tự tạm dừng đếm giờ khi mở bảng UI |
| 25 | Màn tạo nhân vật không che nền: thanh máu, FPS, chữ người làng lộ ra lẫn với chữ; tiêu đề xuống 2 dòng (`src/ui/ElementPicker.js`, `src/giao-dien.css`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`WeaponCarousel3D.js` `body.carousel-3d-open` & `ElementPicker.js` `body.picker-open`): ẩn kín 100% HUD nền và giữ tiêu đề 1 dòng |
| 26 | Không giải thích cho người mới: "Cuồng nộ" là gì, 3 ô đen là 3 ấn triện, đi tới cổng làng để vào mê cung (`src/ui/Hud.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19 (`main.js`, `index.html`): thêm gợi ý tân thủ lần đầu (lưu `save.data.story`) cho Cổng Làng Đá Ong, 3 Ấn Triện & đồng hồ Cuồng Nộ kèm tooltip rõ ràng |
| 27 | Lặt vặt giao diện: nhãn phiên bản vẫn ghi "bản thử 2.9 lần 1"; chữ ghi nguồn / phiên bản nhỏ và mờ; đồng hồ, màn chết ghi chữ mỗi khung hình; cần điều khiển không tránh tai thỏ; thiếu `role`/`aria-label` cho nút; câu đố trống đồng dùng `86vh`; đo FPS bị lệch sau khi chuyển ứng dụng (`index.html`, `Hud.js`, `Joystick.js`, `style.css`, `main.js`) | Rà soát 2026-12-12 | ✅ Đã sửa 2026-12-19: cập nhật `#build-tag` rõ nét, cache chữ `Hud.setClock` & chỉ ghi `#death` 1 lần, `Joystick` tránh `safe-area-inset`, gắn đủ `role="button"` & `aria-label`, `#puzzle` chuẩn `86dvh` và tự hủy `bench` khi ẩn tab |
| 28 | Gậy thần chọn hệ nào cũng ra đòn hệ Thổ: đòn lấy hành của Đoản kiếm đang mặc, dù tay cầm gậy. Các vũ khí nghề và skill phụ khác cũng bị | HUY chơi bản chính thức 2026-12-13 | Đã sửa (`src/core/Player.js` attackElement, `src/core/Game.js`): có nghề mà ô vũ khí còn là món Tán tu thì đòn theo hệ nhân vật. Đã thử đủ 5 hệ khi mặc kiếm Thổ, ảnh `docs/anh-chup/3.10_gay_than_dung_5_he.jpg`. Chờ HUY thử |
| 29 | iPhone mức Thấp tụt dưới 20 FPS. Tìm thấy: 188 trụ đèn map 1 gom một khối nên vẽ hết cả map mỗi khung (470 nghìn tam giác, 2/3 toàn cảnh) | HUY thử trên iPhone 2026-12-20 | 🔄 Đã sửa trên máy 2026-12-20 (`src/render/splitInstances.js`, `FireDecor.js`, `BiomeDecor.js`, `Quality.js`): chia khối theo ô, ô ngoài màn hình không vẽ; mức Thấp cập nhật bóng cách khung. Map 1 từ khoảng 703 còn 273 nghìn tam giác mỗi khung. CHƯA đo lại trên iPhone, chưa chắc là nguyên nhân duy nhất. Mở game với `?do_may=1` để xem số đo chi tiết. Ảnh `docs/anh-chup/fps_map1_muc_thap.jpg` |

**Đề xuất cảm giác chơi từ rà soát 2026-12-12, chưa làm, chờ HUY chốt (đụng cân bằng / thiết kế):**
1. Giữ nút Đánh khóa chân ~40% (kiếm) đến ~50% (cung) thời gian, quái chỉ báo trước 0,8 giây: cho cần điều khiển hủy nửa sau đòn đánh.
2. Hồi thành thành bình máu miễn phí (tự hồi đầy mất ~8 phút, về làng đầy ngay).
3. Chết gần boss phải đánh lại ~100 quái: thêm điểm hồi sinh ở cổng boss khi đã mở.
4. Tinh anh 100 máu không khác thủ lĩnh hổ 72 máu (đánh mạnh hơn) là mấy.
5. Quái bỏ về không có dấu hiệu: thêm biểu tượng hoặc đổi màu thanh máu.
6. Chưa dùng điểm kinh nghiệm (exp) của quái: thêm thanh cấp / cảnh giới để người chơi muốn diệt từng bầy.
7. Hit-stop 70 ms mỗi đòn trúng làm đứng cả game 14–21% thời gian khi đánh liên tục.
8. Báo trước khi Cuồng nộ sắp hết (nháy đỏ + tiếng ở 60 giây); màn chết có tóm tắt (thời gian, số quái, tiền mất).
