# Boss riêng map 31-50: ghi vào src/data/bosses.json và cột boss trong maps.json.
# Máu, công, giáp, tốc độ, nhịp và hệ số đòn lấy NGUYÊN của boss từng đứng tạm (goc), nên độ khó không đổi; chỉ đổi tên, hình và cách xếp chiêu riêng.
# Chạy từ thư mục dự án: python -I -X utf8 tools/boss_31_50.py
import copy, json

VONG = {'pattern': 'vong', 'rings': [[3.4, 7], [6.2, 11]], 'ringGap': .65, 'radius': 1.45}
CHU_THAP = {'pattern': 'chu_thap', 'arms': 4, 'steps': 4, 'spacing': 2.5, 'stepGap': .16, 'turns': 2, 'turnGap': .85, 'radius': 1.35}
QUAT = {'pattern': 'quat', 'rays': 3, 'spread': 26, 'steps': 5, 'spacing': 2.2, 'stepGap': .13, 'radius': 1.2}
SONG = {'pattern': 'song', 'width': 5, 'steps': 4, 'spacing': 2.8, 'stepGap': .34, 'gap': True, 'radius': 1.5}
XOAN = {'pattern': 'xoan_oc', 'arms': 2, 'steps': 9, 'from': 2.2, 'to': 9.2, 'sweep': 300, 'stepGap': .16, 'mirror': True, 'radius': 1.45}
VAY = {'pattern': 'vay', 'count': 8, 'open': 2, 'ringRadius': 3.3, 'stepGap': .05, 'centerDelay': .75, 'radius': 1.4}
QUET = {'pattern': 'quet', 'steps': 9, 'sweep': 200, 'reach': 3, 'spacing': 2.7, 'stepGap': .24, 'radius': 1.35}

