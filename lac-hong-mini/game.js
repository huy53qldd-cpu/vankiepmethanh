'use strict';
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d',{alpha:false}),TAU=Math.PI*2;
const rnd=(a=1,b=0)=>b+Math.random()*(a-b),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ========== SỐ LIỆU CHỈNH TAY ========== */
// w: vũ khí chính (GDD 5.2) -> t: Thiên Thần Binh, k: tuyệt kỹ, p: món phụ cần có để tiến hóa
const WP={
  kd:{c:'ds',n:'Kiếm đồng',t:'Tịch Diệt',k:'Nhất Kiếm Tịch Diệt',p:'dg',u:['Chém vùng nón trước mặt','Chém đau hơn','Chém thêm một nhát sau lưng','Chém rộng hơn','Chém nhanh và đau hơn','Một vạch trắng cắt ngang cả chiến trường']},
  rx:{c:'ds',n:'Rìu xéo',t:'Tản Viên Phủ',k:'Khai Sơn',p:'tv',u:['Quét nặng 155 độ, nhịp thứ ba bổ xuống chấn địa','Quét đau hơn','Chấn địa rộng hơn','Quét rộng hơn','Quét nhanh hơn','Bổ xuống, đất nứt ra ba hướng']},
  gi:{c:'ds',n:'Giáo',t:'Đồ Thần Kích',k:'Đồ Thần',p:'kh',u:['Đâm thẳng, xuyên cả hàng quái','Đâm đau hơn','Đâm xa hơn','Đâm nhanh hơn','Đâm cả trước lẫn sau','Kích phóng lên trời, rơi xuống thành cột sáng']},
  sd:{c:'ds',n:'Song đao',t:'Nghịch Lân',k:'Nghịch Lân',p:'dg',u:['2 lưỡi đao bay vòng quanh người, chạm là chém','Thêm 1 lưỡi, chém đau hơn','Thêm 1 lưỡi, chém đau hơn','Thêm 1 lưỡi, chém đau hơn','Thêm 1 lưỡi, chém đau hơn','Tám lưỡi vảy ngược xoay tít quanh người']},
  cu:{c:'xt',n:'Cung',t:'Hồng Bàng Cung',k:'Xích Điểu Quy Tổ',p:'pt',u:['Mũi tên bay xa, xuyên nhiều con','Tên đau hơn','Thêm 1 mũi tên','Tên đau hơn, xuyên sâu hơn','Thêm 1 mũi tên','Mũi tên hóa chim lửa khổng lồ']},
  no:{c:'xt',n:'Nỏ',t:'Lạc Hồng Thần Nỗ',k:'Vạn Tiễn Lạc Hồng',p:'tr',u:['Loạt 5 mũi tên hình quạt','Thêm 1 mũi tên','Tên đau hơn','Thêm 1 mũi tên, xuyên thêm 1 con','Bắn nhanh hơn','Nghìn mũi tên thành đàn chim Lạc']},
  pc:{c:'xt',n:'Phi châm',t:'Táng Tinh Châm',k:'Quần Tinh Táng',p:'at',u:['Bắn kim liên tục vào con gần nhất','Thêm 1 đường kim, đau hơn','Thêm 1 đường kim, đau hơn','Thêm 1 đường kim, đau hơn','Thêm 1 đường kim, đau hơn','Sáu đường kim, chòm sao chín kim sụp vào mục tiêu']},
  pl:{c:'xt',n:'Phi luân',t:'Thái Sơ',k:'Thái Sơ',p:'pt',u:['Bánh xe đao nảy từ con này sang con khác','Nảy thêm 1 lần','Đau hơn','Thêm 1 bánh xe','Nảy thêm 2 lần','Ba bánh xe lớn nảy khắp nơi']},
  cc:{c:'ps',n:'Chuỗi cườm',t:'Vô Vi',k:'Lục Đạo Luân Hồi',p:'qb',u:['Luồng sáng xuyên mọi quái thẳng hàng','Luồng sáng to và mạnh hơn','Luồng sáng to và mạnh hơn','To và mạnh hơn, bắn nhanh hơn','Luồng sáng to và mạnh hơn','Bánh xe sáng bắn ra sáu luồng']},
  ql:{c:'ps',n:'Quạt lông',t:'Tinh Hà Phiến',k:'Ngân Hà Đảo Quyển',p:'bu',u:['3 quạt bay đi rồi quay về','Quạt đau hơn','Thêm 1 quạt','Quạt bay xa hơn','Thêm 1 quạt, đau hơn','Dải ngân hà cuốn thành lốc hút quái']},
  gt:{c:'ps',n:'Gậy thần',t:'Thiên Phạt Trượng',k:'Thiên Phạt',p:'ng',u:['Gọi thiên thạch rơi xuống đám quái ở xa','Vùng nổ to hơn, đau hơn','To hơn, đau hơn, thêm 1 thiên thạch','Vùng nổ to hơn, đau hơn','To hơn, đau hơn, thêm 1 thiên thạch','Trời nứt ra, thiên thạch khổng lồ giáng xuống']},
  nd:{c:'ps',n:'Đàn',t:'Nhật Di',k:'Nhật Di',p:'qb',u:['Vùng âm luôn bao quanh người, quái bước vào là mất máu','Vùng to hơn, đau hơn','Vùng to hơn, đau hơn','Vùng to hơn, đau hơn','Vùng to hơn, đau hơn','Tiếng đàn bình minh, vùng rất rộng, đẩy lùi quái và hồi máu']},
  lc:{c:'xt',n:'Lôi châu',t:'Cửu Tiêu Thần Lôi Châu',k:'Cửu Tiêu Thần Lôi',p:'tr',u:['Sét giật lan qua 4 con đứng gần nhau','Lan thêm 1 con, đau hơn','Lan thêm 1 con, đau hơn','Lan thêm 1 con, giật nhanh hơn','Lan thêm 1 con, đau hơn','Ba tia sét, mỗi tia lan 12 con']},
  hn:{c:'ps',n:'Hình nhân thế mạng',t:'Tiên Thiên Thần Ngẫu',k:'Tiên Thiên Hóa Thân',p:'bu',u:['Đặt bẫy dưới chân, quái giẫm vào thì nổ. Tối đa 2 bẫy','Vùng nổ to hơn, đau hơn','Thêm 1 bẫy, nổ to và đau hơn','Vùng nổ to hơn, đau hơn','Thêm 1 bẫy, nổ to và đau hơn','Sáu bẫy, mỗi bẫy nổ hai lần liên tiếp']}};
// Loại chiêu, ghi trên thẻ chọn để người chơi dễ phối
const LOAI={kd:'chém gần',rx:'chém gần',gi:'đâm xuyên',sd:'xoay quanh người',cu:'bắn xuyên',no:'bắn tỏa',pc:'bắn liên tục',pl:'nảy',cc:'tia xuyên',ql:'bay đi rồi về',gt:'nổ tầm xa',nd:'vùng quanh người',lc:'sét lan',hn:'bẫy'};
const PS={dg:['Dao găm','Thêm 2% tỉ lệ chí mạng và 6% sát thương'],kh:['Khiên đồng','Giảm 7% sát thương nhận vào'],tv:['Tù và','Thêm 10% sát thương'],pt:['Phi tiễn','Quái chậm đi 5%'],tr:['Trống đồng','Vùng đánh rộng thêm 8%'],at:['Áo tơi lá','Chạy nhanh hơn 7%'],qb:['Quả bầu','Hút linh khí xa hơn 35%'],bu:['Bùa','Ra chiêu nhanh hơn 7%'],ng:['Ngọc bội','Thêm 20 máu, tàn hồn Sư phụ cứu mạng một lần mỗi trận']};
const CL={ds:{n:'Đấu sĩ',w:'kd',d:'Máu dày, hút máu theo sát thương',hp:SL.nghe.ds.hp},xt:{n:'Xạ tiễn',w:'cu',d:'Quái ở xa trúng đòn đau hơn 15%',hp:SL.nghe.xt.hp},ps:{n:'Pháp sư',w:'gt',d:'Sát thương cao, linh lực đỡ bớt đòn',hp:SL.nghe.ps.hp}};
const MENH={kim:['Kim','thêm 5% chí mạng, đâm xuyên giáp quái'],moc:['Mộc','tự hồi máu'],thuy:['Thủy','đòn đánh làm quái chậm lại'],hoa:['Hỏa','đòn đánh gây bỏng thêm 15%'],tho:['Thổ','giảm 12% sát thương nhận vào']};
// Trùm lớn theo số thứ tự map; map khác thì loài đầu đàn của map lớn lên làm trùm
const TRUM={5:{im:'dong_nhan',b:'boss_dong_nhan',n:'Đồng Nhân Hộ Cọc',s:185},10:{im:'loi_an',b:'boss_dinh_tan_vien',n:'Cự Thần Lôi Ấn',s:215,lon:1},14:{im:'boss_co_loa_cu_tuong',b:'boss_co_loa',n:'Thần Cơ Cự Tượng Cổ Loa',s:185},20:{im:'boss_ngu_tinh_tran_hai',b:'boss_ngu_tinh',n:'Cự Quái Ngư Tinh',s:220,lon:1}};
// Loài làm trùm và tên riêng, khi tên trong dữ liệu không khớp con đánh gần: q con thứ mấy
const DAU_DAN={1:{q:0,n:'Hổ Thành Tinh'},2:{q:0,n:'Cua Đá Chúa'},7:{q:1}};
// Tên riêng của hai Tinh Anh (con đánh xa trước, con đánh gần sau)
const TEN_TA={1:['Ma Cây Nghìn Tuổi'],4:['Dơi Huyết Chúa'],5:['Ma Trơi Mẹ','Hắc Đầm Ngạc Vương'],7:['Bù Nhìn Trăm Tuổi'],10:[,'Khỉ Đá Đầu Đàn']};
// Tên bốn chiêu của trùm map theo hành: quét, dậm, mưa, vòng đạn
const DON_HE={kim:['Quét Vuốt Đồng','Chấn Địa','Mưa Đinh Sắt','Vòng Kim Quang'],moc:['Quật Rễ','Rễ Ngầm Trồi','Mưa Gai','Vòng Phấn Độc'],thuy:['Quét Sóng','Sóng Dậy','Mưa Thủy Lôi','Vòng Xoáy Nước'],hoa:['Quét Lửa','Đất Cháy','Mưa Than Hồng','Vòng Hỏa Châu'],tho:['Quật Đá','Dậm Đất','Mưa Đá','Vòng Cát Bay']};
// Hành sinh ra hành kế tiếp: trùm còn nửa máu thì đổi theo vòng này
const SINH={kim:'thuy',thuy:'moc',moc:'hoa',hoa:'tho',tho:'kim'};
// Câu mở màn ngắn viết riêng cho vài map (số thứ tự trong DL.gon)
const LOI_VAO={1:0,4:2,5:4,7:6,10:8};

