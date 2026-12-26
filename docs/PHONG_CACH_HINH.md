# Phong cách hình "Mực và Vàng" (HUY chọn 2026-12-25)

Dùng chung cho game chính Lạc Hồng Diễn Ca và game mini `lac-hong-mini/`. Hình mẫu gốc, mặt trước: `docs/hinh-dich/phong_cach_muc_vang.png`. 

Hình mẫu theo từng loại, cùng nằm ở `docs/hinh-dich/`. Muốn vẽ thêm loại nào thì nạp kèm đúng hình mẫu loại đó:
| Loại | Tệp mẫu |
|---|---|
| Nhân vật, mặt trước | `phong_cach_muc_vang.png` |
| Nhân vật, mặt sau (Xạ tiễn và Pháp sư phải lật ngang) | `muc_vang_mat_sau.jpg` |
| Quái và trùm | `muc_vang_quai_trum.jpg` |
| Hiệu ứng chiêu | `muc_vang_hieu_ung.jpg` |
| Vũ khí thường, thần binh | `muc_vang_vu_khi.jpg` |
| Tranh bìa, cảnh rộng | `muc_vang_tranh_bia.jpg` |

## Cách dùng (cho anh Huy)
1. Mở cuộc trò chuyện **mới** trên Gemini. Đặt nhiều hình trong một cuộc trò chuyện hay bị treo hoặc từ chối.
2. Nạp kèm hình mẫu đúng loại ở bảng trên.
3. Chép **Lời gốc** ở dưới, dán vào, rồi dán tiếp **một** lời đặt riêng (nhân vật, dáng, quái...).
4. Thay chữ trong ngoặc vuông `[...]` bằng thứ anh muốn. Viết tiếng Việt trong ngoặc cũng được.

## Phong cách trong năm câu
- **Thân người là mực đen**, mép cọ khô xơ, chỗ tan thành khói mực.
- **Tóc trắng, mắt trắng phát sáng**, không con ngươi, không miệng.
- **Hình xăm vàng phát sáng** là chỗ duy nhất rực rỡ trên người. Mỗi nhân vật một loại hoa văn Đông Sơn.
- **Mỗi người một dáng**, tô đen hết vẫn nhận ra ai.
- **Viền trắng ngà mảnh** quanh người, để không chìm khi đứng ở map tối.

## Bảng màu
| Chỗ dùng | Mã màu |
|---|---|
| Mực đen (thân, áo) | `#0E0D10` |
| Mực loãng (bóng, khói) | `#4A474C` |
| Tóc, mắt | `#F6F3EA` |
| Viền ngoài | `#EFE8D6` |
| Vàng hình xăm | `#D9A23B`, chỗ sáng nhất `#FFD978` |
| Đồng (vũ khí) | `#A8733A` |
| Dây cổ tay | Đấu sĩ đỏ `#C2272D`, Xạ tiễn lục `#2F8F5B`, Pháp sư lam `#2F5FB3` |

## Ba nhân vật
| | Dáng | Hoa văn | Tay cầm |
|---|---|---|---|
| Đấu sĩ | Chắc, đứng tấn rộng, búi tóc tan thành nét cọ | Xoáy ốc | Kiếm đồng lá lúa |
| Xạ tiễn | Cao mảnh như cò, tóc rất dài bay ngang, hai lông cò sau tai | Chim Lạc | Cung lớn, một tay cầm cung, một tay kéo dây |
| Pháp sư | Nhỏ, áo choàng rộng, gấu áo chảy thành mực, hai búi tóc tròn | Sao mặt trời, vòng trống đồng | Gậy ngọc. Hình mẫu nắm một tay; khi ra đòn nắm hai tay |

### Hình xăm (HUY chốt 2026-12-25: giữ hoa văn Đông Sơn, KHÔNG dùng bản đồ Việt Nam)
| | Mặt trước | Mặt sau |
|---|---|---|
| Đấu sĩ | Xoáy ốc ở vai, ngực, hai tay | Hai xoáy ốc lớn đối xứng trên bả vai, một hàng xoáy nhỏ dọc sống lưng |
| Xạ tiễn | Chim Lạc ở ngực, văn hình học ở tay và chân | Một chim Lạc lớn dang cánh giữa lưng |
| Pháp sư | Sao mặt trời trong vòng trống đồng giữa áo | Mặt trống đồng lớn giữa lưng áo, vòng nhỏ hai bên |

