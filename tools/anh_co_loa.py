# Cắt ảnh Gemini của map Cổ Loa (nguon-hinh/co-loa/) thành ảnh dùng trong game (src/assets/canh-2d/).
# Chạy từ thư mục dự án: python -I -X utf8 tools/anh_co_loa.py
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = 'nguon-hinh/co-loa/'
OUT = 'src/assets/canh-2d/'
CELL = 384


def cay():
    """Tách nền xám tờ cây, xếp vào lưới 3 x 2: tre dày, tre thưa, đa / lau xanh, lau vàng, (trống)."""
    im = np.asarray(Image.open(SRC + '6_cay.webp').convert('RGB')).astype(float)
    H, W, _ = im.shape
    nen = (im.max(2) - im.min(2) < 9) & (abs(im.mean(2) - 128) < 30)
    w = nd.gaussian_filter(nen.astype(float), 40)
    B = np.dstack([nd.gaussian_filter(im[..., k] * nen, 40) / np.maximum(w, 1e-3) for k in range(3)])
    a = np.clip((np.sqrt(((im - B) ** 2).sum(2)) - 10) / 20, 0, 1)
    lab, n = nd.label(a > 0.3)
    ids = np.arange(1, n + 1)
    size = nd.sum(a > 0.3, lab, ids)
    tam = np.array(nd.center_of_mass(a > 0.3, lab, ids))
    # Mỗi mảng thuộc về ô chứa tâm của nó, để tán lá lấn sang ô bên không bị cắt
    o_cua = np.where(size < 120, -1, (tam[:, 0] // (H / 2)) * 3 + tam[:, 1] // (W / 3)).astype(int)
    thuoc = np.concatenate([[-1], o_cua])[lab]
    mau = ((im - B * (1 - a[..., None])) / np.maximum(a, 0.25)[..., None]).clip(0, 255)
    ro = (a > 0.6)[..., None]
    lan = nd.gaussian_filter(mau * ro, (14, 14, 0)) / np.maximum(nd.gaussian_filter(ro.astype(float), (14, 14, 0)), 1e-4)
    mau = np.where(ro, mau, lan)
    out = np.zeros((CELL * 2, CELL * 3, 4), np.uint8)
    for i in range(5):
        al = np.where(thuoc == i, a, 0)
        ys, xs = np.where(al > 0.5)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        k = min((CELL - 10) / (x1 - x0), (CELL - 8) / (y1 - y0))
        nw, nh = int((x1 - x0) * k), int((y1 - y0) * k)
        thu = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.uint8)).resize((nw, nh), Image.LANCZOS))
        r, c = divmod(i, 3)
        oy, ox = r * CELL + CELL - nh, c * CELL + (CELL - nw) // 2
        out[oy:oy + nh, ox:ox + nw, :3] = thu(mau)
        out[oy:oy + nh, ox:ox + nw, 3] = thu(al * 255)
    Image.fromarray(out).save(OUT + 'co_loa_cay.webp', quality=84, exact=True)


def nen_lat(src, out, size=1024, giu=1260):
    """Lấy phần ảnh phía trên bên trái (bỏ góc có dấu sao), hòa hai mép cho lát liền."""
    g = np.asarray(Image.open(SRC + src).convert('RGB').resize((1400, 1400), Image.LANCZOS)).astype(float)[:giu, :giu]
    o = giu - size
    t = np.linspace(0, 1, o)
    t = t * t * (3 - 2 * t)
    x = g[:, :size].copy()
    x[:, :o] = g[:, :o] * t[None, :, None] + g[:, size:] * (1 - t)[None, :, None]
    y = x[:size].copy()
    y[:o] = x[:o] * t[:, None, None] + x[size:] * (1 - t)[:, None, None]
    Image.fromarray(y.astype(np.uint8)).save(OUT + out, quality=82)


cay()
nen_lat('7a_nen_dat_co.webp', 'co_loa_dat_co.webp')
nen_lat('7b_duong_da_ong.webp', 'co_loa_da_ong.webp')
for f in ('co_loa_cay.webp', 'co_loa_dat_co.webp', 'co_loa_da_ong.webp'):
    print(f, os.path.getsize(OUT + f) // 1024, 'KB')
