# Ghép Nhật Di: thân đàn trơn + 16 con nhạn (cùng một model) + 16 dây sáng thiên thanh, ra một GLB ba khối (than, nhan, day).
# Nhạn chỉ một màu vàng nên bỏ ảnh, dùng màu trung bình của model gốc. Chạy sau tools/nen_do_vat.mjs.
# Cách chạy: python -I -X utf8 tools/ghep_dan_tranh.py <thân.glb> <nhạn.glb> <ra.glb> <z ngựa đầu> <z ngựa cuối>
# Thân nằm dọc trục z, mặt đàn quay lên y. z ngựa: chỗ dây tựa vào hai thanh ngang ở hai đầu mặt gỗ.
import io, json, struct, sys
import numpy as np
from PIL import Image

SO_DAY = 16
CAO_NHAN = 0.04  # mét
BAN_KINH_DAY = 0.0007
THIEN_THANH = [0.42, 0.78, 0.95]
than, nhan, ra = sys.argv[1:4]
Z0, Z1 = map(float, sys.argv[4:6])


def mo(p):
    b = open(p, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), bytearray(b[28 + n:])


def doc(g, B, i):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    d = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(bytes(B), d, a['count'] * k, o).reshape(-1, k)


def luoi(g, B):
    p = g['meshes'][0]['primitives'][0]
    return (doc(g, B, p['attributes']['POSITION']).astype(float), doc(g, B, p['attributes']['NORMAL']).astype(float),
            doc(g, B, p['indices']).reshape(-1, 3).astype(int), p)


g, B = mo(than)
P, N, F, _ = luoi(g, B)
T = P[F]


