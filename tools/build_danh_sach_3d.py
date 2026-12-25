# -*- coding: utf-8 -*-
"""
Sinh đồng bộ 2 bộ hồ sơ bàn giao dựng 3D Tencent HY 3D:
1. danh-sach-3d.html (và docs/DanhSach_CanDung_Tencent3D.html):
   - Click 1 lần vào tên file -> hiện ngay ảnh mẫu nền xám chuẩn Tencent 3D (inline + khung xem lớn).
   - Click chuột phải vào ảnh -> menu riêng có ngay "Copy đường dẫn ảnh (C:\\...)" để Ctrl+V nạp thẳng vào Tencent HY 3D.
2. docs/DanhSach_CanDung_Tencent3D.md:
   - Bản Markdown đồng bộ 100%, dùng <details><summary> để click tên file hiện ảnh ngay trong trình xem Markdown.
"""
import json
import os
import html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "docs", "hinh-dich", "tencent-3d")

# Danh mục chuẩn 125 mô hình (93 cần dựng mới + 32 đã có GLB sẵn)
ITEMS = [
    # ================= NHÓM 1: QUÁI & ĐẠI BOSS HỒI 1 CÒN LẠI (MAP 7 -> MAP 10) — 9 MÓN CẦN DỰNG =================
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 2 · Suối Đá Bạc (ĐÃ XONG)", "name": "Giáp Giải Đá (Cận chiến · Thủy)",
        "glb": "quai_m2_giap_giai.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m2_giap_giai.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.64m × 1.34m × 1.02m · 3.840 tris · 303 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m2_giap_giai.glb vào Map 2."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 2 · Suối Đá Bạc (ĐÃ XONG)", "name": "Tinh Linh Suối Bạc (Đánh xa · Thủy)",
        "glb": "quai_m2_tinh_linh_suoi.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m2_tinh_linh_suoi.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.31m × 2.02m × 0.79m · 3.200 tris · 247 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m2_tinh_linh_suoi.glb vào Map 2."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 3 · Bãi Cọc Bạch Đằng (ĐÃ XONG)", "name": "Thủy Quỷ Giáp Sắt (Cận chiến · Thủy)",
        "glb": "quai_m3_son_mieu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m3_son_mieu.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.45m × 1.90m × 0.95m · 6.642 tris · 438 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m3_son_mieu.glb vào Map 3."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 3 · Bãi Cọc Bạch Đằng (ĐÃ XONG)", "name": "Giao Ngư Cửa Biển (Đánh xa · Thủy)",
        "glb": "quai_m3_truc_tien_hau.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m3_truc_tien_hau.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.49m × 1.82m × 1.76m · 3.600 tris · 277 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m3_truc_tien_hau.glb vào Map 3."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 4 · Hang Con Moong (ĐÃ XONG)", "name": "Thạch Giáp Khôi Lỗi (Cận chiến · Thổ)",
        "glb": "quai_m4_thach_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m4_thach_giap.png",
        "spec": "Đã tích hợp hoàn chỉnh (2.04m × 2.12m × 1.44m · 4.200 tris · 283 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m4_thach_giap.glb vào Map 4."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 4 · Hang Con Moong (ĐÃ XONG)", "name": "Dơi Huyết Cổ (Đánh xa · Hỏa)",
        "glb": "quai_m4_doi_huyet.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m4_doi_huyet.png",
        "spec": "Đã tích hợp hoàn chỉnh (2.23m × 1.41m × 1.13m · 4.506 tris · 318 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m4_doi_huyet.glb vào Map 4."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 5 · Thủy Động Tràng An (ĐÃ XONG)", "name": "Ngạc Ngư Cổ Động (Cận chiến · Thủy)",
        "glb": "quai_m5_ngac_ngu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m5_ngac_ngu.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.46m × 0.54m × 2.61m · 3.800 tris · 308 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m5_ngac_ngu.glb vào Map 5."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 5 · Thủy Động Tràng An (ĐÃ XONG)", "name": "Ma Trơi Hoa Đăng (Đánh xa · Thủy)",
        "glb": "quai_m5_ma_troi.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m5_ma_troi.png",
        "spec": "Đã tích hợp hoàn chỉnh (2.02m × 1.52m × 1.93m · 2.700 tris · 239 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m5_ma_troi.glb vào Map 5."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 6 · Đèo Hải Vân (ĐÃ XONG)", "name": "Thiết Giáp Trấn Quan (Cận chiến · Kim)",
        "glb": "quai_m6_cuong_phong.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m6_cuong_phong.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.73m × 1.98m × 1.47m · 4.490 tris · 308 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m6_cuong_phong.glb vào Map 6."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 6 · Đèo Hải Vân (ĐÃ XONG)", "name": "Hải Đông Thanh Ưng Yêu (Đánh xa · Kim)",
        "glb": "quai_m6_ung_yeu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m6_ung_yeu.png",
        "spec": "Đã tích hợp hoàn chỉnh (2.28m × 1.62m × 1.27m · 5.650 tris · 429 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m6_ung_yeu.glb vào Map 6."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 7 · Thung Lũng Mai Châu (ĐÃ XONG)", "name": "Bù Nhìn Hắc Hóa (Cận chiến · Mộc)",
        "glb": "quai_m7_bu_nhin.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m7_bu_nhin.png",
        "spec": "Đã tích hợp hoàn chỉnh (1.71m × 2.05m × 1.43m · 6.856 tris · 488 KB)",
        "prompt": "Đã nén và tích hợp src/assets/quai-vat/quai_m7_bu_nhin.glb vào Map 7."
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 7 · Thung Lũng Mai Châu", "name": "Cổ Trùng Vu Sư (Đánh xa · Hỏa)",
        "glb": "quai_m7_co_trung_su.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m7_co_trung_su.png",
        "spec": "1.15m × 1.95m × 0.95m | Giữa 2 chân y=0, A-pose | 4.000 tris",
        "prompt": "3D game asset, mysterious highland tribal hex shaman in dark indigo brocade robes and coiled cloth turban, holding spiral wooden root staff, surrounded by glowing orange two-winged fire butterflies, standing in A-pose, PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Địa Giáp Đất Thép (Cận chiến · Thổ)",
        "glb": "quai_m8_ho_phap_da.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m8_ho_phap_da.png",
        "spec": "1.55m × 2.25m × 1.15m | Giữa 2 chân y=0, A-pose | 4.300 tris",
        "prompt": "3D game asset, subterranean kiln-fired red terracotta and dark laterite clay golem guardian, glowing molten furnace cracks across chest, carrying a massive rectangular red-laterite tower shield embossed with golden Dong Son sun emblem, strictly NO modern weapons and NO human bones, A-pose, PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Hỏa Ngô Công Địa Đạo (Đánh xa · Hỏa)",
        "glb": "quai_m8_linh_the_co_ngu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m8_linh_the_co_ngu.png",
        "spec": "0.95m × 0.72m × 2.85m | Bụng chạm đất y=0, thân thẳng -Z | 3.600 tris",
        "prompt": "3D game asset, giant subterranean armored fire centipede monster, seven articulated dark bronze-red carapace segments with glowing magma seams, curved fiery mandibles and paired legs, straight horizontal posture along Z axis for undulating rig, PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Thủy Ma Xâm Lăng (Cận chiến · Thủy)",
        "glb": "quai_m9_yeu_binh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m9_yeu_binh.png",
        "spec": "1.30m × 2.12m × 0.95m | Giữa 2 chân y=0, A-pose | 4.200 tris",
        "prompt": "3D game asset, abyssal flood-demon trident invader soldier, dark midnight-blue sea-scale armor with coral spikes and glowing cyan fins, wielding a three-pronged glowing aqua sea trident, standing in A-pose, dark fantasy PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Cuồng Thủy Vu Sư (Đánh xa · Thủy)",
        "glb": "quai_m9_hac_phap_su.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m9_hac_phap_su.png",
        "spec": "1.22m × 2.10m × 1.05m | Đáy xoáy nước y=0, A-pose | 4.000 tris",
        "prompt": "3D game asset, abyssal tsunami warlock invader, tattered deep-sea kelp and dark indigo robes rising from a swirling black water vortex base, ring of floating dark-water orbs behind shoulders, glowing cyan eyes, A-pose, PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Thiên Lôi Giáp Sĩ (Cận chiến · Kim)",
        "glb": "quai_m10_thien_loi_si.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m10_thien_loi_si.png",
        "spec": "1.45m × 2.28m × 1.05m | Giữa 2 chân y=0, A-pose | 4.500 tris",
        "prompt": "3D game asset, celestial Dong Son thunder-armor sentinel, burnished antique gold and dark slate heavy plate armor, winged lightning pauldrons, wielding crackling cyan-gold thunder lance, A-pose, PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Vân Lôi Điểu Tinh (Đánh xa · Kim)",
        "glb": "quai_m10_van_loi_dieu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m10_van_loi_dieu.png",
        "spec": "2.95m × 1.35m × 1.75m | Tâm ngực (0,0,0), T-wing sải phẳng | 3.800 tris",
        "prompt": "3D game asset, mythical Vietnamese golden Lac-bird thunder spirit, gleaming bronze-gold plumage with electric cyan wingtips and triple crest crown, wings spread flat horizontally in T-pose, epic fantasy PBR"
    },
    {
        "cat": "h1_quai", "catLabel": "Quái & Boss Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đại Boss Vùng 1", "name": "Đại Boss Cự Thần Lôi Ấn (Trấn Ải Đỉnh Tản Viên)",
        "glb": "boss_dinh_tan_vien.glb", "destDir": r"src\assets\quai-vat", "img": "boss_dinh_tan_vien.png",
        "spec": "2.90m × 5.50m × 2.20m | Giữa 2 chân y=0, A-pose | 11.000 tris",
        "prompt": "3D game asset, colossal 5.5m ancient Vietnamese Dong Son bronze storm colossus boss, dark oxidized black-bronze body riven with molten gold fissures, Lac-bird war crown, massive 12-ray Dong Son thunder-drum sun halo wheel floating behind back, wielding giant bronze greatsword, A-pose, AAA ARPG boss PBR"
    },

    # ================= NHÓM 2: QUÁI & ĐẠI BOSS HỒI 2 (MAP 11 -> MAP 20) — 22 MÓN CẦN DỰNG =================
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 11 · Ngã ba Bạch Hạc", "name": "Thủy Giao Tam Giang (Cận chiến · Thủy)",
        "glb": "quai_m11_thuy_giao.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m11_thuy_giao.png",
        "spec": "1.5m × 2.5m × 2.6m | Bụng chạm y=0, Coiled S-pose | 6.000 tris",
        "prompt": "Vietnamese dark-fantasy river flood serpent-drake with teal-jade scales, bronze dorsal fins and glowing cyan whiskers, coiled battle stance, NO human bones, 3D game asset PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 11 · Ngã ba Bạch Hạc", "name": "Phù Sa Thủy Tinh (Đánh xa · Thủy)",
        "glb": "quai_m11_phu_sa_linh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m11_phu_sa_linh.png",
        "spec": "1.3m × 2.3m × 1.3m | Đáy xoáy y=0, Floating A-pose | 5.000 tris",
        "prompt": "Floating elemental river-silt water spirit formed from swirling reddish alluvial water and glowing cyan jade ribbons wearing verdigris Dong Son bronze bracers, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 12 · Bãi bồi chôn làng", "name": "Sa Giáp Cự Giải (Cận chiến · Thổ)",
        "glb": "quai_m12_sa_giap_giai.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m12_sa_giap_giai.png",
        "spec": "2.4m × 1.8m × 2.0m | Đáy chân y=0, Symmetrical stance | 5.500 tris",
        "prompt": "Giant armored alluvial river-crab monster carrying sunken ancient Vietnamese terracotta roof tiles and mossy stone fragments fused onto its shell, glowing amber eyes, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 12 · Bãi bồi chôn làng", "name": "Tượng Đất Phù Sa (Đánh xa · Thổ)",
        "glb": "quai_m12_tuong_dat_phu_sa.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m12_tuong_dat_phu_sa.png",
        "spec": "1.5m × 2.4m × 1.3m | Giữa 2 chân y=0, A-pose | 5.500 tris",
        "prompt": "Animated ancient Vietnamese communal-house terracotta guardian statue half-crusted in golden river sand with glowing amber earth vortex core in chest, NO skulls, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 13 · Bãi dâu tơ trắng", "name": "Thiên Tằm Độc Yêu (Cận chiến · Mộc)",
        "glb": "quai_m13_thien_tam_yeu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m13_thien_tam_yeu.png",
        "spec": "1.8m × 1.9m × 2.6m | Bụng chạm y=0, Reared stance | 5.500 tris",
        "prompt": "Monstrous giant jade-and-ivory demonic silkworm beast wrapped in glowing silver silk threads and dark bronze mandibles, dark fantasy Vietnamese folklore monster, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 13 · Bãi dâu tơ trắng", "name": "Bạch Điệp Tơ Nữ (Đánh xa · Mộc)",
        "glb": "quai_m13_bach_diep_nu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m13_bach_diep_nu.png",
        "spec": "2.3m × 2.4m × 1.2m | Floating T-wing A-pose | 6.000 tris",
        "prompt": "Mystical Vietnamese silkmoth spirit maiden with luminous pearl-white and emerald moth wings, flowing silk robe and bronze hairpin, hovering gracefully, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 14 · Thành Cổ Loa", "name": "Cổ Loa Đồng Giáp Vệ (Cận chiến · Kim)",
        "glb": "quai_m14_co_loa_giap_ve.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m14_co_loa_giap_ve.png",
        "spec": "1.5m × 2.4m × 1.3m | Giữa 2 chân y=0, A-pose | 6.500 tris",
        "prompt": "Ancient Au Lac Co Loa bronze automaton sentinel wearing green-patina Dong Son spiral armor, enclosed bronze bird-crest helmet, carrying round bronze shield and halberd, NO bones, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 14 · Thành Cổ Loa", "name": "Thần Cơ Xạ Thủ (Đánh xa · Kim)",
        "glb": "quai_m14_than_co_xa_thu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m14_than_co_xa_thu.png",
        "spec": "1.4m × 2.3m × 1.4m | Giữa 2 chân y=0, A-pose | 6.000 tris",
        "prompt": "Ancient Co Loa mechanical bronze crossbowman automaton with enclosed Dong Son bronze face-mask and repeating multi-bolt bronze crossbow, glowing golden core, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 14 · Tiểu Boss Cổ Loa", "name": "Hộ Thành Thần Cơ Cự Tượng · Cổ Loa (Đại Boss Map 14)",
        "glb": "boss_co_loa_cu_tuong.glb", "destDir": r"src\assets\quai-vat", "img": "boss_co_loa_cu_tuong.png",
        "spec": "3.6m × 4.9m × 3.0m | Giữa 2 chân y=0, Heavy A-pose | 14.000 tris",
        "prompt": "Colossal 5m ancient Vietnamese Co Loa bronze-and-stone mechanical guardian colossus embossed with Dong Son spiral sun runes, giant repeating bronze crossbow mounted on right arm and round Dong Son drum shield on left arm, enclosed horned bronze helmet, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 15 · Làng gốm Bát Tràng", "name": "Hỏa Đào Khôi Lỗi (Cận chiến · Hỏa)",
        "glb": "quai_m15_hoa_dao_khoi_loi.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m15_hoa_dao_khoi_loi.png",
        "spec": "1.9m × 2.6m × 1.6m | Giữa 2 chân y=0, A-pose | 6.500 tris",
        "prompt": "Heavy Bat Trang blue-and-white crackled porcelain kiln golem with molten orange kiln-fire glowing inside ceramic cracks, wielding a giant kiln brick war-mallet, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 15 · Làng gốm Bát Tràng", "name": "Huyết Men Hỏa Linh (Đánh xa · Hỏa)",
        "glb": "quai_m15_huyet_men_linh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m15_huyet_men_linh.png",
        "spec": "1.5m × 2.4m × 1.4m | Floating A-pose | 5.000 tris",
        "prompt": "Swirling kiln-fire elemental spirit armored in floating cobalt-blue and white Vietnamese porcelain shards, blazing orange flame core, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 16 · Đê vỡ sông Hồng", "name": "Thiết Ngưu Lũ Ma (Cận chiến · Thổ)",
        "glb": "quai_m16_thiet_nguu_ma.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m16_thiet_nguu_ma.png",
        "spec": "2.1m × 2.7m × 2.2m | Giữa 2 chân y=0, Heavy A-pose | 6.800 tris",
        "prompt": "Hulking corrupted mud-and-stone water-buffalo minotaur juggernaut bound in broken iron dike chains and mossy dike stones, glowing amber eyes, Vietnamese dark fantasy PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 16 · Đê vỡ sông Hồng", "name": "Xoáy Lũ Thủy Quái (Đánh xa · Thủy)",
        "glb": "quai_m16_xoay_lu_quai.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m16_xoay_lu_quai.png",
        "spec": "1.8m × 2.5m × 1.8m | Đáy xoáy y=0, Floating vortex | 5.200 tris",
        "prompt": "Raging muddy Red River flood-vortex elemental monster with swirling silt-red water tentacles and broken bamboo dike stakes orbiting its glowing core, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 17 · Đầm Dạ Trạch", "name": "Đầm Trạch Độc Xà (Cận chiến · Mộc)",
        "glb": "quai_m17_dam_trach_xa.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m17_dam_trach_xa.png",
        "spec": "1.7m × 2.5m × 2.4m | Bụng y=0, Coiled strike pose | 5.800 tris",
        "prompt": "Giant Da Trach marsh cobra monster with dark emerald-moss scales, lotus-leaf hood frills and glowing venomous green fangs, coiled strike stance, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 17 · Đầm Dạ Trạch", "name": "Hồ Điệp Chướng Khí (Đánh xa · Mộc)",
        "glb": "quai_m17_ho_diep_suong.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m17_ho_diep_suong.png",
        "spec": "2.2m × 2.3m × 1.4m | Tâm ngực (0,0,0), T-wing hover | 5.200 tris",
        "prompt": "Bioluminescent marsh miasma phantom butterfly monster with tattered jade-and-violet lotus wings trailing glowing swamp spores, dark fantasy PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 18 · Chợ đêm Phố Hiến", "name": "Âm Dương Thương Khách (Cận chiến · Hỏa)",
        "glb": "quai_m18_am_duong_khach.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m18_am_duong_khach.png",
        "spec": "1.6m × 2.4m × 1.3m | Giữa 2 chân y=0, A-pose | 6.500 tris",
        "prompt": "Corrupted Pho Hien night-market phantom swordsman wearing dark brocade merchant-warrior coat and theatrical bronze demon half-mask (NO skull), dual glowing flame sabers, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 18 · Chợ đêm Phố Hiến", "name": "Linh Đèn Kéo Quân (Đánh xa · Hỏa)",
        "glb": "quai_m18_linh_den_keo_quan.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m18_linh_den_keo_quan.png",
        "spec": "1.4m × 2.5m × 1.4m | Tâm đèn (0,0,0), Floating upright | 5.000 tris",
        "prompt": "Possessed Vietnamese hexagonal spinning shadow-lantern spirit (Den Keo Quan) crafted of dark lacquered wood, bronze frame and glowing crimson paper silhouette panels, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 19 · Bến Bình Than", "name": "Đông A Thủy Quân Tà Hóa (Cận chiến · Thủy)",
        "glb": "quai_m19_thuy_quan_ta_hoa.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m19_thuy_quan_ta_hoa.png",
        "spec": "1.6m × 2.5m × 1.4m | Giữa 2 chân y=0, A-pose, mặt nạ kín | 6.800 tris",
        "prompt": "Possessed ancient Tran-dynasty heavy naval halberdier in dark bronze lamellar armor and FULL ENCLOSED bronze tiger-dragon war mask (ZERO skull/skeleton), wielding bronze polearm, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 19 · Bến Bình Than", "name": "Hỏa Tiễn Xa Binh (Đánh xa · Hỏa)",
        "glb": "quai_m19_hoa_tien_xa.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m19_hoa_tien_xa.png",
        "spec": "1.4m × 2.3m × 1.5m | Giữa 2 chân y=0, A-pose, mặt nạ kín | 6.200 tris",
        "prompt": "Ancient Vietnamese naval fire-lance gunner wearing iron conical war hat, FULL ENCLOSED dark bronze face-guard mask (ZERO skull) and bronze dragon-mouth hand-cannon, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 20 · Cửa biển Ngư Tinh", "name": "Ngư Tinh Chiến Giáp (Cận chiến · Thủy)",
        "glb": "quai_m20_ngu_tinh_chien_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m20_ngu_tinh_chien_giap.png",
        "spec": "2.0m × 2.7m × 1.8m | Giữa 2 chân y=0, Heavy A-pose | 7.000 tris",
        "prompt": "Towering abyssal fish-man warrior armored in barnacle-crusted ancient bronze plates and shark-fin pauldrons, wielding a heavy corroded bronze sea-trident, NO human bones, PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 20 · Cửa biển Ngư Tinh", "name": "Hải Yêu Cửa Sông (Đánh xa · Thủy)",
        "glb": "quai_m20_hai_yeu_cua_song.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m20_hai_yeu_cua_song.png",
        "spec": "1.8m × 2.5m × 1.6m | Floating A-pose | 6.000 tris",
        "prompt": "Abyssal estuary siren-elemental with bioluminescent cyan jellyfish fins, coral crown and swirling crimson-and-cyan water orbs, dark fantasy Vietnamese sea monster PBR"
    },
    {
        "cat": "h2_quai", "catLabel": "Quái & Boss Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 20 · Đại Boss Vùng 2", "name": "Đại Boss Trấn Ải Cửa Biển · Cự Quái Ngư Tinh",
        "glb": "boss_ngu_tinh_tran_hai.glb", "destDir": r"src\assets\quai-vat", "img": "boss_ngu_tinh_tran_hai.png",
        "spec": "4.2m × 5.5m × 3.8m | Giữa 2 chân y=0, Heavy A-pose | 16.000 tris",
        "prompt": "Colossal 5.5m ancient Vietnamese folklore sea-demon leviathan warlord (Ngu Tinh) with dark teal abyssal scales, barnacle-encrusted golden Dong Son bronze war-armor, glowing amber eyes, dorsal fins and massive three-pronged bronze sea trident, NO human skulls, PBR"
    },

    # ================= NHÓM 3: KỲ QUAN & ĐẠO CỤ HỒI 1 (MAP 2 -> MAP 10) — 28 MÓN CẦN DỰNG =================
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 2 · Suối Đá Bạc", "name": "Vách Đá Thác Đá Bạc Thượng Nguồn",
        "glb": "m02_vach_thac_da_bac.glb", "destDir": r"src\assets\canh-quan", "img": "m02_vach_thac_da_bac.png",
        "spec": "11.0m × 7.8m × 4.5m | Tâm đáy minY=0 | 3.600 tris",
        "prompt": "Craggy wet dark-slate waterfall cliff rock formation covered in lush green moss with stepped cascade ledges, game environment asset PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 2 · Suối Đá Bạc", "name": "Cầu Gỗ Dây Thừng Rêu Phong",
        "glb": "m02_cau_go_day_thung.glb", "destDir": r"src\assets\canh-quan", "img": "m02_cau_go_day_thung.png",
        "spec": "7.6m × 1.5m × 16.0m | Tâm đáy minY=0 | 2.800 tris",
        "prompt": "Ancient weathered dark ironwood plank bridge overgrown with wet moss, thick timber posts with bronze bands and sagging hemp rope handrails, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 2 · Suối Đá Bạc", "name": "Bệ Đá Cuội Mạch Linh Tuyền (Tương tác hồi máu)",
        "glb": "m02_mach_linh_tuyen.glb", "destDir": r"src\assets\canh-quan", "img": "m02_mach_linh_tuyen.png",
        "spec": "4.6m × 0.45m × 4.6m | Tâm đáy minY=0 | 1.200 tris",
        "prompt": "Circular silver river-cobble spring basin inlaid with ancient Vietnamese Dong Son bronze wave runes, glowing turquoise water pool, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 3 · Bãi Cọc Bạch Đằng", "name": "Cọc Gỗ Lim Bạch Đằng Bịt Đồng",
        "glb": "m03_coc_go_lim_bach_dang.glb", "destDir": r"src\assets\canh-quan", "img": "m03_coc_go_lim_bach_dang.png",
        "spec": "0.55m × 3.4m × 0.55m | Đáy gốc cọc minY=0 | 650 tris",
        "prompt": "Sharpened ancient Vietnamese Bach Dang ironwood river stake, wet dark bark, verdigris oxidized bronze reinforcing collar band near sharp conical tip, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 3 · Bãi Cọc Bạch Đằng", "name": "Xác Chiến Thuyền Cổ Vỡ Đôi Mắc Cọc",
        "glb": "m03_xac_chien_thuyen_vo.glb", "destDir": r"src\assets\canh-quan", "img": "m03_xac_chien_thuyen_vo.png",
        "spec": "8.2m × 5.8m × 17.2m | Tâm đáy minY=0 | 7.500 tris",
        "prompt": "Shattered ancient wooden naval warship wreck impaled on giant sharpened ironwood river stakes, walkable dark planked battle deck, broken wooden mast with torn rigging, woven rattan shields on gunwales, dark historical fantasy PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 3 · Bãi Cọc Bạch Đằng", "name": "Trụ Cọc Đồng Trấn Giang (Tương tác)",
        "glb": "m03_tru_coc_dong_tran_giang.glb", "destDir": r"src\assets\canh-quan", "img": "m03_tru_coc_dong_tran_giang.png",
        "spec": "1.8m × 2.1m × 1.8m | Tâm đáy minY=0 | 1.400 tris",
        "prompt": "Master river-sealing wooden stake capped with heavy octagonal verdigris Dong Son bronze head engraved with Lac birds, muddy estuary stone base, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 4 · Hang Con Moong", "name": "Đại Trụ Thạch Nhũ Chống Trời & Ốc Hóa Thạch",
        "glb": "m04_dai_tru_thach_nhu.glb", "destDir": r"src\assets\canh-quan", "img": "m04_dai_tru_thach_nhu.png",
        "spec": "9.2m × 9.0m × 9.2m | Tâm đáy minY=0 | 4.200 tris",
        "prompt": "Colossal prehistoric wet limestone cavern floor-to-ceiling stalagmite-stalactite column with fluted mineral ribs and fossilized spiral river snail shells around base, NO human bones, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 4 · Hang Con Moong", "name": "Bia Đá Khắc Hươu Cổ & Chim Lạc Phát Sáng",
        "glb": "m04_vach_khac_thu_co.glb", "destDir": r"src\assets\canh-quan", "img": "m04_vach_khac_thu_co.png",
        "spec": "1.9m × 2.8m × 0.95m | Tâm đáy minY=0 | 1.500 tris",
        "prompt": "Prehistoric dark limestone cave stele monolith engraved with glowing golden-amber ancient deer, sun-star and Lac bird petroglyphs, small stone fire bowl at base, strictly NO human skulls, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 4 · Hang Con Moong", "name": "Cụm Thạch Nhũ Rung Chấn (Bẫy rơi)",
        "glb": "m04_thach_nhu_roi.glb", "destDir": r"src\assets\canh-quan", "img": "m04_thach_nhu_roi.png",
        "spec": "1.0m × 2.3m × 1.0m | Pivot tại mặt phẳng đỉnh trên cùng | 700 tris",
        "prompt": "Jagged cluster of wet cave limestone stalactite spikes pointing downward, pivot at flat top base, glowing amber mineral cracks, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 5 · Thủy Động Tràng An", "name": "Vòm Thủy Động Hàm Rồng Tràng An",
        "glb": "m05_vom_dong_ham_rong.glb", "destDir": r"src\assets\canh-quan", "img": "m05_vom_dong_ham_rong.png",
        "spec": "14.5m × 7.2m × 5.5m | Tâm đáy minY=0 | 5.800 tris",
        "prompt": "Colossal Vietnamese Ninh Binh karst limestone water-cavern archway shaped like a fanged dragon jaw overhanging black water, stalactite fangs and glowing emerald mineral eyes, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 5 · Thủy Động Tràng An", "name": "Thuyền Rồng Gỗ Cổ 25m Neo Xích Đồng",
        "glb": "m05_thuyen_rong_co_xich.glb", "destDir": r"src\assets\canh-quan", "img": "m05_thuyen_rong_co_xich.png",
        "spec": "8.6m × 3.2m × 19.5m | Tâm đáy thuyền minY=0 | 7.200 tris",
        "prompt": "Ancient 25m half-sunken carved dark wooden Vietnamese ceremonial Dragon Boat with walkable planked deck, sculpted bronze-trimmed dragon figurehead prow, upturned tail stern, heavy oxidized bronze anchor chains, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 5 · Thủy Động Tràng An", "name": "Đèn Hoa Đăng Đồng Cổ & Hoa Súng Tím",
        "glb": "m05_hoa_dang_hoa_sung.glb", "destDir": r"src\assets\canh-quan", "img": "m05_hoa_dang_hoa_sung.png",
        "spec": "1.4m × 0.45m × 1.4m | Mặt nước y=0 | 900 tris",
        "prompt": "Floating antique bronze lotus lantern glowing with warm golden candlelight beside glowing violet water-lily blossoms on dark green lily pads, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 6 · Đèo Hải Vân", "name": "Cửa Ải Hải Vân Quan & Vọng Hải Lâu",
        "glb": "m06_hai_van_quan.glb", "destDir": r"src\assets\canh-quan", "img": "m06_hai_van_quan.png",
        "spec": "19.5m × 5.8m × 5.2m | Tâm đáy cổng minY=0 | 7.800 tris",
        "prompt": "Historic Vietnamese Hai Van Quan mountain-pass brick and granite fortress gatehouse, wide central stone archway, gold-inlaid stone plaque HAI VAN QUAN, crenellated battlements, two-tier curved yin-yang clay tile watchtower pavilion on top, weathered moss patina, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 6 · Đèo Hải Vân", "name": "Thần Công Đồng Xanh Cổ Trên Bờ Thành",
        "glb": "m06_than_cong_dong_xanh.glb", "destDir": r"src\assets\canh-quan", "img": "m06_than_cong_dong_xanh.png",
        "spec": "1.2m × 1.3m × 2.6m | Đáy bánh xe minY=0 | 1.900 tris",
        "prompt": "Antique 19th-century Vietnamese oxidized verdigris green-bronze coastal fortress cannon mounted on weathered dark ironwood wheeled carriage, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 6 · Đèo Hải Vân", "name": "Đại Kỳ Đỏ Đông Sơn Phần Phật",
        "glb": "m06_dai_ky_dong_son.glb", "destDir": r"src\assets\canh-quan", "img": "m06_dai_ky_dong_son.png",
        "spec": "1.8m × 3.9m × 0.35m | Đáy cán cờ minY=0 | 800 tris",
        "prompt": "Tattered ancient crimson Vietnamese war banner emblazoned with golden 12-ray Dong Son sun-drum emblem on tall dark wooden spear pole, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 7 · Thung Lũng Mai Châu", "name": "Nhà Sàn Gỗ Mái Lá Khau Cút Mai Châu",
        "glb": "m07_nha_san_mai_chau.glb", "destDir": r"src\assets\canh-quan", "img": "m07_nha_san_mai_chau.png",
        "spec": "4.6m × 4.1m × 3.4m | Chân cột nhà sàn minY=0 | 4.400 tris",
        "prompt": "Authentic Vietnamese Thai/Muong traditional wooden stilt house, dark timber stilts, notched wooden ladder, woven bamboo walls, steep palm-thatch gable roof with crossed khau-cut wooden horn finials and glowing red paper lantern, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 7 · Thung Lũng Mai Châu", "name": "Guồng Nước 12 Ống Tre Bản Cổ",
        "glb": "m07_guong_nuoc_tre.glb", "destDir": r"src\assets\canh-quan", "img": "m07_guong_nuoc_tre.png",
        "spec": "1.8m × 4.8m × 4.8m | Chân giá gỗ minY=0 (bánh guồng tách trục quay) | 2.400 tris",
        "prompt": "Traditional Vietnamese highland bamboo and dark timber waterwheel with 12 bamboo water tubes and woven paddles, A-frame timber stand and bamboo aqueduct flume, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 7 · Thung Lũng Mai Châu", "name": "Chiêng Đồng Đầu Bản (Tương tác sóng âm Kim)",
        "glb": "m07_chieng_dong_dau_ban.glb", "destDir": r"src\assets\canh-quan", "img": "m07_chieng_dong_dau_ban.png",
        "spec": "2.7m × 2.5m × 0.75m | Chân khung gỗ minY=0 | 1.600 tris",
        "prompt": "Ornate Dong Son sun-star bronze gong with raised central boss suspended on carved dark timber gateway frame, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Nắp Hầm Gỗ Ngụy Trang Lá Khô & Ụ Mối Thông Hơi",
        "glb": "m08_nap_ham_u_moi.glb", "destDir": r"src\assets\canh-quan", "img": "m08_nap_ham_u_moi.png",
        "spec": "1.4m × 1.2m × 1.4m | Mặt đất minY=0 | 1.100 tris",
        "prompt": "Camouflaged slatted dark-wood subterranean trapdoor hatch covered in dry forest leaves cracked slightly open with warm firelight, paired with conical red-clay termite mound air vent, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Giếng Nước Ngầm Đá Ong & Bếp Âm Hoàng Cầm",
        "glb": "m08_gieng_ngam_bep_am.glb", "destDir": r"src\assets\canh-quan", "img": "m08_gieng_ngam_bep_am.png",
        "spec": "3.2m × 1.9m × 3.2m | Tâm đáy minY=0 | 2.400 tris",
        "prompt": "Ancient subterranean round red-laterite brick water well with wooden windlass beam beside a recessed smokeless red-clay earth hearth glowing with embers and clay pot, NO modern items, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Bẫy Hầm Chông Tre Bật Nắp (Bẫy địa đạo)",
        "glb": "m08_bay_ham_chong_tre.glb", "destDir": r"src\assets\canh-quan", "img": "m08_bay_ham_chong_tre.png",
        "spec": "2.0m × 0.85m × 2.0m | Viền miệng hầm y=0 | 1.300 tris",
        "prompt": "Ancient subterranean split woven-bamboo pitfall trapdoor grate opening over sharpened bamboo punji stakes in dark red-clay pit, NO bones, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Ống Thông Khói Phụt Linh Hỏa (Tương tác)",
        "glb": "m08_ong_thong_khoi_hoa.glb", "destDir": r"src\assets\canh-quan", "img": "m08_ong_thong_khoi_hoa.png",
        "spec": "1.1m × 1.7m × 1.1m | Tâm đáy minY=0 | 1.100 tris",
        "prompt": "Ancient banded red-terracotta and bronze subterranean kiln fire-vent chimney glowing with molten ember core at top, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Cổng Tam Quan Đá & Thành Rồng Đền Thượng (Tôn nghiêm)",
        "glb": "m09_tam_quan_den_thuong.glb", "destDir": r"src\assets\canh-quan", "img": "m09_tam_quan_den_thuong.png",
        "spec": "16.0m × 5.5m × 9.5m | Tâm đáy bậc thềm minY=0 | 6.800 tris",
        "prompt": "Majestic intact ancient Vietnamese mossy grey-stone Tam Quan triple-arch temple gate with two-tier curved yin-yang tile roofs, golden lotus finials, carved stone dragon staircase balustrades and bronze tripod incense censers, dignified and sacred, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Núi Đá Phù Văn Sơn Tinh Đè Xúc Tu Hóa Đá",
        "glb": "m09_nui_son_tinh_chan_lu.glb", "destDir": r"src\assets\canh-quan", "img": "m09_nui_son_tinh_chan_lu.png",
        "spec": "5.8m × 5.6m × 5.2m | Tâm đáy minY=0 | 3.400 tris",
        "prompt": "Colossal craggy mountain boulder engraved with glowing golden Dong Son sun runes hurled down to crush giant petrified dark-stone sea-monster tentacles, mythic Vietnamese epic prop PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Gác Chuông Đồng Hộ Thánh (Tăng chí mạng)",
        "glb": "m09_chuong_dong_ho_thanh.glb", "destDir": r"src\assets\canh-quan", "img": "m09_chuong_dong_ho_thanh.png",
        "spec": "2.8m × 3.8m × 2.8m | Tâm bệ đá minY=0 | 2.600 tris",
        "prompt": "Sacred four-pillar stone temple belfry with curved yin-yang tile roof housing a gleaming golden-bronze Vietnamese temple bell embossed with dragons, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Đôi Sừng Rồng Hóa Thạch Nứt Mạch Vàng (16m)",
        "glb": "m10_sung_rong_hoa_thach.glb", "destDir": r"src\assets\canh-quan", "img": "m10_sung_rong_hoa_thach.png",
        "spec": "7.5m × 16.5m × 9.5m | Tâm gốc sừng minY=0 | 4.800 tris",
        "prompt": "Colossal 16m curved petrified dark-basalt stone dragon horn sweeping skyward from mountain cliff, riven with glowing molten-gold dragon-vein fissures, epic boss arena landmark PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Gờ Đá Mắt Rồng Nóng Chảy Thức Tỉnh",
        "glb": "m10_mat_rong_thuc_tinh.glb", "destDir": r"src\assets\canh-quan", "img": "m10_mat_rong_thuc_tinh.png",
        "spec": "7.2m × 2.4m × 4.8m | Tâm đáy minY=0 | 2.200 tris",
        "prompt": "Massive petrified dark basalt dragon brow ridge framing a colossal glowing molten-gold vertical-slit dragon eye fissure embedded in mountain stone, PBR"
    },
    {
        "cat": "h1_canh", "catLabel": "Kỳ Quan & Đạo Cụ Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Đại Trụ Lục Giác Đông Sơn & Xích Đồng Trấn Thiên",
        "glb": "m10_dai_tru_xich_dong.glb", "destDir": r"src\assets\canh-quan", "img": "m10_dai_tru_xich_dong.png",
        "spec": "3.1m × 7.0m × 3.1m | Tâm đáy trụ minY=0 | 2.600 tris",
        "prompt": "Towering 7m hexagonal dark basalt totem pillar engraved with glowing golden Dong Son thunder runes, heavy burnished bronze shackle collar and giant golden-bronze chain links, PBR"
    },

    # ================= NHÓM 4: 9 ĐÈN NGUỒN SÁNG BẢN ĐỊA HỒI 1 (MAP 2 -> MAP 10) =================
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 2 · Suối Đá Bạc", "name": "Chồng Đá Cuội Cắm Đuốc Dầu (cairn_torch)",
        "glb": "den_m02_chong_cuoi_duoc.glb", "destDir": r"src\assets\canh-quan", "img": "den_m02_chong_cuoi_duoc.png",
        "spec": "0.85m × 2.15m × 0.85m | fireY = 2.18m | 700 tris",
        "prompt": "Stacked wet river-cobble stone cairn holding a resinous ironwood bamboo torch wrapped in hemp rope, moss accents, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 3 · Bãi Cọc Bạch Đằng", "name": "Cọc Gỗ Lim Treo Đèn Bão Đồng (bach_dang_lantern)",
        "glb": "den_m03_coc_treo_den_bao.glb", "destDir": r"src\assets\canh-quan", "img": "den_m03_coc_treo_den_bao.png",
        "spec": "0.90m × 2.55m × 0.70m | fireY = 2.02m | 850 tris",
        "prompt": "Tilted sharpened Bach Dang ironwood river stake with bronze band and iron hook suspending an antique bronze storm lantern, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 4 · Hang Con Moong", "name": "Chậu Lửa Đá Cổ Khắc Hình Thú (cave_brazier)",
        "glb": "den_m04_chau_lua_da_co.glb", "destDir": r"src\assets\canh-quan", "img": "den_m04_chau_lua_da_co.png",
        "spec": "0.95m × 1.55m × 0.95m | fireY = 1.58m | 800 tris",
        "prompt": "Prehistoric rough carved limestone stalagmite pedestal topped with round stone ember fire bowl engraved with amber petroglyph lines, NO bones, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 5 · Thủy Động Tràng An", "name": "Đài Sen Đồng Tràng An (lotus_pedestal)",
        "glb": "den_m05_dai_sen_dong.glb", "destDir": r"src\assets\canh-quan", "img": "den_m05_dai_sen_dong.png",
        "spec": "0.85m × 1.68m × 0.85m | fireY = 1.72m | 950 tris",
        "prompt": "Weathered karst stone pillar crowned with an 8-petal verdigris Dong Son bronze lotus fire bowl, Vietnamese water-temple prop PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 6 · Đèo Hải Vân", "name": "Chậu Lửa Sắt Rèn Thành Điệp (fortress_brazier)",
        "glb": "den_m06_chau_lua_thanh_diep.glb", "destDir": r"src\assets\canh-quan", "img": "den_m06_chau_lua_thanh_diep.png",
        "spec": "0.92m × 1.82m × 0.92m | fireY = 1.86m | 900 tris",
        "prompt": "Heavy granite fortress battlement plinth supporting a blackened wrought-iron tripod war brazier basket with bronze rivets, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 7 · Thung Lũng Mai Châu", "name": "Cột Tre Treo Đèn Lồng Lụa Đỏ (village_lantern)",
        "glb": "den_m07_cot_tre_den_long.glb", "destDir": r"src\assets\canh-quan", "img": "den_m07_cot_tre_den_long.png",
        "spec": "0.95m × 2.65m × 0.65m | fireY = 2.12m | 750 tris",
        "prompt": "Curved highland bamboo lantern pole tied with rattan lashing suspending a warm glowing red Vietnamese silk-and-bamboo lantern with tassel, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 8 · Địa Đạo Củ Chi", "name": "Trụ Gỗ Đá Ong Đặt Đèn Dầu Mù U (tunnel_lamp)",
        "glb": "den_m08_hoc_den_dau_dia_dao.glb", "destDir": r"src\assets\canh-quan", "img": "den_m08_hoc_den_dau_dia_dao.png",
        "spec": "0.58m × 1.32m × 0.58m | fireY = 1.28m | 650 tris",
        "prompt": "Low subterranean laterite-brick and dark timber tunnel support post holding an antique Vietnamese terracotta coconut-oilwick lamp, NO modern items, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 9 · Chân Núi Tản Viên", "name": "Đỉnh Đồng Tam Túc Hộ Thánh (temple_censer)",
        "glb": "den_m09_dinh_dong_ho_thanh.glb", "destDir": r"src\assets\canh-quan", "img": "den_m09_dinh_dong_ho_thanh.png",
        "spec": "0.95m × 1.85m × 0.95m | fireY = 1.88m | 1.100 tris",
        "prompt": "Sacred Vietnamese bluestone pedestal supporting an ornate golden-bronze tripod temple incense-and-fire censer embossed with dragon clouds, PBR"
    },
    {
        "cat": "h1_den", "catLabel": "Đèn Bản Địa Hồi 1 (Map 2–10)", "doneGlb": False,
        "map": "Map 10 · Đỉnh Đầu Rồng", "name": "Trụ Lửa Vảy Rồng Móng Đồng (dragon_brazier)",
        "glb": "den_m10_tru_lua_vay_rong.glb", "destDir": r"src\assets\canh-quan", "img": "den_m10_tru_lua_vay_rong.png",
        "spec": "1.00m × 2.08m × 1.00m | fireY = 2.12m | 1.000 tris",
        "prompt": "Hexagonal dark basalt dragon-scale obsidian pillar riven with glowing molten-gold cracks, crowned with 3 bronze dragon claws holding lightning fire bowl, PBR"
    },

    # ================= NHÓM 5: 10 ĐẠI KỲ QUAN HỒI 2 (MAP 11 -> MAP 20) =================
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 11 · Ngã ba Bạch Hạc", "name": "Bến Đò Gỗ Cổ & Thuyền Nan Cô Lái Đò Lam",
        "glb": "m11_ben_do_tam_giang.glb", "destDir": r"src\assets\canh-quan", "img": "m11_ben_do_tam_giang.png",
        "spec": "9.4m × 5.2m × 8.6m | Tâm đáy minY=0 | 3.500 tris",
        "prompt": "Weathered ancient Vietnamese wooden river ferry pier with bamboo mooring posts, warm hanging oil lantern and traditional wooden sampan ferry boat with oars, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 12 · Bãi bồi chôn làng", "name": "Mái Đình Cổ Ngói Mũi Hài Bị Chôn Cát",
        "glb": "m12_mai_dinh_chon_cat.glb", "destDir": r"src\assets\canh-quan", "img": "m12_mai_dinh_chon_cat.png",
        "spec": "11.2m × 5.8m × 8.3m | Tâm đáy minY=0 | 4.500 tris",
        "prompt": "Ancient Vietnamese communal temple curved roof (Mai Dinh) with terracotta dragon-crest ridges and mossy fish-scale tiles half-buried emerging out of golden alluvial sand dunes, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 13 · Bãi dâu tơ trắng", "name": "Đại Kén Tằm Khổng Lồ Trói Xích Đồng",
        "glb": "m13_ken_tam_khong_lo.glb", "destDir": r"src\assets\canh-quan", "img": "m13_ken_tam_khong_lo.png",
        "spec": "8.8m × 9.1m × 8.8m | Tâm đáy minY=0 | 3.800 tris",
        "prompt": "House-sized translucent luminous pearl-white silkworm cocoon pulsed with emerald spirit light from within, bound to mossy stone anchors by heavy verdigris Dong Son bronze chains, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 14 · Thành Cổ Loa", "name": "Đài Nỏ Thần Liên Châu Cổ Loa Khổng Lồ",
        "glb": "m14_no_than_co_loa.glb", "destDir": r"src\assets\canh-quan", "img": "m14_no_than_co_loa.png",
        "spec": "10.2m × 7.8m × 9.2m | Tâm bệ đá ong minY=0 | 5.000 tris",
        "prompt": "Monumental ancient Vietnamese Co Loa divine multi-shot siege crossbow (No Than Lien Chau) forged from green-patina Dong Son bronze and ironwood on a carved laterite stone altar, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 14 · Thành Cổ Loa (ĐÃ XONG)", "name": "Cổng Thành Đất Cổ Loa (Vọng lâu mái tranh)",
        "glb": "co_loa_cong_thanh.glb", "destDir": r"src\assets\do-vat", "img": "co_loa_cong_thanh.png",
        "spec": "Đã lắp vào Map 14 (8.95m × 7.5m × 3.7m · 13.984 tris · 1.063 KB)",
        "prompt": "Ancient Vietnamese Co Loa citadel gate, two laterite block towers with an open passage between them, wooden watchtower with thatched roof on top, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 14 · Thành Cổ Loa (ĐÃ XONG)", "name": "Ụ Hỏa Hồi (Chòi canh trên mặt thành)",
        "glb": "co_loa_u_hoa_hoi.glb", "destDir": r"src\assets\do-vat", "img": "co_loa_u_hoa_hoi.png",
        "spec": "Đã lắp vào Map 14 (3.8m × 4.2m × 3.5m · 6.782 tris · 427 KB)",
        "prompt": "Ancient Vietnamese wooden watch platform with thatched roof, bronze fire cauldron and bronze-tipped spears, open sides, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 14 · Thành Cổ Loa (ĐÃ XONG)", "name": "Rào Cọc Gỗ và Tre",
        "glb": "co_loa_rao_coc.glb", "destDir": r"src\assets\do-vat", "img": "co_loa_rao_coc.png",
        "spec": "Đã lắp vào Map 14 (3.25m × 2.2m × 0.23m · 2.446 tris · 239 KB)",
        "prompt": "Straight palisade fence section of sharpened wooden stakes and bamboo poles lashed with rope to two horizontal beams, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 14 · Thành Cổ Loa (ĐÃ XONG)", "name": "Điện Ngự Triều (Mái ngói đỏ, đôi ngựa đá)",
        "glb": "co_loa_dien_ngu_trieu.glb", "destDir": r"src\assets\do-vat", "img": "co_loa_dien_ngu_trieu.png",
        "spec": "Đã lắp vào Map 14 (11.9m × 7.5m × 9.7m · 14.000 tris · 906 KB)",
        "prompt": "Ancient Vietnamese open royal hall with curved red tiled roof, dark wooden columns, laterite plinth with front steps and two stone horses, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 14 · Thành Cổ Loa (ĐÃ XONG)", "name": "Giếng Ngọc và Am Dưới Gốc Đa",
        "glb": "co_loa_gieng_ngoc.glb", "destDir": r"src\assets\do-vat", "img": "co_loa_gieng_ngoc.png",
        "spec": "Đã lắp vào Map 14 (8.8m × 7.0m × 7.4m · 13.996 tris · 980 KB)",
        "prompt": "Round laterite well with wooden pulley and jade water beside a small tiled shrine under an old banyan tree, on a round laterite base, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 15 · Làng gốm Bát Tràng", "name": "Lò Gốm Bầu Hình Thân Rồng Bát Tràng",
        "glb": "m15_lo_gom_rong.glb", "destDir": r"src\assets\canh-quan", "img": "m15_lo_gom_rong.png",
        "spec": "11.2m × 7.4m × 10.0m | Tâm đáy lò gạch minY=0 | 4.800 tris",
        "prompt": "Traditional Vietnamese Bat Trang stepped brick climbing dragon-kiln (Lo Bau) glowing with warm orange fire inside arched stokeholes, surrounded by stacked blue-and-white porcelain jars, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 16 · Đê vỡ sông Hồng", "name": "Tượng Trâu Đá Trấn Thủy Khổng Lồ",
        "glb": "m16_trau_da_tran_thuy.glb", "destDir": r"src\assets\canh-quan", "img": "m16_trau_da_tran_thuy.png",
        "spec": "9.8m × 7.6m × 9.4m | Tâm bệ đá minY=0 | 4.200 tris",
        "prompt": "Colossal ancient weathered Vietnamese carved bluestone water-buffalo guardian statue engraved with glowing golden flood-sealing Dong Son talismans on a stone dike plinth, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 17 · Đầm Dạ Trạch", "name": "Nón Lá & Cây Gậy Thần Chử Đồng Tử Hóa Đá",
        "glb": "m17_non_gay_da_trach.glb", "destDir": r"src\assets\canh-quan", "img": "m17_non_gay_da_trach.png",
        "spec": "8.6m × 11.0m × 8.6m | Tâm bệ đá minY=0 | 3.800 tris",
        "prompt": "Monumental sacred ancient bamboo staff planted upright in a misty lotus-marsh stone shrine crowned with a glowing jade-inlaid Vietnamese conical hat (Chu Dong Tu relic), PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 18 · Chợ đêm Phố Hiến", "name": "Tháp Đèn Kéo Quân Khổng Lồ Phố Hiến",
        "glb": "m18_thap_den_keo_quan.glb", "destDir": r"src\assets\canh-quan", "img": "m18_thap_den_keo_quan.png",
        "spec": "7.6m × 12.6m × 7.6m | Tâm bệ đá bát giác minY=0 | 5.200 tris",
        "prompt": "Towering 12m Vietnamese hexagonal wooden-and-bronze shadow-carousel lantern pagoda tower (Thap Den Keo Quan) on an octagonal bluestone plinth with warm glowing amber paper warrior silhouettes, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 19 · Bến Bình Than", "name": "Đại Soái Thuyền Đầu Rồng Đông A · Bình Than",
        "glb": "m19_soai_thuyen_binh_than.glb", "destDir": r"src\assets\canh-quan", "img": "m19_soai_thuyen_binh_than.png",
        "spec": "11.4m × 9.6m × 10.0m | Tâm đáy thuyền minY=0 | 6.000 tris",
        "prompt": "Majestic ancient Vietnamese Tran-dynasty carved golden-bronze dragon-prow flagship warship (Soai Thuyen Binh Than) with crimson Dong Son sun war-banners and bronze war-drum deck, PBR"
    },
    {
        "cat": "h2_canh", "catLabel": "Đại Kỳ Quan Hồi 2 (Map 11–20)", "doneGlb": False,
        "map": "Map 20 · Cửa biển Ngư Tinh", "name": "Cổng Vòm Xương Hàm Cự Ngư Trấn Hải",
        "glb": "m20_cong_ham_ngu_tinh.glb", "destDir": r"src\assets\canh-quan", "img": "m20_cong_ham_ngu_tinh.png",
        "spec": "11.6m × 11.2m × 5.4m | Tâm chân cổng minY=0 | 4.600 tris",
        "prompt": "Colossal petrified ancient sea-leviathan jawbone archway encrusted with barnacles, coral and heavy verdigris Dong Son bronze sealing chains at a stormy coastal reef gate, NO human bones, PBR"
    },

    # ================= NHÓM 6: VŨ KHÍ, PHÁP BẢO & GIÁP TRỤ CHƯA CÓ GLB (15 MÓN CỐT LÕI) =================
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí chính · Tán Tu (ĐÃ XONG)", "name": "Đoản Kiếm Đồng Thau — Đã tích hợp tt_dk.glb",
        "glb": "tt_dk.glb", "destDir": r"src\assets\vu-khi", "img": "tt_dk.png",
        "spec": "Đã tích hợp hoàn chỉnh (0.34m × 1.06m × 0.11m · 2.500 tris · 227 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/tt_dk.glb vào nhân vật & Đài Thần Binh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí chính · Xạ Tiễn (ĐÃ XONG)", "name": "Nỏ Liên Châu Âu Lạc — Đã tích hợp xt_no.glb + Dây nỏ 3D động",
        "glb": "xt_no.glb", "destDir": r"src\assets\vu-khi", "img": "xt_no.png",
        "spec": "Đã tích hợp hoàn chỉnh kèm dây nỏ 3D co giãn (0.82m × 0.20m × 0.86m · 3.000 tris · 203 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/xt_no.glb vào Xạ Tiễn & Đài Thần Binh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí chính · Xạ Tiễn (ĐÃ XONG)", "name": "Phi Châm Đồng Đuôi Chỉ Đỏ — Đã tích hợp xt_pc.glb",
        "glb": "xt_pc.glb", "destDir": r"src\assets\vu-khi", "img": "xt_pc.png",
        "spec": "Đã tích hợp hoàn chỉnh trên tay & đạn phóng 3D (0.15m × 0.08m × 0.34m · 2.400 tris · 208 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/xt_pc.glb vào Xạ Tiễn & Đài Thần Binh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí chính · Pháp Sư (ĐÃ XONG)", "name": "Quạt Lông Chim Hạc & Trĩ — Đã tích hợp ps_ql.glb",
        "glb": "ps_ql.glb", "destDir": r"src\assets\vu-khi", "img": "ps_ql.png",
        "spec": "Đã tích hợp hoàn chỉnh trên tay & boomerang xoay 3D (0.55m × 0.72m × 0.06m · 3.058 tris · 261 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/ps_ql.glb vào Pháp Sư & Đài Thần Binh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo phụ · Tán Tu (ĐÃ XONG)", "name": "Ngọc Bội Hộ Tâm Đông Sơn — Đã tích hợp tt_nb.glb",
        "glb": "tt_nb.glb", "destDir": r"src\assets\vu-khi", "img": "tt_nb.png",
        "spec": "Đã tích hợp hoàn chỉnh bên đai lưng Tán Tu (0.19m × 0.34m × 0.03m · 3.222 tris · 283 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/tt_nb.glb vào Tán Tu."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo phụ · Đấu Sĩ (ĐÃ XONG)", "name": "Khiên Tròn Trống Đồng Đông Sơn — Đã tích hợp ds_kh.glb",
        "glb": "ds_kh.glb", "destDir": r"src\assets\vu-khi", "img": "ds_kh.png",
        "spec": "Đã tích hợp hoàn chỉnh trên cẳng tay trái Đấu Sĩ (0.72m × 0.72m × 0.10m · 2.800 tris · 164 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/ds_kh.glb vào cẳng tay trái Đấu Sĩ."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo phụ · Đấu Sĩ (ĐÃ XONG)", "name": "Tù Và Sừng Trâu Bọc Đồng — Đã tích hợp ds_tv.glb",
        "glb": "ds_tv.glb", "destDir": r"src\assets\vu-khi", "img": "ds_tv.png",
        "spec": "Đã tích hợp hoàn chỉnh đeo hông & thổi chiến giốc Đấu Sĩ (0.52m × 0.25m × 0.14m · 1.600 tris · 137 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/ds_tv.glb vào Đấu Sĩ."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Màn chọn nhân vật", "name": "Tinh Hà Phiến",
        "glb": "ttb_thien_ha_phien.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_thien_ha_phien.jpg",
        "spec": "Lỗ Chim Lạc đục thật sau khi có model",
        "prompt": "Open folding war fan, slender silver ribs, deep indigo galaxy fan leaf with a ring of cut-out Lac birds, bronze drum pivot, short jade handle, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Màn chọn nhân vật", "name": "Lạc Hồng Thần Nỗ",
        "glb": "ttb_lac_hong_than_no.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_lac_hong_than_no.jpg",
        "spec": "Không có dây và tên, hai thứ đó làm trong game",
        "prompt": "Divine repeating crossbow of golden bronze and dark ironwood, bow limbs shaped as spread Lac-bird wings, Lac-bird head at the front, jade turtle claw trigger, no string, no bolts, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Đài Thần Binh", "name": "Tản Viên Phủ (Rìu)",
        "glb": "ttb_tan_vien_phu.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_tan_vien_phu.jpg",
        "spec": "Cán trơn cho hai tay; mạch dung nham phát sáng",
        "prompt": "Two-handed battle axe, asymmetric mountain rock blade with lava veins, bronze cutting edge, golden dragon head counterweight, ironwood shaft, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Đài Thần Binh", "name": "Hồng Bàng Cung (Cung)",
        "glb": "ttb_hong_bang_cung.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_hong_bang_cung.jpg",
        "spec": "Không có dây, dây làm trong game; chừa chỗ tay nắm",
        "prompt": "Phoenix war bow, two huge wings of dense layered gold and crimson feathers as limbs, golden phoenix head, slim dark-red grip, no string, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Đài Thần Binh", "name": "Thiên Phạt Trượng (Gậy thần)",
        "glb": "ttb_thien_phat_truong.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_thien_phat_truong.jpg",
        "spec": "Thân dưới trơn để cầm; sét, thiên thạch làm trong game",
        "prompt": "Divine black bronze staff, broken ring of jagged blades holding a storm crystal eye, golden dragon coiled on the upper shaft, spear foot, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Đài Thần Binh", "name": "Táng Tinh Châm (Phi châm)",
        "glb": "ttb_tang_tinh_cham.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_tang_tinh_cham.jpg",
        "spec": "Chỉ dựng MỘT kim, trong game nhân thành chín",
        "prompt": "Single divine throwing needle, faceted black crystal spike with a galaxy inside, ornate gold flame fitting and tail spike, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Thiên Thần Binh · Đài Thần Binh", "name": "Vô Vi (Chuỗi cườm)",
        "glb": "ttb_luan_hoi_chau.glb", "destDir": r"src\assets\thien-than-binh", "img": "ttb_luan_hoi_chau.jpg",
        "spec": "Khó: hạt trong, có phần khuất sau bánh xe",
        "prompt": "Wheel of samsara half gold half obsidian, chain of giant crystal beads, golden dragon head biting a bead, flame tail blade, PBR"
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Pháp bảo phụ · Xạ Tiễn", "name": "Phi Tiễn Đồng Dây Trói (xt_pt)",
        "glb": "xt_pt.glb", "destDir": r"src\assets\vu-khi", "img": "xt_pt.png",
        "spec": "Dài 0.44m | Pivot tại cán gỗ, mũi đồng hướng +Y | 1.400 tris",
        "prompt": "Single 3D game weapon prop, heavy ancient Vietnamese bronze-headed throwing harpoon dart (phi tien) with rattan-wrapped wooden grip, bronze ring pommel and coiled hemp rope, PBR"
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo phụ · Xạ Tiễn (ĐÃ XONG)", "name": "Lôi Châu Đất Nung Bọc Lưới Mây — Đã tích hợp xt_lc.glb",
        "glb": "xt_lc.glb", "destDir": r"src\assets\vu-khi", "img": "xt_lc.png",
        "spec": "Đã tích hợp hoàn chỉnh đai lưng & đạn ném xoay 3D Xạ Tiễn (0.22m × 0.26m × 0.21m · 1.904 tris · 188 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/xt_lc.glb vào Xạ Tiễn."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo phụ · Pháp Sư (ĐÃ XONG)", "name": "Quả Bầu Hồ Lô Thu Yêu — Đã tích hợp ps_qb.glb",
        "glb": "ps_qb.glb", "destDir": r"src\assets\vu-khi", "img": "ps_qb.png",
        "spec": "Đã tích hợp hoàn chỉnh bên eo & bay xoay thu yêu Pháp Sư (0.25m × 0.40m × 0.25m · 1.716 tris · 146 KB)",
        "prompt": "Đã nén và tích hợp src/assets/vu-khi/ps_qb.glb vào Pháp Sư."
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Pháp bảo phụ · Pháp Sư", "name": "Hình Nhân Rơm Thế Mạng Dán Bùa (ps_mt — Bản Huy chốt)",
        "glb": "ps_mt.glb", "destDir": r"src\assets\vu-khi", "img": "ps_mt.png",
        "spec": "Cao 0.75m | Pivot tại mũi cọc tre cắm đất minY=0 | 1.600 tris",
        "prompt": "Single 3D game prop, traditional Vietnamese woven straw decoy effigy doll (hinh nhan the mang) tied with red threads on a sharpened bamboo stake with a yellow red-ink talisman on chest, NO bones, PBR"
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Phòng cụ · Giai 2 Hoàng Giai", "name": "Bộ Chiến Giáp Đồng Đông Sơn (A-Pose chuẩn Mixamo)",
        "glb": "bo_chien_giap_hoang.glb", "destDir": r"src\assets\do-mac", "img": "bo_chien_giap_hoang.png",
        "spec": "Cao 1.74m | Chân chạm y=0, Symmetrical Mixamo A-Pose (rỗng mặt/tay) | 8.500 tris",
        "prompt": "Full-body 3D Vietnamese warrior armor set in symmetrical Mixamo A-pose on hollow invisible form (no face/skin), Dong Son embossed bronze breastplate with 12-ray sun star over dark leather tunic, bronze-trimmed helmet, bracers and greaves, PBR"
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Phòng cụ · Giai 2 Hoàng Giai", "name": "Bộ Đạo Bào Vải Gai Khăn Xếp (A-Pose chuẩn Mixamo)",
        "glb": "bo_dao_bao_hoang.glb", "destDir": r"src\assets\do-mac", "img": "bo_dao_bao_hoang.png",
        "spec": "Cao 1.74m | Chân chạm y=0, Symmetrical Mixamo A-Pose (rỗng mặt/tay) | 7.500 tris",
        "prompt": "Full-body 3D Vietnamese mystic martial scholar robe set in symmetrical Mixamo A-pose on hollow invisible form, folded indigo cloth turban khan-xep with bronze pin, flax-and-indigo robe with bronze lotus belt clasp, cloth boots, PBR"
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Phòng cụ · Giai 3 Huyền Giai", "name": "Bộ Hàn Thiết Chiến Giáp Ngân Văn (A-Pose chuẩn Mixamo)",
        "glb": "bo_chien_giap_huyen.glb", "destDir": r"src\assets\do-mac", "img": "bo_chien_giap_huyen.png",
        "spec": "Cao 1.74m | Chân chạm y=0, Symmetrical Mixamo A-Pose (rỗng mặt/tay) | 9.000 tris",
        "prompt": "Full-body 3D Vietnamese cold-forged dark steel battleplate armor set in symmetrical Mixamo A-pose on hollow invisible form, helmet with silver Lac-bird crest, silver-inlaid dark iron lamellar cuirass, gauntlets and war boots, PBR"
    },
    {
        "cat": "vukhi_giap", "catLabel": "Vũ Khí, Pháp Bảo & Giáp Trụ", "doneGlb": False,
        "map": "Phòng cụ · Giai 3 Huyền Giai", "name": "Bộ Huyền Y Thêu Linh Phù Lam Quang (A-Pose chuẩn Mixamo)",
        "glb": "bo_dao_bao_huyen.glb", "destDir": r"src\assets\do-mac", "img": "bo_dao_bao_huyen.png",
        "spec": "Cao 1.74m | Chân chạm y=0, Symmetrical Mixamo A-Pose (rỗng mặt/tay) | 8.000 tris",
        "prompt": "Full-body 3D Vietnamese midnight-indigo silk Taoist robe set in symmetrical Mixamo A-pose on hollow invisible form, silver lotus crown, flowing dark indigo robe embroidered with glowing cyan spirit talismans, PBR"
    },

    # ================= NHÓM 7: ĐÃ CÓ GLB SẴN TRONG GAME (22 MÓN — THAM CHIẾU, KHÔNG CẦN DỰNG LẠI) =================
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Mãnh Hổ Xám — Đã tích hợp ho_xam.glb",
        "glb": "ho_xam.glb", "destDir": r"src\assets\do-vat", "img": "ho_xam.png",
        "spec": "Cao 1.5m | 5.000 tris | Đã gắn xương chạy/vồ/cào trong game",
        "prompt": "Đã có file src/assets/do-vat/ho_xam.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Tinh Linh Ma Cây Cổ Thụ — Đã tích hợp tinh_linh_cay.glb",
        "glb": "tinh_linh_cay.glb", "destDir": r"src\assets\do-vat", "img": "tinh_linh_cay.png",
        "spec": "Cao 2.8m | 6.000 tris | Đã gắn xương gọi rễ trong game",
        "prompt": "Đã có file src/assets/do-vat/tinh_linh_cay.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Huyệt Boss (ĐÃ XONG)", "name": "Boss Đồng Nhân Kim Quang — Đã tích hợp boss_dong_nhan.glb",
        "glb": "boss_dong_nhan.glb", "destDir": r"src\assets\do-vat", "img": "boss_dong_nhan.png",
        "spec": "Cao 4.5m | Đã tích hợp đủ hoạt ảnh & VFX trong BossRoom.js",
        "prompt": "Đã có file src/assets/do-vat/boss_dong_nhan.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Làng Thát Đoài (ĐÃ XONG)", "name": "NPC Thầy Địa Lý — Đã tích hợp thay_dia_ly.glb",
        "glb": "thay_dia_ly.glb", "destDir": r"src\assets\do-vat", "img": "thay_dia_ly.png",
        "spec": "Cao 1.72m | Đã tích hợp tại Làng Thát Đoài",
        "prompt": "Đã có file src/assets/do-vat/thay_dia_ly.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Làng Thát Đoài (ĐÃ XONG)", "name": "Cổng Làng Đá Ong — Đã tích hợp cong_lang.glb",
        "glb": "cong_lang.glb", "destDir": r"src\assets\do-vat", "img": "cong_lang.png",
        "spec": "Cao 4.6m | 9.000 tris | Đã tích hợp tại Làng",
        "prompt": "Đã có file src/assets/do-vat/cong_lang.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Phế Tích (ĐÃ XONG)", "name": "Trụ Biểu Đá Hoa Sen — Đã tích hợp tru_bieu.glb",
        "glb": "tru_bieu.glb", "destDir": r"src\assets\do-vat", "img": "tru_bieu.png",
        "spec": "Cao 2.8m | 2.500 tris | Đã tích hợp tại Map 1 & Làng",
        "prompt": "Đã có file src/assets/do-vat/tru_bieu.glb hoạt động hoàn chỉnh."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Cổ Trống Đồng Đông Sơn Chìm Đất — 1_trong_dong_co_chim_dat.glb",
        "glb": "1_trong_dong_co_chim_dat.glb", "destDir": r"src\assets\do-vat", "img": "1_trong_dong_co_chim_dat.png",
        "spec": "ĐK 6.2m × Cao 4.8m | Đã tích hợp Quảng trường Map 1",
        "prompt": "Đã có file src/assets/do-vat/1_trong_dong_co_chim_dat.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Cổng Thành Đá Ong Đổ Sập — 2_cong_thanh_da_ong_sap.glb",
        "glb": "2_cong_thanh_da_ong_sap.glb", "destDir": r"src\assets\do-vat", "img": "2_cong_thanh_da_ong_sap.png",
        "spec": "Rộng 8.8m × Cao 5.6m | Đã tích hợp Cổng Tử Khí",
        "prompt": "Đã có file src/assets/do-vat/2_cong_thanh_da_ong_sap.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Gốc Đa Cổ Thụ Rễ Bạnh — 3_goc_da_co_thu_re_banh.glb",
        "glb": "3_goc_da_co_thu_re_banh.glb", "destDir": r"src\assets\do-vat", "img": "3_goc_da_co_thu_re_banh.png",
        "spec": "Rộng 5.4m × Cao 5.2m | Đã tích hợp vách rừng Map 1",
        "prompt": "Đã có file src/assets/do-vat/3_goc_da_co_thu_re_banh.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Bia Đá Trấn Yểm Gãy Quấn Xích — 4_bia_da_tran_yem_gay.glb",
        "glb": "4_bia_da_tran_yem_gay.glb", "destDir": r"src\assets\do-vat", "img": "4_bia_da_tran_yem_gay.png",
        "spec": "Rộng 2.4m × Cao 3.6m | Đã tích hợp Huyệt Boss",
        "prompt": "Đã có file src/assets/do-vat/4_bia_da_tran_yem_gay.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Map 1 · Cúc Phương (ĐÃ XONG)", "name": "Thân Cây Mục & Đá Rêu — 5_than_cay_muc_da_reu.glb",
        "glb": "5_than_cay_muc_da_reu.glb", "destDir": r"src\assets\do-vat", "img": "5_than_cay_muc_da_reu.png",
        "spec": "Dài 3.2m × Cao 2.1m | Đã tích hợp Map 1",
        "prompt": "Đã có file src/assets/do-vat/5_than_cay_muc_da_reu.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Cung Gỗ Tân Thủ — cung_go.glb",
        "glb": "cung_go.glb", "destDir": r"src\assets\vu-khi", "img": "cung_go.png",
        "spec": "Đã tích hợp kèm dây cung 3D động",
        "prompt": "Đã có file src/assets/vu-khi/cung_go.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Mảnh Ngọc Cổ — ngoc_tho.glb",
        "glb": "ngoc_tho.glb", "destDir": r"src\assets\vu-khi", "img": "ngoc_tho.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/ngoc_tho.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Đại Kiếm Đồng — dai_kiem_dong.glb",
        "glb": "dai_kiem_dong.glb", "destDir": r"src\assets\vu-khi", "img": "dai_kiem_dong.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/dai_kiem_dong.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Rìu Xéo Đông Sơn — ds_rx.glb",
        "glb": "ds_rx.glb", "destDir": r"src\assets\vu-khi", "img": "ds_rx.png",
        "spec": "Đã tích hợp chuẩn Mixamo 2 tay",
        "prompt": "Đã có file src/assets/vu-khi/ds_rx.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Trường Thương Đông Sơn — ds_gi.glb",
        "glb": "ds_gi.glb", "destDir": r"src\assets\vu-khi", "img": "ds_gi.png",
        "spec": "Đã tích hợp chuẩn Mixamo 2 tay",
        "prompt": "Đã có file src/assets/vu-khi/ds_gi.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Cung Đỏ Chim Lạc — xt_cu.glb",
        "glb": "xt_cu.glb", "destDir": r"src\assets\vu-khi", "img": "xt_cu.png",
        "spec": "Đã tích hợp kèm dây cung 3D động",
        "prompt": "Đã có file src/assets/vu-khi/xt_cu.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Chuỗi Cườm Ngọc — ps_cc.glb",
        "glb": "ps_cc.glb", "destDir": r"src\assets\vu-khi", "img": "ps_cc.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/ps_cc.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Vũ khí sẵn có (ĐÃ XONG)", "name": "Gậy Thần Chim Lạc — ps_gt.glb",
        "glb": "ps_gt.glb", "destDir": r"src\assets\vu-khi", "img": "ps_gt.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/ps_gt.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo sẵn có (ĐÃ XONG)", "name": "Dao Găm Đồng — ds_dg.glb",
        "glb": "ds_dg.glb", "destDir": r"src\assets\vu-khi", "img": "ds_dg.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/ds_dg.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo sẵn có (ĐÃ XONG)", "name": "Áo Tơi Lá — xt_at.glb",
        "glb": "xt_at.glb", "destDir": r"src\assets\vu-khi", "img": "xt_at.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/xt_at.glb."
    },
    {
        "cat": "da_co_glb", "catLabel": "Đã có GLB sẵn (Không cần dựng lại)", "doneGlb": True,
        "map": "Pháp bảo sẵn có (ĐÃ XONG)", "name": "Bùa Chú Chu Sa — ps_bu.glb",
        "glb": "ps_bu.glb", "destDir": r"src\assets\vu-khi", "img": "ps_bu.png",
        "spec": "Đã tích hợp hoàn chỉnh",
        "prompt": "Đã có file src/assets/vu-khi/ps_bu.glb."
    },
    # ================= NHÓM LÀNG THÁT ĐOÀI (PHƯƠNG ÁN 1: CÔNG TRÌNH, CHÓ QUÝT & CỤP, 5 NPC DÂN GIAN) — 13 MÓN =================
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Đình Làng Thát Đoài 5 Gian (Mái ngói mũi hài & Đôi Nghê Đá)",
        "glb": "lang_dinh_5_gian.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_dinh_5_gian.png",
        "spec": "13.5m × 6.5m × 8.6m | Đáy nền đá xanh y=0, mặt tiền hướng +Z | 8.500 tris",
        "prompt": "3D game asset, traditional 5-bay Northern Vietnamese communal temple Dinh Lang, dark ironwood columns, curved reddish-brown mossy fish-scale tiled roof with upturned dragon-tail eaves, carved bluestone plinth with 5 front steps and twin stone Nghe guardian statues, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Cây Đa Cổ Thụ Nghìn Năm & Miếu Gốc Đa",
        "glb": "lang_cay_da_mieu.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_cay_da_mieu.png",
        "spec": "9.5m × 8.8m × 9.5m | Tâm gốc đa y=0, miếu gạch hướng +Z | 7.200 tris",
        "prompt": "3D game asset, ancient giant Vietnamese village banyan tree Cay Da with gnarled buttress roots, hanging aerial roots, lush golden-lit green canopy, and a weathered small red-brick root shrine with curved tiled roof and bronze incense bowl at its base, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Giếng Nước Đá Ong Tròn Xứ Đoài (Rêu Phong & Gầu Gỗ)",
        "glb": "lang_gieng_da_ong.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_gieng_da_ong.png",
        "spec": "2.6m × 0.96m × 2.6m | Đáy sân đá y=0 | 2.600 tris",
        "prompt": "3D game asset, round traditional Northern Vietnamese Xu Doai village well built from porous reddish-brown honeycomb laterite stone blocks covered with weathered green moss, carved grey stone rim, wooden water bucket beside well, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Lò Rèn Đa Sỹ (Mái tranh, Ống khói gạch, Lửa bễ, Đe sắt & Giá thương)",
        "glb": "lang_lo_ren_da_sy.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_lo_ren_da_sy.png",
        "spec": "5.8m × 4.2m × 4.3m | Đáy cột y=0, mặt lò hướng +Z | 5.400 tris",
        "prompt": "3D game asset, traditional Vietnamese village thatched-roof blacksmith forge shed with red-brick furnace glowing with hot coals, brick chimney, heavy iron anvil mounted on a thick tree stump, wooden workbench, and wooden spear weapon rack, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Sạp Chợ Tre Bà Hàng (Mái liếp tre, Thúng mẹt & Chum sành nâu)",
        "glb": "lang_sap_cho_tre.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_sap_cho_tre.png",
        "spec": "4.5m × 2.5m × 3.0m | Đáy cột tre y=0, mặt sạp hướng +Z | 3.800 tris",
        "prompt": "3D game asset, rustic Vietnamese village slatted bamboo market stall awning, woven bamboo table, round woven bamboo baskets and trays with dried goods, and glossy brown glazed terracotta jars on ground, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Phương án 1", "name": "Hiên Thuốc Nam Ông Lang (Mái ngói, 5 Mẹt thảo dược & Bầu hồ lô)",
        "glb": "lang_hien_thuoc_nam.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_hien_thuoc_nam.png",
        "spec": "5.9m × 4.1m × 4.7m | Đáy cột y=0, bậc thềm hướng +Z | 5.200 tris",
        "prompt": "3D game asset, traditional Vietnamese wooden herbalist house porch with weathered reddish-brown fish-scale tiled roof, raised wooden deck with 3 wooden steps, 5 round woven bamboo herb-drying trays with colorful herbs, and hanging dried bottle gourds, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Chó cỏ sân đình", "name": "Chó Cỏ 'Quýt' (Lông đen pha vàng, 4 mắt, Tai vểnh, Đuôi cong)",
        "glb": "lang_cho_quyt.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_cho_quyt.png",
        "spec": "0.35m × 0.58m × 0.76m | 4 bàn chân y=0, tư thế đứng chuẩn gắn xương 4 chân, mặt hướng +Z | 3.200 tris",
        "prompt": "3D game character asset, medium native Vietnamese village dog Cho Co named Quyt, black saddle back blending into warm roasted golden-tan muzzle chest and legs, tan eyebrow pips, alert upright pointed prick ears, upward-curved sickle tail, standing symmetrical pose for quadruped rigging, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · Cún con 1 tháng tuổi", "name": "Chó Con 'Cụp' (~1 tháng tuổi, Đen điểm đốm trắng, Tai cụp, Mặt rất hiền)",
        "glb": "lang_cho_cup.glb", "destDir": r"src\assets\lang-that-doai", "img": "lang_cho_cup.png",
        "spec": "0.22m × 0.30m × 0.38m | 4 bàn chân y=0, tư thế cún con mũm mĩm mặt hướng +Z | 2.800 tris",
        "prompt": "3D game character asset, tiny chubby 1-month-old Vietnamese puppy named Cup, soft jet-black fur with small white spots on chest bib four paw tips forehead dot and tail tip, soft drooping floppy puppy ears, big round gentle innocent dark eyes, cute chubby proportions, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · NPC Kho đồ", "name": "Ông Thủ Từ Đình Làng (Áo dài khăn xếp, Râu bạc)",
        "glb": "npc_thu_tu.glb", "destDir": r"src\assets\nhan-vat", "img": "npc_thu_tu.png",
        "spec": "Cao 1.68m | Đáy bàn chân y=0, A-pose đối xứng gắn xương Mixamo | 4.200 tris",
        "prompt": "3D game character asset, kindly elderly Northern Vietnamese village temple keeper Ong Thu Tu in traditional dark crimson-brown long robe ao dai and black khan xep turban, long silver-white goatee beard, symmetrical A-pose for rigging, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · NPC Lò rèn", "name": "Thợ Rèn Đa Sỹ (Áo nâu xắn tay, Tạp dề da, Khăn đỏ buộc đầu)",
        "glb": "npc_tho_ren.glb", "destDir": r"src\assets\nhan-vat", "img": "npc_tho_ren.png",
        "spec": "Cao 1.74m | Đáy bàn chân y=0, A-pose đối xứng gắn xương Mixamo | 4.400 tris",
        "prompt": "3D game character asset, muscular Vietnamese village blacksmith Tho Ren Da Sy wearing rolled-sleeve brown tunic, worn dark leather forge apron, red cloth sweatband around forehead, sturdy sandals, symmetrical A-pose for rigging, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · NPC Hiên thuốc", "name": "Ông Lang Thuốc Nam (Áo chàm, Khăn vấn, Đeo bầu hồ lô thuốc)",
        "glb": "npc_ong_lang.glb", "destDir": r"src\assets\nhan-vat", "img": "npc_ong_lang.png",
        "spec": "Cao 1.67m | Đáy bàn chân y=0, A-pose đối xứng gắn xương Mixamo | 4.200 tris",
        "prompt": "3D game character asset, wise elderly Vietnamese herbalist doctor Ong Lang wearing indigo-brown traditional robe, dark cloth turban, dried double-bulb medicine gourd tied at waist sash, white goatee, symmetrical A-pose for rigging, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · NPC Chợ phiên", "name": "Bà Hàng Chợ Phiên (Áo tứ thân, Yếm đào, Khăn mỏ quạ)",
        "glb": "npc_ba_hang.glb", "destDir": r"src\assets\nhan-vat", "img": "npc_ba_hang.png",
        "spec": "Cao 1.60m | Đáy bàn chân y=0, A-pose đối xứng gắn xương Mixamo | 4.200 tris",
        "prompt": "3D game character asset, warm middle-aged Northern Vietnamese market woman Ba Hang wearing layered brown-and-plum ao tu than over terracotta-red yem bodice, dark trousers, black crow-beak headscarf khan mo qua, symmetrical A-pose for rigging, PBR"
    },
    {
        "cat": "lang_that_doai", "catLabel": "Làng Thát Đoài (Công trình, Quýt & Cụp, NPC)", "doneGlb": False,
        "map": "Làng Thát Đoài · NPC Bến đò Ao Sen", "name": "Cô Lái Đò Lam (Áo bà ba chàm ngọc, Tóc tết, Nón lá đeo lưng)",
        "glb": "npc_co_lai_do_lam.glb", "destDir": r"src\assets\nhan-vat", "img": "npc_co_lai_do_lam.png",
        "spec": "Cao 1.62m | Đáy bàn chân y=0, A-pose đối xứng gắn xương Mixamo | 4.200 tris",
        "prompt": "3D game character asset, young Vietnamese river ferrywoman Lam wearing indigo-jade traditional ao ba ba tunic and dark trousers, braided hair over shoulder, conical bamboo hat non la resting on her back, symmetrical A-pose for rigging, PBR"
    },

    # ================= NHÓM 8: QUÁI & ĐẠI BOSS HỒI 3 BIỂN ĐẢO (MAP 21 -> MAP 30) — 22 MÓN CẦN DỰNG =================
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 21 · Rừng đước cửa sông", "name": "Thiết Giáp Hải Giải (Cận chiến · Mộc)",
        "glb": "quai_m21_cua_bien_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m21_cua_bien_giap.png",
        "spec": "2.2m × 1.5m × 1.8m | Đáy chân y=0, đối xứng 6 chân 2 càng | 5.200 tris",
        "prompt": "3D game asset, giant armored mangrove sea-crab monster with dark jade carapace and antique Dong Son bronze pincers, glowing emerald eyes, symmetrical stance, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 21 · Rừng đước cửa sông", "name": "Đước Rễ Ma Tinh (Đánh xa · Mộc)",
        "glb": "quai_m21_moc_duoc_yeu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m21_moc_duoc_yeu.png",
        "spec": "1.6m × 2.3m × 1.6m | Đáy 4 rễ nơm y=0 | 5.400 tris",
        "prompt": "3D game asset, mystical mangrove stilt-root treant monster standing on four arching wooden root legs with twisted bark torso and glowing emerald spore canopy, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 22 · Mê cung núi đá vôi", "name": "Thạch Lân Khôi Lỗi (Cận chiến · Thổ)",
        "glb": "quai_m22_thach_lan_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m22_thach_lan_giap.png",
        "spec": "1.5m × 2.3m × 1.2m | Giữa 2 chân y=0, A-pose | 5.800 tris",
        "prompt": "3D game asset, ancient Ha Long limestone dragon-scale golem warrior wearing layered grey karst plates embossed with amber veins, wielding a stone cleaver, symmetrical A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 22 · Mê cung núi đá vôi", "name": "Thạch Vũ Hải Điểu (Đánh xa · Thổ)",
        "glb": "quai_m22_hai_au_da.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m22_hai_au_da.png",
        "spec": "2.8m × 1.3m × 1.6m | Tâm ngực (0,0,0), T-wing sải phẳng | 4.200 tris",
        "prompt": "3D game asset, stone-feathered sea raptor monster with amber-grey layered limestone plumage and glowing golden crest, wings spread flat horizontally in T-wing pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 23 · Nghĩa địa thuyền cổ", "name": "Trầm Chu Thiết Giáp Linh (Cận chiến · Kim · 0% xương sọ)",
        "glb": "quai_m23_thiet_mao_linh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m23_thiet_mao_linh.png",
        "spec": "1.4m × 2.2m × 1.1m | Giữa 2 chân y=0, A-pose | 5.600 tris",
        "prompt": "3D game asset, ancient Vietnamese sect sunken-ship bronze armor sentinel with an ENCLOSED green-patina Dong Son Lac-bird helmet (strictly NO skull or human bones), holding a broken verdigris bronze broadsword, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 23 · Nghĩa địa thuyền cổ", "name": "Hồn Pháo Thuyền Cổ (Đánh xa · Kim)",
        "glb": "quai_m23_phao_dong_co.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m23_phao_dong_co.png",
        "spec": "1.2m × 1.5m × 1.8m | Đáy vòng pháp trận y=0, nòng hướng +Z | 4.600 tris",
        "prompt": "3D game asset, floating enchanted verdigris Dong Son bronze naval cannon bound with bronze anchor chains and glowing cyan muzzle core above a golden rune ring, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 24 · Rừng san hô đáy vịnh", "name": "San Hô Chiến Giáp (Cận chiến · Thủy)",
        "glb": "quai_m24_san_ho_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m24_san_ho_giap.png",
        "spec": "1.5m × 2.2m × 1.1m | Giữa 2 chân y=0, A-pose | 5.600 tris",
        "prompt": "3D game asset, deep-bay coral-armored warrior wearing turquoise and crimson reef plates with enclosed pearl-visor helm, holding a spiked coral mace, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 24 · Rừng san hô đáy vịnh", "name": "Sứa Lưu Ly Đáy Vịnh (Đánh xa · Thủy)",
        "glb": "quai_m24_sua_linh_quang.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m24_sua_linh_quang.png",
        "spec": "1.3m × 2.1m × 1.3m | Đầu xúc tu y=0 | 4.400 tris",
        "prompt": "3D game asset, bioluminescent translucent crystal sea-jellyfish monster with glowing aqua-pink bell dome and six hanging luminous tentacles, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 25 · Đảo Hải Đăng Lửa Xanh", "name": "Thanh Hỏa Thủ Vệ (Cận chiến · Hỏa)",
        "glb": "quai_m25_thanh_hoa_ve.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m25_thanh_hoa_ve.png",
        "spec": "1.4m × 2.25m × 1.1m | Giữa 2 chân y=0, A-pose | 5.600 tris",
        "prompt": "3D game asset, nocturnal lighthouse guardian warrior in dark basalt-and-bronze armor with enclosed visor helm holding a halberd burning with emerald-cyan spirit flame, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 25 · Đảo Hải Đăng Lửa Xanh", "name": "Thanh Liên Hỏa Linh (Đánh xa · Hỏa)",
        "glb": "quai_m25_linh_hoa_dang.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m25_linh_hoa_dang.png",
        "spec": "1.3m × 2.0m × 1.3m | Đáy lơ lửng y=0 | 4.500 tris",
        "prompt": "3D game asset, floating antique Dong Son bronze lighthouse lantern spirit surrounded by three glowing emerald-turquoise lotus flame petals, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 25 · Tiểu Boss Đảo Hải Đăng", "name": "Hộ Đèn Thanh Hỏa Cự Tượng (Boss Map 25 & 29)",
        "glb": "boss_hai_dang_cu_tuong.glb", "destDir": r"src\assets\quai-vat", "img": "boss_hai_dang_cu_tuong.png",
        "spec": "3.2m × 4.8m × 2.6m | Giữa 2 chân y=0, Heavy A-pose | 12.000 tris",
        "prompt": "3D game asset, colossal 4.8m bronze-and-basalt lighthouse guardian boss with enclosed Dong Son Lac-bird helmet, glowing turquoise-emerald flame furnace in chest, holding a massive bronze anchor-halberd, heavy A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 26 · Đảo Hóa Đá · Hòn Vọng Phu", "name": "Thạch Hóa Hải Tà (Cận chiến · Thổ)",
        "glb": "quai_m26_thach_hoa_binh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m26_thach_hoa_binh.png",
        "spec": "1.5m × 2.2m × 1.15m | Giữa 2 chân y=0, A-pose | 5.400 tris",
        "prompt": "3D game asset, petrified grey coastal stone warrior golem covered in weathered rock texture wielding a heavy stone warhammer with amber runes, strictly NO skulls, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 26 · Đảo Hóa Đá · Hòn Vọng Phu", "name": "Hóa Thạch Tà Phù (Đánh xa · Thổ)",
        "glb": "quai_m26_am_thach_phu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m26_am_thach_phu.png",
        "spec": "1.3m × 2.1m × 1.3m | Đáy lơ lửng y=0 | 4.200 tris",
        "prompt": "3D game asset, floating hexagonal petrified stone rune monolith spirit orbited by four small glowing amber Dong Son stone talismans, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 27 · Vườn rong biển sâu", "name": "Hải Xà Rong Xanh (Cận chiến · Mộc)",
        "glb": "quai_m27_hai_xa_rong.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m27_hai_xa_rong.png",
        "spec": "1.5m × 2.1m × 2.4m | Bụng chạm y=0, Coiled S-pose | 5.400 tris",
        "prompt": "3D game asset, coiled deep-sea emerald kelp serpent monster with luminous green fin crest and golden eyes, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 27 · Vườn rong biển sâu", "name": "Linh Tảo Tiên Ngư (Đánh xa · Mộc)",
        "glb": "quai_m27_linh_tao_nu.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m27_linh_tao_nu.png",
        "spec": "1.4m × 2.2m × 1.2m | Đáy dải tảo y=0, Hovering A-pose | 5.600 tris",
        "prompt": "3D game asset, graceful deep-ocean kelp siren spirit with flowing emerald seaweed robe-ribbons and pearl crown, hovering symmetrical A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 28 · Núi lửa ngầm ngoài khơi", "name": "Dung Nham Cự Giải (Cận chiến · Hỏa)",
        "glb": "quai_m28_nham_giap_giai.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m28_nham_giap_giai.png",
        "spec": "2.3m × 1.6m × 1.9m | Đáy 6 chân y=0 | 5.500 tris",
        "prompt": "3D game asset, giant submarine volcanic crab monster with black obsidian shell cracked with glowing orange magma veins and molten pincers, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 28 · Núi lửa ngầm ngoài khơi", "name": "Hải Hỏa Nham Linh (Đánh xa · Hỏa)",
        "glb": "quai_m28_hoa_hai_linh.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m28_hoa_hai_linh.png",
        "spec": "1.4m × 2.1m × 1.4m | Đáy xoáy đá y=0 | 4.600 tris",
        "prompt": "3D game asset, swirling submarine volcanic magma elemental formed of black basalt chunks orbiting a blazing orange lava core, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 29 · Mắt bão biển Đông", "name": "Lôi Hải Thiết Kỵ (Cận chiến · Kim)",
        "glb": "quai_m29_loi_hai_giap.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m29_loi_hai_giap.png",
        "spec": "1.45m × 2.28m × 1.1m | Giữa 2 chân y=0, A-pose | 5.800 tris",
        "prompt": "3D game asset, storm-eye sea knight in dark navy-and-gold Dong Son plate armor with enclosed visor helm wielding an electric cyan lightning lance, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 29 · Mắt bão biển Đông", "name": "Bão Lôi Hải Điểu (Đánh xa · Kim)",
        "glb": "quai_m29_loi_dieu_bao.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m29_loi_dieu_bao.png",
        "spec": "2.9m × 1.35m × 1.7m | Tâm ngực (0,0,0), T-wing sải phẳng | 4.200 tris",
        "prompt": "3D game asset, mythical storm-sea thunder bird spirit with burnished gold and electric-blue feathers, wings spread flat horizontally in T-wing pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 30 · Vực Hạ Long", "name": "Long Uyên Hộ Vệ (Cận chiến · Thủy)",
        "glb": "quai_m30_long_ve_vuc.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m30_long_ve_vuc.png",
        "spec": "1.5m × 2.3m × 1.15m | Giữa 2 chân y=0, A-pose | 6.000 tris",
        "prompt": "3D game asset, abyssal Ha Long dragon-scale royal guard warrior in sapphire-jade scale armor and enclosed golden dragon-crest helmet wielding an azure polearm glaive, symmetrical A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 30 · Vực Hạ Long", "name": "Vực Thẳm Huyền Thủy Sư (Đánh xa · Thủy)",
        "glb": "quai_m30_huyen_thuy_su.glb", "destDir": r"src\assets\quai-vat", "img": "quai_m30_huyen_thuy_su.png",
        "spec": "1.4m × 2.25m × 1.3m | Đáy xoáy nước y=0, A-pose | 5.600 tris",
        "prompt": "3D game asset, abyssal Vietnamese water-sage spirit in deep-blue and gold ceremonial robes hovering over a small water vortex ring with five orbiting glowing cyan pearls, A-pose, PBR"
    },
    {
        "cat": "h3_quai", "catLabel": "Quái & Boss Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 30 · Đại Boss Vực Hạ Long", "name": "Đại Boss Giao Long Hộ Châu (Trấn Ải Vực Hạ Long · Map 30)",
        "glb": "boss_giao_long_ha_long.glb", "destDir": r"src\assets\quai-vat", "img": "boss_giao_long_ha_long.png",
        "spec": "3.8m × 5.8m × 4.2m | Đáy xoáy rồng y=0, Coiled upright battle pose | 15.000 tris",
        "prompt": "3D game asset, colossal 5.8m Vietnamese Eastern Sea-Dragon boss Giao Long coiled upright in majestic battle stance, emerald-sapphire dragon scales, golden coral antlers, glowing cyan-gold dual-ring Dong Son seal halo behind its back, holding a sea-halberd and glowing Dragon Pearl, AAA ARPG boss PBR"
    },

    # ================= NHÓM 9: 10 ĐẠI KỲ QUAN TRUNG TÂM HỒI 3 BIỂN ĐẢO (MAP 21 -> MAP 30) — 10 MÓN CẦN DỰNG =================
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 21 · Rừng đước cửa sông", "name": "Cổ Đước Rễ Nơm Khổng Lồ Đi Bằng Rễ Như Đôi Chân",
        "glb": "lm_m21_cay_duoc_re_nom.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m21_cay_duoc_re_nom.png",
        "spec": "9.0m × 10.5m × 9.0m | Đáy 10 chân rễ y=0 | 8.500 tris",
        "prompt": "3D game environment asset, giant ancient Vietnamese mangrove tree standing high on ten thick arching stilt-roots like walking legs with lush emerald canopy and glowing green seed pods, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 22 · Mê cung núi đá vôi", "name": "Đảo Đá Vảy Rồng Xếp Lớp Như Mái Ngói Cổ",
        "glb": "lm_m22_dao_da_vay_rong.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m22_dao_da_vay_rong.png",
        "spec": "8.0m × 11.5m × 8.0m | Đáy chân đảo y=0 | 7.500 tris",
        "prompt": "3D game environment asset, towering Ha Long Bay karst rock pinnacle made of layered curved grey limestone slabs stacked like giant fossilized dragon scales with golden mineral veins, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 23 · Nghĩa địa thuyền cổ", "name": "Chiến Thuyền Cổ Tông Môn Gãy Đôi Dựng Đứng (0% xương người)",
        "glb": "lm_m23_thuyen_co_gay_doi.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m23_thuyen_co_gay_doi.png",
        "spec": "7.5m × 13.0m × 8.5m | Đáy ghềnh đá y=0 | 9.500 tris",
        "prompt": "3D game environment asset, ancient Vietnamese wooden sect warship broken in half with the verdigris bronze Lac-bird prow jutting steeply upward from a rocky reef base, strictly NO human bones or skulls, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 24 · Rừng san hô đáy vịnh", "name": "Cự Trai Ngọc Khổng Lồ Há Miệng Trống Ngọc",
        "glb": "lm_m24_cu_trai_trong_ngoc.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m24_cu_trai_trong_ngoc.png",
        "spec": "8.5m × 6.5m × 7.5m | Đáy bệ đá san hô y=0 | 8.000 tris",
        "prompt": "3D game environment asset, giant open prehistoric sea pearl-clam monument on a crimson-and-cyan coral rock base, iridescent nacre interior with an empty glowing aqua pearl socket, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 25 · Đảo Hải Đăng Lửa Xanh", "name": "Ngọn Hải Đăng Đá Cổ Cháy Bùng Lửa Xanh Lam Ngọc",
        "glb": "lm_m25_hai_dang_lua_xanh.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m25_hai_dang_lua_xanh.png",
        "spec": "6.8m × 14.5m × 6.8m | Đáy bệ tháp y=0 | 8.500 tris",
        "prompt": "3D game environment asset, ancient Vietnamese black-basalt and verdigris-bronze coastal lighthouse tower embossed with Dong Son sun motifs, crowned with a blazing emerald-cyan spirit flame, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 26 · Đảo Hóa Đá · Hòn Vọng Phu", "name": "Tượng Đá Hòn Vọng Phu Uy Nghiêm Ngóng Biển",
        "glb": "lm_m26_hon_vong_phu.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m26_hon_vong_phu.png",
        "spec": "6.5m × 13.5m × 6.5m | Đáy bệ vách đá y=0 | 8.000 tris",
        "prompt": "3D game environment asset, revered towering natural coastal cliff rock statue shaped like a traditional Vietnamese mother cradling her child gazing out to sea Hon Vong Phu on a stone plinth with subtle warm golden aura runes at base, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 27 · Vườn rong biển sâu", "name": "Cụm Đại Lâm Rong Biển Khổng Lồ Cao Như Rừng Tre",
        "glb": "lm_m27_rung_rong_bien_sau.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m27_rung_rong_bien_sau.png",
        "spec": "6.0m × 11.0m × 6.0m | Đáy rạn đá rêu y=0 | 6.800 tris",
        "prompt": "3D game environment asset, cluster of towering underwater giant emerald sea-kelp stalks with luminous green blades swaying upward from a mossy coral-stone seabed plinth, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 28 · Núi lửa ngầm ngoài khơi", "name": "Miệng Núi Lửa Ngầm Đỏ Rực & Bia Cọc Hai Tầng Chữ",
        "glb": "lm_m28_mieng_nui_lua_ngam.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m28_mieng_nui_lua_ngam.png",
        "spec": "10.0m × 5.2m × 10.0m | Đáy hắc diện thạch y=0 | 8.200 tris",
        "prompt": "3D game environment asset, submarine volcanic crater cone made of black obsidian rock with glowing molten orange magma pool inside the rim and a dual-layered bronze seal tablet beside it, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 29 · Mắt bão biển Đông", "name": "Đài Mắt Bão & Cột Sét Kim Quang Đứng Yên",
        "glb": "lm_m29_cot_set_mat_bao.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m29_cot_set_mat_bao.png",
        "spec": "6.5m × 15.0m × 6.5m | Đáy đài đá bazan y=0 | 7.600 tris",
        "prompt": "3D game environment asset, ancient dark basalt storm-eye altar pedestal supporting a stationary crackling golden-cyan lightning pillar encircled by floating bronze chain rings, PBR"
    },
    {
        "cat": "h3_canh", "catLabel": "10 Đại Kỳ Quan Hồi 3 (Map 21–30)", "doneGlb": False,
        "map": "Map 30 · Vực Hạ Long", "name": "Long Đài & Viên Ngọc Rồng (Long Châu) To Bằng Mặt Trăng",
        "glb": "lm_m30_long_chau_day_vuc.glb", "destDir": r"src\assets\phe-tich", "img": "lm_m30_long_chau_day_vuc.png",
        "spec": "10.5m × 11.5m × 10.5m | Đáy bệ Long Đài y=0 | 9.500 tris",
        "prompt": "3D game environment asset, monumental abyssal Dragon Altar supporting a giant luminous moon-sized cyan-gold Dragon Pearl Long Chau encircled by two intersecting ancient Dong Son bronze seal rings, PBR"
    },
]

