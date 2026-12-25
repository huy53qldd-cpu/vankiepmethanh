# Cắt tờ tranh cảnh vật Gemini (nền xám phẳng, 3 x 2 món) thành tấm trong suốt dùng trong game.
# nguon-hinh/toan-canh/<tên>.webp -> src/assets/canh-2d/canh_XX.webp (cả tờ, lưới 3 x 2) hoặc lm_*.webp (từng kỳ quan của tờ L1 tới L6).
# Chạy từ thư mục dự án: python -I -X utf8 tools/anh_canh_rieng.py [tên ...]
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT, CELL = 'nguon-hinh/toan-canh/', 'src/assets/canh-2d/', 448
KY_QUAN = {
    'L1': ['lm_m21_co_duoc', 'lm_m22_dao_rong', 'lm_m23_xac_thuyen', 'lm_m24_trai_ngoc', 'lm_m25_hai_dang', 'lm_m26_vong_phu'],
    'L2': ['lm_m27_thap_tao', 'lm_m28_mieng_nui_lua', 'lm_m29_tru_bao', 'lm_m30_dan_ngoc', 'lm_m02_thac_bac', 'lm_m04_cot_da'],
    'L3': ['lm_m31_lung_cu', 'lm_m32_mam_xoi', 'lm_m33_nhu_rung', 'lm_m34_ngo_mon', 'lm_m35_cau_vang', 'lm_m36_bia_hoang_sa'],
    'L4': ['lm_m37_thap_cham', None, 'lm_m39_nha_rong', 'lm_m40_to_chu_tuoc', 'lm_m41_bia_truong_sa', None],
    'L5': ['lm_m43_cay_than', 'lm_m44_ghe_lon', None, 'lm_m46_nui_tran', 'lm_m47_nha_que', 'lm_m47_hoa_ngai'],
    'L6': ['lm_m48_ba_den', 'lm_m49_vac_dong', 'lm_m50_rong_vang', None, 'lm_hai_dang_truong_sa', None],
    'L7': ['lm_m45_den_vang', 'lm_m38_song_cat', None, 'lm_thuyen_hoang_sa', 'lm_m42_vua_tram', None],
}


# Ô có quầng sáng mờ quanh đèn, lửa: coi phần chuyển màu êm nối với nền là nền (ô có mây, khói trắng thì đừng ghi vào đây)
CO_QUANG = {'44': range(6), '48': range(6), '49': range(6), '40': range(6), 'L3': [2], 'L4': [3], 'L5': [0, 1, 5], 'L6': [0, 1, 4], '50': [0, 3, 5], 'L7': [5]}
# Món trong tờ cảnh dùng luôn làm kỳ quan lớn: tờ -> {ô: tên}
THEM_LON = {'35': {0: 'lm_ban_tay'}}
# Ô lấy từ tờ khác: tờ -> {ô: (tờ nguồn, ô nguồn)}
THAY_O = {'37': {2: ('L7', 2)}, '46': {5: ('38', 5)}}