# map: (mã, tên, goc, [tên 4 đòn: quét, chấn quanh mình, mưa (nửa sau), chiêu riêng], hình chiêu riêng, quái gọi thêm, lời báo khi thức dậy)
B = {
31: ('boss_da_tai_meo', 'Hộ Cọc Đồng Văn · Đá Tai Mèo Cự Thú', 'boss_dong_nhan', ['Quét răng đá', 'Dậm sập trụ đá', 'Mưa đá tai mèo', 'Trụ đá mọc tứ phía'], CHU_THAP, 'quai_m31_de_da', 'Cả ngọn núi đá đang đứng dậy! Nhìn khe sáng dưới đất mà tránh trụ đá mọc lên!'),
32: ('boss_ruong_xa', 'Hộ Cọc Mù Cang Chải · Thuồng Luồng Nghìn Bậc', 'boss_thuy_giao_ho_coc', ['Quật đuôi bậc nước', 'Vỡ bờ ruộng', 'Mưa nước đổ', 'Nước đổ từng bậc'], SONG, 'quai_m32_oc_guong', 'Nước trong ruộng đang chảy ngược! Tìm chỗ hở giữa các đợt nước đổ!'),
33: ('boss_moc_tinh', 'Hộ Cọc Sơn Đoòng · Mộc Tinh Nghìn Năm', 'boss_dong_nhan', ['Vuốt rễ quét ngang', 'Rễ dội vòm hang', 'Mưa gai gỗ', 'Rễ cây khép vòng'], VAY, 'quai_m33_nhen_hang', 'Cây cổ thụ ấy có hàm răng! Rễ khép vòng thì chạy ra lối còn hở!'),
34: ('boss_than_cong', 'Hộ Cọc Kinh Thành · Thần Công Khôi Lỗi', 'boss_co_loa', ['Húc tường thành', 'Dậm sân gạch', 'Pháo dội cầu vồng', 'Loạt pháo rẽ quạt'], QUAT, 'quai_m34_moi_quy', 'Tà khí đã nhập vào súng đồng bỏ quên! Họng pháo sáng lên là phải dạt sang bên!'),
35: ('boss_dai_bang', 'Hộ Cọc Cầu Vàng · Đại Bàng Tinh', 'boss_dinh_tan_vien', ['Cánh thép chém gió', 'Bổ nhào chấn cầu', 'Mưa lông thép', 'Vòng lượn săn mồi'], XOAN, 'quai_m35_bao_may', 'Đại Bàng Tinh trong chuyện Thạch Sanh! Nó lượn vòng rồi mới bổ, đừng chạy thẳng!'),
36: ('boss_cua_san_ho', 'Hải Yêu Hộ Cọc · Cua Khổng Lồ Cõng Đảo', 'boss_ngu_tinh', ['Càng san hô quét bãi', 'Dậm vỡ thềm san hô', 'Mưa gai san hô', 'Càng kẹp khép vòng'], VAY, 'quai_m36_chinh_gai', 'Hải yêu của Cao Biền đấy! Vòng càng khép lại thì lướt ra chỗ hở. Giữ lấy biển của ông cha!'),
37: ('boss_voi_gach', 'Hộ Cọc Mỹ Sơn · Voi Chiến Gạch Nung', 'boss_hai_dang_ho_an', ['Ngà lửa quét ngang', 'Dậm rung nền tháp', 'Mưa gạch hồng', 'Vòi lửa quét'], QUET, 'quai_m37_bo_cap_gach', 'Gạch vụn quanh tháp đã kết thành voi! Vòi lửa quét chiều nào thì chạy theo chiều ấy!'),
38: ('boss_sau_cat', 'Hộ Cọc Bàu Trắng · Sâu Cát Nuốt Đồi', 'boss_dong_nhan', ['Quật mình cát', 'Lún cát quanh thân', 'Mưa cát nén', 'Cát lún vòng tròn'], VONG, 'quai_m38_dong_cat', 'Cát dưới chân đang lún! Nghe tiếng nước mà tránh, đứng giữa hai vòng là an toàn!'),
39: ('boss_vuon_rung', 'Hộ Cọc Tây Nguyên · Vượn Chúa Rừng Khộp', 'boss_dong_nhan', ['Tay vỏ cây quét', 'Đấm rung đất đỏ', 'Ném mưa đá bazan', 'Đấm đất bốn phương'], CHU_THAP, 'quai_m39_bo_tot', 'Vượn chúa bị cọc làm cho hóa dại! Nghe nhịp chiêng, nó đấm xong lượt đầu thì đổi chỗ ngay!'),
40: ('boss_chu_tuoc', 'Đại Boss Trấn Ải Chư Đăng Ya · Chu Tước Nam Phương', None, ['Cánh lửa quét', 'Lửa bung quanh tổ', 'Mưa lông vũ lửa', 'Lông vũ xòe quạt'], {**QUAT, 'rays': 5, 'spread': 22}, 'quai_m40_ky_giong_lua', 'Chu Tước đau quá mà hóa dại thôi! Tránh quạt lông vũ, phá cọc là nó tỉnh lại!'),
41: ('boss_ran_bien', 'Hải Yêu Hộ Cọc · Rắn Biển Chín Đầu', 'boss_ngu_tinh', ['Chín đầu cùng táp', 'Quẫy sóng quanh thân', 'Mưa nọc biển', 'Sóng dữ dồn bờ'], SONG, 'quai_m41_ca_mao_tien', 'Chín cái đầu của hải yêu! Tìm chỗ hở giữa các đợt sóng. Không lùi một tấc biển nào!'),
42: ('boss_sau_nam_cheo', 'Hộ Cọc Trà Sư · Sấu Năm Chèo', 'boss_thuy_giao_ho_coc', ['Hàm sấu quét ngang', 'Năm chân dậm bèo', 'Mưa bùn đỏ', 'Xoáy bèo hai chiều'], XOAN, 'quai_m42_bo_ngua_tram', 'Sấu Năm Chèo trong chuyện kể miền Tây! Nó xoáy nước, con đi ngược chiều xoáy!'),
43: ('boss_than_bun', 'Hộ Cọc U Minh · Thú Than Bùn Rực Cháy', 'boss_hai_dang_ho_an', ['Vuốt than hồng', 'Lửa ngầm bung', 'Mưa than rơi', 'Than nổ từng vòng'], VONG, 'quai_m43_soi_than', 'Đất than đã thành thú! Vòng nổ lan từ trong ra, bước vào giữa hai vòng!'),
44: ('boss_ca_tra_dau', 'Hộ Cọc Cái Răng · Cá Tra Dầu Quỷ', 'boss_thuy_giao_ho_coc', ['Râu quất ngang', 'Quẫy lật ghe', 'Mưa nước sông Hậu', 'Râu quét mặt nước'], QUET, 'quai_m44_chuot_cong', 'Cá tra dầu to bằng chiếc ghe! Râu nó quét vòng, chạy cùng chiều mà thoát!'),
45: ('boss_vang_oc_eo', 'Hộ Cọc Óc Eo · Thú Vàng Phù Nam', 'boss_co_loa', ['Vuốt vàng', 'Dậm bùn đen', 'Mưa lá vàng', 'Ánh vàng bốn hướng'], CHU_THAP, 'quai_m45_heo_vang', 'Thú vàng giữ kho đã bị cọc đầu tiên đánh thức! Ánh vàng quét hai lượt, lượt sau lệch chỗ!'),
46: ('boss_xa_vuong', 'Hộ Cọc Thất Sơn · Xà Vương Quấn Núi', None, ['Quật đuôi đá', 'Siết vòng Thất Sơn', 'Mưa đá núi', 'Bảy vòng quấn núi'], XOAN, 'quai_m46_gau_nui', 'Xà Vương thức rồi! Nó quấn hai vòng ngược chiều nhau, tìm khe giữa mà đi!'),
47: ('boss_ngai_mau', 'Hộ Cọc Vườn Ngải · Ngải Mẫu Nghìn Hoa', 'boss_hai_yeu_ho_coc', ['Dây gai quất', 'Phấn độc bung', 'Mưa cánh hoa độc', 'Vòng hoa khép lại'], VAY, 'quai_m47_hoa_ngai', 'Tỉnh lại đi con! Đó không phải nhà mình, đó là hoa ngải! Vòng hoa khép thì chạy ra lối hở!'),
48: ('boss_ret_den', 'Hộ Cọc Núi Bà Đen · Rết Nghìn Đèn', 'boss_hai_dang_ho_an', ['Nanh rết quét', 'Nghìn chân dậm lửa', 'Mưa lửa đèn', 'Đường đèn xoắn ốc'], {**XOAN, 'mirror': False}, 'quai_m48_cop_ba_mong', 'Con rết ấy trộm lửa đèn của người đi lễ! Lửa chạy xoắn ốc từ trong ra, đi theo vòng xoắn!'),
49: ('boss_thien_linh_cai', 'Chủ Lò Luyện Hồn · Thiên Linh Cái', None, ['Tay xích đồng', 'Lò lạnh dội vang', 'Mưa lửa trắng', 'Hồi chuông trấn lò'], VONG, 'quai_m49_hu_dong', 'Chủ lò ở trong chính cái vạc ấy! Phá nó đi, bao linh hồn đang chờ về nhà!'),
50: ('boss_cao_bien', 'Trùm cuối · Tàn hồn Cao Biền', None, ['Cánh diều chém', 'La bàn đảo mạch', 'Mưa đinh trấn yểm', 'Trận đồ năm mươi cọc'], {**CHU_THAP, 'arms': 5}, 'quai_m50_am_binh_dau', 'Cao Biền cưỡi diều giấy đến rồi! Trận của hắn đánh hai lượt lệch nhau. Đi hết đoạn cuối này cùng ta nhé!'),
}
TRAN_CHUNG = {'range': 14, 'triggerRange': 9, 'cooldown': 11, 'warningTime': .95, 'castTime': .7, 'recover': .3, 'damageCoef': .85, 'warningVfx': 'canh_bao_tron'}


