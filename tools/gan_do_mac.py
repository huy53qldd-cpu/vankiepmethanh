# Gắn thân gốc và đồ mặc (GLB tạo bằng Tencent HY 3D) vào bộ xương và 9 động tác của src/assets/nhan_vat.glb.
# Thân: một khối bám theo xương. Mũ, giáp tay: khối cứng, gắn vào xương đầu và xương cẳng tay.
# Cách chạy (ở thư mục dự án): python -I tools/gan_do_mac.py <thư mục có than.glb, mu.glb, giap_tay.glb> <thư mục tạm>
import io, json, struct, subprocess, sys

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.sparse.linalg import splu

SRC, TMP = sys.argv[1:3]
OUT = 'src/assets/do-mac/nhan_vat_do_mac.glb'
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


def part(name, faces):
    """Đọc model Tencent (trục đứng là -Z), giảm mặt, trả về vị trí, hướng mặt, toạ độ ảnh, mặt."""
    g = Glb(f'{SRC}/{name}.glb')
    p = g.j['meshes'][0]['primitives'][0]
    up = lambda a: np.c_[a[:, 0], -a[:, 2], a[:, 1]].astype(np.float32)
    P, N, UV = up(g.arr(p['attributes']['POSITION'])), up(g.arr(p['attributes']['NORMAL'])), g.arr(p['attributes']['TEXCOORD_0'])
    F = g.arr(p['indices']).astype(np.uint32)
    open(f'{TMP}/vao.bin', 'wb').write(P.tobytes() + N.tobytes() + UV.tobytes() + F.tobytes())
    subprocess.run(['node', 'tools/giam_mat.mjs', f'{TMP}/vao.bin', f'{TMP}/ra.bin', str(len(P)), str(faces)], check=True)
    F2 = np.fromfile(f'{TMP}/ra.bin', np.uint32)
    return g, P, N, UV, F.reshape(-1, 3).astype(int), F2.reshape(-1, 3).astype(int)


def compact(F, *arrays):
    used, inv = np.unique(F, return_inverse=True)
    return [inv.reshape(-1, 3)] + [a[used] for a in arrays]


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

# ---------- Thân gốc ----------
HEIGHT = 1.9
body, P, N, UV, F, Fs = part('than', 14000)
k = HEIGHT / P[:, 1].max()
P = P * k
P[:, 2] += 0.035  # cổ chân trùng chỗ với bộ xương cũ

# Vị trí khớp đo trên model mới (bên trái, x+), mét. Bên phải lấy đối xứng rồi nắn vào giữa tay chân.
L = {
    'LeftShoulder': (0.05, 1.5, 0.0), 'LeftArm': (0.185, 1.478, 0.0), 'LeftForeArm': (0.345, 1.25, 0.012), 'LeftHand': (0.533, 1.08, 0.102),
    'LeftHandIndex1': (0.598, 1.014, 0.178), 'LeftHandIndex2': (0.622, 0.975, 0.187), 'LeftHandIndex3': (0.638, 0.945, 0.193),
    'LeftHandMiddle1': (0.604, 1.012, 0.122), 'LeftHandMiddle2': (0.63, 0.975, 0.126), 'LeftHandMiddle3': (0.646, 0.948, 0.129),
    'LeftHandThumb1': (0.528, 1.045, 0.14), 'LeftHandThumb2': (0.526, 1.005, 0.178), 'LeftHandThumb3': (0.533, 0.975, 0.2),
    'LeftUpLeg': (0.1, 0.943, 0.015), 'LeftLeg': (0.155, 0.51, 0.0), 'LeftFoot': (0.183, 0.095, -0.02), 'LeftToeBase': (0.222, 0.03, 0.09),
}
pos = {n: p.copy() for n, p in pos0.items()}
for n in ('Hips', 'Spine', 'Spine1', 'Spine2'):
    pos[n][2] = 0.02
pos['Neck'] = np.array([0, 1.585, 0.005])
pos['Bone_011'] = np.array([0, 1.625, 0.02])
pos['Head'] = np.array([0, 1.665, 0.035])
for n, p in L.items():
    pos[n] = np.array(p, float)
    pos[n.replace('Left', 'Right')] = np.array(p) * [-1, 1, 1]


