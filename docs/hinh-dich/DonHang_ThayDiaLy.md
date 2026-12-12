# Đơn hàng hình mẫu NPC Thầy địa lý (việc 3.1, HUY chọn làm ngay 2026-12-12)

Vai trò trong game: người đứng ở làng Thát Đoài, đưa người chơi vào các tầng mê thành đã mở (GDD 8: "Thầy địa lý: dịch chuyển tới tầng đã qua"; GDD 2.3 gọi là "Trận pháp sư", cùng một vai). Hiện bảng chọn map đang tạm đặt ở cổng làng; có model thì chuyển sang ông.

Đường đi: Gemini 4 Neon vẽ 4 mẫu → HUY chọn → Gemini vẽ riêng mẫu đã chọn ở tư thế chữ A → HUY dựng 3D trên Tencent HY 3D (HUY tự bấm) → Claude gắn xương, tạo dáng đứng thở như người làng khác, ghép vào làng.

## Quy tắc bắt buộc
1. Văn hóa (GDD 10.1): người Việt, trang phục Việt. Không đạo bào, không mũ đạo sĩ, không mũ quan kiểu Trung Hoa, không thái cực đồ to trên áo.
2. Cùng nét vẽ với nhân vật chính: bán tả thực vẽ tay kiểu game 3D, nền xám phẳng `#d9dde2`.
3. Để lên 3D và gắn xương được: tư thế chữ A, tay dang 45 độ, hai chân tách rõ, không vạt áo dài trùm kín hai chân (ống quần phải lộ ra), không dải vải, tua, dây thõng tự do nối tay với thân. Đồ cầm tay (la kinh) không cầm ở tay mà đeo áp sát thắt lưng, để tay trống.
4. Mặt sáng phẳng đều, không đổ bóng sâu hốc mắt, má (để Tencent không khắc thành vết lõm). Râu tóc gọn, ôm sát, không bay.

---

## BƯỚC 1: 4 MẪU TRONG MỘT TẤM 16:9 (dán vào Gemini)

```text
Generate ONE wide 16:9 character concept sheet in a semi-stylized hand-painted 3D game asset style (clean forms, soft painterly shading, like a stylized mobile action-RPG character sheet), plain flat light-grey background (#d9dde2), showing 4 distinct full-body designs of the same village NPC standing side by side from left to right, evenly spaced, NO text, NO numbers.

The NPC: "Thầy địa lý" — a wise elderly Vietnamese village geomancer (about 60 years old) in a Vietnamese fantasy xianxia ARPG; he reads dragon veins of the land and opens the way into the ancient labyrinth for the hero. Kind but mysterious, upright, slim and wiry, calm knowing eyes.

STRICT RULES FOR ALL 4:
- Authentic traditional Vietnamese clothing only (áo the / áo ngũ thân / áo dài nam cổ đứng, khăn đóng or khăn xếp head-wrap, thắt lưng vải). Strictly NO Chinese Taoist robes, NO Taoist priest hats, NO Chinese official caps, NO big yin-yang symbol, NO Japanese elements.
- He carries a round Vietnamese geomancer's compass (la kinh, wooden disc with concentric rings) hanging FLAT and tight against the side of his waist sash, plus a small cloth pouch tied flush at the belt. Hands EMPTY.
- Strict symmetrical front orthographic A-pose for Image-to-3D: full body head to toe, arms straight at 45 degrees from torso, palms down, fingers slightly apart, legs straight and slightly apart; the long tunic must be split at the sides so BOTH trouser legs are clearly visible and separate below the knee, with a visible gap between the legs.
- Short neat beard and hair kept close to the face (no long wind-blown beard, no loose hanging ribbons, tassels or straps bridging arms and body).
- Soft flat even front lighting on the face: no deep eye-socket shadows, no dark cheek hollows. No floor, no cast shadow, no weapon, no glow effects.

The 4 designs from left to right:
1. Indigo áo the scholar-geomancer: dark indigo gauze áo ngũ thân with standing collar, black khăn xếp head-wrap, white trousers, brown cloth belt with the la kinh, simple black cloth shoes.
2. Earth-brown rustic geomancer: faded earth-brown áo the over a cream inner shirt, brown khăn đóng, dark trousers rolled at the calf, straw sandals with closed toe, worn bamboo-tube scroll case strapped flat on the back.
3. Black lacquer-trim elder: black áo ngũ thân with subtle dark-gold Dong Son sun-star embroidery at the collar and cuffs, black khăn xếp, light grey trousers, crimson waist sash holding the la kinh.
4. Wandering hill geomancer: dark teal áo the with sleeves tied up above the wrists, indigo head-wrap, short cape-less shoulder cloth fitted tight, dark trousers with cloth calf-wraps, a carved wooden luopan-style la kinh at the hip.
```

---

## BƯỚC 2: TÁCH RIÊNG MẪU ĐÃ CHỌN, TƯ THẾ CHỮ A (3:4) ĐỂ ĐƯA LÊN TENCENT HY 3D

```text
Now generate ONLY design number [ĐIỀN 1 / 2 / 3 / 4 tính từ trái sang phải] alone as a single clean 3:4 portrait reference image for Image-to-3D conversion. Keep the exact same elderly Vietnamese geomancer face, outfit and colors. Full body head-to-toe centered with margin around it, strict symmetrical front orthographic A-pose, arms straight at 45 degrees, palms down, hands empty, la kinh flat against the waist sash, both trouser legs clearly separated, soft flat even lighting, plain flat light-grey background (#d9dde2), no floor, no cast shadow, no text, no watermark.
```

## Kết quả
- Bước 1 (2026-12-12): Gemini 4 Neon, cuộc trò chuyện https://gemini.google.com/app/5af408f78d5bf6cc. Lần đầu Neon từ chối, HUY gõ "try again" thì vẽ được. Bản gốc 2720x1530 ở cuộc trò chuyện; bản xem `docs/hinh-dich/thay_dia_ly_4_mau.jpg`. HUY chọn mẫu 4 (thầy địa lý đi núi, áo the xanh lục).
- Bước 2 (2026-12-12): Gemini vẽ riêng mẫu 4 tư thế chữ A, dặn thêm khăn choàng vai ôm sát. Bản gốc 1752x2336 là tin cuối trong cuộc trò chuyện trên; bản xem `docs/hinh-dich/thay_dia_ly_4_chuan_3d.jpg`. HUY duyệt 2026-12-12, HUY đang dựng 3D trên Tencent HY 3D; có file `.glb` thì Claude gắn xương, tạo dáng đứng, đặt vào làng, chuyển bảng chọn map sang ông, ghi nguồn CREDITS.md.

## Đã ghép vào game (2026-12-12)
- HUY tạo 3D trên Tencent, gửi file GLB (34.301 đỉnh, ảnh 3 tấm PNG ~26 MB).
- `tools/gan_thay_dia_ly.py`: cao 1,75 m, giảm còn 9.000 mặt, gắn xương nhân vật chính, chỉ giữ động tác Idle → `src/assets/do-vat/thay_dia_ly.glb` (729 KB).
- `src/render/geomancer.js`: đứng thở theo Idle, chân nắn gần thẳng (STAND = 0,85) vì Idle gốc là thế đứng tấn.
- Đứng cạnh cổng làng (x 6,2, z 10,6, `src/data/village.json`). Nói chuyện → bảng chọn tầng đã mở; mới mở 1 tầng thì báo chưa có tầng khác. Cổng làng vào thẳng tầng đang đi.
- Ảnh: `docs/anh-chup/3.1_thay_dia_ly_trong_lang.jpg`, `3.1_thay_dia_ly_4_goc.jpg`.
