// CHỈ CHẠY ĐƯỢC VỚI LUẬT CŨ trước chặng 8 (10 cọc một trận). Chặng 11 viết lại. Số trong KE_HOACH_ban3.md mục 6 và 8 lấy từ đây.
// Dùng: node lac-hong-mini/kiem/do_bo_giap.cjs [tên,tên hoặc để ''] [số lượt, mỗi lượt 30 trận một tên]
// khong: chưa có gì; hoaThan: chỉ Hóa Thần; anhViet: Bộ 1 đúng số HUY ghi; suaLai: Bộ 1 đã sửa; b2 tới b8: bảy bộ còn lại
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');const fs=require('fs');const G=require('path').join(__dirname,'..').replace(/\\/g,'/')+'/';
const V=['khong','hoaThan','anhViet','suaLai','b2_cham','b3_hoi','b4_thu','b5_phucKich','b6_coc','b7_chay','b8_trong'];
if(isMainThread){const J=[];const ds=process.argv[2]?process.argv[2].split(','):V,L=+(process.argv[3]||2);for(const v of ds)for(let k=0;k<L;k++)for(const c of['ds','xt','ps'])for(const lag of[.12,.35])for(const m of['kim','moc','thuy','hoa','tho'])J.push({v,c,m,h:0,lag,seed:41000+k*30+J.length%30});
 const R=[];let x=0;const N=4,T=Date.now();for(let i=0;i<N;i++)new Worker(__filename,{workerData:J.filter((_,q)=>q%N===i)}).on('message',r=>R.push(r)).on('exit',()=>{if(++x===N){console.log(R.length,'trận',((Date.now()-T)/1000|0)+'s, lỗi',R.filter(r=>r.err).length,R.find(r=>r.err)?.err||'');for(const v of ds){const f=l=>{const a=R.filter(r=>r.v===v&&(l?r.lag<.2:r.lag>.2));return Math.round(a.filter(r=>r.thang).length/a.length*100)+'%'},a=R.filter(r=>r.v===v);console.log(v.padEnd(12),'khéo',f(1),'vụng',f(0),'| cọc trung bình',(a.reduce((s,r)=>s+r.coc,0)/a.length).toFixed(1),'| ST/giây',Math.round(a.reduce((s,r)=>s+r.st/r.t,0)/a.length),'| hệ số công cao nhất',Math.max(...a.map(r=>r.heMax)).toFixed(1),'| Hóa Thần',(a.reduce((s,r)=>s+r.lanHT/r.t*60,0)/a.length).toFixed(2)+'/phút')}}})}
