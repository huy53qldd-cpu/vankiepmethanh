# Nướng bản đồ hào quang (outer glow) của một Thiên Thần Binh từ chính model của nó.
# Ra ảnh xám hai ô cạnh nhau: ô trái là quầng quanh dáng vũ khí, ô phải là quầng của phần phát sáng (tia sét, mắt ngọc...).
# Game tô màu và cho nhấp nháy, nên máy điện thoại không phải tính nhòe. Cách chạy: python tools/nuong_quang_vu_khi.py tich_diet
import io, json, struct, sys
import cv2
import numpy as np
from PIL import Image

LE = .3   # lề quanh model để quầng tan hết trước mép ảnh; model đưa về cạnh dài nhất 1,5
CAO = 512
SO_LIEU = 'src/data/hao_quang.json'
# Hai món đầu đã duyệt với mặt nạ và cỡ nhòe riêng: sang(rgb 0..1, y 0..1), he là hệ số lề và nhòe
SANG = {
    'tich_diet': lambda c, y: np.clip((c.min(-1) - .66) / .2, 0, 1) * (y > .4),
    'lac_hong_than_no': lambda c, y: np.clip((c[..., 1] - c[..., 0] - .16) / .2, 0, 1),
}
HE = {'lac_hong_than_no': 1.377}


def sang_theo(phat):
    a, b = phat['nguong']
    def f(c, y):
        l = c ** 2.2
        v = l.min(-1) if phat.get('trang') else l @ np.array(phat['w'], float)
        k = np.clip((v - a) / (b - a), 0, 1)
        return k * k * (3 - 2 * k)
    return f


def quay(x, y, z):
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return X @ Y @ Z