/* ========== TẢI HÌNH ========== */
const IM={},FL={},names=[];
// Vũ khí, thần binh, đồ phụ trợ dùng bộ vẽ tay Mực và Vàng; hình khác nằm ở img/
const duong=k=>k.includes('/')?k:(/^[wts]_/.test(k)||k==='tui'?'hinh-moi/':'img/')+k;
for(const k in WP)names.push('w_'+k,'t_'+k);for(const k in PS)names.push('s_'+k);
names.push('la_ban','tui','an_trien');
for(const k in HM.quai)DL.co[k]=HM.quai[k].co;
for(const k of HM.tep)names.push(k);names.push('hinh-moi/bia');
function load(){$('tai').classList.remove('cho');let n=0;const q=Promise.all(names.map(k=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{const p=Math.round(++n/names.length*100);$('pt').textContent=p+'%';$('tai').querySelector('i').style.width=p+'%';r()};i.src=tep(duong(k));IM[k]=i})));for(const k in HM.quai)IM[k]=IM[HM.quai[k].tep];return q}
const mix=(im,fn)=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');fn(x,c);return c};
const flash=k=>FL[k]||(FL[k]=mix(IM[k],(x,c)=>{x.drawImage(IM[k],0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,250,235,.72)';x.fillRect(0,0,c.width,c.height)}));
const tint=(k,col)=>FL[k+col]||(FL[k+col]=mix(IM[k],(x,c)=>{x.drawImage(IM[k],0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height)}));
const glowOf=c=>FL['g'+c]||(FL['g'+c]=(()=>{const q=document.createElement('canvas');q.width=q.height=64;const x=q.getContext('2d'),r=x.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,c);r.addColorStop(1,c+'00');x.fillStyle=r;x.fillRect(0,0,64,64);return q})());

/* ========== TRẠNG THÁI ========== */
let W,H,Z,DPR,LE=0,mode='load',bay=false,lastO=-99,qua=0,luot=[],luotT=0,dem2=0,ketThuc=0,giam=!!store.get('giam'),netMax=2,cham=0,demK=0,p,en,sh,eb,gems,fx,nums,lines,vung,t,kills,wp,ps,shake,boss,pend,chest,cho=[],grid,vw,vh,dmgBy,st,E,frz,win;
// Tiến độ lưu trên máy. tien.m[số map] = [số lần qua, nhanh nhất (giây), hạ nhiều nhất]
const gon1=v=>Math.round(v*10)/10;
function docTien(){const q=store.get('tien');if(q&&q.m)return q;const m={},cu=store.get('best0');for(let i=1;i<=Math.min(10,cu?.s||0);i++)m[i]=[1,0,0];return{v:1,m}} // bản cũ: đã nhổ cọc nào ở Hồi 1 thì mở map đó
let tien=docTien();const moToi=()=>{let b=1;while(tien.m[b]&&b<SL.map.mo)b++;return b};
let cfg={c:'ds',s:'nam',m:'hoa',b:moToi(),...store.get('cfg2')};delete cfg.h;if(!CL[cfg.c]||!MENH[cfg.m]||!(cfg.b>=1&&cfg.b<=moToi()))cfg={c:CL[cfg.c]?cfg.c:'ds',s:'nam',m:MENH[cfg.m]?cfg.m:'hoa',b:moToi()};
const keys={},joy={on:false,x:0,y:0,dx:0,dy:0};
// Game cầm dọc: điện thoại và máy tính bảng dựng đứng thì kín màn, màn nằm ngang thì chơi trong khung dọc ở giữa
const nam=matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
function size(){const iw=innerWidth,ih=innerHeight,kin=iw<=500||iw/ih<=.8;DPR=Math.min(devicePixelRatio||1,netMax);W=kin?iw:Math.max(340,Math.round(ih*.56));H=ih;LE=(iw-W)/2;const m=$('may');m.style.setProperty('--w',W+'px');m.className=kin?'':'giua';cv.width=W*DPR;cv.height=H*DPR;Z=clamp(Math.sqrt(W*H)/900,SL.tamNhin.doc,SL.tamNhin.tren);vw=W/Z;vh=H/Z}
addEventListener('resize',()=>{size();if(nam.matches&&mode==='play'&&!bay)pause()});size();
const M=()=>DL.maps[cfg.b-1];
const canLK=l=>Math.round(SL.linhKhi.goc+l*SL.linhKhi.bac+l*l*SL.linhKhi.binh);
function reset(){ketThuc=0;const c=CL[cfg.c];p={x:0,y:0,hp:c.hp,max:c.hp,inv:0,lv:1,xp:0,need:canLK(1),f:1,up:false,mv:0,at:0,run:0,life:false,lk:0,ht:0,tt:'',fa:1,dau:0};E=DL.mau[cfg.m];en=[];sh=[];eb=[];gems=[];fx=[];nums=[];lines=[];vung=[];cho=[];t=0;kills=0;wp={};ps={};shake=0;boss=null;pend=0;qua=SL.tran.quaDau;lastO=-99;luot=[];luotT=0;chest=0;dmgBy={};frz=0;win=0;wp[c.w]={l:1,t:.4,n:0};st={hx:0,hy:1,sp:0,dot:0,bay:SL.raQuai.dau,vong:0,ra:0,an:0,anT:0,coc:null,done:0,k:1,kc:1};vao()}
// Hai trạng thái dùng chung một thanh khí: Nhập Ma để dồn sát thương, Tiên Hóa để câu giờ và hồi máu
const MA=()=>p.ht>0&&p.tt==='ma',TIEN=()=>p.ht>0&&p.tt==='tien';
// Mọi % tăng sát thương cộng chung một rổ (them), không nhân chồng nhau
const NOI=SL.noiCong,mh=k=>cfg.m===k?1:0;
const stat={cong:()=>SL.nghe[cfg.c].cong,
  them:()=>NOI.tv*(ps.tv||0)+NOI.dgThem*(ps.dg||0)+SL.nghe[cfg.c].them+SL.menh.hoa*mh('hoa')+(MA()?SL.nhapMa.them:0),
  crit:()=>Math.min(SL.satThuong.tranChi,SL.satThuong.chiGoc+NOI.dgChi*(ps.dg||0)+SL.menh.kimChi*mh('kim')),xuyen:()=>SL.menh.kimXuyen*mh('kim'),
  cd:()=>Math.max(1/(1+SL.satThuong.tranToc),1-NOI.bu*(ps.bu||0))/(MA()?SL.nhapMa.toc:1),area:()=>1+NOI.tr*(ps.tr||0),spd:()=>TL.chay*(1+NOI.at*(ps.at||0))*(MA()?SL.nhapMa.chay:1),mag:()=>84*(1+NOI.qb*(ps.qb||0)),slow:()=>1-NOI.pt*(ps.pt||0),
  giap:()=>SL.nghe[cfg.c].giap,khang:()=>SL.nghe[cfg.c].khang,giam:()=>Math.min(SL.chiuDon.tranGiam,NOI.kh*(ps.kh||0)+SL.menh.tho*mh('tho'))};
// Ngũ hành: mệnh mình khắc hành h thì đánh đau hơn, chịu nhẹ hơn; bị khắc thì ngược lại
const khac=(h=M().h,o=SL.satThuong)=>DL.khac[cfg.m]===h?o===SL.satThuong?o.khac:o.biKhac:DL.khac[h]===cfg.m?o===SL.satThuong?o.biKhac:o.khac:1;
// Trận nóng dần: 0 lúc vào, 1 khi đông nhất
const leo=()=>Math.min(1,t/SL.tran.leoThang);
const muc=()=>{const q=SL.quai,u=leo();return q.mau*(1+q.mauThem*u+q.mauThem2*u*u)*(SL.map.kho[cfg.b-1]||1)};
const satQ=v=>v*(SL.map.sat[cfg.b-1]||1);

/* ========== HUYỆT, CỌC ========== */
// Bản mini chỉ lấy câu đầu của lời dẫn: các câu sau nhắc cơ chế riêng của bản 3D
const cau1=s=>(/^[\s\S]*?[^.][.!?](?=\s)/.exec(s)||[s])[0];
function vao(){const m=M();ten('Map '+m.i+' · '+m.n.split(' · ')[0]);$('pTen').textContent='Map '+m.i+': '+m.n.split(' · ')[0];const g=DL.gon[LOI_VAO[m.i]];noi('Tàn hồn Sư phụ',g?g.vao:cau1(m.vao));const k=st.k=khac(),nay=st;st.kc=khac(m.h,SL.chiuDon);if(k!==1)setTimeout(()=>nay===st&&noi2(k>1?`Mệnh ${MENH[cfg.m][0]} khắc huyệt ${MENH[m.h][0]}: đánh đau hơn ${Math.round(k*100-100)}%`:`Huyệt ${MENH[m.h][0]} khắc mệnh ${MENH[cfg.m][0]}: đánh yếu đi ${Math.round(100-k*100)}%`),2600)}
// Quái ra sát ngoài bốn mép màn. Màn dọc thì hai bên rất gần, nên một nửa ra từ trên và dưới cho người chơi kịp thấy
const NGOAI=70;
function edge(){const a=vw/2+NGOAI,b=vh/2+NGOAI,d=Math.random()<.5?1:-1;return Math.random()<SL.quai.raTrenDuoi?[p.x+rnd(a,-a),p.y+d*b]:[p.x+d*a,p.y+rnd(b,-b)*.8]}
// Điểm ngoài mép màn, ở phía người chơi đang chạy tới (lệch tối đa 60 độ)
function truocMat(){const h=Math.atan2(st.hy,st.hx)+rnd(1.05,-1.05),c=Math.cos(h),s=Math.sin(h),k=Math.min((vw/2+NGOAI)/Math.abs(c||.001),(vh/2+NGOAI)/Math.abs(s||.001));return[p.x+c*k,p.y+s*k]}
// Điểm thứ u (0 tới 1) khi đi một vòng quanh mép màn
function vien(u){const a=vw/2+NGOAI,b=vh/2+NGOAI,L=[2*a,2*b,2*a,2*b];let q=u*4*(a+b),i=0;while(i<3&&q>L[i])q-=L[i++];return[[-a+q,-b],[a,-b+q],[a-q,b],[-a,b-q]][i].map((v,j)=>v+(j?p.y:p.x))}
// Còn trong tầm nhìn (le: nới thêm bao nhiêu)
const thay=(e,le=0)=>Math.abs(e.x-p.x)<vw/2+le&&Math.abs(e.y-p.y)<vh/2+le;
function add(im,x,y,o){const e={giap:0,khang:0,k:st.k,h:M().h,im,x,y,ph:rnd(TAU),fl:0,kx:0,ky:0,cd:rnd(3,1),sl:0,ds:0,hp:1,max:1,...o};const s=DL.co[im],k=e.s/Math.max(s[0]*.8,s[1]);e.w=s[0]*k;e.h_=s[1]*k;en.push(e);return e}
// o.xa: con đánh xa (ít, đi cuối bầy); o.to: con to đi đầu bầy; còn lại đều đánh gần
function quai(q,x,y,o={}){if(x===undefined)[x,y]=edge();const Q=SL.quai,B=SL.raQuai.to,u=leo(),hp=q[3]*muc()*(o.xa?.85:1)*(o.to?B.mau:1),A=Q.giap[q[2]?1:0];
  const e=add(q[0],x,y,{hp,max:hp,sp:(36+q[4]*16)*Q.chay*(1+.16*u)*rnd(1.1,.9)*(o.to?B.chay:1),d:satQ(Q.sat)*(1+Q.satThem*u)*(o.xa?Q.satXa:o.to?B.sat:1)*st.kc,giap:A[0],khang:A[1],xp:o.to?B.xp:1,xa:o.xa,to:o.to,cd:o.xa?rnd(2.5,1):rnd(6,1.5),r:o.to?24:TL.rQuai,s:o.to?TL.to:rnd(TL.quai[1],TL.quai[0])});return e}
// tr: kẻ lớn (Tinh Anh hoặc trùm). Máu tính theo số lần máu một con quái thường cùng lúc
const mauLon=n=>14*n*muc();
function raTinhAnh(i){const m=M(),dau=DAU_DAN[m.i]?.q||0,n=i?dau:1-dau,q=m.q[n],A=SL.tinhAnh,hp=mauLon(A.mau[i]),[x,y]=edge(),ten1=TEN_TA[m.i]?.[i]||'Tinh Anh '+q[1];
  add(q[0],x,y,{tr:1,el:1,hp,max:hp,sp:80,d:satQ(A.sat)*st.kc,giap:A.giap,khang:A.giap,r:34,s:TL.tinhAnh,ten:ten1,xaE:q[2],cd:2,nh:0});ten(ten1);sfx('chieng');noi2('Hạ Tinh Anh để lấy ấn triện')}
function raTrum(){const m=M(),b=TRUM[m.i],v=DAU_DAN[m.i],R=SL.trum,a=rnd(TAU),x=p.x+Math.cos(a)*vw*.3,y=p.y+Math.sin(a)*vh*.24,hp=mauLon(b?.lon?R.mauLon:R.mau),G=b?.lon?R.giapLon:R.giap;st.coc={x,y};
  boss=add(b?b.im:m.q[v?.q||0][0],x,y+50,{tr:1,b:1,hp,max:hp,sp:76,d:satQ(b?.lon?R.satLon:R.sat)*st.kc,kc:st.kc,giap:G,khang:G,r:b?.lon?58:52,s:b?.lon?TL.trumLon:TL.trum,ten:b?b.n:v?.n||m.e,don:b?DL.boss[b.b].don:DON_HE[m.h],cd:2.2,nh:0});
  ten(boss.ten);sfx('chieng');shake=.5}
// Còn nửa máu: trùm đổi sang hành được sinh ra
function doiHanh(e){e.p2=1;e.h=SINH[e.h];e.k=khac(e.h);const kc=khac(e.h,SL.chiuDon);e.d*=kc/e.kc;e.kc=kc;e.cd=Math.max(e.cd,1.1);noi2(`Trùm đổi sang hành ${MENH[e.h][0]}`+(e.k>1?', mệnh con khắc nó':e.k<1?', nó khắc mệnh con':''));sfx('chieng');shake=.35;fx.push({k:'hu',s:'trum',x:e.x,y:e.y,w:330,t:.9,m:.9});for(let i=0;i<18;i++)hat(e.x,e.y-60,DL.mau[e.h].primary,240)}
function nho(){const m=M(),c=st.coc;c.x=clamp(c.x,p.x-vw*.34,p.x+vw*.34);c.y=clamp(c.y,p.y-vh*.2,p.y+vh*.3);st.done=.01;p.ht=0;shake=.7;sfx('boom');sfx('chieng');fx.push({k:'long',x:c.x,y:c.y,t:2.2,m:2.2});fx.push({k:'hu',s:'trum',x:c.x,y:c.y,w:520,t:1.5,m:1.5});for(let i=0;i<40;i++)hat(c.x,c.y-rnd(150),'#ffd36a',260);for(const e of en)if(!e.b)hit(e,99999,0,0,'coc');for(const q of gems)q.go=300;eb=[];lines=[];cho=[];luot=[];st.tin=null;ten('Nhổ được cọc số '+m.i)}
// Cách ra quái, học từ hai game: Zombie Waves dồn từng bầy từ một phía, có con to đi đầu, giữa hai bầy là khoảng thở;
// Đại Hiệp Chạy Đi ép hai khối từ trên và dưới, mỗi đợt một loài. Cả hai gần như toàn quái đánh gần, con bắn xa chỉ lác đác cuối bầy.
const theo=(a,u=leo())=>a[0]+(a[1]-a[0])*u;
const nhipQuai=()=>{const R=SL.raQuai;return theo(R.co)/theo(R.bay)+1/theo(R.le)};
const conCho=()=>Math.min(SL.raQuai.tranHet,theo(SL.quai.tran))-en.length;
function dot(){const R=SL.raQuai,u=leo(),k=st.dot++,q=M().q[k%2],kep=k%R.kep===R.kep-1,n=Math.min(conCho(),Math.round(theo(R.co)*(boss?R.trumBot:1)*rnd(1.15,.85)));if(n<4)return;
  const phia=kep?[[0,-1],[0,1]]:[null];for(const P of phia){const m=Math.round(n*(kep?.6:1));let ax,ay,ox,oy;
    if(P){ax=p.x;ay=p.y+P[1]*(vh/2+NGOAI*.6);[ox,oy]=P}else{[ax,ay]=Math.random()<theo(R.don)?truocMat():edge();const l=Math.hypot(ax-p.x,ay-p.y);ox=(ax-p.x)/l;oy=(ay-p.y)/l}
    const rong=P?vw*.52:Math.sqrt(m)*R.gian*1.25,sau=P?m*R.gian*R.gian/vw*1.5:rong;
    const cho=v=>{const a=rnd(rong,-rong),b=v*sau*2;return[ax-oy*a+ox*b,ay+ox*a+oy*b]};
    for(let i=0;i<m;i++)quai(q,...cho(Math.random()));
    if(t>=R.to.tu)for(let i=0;i<(u>.6?2:1);i++)quai(q,...cho(0),{to:1});
    if(t>=R.xa.tu){let c=Math.min(R.xa.moiDot,Math.round(theo(R.xa.toiDa))-en.filter(e=>e.xa).length);const x=M().q.find(v=>v[2])||q;while(c-->0)quai(x,...cho(1),{xa:1})}}}
function spawner(dt){if(st.done){if((st.done+=dt)>3.4)win=1;return}
  const R=SL.tran,q=SL.raQuai,u=leo(),cham1=boss?q.trumCham:1;
  if((st.sp-=dt)<=0){st.sp=theo(q.le)*cham1;if(conCho()>0)quai(pick(M().q))}
  if((st.bay-=dt)<=0){st.bay=theo(q.bay)*cham1;dot()}
  if(t>=(R.vong[st.vong]??1e9)){st.vong++;const n=16+Math.round(18*u);if(!boss)for(let i=0;i<n;i++)quai(M().q[0],...vien(i/n))}
  if(t>=(R.tinhAnh[st.ra]??1e9))raTinhAnh(st.ra++);
  if(!boss&&st.an>=R.tinhAnh.length&&t>=(st.trumT=Math.max(st.anT+R.choTrum,R.trum)))raTrum();
  if(boss&&!st.no&&t>=R.cuongNo){st.no=1;boss.d*=R.cuongNoSat;noi2('Trùm nổi cuồng, đòn đau hơn 30%')}}

/* ========== TRÚNG ĐÒN ========== */
function hat(x,y,c,v=130,r=5){if(fx.length>420)return;const a=rnd(TAU),s=rnd(v,v*.3);fx.push({k:'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,t:.5,m:.5,r:rnd(r,2),c})}
// Hệ số chỉnh từng vũ khí theo cấp, cộng hợp kích khi có đủ cặp
const capHK=k=>SL.hopKich.cap.find(c=>(c[0]===k||c[1]===k)&&wp[c[0]]&&wp[c[1]]);
const he=k=>wp[k]?SL.vuKhi[k].he[wp[k].l-1]:1;
// Chiêu của Pháp sư và Lôi châu là phép (gặp Kháng phép), còn lại là vật lý (gặp Giáp)
const laPhep=k=>k==='lc'||WP[k]?.c==='ps';
// Khí: hạ quái và trúng đòn thì tích, đầy thì người chơi chọn một trong hai nút
function tichKhi(v){if(p.ht>0||p.lk>=100||st.done)return;p.lk=Math.min(100,p.lk+v);if(p.lk>=100){sfx('hoa');if(!st.mach){st.mach=1;noi2('Đầy khí: Nhập Ma đánh mạnh, Tiên Hóa hồi máu')}}}
function bung(k){if(mode!=='play'||p.lk<100||p.ht>0||st.done)return;const ma=k==='ma',S=ma?SL.nhapMa:SL.tienHoa;p.lk=0;p.tt=k;p.ht=S.keo;p.htM=S.keo;st[ma?'lMa':'lTien']=(st[ma?'lMa':'lTien']||0)+1;ten(ma?'Nhập Ma':'Tiên Hóa');sfx(k);shake=ma?.5:.12;for(let i=0;i<26;i++)hat(p.x,p.y-22,ma?pick(['#7b2cff','#2a0b52']):pick(['#e9fff6','#ffe9a8']),ma?300:200)}
// Hết trạng thái: Tiên Hóa để lại một ngụm máu
function tan(){if(p.tt!=='tien')return;const v=Math.min(p.max-p.hp,p.max*SL.tienHoa.hoi);p.hp+=v;st.hoiT=(st.hoiT||0)+v;sfx('dan');fx.push({k:'hu',s:'len',x:p.x,y:p.y,theo:1,w:260,t:.8,m:.8});nums.push({x:p.x,y:p.y-120,v:'+'+Math.round(v),t:1.1,hoi:1})}
function hit(e,d,kx,ky,src,phu){if(e.dead)return;if(src!=='coc'){const S=SL.satThuong;
    // Chiêu nặng chia thành nhiều nhát, để không có con số nào to vọt
    if(!phu&&d>S.nhat){const n=Math.ceil(d/S.nhat);d/=n;for(let i=1;i<n;i++)cho.push({e,d,src,t:i*S.cachNhat})}
    const xa=cfg.c==='xt'&&(e.x-p.x)**2+(e.y-p.y)**2>210**2?SL.nghe.xt.xa:0,cr=Math.random()<stat.crit(),G=Math.max(0,(laPhep(src)?e.khang:e.giap)-stat.xuyen());
    d*=stat.cong()/100*he(src)*(1+Math.min(S.tranThem,stat.them()+xa+(capHK(src)?SL.hopKich.them:0)))*e.k*(cr?S.chiMang:1)*100/(100+G)*rnd(1.12,.88);
    if(cfg.m==='thuy')e.sl=1;const that=Math.min(d,e.hp);dmgBy[src]=(dmgBy[src]||0)+that;if(cfg.c==='ds')p.hp=Math.min(p.max,p.hp+that*SL.nghe.ds.hutMau);if(cr&&fx.length<200)fx.push({k:'hu',s:'tia',x:e.x,y:e.y-e.h_*.45,w:62,t:.22,m:.22});else if(src!=='coc'&&fx.length<(giam?25:80)&&Math.abs(t-toe)>.035){toe=t;fx.push({k:'hu',s:'no0',x:e.x+rnd(12,-12),y:e.y-e.h_*.45,w:38,t:.18,m:.18})}if(nums.length<60)nums.push({x:e.x+rnd(phu?26:10,phu?-26:-10),y:e.y-e.h_*.8,v:Math.max(1,Math.round(d)),t:.6,cr})}
  e.hp-=d;if(!e.tr||e.fl<-.25)e.fl=.07;const kb=e.b?.04:e.el?.15:e.to?.3:SL.quai.day;e.kx+=kx*kb;e.ky+=ky*kb;if(src!=='coc')sfx('hit');if(e.hp<=0)kill(e);else if(e.b&&!e.p2&&e.hp<e.max*.5)doiHanh(e)}
function kill(e){e.dead=1;kills++;tichKhi(100/(SL.khi.giay*nhipQuai()));sfx('die');for(let i=0;i<(e.tr?34:4);i++)hat(e.x,e.y-e.h_*.4,pick([E.primary,E.glow,'#ffffff']),e.tr?320:130);if(fx.length<160)fx.push({k:'hu',s:'chet',x:e.x,y:e.y,w:e.tr?300:e.to?130:80,t:.42,m:.42});fx.push({k:'tan',im:e.im,x:e.x,y:e.y,w:e.w,h:e.h_,f:e.f,t:.28,m:.28});
  if(e.tr){const[n,v]=SL.linhKhi[e.b?'trum':'tinhAnh'];for(let i=0;i<n;i++)gems.push({x:e.x+rnd(80,-80),y:e.y+rnd(80,-80),v});if(e.b){boss=null;return nho()}if(!st.done)gems.push({x:e.x,y:e.y+14,v:0,k:'an_trien'});return}
  const r=Math.random();if(r<.01)gems.push({x:e.x,y:e.y,v:0,k:'tui'});else if(r<.013)gems.push({x:e.x,y:e.y,v:0,k:'la_ban'});else if(gems.length>220){const q=pick(gems);if(q.v)q.v+=e.xp}else gems.push({x:e.x,y:e.y,v:e.xp})}
function layAn(){st.an++;chest++;p.hp=Math.min(p.max,p.hp+p.max*SL.tran.hoiMauAn);sfx('chieng');fx.push({k:'hu',s:'len',x:p.x,y:p.y,theo:1,w:260,t:.8,m:.8});if(st.an>=SL.tran.tinhAnh.length){st.anT=t;noi2('Đủ hai ấn, kết giới vỡ, trùm sắp ra')}else noi2('Được một ấn triện, còn một ấn nữa')}
// ph: đòn phép (đạn, chiêu trùm) thì đỡ bằng Kháng phép, còn lại đỡ bằng Giáp
function hurt(d,ph){if(p.inv>0||mode!=='play'||win||st.done)return;const c=SL.chiuDon;p.hp-=Math.min(p.max*c.motDon,d*100/(100+(ph?stat.khang():stat.giap()))*(1-stat.giam()));st.dinh=(st.dinh||0)+1;p.inv=c.anToan;tichKhi(SL.khi.trungDon);p.dau=.3;shake=Math.max(shake,.22);sfx('hurt');for(let i=0;i<6;i++)hat(p.x,p.y-17,'#ff5a3c');if(p.hp<=0){if(ps.ng&&!p.life){p.life=true;p.hp=p.max*.5;p.inv=2.5;ten('Sư phụ cứu mạng!');no(p.x,p.y,230,120,'coc2');return}p.hp=0;finish(false)}}
const TL=SL.tiLe,TI=TL.nguoi/116; // TI: nhân vật nhỏ đi bao nhiêu so với cỡ gốc 116, mọi thứ gắn trên người thu theo
const C=64,gk=(x,y)=>(x+20000)*40000+(y+20000);
function index(){grid=new Map();for(const e of en){const k=gk(Math.floor(e.x/C),Math.floor(e.y/C)),a=grid.get(k);a?a.push(e):grid.set(k,[e])}}
function near(x,y,r,f){const R=r+48;for(let i=Math.floor((x-R)/C);i<=Math.floor((x+R)/C);i++)for(let j=Math.floor((y-R)/C);j<=Math.floor((y+R)/C);j++){const a=grid.get(gk(i,j));if(a)for(const e of a)if(!e.dead&&(e.x-x)**2+(e.y-y)**2<(r+e.r)**2)if(f(e)===false)return}}
function closest(x,y,max,skip){let b=null,m=max*max;for(const e of en){if(e.dead||skip&&skip.has(e)||!thay(e,40))continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<m){m=d;b=e}}return b}
const seen=()=>en.filter(e=>!e.dead&&thay(e));
const push=(e,x,y,f)=>{const a=Math.atan2(e.y-y,e.x-x);return[Math.cos(a)*f,Math.sin(a)*f]};

/* ========== VŨ KHÍ TỰ RA CHIÊU ========== */
function arc(a,R,deg,d,src,evo){R*=stat.area();const h=deg/2*Math.PI/180;fx.push({k:'arc',a,R,h,t:.42,m:.42,evo,src,s:Math.random()<.5?1:-1,im:(evo?'t_':'w_')+src});near(p.x,p.y,R,e=>{let q=Math.atan2(e.y-p.y,e.x-p.x)-a;q=Math.abs(Math.atan2(Math.sin(q),Math.cos(q)));if(q<h+.2||(e.x-p.x)**2+(e.y-p.y)**2<900)hit(e,d,...push(e,p.x,p.y,150),src)});sfx('chem')}
function line(x,y,a,len,w,d,src,kind,im){len*=stat.area();const c=Math.cos(a),s=Math.sin(a);for(const e of en){if(e.dead)continue;const dx=e.x-x,dy=e.y-e.r*.4-y,u=dx*c+dy*s;if(u>-e.r&&u<len+e.r&&Math.abs(-dx*s+dy*c)<w/2+e.r*.8)hit(e,d,c*120,s*120,src)}fx.push({k:kind,x,y,a,len,w,src,evo:wp[src]?.l>5,t:kind==='cat'?.5:.4,m:kind==='cat'?.5:.4,im})}
function no(x,y,R,d,src,q=0){R*=stat.area();if(q){vung.push({x,y,R,d,src,t:q});return}near(x,y,R,e=>hit(e,d,...push(e,x,y,170),src));fx.push({k:'no',x,y,R,src,t:.5,m:.5});for(let i=0;i<4;i++)hat(x,y,E.primary,190);sfx('boom')}
const aim=(r=520)=>{const e=closest(p.x,p.y,r);return e?Math.atan2(e.y-p.y,e.x-p.x):null};
const goi=k=>{const w=wp[k];if(!w.goi){w.goi=1;ten(WP[k].k)}};
const FIRE={
  kd(w,L){const a=aim(230);if(a===null)return .12;const d=L>5?52:15+L*6;arc(a,L>3?138:115,L>3?130:105,d,'kd',L>5);if(L>2)arc(a+Math.PI,115,105,d*.7,'kd',L>5);if(L>5&&w.n%4===0){goi('kd');const b=aim(700)??a;frz=.06;line(p.x-Math.cos(b)*700,p.y-25-Math.sin(b)*700,b,1400,70,210,'kd','cat');shake=.3}return L>4?.55:.72},
  rx(w,L){const a=aim(230);if(a===null)return .12;arc(a,L>3?155:132,155,L>5?85:22+L*8,'rx',L>5);if(w.n%3===0){const c=Math.cos(a),s=Math.sin(a);if(L>5){goi('rx');for(let j=-1;j<2;j++)for(let i=1;i<6;i++)no(p.x+Math.cos(a+j*.6)*i*78,p.y+Math.sin(a+j*.6)*i*78,62,95,'rx',i*.07);shake=.35}else no(p.x+c*95,p.y+s*95,L>2?96:74,24+L*8,'rx')}return L>4?.95:1.2},
  gi(w,L){const a=aim(290);if(a===null)return .12;const d=L>5?66:17+L*6.5,len=L>2?235:185;for(const o of L>4?[0,Math.PI]:[0])line(p.x,p.y-15,a+o,len,42,d,'gi','dam',(L>5?'t_':'w_')+'gi');if(L>5&&w.n%3===0){goi('gi');const s=seen();for(let i=0;i<4&&s.length;i++){const e=pick(s);fx.push({k:'cot',x:e.x,y:e.y,t:.6,m:.6});no(e.x,e.y,78,130,'gi',.3)}}return L>3?.58:.78},
  cu(w,L){const a=aim(560);if(a===null)return .1;const n=L>5?3:1+(L>2)+(L>4);for(let i=0;i<n;i++){const b=a+(i-(n-1)/2)*.16;dan({k:'ten',x:p.x+Math.cos(b)*20,y:p.y-24+Math.sin(b)*13,a:b,v:680,r:10,d:L>5?52:17+L*6.5,n:2+L,src:'cu',m:.95})}if(L>5&&w.n%3===0){goi('cu');dan({k:'chimlua',a,v:430,r:54,d:120,n:99,src:'cu',m:1.7});shake=.15}return .72},
  no(w,L){const a=aim(480);if(a===null)return .1;const n=5+(L>1)+(L>3);for(let i=0;i<n;i++)dan({k:'ten',a:a+(i/(n-1)-.5)*.62,v:600,r:8,d:L>5?36:9+L*3.3,n:L>3?2:1,src:'no',m:.75});if(L>5&&w.n%3===0){goi('no');for(let i=0;i<16;i++){const o=(i-7.5)*36,c=Math.cos(a),s=Math.sin(a),lui=Math.abs(i-7.5)*20+260;dan({k:'chim',x:p.x-c*lui-s*o,y:p.y-s*lui+c*o,a,v:540,r:19,d:62,n:99,src:'no',m:1.9})}}return L>4?.72:.95},
  pc(w,L){const e=closest(p.x,p.y,480);if(!e)return .1;const a=Math.atan2(e.y-e.r*.4-p.y+15,e.x-p.x),n=L>5?6:L,c=Math.cos(a),s=Math.sin(a);if(L>5&&w.n%8===0){goi('pc');fx.push({k:'sao',x:e.x,y:e.y,e,R:150*stat.area(),t:1,m:1})}for(let i=0;i<n;i++){const o=(i-(n-1)/2)*8;dan({k:'kim',x:p.x-s*o,y:p.y-15+c*o,a,v:820,r:8,d:L>5?22:11+L*1.8,n:1,src:'pc',m:.7})}return .27},
  pl(w,L){const e=closest(p.x,p.y,460);if(!e)return .1;const n=L>5?3:1+(L>3);for(let i=0;i<n;i++)dan({k:'luan',a:Math.atan2(e.y-p.y,e.x-p.x)+(i-(n-1)/2)*.7,v:560,r:L>5?26:17,d:L>5?64:17+L*5,nay:L>5?14:4+(L>1)+(L>4)*2,n:99,src:'pl',m:4,tg:e,evo:L>5});if(L>5)goi('pl');return L>5?1.5:1.15},
  cc(w,L){const a=aim(430);if(a===null)return .12;const d=L>5?62:18+L*8.5;if(L>5){goi('cc');for(let i=0;i<6;i++)line(p.x,p.y-15,a+i*TAU/6,440,58,d,'cc','tia');fx.push({k:'banh',t:.4,m:.4,im:'t_cc'})}else line(p.x,p.y-15,a,430,24+L*9,d,'cc','tia');return L>3?.85:1.08},
  ql(w,L){const a=aim(400);if(a===null)return .12;const n=3+(L>2)+(L>4);for(let i=0;i<n;i++)dan({k:'quat',a:a+(i-(n-1)/2)*.42,v:430,r:18,d:L>5?40:10+L*4,n:99,src:'ql',m:3,ve:L>3?.62:.48,evo:L>5});if(L>5&&w.n%3===0){goi('ql');const e=pick(seen());if(e)fx.push({k:'loc',x:p.x,y:p.y,vx:(e.x-p.x)*.45,vy:(e.y-p.y)*.45,R:120*stat.area(),t:2.6,m:2.6,tk:0})}return 1.25},
  gt(w,L){const s=seen();if(!s.length)return .2;const n=L>5?4:1+(L>2)+(L>4);for(let i=0;i<n;i++){const e=i?pick(s):closest(p.x,p.y,500)||pick(s);sao(e.x,e.y,L>5?88:56+L*8,L>5?96:26+L*11,.42+i*.1)}if(L>5&&w.n%3===0){goi('gt');const e=pick(s);sao(e.x,e.y,190,260,.8);shake=.2}return 1.2},
  nd(w,L){if(L<6)return 1;goi('nd');fx.push({k:'song',x:p.x,y:p.y,R:260*stat.area(),d:40,t:.5,m:.5,h:new Set()});p.hp=Math.min(p.max,p.hp+1.5);sfx('dan');return 1.4},
  lc(w,L){const s=[];let e=closest(p.x,p.y,430);if(!e)return .1;for(let j=0;j<(L>5?3:1)&&e;j++){const h=new Set(s),P=[[p.x,p.y-20]];let x=e;for(let i=0;i<(L>5?12:3+L)&&x;i++){h.add(x);P.push([x.x,x.y-x.h_*.45]);const q=x;hit(x,L>5?62:15+L*6.5,0,0,'lc');x=closest(q.x,q.y,190,h)}fx.push({k:'set',P,evo:L>5,t:.36,m:.36});s.push(e);e=closest(p.x,p.y,430,new Set(s))}if(L>5)goi('lc');sfx('set');return L>3?.95:1.15},
  hn(w,L){const c=fx.filter(f=>f.k==='hn'),M=L>5?6:2+(L>2)+(L>4);if(c.length>=M||c.some(f=>(f.x-p.x)**2+(f.y-p.y)**2<55**2))return .15;fx.push({k:'hn',x:p.x,y:p.y,R:L>5?135:82+L*8,d:L>5?130:34+L*14,ev:L>5,t:15,m:15});return L>5?.8:1.4}};
// Vùng âm và vòng đao: luôn bật, không có nhịp ra chiêu
const rAm=()=>(wp.nd.l>5?190:78+wp.nd.l*15)*stat.area(),rDao=()=>(wp.sd.l>5?128:84+wp.sd.l*6)*stat.area(),nDao=()=>wp.sd.l>5?8:1+wp.sd.l;
function luonBat(dt){
  if(wp.nd){const w=wp.nd;if((w.tk=(w.tk||0)-dt)<=0){w.tk=.5*stat.cd();near(p.x,p.y,rAm(),e=>hit(e,w.l>5?30:9+w.l*2.7,...push(e,p.x,p.y,25),'nd'))}}
  if(wp.sd){const w=wp.sd,L=w.l,R=rDao(),n=nDao();if(L>5)goi('sd');w.a=(w.a||0)+dt*(L>5?5.6:3.8)/stat.cd();for(let i=0;i<n;i++){const a=w.a+i*TAU/n;near(p.x+Math.cos(a)*R,p.y-10+Math.sin(a)*R,L>5?32:27,e=>{if((e.oc||0)<t){e.oc=t+.3;hit(e,L>5?48:11+L*4.5,...push(e,p.x,p.y,130),'sd')}})}}}
let loeN=-1,toe=0;
const dan=o=>{if(loeN!==t&&fx.length<150){loeN=t;fx.push({k:'hu',s:'no0',x:p.x+Math.cos(o.a)*22,y:p.y-17+Math.sin(o.a)*22,w:46,t:.17,m:.17})}return ban1(o)};
const ban1=o=>sh.push({x:p.x,y:p.y-15,t:0,h:new Set(),vx:Math.cos(o.a)*o.v,vy:Math.sin(o.a)*o.v,...o});
const sao=(x,y,R,d,q)=>fx.push({k:'tt',x,y,R:R*stat.area(),d,t:q,m:q});
function weapons(dt){luonBat(dt);for(const k in wp){const w=wp[k];if(k==='sd')continue;
  if((w.t-=dt)<=0){w.n++;const r=FIRE[k](w,w.l);if(r<.25)w.n--;else{w.da=t;if(k===CL[cfg.c].w){p.at=.3;const e=closest(p.x,p.y,700);if(e)p.fa=Math.sign(e.x-p.x)||p.f;if(k==='gt')fx.push({k:'hu',s:'tia',x:p.x+(p.fa||1)*29,y:p.y-28,w:64,t:.3,m:.3})}}w.t=r*(r<.25?1:stat.cd())}}}

/* ========== QUÁI, TRÙM ========== */
// tr: đạn của trùm, tiên khí không xóa được
const bong=(x,y,a,v,d,tr=0,r=9)=>eb.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,d,r,tr,t:4.5});
function canh(x,y,R,d,q,a=null,h=0){lines.push({v:1,x,y,R,d,t:q,m:q,a,h})}
function chieu(e,d,a){const B=e.b,N=e.nh++;
  if(!B){if(N%2&&e.xaE){for(let i=-2;i<3;i++)bong(e.x,e.y-30,a+i*.24,170,e.d*.7);e.cd=2.6}else if(N%2){e.ds=1.15;e.va=a;e.cd=3.2}else{canh(e.x,e.y,118,e.d*1.2,.85);e.cd=2.8}return}
  const k=N%4,nua=e.hp<e.max*.5;e.chieu=e.don[k];e.chieuT=2.4;
  if(k===0){canh(e.x,e.y,190,e.d*1.1,.85,a,1.1);e.cd=2}
  else if(k===1){canh(e.x,e.y,175,e.d*1.3,.9);e.cd=2.4;if(nua)lines.push({t:.95,f:()=>{for(let i=0;i<16;i++)bong(e.x,e.y-30,i/16*TAU,150,e.d*.7,1)}})}
  else if(k===2){for(let i=0;i<(nua?12:8);i++)lines.push({t:i*.2,f:()=>canh(p.x+rnd(110,-110),p.y+rnd(110,-110),62,e.d,.82)});e.cd=3.4}
  else{for(let v=0;v<(nua?4:3);v++)lines.push({t:v*.5,f:()=>{for(let i=0;i<14;i++)bong(e.x,e.y-30,i/14*TAU+v*.22,135,e.d*.65,1)}});e.ds=e.s>200?1.15:0;e.va=a;e.cd=3.6}}
function bot(){let x=0,y=0;const add=(ox,oy,R,f)=>{const dx=p.x-ox,dy=p.y-oy,d=Math.hypot(dx,dy)+1;if(d<R){x+=dx/d*f*(R-d)/R;y+=dy/d*f*(R-d)/R}};for(const e of en)add(e.x,e.y,e.tr?230:e.to?130:105,e.tr?4:e.to?2.2:1.5);for(const b of eb)add(b.x,b.y,80,3);for(const l of lines)if(l.v)add(l.x,l.y,l.R+40,7);let q=null,m=1e9;for(const a of gems){const d=(a.x-p.x)**2+(a.y-p.y)**2;if(d<m){m=d;q=a}}if(boss&&(!q||m>200**2))q=boss;if(q){const d=Math.hypot(q.x-p.x,q.y-p.y)+1;x+=(q.x-p.x)/d*.8;y+=(q.y-p.y)/d*.8}return[x,y]}
function step(dt,auto){
  if(frz>0){frz-=dt;return}t+=dt;let mx=0,my=0;
  if(auto)[mx,my]=bot();else{mx=(keys.d||0)-(keys.a||0);my=(keys.s||0)-(keys.w||0);if(joy.on){mx=joy.dx;my=joy.dy}}
  const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}const s=stat.spd();p.x+=mx*s*dt;p.y+=my*s*dt;p.mv=l>.08;{const k=Math.min(1,dt*1.5);st.hx+=(mx-st.hx)*k;st.hy+=(my-st.hy)*k}p.run+=dt*Math.min(1,l)*s/158;if(Math.abs(mx)>.12)p.f=Math.sign(mx);if(l>.08)p.up=my<-.55&&Math.abs(mx)<.85;
  p.inv-=dt;p.at-=dt;p.dau-=dt;if(p.ht>0&&(p.ht-=dt)<=0)tan();if(cfg.m==='moc')p.hp=Math.min(p.max,p.hp+SL.menh.mocHoi*dt);
  spawner(dt);index();const far=Math.hypot(vw,vh)/2+280,sl=stat.slow(),tien=TIEN();let lao1=0;for(const e of en)if(e.ds>0&&!e.tr)lao1++;
  for(const e of en){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.fl-=dt;e.cd-=dt;e.sl-=dt;
    if(d>far){[e.x,e.y]=edge();continue}
    if(e.dung=tien&&!e.b&&d<SL.tienHoa.tam){e.cd+=dt;e.x+=e.kx*dt;e.y+=e.ky*dt;const f=Math.exp(-7*dt);e.kx*=f;e.ky*=f;continue}
    let v=e.sp*sl*(e.sl>0?SL.menh.thuyCham:1),vx=dx/d*v,vy=dy/d*v;
    if(e.tr){if(e.ds>0){e.ds-=dt;if(e.ds<.6){vx=Math.cos(e.va)*430;vy=Math.sin(e.va)*430;if(Math.random()<.4)hat(e.x,e.y,'#c9b08a',60)}else{vx=vy=0;e.va=Math.atan2(dy,dx)}}else if(e.cd<=0&&d<430&&thay(e,10))chieu(e,d,Math.atan2(dy,dx));if(lines.some(q=>q.v&&q.x===e.x&&q.y===e.y))vx=vy=0}
    else if(e.xa){if(d<320&&thay(e,-20)){vx*=d<220?-.5:.05;vy*=d<220?-.5:.05;if(e.cd<=0){e.cd=rnd(4.2,3);if(eb.length<SL.quai.toiDaDan)bong(e.x,e.y-e.h_*.45,Math.atan2(dy-14+e.h_*.45,dx),165,e.d)}}else if(e.cd<.55)e.cd=.55}
    else if(e.ds>0){e.ds-=dt;if(e.ds<.42){vx=e.vx;vy=e.vy}else{vx=vy=0;e.vx=dx/d*300;e.vy=dy/d*300}}
    else if(e.cd<=0&&d<170){if(lao1<SL.raQuai.laoCung){lao1++;e.cd=rnd(8,5);e.ds=.85}else e.cd=rnd(1.6,.5)}
    e.x+=(vx+e.kx)*dt;e.y+=(vy+e.ky)*dt;const f=Math.exp(-7*dt);e.kx*=f;e.ky*=f;e.f=dx>0?1:-1;if(d<e.r*.75+SL.quai.cham)hurt(e.d)}
  for(const q of cho)if((q.t-=dt)<=0)hit(q.e,q.d,0,0,q.src,1);
  for(const e of en){if(e.tr)continue;const a=grid.get(gk(Math.floor(e.x/C),Math.floor(e.y/C)));if(a)for(let i=0;i<Math.min(a.length,8);i++){const o=a[i];if(o===e||o.tr)continue;const dx=e.x-o.x,dy=e.y-o.y,q=dx*dx+dy*dy,m=(e.r+o.r)*SL.raQuai.sat;if(q<m*m&&q>.01){const r=Math.sqrt(q),f=(m-r)/r*.2;e.x+=dx*f;e.y+=dy*f}}}
  if(!st.done)weapons(dt);
  for(const b of sh){b.t+=dt;if(b.t>b.m)b.dead=1;
    if(b.k==='quat'){if(b.t>b.ve){if(!b.back){b.back=1;b.h.clear()}const a=Math.atan2(p.y-15-b.y,p.x-b.x);b.vx=Math.cos(a)*560;b.vy=Math.sin(a)*560;if((p.x-b.x)**2+(p.y-15-b.y)**2<500)b.dead=1}else{b.vx*=1-.8*dt;b.vy*=1-.8*dt}}
    if(b.k==='luan'){if(!b.tg||b.tg.dead)b.tg=closest(b.x,b.y,300);if(b.tg){const a=Math.atan2(b.tg.y-b.y,b.tg.x-b.x);b.vx=Math.cos(a)*b.v;b.vy=Math.sin(a)*b.v;if((b.tg.x-b.x)**2+(b.tg.y-b.y)**2<(b.tg.r+12)**2){hit(b.tg,b.d,0,0,'pl');b.h.clear();b.h.add(b.tg);fx.push({k:'loe',x:b.x,y:b.y,t:.16,m:.16});if(--b.nay<0)b.dead=1;b.tg=closest(b.x,b.y,300,b.h)}}else if(b.t>.8)b.dead=1;b.x+=b.vx*dt;b.y+=b.vy*dt;continue}
    b.x+=b.vx*dt;b.y+=b.vy*dt;near(b.x,b.y+14,b.r,e=>{if(b.h.has(e))return;b.h.add(e);const v=Math.hypot(b.vx,b.vy)||1;hit(e,b.d,b.vx/v*110,b.vy/v*110,b.src);if(--b.n<=0){b.dead=1;return false}})}
  for(const b of eb){if(tien&&!b.tr&&(b.x-p.x)**2+(b.y-p.y)**2<SL.tienHoa.tam**2){b.t=0;hat(b.x,b.y,'#dffcf0',60);continue}b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if((b.x-p.x)**2+(b.y-p.y+14)**2<(b.r+7)**2){hurt(b.d,1);b.t=0}}
  for(const q of vung)if((q.t-=dt)<=0)no(q.x,q.y,q.R/stat.area(),q.d,q.src);
  for(const q of lines.slice()){q.t-=dt;if(q.t>0)continue;if(q.f)q.f();else{const dx=p.x-q.x,dy=p.y-q.y;let ok=Math.hypot(dx,dy)<q.R+6;if(ok&&q.a!==null){const a=Math.atan2(dy,dx)-q.a;ok=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<q.h}if(ok)hurt(q.d,1);fx.push({k:'no2',x:q.x,y:q.y,R:q.R,a:q.a,h:q.h,t:.3,m:.3});sfx('boom');shake=Math.max(shake,.1)}}
  for(const f of fx.slice()){f.t-=dt;
    if(f.k==='p'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=140*dt}
    else if(f.k==='tt'&&f.t<=0){near(f.x,f.y,f.R,e=>hit(e,f.d,...push(e,f.x,f.y,190),'gt'));fx.push({k:'no',x:f.x,y:f.y,R:f.R,src:'gt',t:.62,m:.62});for(let i=0;i<4;i++)hat(f.x,f.y,E.primary,230);sfx('boom');if(f.R>150)shake=.4}
    else if(f.k==='song'&&f.t<f.m){const R=f.R*(1-f.t/f.m);near(f.x,f.y,R,e=>{if(!f.h.has(e)){f.h.add(e);hit(e,f.d,...push(e,f.x,f.y,230),'nd')}})}
    else if(f.k==='loc'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.tk-=dt;const tk=f.tk<=0;if(tk)f.tk=.22;near(f.x,f.y,f.R*1.4,e=>{const q=push(e,f.x,f.y,-150);if(!e.tr){e.x+=q[0]*dt;e.y+=q[1]*dt}if(tk)hit(e,34,0,0,'ql')})}
    else if(f.k==='hn'){if(f.m-f.t>.4){let q=0;near(f.x,f.y,26,()=>{q=1;return false});if(q){f.dead=1;const r=f.R;no(f.x,f.y,r,f.d,'hn');if(f.ev){goi('hn');no(f.x,f.y,r*1.25,f.d*.7,'hn',.35)}}}}
    else if(f.k==='sao'){if(!f.e.dead){f.x=f.e.x;f.y=f.e.y}if(f.t<=0)no(f.x,f.y,f.R/stat.area(),175,'pc')}}
  const mg=stat.mag();for(const q of gems){const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d<mg||q.go){q.go=(q.go||140)+900*dt;const v=Math.min(q.go*dt,d);q.x+=dx/(d||1)*v;q.y+=dy/(d||1)*v;if(d<22){q.dead=1;if(q.v){gain(q.v);sfx('gem')}else if(q.k==='tui'){p.hp=Math.min(p.max,p.hp+30);noi2('Nam dược hồi 30 máu')}else if(q.k==='an_trien')layAn();else{for(const o of gems)o.go=o.go||200;noi2('La bàn hút sạch linh khí')}}}}
  for(const n of nums){n.t-=dt;n.y-=36*dt}
  const live=a=>a.filter(o=>!o.dead&&!(o.t<=0));en=en.filter(e=>!e.dead);sh=sh.filter(b=>!b.dead);eb=live(eb);fx=live(fx);nums=live(nums);vung=live(vung);lines=live(lines);cho=live(cho);gems=gems.filter(q=>!q.dead);shake=Math.max(0,shake-dt);
  if(mode!=='play')return;if(win){finish(true);return}if(!st.done&&(qua||chest||pend&&t-lastO>=SL.tran.cachThe)){lastO=t;openLevel()}}
