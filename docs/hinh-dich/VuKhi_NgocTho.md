# Vũ khí Ngọc thô của Tán tu (tt_nt), tab 3

HUY giao 2026-12-08. Gemini vẽ hình, HUY duyệt rồi tạo 3D trên https://hy3d.tencent.ai, gửi GLB.
Nén: `node tools/nen_do_vat.mjs ngoc_tho <file gốc.glb>` → `src/assets/vu-khi/ngoc_tho.glb` (800 mặt, ảnh 256, cao 0,16 m).
Hiệu ứng: phiên 16, `docs/gemini/Phien16_VFX.md`.

## Đơn hình

Gửi cuộc trò chuyện MỚI, model 4 Neon (không dùng cuộc trò chuyện của bức 2 vì tab 2 đang gửi hình cung ở đó):

Art style: hand-painted stylised 3D asset of a mobile action RPG set in ancient Vietnam, natural earthy materials, crisp readable forms. Generate one square 1:1 image: a clean reference for image-to-3D conversion. One single object only, centred, completely visible with a margin around it. Plain flat light grey background, no floor, no cast shadow, soft even lighting, no glow, no magic effect, no text, no watermark. Object: a raw, uncut jade pebble, the humble starting weapon of a wandering Vietnamese cultivator of the Dong Son age. Palm-sized, slightly taller than wide, an irregular rounded river stone with a few broad chipped facets. Rough pale grey-brown stone rind covers about half of it; where the rind has broken away, smooth pale milky grey-white jade shows, with faint veins. Neutral colours only, because the game tints the jade later: no green, no blue. One thin plain twisted hemp cord is tied once around it, lying tight against the stone, with a small flat knot and no loose ends. No metal, no carving, no dragon, no gold, no hole, not a cut gemstone, not a crystal cluster. Solid, chunky shape that stays readable when very small. Seen from the front and slightly from above.

## Kết quả

Vẽ 1 lần, 2026-12-08: `docs/anh-chup/2.8_ngoc_hinh_mau.jpg` (chụp màn hình), bản gốc 2048 x 2048 ở https://gemini.google.com/app/0218d2d70e28318c. HUY không chọn ("Vẽ lại", 2026-12-08).

Lần 2: một hình 4 kiểu, `docs/anh-chup/2.8_ngoc_4_kieu.jpg` (1 sỏi ngọc tròn, 2 mảnh ngọc vỡ góc cạnh, 3 đĩa ngọc có lỗ khắc tia mặt trời, 4 ngọc trong giỏ mây). Chờ HUY chọn số, rồi nhờ Gemini vẽ riêng kiểu đó để tạo 3D.

## Trong game

`src/render/weapons/ngoc_tho.js`: động tác 3 nhịp và viên ngọc. Chưa có `src/assets/vu-khi/ngoc_tho.glb` thì dùng cục đá HÀNG TẠM; có file là tự nhận. Viên ngọc lơ lửng sát lòng bàn tay, bay sang tay đang đẩy.
Đã thử: đứng bắn, chạy bắn, trúng hổ xám mất 9,2 máu mỗi viên (máu 12), 2 viên là chết. Đoản kiếm cùng lúc đó: 3,6 mỗi nhát, 4 nhát. Số lấy từ Excel (hệ số 0,46 so với 0,2), chưa chỉnh.
Ảnh: `docs/anh-chup/2.8_ngoc_dong_tac.jpg`, `2.8_ngoc_chay_ban.jpg`.
