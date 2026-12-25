# Quái đặc hữu map 31-50: ghi vào src/data/monsters.json, monster_behaviors.json, maps.json.
# Máu, công, giáp, tốc độ lấy NGUYÊN của con quái từng đứng tạm ở map đó (cột goc), nên độ khó không đổi.
# Kiểu đòn lấy từ một con đã có (cột don). Chạy từ thư mục dự án: python -I -X utf8 tools/quai_31_50.py
import copy, json, re

# map: (cận chiến), (đánh xa), tên Tinh Anh
# mỗi con: (mã, tên, goc, don, tên đòn, kiểu đánh riêng)
Q = {
31: (('de_da', 'Dê Đá Tai Mèo', 'quai_m10_thien_loi_si', 'quai_m8_ho_phap_da', 'Húc sừng đá vôi', 'goi_bay'),
     ('qua_da', 'Quạ Lông Đá Lửa', 'quai_m10_van_loi_dieu', 'quai_m6_ung_yeu', 'Phóng lông đá', 'nhay_lui'), 'Dê Đá Đầu Đàn'),
32: (('oc_guong', 'Ốc Gương Soi Trời', 'quai_m9_yeu_binh', 'quai_m4_thach_giap', 'Nện vỏ gương', 'thu_the'),
     ('co_ma', 'Cò Ma Ruộng Nước', 'quai_m9_hac_phap_su', 'quai_m2_tinh_linh_suoi', 'Mỏ dao găm nước', 'nhay_lui'), 'Ốc Gương Trăm Tuổi'),
33: (('nhen_hang', 'Nhện Rêu Sơn Đoòng', 'quai_m17_dam_trach_xa', 'quai_m30_long_ve_vuc', 'Chồm nanh độc', 'don_tho'),
     ('nam_quy', 'Nấm Quỷ Phát Quang', 'quai_m21_moc_duoc_yeu', 'quai_m21_moc_duoc_yeu', 'Bào tử nổ', 'no_tung'), 'Nhện Chúa Nhũ Đá'),
34: (('moi_quy', 'Mối Quỷ Đục Thành', 'quai_m4_thach_giap', 'quai_m9_yeu_binh', 'Kẹp hàm sơn son', 'goi_bay'),
     ('tac_ke_su', 'Tắc Kè Men Sứ', 'quai_m26_am_thach_phu', 'quai_m4_doi_huyet', 'Kêu vỡ men', 'nhay_lui'), 'Mối Chúa Gặm Thành'),
35: (('bao_may', 'Báo Mây Ngàn', 'quai_m29_loi_hai_giap', 'quai_m29_loi_hai_giap', 'Vồ xé mây', 'goi_bay'),
     ('ve_dong', 'Ve Sầu Đồng', 'quai_m29_loi_dieu_bao', 'quai_m4_doi_huyet', 'Tiếng ve chấn hồn', 'ban_loat'), 'Báo Mây Chúa Bà Nà'),
36: (('chinh_gai', 'Hải Yêu Cá Chình Gai', 'quai_m20_ngu_tinh_chien_giap', 'quai_m30_long_ve_vuc', 'Phóng thân đớp', 'don_tho'),
     ('cau_gai', 'Hải Yêu Cầu Gai', 'quai_m20_hai_yeu_cua_song', 'quai_m3_truc_tien_hau', 'Bắn gai tím', 'ban_loat'), 'Hải Yêu Chình Gai Đầu Đàn'),
37: (('bo_cap_gach', 'Bọ Cạp Gạch Nung', 'quai_m15_hoa_dao_khoi_loi', 'quai_m2_giap_giai', 'Quật đuôi lửa', 'thu_the'),
     ('cong_lua', 'Công Than Hồng', 'quai_m15_huyet_men_linh', 'quai_m6_ung_yeu', 'Xòe đuôi than', 'nhay_lui'), 'Bọ Cạp Gạch Nghìn Năm'),
38: (('dong_cat', 'Dông Cát Khổng Lồ', 'quai_m12_sa_giap_giai', 'quai_m12_sa_giap_giai', 'Trồi cát ngoạm', 'don_tho'),
     ('kien_su_tu', 'Kiến Sư Tử', 'quai_m12_tuong_dat_phu_sa', 'quai_m9_hac_phap_su', 'Phễu cát lún', 'ban_loat'), 'Dông Cát Chúa'),
39: (('bo_tot', 'Bò Tót Rừng Khộp', 'quai_m1_manh_ho', 'quai_m8_ho_phap_da', 'Húc sừng rễ', 'goi_bay'),
     ('hong_hoang', 'Hồng Hoàng Quỷ', 'quai_m1_ma_cay', 'quai_m6_ung_yeu', 'Quạt gió độc', 'nhay_lui'), 'Bò Tót Đầu Đàn'),
40: (('te_giac_lua', 'Tê Giác Dung Nham', 'quai_m28_nham_giap_giai', 'quai_m28_nham_giap_giai', 'Húc sừng nung trắng', 'no_tung'),
     ('ky_giong_lua', 'Kỳ Giông Nham Thạch', 'quai_m28_hoa_hai_linh', 'quai_m8_linh_the_co_ngu', 'Lưỡi lửa dài', 'ban_loat'), 'Tê Giác Giữ Miệng Núi'),
41: (('ca_mao_tien', 'Hải Yêu Cá Mao Tiên', 'quai_m24_san_ho_giap', 'quai_m7_bu_nhin', 'Xoay gai độc', 'no_tung'),
     ('muc_nang', 'Hải Yêu Mực Nang', 'quai_m24_sua_linh_quang', 'quai_m24_sua_linh_quang', 'Cầu mực điện', 'nhay_lui'), 'Hải Yêu Mao Tiên Đầu Đàn'),
42: (('bo_ngua_tram', 'Bọ Ngựa Lá Tràm', 'quai_m21_cua_bien_giap', 'quai_m6_cuong_phong', 'Chém đôi lưỡi hái', 'thu_the'),
     ('co_ran', 'Cổ Rắn Tinh', 'quai_m17_ho_diep_suong', 'quai_m2_tinh_linh_suoi', 'Nhổ nọc bèo', 'nhay_lui'), 'Bọ Ngựa Tràm Cổ Thụ'),
43: (('soi_than', 'Sói Đỏ Than Hồng', 'quai_m25_thanh_hoa_ve', 'quai_m25_thanh_hoa_ve', 'Vồ than đỏ', 'goi_bay'),
     ('bo_hung_than', 'Bọ Hung Lăn Than', 'quai_m28_hoa_hai_linh', 'quai_m9_hac_phap_su', 'Hất cầu than', 'no_tung'), 'Sói Than Đầu Đàn'),
44: (('chuot_cong', 'Chuột Cống Chợ Đêm', 'quai_m5_ngac_ngu', 'quai_m5_ngac_ngu', 'Lao cắn', 'goi_bay'),
     ('thoi_loi', 'Thòi Lòi Phun Nước', 'quai_m5_ma_troi', 'quai_m3_truc_tien_hau', 'Vòi nước xuyên', 'ban_loat'), 'Chuột Cống Trùm Bến'),
45: (('heo_vang', 'Heo Vàng Giữ Của', 'quai_m14_co_loa_giap_ve', 'quai_m8_ho_phap_da', 'Ủi nanh vàng', 'thu_the'),
     ('ga_vang', 'Gà Vàng Giữ Của', 'quai_m14_than_co_xa_thu', 'quai_m10_van_loi_dieu', 'Gáy gọi sét vàng', 'ban_loat'), 'Heo Vàng Nghìn Cân'),
46: (('gau_nui', 'Gấu Ngựa Đá Núi', 'quai_m16_thiet_nguu_ma', 'quai_m10_thien_loi_si', 'Dậm vỡ núi', 'goi_bay'),
     ('than_lan_bay', 'Thằn Lằn Bay', 'quai_m22_hai_au_da', 'quai_m22_hai_au_da', 'Khạc đá nóng', 'nhay_lui'), 'Gấu Ngựa Thất Sơn'),
47: (('hoa_ngai', 'Hoa Ngải Ăn Thịt', 'quai_m13_thien_tam_yeu', 'quai_m9_yeu_binh', 'Đớp cánh hoa', 'no_tung'),
     ('ho_tinh', 'Hồ Tinh Chín Đuôi', 'quai_m13_bach_diep_nu', 'quai_m13_bach_diep_nu', 'Lửa mộng', 'nhay_lui'), 'Ngải Chúa Trong Mộng'),
48: (('cop_ba_mong', 'Cọp Ba Móng', 'quai_m18_am_duong_khach', 'quai_m1_manh_ho', 'Vồ ba móng', 'goi_bay'),
     ('ngai_den', 'Thiêu Thân Nghìn Đèn', 'quai_m18_linh_den_keo_quan', 'quai_m7_co_trung_su', 'Phấn lửa rơi', 'ban_loat'), 'Cọp Ba Móng Chúa Rừng'),
49: (('hu_dong', 'Hũ Đồng Quỷ', 'quai_m23_thiet_mao_linh', 'quai_m4_thach_giap', 'Sập nắp đồng', 'no_tung'),
     ('chuong_doi', 'Chuông Đồng Cánh Dơi', 'quai_m23_phao_dong_co', 'quai_m4_doi_huyet', 'Hồi chuông lạnh', 'ban_loat'), 'Hũ Đồng Trấn Lò'),
50: (('am_binh_dau', 'Âm Binh Đậu', 'quai_m22_thach_lan_giap', 'quai_m30_long_ve_vuc', 'Quất dây đậu', 'goi_bay'),
     ('dieu_giay', 'Diều Giấy Quỷ', 'quai_m26_am_thach_phu', 'quai_m6_ung_yeu', 'Bổ cánh diều', 'nhay_lui'), 'Âm Binh Đậu Tướng'),
}
# Map 50: thêm hai con của map trước cho trận cuối đông đủ
THEM_50 = ['quai_m46_gau_nui', 'quai_m49_chuong_doi']
TINH_ANH_GOC = {31: 'tinh_anh_m10_thien_loi_tuong', 32: 'tinh_anh_m9_ta_tuong', 33: 'tinh_anh_m17_mang_xa_vuong', 34: 'tinh_anh_m4_thach_vuong', 35: 'tinh_anh_m29_loi_bao_tuong',
    36: 'tinh_anh_m20_ngu_tinh_tien_phong', 37: 'tinh_anh_m15_hoa_dao_vuong', 38: 'tinh_anh_m12_sa_giai_vuong', 39: 'tinh_anh_ho_thanh_tinh', 40: 'tinh_anh_m28_nham_hai_vuong',
    41: 'tinh_anh_m24_san_ho_vuong', 42: 'tinh_anh_m21_hai_giai_vuong', 43: 'tinh_anh_m25_thanh_hoa_tuong', 44: 'tinh_anh_m5_ngac_vuong', 45: 'tinh_anh_m14_than_co_thong_linh',
    46: 'tinh_anh_m16_thiet_nguu_vuong', 47: 'tinh_anh_m13_thien_tam_vuong', 48: 'tinh_anh_m18_am_duong_tuong', 49: 'tinh_anh_m23_soai_giap_co', 50: 'tinh_anh_m22_thach_lan_vuong'}

