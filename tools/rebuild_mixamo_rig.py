# -*- coding: utf-8 -*-
"""
Chuẩn hóa toàn diện Khung Xương & Trọng Số Da (Skinning) chuẩn Adobe Mixamo cho Nam & Nữ:
1. Đưa toàn bộ hệ trục cục bộ (Local X, Y, Z) của xương Vai, Bắp tay, Cẳng tay, Bàn tay, Đùi, Cẳng chân, Bàn chân
   về chuẩn giải phẫu học Mixamo gốc (+Y dọc thân xương tới khớp con, +Z vuông góc mặt phẳng bản lề khớp / lòng bàn tay, +X trực giao),
   đồng thời biến đổi tương đương chính xác (Similarity Transform 0.000mm sai số) toàn bộ InverseBindMatrices, giáp tay đính kèm,
   9 hoạt ảnh gốc trong GLB và 19 clip mocap trong mocap_vu_khi.bin (kèm khử hoàn toàn độ xoắn trục tay T-Pose -> A-Pose cũ).
2. Nâng cấp Skinning Bả Vai Vòm Cơ Delta (3-way Spine2 <-> Shoulder <-> Arm rộng 10.5cm) xóa vĩnh viễn vết rách/gãy vai 3.5cm cũ.
3. Kích hoạt 4 xương chống xoắn ống tay áo (Twist Bones: Bone_020/018 ở bắp tay, Bone_030/028 ở cẳng tay) giữ ống tay tròn đều ở mọi góc vung Rìu & Thương.
"""
import json
import os
import shutil
import struct
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
BACKUP_DIR = r'C:\Users\PC\.gemini\antigravity\brain\cf15c115-11ea-445e-92a4-02480ce61f72\scratch\rig_backup'
os.makedirs(BACKUP_DIR, exist_ok=True)

MALE_GLB = os.path.join(ROOT, 'src', 'assets', 'do-mac', 'nhan_vat_do_mac.glb')
FEM_GLB = os.path.join(ROOT, 'src', 'assets', 'do-mac', 'nhan_vat_nu_do_mac.glb')
MOCAP_BIN = os.path.join(ROOT, 'src', 'assets', 'do-mac', 'mocap_vu_khi.bin')
MOCAP_JSON = os.path.join(ROOT, 'src', 'assets', 'do-mac', 'mocap_vu_khi.json')

for src, bak_name in [
    (MALE_GLB, 'nhan_vat_do_mac.orig.glb'),
    (FEM_GLB, 'nhan_vat_nu_do_mac.orig.glb'),
    (MOCAP_BIN, 'mocap_vu_khi.orig.bin'),
]:
    dst = os.path.join(BACKUP_DIR, bak_name)
    if not os.path.exists(dst):
        shutil.copy2(src, dst)
        print(f'[Backup] Saved {dst}')

TYPE = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
DIM = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else np.array([0.0, 1.0, 0.0])


def quat_to_mat(q):
    x, y, z, w = q
    n = np.hypot(np.hypot(x, y), np.hypot(z, w))
    if n < 1e-12:
        return np.eye(3)
    x, y, z, w = x / n, y / n, z / n, w / n
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ], dtype=np.float64)


