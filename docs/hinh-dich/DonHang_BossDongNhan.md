# Đơn hàng hình mẫu Boss Đồng Nhân & Đại Kiếm Đồng Đông Sơn (Chặng 2 – 2026-12-11)

Mục tiêu: Thay thế hoàn toàn Boss Đồng Nhân dựng bằng khối hình học cũ (`makeBronzeMan` trong `src/render/models.js`) bằng **model 3D tượng chiến thần đồng đúc Đông Sơn cao ~3,5 m** đầy uy áp, nặng nề, đáng sợ (Tencent HY 3D `.glb` gắn xương + động tác riêng), kèm **Đại Kiếm Đồng Đông Sơn (~2,4 m)** tách rời gắn vào xương bàn tay để vung chém, bổ nứt đất và húc vai.

## Quy tắc kỹ thuật bắt buộc để lên 3D đẹp & dùng được cho cả 3 trạng thái trong game
1. **Tách riêng Thân Boss (`.glb` 1) và Đại Kiếm Đồng (`.glb` 2):**
   - Không vẽ Boss cầm sẵn kiếm trong ảnh dựng thân, tránh bị dính lưỡi kiếm vào đùi/ngón tay trên Tencent HY 3D.
2. **Dùng chung 1 texture cho cả 3 trạng thái trong `Boss.js`:**
   - **Ngủ làm tượng (`stone`)**: shader giảm bão hòa sang màu đồng xỉn rêu đá lạnh, tắt mắt sáng và tắt khe nứt.
   - **Giai đoạn 1 (`kim` – thức tỉnh)**: hiện nguyên màu **đồng đúc cổ Đông Sơn trầm nặng xen gỉ đồng xanh lục (`verdigris patina`)** ở các rãnh khắc chìm, mắt cháy vàng kim.
   - **Giai đoạn 2 (`hoa` – dưới 50% máu, "Đồng Nhân nung đỏ")**: shader phát sáng rực lửa lò luyện từ các khe khớp nối và vết rạn đúc trên ngực/vai.
   - Do đó ảnh mẫu 2D vẽ **chất liệu đồng đúc cổ xỉn tối + gỉ đồng xanh rêu + khe nứt/khớp nối tối sâu rõ nét** (không tô lửa sáng chói tràn lan lên bề mặt đồng).
3. **Tư thế chữ A chuẩn gắn xương (`tools/gan_xuong_boss.py`)**:
   - Đứng thẳng nhìn chính diện, hai tay dang 45 độ tách hẳn khỏi hông, bàn tay nắm hờ sẵn sàng cầm cán đại kiếm, hai chân trụ vững tách rời rõ khoảng trống giữa hai đùi, **không áo choàng rủ, không dải lụa/dây xích thõng tự do** giữa tay và thân.
   - Đúng bản sắc **Đông Sơn – Lạc Việt – trấn yểm cổ Việt Nam** (trống đồng Ngọc Lũ, ngôi sao mặt trời 12 cánh, chim Lạc, Giao Long, sừng trâu nước, vân răng cưa – xoắn chữ S). Tuyệt đối không giáp tướng Tần/Đường Trung Hoa, không mũ samurai Nhật, không hiệp sĩ châu Âu.

---

## BƯỚC 1: VẼ BẢNG 4 MẪU BOSS ĐỒNG NHÂN (16:9) ĐỂ CHỌN
*(Đính kèm `docs/hinh-dich/do-mac/1_than_goc_truoc.jpg` để giữ cùng nét vẽ hand-painted 3D và nền xám `#d9dde2`)*

