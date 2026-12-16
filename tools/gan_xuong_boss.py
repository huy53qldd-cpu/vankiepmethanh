# Gắn model 3D Boss Đồng Nhân Trống Đồng (Tencent HY 3D, Chặng 2 - việc 3.5) vào bộ xương và hoạt ảnh Mixamo.
# - Chiều cao cơ sở 2.92 m (nhân scale 1.2 trong bosses.json = đúng 3.50 m trong game).
# - Khóa cứng đầu + mũ lông chim Lạc và giữ cứng mặt trống đồng Ngọc Lũ trước ngực để giáp đồng không biến dạng như vải.
# - Tách rõ trọng số ngón cái và 4 ngón tay găng đồng để bàn tay nắm khít chuôi Đại Kiếm Đồng Đông Sơn.
# Cách chạy: python -I tools/gan_xuong_boss.py <file_goc.glb> <thu_muc_tam>
import io, json, os, struct, subprocess, sys

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.sparse.linalg import splu

SRC, TMP = sys.argv[1:3]
os.makedirs(TMP, exist_ok=True)
OUT = 'src/assets/do-vat/boss_dong_nhan.glb'
REF = 'src/assets/do-mac/nhan_vat_do_mac.glb' if os.path.exists('src/assets/do-mac/nhan_vat_do_mac.glb') else 'src/assets/nhan_vat.glb'
HEIGHT = 2.92  # nhân scale 1.2 của bosses.json = 3.504 m trong game
FACES = 10000
KEEP_ANIMS = ('Running', 'Walking', 'Alert', 'Attack', 'Dead', 'Idle', 'Skill_01', 'Skill_03', 'Triple_Combo_Attack')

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


# ---------- 1. Đọc model Tencent (trục đứng -Z -> +Y), giảm còn 10.000 mặt ----------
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

P -= np.array([(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), 0.0], dtype=np.float32)
P *= HEIGHT / P[:, 1].max()
P[:, 2] -= np.median(P[P[:, 1] < 0.18, 2]) - 0.02
P[:, 1] -= P[:, 1].min()

# ---------- 2. Đọc bộ xương Mixamo mẫu ----------
old = Glb(REF)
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
unit = lambda v: v / max(np.linalg.norm(v), 1e-12)


def turn(a, b):
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), float(a @ b)
    if c < -0.9999:
        return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


# ---------- 3. Đặt khớp theo hình thể Chiến Thần Trống Đồng (2.92 m, có mão lông chim Lạc cao ~0.40 m) ----------
k_body = 2.52 / 1.90
pos = {n: p * k_body for n, p in pos0.items()}

pos['Hips'] = np.array([0.0, 1.20, -0.01])
pos['Spine'] = np.array([0.0, 1.43, 0.00])
pos['Spine1'] = np.array([0.0, 1.68, 0.01])
pos['Spine2'] = np.array([0.0, 1.93, 0.00])
pos['Neck'] = np.array([0.0, 2.18, -0.01])
pos['Head'] = np.array([0.0, 2.31, 0.01])
if 'Bone_011' in pos:
    pos['Bone_011'] = (pos['Neck'] + pos['Head']) / 2

L = {
    'LeftShoulder': (0.21, 2.05, -0.06),
    'LeftArm': (0.47, 1.98, -0.10),
    'LeftForeArm': (0.66, 1.64, -0.08),
    'LeftHand': (0.86, 1.32, 0.04),
    # 4 ngón ngoài (x ~ 0.94) và ngón cái trong (x ~ 0.81), chừa rãnh nắm cán kiếm ở x ~ 0.87
    'LeftHandIndex1': (0.925, 1.245, 0.085),
    'LeftHandIndex2': (0.945, 1.180, 0.095),
    'LeftHandIndex3': (0.950, 1.115, 0.090),
    'LeftHandMiddle1': (0.930, 1.245, 0.040),
    'LeftHandMiddle2': (0.952, 1.178, 0.048),
    'LeftHandMiddle3': (0.955, 1.112, 0.050),
    'LeftHandThumb1': (0.822, 1.265, 0.115),
    'LeftHandThumb2': (0.808, 1.205, 0.140),
    'LeftHandThumb3': (0.812, 1.150, 0.145),
    'LeftUpLeg': (0.25, 1.14, -0.03),
    'LeftLeg': (0.33, 0.64, -0.06),
    'LeftFoot': (0.39, 0.17, -0.05),
    'LeftToeBase': (0.43, 0.05, 0.11),
}
for n, p in L.items():
    pos[n] = np.array(p, float)
    pos[n.replace('Left', 'Right')] = np.array(p, float) * [-1, 1, 1]


