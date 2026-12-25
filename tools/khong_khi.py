# Sinh src/data/khong_khi.json: "không khí" riêng của từng map (HUY 2026-12-25: vibe một map không được lặp lại, nhìn toàn cảnh).
# Mỗi map một dòng dễ sửa; chạy từ thư mục dự án: python -I -X utf8 tools/khong_khi.py
import json

M = {}


def map_(biome, ten, tang, nen, dat, troi, suongMu, fog, sang, nuoc=None, suong=None, tia=None, hat='#fff0c8',
         thoiTiet=None, boCuc=None, diaHinh=None, canh=None, moc=None, to='', them=None, den=None, kieuNuoc=None):
    """nen: (giữ màu, độ sáng TB của vân đất) · dat: (sàn, đất hoang, vách, đỉnh, rêu) · sang: (trời, đất hắt, ambient, màu nắng, nắng, màu viền, viền)"""
    m = {
        'ten': ten,
        'tang': tang,
        'nen': {'giuMau': nen[0], 'sang': nen[1]},
        'canh': {
            'background': troi,
            'mist': suongMu,
            'fog': fog,
            'bricks': dict(zip(('floorTint', 'wildTint', 'wallTint', 'topTint', 'moss'), dat)),
            'colors': dict(zip(('sky', 'earth', 'ambient', 'sunColor', 'sun', 'rimColor', 'rim'), sang)),
        },
        'hat': hat,
    }
    if den:
        m['canh']['posts'] = {'gap': den}
    if biome not in ('cuc_phuong', 'dia_dao_cu_chi'):
        m['canh']['jungle'] = {'mode': 'none'}
        m['canh']['roots'] = None
    for k, v in (them or {}).items():
        m['canh'][k] = {**m['canh'].get(k, {}), **v} if isinstance(v, dict) else v
    for k, v in (('nuoc', nuoc), ('suong', suong), ('tia', tia), ('thoiTiet', thoiTiet), ('boCuc', boCuc), ('diaHinh', diaHinh), ('moc', moc), ('to', to), ('canhVat', canh), ('kieuNuoc', kieuNuoc)):
        if v is not None:
            m[k] = v
    M[biome] = m


def cv(o, cho, lo, hi, mat, gian, **k):
    """o: ô trong tờ tranh 0..5 · cho: bo (sau mép đường) mep (sát mép) nuoc (mặt nước, vực) trong (giữa bãi, chặn đường) co (rải trên bãi, đi xuyên) xa (ngoài rìa map) · cỡ (m) · mật độ · giãn cách (m)"""
    return {'o': o, 'cho': cho, 'co': [lo, hi], 'mat': mat, 'gian': gian, **k}


# ============ HỒI 1 ============
map_('cuc_phuong', 'Rừng già nguyên sinh, cột nắng xanh', 'bright', (1, 0), ('#a8b183', '#6f9a50', '#a39a7c', '#4e8f45', '#4fae4a'),
     '#2f6b4a', ['#2c6446', '#6fae7c'], [16, 58], ('#b6e6a8', '#28452a', 1.5, '#fff2a8', 2.0, '#b8ff9a', 0.9),
     tia='#e8ff9c', hat='#eaff8c', suong=['#5f9a68', 0.22, '#1d3a2a', 0.5], den=24,
     thoiTiet={'loai': 'la', 'mau': ['#9fd04e', '#d8b040'], 'so': 70}, moc='goc',
     canh=[cv(0, 'bo', 11, 15, .5, 9), cv(1, 'bo', 9, 13, .4, 6), cv(2, 'bo', 5, 7, .3, 6), cv(0, 'xa', 13, 17, .8, 9), cv(3, 'mep', 1.8, 2.8, .16, 5), cv(4, 'mep', 1.6, 2.4, .08, 9), cv(5, 'co', 1.1, 1.7, .05, 4)])
map_('suoi_da_bac', 'Suối bạc, đá cuội trắng, trời trong lạnh', 'bright', (.1, .56), ('#dfe9ec', '#c4d8d6', '#cfdde0', '#b4cfc8', '#a8d6c0'),
     '#cfeaf4', ['#c4e2ee', '#f6fdff'], [26, 70], ('#eaf8ff', '#7fa4ac', 1.7, '#ffffff', 1.7, '#a8f0ff', 1.0),
     nuoc=['#3f9fb8', '#8fdce4', '#ffffff'], suong=['#e6f7fc', 0.16, '#5c98a8', 0.3], tia='#f4feff', hat='#ffffff', den=30,
     boCuc={'kieu': 'hem', 'phong': .95, 'duong': 3.0, 'uon': 5}, diaHinh={'go': .35, 'goDau': .2},
     canh=[cv(0, 'bo', 6, 9, .22, 13), cv(1, 'bo', 6, 9, .3, 9), cv(2, 'bo', 5, 7.5, .5, 5), cv(3, 'mep', 1.6, 2.8, .2, 5), cv(3, 'trong', 1.7, 2.6, .5, 8, r=.9), cv(4, 'nuoc', 2.2, 3.4, .12, 8), cv(5, 'co', 1, 1.6, .05, 5), cv(1, 'xa', 9, 13, .7, 9)])
map_('bach_dang', 'Hoàng hôn cháy đỏ trên rừng cọc lim', 'twilight', (.1, .5), ('#6a5046', '#543c34', '#4c342c', '#3c2a26', None),
     '#f0702c', ['#a83e1e', '#ff9a44'], [20, 62], ('#e8a07c', '#3a1c18', 1.6, '#ff9450', 2.9, '#ffc46a', 1.6),
     nuoc=['#7a2416', '#e8642c', '#ffd890'], suong=['#ff8a44', 0.14, '#5a1a10', 0.4], tia='#ffa050', hat='#ffb45c', den=22,
     thoiTiet={'loai': 'than', 'mau': ['#ff8a2c', '#ffd070'], 'so': 90}, boCuc={'kieu': 'dong', 'phong': 1.35, 'duong': 6, 'uon': 3}, diaHinh={'go': .12, 'goDau': 0, 'song': [.35, 26, 20]},
     canh=[cv(0, 'nuoc', 5, 8, .34, 4.5), cv(0, 'bo', 5, 8, .4, 5), cv(1, 'nuoc', 9, 12, .1, 18), cv(2, 'bo', 6, 9, .14, 18), cv(0, 'trong', 4, 5.5, 1.4, 6, r=.8), cv(3, 'mep', 1.6, 2.4, .16, 5), cv(4, 'trong', 2, 3, .5, 12, r=1), cv(5, 'co', 1.2, 1.8, .03, 7), cv(0, 'xa', 7, 11, .9, 6)])
map_('hang_con_moong', 'Hang tối thẳm, măng đá ngà, bếp lửa hổ phách', 'dark_fantasy', (.04, .56), ('#cfc8ba', '#aca496', '#8c8478', '#4c464a', None),
     '#0c0a10', ['#0d0b12', '#241c22'], [15, 40], ('#8c88a4', '#40383c', 1.25, '#fff0dc', 1.15, '#ffc88c', 1.4),
     suong=['#1a1418', 0.0, '#000000', 0.6], hat='#ffb45c', den=9.5,
     boCuc={'kieu': 'vanh', 'phong': .9, 'duong': 2.6, 'uon': 2}, diaHinh={'go': .6, 'goDau': .2}, them={'light': {'color': '#ffb060', 'power': 22, 'hero': 13, 'pool': '#a4501a'}, 'bricks': {'bankScale': 1.7}},
     canh=[cv(0, 'bo', 8, 12, .34, 8), cv(1, 'bo', 5, 8, .5, 5), cv(2, 'bo', 6, 8, .24, 9), cv(1, 'trong', 2.6, 4, .8, 7, r=.8), cv(3, 'mep', 2, 2.8, .05, 16), cv(5, 'mep', 1, 1.8, .24, 4), cv(4, 'trong', 1.6, 2, .3, 14, r=.8), cv(0, 'xa', 10, 14, .8, 8)])
map_('trang_an', 'Đêm trăng ngọc lam, tháp núi giữa đầm sen', 'twilight', (.15, .55), ('#4f8c8c', '#3f7a74', '#456f74', '#2c5c5a', '#3fa088'),
     '#17505c', ['#154650', '#4fa8a4'], [20, 60], ('#7fe0dc', '#123038', 1.6, '#b8f4ff', 1.6, '#7cfff0', 1.5),
     nuoc=['#0a4a58', '#2aa8a4', '#c8fff0'], suong=['#7ce8dc', 0.2, '#0a3038', 0.4], hat='#b8fff0', den=15,
     boCuc={'kieu': 'dao', 'phong': .88, 'duong': 2.3, 'uon': 1.2}, diaHinh={'go': .15, 'goDau': 0},
     canh=[cv(0, 'nuoc', 11, 16, .14, 14), cv(1, 'nuoc', 9, 13, .12, 15), cv(2, 'mep', 2.6, 3.4, .05, 14), cv(3, 'nuoc', 2, 3, .26, 4), cv(4, 'nuoc', 1.8, 3, .3, 4), cv(5, 'nuoc', 1.8, 2.4, .05, 18), cv(0, 'xa', 14, 20, .9, 11)])
map_('deo_hai_van', 'Đèo gió trên biển mây trắng, cỏ khô vàng', 'bright', (.05, .56), ('#c0ccd6', '#acb8c0', '#a4b0bc', '#c8bc94', '#d0c8a4'),
     '#b4dcf8', ['#d4e6f4', '#ffffff'], [22, 60], ('#e8f4ff', '#7c8c9c', 1.7, '#fffaf0', 1.8, '#ffffff', 1.0),
     nuoc=['#8fb8d8', '#e0f0fa', '#ffffff'], suong=['#ffffff', 0.12, '#dcecf8', 0.75], hat='#ffffff', den=26,
     thoiTiet={'loai': 'gio', 'mau': ['#ffffff', '#f4e4a8'], 'so': 90}, boCuc={'phong': .92, 'duong': 3.4, 'uon': 5.5}, diaHinh={'go': .4, 'goDau': .5},
     canh=[cv(0, 'bo', 6, 9, .2, 9), cv(1, 'bo', 7, 9, .06, 28), cv(2, 'bo', 6, 9, .3, 9), cv(2, 'nuoc', 7, 11, .07, 15), cv(3, 'trong', 2, 2.4, .25, 20, r=1), cv(4, 'mep', 2, 2.8, .08, 11), cv(5, 'mep', 1.2, 1.9, .4, 2.6), cv(5, 'co', 1, 1.6, .09, 3), cv(2, 'xa', 9, 14, .6, 11)])
