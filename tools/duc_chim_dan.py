# Đục thật 16 lỗ Chim Lạc xuyên mỗi bên hông thân đàn Nhật Di, có viền vàng, trong lòng đàn có tấm sáng thiên thanh.
# Chim Tencent vẽ trên ảnh bị nhòe nên tô lại đen sơn mài; nét chim lấy từ mặt trống đồng của Đài (mat_trong_sang.webp).
# Chạy MỘT lần, sau tools/nen_do_vat.mjs và trước tools/ghep_dan_tranh.py.
# Cách chạy: python -I -X utf8 tools/duc_chim_dan.py <thân.glb> <mat_trong_sang.webp> <ra.glb>
import io, json, struct, sys
import cv2
import numpy as np
import shapely
from PIL import Image
from shapely.geometry import Polygon

vao, hinh, ra_file = sys.argv[1:4]
SO, DAI, Y_GIUA, BUOC = 16, .066, .0355, .0745
VIEN, SAU, SAU_SANG = .0011, .0015, .0016  # viền vàng, bề dày thành gỗ, độ sâu tấm sáng (mét)
THIEN_THANH = [0.42, 0.78, 0.95]
GO_AM = np.array([.97, .87, .68])
b = open(vao, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g, B = json.loads(b[20:20 + n]), b[28 + n:]
if 'da_duc' in g['asset'].get('extras', {}):
    sys.exit('File này đã đục rồi')
pr = g['meshes'][0]['primitives'][0]


def doc(i):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(B, {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)


P, N, UV = [doc(pr['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]
F = doc(pr['indices']).reshape(-1, 3).astype(int)

# 1. Xóa chim nhòe trên cả ba ảnh (màu, độ nổi, độ bóng), làm gỗ mặt đàn ấm lên cho giống tranh HUY chốt
def lay_anh(tt):
    tx = g['textures'][tt['index']]
    a = g['images'][tx.get('source', tx.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))]
    v = g['bufferViews'][a['bufferView']]
    return a, np.asarray(Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB')).astype(int)


def ghi_anh(a, T):
    o = io.BytesIO()
    kieu = {'image/webp': 'WEBP', 'image/jpeg': 'JPEG', 'image/png': 'PNG'}[a['mimeType']]
    Image.fromarray(T.clip(0, 255).astype(np.uint8)).save(o, kieu, quality=90)
    anh_moi[a['bufferView']] = o.getvalue()


anh_moi = {}
vl = g['materials'][0]
anh, T = lay_anh(vl['pbrMetallicRoughness']['baseColorTexture'])
xanh = ((T[..., 2] > T[..., 0] + 14) & (T[..., 2] > 34)).astype(np.uint8)
xanh = cv2.dilate(cv2.morphologyEx(xanh, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), np.ones((9, 9), np.uint8))
T2 = T.astype(float)
go = cv2.GaussianBlur(((T.min(2) > 95) & (T[..., 0] > T[..., 2] + 40) & (cv2.blur(T.astype(np.float32), (15, 15)).min(2) > 105)).astype(np.float32), (0, 0), 1.5)[..., None]
T2 *= 1 - go * (1 - GO_AM)
T2[xanh > 0] = [9, 9, 10]
ghi_anh(anh, T2)
print('tô lại', f'{xanh.mean():.1%}', 'ảnh, gỗ', f'{go.mean():.1%}')
for tt, mau_nen in ((vl['normalTexture'], [128, 128, 255]), (vl['pbrMetallicRoughness']['metallicRoughnessTexture'], [255, 90, 0])):
    a, A = lay_anh(tt)
    A = A.copy()
    A[cv2.resize(xanh, A.shape[1::-1], interpolation=cv2.INTER_NEAREST) > 0] = mau_nen
    ghi_anh(a, A)
k = np.argmin(np.abs(cv2.blur(T.astype(np.float32), (3, 3)) - [205, 170, 105]).sum(2))
vuv = np.array([(k % T.shape[1] + .5) / T.shape[1], (k // T.shape[1] + .5) / len(T)])
print('màu viền', T[k // T.shape[1], k % T.shape[1]])

# 2. Nét chim, mỏ hướng về đầu đàn có mặt trời (z âm)
im = np.asarray(Image.open(hinh).convert('L'))
m = cv2.morphologyEx((im > 40).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
m[:780] = 0
m[:, :360] = m[:, 650:] = 0
m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3) > .42).astype(np.uint8)
c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
d = c - [506, 520]
r, goc = np.hypot(*d.T), np.arctan2(-d[:, 1], d[:, 0])
u, w = -(goc - goc.mean()) * r.mean(), r - r.mean()
s = DAI / np.ptp(u)
u, w = (u - (u.min() + u.max()) / 2) * s, (w - (w.min() + w.max()) / 2) * s
goc_chim = Polygon(np.c_[u, w]).buffer(.0003).simplify(.0005)
goc_chim = max(shapely.get_parts(goc_chim), key=shapely.area)
goc_chim = Polygon(goc_chim.exterior)
print('chim dài', round(DAI * 1000), 'mm, cao', round(np.ptp(w) * 1000), 'mm,', len(goc_chim.exterior.coords), 'điểm')
chim = [shapely.transform(goc_chim, lambda q, i=i: q + [(i - (SO - 1) / 2) * BUOC, Y_GIUA]) for i in range(SO)]
lo_to = shapely.union_all(chim)

# 3. Cắt hai tường bên theo lỗ, tọa độ (z, y)
ph = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
ph /= np.linalg.norm(ph, axis=1, keepdims=True) + 1e-15
X = P[F][:, :, [2, 1]]
tg = shapely.polygons(X)
V, C = [np.hstack([P, N, UV])], []
dem = len(P)
giu = np.ones(len(F), bool)
sP, sN, sF, so_sang = [], [], [], 0
for ben in (1, -1):
    # mọi tam giác của tường bên này (cả lớp vỏ trong), trừ các mặt gần nằm ngang vì cắt theo (z, y) chúng thành đường
    tuong = np.abs(P[F][:, :, 0] - ben * .098).max(1) < .016
    cat = np.where(tuong & shapely.intersects(tg, lo_to))[0]
    cay = shapely.STRtree(tg[cat])
    for i in cat:
        if tg[i].area < 1e-10:
            giu[i] = not lo_to.contains(tg[i].centroid)
            continue
        giu[i] = False
        A = V[0][F[i]]
        nen = np.linalg.inv(np.c_[X[i], np.ones(3)].T)
        e1, e2 = X[i][1] - X[i][0], X[i][2] - X[i][0]
        nguoc = e1[0] * e2[1] - e1[1] * e2[0] < 0
        for t in shapely.get_parts(shapely.constrained_delaunay_triangles(tg[i].difference(lo_to))):
            if t.area < 1e-10:
                continue
            q = shapely.get_coordinates(t)[:3]
            e1, e2 = q[1] - q[0], q[2] - q[0]
            if (e1[0] * e2[1] - e1[1] * e2[0] < 0) != nguoc:
                q = q[::-1]
            V.append((nen @ np.c_[q, np.ones(3)].T).T @ A)
            C.append([dem, dem + 1, dem + 2])
            dem += 3

    def mat(q):
        """Bề mặt ngoài cùng của tường tại các điểm (z, y)."""
        kq = np.full(len(q), np.nan)
        i, t = cay.query(shapely.points(q), predicate='intersects')
        for a, f in zip(i, cat[t]):
            if tg[f].area < 1e-10:
                continue
            x = np.linalg.solve(np.c_[X[f], np.ones(3)].T, [*q[a], 1]) @ P[F[f], 0]
            if np.isnan(kq[a]) or x * ben > kq[a] * ben:
                kq[a] = x
        return np.where(np.isnan(kq), np.nanmedian(kq), kq)

    sau_nhat = ben * .2
    for p in chim:
        t = np.array(p.exterior.coords)[:-1]
        if not p.exterior.is_ccw:
            t = t[::-1]
        e = np.roll(t, -1, 0) - t
        nn = np.c_[e[:, 1], -e[:, 0]] / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-12)
        ng = nn + np.roll(nn, 1, 0)
        ng /= np.linalg.norm(ng, axis=1, keepdims=True) + 1e-12
        ngoai = t + ng * VIEN
        x = mat(ngoai)
        sau_nhat = min(sau_nhat * ben, x.min() if ben > 0 else (-x).min()) * ben
        m = len(t)
        xn = x + ben * .0005
        diem = lambda q, xx: np.c_[xx, q[:, 1], q[:, 0]]
        for q1, x1, q2, x2, nv in ((t, xn, ngoai, xn, np.tile([ben, 0, 0], (m, 1))), (t, x - ben * SAU, t, xn, np.c_[np.zeros(m), -ng[:, 1], -ng[:, 0]])):
            a, c2 = diem(q1, x1), diem(q2, x2)
            V += [np.hstack([a, nv, np.tile(vuv, (m, 1))]), np.hstack([c2, nv, np.tile(vuv, (m, 1))])]
            i = np.arange(m)
            j = (i + 1) % m
            for tam in (np.c_[i, m + i, m + j], np.c_[i, m + j, j]):
                Q = np.vstack([a, c2])[tam]
                sai = (np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]) * nv[tam[:, 0] % m]).sum(1) < 0
                tam[sai] = tam[sai][:, ::-1]
                C += (tam + dem).tolist()
            dem += 2 * m
    # tấm sáng trong lòng đàn, sau lưng các lỗ
    xs = sau_nhat - ben * SAU_SANG
    z = (SO * BUOC) / 2
    sP.append([[xs, .017, -z], [xs, .017, z], [xs, .055, z], [xs, .055, -z]])
    sN.append([[ben, 0, 0]] * 4)
    sF.append(np.array([[0, 2, 1], [0, 3, 2]] if ben > 0 else [[0, 1, 2], [0, 2, 3]]) + so_sang)
    so_sang += 4
    print('bên', ben, 'cắt', len(cat), 'tam giác, tấm sáng ở x =', round(xs, 4))

V = np.vstack(V)
F2 = np.vstack([F[giu], np.array(C)])
dung, F2 = np.unique(F2, return_inverse=True)
V, F2 = V[dung].astype(np.float32), F2.reshape(-1, 3)
if len(V) > 65535:
    sys.exit('Quá nhiều đỉnh')
print(f'{len(F)} -> {len(F2)} mặt, {len(V)} đỉnh')

# 4. Ghi file mới
moi = {pr['attributes']['POSITION']: V[:, :3], pr['attributes']['NORMAL']: V[:, 3:6], pr['attributes']['TEXCOORD_0']: V[:, 6:], pr['indices']: F2.astype(np.uint16).reshape(-1, 1)}
theo_view = {g['accessors'][i]['bufferView']: np.ascontiguousarray(d).tobytes() for i, d in moi.items()}
for i, d in moi.items():
    g['accessors'][i]['count'] = len(d)
g['accessors'][pr['indices']]['componentType'] = 5123
for i, d in moi.items():
    if 'min' in g['accessors'][i]:
        g['accessors'][i]['min'], g['accessors'][i]['max'] = d.min(0).tolist(), d.max(0).tolist()
theo_view.update(anh_moi)
ra = b''
for i, v in enumerate(g['bufferViews']):
    d = theo_view.get(i, B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
    v['byteOffset'], v['byteLength'] = len(ra), len(d)
    ra += d + b'\0' * (-len(d) % 4)


def them(a, kieu, loai):
    global ra
    a = np.ascontiguousarray(np.asarray(a, kieu))
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(ra), 'byteLength': a.nbytes})
    ra += a.tobytes() + b'\0' * (-a.nbytes % 4)
    q = {'bufferView': len(g['bufferViews']) - 1, 'componentType': 5126 if kieu == np.float32 else 5123, 'count': a.size if loai == 'SCALAR' else len(a), 'type': loai}
    if loai == 'VEC3':
        q.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    g['accessors'].append(q)
    return len(g['accessors']) - 1


g['materials'].append({'name': 'sang', 'doubleSided': True, 'emissiveFactor': [c ** 2.2 for c in THIEN_THANH], 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 1.0}},
                       'pbrMetallicRoughness': {'baseColorFactor': [0, 0, 0, 1], 'metallicFactor': 0, 'roughnessFactor': 1}})
g.setdefault('extensionsUsed', []).append('KHR_materials_emissive_strength')
g['meshes'].append({'name': 'sang', 'primitives': [{'attributes': {'POSITION': them(np.vstack(sP), np.float32, 'VEC3'), 'NORMAL': them(np.vstack(sN), np.float32, 'VEC3')},
                                                    'indices': them(np.vstack(sF).ravel(), np.uint16, 'SCALAR'), 'material': len(g['materials']) - 1}]})
g['nodes'].append({'name': 'sang', 'mesh': len(g['meshes']) - 1})
g['scenes'][g.get('scene', 0)]['nodes'].append(len(g['nodes']) - 1)
g['buffers'] = [{'byteLength': len(ra)}]
g['asset']['extras'] = {'da_duc': 'tools/duc_chim_dan.py'}
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
open(ra_file, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(ra)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(ra), 0x004e4942) + ra)