# HUY 2026-12-22: tiết kiệm tài nguyên máy nhưng đừng tiết kiệm quá.
#  1. Quái và boss: mỗi con một model riêng, không đổi màu con này thành con khác.
#  2. Mỗi map có một điểm nhấn dựng riêng (DIEM_NHAN).
#  3. Đồ phụ, cổng, rào, đèn, nhà cửa lặp lại: dùng hình hoặc model đang có, đổi màu, độ nổi khối, vân bề mặt (DUNG_LAI).
# Thêm món mới vào ITEMS thì phải dò DUNG_LAI trước. Lắp xong từng món vẫn chụp ảnh đưa HUY duyệt.
DIEM_NHAN = {
    2: "m02_vach_thac_da_bac", 3: "m03_xac_chien_thuyen_vo", 4: "m04_dai_tru_thach_nhu", 5: "m05_vom_dong_ham_rong",
    6: "m06_hai_van_quan", 7: "m07_nha_san_mai_chau", 8: "m08_gieng_ngam_bep_am", 9: "m09_nui_son_tinh_chan_lu",
    10: "m10_sung_rong_hoa_thach", 11: "m11_ben_do_tam_giang", 12: "m12_mai_dinh_chon_cat", 13: "m13_ken_tam_khong_lo",
    14: "co_loa_cong_thanh", 15: "m15_lo_gom_rong", 16: "m16_trau_da_tran_thuy", 17: "m17_non_gay_da_trach",
    18: "m18_thap_den_keo_quan", 19: "m19_soai_thuyen_binh_than", 20: "m20_cong_ham_ngu_tinh", 21: "lm_m21_cay_duoc_re_nom",
    22: "lm_m22_dao_da_vay_rong", 23: "lm_m23_thuyen_co_gay_doi", 24: "lm_m24_cu_trai_trong_ngoc", 25: "lm_m25_hai_dang_lua_xanh",
    26: "lm_m26_hon_vong_phu", 27: "lm_m27_rung_rong_bien_sau", 28: "lm_m28_mieng_nui_lua_ngam", 29: "lm_m29_cot_set_mat_bao",
    30: "lm_m30_long_chau_day_vuc",
}
CO_SAN = "hình đang có sẵn trong game"
DUNG_LAI = {k: (CO_SAN, "giữ nguyên") for k in """
    m02_cau_go_day_thung m02_mach_linh_tuyen m03_coc_go_lim_bach_dang m03_tru_coc_dong_tran_giang m04_vach_khac_thu_co m04_thach_nhu_roi
    m05_thuyen_rong_co_xich m05_hoa_dang_hoa_sung m06_than_cong_dong_xanh m06_dai_ky_dong_son m07_guong_nuoc_tre m07_chieng_dong_dau_ban
    m08_nap_ham_u_moi m08_bay_ham_chong_tre m08_ong_thong_khoi_hoa m09_tam_quan_den_thuong m09_chuong_dong_ho_thanh
    m10_mat_rong_thuc_tinh m14_no_than_co_loa lang_lo_ren_da_sy lang_sap_cho_tre lang_hien_thuoc_nam lang_cho_quyt lang_cho_cup
    den_m02_chong_cuoi_duoc den_m03_coc_treo_den_bao den_m04_chau_lua_da_co den_m05_dai_sen_dong den_m06_chau_lua_thanh_diep
    den_m07_cot_tre_den_long den_m08_hoc_den_dau_dia_dao den_m09_dinh_dong_ho_thanh den_m10_tru_lua_vay_rong
""".split()}
DUNG_LAI |= {
    "m10_dai_tru_xich_dong": ("4_bia_da_tran_yem_gay", "phóng to, vân đá đen viền đồng"),
    "lang_dinh_5_gian": ("co_loa_dien_ngu_trieu", "đổi nền sang màu đá xám"),
    "lang_gieng_da_ong": ("co_loa_gieng_ngoc", "một model gồm cả giếng, cây đa và miếu"),
    "lang_cay_da_mieu": ("co_loa_gieng_ngoc", "chung một model với giếng làng"),
    "npc_thu_tu": ("thay_dia_ly", "đổi áo sang màu nâu đỏ"),
    "npc_ong_lang": ("thay_dia_ly", "đổi áo sang màu chàm"),
    "bo_chien_giap_huyen": ("bo_chien_giap_hoang", "chỉ dựng bộ Hoàng Giai, bộ Huyền Giai đổi sang vân thép bạc"),
    "bo_dao_bao_huyen": ("bo_dao_bao_hoang", "chỉ dựng bộ Hoàng Giai, bộ Huyền Giai đổi màu, thêm hoa văn phù"),
}
# HUY 2026-12-22: bớt quái hình người mặc giáp, thay bằng thú và nỗi sợ xưa của Đại Việt; càng lên cao càng đáng sợ.
# Giữ nguyên tên file GLB vì game gọi theo tên đó. Ảnh dg_*.png là ảnh xem cỡ nhỏ: khi dựng phải tải ảnh gốc từ Gemini
# (link ở docs/hinh-dich/DonHang_QuaiDanGian.md). THAN_TRAN: có lửa, sét, giọt độc rời, phải nhờ Gemini vẽ bản thân trần trước khi dựng.
# mã file: (mã lời vẽ, tên mới, rộng × cao × dài)
DOI_QUAI = {
    "quai_m7_co_trung_su": ("m7r", "Đom Đóm Ma", "1.4m × 1.1m × 1.5m"),
    "quai_m8_ho_phap_da": ("m8m", "Tê Tê Đất Thép", "1.2m × 1.4m × 2.6m"),
    "quai_m9_yeu_binh": ("m9m", "Cá Trê Quỷ", "1.4m × 1.1m × 2.6m"),
    "quai_m9_hac_phap_su": ("m9r", "Ễnh Ương Gọi Lũ", "1.7m × 1.5m × 1.7m"),
    "quai_m10_thien_loi_si": ("m10m", "Khỉ Đá Gọi Sấm", "1.2m × 1.8m × 2.0m"),
    "boss_dinh_tan_vien": ("m10b", "Đại Boss Mộc Tinh · Xương Cuồng", "4.8m × 5.5m × 4.0m"),
    "quai_m12_tuong_dat_phu_sa": ("m12r", "Cà Cuống Cát Lún", "2.0m × 1.0m × 2.4m"),
    "quai_m13_bach_diep_nu": ("m13r", "Ngài Tằm Mặt Quỷ", "3.0m × 1.6m × 1.3m"),
    "quai_m14_co_loa_giap_ve": ("m14m", "Gà Trắng Thành Tinh", "1.1m × 2.1m × 2.3m"),
    "quai_m14_than_co_xa_thu": ("m14r", "Cú Tinh Ngậm Bùa", "2.6m × 2.0m × 1.4m"),
    "quai_m15_hoa_dao_khoi_loi": ("m15m", "Nghê Gốm Nứt Lửa", "0.9m × 1.8m × 2.2m"),
    "quai_m16_thiet_nguu_ma": ("m16m", "Trâu Lũ", "1.7m × 2.0m × 2.9m"),
    "quai_m16_xoay_lu_quai": ("m16r", "Đỉa Trâu", "1.5m × 2.2m × 1.6m"),
    "quai_m17_ho_diep_suong": ("m17r", "Ma Da", "1.6m × 1.8m × 1.5m"),
    "quai_m18_am_duong_khach": ("m18m", "Ông Ba Bị", "1.4m × 2.3m × 1.3m"),
    "quai_m19_thuy_quan_ta_hoa": ("m19m", "Rái Cá Móng Sắt", "0.9m × 1.4m × 2.7m"),
    "quai_m19_hoa_tien_xa": ("m19r", "Nhím Lông Thép", "1.9m × 2.0m × 2.2m"),
    "quai_m20_ngu_tinh_chien_giap": ("m20m", "Ngư Tinh Con", "1.5m × 1.6m × 2.6m"),
    "quai_m20_hai_yeu_cua_song": ("m20r", "Cá Nóc Gai", "2.0m × 2.0m × 2.2m"),
    "boss_ngu_tinh_tran_hai": ("m20b", "Đại Boss Ngư Tinh", "3.6m × 4.6m × 6.0m"),
    "quai_m22_thach_lan_giap": ("m22m", "Kỳ Đà Vảy Đá", "1.6m × 1.7m × 3.2m"),
    "quai_m23_thiet_mao_linh": ("m23m", "Cá Mặt Quỷ Vỏ Đồng", "1.9m × 1.9m × 2.6m"),
    "quai_m24_san_ho_giap": ("m24m", "Tôm Hùm Tinh", "2.2m × 1.8m × 2.8m"),
    "quai_m25_thanh_hoa_ve": ("m25m", "Linh Miêu Lửa Xanh", "0.9m × 1.7m × 2.6m"),
    "boss_hai_dang_cu_tuong": ("m25b", "Boss Bạch Tuộc Cuốn Hải Đăng (Map 21–29)", "5.0m × 5.0m × 5.0m"),
    "quai_m26_thach_hoa_binh": ("m26m", "Ốc Mượn Hồn Hóa Đá", "2.3m × 2.1m × 2.2m"),
    "quai_m27_linh_tao_nu": ("m27r", "Cá Ngựa Rong Độc", "1.3m × 2.5m × 1.6m"),
    "quai_m29_loi_hai_giap": ("m29m", "Cá Nhám Búa Sét", "1.9m × 1.4m × 3.0m"),
    "quai_m30_long_ve_vuc": ("m30m", "Cá Chép Hóa Rồng Dở", "1.7m × 1.9m × 3.0m"),
    "quai_m30_huyen_thuy_su": ("m30r", "Cá Lồng Đèn Vực Sâu", "1.8m × 2.1m × 2.4m"),
    # Đợt 3 (HUY duyệt tên và hình 2026-12-22): đổi con chưa dựng bị trùng loài
    "quai_m12_sa_giap_giai": ("m12c", "Giun Đất Thành Tinh", "1.8m × 2.2m × 2.0m"),
    "quai_m15_huyet_men_linh": ("m15r", "Ma Xó", "1.6m × 2.0m × 1.4m"),
    "quai_m17_dam_trach_xa": ("m17c", "Hổ Mang Chúa Đầm Lầy", "1.9m × 2.2m × 2.2m"),
    "quai_m21_cua_bien_giap": ("m21c", "Cóc Độc Rừng Đước", "2.0m × 1.8m × 2.2m"),
    "quai_m22_hai_au_da": ("m22r", "Độc Phong Vách Đá", "2.6m × 1.6m × 2.0m"),
    "quai_m26_am_thach_phu": ("m26r", "Vong Linh Hóa Đá", "1.7m × 2.3m × 1.3m"),
    "quai_m28_nham_giap_giai": ("m28c", "Voi Ma Mút Dung Nham", "1.9m × 2.3m × 3.2m"),
    "quai_m29_loi_dieu_bao": ("m29r", "Chuồn Chuồn Ma Sấm Sét", "3.0m × 1.1m × 3.0m"),
}
THAN_TRAN = {"m23m", "m25b", "m27r", "m29m", "m30r"}  # m25m đã có bản thân trần
DA_CO_GOC = {"m25m", "m24m", "m26m", "m30m", "m20b", "m28c", "m12c", "m17c", "m21c", "m22r"}  # ảnh gốc 2048 px cất ở nguon-hinh/quai-dan-gian/*.webp
DA_LAP = {"m25m": "5.000 tris · 340 KB", "m24m": "6.000 tris · 465 KB", "m26m": "5.500 tris · 397 KB", "m30m": "6.000 tris · 427 KB", "m20b": "12.000 tris · 850 KB",
          "m28c": "6.500 tris · 464 KB", "m12c": "5.000 tris · 342 KB", "m17c": "5.500 tris · 270 KB", "m21c": "6.500 tris · 391 KB", "m22r": "6.000 tris · 428 KB",
          "m7r": "5.000 tris · 285 KB", "m8m": "6.500 tris · 453 KB", "m9m": "5.000 tris · 242 KB", "m9r": "6.000 tris · 261 KB", "m10m": "7.500 tris · 484 KB"}