doc = lambda f: json.load(open(f'src/data/{f}.json', encoding='utf8'))
def ghi(f, v):
    cu = open(f'src/data/{f}.json', 'rb').read()
    s = json.dumps(v, ensure_ascii=False, indent=2) + ('\n' if cu.endswith(b'\n') else '')
    open(f'src/data/{f}.json', 'wb').write((s.replace('\n', '\r\n') if b'\r\n' in cu else s).encode('utf8'))

M, B, P = doc('monsters'), doc('monster_behaviors'), doc('maps')
moi = re.compile(r'_m(3[1-9]|4\d|50)_')
M['data'] = [x for x in M['data'] if not moi.search(x['id'])]
D = {x['id']: x for x in M['data']}
bando = {m['id']: m for m in P['data']}
for so, (can, xa, chua) in Q.items():
    m = bando[f'map_{so}']
    ids = []
    for ma, ten, goc, don, tenDon, kieu in (can, xa):
        x = copy.deepcopy(D[goc])
        he = x['attacks'][0]['damageCoef']
        x.update(id=f'quai_m{so}_{ma}', name=ten, element=m['element'], region=m['region'], model=f'm{so}_{ma}')
        x['attacks'] = [{**copy.deepcopy(D[don]['attacks'][0]), 'id': f'atk_m{so}_{ma}', 'name': tenDon, 'damageCoef': he}]
        # Tầm giữ khoảng cách phải nằm trong tầm đánh của đòn mới
        if 'keepDistance' in x:
            tam = x['attacks'][0]['triggerRange']
            x['keepDistance'] = [min(x['keepDistance'][0], round(tam * .62, 1)), min(x['keepDistance'][1], round(tam * .94, 1))]
        M['data'].append(x)
        B['monsters'][x['id']] = kieu
        ids.append(x['id'])
    m['monsters']['pool'] = ids + (THEM_50 if so == 50 else [])
    e = copy.deepcopy(D[TINH_ANH_GOC[so]])
    e.update(id=f'tinh_anh_m{so}_{can[0]}', name=chua, element=m['element'], region=m['region'], model=f'm{so}_{can[0]}')
    e.pop('color', None)
    for i, a in enumerate(e['attacks']):
        a['id'] = f'ta_m{so}_{i + 1}'
    e['attacks'][0]['name'] = can[4]
    M['data'].append(e)
    m['elites']['pool'] = [e['id']]
ghi('monsters', M); ghi('maps', P)
# monster_behaviors.json viết gọn mỗi kiểu một dòng: chỉ chèn thêm dòng, không định dạng lại cả file
f = 'src/data/monster_behaviors.json'
s = open(f, encoding='utf8', newline='').read()
s = re.sub(r'\r?\n    "quai_m(?:3[1-9]|4\d|50)_\w+": "\w+",?', '', s)
nl = '\r\n' if '\r\n' in s else '\n'
cuoi = re.search(r'("monsters": \{.*?"quai_\w+": "\w+"),?(?=\r?\n  \})', s, re.S)
them = ''.join(f',{nl}    "{k}": "{v}"' for k, v in B['monsters'].items() if moi.search(k))
open(f, 'w', encoding='utf8', newline='').write(s[:cuoi.end(1)] + them + s[cuoi.end():])
json.load(open(f, encoding='utf8'))
print(len(M['data']), 'quái')
