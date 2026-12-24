# Tách chữ tên game (Gemini vẽ, nền đen) thành hai dòng nền trong cho cảnh cuối phim mở đầu.
# Chạy ở thư mục gốc: python -X utf8 tools/tach_chu_ten_game.py
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RONG = 1200  # bề ngang chữ khi vào game
im = np.asarray(Image.open('nguon-hinh/phim-mo-dau/ten_d_ngoc_vang.webp').convert('RGB')).astype(float)
H, W, _ = im.shape
im[int(H * .85):, int(W * .9):] = 0  # dấu sao của Gemini
sang = im.max(2)
u = np.clip((sang - 105) / 60, 0, 1)
alpha = u * u * (3 - 2 * u)
nhan, n = nd.label(alpha > .25)
co = nd.sum(alpha > .25, nhan, range(1, n + 1))
tam = nd.center_of_mass(alpha > .25, nhan, range(1, n + 1))
dong = [np.zeros((H, W), bool), np.zeros((H, W), bool)]
for i in range(n):
    if co[i] < 400:
        continue
    y, x = tam[i]
    # dấu của chữ Ễ nằm cao, sát đuôi chữ L: nhận theo cả hai chiều
    d = 1 if y > H * .56 or (y > H * .47 and .39 * W < x < .46 * W) else 0
    print(i, int(co[i]), round(x / W, 3), round(y / H, 3), 'dòng', d + 1)
    dong[d] |= nhan == i + 1
ca = dong[0] | dong[1]
ys, xs = np.where(ca)
le = 14
x0, x1, y0, y1 = xs.min() - le, xs.max() + le, ys.min() - le, ys.max() + le
k = RONG / (x1 - x0)
cao = round((y1 - y0) * k)
print('khung', x0, y0, x1, y1, '->', RONG, cao)
for d in range(2):
    # lấp các vết khuyết nhỏ ở mép vàng rồi làm mịn đường viền
    dac = nd.binary_closing(dong[d], iterations=6)
    a = np.clip((nd.gaussian_filter(dac.astype(float), 1.8) - .3) / .4, 0, 1)
    # viền lấy màu của phần chữ gần nhất, không thì có quầng đen
    chac = dac & (sang > 120)
    gan = nd.distance_transform_edt(~chac, return_distances=False, return_indices=True)
    mau = im[gan[0], gan[1]]
    ra = np.dstack([mau, a * 255]).clip(0, 255).astype('uint8')[y0:y1, x0:x1]
    Image.fromarray(ra, 'RGBA').resize((RONG, cao), Image.LANCZOS).save(f'src/assets/phim-mo-dau/ten_dong_{d + 1}.webp', quality=88, method=6)