BY_ID = {it["glb"].replace(".glb", ""): it for it in ITEMS}
with open(os.path.join(ROOT, "docs", "hinh-dich", "quai_dan_gian_loi_ve.json"), encoding="utf-8") as f:
    LOI_VE = {x["id"]: x.get("p_ve_lai") or x["p"] for x in json.load(f)}
for key, (ma, ten, co) in DOI_QUAI.items():
    it = BY_ID[key]
    duoi = it["name"][it["name"].rfind(" ("):] if key.startswith("quai_") else ""
    it.update(name=ten + duoi, img=f"dg_{key}.png", prompt=LOI_VE[ma],
              spec=f"{co} | Chân chạm y=0, mặt nhìn về trước | {'12.000' if key.startswith('boss_') else '6.000'} tris"
                   + (" | CẦN ẢNH THÂN TRẦN (không lửa, sét, giọt độc) trước khi dựng" if ma in THAN_TRAN else "")
                   + ("" if ma in DA_CO_GOC else " | Tải ảnh gốc từ Gemini rồi mới dựng"))
    if ma in DA_LAP:
        it.update(cat="da_co_glb", catLabel="Đã có GLB sẵn (Không cần dựng lại)", doneGlb=True,
                  map=it["map"] + " (ĐÃ XONG)", spec=f"Đã lắp vào game ({co} · {DA_LAP[ma]})")
