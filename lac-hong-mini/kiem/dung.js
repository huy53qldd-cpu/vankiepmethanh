// Dựng nhanh một cảnh giữa trận để chụp ảnh. Dán vào trang rồi gọi: __dung('xt','hoa',5,100)
// c nghề, m mệnh, b map, s giây trong trận (máy tự chơi, không chết). vk: vũ khí tự đặt. trum=1 thì chờ tới lúc trùm ra, trum=2 thì chờ trùm đổi hành
window.__dung=(c,m,b,s,trum,vk)=>{store.set('moDau',1);Object.assign(cfg,{c,s:'nam',m,b});napHU();reset();mode='play';show();p.max=p.hp=1e5;
 const di=n=>{for(let k=0;k<n*30;k++){if(mode==='level'){openAt=-1e9;const i=opts.findIndex(o=>o.l>5);choose(i<0?0:i)}step(1/30,true);p.hp=p.max;if(mode==='over')break}};di(s);let z=0;while(trum&&!boss&&mode!=='over'&&z++<200)di(1);if(trum)di(2);while(trum===2&&boss&&!boss.p2&&z++<300)di(.5);if(mode==='level'){openAt=-1e9;choose(0)}
 if(vk){fx.length=sh.length=0;wp={};for(const k in vk)wp[k]={l:vk[k],t:Math.random()*.4,n:0};di(1.5)}
 p.max=CL[c].hp;p.hp=p.max*.7;gear();hud();return[mode,en.length,t|0,st.an,!!boss,boss?.h,p.lk|0]};
