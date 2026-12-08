# Gắn model hổ xám (Tencent HY 3D, một khối) vào động tác đứng, đi, chạy, vồ của bộ xương 'ho' trong src/assets/models.bin.
# Khớp của hổ mới đo trên model; góc xoay lấy từ động tác cũ, bàn chân giữ đúng chỗ chạm đất cũ rồi tính ngược ra gối và khuỷu.
# Cách chạy (ở thư mục dự án): python -I -X utf8 tools/gan_xuong_ho.py <file gốc.glb> <thư mục tạm>
import io, json, struct, subprocess, sys

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation as R

SRC, TMP = sys.argv[1:3]
OUT = 'src/assets/do-vat/ho_xam.glb'
HEIGHT, FACES, TEX = 1.1, 5000, 1024  # cao 1,1 m, game nhân thêm scale trong monsters.json
MID = 0.075  # dời thân để giữa 4 chân nằm ở gốc toạ độ

# ---------- Model mới ----------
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
P[:, 2] += MID
open(f'{TMP}/vao.bin', 'wb').write(P.tobytes() + N.tobytes() + UV.tobytes() + F.tobytes())
subprocess.run(['node', 'tools/giam_mat.mjs', f'{TMP}/vao.bin', f'{TMP}/ra.bin', str(len(P)), str(FACES)], check=True)
F = F.reshape(-1, 3).astype(int)
Fs = np.fromfile(f'{TMP}/ra.bin', np.uint32).reshape(-1, 3).astype(int)

# ---------- Khớp của hổ mới: tên xương cũ -> (xương cha, vị trí x y z) ----------
J = {
    'Back': (None, (0, 0.80, -0.60)), 'Torso': ('Back', (0, 0.78, -0.33)), 'Torso2': ('Torso', (0, 0.76, -0.02)), 'Torso3': ('Torso2', (0, 0.77, 0.30)),
    'Neck1': ('Torso3', (0, 0.82, 0.48)), 'Neck2': ('Neck1', (0, 0.86, 0.57)), 'Head': ('Neck2', (0, 0.90, 0.67)),
}
tail = [(0.81, -0.70), (0.755, -0.86), (0.64, -0.97), (0.49, -1.06), (0.36, -1.17), (0.28, -1.31), (0.285, -1.46), (0.37, -1.57)]
for i, (y, z) in enumerate(tail):
    J[f'Tail{i + 1}'] = (f'Tail{i}' if i else 'Back', (0, y, z))
for s, x in (('L', 1), ('R', -1)):
    J[f'FrontUpperLeg{s}'] = ('Torso2', (x * 0.16, 0.64, 0.45))
    J[f'FrontLowerLeg{s}'] = (f'FrontUpperLeg{s}', (x * 0.185, 0.44, 0.31))
    J[f'IKFrontLeg{s}'] = (f'FrontLowerLeg{s}', (x * 0.175, 0.12, 0.39))
    J[f'BackLeg{s}'] = ('Back', (x * 0.13, 0.72, -0.57))
    J[f'BackUpperLeg{s}'] = (f'BackLeg{s}', (x * 0.16, 0.45, -0.47))
    J[f'BackLowerLeg{s}'] = (f'BackUpperLeg{s}', (x * 0.165, 0.25, -0.71))
    J[f'IKBackLeg{s}'] = (f'BackLowerLeg{s}', (x * 0.175, 0.07, -0.65))
names = list(J)
jid = {k: i for i, k in enumerate(names)}
rest = {k: np.array(p) + [0, 0, MID] for k, (_, p) in J.items()}

# ---------- Da bám xương: lan nhiệt trên mặt lưới ----------
pt = lambda x, y, z: np.array([x, y, z + MID])
seg = [('Back', rest['Back'], rest['Torso']), ('Torso', rest['Torso'], rest['Torso2']), ('Torso2', rest['Torso2'], rest['Torso3']), ('Torso3', rest['Torso3'], rest['Neck1']),
       ('Neck1', rest['Neck1'], rest['Neck2']), ('Neck2', rest['Neck2'], rest['Head']), ('Head', rest['Head'], pt(0, 0.85, 0.9)),
       # Bụng và ngực bám xương sống, không bám theo chân
       ('Torso', pt(0, 0.6, -0.36), pt(0, 0.54, -0.1)), ('Torso2', pt(0, 0.52, -0.06), pt(0, 0.5, 0.26)), ('Torso3', pt(0, 0.54, 0.34), pt(0, 0.62, 0.52))]
seg += [(f'Tail{i + 1}', rest[f'Tail{i + 1}'], rest[f'Tail{i + 2}'] if i < 7 else pt(0, 0.53, -1.61)) for i in range(8)]
for s, x in (('L', 1), ('R', -1)):
    for chain, toe in ((('FrontUpperLeg', 'FrontLowerLeg', 'IKFrontLeg'), pt(x * 0.19, 0.04, 0.52)), (('BackLeg', 'BackUpperLeg', 'BackLowerLeg', 'IKBackLeg'), pt(x * 0.2, 0.04, -0.54))):
        q = [rest[c + s] for c in chain] + [toe]
        seg += [(c + s, q[i], q[i + 1]) for i, c in enumerate(chain)]
