# Đồ vật và quái 3D của phòng mẫu (việc 2.5e, tab 3)

HUY tạo model trên https://hy3d.tencent.ai từ hình Gemini (`DonHang_PhongMau.md`), tải GLB, gửi Claude nén và ghép.
Cài đặt: Image-to-3D, Single Image, 3DGeneration-V3.1, Model face count 50k.

## Tiến độ

| Món | Tên file | Số mặt | Cao (m) | Ảnh | Trạng thái |
|---|---|---|---|---|---|
| Tinh linh cây | tinh_linh_cay | 6.000 | 2,8 (cả sừng) | 1024 | HUY duyệt 2026-12-08 ("Đạt"), đã ghép vào map 1 |
| Trụ biểu | tru_bieu | 2.500 | 2,8 | 512 | HUY duyệt 2026-12-08 ("Đạt cả 3"), đã ghép vào game |
| Cổng làng | cong_lang | 9.000 | 4,6 | 1024 | HUY duyệt 2026-12-08 ("Đạt cả 3"), đã ghép vào game |
| Rễ đa | re_da.webp (hình, không 3D) | 8 | theo tường | 1024 | HUY duyệt 2026-12-08 ("Đạt cả 3"), đã ghép vào game |
| Hổ xám | ho_xam | 5.000 | 1,5 | 1024 | HUY duyệt 2026-12-08 ("Đạt"), đã ghép vào map 1 |

Số mét là đề xuất, sửa ở bảng MON trong `tools/nen_do_vat.mjs`.

## Nén

    node tools/nen_do_vat.mjs tru_bieu <file gốc.glb>

Ghi ra `src/assets/do-vat/tru_bieu.glb`: chân ở y = 0, tâm ở giữa, mặt trước quay về +Z. Model quay sai hướng thì thêm `--xoay 90`. Cần Python có PIL.

## Xem thử

http://localhost:5173/xem-do-vat.html?mon=tru_bieu (chỉ chạy trên máy, không vào bản build).

## Hổ xám

    python -I -X utf8 tools/gan_xuong_ho.py <file gốc.glb> <thư mục tạm>

- Gắn vào bộ xương hổ cũ (Quaternius, CC0), dùng lại 4 động tác đứng, đi, chạy, vồ; động tác cào làm thêm trong script (bảng CAO). Không dùng `nen_do_vat.mjs` cho hổ, sẽ mất xương.
- Trong game: `src/render/tiger.js`. `makeModel('tiger')` trong `models.js` dùng hổ mới khi đã gọi `loadTiger()` (`main.js`), chưa gọi thì dùng hổ cũ (trang thử VFX). HUY duyệt xong thì bỏ được phần hổ cũ.
- Tinh anh Hổ thành tinh dùng chung model, to hơn và lông đỏ.
- Chém thử: http://localhost:5173/thu-ho.html (game thật, luôn có 3 con hổ quanh nhân vật, không vào bản build).
- HUY góp ý 2026-12-08: hổ chìm quá, cho trắng hơn. Lông tự sáng theo ảnh màu (`SELF_LIGHT` trong `tiger.js`), không bị đèn của map nhuộm xanh.
- HUY yêu cầu 2026-12-08: vồ trúng thì dừng trước người, vẫn mất máu, rồi giơ vuốt cào bằng 80% cú vồ. Làm bằng `front` và `followUp` trong `monsters.json`, xử lý ở `src/ai/Monster.js`. Cào báo trước 0,8 giây theo GDD 9.3. Tinh anh chỉ dừng trước người, chưa có cào.
- Đã thử: hổ đuổi, hiện vạch, vồ trúng mất 5,5 máu, cào mất 4,4, chạy ra thì né được cả hai, 4 nhát thì chết. Chưa đo FPS trên iPhone. Ảnh: `docs/anh-chup/2.5e_do_vat_ho_*.jpg`.

## Tinh linh cây

    python -I -X utf8 tools/gan_xuong_cay.py <file gốc.glb> <thư mục tạm>

- Xương và 3 động tác (đứng, đi, gọi rễ) làm riêng trong script, không dùng hoạt ảnh của ai. Không dùng `nen_do_vat.mjs`, sẽ mất xương.
- Trong game: `src/render/treeSpirit.js`, ghép giống hổ (`loadTreeSpirit()` trong `main.js`, `makeModel('tree_spirit')` trong `models.js`). Chỉ số và đòn giữ nguyên.
- Đánh thử: http://localhost:5173/thu-ho.html?cay
- Đã thử: đi theo, giơ tay khi vòng cảnh báo hiện, đập xuống thì rễ trồi lên, trúng mất 8 máu, chạy ra thì né được, 3 nhát thì chết. Chưa đo FPS trên iPhone. Ảnh: `docs/anh-chup/2.5e_do_vat_cay_*.jpg`.

