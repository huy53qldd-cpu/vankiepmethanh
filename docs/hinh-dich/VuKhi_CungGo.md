# Vũ khí Cung gỗ của Tán tu (tt_cg, việc 2.8, tab 2)

HUY giao 2026-12-08. Gemini vẽ mẫu, HUY duyệt rồi tạo 3D trên hy3d.tencent.ai, Claude nén và gắn. Dây cung vẽ bằng code để kéo căng được, nên hình KHÔNG có dây.
Gửi trong cuộc trò chuyện của bức 2: https://gemini.google.com/app/51d1d501ddb61c5a, model 4 Neon.

## ĐƠN

Keep the art style, colours and materials of the jungle ruin game screenshot in this conversation. Generate one image, portrait 3:4: a clean reference for image-to-3D conversion. One single object only, centred, completely visible with a margin around it. Plain flat light grey background, no floor, no cast shadow, soft even lighting, no glow, no text, no watermark. Solid, chunky shapes that stay readable when small. Object: the simple wooden starter bow of a poor young villager in ancient Vietnam, as a northern Vietnamese woodcarver would make it. The bow stands upright, seen exactly from its side so that its whole curve is visible as one smooth open D-shaped arc, both tips pointing to the right. One single piece of dark honey-brown ironwood, thick and slightly flattened limbs that taper towards the tips, visible wood grain and a few knots, hand-carved and worn smooth. In the middle a grip wrapped with faded dark red cloth. Two short bindings of woven rattan, one above and one below the grip. Small carved notches at both tips. NO bowstring, no arrow, no quiver, no hands. No metal, no gold, no gems, no spikes. Not a Mongolian or Chinese recurve bow, not a tall asymmetrical Japanese bow, not a modern bow, not a crossbow.

## KẾT QUẢ

- 2026-12-08, hình 1 (cuối cuộc trò chuyện trên): gỗ, vải đỏ, mây quấn đẹp, nhưng đầu cánh cung uốn ngược kiểu cung Mông Cổ và hơi mảnh. CHƯA gửi HUY duyệt.
- Góp ý đã gửi: The wood, the red cloth grip and the rattan bindings are right, keep them exactly. Redo the shape, portrait 3:4, same background and same view: the limbs now curl outwards near the tips like a Mongolian recurve bow. Make one simple even arc like the letter D or a crescent moon, every part of the limbs bends only to the right, no S-curve, no kink beside the grip. Make the limbs about one and a half times thicker, tapering only a little, so they stay visible on a phone. The tips are short and blunt with one shallow notch each, firmly joined to the limb. Still no bowstring.
- 2026-12-08, hình 2 (cuối cuộc trò chuyện trên): dáng trăng khuyết, cánh dày, không dây. `docs/anh-chup/2.8_cung_hinh_mau.jpg`. HUY duyệt 2026-12-08, đã tạo 3D và gửi GLB cùng ngày.

## GẮN VÀO GAME (`src/render/weapons/cung_go.js`)

- Đã dùng model thật (1.500 mặt, 178 KB), `docs/anh-chup/2.8_cung_that.jpg`. Đổi model: `node tools/nen_do_vat.mjs cung_go <file.glb>`, ghi ra `src/assets/vu-khi/cung_go.glb`, game tự dùng. Code tự dò báng cung và hai đầu cánh, model xoay hướng nào quanh trục đứng cũng được, chỉ cần đứng thẳng.
- Động tác tính bằng code (kéo tay chân tới đích), không có clip. Tay trái nắm báng, cung gắn cứng vào nắm tay nên xoay theo cổ tay (HUY chê bản cũ 2026-12-08). Nhịp 1, 2 nghiêng khoảng 20° và 11° (bản cũ 66° làm cung che mặt); bù lại, bắn thẳng lên trên màn hình thì cung trông mảnh. Nhịp 3 quỳ, kéo căng hết cỡ; đang chạy thì không quỳ.
- Tư thế chuẩn (HUY tả 2026-12-08): lưng thẳng, tay trái duỗi hết cỡ, ngực trái căng, trọng tâm ở chân sau; nhịp 3 quỳ, ghì giữ khoảng 0,3 giây. Buông dây thì tay phải văng ra sau. Đang chạy thì chân giữ nhịp chạy.
- Ảnh: `docs/anh-chup/2.8_cung_tu_the_chuan.jpg`, `2.8_cung_duoi_sang_dai.jpg`; bản cũ: `2.8_cung_dong_tac.jpg`, `2.8_cung_mui_ten.jpg`. Chưa thử trên iPhone.
