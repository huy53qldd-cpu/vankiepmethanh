# Hạ sống mũi/chóp mũi cho nhân vật Nam hiện tại (nhan_vat_do_mac.glb) và gắn xương + 9 động tác + đồ mặc MU
# cho model 3D nhân vật Nữ (tạo bằng Tencent HY 3D), xuất ra src/assets/do-mac/nhan_vat_nu_do_mac.glb.
# Cách chạy: python -I -X utf8 tools/gan_nhan_vat_nu.py <file_nu_goc.glb>
import io, json, os, struct, subprocess, sys, tempfile

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.sparse.linalg import splu

SRC_NU = sys.argv[1]
MALE_GLB = 'src/assets/do-mac/nhan_vat_do_mac.glb'
BASE_RIG = 'src/assets/nhan_vat.glb'
OUT_NU = 'src/assets/do-mac/nhan_vat_nu_do_mac.glb'

Image.MAX_IMAGE_PIXELS = 100_000_000
TYPE = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
DIM = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j, self.bin = json.loads(b[20:20 + n]), bytearray(b[28 + n:])

    def arr(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        k = DIM[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        r = np.frombuffer(self.bin, TYPE[a['componentType']], a['count'] * k, off).copy()
        return r.reshape(-1, k) if k > 1 else r

    def raw_view(self, view_idx):
        v = self.j['bufferViews'][view_idx]
        at = v.get('byteOffset', 0)
        return bytes(self.bin[at:at + v['byteLength']])

    def jpg(self, tex, size, quality):
        v = self.j['bufferViews'][self.j['images'][self.j['textures'][tex['index']]['source']]['bufferView']]
        at = v.get('byteOffset', 0)
        out = io.BytesIO()
        Image.open(io.BytesIO(self.bin[at:at + v['byteLength']])).convert('RGB').resize((size, size), Image.LANCZOS).save(out, 'JPEG', quality=quality)
        return out.getvalue()


def recompute_normals(P, F):
    V, inv = np.unique(P.round(5), axis=0, return_inverse=True)
    inv = inv.ravel()
    FW = inv[F]
    vN = np.zeros_like(V)
    fn = np.cross(V[FW[:, 1]] - V[FW[:, 0]], V[FW[:, 2]] - V[FW[:, 0]])
    for k in range(3):
        np.add.at(vN, FW[:, k], fn)
    vN /= np.linalg.norm(vN, axis=1, keepdims=True) + 1e-12
    return vN[inv].astype(np.float32)


def lower_nose(P, N, F, y_lo, y_hi, z_lo, z_hi, x_half=0.024, pull_tip=0.52, pull_bridge=0.64):
    P2 = P.copy()
    u = (P2[:, 1] - y_lo) / (y_hi - y_lo)
    mask = (u > 0) & (u < 1) & (np.abs(P2[:, 0]) < x_half) & (P2[:, 2] > 0.05)
    idx = np.where(mask)[0]
    uu = u[idx]
    xx = np.abs(P2[idx, 0]) / x_half
    z_ref = z_lo + (z_hi - z_lo) * uu
    dz = np.maximum(0.0, P2[idx, 2] - z_ref)
    wx = np.cos(xx * np.pi * 0.5) ** 1.5
    wy = (np.sin(np.pi * uu) ** 0.58) * (pull_tip + (pull_bridge - pull_tip) * uu)
    P2[idx, 2] -= dz * wx * wy
    # Chỉ cập nhật pháp tuyến vùng mặt quanh mũi để giữ nguyên phần thân còn lại
    N2 = N.copy()
    N_all = recompute_normals(P2, F)
    near_face = (P2[:, 1] > y_lo - 0.015) & (P2[:, 1] < y_hi + 0.015) & (np.abs(P2[:, 0]) < x_half + 0.012) & (P2[:, 2] > 0.04)
    N2[near_face] = N_all[near_face]
    return P2, N2


def bell(val, center, radius):
    u = np.clip(1.0 - np.abs(val - center) / radius, 0.0, 1.0)
    return 0.5 - 0.5 * np.cos(np.pi * u)


def smooth01(x):
    t = np.clip(x, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def sculpt_feminine_s_curve(P, N, F):
    """Nắn mượt đường cong chữ S phụ nữ Việt (vai xuôi thon, khuôn ngực thanh nhã, eo thắt đáy lưng ong,
    hông và vòng 3 nở mềm, chân thon) mà giữ nguyên 100% đầu/mặt, cẳng tay/bàn tay đeo giáp và bàn chân."""
    P2 = P.copy()
    y = P2[:, 1]
    ax = np.abs(P2[:, 0])

    # Mặt nạ thân (tắt hẳn từ |x| >= 0.265 để cẳng tay và bàn tay giữ nguyên tuyệt đối)
    w_torso = smooth01((0.265 - ax) / 0.065)

    # 1. Vai xuôi và mảnh mai hơn (y quanh 1.435, tắt trước khuỷu tay |x| = 0.285)
    w_sh = bell(y, 1.435, 0.115) * smooth01((0.285 - ax) / 0.060)
    P2[:, 0] *= 1.0 - 0.095 * w_sh
    P2[:, 1] -= 0.011 * w_sh * smooth01((ax - 0.07) / 0.13)

    # 2. Chiết gọn vòng eo săn chắc vừa phải (y quanh 1.13)
    bw = bell(y, 1.130, 0.145) * w_torso
    P2[:, 0] *= 1.0 - 0.125 * bw
    P2[:, 2] -= 0.016 * bw * smooth01(P2[:, 2] / 0.10)
    bw_back = bell(y, 1.145, 0.145) * w_torso * smooth01(-P2[:, 2] / 0.08)
    P2[:, 2] += 0.012 * bw_back

    # 3. Ngực gọn gàng săn chắc đúng dáng nữ võ sĩ trẻ (chỉ tạo nét nhẹ 0.6 cm, không phồng to)
    by_bust = bell(y, 1.308, 0.105) * w_torso
    bx_bust = np.maximum(bell(ax, 0.062, 0.088), bell(P2[:, 0], 0.0, 0.125) * 0.5)
    b_push = by_bust * bx_bust * smooth01((P2[:, 2] - 0.02) / 0.08)
    P2[:, 2] += 0.006 * b_push
    P2[:, 1] += 0.002 * b_push

    # 4. Đường hông và vòng 3 thon gọn tự nhiên (y quanh 0.935)
    bh = bell(y, 0.945, 0.130) * w_torso
    P2[:, 0] *= 1.0 + 0.045 * bh
    bg_y = bell(y, 0.915, 0.120) * w_torso
    bg_x = np.maximum(bell(ax, 0.076, 0.110), bell(P2[:, 0], 0.0, 0.140) * 0.65)
    g_push = bg_y * bg_x * smooth01((-P2[:, 2] - 0.02) / 0.08)
    P2[:, 2] -= 0.012 * g_push
    P2[:, 1] += 0.002 * g_push

    # 5. Làm thon nhẹ ống quần và bắp chân (y từ 0.16 đến 0.80, không chạm cổ chân/bàn chân dưới 0.14)
    w_leg = smooth01((y - 0.14) / 0.08) * smooth01((0.82 - y) / 0.08) * (ax < 0.28)
    leg_cx = np.sign(P2[:, 0]) * (0.105 + (0.185 - 0.105) * np.clip((0.88 - y) / 0.78, 0.0, 1.0))
    P2[:, 0] = leg_cx + (P2[:, 0] - leg_cx) * (1.0 - 0.075 * w_leg)
    P2[:, 2] *= 1.0 - 0.065 * w_leg

    # Cập nhật pháp tuyến mượt cho vùng thân và chân (giữ nguyên pháp tuyến đầu/mặt và bàn tay)
    N2 = N.copy()
    N_all = recompute_normals(P2, F)
    touched = (y > 0.13) & (y < 1.535) & (ax < 0.295)
    N2[touched] = N_all[touched]
    return P2, N2


# ========== 1. HẠ MŨI NHÂN VẬT NAM HIỆN TẠI ==========
male = Glb(MALE_GLB)
mp = male.j['meshes'][0]['primitives'][0]
Pm = male.arr(mp['attributes']['POSITION'])
Nm = male.arr(mp['attributes']['NORMAL'])
Fm = male.arr(mp['indices']).reshape(-1, 3).astype(int)
nose_peak_m = Pm[(Pm[:, 1] > 1.64) & (Pm[:, 1] < 1.68) & (np.abs(Pm[:, 0]) < 0.015), 2].max()
if nose_peak_m > 0.153:
    Pm2, Nm2 = lower_nose(Pm, Nm, Fm, y_lo=1.630, y_hi=1.714, z_lo=0.129, z_hi=0.126, x_half=0.024, pull_tip=0.48, pull_bridge=0.60)
    for attr_name, arr_val in (('POSITION', Pm2), ('NORMAL', Nm2)):
        ai = mp['attributes'][attr_name]
        acc_m = male.j['accessors'][ai]
        bv_m = male.j['bufferViews'][acc_m['bufferView']]
        off = bv_m.get('byteOffset', 0) + acc_m.get('byteOffset', 0)
        raw = arr_val.astype(np.float32).tobytes()
        male.bin[off:off + len(raw)] = raw
        if attr_name == 'POSITION':
            acc_m['min'] = Pm2.min(0).astype(float).tolist()
            acc_m['max'] = Pm2.max(0).astype(float).tolist()
    js_m = json.dumps(male.j, separators=(',', ':')).encode()
    js_m += b' ' * (-len(js_m) % 4)
    b_m = bytes(male.bin)
    open(MALE_GLB, 'wb').write(
        struct.pack('<4sIIII', b'glTF', 2, 28 + len(js_m) + len(b_m), len(js_m), 0x4E4F534A)
        + js_m
        + struct.pack('<II', len(b_m), 0x004E4942)
        + b_m
    )
    new_peak_m = Pm2[(Pm2[:, 1] > 1.64) & (Pm2[:, 1] < 1.68) & (np.abs(Pm2[:, 0]) < 0.015), 2].max()
    print(f'Da ha mui NAM: z_max {nose_peak_m:.4f} -> {new_peak_m:.4f}')
else:
    print(f'Mui NAM da o muc thap ({nose_peak_m:.4f}), giu nguyen.')


# ========== 2. ĐỌC MODEL NỮ, HẠ MŨI & GIẢM MẶT ==========
body = Glb(SRC_NU)
bp = body.j['meshes'][0]['primitives'][0]
up = lambda a: np.c_[a[:, 0], -a[:, 2], a[:, 1]].astype(np.float32)
P, N, UV = up(body.arr(bp['attributes']['POSITION'])), up(body.arr(bp['attributes']['NORMAL'])), body.arr(bp['attributes']['TEXCOORD_0'])
F_raw = body.arr(bp['indices']).astype(np.uint32)

P[:, 1] -= P[:, 1].min()
HEIGHT = 1.90
P *= HEIGHT / P[:, 1].max()
P[:, 2] += 0.0151  # cổ chân trùng trục với bộ xương gốc để bàn chân không trượt

F = F_raw.reshape(-1, 3).astype(int)
nose_peak_f = P[(P[:, 1] > 1.61) & (P[:, 1] < 1.65) & (np.abs(P[:, 0]) < 0.015), 2].max()
P, N = lower_nose(P, N, F, y_lo=1.598, y_hi=1.692, z_lo=0.122, z_hi=0.120, x_half=0.024, pull_tip=0.54, pull_bridge=0.66)
new_peak_f = P[(P[:, 1] > 1.61) & (P[:, 1] < 1.65) & (np.abs(P[:, 0]) < 0.015), 2].max()
print(f'Da ha mui NU: z_max {nose_peak_f:.4f} -> {new_peak_f:.4f}')
P, N = sculpt_feminine_s_curve(P, N, F)
print('Da nan duong cong chu S (vai thon, nguc thanh nha, eo that day lung ong, hong va vong 3 mem mai).')

with tempfile.TemporaryDirectory() as tmp:
    vao, ra = os.path.join(tmp, 'vao.bin'), os.path.join(tmp, 'ra.bin')
    open(vao, 'wb').write(P.tobytes() + N.tobytes() + UV.tobytes() + F_raw.tobytes())
    subprocess.run(['node', 'tools/giam_mat.mjs', vao, ra, str(len(P)), '14000'], check=True)
    Fs = np.fromfile(ra, np.uint32).reshape(-1, 3).astype(int)


def compact(Fc, *arrays):
    used, inv = np.unique(Fc, return_inverse=True)
    return [inv.reshape(-1, 3)] + [a[used] for a in arrays]


# ========== 3. NẮN BỘ XƯƠNG & TÍNH DA BÁM XƯƠNG ==========
old = Glb(BASE_RIG)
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

L = {
    'LeftShoulder': (0.046, 1.484, -0.010), 'LeftArm': (0.164, 1.446, -0.015),
    'LeftForeArm': (0.350, 1.245, -0.020), 'LeftHand': (0.515, 1.055, 0.085),
    'LeftHandIndex1': (0.585, 1.000, 0.138), 'LeftHandIndex2': (0.618, 0.960, 0.136), 'LeftHandIndex3': (0.642, 0.922, 0.131),
    'LeftHandMiddle1': (0.590, 1.005, 0.088), 'LeftHandMiddle2': (0.625, 0.962, 0.088), 'LeftHandMiddle3': (0.650, 0.922, 0.088),
    'LeftHandThumb1': (0.525, 1.010, 0.132), 'LeftHandThumb2': (0.535, 0.972, 0.158), 'LeftHandThumb3': (0.544, 0.942, 0.173),
    'LeftUpLeg': (0.098, 0.940, 0.010), 'LeftLeg': (0.143, 0.500, -0.006),
    'LeftFoot': (0.194, 0.098, -0.018), 'LeftToeBase': (0.220, 0.030, 0.105),
}
pos = {n: p.copy() for n, p in pos0.items()}
for n in ('Hips', 'Spine', 'Spine1', 'Spine2'):
    pos[n][2] = 0.012
pos['Neck'] = np.array([0, 1.565, 0.005])
pos['Bone_011'] = np.array([0, 1.610, 0.018])
pos['Head'] = np.array([0, 1.655, 0.030])
for n, p in L.items():
    pos[n] = np.array(p, float)
    pos[n.replace('Left', 'Right')] = np.array(p) * [-1, 1, 1]


def centre(n, a, b, r):
    d = pos[b] - pos[a]
    d /= np.linalg.norm(d)
    q = P - pos[n]
    t = q @ d
    near = (np.abs(t) < 0.016) & (np.linalg.norm(q, axis=1) < r)
    if near.sum() < 8:
        return
    c = q[near] - np.outer(t[near], d)
    move = (c.min(0) + c.max(0)) / 2
    move -= d * (move @ d)
    pos[n] = pos[n] + move


for s in ('Left', 'Right'):
    centre(s + 'ForeArm', s + 'Arm', s + 'Hand', 0.09)
    centre(s + 'Hand', s + 'ForeArm', s + 'Hand', 0.06)
    centre(s + 'Leg', s + 'UpLeg', s + 'Foot', 0.14)
    centre(s + 'Foot', s + 'Leg', s + 'Foot', 0.09)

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
    ('Head', pos['Head'] + [0, 0.02, 0], np.array([0, 1.84, 0.030])),
]
for s in ('Left', 'Right'):
    bones += [(s + a, pos[s + a], pos[s + b]) for a, b in [('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')]]
    bones += [(s + 'ToeBase', pos[s + 'ToeBase'], tip(s + 'Foot', s + 'ToeBase', 0.45))]
    bones += [(s + 'Hand', pos[s + 'Hand'], (pos[s + 'HandIndex1'] + pos[s + 'HandMiddle1']) / 2)]
    for f, dz in (('Index', 0.013), ('Index', -0.013), ('Middle', 0.013), ('Middle', -0.016)):
        o = np.array([0, 0, dz])
        a, b, c = (pos[f'{s}Hand{f}{i}'] + o for i in (1, 2, 3))
        bones += [(f'{s}Hand{f}1', a, b), (f'{s}Hand{f}2', b, c), (f'{s}Hand{f}3', c, c + (c - b) * 0.9)]
    a, b, c = (pos[f'{s}HandThumb{i}'] for i in (1, 2, 3))
    bones += [(f'{s}HandThumb1', a, b), (f'{s}HandThumb2', b, c), (f'{s}HandThumb3', c, c + (c - b) * 0.8)]

V, weld = np.unique(P.round(6), axis=0, return_inverse=True)
weld = weld.ravel()
FW = weld[F]
nv = len(V)
dist = []
for _, a, b in bones:
    t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    dist.append(np.linalg.norm(V - a - t[:, None] * (b - a), axis=1))
dist = np.array(dist).T
for j, (b_name, _, _) in enumerate(bones):
    if b_name.startswith('Left'):
        dist[V[:, 0] < -0.005, j] += 1
    if b_name.startswith('Right'):
        dist[V[:, 0] > 0.005, j] += 1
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
A_mat = sp.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (nv, nv)).tocsr()
Lap = sp.diags(np.asarray(A_mat.sum(1)).ravel()) - A_mat
heat = area / np.maximum(dist[np.arange(nv), best], 0.008) ** 2
solve = splu((Lap + sp.diags(heat)).tocsc())
jid = {name[j]: i for i, j in enumerate(joints)}
W = np.zeros((nv, len(joints)))
for j in np.unique(best):
    W[:, jid[bones[j][0]]] += solve.solve(heat * (best == j))
W = np.clip(W, 0, None)

exec(open('tools/nach_ao.py', encoding='utf-8').read())
W = sleeve(V, W, [name[j] for j in joints])

# Khóa cứng đầu từ quai hàm trở lên + hai lọn tóc mai hai bên thái dương (trên cổ áo y > 1.522) để quay đầu không méo mặt hay giật cổ áo
jaw = 1.56 + (0.12 - V[:, 2]) * 0.52
h_face = np.clip((V[:, 1] - jaw + 0.035) / 0.035, 0, 1) * (np.abs(V[:, 0]) < 0.15)
h_locks = smooth01((V[:, 1] - 1.522) / 0.025) * smooth01((np.abs(V[:, 0]) - 0.060) / 0.012) * smooth01((0.130 - np.abs(V[:, 0])) / 0.020)
h = np.maximum(h_face, h_locks)[:, None]
W = W / W.sum(1, keepdims=True) * (1 - h)
W[:, jid['Head']] += h[:, 0]

top = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top, 1)
w4 /= w4.sum(1, keepdims=True)
J4, W4 = top[weld].astype(np.uint8), w4[weld].astype(np.float32)