function gain(v){p.xp+=v;while(p.xp>=p.need){p.xp-=p.need;p.lv++;p.need=canLK(p.lv);pend++}}
const canh_gioi=l=>{const c=['Dẫn Linh','Tụ Khí','Ngưng Thần','Hóa Đạo','Chân Tiên'],k=Math.min(4,(l-1)/10|0);return c[k]+' tầng '+(l-k*10)};

/* ========== LÊN TẦNG ========== */
let opts=[],openAt=0;
function options(){const Q=SL.the,o=[],ev=[],nw=Object.keys(wp).length,np=Object.keys(ps).length;
  for(const k in WP){const w=wp[k];if(w){if(w.l<5)o.push({k,w:1,l:w.l+1,q:w.l>2?Q.sapXong:Q.nang});else if(w.l===5&&ps[WP[k].p])ev.push({k,w:1,l:6})}else if(nw<4)o.push({k,w:1,l:1,q:WP[k].c===cfg.c?Q.moi:Q.moiKhacNghe})}
  for(const k in PS){const can=Object.keys(wp).some(w=>WP[w].p===k);if(ps[k]?ps[k]<5:np<5)o.push({k,l:(ps[k]||0)+1,q:can&&!ps[k]?Q.ghep:Q.phu})}
  const r=ev.slice(0,3);while(r.length<3&&o.length){let s=0;for(const q of o)s+=q.q;s*=Math.random();const i=o.findIndex(q=>(s-=q.q)<=0);r.push(o.splice(i<0?0:i,1)[0])}if(!r.length)r.push({k:'mau',l:0});return r}
