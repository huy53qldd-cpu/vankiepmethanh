# Gắn xương cho tinh linh cây (Tencent HY 3D, một khối) và làm 3 động tác: dung (đứng), di (đi), goi_re (giơ tay rồi đập xuống đất).
# Mỗi khung hình đặt thân, bàn chân, cổ tay; gối và khuỷu tính ngược ra.
# Cách chạy (ở thư mục dự án): python -I -X utf8 tools/gan_xuong_cay.py <file gốc.glb> <thư mục tạm>
import io, json, struct, subprocess, sys

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation as R

SRC, TMP = sys.argv[1:3]
OUT = 'src/assets/do-vat/tinh_linh_cay.glb'
HEIGHT, FACES, TEX = 2.8, 6000, 1024  # cao tính cả sừng

# ---------- Model ----------
b = open(SRC, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g, bin_ = json.loads(b[20:20 + n]), b[28 + n:]


def raw(i, k, t):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    return np.frombuffer(bin_, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)


prim = g['meshes'][0]['primitives'][0]
up = lambda a: np.c_[a[:, 0], -a[:, 2], a[:, 1]].astype(np.float32)
P, N, UV = up(raw(prim['attributes']['POSITION'], 3, '<f4')), up(raw(prim['attributes']['NORMAL'], 3, '<f4')), raw(prim['attributes']['TEXCOORD_0'], 2, '<f4')
F = raw(prim['indices'], 1, {5123: '<u2', 5125: '<u4'}[g['accessors'][prim['indices']]['componentType']]).astype(np.uint32)
P *= HEIGHT / np.ptp(P[:, 1])
P[:, 1] -= P[:, 1].min()
open(f'{TMP}/vao.bin', 'wb').write(P.tobytes() + N.tobytes() + UV.tobytes() + F.tobytes())
subprocess.run(['node', 'tools/giam_mat.mjs', f'{TMP}/vao.bin', f'{TMP}/ra.bin', str(len(P)), str(FACES)], check=True)
F = F.reshape(-1, 3).astype(int)
Fs = np.fromfile(f'{TMP}/ra.bin', np.uint32).reshape(-1, 3).astype(int)

# ---------- Khớp đo trên model: tên -> (xương cha, vị trí) ----------
J = {'Hips': (None, (0, 1.22, -0.03)), 'Spine': ('Hips', (0, 1.40, -0.04)), 'Chest': ('Spine', (0, 1.60, -0.04)), 'Neck': ('Chest', (0, 1.92, 0.02)), 'Head': ('Neck', (0, 2.03, 0.12))}
for s, x in (('L', 1), ('R', -1)):
    J |= {'Arm' + s: ('Chest', (x * 0.37, 1.82, -0.06)), 'Fore' + s: ('Arm' + s, (x * 0.62, 1.53, -0.03)), 'Hand' + s: ('Fore' + s, (x * 0.78, 1.22, 0.14)),
          'Leg' + s: ('Hips', (x * 0.18, 1.14, -0.04)), 'Shin' + s: ('Leg' + s, (x * 0.31, 0.68, 0.13)), 'Foot' + s: ('Shin' + s, (x * 0.345, 0.14, 0.04))}
names = list(J)
jid = {k: i for i, k in enumerate(names)}
rest = {k: np.array(p, float) for k, (_, p) in J.items()}

# ---------- Vỏ cây bám xương: lan nhiệt trên mặt lưới ----------
pt = lambda *v: np.array(v, float)
seg = [('Hips', rest['Hips'], rest['Spine']), ('Hips', rest['Hips'], pt(0, 1.05, 0.02)), ('Spine', rest['Spine'], rest['Chest']), ('Chest', rest['Chest'], rest['Neck']),
       ('Chest', pt(-0.2, 1.7, 0), pt(0.2, 1.7, 0)), ('Neck', rest['Neck'], rest['Head']), ('Head', rest['Head'], pt(0, 2.2, 0.2))]
for s, x in (('L', 1), ('R', -1)):
    seg += [('Arm' + s, rest['Arm' + s], rest['Fore' + s]), ('Fore' + s, rest['Fore' + s], rest['Hand' + s]), ('Hand' + s, rest['Hand' + s], pt(x * 0.87, 0.95, 0.2)), ('Hand' + s, rest['Hand' + s], pt(x * 0.63, 1.05, 0.2)),
            ('Leg' + s, rest['Leg' + s], rest['Shin' + s]), ('Shin' + s, rest['Shin' + s], rest['Foot' + s]), ('Foot' + s, pt(x * 0.345, 0.06, -0.15), pt(x * 0.345, 0.05, 0.25)), ('Foot' + s, pt(x * 0.2, 0.05, 0.05), pt(x * 0.55, 0.05, 0.05))]
V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
n = len(V)
dist = []
for k, a, c in seg:
    t = np.clip((V - a) @ (c - a) / ((c - a) @ (c - a)), 0, 1)
    d = np.linalg.norm(V - a - t[:, None] * (c - a), axis=1)
    if k[-1] in 'LR':
        d[V[:, 0] * (1 if k[-1] == 'L' else -1) < 0.02] += 2
    dist.append(d)
dist = np.array(dist).T
best = dist.argmin(1)
near = dist[np.arange(n), best]
rows, cols, vals = [], [], []
area = np.zeros(n)
for a, c, d in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
    i, j, o = FW[:, a], FW[:, c], FW[:, d]
    u, v = V[i] - V[o], V[j] - V[o]
    cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
    w = np.clip((u * v).sum(1) / cr / 2, 1e-3, 50)
    rows += [i, j]
    cols += [j, i]
    vals += [w, w]
    np.add.at(area, o, cr / 6)
I, K = np.concatenate(rows), np.concatenate(cols)
# Sừng và cành: men theo mặt gỗ xem mọc ra từ đầu hay từ lưng, rồi gắn cứng vào chỗ đó
x, y, z = V.T
face = ((np.abs(x) < 0.2) & (y > 2.03) & (y < 2.35) & (z > 0.05)) | ((np.abs(x) < 0.2) & (y > 1.76) & (z > 0.27))
back = (y > 1.5) & (y < 1.8) & (np.abs(x) < 0.45)
edge = sp.coo_matrix((np.linalg.norm(V[I] - V[K], axis=1) + 1e-9, (I, K)), (n, n)).tocsr()
edge.data /= 2  # mỗi cạnh được cộng hai lần
far = [dijkstra(edge, indices=np.flatnonzero(m), min_only=True) for m in (face, back)]
to = [np.where(np.isfinite(f), f, 9 + np.linalg.norm(V - c, axis=1)) for f, c in zip(far, (pt(0, 2.3, 0), pt(0, 1.9, -0.3)))]
twig = (y > 1.97) & ~face
of_head = face | (twig & (to[0] < to[1]))
of_chest = twig & ~of_head
seg_of = {k: i for i, (k, _, _) in reversed(list(enumerate(seg)))}
for m, k in ((of_head, 'Head'), (of_chest, 'Chest')):
    best[m] = seg_of[k]
    near[m] = np.minimum(near[m], 0.06)
print('đầu và sừng', int(of_head.sum()), 'đỉnh, cành lưng', int(of_chest.sum()), 'đỉnh, rời khối', int((~np.isfinite(far[0]) & ~np.isfinite(far[1])).sum()))
A = sp.coo_matrix((np.concatenate(vals), (I, K)), (n, n)).tocsr()
heat = area / np.maximum(near, 0.015) ** 2
solve = splu((sp.diags(np.asarray(A.sum(1)).ravel()) - A + sp.diags(heat)).tocsc())
W = np.zeros((n, len(names)))
for j in np.unique(best):
    W[:, jid[seg[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)
top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)


# ---------- Động tác ----------
def aim(a, c):
    """Phép xoay ngắn nhất đưa hướng a về hướng c."""
    a, c = a / np.linalg.norm(a), c / np.linalg.norm(c)
    return R.from_quat([*np.cross(a, c), 1 + a @ c])


rot = lambda x=0, y=0, z=0: R.from_euler('YXZ', [y, x, z], degrees=True)
miss = {}


def pose(hips, hip_rot, spine, chest, head, feet, hands, foot_pitch=(0, 0), hand_pitch=(0, 0), elbow=(0.8, -0.2, -0.6)):
    """hips: hông dịch; hip_rot, spine, chest, head: góc (x ngả trước, y quay, z nghiêng); feet, hands: cổ chân, cổ tay [trái, phải], x tính từ giữa ra."""
    D = {'Hips': rot(*hip_rot), 'Spine': rot(*spine), 'Chest': rot(*chest), 'Head': rot(*head)}
    D['Neck'] = R.from_rotvec((D['Chest'].as_rotvec() + D['Head'].as_rotvec()) / 2)
    pos = {'Hips': rest['Hips'] + hips}
    for k in ('Spine', 'Chest'):
        pos[k] = pos[J[k][0]] + D[J[k][0]].apply(rest[k] - rest[J[k][0]])
    for i, (s, x) in enumerate((('L', 1), ('R', -1))):
        for a, b_, c, at, pole in (('Leg', 'Shin', 'Foot', feet[i], (0.3, 0, 1)), ('Arm', 'Fore', 'Hand', hands[i], elbow)):
            par = D[J[a + s][0]]
            p0 = pos[J[a + s][0]] + par.apply(rest[a + s] - rest[J[a + s][0]])
            va, vb = rest[b_ + s] - rest[a + s], rest[c + s] - rest[b_ + s]
            la, lb = np.linalg.norm(va), np.linalg.norm(vb)
            d = np.array(at) * [x, 1, 1] - p0
            L = np.linalg.norm(d)
            r = np.clip(L, abs(la - lb) + 0.02, (la + lb) * 0.995)
            miss[a] = max(miss.get(a, 0), abs(L - r))
            d /= L
            side = np.array(pole) * [x, 1, 1]
            side = side - d * (side @ d)
            side /= np.linalg.norm(side)
            cos = (la**2 + r**2 - lb**2) / 2 / la / r
            mid = la * (d * cos + side * np.sqrt(max(0, 1 - cos * cos)))
            D[a + s] = aim(par.apply(va), mid) * par
            D[b_ + s] = aim(D[a + s].apply(vb), d * r - mid) * D[a + s]
        D['Foot' + s] = rot(foot_pitch[i])
        D['Hand' + s] = D['Fore' + s] * rot(hand_pitch[i])
    local = [D[k] if J[k][0] is None else D[J[k][0]].inv() * D[k] for k in names]
    return np.array([q.as_quat() for q in local]), pos['Hips']


TAU = 2 * np.pi


def idle(u):
    # Lưng còng, thở nặng, vuốt co duỗi lệch nhịp
    a, c = np.sin(TAU * u), np.cos(TAU * u)
    e = np.sin(TAU * 2 * u)
    return pose((0.02 * a, -0.06 + 0.012 * e, -0.03), (4, 0, a), (10 + e, 2 * a, 0), (17 + 2 * e, 4 * a, a), (2 - e, 7 * c, 3 * a), [(0.345, 0.14, 0.04)] * 2,
                [(0.68, 1.20 + 0.02 * e, 0.42 + 0.04 * a), (0.68, 1.20 + 0.02 * e, 0.42 - 0.04 * a)], hand_pitch=(8 * c, -8 * c))


STRIDE, DUTY = 0.42, 0.62  # nửa bước chân (m), phần thời gian chân chạm đất
WALK = 1.15  # giây một vòng hai bước


def walk(u):
    feet, pitch = [], []
    for k in (0, 0.5):
        t = (u + k) % 1
        if t < DUTY:
            feet.append((0.30, 0.14, 0.04 + STRIDE * (1 - 2 * t / DUTY)))
            pitch.append(0)
        else:
            t = (t - DUTY) / (1 - DUTY)
            feet.append((0.32, 0.14 + 0.2 * np.sin(np.pi * t), 0.04 - STRIDE * np.cos(np.pi * t)))
            pitch.append(28 * np.sin(np.pi * t) * (1 - 1.6 * t))
    # Chân trái giữa lúc chạm đất ở u = DUTY / 2: người đổ sang trái
    s, c = np.sin(TAU * (u - DUTY / 2)), np.cos(TAU * (u - DUTY / 2))
    bob = np.cos(2 * TAU * (u - DUTY / 2))
    return pose((0.07 * c, -0.13 + 0.03 * bob, 0), (7, 7 * s, -3 * c), (14, 0, -2 * c), (20 - 2 * bob, -9 * s, -5 * c), (4, 3 * s, 2 * c), feet,
                [(0.66, 1.14, 0.40 + 0.2 * s), (0.66, 1.14, 0.40 - 0.2 * s)], foot_pitch=pitch, hand_pitch=(-12 * s, 12 * s))


# Gọi rễ. Mỗi mốc: phần động tác, hông y z, góc hông, lưng, ngực, đầu, cổ tay x y z, góc bàn tay. Nửa đầu là lúc vòng cảnh báo hiện.
RE = np.array([
    [0.00, -0.06, -0.03, 4, 10, 17, 2, 0.68, 1.20, 0.42, 0],
    [0.10, -0.14, -0.03, 8, 18, 28, 14, 0.64, 1.10, 0.46, 10],
    [0.30, 0.00, -0.02, -2, -7, -13, -20, 0.84, 2.16, 0.18, -30],
    [0.50, 0.00, -0.04, -3, -9, -17, -26, 0.82, 2.26, 0.08, -40],
    [0.58, -0.22, 0.00, 14, 28, 38, 12, 0.58, 1.24, 0.78, 0],
    [0.64, -0.48, -0.10, 28, 50, 66, 26, 0.46, 0.46, 0.80, 20],
    [0.80, -0.48, -0.10, 28, 50, 65, 22, 0.46, 0.46, 0.80, 20],
    [1.00, -0.06, -0.03, 4, 10, 17, 2, 0.68, 1.20, 0.42, 0],
])
RE = PchipInterpolator(RE[:, 0], RE[:, 1:])


def call_roots(u):
    hy, hz, a, s, c, h, x, y, z, hand = RE(u)
    shake = np.sin(u * 150) * np.clip(1 - abs(u - 0.4) / 0.12, 0, 1)  # run lên khi dồn sức
    return pose((0, hy, hz), (a, 0, 0), (s, 0, 0), (c + shake, 0, 0), (h, 2 * shake, 0), [(0.345, 0.14, 0.04)] * 2, [(x, y + 0.02 * shake, z)] * 2, hand_pitch=(hand, hand), elbow=(1, -0.2, -0.3))


# ---------- Ghi GLB ----------
TYPE = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5126: np.float32}
DIM = {'SCALAR': 1, 'VEC3': 3, 'VEC2': 2, 'VEC4': 4, 'MAT4': 16}
chunks, views, accs, size = [], [], [], 0


def view(data, target=None):
    global size
    pad = b'\0' * (-len(data) % 4)
    views.append({'buffer': 0, 'byteOffset': size, 'byteLength': len(data), **({'target': target} if target else {})})
    chunks.append(data + pad)
    size += len(data) + len(pad)
    return len(views) - 1


def acc(a, kind, ct, target=None, **extra):
    a = np.ascontiguousarray(a, TYPE[ct])
    accs.append({'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': a.size // DIM[kind], 'type': kind, **extra})
    return len(accs) - 1


def jpg(tex):
    v = g['bufferViews'][g['images'][g['textures'][tex['index']]['source']]['bufferView']]
    out = io.BytesIO()
    Image.open(io.BytesIO(bin_[v['byteOffset']:v['byteOffset'] + v['byteLength']]), formats=['PNG', 'JPEG']).convert('RGB').resize((TEX, TEX), Image.LANCZOS).save(out, 'jpeg', quality=86)
    return {'mimeType': 'image/jpeg', 'bufferView': view(out.getvalue())}


anims = []
for name, duration, count, fn in (('dung', 3.6, 37, idle), ('di', WALK, 25, walk), ('goi_re', 1, 49, call_roots)):
    miss.clear()
    Q, T = zip(*map(fn, np.linspace(0, 1, count)))
    Q, T = np.array(Q), np.array(T)
    for f in range(1, len(Q)):  # giữ dấu liền mạch
        Q[f][(Q[f] * Q[f - 1]).sum(1) < 0] *= -1
    t = acc(np.linspace(0, duration, count), 'SCALAR', 5126, min=[0], max=[duration])
    samplers = [{'input': t, 'output': acc(np.round(Q[:, i] * 32767), 'VEC4', 5122, normalized=True)} for i in range(len(names))]
    samplers.append({'input': t, 'output': acc(T, 'VEC3', 5126)})
    channels = [{'sampler': i, 'target': {'node': i, 'path': 'rotation'}} for i in range(len(names))] + [{'sampler': len(names), 'target': {'node': 0, 'path': 'translation'}}]
    anims.append({'name': name, 'samplers': samplers, 'channels': channels})
    print(name, count, 'khung, hụt nhiều nhất: chân', round(miss['Leg'] * 100, 1), 'cm, tay', round(miss['Arm'] * 100, 1), 'cm')
print('tốc độ đi gốc', round(2 * STRIDE / DUTY / WALK, 2), 'm/s')

used, inv = np.unique(Fs, return_inverse=True)
pp = P[used]
attr = {
    'POSITION': acc(pp, 'VEC3', 5126, 34962, min=pp.min(0).tolist(), max=pp.max(0).tolist()), 'NORMAL': acc(N[used], 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(UV[used], 'VEC2', 5126, 34962),
    'JOINTS_0': acc(top[weld][used], 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(w4[weld][used], 'VEC4', 5126, 34962),
}
nodes = [{'name': k, 'translation': (rest[k] - (rest[J[k][0]] if J[k][0] else 0)).tolist()} for k in names]
for i, k in enumerate(names):
    kids = [jid[c] for c in names if J[c][0] == k]
    if kids:
        nodes[i]['children'] = kids
nodes.append({'name': 'tinh_linh_cay', 'mesh': 0, 'skin': 0})
ibm = np.tile(np.eye(4), (len(names), 1, 1))
ibm[:, 3, :3] = [-rest[k] for k in names]
mat = g['materials'][0]
out = {
    'asset': {'version': '2.0', 'generator': 'gan_xuong_cay.py', 'copyright': 'Model AI-generated with Tencent HY 3D (https://hy3d.tencent.ai)'},
    'scene': 0, 'scenes': [{'nodes': [0, len(names)]}], 'nodes': nodes,
    'meshes': [{'name': 'tinh_linh_cay', 'primitives': [{'attributes': attr, 'indices': acc(inv, 'SCALAR', 5123, 34963), 'material': 0}]}],
    'skins': [{'joints': list(range(len(names))), 'inverseBindMatrices': acc(ibm, 'MAT4', 5126)}], 'animations': anims,
    'materials': [{'name': 'vo_cay', 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}}],
    'textures': [{'source': 0}, {'source': 1}], 'images': [jpg(mat['pbrMetallicRoughness']['baseColorTexture']), jpg(mat['normalTexture'])],
    'accessors': accs, 'bufferViews': views,
}
out['buffers'] = [{'byteLength': size}]
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT, len(Fs), 'mặt,', len(used), 'đỉnh,', (28 + len(js) + len(data)) // 1024, 'KB')
