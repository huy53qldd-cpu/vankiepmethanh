# Cắt các tờ hình Gemini (nền hồng #FF00FF) trong nguon-hinh/ thành hình game trong hinh-moi/, rồi ghi hinh-moi.js.
# Chạy: python lac-hong-mini/cong-cu/cat_hinh.py          (chỉ cắt tờ mới hoặc tờ vừa đổi)
#       python lac-hong-mini/cong-cu/cat_hinh.py 6_canh   (ép cắt lại một tờ)
#       python lac-hong-mini/cong-cu/cat_hinh.py het      (cắt lại tất cả)
import json,os,sys
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=os.path.join(G,'nguon-hinh');R=os.path.join(G,'hinh-moi');os.makedirs(R,exist_ok=True)
def tach(f,nen_xanh=False):
    """Bỏ nền hồng theo ĐỘ HỒNG = min(đỏ,xanh dương)-lục. Hình Mực và Vàng (đen, trắng, ngà, vàng, đồng, chu sa, ngọc) không có màu nào hồng,
    nên độ hồng ở mỗi điểm chính là phần nền lẫn vào: khói mực, tóc trắng, quầng sáng đều ra đúng độ trong."""
    im=Image.open(os.path.join(N,f)).convert('RGB');im=np.array(im.resize((1920,round(1920*im.height/im.width)),Image.LANCZOS) if im.width>1920 else im).astype(np.float32)
    b=np.median(np.concatenate([im[:6].reshape(-1,3),im[-6:].reshape(-1,3)]),0);do=(lambda c:c[...,1]-np.maximum(c[...,0],c[...,2])) if nen_xanh else (lambda c:np.minimum(c[...,0],c[...,2])-c[...,1]);hong=do(im);nen=float(do(b))*.93
    a=1-np.clip((hong-9)/(nen-9),0,1)
    # chỗ hồng kín bên trong, không thông ra nền (nếu có màu tím thật) thì giữ nguyên
    lb,n=nd.label(hong>9,np.ones((3,3)));that=np.zeros(n+1,bool);that[np.unique(lb[a<.12])]=True;that[0]=False;a=np.where(that[lb],a,1)
    A=np.maximum(a,.06)[...,None];c=np.clip((im-b*(1-A))/A,0,255)
    du=np.maximum(0,do(c))
    if nen_xanh:c[...,1]-=du   # hình Nhập Ma vẽ trên nền xanh lá, vì trên người có màu tím
    else:c[...,0]-=du;c[...,2]-=du
    if nen_xanh:a[a<.07]=0;H,W=a.shape;z=np.zeros_like(a,bool);z[int(H*.76):,int(W*.86):]=((a>.2)&(a<.85)&(c.min(2)>150))[int(H*.76):,int(W*.86):];loi=nd.binary_opening(z,iterations=5);a=np.where(nd.binary_dilation(nd.binary_propagation(loi,mask=z),iterations=3)&(a<.88),0,a) if loi.any() else a;return np.dstack([c,a*255]).astype(np.uint8)
    lu=c[...,1]-c[...,:3:2].max(2);c[...,1]-=np.where(a<.97,np.clip(lu,0,22),0)   # khử quá tay thì viền trắng ngả lục nhẹ, kéo về trung tính
    c[...,0]-=np.where((a<.97)&(c.min(2)>95),np.clip(c[...,0]-np.maximum(c[...,1],c[...,2]),0,34),0)   # viền trắng còn ửng hồng
    # dấu sao trắng mờ của Gemini: mảng đặc, trong đều, ở góc phải dưới
    H,W=a.shape;z=np.zeros_like(a,bool);y0,x0=int(H*.76),int(W*.86);z[y0:,x0:]=((a>.2)&(a<.8)&(c.min(2)>170))[y0:,x0:];loi=nd.binary_opening(z,iterations=5)
    if loi.any():a[nd.binary_dilation(nd.binary_propagation(loi,mask=z),iterations=2)&(a<.85)]=0
    # chỗ rất trong (quầng sáng, mép khói) màu bị nhiễu: mượn dần màu của điểm đặc gần nhất
    i,j=nd.distance_transform_edt(a<.93,return_distances=False,return_indices=True);k=np.clip((.9-a)/.45,0,1)[...,None];c=c*(1-k)+c[i,j]*k
    a[a<.07]=0;return np.dstack([c,a*255]).astype(np.uint8)