function take(o){if(o.w){if(wp[o.k])wp[o.k].l=o.l;else wp[o.k]={l:1,t:.2,n:0}}else if(o.k==='mau')p.hp=Math.min(p.max,p.hp+50);else{ps[o.k]=o.l;if(o.k==='ng'){p.max+=NOI.ng;p.hp+=NOI.ng}}}
const anh=o=>tep(duong(o.w?(o.l>5?'t_':'w_')+o.k:o.k==='mau'?'tui':'s_'+o.k));
// Bảng chọn: ba ô hình, chạm để xem, bấm Chọn (hoặc chạm lại ô đang xem) để lấy
let xem=0;
const tao=(g,s,c)=>{const e=document.createElement(g);if(s)e.textContent=s;if(c)e.className=c;return e};
const anhT=(k,sang)=>{const i=new Image();i.src=tep(duong(k));i.alt='';if(!sang)i.className='mo';return i};
const cham5=n=>{const e=tao('span','','cham');for(let i=0;i<5;i++)e.append(tao('i','',i<n?'on':''));return e};
// Vũ khí mà lựa chọn này dẫn tới: món vũ khí thì là chính nó, món phụ thì là vũ khí đang cầm cần món đó
const dich=o=>o.w?o.k:o.k==='mau'?null:Object.keys(wp).find(w=>WP[w].p===o.k&&wp[w].l<6);
const hopVoi=o=>o.w&&!wp[o.k]&&SL.hopKich.cap.find(c=>c[0]===o.k&&wp[c[1]]||c[1]===o.k&&wp[c[0]]);
const capSau=o=>gop(o)?o.l+1:o.l;
function moTa(i){xem=i;const o=opts[i],q=o.w?WP[o.k]:null,h=$('ta'),v=dich(o),l=capSau(o),hk=hopVoi(o);h.textContent='';h.className=o.l>5?'evo':'';
  const a=tao('div');a.append(tao('b',q?(o.l>5?q.t:q.n):PS[o.k]?.[0]||'Nam dược'),tao('small',o.l>5?'Thiên Thần Binh':o.l===1&&l===1?(q?'Vũ khí mới':'Món phụ mới'):o.l?(o.l===1?'Mới, lên thẳng cấp ':l>o.l?'Lên thẳng cấp ':'Cấp ')+l:'Dùng ngay'));if(q)a.append(tao('small',LOAI[o.k][0].toUpperCase()+LOAI[o.k].slice(1)));
  a.append(tao('p',q?q.u[o.l-1]:PS[o.k]?.[1]||'Hồi 50 máu'));if(hk)a.append(tao('em',`Hợp kích ${hk[2]} với ${WP[hk[0]===o.k?hk[1]:hk[0]].n}`));h.append(a);
  if(v){const c=tao('div','','cay'),d=tao('div'),w=WP[v],cw=o.w?l:wp[v].l,cp=o.w?ps[w.p]||0:l,x=tao('span'),y=tao('span');x.append(anhT('w_'+v,1),cham5(cw));y.append(anhT('s_'+w.p,cp),tao('small',cp?'Đã có':PS[w.p][0]));d.append(x,tao('i','+'),y);c.append(d,tao('i','','xuong'),anhT('t_'+v,cw>5||cw>4&&cp),tao('small',w.t));h.append(c)}
  [...$('cards').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
function openLevel(){mode='level';joy.on=false;const q=qua>0,c=!q&&chest>0;if(q)qua--;else if(c)chest--;else pend--;dem2=pend>0&&SL.tran.gopThe;opts=options();openAt=performance.now();sfx('lv');$('lvL').hidden=true;$('lvT').textContent=q?'Hành trang lên đường':c?`Quà của ấn triện thứ ${st.an}`:canh_gioi(p.lv-pend);const box=$('cards');box.textContent='';
  opts.forEach((o,i)=>{const b=tao('button'),q=o.w?WP[o.k]:null,ten=q?(o.l>5?q.t:q.n):PS[o.k]?.[0]||'Nam dược';b.id='card'+i;const ren=o.l<6&&(q?ps[q.p]:dich(o)),im=new Image(),k=tao('span','','o');im.src=anh(o);im.alt='';k.append(im);b.className=o.l>5?'evo':ren?'ren':'';b.append(k);if(o.l&&o.l<6)b.append(cham5(capSau(o)));b.append(tao('b',ten));
    const nh=o.l>5?'Thần Binh':hopVoi(o)?'Hợp kích':ren?'Ghép được':o.l===1?'Mới':'';if(nh)b.append(tao('em',nh));
    let dat=1e12;b.onpointerdown=()=>dat=performance.now();b.onclick=()=>{if(dat-openAt<=400)return;if(xem===i)choose(i);else{moTa(i);sfx('gem')}};box.append(b)});moTa(0);show()}
const gop=o=>dem2&&o.k!=='mau'&&o.l<5;
function chon1(o){take(o);if(gop(o)&&pend>0){pend--;take({...o,l:o.l+1})}dem2=0;if(o.w&&o.l===1){const h=capHK(o.k);if(h)noi2(`Hợp kích ${h[2]}: ${WP[h[0]].n} + ${WP[h[1]].n}`)}}
{let dat=1e12;$('chot').onpointerdown=()=>dat=performance.now();$('chot').onclick=()=>{if(dat-openAt>400)choose(xem)}}
function choose(i){if(mode!=='level'||!opts[i]||performance.now()-openAt<350)return;chon1(opts[i]);p.inv=Math.max(p.inv,.7);fx.push({k:'hu',s:'len',x:p.x,y:p.y,theo:1,w:230,t:.7,m:.7});gear();mode='play';show()}

/* ========== GIAO DIỆN ========== */
const mmss=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');let hT,tT;
function ten(s){if(bay)return;const m=$('hoTen');m.textContent=s.replace(' · ','\n');m.style.opacity=1;clearTimeout(hT);hT=setTimeout(()=>m.style.opacity=0,1900)}
function noi(ai,s){if(bay)return;const m=$('thoai');m.querySelector('b').textContent=ai;m.querySelector('span').textContent=s;m.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>m.classList.remove('on'),6500)}
// Tin ngắn xếp hàng, tin sau không xóa tin trước
function noi2(s){if(bay)return;if(luot[luot.length-1]!==s)luot.push(s)}
function tinDi(dt){if(st.tin){if((luotT-=dt)<=0)st.tin=null}if(!st.tin&&luot.length){st.tin=luot.shift();luotT=luot.length?1.3:2.2}}
function show(){for(const k of['menu','mo','level','pause','over','bando','luu'])$(k).hidden=mode!==k;$('hud').hidden=!['play','level','pause'].includes(mode);$('hud').className=mode==='level'||mode==='pause'?'lo':''}
function gear(){[...$('gear').children].forEach((row,i)=>{row.textContent='';const s=i?ps:wp;for(const k in s){const l=i?s[k]:s[k].l,e=document.createElement('span'),m=document.createElement('em'),im=new Image();im.src=anh({k,w:!i,l});im.alt=i?PS[k][0]:WP[k].n;if(!i&&l>5)e.className='evo';m.textContent=!i&&l>5?'★':l;e.append(im,m);row.append(e)}})}
// Chỉ ghi ra trang khi giá trị đổi, để trang không phải xếp lại mỗi khung hình
const ghi=(id,v)=>{const e=$(id);if(e._v!==v)e.textContent=e._v=v},keo=(e,v)=>{v=Math.round(clamp(v,0,1)*200)/200;if(e._v!==v){e._v=v;e.style.transform=`scaleX(${v})`}};
const thanh={xp:$('xp').firstElementChild,boss:$('boss').querySelector('i')};
function hud(){keo(thanh.xp,p.xp/p.need);ghi('lv',canh_gioi(p.lv));
  ghi('gio',mmss(t));ghi('kills','Hạ '+kills);ghi('cocN',`Ấn ${st.an}/${SL.tran.tinhAnh.length}`);const tin=st.tin?'tin':'';if($('viec').className!==tin)$('viec').className=tin;
  const R=SL.tran,con=en.some(e=>e.el),sau=q=>Math.max(0,Math.ceil(q-t));
  ghi('viec',st.tin||(st.done?'Cọc đã vỡ':boss?'Hạ trùm để nhổ cọc':gems.some(q=>q.k==='an_trien')?'Nhặt ấn triện':con?'Hạ Tinh Anh, lấy ấn triện':st.an>=R.tinhAnh.length?`Trùm ra sau ${sau(st.trumT)} giây`:`Tinh Anh tới sau ${sau(R.tinhAnh[st.ra])} giây`));
  if($('boss').hidden!==!boss)$('boss').hidden=!boss;if(boss){boss.chieuT-=1/60;const s=boss.ten+(boss.chieuT>0?': '+boss.chieu:'');ghi('bossT',s);const e=$('bossH');if(e._v!==boss.h){e._v=boss.h;e.style.backgroundPosition=Object.keys(MENH).indexOf(boss.h)*25+'% 0'}keo(thanh.boss,boss.hp/boss.max)}
  // Hai nút: vòng đầy dần chung một thanh khí, đầy thì cả hai cùng sáng, đang dùng thì nút đó rút vòng lại
  const h=$('khi'),v=Math.round((p.ht>0?p.ht/p.htM:p.lk/100)*50)/50,c=st.done?'':p.ht>0?'dang '+p.tt:p.lk>=100?'day':'';if(h._v!==v){h._v=v;h.style.setProperty('--d',v)}if(h.className!==c){h.className=c;$('sac').className=p.ht>0&&!st.done?p.tt:''}}
function start(){audio();napHU();veNut();if(HM.do.rong&&!store.get('moDau'))return moDau(0);reset();mode='play';show();gear()}
function finish(ok){mode='over';ketThuc=ok?1:2;sfx(ok?'thang':'thua');draw();ket(ok);joy.on=false;const m=M(),b=m.i,cu=tien.m[b],truoc=moToi();if(ok&&!bay){tien.m[b]=[(cu?.[0]||0)+1,cu?.[1]?Math.min(cu[1],gon1(t)):gon1(t),Math.max(cu?.[2]||0,kills)];store.set('tien',tien);try{navigator.storage?.persist?.()?.catch?.(()=>{})}catch{}}
  const sau=ok&&b<SL.map.mo;$('again').disabled=$('home').disabled=true;setTimeout(()=>$('again').disabled=$('home').disabled=false,900);$('again').textContent=sau?'Map kế tiếp':'Chơi lại';$('again').onclick=()=>{if(sau){cfg.b=b+1;store.set('cfg2',cfg)}start()};
  $('ovT').textContent=ok?(b===10?'Rồng mở một mắt':b===20?'Mạch máu rồng đã thông':'Nhổ được cọc số '+b):boss?'Gục trước '+boss.ten:'Gục ở phút '+mmss(t);$('ovL').textContent=ok?(b===10?DL.het1:m.xong):boss&&boss.hp<boss.max*.3?'Trùm chỉ còn chút máu. Lần này sẽ được.':'Tông môn chỉ còn mình con. Đứng dậy, cọc vẫn đang cắm trên mình rồng.';
  $('over').style.background=`linear-gradient(rgba(15,7,5,${ok?.2:.6}),rgba(15,7,5,${ok?.7:.85})),url(${tep('hinh-moi/bia')}) 50% 20%/cover`;const top=Object.entries(dmgBy).filter(a=>WP[a[0]]).sort((a,b)=>b[1]-a[1])[0];
  $('stats').innerHTML=[['Map',b+(ok&&truoc<moToi()?', mở map '+moToi():'')],['Thời gian',mmss(t)+(ok&&cu?.[1]&&t<cu[1]?', kỷ lục':'')],['Hạ',kills+' con'],['Vũ khí mạnh nhất',top?(wp[top[0]]?.l>5?WP[top[0]].t:WP[top[0]].n):'Chưa có']].map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');$('the').textContent=ok?m.the[0]+': '+m.the[1]:'';show()}
function pause(){if(mode==='play'){mode='pause';joy.on=false;for(const k in keys)keys[k]=0;$('cong').innerHTML=Object.keys(wp).map(k=>`<span><img src="${tep(duong('w_'+k))}" alt=""><i>+</i><img src="${tep(duong('s_'+WP[k].p))}" alt=""><p><b>${WP[k].t}</b>${WP[k].n} + ${PS[WP[k].p][0]}</p></span>`).join('');show()}else if(mode==='pause'){mode='play';show()}}
function nut(id,ds,key,ve){const box=$(id);box.textContent='';for(const k of ds){const b=document.createElement('button');b.id=id+'_'+k;b.setAttribute('aria-pressed',cfg[key]===k);ve(b,k);b.onclick=()=>{cfg[key]=k;store.set('cfg2',cfg);menu()};box.append(b)}}
function menu(){mode='menu';napHU();
  nut('nghe',['ds','xt','ps'],'c',(b,k)=>{const c=document.createElement('canvas');c.width=c.height=144;veMat(c.getContext('2d'),k);const n=document.createElement('b');n.textContent=CL[k].n;b.append(c,n)});$('ngheT').textContent=`${CL[cfg.c].n}: ${CL[cfg.c].d[0].toLowerCase()+CL[cfg.c].d.slice(1)}`;
  $('gioi').hidden=!!HM.hero[cfg.c];nut('gioi',['nam','nu'],'s',(b,k)=>b.textContent=k==='nam'?'Nam':'Nữ');
  nut('menh',Object.keys(MENH),'m',(b,k)=>{const i=document.createElement('i');i.style.backgroundPosition=Object.keys(MENH).indexOf(k)*25+'% 0';b.append(i);b.setAttribute('aria-label','Mệnh '+MENH[k][0])});
  $('menhT').textContent=`${MENH[cfg.m][0]}: ${MENH[cfg.m][1]}, khắc ${MENH[DL.khac[cfg.m]][0]}`;
  const m=M(),k=khac(m.h);hanh($('mapH'),m.h);$('mapN').textContent=`Map ${m.i}: ${m.n.split(' · ')[0]}`;const q=tien.m[m.i];$('mapT').textContent=(q?q[1]?'Đã qua, nhanh nhất '+mmss(q[1]):'Đã qua':'Chưa qua')+(k>1?`, mệnh ${MENH[cfg.m][0]} đánh đau hơn 30%`:k<1?`, mệnh ${MENH[cfg.m][0]} đánh yếu đi 20%`:'');
  $('truoc').disabled=cfg.b<=1;$('sau').disabled=cfg.b>=moToi();$('cach').hidden=Object.keys(tien.m).length>0;show()}
const hanh=(e,h)=>e.style.backgroundPosition=Object.keys(MENH).indexOf(h)*25+'% 0';
const doiMap=b=>{if(b<1||b>moToi())return;cfg.b=b;store.set('cfg2',cfg);menu()};
$('truoc').onclick=()=>doiMap(cfg.b-1);$('sau').onclick=()=>doiMap(cfg.b+1);$('mapB').onclick=()=>bando();
// Bản đồ: mạch rồng uốn từ dưới lên, mỗi map một nút tròn có hình đặc trưng của map
function bando(){mode='bando';const o=$('ds');o.textContent='';const n=SL.map.mo,cao=104,toi=moToi(),P=i=>[i%2?72:28,(n-1-i)*cao+62];let d='';for(let i=0;i<n;i++){const[x,y]=P(i);d+=i?`C${P(i-1)[0]} ${P(i-1)[1]-cao*.5} ${x} ${y+cao*.5} ${x} ${y}`:`M${x} ${y}`}
  o.style.height=n*cao+20+'px';const NS='http://www.w3.org/2000/svg',v=document.createElementNS(NS,'svg');v.setAttribute('viewBox',`0 0 100 ${n*cao+20}`);v.setAttribute('preserveAspectRatio','none');for(const[c,w]of[['#1c0f0c',13],['#8d6430',9],['#e9bd62',2.5]]){const a=document.createElementNS(NS,'path');for(const[t1,t2]of[['d',d],['fill','none'],['stroke',c],['stroke-width',w],['vector-effect','non-scaling-stroke']])a.setAttribute(t1,t2);v.append(a)}o.append(v);
  for(let i=0;i<n;i++){const m=DL.maps[i],q=tien.m[m.i],mo=m.i<=toi,[x,y]=P(i),b=tao('button','',(mo?'':'khoa ')+(q?'qua ':'')+(m.i===toi&&!q?'moi ':'')+(i%2?'phai':'trai')),a=tao('span','','hinh'),im=new Image(),h=tao('i','','h'),c=tao('span','','chu');b.id='map'+m.i;b.style.top=y+'px';b.style.setProperty('--x',x+'%');a.style.backgroundImage=`url(${tep(HM.nen[m.i].tep)})`;im.src=tep(HM.do[m.i].moc.tep);im.alt='';hanh(h,m.h);a.append(im);b.append(a,h,tao('b',m.i,'so'));
    c.append(tao('b',m.n.split(' · ')[0]),tao('small',!mo?'Qua map '+(m.i-1)+' để mở':q?q[1]?'Nhanh nhất '+mmss(q[1]):'Đã qua':'Chưa qua'));b.append(c);b.disabled=!mo;b.setAttribute('aria-current',m.i===cfg.b);b.onclick=()=>doiMap(m.i);o.append(b)}
  show();$('map'+cfg.b).scrollIntoView({block:'center'})}
$('veS').onclick=menu;$('moLuu').onclick=()=>moLuu();$('dongL').onclick=()=>bando();
// Mã sao lưu: cả tiến độ nằm trong một dòng chữ, chép ra ghi chú là giữ được dù trình duyệt xóa dữ liệu
const tongKiem=s=>{let a=7;for(const c of s)a=(a*31+c.charCodeAt(0))%46656;return a.toString(36).padStart(3,'0')};
const maLuu=()=>{const q=btoa(JSON.stringify({m:tien.m,c:[cfg.c,cfg.m,cfg.b]}));return'LHDC1.'+q+'.'+tongKiem(q)};
function docMa(s){const q=/LHDC1\.([A-Za-z0-9+/=]+)\.([0-9a-z]{3})/.exec(String(s).replace(/\s+/g,''));if(!q||tongKiem(q[1])!==q[2])return null;try{const o=JSON.parse(atob(q[1])),m={};for(const k in o.m){const a=o.m[k];if(!(+k>=1&&+k<=50)||!Array.isArray(a)||a.length!==3||a.some(v=>!Number.isFinite(v)||v<0))return null;m[+k]=a}const[c,h,b]=o.c||[];return{m,c:CL[c]?c:'ds',h:MENH[h]?h:'hoa',b:+b||1}}catch{return null}}
const coLuu=()=>{try{localStorage.setItem('lhdc.thu','1');localStorage.removeItem('lhdc.thu');return true}catch{return false}},soQua=m=>Object.keys(m).length;
let maDoi=null;
function moLuu(){mode='luu';maDoi=null;$('maRa').value=maLuu();$('maVao').value='';$('nap').textContent='Nạp mã';$('luuT').textContent=coLuu()?`Máy này đang nhớ: đã qua ${soQua(tien.m)} map. Trình duyệt có thể tự xóa khi lâu không chơi, nên chép mã này cất vào Ghi chú.`:'Trình duyệt này không cho game lưu tiến độ. Chơi xong hãy chép mã này cất vào Ghi chú.';$('napT').textContent='';show()}
$('chep').onclick=async()=>{const o=$('maRa');let ok=false;try{await navigator.clipboard.writeText(o.value);ok=true}catch{o.focus();o.select();o.setSelectionRange(0,9999);try{ok=document.execCommand('copy')}catch{}}$('napT').textContent=ok?'Đã chép mã.':'Máy không cho chép tự động. Giữ ngón tay lên dòng mã rồi chọn Sao chép.'};
$('maVao').oninput=()=>{maDoi=null;$('nap').textContent='Nạp mã';$('napT').textContent=''};
$('nap').onclick=()=>{if(maDoi){tien={v:1,m:maDoi.m};Object.assign(cfg,{c:maDoi.c,m:maDoi.h});cfg.b=clamp(maDoi.b,1,moToi());store.set('tien',tien);store.set('cfg2',cfg);napHU();const n=soQua(tien.m);moLuu();$('napT').textContent=`Đã nạp xong: ${n} map đã qua.`;return}
  maDoi=docMa($('maVao').value);if(!maDoi)return void($('napT').textContent='Mã không đúng hoặc bị thiếu chữ. Chép lại cả dòng, bắt đầu bằng LHDC1.');$('napT').textContent=`Mã này đã qua ${soQua(maDoi.m)} map, máy đang có ${soQua(tien.m)} map. Bấm lần nữa để thay.`;$('nap').textContent='Thay luôn'};
// Mở đầu ba khung, chỉ hiện lần chơi đầu tiên trên máy
const MO=[['rong','Đất Việt là một con rồng đang ngủ.'],['coc','Kẻ ác đóng cọc lên mình rồng. Giếng làng cạn, tông môn cháy trong đêm.'],['su_phu','Con là đệ tử cuối cùng. Nhổ mười cọc này, đánh thức nó dậy cho thầy.']];
let khungMo=0;
function moDau(i){khungMo=i;if(i>=MO.length){store.set('moDau',1);return start()}mode='mo';const k=$('mo').querySelector('img');k.src=tep(HM.do[MO[i][0]].tep);k.style.animation='none';k.offsetWidth;k.style.animation='';$('mo').querySelector('p').textContent=MO[i][1];$('moN').textContent=(i+1)+'/'+MO.length;show();sfx(i===1?'boom':'dan')}
$('mo').onclick=()=>moDau(khungMo+1);$('boqua').onclick=e=>{e.stopPropagation();moDau(MO.length)};
// Hình trên bảng kết quả: thắng thì cưỡi mây cùng rồng, thua thì ngồi xỉu cạnh cọc
function ket(ok){const c=$('ketH'),H=HM.hero[cfg.c],x=c.getContext('2d');c.hidden=!H||!HM.do.rong;if(c.hidden)return;x.clearRect(0,0,640,300);const ve=(im,a,b,h)=>x.drawImage(im,a,b,im.naturalWidth/im.naturalHeight*h,h),d=H.dang[ok?6:7],q=(ok?262:240)/H.cao;if(ok)ve(IM[HM.do.rong.tep],372,14,274);else ve(IM[HM.do.coc.tep],410,12,280);x.drawImage(IM[H.tep],d[0],d[1],d[2],d[3],ok?150:130,294-d[3]*q,d[2]*q,d[3]*q)}
$('play').onclick=start;$('ma').onclick=()=>bung('ma');$('tien').onclick=()=>bung('tien');$('resume').onclick=$('pauseB').onclick=pause;$('quit').onclick=$('home').onclick=menu;
const gt=()=>$('giam').textContent=giam?'Hiệu ứng: gọn':'Hiệu ứng: đầy đủ';gt();$('giam').onclick=()=>{giam=!giam;store.set('giam',giam);gt()};
const mt=()=>$('mute').textContent=muted?'Bật tiếng':'Tắt tiếng';mt();$('mute').onclick=()=>{muted=!muted;store.set('mute',muted);mt();$('mute').blur()};
const KM={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d'};
addEventListener('keydown',e=>{const k=KM[e.code];if(k){keys[k]=1;if(mode==='play')e.preventDefault()}if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')pause();if(e.target.tagName==='TEXTAREA')return;if(e.code==='KeyM')$('mute').click();if(mode==='play'&&(e.code==='Space'||e.code==='KeyJ')){e.preventDefault();bung('ma')}if(mode==='play'&&(e.code==='KeyE'||e.code==='KeyK'))bung('tien');const n=/^(?:Digit|Numpad)([123])$/.exec(e.code);if(n&&mode==='level'&&opts[n[1]-1]){if(xem===n[1]-1)choose(xem);else moTa(n[1]-1)}if(e.code==='Enter'&&mode==='level'){e.preventDefault();choose(xem)}});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;if(mode==='play'&&!bay)pause()});
addEventListener('pointerup',()=>{if(AC&&AC.state!=='running')AC.resume()?.catch?.(()=>{})});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!bay)pause()});
const giuTay=e=>{if(mode!=='play'||joy.on)return;Object.assign(joy,{on:true,id:e.pointerId,x:e.clientX-LE,y:e.clientY,dx:0,dy:0});try{cv.setPointerCapture(e.pointerId)}catch{}};cv.addEventListener('pointerdown',giuTay);
cv.addEventListener('pointermove',e=>{if(!joy.on&&e.buttons)giuTay(e);if(!joy.on||e.pointerId!==joy.id)return;const x=e.clientX-LE-joy.x,y=e.clientY-joy.y,d=Math.hypot(x,y),m=Math.max(d,46);joy.dx=d<6?0:x/m;joy.dy=d<6?0:y/m;if(d>70){joy.x+=x*(1-70/d);joy.y+=y*(1-70/d)}});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(e.pointerId===joy.id)joy.on=false});

