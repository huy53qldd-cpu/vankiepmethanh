# Đục thật 10 lỗ Chim Lạc xuyên mặt quạt Thiên Hà Phiến và viền vàng quanh lỗ. Chạy MỘT lần, sau tools/nen_do_vat.mjs.
# Đường nét chim lấy từ hình HUY duyệt (lỗ chim trong hình là nền xám), đặt khớp vào chim vẽ trên model.
# Cách chạy: python -I -X utf8 tools/duc_chim_quat.py <quat.glb> <hình sạch.webp>
import io, json, struct, sys
import cv2
import numpy as np
import shapely
from PIL import Image
from shapely.geometry import Polygon

path, hinh = sys.argv[1:3]
VIEN = .0045  # bề rộng viền vàng, mét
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
v = g['bufferViews'][g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]
T = np.asarray(Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB')).astype(int)

# 1. Nhìn thẳng từ trước và từ sau: màu và độ sâu từng điểm
W = 1600
x0, x1, y1 = P[:, 0].min(), P[:, 0].max(), P[:, 1].max()
s = (W - 1) / (x1 - x0)
H = int(y1 * s) + 2
X = np.c_[(P[:, 0] - x0) * s, (y1 - P[:, 1]) * s]
Zt, Zs, mau = np.full((H, W), -9.), np.full((H, W), 9.), np.zeros((H, W, 3), int)
for f in F:
    a, q, c = X[f]
    d = (q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])
    if abs(d) < 1e-9:
        continue
    lo, hi = X[f].min(0).astype(int), X[f].max(0).astype(int) + 1
    gx, gy = np.meshgrid(np.arange(lo[0], min(hi[0], W - 1) + 1), np.arange(lo[1], min(hi[1], H - 1) + 1))
    m1 = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / d
    m2 = ((q[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (q[1] - a[1])) / d
    m0 = 1 - m1 - m2
    trong = (m0 >= -1e-6) & (m1 >= -1e-6) & (m2 >= -1e-6)
    z = m0 * P[f[0], 2] + m1 * P[f[1], 2] + m2 * P[f[2], 2]
    uv = m0[..., None] * UV[f[0]] + m1[..., None] * UV[f[1]] + m2[..., None] * UV[f[2]]
    t = T[(uv[..., 1] * len(T)).astype(int).clip(0, len(T) - 1), (uv[..., 0] * T.shape[1]).astype(int).clip(0, T.shape[1] - 1)]
    o = np.s_[lo[1]:lo[1] + gx.shape[0], lo[0]:lo[0] + gx.shape[1]]
    k = trong & (z > Zt[o])
    Zt[o][k], mau[o][k] = z[k], t[k]
    k = trong & (z < Zs[o])
    Zs[o][k] = z[k]

# 2. Đường nét chim trong hình: vùng xám kín nằm trong mặt quạt
im = np.asarray(Image.open(hinh).convert('RGB')).astype(int)
xam = ((np.ptp(im, axis=2) < 22) & (abs(im.mean(2) - 128) < 24)).astype(np.uint8)
L, tt, tam_ = cv2.connectedComponentsWithStats(xam, connectivity=4)[1:]
mon = np.argwhere(L != L[2, 2])
(ty, tx), (by, bx) = mon.min(0), mon.max(0)
rong = bx - tx
# bỏ dấu sao Gemini và khe giữa các nan: chim nằm ở vành ngoài quanh tâm quạt
chim = [i for i in range(1, len(tt)) if i != L[2, 2] and rong ** 2 * 3e-4 < tt[i, 4] < rong ** 2 * 6e-3]
ung = []
for i in chim:
    # cánh kia là mảng xám riêng, ngăn bởi một đường vàng: gộp mảng ở gần
    gan = [k for k in range(1, len(tt)) if k != L[2, 2] and rong ** 2 * 2e-5 < tt[k, 4] <= tt[i, 4] and np.linalg.norm(tam_[k] - tam_[i]) < rong * .035]
    m = cv2.morphologyEx(np.isin(L, [i, *gan]).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2) > .5).astype(np.uint8)
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
    ung.append(c)
print('vùng xám ứng viên:', [(int(c[:, 0].mean()), int(c[:, 1].mean()), int(cv2.contourArea(c.astype(np.float32)))) for c in ung])
# đổi sang mét theo khung quạt, giữ chim ở xa tâm trục
doi = lambda c: np.c_[x0 + (c[:, 0] - tx) / rong * (x1 - x0), y1 - (c[:, 1] - ty) / rong * (x1 - x0)]
ung = [doi(c) for c in ung]
goc = np.array([0, y1 * .22])
ung = [c for c in ung if .3 < np.linalg.norm(c.mean(0) - goc) < .72]

# 3. Khớp từng chim với chim vàng vẽ trên model
r_, g_, b_ = mau[..., 0], mau[..., 1], mau[..., 2]
vang = ((r_ > b_ + 25) & (r_ > 70) & (g_ > b_)).astype(np.uint8)
lo_chim = []
for c in ung:
    m = c.mean(0)
    tot = (0, 0, 0)
    ve = lambda q: np.c_[(q[:, 0] - x0) * s, (y1 - q[:, 1]) * s].round().astype(np.int32)
    mat = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mat, [ve(c)], 1)
    x, y, w, h = cv2.boundingRect(ve(c))
    khuon = mat[y:y + h, x:x + w].astype(np.float32)
    d = 45
    vung = vang[max(0, y - d):y + h + d, max(0, x - d):x + w + d].astype(np.float32)
    kq = cv2.matchTemplate(vung, khuon - khuon.mean(), cv2.TM_CCORR)
    _, _, _, vt = cv2.minMaxLoc(kq)
    dx, dy = vt[0] + max(0, x - d) - x, vt[1] + max(0, y - d) - y
    trung = vang[y + dy:y + dy + h, x + dx:x + dx + w][khuon > 0].mean()
    print(f'chim ở ({m[0]:.2f}, {m[1]:.2f}) dời {dx / s * 1000:.0f}, {-dy / s * 1000:.0f} mm, trùng {trung:.0%}')
    lo_chim.append(Polygon(c + [dx / s, -dy / s]).buffer(.002).buffer(-.002).simplify(.001))
