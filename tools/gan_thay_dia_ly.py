# Gắn model NPC Thầy địa lý (Tencent HY 3D, việc 3.1) vào bộ xương và động tác đứng (Idle) của src/assets/nhan_vat.glb.
# Cách làm giống tools/gan_do_mac.py: đặt khớp theo thân mới, xoay hướng xương theo tay chân mới để động tác cũ dùng nguyên,
# da bám xương bằng lan nhiệt trên mặt lưới, đầu cứng để mặt không méo.
# Cách chạy (ở thư mục dự án): python -I tools/gan_thay_dia_ly.py <file goc.glb tải từ Tencent> <thư mục tạm>
import io, json, struct, subprocess, sys

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.sparse.linalg import splu

SRC, TMP = sys.argv[1:3]
OUT = 'src/assets/do-vat/thay_dia_ly.glb'
HEIGHT = 1.75  # ông già, thấp hơn nhân vật chính (1,9 m)
FACES = 9000
KEEP_ANIMS = ('Idle',)
Image.MAX_IMAGE_PIXELS = 100_000_000
TYPE = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
DIM = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j, self.bin = json.loads(b[20:20 + n]), b[28 + n:]

    def arr(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        k = DIM[a['type']]
        r = np.frombuffer(self.bin, TYPE[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0))
        return r.reshape(-1, k) if k > 1 else r

    def jpg(self, tex, size, quality):
        v = self.j['bufferViews'][self.j['images'][self.j['textures'][tex['index']]['source']]['bufferView']]
        at = v.get('byteOffset', 0)
        out = io.BytesIO()
        Image.open(io.BytesIO(self.bin[at:at + v['byteLength']])).convert('RGB').resize((size, size), Image.LANCZOS).save(out, 'jpeg', quality=quality)
        return out.getvalue()


# ---------- Đọc model Tencent (trục đứng là -Z), giảm mặt ----------
body = Glb(SRC)
p0 = body.j['meshes'][0]['primitives'][0]
up = lambda a: np.c_[a[:, 0], -a[:, 2], a[:, 1]].astype(np.float32)
P, N, UV = up(body.arr(p0['attributes']['POSITION'])), up(body.arr(p0['attributes']['NORMAL'])), body.arr(p0['attributes']['TEXCOORD_0']).astype(np.float32)
F = body.arr(p0['indices']).astype(np.uint32)
open(f'{TMP}/vao.bin', 'wb').write(P.tobytes() + N.tobytes() + UV.tobytes() + F.tobytes())
subprocess.run(['node', 'tools/giam_mat.mjs', f'{TMP}/vao.bin', f'{TMP}/ra.bin', str(len(P)), str(FACES)], check=True)
F = np.fromfile(f'{TMP}/ra.bin', np.uint32).reshape(-1, 3).astype(int)
used, inv = np.unique(F, return_inverse=True)
F, P, N, UV = inv.reshape(-1, 3), P[used], N[used], UV[used]
P = P * (HEIGHT / P[:, 1].max())
P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2  # đứng giữa trục
P[:, 2] -= np.median(P[P[:, 1] < 0.12, 2]) - 0.03  # bàn chân dưới hông như bộ xương cũ

# ---------- Bộ xương cũ ----------
old = Glb('src/assets/nhan_vat.glb')
nodes = old.j['nodes']
skin = old.j['skins'][0]
joints = skin['joints']
name = [n.get('name', '').replace('mixamorig:', '') for n in nodes]
idx = {n: i for i, n in enumerate(name)}
parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
bind = np.linalg.inv(old.arr(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float))
pos0 = {name[j]: bind[k][:3, 3] for k, j in enumerate(joints)}


def ortho(m):
    u, _, v = np.linalg.svd(m)
    return u @ v


rot0 = {name[j]: ortho(bind[k][:3, :3]) for k, j in enumerate(joints)}


def unit(v):
    return v / np.linalg.norm(v)


def turn(a, b):
    """Phép xoay ngắn nhất đưa hướng a về hướng b."""
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


# Khớp: thu nhỏ bộ xương cũ theo chiều cao, rồi đặt tay chân theo đo trên hình bóng của ông (mét, bên trái x+)
k = HEIGHT / 1.9
pos = {n: p * k for n, p in pos0.items()}
M = {
    'LeftArm': (0.19, 1.33), 'LeftForeArm': (0.30, 1.06), 'LeftHand': (0.35, 0.86),
    'LeftUpLeg': (0.09, 0.88), 'LeftLeg': (0.105, 0.46), 'LeftFoot': (0.115, 0.1),
}
for n, (x, y) in M.items():
    for s, sx in (('Left', 1), ('Right', -1)):
        nn = n.replace('Left', s)
        pos[nn] = np.array([x * sx, y, pos[nn][2]])
pos['Neck'] = np.array([0, 1.44, pos['Neck'][2]])
pos['Head'] = np.array([0, 1.53, pos['Head'][2]])
if 'Bone_011' in pos:
    pos['Bone_011'] = (pos['Neck'] + pos['Head']) / 2
# Ngón tay, mũi chân: đi theo bàn tay, bàn chân mới, xoay theo hướng cẳng tay mới
for s in ('Left', 'Right'):
    R = turn(pos0[s + 'Hand'] - pos0[s + 'ForeArm'], pos[s + 'Hand'] - pos[s + 'ForeArm'])
    for n in list(pos):
        if n.startswith(s + 'Hand') and n != s + 'Hand':
            pos[n] = pos[s + 'Hand'] + R @ ((pos0[n] - pos0[s + 'Hand']) * k)
    pos[s + 'ToeBase'] = pos[s + 'Foot'] + (pos0[s + 'ToeBase'] - pos0[s + 'Foot']) * k


def centre(n, a, b, r):
    """Nắn khớp n vào giữa lát cắt vuông góc với đoạn a-b."""
    d = unit(pos[b] - pos[a])
    q = P - pos[n]
    t = q @ d
    near = (np.abs(t) < 0.015) & (np.linalg.norm(q, axis=1) < r)
    if near.sum() < 6:
        return
    c = q[near] - np.outer(t[near], d)
    move = (c.min(0) + c.max(0)) / 2
    move -= d * (move @ d)
    pos[n] = pos[n] + move
    print(n, pos[n].round(3), 'nan', round(float(np.linalg.norm(move)), 3))


for s in ('Left', 'Right'):
    centre(s + 'ForeArm', s + 'Arm', s + 'Hand', 0.08)
    centre(s + 'Hand', s + 'ForeArm', s + 'Hand', 0.06)
    centre(s + 'Leg', s + 'UpLeg', s + 'Foot', 0.09)
    centre(s + 'Foot', s + 'Leg', s + 'Foot', 0.08)
for h, a, b in [('Bone_030', 'LeftForeArm', 'LeftHand'), ('Bone_028', 'RightForeArm', 'RightHand'), ('Bone_020', 'LeftArm', 'LeftForeArm'), ('Bone_018', 'RightArm', 'RightForeArm'),
                ('Bone_023', 'LeftLeg', 'LeftFoot'), ('Bone_026', 'RightLeg', 'RightFoot'), ('Bone_014', 'LeftUpLeg', 'LeftLeg'), ('Bone_016', 'RightUpLeg', 'RightLeg')]:
    if h in pos:
        pos[h] = (pos[a] + pos[b]) / 2

# Hướng xương mới = hướng cũ xoay theo chi của thân mới, nên động tác cũ dùng được nguyên
rot = dict(rot0)
for s in ('Left', 'Right'):
    for a, b in [('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]:
        rot[s + a] = turn(pos0[s + b] - pos0[s + a], pos[s + b] - pos[s + a]) @ rot0[s + a]
    R = turn(pos0[s + 'Hand'] - pos0[s + 'ForeArm'], pos[s + 'Hand'] - pos[s + 'ForeArm'])
    rot[s + 'ToeBase'] = rot[s + 'Foot'] @ rot0[s + 'Foot'].T @ rot0[s + 'ToeBase']
    for n in list(rot):
        if n.startswith(s + 'Hand'):
            rot[n] = R @ rot0[n]
for h, a in [('Bone_030', 'LeftForeArm'), ('Bone_028', 'RightForeArm'), ('Bone_020', 'LeftArm'), ('Bone_018', 'RightArm'), ('Bone_023', 'LeftLeg'), ('Bone_026', 'RightLeg'), ('Bone_014', 'LeftUpLeg'), ('Bone_016', 'RightUpLeg')]:
    if h in rot:
        rot[h] = rot[a] @ rot0[a].T @ rot0[h]

# ---------- Da bám xương: lan nhiệt trên mặt lưới ----------
tip = lambda a, b, f: pos[b] + (pos[b] - pos[a]) * f
bones = [('Hips', pos['Hips'] - [0, 0.06, 0], pos['Spine']), ('Spine', pos['Spine'], pos['Spine1']), ('Spine1', pos['Spine1'], pos['Spine2']), ('Spine2', pos['Spine2'], pos['Neck'] - [0, 0.04, 0]),
         ('Neck', pos['Neck'], pos['Head']), ('Head', pos['Head'], np.array([0, HEIGHT, pos['Head'][2]]))]
for s in ('Left', 'Right'):
    bones += [(s + a, pos[s + a], pos[s + b]) for a, b in [('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]]
    bones += [(s + 'ToeBase', pos[s + 'ToeBase'], tip(s + 'Foot', s + 'ToeBase', 0.45))]
    bones += [(s + 'Hand', pos[s + 'Hand'], tip(s + 'ForeArm', s + 'Hand', 0.5))]

V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
n = len(V)
dist = []
for _, a, b in bones:
    t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    dist.append(np.linalg.norm(V - a - t[:, None] * (b - a), axis=1))
dist = np.array(dist).T
for j, (b, _, _) in enumerate(bones):  # xương bên này không kéo da bên kia
    if b.startswith('Left'):
        dist[V[:, 0] < -0.005, j] += 1
    if b.startswith('Right'):
        dist[V[:, 0] > 0.005, j] += 1
# Vạt áo dài dưới hông: bám hông và đùi, không bám tay đang thõng cạnh đó
low = V[:, 1] < pos['Hips'][1] + 0.05
for j, (b, _, _) in enumerate(bones):
    if 'Arm' in b or 'Hand' in b:
        dist[low & (np.abs(V[:, 0]) < np.abs(pos['LeftHand'][0]) - 0.07), j] += 1
best = dist.argmin(1)
rows, cols, vals = [], [], []
area = np.zeros(n)
for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
    i, j2, o = FW[:, a], FW[:, b], FW[:, c]
    u, v = V[i] - V[o], V[j2] - V[o]
    cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
    w = np.clip((u * v).sum(1) / cr / 2, 1e-3, 50)
    rows += [i, j2]
    cols += [j2, i]
    vals += [w, w]
    np.add.at(area, o, cr / 6)
A = sp.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (n, n)).tocsr()
Lap = sp.diags(np.asarray(A.sum(1)).ravel()) - A
heat = area / np.maximum(dist[np.arange(n), best], 0.008) ** 2
solve = splu((Lap + sp.diags(heat)).tocsc())
jid = {name[j]: i for i, j in enumerate(joints)}
W = np.zeros((n, len(joints)))
for j in np.unique(best):
    W[:, jid[bones[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)
W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
# Đầu cứng hoàn toàn từ cằm trở lên để mặt không méo
h = np.clip((V[:, 1] - (pos['Head'][1] - 0.06)) / 0.04, 0, 1)[:, None] * (np.abs(V[:, 0]) < 0.14)[:, None]
W = W * (1 - h)
W[:, jid['Head']] += h[:, 0]
top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)
J4, W4 = top[weld].astype(np.uint8), w4[weld].astype(np.float32)
print('than', len(F), 'mat,', len(P), 'dinh')

# ---------- Ghi GLB ----------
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


images = []
m = body.j['materials'][0]
for tex, s, q in ((m['pbrMetallicRoughness']['baseColorTexture'], 1024, 88), (m['normalTexture'], 512, 85)):
    images.append({'mimeType': 'image/jpeg', 'bufferView': view(body.jpg(tex, s, q))})
materials = [{'name': 'thay_dia_ly', 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.85}}]


def quat(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 0.1:
        return [(m[2, 1] - m[1, 2]) / 4 / w, (m[0, 2] - m[2, 0]) / 4 / w, (m[1, 0] - m[0, 1]) / 4 / w, w]
    i = int(np.argmax(np.diag(m)))
    j, kk = (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(max(0, 1 + m[i, i] - m[j, j] - m[kk, kk])) * 2
    q = [0, 0, 0, (m[kk, j] - m[j, kk]) / s]
    q[i], q[j], q[kk] = s / 4, (m[j, i] + m[i, j]) / s, (m[kk, i] + m[i, kk]) / s
    return q


# Chỉ giữ node xương và node thân (bỏ thân cũ của nhân vật chính)
new = []
for i, o in enumerate(nodes):
    o = dict(o)
    o.pop('mesh', None)
    o.pop('skin', None)
    if name[i] in pos:
        upn = name[parent[i]]
        Rp, tp = (rot[upn], pos[upn]) if upn in pos else (np.eye(3), np.zeros(3))
        o.pop('scale', None)
        o['rotation'] = [float(v) for v in quat(Rp.T @ rot[name[i]])]
        o['translation'] = [float(v) for v in Rp.T @ (pos[name[i]] - tp)]
    new.append(o)
skinned_node = next(i for i, o in enumerate(nodes) if 'skin' in o)
new[skinned_node]['mesh'] = 0
new[skinned_node]['skin'] = 0
invb = np.array([np.linalg.inv(np.r_[np.c_[rot[name[j]], pos[name[j]]], [[0, 0, 0, 1]]]).T for j in joints])
at = {'POSITION': acc(P, 'VEC3', 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()), 'NORMAL': acc(N, 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(UV, 'VEC2', 5126, 34962),
      'JOINTS_0': acc(J4, 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(W4, 'VEC4', 5126, 34962)}
meshes = [{'name': 'thay_dia_ly', 'primitives': [{'attributes': at, 'indices': acc(F, 'SCALAR', 5123, 34963), 'material': 0}]}]

memo = {}


def keep(i):
    if i not in memo:
        a = old.j['accessors'][i]
        memo[i] = acc(old.arr(i), a['type'], a['componentType'], **{q: a[q] for q in ('min', 'max', 'normalized') if q in a})
    return memo[i]


anims = [{**a, 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for a in old.j['animations'] if a['name'] in KEEP_ANIMS]
out = {
    'asset': {'version': '2.0', 'generator': 'gan_thay_dia_ly.py', 'copyright': 'Body generated with AI (Tencent HY 3D) from a Google Gemini drawing. Skeleton and animation made with Meshy (https://www.meshy.ai), CC BY 4.0'},
    'scene': 0, 'scenes': old.j['scenes'], 'nodes': new, 'meshes': meshes,
    'skins': [{**skin, 'inverseBindMatrices': acc(invb, 'MAT4', 5126)}], 'animations': anims, 'materials': materials,
    'textures': [{'source': i} for i in range(len(images))], 'images': images, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': size}],
}
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT, (28 + len(js) + len(data)) // 1024, 'KB')