map_('mai_chau', 'Mùa gặt mật ong, đồng lúa chín bát ngát', 'bright', (.15, .56), ('#b4b85c', '#d0b448', '#a08c5c', '#dcb840', '#b0c040'),
     '#a8dcec', ['#b8dcc8', '#fff4c8'], [30, 82], ('#e8f8ff', '#8c8438', 1.6, '#ffecb0', 1.9, '#fff0a0', 1.1),
     nuoc=['#4c8c94', '#a8d4c4', '#ffffff'], suong=['#ffe8a8', 0.14, '#a87830', 0.3], tia='#ffe08c', hat='#fff0a0', den=30,
     thoiTiet={'loai': 'bui', 'mau': ['#ffe890', '#fff8d0'], 'so': 80}, boCuc={'kieu': 'dong', 'guong': 1, 'phong': 1.25, 'duong': 5, 'uon': 2}, diaHinh={'go': .5, 'goDau': 0, 'song': [.7, 34, 65]},
     canh=[cv(0, 'trong', 3.4, 5, .9, 10, r=1.3), cv(0, 'bo', 4, 6, .1, 12), cv(1, 'bo', 6, 8, .1, 16), cv(2, 'bo', 8, 11, .16, 9), cv(3, 'mep', 1.6, 2.2, .7, 1.8), cv(3, 'bo', 1.8, 2.6, .9, 1.8), cv(4, 'mep', 1.6, 2.4, .5, 2.2), cv(5, 'trong', 2, 2.4, .25, 18, r=.9), cv(4, 'xa', 2.4, 3.4, .9, 3.4)])
map_('dia_dao_cu_chi', 'Địa đạo đất sét, đèn dầu (HUY đã duyệt màu)', 'dark_fantasy', (.38, 0), (), '', [], [], (),
     canh=[cv(0, 'trong', 2.4, 2.9, .4, 11, r=.7), cv(4, 'trong', 1.3, 1.7, .2, 18, r=.7), cv(5, 'mep', 1, 1.4, .07, 9)], hat='#ffd9a8')
for k in ('background', 'mist', 'fog', 'bricks', 'colors'):
    del M['dia_dao_cu_chi']['canh'][k]
del M['dia_dao_cu_chi']['nen']
map_('chan_nui_tan_vien', 'Đền đá mùa hoa gạo đỏ, trời tím hoa cà', 'bright', (.1, .56), ('#d8ccd8', '#bcacc0', '#c0b4c4', '#9c5c70', '#c07c94'),
     '#c8a4d8', ['#a888c4', '#f0d0e4'], [26, 72], ('#ecd0f4', '#7c5c74', 1.5, '#ffd8cc', 1.7, '#ffb0c8', 1.2),
     nuoc=['#5c4c84', '#a894d0', '#fff0fc'], suong=['#f0d4ec', 0.16, '#6c5488', 0.4], tia='#ffd8e8', hat='#ff6c7c', den=14,
     thoiTiet={'loai': 'canh_hoa', 'mau': ['#e0203c', '#ff6470'], 'so': 110}, boCuc={'kieu': 'dai_lo', 'phong': 1, 'duong': 4.2, 'uon': 0}, diaHinh={'go': .25, 'goDau': 0}, moc='thanDao',
     canh=[cv(0, 'bo', 8, 12, .42, 8), cv(1, 'mep', 2.6, 3.4, .07, 12), cv(2, 'mep', 2.8, 3.6, .09, 9), cv(3, 'trong', 2.8, 3.4, .2, 22, r=1.2), cv(4, 'mep', 1.8, 2.4, .2, 5), cv(5, 'co', 1.4, 2.2, .09, 4), cv(0, 'xa', 10, 15, .8, 9), cv(0, 'nuoc', 8, 11, .06, 14)])
map_('dinh_tan_vien', 'Đỉnh giông tím, gai đá đen, chớp giật', 'dark_fantasy', (.1, .5), ('#5c5674', '#4c4666', '#46425c', '#383450', '#7c4cc8'),
     '#241a40', ['#1c1434', '#5a4490'], [20, 56], ('#8c7cd0', '#1c1430', 1.5, '#b49cff', 1.7, '#c49cff', 2.0),
     nuoc=['#1c1438', '#4c3c84', '#b89cff'], suong=['#6c54b0', 0.16, '#241a44', 0.8], hat='#c08cff', den=16,
     thoiTiet={'loai': 'mua', 'mau': ['#a89cf0', '#d8ccff'], 'so': 260, 'chop': '#b89cff'}, boCuc={'kieu': 'ran', 'phong': .82, 'duong': 2.7, 'uon': 3}, diaHinh={'go': .9, 'goDau': .5},
     canh=[cv(0, 'nuoc', 9, 14, .1, 15), cv(1, 'mep', 4, 6, .07, 13), cv(2, 'nuoc', 5, 9, .3, 6), cv(3, 'trong', 3.4, 4.2, .25, 20, r=.7), cv(4, 'mep', 1.8, 2.4, .08, 10), cv(5, 'co', 1.4, 2, .03, 8), cv(2, 'xa', 9, 15, .8, 9)])
# ============ HỒI 2 ============
map_('bach_hac', 'Bình minh hồng đào trên ngã ba sông, cò trắng', 'bright', (.1, .58), ('#f0d8c0', '#e8c8b0', '#dcc0ac', '#d8c4a0', None),
     '#ffd0bc', ['#f8bca8', '#fff0e4'], [22, 66], ('#ffe8dc', '#b08878', 1.5, '#ffd0b0', 1.6, '#ffd8c8', 1.0),
     suong=['#fff0e8', 0.3, '#c89890', 0.3], nuoc=['#a8685c', '#e8b09c', '#fff4ec'], kieuNuoc=5, tia='#ffe0c8', hat='#ffffff', den=28,
     thoiTiet={'loai': 'bong', 'mau': ['#ffffff', '#ffe8dc'], 'so': 60}, boCuc={'guong': 1, 'phong': 1.15, 'duong': 4, 'uon': 3.5, 'songRong': 12}, diaHinh={'go': .15, 'goDau': 0, 'song': [.3, 30, 110]},
     canh=[cv(0, 'bo', 2.6, 3.8, .6, 2.6), cv(0, 'nuoc', 2.4, 3.6, .2, 3), cv(1, 'nuoc', 7, 10, .06, 20), cv(2, 'bo', 6, 9, .12, 14), cv(3, 'nuoc', 3, 4.4, .06, 12), cv(4, 'mep', 1.3, 2, .3, 3), cv(5, 'trong', 2.4, 3, .25, 18, r=1.2), cv(0, 'xa', 3.4, 5, .9, 3.6)])
map_('bai_boi_chon_lang', 'Sa mạc phù sa, bão cát hoàng thổ chôn làng', 'bright', (.12, .58), ('#dcae70', '#d09c5c', '#c88844', '#dc9c48', None),
     '#e8a858', ['#cc8438', '#f8d090'], [13, 44], ('#ffd898', '#a05c20', 1.6, '#ffd490', 1.9, '#ffe0a0', 1.0),
     kieuNuoc=2, nuoc=['#c07c34', '#e8b060', '#fff0c0'], suong=['#f0b868', 0.3, '#a8682c', 0.4], hat='#ffe0a0', den=34,
     thoiTiet={'loai': 'cat', 'mau': ['#ffd890', '#e8a850'], 'so': 240}, boCuc={'kieu': 'dong', 'phong': 1.55, 'duong': 8, 'uon': 2}, diaHinh={'go': 0, 'goDau': 0, 'song': [1.35, 21, 35]},
     canh=[cv(0, 'trong', 4.4, 5.6, .3, 26, r=1.6), cv(1, 'trong', 4, 6, .4, 15, r=.6), cv(2, 'trong', 3.4, 4.6, .4, 16, r=1), cv(3, 'trong', 2.6, 3.6, .5, 14, r=1.4), cv(4, 'co', 1.4, 2.2, .02, 8), cv(5, 'co', 1, 1.6, .025, 6), cv(1, 'bo', 5, 7, .12, 12), cv(3, 'bo', 3.6, 5, .12, 12), cv(0, 'xa', 6, 9, .3, 18)])
map_('bai_dau_to_trang', 'Đêm trăng tơ trắng như tuyết', 'twilight', (.05, .56), ('#d4d4ee', '#c4c4e4', '#b8b8d8', '#e4e4f8', None),
     '#54588c', ['#4c5084', '#c8ccf0'], [20, 58], ('#dcdcff', '#5c5c94', 1.5, '#e8ecff', 1.5, '#ffffff', 1.6),
     kieuNuoc=1, nuoc=['#3c4480', '#8c94d0', '#ffffff'], suong=['#e8e8ff', 0.24, '#3c4070', 0.4], hat='#ffffff', den=20,
     thoiTiet={'loai': 'to_bay', 'mau': ['#ffffff', '#dce0ff'], 'so': 170}, boCuc={'kieu': 'vanh', 'guong': 1, 'phong': 1, 'duong': 3.4, 'uon': 3}, diaHinh={'go': .35, 'goDau': 0, 'song': [.35, 24, 140]},
     canh=[cv(0, 'bo', 6, 9, .36, 7), cv(1, 'bo', 5, 7, .2, 11), cv(2, 'trong', 2.6, 3.4, .3, 14, r=1), cv(2, 'nuoc', 3, 5, .06, 11), cv(3, 'mep', 1.6, 2.4, .16, 6), cv(4, 'co', 1.8, 2.8, .05, 5), cv(5, 'mep', 1.4, 2.2, .4, 2.8), cv(0, 'xa', 8, 11, .9, 7)])
map_('thanh_co_loa', 'Cổ Loa trưa trời xanh (HUY đã duyệt)', 'bright', (1, 0), (), '', [], [], (), hat='#ffe082', den=None,
     canh=[cv(0, 'trong', 4, 5, .16, 34, r=1.2), cv(2, 'mep', 2.6, 3.2, .02, 24), cv(3, 'mep', 2, 2.6, .02, 22), cv(5, 'mep', 1.1, 1.5, .02, 14)])
M['thanh_co_loa']['canh'] = {}
del M['thanh_co_loa']['nen']
map_('gom_bat_trang', 'Làng lò gốm gạch đỏ, khói và tàn lửa', 'bright', (.12, .54), ('#d09080', '#c07c6c', '#b46048', '#d8c4b8', None),
     '#dcd4d0', ['#b8a8a0', '#f8f0ea'], [18, 54], ('#fff4ec', '#8c5444', 1.6, '#fff0dc', 1.7, '#ffc890', 1.6),
     nuoc=['#1c3c90', '#5080d8', '#ffffff'], kieuNuoc=1, suong=['#fff4ec', 0.2, '#8c6c64', 0.35], hat='#ff9a4c', den=11,
     thoiTiet={'loai': 'khoi', 'mau': ['#ffffff', '#c8b8b0'], 'so': 34, 'phu': {'loai': 'than', 'mau': ['#ff7a2c', '#ffc860'], 'so': 70}}, boCuc={'kieu': 'luoi', 'phong': .95, 'duong': 3, 'uon': 0, 'vuong': 1}, diaHinh={'go': 0, 'goDau': 0},
     canh=[cv(0, 'bo', 7, 10, .3, 9), cv(1, 'bo', 3.4, 5, .4, 5), cv(1, 'trong', 2.6, 3.4, .5, 9, r=.9), cv(2, 'mep', 2.6, 3.4, .26, 5), cv(3, 'mep', 2.4, 3, .16, 8), cv(4, 'mep', 1.3, 1.8, .26, 4), cv(5, 'co', 1.1, 1.6, .03, 6), cv(0, 'xa', 9, 13, .6, 12)])
