# Đơn hàng: map theo hành (việc 3.3)

Trạng thái: **CHỜ HUY DUYỆT ĐƠN** rồi mới gửi Gemini 4 Neon (tối đa 3 vòng góp ý mỗi phiên).

## Đã làm tạm bằng code (2026-12-12)
- Màu trời, sương, ánh lửa theo hành đè lên theme Phế tích (`src/data/themes.json` mục `_byElement`). Kim giữ nguyên.
- Cột bẫy 4 hành dùng hiệu ứng tạm (`src/vfx/placeholder/index.js`: `bay_cot_moc`, `bay_cot_thuy`, `bay_cot_hoa`, `bay_cot_tho`).
- Ảnh: `docs/anh-chup/3.3_mau_tam_4_hanh.png`.

## Cần Gemini làm
### A. Hình đích 4 hành (mỗi hành 1 bức 16:9, cùng góc nhìn hình đích bức 4 Phế tích)
Prompt chung (tiếng Anh cho Gemini):
> Top-down 3/4 view of a mobile action RPG maze level, ancient Vietnamese ruins swallowed by jungle, same camera and style as the attached reference. Theme: {HÀNH}. Stylized, readable floor, walls 2 m tall, Dong Son bronze drum motifs. No characters, no UI, no text.

- Mộc: jade green, giant roots, vines, moss, fireflies.
- Thủy: blue, shallow streams across the floor, waterfalls on walls, wet stone (no ice scenery).
- Hỏa: red orange, cracked lava seams, ember braziers, scorched bricks, Hỏa ấn marks.
- Thổ: earthy yellow, broken laterite rocks, sand drifts, collapsed pillars.

Từ hình duyệt: cắt tấm vân sàn, tường, đầu tường (như `docs/hinh-dich/phe-tich/`), chép vào `src/assets/<thư mục theme>`.

### B. VFX cột bẫy (AI VFX, theo `docs/PROMPT_VFX_GEMINI.md`, giao diện GDD 11.5)
| vfxId | Hành | Mô tả |
|---|---|---|
| bay_cot_moc | Mộc | Cột gai dây leo trồi lên, vòng lá báo trước |
| bay_cot_thuy | Thủy | Cột nước phun, vòng sóng báo trước |
| bay_cot_hoa | Hỏa | Cột lửa, vết nứt đỏ báo trước |
| bay_cot_tho | Thổ | Cột đá trồi, vết nứt đất báo trước |
Yêu cầu chung GDD 2.4: phần mặt đất rõ nhất, thân cột trong suốt, mức Thấp chỉ vẽ mặt đất.
