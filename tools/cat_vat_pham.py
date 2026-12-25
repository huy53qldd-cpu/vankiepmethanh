# Cắt tờ biểu tượng vật phẩm Gemini (nền xám, 4 cột x 2 hàng) -> src/assets/vat-pham/<khóa trong pills.json>.webp
# Chạy từ thư mục dự án: python -I -X utf8 tools/cat_vat_pham.py
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT, C = 'nguon-hinh/bieu-tuong/', 'src/assets/vat-pham/', 128
TO = {
    'vat_pham_1': ['mat_ong_rung', 'nam_lim_xanh', 'dot_pha_dan_dan_linh', 'ngoc_phu_sa', 'dot_pha_dan_tu_khi', 'ngoc_trai_ha_long', 'dot_pha_dan_ngung_than', 'long_vu_chu_tuoc'],
    'vat_pham_2': ['dot_pha_dan_hoa_dao', 'linh_chi_that_son', 'nuoc_gieng_ngoc', 'hoi_nguyen_dan', 'ho_kiep_dan', 'linh_phu_ho_khi', 'chan_hoa_tinh_hoa', 'tien_dong'],
}
for to, ten in TO.items():
    im = np.asarray(Image.open(f'{SRC}{to}.webp').convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    goc = np.median(im[:20].reshape(-1, 3), 0)
    lech = np.sqrt(((im - goc) ** 2).sum(2))
    a = np.clip((lech - 16) / 40, 0, 1)
    # Lòng vật (kính, ngọc trai xám gần màu nền) phải đặc: lấp lỗ nhỏ, chừa lỗ thật nối với nền
    khoi = nd.binary_closing(a > .5, iterations=2)
    dac = nd.binary_fill_holes(khoi)
    # Lỗ thủng nhìn xuyên thấy nền (giữa vòng, khe nắp hộp) thì để trống
    lo_, n = nd.label(dac & ~khoi)
    ids = np.arange(1, n + 1)
    thung = np.concatenate([[False], (nd.sum(lo_ > 0, lo_, ids) > 150) & (nd.mean(lech, lo_, ids) < 11)])[lo_]
    dac &= ~thung
    lab, n = nd.label(dac)
    ids = np.arange(1, n + 1)
    size = nd.sum(dac, lab, ids)
    tam = np.array(nd.center_of_mass(dac, lab, ids))
    lon = [i for i in np.argsort(-size)[:8]]  # 8 vật; dấu của Gemini nhỏ hơn
    lon.sort(key=lambda i: (tam[i][0] > H * .52, tam[i][1]))
    for i, k in zip(lon, ten):
        ys, xs = np.where(lab == i + 1)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        lo = lab[y0:y1, x0:x1] == i + 1
        m = np.where(nd.distance_transform_edt(lo) > 2.5, 1, np.minimum(a[y0:y1, x0:x1], nd.uniform_filter(lo.astype(np.float32), 3)))
        v = ((im[y0:y1, x0:x1] - goc * (1 - m[..., None])) / np.maximum(m, .3)[..., None]).clip(0, 255)
        r = Image.fromarray(np.dstack([v, m * 255]).astype(np.uint8))
        r.thumbnail((C, C), Image.LANCZOS)
        o = Image.new('RGBA', (C, C))
        o.paste(r, ((C - r.width) // 2, (C - r.height) // 2))
        o.save(f'{OUT}{k}.webp', quality=88)
        print(k, r.size, os.path.getsize(f'{OUT}{k}.webp'))
