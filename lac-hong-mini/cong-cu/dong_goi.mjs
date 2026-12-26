// Đóng gói game vào xuat-ban/ (gom hình thành vài tệp) để đăng lên đường dẫn riêng.
// Chạy: node lac-hong-mini/cong-cu/dong_goi.mjs
import fs from 'node:fs';
const G=new URL('../',import.meta.url),X=new URL('xuat-ban/',G),doc=f=>fs.readFileSync(new URL(f,G)),ghi=(f,s)=>fs.writeFileSync(new URL(f,X),s);
fs.mkdirSync(new URL('img/',X),{recursive:true});
const b64=f=>'data:image/webp;base64,'+doc(f).toString('base64'),ds=d=>fs.readdirSync(new URL(d+'/',G)).filter(f=>f.endsWith('.webp')).map(f=>d+'/'+f.slice(0,-5));
const goi=L=>'{'+L.map(k=>`${JSON.stringify(k)}:"${b64(k+'.webp')}"`).join(',\n')+'}',co2=fs.existsSync(new URL('hieu-ung-2/',G))?ds('hieu-ung-2'):[],ma=k=>k.split('/')[1].replace(/_[a-z]+$/,'');
// Bộ hieu-ung-3 đè lên hai bộ cũ: mã nào đã có (hoặc đã mượn) ở bộ mới thì không gói bản cũ nữa
const {HU3,MUON}=new Function(doc('hieu-ung-3.js')+';return{HU3,MUON}')(),co3=ds('hieu-ung-3').filter(k=>HU3[ma(k)]),da3=new Set([...Object.keys(HU3),...Object.keys(MUON),'trum','tia']);
const co2b=co2.filter(k=>!da3.has(ma(k))),moi=new Set([...da3,...co2b.map(ma)]);
const cu=ds('hieu-ung').filter(k=>!moi.has(ma(k))),hu=[...cu,...co2b,...co3],chung=k=>/_(ma|tien|don)$/.test(k)||/\/len_/.test(k)||k.startsWith('hieu-ung/')&&/\/(nd3|trum|len)_/.test(k);
if(cu.length)console.log('Còn dùng bản 3D cũ:',[...new Set(cu.map(ma))].join(' '));
// Hình trong img/: chỉ gói món game còn nạp (danh sách names trong game.js, đã tự bỏ món có hình vẽ tay), món css và html gọi thẳng thì chép riêng
const {names,duong}=new Function(...['document','matchMedia','localStorage','window','Image'],['so-lieu.js','dulieu.js','hinh-moi.js'].map(f=>doc(f)).join('\n')+'\n'+doc('game.js').toString().match(/const WP=\{[\s\S]*?\n(?=function load)/)[0]+';return {names,duong}')();
const can=[...new Set(names.map(duong))],anhMoi=ds('hinh-moi'),thieu=can.filter(k=>!fs.existsSync(new URL(k+'.webp',G)));if(thieu.length)console.log('!! thiếu hình:',thieu.join(' '));
const bo=[...ds('img'),...anhMoi].filter(k=>!can.includes(k));console.log('Không gói (không còn dùng):',bo.join(' '));
ghi('goi-hinh.js','const HA='+goi([...can.filter(k=>!thieu.includes(k)),...hu.filter(chung)])+';\n');
for(const m of['kim','moc','thuy','hoa','tho'])ghi(`goi-hu-${m}.js`,`HA.goi_${m}=1;`+'Object.assign(HA,'+goi(hu.filter(k=>k.endsWith('_'+m)&&!chung(k)))+');\n');
for(const f of['so-lieu.js','dulieu.js','hinh-moi.js','hieu-ung-moi.js','hieu-ung-3.js','am-thanh.js','game.js','ve.js','giao-dien.css'])fs.copyFileSync(new URL(f,G),new URL(f,X));
let h=doc('index.html').toString().replace('<script src="so-lieu.js">','<script src="goi-hinh.js"></script>\n<script src="so-lieu.js">');
if(!h.includes('claude:search'))h=h.replace('</title>','</title>\n<meta name="claude:search" content="Lạc Hồng Diễn Ca mini, game 2D chibi né quái tự ra chiêu kiểu survivor. Chọn Đấu sĩ, Xạ tiễn hoặc Pháp sư, kéo ngón tay để chạy, vũ khí tự đánh, nhổ mười cọc trấn yểm để đánh thức rồng vàng.">');
ghi('index.html',h);
fs.rmSync(new URL('img/',X),{recursive:true});fs.mkdirSync(new URL('img/',X));
const t=new Set([...(doc('giao-dien.css')+h).matchAll(/img\/([\w.-]+\.(?:webp|woff2))/g)].map(a=>a[1]));for(const f of t)fs.copyFileSync(new URL('img/'+f,G),new URL('img/'+f,X));
const all=fs.readdirSync(X,{recursive:true}).filter(f=>fs.statSync(new URL(f.replaceAll('\\','/'),X)).isFile());console.log(all.map(f=>f.replaceAll('\\','/')+' '+(fs.statSync(new URL(f.replaceAll('\\','/'),X)).size>>10)+'KB').join('\n'));
