# Lưu hình Gemini mà công cụ trình duyệt vừa đọc ra tệp chữ (data:image/webp;base64) thành tệp hình.
# Chạy: python cong-cu/luu_hinh.py <tệp chữ, hoặc 'moi' = tệp mới nhất> <đích .png>
import base64,glob,io,os,re,sys
from PIL import Image
src,dst=sys.argv[1:3]
if src=='moi':src=max(glob.glob(os.path.expanduser('~/.claude/projects/C--Users-nm010198--gemini-antigravity-scratch-vankiepmethanh/*/tool-results/*javascript_tool*.txt')),key=os.path.getmtime)
m=re.search(r'data:image/\w+;base64,([A-Za-z0-9+/=]+)',open(src,encoding='utf8').read())
im=Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('RGB')
if os.path.exists(dst):os.replace(dst,dst[:-4]+'_cu.png')
im.save(dst);print(dst,im.size)