for key, (src, how) in DUNG_LAI.items():
    it = BY_ID[key]
    assert not it["doneGlb"] and "quai" not in it["cat"] and key not in DIEM_NHAN.values(), key
    assert src == CO_SAN or src in BY_ID, src
    it.update(cat="dung_lai", catLabel="Dùng lại đồ có sẵn (Không dựng mới)", doneGlb=True,
              spec=f"KHÔNG DỰNG MỚI. Dùng {src}", prompt=f"Không gửi Tencent. Dùng {src}: {how}.")
for m, key in DIEM_NHAN.items():
    assert BY_ID[key]["map"].startswith(f"Map {m} "), (m, key, BY_ID[key]["map"])
    BY_ID[key]["name"] = "⭐ Điểm nhấn: " + BY_ID[key]["name"]
assert set(DIEM_NHAN) == set(range(2, 31))

# Kiểm định nghiêm ngặt: 100% ảnh mẫu phải tồn tại thật trên ổ cứng
for idx, it in enumerate(ITEMS, 1):
    it["id"] = it["glb"].replace(".glb", "")
    it["stt"] = idx
    full_img = os.path.join(IMG_DIR, it["img"])
    assert os.path.isfile(full_img) and os.path.getsize(full_img) > 1024, f"Missing/corrupt image: {full_img}"