### Bên nào cầm gì (theo tay của nhân vật)
- Đấu sĩ: kiếm và dây đỏ ở **tay phải**.
- Xạ tiễn: cung và dây lục ở **tay trái**, tay phải kéo dây.
- Pháp sư: gậy ở **tay trái**, dây lam ở **tay phải**.
- Nhìn từ sau thì trái phải đảo lại. Gemini hay quên chỗ này: hình mặt sau của Xạ tiễn và Pháp sư phải **lật ngang** trước khi dùng dựng 3D.
- Ngọc trên gậy trơn nhẵn, không khắc ký hiệu, tránh giống chữ Hán.

**Luật không được phá:** tay luôn nắm chặt vũ khí, trong mọi dáng.

## Lời gốc (luôn dán trước)
```
Generate one image. Use exactly the same art style as the attached picture.
Style: solid black brush-ink bodies with rough dry-brush edges that dissolve into ink wisps; white hair; glowing white eyes without pupils; no mouth; glowing gold Dong Son bronze-age tattoos as the only bright area on the body; aged bronze weapons; one tiny coloured cord on the wrist. Small stylised proportions about 3 heads tall, a unique silhouette for every character. A thin clean bone-white outline around the whole figure so it stays readable on dark backgrounds.
Avoid: generic anime or mobile game chibi, big sparkling eyes, blush, 3D render, plastic shine, extra fingers, text, letters, numbers, watermark.
Hands always grip the weapon tightly, fingers closed around the handle.
```

## Lời đặt riêng

**Nhân vật mới**
```
Subject: one new character, [tên và nghề]. Body shape: [cao gầy, tròn thấp...]. Hair: white, [kiểu tóc]. Gold tattoo motif: [hoa văn]. Weapon: [vũ khí], gripped in [một tay hoặc hai tay]. Full body, plain warm light grey background, 16:9.
```

**Tờ 8 dáng để đưa vào game mini**
```
Subject: the [LEFT / MIDDLE / RIGHT] character of the attached picture, a sprite sheet of 8 poses in 4 columns and 2 rows, same size and same design in every cell, facing right in three-quarter view, wide empty space around each pose. Poses: standing ready, running with the left leg forward, running with the right leg forward, winding up an attack, striking, being hit, cheering, collapsed on the ground. Flat solid magenta background (#FF00FF), no floor, no shadow, no pink on the character. 16:9.
```

**Mặt sau**
```
Subject: the BACK VIEW of the [LEFT / MIDDLE / RIGHT] character of the attached picture, seen from directly behind: no face, no eyes, only hair and the back of the head. The weapon stays in the same hand of the character, so it appears on the opposite side of the picture. Gold tattoo on the back: [hoa văn mặt sau]. Same size and proportions, plain warm light grey background. 16:9.
```

**Bản vẽ xoay để dựng 3D cho game chính**
```
Subject: a character turnaround of the [LEFT / MIDDLE / RIGHT] character of the attached picture: front, left side, back, right side, same height, neutral standing pose with arms slightly away from the body. Clean closed shapes, no ink wisps around the body, no motion. Plain light grey background. 16:9.
```

**Quái và trùm** (quái là hồn đất trời bị đóng đinh, nên con nào cũng có đinh và vết nứt đỏ)
```
Subject: one enemy of the same family as the attached picture, [tên quái], an iconic stylised spirit creature, eerie and threatening, not cute, NOT a realistic animal. ONE unforgettable shape idea: [ý hình, ví dụ "con dơi mà đôi cánh là chiếc ô giấy dầu rách"]. One body part hugely exaggerated: [bộ phận], everything else simplified. Body in one muddy colour [màu đất, rêu, tro, gỉ...] with bold black brush contour. ONE thick dark bronze nail hammered into the body with glowing cinnabar-red cracks around it. One bright accent colour: [màu mắt]. No gold, no white hair. Thin bone-white outline. Faces right. Flat solid magenta background (#FF00FF), no floor, no shadow, no text. 16:9.
```