# Búi tóc xếp cuối danh sách mặt để ẩn khi đội mũ
BUN = 1.79
bun = (P[Fs][:, :, 1] > BUN).any(1)
Fs = np.r_[Fs[~bun], Fs[bun]]
Fb, Pb, Nb, Ub, Jb, Wb = compact(Fs, P, N, UV, J4, W4)
print('than nu:', len(Fb), 'mat,', len(Pb), 'dinh, bui toc', int(bun.sum()), 'mat')

# ========== 4. GHI GLB NỮ KÈM MŨ & GIÁP TAY TỪ NHÂN VẬT NAM ==========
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


def prim(Fp, Pp, Np, UVp, mat, skinned=None):
    at = {
        'POSITION': acc(Pp, 'VEC3', 5126, 34962, min=Pp.min(0).tolist(), max=Pp.max(0).tolist()),
        'NORMAL': acc(Np, 'VEC3', 5126, 34962),
        'TEXCOORD_0': acc(UVp, 'VEC2', 5126, 34962),
    }
    if skinned:
        at |= {'JOINTS_0': acc(skinned[0], 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(skinned[1], 'VEC4', 5126, 34962)}
    return {'attributes': at, 'indices': acc(Fp, 'SCALAR', 5123, 34963), 'material': mat}


images, materials = [], []


def material_from_glb(label, g, size_c, size_n, rough, double=False):
    m = g.j['materials'][0]
    i = len(images)
    for tex, s, q in ((m['pbrMetallicRoughness']['baseColorTexture'], size_c, 88), (m['normalTexture'], size_n, 85)):
        images.append({'mimeType': 'image/jpeg', 'bufferView': view(g.jpg(tex, s, q))})
    materials.append({
        'name': label,
        'doubleSided': double,
        'normalTexture': {'index': i + 1},
        'pbrMetallicRoughness': {'baseColorTexture': {'index': i}, 'metallicFactor': 0, 'roughnessFactor': rough},
    })
    return len(materials) - 1


def copy_armor_piece(piece_mesh_idx, label, rough=0.5):
    mp_a = male.j['meshes'][piece_mesh_idx]['primitives'][0]
    Pa = male.arr(mp_a['attributes']['POSITION'])
    Na = male.arr(mp_a['attributes']['NORMAL'])
    UVa = male.arr(mp_a['attributes']['TEXCOORD_0'])
    Fa = male.arr(mp_a['indices']).reshape(-1, 3)
    mat_a = male.j['materials'][mp_a['material']]
    i = len(images)
    for t_info in (mat_a['pbrMetallicRoughness']['baseColorTexture'], mat_a['normalTexture']):
        img_obj = male.j['images'][male.j['textures'][t_info['index']]['source']]
        images.append({'mimeType': img_obj.get('mimeType', 'image/jpeg'), 'bufferView': view(male.raw_view(img_obj['bufferView']))})
    materials.append({
        'name': label,
        'doubleSided': mat_a.get('doubleSided', False),
        'normalTexture': {'index': i + 1},
        'pbrMetallicRoughness': {'baseColorTexture': {'index': i}, 'metallicFactor': 0, 'roughnessFactor': rough},
    })
    return prim(Fa, Pa, Na, UVa, len(materials) - 1)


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


new_nodes = []
for i, o in enumerate(nodes):
    o = dict(o)
    if name[i] in pos:
        up_name = name[parent[i]]
        Rp, tp = (rot[up_name], pos[up_name]) if up_name in pos else (np.eye(3), np.zeros(3))
        o.pop('scale', None)
        o['rotation'] = [float(v) for v in quat(Rp.T @ rot[name[i]])]
        o['translation'] = [float(v) for v in Rp.T @ (pos[name[i]] - tp)]
    new_nodes.append(o)

inv = np.array([np.linalg.inv(np.r_[np.c_[rot[name[j]], pos[name[j]]], [[0, 0, 0, 1]]]).T for j in joints])
meshes = [{
    'name': 'than',
    'extras': {'khongBuiToc': int((~bun).sum()) * 3},
    'primitives': [prim(Fb, Pb, Nb, Ub, material_from_glb('da', body, 1024, 1024, 0.75), (Jb, Wb))],
}]


def wear(label, mesh_id, bone_name, R, t, s, mirror=False):
    Rb = rot[bone_name]
    M = np.diag([-1, 1, 1]) if mirror else np.eye(3)
    L3 = Rb.T @ R
    new_nodes.append({
        'name': label,
        'mesh': mesh_id,
        'rotation': [float(v) for v in quat(L3)],
        'translation': [float(v) for v in Rb.T @ (t - pos[bone_name])],
        'scale': [float(np.broadcast_to(s, 3)[i] * M[i, i]) for i in range(3)],
    })
    o = new_nodes[idx[bone_name]]
    o['children'] = o.get('children', []) + [len(new_nodes) - 1]


# Mũ & giáp tay khớp đầu và cẳng tay nữ
meshes.append({'name': 'mu', 'primitives': [copy_armor_piece(1, 'mu')]})
wear('mu', len(meshes) - 1, 'Head', np.eye(3), np.array([0, 1.585, 0.015]), 0.455)

meshes.append({'name': 'giap_tay', 'primitives': [copy_armor_piece(2, 'giap_tay')]})
TAY_TO, TAY_XA, TAY_LECH = [0.285, 0.195, 0.285], 0.02, 0.011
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
    'asset': {'version': '2.0', 'generator': 'gan_nhan_vat_nu.py', 'copyright': 'Body and armour generated with AI (Tencent HY 3D). Skeleton and animations made with Meshy (https://www.meshy.ai), CC BY 4.0'},
    'scene': 0, 'scenes': old.j['scenes'], 'nodes': new_nodes, 'meshes': meshes,
    'skins': [{**skin, 'inverseBindMatrices': acc(inv, 'MAT4', 5126)}], 'animations': anims, 'materials': materials,
    'textures': [{'source': i} for i in range(len(images))], 'images': images,
    'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': size}],
}
js = json.dumps(out, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
data = b''.join(chunks)
open(OUT_NU, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(data), len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data)
print(OUT_NU, (28 + len(js) + len(data)) // 1024, 'KB')
