# Ghép vân sàn, tường và đĩa trống đồng cho phòng mẫu (việc 2.5e) từ hình Gemini vẽ ở docs/hinh-dich/phong-mau/.
# Lấy từng viên gạch xếp lại ngẫu nhiên để lát rộng không thấy lặp. Chạy: python tools/van_phong_mau.py
import random
from PIL import Image, ImageEnhance

SRC = 'docs/hinh-dich/phong-mau/'
OUT = 'src/assets/phong-mau/'
rnd = random.Random(5)
NHAT = 0.42  # bớt độ đỏ của gạch: ánh lửa cam sẽ làm đậm lại (HUY góp ý 2026-12-08)

# Sàn 8 x 8 viên. Hình gốc 4 x 4 viên, mỗi viên 200 px; 2 viên khảm trứng ở (1,1) và (2,2)
san = Image.open(SRC + '7_van_san.jpg').convert('RGB')
plain = [(c, r) for r in range(4) for c in range(4) if (c, r) not in ((1, 1), (2, 2), (3, 3))]
white = [(1, 1), (2, 2)]
special = {(1, 2), (6, 5)}
out = Image.new('RGB', (1024, 1024))
for y in range(8):
    for x in range(8):
        c, r = rnd.choice(white if (x, y) in special else plain)
        t = san.crop((c * 200, r * 200, c * 200 + 200, r * 200 + 200)).resize((128, 128), Image.LANCZOS)
        out.paste(ImageEnhance.Brightness(t).enhance(rnd.uniform(0.82, 1.08) * (0.72 if (x, y) in special else 1)), (x * 128, y * 128))
ImageEnhance.Color(out).enhance(NHAT).save(OUT + 'san.jpg', quality=86)

# Tường 8 viên x 16 hàng, hàng lẻ so le nửa viên. Hình gốc: hàng cao 50 px, viên rộng 100 px, chỉ dùng nửa trên
tuong = Image.open(SRC + '8_van_tuong.jpg').convert('RGB')
bricks, grey = [], []
for row in range(8):
    off = 0 if row in (0, 3, 6) else 50
    for i in range(7):
        x = off + i * 100
        b = tuong.crop((x, row * 50, x + 100, row * 50 + 50))
        p = b.resize((1, 1), Image.BOX).getpixel((0, 0))
        (grey if p[0] - p[2] < 25 else bricks).append(b)
print('gach', len(bricks), 'da xam', len(grey))
out = Image.new('RGB', (1024, 1024))
for row in range(16):
    for i in range(8):
        b = rnd.choice(grey if rnd.random() < 0.22 else bricks).resize((128, 64), Image.LANCZOS)
        b = ImageEnhance.Brightness(b).enhance(rnd.uniform(0.8, 1.1))
        x = i * 128 + (64 if row % 2 else 0)
        out.paste(b, (x, row * 64))
        if x + 128 > 1024:
            out.paste(b, (x - 1024, row * 64))
ImageEnhance.Color(out).enhance(NHAT).save(OUT + 'tuong.jpg', quality=86)

# Mặt trống đồng: cắt vuông sát vành
d = Image.open(SRC + '4_phu_dieu.jpg').convert('RGB').crop((84, 80, 714, 728)).resize((512, 512), Image.LANCZOS)
d.save(OUT + 'trong_dong.jpg', quality=88)
