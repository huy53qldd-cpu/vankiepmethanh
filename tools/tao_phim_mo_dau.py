"""Tạo hình cho phim mở đầu (docs/KichBan_MoDau.md) từ tranh gốc trong nguon-hinh/phim-mo-dau/ và nguon-hinh/thien-than-binh/.
Ra: src/assets/phim-mo-dau/<tên>.webp (tranh), m_<tên>.webp (bản đồ: đỏ = gần xa, lục = chỗ trôi như mây nước, lam = chỗ cháy sáng),
t_<tên>.webp (thứ tự hiện dần, tối trước sáng sau). Chạy: python tools/tao_phim_mo_dau.py [tên tranh ...]"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from PIL import Image

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
NG, TB, RA = 'nguon-hinh/phim-mo-dau/', 'nguon-hinh/thien-than-binh/', 'src/assets/phim-mo-dau/'
W, H = 1792, 1008
MW, MH = 224, 126
os.makedirs(RA, exist_ok=True)
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
YY, XX = YY / H, XX / W


def doc(ten, thu_muc=NG):
    im = Image.open(f'{thu_muc}{ten}.webp').convert('RGB').resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255


def ghi(ten, a, q=80):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{RA}{ten}.webp', quality=q, method=6)


def mo(a, s):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)


def bau(cx, cy, rx, ry, mem=0.25):
    """Vùng bầu dục, mép mềm"""
    r = np.sqrt(((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2)
    return np.clip((1 + mem - r) / (2 * mem), 0, 1)


def duoi(y0, y1):
    return np.clip((YY - y0) / (y1 - y0), 0, 1)


def tren(y0, y1):
    return 1 - duoi(y0, y1)


def lua(im, r=0.62, rb=0.35):
    """Chỗ cháy: đỏ, vàng rực"""
    return mo(((im[..., 0] > r) & (im[..., 0] - im[..., 2] > rb)).astype(np.float32), 6)


def sang(im, nguong=0.8):
    return mo((im.max(2) > nguong).astype(np.float32), 5)


def ban_do(ten, gan=0, troi=0, chay=0):
    m = np.stack([mo(np.zeros((H, W), np.float32) + k, 14 if i == 0 else 9) for i, k in enumerate((gan, troi, chay))], 2)
    m = cv2.resize(np.clip(m, 0, 1), (MW, MH), interpolation=cv2.INTER_AREA)
    Image.fromarray((m * 255).astype(np.uint8)).save(f'{RA}m_{ten}.webp', quality=88, method=6)


def thu_tu(ten, t, nen=False):
    # nen: chỗ bằng 0 là phông chung, hiện đều theo cả tranh
    t = t if nen else np.maximum(t, 0.05)
    t = cv2.resize(np.clip(t, 0, 1).astype(np.float32), (448, 252), interpolation=cv2.INTER_AREA)
    Image.fromarray((t * 255).astype(np.uint8)).save(f'{RA}t_{ten}.webp', quality=92, method=6)


def xoa(im, mat_na, r=9):
    """Lấp chỗ cần bỏ bằng màu xung quanh"""
    u = (np.clip(im, 0, 1) * 255).astype(np.uint8)
    o = cv2.inpaint(u, (mat_na > 0.5).astype(np.uint8), r, cv2.INPAINT_TELEA).astype(np.float32) / 255
    k = mo(mat_na.astype(np.float32), 3)[..., None]
    return im * (1 - k) + o * k


def duong(ds, day):
    m = np.zeros((H, W), np.uint8)
    cv2.polylines(m, [np.int32([(x * W, y * H) for x, y in ds])], False, 1, int(day), cv2.LINE_AA)
    return m.astype(np.float32)


# ---------- 12 thần binh ----------
def cat_nen(ten):
    im = np.array(Image.open(f'{TB}3d_{ten}.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS))
    lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32)
    nen = np.median(np.concatenate([lab[:30].reshape(-1, 3), lab[-30:].reshape(-1, 3), lab[:, :30].reshape(-1, 3)]), 0)
    d = np.linalg.norm((lab - nen) * [0.7, 1.5, 1.5], axis=2)
    gan = (mo(d, 1) < 9).astype(np.uint8)
    k, l, st, _ = cv2.connectedComponentsWithStats(gan, connectivity=4)
    bien = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]])))
    bo = np.isin(l, [i for i in range(1, k) if i in bien or st[i, 4] > 350])
    a = (~bo).astype(np.uint8)
    a[930:, 930:] = 0
    k, l, st, _ = cv2.connectedComponentsWithStats(a)
    a[np.isin(l, [i for i in range(1, k) if st[i, 4] < 250])] = 0
    a = mo(cv2.erode(a, np.ones((3, 3), np.uint8)), 1)
    return np.dstack([im.astype(np.float32) / 255, a])


# Viền đàn tranh trong h9_dan_tranh.webp, tính theo tranh 1344x756
DAN = [(254, 441), (345, 416), (347, 407), (365, 402), (392, 406), (497, 381), (506, 351), (516, 371), (533, 347), (543, 366), (562, 341), (573, 362), (590, 341), (598, 358),
       (617, 339), (625, 352), (720, 331), (875, 302), (877, 281), (917, 277), (985, 275), (1065, 255), (1092, 262), (1116, 292), (1107, 321), (470, 565), (450, 569), (440, 580),
       (415, 588), (409, 600), (381, 608), (362, 592), (355, 577), (270, 518), (256, 507)]


def cat_nhat_di():
    im = np.array(Image.open(NG + 'h9_dan_tranh.webp').convert('RGB').resize((1344, 756), Image.LANCZOS))
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.int32(DAN)], 1, cv2.LINE_AA)
    return np.dstack([im.astype(np.float32) / 255, mo(m, 0.8)])


def xoay(rgba, do):
    if do:
        h, w = rgba.shape[:2]
        n = int(np.hypot(h, w)) + 4
        M = cv2.getRotationMatrix2D((w / 2, h / 2), do, 1)
        M[:, 2] += [(n - w) / 2, (n - h) / 2]
        p = rgba.copy()
        p[..., :3] *= p[..., 3:]
        rgba = cv2.warpAffine(p, M, (n, n), flags=cv2.INTER_CUBIC)
        rgba[..., :3] /= np.maximum(rgba[..., 3:], 1e-3)
    ys, xs = np.where(rgba[..., 3] > 0.4)
    return np.clip(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 0, 1)


# tên, độ xoay cho đứng thẳng, chỗ đứng x, y (chân), cao; xếp từ xa tới gần. so = thứ tự lời dẫn gọi tên
VONG = [
    ('nhat_di', 73, 0.500, 0.455, 0.335, 10),
    ('tang_tinh_cham', 45, 0.392, 0.470, 0.280, 7),
    ('thien_phat_truong', 45, 0.608, 0.470, 0.310, 8),
    ('tan_vien_phu', 45, 0.280, 0.515, 0.320, 4),
    ('do_than_kich', 45, 0.712, 0.515, 0.410, 2),
    ('luan_hoi_chau', 0, 0.155, 0.560, 0.195, 9),
    ('tich_diet', 45, 0.840, 0.560, 0.390, 1),
    ('thai_so', 0, 0.095, 0.800, 0.200, 12),
    ('nghich_lan', 0, 0.905, 0.805, 0.215, 11),
    ('thien_ha_phien', 0, 0.280, 0.790, 0.180, 3),
    ('lac_hong_than_no', 45, 0.725, 0.800, 0.230, 6),
    ('hong_bang_cung', 0, 0.500, 0.775, 0.110, 5),
]


def vong_thuong(nen):
    bong, sang_, do = nen.copy(), nen.copy(), nen * [0.75, 0.42, 0.42]
    tt = np.zeros((H, W), np.float32)
    for ten, do_xoay, x, y, cao, so in VONG:
        g = cat_nhat_di() if ten == 'nhat_di' else cat_nen(ten)
        g = xoay(g, do_xoay)
        if ten == 'nghich_lan':  # song đao: hai thanh bắt chéo
            v = np.zeros((g.shape[0], int(g.shape[1] * 1.12), 4), np.float32)
            for lat in (0, 1):
                p = g[:, ::-1] if lat else g
                x0 = v.shape[1] - g.shape[1] if lat else 0
                a = p[..., 3:]
                o = v[:, x0:x0 + g.shape[1]]
                o[..., :3] = o[..., :3] * (1 - a) + p[..., :3] * a
                o[..., 3:] = np.maximum(o[..., 3:], a)
            g = v
        h = int(cao * H)
        w = int(g.shape[1] * h / g.shape[0])
        g = np.clip(cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA), 0, 1)
        x0, y0 = int(x * W - w / 2), int(y * H - h)
        P = np.zeros((H, W, 4), np.float32)
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
        P[Y0:Y1, X0:X1] = g[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        a = P[..., 3:]
        nd = ten == 'nhat_di'
        # bóng đổ sáng trên mặt trống và quầng quanh món
        quang = mo(P[..., 3], 26)[..., None]
        chan = (bau(x, y + 0.01, w / W * 0.3 + 0.01, 0.018, 0.9) * bau(0.5, 0.66, 0.42, 0.27, 0.1))[..., None]
        ven = np.clip(mo(P[..., 3], 2.2) - 0.0, 0, 1)[..., None] * (1 - a) + (a - cv2.erode(P[..., 3], np.ones((5, 5)))[..., None]) * a
        ven = np.clip(ven, 0, 1)
        mau_ven = np.float32([1.0, 0.82, 0.5])
        mau_q = np.float32([0.62, 0.86, 1.0]) if nd else np.float32([0.95, 0.72, 0.38])
        toi = P[..., :3].mean(2, keepdims=True) * np.float32([0.10, 0.10, 0.12]) + 0.012
        bong = bong * (1 - a) + toi * a + ven * mau_ven * 0.75
        s = sang_ + quang * mau_q * (0.75 if nd else 0.42) + chan * mau_q * 0.35
        sang_ = s * (1 - a) + np.clip(P[..., :3] * 1.18, 0, 1) * a + ven * mau_ven * 0.35
        if nd:
            d = do + quang * mau_q * 0.95 + chan * mau_q * 0.4
            do = d * (1 - a) + np.clip(P[..., :3] * 1.2, 0, 1) * a
        else:
            sg = P[..., :3].mean(2, keepdims=True)
            d = do + quang * np.float32([1.0, 0.10, 0.05]) * 0.75 + chan * np.float32([1.0, 0.12, 0.05]) * 0.4
            do = d * (1 - a) + (sg * np.float32([1.5, 0.28, 0.2]) + np.float32([0.10, 0, 0])) * a + ven * np.float32([1.0, 0.25, 0.12]) * 0.8
        r = np.clip(mo(P[..., 3], 9) * 3, 0, 1) > 0.25
        tt[r] = so / 12.5
    return bong, sang_, do, tt


# ---------- Từng tranh ----------
def h1():
    im = doc('h1_hong_hoang')
    ghi('h1', im)
    ban_do('h1', duoi(0.6, 1) * 0.9 + bau(0.5, 0.45, 0.3, 0.4) * 0.35, np.maximum(tren(0.3, 0.55) * (1 - bau(0.5, 0.5, 0.26, 0.42)), duoi(0.62, 0.75) * 0.8), sang(im, 0.85))


def h2():
    im = doc('h2_lo_ren_hai_vi')
    ghi('h2', im)
    vat = np.maximum(bau(0.2, 0.5, 0.2, 0.5), np.maximum(bau(0.82, 0.45, 0.16, 0.45), bau(0.5, 0.72, 0.1, 0.25)))
    ban_do('h2', vat * 0.8 + duoi(0.75, 1) * 0.2, (1 - vat) * 0.75, np.maximum(lua(im, 0.8), sang(im, 0.93)))


def h3():
    im = doc('h3_lo_nui_lua')
    im = xoa(im, duong([(0.582, 0.404), (0.600, 0.393), (0.617, 0.368), (0.629, 0.335), (0.630, 0.305)], 30))  # thừa một vệt sáng
    ghi('h3', im)
    # bản chưa có vệt sáng nào: lấp trời phía trên lò
    b = ((im.max(2) > 0.3) & (YY < 0.42)).astype(np.float32) * bau(0.5, 0.21, 0.23, 0.225, 0.05)
    lo = bau(0.497, 0.40, 0.055, 0.17, 0.05) + bau(0.5, 0.45, 0.10, 0.07, 0.05)
    b = cv2.dilate((b * (lo < 0.5) > 0.5).astype(np.uint8), np.ones((19, 19))).astype(np.float32)
    # lấy màu trời đêm ở ngoài tràn vào, không để sót vệt màu
    b = np.maximum(b, bau(0.5, 0.2, 0.225, 0.205, 0.05) * (lo < 0.5))
    toi = ((im.max(2) < 0.3) & (b < 0.5) & (YY < 0.42)).astype(np.float32)
    troi = np.dstack([mo(im[..., c] * toi, 110) for c in range(3)]) / (mo(toi, 110)[..., None] + 1e-6)
    k = np.clip(mo(b, 9), 0, 1)[..., None]
    kh = im * (1 - k) + troi * k
    ghi('h3_khong', kh)
    vet = [[(0.36, 0.365), (0.39, 0.39), (0.43, 0.40)], [(0.46, 0.30), (0.44, 0.33), (0.445, 0.37)], [(0.43, 0.215), (0.40, 0.25), (0.39, 0.31), (0.42, 0.355)], [(0.31, 0.25), (0.33, 0.30), (0.37, 0.345)],
           [(0.385, 0.115), (0.35, 0.17), (0.342, 0.24), (0.36, 0.29)], [(0.57, 0.36), (0.605, 0.335), (0.615, 0.29), (0.60, 0.265)], [(0.52, 0.215), (0.46, 0.23), (0.42, 0.28), (0.425, 0.33)], [(0.645, 0.385), (0.66, 0.34), (0.655, 0.29), (0.62, 0.262)],
           [(0.588, 0.262), (0.53, 0.27), (0.48, 0.30), (0.465, 0.34)], [(0.70, 0.29), (0.66, 0.24), (0.60, 0.215), (0.55, 0.22)], [(0.54, 0.075), (0.46, 0.10), (0.39, 0.17), (0.365, 0.25), (0.39, 0.33)], [(0.625, 0.18), (0.57, 0.16), (0.52, 0.18)]]
    d = np.stack([cv2.distanceTransform((duong(v, 2) < 0.5).astype(np.uint8), cv2.DIST_L2, 5) for v in vet])
    thu_tu('h3', mo((d.argmin(0) + 1) / 13, 7))
    ban_do('h3', bau(0.5, 0.68, 0.16, 0.3) * 0.75 + duoi(0.85, 1) * 0.3, tren(0.1, 0.4) * 0.15, np.maximum(lua(im, 0.7, 0.4), 0) * (YY > 0.2))


def h4():
    nen = doc('h4_nen_mat_trong')
    b, s, d, tt = vong_thuong(nen)
    ghi('h4_bong', b)
    ghi('h4_sang', s)
    ghi('h4_do', d)
    thu_tu('h4', tt, True)
    thu_tu('h4_do', np.clip(1.05 - np.hypot((XX - 0.5) * 1.5, YY - 0.35) * 1.0, 0.05, 1))
    gan = np.zeros((H, W), np.float32)
    for _, _, x, y, cao, _ in VONG:
        gan = np.maximum(gan, bau(x, y - cao / 2, 0.07, cao * 0.55) * (y - 0.35) * 1.6)
    ban_do('h4', np.maximum(gan, duoi(0.4, 1) * 0.5), np.maximum(tren(0.05, 0.35) * 0.5, duoi(0.85, 1) * 0.3), bau(0.5, 0.59, 0.07, 0.06))


def h5():
    im = doc('h5_ban_tay_than')
    ghi('h5', im)
    tay = np.maximum.reduce([bau(0.36, 0.3, 0.17, 0.17), bau(0.68, 0.27, 0.17, 0.17), bau(0.26, 0.6, 0.22, 0.13), bau(0.72, 0.65, 0.2, 0.13), bau(0.58, 0.15, 0.07, 0.15)])
    ban_do('h5', tay * 0.9, (1 - np.maximum(tay, bau(0.5, 0.5, 0.1, 0.16))) * 0.8, np.maximum(lua(im, 0.85, 0.35) * 0.7, bau(0.5, 0.5, 0.06, 0.1)))


def h6():
    im = doc('h6_tran_do_than')
    ghi('h6', im)
    ban_do('h6', duoi(0.35, 0.8) * (0.35 + 0.65 * np.clip(np.abs(XX - 0.5) * 2.2, 0, 1)), np.maximum(duoi(0.68, 0.8), bau(0.5, 0.4, 0.1, 0.2) * 0.7), np.maximum(sang(im, 0.93), 0) * (YY < 0.35))


def h7():
    im = doc('h7_tan_vien_phu')
    ghi('h7', im)
    riu = np.maximum(bau(0.5, 0.62, 0.13, 0.25), duong([(0.47, 0.55), (0.585, 0.08)], 80))
    ban_do('h7', riu * 0.8 + duoi(0.75, 1) * 0.35, tren(0.05, 0.5) * (1 - np.clip(riu, 0, 1)) * 0.6, lua(im, 0.85, 0.5) * (YY > 0.5))


def h8():
    im = doc('h8_tro_tan')
    ghi('h8', im)
    ban_do('h8', duoi(0.45, 1), tren(0.1, 0.45) * 0.7, sang(im, 0.86) * (YY < 0.4))


def h9():
    im = doc('h9_dan_tranh')
    ghi('h9', im)
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.int32([(x * W / 1344, y * H / 756) for x, y in DAN])], 1)
    dan = mo(m, 3)
    xanh = mo(((im[..., 2] > 0.8) & (im[..., 2] > im[..., 0] - 0.02)).astype(np.float32), 5)  # dải âm và ánh thiên thanh
    ban_do('h9', dan * 0.75 + duoi(0.85, 1) * 0.5, (1 - np.clip(cv2.dilate(dan, np.ones((25, 25))), 0, 1)) * tren(0.68, 0.8) * (0.35 + 0.4 * xanh), xanh * dan * 0.8 + bau(0.233, 0.66, 0.03, 0.05) * 0.5)


def h10():
    im = doc('h10_binh_minh')
    ghi('h10', im)
    ban_do('h10', duoi(0.45, 1), tren(0.1, 0.42) * 0.5 + bau(0.52, 0.8, 0.12, 0.25) * 0.4, bau(0.49, 0.42, 0.07, 0.1) * 0.6)
    thu_tu('h10', np.hypot((XX - 0.5) * 1.78, (YY - 0.45) * 1.3) / 1.1)


def h11():
    im = doc('h11_hoa_rong')
    ghi('h11', im)
    nguoi = np.maximum(bau(0.5, 0.68, 0.07, 0.3), bau(0.6, 0.55, 0.08, 0.15) * 0.8)
    rong = np.maximum.reduce([bau(0.27, 0.45, 0.16, 0.2), bau(0.7, 0.45, 0.16, 0.2), bau(0.48, 0.2, 0.1, 0.17)])
    ban_do('h11', np.maximum(nguoi, rong * 0.45) + duoi(0.85, 1) * 0.2, (1 - np.maximum(nguoi, rong * 0.9)) * 0.8, ((im[..., 1] - im[..., 0] > 0.12) & (im[..., 1] > 0.5)).astype(np.float32))
    thu_tu('h11', np.hypot((XX - 0.5) * 1.78, YY - 0.62) / 1.05)


SONG_LUNG = [(0.37, 0.63), (0.30, 0.60), (0.22, 0.585), (0.16, 0.53), (0.145, 0.46), (0.17, 0.39), (0.215, 0.335), (0.28, 0.315), (0.34, 0.33), (0.40, 0.37), (0.46, 0.393), (0.52, 0.385),
             (0.555, 0.36), (0.545, 0.32), (0.50, 0.295), (0.45, 0.29), (0.42, 0.265), (0.45, 0.232), (0.50, 0.222), (0.55, 0.242), (0.61, 0.272), (0.67, 0.283), (0.72, 0.268), (0.73, 0.24), (0.69, 0.215), (0.63, 0.205), (0.605, 0.185), (0.64, 0.17), (0.69, 0.165)]


def h12():
    im = doc('h12_rong_hoa_nui')
    ghi('h12', im)
    ban_do('h12', duoi(0.12, 0.95) * 0.9 + bau(0.36, 0.72, 0.14, 0.2) * 0.2, np.maximum(np.maximum(bau(0.08, 0.75, 0.16, 0.12), bau(0.9, 0.5, 0.14, 0.1)), np.maximum(bau(0.3, 0.24, 0.3, 0.06), tren(0.02, 0.12) * 0.6)), bau(0.735, 0.1, 0.06, 0.08) * 0.5)
    # Đêm: bỏ ấm, hạ sáng, nhuốm xanh
    g = im @ np.float32([0.3, 0.55, 0.15])
    dem = (g[..., None] * 0.62 + im * 0.38) ** 1.25 * np.float32([0.30, 0.44, 0.66])
    dem *= (1 - 0.35 * tren(0.0, 0.35))[..., None]
    ghi('h12_dem', dem)
    # 50 chiếc đinh cách đều theo thân rồng, càng xa càng nhỏ
    p = np.float32(SONG_LUNG)
    s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(p[:, 0]) * 1.78, np.diff(p[:, 1])) / (0.12 + p[1:, 1]))])
    q = np.linspace(0, s[-1], 50)
    x, y = np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])
    dinh, d = dem.copy(), []
    for i in range(50):
        r = 0.0035 + 0.0125 * max(0, y[i] - 0.13)
        kc = np.hypot((XX - x[i]) * 1.78, YY - y[i])
        d.append(kc / (0.3 + y[i]))
        dinh += (np.exp(-(kc / (r * 2.6)) ** 2) * 0.5)[..., None] * np.float32([1.0, 0.10, 0.04])
        dinh += (np.exp(-(kc / r) ** 2) * 1.1)[..., None] * np.float32([1.0, 0.62, 0.42])
    ghi('h12_dinh', dinh)
    thu_tu('h12_dinh', (np.stack(d).argmin(0) + 1) / 51.5)


def h13():
    im = doc('h13_dinh_dong_den')
    ghi('h13', im)
    dinh = duong([(0.52, 0.17), (0.485, 0.62)], 120)
    ban_do('h13', np.clip(dinh * 0.6 + duoi(0.45, 1) * 0.8, 0, 1), np.maximum(tren(0.2, 0.42) * (1 - dinh), bau(0.8, 0.85, 0.15, 0.1) * 0.6) * 0.8, lua(im, 0.55, 0.3) * (YY > 0.33))
    # chưa có vết nứt đỏ: đỏ ngả về màu đá
    d = mo(((im[..., 0] - im[..., 1:].max(2)) > 0.1).astype(np.float32), 4)[..., None]
    g = (im @ np.float32([0.12, 0.5, 0.38]))[..., None] * np.float32([0.8, 0.92, 1.0])
    ghi('h13_lanh', im * (1 - d) + g * d)
    thu_tu('h13', np.hypot((XX - 0.49) * 1.78, (YY - 0.6) * 1.4) / 0.95)


def h14():
    im = doc('h14_tong_mon_chay')
    ghi('h14', im)
    ban_do('h14', duoi(0.35, 1), np.maximum(tren(0.15, 0.4) * 0.6, bau(0.8, 0.65, 0.15, 0.12) * 0.7), lua(im, 0.8, 0.45) * (1 - bau(0.647, 0.145, 0.05, 0.08)))


DEN15 = [(0.202, 0.796), (0.254, 0.837), (0.153, 0.873), (0.223, 0.900), (0.277, 0.930), (0.365, 0.850), (0.424, 0.927), (0.345, 0.753), (0.411, 0.733), (0.430, 0.803), (0.494, 0.846), (0.476, 0.893)]
THUA15 = [(0.442, 0.757), (0.470, 0.755)]


def h15():
    im = doc('h15_nguoi')
    den = DEN15
    ro = np.clip((im.max(2) - im.min(2)) * 2.2, 0, 1)
    def vung(ds, r):
        return np.maximum.reduce([bau(x, y, r, r * 1.6, 0.3) for x, y in ds])
    im12 = xoa(im, ((vung(THUA15, 0.012) * ((ro > 0.35) | (im.max(2) > 0.5))) > 0.4).astype(np.float32), 5)
    ghi('h15', im12)
    m = cv2.dilate(((vung(den, 0.019) > 0.3) & ((ro > 0.42) | (im.max(2) > 0.45))).astype(np.uint8), np.ones((7, 7))).astype(np.float32)
    ghi('h15_toi', xoa(im12, m, 5))
    dx = sorted(den, key=lambda p: abs(p[0] - 0.36))
    d = np.stack([np.hypot((XX - x) * 1.78, YY - y) for x, y in dx])
    thu_tu('h15', (d.argmin(0) + 1) / 13)
    nguoi = np.maximum(bau(0.35, 0.47, 0.08, 0.34), bau(0.3, 0.33, 0.13, 0.12))
    ban_do('h15', np.maximum(nguoi * 0.8, duoi(0.68, 0.9) * np.clip(1.3 - XX * 1.6, 0, 1)), np.maximum(tren(0.1, 0.45) * (1 - nguoi) * 0.5, bau(0.62, 0.75, 0.2, 0.15) * 0.5), np.maximum(bau(0.72, 0.38, 0.06, 0.06) * 0.8, bau(0.412, 0.30, 0.02, 0.05)))


def co_san(ra, nguon, thu_muc, gan, troi, chay):
    im = doc(nguon, thu_muc)
    ghi(ra, im)
    ban_do(ra, gan, troi, chay(im) if callable(chay) else chay)
    return im


def tich_diet():
    kiem = bau(0.5, 0.5, 0.06, 0.45)
    co_san('tich_diet', '4_tich_diet_lan2', TB, kiem * 0.8, (1 - bau(0.5, 0.38, 0.16, 0.3)) * 0.5, lambda im: sang(im, 0.8))


def do_than_kich():
    co_san('do_than_kich', '5_do_than_kich_lan2', TB, duong([(0.1, 0.93), (0.9, 0.12)], 150) * 0.8, (1 - bau(0.5, 0.5, 0.45, 0.4)) * 0.4, lambda im: lua(im, 0.8, 0.45))


def tinh_ha_phien():
    co_san('tinh_ha_phien', '6_thien_ha_phien_lan2', TB, bau(0.5, 0.5, 0.36, 0.4) * 0.8, (1 - bau(0.5, 0.5, 0.36, 0.42)) * 0.9, lambda im: sang(im, 0.9) * 0.6)


def lac_hong():
    co_san('lac_hong', '7_lac_hong_than_no_lan2', TB, bau(0.48, 0.52, 0.36, 0.3) * 0.8, (1 - bau(0.5, 0.5, 0.42, 0.42)) * 0.5, lambda im: lua(im, 0.9, 0.5) * 0.5)


def hong_bang():
    co_san('hong_bang', 'c_hong_bang_cung', NG, bau(0.5, 0.5, 0.45, 0.28) * 0.7, tren(0.1, 0.5) * 0.5, lambda im: lua(im, 0.85, 0.5) * 0.9)


def tang_tinh():
    im = co_san('tang_tinh', 'c_tang_tinh_cham', NG, bau(0.5, 0.5, 0.36, 0.35) * 0.7, tren(0.45, 0.8) * 0.35, bau(0.5, 0.7, 0.07, 0.11))
    sao = [(0.110, 0.648), (0.147, 0.400), (0.237, 0.216), (0.363, 0.113), (0.500, 0.078), (0.635, 0.113), (0.762, 0.216), (0.853, 0.400), (0.889, 0.648)]
    k = np.zeros((H, W), np.float32)
    for x, y in sao:
        k = np.maximum(k, np.clip(1.25 - np.hypot((XX - x) * 1.78, YY - y) / 0.085, 0, 1))
    xa = (k <= 0).astype(np.float32) * (YY < 0.7)
    nen = np.dstack([mo(im[..., c] * xa, 40) for c in range(3)]) / (mo(xa, 40)[..., None] + 1e-4)
    k3 = np.clip(k * 1.3, 0, 1)[..., None]
    toi = im * (1 - k3) + nen * 0.8 * k3
    ghi('tang_tinh_tat', toi)
    d = np.stack([np.hypot((XX - x) * 1.78, YY - y) for x, y in sao])
    thu_tu('tang_tinh', (d.argmin(0) + 1) / 10.5)


def thien_phat():
    co_san('thien_phat', 'c_thien_phat_truong', NG, bau(0.5, 0.55, 0.09, 0.42) * 0.8 + duoi(0.7, 1) * 0.3, tren(0.3, 0.7) * (1 - bau(0.5, 0.55, 0.09, 0.42)) * 0.9, lambda im: sang(im, 0.86))


def vo_vi():
    vat = np.maximum.reduce([bau(0.5, 0.505, 0.14, 0.25, 0.08), bau(0.385, 0.51, 0.09, 0.24, 0.08), bau(0.63, 0.33, 0.08, 0.14, 0.08), bau(0.64, 0.66, 0.065, 0.12, 0.08)])
    im = co_san('vo_vi', 'c_vo_vi', NG, vat * 0.5, (1 - vat) * 0.8, 0)
    # Mọi vật quanh nó đã tan hết, chỉ còn khoảng không
    xa = (1 - vat) * (YY < 0.56)
    nen = (im * xa[..., None]).sum((0, 1)) / xa.sum()
    nen = nen * (1.12 - 0.42 * np.clip(np.hypot((XX - 0.5) * 1.3, YY - 0.5), 0, 1))[..., None]
    v = mo(vat, 6)[..., None]
    ghi('vo_vi_trong', im * v + nen * (1 - v))
    thu_tu('vo_vi', 1.0 - np.clip(np.hypot((XX - 0.5) * 1.3, (YY - 0.5) * 1.2) / 0.85, 0, 1) * 0.95)


def trong():
    a = np.asarray(Image.open(TB.replace('nguon-hinh', 'src/assets') + 'mat_trong.webp').convert('RGB')).astype(np.float32) / 255
    m = np.asarray(Image.open(TB.replace('nguon-hinh', 'src/assets') + 'mat_trong_sang.webp').convert('L')).astype(np.float32) / 255
    q = mo(m, 10) * 0.55 + mo(m, 40) * 0.5
    ra = a * 0.85 + m[..., None] * np.float32([1.0, 0.50, 0.10]) * 0.45 + q[..., None] * np.float32([1.0, 0.42, 0.06]) * 0.6
    ghi('trong', a * 0.7)
    ghi('trong_vang', np.clip(ra, 0, 1) * np.float32([1.0, 0.84, 0.62]))


def ngoc():
    im = doc('ngoc_nut')
    k = np.clip(1.25 - np.hypot((XX - 0.5) * 1.78, YY - 0.5) / 0.62, 0, 1)[..., None]
    im = np.clip(im - 0.012, 0, 1) * np.minimum(k * 3, 1)
    ghi('ngoc', im)
    nut = np.clip((im.min(2) - 0.42) * 3, 0, 1)
    ban_do('ngoc', bau(0.5, 0.52, 0.15, 0.27) * 0.6, 0, mo(nut, 4) * 1.4)
    # Trước khi nứt thêm: ánh sáng trong vết nứt còn yếu
    d = np.clip(mo(nut, 5) * 1.6, 0, 1)[..., None]
    ghi('ngoc_toi', im * (0.62 * (1 - d) + 0.3 * d))
    thu_tu('ngoc', np.hypot((XX - 0.52) * 1.78, YY - 0.52) / 0.7)


def chim_lac():
    """Ba nhịp vỗ cánh của Chim Lạc, trắng trên nền trong; game tự tô màu theo cảnh"""
    im = Image.open(NG + 'chim_lac_ba_nhip.webp').convert('L')
    a = np.clip((np.asarray(im).astype(np.float32) / 255 - 0.12) / 0.4, 0, 1)
    a[1250:, 2350:] = 0
    k, l, st, _ = cv2.connectedComponentsWithStats(cv2.dilate((a > 0.3).astype(np.uint8), np.ones((9, 9))))
    ba = sorted(sorted(range(1, k), key=lambda i: -st[i, 4])[:3], key=lambda i: st[i, 0])
    canh = max(st[i, 2] for i in ba) + 20
    ra = []
    for i in ba:
        # khớp theo thân: mỏ ở cùng một chỗ trong cả ba nhịp
        phai = st[i, 0] + st[i, 2] + 10
        cot = a[:, max(0, phai - 40):phai - 10]
        y = int(np.average(np.arange(a.shape[0]), weights=cot.sum(1) + 1e-6))
        o = np.zeros((canh, canh), np.float32)
        y0 = y - int(canh * 0.46)
        x0 = phai - canh
        ys, xs = max(0, y0), max(0, x0)
        m = (a * cv2.dilate((l == i).astype(np.uint8), np.ones((5, 5))))[ys:y0 + canh, xs:phai]
        o[ys - y0:ys - y0 + m.shape[0], xs - x0:xs - x0 + m.shape[1]] = m
        ra.append(cv2.resize(o, (320, 320), interpolation=cv2.INTER_AREA))
    a = np.hstack(ra)
    Image.fromarray((np.dstack([np.ones_like(a)] * 3 + [a]) * 255).astype(np.uint8)).save(RA + 'chim_lac.webp', quality=88, method=6)


VIEC = [h1, h2, h3, h4, h5, h6, h7, h8, h9, h10, h11, h12, h13, h14, h15, tich_diet, do_than_kich, tinh_ha_phien, lac_hong, hong_bang, tang_tinh, thien_phat, vo_vi, trong, ngoc, chim_lac]


def chay(f):
    try:
        f()
        return f'{f.__name__}: xong'
    except FileNotFoundError as e:
        return f'{f.__name__}: THIẾU {e.filename}'


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    chon = [f for f in VIEC if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    with ThreadPoolExecutor(5) as p:
        for kq in p.map(chay, chon):
            print(kq)
    print(f"Tổng {sum(os.path.getsize(RA + f) for f in os.listdir(RA)) / 1e6:.1f} MB")
