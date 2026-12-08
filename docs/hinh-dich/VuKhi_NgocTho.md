# Vũ khí Mảnh ngọc tàn phiến của Tán tu (tt_nt), tab 3

HUY giao 2026-12-08. Gemini vẽ hình, HUY duyệt rồi tạo 3D trên https://hy3d.tencent.ai, gửi GLB.
Nén: `node tools/nen_do_vat.mjs ngoc_tho <file gốc.glb>` → `src/assets/vu-khi/ngoc_tho.glb` (khoảng 740 mặt, ảnh 128, cao 0,08 m).
Hiệu ứng: phiên 16, `docs/gemini/Phien16_VFX.md`.

## Đơn hình

Gửi cuộc trò chuyện MỚI, model 4 Neon (không dùng cuộc trò chuyện của bức 2 vì tab 2 đang gửi hình cung ở đó):

Art style: hand-painted stylised 3D asset of a mobile action RPG set in ancient Vietnam, natural earthy materials, crisp readable forms. Generate one square 1:1 image: a clean reference for image-to-3D conversion. One single object only, centred, completely visible with a margin around it. Plain flat light grey background, no floor, no cast shadow, soft even lighting, no glow, no magic effect, no text, no watermark. Object: a raw, uncut jade pebble, the humble starting weapon of a wandering Vietnamese cultivator of the Dong Son age. Palm-sized, slightly taller than wide, an irregular rounded river stone with a few broad chipped facets. Rough pale grey-brown stone rind covers about half of it; where the rind has broken away, smooth pale milky grey-white jade shows, with faint veins. Neutral colours only, because the game tints the jade later: no green, no blue. One thin plain twisted hemp cord is tied once around it, lying tight against the stone, with a small flat knot and no loose ends. No metal, no carving, no dragon, no gold, no hole, not a cut gemstone, not a crystal cluster. Solid, chunky shape that stays readable when very small. Seen from the front and slightly from above.

## Kết quả

Vẽ 1 lần, 2026-12-08: `docs/anh-chup/2.8_ngoc_hinh_mau.jpg` (chụp màn hình), bản gốc 2048 x 2048 ở https://gemini.google.com/app/0218d2d70e28318c. HUY không chọn ("Vẽ lại", 2026-12-08).

Lần 2: một hình 4 kiểu, `docs/anh-chup/2.8_ngoc_4_kieu.jpg` (1 sỏi ngọc tròn, 2 mảnh ngọc vỡ góc cạnh, 3 đĩa ngọc có lỗ khắc tia mặt trời, 4 ngọc trong giỏ mây). HUY không chọn kiểu nào (2026-12-08).

## Đơn hình lần 3 (HUY 2026-12-08: miếng ngọc tàn phiến, sáng nhàn nhạt, khắc một phần chim Lạc)

Cuộc trò chuyện MỚI, model 4 Neon. Tin 1 để HUY duyệt (có ánh sáng):

Art style: hand-painted stylised 3D asset of a mobile action RPG set in ancient Vietnam, crisp readable forms. Generate one square 1:1 image of one single object, centred, completely visible with a margin around it, on a plain dark grey background, no hand, no text, no watermark. Object: a broken fragment of an ancient Dong Son jade disc, palm-sized, a relic weapon of a wandering Vietnamese cultivator. It is one thick flat shard, about as thick as a finger, roughly a third of the original round disc: one edge is the smooth curved outer rim, the other edges are rough, jagged breaks. The carving on its face is cut off by the break, so only PART of a Lac bird remains: the long straight beak, the crested head, the neck and the front of one outstretched wing, in the flat geometric line style of the birds on Dong Son bronze drums. A narrow band of short parallel strokes follows the curved rim. The lines are wide, deep and few, readable when very small. Material: old, smooth, milky pale grey-white jade, slightly translucent, with faint veins, a few hairline cracks and a little brown weathering in the grooves. Nearly neutral colour, because the game tints it later. A faint, calm, pale light comes from inside the jade, a little stronger in the carved lines, with only a very thin soft halo: subtle, not dazzling, no rays, no particles. No metal, no gold, no cord, no dragon, no phoenix, no Chinese characters, no hole. Seen from the front, turned slightly so that the thickness shows.

Tin 2, sau khi HUY duyệt (bản để tạo 3D): The same object, exactly the same shape and carving, as a clean reference for image-to-3D conversion: plain flat light grey background, soft even lighting, no glow, no halo, no cast shadow.

Kết quả tin 1 (2026-12-08): `docs/anh-chup/2.8_manh_ngoc_hinh_mau.jpg` (chụp màn hình), bản gốc ở https://gemini.google.com/app/f3ea13db03a37312. HUY duyệt 2026-12-08. Tin 2 (bản tạo 3D, cuối cuộc trò chuyện đó): `docs/anh-chup/2.8_manh_ngoc_ban_3d.jpg`. HUY đã tạo 3D và gửi GLB cùng ngày.

## Trong game

`src/render/weapons/ngoc_tho.js`: động tác 3 nhịp và mảnh ngọc, model thật (37 KB), `docs/anh-chup/2.8_manh_ngoc_that.jpg`. Bản cao 0,26 m HUY chê to như cái bánh (2026-12-08), chốt: bé bằng hai ngón tay (0,08 m), lơ lửng trong lòng bàn tay, hào quang rộng khoảng 300%. Mặt khắc chim ngả về camera. Hào quang: `hao_quang_ngoc` của Gemini (phiên 17), gắn bằng `src/vfx/WeaponGlow.js`.
Cách đánh (HUY 2026-12-08, dùng cho mọi vũ khí ngọc): tay trái giữ ngọc, linh khí từ ngọc chạy qua hai cánh tay, lòng bàn tay phải sáng rồi tung chưởng, quả cầu sao chổi rời tay là tay tắt. Nhịp 1 từ hông, nhịp 2 từ trên vai, nhịp 3 dang tay vận lâu rồi hai tay cùng đẩy. Hiệu ứng phiên 18.
Đã thử: đứng bắn, chạy bắn, hệ Thủy và Hỏa; hổ xám mất 4,4 / 4,4 / 5,3 máu (máu 12).
Ảnh: `docs/anh-chup/2.8_ngoc_chuong_1.jpg`, `2.8_ngoc_chuong_3.jpg`, `2.8_ngoc_chuong_3_thuy.jpg`.
