# Đơn hàng gọn góc trên bên phải (bước 4 đánh giá giao diện, HUY duyệt 2026-12-09)

Vấn đề: Túi, Tạm dừng, la bàn, bản đồ đều là vòng vàng chạm trổ to như nhau, nặng mắt.
Cách làm: Túi và Tạm dừng thành biểu tượng nét vàng phẳng (vùng bấm vẫn 70 px), bỏ la bàn rời,
thay bằng dấu chỉ hướng boss chạy quanh viền bản đồ nhỏ.
Gửi trong cuộc trò chuyện của bức 2: https://gemini.google.com/app/51d1d501ddb61c5a. Model 4 Neon.

## GỬI ĐI

Same art style and palette as the Five Elements diagram and UI sheets above, but this time flat and minimal. Generate one wide 16:9 image: three separate small game HUD icons in one row, evenly spaced, same height, each centred in its third with a wide clear margin. Flat front view, crisp edges. Background is one perfectly flat pure magenta #FF00FF, no gradient, no shadow, no glow on the background, and no magenta, pink or purple anywhere in the objects. No text, no letters, no numbers, no watermark.
1. left: a cloth travel bag icon drawn only with thick antique gold outlines and one flat gold fill tone, no background disc, no frame, no ornaments.
2. middle: a pause icon, two thick rounded vertical antique gold bars, no background disc, no frame.
3. right: a map direction marker pointing straight up: a slim pointed vermilion lacquer arrowhead with a thin gold edge, with a tiny gold Dong Son sun star in its base, like a pin that slides along the rim of a round minimap.
The three icons must read clearly when shown at 40 pixels wide.

## KẾT QUẢ
Gemini vẽ 2026-12-09 (4 Neon), lần đầu, HUY duyệt. Bản gốc `giao-dien/8_goc_phai.webp`, cắt bằng `python docs/hinh-dich/cat_goc_phai.py` → `src/assets/giao-dien/tui_phang.webp`, `tam_dung_phang.webp`, `chi_boss.webp`. Ảnh trong game: `docs/anh-chup/2.5e_goc_phai_gon.jpg`.