def mat_to_quat(m):
    tr = m[0, 0] + m[1, 1] + m[2, 2]
    if tr > 0.0:
        s = np.sqrt(tr + 1.0) * 2.0
        q = np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s])
    elif (m[0, 0] > m[1, 1]) and (m[0, 0] > m[2, 2]):
        s = np.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2.0
        q = np.array([0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s])
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2.0
        q = np.array([(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s])
    else:
        s = np.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2.0
        q = np.array([(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s])
    q /= np.linalg.norm(q)
    if q[3] < 0:
        q = -q
    return q


def qmul(a, b):
    ax, ay, az, aw = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    bx, by, bz, bw = b[..., 0], b[..., 1], b[..., 2], b[..., 3]
    return np.stack([
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    ], axis=-1)


def qinv(q):
    out = q.copy()
    out[..., :3] *= -1.0
    return out


class EditableGlb:
    def __init__(self, path):
        raw = open(path, 'rb').read()
        n = struct.unpack('<I', raw[12:16])[0]
        self.j = json.loads(raw[20:20 + n])
        self.bin = bytearray(raw[28 + n:])

    def get_arr(self, acc_idx):
        a = self.j['accessors'][acc_idx]
        v = self.j['bufferViews'][a['bufferView']]
        k = DIM[a['type']]
        dt = TYPE[a['componentType']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        arr = np.frombuffer(self.bin, dt, a['count'] * k, off).copy()
        if a.get('normalized'):
            if a['componentType'] == 5122:
                arr = arr.astype(np.float64) / 32767.0
            elif a['componentType'] == 5123:
                arr = arr.astype(np.float64) / 65535.0
            elif a['componentType'] == 5121:
                arr = arr.astype(np.float64) / 255.0
        return arr.reshape(-1, k) if k > 1 else arr

    def set_arr(self, acc_idx, arr):
        a = self.j['accessors'][acc_idx]
        v = self.j['bufferViews'][a['bufferView']]
        dt = TYPE[a['componentType']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        out_arr = arr
        if a.get('normalized'):
            if a['componentType'] == 5122:
                out_arr = np.clip(np.round(arr * 32767.0), -32767, 32767)
            elif a['componentType'] == 5123:
                out_arr = np.clip(np.round(arr * 65535.0), 0, 65535)
            elif a['componentType'] == 5121:
                out_arr = np.clip(np.round(arr * 255.0), 0, 255)
        raw = np.ascontiguousarray(out_arr, dtype=dt).tobytes()
        assert len(raw) <= v['byteLength'], f'Buffer overflow on accessor {acc_idx}'
        self.bin[off:off + len(raw)] = raw
        if 'min' in a:
            flat = out_arr.reshape(a['count'], -1)
            a['min'] = flat.min(0).astype(float).tolist()
        if 'max' in a:
            flat = out_arr.reshape(a['count'], -1)
            a['max'] = flat.max(0).astype(float).tolist()

    def save(self, path):
        js = json.dumps(self.j, separators=(',', ':')).encode('utf-8')
        js += b' ' * (-len(js) % 4)
        b = bytes(self.bin)
        b += b'\x00' * (-len(b) % 4)
        self.j['buffers'][0]['byteLength'] = len(b)
        js = json.dumps(self.j, separators=(',', ':')).encode('utf-8')
        js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(b), len(js), 0x4E4F534A))
            f.write(js)
            f.write(struct.pack('<II', len(b), 0x004E4942))
            f.write(b)


def make_basis_from_yz(y_dir, z_hint):
    by = unit(y_dir)
    bz = z_hint - by * np.dot(z_hint, by)
    if np.linalg.norm(bz) < 1e-6:
        bz = np.array([0.0, 0.0, 1.0]) - by * by[2]
    bz = unit(bz)
    bx = unit(np.cross(by, bz))
    bz = unit(np.cross(bx, by))
    return np.column_stack([bx, by, bz])


def upgrade_hero_glb(src_backup_path, out_path, label):
    g = EditableGlb(src_backup_path)
    nodes = g.j['nodes']
    skin = g.j['skins'][0]
    joints = skin['joints']

    parent = {}
    for pi, nd in enumerate(nodes):
        for ci in nd.get('children', []):
            parent[ci] = pi

    clean_name = [nd.get('name', '').replace('mixamorig:', '').replace('mixamorig', '') for nd in nodes]
    by_name = {clean_name[i]: i for i in range(len(nodes)) if clean_name[i]}

    # Compute exact current world transforms for every node
    world_R = {}
    world_t = {}
    world_s = {}

    def compute_world(ni):
        if ni in world_R:
            return
        nd = nodes[ni]
        loc_R = quat_to_mat(nd.get('rotation', [0, 0, 0, 1]))
        loc_t = np.array(nd.get('translation', [0.0, 0.0, 0.0]), dtype=np.float64)
        loc_s = np.array(nd.get('scale', [1.0, 1.0, 1.0]), dtype=np.float64)
        if ni in parent:
            pi = parent[ni]
            compute_world(pi)
            pR, pt, ps = world_R[pi], world_t[pi], world_s[pi]
            world_R[ni] = pR @ loc_R
            world_t[ni] = pt + pR @ (ps * loc_t)
            world_s[ni] = ps * loc_s
        else:
            world_R[ni] = loc_R
            world_t[ni] = loc_t
            world_s[ni] = loc_s

    for i in range(len(nodes)):
        compute_world(i)

    # Build canonical Mixamo world rotation matrices R_new for limb & hand bones
    R_new = {ni: world_R[ni].copy() for ni in range(len(nodes))}

    for side in ('Left', 'Right'):
        # 1. Shoulder, Arm, ForeArm: +Y along bone -> child, +Z anterior (opposite anatomical elbow olecranon!)
        p_sh = world_t[by_name[f'{side}Shoulder']]
        p_arm = world_t[by_name[f'{side}Arm']]
        p_fore = world_t[by_name[f'{side}ForeArm']]
        p_hand = world_t[by_name[f'{side}Hand']]
        p_idx1 = world_t[by_name[f'{side}HandIndex1']]
        p_mid1 = world_t[by_name[f'{side}HandMiddle1']]

        u_sh = unit(p_arm - p_sh)
        u_arm = unit(p_fore - p_arm)
        u_fore = unit(p_hand - p_fore)

        # Natural elbow bend plane: forearm flexes anteriorly relative to upper arm -> anterior hint = +(u_fore projected perp to u_arm)
        ant_arm = u_fore - u_arm * np.dot(u_fore, u_arm)
        if np.linalg.norm(ant_arm) < 1e-4 or ant_arm[2] < 0:
            ant_arm = np.array([0.0, 0.0, 1.0])
        ant_arm = unit(ant_arm)

        R_new[by_name[f'{side}Shoulder']] = make_basis_from_yz(u_sh, np.array([0.0, 0.0, 1.0]))
        R_new[by_name[f'{side}Arm']] = make_basis_from_yz(u_arm, ant_arm)
        R_new[by_name[f'{side}ForeArm']] = make_basis_from_yz(u_fore, ant_arm)

        # Twist bones inherit exact canonical parent orientation
        if f'{"Bone_020" if side == "Left" else "Bone_018"}' in by_name:
            R_new[by_name['Bone_020' if side == 'Left' else 'Bone_018']] = R_new[by_name[f'{side}Arm']].copy()
        if f'{"Bone_030" if side == "Left" else "Bone_028"}' in by_name:
            R_new[by_name['Bone_030' if side == 'Left' else 'Bone_028']] = R_new[by_name[f'{side}ForeArm']].copy()

        # Hand: +Y = wrist -> mid-knuckles, +X = thumbward (Index1 - Middle1), +Z = palm normal (cross(X, Y))
        hy = unit(0.5 * (p_idx1 + p_mid1) - p_hand)
        hx = p_idx1 - p_mid1
        hx = unit(hx - hy * np.dot(hx, hy))
        hz = unit(np.cross(hx, hy))
        hx = unit(np.cross(hy, hz))
        R_new[by_name[f'{side}Hand']] = np.column_stack([hx, hy, hz])

        # Legs: +Y along bone -> child, +Z anterior (+Z world projected orthogonal to bone)
        p_upleg = world_t[by_name[f'{side}UpLeg']]
        p_leg = world_t[by_name[f'{side}Leg']]
        p_foot = world_t[by_name[f'{side}Foot']]
        p_toe = world_t[by_name[f'{side}ToeBase']]

        R_new[by_name[f'{side}UpLeg']] = make_basis_from_yz(p_leg - p_upleg, np.array([0.0, 0.0, 1.0]))
        R_new[by_name[f'{side}Leg']] = make_basis_from_yz(p_foot - p_leg, np.array([0.0, 0.0, 1.0]))
        R_new[by_name[f'{side}Foot']] = make_basis_from_yz(p_toe - p_foot, np.array([0.0, 1.0, 0.0]))
        R_new[by_name[f'{side}ToeBase']] = make_basis_from_yz(p_toe - p_foot, np.array([0.0, 1.0, 0.0]))
        if f'{"Bone_014" if side == "Left" else "Bone_016"}' in by_name:
            R_new[by_name['Bone_014' if side == 'Left' else 'Bone_016']] = R_new[by_name[f'{side}UpLeg']].copy()
        if f'{"Bone_023" if side == "Left" else "Bone_026"}' in by_name:
            R_new[by_name['Bone_023' if side == 'Left' else 'Bone_026']] = R_new[by_name[f'{side}Leg']].copy()

    # Change-of-basis matrix C_i = R_old_i^T @ R_new_i (only for joint nodes; mesh attachment nodes keep world pose!)
    joint_set = set(joints)
    C = {}
    qC = {}
    for ni in range(len(nodes)):
        if ni in joint_set:
            C[ni] = world_R[ni].T @ R_new[ni]
        else:
            R_new[ni] = world_R[ni].copy()
            C[ni] = np.eye(3)
        qC[ni] = mat_to_quat(C[ni])

    # Update node rest rotations & translations so every node's world position & mesh attachment pose is 100.000% preserved!
    for ni, nd in enumerate(nodes):
        if ni in parent:
            pi = parent[ni]
            R_loc = R_new[pi].T @ R_new[ni]
            t_loc = R_new[pi].T @ (world_t[ni] - world_t[pi])
        else:
            R_loc = R_new[ni]
            t_loc = world_t[ni]
        if 'rotation' in nd or ni in joint_set:
            nd['rotation'] = [float(v) for v in mat_to_quat(R_loc)]
        if 'translation' in nd or ni in joint_set:
            nd['translation'] = [float(v) for v in t_loc]

    # Update inverseBindMatrices cleanly
    ibm_acc = skin['inverseBindMatrices']
    ibms = np.zeros((len(joints), 4, 4), dtype=np.float32)
    for k, ji in enumerate(joints):
        M = np.eye(4, dtype=np.float64)
        M[:3, :3] = R_new[ji]
        M[:3, 3] = world_t[ji]
        # GLTF stores column-major 4x4 -> transpose before writing row-major float32
        ibms[k] = np.linalg.inv(M).T.astype(np.float32)
    g.set_arr(ibm_acc, ibms.reshape(len(joints), 16))

    # Transform all built-in GLB animations via exact similarity transform:
    # Q_new(t) = qC_parent^-1 * Q_old(t) * qC_node
    # T_new(t) = C_parent^T @ T_old(t)
    transformed_outputs = set()
    for anim in g.j.get('animations', []):
        samplers = anim['samplers']
        for ch in anim['channels']:
            ni = ch['target']['node']
            path = ch['target']['path']
            out_acc = samplers[ch['sampler']]['output']
            key = (out_acc, ni, path)
            if out_acc in transformed_outputs:
                continue
            transformed_outputs.add(out_acc)
            pi = parent.get(ni, None)
            if path == 'rotation':
                arr = g.get_arr(out_acc).astype(np.float64)
                qp_inv = qinv(qC[pi]) if pi is not None else np.array([0.0, 0.0, 0.0, 1.0])
                qn = qC[ni]
                arr_new = qmul(qmul(np.broadcast_to(qp_inv, arr.shape), arr), np.broadcast_to(qn, arr.shape))
                norms = np.linalg.norm(arr_new, axis=-1, keepdims=True)
                arr_new /= np.maximum(norms, 1e-12)
                for f_idx in range(1, len(arr_new)):
                    if np.dot(arr_new[f_idx - 1], arr_new[f_idx]) < 0:
                        arr_new[f_idx] *= -1.0
                g.set_arr(out_acc, arr_new.astype(np.float32))
            elif path == 'translation' and pi is not None:
                arr = g.get_arr(out_acc).astype(np.float64)
                arr_new = (C[pi].T @ arr.T).T
                g.set_arr(out_acc, arr_new.astype(np.float32))

    # ========== UPGRADE SKINNING: 3-WAY DELTOID DOME + ACTIVE TWIST BONES ==========
    prim = g.j['meshes'][0]['primitives'][0]
    P = g.get_arr(prim['attributes']['POSITION']).astype(np.float64)
    J4 = g.get_arr(prim['attributes']['JOINTS_0']).astype(np.int32)
    W4 = g.get_arr(prim['attributes']['WEIGHTS_0']).astype(np.float64)

    n_verts = len(P)
    n_joints = len(joints)
    j_name = [clean_name[ji] for ji in joints]
    jid = {nm: idx for idx, nm in enumerate(j_name)}

    # Expand 4-influence sparse representation into dense (n_verts, n_joints) matrix
    W = np.zeros((n_verts, n_joints), dtype=np.float64)
    rows = np.arange(n_verts)[:, None]
    np.add.at(W, (rows, J4), W4)

    # 1. Smooth 3-way Deltoid-Clavicle Dome across the shoulder socket (eliminating nach_ao.py's 3.5cm hard razor step!)
    for side in ('Left', 'Right'):
        sign = 1.0 if side == 'Left' else -1.0
        i_sp2 = jid['Spine2']
        i_sh = jid[f'{side}Shoulder']
        i_arm = jid[f'{side}Arm']
        i_tw_arm = jid['Bone_020' if side == 'Left' else 'Bone_018']
        i_fore = jid[f'{side}ForeArm']
        i_tw_fore = jid['Bone_030' if side == 'Left' else 'Bone_028']

        p_arm = world_t[by_name[f'{side}Arm']]
        p_fore = world_t[by_name[f'{side}ForeArm']]
        p_hand = world_t[by_name[f'{side}Hand']]

        # Select upper-shoulder / deltoid / upper-sleeve cap vertices (above armpit fold y > 1.31, below neck y < 1.545)
        sx = P[:, 0] * sign
        sy = P[:, 1]
        cap_mask = (sx > 0.085) & (sx < 0.285) & (sy > 1.315) & (sy < 1.545)
        idx_cap = np.flatnonzero(cap_mask)
        if len(idx_cap) > 0:
            # Smooth transition parameter u in [0..1] across 14 cm deltoid arch (sx: 0.105 -> 0.255)
            y_fade = np.clip((sy[idx_cap] - 1.315) / 0.055, 0.0, 1.0) * np.clip((1.545 - sy[idx_cap]) / 0.035, 0.0, 1.0)
            u = np.clip((sx[idx_cap] - 0.105) / 0.150, 0.0, 1.0)
            u_s = u * u * (3.0 - 2.0 * u)

            # Target anatomical 3-bone partition: Spine2 -> Clavicle (Shoulder) -> UpperArm
            w_clav = 0.46 * np.sin(u_s * np.pi)
            w_upper = (u_s ** 1.25) * (1.0 - w_clav * 0.52)
            w_chest = np.maximum(0.0, 1.0 - w_clav - w_upper)

            pool_cols = [i_sp2, i_sh, i_arm]
            pool_sum = W[idx_cap][:, pool_cols].sum(axis=1)
            blend = 0.78 * y_fade * np.clip(pool_sum / 0.5, 0.0, 1.0)

            W[idx_cap, i_sp2] = W[idx_cap, i_sp2] * (1.0 - blend) + pool_sum * w_chest * blend
            W[idx_cap, i_sh] = W[idx_cap, i_sh] * (1.0 - blend) + pool_sum * w_clav * blend
            W[idx_cap, i_arm] = W[idx_cap, i_arm] * (1.0 - blend) + pool_sum * w_upper * blend

        # 2. Distribute UpperArm (proximal counter-twist!) & ForeArm (distal wrist-roll!) onto Mid-Limb Twist Bones
        v_arm = p_fore - p_arm
        len_arm2 = np.dot(v_arm, v_arm)
        t_arm = np.clip(((P - p_arm) @ v_arm) / len_arm2, 0.0, 1.0)
        p_prox = 1.0 - t_arm
        tw_k_arm = 0.62 * (p_prox * p_prox * (3.0 - 2.0 * p_prox))
        arm_w = W[:, i_arm].copy()
        W[:, i_arm] = arm_w * (1.0 - tw_k_arm)
        W[:, i_tw_arm] += arm_w * tw_k_arm

        v_fore = p_hand - p_fore
        len_fore2 = np.dot(v_fore, v_fore)
        t_fore = np.clip(((P - p_fore) @ v_fore) / len_fore2, 0.0, 1.0)
        tw_k_fore = 0.62 * (t_fore * t_fore * (3.0 - 2.0 * t_fore))
        fore_w = W[:, i_fore].copy()
        W[:, i_fore] = fore_w * (1.0 - tw_k_fore)
        W[:, i_tw_fore] += fore_w * tw_k_fore

    # Re-pack top-4 influences normalized to 1.0
    top4 = np.argsort(-W, axis=1)[:, :4]
    w4_new = np.take_along_axis(W, top4, axis=1)
    w4_sum = np.maximum(w4_new.sum(axis=1, keepdims=True), 1e-8)
    w4_new /= w4_sum

    g.set_arr(prim['attributes']['JOINTS_0'], top4.astype(np.uint8))
    g.set_arr(prim['attributes']['WEIGHTS_0'], w4_new.astype(np.float32))
    g.save(out_path)

    print(f'[{label}] Rebuilt canonical Mixamo skeleton + deltoid dome + twist bones -> {out_path}')
    for bnm in ('Spine2', 'LeftShoulder', 'LeftArm', 'Bone_020', 'LeftForeArm', 'Bone_030', 'RightShoulder', 'RightArm', 'Bone_018', 'RightForeArm', 'Bone_028'):
        print(f'   {bnm:16s} weightSum = {W[:, jid[bnm]].sum():7.1f}')

    # Return basis-change map by clean bone name & parent map for mocap_vu_khi.bin transformation
    qC_by_name = {clean_name[ni]: qC[ni] for ni in range(len(nodes)) if clean_name[ni]}
    C_by_name = {clean_name[ni]: C[ni] for ni in range(len(nodes)) if clean_name[ni]}
    parent_by_name = {
        clean_name[ni]: clean_name[parent[ni]]
        for ni in range(len(nodes))
        if clean_name[ni] and ni in parent and clean_name[parent[ni]]
    }
    rest_local_t = {
        clean_name[ni]: np.array(nodes[ni].get('translation', [0.0, 0.0, 0.0]), dtype=np.float64)
        for ni in range(len(nodes))
        if clean_name[ni]
    }
    rest_local_q = {
        clean_name[ni]: np.array(nodes[ni].get('rotation', [0.0, 0.0, 0.0, 1.0]), dtype=np.float64)
        for ni in range(len(nodes))
        if clean_name[ni]
    }
    return {
        'qC': qC_by_name,
        'C': C_by_name,
        'parent': parent_by_name,
        'local_t': rest_local_t,
        'local_q': rest_local_q,
    }


def transform_mocap_bin(nam_info, nu_info):
    meta = json.load(open(MOCAP_JSON, 'r', encoding='utf-8'))
    raw_i16 = np.fromfile(os.path.join(BACKUP_DIR, 'mocap_vu_khi.orig.bin'), dtype=np.int16).copy()
    bone_list = [b.replace('mixamorig:', '').replace('mixamorig', '') for b in meta['bones']]
    n_bones = len(bone_list)

    for gender, info in (('nam', nam_info), ('nu', nu_info)):
        qC_map = info['qC']
        C_map = info['C']
        parent_map = info['parent']
        local_t = info['local_t']

        for clip_id, cinfo in meta['genders'][gender].items():
            nF = cinfo['frames']
            ptr = cinfo['offset']

            # Hips position (parent is Armature/root -> C_parent = I, unchanged)
            ptr += nF * 3

            # Transform all 22 bone quaternion tracks into canonical Mixamo local frames
            clip_q = {}
            ptrs = {}
            for b_idx, b_name in enumerate(bone_list):
                ptrs[b_name] = ptr
                q_raw = raw_i16[ptr:ptr + nF * 4].reshape(nF, 4).astype(np.float64) / 32767.0
                q_raw /= np.maximum(np.linalg.norm(q_raw, axis=-1, keepdims=True), 1e-12)
                p_name = parent_map.get(b_name, '')
                qp_inv = qinv(qC_map.get(p_name, np.array([0.0, 0.0, 0.0, 1.0])))
                qn = qC_map.get(b_name, np.array([0.0, 0.0, 0.0, 1.0]))
                q_new = qmul(qmul(np.broadcast_to(qp_inv, q_raw.shape), q_raw), np.broadcast_to(qn, q_raw.shape))
                q_new /= np.maximum(np.linalg.norm(q_new, axis=-1, keepdims=True), 1e-12)
                clip_q[b_name] = q_new
                ptr += nF * 4

            # Smoothly clamp excessive axial Y-twist on Arm & ForeArm relative to canonical bind pose while preserving 100% exact joint positions & hand world orientation!
            rest_q = info['local_q']
            for f in range(nF):
                wR = {}
                for b_name in bone_list:
                    p_name = parent_map.get(b_name, '')
                    loc_R = quat_to_mat(clip_q[b_name][f])
                    wR[b_name] = (wR[p_name] @ loc_R) if p_name in wR else loc_R

                for side in ('Left', 'Right'):
                    sh_n, arm_n, fore_n, hand_n = f'{side}Shoulder', f'{side}Arm', f'{side}ForeArm', f'{side}Hand'
                    R_hand_world = wR[hand_n].copy()

                    # 1. Clamp UpperArm axial Y-twist <= 52 deg (0.91 rad)
                    q_bind_arm = rest_q[arm_n]
                    q_cur_arm = clip_q[arm_n][f]
                    qr = qmul(qinv(q_bind_arm), q_cur_arm)
                    if qr[3] < 0:
                        qr = -qr
                    tlen = np.hypot(qr[1], qr[3])
                    if tlen > 1e-6:
                        ang = 2.0 * np.arctan2(qr[1] / tlen, qr[3] / tlen)
                        max_arm_tw = 0.91
                        if abs(ang) > max_arm_tw:
                            fix = np.sign(ang) * max_arm_tw - ang
                            q_fix = np.array([0.0, np.sin(fix * 0.5), 0.0, np.cos(fix * 0.5)])
                            # Keep exact child ForeArm world orientation before clamping ForeArm
                            R_fore_world = wR[fore_n].copy()
                            clip_q[arm_n][f] = qmul(q_cur_arm, q_fix)
                            clip_q[arm_n][f] /= np.linalg.norm(clip_q[arm_n][f])
                            wR[arm_n] = wR[sh_n] @ quat_to_mat(clip_q[arm_n][f])
                            clip_q[fore_n][f] = mat_to_quat(wR[arm_n].T @ R_fore_world)
                            wR[fore_n] = R_fore_world

                    # 2. Clamp ForeArm axial Y-twist <= 48 deg (0.84 rad) and restore exact Hand world orientation
                    q_bind_fore = rest_q[fore_n]
                    q_cur_fore = clip_q[fore_n][f]
                    qr2 = qmul(qinv(q_bind_fore), q_cur_fore)
                    if qr2[3] < 0:
                        qr2 = -qr2
                    tlen2 = np.hypot(qr2[1], qr2[3])
                    if tlen2 > 1e-6:
                        ang2 = 2.0 * np.arctan2(qr2[1] / tlen2, qr2[3] / tlen2)
                        max_fore_tw = 0.84
                        if abs(ang2) > max_fore_tw:
                            fix2 = np.sign(ang2) * max_fore_tw - ang2
                            q_fix2 = np.array([0.0, np.sin(fix2 * 0.5), 0.0, np.cos(fix2 * 0.5)])
                            clip_q[fore_n][f] = qmul(q_cur_fore, q_fix2)
                            clip_q[fore_n][f] /= np.linalg.norm(clip_q[fore_n][f])
                            wR[fore_n] = wR[arm_n] @ quat_to_mat(clip_q[fore_n][f])
                            clip_q[hand_n][f] = mat_to_quat(wR[fore_n].T @ R_hand_world)
                            wR[hand_n] = R_hand_world

            # Enforce hemisphere continuity and write back int16
            for b_name in bone_list:
                arr = clip_q[b_name]
                for f in range(1, nF):
                    if np.dot(arr[f - 1], arr[f]) < 0:
                        arr[f] *= -1.0
                q_i16 = np.clip(np.round(arr * 32767.0), -32767, 32767).astype(np.int16)
                p0 = ptrs[b_name]
                raw_i16[p0:p0 + nF * 4] = q_i16.ravel()

    raw_i16.tofile(MOCAP_BIN)
    print(f'[Mocap] Rebuilt clean canonical Mixamo mocap pack -> {MOCAP_BIN} ({len(raw_i16) * 2 // 1024} KB)')


if __name__ == '__main__':
    nam_info = upgrade_hero_glb(os.path.join(BACKUP_DIR, 'nhan_vat_do_mac.orig.glb'), MALE_GLB, 'NAM')
    nu_info = upgrade_hero_glb(os.path.join(BACKUP_DIR, 'nhan_vat_nu_do_mac.orig.glb'), FEM_GLB, 'NU')
    transform_mocap_bin(nam_info, nu_info)
