"""Thu nhỏ ảnh bề mặt trong file GLB (ảnh lớn làm iPhone hết bộ nhớ, trang tự tải lại từ đầu).
Cách chạy: python tools/nho_anh_glb.py <file.glb> <cỡ ảnh màu> <cỡ ảnh nổi> <cỡ ảnh kim loại/nhám>
Lưới, xương, hoạt ảnh giữ nguyên từng byte. Chạy sau tools/gan_xuong_ttb.py: nam|nu dùng 1024 1024 512, kích dùng 512 512 512."""
import io
import json
import struct
import sys

from PIL import Image

path, *co = sys.argv[1:]
co = [int(c) for c in co]
b = open(path, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j, goc = json.loads(b[20:20 + n]), b[28 + n:]
muc = {}
for m in j['materials']:
    p = m['pbrMetallicRoughness']
    for t, c in ((p.get('baseColorTexture'), co[0]), (m.get('normalTexture'), co[1]), (p.get('metallicRoughnessTexture'), co[2])):
        if t:
            im = j['images'][j['textures'][t['index']]['source']]
            muc[im['bufferView']] = (c, im)
ra = b''
for i, v in enumerate(j['bufferViews']):
    d = goc[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if i in muc:
        c, im = muc[i]
        a = Image.open(io.BytesIO(d)).convert('RGB')
        if a.width > c:
            print(im['mimeType'], a.width, '->', c)
            a = a.resize((c, c), Image.LANCZOS)
            f = io.BytesIO()
            a.save(f, 'JPEG', quality=92, subsampling=0)
            d, im['mimeType'] = f.getvalue(), 'image/jpeg'
    ra += b'\0' * (-len(ra) % 4)
    v['byteOffset'], v['byteLength'] = len(ra), len(d)
    ra += d
ra += b'\0' * (-len(ra) % 4)
j['buffers'] = [{'byteLength': len(ra)}]
js = json.dumps(j, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
open(path, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(ra), len(js), 0x4E4F534A) + js + struct.pack('<II', len(ra), 0x004E4942) + ra)
print(path, len(b) // 1024, '->', (28 + len(js) + len(ra)) // 1024, 'KB')