def doc(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
        d = {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(B, d, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    # Khối phụ không có ảnh (nhạn, dây, tấm sáng của Nhật Di): mỗi khối một màu, chép thêm thành vệt ở đáy ảnh
    q = g['meshes'][0]['primitives'][0]; t = g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
    v = g['bufferViews'][g['images'][t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))]['bufferView']]
    im = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
    P, UV, F, T = [acc(q['attributes']['POSITION']).astype(float)], [acc(q['attributes']['TEXCOORD_0']).astype(float)], [acc(q['indices']).reshape(-1, 3).astype(int)], np.asarray(im) / 255.
    phu = g['meshes'][1:]
    if phu:
        H = T.shape[0]; T = np.concatenate([T, np.zeros((8 * len(phu), *T.shape[1:]))])
    for i, m in enumerate(phu):
        k = m['primitives'][0]; vl = g['materials'][k['material']]
        mau = np.array(vl['emissiveFactor'] if any(vl.get('emissiveFactor', [0])) else vl['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1])[:3])
        T[H + 8 * i:H + 8 * i + 8] = np.clip(mau, 0, 1) ** (1 / 2.2) * (m['name'] != 'day')  # dây san sát, tỏa quầng thì che mất mặt gỗ
        p = acc(k['attributes']['POSITION']).astype(float)
        F.append(acc(k['indices']).reshape(-1, 3).astype(int) + sum(map(len, P))); P.append(p)
        UV.append(np.tile([.5, (H + 8 * i + 4) / H], (len(p), 1)))
    return np.concatenate(P), np.concatenate(UV), np.concatenate(F), T


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ten = sys.argv[1]
    so = json.load(open(SO_LIEU, encoding='utf-8')); mon = so[ten]; cao = mon['cao']; he = HE.get(ten, 1)
    P, UV, F, T = doc(f'src/assets/thien-than-binh/ttb_{ten}.glb')
    if 'xoay' in mon: P = P @ quay(*mon['xoay']).T
    lo, hi = P.min(0), P.max(0)
    P = (P - (lo + hi) / 2) * cao / (hi - lo).max()
    # Xếp hai thanh giống batCheo trong WeaponCarousel3D.js. Mục phi (nhiều cây đang bay) chỉ nướng một cây, game gắn quầng vào từng cây
    ban = [P]
    if 'cheo' in mon:
        x = mon['cheo']; ban = []
        for ben in (1, -1):
            q = (P + [0, (.5 - x['cao']) * cao, 0]) @ quay(0, 0 if ben > 0 else np.pi, 0).T
            ban.append(q @ quay(0, 0, -ben * x['goc']).T + [0, 0, ben * .035])
    F = np.concatenate([F + i * len(P) for i in range(len(ban))]); UV = np.concatenate([UV] * len(ban)); P = np.concatenate(ban)
    hi = np.abs(P).max(0); lo = -hi; c = np.zeros(3)   # tâm ảnh trùng gốc của món
    ti = 1.5 / (hi - lo).max(); P = P * ti; hi = hi * ti; lo = -hi; LE *= he
    h = hi[1] - lo[1] + 2 * LE; w = hi[0] - lo[0] + 2 * LE
    s = CAO / h; W = int(round(w * s / 2) * 2)
    X = np.stack([(P[:, 0] - c[0]) * s + W / 2, CAO / 2 - (P[:, 1] - c[1]) * s, P[:, 2]], 1)
    Z = np.full((CAO, W), -1e9); M = np.zeros((CAO, W, 3)); H = T.shape[1]
    for f in F:
        a, b, d = X[f]
        x0, x1, y0, y1 = int(min(a[0], b[0], d[0])), int(max(a[0], b[0], d[0])) + 1, int(min(a[1], b[1], d[1])), int(max(a[1], b[1], d[1])) + 1
        D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
        if abs(D) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        v = ((gx - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (gy - a[1])) / D; q = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / D; u = 1 - v - q
        z = u * a[2] + v * b[2] + q * d[2]; uv = u[..., None] * UV[f[0]] + v[..., None] * UV[f[1]] + q[..., None] * UV[f[2]]
        k = (u >= -1e-6) & (v >= -1e-6) & (q >= -1e-6) & (z > Z[y0:y1 + 1, x0:x1 + 1])
        Z[y0:y1 + 1, x0:x1 + 1][k] = z[k]
        M[y0:y1 + 1, x0:x1 + 1][k] = T[np.clip((uv[..., 1] * H).astype(int), 0, len(T) - 1), np.clip((uv[..., 0] * H).astype(int), 0, H - 1)][k]
    dang = (Z > -1e8).astype(np.float32)
    y = (1 - (np.arange(CAO) - LE * s) / (CAO - 2 * LE * s))[:, None]
    sang = (SANG.get(ten, sang_theo(mon['phat']))(M, y) * dang).astype(np.float32)
    nho = lambda a, k: cv2.GaussianBlur(a, (0, 0), k * s * he)
    quang = .55 * nho(dang, .02) + .5 * nho(dang, .05) + .45 * nho(dang, .1)
    set_ = np.clip(1.3 * nho(sang, .006) + 2.2 * nho(sang, .02) + 2.8 * nho(sang, .055), 0, 1.2) / 1.2
    mep = np.minimum.reduce(np.meshgrid(np.minimum(np.arange(W), W - 1 - np.arange(W)), np.minimum(np.arange(CAO), CAO - 1 - np.arange(CAO))))
    mep = np.clip(mep / (LE * s * .35), 0, 1)
    ra = np.hstack([np.clip(quang / 1.5, 0, 1) * mep, set_ * mep])
    Image.fromarray((ra * 255).astype(np.uint8)).save(f'src/assets/thien-than-binh/hq_{ten}.webp', quality=88, method=6)
    mon['kho'] = [round(w / ti / cao, 4), round(h / ti / cao, 4)]   # phần của cỡ món
    dong = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in so.items()]
    open(SO_LIEU, 'w', encoding='utf-8', newline='\n').write('{\n' + ',\n'.join(dong) + '\n}\n')
    print(ten, 'kho', mon['kho'], ra.shape)