## Ghép vào phòng (`src/map/RoomModels.js`)

    import { hasRoomModel, loadRoomModels, placeRoomModel } from './map/RoomModels.js';
    await loadRoomModels(['tru_bieu']);
    group.add(placeRoomModel('tru_bieu', posts, { color: '#ffffff', emissive: '#3a3028' }));

- `posts`: [{ x, z, dx, dz, y, scale }], cùng dạng với `placeFire` trong `FireDecor.js`. Bao nhiêu chỗ cũng một lượt vẽ.
- `hasRoomModel(tên)` trả về false khi chưa có file, lúc đó giữ hàng tạm.
- `emissive` thay cho ánh lửa tính sẵn trên gạch, vì model không có phần tính sẵn đó.
- Import file này là mọi GLB trong `src/assets/do-vat/` vào bản build, nên không để file thử ở đó.

### Số liệu (map 1, theme phe_tich)

Đã ghép vào `FireDecor.js`, `Village.js`, màu ở `themes.json` (`posts`, `roots`). Mỗi trụ là một khối riêng để máy chỉ vẽ trụ trong khung hình (gom chung thì nặng gấp đôi). Rễ đa gọi `loadRoots()` trước; `makeRoots` không còn await.

- Trụ biểu, thay "trụ đèn tạm" trong `FireDecor.js`: `placeRoomModel('tru_bieu', chỗ, { color: '#ffe0c0', emissive: '#8a5a38' })`. Trụ và lửa cùng dời ra khỏi tường thêm 0,2 m so với `posts` (hoặc tăng `posts.inset` lên 0,3). Ô đèn thông 4 phía, trống từ 1,92 đến 2,10 m, rộng khoảng 0,2 m: `BOX = { y: 1.9, radius: 0.11, range: 0.24 }`.
- Rễ đa: `group.add(await makeRoots([{ x, z, dx, dz }], { height: map.wallHeight, color: '#ffe8d0', emissive: '#6a5844' }))`. x, z nằm đúng mặt tường. Chỉ đặt ở mặt tường quay về camera (dx = 1 hoặc dz = 1), cần khoảng 3,4 m tường trống, tránh trụ và trống đồng.
- Cổng làng, thay `makeGate()` trong `Village.js`: `placeRoomModel('cong_lang', [{ x: 0.3, z: 14, dx: 1, dz: 0, scale: 1.15 }], { emissive: '#4a4038' })`. Màn sương thu lại `scale (0.55, 0.68)`, `y = 1.08`. Lòng cổng rộng 1,6 m, cao 2,15 m, sâu 3,3 m (chưa nhân 1,15). Vùng chặn cũ dừng ở x = 1,9, mặt cổng mới ra tới khoảng x = 2,2 nên nới thêm 0,3 m.

Ảnh: `docs/anh-chup/2.5e_do_vat_tru_re_1.jpg`, `_tru_re_2.jpg`, `_cong_lang.jpg`. Chưa đo FPS trên iPhone.

## Đã thử (2026-12-08)

Dùng model thân nhân vật của Tencent làm file thử, đã xóa sau khi thử: 50.004 mặt, 28 MB còn 6.000 mặt, 420 KB (2.500 mặt: 318 KB). Đặt 5 chỗ: 1 lượt vẽ. Ảnh: `docs/anh-chup/2.5e_do_vat_thu.jpg`. Chưa thử trên iPhone.

## Đơn hình rễ đa (đã gửi 2026-12-08)

`phong-mau/3_re_da.jpg` vẽ chéo góc, dán lên tường sẽ méo, nên cần hình nhìn thẳng. Gửi trong cuộc trò chuyện của bức 2 (`DonHang_PheTich.md`), model 4 Neon:

Keep exactly the art style, colours and materials of your jungle ruin game screenshot. Generate one square 1:1 image: a game sprite sheet of 2 items, one in the top half and one in the bottom half, separate, each with a clear margin. Background: one perfectly flat pure magenta colour (#FF00FF) everywhere, also between the roots. Even neutral daylight, no cast shadows, no wall, no ground, no leaves, no text, no watermark. No pink or purple in the roots. Top half: thick twisted banyan roots flat against an invisible wall, seen straight from the front, no perspective, coming over the top edge of the wall and growing down to its foot. Bottom half: banyan roots spreading over flat ground, seen straight from above, no perspective, starting along the top side and getting thinner towards the bottom. Dark brown bark.

Lần 1: phần dưới sàn giống gốc cây, không nối với phần trên tường. Lần 2 xin một tấm liền, gập ở đường giữa hình: nửa trên dán tường, nửa dưới nằm sàn. Bản xem: `docs/anh-chup/2.5e_do_vat_re_da_xem.jpg` (chụp màn hình), bản gốc 2048 x 2048 ở cuối cuộc trò chuyện. HUY duyệt 2026-12-08, bản tải về: `docs/anh-chup/2.5e_do_vat_re_da_goc.jpg`. Tách nền: `python -I -X utf8 tools/anh_do_vat.py re_da <hình gốc>`.
