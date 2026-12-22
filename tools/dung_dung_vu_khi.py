# Xoay vũ khí cán dài trong GLB đã nén cho cán đứng thẳng, mặt dẹt của đầu vũ khí quay ra trước, đốc cán ở y = 0.
# Dùng khi Tencent dựng vũ khí nằm chéo. Chạy sau tools/nen_do_vat.mjs.
# Cách chạy: python -I -X utf8 tools/dung_dung_vu_khi.py <file.glb> <cao mấy mét> <cán từ phần> <cán tới phần> (phần: 0 là đốc, 1 là đỉnh)
import json, struct, sys
import numpy as np

path, cao, c0, c1 = sys.argv[1], *map(float, sys.argv[2:5])
b = bytearray(open(path, 'rb').read())
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
at = g['meshes'][0]['primitives'][0]['attributes']


def cho(k):
    a = g['accessors'][at[k]]
    return 28 + n + g['bufferViews'][a['bufferView']]['byteOffset'], a['count'] * 12


def doc(k):
    o, l = cho(k)
    return np.frombuffer(bytes(b[o:o + l]), np.float32).reshape(-1, 3).astype(float)


P, N = doc('POSITION'), doc('NORMAL')
C = P - P.mean(0)
truc = np.linalg.svd(C, full_matrices=False)[2][0]
truc *= 1 if truc[1] > 0 else -1
for _ in range(12):  # tâm từng khoanh cán, nối thành trục
    h = P @ truc
    h = (h - h.min()) / np.ptp(h)
    tam = []
    for k in np.linspace(c0, c1, 9)[:-1]:
        s = P[(h >= k) & (h < k + (c1 - c0) / 8)]
        if len(s) > 8:
            e = s - np.outer(s @ truc, truc)
            tam.append(np.median(e, 0) + truc * (s @ truc).mean())
    tam = np.array(tam)
    moi = np.linalg.svd(tam - tam.mean(0))[2][0]
    truc = moi * np.sign(moi @ truc)
h = P @ truc
dau = P[h > h.min() + np.ptp(h) * max(c1, .6)]
e = dau - np.outer(dau @ truc, truc)
ngang = np.linalg.svd(e - e.mean(0), full_matrices=False)[2][0]
ngang -= truc * (ngang @ truc)
ngang /= np.linalg.norm(ngang)
ngang *= 1 if ngang[0] > 0 else -1
R = np.stack([ngang, truc, np.cross(ngang, truc)])
print('trục cán', truc.round(3), 'mặt trước cũ', R[2].round(3))
P, N = P @ R.T, N @ R.T
P -= [*(tam @ R.T).mean(0)[:1], P[:, 1].min(), (tam @ R.T).mean(0)[2]]
P *= cao / P[:, 1].max()
for k, d in (('POSITION', P), ('NORMAL', N)):
    o, l = cho(k)
    b[o:o + l] = d.astype(np.float32).tobytes()
a = g['accessors'][at['POSITION']]
a['min'], a['max'] = [[float(v) for v in f(P.astype(np.float32))] for f in (lambda p: p.min(0), lambda p: p.max(0))]
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
rest = bytes(b[20 + n:])
open(path, 'wb').write(struct.pack('<III', 0x46546c67, 2, 20 + len(j) + len(rest)) + struct.pack('<II', len(j), 0x4e4f534a) + j + rest)
print('rộng, cao, sâu:', np.ptp(P, axis=0).round(2))
