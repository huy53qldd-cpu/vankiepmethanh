# Lấy ảnh da của model Meshy, thu nhỏ cho điện thoại, tô đỏ mảnh vải sau lưng như bản vẽ.
# Cách chạy: python tools/anh_nhan_vat.py <file gốc.glb> <thư mục ra>
import io, json, struct, sys

import numpy as np
from PIL import Image, ImageDraw

b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
bin_ = b[28 + n:]
mat = g['materials'][0]


def image(tex):
    v = g['bufferViews'][g['images'][g['textures'][tex['index']]['source']]['bufferView']]
    at = v.get('byteOffset', 0)
    return Image.open(io.BytesIO(bin_[at:at + v['byteLength']])).convert('RGB')


def array(i, n):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    kind = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
    return np.frombuffer(bin_, kind, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)


def red_cloth(im):
    prim = g['meshes'][0]['primitives'][0]
    pos, uv = array(prim['attributes']['POSITION'], 3), array(prim['attributes']['TEXCOORD_0'], 2)
    faces = array(prim['indices'], 1).reshape(-1, 3)
    p = pos[faces]
    c = p.mean(1)
    nz = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    nz = nz[:, 2] / (np.linalg.norm(nz, axis=1) + 1e-12)
    x, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]
    # Dưới đường chữ V của giáp lưng, giữa hai vạt giáp
    pick = (nz < -0.3) & (z < -0.1) & (y > 0.69) & (y < 0.86 + 0.95 * x) & (x < 0.083 + (0.94 - y) * 0.08)
    mask = Image.new('L', im.size)
    draw = ImageDraw.Draw(mask)
    for f in faces[pick]:
        draw.polygon([tuple(q) for q in uv[f] * im.size[0]], fill=255)
    a = np.asarray(im).astype(float)
    cloth = (np.asarray(mask) > 0) & (a[..., 0] - a[..., 2] < 30)  # chừa viền vàng
    light = a.mean(-1, keepdims=True) / a[cloth].mean()
    out = np.where(cloth[..., None], np.clip(np.array([158, 30, 26]) * (0.6 + 0.4 * light), 0, 255), a)
    print('vai lung:', pick.sum(), 'mat', cloth.sum(), 'diem anh')
    return Image.fromarray(out.astype('uint8'))


for name, tex, size in [('da', mat['pbrMetallicRoughness']['baseColorTexture'], 1024), ('noi', mat['normalTexture'], 1024)]:
    im = image(tex)
    print(name, im.size)
    if name == 'da':
        im = red_cloth(im)
    im.resize((size, size), Image.LANCZOS).save(f'{sys.argv[2]}/{name}.jpg', quality=88)
