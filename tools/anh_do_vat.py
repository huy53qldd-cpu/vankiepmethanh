# Lấy ảnh màu và ảnh nổi trong GLB của Tencent HY 3D, thu nhỏ cho điện thoại. tools/nen_do_vat.mjs tự gọi file này.
# Cách chạy riêng: python -I -X utf8 tools/anh_do_vat.py <file gốc.glb> <thư mục ra> <cỡ ảnh>
import io, json, struct, sys

from PIL import Image

src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
bin_ = b[28 + n:]
mat = g['materials'][0]
color = mat.get('pbrMetallicRoughness', {}).get('baseColorTexture')
if not color:
    sys.exit('Model chưa có màu: trên trang Tencent phải đợi tạo xong phần màu rồi mới tải.')

for name, tex in [('mau', color), ('noi', mat.get('normalTexture'))]:
    if not tex:
        continue
    v = g['bufferViews'][g['images'][g['textures'][tex['index']]['source']]['bufferView']]
    at = v.get('byteOffset', 0)
    im = Image.open(io.BytesIO(bin_[at:at + v['byteLength']]), formats=['PNG', 'JPEG', 'WEBP']).convert('RGB')
    print(f'ảnh {name}: {im.size[0]} -> {size}')
    im.resize((size, size), Image.LANCZOS).save(f'{out}/{name}.jpg', quality=86, subsampling=0 if name == 'noi' else 2)
