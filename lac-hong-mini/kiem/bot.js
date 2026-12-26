const bot0=bot;
// Ghi mọi con số hiện lên để biết sát thương thật người chơi thấy
let SO=[],NHAT=0;{const h0=hit;hit=function(e,d,kx,ky,src,phu){if(src!=='coc'&&!e.dead&&!e.tr)NHAT++;const n=nums.length;h0(e,d,kx,ky,src,phu);if(nums.length>n&&nums[n]){const q=nums[n];SO.push([q.v,q.cr?1:0,MA()?1:0,t|0])}}}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296}}
function chon(kieu){
  if(kieu==='dau'){const i=opts.findIndex(o=>o.l>5);return opts[i>=0?i:0]}
  if(kieu==='bua')return opts[Math.random()*opts.length|0];
  const diem=o=>{if(o.l>5)return 100;if(o.k==='mau')return 0;const nw=Object.keys(wp).length;
    if(o.w){if(o.l===1)return nw<2?40:nw<4?18:5;return 30+o.l*4}
    const can=Object.keys(wp).some(w=>WP[w].p===o.k&&wp[w].l<6);if(can&&!ps[o.k])return 45;return{tv:24,bu:24,tr:20,ng:19,kh:19,dg:18,at:14,pt:12,qb:8}[o.k]||10};
  const s=[...opts].sort((a,b)=>diem(b)-diem(a));return kieu==='phoi'?s[0]:s[s.length-1]}
// b: map số mấy. ht: 'khon' chọn theo tình thế (máu dưới 45% thì Tiên Hóa, không thì Nhập Ma khi đông hoặc có trùm; người vụng bấm trễ 2 giây và một nửa số lần chọn bừa),
// 'ma' chỉ Nhập Ma, 'tien' chỉ Tiên Hóa khi máu dưới 60%, 'nguoc' cố tình chọn sai, 0 không bao giờ bấm
function van({c,m,b,ht='khon',lag=.12,W=390,H=760,the='dau',di='bot',seed=1,dt=1/30,max=1100}){
  Math.random=rng(seed*7919+13);SO=[];NHAT=0;innerWidth=W;innerHeight=H;size();cfg={c,s:'nam',m,b};bay=true;
  let hold=0,vec=[0,0];bot=di==='bot'?()=>{if(t<hold&&t>hold-1)return vec;hold=t+lag;return vec=bot0()}:di==='dung'?()=>[0,0]:di==='thang'?()=>[1,0]:di==='tron'?()=>[Math.cos(t*.55),Math.sin(t*.55)]:di==='lui'?()=>{const e=closest(p.x,p.y,1e9);return e?[p.x-e.x,p.y-e.y]:[0,0]}:null;
  reset();mode='play';const the_t=[],moc={ta:[],an:[]};let day=-1,an=0,boss0=null,kT=0,err=null,mat=0,php=p.hp,maxEn=0,thoiEvo=null,mauThe=0,theCuoi=0,lvAm=[];
  try{while(t<max){step(dt,true);if(en.length>maxEn)maxEn=en.length;if(p.hp<php)mat+=php-p.hp;php=p.hp;
    if(!Number.isFinite(p.x+p.y+p.hp+p.xp)){err='NaN';break}
    if(ht&&p.lk>=100){if(day<0)day=t;const yeu=p.hp<p.max*.45,vung=lag>.2;if(ht==='tien'?p.hp<p.max*.6||t-day>25:vung?t-day>2:yeu||boss||seen().length>=10||t-day>6){const dung=yeu?'tien':'ma';bung(ht==='ma'||ht==='tien'?ht:ht==='nguoc'?(yeu?'ma':'tien'):vung&&Math.random()<.5?(Math.random()<.5?'ma':'tien'):dung);day=-1}}
    for(const e of en)if(e.el&&!e.t0){e.t0=t;moc.ta.push(e)}for(const e of moc.ta)if(e.dead&&!e.t1)e.t1=t;if(boss&&!boss0){boss0=boss;boss0.t0=t;moc.lvTrum=p.lv}if(st.an>an){an=st.an;moc.an.push(+t.toFixed(0))}
    if(mode==='level'){the_t.push(+t.toFixed(1));const ti=canh_gioi(p.lv-pend);if(/ (0|-\d+)$/.test(ti))lvAm.push(ti);if(st.done)theCuoi++;if(opts.length===1&&opts[0].k==='mau')mauThe++;const o=chon(the);if(o.l>5&&thoiEvo===null)thoiEvo=+t.toFixed(1);chon1(o);php=p.hp;mode='play'}
    else if(mode==='over')break}}catch(e){err=e.stack.slice(0,400)}
  const tot=Object.values(dmgBy).reduce((a,b)=>a+b,0)||1;
  return{thang:!!win,t:+t.toFixed(1),oTrum:!!boss0,trumLuc:boss0?+boss0.t0.toFixed(0):null,trumLau:boss0?+(t-boss0.t0-(win?3.4:0)).toFixed(0):null,trumCon:boss0?Math.max(0,boss0.hp/boss0.max):1,taLau:moc.ta.map(e=>e.t1?+(e.t1-e.t0).toFixed(0):null),an:moc.an,lvTrum:moc.lvTrum,luotHT:(st.lMa||0)+(st.lTien||0),lMa:st.lMa||0,lTien:st.lTien||0,hoiT:Math.round(st.hoiT||0),dinh:st.dinh||0,so:SO.slice(),nhatQuai:kills?NHAT/kills:0,lv:p.lv,kills,mat:Math.round(mat),so_the:the_t.length,the_t,moc,maxEn,thoiEvo,mauThe,theCuoi,lvAm,err,wp:Object.fromEntries(Object.entries(wp).map(([k,w])=>[k,[w.l,(dmgBy[k]||0)/tot]])),ps:{...ps}}}
return{van,WP,PS,CL,MENH,DL,
  // Đo sát thương một vũ khí, đứng riêng, bot né như nhau
  do1(k,L,map,secs,seed,W=390,H=760){Math.random=rng(seed*104729+7);innerWidth=W;innerHeight=H;size();cfg={c:'ps',s:'nam',m:'moc',b:1};bay=true;let hold=0,vec=[0,0];bot=()=>{if(t<hold&&t>hold-1)return vec;hold=t+.12;return vec=bot0()};reset();mode='play';t=map;st.ra=st.vong=9;wp={[k]:{l:L,t:0,n:0}};p.max=p.hp=1e9;const t0=t;let z=0;while(t-t0<secs&&z++<secs*40){step(1/30,true);if(mode==='level'){pend=chest=0;mode='play'}}return{dps:(dmgBy[k]||0)/(t-t0),kills}}};
