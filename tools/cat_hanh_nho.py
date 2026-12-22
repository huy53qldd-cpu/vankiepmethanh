# Cắt 5 vòng tròn ngũ hành từ hình Gemini vẽ (src/assets/giao-dien/ngu_hanh.webp) thành một dải nhỏ
# hanh_nho.webp cho thanh máu quái. Bỏ vành hoa văn ngoài cùng để hình bên trong còn rõ ở cỡ 26-34 px.
# Chạy: python tools/cat_hanh_nho.py
from PIL import Image, ImageDraw

SRC = 'src/assets/giao-dien/ngu_hanh.webp'
OUT = 'src/assets/giao-dien/hanh_nho.webp'
CO = 96  # cạnh mỗi ô
GIU = 0.85  # giữ lại bao nhiêu phần bán kính
TAM = [(0.5, 0.161), (0.72, 0.839), (0.857, 0.419), (0.279, 0.839), (0.143, 0.419)]  # kim, mộc, thủy, hỏa, thổ (như HANH_SPOT)

im = Image.open(SRC).convert('RGBA')
w = im.width
r = 0.1365 * w * GIU
dai = Image.new('RGBA', (CO * 5, CO))
mask = Image.new('L', (CO * 4, CO * 4), 0)
ImageDraw.Draw(mask).ellipse((2, 2, CO * 4 - 3, CO * 4 - 3), fill=255)
mask = mask.resize((CO, CO), Image.LANCZOS)
for i, (x, y) in enumerate(TAM):
    o = im.crop((round(x * w - r), round(y * w - r), round(x * w + r), round(y * w + r))).resize((CO, CO), Image.LANCZOS)
    dai.paste(o, (i * CO, 0), mask)
dai.save(OUT, quality=90, method=6)
print(OUT, dai.size)