**Hiệu ứng chiêu** (vẽ trắng xám trên nền đen, máy nhuộm thành màu 5 mệnh)
```
Generate one image, 16:9. Make a NEW effect sheet in exactly the same rendering as the attached picture: flat cel shading in 3 tones, pure white hot core, light grey middle, dark grey outer edge, crisp hard edges, bold ink-brush strokes with dry-brush streaks, flat pure black background, grayscale only. No text, no grid lines, no characters, no blur, no smoke, no tiny particles.
Strict grid of 6 equal columns and 1 row. One effect over 6 frames, always centred in its cell with a wide black margin: [tả từng khung 1 tới 6; khung 2 sáng nhất, khung 6 chỉ còn vài mảnh].
Motif: [xoáy ốc cho Đấu sĩ / chim Lạc, lông vũ cho Xạ tiễn / mặt trống đồng, sao mặt trời cho Pháp sư].
```

**Hiệu ứng có khối (bộ mới nhất, dùng cho game mini từ 2026-12-26, thay tờ hiệu ứng ở trên)**
```
Generate one image, 16:9. VFX sprite sheet for a 2D mobile action game, GRAYSCALE ONLY on a pure black background (#000000), strict grid of 4 equal columns and 2 rows, 8 animation frames read left to right, top to bottom. Style: high-end hand-painted anime energy effect mixed with Vietnamese ink brush: white-hot core, silky light-grey energy body made of many fine flowing strands, darker grey ink smoke at the edges, flying sparks and torn brush flecks. Rich smooth shading, strong sense of speed and power, crisp details. THE EFFECT: [tả chiêu, từng khung]. Nothing touches the cell border. No character, no weapon, no text, no numbers, no grid lines, no colour.
```
Đạn và tia bay ngang thì dùng lưới 2 cột 4 hàng. Màu do máy nhuộm sau: 5 mệnh, tím `#6A1FE0` cho Nhập Ma, ngọc `#5FD8B0` cho Tiên Hóa, hồng tím `#E0119D` chỉ cho đòn quái.

**Dải khung cử động**
- Nhân vật chạy: 8 khung, lưới 4 cột 2 hàng, nền hồng tím phẳng. Nhập Ma dùng nền xanh lá, vì khí tím lẫn vào nền hồng.
- Quái: mỗi map một tờ 5 cột 2 hàng, mỗi hàng một con. Khung 1 tới 4 là đi, khung 5 là đánh.
- Luôn kèm hình mẫu của chính con đó, dặn cùng cỡ, cùng đường chân đất, tay nắm vũ khí ở mọi khung.

**Vũ khí và thần binh**
```
Subject: one weapon icon, [tên vũ khí], [bản thường: aged bronze and dark wood, black ink contour / thần binh: solid BLACK INK covered with bright glowing GOLD Dong Son patterns]. Bold simple readable silhouette, exactly vertical with the head pointing up, thin bone-white outline. Flat solid magenta background (#FF00FF), no hands, no text. 16:9.
```

**Tranh cảnh, màn hình chờ**
```
Subject: a wide background painting of [địa danh] in Vietnamese ink wash, muted grey-green and brown tones, gold only on [một điểm nhấn], mist between layers, no characters. Keep the centre calm and lighter than pure black so black ink heroes stay readable. 16:9.
```

## Khi ghép vào game
- **Nền map không được quá tối.** Nhân vật đen cần nền sáng hơn mực, hoặc viền trắng ngà phải rõ.
- **Vàng là máu rồng**, để dành cho nhân vật, rồng và thần binh. Quái không có vàng.
- **Đinh đồng và vết nứt đỏ chu sa** là dấu hiệu của kẻ bị trấn yểm: mọi quái, trùm, cọc đều có. Màu hồng tím chỉ dùng báo đòn quái ở game mini.
- **Hiệu ứng** mỗi nghề một họ hoa văn: Đấu sĩ xoáy ốc, Xạ tiễn chim Lạc và lông vũ, Pháp sư mặt trống đồng. Chi tiết ở `lac-hong-mini/THIET_KE_MUC_VANG.md`.
- Hình xăm nhỏ sẽ mất nét khi thu bé: vẽ mảng to, ít chi tiết.

## Chưa chốt
- Game chính là 3D: làm lại nhân vật lúc nào, ảnh hưởng thế nào tới động tác đã duyệt, chờ HUY quyết riêng.
