# Gắn bộ xương chung của game + 9 động tác cho nhân vật mặc giáp Thiên Thần Binh (model Tencent đã nén, còn nguyên ảnh màu/bóng/nổi).
# Cách chạy: python -I -X utf8 tools/gan_xuong_ttb.py nam|nu   -> đọc ttb_nam.glb, ghi ttb_nam_xuong.glb
import json, struct, sys

import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import splu

AI = sys.argv[1]
THU_MUC = 'src/assets/thien-than-binh/'
GOC = 'src/assets/do-mac/nhan_vat_do_mac.glb'
TYPE = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
DIM = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

# Số đo khớp bên trái (m) trên từng model, nhìn từ ảnh lưới 5 cm; bên phải lấy đối xứng rồi tự dò lại tâm tay chân.
CAU_HINH = {
    'nam': {
        'z': 0.045,  # dịch model cho cổ chân trùng trục bộ xương
        'spine_z': 0.03,
        'cao': {'Neck': (1.545, 0.02), 'Bone_011': (1.590, 0.03), 'Head': (1.625, 0.045)},
        'L': {
            'LeftShoulder': (0.050, 1.460, 0.010), 'LeftArm': (0.180, 1.420, 0.010),
            'LeftForeArm': (0.345, 1.155, 0.020), 'LeftHand': (0.445, 0.965, 0.070),
            'LeftHandIndex1': (0.495, 0.885, 0.118), 'LeftHandIndex2': (0.502, 0.845, 0.118), 'LeftHandIndex3': (0.488, 0.812, 0.118),
            'LeftHandMiddle1': (0.495, 0.885, 0.058), 'LeftHandMiddle2': (0.502, 0.845, 0.060), 'LeftHandMiddle3': (0.488, 0.815, 0.061),
            'LeftHandThumb1': (0.437, 0.935, 0.115), 'LeftHandThumb2': (0.430, 0.905, 0.135), 'LeftHandThumb3': (0.427, 0.878, 0.143),
            'LeftUpLeg': (0.100, 0.940, 0.020), 'LeftLeg': (0.165, 0.490, 0.010),
            'LeftFoot': (0.185, 0.095, -0.005), 'LeftToeBase': (0.205, 0.030, 0.110),
        },
        'ngon': 0.015,
        'khe': None,
    },
    'nu': {
        'z': -0.08,
        'spine_z': 0.02,
        'cao': {'Neck': (1.470, 0.02), 'Bone_011': (1.510, 0.03), 'Head': (1.550, 0.045)},
        'L': {
            'LeftShoulder': (0.040, 1.410, 0.020), 'LeftArm': (0.160, 1.385, 0.020),
            'LeftForeArm': (0.320, 1.205, 0.040), 'LeftHand': (0.468, 1.025, 0.085),
            'LeftHandIndex1': (0.510, 0.975, 0.115), 'LeftHandIndex2': (0.530, 0.945, 0.125), 'LeftHandIndex3': (0.545, 0.920, 0.130),
            'LeftHandMiddle1': (0.505, 0.965, 0.085), 'LeftHandMiddle2': (0.520, 0.930, 0.092), 'LeftHandMiddle3': (0.525, 0.905, 0.095),
            'LeftHandThumb1': (0.468, 0.985, 0.125), 'LeftHandThumb2': (0.475, 0.955, 0.140), 'LeftHandThumb3': (0.480, 0.938, 0.148),
            'LeftUpLeg': (0.090, 0.920, 0.020), 'LeftLeg': (0.095, 0.500, 0.010),
            'LeftFoot': (0.100, 0.090, -0.040), 'LeftToeBase': (0.095, 0.030, 0.060),
        },
        'ngon': 0.012,
        # khe giữa thân (hoặc váy) và tay áo: (cao, cách giữa người)
        'khe': [(0.60, 0.300), (0.65, 0.285), (0.75, 0.255), (0.85, 0.235), (0.95, 0.220), (1.05, 0.190), (1.15, 0.165), (1.25, 0.155), (1.45, 0.130)],
        # Xương phụ cho vải và tóc: tên -> (xương mẹ, chỗ gốc). Trang phục đung đưa nhờ xoay các xương này
        'phu': {
            'TayAoTrai': ('LeftForeArm', (0.400, 1.090, 0.050)), 'TayAoPhai': ('RightForeArm', (-0.400, 1.090, 0.050)),
            'Toc': ('Spine2', (0, 1.450, -0.070)),
            'VayTruoc': ('Hips', (0, 1.000, 0.110)), 'VaySau': ('Hips', (0, 1.000, -0.060)),
            'VayTrai': ('Hips', (0.130, 1.000, 0.020)), 'VayPhai': ('Hips', (-0.130, 1.000, 0.020)),
        },
    },
}
C = CAU_HINH[AI]


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j, self.bin = json.loads(b[20:20 + n]), b[28 + n:]

    def arr(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        k = DIM[a['type']]
        r = np.frombuffer(self.bin, TYPE[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).copy()
        return r.reshape(-1, k) if k > 1 else r


def smooth01(x):
    t = np.clip(x, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


src = Glb(f'{THU_MUC}ttb_{AI}.glb')
p0 = src.j['meshes'][0]['primitives'][0]
at0 = p0['attributes']
P, N, UV = (src.arr(at0[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
F = src.arr(p0['indices']).reshape(-1, 3).astype(int)
P[:, 2] += C['z']

old = Glb(GOC)
nodes = old.j['nodes']
skin = old.j['skins'][0]
joints = skin['joints']
name = [n.get('name', '').replace('mixamorig:', '') for n in nodes]
parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
bind = np.linalg.inv(old.arr(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float))
pos0 = {name[j]: bind[k][:3, 3] for k, j in enumerate(joints)}


def ortho(m):
    u, _, v = np.linalg.svd(m)
    return u @ v


rot0 = {name[j]: ortho(bind[k][:3, :3]) for k, j in enumerate(joints)}
pos = {n: p.copy() for n, p in pos0.items()}
for n in ('Hips', 'Spine', 'Spine1', 'Spine2'):
    pos[n][2] = C['spine_z']
for n, (y, z) in C['cao'].items():
    pos[n] = np.array([0, y, z])
for n, p in C['L'].items():
    pos[n] = np.array(p, float)
    pos[n.replace('Left', 'Right')] = np.array(p) * [-1, 1, 1]


# Tay phải: dò lại theo đỉnh thật vì hai bên của model không đối xứng tuyệt đối
def doi_xung():
    for n in C['L']:
        if 'Hand' not in n:
            continue
        r = n.replace('Left', 'Right')
        L = P[(np.linalg.norm(P - pos[n], axis=1) < 0.05)]
        R = P[(np.linalg.norm(P - pos[r], axis=1) < 0.05)]
        if len(L) > 20 and len(R) > 20:
            d = (R.min(0) + R.max(0)) / 2 - (L.min(0) + L.max(0)) / 2 * [-1, 1, 1]
            pos[r] += np.clip(d, -0.012, 0.012)


doi_xung()
for h, a, b in [
    ('Bone_030', 'LeftForeArm', 'LeftHand'), ('Bone_028', 'RightForeArm', 'RightHand'),
    ('Bone_020', 'LeftArm', 'LeftForeArm'), ('Bone_018', 'RightArm', 'RightForeArm'),
    ('Bone_023', 'LeftLeg', 'LeftFoot'), ('Bone_026', 'RightLeg', 'RightFoot'),
    ('Bone_014', 'LeftUpLeg', 'LeftLeg'), ('Bone_016', 'RightUpLeg', 'RightLeg'),
]:
    pos[h] = (pos[a] + pos[b]) / 2


def unit(v):
    return v / np.linalg.norm(v)


def turn(a, b):
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def frame(p, s):
    h, i, m = p[s + 'Hand'], p[s + 'HandIndex1'], p[s + 'HandMiddle1']
    y = unit((i + m) / 2 - h)
    z = i - m
    z = unit(z - y * (z @ y))
    return np.c_[np.cross(y, z), y, z]


rot = dict(rot0)
for s in ('Left', 'Right'):
    for a, b in [('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]:
        rot[s + a] = turn(pos0[s + b] - pos0[s + a], pos[s + b] - pos[s + a]) @ rot0[s + a]
    rot[s + 'ToeBase'] = turn(pos0[s + 'ToeBase'] - pos0[s + 'Foot'], pos[s + 'ToeBase'] - pos[s + 'Foot']) @ rot0[s + 'ToeBase']
    H = frame(pos, s) @ frame(pos0, s).T
    rot[s + 'Hand'] = H @ rot0[s + 'Hand']
    for f in ('Index', 'Middle', 'Thumb'):
        for a, b in ((1, 2), (2, 3), (3, 3)):
            lo, hi = (a, b) if a < b else (2, 3)
            A, B = f'{s}Hand{f}{lo}', f'{s}Hand{f}{hi}'
            rot[f'{s}Hand{f}{a}'] = turn(H @ (pos0[B] - pos0[A]), pos[B] - pos[A]) @ H @ rot0[f'{s}Hand{f}{a}']
for h, a in [
    ('Bone_030', 'LeftForeArm'), ('Bone_028', 'RightForeArm'), ('Bone_020', 'LeftArm'), ('Bone_018', 'RightArm'),
    ('Bone_023', 'LeftLeg'), ('Bone_026', 'RightLeg'), ('Bone_014', 'LeftUpLeg'), ('Bone_016', 'RightUpLeg'),
]:
    rot[h] = rot[a] @ rot0[a].T @ rot0[h]

tip = lambda a, b, k: pos[b] + (pos[b] - pos[a]) * k
bones = [
    ('Hips', pos['Hips'] - [0, 0.06, 0], pos['Spine']),
    ('Spine', pos['Spine'], pos['Spine1']),
    ('Spine1', pos['Spine1'], pos['Spine2']),
    ('Spine2', pos['Spine2'], pos['Neck'] - [0, 0.04, 0]),
    ('Neck', pos['Neck'], pos['Head']),
    ('Head', pos['Head'] + [0, 0.02, 0], pos['Head'] + [0, 0.2, 0]),
]
for s in ('Left', 'Right'):
    bones += [(s + a, pos[s + a], pos[s + b]) for a, b in [('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]]
    bones += [(s + 'ToeBase', pos[s + 'ToeBase'], tip(s + 'Foot', s + 'ToeBase', 0.45))]
    bones += [(s + 'Hand', pos[s + 'Hand'], (pos[s + 'HandIndex1'] + pos[s + 'HandMiddle1']) / 2)]
    for f in ('Index', 'Middle'):
        for dz in (C['ngon'], -C['ngon']):
            a, b, c = (pos[f'{s}Hand{f}{i}'] + [0, 0, dz] for i in (1, 2, 3))
            bones += [(f'{s}Hand{f}1', a, b), (f'{s}Hand{f}2', b, c), (f'{s}Hand{f}3', c, c + (c - b) * 0.9)]
    a, b, c = (pos[f'{s}HandThumb{i}'] for i in (1, 2, 3))
    bones += [(f'{s}HandThumb1', a, b), (f'{s}HandThumb2', b, c), (f'{s}HandThumb3', c, c + (c - b) * 0.8)]

# ===== Da bám xương: lan nhiệt từ xương gần nhất, tay không ăn vào váy giáp và ngược lại =====
V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
nv = len(V)
ax, y = np.abs(V[:, 0]), V[:, 1]
if C['khe']:
    vach = np.interp(y, *np.array(C['khe']).T)
    la_tay = (ax > vach) & (y > 0.6)
    # Vải tay áo và váy dính nhau ở khe thì cắt rời, kẻo giơ tay là kéo váy theo
    dinh = la_tay[FW].any(1) & ~la_tay[FW].all(1) & (V[FW][:, :, 1].max(1) < 1.12)
    print('cắt', dinh.sum(), 'mặt dính ở khe tay áo')
    F, FW = F[~dinh], FW[~dinh]
else:
    vach = np.where(y > 1.28, 0.19, 0.19 + (1.28 - y) * 0.5)  # đường giữa thân và tay
    la_tay = (ax > vach) & (y > 0.74)
dist = np.empty((nv, len(bones)))
for j, (n, a, b) in enumerate(bones):
    t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    d = np.linalg.norm(V - a - t[:, None] * (b - a), axis=1)
    if n.startswith('Left'):
        d[V[:, 0] < -0.005] += 1
    if n.startswith('Right'):
        d[V[:, 0] > 0.005] += 1
    d[(~la_tay if 'Arm' in n or 'Hand' in n else la_tay & (y < (1.2 if AI == 'nu' else 1.3)))] += 1
    dist[:, j] = d
best = dist.argmin(1)
rows, cols, vals = [], [], []
area = np.zeros(nv)
for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
    i, j, o = FW[:, a], FW[:, b], FW[:, c]
    u, v = V[i] - V[o], V[j] - V[o]
    cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
    w = np.clip((u * v).sum(1) / cr / 2, 1e-3, 50)
    rows += [i, j]
    cols += [j, i]
    vals += [w, w]
    np.add.at(area, o, cr / 6)
A = sp.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (nv, nv)).tocsr()
heat = np.maximum(area, 1e-9) / np.maximum(dist[np.arange(nv), best], 0.008) ** 2
solve = splu((sp.diags(np.asarray(A.sum(1)).ravel()) - A + sp.diags(heat)).tocsc())
phu = C.get('phu', {})
for n, (me, p) in phu.items():
    pos[n], rot[n] = np.array(p, float), np.eye(3)
ten_xuong = [name[j] for j in joints] + list(phu)
jid = {n: i for i, n in enumerate(ten_xuong)}
W = np.zeros((nv, len(ten_xuong)))
for j in np.unique(best):
    W[:, jid[bones[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)
if AI == 'nam':
    exec(open('tools/nach_ao.py', encoding='utf-8').read())
    W = sleeve(V, W, ten_xuong)


def ep(k, them):
    """Trộn k (0..1 từng đỉnh) sang bộ trọng số cứng `them` = {xương: trọng số}."""
    global W
    W = W / W.sum(1, keepdims=True) * (1 - k)[:, None]
    for n, w in them.items():
        W[:, jid[n]] += k * w


if AI == 'nam':
    # Vai rồng và tấm giáp vai: kim loại, đi theo nửa xương vai nửa bắp tay cho khỏi bẻ cong
    for s, dau in (('Left', 1), ('Right', -1)):
        x = V[:, 0] * dau
        nua = 0.45 * smooth01((y - 1.33) / 0.10)
        ep(smooth01((x - 0.135) / 0.07) * smooth01((y - 1.27) / 0.05), {s + 'Shoulder': nua, s + 'Arm': 1 - nua})
        # Giáp cẳng tay và giáp mu bàn tay cứng theo cẳng tay / bàn tay
    # Váy giáp (ngoài bắp đùi): lưng váy theo hông, càng xuống càng theo đùi, giữa hai chân trộn êm
    xa = np.full(nv, 9.0)
    for s in ('Left', 'Right'):
        a, b = pos[s + 'UpLeg'], pos[s + 'Leg']
        t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
        xa = np.minimum(xa, np.linalg.norm(V - a - t[:, None] * (b - a), axis=1))
    vay = smooth01((xa - 0.085) / 0.035) * smooth01((y - 0.515) / 0.02) * smooth01((1.0 - y) / 0.04) * ~la_tay
    dui = 0.8 * smooth01((0.99 - y) / 0.36)
    trai = smooth01(V[:, 0] / 0.26 + 0.5)
    ep(vay, {'Hips': 1 - dui, 'LeftUpLeg': dui * trai, 'RightUpLeg': dui * (1 - trai)})
    # Mũ trụ, ngù lông, má mũ và mặt: cứng theo đầu
    ep(smooth01((y - 1.525) / 0.02) * (ax < 0.152), {'Head': 1.0})

if AI == 'nu':
    from io import BytesIO
    from PIL import Image
    mat = src.j['materials'][p0['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
    bv = src.j['bufferViews'][src.j['images'][src.j['textures'][mat].get('source', 0)]['bufferView']]
    anh = np.asarray(Image.open(BytesIO(src.bin[bv['byteOffset']:bv['byteOffset'] + bv['byteLength']])).convert('L'))
    toi = np.zeros(nv)
    toi[weld] = anh[(UV[:, 1] % 1 * (anh.shape[0] - 1)).astype(int), (UV[:, 0] % 1 * (anh.shape[1] - 1)).astype(int)]
    # Thân: từ vai xuống eo theo lưng, dưới eo là váy (hông + 4 xương váy theo hướng)
    than = ~la_tay
    ep(than * smooth01((1.06 - y) / 0.08) * (y > 0.13), {'Hips': 1.0})
    xuong = than * smooth01((1.0 - y) / 0.75) * (y > 0.075)
    chan_giay = (y < 0.15) & (ax < 0.15) & (V[:, 2] < 0.15) & (V[:, 2] > -0.075) & (y < 0.095 + 0.04 * (V[:, 2] < 0.05))
    xuong[chan_giay] = 0
    goc = np.stack([np.clip(V[:, 2] - 0.0, 0, None) ** 2, np.clip(0.0 - V[:, 2], 0, None) ** 2, np.clip(V[:, 0], 0, None) ** 2, np.clip(-V[:, 0], 0, None) ** 2], 1) + 1e-6
    goc /= goc.sum(1, keepdims=True)
    W = W / W.sum(1, keepdims=True) * (1 - xuong)[:, None]
    for i, n in enumerate(('VayTruoc', 'VaySau', 'VayTrai', 'VayPhai')):
        W[:, jid[n]] += xuong * goc[:, i]
    for s, dau in (('Left', 1), ('Right', -1)):
        ep(chan_giay * (V[:, 0] * dau > 0) * smooth01((0.06 - V[:, 2]) / 0.05 + 0.5), {s + 'Foot': 1.0})
        # Tay áo rộng: phần rủ dưới cánh tay theo xương tay áo để luôn buông xuống
        ru = (1.385 - 1.16 * (V[:, 0] * dau - 0.16)) - y
        ban_tay = smooth01((V[:, 0] * dau - 0.462) / 0.015) * (y > 0.86) 
        ep(la_tay * (V[:, 0] * dau > 0) * smooth01((ru - 0.07) / 0.22) * (1 - ban_tay), {'TayAo' + ('Trai' if dau > 0 else 'Phai'): 1.0})
    # Tóc dài sau lưng (vùng ảnh màu tối), mũ, trâm và mặt cứng theo đầu
    toc = (toi < 75) & (y < 1.5) & (y > 0.95) & (V[:, 2] < 0.0)  # gấu váy sau cũng tối màu, không phải tóc
    ep(toc * 1.0, {'Spine2': 1.0})
    ep(toc * smooth01((1.45 - y) / 0.3), {'Toc': 1.0})
    ep(smooth01((y - 1.475) / 0.03) * ~toc, {'Head': 1.0})
    ep(smooth01((y - 1.45) / 0.06) * toc, {'Head': 1.0})
    print('đỉnh tóc', toc.sum(), 'giày', chan_giay.sum(), 'tay', la_tay.sum())

top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)
J4, W4 = top[weld].astype(np.uint8), w4[weld].astype(np.float32)


# ===== Ghi GLB: giữ nguyên ảnh của model, thêm xương và động tác =====
def quat(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 0.1:
        return [(m[2, 1] - m[1, 2]) / 4 / w, (m[0, 2] - m[2, 0]) / 4 / w, (m[1, 0] - m[0, 1]) / 4 / w, w]
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(max(0, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
    q = [0, 0, 0, (m[k, j] - m[j, k]) / s]
    q[i], q[j], q[k] = s / 4, (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s
    return q


chunks, views, accs, size = [], [], [], 0


def view(data, target=None):
    global size
    views.append({'buffer': 0, 'byteOffset': size, 'byteLength': len(data), **({'target': target} if target else {})})
    data += b'\0' * (-len(data) % 4)
    chunks.append(data)
    size += len(data)
    return len(views) - 1


def acc(a, kind, ct, target=None, **extra):
    a = np.ascontiguousarray(a, TYPE[ct])
    accs.append({'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': a.size // DIM[kind], 'type': kind, **extra})
    return len(accs) - 1


bo = {i for i, n in enumerate(name) if n in ('mu', 'giap_tay_trai', 'giap_tay_phai')}  # đồ rời của nhân vật cũ
assert min(bo) == len(nodes) - len(bo)
new_nodes = []
for i, o in enumerate(nodes[:min(bo)]):
    o = dict(o)
    if 'children' in o:
        o['children'] = [c for c in o['children'] if c not in bo]
        if not o['children']:
            del o['children']
    if name[i] in pos:
        up = name[parent[i]]
        Rp, tp = (rot[up], pos[up]) if up in pos else (np.eye(3), np.zeros(3))
        o.pop('scale', None)
        o['rotation'] = [float(v) for v in quat(Rp.T @ rot[name[i]])]
        o['translation'] = [float(v) for v in Rp.T @ (pos[name[i]] - tp)]
    new_nodes.append(o)
khop = list(joints)
for n, (me, p) in phu.items():
    cha = new_nodes[next(i for i, x in enumerate(name) if x == me)]
    new_nodes.append({'name': n, 'rotation': [float(v) for v in quat(rot[me].T)], 'translation': [float(v) for v in rot[me].T @ (pos[n] - pos[me])]})
    cha['children'] = cha.get('children', []) + [len(new_nodes) - 1]
    khop.append(len(new_nodes) - 1)
inv = np.array([np.linalg.inv(np.r_[np.c_[rot[n], pos[n]], [[0, 0, 0, 1]]]).T for n in ten_xuong])
mesh = {'name': 'than', 'extras': {'khongBuiToc': int(F.size)}, 'primitives': [{
    'attributes': {
        'POSITION': acc(P, 'VEC3', 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()),
        'NORMAL': acc(N, 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(UV, 'VEC2', 5126, 34962),
        'JOINTS_0': acc(J4, 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(W4, 'VEC4', 5126, 34962),
    },
    'indices': acc(F, 'SCALAR', 5123, 34963), 'material': 0,
}]}
images = []
for im in src.j['images']:
    v = src.j['bufferViews'][im['bufferView']]
    images.append({'mimeType': im['mimeType'], 'bufferView': view(src.bin[v['byteOffset']:v['byteOffset'] + v['byteLength']])})
memo = {}


def keep(i):
    if i not in memo:
        a = old.j['accessors'][i]
        memo[i] = acc(old.arr(i), a['type'], a['componentType'], **{q: a[q] for q in ('min', 'max', 'normalized') if q in a})
    return memo[i]


anims = [{**a, 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for a in old.j['animations']]
out = {
    'asset': {'version': '2.0', 'generator': 'gan_xuong_ttb.py', 'copyright': 'Body generated with AI (Tencent HY 3D). Skeleton and animations made with Meshy (https://www.meshy.ai), CC BY 4.0'},
    'scene': 0, 'scenes': old.j['scenes'], 'nodes': new_nodes, 'meshes': [mesh],
    'skins': [{**skin, 'joints': khop, 'inverseBindMatrices': acc(inv, 'MAT4', 5126)}], 'animations': anims, 'materials': src.j['materials'],
    'textures': src.j['textures'], 'images': images, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': size}],
}
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
ra = f'{THU_MUC}ttb_{AI}_xuong.glb'
open(ra, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(ra, len(F), 'mặt,', (28 + len(js) + len(data)) // 1024, 'KB')