def cao(x, z):
    """Điểm cao nhất của thân đàn ngay dưới (x, z)."""
    a, b, c = T[:, 0], T[:, 1], T[:, 2]
    d = (b[:, 0] - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (b[:, 2] - a[:, 2])
    d = np.where(abs(d) < 1e-12, np.nan, d)
    v = ((x - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (z - a[:, 2])) / d
    w = ((b[:, 0] - a[:, 0]) * (z - a[:, 2]) - (x - a[:, 0]) * (b[:, 2] - a[:, 2])) / d
    k = (v >= -1e-6) & (w >= -1e-6) & (v + w <= 1 + 1e-6)
    return float(np.max((a[:, 1] + v * (b[:, 1] - a[:, 1]) + w * (c[:, 1] - a[:, 1]))[k]))


# Con nhạn: hai chân dang theo chiều ngang đàn (x), chân ở y = 0
gn, Bn = mo(nhan)
Pn, Nn, Fn, pn = luoi(gn, Bn)
if np.ptp(Pn[:, 2]) > np.ptp(Pn[:, 0]):
    Pn, Nn = Pn[:, [2, 1, 0]] * [1, 1, -1], Nn[:, [2, 1, 0]] * [1, 1, -1]
Pn = (Pn - [(Pn[:, 0].min() + Pn[:, 0].max()) / 2, Pn[:, 1].min(), (Pn[:, 2].min() + Pn[:, 2].max()) / 2]) * CAO_NHAN / np.ptp(Pn[:, 1])
t = gn['textures'][gn['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
v = gn['bufferViews'][gn['images'][t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))]['bufferView']]
im = np.asarray(Image.open(io.BytesIO(bytes(Bn[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]))).convert('RGB')).astype(float) / 255
uv = doc(gn, Bn, pn['attributes']['TEXCOORD_0'])
mau = im[np.clip((uv[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((uv[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]
mau = np.median(mau, 0) ** 2.2 * [.95, .56, .22]  # vàng đậm hơn mặt gỗ cho nhạn nổi lên, như tranh

rong = np.ptp(P[:, 0])
xs = np.linspace(-.34, .34, SO_DAY) * rong
xs += (P[:, 0].min() + P[:, 0].max()) / 2
zs = np.linspace(Z0 + (Z1 - Z0) * .16, Z0 + (Z1 - Z0) * .62, SO_DAY)  # hàng nhạn chéo

vP, vN, vF = [], [], []
dP, dN, dF = [], [], []
for i, (x, z) in enumerate(zip(xs, zs)):
    y = cao(x, z)
    vF.append(Fn + len(vP) * len(Pn))
    vP.append(Pn + [x, y - .0012, z])
    vN.append(Nn)
    # dây: ngựa đầu, đỉnh nhạn, ngựa cuối
    diem = np.array([[x, cao(x, Z0) + BAN_KINH_DAY, Z0], [x, y + CAO_NHAN * .965, z], [x, cao(x, Z1) + BAN_KINH_DAY, Z1]])
    for a, b in zip(diem[:-1], diem[1:]):
        u = (b - a) / np.linalg.norm(b - a)
        n1 = np.array([1., 0, 0])
        n2 = np.cross(u, n1)
        g0 = sum(map(len, dP))
        gq = np.arange(4) * np.pi / 2 + np.pi / 4
        vong = np.cos(gq)[:, None] * n1 + np.sin(gq)[:, None] * n2
        dP.append(np.vstack([a + vong * BAN_KINH_DAY, b + vong * BAN_KINH_DAY]))
        dN.append(np.vstack([vong, vong]))
        dF.append(np.array([[k, (k + 1) % 4, 4 + k] for k in range(4)] + [[(k + 1) % 4, 4 + (k + 1) % 4, 4 + k] for k in range(4)]) + g0)

if 'KHR_materials_emissive_strength' not in g.setdefault('extensionsUsed', []):
    g['extensionsUsed'].append('KHR_materials_emissive_strength')


def them(a, kieu, loai, muc):
    while len(B) % 4:
        B.append(0)
    a = np.ascontiguousarray(a.astype(kieu))
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes, 'target': muc})
    B.extend(a.tobytes())
    o = {'bufferView': len(g['bufferViews']) - 1, 'componentType': {np.float32: 5126, np.uint16: 5123}[kieu], 'count': a.size if loai == 'SCALAR' else len(a), 'type': loai}
    if loai == 'VEC3':
        o.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    g['accessors'].append(o)
    return len(g['accessors']) - 1


def khoi(ten, P, N, F, vat_lieu):
    g['materials'].append(vat_lieu)
    p = {'attributes': {'POSITION': them(P, np.float32, 'VEC3', 34962), 'NORMAL': them(N, np.float32, 'VEC3', 34962)},
         'indices': them(F.ravel(), np.uint16, 'SCALAR', 34963), 'material': len(g['materials']) - 1}
    g['meshes'].append({'name': ten, 'primitives': [p]})
    g['nodes'].append({'name': ten, 'mesh': len(g['meshes']) - 1})
    g['scenes'][g.get('scene', 0)]['nodes'].append(len(g['nodes']) - 1)
    print(ten, len(F), 'mặt')


khoi('nhan', np.vstack(vP), np.vstack(vN), np.vstack(vF), {'name': 'nhan', 'pbrMetallicRoughness': {'baseColorFactor': [*map(float, mau), 1], 'metallicFactor': .85, 'roughnessFactor': .35}})
khoi('day', np.vstack(dP), np.vstack(dN), np.vstack(dF), {'name': 'day', 'emissiveFactor': [c ** 2.2 for c in THIEN_THANH], 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 1.0}}, 'pbrMetallicRoughness': {'baseColorFactor': [.15, .3, .4, 1], 'metallicFactor': 0, 'roughnessFactor': .4}})
while len(B) % 4:
    B.append(0)
g['buffers'][0]['byteLength'] = len(B)
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
open(ra, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + bytes(B))
print('hở lớn nhất giữa dây và đỉnh nhạn (mm):', round(CAO_NHAN * .035 * 1000, 2), '| nặng', (28 + len(j) + len(B)) // 1024, 'KB')