map_('de_vo', 'Mưa xám trút, lũ nâu ngập, trời mất màu', 'twilight', (.05, .52), ('#8c8478', '#7c7466', '#746c60', '#646456', None),
     '#6c767c', ['#5c666c', '#a0aaae'], [14, 44], ('#b8c4cc', '#4c443c', 1.75, '#c8d0d4', 1.2, '#d0e0e8', 1.2),
     kieuNuoc=0, nuoc=['#5c4630', '#94785a', '#dcd4c4'], suong=['#a8b4b8', 0.3, '#4c443c', 0.4], hat='#c8d4d8', den=20,
     thoiTiet={'loai': 'mua', 'mau': ['#c8d4dc', '#ffffff'], 'so': 420}, boCuc={'kieu': 'dai_lo', 'guong': 1, 'phong': .9, 'duong': 4.6, 'uon': 1.2, 'songRong': 11}, diaHinh={'go': 0, 'goDau': 0},
     canh=[cv(0, 'nuoc', 4.5, 7, .08, 14), cv(1, 'nuoc', 5, 6.5, .1, 15), cv(1, 'bo', 5, 6.5, .06, 18), cv(2, 'mep', 2.4, 3.2, .26, 5), cv(2, 'nuoc', 3, 4, .12, 7), cv(3, 'nuoc', 2.4, 3.4, .08, 9), cv(4, 'mep', 1.3, 1.9, .3, 3.6), cv(5, 'nuoc', 2, 2.8, .07, 9), cv(0, 'xa', 6, 9, .5, 10)])
map_('dam_da_trach', 'Đầm ma sương xanh vàng, lau đen, ma trơi', 'dark_fantasy', (.15, .5), ('#7c8440', '#687430', '#5c6438', '#505c28', '#a0b030'),
     '#5c6c24', ['#485818', '#a8b850'], [10, 34], ('#c8d86c', '#2c3410', 1.6, '#e0e878', 1.3, '#e8ff70', 1.5),
     kieuNuoc=1, nuoc=['#28340c', '#6c7c24', '#e0f070'], suong=['#b8cc58', 0.42, '#38440c', 0.5], hat='#e8ff50', den=26,
     thoiTiet={'loai': 'dom_dom', 'mau': ['#f0ff60', '#90ff70'], 'so': 90}, boCuc={'kieu': 'dao', 'phong': 1, 'duong': 2.3, 'uon': 6}, diaHinh={'go': 0, 'goDau': 0},
     canh=[cv(0, 'nuoc', 6, 9, .16, 9), cv(0, 'bo', 6, 9, .24, 9), cv(1, 'mep', 2.2, 3.2, .7, 2), cv(1, 'nuoc', 2.4, 3.6, .3, 2.6), cv(2, 'bo', 3, 4.4, .2, 7), cv(3, 'mep', 1.8, 2.8, .1, 7), cv(4, 'nuoc', 1.8, 3, .3, 3.6), cv(5, 'mep', 1.6, 2.4, .08, 8), cv(0, 'xa', 8, 11, .8, 8)])
map_('cho_dem_pho_hien', 'Đêm hội phố cảng, rừng đèn lồng đỏ vàng', 'dark_fantasy', (.1, .5), ('#806058', '#6c5050', '#6c4c4c', '#443848', None),
     '#101638', ['#0c1230', '#3c3870'], [22, 62], ('#7c84d0', '#40182c', 1.35, '#ffb870', 1.7, '#ffb45c', 1.8),
     kieuNuoc=1, nuoc=['#0c1440', '#34489c', '#ffc070'], suong=['#4c3c80', 0.06, '#10143c', 0.4], hat='#ffb040', den=7.5,
     thoiTiet={'loai': 'den_troi', 'mau': ['#ff9a30', '#ffd060'], 'so': 40}, boCuc={'kieu': 'luoi', 'guong': 1, 'phong': 1, 'duong': 4.4, 'uon': 0, 'vuong': 1}, diaHinh={'go': 0, 'goDau': 0},
     them={'light': {'color': '#ff9040', 'power': 24, 'hero': 9, 'pool': '#b8481c'}},
     canh=[cv(1, 'bo', 6, 8, .6, 6.5, sang=1.5), cv(0, 'bo', 6, 8, .4, 7, sang=1.9), cv(0, 'nuoc', 5, 7, .1, 9, sang=1.9), cv(2, 'mep', 2.8, 3.6, .2, 6, sang=1.6), cv(3, 'mep', 2.4, 3, .12, 8, sang=1.9), cv(4, 'trong', 1.6, 2, .4, 11, r=.9, sang=1.5), cv(5, 'mep', .9, 1.3, .3, 3.4, sang=2), cv(1, 'xa', 8, 11, .9, 8, sang=1.4)])
map_('luc_dau_giang', 'Quân doanh rực cờ đỏ, bình minh vàng son', 'bright', (.12, .54), ('#9c8474', '#8c7460', '#8c6c58', '#8c7c50', None),
     '#ffc45c', ['#e89c4c', '#ffecb0'], [28, 78], ('#ffd8b0', '#7c4c34', 1.5, '#ffc88c', 2.2, '#ffe0a0', 1.4),
     nuoc=['#a03828', '#f0944c', '#fff0c0'], suong=['#ffd0a0', 0.12, '#7c4030', 0.35], tia='#ffc888', hat='#ffd070', den=15,
     boCuc={'kieu': 'vanh', 'phong': 1.15, 'duong': 4.2, 'uon': 0, 'giua': 1.2}, diaHinh={'go': .12, 'goDau': 0}, moc='trong',
     canh=[cv(0, 'mep', 4.4, 6, .24, 5), cv(0, 'bo', 6, 8, .2, 7), cv(1, 'bo', 6, 8, .1, 16), cv(2, 'bo', 4, 5.4, .4, 6), cv(3, 'trong', 2.2, 2.8, .25, 18, r=1), cv(4, 'mep', 1.5, 2, .4, 2.8), cv(5, 'mep', 1.6, 2, .08, 9), cv(0, 'nuoc', 5, 7, .05, 12), cv(2, 'xa', 5, 7, .8, 7)])
map_('cua_bien_ngu_tinh', 'Cửa biển quái ngư, xương cá trắng, biển rêu bão', 'twilight', (.08, .42), ('#6c7c74', '#5c6c64', '#464e4c', '#3c4844', None),
     '#7c9484', ['#5c7468', '#b8ccbc'], [20, 58], ('#b8d0c0', '#2c3834', 1.6, '#d8e4c8', 1.7, '#d8f0dc', 1.3),
     nuoc=['#1c3c34', '#4c7c68', '#f4fff4'], suong=['#b8ccbc', 0.16, '#1c342c', 0.5], hat='#e8fff0', den=18,
     thoiTiet={'loai': 'bot_song', 'mau': ['#ffffff', '#d0e8dc'], 'so': 160}, boCuc={'kieu': 'hem', 'guong': 1, 'phong': .92, 'duong': 3.2, 'uon': 3}, diaHinh={'go': .3, 'goDau': 0, 'song': [.4, 14, 80]},
     canh=[cv(0, 'nuoc', 8, 12, .16, 12), cv(1, 'nuoc', 6, 10, .26, 7), cv(2, 'nuoc', 6, 9, .1, 13), cv(2, 'mep', 4, 5.4, .04, 18), cv(3, 'trong', 2.8, 3.6, .25, 20, r=1.4), cv(4, 'nuoc', 2.2, 3.4, .3, 4.4), cv(5, 'co', 1.4, 2, .03, 7), cv(1, 'xa', 9, 13, .7, 9)])
# ============ HỒI 3 ============
map_('rung_duoc_cua_song', 'Rừng đước rễ nơm, trưa oi ô-liu, bùn nâu', 'bright', (.18, .56), ('#b09874', '#9c8c60', '#84704c', '#7c8444', None),
     '#c4dc94', ['#98b464', '#ecf4bc'], [18, 52], ('#e0e4a0', '#4c4420', 1.8, '#fff0a0', 2.1, '#e8f090', 1.0),
     nuoc=['#4c6830', '#a0b464', '#f8ffd8'], kieuNuoc=1, suong=['#d0d490', 0.2, '#38380c', 0.35], tia='#f0f0a0', hat='#e8f080', den=26,
     thoiTiet={'loai': 'la', 'mau': ['#b8b840', '#d8c860'], 'so': 40}, boCuc={'phong': .82, 'duong': 2.7, 'uon': 6.5}, diaHinh={'go': .12, 'goDau': 0},
     canh=[cv(0, 'nuoc', 6, 9, .5, 5.4), cv(1, 'nuoc', 5, 8, .4, 5.4), cv(0, 'bo', 6, 9, .5, 6), cv(1, 'bo', 5, 7, .4, 6), cv(2, 'bo', 3.6, 5, .3, 5), cv(3, 'nuoc', 5, 6, .05, 22), cv(4, 'mep', 1.2, 1.8, .4, 2.8), cv(4, 'nuoc', 1.2, 2, .2, 4), cv(5, 'mep', 1.4, 2, .1, 7), cv(1, 'xa', 8, 11, .9, 6)])
map_('nui_da_voi_ha_long', 'Vịnh ngọc lam chói nắng, đảo đá trắng', 'bright', (.08, .68), ('#fff0d0', '#f0e4c4', '#e8e8e4', '#d8e4d0', None),
     '#7cdcf0', ['#8ce4f4', '#f4ffff'], [38, 105], ('#f0ffff', '#6cb8b0', 1.5, '#fffae8', 1.8, '#c0ffff', 1.0),
     nuoc=['#0c9cb4', '#54e8dc', '#ffffff'], suong=['#ffffff', 0.05, '#2c9ca8', 0.25], tia='#ffffff', hat='#ffffff', den=40,
     boCuc={'kieu': 'dao', 'guong': 1, 'phong': 1.05, 'duong': 2.3, 'uon': 1}, diaHinh={'go': .15, 'goDau': 0},
     canh=[cv(0, 'nuoc', 11, 17, .12, 15), cv(1, 'nuoc', 8, 12, .08, 18), cv(2, 'nuoc', 8, 12, .1, 13), cv(3, 'nuoc', 4, 5.4, .05, 20), cv(4, 'mep', 1.8, 2.8, .18, 6), cv(4, 'nuoc', 2.4, 3.6, .1, 8), cv(5, 'co', 1.2, 1.8, .04, 6), cv(0, 'xa', 15, 22, .7, 14)])
map_('nghia_dia_thuyen_co', 'Nghĩa địa thuyền chìm trong sương trắng đục', 'twilight', (.04, .5), ('#8c98a0', '#7c8890', '#6c7880', '#5c6870', None),
     '#a4b4bc', ['#94a4ac', '#d0dce0'], [9, 30], ('#c8d8e0', '#4c5860', 1.8, '#dce8f0', 1.1, '#a0fff0', 1.4),
     kieuNuoc=1, nuoc=['#54646c', '#90a4ac', '#e8f4f8'], suong=['#dce8ec', 0.5, '#6c7c84', 0.6], hat='#8cfff0', den=17,
     thoiTiet={'loai': 'suong', 'mau': ['#e4f0f4', '#b8c8d0'], 'so': 40}, boCuc={'kieu': 'ran', 'guong': 1, 'phong': .85, 'duong': 2.7, 'uon': 6}, diaHinh={'go': .15, 'goDau': 0},
     them={'light': {'color': '#a8e0e0', 'heroColor': '#c8f4f0', 'pool': '#1c5c58'}},
     canh=[cv(0, 'nuoc', 9, 14, .12, 15), cv(1, 'nuoc', 9, 13, .16, 11), cv(2, 'nuoc', 7, 10, .1, 15), cv(2, 'bo', 7, 9, .1, 16), cv(3, 'trong', 3, 3.8, .25, 20, r=1), cv(4, 'nuoc', 3.6, 5.4, .14, 9), cv(4, 'mep', 2.8, 3.6, .06, 14), cv(5, 'mep', 1.5, 2.1, .14, 6), cv(1, 'xa', 10, 14, .7, 11)])
