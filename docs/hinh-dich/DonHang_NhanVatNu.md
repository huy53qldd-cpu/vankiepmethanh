# Đơn hàng hình mẫu Nhân vật Nữ Tán tu (2026-12-10)

Mục tiêu: Tạo 4 mẫu thân gốc nhân vật nữ Việt (18–19 tuổi, trẻ trung, thanh tú) ở tư thế chữ A chuẩn để đưa vào Image-to-3D rồi gắn vào bộ xương + 9 hoạt ảnh của game và mặc đồ kiểu MU (mũ, giáp tay...).

Khắc phục lỗi lên 3D bị già:
- Mặt thiếu nữ 18 tuổi đầy đặn, ánh sáng chiếu thẳng mềm và phẳng đều lên khuôn mặt (**không đánh bóng tối hốc má, không vẽ rãnh khóe miệng, không đổ bóng sâu hốc mắt** — vì AI dựng 3D sẽ khắc các vùng bóng tối đó thành rãnh nhăn/má hóp).
- Có vài lọn tóc mai mềm hai bên thái dương/trán để gương mặt trẻ và mềm mại; phần búi tóc/đuôi tóc buộc gọn **đối xứng chính giữa sau đầu** (không vắt lệch một vai) để dựng 3D cân đối và ẩn gọn khi đội mũ.

---

## CÁCH NHANH NHẤT: VẼ CẢ 4 MẪU TRONG 1 TẤM ĐỂ CHỌN TRƯỚC (dán nguyên khối dưới vào Gemini / Nano Banana, kèm ảnh `docs/hinh-dich/do-mac/1_than_goc_truoc.jpg` để giữ đúng nét vẽ)

```text
Keep the exact semi-stylized hand-painted game character art style, line weight, proportions, and plain flat light-grey background (#d9dde2) of the attached male character reference. Generate ONE wide character concept sheet (16:9) showing 4 numbered full-body Vietnamese young female martial apprentices (age 18, unarmored base bodies for an ARPG) standing side by side from left to right, labeled simply 1, 2, 3, 4 above or below cleanly, or without text if cleaner (prefer NO text, just the 4 distinct characters spaced evenly).

CRITICAL FOR ALL 4 FACES (so Image-to-3D does NOT make them look old):
- Fresh, pretty, youthful 18-year-old Vietnamese young women with smooth, full, bright cheeks, clear lively dark eyes, and a gentle pleasant expression.
- Soft, flat, even front lighting on the face: strictly NO dark cheekbone contour shadows, NO sunken cheek hollows, NO nasolabial lines or dark mouth-corner shadows, NO harsh dark eye-socket shading.
- Symmetrical compact hairstyles tied neatly at the back-center of the head with soft wispy side-locks framing the temples.

POSE FOR ALL 4 (strict 3D A-pose):
- Full body head to toe, straight-on front orthographic view, symmetrical A-pose: arms straight at 45 degrees from torso, palms down, fingers slightly separated, bare forearms below the elbow; legs straight and slightly apart with a clear gap between thighs and calves. No weapons, no metal armor, no floor shadows, no Chinese frog-knot buttons, no Japanese kimono collars.

The 4 distinct Vietnamese designs from left to right:
1. Indigo Ao Canh: Neat indigo-blue cotton short jacket with modest round collar showing a hint of crimson yem bodice trim, tiny wooden bead buttons, sleeves rolled above elbows, flat crimson cloth waist sash (no hanging ends), dark brown cropped trousers at mid-calf, bare feet.
2. Crimson Yem & Short Brown Jacket: Traditional crimson Vietnamese yem halter bodice under a fitted short warm-brown cotton vest-jacket ending at upper hip, flat woven dark-red waist belt, bare forearms, dark brown trousers with neat beige cloth calf-wraps and simple closed-toe woven straw shoes.
3. Lac Viet Brocade Tunic: Fitted deep teal-indigo short tunic with modest V-round neckline bordered by a narrow Vietnamese Dong Son brocade trim in rust-red and warm ochre, narrow indigo headband, rust-red waist wrap, charcoal-brown mid-calf trousers, bare feet.
4. Short Martial Ao Tu Than: Crimson inner yem bodice with a tailored short chestnut-brown cotton ao tu than whose front panels tuck tightly into a flat warm-ochre silk waist sash (hem ending cleanly at upper hip so both trouser legs are completely uncovered), sleeves rolled above elbows, dark brown cuffed trousers, simple brown cloth slippers.
```

---

## SAU KHI CHỌN ĐƯỢC 1 MẪU ƯNG Ý: TÁCH RIÊNG 1 HÌNH TƯ THẾ CHỮ A (3:4) ĐỂ ĐƯA LÊN 3D

Dán trong cùng cuộc trò chuyện đó:

```text
Now generate ONLY character number [ĐIỀN SỐ 1 / 2 / 3 / 4] alone as a single clean 3:4 portrait image for Image-to-3D conversion. Exact same youthful 18-year-old face with soft flat even facial lighting (no cheek or mouth shadows), exact same outfit, full body head-to-toe centered with margin, strict symmetrical front A-pose, arms straight at 45 degrees, bare forearms, legs straight and clearly separated, plain flat light-grey background, no floor, no cast shadow, no text, no watermark.
```
