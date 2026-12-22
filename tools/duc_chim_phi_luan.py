# Đục thật chín lỗ Chim Lạc xuyên vành vàng của phi luân Thái Sơ, có viền quanh lỗ. Chạy MỘT lần, sau tools/nen_do_vat.mjs.
# Nét chim lấy từ mặt trống đồng của Đài Thần Binh (mat_trong_sang.webp), uốn theo vành.
# Cách chạy: python -I -X utf8 tools/duc_chim_phi_luan.py <phi luân.glb> <mat_trong_sang.webp> <bán kính trong vành, m> <bán kính ngoài vành, m> [góc chim đầu, độ] [số chim]
import io, json, struct, sys
import cv2
import numpy as np
import shapely
from PIL import Image
from shapely.geometry import Polygon

path, hinh = sys.argv[1:3]
R0, R1 = map(float, sys.argv[3:5])
GOC = np.radians(float(sys.argv[5])) if len(sys.argv) > 5 else 0
SO = int(sys.argv[6]) if len(sys.argv) > 6 else 9
VIEN = .002
b = open(path, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g, B = json.loads(b[20:20 + n]), b[28 + n:]
pr = g['meshes'][0]['primitives'][0]
if 'da_duc' in g['asset'].get('extras', {}):
    sys.exit('File này đã đục rồi')


def doc(i):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(B, {5123: np.uint16, 5126: np.float32}[a['componentType']], a['count'] * k, v['byteOffset']).reshape(-1, k)


P, N, UV = [doc(pr['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]
F = doc(pr['indices']).reshape(-1, 3).astype(int)

# 1. Dựng mặt đĩa vuông góc trục z, tâm vành về giữa
for _ in range(6):
    r = np.hypot(P[:, 0], P[:, 1] - P[:, 1].mean())
    v = P[(r > R0) & (r < R1)]
    u = np.linalg.svd(v - v.mean(0), full_matrices=False)[2][2]
    u *= np.sign(u[2])
    x = np.cross([0, 1, 0], u)
    x /= np.linalg.norm(x)
    M = np.stack([x, np.cross(u, x), u])
    P, N = P @ M.T, N @ M.T
tam = np.array([(P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2])
print('nghiêng còn', np.degrees(np.arccos(min(1, u[2]))).round(2), 'độ')

# 2. Nét chim: chim dưới cùng trên mặt trống, đổi sang (góc, bán kính)
im = cv2.imread(hinh, 0) if hinh.isascii() else np.asarray(Image.open(hinh).convert('L'))
m = cv2.morphologyEx((im > 40).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
m[:780] = 0
m[:, :360] = m[:, 650:] = 0
m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3) > .42).astype(np.uint8)
c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
d = c - [506, 520]
rd, gd = np.hypot(*d.T), np.arctan2(-d[:, 1], d[:, 0])
gm, rm = (gd.min() + gd.max()) / 2, (rd.min() + rd.max()) / 2
Rm = (R0 + R1) / 2
s = (R1 - R0) * .8 / np.ptp(rd)
lo_chim = []
for i in range(SO):
    a = GOC + np.pi / 2 + i * 2 * np.pi / SO + (gd - gm) * s * rm / Rm
    q = Polygon(np.c_[np.cos(a), np.sin(a)] * (Rm + (rd - rm) * s)[:, None] + tam).buffer(.0004).simplify(.0008)
    lo_chim.append(shapely.get_parts(q)[np.argmax(shapely.area(shapely.get_parts(q)))])
print('chim dài', round(np.ptp(gd) * rm * s, 3), 'm, cao', round((R1 - R0) * .8, 3), 'm, viền', len(lo_chim[0].exterior.coords), 'điểm')

# 3. Độ sâu mặt trước, mặt sau của vành quanh từng lỗ
X = P[F][:, :, :2]
cay = shapely.STRtree(shapely.polygons(X))


def z_tai(q):
    ra = np.full((len(q), 2), np.nan)
    i, t = cay.query(shapely.points(q), predicate='intersects')
    A, D = X[t], P[F[t]][:, :, 2]
    e1, e2, w = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0], q[i] - A[:, 0]
    dt = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    ok = abs(dt) > 1e-10
    b1, b2 = (w[:, 0] * e2[:, 1] - w[:, 1] * e2[:, 0])[ok] / dt[ok], (e1[:, 0] * w[:, 1] - e1[:, 1] * w[:, 0])[ok] / dt[ok]
    z = D[ok, 0] + b1 * (D[ok, 1] - D[ok, 0]) + b2 * (D[ok, 2] - D[ok, 0])
    for k, zz in zip(i[ok], z):
        ra[k] = [np.fmin(ra[k, 0], zz), np.fmax(ra[k, 1], zz)]
    return ra


# 4. Cắt tam giác theo lỗ
V, C = [np.hstack([P, N, UV])], []
dem = len(P)
giu = np.ones(len(F), bool)
lo_to = shapely.union_all(lo_chim)
tg = shapely.polygons(X)
for i in np.where(shapely.intersects(tg, lo_to))[0]:
    if tg[i].area < 1e-10:
        giu[i] = not lo_to.contains(tg[i].centroid)
        continue
    giu[i] = False
    A = V[0][F[i]]
    nen = np.linalg.inv(np.c_[A[:, :2], np.ones(3)].T)
    nguoc = np.cross([*(A[1, :2] - A[0, :2]), 0], [*(A[2, :2] - A[0, :2]), 0])[2] < 0
    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(tg[i].difference(lo_to))):
        if t.area < 1e-9:
            continue
        q = shapely.get_coordinates(t)[:3]
        if (np.cross([*(q[1] - q[0]), 0], [*(q[2] - q[0]), 0])[2] < 0) != nguoc:
            q = q[::-1]
        V.append((nen @ np.c_[q, np.ones(3)].T).T @ A)
        C.append([dem, dem + 1, dem + 2])
        dem += 3

# 5. Viền và thành lỗ, màu vàng sáng lấy từ ảnh của model
v = g['bufferViews'][g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]
T = np.asarray(Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB'))
k = np.argmin(np.abs(cv2.blur(T.astype(np.float32), (5, 5)) - [235, 200, 120]).sum(2))
vuv = np.array([(k % T.shape[1] + .5) / T.shape[1], (k // T.shape[1] + .5) / len(T)])
print('màu viền', T[k // T.shape[1], k % T.shape[1]])
for p in lo_chim:
    t = np.array(p.exterior.coords)[:-1]
    if not p.exterior.is_ccw:
        t = t[::-1]
    e = np.roll(t, -1, 0) - t
    nn = np.c_[e[:, 1], -e[:, 0]] / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-9)
    ng = nn + np.roll(nn, 1, 0)
    ng /= np.linalg.norm(ng, axis=1, keepdims=True) + 1e-9
    ngoai = t + ng * VIEN
    z = z_tai(ngoai)
    z = np.where(np.isnan(z), np.nanmedian(z, 0), z)
    zs, zt = z[:, 0] - .0012, z[:, 1] + .0012
    m = len(t)
    for q1, z1, q2, z2, n1 in ((t, zt, ngoai, zt, (0, 0, 1)), (ngoai, zs, t, zs, (0, 0, -1)), (t, zs, t, zt, None)):
        nv = np.c_[-ng, np.zeros(m)] if n1 is None else np.tile(n1, (m, 1))
        V += [np.hstack([np.c_[q1, z1], nv, np.tile(vuv, (m, 1))]), np.hstack([np.c_[q2, z2], nv, np.tile(vuv, (m, 1))])]
        i = np.arange(m)
        j = (i + 1) % m
        C += [*np.c_[dem + i, dem + m + i, dem + m + j].tolist(), *np.c_[dem + i, dem + m + j, dem + j].tolist()]
        dem += 2 * m
print('dày vành', (np.median(zt - zs) * 1000).round(), 'mm')
V = np.vstack(V)
F2 = np.vstack([F[giu], np.array(C)])
dung, F2 = np.unique(F2, return_inverse=True)
V, F2 = V[dung].astype(np.float32), F2.reshape(-1, 3)
if len(V) > 65535:
    sys.exit('Quá nhiều đỉnh')
print(f'{len(F)} -> {len(F2)} mặt, {len(V)} đỉnh')

# 6. Ghi lại file, ảnh giữ nguyên
moi = {pr['attributes']['POSITION']: V[:, :3], pr['attributes']['NORMAL']: V[:, 3:6], pr['attributes']['TEXCOORD_0']: V[:, 6:], pr['indices']: F2.astype(np.uint16).reshape(-1, 1)}
theo_view = {g['accessors'][i]['bufferView']: np.ascontiguousarray(d).tobytes() for i, d in moi.items()}
for i, d in moi.items():
    g['accessors'][i]['count'] = len(d)
a = g['accessors'][pr['attributes']['POSITION']]
a['min'], a['max'] = V[:, :3].min(0).tolist(), V[:, :3].max(0).tolist()
ra = b''
for i, v in enumerate(g['bufferViews']):
    d = theo_view.get(i, B[v['byteOffset']:v['byteOffset'] + v['byteLength']])
    v['byteOffset'], v['byteLength'] = len(ra), len(d)
    ra += d + b'\0' * (-len(d) % 4)
g['buffers'] = [{'byteLength': len(ra)}]
g['asset']['extras'] = {'da_duc': 'tools/duc_chim_phi_luan.py'}
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
open(path, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(ra)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(ra), 0x004e4942) + ra)