if len(lo_chim) != 10:
    sys.exit(f'Cần 10 chim, tìm được {len(lo_chim)}')

# 4. Cắt tam giác theo lỗ
V, C = [np.hstack([P, N, UV])], []
dem = len(P)
giu = np.ones(len(F), bool)
lo_to = shapely.union_all(lo_chim)
tam = shapely.polygons(P[F][:, :, :2])
for i in np.where(shapely.intersects(tam, lo_to))[0]:
    if tam[i].area < 1e-10:
        giu[i] = not lo_to.contains(tam[i].centroid)
        continue
    giu[i] = False
    con = tam[i].difference(lo_to)
    A = V[0][F[i]]
    nen = np.linalg.inv(np.c_[A[:, :2], np.ones(3)].T)
    nguoc = np.cross(A[1, :2] - A[0, :2], A[2, :2] - A[0, :2]) < 0
    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(con)):
        if t.area < 1e-9:
            continue
        q = shapely.get_coordinates(t)[:3]
        if (np.cross(q[1] - q[0], q[2] - q[0]) < 0) != nguoc:
            q = q[::-1]
        V.append((nen @ np.c_[q, np.ones(3)].T).T @ A)
        C.append([dem, dem + 1, dem + 2])
        dem += 3

# 5. Viền vàng: hai mặt và thành lỗ
sang = mau.sum(2) * (vang > 0) * (Zt > -5)
sang[:, :W // 2 - 90], sang[:, W // 2 + 90:] = 0, 0
vuv = None
diem = np.unravel_index(np.argsort(-sang.ravel())[200], sang.shape)
mt = T.reshape(-1, 3)
dich = np.array([225, 178, 88])
k = np.argmin(np.abs(cv2.blur(T.astype(np.float32), (5, 5)) - dich).sum(2))
vuv = np.array([(k % T.shape[1] + .5) / T.shape[1], (k // T.shape[1] + .5) / len(T)])
print('màu viền', T[k // T.shape[1], k % T.shape[1]])
for p in lo_chim:
    t = np.array(p.exterior.coords)[:-1]
    if Polygon(t).exterior.is_ccw is False:
        t = t[::-1]
    e = np.roll(t, -1, 0) - t
    nn = np.c_[e[:, 1], -e[:, 0]] / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-9)
    ng = nn + np.roll(nn, 1, 0)
    ng /= np.linalg.norm(ng, axis=1, keepdims=True) + 1e-9
    ngoai = t + ng * VIEN
    ix = lambda q: (((y1 - q[:, 1]) * s).round().astype(int).clip(0, H - 1), ((q[:, 0] - x0) * s).round().astype(int).clip(0, W - 1))
    zt, zs = Zt[ix(ngoai)], Zs[ix(ngoai)]
    dc = np.median(zt - zs)
    zs = np.where(abs(zt - zs - dc) < .008, zs, zt - dc) - .0015
    zt = zt + .0015
    m = len(t)
    for q1, z1, q2, z2, n1 in ((t, zt, ngoai, zt, (0, 0, 1)), (ngoai, zs, t, zs, (0, 0, -1)), (t, zt - .005, t, zt, None), (t, zs, t, zs + .005, None)):
        nv = np.c_[-ng, np.zeros(m)] if n1 is None else np.tile(n1, (m, 1))
        V += [np.hstack([np.c_[q1, z1], nv, np.tile(vuv, (m, 1))]), np.hstack([np.c_[q2, z2], nv, np.tile(vuv, (m, 1))])]
        i = np.arange(m)
        j = (i + 1) % m
        C += [*np.c_[dem + i, dem + m + i, dem + m + j].tolist(), *np.c_[dem + i, dem + m + j, dem + j].tolist()]
        dem += 2 * m
V = np.vstack(V)
F2 = np.vstack([F[giu], np.array(C)])
dung, F2 = np.unique(F2, return_inverse=True)
V, F2 = V[dung].astype(np.float32), F2.reshape(-1, 3)
if len(V) > 65535:
    sys.exit('Quá nhiều đỉnh')
print(f'{len(F)} -> {len(F2)} mặt, {len(V)} đỉnh, dày mặt quạt {dc * 1000:.0f} mm')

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
g['asset']['extras'] = {'da_duc': 'tools/duc_chim_quat.py'}
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
open(path, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(ra)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(ra), 0x004e4942) + ra)