def tach(path, quang=()):
    """Trả về (màu, độ đục, nhãn ô 0..5) sau khi bỏ nền xám."""
    im = Image.open(path).convert('RGB')
    im = im.resize((1536, round(1536 * im.height / im.width)), Image.LANCZOS)
    im = np.asarray(im).astype(np.float32)
    H, W, _ = im.shape
    goc = np.median(np.concatenate([im[:16].reshape(-1, 3), im[-16:].reshape(-1, 3), im[:, :12].reshape(-1, 3)]), 0)
    nen = np.abs(im - goc).max(2) < 16
    # Nền có thể loang sáng tối nhẹ: lấy trung bình phần nền quanh mỗi điểm (tính ở cỡ 1/8 cho nhanh)
    w = nd.gaussian_filter(nen[::8, ::8].astype(np.float32), 4)
    B = np.dstack([np.where(w > 0.02, nd.gaussian_filter(im[::8, ::8, k] * nen[::8, ::8], 4) / np.maximum(w, 1e-3), goc[k]) for k in range(3)])
    B = np.dstack([np.asarray(Image.fromarray(B[..., k].astype(np.float32)).resize((W, H), Image.BILINEAR)) for k in range(3)])
    lech = np.sqrt(((im - B) ** 2).sum(2))
    a = np.clip((lech - 14) / 26, 0, 1)
    # Nền thật: phần nối ra mép ảnh, hoặc khe hở phẳng lì giữa cành lá. Đá xám trùng màu nền nằm bên trong món thì giữ đặc.
    thung = a < 0.3
    lab, n = nd.label(thung)
    ids = np.arange(1, n + 1)
    size = nd.sum(thung, lab, ids)
    phang = nd.mean((lech < 6).astype(np.float32), lab, ids)
    mep = np.zeros(n + 1, bool)
    mep[np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))] = True
    la_nen = np.concatenate([[False], mep[1:] | ((size > 60) & (phang > 0.42))])[lab]
    if quang:
        doc = np.sqrt(sum(nd.gaussian_gradient_magnitude(im[..., k], 1.3) ** 2 for k in range(3)))
        em = la_nen | ((doc < 5.5) & (im.max(2) - im.min(2) < 95) & (im.mean(2) > 116))
        lab, n = nd.label(em)
        noi = np.zeros(n + 1, bool)
        noi[np.unique(lab[la_nen])] = True
        noi[0] = False
        cot, dong = np.meshgrid(np.arange(W) * 3 // W, np.arange(H) * 2 // H)
        them = nd.binary_dilation(noi[lab] & ~la_nen, iterations=2) & np.isin(dong * 3 + cot, list(quang))
        a = np.where(them, 0, a)
        la_nen = la_nen | them
    a = np.where(nd.distance_transform_edt(~la_nen) > 2.4, 1, a) * ~nd.binary_erosion(la_nen)
    lab, n = nd.label(a > 0.3)
    ids = np.arange(1, n + 1)
    size = nd.sum(a > 0.3, lab, ids)
    tam = np.array(nd.center_of_mass(a > 0.3, lab, ids)).reshape(-1, 2)
    # Ranh giới hai hàng: vệt trống nhất quanh giữa ảnh (hàng trên thường cao hơn hàng dưới)
    hang = (a > 0.3).sum(1)
    giua = int(H * 0.42) + int(np.argmin(nd.uniform_filter1d(hang[int(H * 0.42):int(H * 0.68)].astype(float), 9)))
    o = np.where(size < 90, -1, (tam[:, 0] > giua) * 3 + np.clip(tam[:, 1] // (W / 3), 0, 2)).astype(int)
    o[(tam[:, 1] > W * 0.93) & (tam[:, 0] > H * 0.88) & (size < W * 4)] = -1  # góc phải dưới là dấu của Gemini, không thuộc món nào
    thuoc = np.concatenate([[-1], o])[lab]
    mau = ((im - B * (1 - a[..., None])) / np.maximum(a, 0.25)[..., None]).clip(0, 255)
    ro = (a > 0.6)[..., None].astype(np.float32)
    lan = nd.gaussian_filter(mau * ro, (10, 10, 0)) / np.maximum(nd.gaussian_filter(ro, (10, 10, 0)), 1e-4)
    return np.where(ro > 0, mau, lan), a, thuoc


def cat(mau, a, thuoc, i, rong, cao):
    al = np.where(thuoc == i, a, 0)
    ys, xs = np.where(al > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    k = min((rong - 8) / (x1 - x0), (cao - 6) / (y1 - y0))
    nw, nh = int((x1 - x0) * k), int((y1 - y0) * k)
    thu = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.uint8)).resize((nw, nh), Image.LANCZOS))
    out = np.zeros((cao, rong, 4), np.uint8)
    ox = (rong - nw) // 2
    out[cao - nh:, ox:ox + nw, :3] = thu(mau)
    out[cao - nh:, ox:ox + nw, 3] = thu(al * 255)
    return out


def bo_khoi(o):
    """Khói xám vẽ nửa trong suốt trông như mảng giấy khi vào game: bỏ, chỉ giữ lửa."""
    v = o[..., :3].astype(int)
    xam, sang = v.max(2) - v.min(2), v.mean(2)
    y, x = np.mgrid[:640, :640]
    khoi = (y < 232) & (xam < 105) & (x > 250) | (y > 265) & (y < 425) & (sang > 92) & (xam < 105) & ((x < 172) | (x > 468))
    khoi = nd.binary_opening(khoi & (o[..., 3] > 0), iterations=2)
    o[..., 3] = np.where(nd.binary_dilation(khoi, iterations=4) & ((y < 225) | (sang > 80)), 0, o[..., 3])
    lab, n = nd.label(o[..., 3] > 60)
    size = nd.sum(lab > 0, lab, np.arange(n + 1))
    o[..., 3] = np.where((lab > 0) & (size[lab] < 400), 0, o[..., 3])
    return o


for f in sorted(glob.glob(SRC + '*.*')):
    ten = os.path.splitext(os.path.basename(f))[0]
    if len(sys.argv) > 1 and ten not in sys.argv[1:]:
        continue
    mau, a, thuoc = tach(f, CO_QUANG.get(ten, ()))
    for i, id_ in THEM_LON.get(ten, {}).items():
        Image.fromarray(cat(mau, a, thuoc, i, 640, 640)).save(f'{OUT}{id_}.webp', quality=84, exact=True)
    if ten in KY_QUAN:
        for i, id_ in enumerate(KY_QUAN[ten]):
            if id_:
                o = cat(mau, a, thuoc, i, 640, 640)
                Image.fromarray(bo_khoi(o) if id_ == 'lm_m28_mieng_nui_lua' else o).save(f'{OUT}{id_}.webp', quality=84, exact=True)
                print(id_, os.path.getsize(f'{OUT}{id_}.webp') // 1024, 'KB')
        continue
    to = np.zeros((CELL * 2, CELL * 3, 4), np.uint8)
    for i in range(6):
        r, c = divmod(i, 3)
        to[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = cat(*(tach(f'{SRC}{THAY_O[ten][i][0]}.webp') + (THAY_O[ten][i][1],) if i in THAY_O.get(ten, {}) else (mau, a, thuoc, i)), CELL, CELL)
    ra = f'{OUT}canh_{ten}.webp'
    Image.fromarray(to).save(ra, quality=80, exact=True)
    print(ra, os.path.getsize(ra) // 1024, 'KB')
