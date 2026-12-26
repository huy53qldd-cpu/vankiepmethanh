# Lấy hình nền hồng mới nhất trong thư mục Tải xuống về nguon-hinh/ (phiên khác cũng tải hình về đó nên phải nhìn màu nền).
# Chạy: python cong-cu/lay_hinh.py <tên tệp đích>
import glob,os,shutil,sys
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','nguon-hinh');da={os.path.getsize(os.path.join(D,f)) for f in os.listdir(D)}
for f in sorted(glob.glob(os.path.expanduser('~/Downloads/Gemini_Generated_Image_*.png')),key=os.path.getmtime,reverse=True)[:12]:
    im=Image.open(f);r,g,b=im.convert('RGB').getpixel((4,4)) if len(sys.argv)<3 else (255,0,255)
    if r>200 and b>200 and g<90 and os.path.getsize(f) not in da:
        shutil.copy2(f,os.path.join(D,sys.argv[1]));os.utime(os.path.join(D,sys.argv[1]));print('OK',os.path.basename(f));break
else:print('KHONG THAY')
