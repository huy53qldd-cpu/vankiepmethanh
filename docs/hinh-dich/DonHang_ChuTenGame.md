# Đơn vẽ: chữ tên game LẠC HỒNG DIỄN CA (HUY yêu cầu 2026-12-24)

Dùng ở cảnh 31 của phim mở đầu (`docs/KichBan_MoDau.md`), thay chữ gõ bằng phông Playfair Display.
HUY: "phải thật đẹp, thể hiện được dòng giống tiên rồng, độ thần bí, hấp dẫn của thập nhị thần binh".

Quy trình: Gemini Neon vẽ chữ → HUY duyệt → cắt lớp → dựng cảnh hiện chữ.

## Ý hình
- Bốn chữ đúc bằng đồng vàng như vừa ra khỏi lò, mặt chữ khắc hoa văn Đông Sơn.
- Cha Rồng: rồng thời Lý, thân dài trơn uốn đều, quấn chữ bên trái, màu ngọc và vàng.
- Mẹ Tiên: cánh chim Lạc trắng ngà xòe ra ở bên phải.
- Mười hai thần binh: mười hai đốm sáng nhỏ khác màu ẩn trong nét chữ. Đốm của Nhật Di màu bình minh, ấm và sáng.
- Dấu chữ phải đúng: Ạ có chấm dưới, Ồ có mũ và huyền, Ễ có mũ và ngã.
- Nền đen tuyền để tách lớp.

## Đơn 1

```
Create an image: 16:9 epic fantasy game title logo, only the logo on a pure flat black background. The Vietnamese title in two centered lines, spelled exactly with every accent: "LẠC HỒNG" on the first line, "DIỄN CA" on the second line. Accents matter: dot below A, circumflex plus grave on O, circumflex plus tilde on E. Majestic hand-forged serif capitals, thick, sharp blade-like ends, very readable, cast in golden bronze fresh from a furnace, bright gold edges, fine Dong Son drum engravings on the faces, thin molten light in the cracks. A slender smooth snake-like Ly dynasty Vietnamese dragon, jade green and gold with flowing mane, winds around the left letters. From the last letter on the right one great ivory-white fairy bird wing spreads out, soft glowing feathers. Exactly twelve tiny gems of light, each a different colour, hidden inside the strokes of the letters, mysterious. Painterly key art, rich glow, deep contrast. Vietnamese, not Chinese. No other text, no frame, no scenery.
```

## Kết quả
Gemini Neon, 2026-12-24. Ảnh xem chung: `chu_ten_game_2_ban.jpg` (trên là C, dưới là B). Bản lớn ở `nguon-hinh/phim-mo-dau/`.

| Bản | Cuộc trò chuyện | Nhận xét |
|---|---|---|
| A (đơn 1) | https://gemini.google.com/app/dd68e6c034f34552 | Loại: chữ khối như biển hiệu, đá quý như nút áo |
| B `ten_b_rong_canh.webp` | https://gemini.google.com/app/67c2e5a52f0d9511 | Nét chữ L hóa rồng, chữ A cuối hóa cánh tiên, 12 đốm sao |
| **C** `ten_c_vong_than_binh.webp` | https://gemini.google.com/app/c5bf58cf0a2efa65 (hình 2) | Đề xuất. Vòng trống đồng, đủ 12 thần binh khác nhau, rồng và chim tiên chầu chữ. Tách lớp được để làm hoạt cảnh |

HUY LOẠI cả A, B, C ("xấu"). Đổi yêu cầu: bỏ rồng, tiên, thần binh; chỉ cần 4 chữ thật đẹp, hợp phong cách game.

## Cảnh hiện chữ dự kiến cho bản C (ĐÃ BỎ)
1. Màn đen, trống điểm một tiếng, vòng trống đồng sáng dần và xoay chậm.
2. Mười hai thần binh lần lượt hiện quanh vòng theo nhịp trống, mỗi món một màu.
3. Rồng ngọc uốn vào từ bên trái, chim tiên bay vào từ bên phải, hai luồng sáng gặp nhau ở giữa.
4. Chỗ gặp nhau lóe sáng, bốn chữ cháy trắng rồi nguội thành vàng, tàn lửa bắn ra.
5. Vệt sáng lướt qua mặt chữ, giữ vài giây rồi mờ sang màn chọn.

## Vòng 2: chỉ có chữ
Đã loại: thư pháp bút lông (HUY chưa ưng), chữ rồng và cánh tiên giữa mây, đồng cổ tối giản, ngọc phỉ thúy, vàng nung chảy.

**Bản D** `nguon-hinh/phim-mo-dau/ten_d_ngoc_vang.webp`, chữ trắng ngọc ngả vàng, quầng xanh. Ảnh xem: `chu_ten_game_ngoc_vang.jpg`. Cuộc trò chuyện: https://gemini.google.com/app/138ee45b8d8e1e04 (hình 2).

HUY DUYỆT bản D 2026-12-24. Đã ghép vào cảnh 31 của phim mở đầu (`src/ui/phimTen.js`).
