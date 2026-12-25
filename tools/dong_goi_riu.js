// Đóng gói động tác chép từ bản mẫu thành src/data/dong_tac/ds_rx.json. Chạy trong trang /xem-nhan-vat.html (dán vào hàm async), cần clip-mau/riu_meshy_nam.fbx.
// OP.cau: chuỗi JSON { can, nam_can, span } (lấy từ ds_rx.json). Kết quả nằm ở window.__goi.
export const dongGoi = async (OP) => {
const T=await import('/@id/three');const {FBXLoader}=await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');const {bodyIk}=await import('/src/render/bodyIk.js');const {chepDongTac}=await import('/tools/chep_dong_tac.js?'+Date.now());
const h=__nv.hero;__nv.stop();h.setGender('nam');const CH=window.__CH={url:'/clip-mau/riu_meshy_nam.fbx',doan:[[0,.97],[3.5,4.42],[4.78,5.6]],noi:.16,xoay:[[0,-40],[.5,-40],[.8,-48],[1.2,-48],[1.55,-92]],
goc:[[.19,.35,'Left'],[.36,1.17,'Right'],[1.7,2.3,'Left']],tru:{Left:[[.2,.54],[.82,1.14],[1.7,2.26]],Right:[[0,.1],[.36,1.17],[1.76,2.36],[2.64,2.71]]}};

const cau=JSON.parse(OP.cau);const goi={};let xuong,heso=1;const i16=(x,k)=>Math.max(-32767,Math.min(32767,Math.round(x*k)));let bao=[];
for(const nu of [false,true]){h.setGender(nu?'nu':'nam');h.root.updateMatrixWorld(true);const r=await chepDongTac(h,T,FBXLoader,bodyIk,CH);xuong=r.xuong;const hb=h.bones.find(b=>/Hips$/.test(b.name));const M=h.root.matrixWorld.clone().invert().multiply(hb.parent.matrixWorld),Mi=M.clone().invert();
heso=Math.max(1,Math.ceil(Math.max(...r.hong.flat().map(Math.abs))/6));const a=[];
r.hong.forEach((p,f)=>{const w=new T.Vector3(...p).applyMatrix4(M);const y=new T.Vector3(0,w.y,0).applyMatrix4(Mi);let tr=null;r.q[f].forEach(q=>a.push(...q.map(x=>i16(x,32000))));a.push(...y.toArray().map(x=>i16(x/heso,5000)),i16(w.x,5000),i16(w.z,5000));const t=r.tay[f];a.push(...[t[0]-w.x,t[1],t[2]-w.z,t[3]-w.x,t[4],t[5]-w.z].map(x=>i16(x,5000)),...r.cui[f].map(x=>i16(x,32000)))});
const u=new Uint8Array(new Int16Array(a).buffer);let s='';for(const c of u)s+=String.fromCharCode(c);goi[nu?'nu':'nam']=btoa(s);bao.push(r.hong.length+' khung, di '+r.hong.at(-1).map(x=>x.toFixed(2)))}
const tr=(a,n)=>a.map(k=>k.map(x=>+x.toFixed(n)));
window.__goi=JSON.stringify({_note:'Ba nhịp rìu chép từ bản mẫu người thật của HUY (tools/chep_dong_tac.js). Không sửa tay.',fps:60,xuong,hong:heso,span:cau.span,can:tr(cau.can,3),nam_can:cau.nam_can,don:{cheo_phai:{tu:0,dai:.5,chem:[.26,.42]},cheo_trai:{tu:.5,dai:.47,chem:[.765,.88]},ngang:{tu:.97,dai:1.74,chem:[1.56,1.7]}},...goi});return bao.join(' | ')+' xuong '+xuong.length+' heso '+heso+' '+window.__goi.length

};
