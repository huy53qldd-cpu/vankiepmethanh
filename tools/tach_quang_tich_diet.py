# Quầng hố đen của Tịch Diệt cho Đài Thần Binh: lấy từ tranh Gemini HUY đã duyệt, xóa thanh kiếm và mảnh vỡ che phía trước.
# Ra ảnh nền đen để game cộng sáng, 512 x 512. Cách chạy: python tools/tach_quang_tich_diet.py
import cv2
import numpy as np

im = cv2.imread('nguon-hinh/thien-than-binh/4_tich_diet_lan2.webp').astype(np.float32)
K = im.shape[1] / 2576
CX, CY, R0 = 1287 * K, 560 * K, 349 * K  # tâm và bán kính trong của quầng
R1 = 2.5 * R0
A, B = 1440, 640
g = (np.arange(A) + .5) / A * 2 * np.pi
r = R0 * .8 + (np.arange(B) + .5) / B * (R1 - R0 * .8)
C = cv2.remap(im, (CX + np.outer(np.cos(g), r)).astype(np.float32), (CY + np.outer(np.sin(g), r)).astype(np.float32), cv2.INTER_AREA)
# Góc bị kiếm, tia sét, khói đen che: thay bằng màu nối mượt từ hai mép. 90 độ là phía dưới
do = np.degrees(g)
def va(a0, a1):
    k = np.where((do >= a0) & (do <= a1))[0]
    t = ((do[k] - a0) / (a1 - a0))[:, None, None]
    t = t * t * (3 - 2 * t)
    L, P = C[(k[0] - 14) % A - 6:(k[0] - 14) % A + 6].mean(0), C[(k[-1] + 14) % A - 6:(k[-1] + 14) % A + 6].mean(0)
    C[k] = L * (1 - t) + P * t
va(44, 136)
va(261, 279)
# Đuôi rồng chạm quầng ở hai bên: lấy trung vị theo góc sát mép trong
gan = r < R0 * 1.12
W = 61
D = np.concatenate([C[-W:], C, C[:W]])[:, gan]
C[:, gan] = np.stack([np.median(D[i:i + 2 * W + 1:3], 0) for i in range(A)])
C = cv2.GaussianBlur(np.concatenate([C[-40:], C, C[:40]]), (1, 9), 0)[40:-40]
N = 512
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (x + .5) / N * 2 - 1, (y + .5) / N * 2 - 1
rr = np.hypot(x, y) * R1
mg = (np.arctan2(y, x) % (2 * np.pi)) / (2 * np.pi) * A - .5
C2 = np.concatenate([C[-2:], C, C[:2]])
o = cv2.remap(C2, ((rr - R0 * .8) / (R1 - R0 * .8) * B - .5).astype(np.float32), (mg + 2).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
mem = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
o = np.clip(o - 52, 0, None) * 1.26  # bỏ nền trời xám, chỉ giữ ánh sáng
o *= (mem(R0 * .93, R0 * 1.0, rr) * (1 - mem(.72, .99, np.hypot(x, y))))[..., None]
cv2.imwrite('src/assets/thien-than-binh/quang_tich_diet.webp', np.clip(o, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