need_count = sum(1 for x in ITEMS if not x["doneGlb"])
cat_count = lambda c: sum(1 for x in ITEMS if x["cat"] == c)
done_count = cat_count("da_co_glb")
print(f"Validated {len(ITEMS)} items ({need_count} need 3D build, {done_count} already have GLB, {cat_count('dung_lai')} reuse old models).")


def build_html(rel_img_prefix: str) -> str:
    items_json = json.dumps(ITEMS, ensure_ascii=False)
    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Danh Sách Cần Dựng 3D (Tencent HY 3D) — Lạc Hồng Diễn Ca</title>
<style>
  :root {{
    --bg: #111318;
    --panel: #191d24;
    --panel-2: #212630;
    --border: #313846;
    --gold: #e6b95c;
    --gold-bright: #ffd678;
    --cyan: #57d1c9;
    --green: #4cd97b;
    --text: #eef1f6;
    --muted: #9aa3b2;
    --danger: #ff6b6b;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.45;
  }}
  header {{
    position: sticky;
    top: 0;
    z-index: 50;
    background: rgba(17, 19, 24, 0.96);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border);
    padding: 12px 20px;
  }}
  .top-row {{
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }}
  h1 {{
    margin: 0;
    font-size: 18px;
    color: var(--gold-bright);
    letter-spacing: 0.2px;
  }}
  .hint-pill {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(230, 185, 92, 0.14);
    border: 1px solid rgba(230, 185, 92, 0.45);
    color: var(--gold-bright);
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
  }}
  .controls-bar {{
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }}
  .tab-btn {{
    background: var(--panel-2);
    color: var(--muted);
    border: 1px solid var(--border);
    padding: 6px 12px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    transition: all 0.14s ease;
  }}
  .tab-btn:hover {{
    color: var(--text);
    border-color: #4b5568;
  }}
  .tab-btn.active {{
    background: linear-gradient(135deg, #3a2e16, #282113);
    color: var(--gold-bright);
    border-color: var(--gold);
  }}
  .search-input, .root-input {{
    background: #14171d;
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 11px;
    font-size: 13px;
  }}
  .search-input {{ width: 230px; }}
  .root-input {{ width: 320px; font-family: Consolas, monospace; font-size: 12px; color: var(--cyan); }}
  .progress-wrap {{
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--green);
    font-weight: 600;
    margin-left: auto;
  }}
  .workspace {{
    display: grid;
    grid-template-columns: minmax(0, 1fr) 365px;
    gap: 14px;
    padding: 14px 16px 60px;
    align-items: start;
  }}
  @media (max-width: 1120px) {{
    .workspace {{ grid-template-columns: 1fr; }}
    .preview-dock {{ position: static !important; }}
  }}
  .list-panel {{
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
  }}
  .item-row {{
    border-bottom: 1px solid var(--border);
    transition: background 0.12s ease;
  }}
  .item-row:last-child {{ border-bottom: none; }}
  .item-row.selected {{
    background: rgba(230, 185, 92, 0.08);
  }}
  .item-row.is-done .file-btn {{
    text-decoration: line-through;
    opacity: 0.65;
  }}
  .row-main {{
    display: grid;
    grid-template-columns: 34px 24px minmax(242px, 1.32fr) minmax(150px, 1.12fr) 128px auto;
    align-items: center;
    gap: 9px;
    padding: 8px 11px;
  }}
  @media (max-width: 820px) {{
    .row-main {{
      grid-template-columns: 36px 32px 1fr auto;
    }}
    .col-map, .col-name {{ display: none; }}
  }}
  .stt-badge {{
    color: var(--muted);
    font-size: 12px;
    font-family: Consolas, monospace;
    text-align: right;
  }}
  .done-chk {{
    width: 18px;
    height: 18px;
    cursor: pointer;
    accent-color: var(--green);
  }}
  .file-btn {{
    appearance: none;
    background: rgba(87, 209, 201, 0.1);
    border: 1px solid rgba(87, 209, 201, 0.35);
    color: #7ef0e8;
    font-family: Consolas, "Courier New", monospace;
    font-size: 12.8px;
    font-weight: 700;
    padding: 6px 10px;
    border-radius: 7px;
    cursor: pointer;
    text-align: left;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: all 0.12s ease;
  }}
  .file-btn:hover {{
    background: rgba(230, 185, 92, 0.2);
    border-color: var(--gold);
    color: var(--gold-bright);
    transform: translateX(2px);
  }}
  .item-row.expanded .file-btn {{
    background: rgba(230, 185, 92, 0.22);
    border-color: var(--gold);
    color: var(--gold-bright);
  }}
  .col-name {{
    font-weight: 600;
    font-size: 13.5px;
    color: var(--text);
  }}
  .col-map {{
    font-size: 12px;
    color: var(--muted);
  }}
  .mini-actions {{
    display: flex;
    gap: 6px;
    justify-content: flex-end;
  }}
  .mini-btn {{
    background: var(--panel-2);
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 12px;
    cursor: pointer;
  }}
  .mini-btn:hover {{
    color: var(--text);
    border-color: var(--gold);
  }}
  /* Khung ảnh mở ngay dưới dòng vừa click */
  .inline-drawer {{
    display: none;
    padding: 12px 18px 16px 60px;
    background: #141820;
    border-top: 1px dashed #2c3342;
    gap: 18px;
    align-items: flex-start;
  }}
  .item-row.expanded .inline-drawer {{
    display: flex;
    flex-wrap: wrap;
  }}
  .ref-img-box {{
    position: relative;
    width: 300px;
    height: 300px;
    background: #808080;
    border: 2px solid var(--gold);
    border-radius: 10px;
    overflow: hidden;
    flex-shrink: 0;
    cursor: context-menu;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  }}
  .ref-img-box img {{
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    user-select: none;
  }}
  .right-click-badge {{
    position: absolute;
    bottom: 8px;
    left: 8px;
    right: 8px;
    background: rgba(15, 17, 22, 0.86);
    color: var(--gold-bright);
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 8px;
    border-radius: 6px;
    text-align: center;
    pointer-events: none;
    border: 1px solid rgba(230, 185, 92, 0.4);
  }}
  .drawer-meta {{
    flex: 1;
    min-width: 260px;
    font-size: 13px;
  }}
  .path-line {{
    background: #0d1015;
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 7px 10px;
    font-family: Consolas, monospace;
    font-size: 12px;
    color: var(--cyan);
    word-break: break-all;
    margin: 5px 0 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }}
  .prompt-box {{
    background: #0d1015;
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 8px 10px;
    font-size: 12.5px;
    color: #d6dce8;
    margin-top: 5px;
  }}

  /* Cột xem lớn cố định bên phải */
  .preview-dock {{
    position: sticky;
    top: 224px;
    max-height: calc(100vh - 238px);
    overflow-y: auto;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px;
  }}
  .dock-img-wrap {{
    position: relative;
    width: 100%;
    aspect-ratio: 1 / 1;
    background: #808080;
    border: 2px solid var(--gold);
    border-radius: 10px;
    overflow: hidden;
    cursor: context-menu;
  }}
  .dock-img-wrap img {{
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }}
  .dock-title {{
    margin: 10px 0 4px;
    font-size: 15px;
    font-weight: 700;
    color: var(--gold-bright);
  }}
  .dock-sub {{
    font-size: 12.5px;
    color: var(--muted);
    margin-bottom: 10px;
  }}
  .action-btn {{
    width: 100%;
    padding: 9px 12px;
    border-radius: 8px;
    border: 1px solid var(--gold);
    background: linear-gradient(135deg, #473615, #2b210d);
    color: var(--gold-bright);
    font-weight: 700;
    font-size: 13px;
    cursor: pointer;
    margin-bottom: 7px;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 8px;
  }}
  .action-btn:hover {{ filter: brightness(1.15); }}
  .action-btn.secondary {{
    border-color: var(--border);
    background: var(--panel-2);
    color: var(--text);
    font-weight: 600;
  }}

  /* Menu Chuột Phải Tùy Chỉnh */
  #ctx-menu {{
    position: fixed;
    z-index: 9999;
    display: none;
    min-width: 320px;
    background: #171b22;
    border: 1.5px solid var(--gold);
    border-radius: 10px;
    box-shadow: 0 14px 38px rgba(0, 0, 0, 0.75);
    padding: 6px;
  }}
  .ctx-header {{
    padding: 6px 10px;
    font-size: 11.5px;
    font-family: Consolas, monospace;
    color: var(--gold);
    border-bottom: 1px solid var(--border);
    margin-bottom: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .ctx-item {{
    width: 100%;
    background: transparent;
    border: none;
    color: var(--text);
    padding: 9px 11px;
    text-align: left;
    font-size: 13px;
    border-radius: 7px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 9px;
  }}
  .ctx-item:hover {{
    background: rgba(230, 185, 92, 0.18);
    color: var(--gold-bright);
  }}
  .ctx-item.primary {{
    background: rgba(230, 185, 92, 0.14);
    color: var(--gold-bright);
    font-weight: 700;
  }}
  .ctx-item.primary:hover {{
    background: rgba(230, 185, 92, 0.28);
  }}
  .ctx-sep {{
    height: 1px;
    background: var(--border);
    margin: 4px 0;
  }}

  /* Toast thông báo copy */
  #toast {{
    position: fixed;
    bottom: 22px;
    right: 22px;
    z-index: 10000;
    background: #132a1c;
    border: 1.5px solid var(--green);
    color: #d8ffe4;
    padding: 11px 16px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
    opacity: 0;
    transform: translateY(12px);
    pointer-events: none;
    transition: all 0.18s ease;
    max-width: 560px;
    word-break: break-all;
  }}
  #toast.show {{
    opacity: 1;
    transform: translateY(0);
  }}
