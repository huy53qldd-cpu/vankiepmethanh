# Cắt 3 biểu tượng góc phải (túi, tạm dừng, mũi tên chỉ boss) từ hình Gemini vẽ, xóa nền hồng.
# Chạy từ thư mục dự án: python docs/hinh-dich/cat_goc_phai.py
import numpy as np
from PIL import Image

a = np.array(Image.open('docs/hinh-dich/giao-dien/8_goc_phai.webp').convert('RGB')).astype(float)
nen = np.median(a[:60, :60].reshape(-1, 3), axis=0)
hong = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
alpha = np.clip(1 - (hong - 25) / 170, 0, 1)
rgb = np.clip((a - (1 - alpha[..., None]) * nen) / np.maximum(alpha, 0.05)[..., None], 0, 255)
rgb[..., 2] = np.where(alpha < 1, np.minimum(rgb[..., 2], rgb[..., 1]), rgb[..., 2])
im = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
im.paste((0, 0, 0, 0), (im.width - 200, im.height - 200, im.width, im.height))
w = im.width // 3
for k, ten in enumerate(['tui_phang', 'tam_dung_phang', 'chi_boss']):
    o = im.crop((k * w, 0, (k + 1) * w, im.height))
    o = o.crop(o.getchannel('A').point(lambda v: 255 if v > 150 else 0).getbbox())
    s = max(o.size)
    v = Image.new('RGBA', (s, s))
    v.paste(o, ((s - o.width) // 2, (s - o.height) // 2))
    v.thumbnail((160, 160), Image.LANCZOS)
    v.save(f'src/assets/giao-dien/{ten}.webp', quality=90, alpha_quality=95, method=6)
    print(ten, o.size, v.size)
