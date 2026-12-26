# Nén dải hình hiệu ứng (chụp từ game chính) sang webp, xóa vệt kẻ dọc do tấm hình nhìn nghiêng cạnh.
# Dùng: python nen_hieu_ung.py <thư mục png> <thư mục ra>
import sys,glob,os
import numpy as np
from PIL import Image
a,b=sys.argv[1:3];os.makedirs(b,exist_ok=True);tong=0
for f in sorted(glob.glob(a+'/*.png')):
    n=os.path.basename(f)[:-4]
    if n.startswith('thu_'):continue
    im=np.array(Image.open(f).convert('RGBA'));k=n.split('_')[0]
    if k in('gi','gi3','cu','cu3','no','pc','gt','gt3'):
        A=im[...,3].astype(int);tr=np.roll(A,3,1);ph=np.roll(A,-3,1)
        # vệt kẻ: có hình ở cột này nhưng hai bên cách 3 điểm đều trống, màu tối
        ke=(A>8)&(tr<8)&(ph<8)&(im[...,:3].max(2)<150);im[ke]=0
    if k in('cu','cu3','no'):   # đuôi tên mờ dần, không cụt ngang (4 khung xếp 2x2)
        w=im.shape[1]//2;m=np.clip((np.arange(w)-2)/(w*.42),0,1)**1.3;im[...,3]=(im[...,3]*np.tile(m,2)[None]).astype(np.uint8)
    o=f'{b}/{n}.webp';Image.fromarray(im).save(o,quality=78,alpha_quality=80,method=6);tong+=os.path.getsize(o)
print(len(os.listdir(b)),'dải hình,',tong//1024,'KB')
