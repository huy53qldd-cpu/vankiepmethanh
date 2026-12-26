# Cắt các tờ hiệu ứng vẽ tay (trắng xám trên nền đen) trong nguon-hinh/, làm sắc nét rồi nhuộm "Mực và Vàng" ra 5 mệnh.
# Chạy: python lac-hong-mini/cong-cu/cat_vfx.py          (chỉ cắt tờ mới hoặc tờ vừa đổi)
#       python lac-hong-mini/cong-cu/cat_vfx.py v3_giao  (ép cắt lại một tờ)
#       python lac-hong-mini/cong-cu/cat_vfx.py het      (cắt lại tất cả)
# Ra: hieu-ung-2/<mã>_<mệnh>.webp và hieu-ung-moi.js. Lưới từng tờ: xem THIET_KE_MUC_VANG.md.
import json,os,sys
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=os.path.join(G,'nguon-hinh');R=os.path.join(G,'hieu-ung-2');F=os.path.join(G,'hieu-ung-moi.js');os.makedirs(R,exist_ok=True)
BAN=9 # đổi số này khi sửa cách cắt, để mọi tờ được cắt lại
# mệnh: mực ở mép, thân, chỗ sáng, lõi
MAU=dict(kim=((26,17,8),(226,146,22),(255,212,84),(255,250,230)),moc=((6,22,15),(22,160,84),(126,238,128),(244,255,238)),thuy=((7,13,32),(24,118,236),(112,212,255),(240,251,255)),hoa=((30,8,7),(232,56,20),(255,158,44),(255,248,222)),tho=((27,16,8),(176,94,38),(240,184,100),(255,247,228)))
# neo: tam = nở quanh tâm; cung = vệt chém quanh người; trai = bắn từ mép trái; mui = đạn bay; day = đứng trên mặt đất; dat = nổ trên mặt đất, neo ở tâm đĩa
# mem: khung có quầng sáng mềm (tính từ 0), giữ quầng làm ánh sáng màu mệnh thay vì viền mực; dia: khung đo tâm và bề rộng đĩa đất
H=lambda r,a=0,b=6:[r*6+i for i in range(a,b)]
TO=dict(
 v1_mau=(6,3,[('kd',H(0),'cung',320,{}),('gt',H(1),'tam',320,dict(roi=1)),('cu',H(2,0,4),'mui',256,dict(lap=1)),('trung',H(2,4,6),'o',256,{})]),
 v2_dau_si=(6,3,[('rx',H(0),'cung',320,{}),('sd3',H(1),'tam',320,dict(lap=1)),('kd3',H(2),'cung',384,{})]),
 v3_giao=(3,4,[('gi',range(6),'trai',480,{}),('gi3',range(6,12),'trai',576,{})]),
 v4_cuom=(3,4,[('cc',range(6),'trai',576,{}),('cc3',range(6,12),'trai',576,{})]),
 v5_xa_tien=(6,3,[('no',H(0,0,3),'mui',224,dict(lap=1)),('pc',H(0,3,6),'mui',224,dict(lap=1)),('pl',H(1),'tam',256,dict(lap=1)),('cu3',H(2),'mui',384,dict(lap=1))]),
 v6_phap_su=(6,3,[('ql',H(0),'tam',256,dict(lap=1)),('nd3',H(1),'tam',384,{}),('no0',H(2),'tam',288,{})]),
 v7_loi_hinh=(6,3,[('set',H(0),'day',320,dict(mem=(1,2))),('hoano',H(1),'tam',320,dict(mem=(2,))),('gt3',H(2),'dat',416,dict(roi=1,dia=2,mem=(0,1)))]),
 v8_chung=(6,3,[('rx3',H(0),'dat',384,dict(dia=0,rong=2,mem=(0,1))),('chet',H(1),'o',224,{}),('len',H(2),'day',320,dict(dia=0,mem=(1,2),nhat=(3,4)))]))

def tong(im):
    """Ba tông xám của tờ (mép, thân, lõi): dò ngay trên hình vì mỗi lần Gemini vẽ một khác."""
    h=np.bincount(im.ravel(),minlength=256).astype(float);h[:36]=0;x=np.arange(256);c=np.array([100.,185.,252.])
    for _ in range(12):
        k=np.abs(x[:,None]-c).argmin(1)
        for i in range(3):
            w=h*(k==i)
            if w.sum()>50:c[i]=(w*x).sum()/w.sum()
    c[0]=min(c[0],135);c[1]=np.clip(c[1],c[0]+40,215);c[2]=max(c[2],c[1]+25);return c