</style>
</head>
<body>

<header>
  <div class="top-row">
    <div>
      <h1>🛠️ BẢNG DỰNG 3D NHANH (TENCENT HY 3D) — LẠC HỒNG DIỄN CA</h1>
    </div>
    <div class="hint-pill">
      👆 Click 1 lần vào tên file = Hiện ảnh ngay &nbsp;|&nbsp; 🖱️ Click chuột phải vào ảnh = Copy đường dẫn nạp Tencent 3D
    </div>
  </div>

  <div class="controls-bar">
    <button class="tab-btn active" data-cat="need_all">🔥 Cần dựng ({need_count})</button>
    <button class="tab-btn" data-cat="lang_that_doai">🏡 NPC Làng Thát Đoài ({cat_count('lang_that_doai')})</button>
    <button class="tab-btn" data-cat="h1_quai">Quái & Boss Hồi 1 ({cat_count('h1_quai')})</button>
    <button class="tab-btn" data-cat="h2_quai">Quái & Boss Hồi 2 ({cat_count('h2_quai')})</button>
    <button class="tab-btn" data-cat="h3_quai">🌊 Quái & Boss Hồi 3 ({cat_count('h3_quai')})</button>
    <button class="tab-btn" data-cat="h1_canh">Kỳ Quan Hồi 1 ({cat_count('h1_canh')})</button>
    <button class="tab-btn" data-cat="h2_canh">Kỳ Quan Hồi 2 ({cat_count('h2_canh')})</button>
    <button class="tab-btn" data-cat="h3_canh">🐉 Kỳ Quan Hồi 3 ({cat_count('h3_canh')})</button>
    <button class="tab-btn" data-cat="vukhi_giap">Vũ Khí & Giáp ({cat_count('vukhi_giap')})</button>
    <button class="tab-btn" data-cat="dung_lai">♻️ Dùng lại đồ có sẵn ({cat_count('dung_lai')})</button>
    <button class="tab-btn" data-cat="da_co_glb">✅ Đã có GLB ({done_count})</button>

    <input id="search-box" class="search-input" type="search" placeholder="🔍 Tìm tên file, quái, map..." />
    <label style="font-size:12.5px;color:var(--muted);display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
      <input type="checkbox" id="hide-done-chk" /> Ẩn mục đã tick xong
    </label>

    <div class="progress-wrap">
      <span id="progress-label">Tiến độ: 0 / {need_count}</span>
    </div>
  </div>

  <div class="controls-bar" style="margin-top:7px;font-size:12px;color:var(--muted);">
    <span>📁 Thư mục gốc trên máy anh Huy:</span>
    <input id="root-dir-input" class="root-input" type="text" value="C:\\Users\\PC\\Desktop\\VanKiepMeThanh" title="Đường dẫn gốc để ghép khi Copy đường dẫn Windows" />
    <span>(Mở <a href="https://hy3d.tencent.ai" target="_blank" rel="noopener" style="color:var(--gold-bright);">hy3d.tencent.ai</a> → Upload Image → <b>Ctrl+V</b> dán đường dẫn vừa copy → Enter là lên hình ngay!)</span>
  </div>
