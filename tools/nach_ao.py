# Dùng trong gan_do_mac.py: sườn áo và ngực chỉ bám lưng, tay áo chỉ bám cánh tay.
# Không có bước này thì giơ tay là cả mảng áo dưới nách bị kéo lên như cánh dơi.
import numpy as np


def sleeve(V, W, names):
    """V: đỉnh ở dáng gốc (m); W: trọng số từng xương; names: tên xương theo cột của W."""
    W = W / W.sum(1, keepdims=True)
    x, y = np.abs(V[:, 0]), V[:, 1]
    # Đường chia từ nách (cao 1,28 m, cách giữa người 0,19 m) lên đỉnh vai; dưới nách đi giữa khe hở của thân và tay áo
    line = np.where(y > 1.28, 0.19 - (y - 1.28) * 0.08, 0.19 + (1.28 - y) * 0.5)
    band = 0.035 + np.clip((y - 1.35) / 0.15, 0, 1) * 0.03
    k = np.clip((x - line + band) / (2 * band), 0, 1)
    k = k * k * (3 - 2 * k)
    torso = np.array([names.index(n) for n in ('Spine', 'Spine1', 'Spine2')])
    for side, bone in (('Left', 'Bone_020'), ('Right', 'Bone_018')):
        mine = (V[:, 0] > 0) == (side == 'Left')
        arm = np.array([i for i, n in enumerate(names) if n == bone or (n.startswith(side) and ('Arm' in n or 'Hand' in n))])
        a = W[:, arm].sum(1)
        # Chỉ sửa thân trên; bàn tay, cẳng tay (đã bám hẳn vào tay) và cổ giữ nguyên
        at = np.flatnonzero(mine & (y > 1.0) & (y < 1.56) & (a > 0.001) & ((a < 0.999) | (k < 1)) & (x < 0.34))
        rest = W[at].copy()
        rest[:, arm] = 0
        none = rest.sum(1) < 0.02
        rest[none] = 0
        rest[none, torso[2]] = 1
        rest /= rest.sum(1, keepdims=True)
        own = np.zeros_like(rest)
        own[:, arm] = W[at][:, arm] / a[at][:, None]
        W[at] = own * k[at][:, None] + rest * (1 - k[at][:, None])
    return W