def centre(n, a, b, r):
    """Nắn khớp n vào giữa lát cắt vuông góc với đoạn a-b."""
    d = pos[b] - pos[a]
    d /= np.linalg.norm(d)
    q = P - pos[n]
    t = q @ d
    near = (np.abs(t) < 0.015) & (np.linalg.norm(q, axis=1) < r)
    c = q[near] - np.outer(t[near], d)
    move = (c.min(0) + c.max(0)) / 2
    move -= d * (move @ d)
    pos[n] = pos[n] + move
    print(n, pos[n].round(3), 'nan', round(float(np.linalg.norm(move)), 3))


for s in ('Left', 'Right'):
    centre(s + 'ForeArm', s + 'Arm', s + 'Hand', 0.09)
    centre(s + 'Hand', s + 'ForeArm', s + 'Hand', 0.06)
    centre(s + 'Leg', s + 'UpLeg', s + 'Foot', 0.14)
    centre(s + 'Foot', s + 'Leg', s + 'Foot', 0.09)
# Xương phụ nằm giữa chi, động tác không dùng
for h, a, b in [('Bone_030', 'LeftForeArm', 'LeftHand'), ('Bone_028', 'RightForeArm', 'RightHand'), ('Bone_020', 'LeftArm', 'LeftForeArm'), ('Bone_018', 'RightArm', 'RightForeArm'),
                ('Bone_023', 'LeftLeg', 'LeftFoot'), ('Bone_026', 'RightLeg', 'RightFoot'), ('Bone_014', 'LeftUpLeg', 'LeftLeg'), ('Bone_016', 'RightUpLeg', 'RightLeg')]:
    pos[h] = (pos[a] + pos[b]) / 2


def unit(v):
    return v / np.linalg.norm(v)


def turn(a, b):
    """Phép xoay ngắn nhất đưa hướng a về hướng b."""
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


