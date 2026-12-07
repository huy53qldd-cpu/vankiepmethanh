---
name: vfx-gemini
description: Vòng làm việc giữa AI chính (Claude) và AI VFX (Gemini 4 Neon trên trang web gemini.google.com, điều khiển qua trình duyệt có sẵn của ứng dụng Claude) cho việc 1.7 trở đi - soạn đơn hàng một phiên VFX, gửi Gemini, lấy code về, chạy thử trên vfx-lab, chụp ảnh, gửi lại góp ý tối đa 3 lượt, rồi báo anh Huy duyệt. Dùng khi anh Huy bảo "làm phiên VFX tiếp", "giao Gemini phiên N", "cho 2 AI làm VFX".
---

# Vòng làm việc VFX Claude ↔ Gemini

Quyết định 2026-12-07 (GDD mục 14): Claude tự gửi đơn hàng cho Gemini, Gemini vẫn là bên VIẾT VFX. Claude chỉ điều phối, chạy thử, góp ý.
Cách nối: **trang web Gemini (tài khoản Google AI Pro của anh Huy, model Neon) trong trình duyệt có sẵn của ứng dụng Claude** (tool `mcp__Claude_Browser__*`). Gói Pro không cho gọi Neon qua API miễn phí (hạn mức 0); `scripts/gemini.mjs` chỉ dùng nếu sau này anh Huy bật thanh toán API.

## Nguyên tắc không được phá
- Claude KHÔNG tự viết hay sửa nội dung hiệu ứng trong `src/vfx/effects/` và `src/vfx/shaders/`. Lỗi gì cũng gửi lại Gemini sửa. Được phép sửa tạm NGAY TRÊN TRANG (không ghi file) để chẩn đoán lỗi, rồi đưa kết quả chẩn đoán vào góp ý.
- Gemini cần đổi giao diện GDD 11.5 hay sửa file ngoài thư mục VFX → không làm, hỏi anh Huy (2–3 phương án, ghi đề xuất).
- Chỉ gửi nội dung kỹ thuật của dự án; không gửi thông tin cá nhân của anh Huy. Không đụng tới phần nào khác của tài khoản Google (không đăng xuất, không đổi cài đặt, không mở cuộc trò chuyện cũ không liên quan).
- Câu hỏi Gemini đặt ra: trả lời được từ GDD / đơn hàng / code thì Claude trả lời; còn lại (thiết kế, mục ⚠) thì dừng và hỏi anh Huy.
- Chưa có lời "đạt" của anh Huy thì không commit / push.

