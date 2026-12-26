'use strict';
/* ========== DẢI HÌNH HIỆU ỨNG ========== */
// Bảng này là bộ cũ chụp từ 3D, chỉ còn để dự phòng. Bộ vẽ tay ở hieu-ung-moi.js đè lên.
// n: số khung, c: số cột, x y: vị trí tâm hiệu ứng trong khung (0 tới 1), r: bán kính vùng đánh so với bề ngang khung
const HU={kd:{n:8,c:4,r:.437},kd3:{n:8,c:4,r:.35},rx:{n:8,c:4,r:.43},rx3:{n:10,c:5,r:.3,y:.45},gi:{n:6,c:3,x:.14},gi3:{n:8,c:4,x:.157},sd3:{n:6,c:3,r:.425,lap:1},cc:{n:6,c:3,x:.045},cc3:{n:7,c:4,x:.045},
  gt:{n:12,c:6,r:.2,y:.66,roi:4},gt3:{n:12,c:6,r:.27,y:.657,roi:4},nd3:{n:8,c:4,r:.41,chung:'kim'},no0:{n:6,c:3,r:.36},hoano:{n:10,c:5,r:.4},cu:{n:4,c:2,lap:1},cu3:{n:4,c:2,lap:1},no:{n:4,c:2,lap:1},pc:{n:4,c:2,lap:1},pl:{n:8,c:4,lap:1},ql:{n:8,c:4,lap:1},
  tia:{n:5,c:3},chet:{n:7,c:4,y:.57},len:{n:9,c:5,y:.65,chung:'kim'},set:{n:7,c:4,y:.74},trum:{n:12,c:6,y:.6,chung:'kim'}};
// Bộ vẽ tay: r bán kính, d bề dài (hoặc cao), day bề dày, đều so với bề ngang khung; ti = cao / ngang của khung.
// Thần binh chưa có hình riêng thì dùng hình cấp thường, phóng to.
if(typeof HUM!=='undefined')for(const k in HUM)HU[k]={...HUM[k],moi:1};
// Bộ mới nhất (hieu-ung-3): vẽ có khối, khói mực mềm. Món nào có thì đè lên hai bộ trên, món chưa có tờ riêng thì mượn món cùng kiểu.
if(typeof HU3!=='undefined'){for(const k in HU3)HU[k]={...HU3[k],moi:1,v3:1,hinh:k};for(const k in MUON)if(HU[MUON[k]]?.v3)HU[k]={...HU[MUON[k]]}}
const MUC='#0e0d10',bac=k=>HU[k].v3?2:HU[k].moi?1:0;
const bo=(k3,k)=>bac(k)>bac(k3)?k:k3;
const HI={};let huM='';
function napHU(){if(typeof Image==='undefined')return;huM=cfg.m;if(typeof HA!=='undefined'&&!HA['goi_'+cfg.m]){if(!HI['goi'+cfg.m]){const e=HI['goi'+cfg.m]=document.createElement('script');e.src='goi-hu-'+cfg.m+'.js';e.onload=napHU;document.head.append(e)}return}const xin=(d,n)=>{if(HI[n])return;const i=HI[n]=new Image();i.onload=()=>i.decode?.().catch(()=>{});i.src=tep(d+n)};
  for(const k in HU){const h=HU[k];if(k==='trum'&&HU.gt3.moi||k==='tia'&&HU.trung)continue;xin(h.v3?'hieu-ung-3/':h.moi?'hieu-ung-2/':'hieu-ung/',(h.hinh||k)+'_'+(h.chung||cfg.m));if(h.v3)for(const m of h.mau)xin('hieu-ung-3/',h.hinh+'_'+m)}}
const coHU=(k,m)=>{const i=HI[(HU[k].hinh||k)+'_'+(m||HU[k].chung||cfg.m)];return i&&i.complete&&i.naturalWidth?i:null};
// Vẽ một khung: q từ 0 tới 1 (hoặc thời gian nếu hiệu ứng lặp), w: bề ngang trên màn chơi
// Nhịp hiệu ứng vẽ tay: tụ nhanh, khung to nhất đứng lâu, rồi vỡ và tan.
const NHIP=[.07,.34,.54,.72,.88,9],N5=[.07,.34,.54,.74,9],NH={2:[.4,9],3:[.2,.55,9],4:[.13,.45,.72,9],5:N5,6:NHIP,7:[.05,.14,.3,.5,.68,.85,9],8:[.05,.13,.26,.42,.57,.72,.87,9]};
// Nhuộm lại một dải hình có sẵn sang màu khác (tử khí, tiên khí), làm một lần rồi nhớ
const NHUOM={};let mau2='';
const MAUTT={ma:'#6a1fe0',tien:'#5fd8b0',don:'#e0119d'};
function nhuom(k,m){if(HU[k].chung===m)return coHU(k);const s=HU[k].mau?.includes(m)&&coHU(k,m);if(s)return s;const i=coHU(k),c=MAUTT[m];if(!i)return null;const q=k+c+cfg.m;if(NHUOM[q])return NHUOM[q];const v=document.createElement('canvas');v.width=v.naturalWidth=i.naturalWidth;v.height=v.naturalHeight=i.naturalHeight;const x=v.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='color';x.fillStyle=c;x.fillRect(0,0,v.width,v.height);x.globalCompositeOperation='destination-in';x.drawImage(i,0,0);return NHUOM[q]=v}
const voi=(c,f)=>{mau2=c;f();mau2=''};
function khung(k,x,y,w,q,rot=0,a=1,sy=1,dai=1){const i=mau2?nhuom(k,mau2):coHU(k);if(!i)return false;const h=HU[k];if(h.lap)q=(q%60+60)%60;const f=h.lap===2?Math.abs(((q*15|0)%(2*h.n-2))-h.n+1):h.lap?(q*(h.n<4?16:14)|0)%h.n:h.v3?(NH[h.n]||[9]).findIndex(v=>q<v):h.moi&&h.n>4?(h.n>5?NHIP:N5).findIndex(v=>q<v):Math.min(h.n-1,Math.max(0,q*h.n|0)),s=i.naturalWidth/h.c,c=h.v3?i.naturalHeight/h.hg:h.moi?i.naturalHeight:s,ti=c/s;
  if(h.moi&&!h.lap&&(h.v3?!h.ti:!h.ti)){w*=.95+Math.min(1,q)*.09}if((h.mo||h.v3&&!h.lap)&&q>.74)a*=clamp((1-q)/.26,0,1) // nét bút nở thêm chút khi tan
  g.save();g.globalAlpha=a;g.translate(x,y);if(rot)g.rotate(rot);g.scale(dai,sy);const V=()=>g.drawImage(i,(f%h.c)*s,(f/h.c|0)*c,s,c,-w*(h.x??.5),-w*ti*(h.y??.5),w,w*ti);V();
  if(h.v3&&!h.lap&&q<.5&&a>.45&&w>150&&!giam){g.globalCompositeOperation='lighter';g.globalAlpha=a*.4*(1-q*2);V()}g.restore();return true} // lúc bung lực: chồng thêm một lớp sáng