def centre(n, a, b, r):
    d = unit(pos[b] - pos[a])
    q = P - pos[n]
    t = q @ d
    near = (np.abs(t) < 0.025) & (np.linalg.norm(q, axis=1) < r)
    if near.sum() < 8:
        return
    c = q[near] - np.outer(t[near], d)
    move = (c.min(0) + c.max(0)) / 2
    move -= d * (move @ d)
    pos[n] = pos[n] + move
    print(n, pos[n].round(3), 'nan', round(float(np.linalg.norm(move)), 3))


for s in ('Left', 'Right'):
    centre(s + 'ForeArm', s + 'Arm', s + 'Hand', 0.16)
    centre(s + 'Leg', s + 'UpLeg', s + 'Foot', 0.18)
    centre(s + 'Foot', s + 'Leg', s + 'Foot', 0.15)

for h, a, b in [
    ('Bone_030', 'LeftForeArm', 'LeftHand'),
    ('Bone_028', 'RightForeArm', 'RightHand'),
    ('Bone_020', 'LeftArm', 'LeftForeArm'),
    ('Bone_018', 'RightArm', 'RightForeArm'),
    ('Bone_023', 'LeftLeg', 'LeftFoot'),
    ('Bone_026', 'RightLeg', 'RightFoot'),
    ('Bone_014', 'LeftUpLeg', 'LeftLeg'),
    ('Bone_016', 'RightUpLeg', 'RightLeg'),
]:
    if h in pos:
        pos[h] = (pos[a] + pos[b]) / 2

