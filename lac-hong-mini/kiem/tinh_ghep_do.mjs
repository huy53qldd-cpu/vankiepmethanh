// Tính số lần qua map để có đồ Thiên Giai Cực Phẩm. Dùng: node lac-hong-mini/kiem/tinh_ghep_do.mjs
// 13 bậc: Hoàng 1-3, Huyền 4-6, Địa 7-9, Thiên 10-13 (13 = Cực Phẩm). Ghép 2 món cùng bậc ra 1 món bậc sau.
const BANG=[[1,.65],[2,.25],[3,.07],[4,.03]],THEM=[.75,.5,.25],O=5,HANH=5,BO=8;
let s=1;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let q=Math.imul(s^s>>>15,1|s);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
const ri=n=>R()*n|0;
const bac=nang=>{let r=R();for(const[b,p]of BANG)if((r-=p)<0)return b+nang;return 1+nang};
const soMon=()=>3+THEM.reduce((a,p)=>a+(R()<p),0);
// nhóm được ghép với nhau: khóa trả về cùng số thì ghép được
const LUAT={'hai món bất kỳ cùng phẩm':()=>0,'cùng phẩm, cùng ô':(o)=>o,'cùng phẩm, cùng ô, cùng hành':(o,h)=>o*HANH+h,'cùng phẩm, cùng ô, cùng bộ, cùng hành':(o,h,b)=>(o*HANH+h)*BO+b};
// kho[khóa][bậc] = số món (0/1 sau khi ghép hết)
function bo_(kho,k,b){const a=kho[k]||(kho[k]=new Uint16Array(16));a[b]++;while(a[b]>=2&&b<13){a[b]-=2;a[++b]++}return b}
function chay(khoa,nang,{can=1,max=4e5}={}){const kho={};let n=0,co=0,dau=0;while(n<max){n++;for(let i=soMon();i--;)if(bo_(kho,khoa(ri(O),ri(HANH),ri(BO)),bac(nang(n)))===13){co++;if(co===1)dau=n;if(co>=can)return[dau,n]}}return[dau,n]}
const tv=(f,l)=>{const a=[],b=[];for(let i=0;i<l;i++){const[x,y]=f();a.push(x);b.push(y)}const m=z=>z.sort((x,y)=>x-y)[z.length>>1];return[m(a),m(b)]};
const E=BANG.reduce((a,[b,p])=>a+p*2**(b-1),0),N=3+THEM.reduce((a,b)=>a+b);
console.log(`Mỗi map: ${N} món, mỗi món đáng ${E.toFixed(2)} món Hoàng Hạ. Một món Cực Phẩm = 2^12 = ${2**12} món Hoàng Hạ`);
console.log('Tính tay, chỉ một món:',Math.round(4096/N/E),'map; đủ 5 món giáp:',Math.round(5*4096/N/E),'map');
console.log('\nBảng rơi giữ nguyên cả 50 map (bảng của HUY):');
for(const[t,k]of Object.entries(LUAT)){const l=t.includes('bộ')?3:t.includes('hành')?8:40,[a,b]=tv(()=>chay(k,()=>0,{can:t.includes('ô')&&!t.includes('hành')?5:1}),l);console.log(` ${t}: món đầu tiên sau ${a} map${b!==a?`, món thứ 5 sau ${b} map`:''}`)}
// Bảng rơi lên bậc theo vùng: vùng 1..5 cộng thêm `buoc` bậc mỗi vùng; qua hết 50 map rồi cày lại vùng 5
for(const buoc of[1,1.5,2]){const f=n=>Math.floor(Math.min(4,Math.floor((n-1)/10))*buoc);const[a,b]=tv(()=>chay(LUAT['cùng phẩm, cùng ô'],f,{can:5}),60);console.log(`\nCùng ô, mỗi vùng lên ${buoc} bậc: món Cực đầu tiên sau ${a} map, món thứ 5 sau ${b} map`)}
// Phẩm đang mặc khi đi từng map, mỗi map qua 1 / 2 / 3 lần (cùng ô, mỗi vùng +1 bậc)
for(const lan of[1,2,3]){const M=Array(51).fill(0),L=400;for(let q=0;q<L;q++){const kho={},best=Array(O).fill(0);for(let m=1;m<=50;m++){M[m]+=best.reduce((a,b)=>a+b)/O;for(let r=0;r<lan;r++)for(let i=soMon();i--;){const o=ri(O);best[o]=Math.max(best[o],bo_(kho,o,bac(Math.floor((m-1)/10))))}}}
 console.log(`\nMỗi map chơi ${lan} lần, bậc trung bình đang mặc khi BẮT ĐẦU map:`,[2,5,10,11,20,21,30,31,40,41,50].map(m=>`${m}: ${(M[m]/L).toFixed(1)}`).join(' | '))}
// Đủ bộ giáp 5 món, 8 bộ
{const l=4000,a=[],b=[];for(let i=0;i<l;i++){const c=Array.from({length:BO},()=>new Set());let n=0,x=0,y=0;while(!y){n++;for(let j=soMon();j--;)c[ri(BO)].add(ri(O));if(!x&&c.some(z=>z.size===5))x=n;if(c[0].size===5)y=n}a.push(x);b.push(y)}const m=(z,q)=>z.sort((x,y)=>x-y)[z.length*q|0];console.log(`\nĐủ 5 món của một bộ bất kỳ: ${m(a,.5)} map (90% người: ${m(a,.9)}). Đủ một bộ định trước: ${m(b,.5)} map (90%: ${m(b,.9)})`)}