map_('rung_san_ho', 'Rạn san hô rực rỡ, nước lam sáng, bọt khí', 'bright', (.1, .56), ('#ffc4ac', '#f8a8a8', '#d880a0', '#e87c94', None),
     '#24a4d8', ['#1c90c8', '#7ce0f8'], [18, 56], ('#d8f4ff', '#d87c94', 1.6, '#fff0ec', 1.7, '#ff9cc0', 1.6),
     nuoc=['#0c70b0', '#34c4ec', '#e0ffff'], suong=['#7ce4ff', 0.16, '#0c5c94', 0.4], tia='#d0ffff', hat='#ffffff', den=20,
     thoiTiet={'loai': 'bong_bong', 'mau': ['#e0ffff', '#a0f0ff'], 'so': 130}, boCuc={'guong': 1, 'phong': 1.22, 'duong': 4.6, 'uon': 3.5}, diaHinh={'go': .45, 'goDau': 0, 'song': [.5, 20, 50]},
     canh=[cv(0, 'bo', 4.5, 7, .5, 5), cv(0, 'nuoc', 5, 8, .1, 8), cv(1, 'bo', 3.6, 6, .5, 5), cv(2, 'mep', 2.2, 3.4, .24, 4.5), cv(2, 'nuoc', 3, 5, .12, 6), cv(3, 'trong', 1.8, 2.8, .5, 10, r=1.1), cv(3, 'mep', 1.6, 2.6, .16, 6), cv(4, 'mep', 1.6, 2.6, .4, 3.4), cv(5, 'co', 1.1, 1.8, .06, 4), cv(0, 'xa', 7, 11, .9, 6)])
map_('dao_hai_dang', 'Đảo bazan đen dưới trời sao, lửa xanh lạnh', 'dark_fantasy', (.05, .42), ('#4c545c', '#404850', '#383e48', '#2c323c', None),
     '#060c24', ['#060c22', '#1c3c68'], [24, 68], ('#6c84a8', '#141c28', 1.4, '#c0d8f0', 1.5, '#50d8ff', 2.2),
     nuoc=['#04102c', '#143c74', '#a8f0ff'], suong=['#2c5c90', 0.06, '#040c20', 0.5], hat='#e8f8ff', den=14,
     thoiTiet={'loai': 'sao', 'mau': ['#ffffff', '#80e0ff'], 'so': 120}, boCuc={'kieu': 'dai_lo', 'phong': .88, 'duong': 2.9, 'uon': 2.5}, diaHinh={'go': .5, 'goDau': 0},
     them={'light': {'color': '#3cc8ff', 'heroColor': '#c0e8ff', 'pool': '#0c5ca0'}},
     canh=[cv(0, 'nuoc', 6, 11, .24, 8), cv(0, 'bo', 5, 9, .4, 6), cv(1, 'nuoc', 7, 10, .06, 24, sang=1.6), cv(2, 'mep', 2.6, 3.2, .1, 9, sang=1.8), cv(3, 'mep', 1.8, 2.8, .3, 4.4), cv(4, 'co', 1.6, 2.4, .04, 7, sang=1.6), cv(5, 'nuoc', 2, 3.2, .24, 5), cv(0, 'xa', 9, 14, .7, 9)])
map_('dao_hoa_da', 'Đảo hóa đá, cả thế giới một màu tro ngà', 'bright', (.0, .64), ('#c8c0b0', '#b8b0a0', '#b0a898', '#a8a090', None),
     '#c4bcac', ['#aca494', '#e4dccc'], [22, 60], ('#e4dccc', '#7c7466', 1.85, '#f4e8d0', 1.7, '#fff4dc', 0.8),
     kieuNuoc=3, nuoc=['#7c786c', '#b4ac9c', '#f4ecdc'], suong=['#dcd4c4', 0.24, '#6c665c', 0.4], hat='#fff4e0', den=26,
     thoiTiet={'loai': 'tro', 'mau': ['#f0e8d8', '#a8a090'], 'so': 130}, boCuc={'kieu': 'ran', 'phong': 1, 'duong': 3.2, 'uon': 3}, diaHinh={'go': .7, 'goDau': 0},
     canh=[cv(0, 'bo', 6, 9, .5, 7), cv(1, 'trong', 3, 3.8, .25, 20, r=.9), cv(1, 'bo', 4.4, 6, .08, 16), cv(2, 'nuoc', 5, 7, .1, 13), cv(2, 'bo', 5, 7, .08, 16), cv(3, 'bo', 3.8, 5, .2, 9), cv(4, 'mep', 1.3, 1.9, .2, 5), cv(5, 'co', 1.1, 1.6, .07, 4), cv(0, 'xa', 8, 12, .8, 8)])
map_('vuon_rong_sau', 'Rừng tảo bẹ cao vút, ngọc lục sẫm, giếng nắng', 'twilight', (.15, .5), ('#4c8c74', '#3c7c60', '#34685c', '#2c6450', None),
     '#0c5c48', ['#0a4c3c', '#3cac80'], [14, 44], ('#7ce8b0', '#0c3024', 1.6, '#e0ffb0', 1.9, '#b0ffc0', 1.5),
     nuoc=['#063c30', '#1c8c68', '#c0ffd8'], suong=['#50c898', 0.2, '#042c20', 0.45], tia='#c8ffb8', hat='#ffe890', den=24,
     thoiTiet={'loai': 'bong_bong', 'mau': ['#c0ffd8', '#ffe890'], 'so': 60}, boCuc={'phong': 1.05, 'duong': 3.8, 'uon': 6}, diaHinh={'go': .5, 'goDau': 0, 'song': [.6, 28, 10]},
     canh=[cv(0, 'bo', 8, 13, .8, 3.6, lac=1), cv(1, 'bo', 8, 12, .5, 4.6, lac=1, sang=1.2), cv(0, 'nuoc', 8, 13, .4, 4.6, lac=1), cv(0, 'trong', 6, 8, .6, 9, r=.4, lac=1), cv(2, 'mep', 1.8, 2.8, .3, 4, lac=1), cv(3, 'bo', 5, 7, .08, 16), cv(4, 'mep', 1.2, 1.8, .6, 2.2, lac=1), cv(4, 'co', 1, 1.5, .07, 3, lac=1), cv(5, 'mep', 1.6, 2.2, .06, 11), cv(0, 'xa', 11, 16, .9, 5, lac=1)])
map_('nui_lua_ngam', 'Đá đen nứt, sông dung nham đỏ chói', 'dark_fantasy', (0, .4), ('#54565c', '#484a50', '#3c3c42', '#2c2c32', None),
     '#380c08', ['#2c0806', '#8c2c10'], [16, 48], ('#8c8c98', '#28201e', 1.35, '#ffe4d4', 1.4, '#ff7a20', 2.2),
     kieuNuoc=4, nuoc=['#c02c04', '#ff7c10', '#fff080'], suong=['#3c1c14', 0.08, '#501004', 0.5], hat='#ffa030', den=18,
     thoiTiet={'loai': 'than', 'mau': ['#ff6a10', '#ffd040'], 'so': 170, 'phu': {'loai': 'tro', 'mau': ['#5c4c4c', '#2c2020'], 'so': 60}}, boCuc={'kieu': 'hem', 'phong': 1, 'duong': 3.2, 'uon': 2, 'songRong': 8}, diaHinh={'go': .5, 'goDau': 0},
     them={'light': {'color': '#ff6a20', 'pool': '#c03408'}},
     canh=[cv(0, 'bo', 6, 10, .3, 8, sang=1.5), cv(0, 'nuoc', 6, 9, .08, 12, sang=1.5), cv(1, 'bo', 4, 7, .5, 5, sang=1.3), cv(2, 'bo', 4, 6, .24, 8, sang=1.5), cv(3, 'trong', 2.2, 3, .3, 16, r=1.1, sang=1.7), cv(4, 'co', 1.8, 2.8, .05, 6, sang=1.7), cv(5, 'mep', 1.2, 2, .3, 3.6), cv(1, 'xa', 8, 12, .8, 8, sang=1.2)])
map_('mat_bao_bien_dong', 'Mắt bão: khoảng lặng sáng bạc, sóng dựng quanh', 'bright', (.05, .56), ('#90a8bc', '#7c94ac', '#7088a0', '#5c7490', None),
     '#dce8f0', ['#6c84a0', '#f0f8ff'], [24, 56], ('#e0f0ff', '#3c5470', 1.8, '#ffffff', 2.4, '#ffe8a0', 1.5),
     nuoc=['#1c4068', '#4c84b0', '#ffffff'], suong=['#e8f4ff', 0.1, '#1c3854', 0.5], hat='#ffe080', den=17,
     thoiTiet={'loai': 'xoay', 'mau': ['#ffffff', '#b0d0e8'], 'so': 200, 'chop': '#e8f4ff'}, boCuc={'kieu': 'vanh', 'phong': 1.12, 'duong': 3.8, 'uon': 0, 'giua': 1.45}, diaHinh={'go': .2, 'goDau': 0},
     canh=[cv(1, 'nuoc', 7, 12, .3, 7), cv(0, 'mep', 5, 7, .07, 13), cv(0, 'nuoc', 7, 10, .06, 16), cv(2, 'nuoc', 6, 9, .08, 16), cv(3, 'trong', 2.2, 2.8, .25, 20, r=1), cv(4, 'co', 1.8, 2.6, .03, 8), cv(5, 'mep', 1.4, 2.2, .2, 4.4), cv(1, 'xa', 12, 18, .95, 8)])
map_('vuc_ha_long', 'Long cung đáy vực, xanh thẳm dát vàng', 'twilight', (.1, .54), ('#98a4dc', '#7080cc', '#344c94', '#d0a040', None),
     '#081458', ['#081250', '#2c54c0'], [22, 62], ('#6c98ff', '#1c1c60', 1.5, '#fff0d0', 1.8, '#ffd060', 2.2),
     nuoc=['#040c48', '#1c4cc0', '#ffe8a0'], suong=['#3c6ce0', 0.1, '#040a38', 0.5], hat='#ffe080', den=12,
     thoiTiet={'loai': 'dom_dom', 'mau': ['#ffe080', '#70f0ff'], 'so': 130}, boCuc={'kieu': 'dai_lo', 'phong': 1.12, 'duong': 5, 'uon': 0}, diaHinh={'go': .1, 'goDau': 0},
     them={'light': {'color': '#ffd890', 'heroColor': '#ffe8b8', 'pool': '#6c5cc0'}},
     canh=[cv(0, 'mep', 6, 7.5, .2, 8, sang=1.3), cv(0, 'nuoc', 8, 11, .08, 13, sang=1.2), cv(1, 'nuoc', 5, 9, .24, 7, sang=1.8), cv(1, 'mep', 2.6, 3.8, .1, 8, sang=1.8), cv(2, 'mep', 2.8, 4, .16, 7, sang=1.8), cv(3, 'trong', 2.4, 3, .25, 18, r=1.1, sang=1.7), cv(4, 'mep', 2, 2.8, .08, 11, sang=1.3), cv(5, 'co', 1, 1.5, .07, 4, sang=2), cv(1, 'xa', 8, 13, .8, 9, sang=1.6)])

