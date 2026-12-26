# Cắt các tờ hiệu ứng KIỂU MỚI (w_*.png: xám có khối, nền đen, 8 khung) thành hieu-ung-3/<mã>_<màu>.webp và hieu-ung-3.js.
# Khác bộ cũ (cat_vfx.py, ba tông phẳng): giữ nguyên độ chuyển sáng tối, khói mực mềm, có quầng sáng nướng sẵn.
# Chạy: python lac-hong-mini/cong-cu/cat_vfx2.py        (cắt lại hết, vài chục giây)
#       python lac-hong-mini/cong-cu/cat_vfx2.py kd gi  (chỉ vài mã)
import json,os,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=os.path.join(G,'nguon-hinh');R=os.path.join(G,'hieu-ung-3');F=os.path.join(G,'hieu-ung-3.js');os.makedirs(R,exist_ok=True)
# bậc màu theo độ xám: khói (0-60), thân tối, thân, sáng, lõi
MAU=dict(kim=((34,20,6),(150,78,6),(246,164,24),(255,222,110),(255,252,236)),moc=((6,24,16),(8,92,56),(26,190,96),(150,248,150),(246,255,242)),thuy=((8,14,38),(14,62,168),(28,142,255),(130,226,255),(244,252,255)),
 hoa=((38,8,6),(158,20,8),(248,78,20),(255,182,64),(255,250,228)),tho=((32,18,8),(120,62,22),(212,130,50),(250,206,126),(255,249,232)),
 ma=((10,2,24),(58,12,140),(124,44,255),(196,140,255),(248,238,255)),tien=((40,96,84),(84,176,150),(150,232,204),(222,255,240),(255,255,250)),don=((52,2,34),(150,4,98),(228,18,160),(255,140,216),(255,240,250)))
MENH=['kim','moc','thuy','hoa','tho']
# mã: (tờ, cột, hàng, khung, kiểu neo, cỡ khung, tùy chọn). Dòng đầu tiên có tờ thì dùng, các dòng sau là mượn tạm.
# neo: tam = nở quanh tâm; cung = vệt chém quanh người; trai = bắn từ mép trái; mui = đạn bay, neo ở mũi
A=lambda a,b:list(range(a,b))
BO=dict(
 kd=[('w_kd',4,2,A(0,7),'cung',300,{}),('w_kd3',4,2,[0,4,5,6],'cung',300,{})],
 kd3=[('w_kd3',4,2,A(0,7),'cung',360,{})],
 rx=[('w_rx',4,2,A(0,7),'cung',320,{}),('w_kd',4,2,A(0,7),'cung',320,{}),('w_kd3',4,2,[0,4,5,6],'cung',320,{})],
 gi=[('w_gi',2,4,A(0,7),'trai',480,{})],
 cc=[('w_cc',2,4,A(0,7),'trai',480,{})],
 cu=[('w_ten',2,4,A(0,4),'mui',288,dict(lap=1,them=['don','ma']))
    ,('w_gi',2,4,[3,4],'mui',288,dict(lap=1,them=['don','ma']))],
 no=[('w_ten',2,4,A(4,8),'mui',256,dict(lap=1)),('w_gi',2,4,[2],'mui',256,dict(lap=1))],
 pc=[('w_gi',2,4,[1],'mui',192,dict(lap=1))],
 cu3=[('w_chim',4,2,A(0,8),'mui',288,dict(lap=1))],
 hoano=[('w_hoano',4,2,A(0,7),'tam',320,dict(them=['ma','don']))],
 no0=[('w_trung',4,2,A(0,4),'tam',144,{}),('w_hoano',4,2,[0,1,5,6],'tam',224,{})],
 chet=[('w_trung',4,2,A(4,8),'tam',176,{})],
 gt=[('w_gt',4,2,A(1,7),'tam',320,{})],
 roi=[('w_gt',4,2,[0],'tam',320,{})],
 nd3=[('w_nd3',4,2,A(0,7),'tam',360,dict(them=['ma','tien']))],
 xoay=[('w_dia',4,2,[0],'tam',300,dict(lap=1,them=['ma'])),('w_nd3',4,2,[5],'tam',300,dict(lap=1,them=['ma']))],
 pl=[('w_dia',4,2,[1],'tam',176,dict(lap=1))],
 ql=[('w_dia',4,2,[2],'tam',160,dict(lap=1))],
 hoden=[('w_dia',4,2,[3],'tam',320,dict(lap=1,chi=['ma']))],
 an=[('w_dia',4,2,[4],'tam',360,dict(lap=1,chi=['tien']))],
 cau=[('w_dia',4,2,[6],'tam',96,dict(lap=1,chi=['don']))],
 khima=[('w_khima',4,2,A(0,8),'tam',256,dict(lap=1,chi=['ma']))],
 len=[('w_len',4,2,A(0,7),'day',288,dict(chi=['kim']))],
 set=[('w_set',4,2,A(0,7),'day',240,{})],
)
def tai(t):
    p=os.path.join(N,t+'.png')
    if not os.path.exists(p):return None
    im=np.array(Image.open(p).convert('L').resize((2688,1512),Image.LANCZOS) if Image.open(p).width>2688 else Image.open(p).convert('L'),np.float32);H,W=im.shape;k=W/1344
    nen=np.percentile(im,20);im=np.clip((im-nen-3)*255/(250-nen),0,255)
    # xóa dấu sao của Gemini: mảng phẳng đều ở một trong hai chỗ quen thuộc
    for X,Y in((1224,634),(1288,700)):
        x,y,r=int(X*k),int(Y*k),int(27*k);o=im[y-r:y+r,x-r:x+r]
        if o.size and np.median(o[int(r*.8):int(r*1.2),int(r*.8):int(r*1.2)])>50:
            lb,_=nd.label(o>38);c=lb[r,r]
            if c and np.ptp(np.percentile(o[lb==c],[35,85]))<34:o[nd.binary_dilation(lb==c,iterations=int(3*k))]=0
    return im
