// Đo độ cân giữa 14 vũ khí: sát thương mỗi giây khi dùng riêng từng món, lúc mới vào trận, giữa trận và lúc trùm ra. Chạy: node lac-hong-mini/kiem/can_vu_khi.cjs
const{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
if(!isMainThread){const m=require('./may.cjs'),r=[];for(const[k,L,map]of workerData){let s=0;for(let i=1;i<=3;i++)s+=m.do1(k,L,map,20,i,375,812).dps;r.push([k,L,s/3])}parentPort.postMessage(r)}
else{const m=require('./may.cjs'),V=[];for(const[L,map]of[[1,5],[5,90],[6,150]])for(const k in m.WP)V.push([k,L,map]);const n=3,R=[];let x=0;
for(let i=0;i<n;i++)new Worker(__filename,{workerData:V.filter((_,j)=>j%n===i)}).on('message',r=>{R.push(...r);if(++x===n)for(const L of[1,5,6]){const q=R.filter(a=>a[1]===L).sort((a,b)=>b[2]-a[2]);console.log(L===6?'Thần binh':'Cấp '+L,'mạnh nhất gấp yếu nhất',(q[0][2]/q.at(-1)[2]).toFixed(2),'lần:',q.map(a=>a[0]+' '+a[2].toFixed(0)).join(', '))}})}