// Hiệu ứng nở quanh tâm, bán kính nhìn thấy đúng bằng R
const no6=(k,x,y,R,q,rot,a)=>khung(k,x,y,R/(HU[k].r||.4),q,rot,a);
// Hiệu ứng bắn thẳng, chiều dài nhìn thấy đúng bằng len, bề dày xấp xỉ day
function ban(k,x,y,len,day,q,rot,a){const h=HU[k];if(!h.moi)return false;const w=len/h.d,m=h.day*(h.ti||1)*w;return khung(k,x,y,w,q,rot,a,clamp(day/m,.75,1.7))}
// Cột sáng lên cấp và mặt trống hiện trùm nằm dưới đất: vẽ trước để người và trùm đứng lên trên
const nenDat=f=>f.k==='hu'&&(f.s==='trum'&&HU.gt3.moi||f.s==='len'&&HU.len.moi);
// Vì sao, chớp trúng đòn, trùm hiện hình: mượn hình vẽ tay đã có
function hu(k,x,y,w,q,a){
  if(k==='len'&&!HU.len.v3&&HU.nd3.v3){g.save();g.translate(x,y);g.scale(1,.5);no6('nd3',0,0,w*.62,q,q*.6,a);g.restore();ban('cc',x,y+4,330,64,q,-Math.PI/2,a*.95);return}
  if(k==='trum'&&HU.nd3.v3){voi('don',()=>{g.save();g.translate(x,y);g.scale(1,.55);no6('nd3',0,0,w*.5,q,q,a);g.restore()});return no6('hoano',x,y-w*.12,w*.3,q,0,a)}
  if(k==='tia'&&HU.trung.v3)return no6('trung',x,y,w*.44,q,x%6,a);if(k==='chet'&&HU.chet.v3)return no6('chet',x,y-w*.24,w*.31,.12+q*.88,x%6,a*.9);if(HU[k].v3&&HU[k].r)return no6(k,x,y,w*.44,q,x%6,a);if(k==='tia'&&HU.trung)return khung('trung',x,y,w,q,0,a);if(k==='trum'&&HU.gt3.moi)return no6('gt3',x,y,w*.42,.17+q*.83,0,a);if(k==='len'&&HU.len.moi)return khung('len',x,y+4,w/HU.len.d,q,0,a);return khung(k,x,y,w,q,0,a)}

