# Cắt 8_vu_khi.png (14 vũ khí thường) và 9_than_binh.png (14 thần binh) thành hinh-moi/w_*.webp, t_*.webp; 10_phu_tro.png thành s_*.webp.
# Chạy: python lac-hong-mini/cong-cu/cat_vu_khi.py
import os
import numpy as np
from PIL import Image
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=os.path.join(G,'nguon-hinh');R=os.path.join(G,'hinh-moi')
ma=open(os.path.join(G,'cong-cu','cat_hinh.py'),encoding='utf8').read().split("HM=dict(")[0]   # mượn hàm tách nền và chia ô
K='kd rx gi sd cu no pc pl cc ql gt nd lc hn'.split()
P='dg tv kh pt tr at qb bu ng tui'.split()
def cat(f,cot,hang,ten,canh):
    if not os.path.exists(os.path.join(N,f)):return
    for t,im in zip(ten,M['o_luoi'](M['tach'](f),cot,hang)):
        assert im,(f,t)
        if t=='w_no':im=im.transpose(Image.FLIP_LEFT_RIGHT)   # nỏ thường vẽ ngược chiều thần binh
        q=min(1,canh/max(im.size));im=im.resize((max(1,round(im.width*q)),max(1,round(im.height*q))),Image.LANCZOS)
        if t in('t_lc','t_nd','t_pc'):   # quầng sáng lẫn nền hồng: nhuộm lại thành vàng máu rồng
            a=np.array(im).astype(np.float32);m=np.clip((.96-a[...,3]/255)/.2,0,1)[...,None];r=np.maximum(a[...,0]-a[...,1],0)>45
            m=np.maximum(m,(r&(a[...,0]>120))[...,None]*.9);v=np.maximum(a[...,:3].max(2,keepdims=True)/255,.9*m);a[...,:3]=a[...,:3]*(1-m)+np.array([255,206,96])*v*m
            im=Image.fromarray(a.astype(np.uint8))
        im.save(os.path.join(R,t+'.webp'),quality=88,method=5);print(t,im.size)
M={};M.update(_F=os.path.join(G,'cong-cu','x.py'));exec(compile(ma.replace('__file__','_F'),'cat_hinh','exec'),M)
cat('8_vu_khi.png',7,2,['w_'+x for x in K],190)
cat('9_than_binh.png',7,2,['t_'+x for x in K],220)
cat('10_phu_tro.png',5,2,['s_'+x if x!='tui' else 'tui' for x in P],150)
cat('10b_tui.png',1,1,['tui'],150)   # túi vẽ riêng ở giữa tờ, thay túi trong 10_phu_tro nếu đã có
