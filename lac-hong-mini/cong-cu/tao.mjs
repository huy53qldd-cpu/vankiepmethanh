// Đổi so-lieu.json thành so-lieu.js để mở game bằng cách bấm đúp index.html vẫn chạy.
// Sửa số xong chạy: node lac-hong-mini/cong-cu/tao.mjs
import fs from 'node:fs';
const G=new URL('../',import.meta.url);
const j=JSON.parse(fs.readFileSync(new URL('so-lieu.json',G),'utf8'));
fs.writeFileSync(new URL('so-lieu.js',G),'// Tạo tự động từ so-lieu.json, đừng sửa tay.\nconst SL='+JSON.stringify(j)+';\n');
console.log('Đã tạo so-lieu.js');
