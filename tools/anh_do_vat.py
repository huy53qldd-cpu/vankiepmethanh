# Lấy ảnh màu và ảnh nổi trong GLB của Tencent HY 3D, thu nhỏ cho điện thoại. tools/nen_do_vat.mjs tự gọi file này.
# Cách chạy riêng: python -I -X utf8 tools/anh_do_vat.py <file gốc.glb> <thư mục ra> <cỡ ảnh>
# Tách nền hồng hình rễ đa của Gemini: python -I -X utf8 tools/anh_do_vat.py re_da docs/anh-chup/2.5e_do_vat_re_da_goc.jpg
import io, json, struct, sys

from PIL import Image, ImageFilter


def tach_re_da(src):
    import numpy as np
    im = Image.open(src, formats=['PNG', 'JPEG']).convert('RGB').resize((2048, 2048), Image.LANCZOS)
    c = np.asarray(im.crop((40, 0, 2008, 1960))).astype(float)
    nen = np.clip((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 12) / 150, 0, 1)  # 1 là nền hồng
    nen[1800:, 1780:] = 1  # góc nền, không có rễ
    a = 1 - nen
    mau = (c - nen[..., None] * np.array([255, 0, 255])) / np.maximum(a, 0.15)[..., None]
    mau[..., 0] = np.minimum(mau[..., 0], mau[..., 1] * 1.5 + 8)  # bỏ viền hồng
    mau[..., 2] = np.minimum(mau[..., 2], mau[..., 1] + 4)
    mau = mau.clip(0, 255)
    # Trải màu vỏ cây ra ngoài viền để thu nhỏ không bị viền đen
    q = np.asarray(Image.fromarray(np.dstack([mau * a[..., None], a * 255]).astype('uint8'), 'RGBA').filter(ImageFilter.GaussianBlur(16))).astype(float)
    lan = (q[..., :3] * 255 / np.maximum(q[..., 3:], 1)).clip(0, 255)
    n = np.dstack([mau * a[..., None] + lan * nen[..., None], a * 255]).astype('uint8')
    # Thu nhỏ màu và độ trong riêng, để màu ngoài viền không bị mất
    out = Image.merge('RGBA', [k.resize((1024, 1024), Image.LANCZOS) for k in Image.fromarray(n, 'RGBA').split()])
    out.save('src/assets/do-vat/re_da.webp', quality=86, exact=True)


if sys.argv[1] == 're_da':
    sys.exit(tach_re_da(sys.argv[2]))

src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
bin_ = b[28 + n:]
mat = g['materials'][0]
color = mat.get('pbrMetallicRoughness', {}).get('baseColorTexture')
if not color:
    sys.exit('Model chưa có màu: trên trang Tencent phải đợi tạo xong phần màu rồi mới tải.')

for name, tex in [('mau', color), ('noi', mat.get('normalTexture')), ('bong', mat['pbrMetallicRoughness'].get('metallicRoughnessTexture'))]:
    if not tex:
        continue
    v = g['bufferViews'][g['images'][g['textures'][tex['index']]['source']]['bufferView']]
    at = v.get('byteOffset', 0)
    im = Image.open(io.BytesIO(bin_[at:at + v['byteLength']]), formats=['PNG', 'JPEG', 'WEBP']).convert('RGB')
    print(f'ảnh {name}: {im.size[0]} -> {size}')
    im.resize((size, size), Image.LANCZOS).save(f'{out}/{name}.jpg', quality=86, subsampling=2 if name == 'mau' else 0)