</header>

<main class="workspace">
  <section class="list-panel" id="list-container" aria-label="Danh sách file cần dựng 3D"></section>

  <aside class="preview-dock" id="preview-dock">
    <div class="dock-img-wrap" id="dock-img-box" title="Click chuột phải vào ảnh để mở menu Copy đường dẫn">
      <img id="dock-img" src="" alt="Ảnh mẫu 3D" />
      <div class="right-click-badge">🖱️ Click chuột phải vào ảnh → Copy đường dẫn file</div>
    </div>
    <div class="dock-title" id="dock-title">Chọn một tên file bên trái</div>
    <div class="dock-sub" id="dock-sub">Click 1 lần vào tên file bất kỳ để xem ảnh mẫu lớn</div>
    <button class="action-btn" id="dock-copy-img-path">📋 Copy đường dẫn Ảnh Mẫu (Ctrl+V vào Tencent 3D)</button>
    <button class="action-btn secondary" id="dock-copy-glb-path">💾 Copy đường dẫn lưu File .GLB đích</button>
    <button class="action-btn secondary" id="dock-copy-prompt">✨ Copy Prompt tiếng Anh Tencent 3D</button>
  </aside>
</main>

<!-- Menu chuột phải trên ảnh -->
<div id="ctx-menu" role="menu">
  <div class="ctx-header" id="ctx-header">file.glb</div>
  <button class="ctx-item primary" id="ctx-copy-img-path">📋 Copy đường dẫn ảnh (C:\\...\\*.png)</button>
  <button class="ctx-item" id="ctx-copy-glb-path">💾 Copy đường dẫn lưu file .glb đích</button>
  <button class="ctx-item" id="ctx-copy-glb-name">📄 Copy tên file đích (*.glb)</button>
  <button class="ctx-item" id="ctx-copy-prompt">✨ Copy Prompt tiếng Anh Tencent 3D</button>
  <button class="ctx-item" id="ctx-copy-image-blob">🖼️ Copy Hình Ảnh vào Clipboard</button>
  <div class="ctx-sep"></div>
  <button class="ctx-item" id="ctx-toggle-done">✅ Đánh dấu Đã dựng xong</button>
  <button class="ctx-item" id="ctx-open-tencent">🌐 Mở Tencent HY 3D (hy3d.tencent.ai)</button>
</div>

<div id="toast"></div>

<script>
const ITEMS = {items_json};
const REL_IMG_PREFIX = {json.dumps(rel_img_prefix)};
const STORAGE_DONE_KEY = "vkmt_tencent3d_done_v2";
const STORAGE_ROOT_KEY = "vkmt_tencent3d_root_v2";

let doneMap = {{}};
try {{
  doneMap = JSON.parse(localStorage.getItem(STORAGE_DONE_KEY) || "{{}}") || {{}};
}} catch (_) {{ doneMap = {{}}; }}

const rootInput = document.getElementById("root-dir-input");
const savedRoot = localStorage.getItem(STORAGE_ROOT_KEY);
if (savedRoot) rootInput.value = savedRoot;
rootInput.addEventListener("change", () => {{
  const cleaned = rootInput.value.trim().replace(/[\\\\/]+$/, "");
  rootInput.value = cleaned || "C:\\\\Users\\\\PC\\\\Desktop\\\\VanKiepMeThanh";
  localStorage.setItem(STORAGE_ROOT_KEY, rootInput.value);
  renderList();
  if (currentItem) updateDock(currentItem);
}});