# Hướng xương xoay theo hướng chi của tượng mới để mọi clip Mixamo chạy đúng góc
rot = dict(rot0)
for s in ('Left', 'Right'):
    for a, b in [('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]:
        rot[s + a] = turn(pos0[s + b] - pos0[s + a], pos[s + b] - pos[s + a]) @ rot0[s + a]
    R_hand = turn(pos0[s + 'Hand'] - pos0[s + 'ForeArm'], pos[s + 'Hand'] - pos[s + 'ForeArm'])
    rot[s + 'ToeBase'] = rot[s + 'Foot'] @ rot0[s + 'Foot'].T @ rot0[s + 'ToeBase']
    for n in list(rot):
        if n.startswith(s + 'Hand'):
            rot[n] = R_hand @ rot0[n]
for h, a in [
    ('Bone_030', 'LeftForeArm'),
    ('Bone_028', 'RightForeArm'),
    ('Bone_020', 'LeftArm'),
    ('Bone_018', 'RightArm'),
    ('Bone_023', 'LeftLeg'),
    ('Bone_026', 'RightLeg'),
    ('Bone_014', 'LeftUpLeg'),
    ('Bone_016', 'RightUpLeg'),
]:
    if h in rot:
        rot[h] = rot[a] @ rot0[a].T @ rot0[h]

# ---------- 4. Da bám xương bằng lan nhiệt trên lưới + khóa cứng giáp trống đồng & mũ chim Lạc ----------
tip = lambda a, b, f: pos[b] + (pos[b] - pos[a]) * f
bones = [
    ('Hips', pos['Hips'] - [0, 0.08, 0], pos['Spine']),
    ('Spine', pos['Spine'], pos['Spine1']),
    ('Spine1', pos['Spine1'], pos['Spine2']),
    ('Spine2', pos['Spine2'], pos['Neck'] - [0, 0.05, 0]),
    ('Neck', pos['Neck'], pos['Head']),
    ('Head', pos['Head'], np.array([0, HEIGHT, pos['Head'][2]])),
]
for s in ('Left', 'Right'):
    bones += [(s + a, pos[s + a], pos[s + b]) for a, b in [('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]]
    bones += [(s + 'ToeBase', pos[s + 'ToeBase'], tip(s + 'Foot', s + 'ToeBase', 0.45))]
    bones += [(s + 'Hand', pos[s + 'Hand'], tip(s + 'ForeArm', s + 'Hand', 0.30))]
    for fg in ('HandIndex', 'HandMiddle', 'HandThumb'):
        bones += [
            (s + fg + '1', pos[s + fg + '1'], pos[s + fg + '2']),
            (s + fg + '2', pos[s + fg + '2'], pos[s + fg + '3']),
            (s + fg + '3', pos[s + fg + '3'], tip(s + fg + '2', s + fg + '3', 0.4)),
        ]

V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
n_v = len(V)
dist = []
for _, a, b in bones:
    ab = b - a
    t = np.clip((V - a) @ ab / max(float(ab @ ab), 1e-12), 0, 1)
    dist.append(np.linalg.norm(V - a - t[:, None] * ab, axis=1))
dist = np.array(dist).T

for j, (b, _, _) in enumerate(bones):
    if b.startswith('Left'):
        dist[V[:, 0] < -0.01, j] += 2.0
    if b.startswith('Right'):
        dist[V[:, 0] > 0.01, j] += 2.0

# Giáp hông / tà giáp dưới thắt lưng bám hông và đùi, không bị bàn tay kéo theo
low_hip = (V[:, 1] < pos['Hips'][1] + 0.14) & (np.abs(V[:, 0]) < 0.62)
for j, (b, _, _) in enumerate(bones):
    if 'Arm' in b or 'Hand' in b:
        dist[low_hip, j] += 2.0

best = dist.argmin(1)
rows, cols, vals = [], [], []
area = np.zeros(n_v)
for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
    i, j2, o = FW[:, a], FW[:, b], FW[:, c]
    u, v = V[i] - V[o], V[j2] - V[o]
    cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
    w = np.clip((u * v).sum(1) / cr / 2, 1e-3, 50)
    rows += [i, j2]
    cols += [j2, i]
    vals += [w, w]
    np.add.at(area, o, cr / 6)

A = sp.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (n_v, n_v)).tocsr()
Lap = sp.diags(np.asarray(A.sum(1)).ravel()) - A
heat = area / np.maximum(dist[np.arange(n_v), best], 0.012) ** 2
solve = splu((Lap + sp.diags(heat)).tocsc())
jid = {name[j]: i for i, j in enumerate(joints)}
W = np.zeros((n_v, len(joints)))
for j in np.unique(best):
    W[:, jid[bones[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)
W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)

# Khóa cứng 100% đầu + mặt nạ đồng + mão lông chim Lạc để không bao giờ méo
head_mask = np.clip((V[:, 1] - (pos['Head'][1] - 0.09)) / 0.06, 0, 1) * np.clip((0.44 - np.abs(V[:, 0])) / 0.08, 0, 1)
W = W * (1 - head_mask[:, None])
W[:, jid['Head']] += head_mask

# Khóa cứng mặt trống đồng Ngọc Lũ trước ngực vào Spine1/Spine2 để mặt trống giữ nguyên hình tròn khi vung tay
drum_r = np.hypot(V[:, 0], V[:, 1] - 1.76)
drum_mask = np.clip((0.36 - drum_r) / 0.08, 0, 1) * np.clip((V[:, 2] - 0.05) / 0.08, 0, 1) * 0.90
W = W * (1 - drum_mask[:, None])
W[:, jid['Spine2']] += drum_mask * 0.65
W[:, jid['Spine1']] += drum_mask * 0.35

top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9)
J4, W4 = top[weld].astype(np.uint8), w4[weld].astype(np.float32)
print('boss_dong_nhan:', len(F), 'mat,', len(P), 'dinh')

# ---------- 5. Ghi GLB nén kèm hoạt ảnh (tỉ lệ lại bước hông theo chiều cao chân Boss) ----------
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
mat0 = body.j['materials'][0]
images.append({'mimeType': 'image/jpeg', 'bufferView': view(body.jpg(mat0['pbrMetallicRoughness']['baseColorTexture'], 1024, 88))})
has_norm = 'normalTexture' in mat0
if has_norm:
    images.append({'mimeType': 'image/jpeg', 'bufferView': view(body.jpg(mat0['normalTexture'], 512, 85))})
materials = [{
    'name': 'boss_dong_nhan',
    **({'normalTexture': {'index': 1}} if has_norm else {}),
    'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.35, 'roughnessFactor': 0.58},
}]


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


new = []
for i, o in enumerate(nodes):
    o = dict(o)
    o.pop('mesh', None)
    o.pop('skin', None)
    if name[i] in pos:
        upn = name[parent[i]] if i in parent else ''
        Rp, tp = (rot[upn], pos[upn]) if upn in pos else (np.eye(3), np.zeros(3))
        o.pop('scale', None)
        o['rotation'] = [float(v) for v in quat(Rp.T @ rot[name[i]])]
        o['translation'] = [float(v) for v in Rp.T @ (pos[name[i]] - tp)]
    new.append(o)

skinned_node = next(i for i, o in enumerate(nodes) if 'skin' in o)
new[skinned_node]['mesh'] = 0
new[skinned_node]['skin'] = 0
invb = np.array([np.linalg.inv(np.r_[np.c_[rot[name[j]], pos[name[j]]], [[0, 0, 0, 1]]]).T for j in joints])

at = {
    'POSITION': acc(P, 'VEC3', 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()),
    'NORMAL': acc(N, 'VEC3', 5126, 34962),
    'TEXCOORD_0': acc(UV, 'VEC2', 5126, 34962),
    'JOINTS_0': acc(J4, 'VEC4', 5121, 34962),
    'WEIGHTS_0': acc(W4, 'VEC4', 5126, 34962),
}
meshes = [{'name': 'boss_dong_nhan', 'primitives': [{'attributes': at, 'indices': acc(F, 'SCALAR', 5123, 34963), 'material': 0}]}]

hips_node_idx = idx['Hips']
hips_scale = float(pos['Hips'][1] / pos0['Hips'][1])
memo = {}


def keep(i, scale_mul=1.0):
    key = (i, round(scale_mul, 6))
    if key not in memo:
        a = old.j['accessors'][i]
        arr_data = old.arr(i).copy()
        if scale_mul != 1.0:
            arr_data = (arr_data * scale_mul).astype(np.float32)
            extra = {'min': arr_data.min(0).tolist(), 'max': arr_data.max(0).tolist()}
        else:
            extra = {q: a[q] for q in ('min', 'max', 'normalized') if q in a}
        memo[key] = acc(arr_data, a['type'], a['componentType'], **extra)
    return memo[key]


anims = []
for a in old.j['animations']:
    if a['name'] not in KEEP_ANIMS:
        continue
    # Tìm sampler dịch chuyển Hips để nhân tỉ lệ chiều cao chân Boss
    hips_trans_samplers = {ch['sampler'] for ch in a['channels'] if ch['target'].get('node') == hips_node_idx and ch['target'].get('path') == 'translation'}
    new_samplers = []
    for si, s in enumerate(a['samplers']):
        mul = hips_scale if si in hips_trans_samplers else 1.0
        new_samplers.append({**s, 'input': keep(s['input']), 'output': keep(s['output'], mul)})
    anims.append({**a, 'samplers': new_samplers})

out = {
    'asset': {
        'version': '2.0',
        'generator': 'gan_xuong_boss.py',
        'copyright': 'Boss Dong Nhan generated with AI (Tencent HY 3D) from Gemini concept art. Skeleton and base animations from Meshy (https://www.meshy.ai), CC BY 4.0',
    },
    'scene': 0,
    'scenes': old.j['scenes'],
    'nodes': new,
    'meshes': meshes,
    'skins': [{**skin, 'inverseBindMatrices': acc(invb, 'MAT4', 5126)}],
    'animations': anims,
    'materials': materials,
    'textures': [{'source': i} for i in range(len(images))],
    'images': images,
    'accessors': accs,
    'bufferViews': views,
    'buffers': [{'byteLength': size}],
}
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT, (28 + len(js) + len(data)) // 1024, 'KB')