# ============ HỒI 4, 5 (map 31–50, HUY duyệt 2026-12-25: Bắc vào Nam, có Hoàng Sa, Trường Sa) ============
def map45(biome, ten, tang, dat, troi, suongMu, fog, sang, rieng, nen=(1, .55), them=None, **k):
    """rieng: phần dựng riêng, đọc trong src/map/BiomeDecorHoi45.js, MazeGen.js, TerrainHeight.js, VanDatRieng.js"""
    t = {'bricks': {'bankProfile': 'estuary', 'bump': 0, 'edge': 42, 'patch': .4}, 'drums': {'disabled': True}}
    for a, b in (them or {}).items():
        t[a] = {**t.get(a, {}), **b} if isinstance(b, dict) else b
    map_(biome, ten, tang, nen, dat, troi, suongMu, fog, sang, them=t, **k)
    M[biome]['rieng'] = rieng


map45('dong_van', 'Cao nguyên đá tai mèo, tam giác mạch hồng tím', 'bright', ('#7c7c8a', '#6a6a7a', '#54545f', '#6c6c78', '#e08cc0'),
      '#cdbfe0', ['#a99ccc', '#f4e6f6'], [22, 64], ('#efe4ff', '#54485c', 1.6, '#fff0e0', 1.9, '#ffb0e0', 1.3),
      dict(van='da_manh', vuc=['xa', 5], leo=1.9, kyQuan=['lm_m31_lung_cu', 11, 11, 2.6], den='cairn_torch',
           danh=['#50505c', '#ffa0d8', 'Trụ đá Đồng Văn: đá tai mèo dựng lên đâm quanh', 1.6], hoi=['toc', 'Gió cao nguyên lộng quanh Lũng Cú: đi nhanh hơn']),
      nuoc=['#0a7c74', '#30c0a4', '#d8fff0'], kieuNuoc=1, suong=['#d8c8ec', .1, '#2c9484', .3], tia='#fff0f8', hat='#ffd0ee', den=28,
      thoiTiet={'loai': 'canh_hoa', 'mau': ['#ffa8d8', '#e88cc8'], 'so': 60}, boCuc={'kieu': 'hem', 'guong': 1, 'phong': .95, 'duong': 3.2, 'uon': 4}, diaHinh={'go': .55, 'goDau': .3},
      canh=[cv(0, 'bo', 5, 9, .5, 5), cv(1, 'bo', 7, 11, .22, 9), cv(2, 'bo', 6, 7, .05, 26), cv(3, 'mep', 1.6, 2.4, .5, 2.6), cv(3, 'co', 1.1, 1.8, .12, 2.6), cv(4, 'mep', 1.5, 2.1, .14, 5), cv(5, 'co', 1, 1.4, .012, 12), cv(0, 'trong', 2.4, 3.4, .5, 9, r=1), cv(1, 'xa', 10, 15, .8, 8)])
map45('mu_cang_chai', 'Mùa nước đổ: ruộng bậc thang soi mây hồng lam', 'bright', ('#a47a54', '#93b85c', '#7c5a3c', '#8ccc58', '#a8dc60'),
      '#f2c4d6', ['#e4b0cc', '#fff0f0'], [26, 72], ('#ffe0ee', '#7c6c54', 1.6, '#ffe4c4', 1.9, '#a8d4ff', 1.2),
      dict(van='luong', vuc=['bac', 11], leo=1.3, kyQuan=['lm_m32_mam_xoi', 13, 13, 3.4], chim=.55, den='village_lantern',
           danh=['#8c6440', '#a8e8ff', 'Cối nước quay: nước ruộng tràn xuống cuốn yêu binh', 1.2], hoi=['hoi', 'Nước đầu nguồn mát lành: hồi máu dần']),
      nuoc=['#6ca4e4', '#ffbcd4', '#ffffff'], kieuNuoc=1, suong=['#ffd8e8', .12, '#c8b0e0', .15], tia='#fff0e0', hat='#ffffff', den=26,
      boCuc={'kieu': 'vanh', 'phong': 1.02, 'duong': 3.4, 'uon': 4}, diaHinh={'go': .5, 'goDau': 0},
      canh=[cv(0, 'xa', 12, 17, .8, 10), cv(0, 'bo', 7, 9, .1, 15), cv(1, 'bo', 7, 10, .1, 12), cv(2, 'bo', 5.5, 7, .05, 24), cv(3, 'nuoc', 2.6, 3.4, .03, 16), cv(4, 'mep', 1.8, 2.6, .5, 3), cv(5, 'mep', .9, 1.4, .7, 1.7), cv(5, 'nuoc', 1, 1.6, .5, 2.4), cv(5, 'co', .8, 1.2, .05, 4)])
map45('son_doong', 'Khu rừng trong lòng hang, cột nắng khổng lồ', 'dark_fantasy', ('#46565c', '#4c7c3c', '#28343c', '#3c6430', '#60c038'),
      '#07121a', ['#0a1c24', '#24444c'], [16, 50], ('#7cb4b0', '#101c1c', 1.25, '#ffeeb0', 2.0, '#b8f060', 1.7),
      dict(van='reu', vuc=['dam', .37], leo=1.1, kyQuan=['lm_m33_nhu_rung', 13, 13, 3], den='cave_brazier', tiaLon=1,
           danh=['#38484c', '#c8ff70', 'Nhũ đá Sơn Đoòng ngân vang: măng đá rung chuyển', 1.8], hoi=['hoi', 'Giếng trời Sơn Đoòng: nắng ấm hồi máu']),
      nuoc=['#04161c', '#0c4c54', '#b8f0d0'], kieuNuoc=1, suong=['#3c747c', .16, '#041014', .5], tia='#ffeeaa', hat='#f8ffb0', den=18,
      thoiTiet={'loai': 'bui', 'mau': ['#ffeeb0', '#c8f090'], 'so': 90}, boCuc={'guong': 1, 'phong': 1.16, 'duong': 4.2, 'uon': 4.5}, diaHinh={'go': .7, 'goDau': 0},
      canh=[cv(0, 'bo', 7, 11, .16, 11), cv(0, 'nuoc', 6, 9, .07, 14), cv(1, 'bo', 8, 12, .4, 6), cv(2, 'nuoc', 4, 6, .1, 9), cv(2, 'bo', 4, 6, .1, 11), cv(3, 'mep', 1.6, 2.5, .5, 2.8, sang=1.2), cv(3, 'co', 1, 1.6, .05, 4), cv(4, 'trong', 1.8, 2.6, .35, 12, r=1), cv(5, 'mep', 1.6, 2.2, .12, 7, sang=1.3), cv(0, 'xa', 12, 16, .7, 10)])
map45('hoang_thanh_hue', 'Hoàng thành mưa bụi: ngói vàng, cột son, sân gạch ướt', 'twilight', ('#a99a94', '#9c8c88', '#d09a34', '#e8b43c', None),
      '#8a80aa', ['#6c6490', '#c0b4d4'], [22, 62], ('#cabfe8', '#4c3c50', 1.6, '#ffe0b8', 1.6, '#ffc850', 1.6),
      dict(van='gach_san', vuc=['ho', 0], leo=.8, kyQuan=['lm_m34_ngo_mon', 15, 15, 4.4], den='temple_censer', kin=1,
           danh=['#5c4c3c', '#ffc850', 'Đỉnh đồng triều Nguyễn ngân rền: chấn động cả sân chầu', 1.8], hoi=['cong', 'Trước điện rồng: khí thế dâng cao, tăng công']),
      nuoc=['#34405c', '#6c7c9c', '#e8e0ff'], kieuNuoc=1, suong=['#b0a4d0', .1, '#4c4870', .3], hat='#ffe8b0', den=13,
      thoiTiet={'loai': 'mua', 'mau': ['#d8d0f0', '#b8b0dc'], 'so': 110}, boCuc={'kieu': 'cung', 'phong': 1.04, 'duong': 4, 'uon': 0, 'vuong': 1}, diaHinh={'go': 0, 'goDau': 0},
      canh=[cv(0, 'mep', 6, 6.6, .34, 5), cv(1, 'mep', 6, 7, .06, 16), cv(2, 'bo', 6, 8, .22, 9), cv(3, 'trong', 2.2, 2.6, .5, 9, r=1.2), cv(4, 'mep', 1.9, 2.3, .4, 3.4), cv(5, 'trong', 1.4, 1.8, .4, 8, r=.7), cv(2, 'xa', 8, 11, .7, 9), cv(1, 'xa', 9, 12, .3, 14)])
map45('cau_vang', 'Dải cầu vàng trên biển mây, bàn tay đá thần núi', 'bright', ('#f2c044', '#e4ac34', '#d09c30', '#f4cc5c', None),
      '#8cc4f4', ['#b8dcf8', '#ffffff'], [30, 84], ('#f0f8ff', '#a88c54', 1.7, '#fff4d0', 2.1, '#ffe070', 1.4),
      dict(van='van_go', vuc='het', leo=2.2, mucNuoc=-1.1, kyQuan=['lm_m35_cau_vang', 15, 15, 3.6], chim=.3, den='temple_censer', lanCan=1,
           phu=[['lm_ban_tay', 13, 13, -14, 9], ['lm_ban_tay', 15, 15, 16, 12]],
           danh=['#8c8474', '#ffe070', 'Bàn tay đá thần núi khép lại: đánh bật yêu binh', 2], hoi=['toc', 'Đi giữa mây trời: bước chân nhẹ bẫng']),
      nuoc=['#a4ccf0', '#e8f4ff', '#ffffff'], kieuNuoc=3, suong=['#ffffff', .1, '#e4f0fc', .8], tia='#fff8dc', hat='#ffffff', den=16,
      thoiTiet={'loai': 'suong', 'mau': ['#ffffff', '#e8f4ff'], 'so': 16}, boCuc={'kieu': 'ran', 'phong': .84, 'duong': 2.5, 'uon': 6}, diaHinh={'go': .3, 'goDau': 0},
      canh=[cv(0, 'nuoc', 9, 13, .035, 17), cv(1, 'nuoc', 4.6, 5.4, .1, 9, d=[1, 1]), cv(2, 'nuoc', 6, 9, .07, 12, d=[4, 9]), cv(3, 'trong', 1.7, 2.3, .8, 6, r=.8), cv(5, 'nuoc', 3.4, 6, .3, 5), cv(5, 'xa', 7, 12, .8, 8), cv(3, 'co', .9, 1.2, .012, 8)])
