// Bảng kiểm: mỗi chiêu một ô, viền lam = vùng đánh thật trong luật
window.__bang=async(c,m,DS,cot=4,W=360,H=300)=>{cfg.c=c;cfg.m=m;napHU();bay=true;reset();index();mode='pause';bay=false;await new Promise(r=>setTimeout(r,2500));
 const o=document.createElement('canvas');o.width=cot*W;o.height=Math.ceil(DS.length/cot)*H;const x=o.getContext('2d');let i=0;
 for(const[ten,lam,q,vung]of DS){fx.length=0;sh.length=0;nums.length=0;en.length=0;eb.length=0;p.at=0;p.mv=0;wp={};shake=0;lam();for(const f of fx)if(f.m)f.t=f.m*q;shake=0;draw();shake=0;
  const X=i%cot*W,Y=(i/cot|0)*H,cx=innerWidth/2,cy=innerHeight/2+20*Z;x.drawImage(g.canvas,(cx-W/2)*DPR,(cy-H/2)*DPR,W*DPR,H*DPR,X,Y,W,H);
  x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.translate(X+W/2,Y+H/2);x.scale(Z,Z);x.strokeStyle='#00e5ff';x.lineWidth=2;x.beginPath();vung&&vung(x);x.stroke();x.restore();x.fillStyle='#000a';x.fillRect(X,Y,W,20);x.fillStyle='#fff';x.font='14px sans-serif';x.fillText(ten,X+6,Y+15);x.strokeStyle='#000';x.strokeRect(X,Y,W,H);i++}
 let e=document.getElementById('__b');if(!e){e=document.createElement('div');e.id='__b';e.style.cssText='position:fixed;inset:0;z-index:99999;background:#222';document.body.append(e)}e.innerHTML='';o.style.cssText='width:100%;height:100%;object-fit:contain';e.append(o);return [o.width,o.height]};
window.__quat=(R,deg,a)=>x=>{const h=deg/2*Math.PI/180;x.moveTo(0,0);x.arc(0,0,R,a-h,a+h);x.closePath()};
window.__tron=(X,Y,R)=>x=>{x.moveTo(X+R,Y);x.arc(X,Y,R,0,7)};
window.__hop=(a,l,w)=>x=>{x.save();x.translate(0,-26);x.rotate(a);x.rect(0,-w/2,l,w);x.restore()};
