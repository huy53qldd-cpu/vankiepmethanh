# Phiên 3 – Gemini trả lời (khối hào quang, phá giáp Kim, quái chết)

Cuộc trò chuyện: https://gemini.google.com/app/2007ce98b09db1d5

**Mô hình: Gemini 4 Hydrogen (cấp độ tư duy Cao).** Trước khi gửi, Claude thử lại Neon: câu hỏi một dòng treo hơn 3 phút không trả lời. Neon vẫn chưa dùng được.

## Lượt 1: vỡ định dạng
Gemini viết shader bằng template literal (dấu backtick). Các dấu này làm khối code markdown trên trang web bị cắt vụn thành 14 đoạn, mất thụt lề và mất `/**`. Không tách code chính xác được.
Claude gửi lại yêu cầu về định dạng: không dùng backtick, viết shader bằng mảng chuỗi `[...].join('\n')`, comment chỉ dùng `//`. **Quy tắc này nên ghi vào mọi đơn hàng sau.**

## Lượt 2: đủ 6 file sạch (đã ghi nguyên văn, khớp checksum 6/6)
- `src/vfx/shaders/hao_quang_shader.js`, `pha_giap_shader.js`, `quai_chet_shader.js`
- `src/vfx/effects/_khoi/hao_quang.js`: `createHaoQuang(scene, { origin (Vector3 sống), radius, height, color, coreColor, palette, style: 'boc_len' | 'xoay' | 'chop', intensity, quality, maxParticles })`. Trả về `{ update(dt), pulse(strength), setIntensity(v), setStyle(s), setColors({...}), dispose() }`. Gồm 3 lớp: vỏ trụ Fresnel (giữa thân trong suốt), vòng hoa văn dưới chân, hạt quay về camera.
- `src/vfx/effects/hieu_ung_kim.js` (DUY TRÌ, BÁM). Gồm 4 lớp: hào quang kiểu 'xoay'; lưới vết nứt Voronoi vàng trắng ôm thân, có dải răng cưa trống đồng; khiên vỡ đôi trên đầu (y = origin.y + range + 0,3) quay về camera; mảnh kim loại rơi. Hạt: 15 / 40 / 80. Khi `tMs` giảm (bị dính phá giáp lại), vết nứt và hào quang lóe lại một nhịp.
- `src/vfx/effects/quai_chet.js`. Gồm 4 lớp: khối sáng ôm thân, chớp rồi tan từ dưới lên; vòng sóng trên đất; tia tóe theo hướng đòn (khối `toe_hat`); hạt linh quang bay lên. Hạt: 20 / 50 / 120.

Phía game (Claude): `Monster.js` đo chiều cao thân từ model (`Box3`) rồi truyền vào `ctx.range` cho `hieu_ung_kim` và `quai_chet`. Trang lab dùng range 1,1.

## Kết quả Claude chạy thử: ĐẠT
- Lab: tụ lực, nhịp lặp, lóe lại khi `refresh()`, release sang fade đều đúng, dọn sạch sau khi xong. Quái chết đủ 3 nhịp.
- 5 phá giáp và 5 quái chết cùng lúc: 60 FPS ở mức Cao và Thấp. Hạt tối đa 1000 (Cao) / 175 (Thấp), trong giới hạn.
- Trong game: phá giáp bám theo hổ đang chạy, có khiên vỡ trên đầu. Khi quái chết, phá giáp tắt gọn rồi quái tan thành hạt sáng. 60 FPS, không lỗi console.
- Ảnh: `docs/anh-chup/1.7_p3_*`.

Ghi chú nhỏ (không chặn, để lượt góp ý sau nếu anh Huy muốn):
- Vòng dưới đất của `quai_chet` lệch sáng theo hướng đối xứng với hướng đòn: shader lấy `atan2(dir.z, dir.x)` nhưng trục uv bị lật khi xoay mặt phẳng. Rất khó thấy.
- Khối sáng lúc quái chết có dạng trụ, trông hơi giống "ống kính" hơn là ôm theo thân hổ (hổ dài, nằm ngang).
- Shader vết nứt Voronoi khá nặng (18 lần tính hash mỗi điểm ảnh). Máy tính vẫn 60 FPS, nhưng cần đo lại trên iPhone thật.