```text
Use the attached reference image ONLY for the semi-stylized hand-painted 3D game asset rendering style, clean form definition, shading technique, and plain flat light-grey background (#d9dde2).

Generate ONE wide 16:9 character concept sheet showing 4 distinct, terrifying, colossal ancient Vietnamese Dong Son / Lac Viet cast-bronze guardian boss statues ("Boss Đồng Nhân", 3.5 meters tall, hulking heavy-armored bronze colossus golems for a dark Vietnamese xianxia ARPG) standing side by side from left to right, evenly spaced, with NO text, NO numbers, and NO weapons in their hands.

CRITICAL PROPORTIONS & 3D A-POSE FOR ALL 4:
- Massive, imposing, top-heavy colossal bronze statue physique: towering 3.5m proportions, ultra-broad heavy bronze shoulders, thick barrel chest, massive powerful gauntlet forearms, pillar-like armored bronze legs, radiating crushing weight and ancient dread.
- Full body head-to-toe, straight-on front orthographic view, strict symmetrical A-pose for Image-to-3D rigging: arms held straight out at 45 degrees from the torso with clear space under the armpits, heavy bronze hands slightly curled, legs straight and planted apart with a clean visible gap between thighs and knees.
- NO weapons held, NO loose flowing capes, NO hanging tassels or dangling chains bridging between limbs, NO floor, NO cast shadows, NO glowing neon aura.
- Authentic ancient Vietnamese Dong Son bronze age & cursed relic aesthetic ONLY: dark weathered cast bronze, oxidized teal-green verdigris patina in deep carved reliefs, dark charcoal-iron articulated joints and deep casting cracks/seams across the armor plates (ready to glow molten-red in game shaders). Strictly NO Chinese Tang/Ming general armor, NO terracotta warrior style, NO Japanese samurai kabuto, NO Western knight plate.

The 4 distinct Boss Dong Nhan concepts from left to right:
1. Ngoc Lu Sun-Drum War Colossus (Chiến Thần Trống Đồng Ngọc Lũ): Stern, intimidating ancient bronze war-deity mask with deep shadowed slit eyes and a towering crescent crest of cast-bronze Lac bird feathers; massive convex chest forged directly from an ancient Ngoc Lu bronze drum face (12-rayed sun star at the center surrounded by concentric bands of flying Lac birds and sawtooth patterns); layered boat-prow bronze shoulder pauldrons with green verdigris patina; short split bronze war-tassets at upper hip and heavy spiral-engraved bronze greaves.
2. Co Loa Foundry Furnace Golem (Cự Tượng Lò Đúc Cổ Loa): Brutal, terrifying foundry-cast bronze juggernaut with thick curved water-buffalo horns sweeping from a slit-visored bronze furnace helm; hulking riveted cast-bronze torso slabs scarred with deep dark cooling cracks and rough forge seams; oversized battering-ram bronze gauntlets carved with Dong Son S-spirals; colossal heavy pillar greaves stained with soot and verdigris.
3. Giao Long Temple Guardian (Thần Tượng Giao Long Lạc Việt): Menacing royal Lac Viet guardian colossus wearing a tall winged Lac-bird bronze crown and fierce fanged bronze ritual mask; muscular dark-bronze cuirass embossed with coiling ancient Vietnamese Giao Long (river-serpent/crocodile) reliefs and aged dark-crimson lacquer inlays in the recessed grooves; angular bronze hip plates and heavy taloned bronze sabatons.
4. Cao Bien Cursed Dragon-Vein Colossus (Hộ Pháp Đồng Trấn Yểm): Eerie, dread-inducing cursed Dong Son bronze colossus bound by dark feng-shui sealing relics; grim faceless ritual bronze mask with narrow dark eye slits and a fractured bronze sun-halo ring mounted rigidly behind the head; heavy cracked bronze chest wrapped flush and tight with thick cast-bronze sealing chains and iron talisman nails hammered directly into the bronze torso; oxidized black-teal bronze plates exuding ancient terror.
```

---

## BƯỚC 2: TÁCH RIÊNG 1 MẪU BOSS ĐÃ CHỌN Ở TƯ THẾ CHỮ A CHUẨN (3:4) ĐỂ ĐƯA LÊN TENCENT HY 3D

```text
Now generate ONLY bronze colossus number [ĐIỀN 1 / 2 / 3 / 4 tính từ trái sang phải] alone as a single ultra-clean 3:4 portrait reference image for Image-to-3D conversion. Keep the exact same towering heavy-shouldered ancient Vietnamese Dong Son cast-bronze design, dark weathered bronze with oxidized teal-green verdigris patina in the recessed Dong Son reliefs, and deep dark casting cracks/seams. Full body head-to-toe centered with a clean margin around it, strict symmetrical front orthographic A-pose, arms straight out at 45 degrees from torso, hands empty (no weapon), legs straight and clearly separated with a clean gap between thighs, no loose hanging cloth or chains, soft even studio lighting, plain flat light-grey background (#d9dde2), no floor, no cast shadow, no text, no watermark.
```

---

## BƯỚC 3: HÌNH MẪU ĐẠI KIẾM ĐỒNG ĐÔNG SƠN TÁCH RIÊNG (3:4) ĐỂ DỰNG `.glb` VŨ KHÍ BOSS

```text
Generate ONE ultra-clean 3:4 vertical reference image for Image-to-3D conversion of a colossal ancient Vietnamese Dong Son bronze greatsword ("Đại Kiếm Đồng Đông Sơn", 2.4 meters long, wielded by a 3.5m giant bronze guardian boss), matching the exact same semi-stylized hand-painted 3D game asset style and weathered dark cast-bronze + teal-green verdigris patina material.

Design details:
- Standing strictly vertical, perfectly symmetrical front orthographic view, centered with a clear margin all around on a plain flat light-grey background (#d9dde2), soft even lighting, no glow, no cast shadow, no text.
- Massive, heavy, broad double-edged ancient cast-bronze blade with a stepped geometric base, a deep central fuller engraved with Dong Son 12-rayed sun-star, flying Lac birds, and sawtooth geometric bands, battle-scarred chipped notches along the thick bronze edges, oxidized green verdigris in the recessed carvings and gleaming aged bronze along the bevels.
- Wide, imposing cast-bronze crossguard sculpted as twin stylized Lac bird heads / Giao Long jaws flaring outward.
- Thick two-handed bronze grip wrapped in dark aged cord, ending in a heavy bronze drum-disc ring pommel.
```
