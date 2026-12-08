# Ghép vân sàn, tường, bụi rậm và tách nền lá cây cho map phế tích (việc 2.5e) từ hình Gemini ở docs/hinh-dich/phe-tich/.
# Chạy: python tools/van_phe_tich.py (cần PIL và numpy)
import random
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

SRC = 'docs/hinh-dich/phe-tich/'
OUT = 'src/assets/phe-tich/'
rnd = random.Random(8)

# Sàn 8 x 8 viên: 4 khối 4 x 4 viên, mỗi khối xoay một hướng cho đỡ lặp (khe gạch nằm đúng mép khối)
san = Image.open(SRC + '1_san_vo.jpg').convert('RGB')
khoi = san.crop((0, 0, 819, 819)).resize((512, 512), Image.LANCZOS)
out = Image.new('RGB', (1024, 1024))
for i, goc in enumerate([0, 90, 180, 270]):
    out.paste(khoi.rotate(goc), (i % 2 * 512, i // 2 * 512))
ImageEnhance.Color(out).enhance(0.72).save(OUT + 'san.jpg', quality=86)


# Nối mép phải với mép trái: tìm bề rộng khớp nhất rồi trộn dần o điểm ảnh
def noi_ngang(a, lo, hi, o):
    w = min(range(lo, hi), key=lambda n: np.abs(a[:, :o] - a[:, n:n + o]).mean())
    b = a[:, :w].copy()
    k = np.linspace(0, 1, o)[None, :, None]
    b[:, :o] = a[:, w:w + o] * (1 - k) + a[:, :o] * k
    print('rong', w)
    return b


anh = lambda b: Image.fromarray(b.clip(0, 255).astype('uint8'))
mang = lambda f: np.asarray(Image.open(SRC + f).convert('RGB')).astype(float)

# Tường: một tấm cao đúng bằng bức tường
t = anh(noi_ngang(mang('2_tuong_reu.jpg')[4:566], 760, 900, 40)).resize((1024, 512), Image.LANCZOS)
ImageEnhance.Color(t).enhance(0.72).save(OUT + 'tuong.jpg', quality=86)

# Bụi rậm trên đầu tường: hình tự lặp mỗi nửa tấm
b = noi_ngang(mang('3_bui_ram.jpg'), 440, 490, 40)
b = noi_ngang(b.transpose(1, 0, 2), 480, 540, 40).transpose(1, 0, 2)
anh(b).resize((512, 512), Image.LANCZOS).save(OUT + 'bui_ram.jpg', quality=86)

# Lá: bỏ nền hồng, mỗi cây một ô 256: dương xỉ, chuối rừng, ráy, dây leo
la = mang('4_la_cay.png')
o4 = np.zeros((256, 1024, 4))
for i, (x0, y0, x1, y1) in enumerate([(30, 90, 486, 470), (542, 60, 994, 466), (40, 580, 476, 952), (560, 558, 972, 946)]):
    c = la[y0:y1, x0:x1]
    nen = np.clip((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 12) / 150, 0, 1)  # 1 là nền hồng
    a = 1 - nen
    mau = (c - nen[..., None] * np.array([255, 0, 255])) / np.maximum(a, 0.15)[..., None]
    for k in (0, 2):
        mau[..., k] = np.minimum(mau[..., k], mau[..., 1] * (1.5 if k == 0 else 1) + 8)  # bỏ viền hồng
    p = Image.fromarray(np.dstack([mau.clip(0, 255), a * 255]).astype('uint8'), 'RGBA')
    # Trải màu lá ra ngoài viền để thu nhỏ không bị viền đen
    pm = Image.fromarray(np.dstack([mau.clip(0, 255) * a[..., None], a * 255]).astype('uint8'), 'RGBA').filter(ImageFilter.GaussianBlur(14))
    q = np.asarray(pm).astype(float)
    lan = q[..., :3] * 255 / np.maximum(q[..., 3:], 1)
    n = np.asarray(p).astype(float)
    n[..., :3] = n[..., :3] * a[..., None] + lan.clip(0, 255) * (1 - a[..., None])
    m = np.asarray(Image.fromarray(n.astype('uint8'), 'RGBA').resize((248, 248), Image.LANCZOS))
    o4[4:252, i * 256 + 4:i * 256 + 252] = m
Image.fromarray(o4.astype('uint8'), 'RGBA').save(OUT + 'la.webp', quality=88, exact=True)

# Cây đa: hình mẫu nền xám, bỏ nền nối liền từ mép vào. Dùng làm tấm hình đứng ở bìa map
cay = Image.open(SRC + '5_cay_da.jpg').convert('RGB').crop((16, 112, 516, 604))
c = np.asarray(cay).astype(float)
nen = c[4, 4]
a = np.clip((np.abs(c - nen).max(axis=2) - 22) / 40, 0, 1)
bac = (c.max(axis=2) - c.min(axis=2) < 22) & (c.mean(axis=2) > 105)  # cành, rễ mờ phía sau
a[bac] = 0
rgb = Image.fromarray(np.dstack([c * a[..., None], a * 255]).astype('uint8'), 'RGBA')
q = np.asarray(rgb.filter(ImageFilter.GaussianBlur(10))).astype(float)
lan = (q[..., :3] * 255 / np.maximum(q[..., 3:], 1)).clip(0, 255)
n = np.dstack([c * a[..., None] + lan * (1 - a[..., None]), a * 255])
Image.fromarray(n.astype('uint8'), 'RGBA').resize((512, 512), Image.LANCZOS).save(OUT + 'cay_da.webp', quality=88, exact=True)