else{const ghi={};globalThis.X={v:''};
 let src=fs.readFileSync(G+'kiem/may.cjs','utf8').replace("path.join(__dirname,'..')+'/'",JSON.stringify(G)).replace("__dirname+'/bot.js'",JSON.stringify(G+'kiem/bot.js'));
 const S=(s,a,b)=>{if(s.split(a).length!==2)throw Error('thay '+a.slice(0,50));return s.replace(a,b)};
 globalThis.PATCH=s=>{if(!s.includes('function longKhi(dt){'))return s;
  s=S(s,'const stat={dmg:()=>1+','const B_=()=>{const v=X.v,ht=X.ht>0?1:0,n=X.st;let d=1,a=1;if(v==="khong")return[1,1];if(v==="anhViet"){d=(1+.05*n)*(1+ht);a=(1+.05*n)*(1+ht)}else if(v==="suaLai"){d=1+.05*n+ht;a=1+.02*n}else d=1+ht;X.he=Math.max(X.he,d*a);return[d,a]};const stat={dmg:()=>(1+');
  s=S(s,'SL.nghe[cfg.c].them,cd:()=>1-.07*(ps.bu||0)','SL.nghe[cfg.c].them)*B_()[0],cd:()=>(1-.07*(ps.bu||0))/B_()[1]');
  s=S(s,'spd:()=>158*','spd:()=>158*(X.v==="b7_chay"?1.1:1)*');
  s=S(s,'def:()=>','def:()=>(X.v==="b4_thu"?.87:1)*');
  // Hóa Thần thay Long Khí: 100 điểm, đầy là bấm ngay, 8 giây
  s=s.replace(/function longKhi\(dt\)\{[\s\S]*?\nfunction hit\(/,'function longKhi(dt){X.dan=(X.dan||0)-dt;X.cocT=(X.cocT||0)-dt;X.neT=(X.neT||0)-dt;if(X.ht>0){X.ht-=dt}else if(p.lk>=100&&X.v!=="khong"&&seen().length){p.lk=0;X.ht=8;X.lan++;if(X.v==="b8_trong"){p.hp=Math.min(p.max,p.hp+p.max*.15);p.inv=Math.max(p.inv,1);for(const e of en)if(e!==boss){const q=push(e,p.x,p.y,1);const d=(e.x-p.x)**2+(e.y-p.y)**2;if(d<250*250){e.kx+=q[0]*400;e.ky+=q[1]*400}}}}if(X.v==="b3_hoi"){X.hoi=(X.hoi||6)-dt;if(X.hoi<=0){X.hoi=6;p.hp=Math.min(p.max,p.hp+p.max*(p.hp<p.max*.3?.06:.03))}}}\nfunction hit(');
  s=S(s,'if(p.tk<=0)p.lk=Math.min(100,p.lk+100/(SL.longKhi.giay*nhipQuai()));','X.kill++;if(X.kill%50===0)X.st=Math.min(20,X.st+1);if(!(X.ht>0))p.lk=Math.min(100,p.lk+(X.v==="b8_trong"?1.35:1)*100/(SL.longKhi.giay*nhipQuai()));');
  s=S(s,'const cr=Math.random()<stat.crit();','const cr=(X.v==="b5_phucKich"&&e.hp>=e.max&&Math.random()<.6)||Math.random()<stat.crit();');
  s=S(s,'dmgBy[src]=(dmgBy[src]||0)+Math.min(d,e.hp);','dmgBy[src]=(dmgBy[src]||0)+Math.min(d,e.hp);X.tong+=Math.min(d,e.hp);');
  s=S(s,"||mode!=='play'||win||st.done)return;p.hp-=","||mode!=='play'||win||st.done)return;if(X.v==='b7_chay'&&X.neT<=0){X.neT=15;p.inv=.5;return}if(X.v==='suaLai')X.st=Math.max(0,X.st-2);if(!(X.ht>0))p.lk=Math.min(100,p.lk+5);if(X.v==='b6_coc'&&X.cocT<=0){X.cocT=3;no(p.x,p.y,150,40+st.i*22,'coc3')}p.hp-=");
  s=S(s,'let v=e.sp*sl*(e.sl>0?.8:1)','let v=e.sp*sl*(e.sl>0?.8:1)*(X.v==="b2_cham"&&e!==boss&&d<230?.8:1)');
  s=S(s,'for(const b of eb){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;','for(const b of eb){const q_=X.v==="b2_cham"&&(b.x-p.x)**2+(b.y-p.y)**2<230*230?.8:1;b.t-=dt;b.x+=b.vx*dt*q_;b.y+=b.vy*dt*q_;');
  return s};
 src=S(src,"fs.readFileSync(G+f,'utf8'))","PATCH(fs.readFileSync(G+f,'utf8')))");
 src=S(src,"fs.readFileSync("+JSON.stringify(G+'kiem/bot.js')+",'utf8')","fs.readFileSync("+JSON.stringify(G+'kiem/bot.js')+",'utf8').replace(\"reset();mode='play';const the_t\",\"reset();if(X.v==='b4_thu'){p.max*=1.15;p.hp=p.max}mode='play';const the_t\")");
 const m={exports:{}};new Function('module','require','__dirname',src)(m,require,G+'kiem');
 for(const j of workerData){Object.assign(X,{v:j.v,ht:0,st:0,kill:0,he:1,lan:0,tong:0,cocT:0,neT:0,hoi:6});const r=m.exports.van(j);parentPort.postMessage({...j,thang:r.thang,coc:r.coc,t:r.t,err:r.err,st:X.tong,heMax:X.he,lanHT:X.lan})}}