map45('hoang_sa', 'HOÀNG SA: bình minh đỏ vàng trên cát san hô trắng', 'twilight', ('#fffaf0', '#fff4e6', '#f4dcc8', '#fff0dc', None),
      '#e2472c', ['#c0341f', '#ffb450'], [26, 74], ('#ffe0d8', '#74587c', 1.6, '#ffdca4', 2.2, '#ff9464', 1.3),
      dict(van='cat', vuc='het', leo=.5, kyQuan=['lm_m36_bia_hoang_sa', 7.6, 7.6, 1.9], chu=dict(rong=2.08, lech=4.6, ngang=-.17, xien=-.05), den='bach_dang_lantern', bia=1,
           phu=[['lm_thuyen_hoang_sa', 12, 12, -15, 8], ['lm_thuyen_hoang_sa', 10, 10, 15, 13]],
           danh=['#6c3c2c', '#ffc850', 'Trống lệnh Hải đội Hoàng Sa: sóng dậy đánh dạt yêu binh', 1.6], hoi=['cong', 'Đứng bên bia chủ quyền Hoàng Sa: hào khí ngút trời, tăng công']),
      nuoc=['#1058a0', '#3c94c4', '#ffd48c'], suong=['#ff9c5c', .1, '#3c2050', .3], tia='#ffd070', hat='#ffd880', den=22,
      nen=(1, 0.56),
      thoiTiet={'loai': 'bot_song', 'mau': ['#ffe0a0', '#ffffff'], 'so': 70}, boCuc={'kieu': 'dao', 'phong': 1.02, 'duong': 3.4, 'uon': 2.5}, diaHinh={'go': .2, 'goDau': 0, 'song': [.3, 16, 40]},
      canh=[cv(0, 'nuoc', 7, 10, .035, 17, d=[3, 9]), cv(1, 'trong', 5, 6.5, .5, 8, r=.6), cv(2, 'nuoc', 5.5, 7, .04, 18, d=[1, 2]), cv(3, 'nuoc', 1.8, 2.8, .2, 5, d=[1, 3]), cv(4, 'co', 1.4, 2.2, .05, 5), cv(5, 'co', 1.4, 1.9, .012, 12), cv(0, 'xa', 9, 12, .22, 14)])
map45('my_son', 'Tháp gạch Chăm chạng vạng, gạch ấm lên như than', 'twilight', ('#c48c84', '#a47c78', '#b06c5c', '#548454', '#6ca058'),
      '#583060', ['#4c2850', '#c06c60'], [20, 58], ('#b8a4f0', '#543c5c', 2.0, '#ffb488', 1.9, '#ff7034', 2.2),
      dict(van='gach_nho', vuc='khong', leo=1.2, kyQuan=['lm_m37_thap_cham', 14, 14, 3.2], den='temple_censer',
           danh=['#a04c30', '#ff9c4c', 'Phù điêu Apsara bừng sáng: vũ điệu lửa thiêng', 1.6], hoi=['chi', 'Trong lòng tháp Chăm: tâm sáng, dễ chí mạng']),
      suong=['#a070b0', .12, '#2c1840', .5], hat='#ffb070', den=15,
      nen=(1, 0.56),
      thoiTiet={'loai': 'dom_dom', 'mau': ['#ffb050', '#ff8040'], 'so': 80}, boCuc={'kieu': 'luoi', 'guong': 1, 'phong': .96, 'duong': 3, 'uon': 2}, diaHinh={'go': .5, 'goDau': 0},
      canh=[cv(0, 'bo', 8, 11, .2, 10, sang=1.25), cv(1, 'bo', 4.5, 6.5, .3, 6, sang=1.2), cv(2, 'mep', 3.4, 4.2, .07, 12, sang=1.1), cv(3, 'trong', 2, 2.5, .4, 10, r=.9), cv(4, 'mep', 1.5, 2.2, .4, 3.4, sang=1.15), cv(5, 'trong', 1.5, 1.9, .3, 11, r=1), cv(0, 'xa', 9, 13, .7, 9, sang=1.2)])
map45('bau_trang', 'Đồi cát trắng lóa, bóng xanh lam, hồ sen giữa sa mạc', 'bright', ('#fff6e4', '#fff0d8', '#f4e4c8', '#fffaf0', None),
      '#3f93e6', ['#8cc4f4', '#fff4dc'], [34, 92], ('#cfe6ff', '#3c64c0', 1.2, '#fff4d8', 2.6, '#ffffff', .6),
      dict(van='cat', vuc=['ho', 1], leo=1.6, kyQuan=['lm_m38_song_cat', 13, 13, 3], chim=.35, den='cairn_torch', diu=1,
           danh=['#d8c8a8', '#7cc8ff', 'Cột đá gió: bão cát trắng nổi lên cuốn yêu binh', 1.4], hoi=['hoi', 'Bóng mát hồ sen Bàu Trắng: hồi máu dần']),
      nuoc=['#1254a8', '#3ca4e4', '#e0f8ff'], kieuNuoc=1, suong=['#ffffff', .04, '#6cb0e8', .2], hat='#ffffff', den=34,
      nen=(1, 0.68),
      thoiTiet={'loai': 'cat', 'mau': ['#ffffff', '#fff0d0'], 'so': 45}, boCuc={'kieu': 'dong', 'guong': 1, 'phong': 1.28, 'duong': 6, 'uon': 4}, diaHinh={'go': .9, 'goDau': 0, 'song': [1.7, 30, 25]},
      canh=[cv(0, 'bo', 6, 9, .14, 11, sang=.8), cv(1, 'bo', 6, 9, .09, 13), cv(2, 'bo', 4, 7, .1, 13), cv(3, 'nuoc', 2.4, 3.4, .5, 3.2), cv(4, 'mep', 1.8, 2.8, .16, 6, sang=.8), cv(5, 'co', 1, 1.6, .035, 6), cv(0, 'xa', 9, 14, .7, 11, sang=.8)])
map45('tay_nguyen', 'Đất đỏ bazan, dã quỳ vàng rực, nhà rông, cồng chiêng', 'bright', ('#b85434', '#c4602c', '#94402a', '#b8882c', '#f0b81c'),
      '#8ed2f0', ['#e8b87c', '#fff0c4'], [28, 78], ('#e4f4ff', '#8c4028', 1.5, '#ffe8a4', 2.1, '#ffd838', 1.3),
      dict(van='dat_hoa', vuc='khong', leo=1.5, kyQuan=['lm_m39_nha_rong', 15, 15, 3.8], den='village_lantern',
           danh=['#8c5c2c', '#ffd040', 'Tiếng cồng chiêng Tây Nguyên: mặt đất rung lên', 2.2], hoi=['cong', 'Lửa hội trước nhà rông: máu nóng dâng lên, tăng công']),
      suong=['#ffd898', .08, '#8c4828', .3], tia='#fff0b0', hat='#ffe060', den=26,
      thoiTiet={'loai': 'canh_hoa', 'mau': ['#ffd020', '#ffb000'], 'so': 80}, boCuc={'kieu': 'dai_lo', 'guong': 1, 'phong': 1.14, 'duong': 4.6, 'uon': 3}, diaHinh={'go': 1, 'goDau': 0, 'song': [.6, 38, 60]},
      canh=[cv(3, 'mep', 1.8, 2.8, .8, 2, sang=1.45), cv(3, 'bo', 2, 3, .85, 2.2, sang=1.45), cv(3, 'co', 1, 1.6, .09, 3, sang=1.45), cv(2, 'bo', 9, 13, .14, 13), cv(0, 'bo', 7, 9, .06, 17), cv(1, 'mep', 2.6, 3.4, .07, 9), cv(4, 'trong', 2.4, 2.9, .3, 14, r=1.3), cv(5, 'trong', 1.4, 1.8, .4, 9, r=.8), cv(3, 'xa', 3.4, 5, .9, 3.6, sang=1.45), cv(2, 'xa', 11, 15, .3, 13)])
map45('chu_dang_ya', 'Miệng núi lửa thức giấc: đá đỏ son, lửa vàng trắng', 'bright', ('#c8482c', '#b43c24', '#982c1c', '#d8582c', None),
      '#ffa63c', ['#f07c20', '#ffe08c'], [20, 60], ('#ffd49c', '#a82c10', 1.6, '#fff0b0', 2.3, '#fff080', 2.2),
      dict(van='nut', vanMau='#ffd860', vuc=['dam', .5], leo=-1, doc='chao', kyQuan=['lm_m40_to_chu_tuoc', 14, 14, 3], den='dragon_brazier', phun=['hoa', '#fff0a0', 'Lửa Chu Tước phun lên từ lòng chảo: Lướt qua vòng cảnh báo!'],
           danh=['#982c1c', '#ffe070', 'Lông Chu Tước bùng cháy: lửa vàng quét quanh', 1.2], hoi=['cong', 'Hơi nóng tổ Chu Tước: binh khí đỏ rực, tăng công']),
      nuoc=['#b03014', '#ffb428', '#fffce0'], kieuNuoc=8, suong=['#ffc060', .1, '#ff8020', .4], hat='#fff4a0', den=18,
      thoiTiet={'loai': 'than', 'mau': ['#fff0a0', '#ffb830'], 'so': 130}, boCuc={'kieu': 'xoan', 'phong': .9, 'duong': 3.4, 'uon': 1.5}, diaHinh={'go': 0, 'goDau': 0},
      them={'light': {'color': '#ffc850', 'pool': '#ff9020'}},
      canh=[cv(0, 'bo', 6, 10, .3, 7, sang=1.4), cv(1, 'nuoc', 5, 8, .1, 9, sang=1.8), cv(2, 'bo', 6, 8, .1, 14, sang=1.2), cv(3, 'mep', 1.8, 3, .3, 4.4, sang=1.3), cv(4, 'co', 1.4, 2, .03, 8, sang=1.7), cv(5, 'mep', 1.5, 2.2, .12, 7, sang=1.6), cv(0, 'xa', 9, 14, .8, 8, sang=1.3)])
map45('truong_sa', 'TRƯỜNG SA: vòng san hô giữa trưa, kem, ngọc, lam, chàm', 'bright', ('#fff6dc', '#fff0cc', '#f0e0b8', '#8cc860', '#a8d078'),
      '#3fa8f0', ['#5cc4f4', '#e8fcff'], [34, 96], ('#e8fbff', '#5ca8b0', 1.6, '#fffce8', 2.4, '#a8ffff', 1.0),
      dict(van='cat', vuc='het', leo=.4, kyQuan=['lm_m41_bia_truong_sa', 7.6, 7.6, 1.9], chu=dict(rong=1.68, lech=4.04, ngang=.26), den='shipwreck_lantern', bia=1, diu=1,
           phu=[['lm_hai_dang_truong_sa', 14, 14, 13, 11]],
           danh=['#d8c8a0', '#5cf0f0', 'Mỏ neo Trường Sa: sóng xanh dựng lên quét sạch yêu binh', 1.6], hoi=['cong', 'Đứng bên bia chủ quyền Trường Sa: hào khí ngút trời, tăng công']),
      nuoc=['#0a2c84', '#28d4d0', '#fff8dc'], kieuNuoc=6, suong=['#ffffff', .03, '#1c8cd0', .1], hat='#ffffff', den=34,
      nen=(1, 0.64),
      thoiTiet={'loai': 'gio', 'mau': ['#ffffff', '#c8f8ff'], 'so': 40}, boCuc={'kieu': 'vong', 'guong': 1, 'phong': .98, 'duong': 3, 'uon': 2}, diaHinh={'go': .15, 'goDau': 0},
      canh=[cv(0, 'trong', 5, 6.5, 1.1, 6, r=.7), cv(1, 'trong', 4.6, 6, .8, 6.5, r=.7), cv(2, 'nuoc', 7, 8, .008, 40, d=[1, 3]), cv(3, 'nuoc', 1.8, 3, .3, 4.4, d=[1, 4]), cv(4, 'co', 1.6, 2.3, .03, 8, sang=.68), cv(5, 'nuoc', 2.6, 4, .1, 9, d=[3, 9])])
