// Máy tự chơi. Dùng: node lac-hong-mini/kiem/chay.cjs [map 1..10, hoặc 1-10, hoặc 1,5,10] [vua|nho|to|bang] [số lượt, mỗi lượt 30 trận một map] [ds|xt|ps nếu chỉ đo một nghề]
// Thêm HT=ma|tien|nguoc|0 phía trước để đo khi chỉ Nhập Ma, chỉ Tiên Hóa, cố tình chọn sai, không bao giờ bấm. Bỏ trống: chọn theo tình thế. LUU=tệp để ghi kết quả từng trận.
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
if(!isMainThread){const m=require('./may.cjs');for(const j of workerData)parentPort.postMessage({...j,...m.van(j)});return}
const a2=process.argv[2]||'1-10',MAP=a2.includes('-')?(([x,y])=>Array.from({length:y-x+1},(_,i)=>x+i))(a2.split('-').map(Number)):a2.split(',').map(Number);
const CO={vua:[390,760],nho:[375,553],to:[430,840],bang:[768,1024]},co=CO[process.argv[3]]?process.argv[3]:'vua',n=+(process.argv[4]||2),J=[];
for(const b of MAP)for(let k=0;k<n;k++)for(const c of process.argv[5]?[process.argv[5]]:['ds','xt','ps'])for(const lag of[.12,.35])for(const m of['kim','moc','thuy','hoa','tho'])J.push({c,b,lag,m,ht:process.env.HT==='0'?0:process.env.HT||'khon',seed:+(process.env.HAT||70000)+J.length,W:CO[co][0],H:CO[co][1]});
const N=Math.min(+(process.env.LUONG||5),J.length),R=[];let xong=0;const T0=Date.now();
for(let i=0;i<N;i++)new Worker(__filename,{workerData:J.filter((_,q)=>q%N===i)}).on('message',r=>R.push(r)).on('exit',()=>{if(++xong===N)in_()});
const tl=a=>a.length?Math.round(a.filter(x=>x.thang).length/a.length*100)+'%':'-',giua=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s[s.length>>1]??0},pt=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,s.length*q|0)]};
const kh=x=>x.lag<.2,vu=x=>!kh(x);
function in_(){if(process.env.LUU)require('fs').writeFileSync(process.env.LUU,JSON.stringify(R.map(({so,...x})=>x)));
 console.log(`Màn dọc ${CO[co].join('x')}, ${R.length} trận trong ${((Date.now()-T0)/1000).toFixed(0)} giây; lỗi: ${R.filter(x=>x.err).length}`,R.find(x=>x.err)?.err||'');
 const dong=(ten,a)=>{const w=a.filter(x=>x.thang),t=a.filter(x=>x.oTrum);console.log(ten.padEnd(8),'chết lúc',giua(a.filter(x=>!x.thang).map(x=>x.t|0)),'khéo',tl(a.filter(kh)).padStart(4),'vụng',tl(a.filter(vu)).padStart(4),'| thắng dài',(giua(w.map(x=>x.t))/60).toFixed(1),'phút | Tinh Anh sống',giua(a.map(x=>x.taLau[0])),giua(a.map(x=>x.taLau[1])),'giây | trùm ra',giua(t.map(x=>x.trumLuc)),'sống',giua(w.map(x=>x.trumLau)),'| thẻ',giua(w.map(x=>x.so_the)),'tầng',giua(w.map(x=>x.lv)),'| hạ',giua(w.map(x=>x.kills)),'| Ma/Tiên',(w.reduce((a,x)=>a+x.lMa,0)/(w.length||1)).toFixed(1)+'/'+(w.reduce((a,x)=>a+x.lTien,0)/(w.length||1)).toFixed(1),'| Thần Binh',Math.round(a.filter(x=>x.thoiEvo).length/a.length*100)+'% lúc',giua(a.filter(x=>x.thoiEvo).map(x=>x.thoiEvo)),'| tới trùm',Math.round(t.length/a.length*100)+'%')};
 for(const b of MAP)dong('Map '+b,R.filter(x=>x.b===b));if(MAP.length>1)dong('Cả bộ',R);
 for(const[k,L]of[['c',['ds','xt','ps']],['m',['kim','moc','thuy','hoa','tho']]])console.log(L.map(v=>{const a=R.filter(x=>x[k]===v);return v+' '+tl(a.filter(kh))+'/'+tl(a.filter(vu))}).join(' | '));
 const s=R.flatMap(x=>x.so),th=s.filter(x=>!x[2]&&!x[1]).map(x=>x[0]),dau=s.filter(x=>x[3]<20&&!x[1]).map(x=>x[0]),ch=s.filter(x=>x[1]&&!x[2]).map(x=>x[0]),h=s.filter(x=>x[2]).map(x=>x[0]);
 console.log('Số hiện lên: 20 giây đầu giữa',pt(dau,.5),'| cả trận: giữa',pt(th,.5),'cao (99%)',pt(th,.99),'| chí mạng cao (99%)',pt(ch,.99),'| Nhập Ma cao (99%)',pt(h,.99),'| to nhất',s.reduce((m,x)=>Math.max(m,x[0]),0));
 console.log('Quái thường chết sau',giua(R.map(x=>x.nhatQuai)).toFixed(1),'nhát; trúng đòn',giua(R.map(x=>x.dinh)),'lần mỗi trận; đông nhất',Math.max(...R.map(x=>x.maxEn)),'; thẻ sau khi hạ trùm:',R.reduce((a,x)=>a+x.theCuoi,0),'; tầng âm:',R.filter(x=>x.lvAm.length).length)}