def doc(f):
    return json.load(open(f'src/data/{f}.json', encoding='utf8'))


def ghi(f, v):
    cu = open(f'src/data/{f}.json', 'rb').read()
    s = json.dumps(v, ensure_ascii=False, indent=2) + ('\n' if cu.endswith(b'\n') else '')
    open(f'src/data/{f}.json', 'wb').write((s.replace('\n', '\r\n') if b'\r\n' in cu else s).encode('utf8'))


BO, MAP = doc('bosses'), doc('maps')
moi = {v[0] for v in B.values()}
goc = {x['id']: x for x in BO['data']}
giu = [x for x in BO['data'] if x['id'] not in moi]
bando = {m['id']: m for m in MAP['data']}
for so, (id_, ten, g, don, hinh, goi, loi) in B.items():
    m = bando[f'map_{so}']
    x = copy.deepcopy(goc[g or id_])
    x.pop('_tam', None)
    x.pop('backAura', None)  # vòng Pháp Luân Tản Viên là của riêng boss Tản Viên, Giao Long
    x.update(id=id_, name=ten, element=m['element'], model=id_, wakeLine=loi)
    x['phase2']['summon']['id'] = goi
    if x['phase2'].get('element') == m['element']:
        x['phase2']['element'] = 'hoa' if m['element'] != 'hoa' else 'kim'
    ma = id_[5:]
    tran = [a for a in x['attacks'] if a['shape']['type'] == 'tran'][0]
    for i, a in enumerate(x['attacks']):
        a['id'], a['name'] = f'{ma}_{i + 1}', don[i]
    tran.update(TRAN_CHUNG)
    tran['shape'] = {'type': 'tran', **hinh}
    giu.append(x)
    m['boss'] = id_
BO['data'] = giu
ghi('bosses', BO)
ghi('maps', MAP)
print(len(giu), 'boss')
