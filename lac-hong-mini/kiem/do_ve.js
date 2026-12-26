// Đo thời gian vẽ một khung lúc đông nhất. Dán sau dung.js rồi gọi: await __do('ds','hoa',6,150)
window.__do=async(c,m,b,s)=>{const sd=Math.random;let z=7;Math.random=()=>((z=z*16807%2147483647)-1)/2147483646;const kq=[];
 for(const T of[0,'ma','tien']){DPR=2;cv.width=W*2;cv.height=H*2;__dung(c,m,b,s);await new Promise(r=>setTimeout(r,900));if(T){p.lk=100;bung(T)}
  for(let i=0;i<70;i++){joy.on=true;joy.dx=1;joy.dy=.1;step(1/60,true);p.hp=p.max;if(mode==='level'){openAt=-1e9;choose(0)}}
  for(let i=0;i<4;i++)draw();const n=12,t0=performance.now();for(let i=0;i<n;i++){draw()}g.getImageData(0,0,1,1);kq.push([T||'thường',en.length,fx.length,+((performance.now()-t0)/n).toFixed(1)])}
 Math.random=sd;mode='pause';return kq};
