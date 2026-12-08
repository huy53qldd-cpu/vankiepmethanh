# Đơn hàng hình mẫu đồ mặc 3D (HUY duyệt thử 2026-12-08)

HUY: mặc đồ kiểu MU. Một bộ xương chung, mặc món nào hiện món đó, không làm lại cả nhân vật cho mỗi set.
Thử trước: thân gốc + mũ + giáp tay. Ổn mới làm áo, quần, giáp chân.
Gửi trong cuộc trò chuyện của bức 2: https://gemini.google.com/app/51d1d501ddb61c5a. Model 4 Neon. Mỗi hình = phần CHUNG + dòng của hình.

## CHUNG

Keep the art style, colours and materials of your game screenshot and equipment icons above. Generate one image: a clean reference for image-to-3D conversion. One single subject only, centred, completely visible with a margin around it. Plain flat light grey background, no floor, no cast shadow, soft even lighting, no glow, no text, no watermark. Solid, clearly separated shapes that stay readable when small. Nothing Japanese, nothing Chinese opera style. Subject:

## HÌNH

1. than_goc_truoc (3:4): the same young Dai Viet hero from the screenshot WITHOUT any armour, as the base body of a game character that armour pieces will be put on later. Full body, seen exactly from the front at chest height, standing straight in a symmetrical A-pose, arms straight and held 45 degrees away from the body, palms facing down, fingers slightly apart, legs straight and slightly apart. Slim and athletic, adult proportions, calm face, black hair tied in a small low compact topknot, thin red headband without hanging tails. Plain close-fitting brown cotton short jacket with a cross-over collar and sleeves ending just above the elbow, bare forearms, narrow red cloth belt without hanging ends, close-fitting dark brown trousers ending at mid-calf, bare lower calves, simple straw sandals. No weapon, no armour, no metal, no cape, no loose cloth.
2. than_goc_sau (3:4): exactly the same unarmoured character, same clothes, same proportions, same A-pose, same size in the image, now seen exactly from the back.
3. mu (1:1): the Dai Viet officer helmet from your last helmet icon, exactly the same design, as an empty object without a head: smooth rounded dark iron bowl, small gold lotus bud finial, short red tassel lying against the bowl, gold brow band with one small Dong Son sun star, neck guard of teal scales at the sides and back. Seen from the front and slightly from the right at eye level, the opening for the face is clearly visible and empty.
4. giap_tay (1:1): ONE single forearm bracer, not a pair, from your equipment icons, exactly the same design: a closed tube of red lacquered leather with gold metal plates at the wrist and elbow ends and gold Ly dynasty curls on the outer face, two flat leather straps on the inner side without hanging laces. Empty, no arm and no hand inside, both ends open. Standing upright, elbow end up, seen from the front and slightly from the right.

## KẾT QUẢ (Gemini 4 Neon, 2026-12-08, chờ HUY duyệt và tạo 3D)

Ảnh xem nhanh ở `do-mac/` (556 px, `tong_hop.jpg` gộp thân gốc, mũ, giáp tay). Bản gốc (1752 x 2336 và 2048 x 2048) nằm ở cuối cuộc trò chuyện ở trên.
- HUY chọn vẽ lại thân gốc: áo chéo vạt và dép xỏ ngón dễ nhầm đồ Nhật. Bản mới (`1_than_goc_truoc.jpg`): áo cánh nâu cổ tròn cài khuy giữa, quần nâu xắn gấu, chân đất. Không dùng 2 hình thân gốc cũ trong cuộc trò chuyện.
- Không cần hình nhìn từ sau: model 3D của Tencent có lưng đẹp.
- Giáp tay chỉ tạo một chiếc, lật gương ra chiếc kia.
- Xương dùng lại của `src/assets/nhan_vat.glb` (9 động tác). Đội mũ thì ẩn phần búi tóc.

## MODEL 3D (2026-12-08, chờ HUY duyệt)

HUY tạo 3 file GLB trên hy3d.tencent.ai (Image-to-3D, Single Image, 3DGeneration-V3.1, 50k mặt), mỗi file 28–44 MB, không đưa vào repo.
- `tools/gan_do_mac.py` (gọi `tools/giam_mat.mjs`) gắn cả ba vào xương và động tác cũ, ra `src/assets/do-mac/nhan_vat_do_mac.glb` (1,7 MB): thân 14.000 mặt, mũ 5.000, giáp tay 4.000 mỗi bên.
- Mặc, tháo: `hero.wear('mu' | 'giap_tay', true / false)` trong `src/render/hero.js`. Đội mũ thì không vẽ búi tóc và chỏm đầu.
- Đang chạy ở `phong-mau.html` (2 nút góc phải trên). Xem gần: `xem-nhan-vat.html?do-mac`. Game chính vẫn dùng nhân vật cũ. Ảnh: `docs/anh-chup/2.5e_do_mac.jpg`.
- Chưa đẹp: sau gáy mũ có mảng trơn không có vảy; khuy áo thắt nút hơi giống áo Trung Hoa khi nhìn gần.
