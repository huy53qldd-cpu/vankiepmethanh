# Dọn ảnh Gemini thành ảnh nạp Tencent HY 3D: xóa dấu sao, nền phẳng #808080, món ở giữa khung vuông 1536.
# Chỉ sửa phần nền, không vẽ lại món. Chạy từ thư mục dự án: python -I -X utf8 tools/anh_nap_tencent.py <ảnh gốc> <ra.png>
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
H, W, _ = im.shape
nen = (im.max(2) - im.min(2) < 9) & (abs(im.mean(2) - 128) < 30)
w = nd.gaussian_filter(nen.astype(np.float32), 40)
B = np.dstack([nd.gaussian_filter(im[..., k] * nen, 40) / np.maximum(w, 1e-3) for k in range(3)])
lab, n = nd.label(nd.binary_dilation(np.abs(im - B).max(2) > 14, iterations=3))
mon = lab == 1 + np.argmax(nd.sum(np.ones_like(lab), lab, np.arange(1, n + 1)))  # mảng lớn nhất là món, dấu sao là mảng rời
print('bỏ', n - 1, 'mảng rời')
a = nd.gaussian_filter(nd.binary_dilation(mon, iterations=4).astype(np.float32), 2)[..., None]
out = im * a + 128 * (1 - a)  # giữ nguyên màu của món
ys, xs = np.where(mon)
s = int(max(np.ptp(ys), np.ptp(xs)) * 1.14)
cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
khung = Image.new('RGB', (s, s), (128, 128, 128))
khung.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)), (s // 2 - int(cx), s // 2 - int(cy)))
khung.resize((1536, 1536), Image.LANCZOS).save(sys.argv[2], optimize=True)
