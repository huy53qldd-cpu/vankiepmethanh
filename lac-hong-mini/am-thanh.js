'use strict';
// Đường dẫn hình. Bản đóng gói gom hình vào HA, bản thường đọc tệp rời.
const tep=k=>(typeof HA!=='undefined'&&HA[k])||k+'.webp';
// Sổ nhớ trên máy: kỷ lục, lựa chọn
const store={get(k){try{return JSON.parse(localStorage.getItem('lhdc.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('lhdc.'+k,JSON.stringify(v))}catch{}}};
/* ========== ÂM THANH: tạo hoàn toàn bằng code, thang ngũ cung ========== */
let AC,RA,NHIEU,VANG,muted=!!store.get('mute'),lastS={},beat=0,beatT=0;
function audio(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();RA=AC.createDynamicsCompressor();RA.threshold.value=-20;RA.ratio.value=5;RA.connect(AC.destination);
  NHIEU=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NHIEU.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  VANG=AC.createDelay(1);VANG.delayTime.value=.27;const h=AC.createGain();h.gain.value=.3;VANG.connect(h);h.connect(VANG);h.connect(RA)}AC.resume()?.catch?.(()=>{})}catch{AC=null}}
const cam=()=>!AC||!RA||muted||bay;
function tone(f,d,ty='triangle',v=.05,to,tre=0){if(cam())return;const o=AC.createOscillator(),a=AC.createGain(),t=AC.currentTime+tre;o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+.006);a.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(a).connect(RA);o.start(t);o.stop(t+d+.02)}
// Tiếng gió, tiếng nổ: nhiễu trắng quét qua bộ lọc
function gio(d,f,to,v,q=1.2){if(cam())return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain(),t=AC.currentTime;s.buffer=NHIEU;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+d*.2);a.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b).connect(a).connect(RA);s.start(t,Math.random()*.5,d+.05)}
// Dây đàn gảy, có luyến xuống như đàn tranh
function gay(f,v=.05,d=.7,tre=0){if(cam())return;const t=AC.currentTime+tre,a=AC.createGain(),l=AC.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(4200,t);l.frequency.exponentialRampToValueAtTime(700,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+.004);a.gain.exponentialRampToValueAtTime(.0004,t+d);for(const[k,ty]of[[1,'triangle'],[2.003,'sawtooth']]){const o=AC.createOscillator(),q=AC.createGain();q.gain.value=k===1?1:.16;o.type=ty;o.frequency.setValueAtTime(f*k*1.012,t);o.frequency.exponentialRampToValueAtTime(f*k,t+.06);o.connect(q).connect(l);o.start(t);o.stop(t+d+.02)}l.connect(a);a.connect(RA);a.connect(VANG)}
const trong=(f=95,v=.16)=>{tone(f,.28,'sine',v,f*.45);gio(.06,900,300,v*.25)};
const SFX={set:()=>{tone(1500,.14,'sawtooth',.02,140);gio(.14,5200,1200,.05,.7)},hit:()=>tone(190,.06,'triangle',.028,75),die:()=>{tone(420,.11,'triangle',.035,110);gio(.09,1600,500,.02)},gem:()=>tone(pick([1175,1319,1568]),.08,'sine',.022),hurt:()=>{tone(170,.24,'square',.045,55);gio(.16,700,180,.09)},boom:()=>{tone(105,.4,'sine',.17,30);gio(.32,900,110,.13,.6)},chem:()=>gio(.17,900,3600,.055,1.6),dan:()=>[392,494,587].forEach((f,i)=>gay(f,.03,.5,i*.05)),
  ma:()=>{tone(150,1.1,'sawtooth',.06,38);tone(74,1.5,'sine',.17,33);gio(1,1400,120,.12,.5);[233,220,175,156].forEach((f,i)=>gay(f,.06,1.1,i*.09))},tien:()=>{[587,784,880,1175,1568].forEach((f,i)=>gay(f,.05,1.7,i*.11));gio(1.3,2600,6200,.02,.8)},
  lv:()=>[294,392,440,587,784].forEach((f,i)=>gay(f,.075,.9,i*.075)),chieng:()=>[98,147,196,233,311].forEach((f,i)=>tone(f,2.4-i*.35,'sine',.1-i*.017)),hoa:()=>{[392,494,587,784,988,1175].forEach((f,i)=>gay(f,.07,1.2,i*.06));SFX.chieng()},thang:()=>[294,392,494,587,784,587,784,988].forEach((f,i)=>gay(f,.085,1.1,i*.14)),thua:()=>[440,392,330,294,220].forEach((f,i)=>gay(f,.06,1.3,i*.24))};
function sfx(k){const n=performance.now();if(n-(lastS[k]||0)<(k==='gem'?45:70))return;lastS[k]=n;SFX[k]()}
// Nhạc nền: mỗi map một giọng, càng về sau càng dày, trùm ra thì trống dồn
const GIAI=[[0,-1,2,3,4,-1,3,2,1,-1,2,0,-1,1,2,-1],[4,-1,5,4,3,-1,2,3,4,-1,2,1,0,-1,-1,-1],[2,3,4,-1,6,5,4,-1,3,4,3,2,1,-1,2,-1],[0,-1,0,2,1,-1,-1,2,4,3,2,-1,1,0,-1,-1]],NC=[1,9/8,5/4,3/2,5/3,2,9/4];
function music(dt){beatT-=dt;if(beatT>0)return;const tr=!!boss,sau=Math.min(9,t/22|0);beatT+=tr?.2:.25;if(beatT<0)beatT=.1;const i=beat++,b=i%16,goc=[294,262,247,277,294][cfg.b%5],n=GIAI[(i>>4)%4][b];
  if(n>=0)gay(goc*NC[n],.034,.75);if(sau>1&&b%4===2&&n<0)gay(goc*NC[(b>>1)%5]*2,.014,.4);
  if(b===0||b===8)tone(goc/4*(i%64>=48?3/4:1),.9,'sine',.075);
  if(b%8===0)trong(92,.1);if(tr?b%2===0:sau>3&&b%8===5)trong(b%4?150:110,tr?.085:.05);if((tr||sau>5)&&b%4===3)gio(.05,6500,5000,.018)}
