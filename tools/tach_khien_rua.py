# Khiên mai rùa Kim Quy cho hào quang Lạc Hồng Thần Nỗ: cắt từ tranh Gemini HUY đã duyệt, bỏ nền trời, ra ảnh nền đen để cộng sáng.
import cv2
import numpy as np
im = cv2.imread('nguon-hinh/thien-than-binh/7_lac_hong_than_no_lan2.webp').astype(np.float32)
c = im[1317 - 140:1317 + 140, 1027 - 125:1027 + 125]
nen = np.array([70, 58, 30], np.float32)
xanh = np.clip((c[..., 1] - c[..., 2] * .9 - 42) / 60, 0, 1)
h, w = xanh.shape
y, x = np.mgrid[0:h, 0:w]
rr = np.hypot((x - w / 2) / (w * .47), (y - h / 2) / (h * .47))
o = np.clip(c - nen, 0, 255) * 1.3 * (xanh * np.clip((1 - rr) / .12, 0, 1))[..., None]
ra = np.zeros((256, 256, 3), np.float32)
o = cv2.resize(o, (int(256 * w / h), 256), interpolation=cv2.INTER_AREA)
ra[:, (256 - o.shape[1]) // 2:(256 - o.shape[1]) // 2 + o.shape[1]] = o
cv2.imwrite('src/assets/thien-than-binh/khien_rua.webp', ra.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 85])