LE=9
def quang(im):
    """Quầng ngà rất nhẹ nướng sẵn quanh nhân vật mực đen, để nền tối hay hiệu ứng dày vẫn thấy người."""
    t=np.pad(np.array(im),((LE,LE),(LE,LE),(0,0))).astype(np.float32);a=t[...,3:]/255
    g=np.array(Image.fromarray(t[...,3].astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3.2)),np.float32)[...,None]/255*.5
    ra=a+g*(1-a);c=(t[...,:3]*a+np.array([255,243,214])*g*(1-a))/np.maximum(ra,1e-3);return Image.fromarray(np.dstack([c,ra*255]).astype(np.uint8))
def o_luoi(t,cot,hang,vt=False):
    """Gom từng mảng nối liền vào ô chứa tâm của nó, nên vũ khí thò sang ô bên không bị cắt."""
    a=t[...,3]>90;H,W=a.shape
    for noi in(4,2,0):   # hai dáng đứng sát nhau (mũi kiếm chạm tóc) thì nối hẹp lại
        lb,n=nd.label(nd.binary_dilation(a,iterations=noi) if noi else a)
        if all(s[1].stop-s[1].start<W/cot*1.75 for s in nd.find_objects(lb)):break
    ra=[[] for _ in range(cot*hang)]
    kt=np.bincount(lb[a],minlength=n+1)[1:];tam=nd.center_of_mass(a,lb,range(1,n+1));vung=nd.find_objects(lb)
    for i in range(n):
        if kt[i]<150:continue
        if (t[vung[i]][lb[vung[i]]==i+1][:,3]>200).sum()<60:continue  # vệt mờ, không phải hình
        y,x=tam[i];ra[min(hang-1,int(y/H*hang))*cot+min(cot-1,int(x/W*cot))].append(i+1)
    out=[]
    for q in ra:
        m=np.isin(lb,q)&(t[...,3]>8) if q else np.zeros_like(a)
        if not m.any():out.append(None);continue
        ys,xs=np.where(m);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);c=t.copy();c[~m]=0;c=Image.fromarray(c[b[1]:b[3],b[0]:b[2]])
        if vt:k=len(out);out.append((c,b[0]-(k%cot+.5)*W/cot,b[1]-(k//cot)*H/hang,m[b[1]:b[3],b[0]:b[2]]))   # kèm chỗ đứng trong ô: x tính từ giữa ô, y từ mép trên ô
        else:out.append(c)
    return out
HM=dict(tep=[],hero={},quai={},nen={},do={})
F=os.path.join(G,'hinh-moi.js');dau={}
if 'het' not in sys.argv and os.path.exists(F):
    s=open(F,encoding='utf8').read();HM=json.loads(s.split('const HM=')[1].split(';\n')[0]);dau=json.loads(s.split('/*dau ')[1].split('*/')[0]) if '/*dau ' in s else {}
def luu(im,ten,cao,q=86):
    s=cao/im.height
    if s<1:im=im.resize((max(1,round(im.width*s)),cao),Image.LANCZOS)
    im.save(os.path.join(R,ten+'.webp'),quality=q,method=4);k='hinh-moi/'+ten;HM['tep']+=[k] if k not in HM['tep'] else [];return k
def ky(f):st=os.stat(os.path.join(N,f));return [st.st_size,int(st.st_mtime)]
co=lambda f:os.path.exists(os.path.join(N,f)) and (dau.get(f)!=ky(f) or f[:-4] in sys.argv)
def ghi(f=None):
    """Ghi sau mỗi tờ, lỡ dừng giữa chừng vẫn không phải cắt lại từ đầu."""
    if f:dau[f]=ky(f);print('đã cắt',f,flush=True)
    open(F,'w',encoding='utf8',newline='\n').write('// Tạo bởi cong-cu/cat_hinh.py, đừng sửa tay. Trống thì game dùng hình cũ.\nconst HM='+json.dumps(HM,ensure_ascii=False)+';\n/*dau '+json.dumps(dau)+'*/\n')
bao=[]
# --- nhân vật: 8 dáng, neo ở giữa hai bàn chân ---
for c,f in(('ps','1_phap_su.png'),('ds','2_dau_si.png'),('xt','3_xa_tien.png')):
    if not co(f):continue
    L=o_luoi(tach(f),4,2);assert all(L),f+': thiếu dáng';s=260/L[0].height;W=2048;x=y=hh=0;tam=[];to=Image.new('RGBA',(W,2048))
    for im in L:
        im=quang(im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS))
        if x+im.width>W:x=0;y+=hh+4;hh=0
        A=np.array(im)[...,3]>150;ch=np.where(A[int(im.height*.88):].any(0))[0]
        to.paste(im,(x,y));tam.append([x,y,im.width,im.height,float((ch.min()+ch.max())/2),im.height-LE]);x+=im.width+4;hh=max(hh,im.height)
    to=to.crop((0,0,max(t[0]+t[2] for t in tam),y+hh));k=luu(to,'nv_'+c,to.height,88);HM['hero'].setdefault(c,{}).update(tep=k,cao=260,dang=tam);bao.append(f'{c} {to.size}');ghi(f)
# --- dáng chạy 8 khung (12_chay), dáng Nhập Ma (12_ma, nền xanh lá), dáng Tiên Hóa lướt (12_tien) ---
def xep(L,cao_hinh,ten,cot,q=86,vien=True):
    """Xếp các khung vào lưới ô bằng nhau, giữ đúng chỗ đứng trong ô nên không giật. Trả về số đo cho game."""
    s=cao_hinh/L[0][0].height;K=[]
    dat=max(y+im.height for im,x,y,_ in L)
    for im,x,y,_ in L:
        im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS);im=quang(im) if vien else im;le=LE if vien else 0
        K.append((im,x*s-le,(y-dat)*s-le))
    x0=min(k[1] for k in K);y0=min(k[2] for k in K);W=int(np.ceil(max(k[1]+k[0].width for k in K)-x0))+2;H=int(np.ceil(max(k[2]+k[0].height for k in K)-y0))+2
    to=Image.new('RGBA',(W*cot,H*-(-len(K)//cot)))
    for i,(im,x,y) in enumerate(K):to.paste(im,(i%cot*W+round(x-x0),i//cot*H+round(y-y0)))
    return dict(tep=luu(to,ten,to.height,q),n=len(K),c=cot,w=W,h=H,x=round(-x0,1),y=round(-y0,1),cao=cao_hinh)
for c in('ps','ds','xt'):
    for kieu in('chay','ma','tien'):
        f=f'12_{kieu}_{c}.png'
        if not co(f):continue
        L=o_luoi(tach(f,kieu=='ma'),4,2,True);assert all(L),f+': thiếu khung'
        # chỉnh ngang theo tâm đầu và thân trên (nửa trên của hình, chỗ đậm), khử phần Gemini đặt lệch trong ô
        T=[];
        for im,x,y,_ in L:
            A=np.array(im);h=len(A);v=(A[:int(h*.5),:,3]>200)&(A[:int(h*.5),:,:3].max(2)<70);T.append(x+np.where(v)[1].mean())
        L=[(im,x-t+np.mean(T)-np.mean(T),y,m) for (im,x,y,m),t in zip(L,T)]
        HM['hero'].setdefault(c,{})[kieu]=xep(L,250,f'nv_{c}_{kieu}',4,86);bao.append(f'{c} {kieu} lệch ô {np.round(np.array(T)-np.mean(T)).astype(int).tolist()}');ghi(f)
# --- quái: tờ a năm con đánh gần, tờ b năm con đánh xa, tờ c hai con vẽ lại (thay hai con cùng tên) ---
DI=dict(m1_manh_ho='lach',m4_thach_giap='lach',m5_ngac_ngu='lach',m7_bu_nhin='nhay',m10_thien_loi_si='nhay',m1_ma_cay='nhay',m4_doi_huyet='bay',m5_ma_troi='truot',m7_co_trung_su='bay',m10_van_loi_dieu='bay');Q=list(DI);C=['m1_manh_ho','m4_doi_huyet']
thay=os.path.exists(os.path.join(N,'4c_ho_doi.png'))
for f,ds in(('4a_quai_can.png',Q[:5]),('4b_quai_xa.png',Q[5:]),('4c_ho_doi.png',C)):
    if not co(f):continue
    for k,im in zip(ds,o_luoi(tach(f),len(ds),1)):
        if thay and k in C and f[1]!='c':continue
        assert im,k;HM['quai'][k]=dict(tep=luu(im,k,230),di=DI[k],co=[im.width,im.height])
    ghi(f)
def mon(f,cot,hang,ds):
    if not co(f):return
    for o,im in zip(ds,o_luoi(tach(f),cot,hang)):
        if not o:continue
        assert im,o;ten,cao,dat=o;dat(luu(im,ten,min(380,int(cao*1.9))),cao,im)
    ghi(f)
# Tờ d tới i: năm con mỗi tờ, từ map 2 tới map 20. Con thứ hai của tờ g (lính ốc) lấy bản vẽ lại ở tờ 5b.
MOI={'4d_quai.png':'m2_giap_giai lach m2_tinh_linh_suoi truot m3_son_mieu lach m3_truc_tien_hau truot m6_cuong_phong lach',
'4e_quai.png':'m6_ung_yeu bay m8_ho_phap_da lach m8_linh_the_co_ngu truot m9_yeu_binh lach m9_hac_phap_su nhay',
'4f_quai.png':'m11_thuy_giao truot m11_phu_sa_linh truot m12_sa_giap_giai truot m12_tuong_dat_phu_sa lach m13_thien_tam_yeu lach',
'4g_quai.png':'m13_bach_diep_nu bay - - m14_than_co_xa_thu lach m15_hoa_dao_khoi_loi lach m15_huyet_men_linh truot',
'4h_quai.png':'m16_thiet_nguu_ma lach m16_xoay_lu_quai truot m17_dam_trach_xa truot m17_ho_diep_suong truot m18_am_duong_khach nhay',
'4i_quai.png':'m18_linh_den_keo_quan nhay m19_thuy_quan_ta_hoa lach m19_hoa_tien_xa nhay m20_ngu_tinh_chien_giap lach m20_hai_yeu_cua_song bay',
'5b_trum.png':'dong_nhan lach boss_co_loa_cu_tuong lach boss_ngu_tinh_tran_hai lach m14_co_loa_giap_ve lach'}
for f,s in MOI.items():
    if not co(f):continue
    q=s.split();q=[*zip(q[::2],q[1::2])]
    for (k,di),im in zip(q,o_luoi(tach(f),len(q),1)):
        if k=='-':continue
        assert im,k;HM['quai'][k]=dict(tep=luu(im,k,380 if k[0] in'db' else 230),di=di,co=[im.width,im.height])
    ghi(f)
# Tờ 13: mỗi map một tờ, hai loài, mỗi loài bốn khung đi và một khung đánh
DOI='m1_manh_ho m1_ma_cay m2_giap_giai m2_tinh_linh_suoi m3_son_mieu m3_truc_tien_hau m4_thach_giap m4_doi_huyet m5_ngac_ngu m5_ma_troi m6_cuong_phong m6_ung_yeu m7_bu_nhin m7_co_trung_su m8_ho_phap_da m8_linh_the_co_ngu m9_yeu_binh m9_hac_phap_su m10_thien_loi_si m10_van_loi_dieu'.split()
for m in range(1,11):
    f=f'13_quai_{m}.png'
    if not co(f):continue
    L=o_luoi(tach(f),5,2,True);assert all(L),f+': thiếu khung'
    for i in(0,1):
        k=DOI[(m-1)*2+i];l=L[i*5:i*5+5];tb=np.mean([a[1]+a[0].width/2 for a in l[:4]]);l=[(im,x-tb,y,q) for im,x,y,q in l]
        d=xep(l,210,k+'_d',5,84,False);d['co']=[round(l[0][0].width*210/l[0][0].height),210];HM['quai'].setdefault(k,dict(di='lach'))['dai']=d
    ghi(f)
D=HM['do']
def don(k):return lambda t,c,im:D.__setitem__(k,dict(tep=t,h=c))
def trum(t,c,im):HM['quai']['loi_an']=dict(tep=t,di='lach',co=[im.width,im.height])
mon('5_trum_coc_rong.png',4,1,[('trum_loi_an',225,trum),('coc',205,don('coc')),('rong',150,don('rong')),('su_phu',160,don('su_phu'))])
# Tờ 14: hai trùm, mỗi con bốn khung đi và một khung đánh
if co('14_trum.png'):
    L=o_luoi(tach('14_trum.png'),5,2,True);assert all(L),'14_trum: thiếu khung'
    for i,k in enumerate(['dong_nhan','loi_an']):
        l=L[i*5:i*5+5];tb=np.mean([a[1]+a[0].width/2 for a in l[:4]]);l=[(im,x-tb,y,q) for im,x,y,q in l]
        d=xep(l,300,k+'_d',5,84,False);d['co']=[round(l[0][0].width*300/l[0][0].height),300];HM['quai'].setdefault(k,dict(di='lach'))['dai']=d
    ghi('14_trum.png')
# Bốn tờ cảnh, bốn tờ nền: cột thứ i là map thứ i trong danh sách
TO=[('',[1,4,5,7,10],(230,220,175,215,250),(170,120,120,165,130),(70,64,58,72,70)),('b',[2,3,6,8,9],(205,185,240,215,200),(175,170,150,165,185),(66,70,76,70,80)),
    ('c',[11,12,13,14,15],(215,185,205,215,225),(185,165,145,185,165),(76,72,56,56,74)),('d',[16,17,18,19,20],(200,215,215,240,220),(165,185,190,170,180),(66,72,66,58,64))]
def moc(m):return lambda t,c,im:D.setdefault(str(m),dict(nho=[])).__setitem__('moc',dict(tep=t,h=c))
def nho(m):return lambda t,c,im:D.setdefault(str(m),dict(nho=[]))['nho'].append(dict(tep=t,h=c))
for b,MAP,cM,cC,cN in TO:
    f=f'6{b}_canh.png'
    if co(f):
        for m in MAP:D[str(m)]=dict(nho=[])
    mon(f,5,3,[(f'moc_{m}',cM[i],moc(m)) for i,m in enumerate(MAP)]+[(f'cay_{m}',cC[i],nho(m)) for i,m in enumerate(MAP)]+[(f'co_{m}',cN[i],nho(m)) for i,m in enumerate(MAP)])
# Map 16 tới 20 chưa có tờ 6d thì mượn cảnh cùng nghĩa: mốc, cây, đồ nhỏ của map nào
if not os.path.exists(os.path.join(N,'6d_canh.png')):
    for m,(a,b,c) in {16:(12,12,11),17:(7,3,5),18:(5,14,15),19:(3,11,3),20:(4,3,4)}.items():
        if all(str(k) in D for k in(a,b,c)):D[str(m)]=dict(nho=[D[str(b)]['nho'][0],D[str(c)]['nho'][1]],moc=D[str(a)]['moc'])
def lien(t,ch=.22):
    """Tấm nền lặp được: trộn chồng mép phải vào mép trái, mép dưới vào mép trên, rồi san bớt mảng sáng tối lớn cho khỏi lộ ô lặp."""
    for truc in(1,0):
        t=np.moveaxis(t,truc,0);n=int(len(t)*ch);u=np.linspace(0,1,n)[:,None,None];u=u*u*(3-2*u);r=t[:len(t)-n].copy();r[:n]=t[:n]*u+t[len(t)-n:]*(1-u);t=np.moveaxis(r,0,truc)
    L=t.mean(2);mo=nd.gaussian_filter(L,min(L.shape)*.16,mode='wrap');return np.clip(t-.65*(mo-mo.mean())[...,None],0,255)
for b,MAP,*_ in TO:
    f=f'7{b}_nen.png'
    if not co(f):continue
    im=Image.open(os.path.join(N,f)).convert('RGB');W,H=im.size;le=W//130
    for i,m in enumerate(MAP):
        x,y=i%3*W//3,i//3*H//2;t=lien(np.array(im.crop((x+le,y+le,x+W//3-le,y+H//2-le))).astype(np.float32));h,w=t.shape[:2];k=round(900*h/w)
        # phóng to lặp vòng (đệm mép bằng chính nó) để nét không lệch ở đường ghép, rồi rắc hạt giấy cho đỡ mờ
        d=16;t=np.pad(t,((d,d),(d,d),(0,0)),mode='wrap').astype(np.uint8);t=Image.fromarray(t).resize((900,k),Image.BICUBIC,box=(d,d,d+w,d+h)).filter(ImageFilter.UnsharpMask(1.6,70,0))
        t=np.array(t).astype(np.float32)+nd.gaussian_filter(np.random.default_rng(m).normal(0,1,(k,900)),.7,mode='wrap')[...,None]*7
        Image.fromarray(np.clip(t,0,255).astype(np.uint8)).save(os.path.join(R,f'nen_{m}.webp'),quality=66,method=5);HM['tep']+=[f'hinh-moi/nen_{m}'] if f'hinh-moi/nen_{m}' not in HM['tep'] else [];HM['nen'][str(m)]=dict(tep=f'hinh-moi/nen_{m}',co=600,cao=round(600*k/900))
    ghi(f)
ghi()
print('Đã cắt',len(HM['tep']),'hình;',sum(os.path.getsize(os.path.join(G,k+'.webp')) for k in HM['tep'])//1024,'KB',bao)