V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
n = len(V)
dist = []
for k, a, c in seg:
    t = np.clip((V - a) @ (c - a) / ((c - a) @ (c - a)), 0, 1)
    d = np.linalg.norm(V - a - t[:, None] * (c - a), axis=1)
    if 'Leg' in k:
        d[V[:, 0] * (1 if k.endswith('L') else -1) < 0.02] += 1
    dist.append(d)
dist = np.array(dist).T
best = dist.argmin(1)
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
A = sp.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (n, n)).tocsr()
heat = area / np.maximum(dist[np.arange(n), best], 0.01) ** 2
solve = splu((sp.diags(np.asarray(A.sum(1)).ravel()) - A + sp.diags(heat)).tocsc())
W = np.zeros((n, len(names)))
for j in np.unique(best):
    W[:, jid[seg[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)
# Đầu cứng để mặt, bờm má và hàm không méo
h = np.clip((V[:, 2] - MID - 0.62) / 0.07, 0, 1)
W = W / W.sum(1, keepdims=True) * (1 - h)[:, None]
W[:, jid['Head']] += h
top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)

# ---------- Động tác cũ ----------
m = open('src/assets/models.bin', 'rb').read()
k = struct.unpack('<I', m[:4])[0]
old, base = json.loads(m[4:4 + k])['skeletons']['ho'], 4 + k
OB = [o['name'] for o in old['bones']]


def world(quat, pos):
    """Vị trí và góc xoay trong không gian chung của mọi xương cũ ở một khung hình."""
    out = {}
    for i, o in enumerate(old['bones']):
        q, p = R.from_quat(quat[i]), np.array(pos[i])
        if o['parent'] >= 0:
            pq, pp = out[OB[o['parent']]]
            q, p = pq * q, pp + pq.apply(p)
        out[o['name']] = (q, p)
    return out


def frames(c):
    nb, nf, mv = len(OB), c['frames'], c['moving']
    q = np.frombuffer(m, '<i2', nf * nb * 4, base + c['quat']).reshape(nf, nb, 4) / 32767
    p = np.frombuffer(m, '<f4', nf * len(mv) * 3, base + c['pos']).reshape(nf, len(mv), 3)
    for f in range(nf):
        pos = [o['p'] for o in old['bones']]
        for i, j in enumerate(mv):
            pos[j] = p[f, i]
        yield world(q[f], pos)


ref = next(frames(old['clips']['dung']))  # dáng đứng cũ ứng với dáng đứng của model mới


def aim(a, c):
    """Phép xoay ngắn nhất đưa hướng a về hướng c."""
    a, c = a / np.linalg.norm(a), c / np.linalg.norm(c)
    v = np.cross(a, c)
    return R.from_quat([*v, 1 + a @ c])


miss = 0


def two_bone(a, target, fa, fb, lenA, lenB, q):
    """Chỉnh hai đoạn xương từ gốc a, đang gập theo fa và fb, sao cho đầu cuối chạm target."""
    global miss
    d = target - a
    L = np.linalg.norm(d)
    r = np.clip(L, abs(lenA - lenB) + 0.01, (lenA + lenB) * 0.995)
    miss = max(miss, abs(L - r))
    d /= L
    side = fa - d * (fa @ d)  # khớp gập về phía đang gập
    side /= np.linalg.norm(side)
    c = (lenA**2 + r**2 - lenB**2) / 2 / lenA / r
    knee = a + lenA * (d * c + side * np.sqrt(max(0, 1 - c * c)))
    return aim(fa, knee - a) * q[0], aim(fb, a + d * r - knee) * q[1]


def solve_frame(w):
    D = {k: w[k][0] * ref[k][0].inv() for k in names}
    pos = {'Back': rest['Back'] + w['Back'][1] - ref['Back'][1]}

    def place(k):
        par = J[k][0]
        pos[k] = pos[par] + D[par].apply(rest[k] - rest[par])

    for k in names:
        if k != 'Back' and 'Leg' not in k:
            place(k)
    for s in 'LR':
        for A_, B_, C_, foot in ((f'FrontUpperLeg{s}', f'FrontLowerLeg{s}', f'IKFrontLeg{s}', f'IKFrontLeg{s}'), (f'BackLeg{s}', f'BackUpperLeg{s}', f'BackLowerLeg{s}', f'IKBackLeg{s}')):
            place(A_)
            target = rest[foot] + w[foot][1] - ref[foot][1]
            if C_ != foot:  # chân sau: cổ chân giữ góc cũ, gối tính ngược
                target = target - D[C_].apply(rest[foot] - rest[C_])
            va, vb = rest[B_] - rest[A_], rest[C_] - rest[B_]
            D[A_], D[B_] = two_bone(pos[A_], target, D[A_].apply(va), D[B_].apply(vb), np.linalg.norm(va), np.linalg.norm(vb), (D[A_], D[B_]))
    local = [D[k] if J[k][0] is None else D[J[k][0]].inv() * D[k] for k in names]
    return np.array([q.as_quat() for q in local]), pos['Back']


# ---------- Động tác cào (bộ xương cũ không có): chồm lên, giơ vuốt phải, quật xuống ----------
# Mỗi mốc: phần động tác, góc ngửa thân (độ), hông dịch y z, vuốt phải x y z, vuốt trái y z, góc bàn chân phải (độ). Vị trí tính bằng mét trên model.
CAO = np.array([
    [0.00, 0, 0, 0, -0.175, 0.12, 0.39, 0.12, 0.39, 0],
    [0.12, 4, -0.05, -0.03, -0.18, 0.16, 0.40, 0.12, 0.39, 0],
    [0.36, 25, -0.06, -0.05, -0.38, 1.10, 0.78, 0.68, 0.55, -50],
    [0.50, 28, -0.06, -0.06, -0.44, 1.16, 0.76, 0.70, 0.55, -60],
    [0.60, 20, -0.05, -0.03, -0.20, 0.98, 0.86, 0.60, 0.57, -10],
    [0.69, 10, -0.04, 0, 0.10, 0.50, 0.74, 0.34, 0.50, 40],
    [0.84, 2, -0.03, 0, -0.08, 0.16, 0.50, 0.12, 0.39, 10],
    [1.00, 0, 0, 0, -0.175, 0.12, 0.39, 0.12, 0.39, 0],
])


def claw(v):
    tilt, hy, hz, rx, ry, rz, ly, lz, paw = v
    turn = lambda deg: R.from_euler('x', deg, degrees=True)
    w = {}
    for k in names:
        share = 0 if k.startswith('Tail') or 'Back' in k and 'Leg' in k else {'Back': 0.8, 'Neck2': 0.6, 'Head': 0.25}.get(k, 1)
        w[k] = (turn(-tilt * share) * ref[k][0], ref[k][1])
    w['Back'] = (w['Back'][0], ref['Back'][1] + [0, hy, hz])
    for k, at in (('IKFrontLegR', (rx, ry, rz + MID)), ('IKFrontLegL', (0.175, ly, lz + MID))):
        w[k] = (turn(paw if k.endswith('R') else 0) * ref[k][0], ref[k][1] + at - rest[k])
    return w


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
moves = [(k, c['duration'], list(frames(c))) for k, c in old['clips'].items()]
moves.append(('cao', 1, [claw(v) for v in PchipInterpolator(CAO[:, 0], CAO[:, 1:])(np.linspace(0, 1, 33))]))
for name, duration, poses in moves:
    miss = 0
    Q, T = zip(*map(solve_frame, poses))
    Q, T = np.array(Q), np.array(T)
    for f in range(1, len(Q)):  # giữ dấu liền mạch
        Q[f][(Q[f] * Q[f - 1]).sum(1) < 0] *= -1
    t = acc(np.linspace(0, duration, len(Q)), 'SCALAR', 5126, min=[0], max=[duration])
    samplers = [{'input': t, 'output': acc(np.round(Q[:, i] * 32767), 'VEC4', 5122, normalized=True)} for i in range(len(names))]
    samplers.append({'input': t, 'output': acc(T, 'VEC3', 5126)})
    channels = [{'sampler': i, 'target': {'node': i, 'path': 'rotation'}} for i in range(len(names))] + [{'sampler': len(names), 'target': {'node': 0, 'path': 'translation'}}]
    anims.append({'name': name, 'samplers': samplers, 'channels': channels})
    print(name, len(Q), 'khung, chân hụt nhiều nhất', round(miss * 100, 1), 'cm')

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
nodes.append({'name': 'ho_xam', 'mesh': 0, 'skin': 0})
ibm = np.tile(np.eye(4), (len(names), 1, 1))
ibm[:, 3, :3] = [-rest[k] for k in names]
mat = g['materials'][0]
out = {
    'asset': {'version': '2.0', 'generator': 'gan_xuong_ho.py', 'copyright': 'Model AI-generated with Tencent HY 3D (https://hy3d.tencent.ai). Animations adapted from Quaternius (CC0)'},
    'scene': 0, 'scenes': [{'nodes': [0, len(names)]}], 'nodes': nodes,
    'meshes': [{'name': 'ho_xam', 'primitives': [{'attributes': attr, 'indices': acc(inv, 'SCALAR', 5123, 34963), 'material': 0}]}],
    'skins': [{'joints': list(range(len(names))), 'inverseBindMatrices': acc(ibm, 'MAT4', 5126)}], 'animations': anims,
    'materials': [{'name': 'long', 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.8}}],
    'textures': [{'source': 0}, {'source': 1}], 'images': [jpg(mat['pbrMetallicRoughness']['baseColorTexture']), jpg(mat['normalTexture'])],
    'accessors': accs, 'bufferViews': views,
}
out['buffers'] = [{'byteLength': size}]
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT, len(Fs), 'mặt,', len(used), 'đỉnh,', (28 + len(js) + len(data)) // 1024, 'KB')
