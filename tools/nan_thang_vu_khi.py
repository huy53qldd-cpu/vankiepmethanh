# Nắn thẳng cán vũ khí dài trong GLB đã nén, đưa trục cán về x = z = 0 để tay nắm khớp. Chạy sau tools/nen_do_vat.mjs.
# Cách chạy: python -I -X utf8 tools/nan_thang_vu_khi.py <file.glb> <cán từ mét> <cán tới mét>
# Kiếm (chuôi vốn thẳng, chỉ nghiêng cả cây): thêm chữ kiem ở cuối, chỉ nối thẳng từ đốc chuôi tới mũi.
# Trong đoạn cán: lấy tâm từng khoanh. Từ hết cán tới mũi: nối thẳng tới tâm mũi.
import json, struct, sys
import numpy as np

path, y0, y1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
b = bytearray(open(path, 'rb').read())
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
a = g['accessors'][g['meshes'][0]['primitives'][0]['attributes']['POSITION']]
at = 28 + n + g['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0)
P = np.frombuffer(bytes(b[at:at + a['count'] * 12]), np.float32).reshape(-1, 3).copy()
ys, cs = [], []
step = (y1 - y0) / 8
for k in range(8):
    s = P[(P[:, 1] >= y0 + k * step - step * .3) & (P[:, 1] < y0 + (k + 1) * step + step * .3)]
    if len(s) < 6:
        continue
    ys.append(y0 + (k + .5) * step)
    cs.append([(np.percentile(s[:, i], 3) + np.percentile(s[:, i], 97)) / 2 for i in (0, 2)])
fit = np.polyfit(ys, np.array(cs), 2 if len(ys) > 3 else 1)
Y = np.linspace(y0, y1, 12)
C = np.stack([np.polyval(fit[:, i], Y) for i in (0, 1)], 1)
tip = P[P[:, 1] > P[:, 1].max() - .02][:, [0, 2]].mean(0)
Y, C = np.r_[Y, P[:, 1].max()], np.r_[C, tip[None]]
if sys.argv[4:] == ['kiem']:
    doc = P[P[:, 1] < y1][:, [0, 2]]
    Y, C = np.r_[0, Y[-1]], np.stack([(doc.min(0) + doc.max(0)) / 2, tip])
print('lệch trước khi nắn (cm):', (np.ptp(C, axis=0) * 100).round(1))
P[:, 0] -= np.interp(P[:, 1], Y, C[:, 0]).astype(np.float32)
P[:, 2] -= np.interp(P[:, 1], Y, C[:, 1]).astype(np.float32)
b[at:at + a['count'] * 12] = P.astype(np.float32).tobytes()
a['min'], a['max'] = [[float(v) for v in f(P)] for f in (lambda p: p.min(0), lambda p: p.max(0))]
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
rest = bytes(b[20 + n:])
open(path, 'wb').write(struct.pack('<III', 0x46546c67, 2, 20 + len(j) + len(rest)) + struct.pack('<II', len(j), 0x4e4f534a) + j + rest)
