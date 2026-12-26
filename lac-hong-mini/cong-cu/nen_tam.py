# Nền đất TẠM cho 5 map bản gọn: lấy nền sẵn có của game chính, làm phẳng và sáng lại cho hợp nét chibi.
# Khi có 7_nen.png của Gemini thì cat_hinh.py ghi đè đúng các tệp này. Chạy: python cong-cu/nen_tam.py
import json,os
import numpy as np
from PIL import Image,ImageFilter
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');F=os.path.join(G,'hinh-moi.js')
HM=json.loads(open(F,encoding='utf8').read().split('const HM=')[1].rstrip().rstrip(';'))
# map: nền gốc, ba màu từ tối tới sáng
B={1:('g_rung',(74,92,48),(108,128,62),(146,162,84)),4:('g_ong',(98,78,62),(140,114,88),(178,150,116)),5:('g_co',(52,98,96),(80,132,122),(122,168,146)),7:('g_co',(132,122,48),(170,158,66),(204,190,96)),10:('g_san',(88,84,108),(124,118,142),(162,154,172))}
for m,(k,*c) in B.items():
    im=Image.open(os.path.join(G,'img',k+'.webp')).convert('L');s=512;im=im.resize((s,s),Image.LANCZOS)
    w=Image.new('L',(s*3,s*3));[w.paste(im,(x*s,y*s)) for x in range(3) for y in range(3)]   # lát 3x3 để lọc không lộ mép
    for r in(5,7):w=w.filter(ImageFilter.MedianFilter(r))
    a=np.asarray(w).astype(float)[s:2*s,s:2*s];lo,hi=np.percentile(a,[3,97]);a=np.clip((a-lo)/(hi-lo),0,1)
    n=5;q=np.floor(a*n);f=a*n-q;a=np.clip((q+np.clip((f-.4)/.2,0,1))/n,0,1)*.62+.24   # gộp thành mảng màu phẳng, giảm tương phản
    C=np.array(c,float);o=np.where((a<.5)[...,None],C[0]+(C[1]-C[0])*(a*2)[...,None],C[1]+(C[2]-C[1])*(a*2-1)[...,None])
    t=f'hinh-moi/nen_{m}';Image.fromarray(o.astype(np.uint8)).save(os.path.join(G,t+'.webp'),quality=78,method=6)
    if t not in HM['tep']:HM['tep'].append(t)
    HM['nen'][str(m)]=dict(tep=t,co=460)
open(F,'w',encoding='utf8',newline='\n').write('// Tạo bởi cong-cu/cat_hinh.py, đừng sửa tay. Trống thì game dùng hình cũ.\nconst HM='+json.dumps(HM,ensure_ascii=False)+';\n')