def bang(c,m):
    """Bảng tra: độ xám gốc -> màu và độ đục. Dốc gắt ở ranh giới hai tông nên phóng to vẫn sắc."""
    L=np.arange(256.);muc,than,sang,loi=[np.array(q,float) for q in MAU[m]];b=[c[0]*.5,(c[0]+c[1])/2,(c[1]+c[2])/2]
    buoc=lambda b,w:(lambda u:u*u*(3-2*u))(np.clip((L-b)/w+.5,0,1))[:,None]
    a=buoc(b[0],c[0]*.62);e=than+(sang-than)*np.clip((L-b[1])/max(1,b[2]-b[1])*1.15-.2,0,1)[:,None]
    q=muc+(e-muc)*buoc(b[1],(c[1]-c[0])*.42);q=q+(loi-q)*buoc(b[2],(c[2]-c[1])*.5);return np.hstack([q,a*255]).astype(np.uint8)
def khung(im,lb,ow,cot,hang,o,lat=False,hao=None):
    """Lấy riêng các mảnh thuộc ô (theo tâm từng mảnh, nên nét thò sang ô bên không bị cụt). hao: mặt nạ quầng sáng, trả riêng."""
    H0,W0=im.shape;w,h=W0/cot,H0/hang;cx,cy=(o%cot+.5)*w,(o//cot+.5)*h;v=np.where(ow[lb]==o,im,0).astype(np.uint8);q=None
    if hao is not None:v[hao]=0;ys,xs=slice(int(cy-h/2),int(cy+h/2)),slice(int(cx-w/2),int(cx+w/2));q=np.zeros_like(v);q[ys,xs]=np.where(hao[ys,xs],im[ys,xs],0)
    if lat:v=v[:,::-1];q=None if q is None else q[:,::-1];cx=W0-cx
    return v,cx,cy,w,h,q
def hop(v,ng=60):
    y=np.where((v>ng).any(1))[0];x=np.where((v>ng).any(0))[0];return (x[0],y[0],x[-1]+1,y[-1]+1) if len(x) else None
def loi_trai(v):
    """Lưng trăng khuyết quay trái? Đầu nhọn nằm ở phía có điểm sáng trải cao thấp nhiều hơn."""
    x0,y0,x1,y1=hop(v);q=v[y0:y1,x0:x1]>60;d=max(2,(x1-x0)//6);y=np.abs(np.arange(q.shape[0])-q.shape[0]/2);f=lambda s:(s.sum(1)*y).sum()/max(1,s.sum())
    return f(q[:,:d])<f(q[:,-d:])

dau={};HUM={}
if os.path.exists(F) and 'het' not in sys.argv:
    s=open(F,encoding='utf8').read()
    try:HUM=json.loads(s.split('const HUM=')[1].split(';\n')[0]);dau=json.loads(s.split('/*dau ')[1].split('*/')[0])
    except(IndexError,ValueError):HUM={};dau={}
ra=[]
for t,(cot,hang,mon) in TO.items():
    p=os.path.join(N,t+'.png')
    if not os.path.exists(p):continue
    st=os.stat(p);ky=[st.st_size,int(st.st_mtime),BAN]
    if t not in sys.argv and dau.get(t)==ky and all(k in HUM for k,*_ in mon):continue
    im=Image.open(p).convert('L');bo_o=int(634/756*hang)*cot+int(1224/1344*cot) if im.width<=1344 else -1   # hình cỡ nhỏ: ô có dấu sao Gemini, không dùng
    im=im.resize((1344,756),Image.LANCZOS) if im.width!=1344 else im;im=np.array(im);H0,W0=im.shape
    lb,n=nd.label(im>42);vung=nd.find_objects(lb);tam=nd.center_of_mass(im>42,lb,range(1,n+1)) if n else [];ow=np.full(n+1,-1)
    for i,((ys,xs),(y,x)) in enumerate(zip(vung,tam)):
        cw,ch=xs.stop-xs.start,ys.stop-ys.start;gan=any(abs((xs.start+xs.stop)/2-X)<16 and abs((ys.start+ys.stop)/2-Y)<16 for X,Y in((1224,634),(1288,700)))
        if gan and 32<cw<66 and abs(cw-ch)<9 and np.ptp(np.percentile(im[ys,xs][lb[ys,xs]==i+1],[30,90]))<26:continue  # dấu sao của Gemini (hai chỗ, tùy cỡ tải)
        if (ys.stop-ys.start)*(xs.stop-xs.start)<5:continue
        ow[i+1]=min(hang-1,int(y/H0*hang))*cot+min(cot-1,int(x/W0*cot))
        if xs.stop-xs.start>W0/cot*1.7 or ys.stop-ys.start>H0/hang*1.7:print('  !!',t,'có hình dính liền nhiều ô ở',(xs.start,ys.start,xs.stop,ys.stop))
    c=tong(im);lt,_=nd.label(im<c[0]*.8);den=np.zeros(lt.max()+1,bool);den[np.unique(lt[im<8])]=True;den[0]=False;hao=den[lt]&(im>6);hao2=(im>6)&(im<c[0]*1.35)   # chỗ xám nhạt dần ra nền đen; hao2 cho khung đang tan (nhat): xám tối cũng là ánh sáng tàn, không phải mực
    print(t,'tông',[int(q) for q in c])
    for k,o,neo,O,tt in mon:
        mat=bo_o in o;o=[q for q in o if q!=bo_o];lat=False
        if tt.get('lap') and neo=='tam':o=o[:1]   # vòng xoay: một khung, game tự quay cho đều
        if neo=='cung':lat=bool(loi_trai(khung(im,lb,ow,cot,hang,o[1])[0]))
        K=[khung(im,lb,ow,cot,hang,q,lat,hao if i in tt.get('mem',()) else hao2 if i in tt.get('nhat',()) else None) for i,q in enumerate(o)];B=[hop(q[0]) for q in K];w,h=K[0][3:5]
        if tt.get('lap') and neo=='mui' and len(o)>1 and all(B):   # đạn: khung dài ngắn, lệch nhau quá thì cũng chỉ giữ khung 1, khỏi giật
            d=[b[2]-b[0] for b in B];r=[float((q[0]>60).sum()) for q in K]
            if max(d)/min(d)>1.16 or max(r)/min(r)>1.35:print('  ',k,'khung không đều, chỉ dùng khung 1',d);o,K,B=o[:1],K[:1],B[:1]
        if not all(B):print('  !!',k,'có khung trống',[i for i,q in enumerate(B) if not q])
        to=max(range(len(o)),key=lambda i:(B[i][2]-B[i][0])*(B[i][3]-B[i][1]) if B[i] else 0);x0,y0,x1,y1=B[to]
        s=max(w,h);ti=1.;PW,PH=s,s
        if neo=='trai':PW,PH=w,h;ti=round(h/w,4)
        # tâm cắt của từng khung
        C=[];mui=[]
        for i,(v,cx,cy,*_) in enumerate(K):
            b=B[i]
            if not b:C.append((cx,cy));continue
            mx,my=(b[0]+b[2])/2,(b[1]+b[3])/2;gan=lambda v,q,m:q+np.clip(v-q,-m,m)
            if neo=='tam' and not(tt.get('roi') and i==0):
                if i>=4 and not tt.get('lap'):C.append((cx+lx,cy+ly));continue
                if tt.get('lap'):q=v>60;mx,my=(q.sum(0)*np.arange(q.shape[1])).sum()/q.sum(),(q.sum(1)*np.arange(q.shape[0])).sum()/q.sum()
                X,Y=gan(mx,cx,w*.14),gan(my,cy,h*.14);lx,ly=X-cx,Y-cy;C.append((X,Y))
            elif neo=='mui':
                m=v>60;d=np.arange(v.shape[0]);bx=b[2]-max(3,(b[2]-b[0])//16);mui.append((b[2],float((m[:,bx:].sum(1)*d).sum()/m[:,bx:].sum()),mx,float((m.sum(1)*d).sum()/m.sum())));C.append(None)   # neo theo mũi (mũi tên, mỏ chim) cho thân khỏi nhấp nhô
            elif neo=='cung':C.append((cx,cy+((y0+y1)/2-K[to][2])*(abs((y0+y1)/2-K[to][2])<h*.14)))
            elif neo=='trai':C.append((cx,cy+np.clip((y0+y1)/2-K[to][2],-h*.2,h*.2)))
            else:C.append((cx,cy))
        if mui:q=np.array(mui);lx,ly=(q[:,2]-q[:,0]).mean(),(q[:,3]-q[:,1]).mean();C=[(a+lx,b+ly) for a,b,*_ in mui]
        OH=round(O*ti);dai=np.zeros((OH,O*len(o)),np.uint8);sg=np.zeros_like(dai);cat=np.ones(dai.shape,np.float32)
        for i,(v,*_) in enumerate(K):
            X,Y=C[i];hh=(X-PW/2,Y-PH/2,X+PW/2,Y+PH/2)
            dai[:,i*O:(i+1)*O]=np.array(Image.fromarray(v).transform((O,OH),Image.EXTENT,hh,Image.BICUBIC))
            if K[i][5] is not None:sg[:,i*O:(i+1)*O]=np.array(Image.fromarray(K[i][5]).transform((O,OH),Image.EXTENT,hh,Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)))
            z=np.maximum(dai[:,i*O:(i+1)*O],sg[:,i*O:(i+1)*O])[:max(3,OH//40)]>60
            if neo in('day','dat') and z.any():cat[:,i*O:(i+1)*O]=(lambda u:u*u*(3-2*u))(np.clip(np.arange(OH)/(OH*.2),0,1))[:,None]   # sét, cột sáng bị mép trên ô chặt ngang: cho loang lên trời
        if neo=='trai':   # đuôi tia bị cụt phẳng ở mép ô thì cho loang dần, khỏi thấy vết cắt thẳng đứng
            for i in range(len(o)):
                q=dai[:,i*O:(i+1)*O]>60;m=q.sum(0);j=int(np.argmax(m>0))
                if m[j:j+O//60+2].max()>.4*max(1,m.max()):u=np.clip((np.arange(O)-j)/(O*.13),0,1);cat[:,i*O:(i+1)*O]=u*u*(3-2*u)
        # số đo cho game, tính theo bề ngang (hoặc bề cao) của khung
        q=dai[:,to*O:(to+1)*O];b=hop(q);e=dict(n=len(o),c=len(o))
        if ti!=1:e['ti']=ti
        if neo in('tam','cung','o'):
            yy,xx=np.where(q>90);e['r']=round(max(.12,float(np.percentile(np.hypot(yy-OH/2,xx-O/2),98))/O),3)
        if neo=='trai':
            m=(q>60).sum(1);cs=np.cumsum(m)/m.sum();e.update(x=round(min(hop(dai[:,j*O:(j+1)*O])[0] if hop(dai[:,j*O:(j+1)*O]) else O for j in range(len(o)))/O,3),day=round(float((np.searchsorted(cs,.96)-np.searchsorted(cs,.04))/OH),3));e['d']=round(b[2]/O-e['x'],3)
        if neo=='mui':e['d']=round((b[2]-b[0])/O,3)
        if neo=='day':e.update(y=round(b[3]/OH-.07,3),d=round((b[3]-b[1])/OH,3))
        if 'dia' in tt:
            yy,xx=np.where(dai[:,tt['dia']*O:(tt['dia']+1)*O]>90);e['y']=round(float((yy.min()+yy.max())/2/OH),3) if neo=='day' else round(float(np.median(yy)/OH),3);xx=np.where(dai[:,tt.get('rong',tt['dia'])*O:][:,:O]>80)[1];e['r']=round(float(np.percentile(np.abs(xx-O/2),96)/O),3)
        if tt.get('roi'):
            z=nd.distance_transform_edt(dai[:,:O]>60);yy,xx=np.unravel_index(z.argmax(),z.shape);yy0=e.get('y',.5);t2,t1=np.where(dai[:,:O]>60);t1,t2=t1.mean()-xx,t2.mean()-yy;q=np.hypot(t1,t2)+1e-6;t1,t2=(0,-1) if abs(t1/q)<.3 else (t1/q,t2/q)
            e['roi']=[round(xx/O-.5,3),round(yy/OH-yy0,3),round(float(t1),2),round(float(t2),2)]   # tâm khối rơi, hướng nó bay tới
        if tt.get('lap'):e['lap']=2 if k=='cu3' and len(o)>3 else 1   # 2: đi rồi về (vỗ cánh 1-2-3-4-5-4-3-2)
        elif mat:e['mo']=1   # thiếu khung cuối: game cho khung chót mờ dần
        HUM[k]=e;A=bang(c,'kim')[:,3][dai];ng=np.array(Image.fromarray(A).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8)),np.float32)*.8   # nét mực mảnh ôm ngoài
        for m in MAU:
            q=bang(c,m)[dai];a=q[...,3:].astype(np.float32)/255;g=np.maximum(ng[...,None]/255,a);muc=np.array(MAU[m][0],np.float32)
            rgb=(q[...,:3]*a+muc*(g-a))/np.maximum(g,1e-3)
            if sg.any():l=np.clip((sg[...,None].astype(np.float32)-5)/60,0,1)*.7*(1-g);ms=np.array(MAU[m][1],np.float32)*.5+np.array(MAU[m][2],np.float32)*.5;tg=g+l;rgb=(rgb*g+ms*l)/np.maximum(tg,1e-3);g=tg
            Image.fromarray(np.dstack([np.where(g>0,rgb,muc),g*cat[...,None]*255]).astype(np.uint8)).save(os.path.join(R,f'{k}_{m}.webp'),quality=76,alpha_quality=75,method=4)
        ra.append(k)
    dau[t]=ky
    # ghi sau mỗi tờ để lỡ dừng giữa chừng vẫn dùng được
    open(F,'w',encoding='utf8',newline='\n').write('// Tạo bởi cong-cu/cat_vfx.py. Hiệu ứng vẽ tay; món nào chưa có thì game tạm dùng bộ cũ.\nconst HUM='+json.dumps(HUM)+';\n/*dau '+json.dumps(dau)+'*/\n')
print('đã cắt',ra,'| còn thiếu tờ:',[t for t in TO if not os.path.exists(os.path.join(N,t+'.png'))])
