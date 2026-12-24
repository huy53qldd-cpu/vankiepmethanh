# Mặt trống đồng bằng ánh sáng (hào quang sau lưng Lạc Hồng Thần Nỗ): lấy nét chạm từ ảnh mặt trống đang dùng trên đài.
# Ra ảnh xám 512 nền đen để game tô vàng và cộng sáng.
import cv2
import numpy as np
A = 'src/assets/thien-than-binh/'
L = cv2.imread(A + 'mat_trong.webp', 0).astype(np.float32) / 255
s = cv2.imread(A + 'mat_trong_sang.webp', 0).astype(np.float32) / 255
n = L.shape[0]
y, x = np.mgrid[0:n, 0:n]
r = np.hypot(x - n / 2 + .5, y - n / 2 + .5) / (n / 2)
net = np.clip((L - cv2.GaussianBlur(L, (0, 0), 9)) * 4.2, 0, 1)
o = net * .8 + cv2.resize(s, (n, n)) * .75
o += np.exp(-((r - .965) / .012) ** 2) * .9
o *= np.clip((1 - r) / .015, 0, 1)
o = cv2.resize(np.clip(o, 0, 1), (512, 512), interpolation=cv2.INTER_AREA)
cv2.imwrite(A + 'trong_quang.webp', (o * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 72])