# Hướng xương mới = hướng cũ xoay theo chi của thân mới, nên động tác cũ dùng được nguyên
rot = dict(rot0)
for s in ('Left', 'Right'):
    chain = [('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]
    for a, b in chain:
        rot[s + a] = turn(pos0[s + b] - pos0[s + a], pos[s + b] - pos[s + a]) @ rot0[s + a]
    rot[s + 'ToeBase'] = turn(pos0[s + 'ToeBase'] - pos0[s + 'Foot'], pos[s + 'ToeBase'] - pos[s + 'Foot']) @ rot0[s + 'ToeBase']
    H = frame(pos, s) @ frame(pos0, s).T
    rot[s + 'Hand'] = H @ rot0[s + 'Hand']
    for f in ('Index', 'Middle', 'Thumb'):
        for a, b in ((1, 2), (2, 3), (3, 3)):
            lo, hi = (a, b) if a < b else (2, 3)
            A, B = f'{s}Hand{f}{lo}', f'{s}Hand{f}{hi}'
            rot[f'{s}Hand{f}{a}'] = turn(H @ (pos0[B] - pos0[A]), pos[B] - pos[A]) @ H @ rot0[f'{s}Hand{f}{a}']
for h, a in [('Bone_030', 'LeftForeArm'), ('Bone_028', 'RightForeArm'), ('Bone_020', 'LeftArm'), ('Bone_018', 'RightArm'), ('Bone_023', 'LeftLeg'), ('Bone_026', 'RightLeg'), ('Bone_014', 'LeftUpLeg'), ('Bone_016', 'RightUpLeg')]:
    rot[h] = rot[a] @ rot0[a].T @ rot0[h]

# ---------- Da bám xương: lan nhiệt trên mặt lưới ----------
tip = lambda a, b, k: pos[b] + (pos[b] - pos[a]) * k
bones = [('Hips', pos['Hips'] - [0, 0.06, 0], pos['Spine']), ('Spine', pos['Spine'], pos['Spine1']), ('Spine1', pos['Spine1'], pos['Spine2']), ('Spine2', pos['Spine2'], pos['Neck'] - [0, 0.04, 0]),
         ('Neck', pos['Neck'], pos['Head']), ('Head', pos['Head'] + [0, 0.02, 0], np.array([0, 1.84, 0.035]))]
for s in ('Left', 'Right'):
    x = 1 if s == 'Left' else -1
    bones += [(s + a, pos[s + a], pos[s + b]) for a, b in [('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]]
    bones += [(s + 'ToeBase', pos[s + 'ToeBase'], tip(s + 'Foot', s + 'ToeBase', 0.45))]
    bones += [(s + 'Hand', pos[s + 'Hand'], (pos[s + 'HandIndex1'] + pos[s + 'HandMiddle1']) / 2)]
    # Xương trỏ giữ ngón trỏ và giữa, xương giữa giữ ngón áp út và út: mỗi ngón một đoạn riêng
    for f, dz in (('Index', 0.013), ('Index', -0.013), ('Middle', 0.013), ('Middle', -0.016)):
        o = np.array([0, 0, dz])
        a, b, c = (pos[f'{s}Hand{f}{i}'] + o for i in (1, 2, 3))
        bones += [(f'{s}Hand{f}1', a, b), (f'{s}Hand{f}2', b, c), (f'{s}Hand{f}3', c, c + (c - b) * 0.9)]
    a, b, c = (pos[f'{s}HandThumb{i}'] for i in (1, 2, 3))
    bones += [(s + 'HandThumb1', a, b), (s + 'HandThumb2', b, c), (s + 'HandThumb3', c, c + (c - b) * 0.8)]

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
best = dist.argmin(1)
rows, cols, vals = [], [], []
area = np.zeros(n)
for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
    i, j, o = FW[:, a], FW[:, b], FW[:, c]
    u, v = V[i] - V[o], V[j] - V[o]
    cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
    w = np.clip((u * v).sum(1) / cr / 2, 1e-3, 50)
    rows += [i, j]
    cols += [j, i]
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
exec(open('tools/nach_ao.py', encoding='utf-8').read())  # python -I không import được file cạnh bên
W = sleeve(V, W, [name[j] for j in joints])
# Đầu cứng hoàn toàn từ cằm trở lên để mặt không méo và mũ không lệch
# Đường quai hàm: cằm (z 0,12) cao 1,57 m, lên dần tới gáy
jaw = 1.57 + (0.12 - V[:, 2]) * 0.55
h = np.clip((V[:, 1] - jaw + 0.035) / 0.035, 0, 1)[:, None] * (np.abs(V[:, 0]) < 0.14)[:, None]
W = W / W.sum(1, keepdims=True) * (1 - h)
W[:, jid['Head']] += h[:, 0]
top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)
J4, W4 = top[weld].astype(np.uint8), w4[weld].astype(np.float32)

# Búi tóc và chỏm đầu xếp cuối danh sách mặt: đội mũ thì không vẽ phần này
BUN = 1.775
bun = (P[Fs][:, :, 1] > BUN).any(1)
Fs = np.r_[Fs[~bun], Fs[bun]]
Fb, Pb, Nb, Ub, Jb, Wb = compact(Fs, P, N, UV, J4, W4)
print('than', len(Fb), 'mat,', len(Pb), 'dinh, bui toc', int(bun.sum()), 'mat')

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


def prim(F, P, N, UV, mat, skinned=None):
    at = {'POSITION': acc(P, 'VEC3', 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()), 'NORMAL': acc(N, 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(UV, 'VEC2', 5126, 34962)}
    if skinned:
        at |= {'JOINTS_0': acc(skinned[0], 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(skinned[1], 'VEC4', 5126, 34962)}
    return {'attributes': at, 'indices': acc(F, 'SCALAR', 5123, 34963), 'material': mat}


images, materials = [], []


def material(label, g, size_c, size_n, rough, double=False):
    m = g.j['materials'][0]
    i = len(images)
    for tex, s, q in ((m['pbrMetallicRoughness']['baseColorTexture'], size_c, 88), (m['normalTexture'], size_n, 85)):
        images.append({'mimeType': 'image/jpeg', 'bufferView': view(g.jpg(tex, s, q))})
    materials.append({'name': label, 'doubleSided': double, 'normalTexture': {'index': i + 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': i}, 'metallicFactor': 0, 'roughnessFactor': rough}})
    return len(materials) - 1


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


new = []
for i, o in enumerate(nodes):
    o = dict(o)
    if name[i] in pos:
        up = name[parent[i]]
        Rp, tp = (rot[up], pos[up]) if up in pos else (np.eye(3), np.zeros(3))
        o.pop('scale', None)
        o['rotation'] = [float(v) for v in quat(Rp.T @ rot[name[i]])]
        o['translation'] = [float(v) for v in Rp.T @ (pos[name[i]] - tp)]
    new.append(o)
inv = np.array([np.linalg.inv(np.r_[np.c_[rot[name[j]], pos[name[j]]], [[0, 0, 0, 1]]]).T for j in joints])
meshes = [{'name': 'than', 'extras': {'khongBuiToc': int((~bun).sum()) * 3}, 'primitives': [prim(Fb, Pb, Nb, Ub, material('da', body, 1024, 1024, 0.75), (Jb, Wb))]}]


def wear(label, mesh, bone, R, t, s, mirror=False):
    """Gắn khối cứng vào xương. R, t, s: cách đặt món đồ trên người đang đứng dáng gốc."""
    Rb = rot[bone]
    M = np.diag([-1, 1, 1]) if mirror else np.eye(3)
    L3 = Rb.T @ R
    new.append({'name': label, 'mesh': mesh, 'rotation': [float(v) for v in quat(L3)], 'translation': [float(v) for v in Rb.T @ (t - pos[bone])], 'scale': [float(np.broadcast_to(s, 3)[i] * M[i, i]) for i in range(3)]})
    o = new[idx[bone]]
    o['children'] = o.get('children', []) + [len(new) - 1]


# Mũ: đai trán ngang khăn đỏ
MU_TO, MU_CAO, MU_Z = 0.46, 1.575, 0.02
g, Pm, Nm, Um, _, Fm = part('mu', 5000)
Fm, Pm, Nm, Um = compact(Fm, Pm, Nm, Um)
meshes.append({'name': 'mu', 'primitives': [prim(Fm, Pm, Nm, Um, material('mu', g, 512, 512, 0.5))]})
wear('mu', len(meshes) - 1, 'Head', np.eye(3), np.array([0, MU_CAO, MU_Z]), MU_TO)

# Giáp tay: cổ tay ở y = 0, mặt hoa văn quay ra ngoài; tay phải lật gương
TAY_TO, TAY_XA, TAY_LECH = [0.3, 0.2, 0.3], 0.02, 0.012
g, Pt, Nt, Ut, _, Ft = part('giap_tay', 4000)
Ft, Pt, Nt, Ut = compact(Ft, Pt, Nt, Ut)
meshes.append({'name': 'giap_tay', 'primitives': [prim(Ft, Pt, Nt, Ut, material('giap_tay', g, 512, 512, 0.5))]})
for s in ('Left', 'Right'):
    y = unit(pos[s + 'ForeArm'] - pos[s + 'Hand'])
    z = np.array([1.0 if s == 'Left' else -1.0, 1, 0])
    z = unit(z - y * (z @ y))
    x = np.cross(y, z)
    t = pos[s + 'Hand'] + y * TAY_XA + x * (TAY_LECH if s == 'Left' else -TAY_LECH)
    wear('giap_tay_' + ('trai' if s == 'Left' else 'phai'), len(meshes) - 1, s + 'ForeArm', np.c_[x, y, z], t, TAY_TO, s == 'Right')

memo = {}


def keep(i):
    if i not in memo:
        a = old.j['accessors'][i]
        memo[i] = acc(old.arr(i), a['type'], a['componentType'], **{q: a[q] for q in ('min', 'max', 'normalized') if q in a})
    return memo[i]


anims = [{**a, 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for a in old.j['animations']]
out = {
    'asset': {'version': '2.0', 'generator': 'gan_do_mac.py', 'copyright': 'Body and armour generated with AI (Tencent HY 3D). Skeleton and animations made with Meshy (https://www.meshy.ai), CC BY 4.0'},
    'scene': 0, 'scenes': old.j['scenes'], 'nodes': new, 'meshes': meshes,
    'skins': [{**skin, 'inverseBindMatrices': acc(inv, 'MAT4', 5126)}], 'animations': anims, 'materials': materials,
    'textures': [{'source': i} for i in range(len(images))], 'images': images, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': size}],
}
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT, (28 + len(js) + len(data)) // 1024, 'KB')
