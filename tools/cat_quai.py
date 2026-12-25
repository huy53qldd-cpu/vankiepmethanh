# Cắt tranh quái Gemini (nền xám phẳng, hai con cạnh nhau) thành tấm 2.5D.
# nguon-hinh/quai/<số map>.webp -> src/assets/quai-2d/m<map>_<mã>.webp và cỡ đứng trong src/data/quai_tam.json
# Chạy từ thư mục dự án: python -I -X utf8 tools/cat_quai.py [số map ...]
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT, CANH = 'nguon-hinh/quai/', 'src/assets/quai-2d/', 512
Q = eval(re.search(r'^Q = (\{.*?^\})', open('tools/quai_31_50.py', encoding='utf8').read(), re.S | re.M)[1])
# Bay lơ lửng (độ cao m), nặng; còn lại: thú bộ, đánh xa đứng đất
BAY = {'qua_da': .5, 've_dong': .5, 'hong_hoang': .5, 'than_lan_bay': .55, 'ngai_den': .5, 'chuong_doi': .55, 'dieu_giay': .55, 'muc_nang': .3}
NANG = {'oc_guong', 'te_giac_lua', 'bo_tot', 'gau_nui', 'hu_dong', 'heo_vang', 'moi_quy', 'am_binh_dau', 'hoa_ngai'}
RAN = {'chinh_gai', 'dong_cat', 'ky_giong_lua'}
BOSS = {'B1': ('boss_chu_tuoc', 'boss_xa_vuong'), 'B2': ('boss_thien_linh_cai', 'boss_cao_bien'),
        'B3': ('boss_da_tai_meo', 'boss_ruong_xa'), 'B4': ('boss_moc_tinh', 'boss_than_cong'), 'B5': ('boss_dai_bang', 'boss_cua_san_ho'),
        'B6': ('boss_voi_gach', 'boss_sau_cat'), 'B7': ('boss_vuon_rung', 'boss_ran_bien'), 'B8': ('boss_sau_nam_cheo', 'boss_than_bun'),
        'B9': ('boss_ca_tra_dau', 'boss_vang_oc_eo'), 'B10': ('boss_ngai_mau', 'boss_ret_den')}
# Nhìn sang phải trong tranh thì ghi vào đây (mặc định nhìn trái)
PHAI = {'sau_nam_cheo', 'ca_tra_dau', 'chuot_cong', 'bo_tot', 'te_giac_lua', 'am_binh_dau', 'ca_mao_tien', 'dong_cat'}
DIEN = {'binh': 3.6, 'xa': 3.3, 'nang': 4.2}  # diện tích tấm (m2): giữ các con to ngang nhau dù dáng cao hay dài