## Thao tác với trang Gemini (đã chạy được ở phiên 1)
- Mở: `preview_start` với url `https://gemini.google.com/app` (phiên mới) hoặc link cuộc trò chuyện cũ (lượt góp ý). Nếu trang hiện nút "Sign in": dừng, nhờ anh Huy đăng nhập (gọi `tabs_context` trước để chắc khung trình duyệt đang hiện).
- Chọn model: bấm nút chọn chế độ ở góc trên ("Gemini Hydrogen ˅") → chọn mục "4 Neon". Kiểm tra lại nút ghi "Neon".
- Dán nội dung dài (KHÔNG gõ phím, vì Enter sẽ gửi): `javascript_tool` tạo `DataTransfer` chứa text, rồi phát sự kiện `paste` vào `rich-textarea .ql-editor`. Kiểm tra `innerText` có đủ đầu và cuối. Sau đó bấm nút có aria-label "Gửi tin nhắn".
- Chờ trả lời: lặp kiểm tra nút "Ngừng tạo câu trả lời" còn hay không, mỗi lần chờ ≤ 35 giây (javascript_tool tự hủy sau 45 giây).
- Lấy câu trả lời: nút "Sao chép" bị chặn (không ghi được bộ nhớ tạm), gửi về localhost cũng bị chặn. Cách dùng được: dựng markdown từ `model-response` cuối (thay mỗi `code-block`/`pre` bằng khối ```js), lưu vào `window.__md`, đọc ra từng đoạn ≤ 15000 ký tự rồi ghi file bằng Write.
- **Bắt buộc so khớp**: tính checksum từng khối code trên trang và từng file đã ghi (cùng hàm băm, bỏ `\r` và dòng trống cuối). Khác nhau thì ghi lại, không chạy thử file sai.

## Các bước một phiên
1. **Soạn đơn hàng** `docs/gemini/PhienN_VFX.md` theo bảng phiên ở `docs/DonHangVFX_GD1.md` mục 5. Chép mẫu `docs/gemini/Phien1_VFX.md`: phần trên dòng `=====` là ghi chú cho người, phần dưới gửi đi. Phiên sau phải kèm:
   - nội dung từng vfxId lấy đúng từ đơn hàng mục 4 (timing, budget, aimType, ctx game truyền vào và độ cao thực tế);
   - danh sách khối `_khoi/` đã có, kèm phần chú thích API ở đầu mỗi khối (đọc từ file), để Gemini dùng lại chứ không viết lại;
   - thông tin camera: camera cố định, ở phía +X +Z của nhân vật (yaw 45°, nghiêng 55°, cách 18 m), nhìn về −X −Z;
   - mục "Hợp đồng giao diện" và "Khi xong, trả về" giữ nguyên như phiên 1;
   - quy tắc định dạng (bài học phiên 3): KHÔNG dùng dấu backtick trong code, shader viết bằng mảng chuỗi nháy đơn `[...].join('\n')`, comment chỉ dùng `//`. Backtick của template literal làm khối code trên trang web vỡ vụn, không tách được.
2. **Gửi** trong cuộc trò chuyện MỚI (mỗi phiên một cuộc trò chuyện), model Neon. Ghi link cuộc trò chuyện vào `docs/gemini/pN_traloi_1.md`.
3. **Lấy code, ghi file, so khớp checksum.** Lưu phần mô tả và câu hỏi của Gemini vào `docs/gemini/pN_traloi_<lượt>.md`.
4. **Kiểm tra code**:
   - đúng dạng `export default { id, budget, create(ctx) }`, `id` trùng tên file;
   - không viết cứng màu / thời gian; không import gì ngoài `three` và file trong thư mục VFX;
   - `dispose()` không dispose đồ dùng chung; không tạo geometry/material mới mỗi khung;
   - budget đúng đơn hàng; hiệu ứng người chơi không dùng tím;
   - shader: chú ý `smoothstep` có edge0 > edge1 (không xác định trên GLSL ES), alpha nhân hai lần với AdditiveBlending;
   - `npm run build` chạy không lỗi.
5. **Chạy thử trên vfx-lab** (preview "game" trong `.claude/launch.json`, mở `/vfx-lab.html`, `resize_window` 1280×720 cho giống màn ngang):
   - mỗi vfxId: nhãn phải là "THẬT"; console không lỗi;
   - để chụp đúng nhịp: gọi `__lab.vfx().play(id, {..., timing: {charge×k, burst×k, fade×k}})` (k = 10–20) rồi chụp giữa nhịp bùng nổ; dùng `zoom` vào vùng nhân vật – mục tiêu;
   - thử 3 mức Thấp / Trung / Cao và ít nhất 2 hành (kim, hoa);
   - hiệu ứng DUY TRÌ: kiểm tra lặp nhịp burst và nút "Kết thúc hiệu ứng duy trì";
   - vào game (`/`) đánh quái để xem hiệu ứng trong tình huống thật; ghi số hiệu ứng / hạt khi đông quái;
   - lưu ảnh vào `docs/anh-chup/1.7_pN_<vfxId>.jpg`.
6. **Góp ý** nếu chưa đạt: viết `docs/gemini/pN_gopy_<lượt>.md` (hiệu ứng nào, nhịp nào, thấy gì, đã chẩn đoán gì, muốn gì; lỗi console nguyên văn) rồi gửi tiếp trong CÙNG cuộc trò chuyện. Yêu cầu Gemini chỉ gửi lại file đã sửa, đầy đủ. Tối đa 3 lượt góp ý; quá thì dừng, báo anh Huy.
7. **Báo cáo** anh Huy theo GDD mục 13: đã xong · ảnh chụp · FPS / số hạt · cách tự xem (link vfx-lab) · việc cần quyết · lỗi đã biết · số lượt đã trao đổi với Gemini. Cập nhật PLAN (1.7: phiên nào xong). Chờ anh Huy nói đạt rồi mới commit + push.

## Bài học phiên 5–10
- Nhiều phiên chạy song song được, mỗi phiên một tab và một cuộc trò chuyện riêng. Bản nháp đồng bộ giữa các tab nên phải xóa ô nhập trước khi dán.
- Đầu đơn hàng ghi rõ "chỉ cần mã nguồn dạng văn bản", nếu không Neon có thể từ chối vì tưởng phải tạo ảnh / video.
- Xem nhanh: tự gọi `update` từng 10 ms rồi vẽ nhiều thời điểm vào một canvas, chụp một ảnh là thấy cả hiệu ứng. Ảnh chụp có thể trễ một khung, chụp lại đến khi đúng.
- Gemini hay hỏng khi làm vỏ cầu hoặc tấm phẳng trùm quanh thân. Khí, khói quanh thân: bảo dùng `_khoi/khi_than.js`. Vết nứt trên thân: `nut_dong_nhan_shader.js`.
- Vẽ 2 lượt (depth rồi màu) phải có `polygonOffset` ở lượt depth, nếu không sẽ có vệt sọc.

## Khi trang Gemini lỗi
- Trang đòi đăng nhập / xác minh: dừng, nhờ anh Huy làm trong khung trình duyệt.
- Không thấy "4 Neon" trong danh sách hoặc báo hết lượt dùng trong ngày: báo anh Huy, không tự đổi sang model khác.
- Neon trả lời kiểu "Là một mô hình ngôn ngữ, tôi không thể trợ giúp…" cho cả câu hỏi Three.js một dòng, hoặc treo không trả lời: coi như hết lượt (gặp ngày làm phiên 2–3). Thử lại sau, không tự chuyển model. 4 Carbon cần nâng cấp gói trả phí, không bấm.
- Câu trả lời bị cắt giữa chừng: gửi "Viết tiếp từ chỗ bị cắt, gửi lại đầy đủ file <tên>".
- Giao diện trang đổi làm các bước trên không chạy: thử tối đa 2–3 cách, rồi dừng và báo anh Huy.