map45('tra_su', 'Rừng tràm: thảm bèo xanh nõn, thân trắng, nước đỏ như trà', 'bright', ('#98b048', '#a8c84c', '#6c7430', '#b8e04c', '#ccf468'),
      '#5c8440', ['#3c6430', '#b8dc78'], [14, 42], ('#e0f8b8', '#4c5420', 1.6, '#fbffc8', 2.1, '#d8ff70', 1.2),
      dict(van='reu', vuc='het', leo=.35, mucNuoc=-.24, kyQuan=['lm_m42_vua_tram', 14, 14, 3.4], den='lotus_pedestal',
           danh=['#5c4830', '#c0ff50', 'Gốc tràm cổ thụ rung mình: rễ trồi lên trói chân yêu binh', 2.4], hoi=['hoi', 'Hương tràm U Minh dịu mát: hồi máu dần']),
      nuoc=['#8c2c10', '#94d42c', '#d0f45c'], kieuNuoc=7, suong=['#b8e080', .12, '#5c8c2c', .15], tia='#f0ffa8', hat='#f0ffb0', den=24,
      thoiTiet={'loai': 'la', 'mau': ['#c8e060', '#e8e890'], 'so': 40}, boCuc={'kieu': 'ran', 'guong': 1, 'phong': .9, 'duong': 2.6, 'uon': 6.5}, diaHinh={'go': .12, 'goDau': 0},
      canh=[cv(0, 'nuoc', 9, 12, .62, 4.6), cv(1, 'nuoc', 9, 13, .2, 8), cv(2, 'nuoc', 7, 9, .05, 17), cv(3, 'nuoc', 1.8, 2.8, .2, 5, d=[1, 3]), cv(4, 'nuoc', 2, 3, .1, 7), cv(5, 'nuoc', 2.2, 2.8, .03, 18, d=[1, 3]), cv(0, 'xa', 11, 14, .95, 5)])
map45('than_u_minh', 'Tro trắng phủ than hồng, đất thở ra lửa', 'twilight', ('#f4f0ec', '#e4dcd6', '#a89c98', '#f4f0ec', None),
      '#746c6c', ['#5c5456', '#c8bcb8'], [18, 52], ('#eceef4', '#5c4c4c', 1.5, '#fffaf4', 1.7, '#ff4c18', 1.5),
      dict(van='nut', vanMau='#ff5418', vuc=['dam', .47], leo=.6, kyQuan=['lm_m43_cay_than', 13, 13, 2.8], den='dragon_brazier', tho=1,
           moodB={'background': '#7c5c54', 'sky': '#f4e6e0', 'earth': '#a85838', 'ambient': 1.5, 'sun': 1.6, 'rimColor': '#ff7830', 'rim': 2.6}, phun=['hoa', '#ff6a28', 'Lửa ngầm bốc lên dưới chân: Lướt qua vòng cảnh báo!'],
           danh=['#3c3432', '#ff6c28', 'Gốc than hồng vỡ tung: lửa ngầm trào ra', 1.2], hoi=['toc', 'Vết kiếm của Khải trên thân cây: lối này đất lành']),
      nuoc=['#cfc4be', '#ff4a10', '#ffd880'], kieuNuoc=8, suong=['#b8b0b0', .14, '#c03c10', .3], hat='#ff9c60', den=22,
      nen=(1, 0.6),
      thoiTiet={'loai': 'tro', 'mau': ['#ffffff', '#c8bcb8'], 'so': 120, 'phu': {'loai': 'than', 'mau': ['#ff5a18', '#ffb040'], 'so': 60}}, boCuc={'kieu': 'dong', 'phong': 1.12, 'duong': 3.6, 'uon': 5}, diaHinh={'go': .4, 'goDau': 0},
      canh=[cv(0, 'bo', 7, 10, .3, 6.5, sang=1.5), cv(0, 'trong', 5, 6.5, .4, 11, r=.7, sang=1.5), cv(1, 'bo', 3.4, 5, .24, 6, sang=1.5), cv(2, 'mep', 2.6, 3.6, .14, 7, sang=1.4), cv(3, 'mep', 1.6, 2.4, .3, 4, sang=1.3), cv(4, 'co', 1.3, 1.9, .035, 6, sang=1.6), cv(5, 'co', 1, 1.5, .02, 8), cv(0, 'xa', 9, 13, .8, 7, sang=1.3)])
map45('cho_noi', 'Đêm chợ nổi: ghe trái cây, điên điển vàng, đom đóm', 'dark_fantasy', ('#a4744a', '#8c6440', '#5c4028', '#7c5a38', None),
      '#101a4c', ['#0c1440', '#30509c'], [22, 64], ('#6c84d0', '#241c34', 1.35, '#ffd08c', 1.5, '#ffb84c', 2.0),
      dict(van='van_go', vuc='het', leo=.25, mucNuoc=-.34, chim=.75, kyQuan=['lm_m44_ghe_lon', 14, 14, 3.6], den='village_lantern', cocBe=1,
           danh=['#6c4828', '#ffd860', 'Cây bẹo đổ xuống: trái cây lăn, yêu binh trượt ngã', 2], hoi=['hoi', 'Bà con chợ nổi mời trái cây: hồi máu dần']),
      nuoc=['#0a1448', '#2440a0', '#ffd070'], suong=['#4c6cc0', .08, '#0c1444', .4], hat='#fff080', den=10,
      thoiTiet={'loai': 'dom_dom', 'mau': ['#fff070', '#c8ff60'], 'so': 150}, boCuc={'kieu': 'luoi', 'phong': .9, 'duong': 2.4, 'uon': 0, 'vuong': 1}, diaHinh={'go': 0, 'goDau': 0},
      them={'light': {'color': '#ffb860', 'pool': '#a86420'}},
      canh=[cv(0, 'nuoc', 6, 8, .1, 10, d=[2, 6], sang=1.4), cv(1, 'nuoc', 6.5, 8, .05, 15, d=[2, 9], sang=1.6), cv(2, 'nuoc', 3, 4.4, .4, 4.4, d=[2, 9], sang=1.7), cv(3, 'nuoc', 2.4, 3, .16, 7, d=[1, 4], sang=1.6), cv(4, 'nuoc', 1.6, 2.6, .3, 4, sang=1.3), cv(5, 'nuoc', 2, 2.6, .05, 9, d=[1, 1], sang=1.6), cv(1, 'xa', 7, 9, .3, 13, sang=1.6), cv(2, 'xa', 4, 6, .8, 5, sang=1.6)])
map45('oc_eo', 'Thành cổ chìm trong bùn đen, vàng ròng lấp lánh', 'dark_fantasy', ('#4c423a', '#3c342e', '#8c5c34', '#2c2620', None),
      '#1c130a', ['#1a120a', '#5c4420'], [18, 54], ('#e8cc94', '#4c3414', 2.1, '#ffe09c', 2.7, '#ffc428', 2.8),
      dict(van='bun_vang', vuc='khong', leo=-.6, nghieng=1.6, kyQuan=['lm_m45_den_vang', 14, 14, 3.4], den='fortress_brazier', kin=1,
           danh=['#8c6038', '#ffcc30', 'Tượng thần Óc Eo thức giấc: hào quang vàng chấn động', 2], hoi=['chi', 'Vàng ròng Phù Nam soi sáng: dễ chí mạng']),
      suong=['#7c6030', .1, '#140c04', .5], hat='#ffdc60', den=13,
      nen=(1, 0.6),
      thoiTiet={'loai': 'bui', 'mau': ['#ffd850', '#ffb020'], 'so': 80}, boCuc={'kieu': 'dai_lo', 'phong': .98, 'duong': 3.4, 'uon': 0, 'vuong': 1}, diaHinh={'go': 0, 'goDau': 0},
      them={'light': {'color': '#ffc850', 'pool': '#a87018'}},
      canh=[cv(0, 'mep', 4.6, 6, .12, 9, sang=1.35), cv(1, 'mep', 4, 5, .06, 15, sang=1.2), cv(2, 'bo', 4, 5.4, .4, 5, sang=1.15), cv(3, 'trong', 1.5, 2.1, .6, 8, r=.8, sang=1.5), cv(3, 'mep', 1.3, 1.9, .16, 6, sang=1.5), cv(4, 'mep', 1.6, 2.2, .3, 4.4), cv(5, 'co', 1, 1.5, .02, 9, sang=1.3), cv(0, 'xa', 7, 10, .6, 9, sang=1.3)])
map45('that_son', 'Bảy núi trong ráng đồng, đường đi là lưng trăn đá', 'twilight', ('#c49a50', '#8c7440', '#6c5030', '#a88c44', '#b89c3c'),
      '#8a5c38', ['#6c442c', '#e4b070'], [20, 60], ('#e8c08c', '#3c2818', 1.4, '#ffc878', 2.0, '#ffe08c', 1.4),
      dict(van='vay', vuc=['dam', .3], leo=1.7, chim=.35, kyQuan=['lm_m46_nui_tran', 15, 15, 4], den='cairn_torch',
           danh=['#6c5030', '#ffd860', 'Vảy trăn đá dựng lên: lưng trăn uốn mình hất yêu binh', 2.2], hoi=['toc', 'Lưng trăn trườn dưới chân: thân pháp nhanh như gió']),
      nuoc=['#2c3420', '#6c7c40', '#e8e0a0'], kieuNuoc=1, suong=['#d8a468', .12, '#4c3820', .3], hat='#ffe0a0', den=20,
      thoiTiet={'loai': 'la', 'mau': ['#d8a840', '#a87830'], 'so': 40}, boCuc={'kieu': 'ran', 'phong': 1.02, 'duong': 5, 'uon': 7}, diaHinh={'go': 1.1, 'goDau': 0},
      canh=[cv(0, 'bo', 9, 13, .3, 8), cv(0, 'nuoc', 9, 12, .1, 11), cv(1, 'bo', 5, 8, .2, 9), cv(2, 'bo', 6, 9, .16, 11), cv(3, 'mep', 1.6, 2.4, .3, 4.4), cv(4, 'trong', 1.5, 2, .4, 9, r=.8), cv(5, 'mep', 1.1, 1.7, .4, 3), cv(5, 'co', .9, 1.3, .03, 6), cv(2, 'xa', 10, 15, .6, 11), cv(0, 'xa', 11, 15, .5, 9)])