/* ========== ĐỒ NGHỀ VẼ ========== */
const disc=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()};
const glow=(x,y,r,c=E.primary,a=1)=>{g.globalAlpha=a;g.drawImage(glowOf(c),x-r,y-r,r*2,r*2);g.globalAlpha=1};
function hinh(im,x,y,h,rot=0,a=1,sx=1){const w=(im.naturalWidth||im.width)/(im.naturalHeight||im.height)*h;g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(rot);g.scale(sx,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
const band=(a,b,A)=>{g.beginPath();g.arc(0,0,a,-A,A);g.arc(0,0,b,A,-A,true);g.closePath()};
// Màu dành riêng cho đòn của quái, không thứ gì khác trong trận được dùng
const DON='#e0119d';
function veDon(){g.lineJoin='round';
  // Mũi tên báo quái sắp lao, dừng trước người chơi để không che mặt
  for(const e of en)if(!e.dung&&e.ds>(e.tr?.6:.42)){const r=e.r*(e.tr?1:.72),xa=Math.hypot(p.x-e.x,p.y-e.y)||1,l=Math.max(r+8,Math.min(e.tr?250:125,xa-36-34*Math.max(0,(p.y-e.y)/xa)));g.save();g.translate(e.x,e.y);g.rotate(Math.atan2(p.y-e.y,p.x-e.x));g.beginPath();g.moveTo(r*.4,-r*.42);g.lineTo(l,-r*.3);g.lineTo(l-4,-r*.72);g.lineTo(l+26,0);g.lineTo(l-4,r*.72);g.lineTo(l,r*.3);g.lineTo(r*.4,r*.42);g.closePath();g.globalAlpha=.9;g.strokeStyle='#fff';g.lineWidth=4;g.stroke();g.globalAlpha=.62;g.fillStyle=DON;g.fill();g.restore()}
  for(const q of lines)if(q.v)for(const[w,c]of[[7,'#fff'],[3.5,DON]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();if(q.a===null)g.arc(q.x,q.y,q.R,0,TAU);else{g.moveTo(q.x,q.y);g.arc(q.x,q.y,q.R,q.a-q.h,q.a+q.h);g.closePath()}g.stroke()}
  // Đạn quái: sao chổi hồng tím có lõi trắng viền đậm, không lẫn với chiêu của mình
  for(const b of eb){const a=Math.atan2(b.vy,b.vx),n=1+Math.sin(t*18+b.x)*.1;let co=false;if(HU.cu.v3){voi('don',()=>{co=khung('cu',b.x+Math.cos(a)*12,b.y+Math.sin(a)*12,46/HU.cu.d,t+b.x*.01,a,.88,1.02)})}
    if(!co){g.save();g.translate(b.x,b.y);g.rotate(a);g.beginPath();g.moveTo(17,0);g.lineTo(2,-10.5);g.lineTo(-19,0);g.lineTo(2,10.5);g.closePath();g.fillStyle=DON;g.fill();g.restore()}
    disc(b.x,b.y,11.5*n,11.5*n,'#fff');disc(b.x,b.y,9*n,9*n,DON);disc(b.x+Math.cos(a)*2,b.y+Math.sin(a)*2,4.2,4.2,'#ffe3f6')}}

// Hình thu sẵn đúng cỡ hiện trên màn, làm một lần rồi dùng lại, để cảnh đông quái không phải thu nhỏ từng con mỗi khung
const THU={};let daAm='';
// Thu sẵn hình quái của map ngay khi vào map, để con đầu tiên hiện ra không làm khựng
// Dải khung của quái, thu đúng cỡ màn rồi nhớ lại; sang: bản chớp trắng khi trúng đòn
function thuDai(im,D,w,sang){const s=w/D.co[0],k=Math.min(1,Math.ceil(s*D.w*Z*DPR/16)*16/D.w),q='d'+im+'|'+k.toFixed(3)+(sang?'f':'');if(THU[q])return THU[q];const I=IM[D.tep];if(!I?.naturalWidth)return null;const c=document.createElement('canvas');c.width=Math.round(D.w*k)*D.n;c.height=Math.round(D.h*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(I,0,0,c.width,c.height);if(sang){x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,250,235,.72)';x.fillRect(0,0,c.width,c.height)}return THU[q]=c}
function lamAm(m){const k=m.i+'|'+Z*DPR;if(daAm===k)return;if(!daAm.endsWith('|'+Z*DPR))for(const q in THU)delete THU[q];daAm=k;for(const q of m.q){const s=DL.co[q[0]];if(!s||!IM[q[0]]?.naturalWidth)continue;for(const h of[76,79,82,85,88]){const w=s[0]*h/Math.max(s[0]*.8,s[1]),D=HM.quai[q[0]]?.dai;if(D){thuDai(q[0],D,w);thuDai(q[0],D,w,1);continue}thu(q[0],IM[q[0]],w);thu('f'+q[0],flash(q[0]),w)}}}
function thu(k,im,w){const W0=im.naturalWidth||im.width,H0=im.naturalHeight||im.height,W=Math.ceil(w*Z*DPR/10)*10;if(!W0||W>=W0*.9)return im;const q=k+'|'+W;if(THU[q])return THU[q];const c=document.createElement('canvas');c.width=W;c.height=Math.max(1,Math.round(W*H0/W0));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);return THU[q]=c}

/* ========== NHÂN VẬT ========== */
// Thứ tự dáng trong tờ hình: đứng, chạy 1, chạy 2, lấy đà, ra đòn, đau, ăn mừng, xỉu
const CAO=116;
// Ba dải tám khung: chạy thường, Nhập Ma, Tiên Hóa lướt. Đứng yên và ra đòn dùng tám dáng rời.
const daiHero=()=>{const H=HM.hero[cfg.c],D=p.ht>0?H[p.tt]:H.chay;return D&&IM[D.tep]?.naturalWidth?D:null};
function veDai(D,im,f,x,y,k,lat,rot=0,sx=1,sy=1){const q=CAO*.985*k/D.cao;f=(f%D.n+D.n)%D.n|0;g.save();g.translate(x,y);if(rot)g.rotate(rot*lat);g.scale(lat*sx,sy);g.drawImage(im,f%D.c*D.w,(f/D.c|0)*D.h,D.w,D.h,-D.x*q,-D.y*q,D.w*q,D.h*q);g.restore()}
function hero(x,y,k=1,che=1){const H=HM.hero[cfg.c];
  if(!IM[H.tep]?.naturalWidth)return;const D=daiHero(),bien=p.ht>0&&!ketThuc&&!st.done;
  const w=wp[CL[cfg.c].w],da=w&&w.t<.17&&p.at<=0&&!st.done&&!p.mv&&closest(p.x,p.y,480);let d=0,ny=0,rot=0,sx=1,sy=1,lat=p.f;
  // Đang biến hình: Nhập Ma lao tới hung hãn, Tiên Hóa lơ lửng lướt đi
  if(bien&&D){g.save();g.globalAlpha=che;const im=IM[D.tep],danh=p.at>0?p.at/.3:0;if(danh)lat=p.fa||p.f;
    if(p.tt==='ma'){if(p.mv)veDai(D,im,p.run*15,x,y,k,lat,.05+danh*.16,1+danh*.08,1-danh*.04);else{const u=Math.sin(t*9);veDai(D,im,danh?3:7,x,y,k,lat,danh*.2,1+danh*.1-u*.012,1+u*.018)}}
    else{const u=Math.sin(t*2.6);disc(x,y,20-u*2,7,'rgba(15,8,5,.2)');veDai(D,im,t*7,x,y-15-u*6,k,lat,(p.mv?.09:0)+danh*.06)}g.restore();return}
  if(bien&&p.tt==='tien')ny=-13-Math.sin(t*2.6)*6;
  if(ketThuc===2){d=7}
  else if(ketThuc===1||st.done>.3){d=6;const u=Math.abs(Math.sin(t*7));ny=-u*20;sy=1+u*.06-(u<.2?.12:0);sx=2-sy}
  else if(p.dau>0){d=5;rot=-.1}
  else if(p.at>(p.mv&&D?.15:0)){d=4;lat=p.fa||p.f;const u=p.at/.3;sx=1+u*.12;sy=1-u*.07;rot=u*.05}
  else if(da){d=3;const u=1-Math.max(0,w.t)/.17;sx=1-u*.08;sy=1+u*.07;lat=p.fa||p.f}
  else if(p.mv&&D){g.save();g.globalAlpha=che;veDai(D,IM[D.tep],p.run*13,x,y,k,lat,.03);g.restore();return}
  else if(p.mv&&!bien){const u=p.run*8.5,v=Math.abs(Math.sin(u));d=1+(Math.floor(u/Math.PI)&1);ny=-v*9;sy=.95+v*.09;sx=1.04-v*.07}
  else{const u=Math.sin(t*3.2);sy=1+u*.022;sx=1-u*.018}
  const[a,b,bw,bh,nx,nd]=H.dang[d],q=CAO*k/H.cao;g.save();g.globalAlpha=che;g.translate(x,y+ny*k);g.rotate(rot*lat);g.scale(lat*sx,sy);g.drawImage(IM[H.tep],a,b,bw,bh,-nx*q,-nd*q,bw*q,bh*q);g.restore()}
// Bóng mờ kéo theo sau khi Nhập Ma: ba dáng tím ở chỗ vừa chạy qua
let VET=[];function bongMa(a){const D=daiHero();if(!D)return;const n='bong'+cfg.c;if(!NHUOM[n]){const I=IM[D.tep],c=document.createElement('canvas');c.width=I.naturalWidth;c.height=I.naturalHeight;const x=c.getContext('2d');x.drawImage(I,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#6a1fe0';x.fillRect(0,0,c.width,c.height);NHUOM[n]=c}
  const L=VET[VET.length-1];if(!L||t<L.t||t-L.t>.055){VET.push({t,x:p.x,y:p.y,f:p.run*15,l:p.f});if(VET.length>8)VET.shift()}
  if(p.mv)for(const i of[7,5,3]){const v=VET[VET.length-i];if(!v||t-v.t>.6)continue;g.globalAlpha=a*(.46-i*.05);veDai(D,NHUOM[n],v.f,p.x+(v.x-p.x)/TI,p.y+(v.y-p.y)/TI+4,1.12,v.l)}g.globalAlpha=1}
// Mặt nhân vật trên nút chọn nghề
function veMat(c,k){const H=HM.hero[k];if(H&&IM[H.tep]?.naturalWidth){const[a,b,w,h,nx]=H.dang[0],s=h*.56;c.drawImage(IM[H.tep],a+Math.max(0,Math.min(w-s,nx-s*.5)),b,s,s,2,2,140,140)}}
// Vũ khí phụ bay quanh người như pháp bảo, nảy lên khi ra chiêu
function phapBao(truoc){if(st.done||ketThuc)return;const L=Object.keys(wp).filter(k=>k!==CL[cfg.c].w&&k!=='sd'&&k!=='hn');L.forEach((k,i)=>{const a=t*1.1+i*TAU/L.length,sau=Math.sin(a)<0;if(sau===truoc)return;const w=wp[k],n=Math.max(0,1-(t-(w.da??-9))/.3),x=p.x+Math.cos(a)*58,y=p.y-46+Math.sin(a)*20+Math.sin(t*3+i*2)*4;if(w.l>5)glow(x,y,26,'#ffd98a',.55);const im=IM[(w.l>5?'t_':'w_')+k];hinh(im,x,y,(38+n*14)*Math.min(1,im.naturalHeight/im.naturalWidth*1.5),Math.sin(t*2+i)*.2+n*.5,.95)})}

/* ========== QUÁI ========== */
// Mỗi loài một kiểu đi: nhay, bay, lach (đi lạch bạch), truot
function dang(e,kieu){const u=t*8+e.ph;let y=0,r=0,sx=1,sy=1;if(kieu==='nhay'){const v=Math.abs(Math.sin(u*.62));y=-v*17;sy=.86+v*.2;sx=1.12-v*.16}else if(kieu==='bay'){y=-20+Math.sin(u*.55)*7;sx=1+Math.sin(u*2.4)*.07;r=Math.sin(u*.4)*.07}else if(kieu==='truot'){y=-6+Math.sin(u*.5)*5;sy=1+Math.sin(u*.7)*.05}else{r=Math.sin(u)*.09;y=-Math.abs(Math.sin(u))*5;sy=1+Math.sin(u*2)*.035}return[y,r,sx,sy]}
// ----- Hai trạng thái. Hiệu ứng tạm: nhuộm lại hình Gemini đã vẽ, chờ bản vẽ riêng -----
const TIM='#6a1fe0',NGOC='#5fd8b0';
// Vòng dưới đất. Nhập Ma: hố đen xoáy hút vào chân. Tiên Hóa: mặt trống tiên khí, quái trong vòng đứng im
function vongKhi(mo){const a=Math.min(1,(p.htM-p.ht)*4,p.ht*2.5);
  if(p.tt==='ma'){const u=1+Math.sin(t*7)*.05,R=112*u*TI*1.3;g.save();g.translate(p.x,p.y+2);g.scale(1,.52);g.globalAlpha=a;g.drawImage(hoDen(),-R*1.5,-R*1.5,R*3,R*3);voi('ma',()=>{if(HU.hoden)no6('hoden',0,0,R*1.25,0,-t*3.2,a);else{no6('ql',0,0,R*1.12,0,-t*5.5,.95*a);if(!giam)no6('ql',0,0,R*.66,0,-t*8+1,.8*a)}});g.restore();
    if(p.htM-p.ht<.7){const q=(p.htM-p.ht)/.7;voi('ma',()=>no6('nd3',p.x,p.y,vw*.62,.3+q*.65,q,.8*(1-q)))}}
  else{const R=SL.tienHoa.tam*a;g.save();g.translate(p.x,p.y);g.globalAlpha=.16*a;g.fillStyle='#eafff6';g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.globalAlpha=.85*a;g.strokeStyle='#eafff6';g.lineWidth=3;g.setLineDash([34,14]);g.lineDashOffset=-t*20;g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();g.restore();
    voi('tien',()=>{if(!giam)no6('nd3',p.x,p.y,R*.97,.6,t*.1,.42*a*mo);if((p.htM-p.ht)<.8)no6('nd3',p.x,p.y,R*1.15,(p.htM-p.ht)/.8,0,.9*a)})}}
let HD;function hoDen(){if(HD)return HD;HD=document.createElement('canvas');HD.width=HD.height=256;const x=HD.getContext('2d'),r=x.createRadialGradient(128,128,8,128,128,128);for(const[q,c]of[[0,'rgba(3,0,8,1)'],[.42,'rgba(6,1,18,.97)'],[.6,'rgba(58,14,140,.85)'],[.72,'rgba(122,44,255,.5)'],[1,'rgba(90,20,200,0)']])r.addColorStop(q,c);x.fillStyle=r;x.fillRect(0,0,256,256);return HD}
// Khí bốc sau lưng và trước mặt. i: thứ tự sợi khí, mỗi sợi một nhịp riêng
const soi=(i,n,cao,rong,nhanh)=>{const q=(t*nhanh+i/n)%1;return[q,p.x+Math.sin(i*2.4+t*2.2+q*4)*rong*(1-q*.55),p.y-6-q*cao]};
// Lửa tím bốc quanh người: có tờ khí riêng thì dùng, chưa có thì dựng sáu lưỡi khí nhọn
function maSau(a){glow(p.x,p.y-58,104+Math.sin(t*11)*7,TIM,.75*a);bongMa(a);
  if(HU.khima)khung('khima',p.x,p.y+12,215,t*.9,0,.95*a);else voi('ma',()=>{const n=giam?5:9;for(let i=0;i<n;i++){const q=(t*.95+i/n)%1,x=p.x+Math.sin(i*2.4)*46*(1-q*.35)+Math.sin(t*4+i*2)*7,y=p.y-8-q*132;khung('hoano',x,y,(58+q*62)/HU.hoano.r*.5,.5+q*.42,i*1.7+t*.6,Math.min(1,q*5)*.9*a)}})
  for(let i=0;i<6;i++){const[q,x,y]=soi(i,6,175,44,1);glow(x,y,30*(1-q*.6),i%2?TIM:'#17042f',(1-q)*.85*a)}}
function maTruoc(a){for(let i=0;i<4;i++){const[q,x,y]=soi(i+.5,4,120,40,1.3);glow(x,y,13*(1-q*.5),'#8d3dff',(1-q)*.6*a)}for(let i=0;i<8;i++){const q=1-(t*.9+i/8)%1,b=i*2.1+t*1.6,x=p.x+Math.cos(b)*170*q,y=p.y+Math.sin(b)*90*q;g.globalAlpha=(1-q)*a;g.strokeStyle='#b98bff';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(p.x+Math.cos(b)*170*(q+.13),p.y+Math.sin(b)*90*(q+.13));g.stroke()}g.globalAlpha=1}
// Vầng mặt trống sau lưng, sương ngọc dưới chân
function tienSau(a){glow(p.x,p.y-64,128+Math.sin(t*3)*7,'#e6fff5',.8*a);voi('tien',()=>{if(HU.an)no6('an',p.x,p.y-76,78,0,t*.35,.95*a);else no6('nd3',p.x,p.y-76,66,.4,t*.35,.95*a)});for(let i=0;i<6;i++){const[q,x,y]=soi(i,6,150,58,.32);glow(x,y,26*(1-q*.4),'#f2fffa',Math.sin(q*Math.PI)*.6*a)}}
function tienTruoc(a){voi('tien',()=>{g.save();g.translate(p.x,p.y+4);g.scale(1,.42);no6('nd3',0,0,62,.72,-t*.7,.9*a);g.restore()});for(let i=0;i<9;i++){const q=(t*.4+i/9)%1,b=i*1.9+t*.7;disc(p.x+Math.cos(b)*(34+q*46),p.y-10-q*116,2.6,2.6,`rgba(255,246,205,${Math.sin(q*Math.PI)*a})`)}}
// Mặt nhân vật trên hai nút: tím than và ngọc trắng
function veNut(){for(const[k,c]of[['ma','#7a35ff'],['tien','#bff5e2']]){const v=$(k).querySelector('canvas'),x=v.getContext('2d');x.clearRect(0,0,144,144);const D=HM.hero[cfg.c]?.[k],I=D&&IM[D.tep];if(I?.naturalWidth){const s=D.h*.47;x.drawImage(I,Math.max(0,D.x-s*.42),D.h*.02,s,s,2,2,140,140);continue}veMat(x,cfg.c);if(k==='ma'){x.globalCompositeOperation='source-atop';x.globalAlpha=.34;x.fillStyle=c;x.fillRect(0,0,144,144);x.globalAlpha=1;x.globalCompositeOperation='source-over'}}}
// Người chơi: vòng dưới chân, pháp bảo, hình
// Người và mọi thứ gắn trên người vẽ theo cỡ gốc rồi thu nhỏ quanh bàn chân (tỉ lệ ở so-lieu.json, mục tiLe)
const quanh=f=>{g.save();g.translate(p.x,p.y);g.scale(TI,TI);g.translate(-p.x,-p.y);f();g.restore()};
const nguoi=()=>quanh(nguoi1);
function nguoi1(){disc(p.x,p.y,24,9,'rgba(15,8,5,.42)');g.strokeStyle=E.primary;g.lineWidth=2.5;g.globalAlpha=.85;g.beginPath();g.ellipse(p.x,p.y,29,12,0,0,TAU);g.stroke();g.globalAlpha=1;const s=p.ht>0?Math.min(1,(p.htM-p.ht)*4,p.ht*2.5):0;if(s)(p.tt==='ma'?maSau:tienSau)(s);phapBao(false);hero(p.x,p.y+4,1+.12*s,p.inv>0&&Math.floor(t*18)%2&&!st.done?.72:1);if(s)(p.tt==='ma'?maTruoc:tienTruoc)(s);phapBao(true)}
// Con nào chưa có dải khung (trùm, map 10) thì uốn hình theo lát ngang: chân bám đất, thân và đầu đưa qua lại, ngực phập phồng
function uon(im,w,h,luc,nh){if(!luc||!im)return im&&g.drawImage(im,-w/2,-h,w,h);const n=16,H=im.height/n,k=h/n;for(let i=0;i<n;i++){const v=1-(i+.5)/n,dx=Math.sin(nh-v*2.6)*w*.05*luc*Math.min(1,v*1.7),rg=1+Math.sin(nh*.5+v*3)*.028*luc*v;g.drawImage(im,0,i*H,im.width,H,-w/2*rg+dx,-h+i*k-.4,w*rg,k+.8)}}
const NHIPDI={lach:7,nhay:7.5,bay:10,truot:6.5};
function veQuai(e){const Q=HM.quai[e.im],D=Q?.dai,wind=e.tr?e.ds>.6:e.ds>.42,lao=e.tr?e.ds>0&&e.ds<=.6:e.ds>0&&e.ds<=.42,sang=e.fl>0||wind&&Math.floor(t*14)%2,I=D&&thuDai(e.im,D,e.w,sang);
  disc(e.x,e.y,e.w*.32,e.w*.11,'rgba(15,8,5,.36)');if(e.tr)glow(e.x,e.y-e.h_*.45,e.h_*.75,DL.mau[e.h].primary,.5);
  let[y,r,sx,sy]=e.dung?[0,0,1,1]:dang(e,Q?.di);
  if(I&&!e.dung){y=Q.di==='bay'?y-4:Q.di==='nhay'?y*.35:0;r*=.3;sx=1+(sx-1)*.35;sy=1+(sy-1)*.35} // chân tay đã tự cử động, chỉ giữ chút nhún
  if(e.dung);else if(wind){y=0;r=-.12*e.f;sy=.86;sx=1.14}else if(lao){r=I?.06*e.f:.16*e.f;sx=1.12;sy=.93}if(e.fl>0){sx*=1.12;sy*=.88}
  g.save();g.translate(e.x+(wind?rnd(3,-3):0),e.y+5+y);g.rotate(r);g.scale(e.f*(!I&&Q?.trai?-1:1)*sx,sy);if(e.sl>0&&cfg.m==='thuy')g.globalAlpha=.85;
  if(I){const gan=!e.tr&&(e.x-p.x)**2+(e.y-p.y)**2<(e.r+26)**2&&(t*2.4+e.ph)%1<.45,u=(t*(NHIPDI[Q.di]||7)*(e.b?.55:e.tr||e.to?.75:1)*(e.sl>0?.6:1)+e.ph*3)|0,f=e.dung?(e.ph*9|0)%4:lao||gan?4:u%4,s=e.w/D.co[0],w=I.width/D.n,V=im=>g.drawImage(im,f*w,0,w,im.height,-D.x*s,-D.y*s,D.w*s,D.h*s);V(I);if(e.dung&&!sang){g.globalAlpha=.42;V(thuDai(e.im,D,e.w,1))}}
  else{uon(sang?thu('f'+e.im,flash(e.im),e.w):thu(e.im,IM[e.im],e.w),e.w,e.h_,e.dung||giam?0:lao?2:wind?.4:1,t*(e.tr?4.2:6.5)+e.ph*6);if(e.dung&&!sang){g.globalAlpha=.42;g.drawImage(thu('f'+e.im,flash(e.im),e.w),-e.w/2,-e.h_,e.w,e.h_)}}
  g.restore();if(e.dung){g.globalAlpha=.8;g.strokeStyle='#d8fff0';g.lineWidth=2;g.beginPath();g.ellipse(e.x,e.y+2,e.w*.34,e.w*.13,0,0,TAU);g.stroke();g.globalAlpha=1}
  if(e.xa&&e.cd<.55&&!e.dung){const n=1-e.cd/.55,y=e.y-e.h_*.45;glow(e.x,y,10+n*20,DON,.4+n*.6);disc(e.x,y,2+n*6,2+n*6,'#ffe3f6')}
  if(e.el){const x=e.x-34,Y=e.y-e.h_-14;g.fillStyle='#1c0f0c';g.fillRect(x-2,Y-2,72,10);g.fillStyle='#ffb02e';g.fillRect(x,Y,68*Math.max(0,e.hp/e.max),6)}}

/* ========== VẼ MỘT KHUNG HÌNH ========== */
function draw(){
  if(!st){g.fillStyle='#1c0f0c';g.fillRect(0,0,cv.width,cv.height);return}
  const m=M();lamAm(m);g.setTransform(DPR*Z,0,0,DPR*Z,0,0);let cx=p.x-vw/2,cy=p.y-vh*.52;if(shake>0&&!calm&&mode==='play'){const k=8*Math.min(1,shake*2);cx+=rnd(k,-k);cy+=rnd(k,-k)}g.translate(-cx,-cy);
  // Chiêu của mình tự mờ bớt khi quá dày, để luôn thấy đòn quái
  let day=0;for(const f of fx)if(f.k!=='p'&&f.k!=='tan')day++;const LON={arc:1,dam:1,tia:1,no:1,cot:1,loc:1,set:1};let chong=(wp.sd?.l>2)+0;for(const f of fx)if(LON[f.k]&&(f.x===undefined||(f.x-p.x)**2+(f.y-p.y)**2<(f.R||60)**2+3e4))chong++;
  const mo=clamp(1.2-day/45,.5,1)*(giam?.55:1)*(chong<3?1:Math.max(.5,1.12-chong*.1));
  const N=HM.nen[m.i],G=IM[N.tep],S=N.co,Sy=N.cao;for(let i=Math.floor(cx/S);i*S<cx+vw;i++)for(let j=Math.floor(cy/Sy);j*Sy<cy+vh;j++)g.drawImage(G,i*S,j*Sy,S+.6,Sy+.6);
  {const b=p.ht>0&&!st.done?Math.min(1,(p.htM-p.ht)*4,p.ht*2.5):0;g.fillStyle=`rgba(22,16,30,${(giam?.12:.24)+(p.tt==='ma'?.26*b:0)})`;g.fillRect(cx,cy,vw+1,vh+1);if(b&&p.tt==='tien'){g.fillStyle=`rgba(196,240,224,${.2*b})`;g.fillRect(cx,cy,vw+1,vh+1)}}
  const L=[],D=HM.do[m.i];
  for(let i=Math.floor(cx/260)-1;i*260<cx+vw+160;i++)for(let j=Math.floor(cy/260)-1;j*260<cy+vh+240;j++){const h=Math.abs(Math.sin(i*127.1+j*311.7+m.i)*43758.5453)%1,x=i*260+h*1700%200,y=j*260+h*3100%200;
    if((i%4+4)%4===1&&(j%4+4)%4===2){const o=D.moc;L.push({z:'d',im:IM[o.tep],x,y,h:o.h*TL.canh})}
    else if(h<.42){const o=D.nho[h*997%D.nho.length|0];L.push({z:'d',im:IM[o.tep],x,y,h:o.h*TL.canh*(.85+h*.7),lat:h*77%2>1})}}
  if(st.coc&&!st.done){const c=HM.do.coc;L.push({z:'d',im:IM[c.tep],x:st.coc.x,y:st.coc.y,h:c.h*TL.canh,coc:1})}
  for(const f of fx)if(f.k==='long'){const q=1-f.t/f.m;g.save();g.lineCap='round';for(const[w,c]of[[46,'rgba(255,190,60,.25)'],[20,'rgba(255,214,110,.6)'],[7,'#fff6d0']]){g.strokeStyle=c;g.lineWidth=w*Math.min(1,f.t*1.6);g.beginPath();for(let i=0;i<=40*Math.min(1,q*2.4);i++)g[i?'lineTo':'moveTo'](f.x+Math.sin(i*.42)*62,f.y+430-i*32);g.stroke()}g.restore()}
  if(p.ht>0&&!st.done)vongKhi(mo);
  for(const q of lines)if(q.v){const k=1-q.t/q.m;g.fillStyle='rgba(224,17,157,.2)';g.strokeStyle=DON;g.lineWidth=3;for(const r of[q.R,q.R*k]){g.beginPath();if(q.a===null)g.arc(q.x,q.y,r,0,TAU);else{g.moveTo(q.x,q.y);g.arc(q.x,q.y,r,q.a-q.h,q.a+q.h);g.closePath()}g.fill();if(r===q.R)g.stroke()}}
  if(wp.nd&&!st.done){const R=rAm(),to=wp.nd.l>5,n=to?'#ffd98a':E.glow;g.save();g.translate(p.x,p.y-6);g.globalAlpha=.13;g.fillStyle=n;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.globalAlpha=.7;g.strokeStyle=n;g.lineWidth=2.5;g.setLineDash([16,10]);g.lineDashOffset=-t*30;g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();g.restore();if(HU.nd3.moi)no6('nd3',p.x,p.y-6,R*.98,t*(to?1.1:.8)%1,t*.35,(to?.8:.55)*mo);else khung('nd3',p.x,p.y-6,R/.41,.25+(t*(to?1.1:.8)%1)*.7,t*.7,(to?.7:.42)*mo)}
  if(wp.sd&&!st.done&&wp.sd.l>2)no6('sd3',p.x,p.y-(HU.sd3.moi?13:10),rDao()*(HU.sd3.moi?1.12:1),t*(wp.sd.l>5?1.3:.9),HU.sd3.moi?wp.sd.a||0:-t*3,(wp.sd.l>5?.9:.5)*mo);
  for(const f of fx)if(f.k==='hn'){const a=Math.min(1,f.t);g.globalAlpha=.55*a;g.strokeStyle=E.glow;g.lineWidth=2;g.beginPath();g.ellipse(f.x,f.y,17,8,0,0,TAU);g.stroke();g.globalAlpha=1;if(f.ev)glow(f.x,f.y-18,40,E.primary,.7*a);const u=Math.abs(Math.sin(t*4+f.x));hinh(IM.w_hn,f.x,f.y-13-u*5,32,Math.sin(t*3+f.x)*.1,.95*a)}
  for(const f of fx)if(f.k==='tt'){const q=1-f.t/f.m;g.globalAlpha=.55*q;g.strokeStyle=E.glow;g.lineWidth=3;g.beginPath();g.ellipse(f.x,f.y,f.R*(1.25-q*.25),f.R*(1.25-q*.25)*.72,0,0,TAU);g.stroke();g.globalAlpha=1}
  for(const f of fx)if(nenDat(f))hu(f.s,f.theo?p.x:f.x,f.theo?p.y:f.y,f.w,1-clamp(f.t/f.m,0,1),f.a??1);
  for(const q of gems)if(Math.abs(q.x-p.x)<vw&&Math.abs(q.y-p.y)<vh){const y=q.y+Math.sin(t*4+q.x)*2;if(q.k){glow(q.x,y,30,'#ffd36a',.8);hinh(IM[q.k],q.x,y,38)}else{const c=q.v>7?'#ffb04a':q.v>1?'#ffd36a':'#7fe8ff',r=q.v>7?9:q.v>1?7:5.5;glow(q.x,y,r*2.6,c,.75);disc(q.x,y,r+1.5,r+1.5,'rgba(40,20,10,.55)');disc(q.x,y,r,r,c);disc(q.x-r*.3,y-r*.35,r*.38,r*.38,'#fff')}}
  for(const e of en)if(Math.abs(e.x-p.x)<vw/2+130&&Math.abs(e.y-p.y)<vh/2+200)L.push(e);L.push(p);L.sort((a,b)=>a.y-b.y);
  for(const e of L){
    if(e.z){const w=e.im.naturalWidth/e.im.naturalHeight*e.h,che=e.h>90&&!e.coc&&p.y<e.y&&p.y>e.y-e.h&&Math.abs(p.x-e.x)<w*.5;disc(e.x,e.y-4,w*.36,8,'rgba(15,8,5,.28)');if(e.coc)glow(e.x,e.y-80,120+Math.sin(t*5)*14,'#d9381e',.55);g.save();g.globalAlpha=che?.5:1;g.translate(e.x,e.y+6);if(e.lat)g.scale(-1,1);if(!e.coc)g.transform(1,0,Math.sin(t*1.3+e.x)*.02,1,0,0);g.drawImage(thu(e.im.src.slice(-40),e.im,w),-w/2,-e.h,w,e.h);g.restore();continue}
    if(e===p){if(!ketThuc&&!st.done)continue;nguoi();continue}
    veQuai(e)}
  if(wp.sd&&!st.done){const R=rDao(),n=nDao(),to=wp.sd.l>5;for(let i=0;i<n;i++){const a=(wp.sd.a||0)+i*TAU/n,x=p.x+Math.cos(a)*R,y=p.y-14+Math.sin(a)*R;g.strokeStyle=E.primary;g.lineCap='round';for(const[q,b,c]of[[8,.85,MUC],[5,1,E.primary],[2,1,'#fff']]){g.lineWidth=q;g.globalAlpha=b*mo;g.strokeStyle=c;g.beginPath();g.arc(p.x,p.y-14,R,a-Math.min(.6,TAU/n*.6)*(q<5?.7:1),a);g.stroke()}g.globalAlpha=1;hinh(IM[to?'t_sd':'w_sd'],x,y,to?58:48,a+Math.PI)}}
  for(const b of sh){const a=Math.atan2(b.vy,b.vx);
    if(b.k==='ten'){if(!khung(b.src==='no'?'no':'cu',b.x+(HU.cu.v3?Math.cos(a)*14:0),b.y+(HU.cu.v3?Math.sin(a)*14:0),b.src==='no'?(HU.no.moi?TL.dan*.8/HU.no.d:112):HU.cu.moi?TL.dan/HU.cu.d:150,t+b.x*.01,a,.98)){g.strokeStyle=E.primary;g.lineWidth=7;g.beginPath();g.moveTo(b.x-Math.cos(a)*46,b.y-Math.sin(a)*46);g.lineTo(b.x,b.y);g.stroke()}}
    else if(b.k==='kim'){khung('pc',b.x,b.y,TL.dan*.62/HU.pc.d,t+b.y,a,.95);if(wp.pc?.l>5)hinh(IM.t_pc,b.x,b.y,26,a+Math.PI/2)}
    else if(b.k==='luan'){if(HU.pl.moi)no6('pl',b.x,b.y,b.r*2.2,t,b.t*9,.98);else khung('pl',b.x,b.y,b.r*6.4,t,a,.8*mo);hinh(IM[b.evo?'t_pl':'w_pl'],b.x,b.y,b.r*2.7,b.t*18)}
    else if(b.k==='quat'){if(HU.ql.moi)no6('ql',b.x,b.y,b.evo?44:36,t,b.t*13,.95);else khung('ql',b.x,b.y,108,t+b.vx,a,.85*mo);hinh(IM[b.evo?'t_ql':'w_ql'],b.x,b.y,34,b.t*16)}
    else{const to=b.k!=='chim',lat=Math.cos(a)<0?-1:1;khung('cu3',b.x,b.y,(to?200:64)/HU.cu3.d,t+b.y*.01,a,to?1:.95,lat*(HU.cu3.n<2?1+Math.sin(t*16+b.y*.02)*.13:1))}}
  for(const f of fx){const q=clamp(f.t/f.m,0,1),u=1-q;
    if(f.k==='p')disc(f.x,f.y,f.r*q,f.r*q,f.c);
    else if(nenDat(f));
    else if(f.k==='hu')hu(f.s,f.theo?p.x:f.x,f.theo?p.y:f.y,f.w,u,f.a??1);
    else if(f.k==='tan'){const D=HM.quai[f.im]?.dai,I=D&&thuDai(f.im,D,f.w,1);if(I){const s=f.w/D.co[0],w=I.width/D.n;g.save();g.globalAlpha=q*.85;g.translate(f.x,f.y);g.scale((f.f||1)*(1+u*.5),1-u*.6);g.drawImage(I,0,0,w,I.height,-D.x*s,-D.y*s,D.w*s,D.h*s);g.restore();continue}g.save();g.globalAlpha=q*.8;g.translate(f.x,f.y);g.scale((f.f||1)*(HM.quai[f.im]?.trai?-1:1)*(1+u*.5),1-u*.6);g.drawImage(flash(f.im),-f.w/2,-f.h,f.w,f.h);g.restore()}
    else if(f.k==='arc'){const s=f.src==='rx'?'rx':f.evo?bo('kd3','kd'):'kd';if(!khung(s,p.x,p.y-13,f.R*1.06/HU[s].r,u,f.a,mo,f.s)){g.save();g.translate(p.x,p.y-22);g.rotate(f.a);g.globalAlpha=q;g.fillStyle=E.primary;band(f.R,f.R*.7,f.h);g.fill();g.restore()}if(f.src!==CL[cfg.c].w||f.evo){const b=f.a+f.s*f.h*(1-q*2);hinh(IM[f.im],p.x+Math.cos(b)*f.R*.62,p.y-13+Math.sin(b)*f.R*.62,f.R*.46,b+Math.PI/2,Math.min(1,q*2))}}
    else if(f.k==='dam'){const k=Math.sin(Math.min(1,q*1.15)*Math.PI);{const s=f.evo?bo('gi3','gi'):'gi';if(!ban(s,f.x,f.y,f.len*(f.evo?1.12:1.05),f.evo?112:80,u,f.a,mo))khung(s,f.x,f.y,f.len*(f.evo?1.5:1.3),u,f.a,mo)}g.save();g.translate(f.x,f.y);g.rotate(f.a+Math.PI/2);g.globalAlpha=Math.min(1,k*2);const im=IM[f.im],h=f.len*.62,w=im.naturalWidth/im.naturalHeight*h;g.drawImage(im,-w/2,-h*(.4+k*.85),w,h);g.restore()}
    else if(f.k==='tia'){const s=f.evo?bo('cc3','cc'):'cc';if(!ban(s,f.x,f.y,f.len*1.02,f.w*(f.evo?1.9:1.7),u,f.a,mo)&&!khung(s,f.x,f.y,f.len/.93,u,f.a,mo,clamp(f.w/(f.evo?46:34),.8,2))){g.save();g.translate(f.x,f.y);g.rotate(f.a);g.globalAlpha=q;g.fillStyle=E.primary;g.fillRect(0,-f.w/2,f.len,f.w);g.restore()}}
    else if(f.k==='cat'){g.save();g.translate(f.x,f.y);g.rotate(f.a);const w=f.w*q*q;g.globalAlpha=.6;g.fillStyle='#0b0709';g.fillRect(0,-w*.8,f.len,w*1.6);g.globalAlpha=1;g.fillStyle='#fff';g.fillRect(0,-w*.24,f.len,w*.48);g.restore()}
    else if(f.k==='banh')hinh(IM[f.im],p.x,p.y-15,72,(1-q)*3,q);
    else if(f.k==='no'){const s=f.src==='rx'?bo('rx3','gt'):f.src==='gt'?(f.R>95?bo('gt3','gt'):'gt'):f.src==='hn'||f.src==='coc2'?'hoano':'no0',v=f.src==='gt'?(HU[s].moi?.08+u*.92:.34+u*.66):f.src==='rx'&&!HU.rx3.moi?.12+u*.88:u;if(!khung(s,f.x,f.y,f.R*1.05/HU[s].r,v,0,mo)){g.globalAlpha=q*.7;disc(f.x,f.y,f.R*(1.08-q*.35),f.R*(1.08-q*.35)*.86,E.primary);g.globalAlpha=1}}
    else if(f.k==='no2'){if(HU.hoano.v3&&f.a==null)voi('don',()=>no6('hoano',f.x,f.y,f.R*1.02,u,0,.9));g.save();g.translate(f.x,f.y);g.globalAlpha=q*.7;g.fillStyle=DON;g.beginPath();const R=f.R*(1.08-q*.35);if(f.a==null)g.arc(0,0,R,0,TAU);else{g.moveTo(0,0);g.arc(0,0,R,f.a-f.h,f.a+f.h);g.closePath()}g.fill();g.globalAlpha=q;g.strokeStyle='#ffd3f0';g.lineWidth=7*q;g.stroke();g.restore()}
    else if(f.k==='tt'){const s=f.R>95?bo('gt3','gt'):'gt';if(f.t<.3){if(HU.cu.v3){const k=f.t/.3,x=f.x+k*250,y=f.y-k*420,R=Math.max(34,f.R*.62);if(HU.roi)no6('roi',x,y,R*1.3,0,0,1);else{glow(x,y,R*1.5,E.primary,.9);khung('cu',x-R*.7,y+R*1.1,R*5.2,t*1.3+f.x,2.1,1,1.7);glow(x,y,R*.8,'#fff3d0',.95)}}else if(HU[s].moi){const w=f.R*1.35/HU[s].r,o=HU[s].roi;khung(s,f.x+f.t*980*(o[2]??.63)-o[0]*w,f.y+f.t*980*(o[3]??-.77)-o[1]*w,w,0)}else if(!khung(s,f.x,f.y,f.R*1.05/HU[s].r,(1-f.t/.3)*.33,0,1)){glow(f.x+f.t*400,f.y-f.t*900,f.R*.6,E.primary);disc(f.x+f.t*400,f.y-f.t*900,f.R*.3,f.R*.3,E.glow)}}}
    else if(f.k==='cot'&&HU[bo('gi3','gi')].moi){const v=Math.min(1,u*2.4),A=Math.min(1,q*3);ban(bo('gi3','gi'),f.x,f.y-300,300*v+12,84,u,Math.PI/2,A*mo);hinh(IM.t_gi,f.x,f.y-90-Math.max(0,q-.45)*900,190,Math.PI,A)}
    else if(f.k==='cot'){g.globalAlpha=Math.sin(q*Math.PI);g.fillStyle=E.primary;g.fillRect(f.x-34,f.y-620,68,620);g.fillStyle='#fff';g.fillRect(f.x-13,f.y-620,26,620);g.globalAlpha=1;hinh(IM.t_gi,f.x,f.y-90-Math.max(0,q-.45)*900,210,Math.PI)}
    else if(f.k==='song'){if(f.t<f.m)HU.nd3.moi?khung('nd3',f.x,f.y-8,f.R*(.35+u*.7)/HU.nd3.r,.1+u*.9,u,.95*mo):khung('nd3',f.x,f.y-8,f.R/.41,.25+u*.75,0,.9*mo)}
    else if(f.k==='loc'){const a=Math.min(1,f.t*2);if(HU.sd3.moi)for(let i=0;i<4;i++)no6('sd3',f.x+Math.sin(t*5+i)*8,f.y-i*34,f.R*(.55+i*.17),t+i*.13,t*(6-i),(.95-i*.12)*a*mo);else khung('sd3',f.x,f.y,f.R*2.1,t*1.6,-t*5,.6*a*mo);for(let i=0;i<22;i++){const v=(i*.0454+t*.55)%1,b=i*2.4+t*8,R=f.R*(.15+v);glow(f.x+Math.cos(b)*R,f.y-v*95+Math.sin(b)*R*.5,15,i%3?E.primary:'#b9a6ff',a*(1-v*.5))}hinh(IM.t_ql,f.x,f.y-45,82,t*9,a)}
    else if(f.k==='sao'){const R=f.R*(f.t>.3?1:f.t/.3);g.strokeStyle=E.glow;g.lineWidth=2;g.globalAlpha=.7;g.beginPath();const P=[];for(let i=0;i<9;i++){const b=i*TAU/9*4+t;P.push([f.x+Math.cos(b)*R,f.y-20+Math.sin(b)*R*.85,b]);g[i?'lineTo':'moveTo'](P[i][0],P[i][1])}g.closePath();g.stroke();g.globalAlpha=1;for(const a of P){glow(a[0],a[1],16);hinh(IM.t_pc,a[0],a[1],38,a[2]-Math.PI/2)}}
    else if(f.k==='set'){g.lineCap=g.lineJoin='round';for(const[w,c,a]of[[17,E.primary,.35],[10,MUC,.7],[6,E.primary,1],[2.6,'#fffbe6',1]]){g.globalAlpha=a*q;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...f.P[0]);for(let i=1;i<f.P.length;i++){const[A,B]=f.P[i-1],[X,Y]=f.P[i];for(let j=1;j<4;j++){const z=Math.sin(i*37+j*91+f.P[0][0]+(t*20|0))*15;g.lineTo(A+(X-A)*j/4+z,B+(Y-B)*j/4-z*.7)}g.lineTo(X,Y)}g.stroke()}g.globalAlpha=1;for(let i=1;i<f.P.length;i++)if((HU.set.v3||HU.set.moi&&!HU.no0.v3)&&(f.evo?i<7:i===1))khung('set',f.P[i][0],f.P[i][1]+26,(f.evo?180:110)/HU.set.d,u,0,mo);else if(!HU.set.moi&&!HU.no0.v3&&f.evo&&i<6)khung('set',f.P[i][0],f.P[i][1]+20,330,u,0,mo);else khung('no0',f.P[i][0],f.P[i][1],HU.no0.moi?28/HU.no0.r:60,u,i,mo)}
    else if(f.k==='loe')hu('tia',f.x,f.y,54,u,1)}
  g.textAlign='center';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#2a130c';for(const n of nums){const z=n.hoi?1.5:1+Math.max(0,n.t-.48)*3.4;g.globalAlpha=clamp(n.t*3,0,1);g.font=`800 ${(n.cr?TL.chuChi:TL.chu)*z|0}px Be,sans-serif`;g.strokeText(n.v,n.x,n.y);g.fillStyle=n.hoi?'#7dffb0':n.cr?'#ffcf4a':'#fff';g.fillText(n.v,n.x,n.y)}g.globalAlpha=1;
  // Luật: người chơi luôn thấy mình. Vẽ người sau mọi hiệu ứng của mình, trước cảnh báo hồng tím của quái
  if(!st.done&&!ketThuc){if(chong>1)glow(p.x,p.y-24,48,'#fff3d6',Math.min(.8,.3+chong*.1));nguoi()}
  veDon();if(!ketThuc){g.fillStyle='#1c0f0c';g.fillRect(p.x-23,p.y+10,46,8);g.fillStyle=p.hp/p.max>.35?'#5fd35a':Math.floor(t*6)%2?'#fff':'#ff5a3c';g.fillRect(p.x-21,p.y+12,42*p.hp/p.max,4)}
  // Mũi tên vàng chỉ hướng Tinh Anh, ấn triện, trùm khi chúng ở ngoài màn
  if(!st.done)for(const o of[...en.filter(e=>e.tr),...gems.filter(q=>q.k==='an_trien')])if((Math.abs(o.x-p.x)>vw/2-20||Math.abs(o.y-p.y)>vh/2-20)){const a=Math.atan2(o.y-p.y,o.x-p.x),c=Math.cos(a),s=Math.sin(a),r=Math.min((vw/2-30)/Math.abs(c||.001),(s<0?vh*.52-190/Z:vh*.48-50)/Math.abs(s||.001));g.save();g.translate(p.x+Math.cos(a)*r,p.y-20+Math.sin(a)*r);g.rotate(a);g.fillStyle='#ffd36a';g.strokeStyle='#5a120a';g.lineWidth=3;g.beginPath();g.moveTo(20,0);g.lineTo(-10,-13);g.lineTo(-3,0);g.lineTo(-10,13);g.closePath();g.fill();g.stroke();g.restore()}
  if(joy.on){g.setTransform(DPR,0,0,DPR,0,0);disc(joy.x,joy.y,46,46,'rgba(255,227,163,.2)');disc(joy.x+joy.dx*46,joy.y+joy.dy*46,21,21,'rgba(255,227,163,.75)')}}