let last=0;
// Nhắm 60 hình/giây. Dưới 50 suốt khoảng 1,5 giây thì hạ lần lượt: độ nét, độ dày hiệu ứng, độ nét lần nữa
function doMay(ms){if(mode!=='play'||ms>250)return;cham+=ms;if(++demK<90)return;const tb=cham/demK;cham=demK=0;if(tb<20||tb>31&&tb<36)return;/* đều 33 ms là máy khóa 30 hình/giây (tiết kiệm pin), không phải máy yếu */if(netMax>1.5&&DPR>1.5){netMax=1.5;size()}else if(!giam){giam=true;gt()}else if(netMax>1.2&&DPR>1.2){netMax=1.2;size()}}
// Số hình/giây, bật ở bảng tạm dừng: trung bình và lúc chậm nhất trong nửa giây vừa qua
let hienF=!!store.get('fps'),fN=0,fT=0,fX=0;
const df=()=>{$('doF').textContent=hienF?'Số hình/giây: hiện':'Số hình/giây: ẩn';$('fps').hidden=!hienF};df();$('doF').onclick=()=>{hienF=!hienF;store.set('fps',hienF);df()};
function demF(ms){if(!hienF||ms>1000)return;fN++;fT+=ms;fX=Math.max(fX,ms);if(fT<500)return;$('fps').textContent=`${Math.round(fN*1000/fT)} hình/giây, thấp nhất ${Math.round(1000/fX)}`;fN=fT=fX=0}
let tho=0,quet=16.7,daVe='';
function frame(n){requestAnimationFrame(frame);quet+=(Math.min(50,n-tho)-quet)*.05;tho=n;
  if(quet<9.6&&n-last<12.5)return; // màn 120 lần/giây: vẽ cách một lần, đều 60 hình/giây, đỡ nóng máy
  const ms=n-last;last=n;doMay(ms);if(mode==='play')demF(ms);const dt=ms>14&&ms<19.5?1/60:Math.min(.04,ms/1000);if(bay)return;
  if(mode==='play'){step(dt);if(mode==='play'){music(dt);tinDi(dt)}hud()}
  // Đang chọn kỹ năng hay tạm dừng thì hình đứng yên, vẽ một lần là đủ
  const nay=mode+W+'x'+H+DPR;if(mode==='play'||mode==='over'||mode!=='menu'&&nay!==daVe)draw();daVe=nay}
load().then(()=>{for(const k in HM.quai){const o=IM[HM.quai[k].tep];if(o?.naturalWidth)IM[k]=o}if(HM.do.su_phu)$('thoai').querySelector('img').src=tep(HM.do.su_phu.tep);for(const k of['may','ngoai'])$(k).style.setProperty('--bia',`url(${tep('hinh-moi/bia')})`);$('tai').hidden=true;menu();requestAnimationFrame(frame)});
