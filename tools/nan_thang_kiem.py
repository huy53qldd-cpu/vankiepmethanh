# Nắn thẳng món vũ khí bị cong (model AI dựng ra có cán lệch lưỡi): cán và lưỡi về cùng một trục đứng x = 0, z = 0.
# Cách chạy: python tools/nan_thang_kiem.py <file.glb> <cán từ> <cán tới> <lưỡi từ> <lưỡi tới> <chỗ nối>   (phần của chiều cao, 0 là đáy)
# Sửa thẳng trên file đã nén bằng nen_do_vat.mjs. Chạy lại lần nữa không làm hỏng thêm, chỉ in ra góc lệch còn lại.
import json, struct, sys
import numpy as np


def mo(p):
    b = bytearray(open(p, 'rb').read())
    n = struct.unpack('<I', b[12:16])[0]
    return b, json.loads(b[20:20 + n]), 28 + n


def lay(b, g, d0, i):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    assert a['componentType'] == 5126 and v.get('byteStride', 12) == 12, 'chỉ đọc tọa độ float32 xếp liền'
    return np.frombuffer(b, np.float32, a['count'] * 3, d0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 3), a


def truc(P, tu, toi, H, y0):
    """Đường giữa của một đoạn: trung điểm bề ngang theo từng lát, rồi kẻ thẳng."""
    ys, ms = [], []
    for k in range(10):
        a, b = (y0 + H * (tu + (toi - tu) * t / 10) for t in (k, k + 1))
        q = P[(P[:, 1] >= a) & (P[:, 1] <= b)]
        if len(q) > 5:
            ys.append(q[:, 1].mean()); ms.append((q.min(0) + q.max(0))[[0, 2]] / 2)
    return np.polyfit(ys, np.array(ms), 1)  # [[dốc x, dốc z], [gốc x, gốc z]]


def goc(c, l):
    a, b = (np.array([t[0][0], 1, t[0][1]]) for t in (c, l))
    return np.degrees(np.arccos(a @ b / np.linalg.norm(a) / np.linalg.norm(b)))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    f = sys.argv[1]
    c0, c1, l0, l1 = map(float, sys.argv[2:6])
    ym = float(sys.argv[6])
    b, g, d0 = mo(f)
    at = g['meshes'][0]['primitives'][0]['attributes']
    P, acc = lay(b, g, d0, at['POSITION'])
    y0 = float(P[:, 1].min()); H = float(np.ptp(P[:, 1]))
    can, luoi = truc(P, c0, c1, H, y0), truc(P, l0, l1, H, y0)
    noi = lambda t, y: t[0] * y + t[1]
    ym = y0 + H * ym
    print('trước: cán lệch lưỡi %.2f độ, chỗ nối lệch %.1f mm' % (goc(can, luoi), 1000 * np.linalg.norm(noi(can, ym) - noi(luoi, ym))))
    Q = P.astype(float).copy()
    # cán theo trục cán, lưỡi và chắn tay theo trục lưỡi, chuyển dần ở cổ cán
    t = np.clip((Q[:, 1] - (ym - H * .012)) / (H * .024), 0, 1)
    t = (t * t * (3 - 2 * t))[:, None]
    doc = can[0] * (1 - t) + luoi[0] * t
    Q[:, [0, 2]] -= (Q[:, 1:2] * can[0] + can[1]) * (1 - t) + (Q[:, 1:2] * luoi[0] + luoi[1]) * t
    Q[:, 1] += (P[:, [0, 2]] * doc).sum(1)  # góc nhỏ: bù chiều cao để không bị xô lệch
    Q[:, 1] -= Q[:, 1].min() - y0
    if 'NORMAL' in at:
        N, _ = lay(b, g, d0, at['NORMAL'])
        M = N.astype(float).copy()
        M[:, [0, 2]] -= M[:, 1:2] * doc
        M[:, 1] += (N[:, [0, 2]] * doc).sum(1)
        N[:] = M / np.linalg.norm(M, axis=1, keepdims=True).clip(1e-9)
    P[:] = Q
    acc['min'], acc['max'] = P.min(0).tolist(), P.max(0).tolist()
    can, luoi = truc(P, c0, c1, H, y0), truc(P, l0, l1, H, y0)
    print('sau: cán lệch lưỡi %.2f độ, chỗ nối lệch %.1f mm' % (goc(can, luoi), 1000 * np.linalg.norm(noi(can, ym) - noi(luoi, ym))))
    j = json.dumps(g, ensure_ascii=False, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    bin_ = b[d0 - 8:]
    ra = b'JSON'.join([struct.pack('<I', len(j)), b'']) + j + bytes(bin_)
    open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + len(ra)) + ra)