def tach(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    goc = np.median(np.concatenate([im[:20].reshape(-1, 3), im[-20:].reshape(-1, 3), im[:, :14].reshape(-1, 3)]), 0)
    nen = np.abs(im - goc).max(2) < 16
    w = nd.gaussian_filter(nen[::8, ::8].astype(np.float32), 5)
    B = np.dstack([np.where(w > .02, nd.gaussian_filter(im[::8, ::8, k] * nen[::8, ::8], 5) / np.maximum(w, 1e-3), goc[k]) for k in range(3)])
    B = np.dstack([np.asarray(Image.fromarray(B[..., k].astype(np.float32)).resize((W, H), Image.BILINEAR)) for k in range(3)])
    lech = np.sqrt(((im - B) ** 2).sum(2))
    a = np.clip((lech - 14) / 26, 0, 1)
    thung = a < .3
    lab, n = nd.label(thung)
    ids = np.arange(1, n + 1)
    size, phang = nd.sum(thung, lab, ids), nd.mean((lech < 6).astype(np.float32), lab, ids)
    mep = np.zeros(n + 1, bool)
    mep[np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))] = True
    la_nen = np.concatenate([[False], mep[1:] | ((size > 90) & (phang > .42))])[lab]
    # Quầng sáng mờ quanh mắt, lửa: vùng màu chuyển êm nối với nền là nền
    doc = np.sqrt(sum(nd.gaussian_gradient_magnitude(im[..., k], 1.6) ** 2 for k in range(3)))
    lab, n = nd.label(la_nen | ((doc < 4.2) & (im.max(2) - im.min(2) < 80) & (im.mean(2) > 112)))
    noi = np.zeros(n + 1, bool)
    noi[np.unique(lab[la_nen])] = True
    noi[0] = False
    them = nd.binary_dilation(noi[lab] & ~la_nen, iterations=2)
    la_nen |= them
    a = np.where(nd.distance_transform_edt(~la_nen) > 2.6, 1, np.where(them, 0, a)) * ~nd.binary_erosion(la_nen)
    lab, n = nd.label(a > .3)
    ids = np.arange(1, n + 1)
    size = nd.sum(a > .3, lab, ids)
    tam = np.array(nd.center_of_mass(a > .3, lab, ids)).reshape(-1, 2)
    # Ranh giới hai con: vệt trống nhất quanh giữa ảnh
    cot = nd.uniform_filter1d((a > .3).sum(0).astype(float), 15)
    giua = int(W * .38) + int(np.argmin(cot[int(W * .38):int(W * .62)]))
    o = np.where(size < size.max() * .002, -1, (tam[:, 1] > giua).astype(int))
    o[(tam[:, 1] > W * .92) & (tam[:, 0] > H * .86) & (size < W * 6)] = -1  # dấu của Gemini ở góc
    mau = ((im - B * (1 - a[..., None])) / np.maximum(a, .25)[..., None]).clip(0, 255)
    ro = (a > .6)[..., None].astype(np.float32)
    lan = nd.gaussian_filter(mau * ro, (8, 8, 0)) / np.maximum(nd.gaussian_filter(ro, (8, 8, 0)), 1e-4)
    return np.where(ro > 0, mau, lan), a, np.concatenate([[-1], o])[lab]


f = 'src/data/quai_tam.json'
T = json.load(open(f, encoding='utf8')) if os.path.exists(f) else {}
T['_note'] = 'Cỡ tấm 2.5D của quái map 31-50 (mét), do tools/cat_quai.py ghi. faceSign: -1 là tranh nhìn sang trái.'
for so in sys.argv[1:] or [os.path.splitext(x)[0] for x in sorted(os.listdir(SRC))]:
    mau, a, thuoc = tach(f'{SRC}{so}.webp')
    ma = BOSS[so] if so in BOSS else [f'm{so}_{Q[int(so)][k][0]}' for k in (0, 1)]
    for i, id_ in enumerate(ma):
        al = np.where(thuoc == i, a, 0)
        ys, xs = np.where(al > .5)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        C = 768 if so in BOSS else CANH
        k = C / max(y1 - y0, x1 - x0)
        cd = (max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)))
        thu = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.uint8)).resize(cd, Image.LANCZOS))
        ra = np.dstack([thu(mau), thu(al * 255)])
        Image.fromarray(ra).save(f'{OUT}{id_}.webp', quality=84, exact=True)
        ten = id_.split('_', 1)[1]
        kieu = 'flyer' if ten in BAY else 'heavy' if ten in NANG else 'serpent' if ten in RAN else 'caster' if i else 'beast'
        dt = DIEN['nang' if ten in NANG else 'xa' if i else 'binh'] if so not in BOSS else 1
        r = cd[0] / cd[1]
        w, h = (dt * r) ** .5, (dt / r) ** .5
        if so not in BOSS:
            T[id_] = {'w': round(w, 2), 'h': round(h, 2), 'faceSign': 1 if ten in PHAI else -1, 'hoverY': BAY.get(ten, 0), 'shadowR': round(min(1.3, w * .46), 2), 'style': kieu}
        else:
            T[id_] = {'tiLe': round(r, 3), 'faceSign': 1 if ten in PHAI else -1}
        print(id_, cd, os.path.getsize(f'{OUT}{id_}.webp') // 1024, 'KB')
json.dump(T, open(f, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