function getWinImgPath(item) {{
  const root = (rootInput.value || "C:\\\\Users\\\\PC\\\\Desktop\\\\VanKiepMeThanh").replace(/[\\\\/]+$/, "");
  return root + "\\\\docs\\\\hinh-dich\\\\tencent-3d\\\\" + item.img;
}}
function getWinGlbPath(item) {{
  const root = (rootInput.value || "C:\\\\Users\\\\PC\\\\Desktop\\\\VanKiepMeThanh").replace(/[\\\\/]+$/, "");
  return root + "\\\\" + item.destDir + "\\\\" + item.glb;
}}
function getWebImgSrc(item) {{
  return REL_IMG_PREFIX + item.img;
}}

let toastTimer = null;
function showToast(msg) {{
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}}

async function copyText(text, label) {{
  let ok = false;
  if (navigator.clipboard && window.isSecureContext) {{
    try {{
      await navigator.clipboard.writeText(text);
      ok = true;
    }} catch (_) {{ ok = false; }}
  }}
  if (!ok) {{
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {{ ok = document.execCommand("copy"); }} catch (_) {{ ok = false; }}
    document.body.removeChild(ta);
  }}
  showToast((ok ? "✅ Đã copy " : "⚠️ Copy: ") + label + ": " + text);
  return ok;
}}

async function copyImageBlob(item) {{
  try {{
    const resp = await fetch(getWebImgSrc(item));
    const blob = await resp.blob();
    await navigator.clipboard.write([new ClipboardItem({{ [blob.type || "image/png"]: blob }})]);
    showToast("🖼️ Đã copy trực tiếp hình ảnh " + item.img + " vào Clipboard!");
  }} catch (err) {{
    await copyText(getWinImgPath(item), "đường dẫn ảnh");
  }}
}}

let activeCat = "need_all";
let expandedId = null;
let currentItem = ITEMS[0];
let ctxTargetItem = ITEMS[0];

function isItemDone(item) {{
  return item.doneGlb || !!doneMap[item.id];
}}

function updateProgress() {{
  const needItems = ITEMS.filter(x => !x.doneGlb);
  const finished = needItems.filter(x => !!doneMap[x.id]).length;
  document.getElementById("progress-label").textContent =
    `Đã dựng xong: ${{finished}} / ${{needItems.length}} model`;
}}

function updateDock(item) {{
  if (!item) return;
  currentItem = item;
  document.getElementById("dock-img").src = getWebImgSrc(item);
  document.getElementById("dock-img").alt = item.name;
  document.getElementById("dock-title").textContent = item.glb + " — " + item.name;
  document.getElementById("dock-sub").textContent = item.map + " | " + item.spec;
}}

function openContextMenu(e, item) {{
  e.preventDefault();
  e.stopPropagation();
  ctxTargetItem = item;
  updateDock(item);
  const menu = document.getElementById("ctx-menu");
  document.getElementById("ctx-header").textContent = "📌 " + item.glb + " (" + item.img + ")";
  document.getElementById("ctx-toggle-done").textContent = isItemDone(item)
    ? "↩️ Bỏ đánh dấu Đã dựng xong"
    : "✅ Đánh dấu Đã dựng xong";
  menu.style.display = "block";
  const mw = menu.offsetWidth || 330;
  const mh = menu.offsetHeight || 280;
  const x = Math.min(e.clientX, window.innerWidth - mw - 10);
  const y = Math.min(e.clientY, window.innerHeight - mh - 10);
  menu.style.left = Math.max(8, x) + "px";
  menu.style.top = Math.max(8, y) + "px";
}}

window.addEventListener("click", () => {{
  document.getElementById("ctx-menu").style.display = "none";
}});
window.addEventListener("keydown", (e) => {{
  if (e.key === "Escape") document.getElementById("ctx-menu").style.display = "none";
}});

document.getElementById("dock-img-box").addEventListener("contextmenu", (e) => {{
  if (currentItem) openContextMenu(e, currentItem);
}});
document.getElementById("dock-copy-img-path").addEventListener("click", () => {{
  if (currentItem) copyText(getWinImgPath(currentItem), "đường dẫn ảnh");
}});
document.getElementById("dock-copy-glb-path").addEventListener("click", () => {{
  if (currentItem) copyText(getWinGlbPath(currentItem), "đường dẫn lưu GLB");
}});
document.getElementById("dock-copy-prompt").addEventListener("click", () => {{
  if (currentItem) copyText(currentItem.prompt, "Prompt Tencent 3D");
}});

document.getElementById("ctx-copy-img-path").addEventListener("click", () => {{
  copyText(getWinImgPath(ctxTargetItem), "đường dẫn ảnh");
}});
document.getElementById("ctx-copy-glb-path").addEventListener("click", () => {{
  copyText(getWinGlbPath(ctxTargetItem), "đường dẫn lưu GLB");
}});
document.getElementById("ctx-copy-glb-name").addEventListener("click", () => {{
  copyText(ctxTargetItem.glb, "tên file GLB");
}});
document.getElementById("ctx-copy-prompt").addEventListener("click", () => {{
  copyText(ctxTargetItem.prompt, "Prompt Tencent 3D");
}});
document.getElementById("ctx-copy-image-blob").addEventListener("click", () => {{
  copyImageBlob(ctxTargetItem);
}});
document.getElementById("ctx-toggle-done").addEventListener("click", () => {{
  if (ctxTargetItem.doneGlb) return;
  doneMap[ctxTargetItem.id] = !doneMap[ctxTargetItem.id];
  localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(doneMap));
  updateProgress();
  renderList();
}});
document.getElementById("ctx-open-tencent").addEventListener("click", () => {{
  window.open("https://hy3d.tencent.ai", "_blank", "noopener");
}});

function getFilteredItems() {{
  const q = document.getElementById("search-box").value.trim().toLowerCase();
  const hideDone = document.getElementById("hide-done-chk").checked;
  return ITEMS.filter(it => {{
    if (activeCat === "need_all") {{
      if (it.doneGlb) return false;
    }} else if (it.cat !== activeCat) {{
      return false;
    }}
    if (hideDone && isItemDone(it)) return false;
    if (q) {{
      const hay = (it.glb + " " + it.img + " " + it.name + " " + it.map + " " + it.prompt).toLowerCase();
      if (!hay.includes(q)) return false;
    }}
    return true;
  }});
}}

function renderList() {{
  const container = document.getElementById("list-container");
  const list = getFilteredItems();
  container.innerHTML = "";
  if (list.length === 0) {{
    container.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted);">Không có mục nào khớp bộ lọc hiện tại.</div>';
    return;
  }}

  list.forEach((item, idx) => {{
    const row = document.createElement("div");
    const isExp = expandedId === item.id;
    row.className = "item-row"
      + (isExp ? " expanded selected" : "")
      + (isItemDone(item) ? " is-done" : "");
    row.dataset.id = item.id;

    const winImgPath = getWinImgPath(item);
    const winGlbPath = getWinGlbPath(item);

    row.innerHTML = `
      <div class="row-main">
        <span class="stt-badge">#${{String(idx + 1).padStart(2, "0")}}</span>
        <input type="checkbox" class="done-chk" title="Đánh dấu đã dựng xong" ${{isItemDone(item) ? "checked" : ""}} ${{item.doneGlb ? "disabled" : ""}} />
        <button type="button" class="file-btn" title="Click 1 lần để hiện ảnh mẫu">
          <span>🖼️</span>
          <span>${{item.glb}}</span>
        </button>
        <div class="col-name">${{item.name}}</div>
        <div class="col-map">${{item.map}}</div>
        <div class="mini-actions">
          <button type="button" class="mini-btn btn-copy-path" title="Copy nhanh đường dẫn ảnh Windows">📋 Đường dẫn ảnh</button>
          <button type="button" class="mini-btn btn-copy-prompt" title="Copy Prompt tiếng Anh">✨ Prompt</button>
        </div>
      </div>
      <div class="inline-drawer">
        <div class="ref-img-box" title="Click chuột phải vào ảnh này để Copy đường dẫn!">
          <img src="${{isExp ? getWebImgSrc(item) : ""}}" data-src="${{getWebImgSrc(item)}}" alt="${{item.name}}" />
          <div class="right-click-badge">🖱️ Click chuột phải → Copy đường dẫn</div>
        </div>
        <div class="drawer-meta">
          <div><b>📌 Tên mô hình:</b> ${{item.name}} <span style="color:var(--muted);">(${{item.map}})</span></div>
          <div style="margin-top:4px;color:var(--gold);"><b>📐 Quy cách 3D:</b> ${{item.spec}}</div>

          <div style="margin-top:8px;font-size:12px;color:var(--muted);">1️⃣ Đường dẫn Ảnh Mẫu nạp vào Tencent HY 3D (Click chuột phải vào ảnh để copy):</div>
          <div class="path-line">
            <span class="win-img-path-text"></span>
            <button type="button" class="mini-btn btn-copy-path-2">Copy</button>
          </div>

          <div style="font-size:12px;color:var(--muted);">2️⃣ Đường dẫn lưu file <code>.glb</code> sau khi dựng xong:</div>
          <div class="path-line">
            <span class="win-glb-path-text"></span>
            <button type="button" class="mini-btn btn-copy-glb-2">Copy</button>
          </div>

          <div style="font-size:12px;color:var(--muted);">3️⃣ Prompt tiếng Anh hỗ trợ trên Tencent HY 3D:</div>
          <div class="prompt-box">${{item.prompt}}</div>
        </div>
      </div>
    `;

    row.querySelector(".win-img-path-text").textContent = winImgPath;
    row.querySelector(".win-glb-path-text").textContent = winGlbPath;

    // Click 1 lần vào tên file -> hiện ngay ảnh inline + cập nhật khung lớn bên phải
    const fileBtn = row.querySelector(".file-btn");
    fileBtn.addEventListener("click", () => {{
      const imgEl = row.querySelector(".ref-img-box img");
      if (expandedId === item.id) {{
        expandedId = null;
        row.classList.remove("expanded", "selected");
      }} else {{
        const prev = container.querySelector(".item-row.expanded");
        if (prev) prev.classList.remove("expanded", "selected");
        expandedId = item.id;
        if (!imgEl.getAttribute("src")) imgEl.src = imgEl.dataset.src;
        row.classList.add("expanded", "selected");
      }}
      updateDock(item);
    }});

    // Click chuột phải vào ảnh inline -> mở menu Copy đường dẫn
    const imgBox = row.querySelector(".ref-img-box");
    imgBox.addEventListener("contextmenu", (e) => openContextMenu(e, item));

    // Checkbox hoàn thành
    const chk = row.querySelector(".done-chk");
    chk.addEventListener("change", () => {{
      doneMap[item.id] = chk.checked;
      localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(doneMap));
      row.classList.toggle("is-done", chk.checked);
      updateProgress();
    }});

    // Nút copy nhanh
    row.querySelector(".btn-copy-path").addEventListener("click", (e) => {{
      e.stopPropagation();
      updateDock(item);
      copyText(getWinImgPath(item), "đường dẫn ảnh");
    }});
    row.querySelector(".btn-copy-path-2").addEventListener("click", () => {{
      copyText(getWinImgPath(item), "đường dẫn ảnh");
    }});
    row.querySelector(".btn-copy-glb-2").addEventListener("click", () => {{
      copyText(getWinGlbPath(item), "đường dẫn lưu GLB");
    }});
    row.querySelector(".btn-copy-prompt").addEventListener("click", (e) => {{
      e.stopPropagation();
      updateDock(item);
      copyText(item.prompt, "Prompt Tencent 3D");
    }});

    container.appendChild(row);
  }});
}}

document.querySelectorAll(".tab-btn").forEach(btn => {{
  btn.addEventListener("click", () => {{
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeCat = btn.dataset.cat;
    const filtered = getFilteredItems();
    if (filtered.length > 0) {{
      expandedId = filtered[0].id;
      updateDock(filtered[0]);
    }}
    renderList();
  }});
}});

document.getElementById("search-box").addEventListener("input", renderList);
document.getElementById("hide-done-chk").addEventListener("change", renderList);

// Khởi tạo: mở sẵn mục đầu tiên để thấy ngay cách hoạt động
const initialList = getFilteredItems();
if (initialList.length > 0) {{
  expandedId = initialList[0].id;
  updateDock(initialList[0]);
}}
updateProgress();
renderList();
</script>
</body>
</html>
"""


def build_markdown() -> str:
    lines = [
        "# SỔ TAY & DANH SÁCH CẦN DỰNG 3D (TENCENT HY 3D) — LẠC HỒNG DIỄN CA",
        "",
        "> ⚡ **BẢNG TƯƠNG TÁC LÀM NHANH (CLICK TÊN FILE HIỆN ẢNH + CHUỘT PHẢI COPY ĐƯỜNG DẪN):**",
        "> - Mở trực tiếp file HTML tại gốc dự án: **[danh-sach-3d.html](../danh-sach-3d.html)** *(hoặc trên trình duyệt dev: `http://localhost:5173/danh-sach-3d.html`)*.",
        "> - **Click trái 1 lần vào tên file** → Hiện ngay ảnh mẫu nền xám chuẩn `#808080`.",
        "> - **Click chuột phải vào ảnh** → Bấm **`📋 Copy đường dẫn ảnh (C:\\...\\*.png)`** → Sang `https://hy3d.tencent.ai` bấm Upload → `Ctrl+V` + `Enter` là nạp xong trong 1 giây!",
        "",
        f"Tổng số mô hình cần dựng mới: **`{need_count}` mô hình** *(đã tách riêng `{done_count}` mô hình đã có sẵn `.glb` ở cuối file để không dựng trùng)*.",
        "",
        "---",
        "",
        "## QUY CHUẨN CÀI ĐẶT TRÊN TENCENT HY 3D (`hy3d.tencent.ai`)",
        "- **Chế độ:** `Image-to-3D` → `Single Image` → `3DGeneration-V3.1` → `Model face count: 50k`.",
        "- **Nén & đưa vào game:** Toàn bộ ảnh mẫu dưới đây đã được đặt trùng tên với file `.glb` đích tại `C:\\Users\\PC\\Desktop\\VanKiepMeThanh\\docs\\hinh-dich\\tencent-3d\\<ten_file>.png`.",
        "- Ngay trong file Markdown này, anh Huy cũng có thể **click thẳng vào từng dòng tên file (`▶ ...glb`)** để bung ảnh xem tại chỗ.",
        "",
    ]

    groups = [
        ("lang_that_doai", f"## 0. NPC LÀNG THÁT ĐOÀI — {cat_count('lang_that_doai')} MÔ HÌNH"),
        ("h1_quai", f"## I. QUÁI & ĐẠI BOSS HỒI 1 CÒN LẠI (MAP 7 → MAP 10) — {cat_count('h1_quai')} MÔ HÌNH"),
        ("h2_quai", f"## II. QUÁI & ĐẠI BOSS HỒI 2 (MAP 11 → MAP 20) — {cat_count('h2_quai')} MÔ HÌNH"),
        ("h3_quai", f"## III. QUÁI & ĐẠI BOSS HỒI 3 BIỂN ĐẢO (MAP 21 → MAP 30) — {cat_count('h3_quai')} MÔ HÌNH"),
        ("h1_canh", f"## IV. KỲ QUAN & ĐẠO CỤ TƯƠNG TÁC HỒI 1 (MAP 2 → MAP 10) — {cat_count('h1_canh')} MÔ HÌNH"),
        ("dung_lai", f"## V. DÙNG LẠI ĐỒ CÓ SẴN, ĐỔI MÀU HOẶC VÂN BỀ MẶT (KHÔNG DỰNG MỚI) — {cat_count('dung_lai')} MÓN"),
        ("h2_canh", f"## VI. ĐẠI KỲ QUAN HỒI 2 (MAP 11 → MAP 20) — {cat_count('h2_canh')} MÔ HÌNH"),
        ("h3_canh", f"## VII. 10 ĐẠI KỲ QUAN TRUNG TÂM HỒI 3 BIỂN ĐẢO (MAP 21 → MAP 30) — {cat_count('h3_canh')} MÔ HÌNH"),
        ("vukhi_giap", f"## VIII. VŨ KHÍ, PHÁP BẢO & GIÁP TRỤ CHƯA CÓ GLB — {cat_count('vukhi_giap')} MÔ HÌNH"),
        ("da_co_glb", f"## IX. ĐÃ CÓ `.GLB` SẴN TRONG GAME (THAM CHIẾU — KHÔNG CẦN DỰNG LẠI) — {done_count} MÔ HÌNH"),
    ]

    for cat_key, heading in groups:
        lines.append("---")
        lines.append("")
        lines.append(heading)
        lines.append("")
        sub = [x for x in ITEMS if x["cat"] == cat_key]
        for idx, it in enumerate(sub, 1):
            win_img = rf"C:\Users\PC\Desktop\VanKiepMeThanh\docs\hinh-dich\tencent-3d\{it['img']}"
            win_glb = rf"C:\Users\PC\Desktop\VanKiepMeThanh\{it['destDir']}\{it['glb']}"
            rel_img = f"./hinh-dich/tencent-3d/{it['img']}"
            lines.append("<details>")
            lines.append(
                f"<summary><b>{idx:02d}.</b> <code>{html.escape(it['glb'])}</code> — "
                f"<b>{html.escape(it['name'])}</b> <i>({html.escape(it['map'])})</i></summary>"
            )
            lines.append("")
            lines.append(f'<p><img src="{rel_img}" alt="{html.escape(it["name"])}" width="340" /></p>')
            lines.append("")
            lines.append(f"- **Đường dẫn ảnh mẫu nạp Tencent 3D:** `{win_img}`")
            lines.append(f"- **Đường dẫn lưu `.glb` đích:** `{win_glb}`")
            lines.append(f"- **Quy cách (`R×C×S` / Pivot / Poly):** {it['spec']}")
            lines.append(f"- **Prompt tiếng Anh:** `{it['prompt']}`")
            lines.append("")
            lines.append("</details>")
            lines.append("")

    return "\n".join(lines)


with open(os.path.join(ROOT, "danh-sach-3d.html"), "w", encoding="utf-8") as f:
    f.write(build_html("./docs/hinh-dich/tencent-3d/"))

with open(os.path.join(ROOT, "docs", "DanhSach_CanDung_Tencent3D.html"), "w", encoding="utf-8") as f:
    f.write(build_html("./hinh-dich/tencent-3d/"))

with open(os.path.join(ROOT, "docs", "DanhSach_CanDung_Tencent3D.md"), "w", encoding="utf-8") as f:
    f.write(build_markdown())

print("Successfully generated danh-sach-3d.html, docs/DanhSach_CanDung_Tencent3D.html, and docs/DanhSach_CanDung_Tencent3D.md!")
