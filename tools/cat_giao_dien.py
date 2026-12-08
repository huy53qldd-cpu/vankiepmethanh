# Cắt hình giao diện (việc 2.5e) từ các tấm Gemini vẽ ở docs/hinh-dich/giao-dien/ ra từng món, bỏ nền xanh.
# Chạy: python tools/cat_giao_dien.py
import numpy as np
from PIL import Image, ImageDraw, ImageOps

SRC = 'docs/hinh-dich/giao-dien/'
OUT = 'src/assets/giao-dien/'


def tach_nen(path):
    """Nền xanh lá thành trong suốt, khử viền xanh bám quanh món."""
    a = np.array(Image.open(SRC + path).convert('RGB')).astype(float)
    xanh = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    alpha = np.clip(1 - (xanh - 35) / 150, 0, 1)
    k = np.maximum(alpha, 0.05)[..., None]
    rgb = np.clip((a - (1 - alpha[..., None]) * np.array([4, 248, 2])) / k, 0, 255)
    rgb[..., 1] = np.where(alpha < 1, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def cat(im, box, tron=False):
    """Lấy món nằm trong ô box, cắt sát mép. tron: chỉ giữ phần trong hình tròn."""
    o = im.crop(box)
    o = o.crop(o.getchannel('A').point(lambda v: 255 if v > 150 else 0).getbbox())
    if tron:
        m = Image.new('L', (o.width * 4, o.height * 4))
        ImageDraw.Draw(m).ellipse((0, 0, m.width - 1, m.height - 1), fill=255)
        m = m.resize(o.size, Image.LANCZOS)
        o.putalpha(Image.fromarray(np.minimum(np.array(o.getchannel('A')), np.array(m))))
    return o


def luu(o, ten, co=None, vuong=False):
    if vuong:
        s = max(o.size)
        v = Image.new('RGBA', (s, s))
        v.paste(o, ((s - o.width) // 2, (s - o.height) // 2))
        o = v
    if co:
        o.thumbnail((co, co), Image.LANCZOS)
    o.save(f'{OUT}{ten}.webp', quality=88, alpha_quality=95, method=6)
    print(ten, o.size)


def khoet(o, x):
    """Lòng thanh máu màu đen thành trong suốt để phần máu nằm dưới khung. x: một điểm giữa lòng thanh."""
    p = np.array(o)
    toi = Image.fromarray(np.where((p[..., :3].max(axis=2) < 45) & (p[..., 3] > 250), 128, 0).astype(np.uint8)).copy()
    ImageDraw.floodfill(toi, (x, o.height // 2), 255)
    trong = np.array(toi) == 255
    ys, xs = np.where(trong)
    print('  long thanh: x', xs.min(), xs.max(), 'y', ys.min(), ys.max())
    al = np.array(o.getchannel('A'))
    al[trong] = 0
    o.putalpha(Image.fromarray(al))
    return o


luu(khoet(cat(tach_nen('1_thanh_mau.webp'), (0, 200, 1112, 420)), 500), 'thanh_mau')

vong = tach_nen('2b_vong.webp')
luu(cat(vong, (0, 0, 530, 560), True), 'vong_ban_do')
luu(cat(vong, (560, 0, 1112, 560), True), 'can_vong')
dk = tach_nen('2_dieu_khien.webp')
luu(cat(dk, (0, 417, 417, 834), True), 'can_num', 240)
luu(cat(dk, (417, 417, 834, 834), True), 'nut_danh')

# Khung bảng: lấy góc trên trái rồi lật cho 3 góc kia để 4 góc đều nhau. Lòng khung trong suốt, màu nền để CSS tô
k = cat(tach_nen('3_khung_bang.webp'), (0, 0, 834, 834))
g = k.crop((0, 0, k.width // 2, k.height // 2))
kh = Image.new('RGBA', (g.width * 2, g.height * 2))
kh.paste(g, (0, 0))
kh.paste(ImageOps.mirror(g), (g.width, 0))
kh.paste(ImageOps.flip(kh.crop((0, 0, kh.width, g.height))), (0, g.height))
luu(khoet(kh, kh.width // 2), 'khung')

tn = tach_nen('4_thanh_nut.webp')
luu(khoet(cat(tn, (0, 40, 1112, 215)), 500), 'thanh_boss')
luu(cat(tn, (0, 225, 1112, 400)), 'nut_do')
luu(cat(tn, (0, 410, 1112, 575)), 'nut_den')

dm = tach_nen('5_do_mac.webp')
luu(cat(tach_nen('5b_mu.webp'), (0, 0, 556, 510)), 'mu', 200, True)
luu(cat(dm, (380, 0, 740, 380)), 'ao', 200, True)
luu(cat(dm, (741, 0, 1112, 380)), 'quan', 200, True)
luu(cat(dm, (0, 380, 370, 741)), 'giap_tay', 200, True)
luu(cat(dm, (380, 380, 745, 741)), 'giap_chan', 200, True)
dm.paste((0, 0, 0, 0), (1040, 660, 1112, 741))
luu(cat(dm, (746, 380, 1112, 741)), 'vu_khi_chinh', 200, True)

bt = tach_nen('6_bieu_tuong.webp')
luu(cat(bt, (0, 0, 370, 370), True), 'tui', 200)
luu(cat(bt, (371, 0, 740, 370), True), 'tam_dung', 200)
luu(cat(bt, (741, 0, 1112, 370), True), 'la_ban', 200)
luu(cat(bt, (0, 371, 370, 741), True), 'tien', 96)
luu(cat(bt, (371, 371, 740, 741)), 'an_trien', 96)
luu(cat(bt, (741, 371, 1112, 670)), 'dong_vun', 96, True)