map45('vuon_ngai', 'Giấc mơ Tết: mai vàng, đào hồng, nắng ấm; dưới lớp mộng là vườn độc', 'bright', ('#f8dcc0', '#fcd8c8', '#ecc8a0', '#b8d878', '#ffd4c0'),
      '#ffe4cc', ['#ffd0c0', '#fffae8'], [26, 74], ('#fff0e0', '#b8845c', 1.4, '#ffe0a8', 1.8, '#ffd0dc', .8),
      dict(van='tham_hoa', vuc='khong', leo=.5, kyQuan=['lm_m47_nha_que', 14, 14, 4], den='village_lantern', doi='an',
           kyQuanB=['lm_m47_hoa_ngai', 14, 14],
           moodB={'background': '#2a1040', 'sky': '#a070d0', 'earth': '#1c2410', 'ambient': 1.2, 'sunColor': '#c890ff', 'sun': 1.3, 'rimColor': '#80ff60', 'rim': 2.0},
           danh=['#c8545c', '#ffd850', 'Tràng pháo Tết nổ giòn: yêu binh choáng váng', 2.2], hoi=['hoi', 'Chén trà của sư phụ còn ấm: hồi máu dần']),
      suong=['#ffe0e0', .06, '#d8a890', .1], tia='#fff4d8', hat='#ffe8a0', den=22,
      nen=(1, 0.57),
      thoiTiet={'loai': 'canh_hoa', 'mau': ['#ffb0cc', '#ffd84c'], 'so': 110}, boCuc={'kieu': 'cung', 'guong': 1, 'phong': 1.08, 'duong': 4, 'uon': 1.5}, diaHinh={'go': .3, 'goDau': 0},
      canh=[cv(0, 'bo', 6, 8, .4, 6), cv(1, 'bo', 6, 8, .4, 6), cv(2, 'mep', 7, 8, .04, 20), cv(3, 'trong', 1.7, 2, .35, 12, r=1), cv(4, 'mep', 1.6, 2.2, .4, 3.6), cv(5, 'trong', 1.4, 1.8, .3, 12, r=.8), cv(0, 'xa', 8, 11, .8, 7), cv(1, 'xa', 8, 11, .7, 8),
            cv(0, 'bo', 6, 9, .5, 5, to='canh_17', an=1, sang=1.3), cv(2, 'bo', 4, 6, .4, 5, to='canh_17', an=1, sang=1.6), cv(3, 'mep', 3, 4.4, .3, 4.4, to='canh_17', an=1, sang=1.8), cv(5, 'mep', 1.6, 2.4, .4, 3.6, to='canh_17', an=1, sang=1.6)])
map45('ba_den', 'Núi thiêng đêm: đá hoa cương đen, nghìn ngọn đèn xoắn lên đỉnh', 'dark_fantasy', ('#50505c', '#44444f', '#30303a', '#3c3c48', None),
      '#0b0f2a', ['#0a0e28', '#28305c'], [26, 78], ('#5c68a0', '#14121c', 1.25, '#ffd090', 1.35, '#ffb43c', 2.3),
      dict(van='da_lon', vuc='het', leo=5.2, doc='nui', mucNuoc=-.9, kyQuan=['lm_m48_ba_den', 15, 15, 3.6], den='temple_censer', denDuong=1,
           danh=['#38383f', '#ffc048', 'Lư đồng tỏa hương: ánh đèn thiêng trấn yêu binh', 2.2], hoi=['hoi', 'Đèn trời núi Bà che chở: hồi máu dần']),
      nuoc=['#10183c', '#1c2858', '#4c5890'], kieuNuoc=3, suong=['#5c5c84', .1, '#0c1030', .6], hat='#ffd880', den=9,
      thoiTiet={'loai': 'den_troi', 'mau': ['#ffc050', '#ffe090'], 'so': 46}, boCuc={'kieu': 'xoan', 'guong': 1, 'phong': .88, 'duong': 3.2, 'uon': 1}, diaHinh={'go': 0, 'goDau': 0},
      them={'light': {'color': '#ffb850', 'pool': '#b87820'}},
      canh=[cv(0, 'nuoc', 4.6, 7, .3, 5.5, d=[1, 4], sang=1.6), cv(1, 'nuoc', 4, 5, .1, 8, d=[1, 2], sang=1.8), cv(2, 'nuoc', 6, 8, .1, 10, d=[2, 6], sang=1.5), cv(3, 'nuoc', 2.4, 3, .08, 11, d=[1, 2], sang=1.6), cv(4, 'nuoc', 1.3, 1.9, .8, 2, d=[1, 1], sang=2), cv(5, 'trong', 1.4, 1.7, .4, 11, r=.7, sang=1.4)])
map45('lo_luyen_hon', 'Lò đồng lạnh lơ lửng trên vực, bùa đỏ, đốm hồn trắng', 'dark_fantasy', ('#547468', '#44645a', '#2c4038', '#34504a', None),
      '#060b0c', ['#060c0c', '#1c3430'], [22, 68], ('#8cb8ac', '#1c2c2c', 1.55, '#e8fff8', 1.8, '#ff3c34', 2.2),
      dict(van='dong_tron', vuc='het', leo=1, mucNuoc=-1.6, kyQuan=['lm_m49_vac_dong', 15, 15, 3.6], den='storm_rod_brazier', cocBe=2, hon=1,
           danh=['#34504a', '#ffffff', 'Hũ đồng vỡ: linh hồn được thả ra, sáng lòa cả lò', 2.4], hoi=['cong', 'Những đốm hồn vừa thoát trao sức mạnh: tăng công']),
      nuoc=['#040809', '#0c1c1c', '#5c1414'], kieuNuoc=3, suong=['#5c8c80', .08, '#1c0808', .6], hat='#ffffff', den=14,
      nen=(1, 0.6),
      thoiTiet={'loai': 'sao', 'mau': ['#ffffff', '#d0fff0'], 'so': 130}, boCuc={'kieu': 'tam', 'phong': 1.04, 'duong': 2.3, 'uon': 0, 'tron': 1}, diaHinh={'go': 0, 'goDau': 0},
      them={'light': {'color': '#e0fff4', 'pool': '#3c7c6c'}},
      canh=[cv(0, 'nuoc', 7, 10, .12, 10, d=[1, 6], sang=1.3), cv(1, 'nuoc', 7, 10, .08, 13, d=[3, 9], sang=1.4), cv(2, 'nuoc', 8, 12, .1, 9, d=[2, 9], sang=1.1), cv(3, 'trong', 1.9, 2.5, .6, 8, r=1, sang=1.6), cv(4, 'co', 1.8, 2.4, .015, 10), cv(5, 'nuoc', 1.8, 2.8, .2, 6, sang=1.5), cv(5, 'co', 1.4, 1.8, .012, 9, sang=1.5)])
map45('huyet_rong', 'Đất nước hình chữ S giữa trời đêm, tan dần thành bình minh', 'dark_fantasy', ('#bcb0d8', '#a4acc8', '#746c94', '#a094c0', '#d8c080'),
      '#141238', ['#100e30', '#3c3878'], [30, 88], ('#8c8cd0', '#2c1c30', 1.35, '#ffe0a0', 1.6, '#ffc83c', 2.4),
      dict(van='manh_vo', vuc='het', leo=1, mucNuoc=-.9, kyQuan=['lm_m50_rong_vang', 16, 16, 2.8], den='dragon_brazier', doi='rang', bia=1, denDuong=.2,
           moodB={'background': '#ffb878', 'sky': '#ffe4d0', 'earth': '#a86c50', 'ambient': 1.6, 'sunColor': '#ffe8a8', 'sun': 2.4, 'rimColor': '#fff0a0', 'rim': 1.5},
           danh=['#5c5474', '#ffd850', 'Trụ long mạch bừng sáng: rồng vàng gầm lên', 2.4], hoi=['cong', 'Rồng Việt kề bên: tăng công']),
      nuoc=['#1c1c54', '#443c8c', '#7c6cc0'], kieuNuoc=3, suong=['#6c64a8', .08, '#141040', .5], hat='#ffe080', den=20,
      nen=(1, 0.62),
      thoiTiet={'loai': 'sao', 'mau': ['#ffe080', '#ffffff'], 'so': 110}, boCuc={'kieu': 'chuS', 'phong': .84, 'duong': 3, 'uon': 1.5}, diaHinh={'go': .3, 'goDau': 0},
      canh=[cv(3, 'trong', 1.9, 2.6, .5, 9, r=.9, sang=1.15), cv(2, 'nuoc', 5, 7, .06, 14, d=[1, 4], sang=1.3), cv(5, 'co', 1.4, 2, .015, 9, sang=1.1), cv(0, 'nuoc', 7, 11, .04, 20, d=[5, 9], sang=1.2), cv(1, 'nuoc', 7, 10, .025, 24, d=[5, 9], sang=1.2),
            cv(0, 'nuoc', 5, 7, .4, 5, d=[1, 3], to='canh_31', vung=[0, .27]), cv(3, 'co', 1.2, 1.7, .09, 3, to='canh_31', vung=[0, .27]), cv(4, 'nuoc', 2, 3, .5, 3.4, d=[1, 2], to='canh_32', vung=[.2, .38]),
            cv(0, 'nuoc', 6, 6.6, .3, 5, d=[1, 1], to='canh_34', vung=[.38, .5]), cv(3, 'co', 1.2, 1.8, .09, 3, to='canh_39', vung=[.5, .68]), cv(0, 'nuoc', 6, 8, .24, 7, d=[1, 4], to='canh_44', vung=[.68, 1], sang=1.4), cv(2, 'nuoc', 3, 4, .5, 4, d=[1, 3], to='canh_44', vung=[.68, 1], sang=1.4)])

SO = 'cuc_phuong suoi_da_bac bach_dang hang_con_moong trang_an deo_hai_van mai_chau dia_dao_cu_chi chan_nui_tan_vien dinh_tan_vien bach_hac bai_boi_chon_lang bai_dau_to_trang thanh_co_loa gom_bat_trang de_vo dam_da_trach cho_dem_pho_hien luc_dau_giang cua_bien_ngu_tinh rung_duoc_cua_song nui_da_voi_ha_long nghia_dia_thuyen_co rung_san_ho dao_hai_dang dao_hoa_da vuon_rong_sau nui_lua_ngam mat_bao_bien_dong vuc_ha_long dong_van mu_cang_chai son_doong hoang_thanh_hue cau_vang hoang_sa my_son bau_trang tay_nguyen chu_dang_ya truong_sa tra_su than_u_minh cho_noi oc_eo that_son vuon_ngai ba_den lo_luyen_hon huyet_rong'.split()
assert set(SO) == set(M), set(SO) ^ set(M)
for i, b in enumerate(SO):
    M[b]['to'] = f'canh_{i + 1:02d}'
out = {'_note': 'KHÔNG KHÍ RIÊNG TỪNG MAP, sinh từ tools/khong_khi.py (sửa ở đó rồi chạy lại). Khóa là biome. HUY 2026-12-25: vibe của một map không được lặp lại, nhìn toàn cảnh. Xem bản cũ: thêm ?canh_cu=1.'}
out.update({b: M[b] for b in SO})
s = json.dumps(out, ensure_ascii=False, indent=1)
open('src/data/khong_khi.json', 'w', encoding='utf8', newline='\n').write(s + '\n')
print(len(M), 'map', len(s) // 1024, 'KB')
