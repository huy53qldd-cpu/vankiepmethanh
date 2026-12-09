# Xóa nền hồng của ngôi sao ngũ hành Gemini vẽ, cắt vuông quanh hình.
# Chạy từ thư mục dự án: python docs/hinh-dich/cat_ngu_hanh.py
import numpy as np
from PIL import Image

a = np.array(Image.open('docs/hinh-dich/giao-dien/7_ngu_hanh.webp').convert('RGB')).astype(float)
nen = np.median(a[:60, :60].reshape(-1, 3), axis=0)
hong = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
alpha = np.clip(1 - (hong - 25) / 170, 0, 1)
rgb = np.clip((a - (1 - alpha[..., None]) * nen) / np.maximum(alpha, 0.05)[..., None], 0, 255)
# Viền còn ám hồng: kéo xanh dương xuống bằng xanh lá
rgb[..., 2] = np.where(alpha < 1, np.minimum(rgb[..., 2], rgb[..., 1]), rgb[..., 2])
im = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
im.paste((0, 0, 0, 0), (1850, 1850, 2048, 2048))
x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 150 else 0).getbbox()
print('khung', x0, y0, x1, y1)
c, h = (x0 + x1) / 2, (x1 - x0) / 2 + 8
m = (y0 + y1) / 2
im = im.crop((round(c - h), round(m - h), round(c + h), round(m + h))).resize((1400, 1400), Image.LANCZOS)
im.save('src/assets/giao-dien/ngu_hanh.webp', quality=86, alpha_quality=95, method=6)