def o_cat(im,cot,hang,i,O,ti):
    """Lấy ô thứ i, mép ô loang dần để không lộ vết cắt."""
    H,W=im.shape;w,h=W/cot,H/hang;x,y=int(i%cot*w),int(i//cot*h);v=im[y:int(y+h),x:int(x+w)].copy();hh,ww=v.shape
    f=lambda n,m:np.clip(np.minimum(np.arange(n),np.arange(n)[::-1])/max(1,m),0,1)**.8
    return v,f(hh,hh*.09)[:,None],f(ww,ww*.05)[None,:]
def tron(p):
    """Khớp vòng tròn qua các điểm (x,y)."""
    x,y=p[:,0],p[:,1];A=np.c_[2*x,2*y,np.ones(len(x))];c,*_=np.linalg.lstsq(A,x*x+y*y,rcond=None);return c[0],c[1],np.sqrt(c[2]+c[0]**2+c[1]**2)
def nhuom(L,m):
    c=np.array(MAU[m],np.float32);b=[0,58,124,196,240];q=np.stack([np.interp(L,b,c[:,i]) for i in range(3)],-1)
    a=np.clip((L-5)/92,0,1)**.78
    return q,a
HU={}
if os.path.exists(F):HU=json.loads(open(F,encoding='utf8').read().split('const HU3=')[1].split(';\n')[0])
nho={}
for k,L in BO.items():
    if len(sys.argv)>1 and k not in sys.argv:continue
    for t,cot,hang,ds,neo,O,tt in L:
        if t not in nho:nho[t]=tai(t)
        if nho[t] is not None:break
    else:continue
    im=nho[t];K=[]
    for i in ds:
        v,fy,fx=o_cat(im,cot,hang,i,O,0);v=v*fy
        if neo!='trai':v=v*fx
        else:v[:,-int(v.shape[1]*.05):]*=np.linspace(1,0,int(v.shape[1]*.05))[None,:]
        K.append(v)
    h,w=K[0].shape;e=dict(n=len(ds));to=max(range(len(ds)),key=lambda i:(K[i]>110).sum())
    if neo in('tam','cung','day'):
        S=max(w,h);P=[]
        for v in K:q=np.zeros((S,S),np.float32);q[(S-h)//2:(S-h)//2+h,(S-w)//2:(S-w)//2+w]=v;P.append(q)
        # Gemini đặt hàng trên và hàng dưới lệch nhau: đo tâm riêng từng hàng theo khung to nhất của hàng đó rồi kéo về một chỗ
        def tam(v):yy,xx=np.where(v>max(60,v.max()*.42));return (np.percentile(xx,3)+np.percentile(xx,97))/2,(np.percentile(yy,3)+np.percentile(yy,97))/2
        for r in set(i//cot for i in ds):
            z=[j for j,i in enumerate(ds) if i//cot==r];g=max(z,key=lambda j:(P[j]>60).sum());cxr,cyr=tam(P[g]);dx,dy=(S/2-cxr if neo=='tam' else 0),(S/2-cyr if neo!='day' else 0)
            for j in z:P[j]=nd.shift(P[j],(np.clip(dy,-S*.12,S*.12),np.clip(dx,-S*.12,S*.12)),order=1)
        yy,xx=np.where(P[to]>120);cx=cy=S/2
        if neo=='cung':   # tâm quay của vệt chém: khớp vòng tròn qua mép ngoài
            g=np.arctan2(yy-yy.mean(),xx-np.percentile(xx,12));d=np.hypot(yy-yy.mean(),xx-np.percentile(xx,12));pt=[]
            for u in np.linspace(-1.35,1.35,40):
                z=np.abs(g-u)<.035
                if z.sum()>8:j=np.where(z)[0][np.argsort(d[z])[int(z.sum()*.9)]];pt.append((xx[j],yy[j]))
            cx,cy,r=tron(np.array(pt,float));cx=np.clip(cx,S*.2,S*.62);cy=np.clip(cy,S*.36,S*.64)
        if neo=='day':e['y']=round(float(np.percentile(yy,99.3)/S),3);e['d']=round(float((np.percentile(yy,99)-np.percentile(yy,1))/S),3)
        else:e['x']=round(float(cx/S),3);e['y']=round(float(cy/S),3)
        e['r']=round(float(np.percentile(np.hypot(yy-cy,xx-cx),96)/S),3);K=P;OW=OH=O
    else:
        OW,OH=O,round(O*h/w)
        if neo=='mui':   # đạn: dồn mũi của mọi khung về cùng một chỗ
            Q=[]
            for v in K:
                z=np.where((v>130).sum(0)>max(2,h*.012))[0];mx=z.max();col=v[:,max(0,mx-int(w*.05)):mx];my=(col.sum(1)*np.arange(h)).sum()/max(1,col.sum());Q.append((mx,my,z.min()))
            K=[nd.shift(v,(h/2-my,w*.95-mx),order=1) for v,(mx,my,_) in zip(K,Q)];e['x']=.95;e['y']=.5;e['d']=round(float(np.median([(a-c)/w for a,_,c in Q])),3)
        else:
            yy,xx=np.where(K[to]>110);e['x']=round(float(np.percentile(np.where(K[to]>70)[1],.5)/w),3) if t!='w_cc' else .12;e['d']=round(float(np.percentile(xx,99.5)/w-e['x']),3);e['y']=round(float(np.average(np.arange(h),weights=K[to].sum(1))/h),3)
        e['day']=round(float((np.percentile(np.where(K[to]>110)[0],96)-np.percentile(np.where(K[to]>110)[0],4))/h),3);e['ti']=round(OH/OW,4)
    if tt.get('lap'):e['lap']=1
    c=len(ds) if OW*len(ds)<=2560 else 4 if OW<=512 else 2;hg=-(-len(ds)//c);e['c']=c;e['hg']=hg
    B=np.zeros((OH*hg,OW*c),np.float32)
    for i,v in enumerate(K):B[i//c*OH:(i//c+1)*OH,i%c*OW:(i%c+1)*OW]=np.array(Image.fromarray(v).resize((OW,OH),Image.LANCZOS))
    B=np.clip(B,0,255);qg=np.zeros_like(B)
    for i in range(len(K)):sl=(slice(i//c*OH,(i//c+1)*OH),slice(i%c*OW,(i%c+1)*OW));z=nd.gaussian_filter(np.clip(B[sl]-90,0,None),max(4,OH*.028));f=lambda n:np.clip(np.minimum(np.arange(n),np.arange(n)[::-1])/(n*.06),0,1);qg[sl]=z*f(OH)[:,None]*(f(OW)[None,:] if neo!='trai' else 1)
    if k=='hoden':   # lõi đen phải đặc, không phải lỗ thủng
        yy,xx=np.mgrid[0:OH,0:OW];loi=np.hypot(yy-e['y']*OH,xx-e['x']*OW)
    for m in tt.get('chi',MENH+tt.get('them',[])):
        q,a=nhuom(B,m);ga=np.clip(qg/150,0,.55)*(1-a);s=np.array(MAU[m][2],np.float32);ra=a+ga;q=(q*a[...,None]+s*ga[...,None])/np.maximum(ra,1e-3)[...,None]
        if k=='hoden':d=np.clip((OH*.17-loi)/(OH*.03),0,1);q=q*(1-(d*(1-a))[...,None])+np.array([4,0,12])*(d*(1-a))[...,None];ra=np.maximum(ra,d)
        ra[ra<.02]=0;Image.fromarray(np.dstack([np.where(ra[...,None]>0,q,0),ra*255]).clip(0,255).astype(np.uint8)).save(os.path.join(R,f'{k}_{m}.webp'),quality=78,alpha_quality=80,method=4)
    e['mau']=tt.get('them',[]);e.update(chung=tt['chi'][0]) if 'chi' in tt else None;HU[k]=e;print(k,'<-',t,e,flush=True)
# Món chưa có tờ riêng thì mượn hình của món cùng kiểu
MUON={a:b for a,b in dict(trung='no0',chet='no0',gt='hoano',gt3='hoano',rx3='hoano',sd3='xoay',pl='xoay',ql='xoay',gi3='gi',cc3='cc',no0='hoano').items() if a not in HU and b in HU}
open(F,'w',encoding='utf8',newline='\n').write('// Tạo bởi cong-cu/cat_vfx2.py, đừng sửa tay. Hiệu ứng vẽ có khối, đè lên bộ cũ.\nconst HU3='+json.dumps(HU)+';\nconst MUON='+json.dumps(MUON)+';\n')
print(sum(os.path.getsize(os.path.join(R,f)) for f in os.listdir(R))//1024,'KB')
