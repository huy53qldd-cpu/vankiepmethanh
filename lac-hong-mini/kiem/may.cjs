// Chạy luật chơi thật (so-lieu.js, dulieu.js, game.js) trong Node, không vẽ. Chỉ đọc.
const fs=require('fs'),path=require('path'),G=path.join(__dirname,'..')+'/';
class El{constructor(){this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){}};this.width=this.height=100}get children(){return this._c||(this._c=[new El(),new El()])}get firstElementChild(){return this._f||(this._f=new El())}
 querySelector(){return this._q||(this._q=new El())}append(){}addEventListener(){}setAttribute(){}setPointerCapture(){}blur(){}click(){}getContext(){return new Proxy({},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)})}}
const ids={},doc={getElementById:i=>ids[i]||(ids[i]=new El()),createElement:()=>new El(),addEventListener(){},hidden:false};
class Img{constructor(){this.naturalWidth=this.naturalHeight=100}}
const env={document:doc,Image:Img,matchMedia:()=>({matches:false}),localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},requestAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},window:{},devicePixelRatio:1,innerWidth:390,innerHeight:760,fetch:()=>new Promise(()=>{})};
const T=['so-lieu.js','dulieu.js','hinh-moi.js','hieu-ung-moi.js','am-thanh.js','ve.js','game.js'].filter(f=>fs.existsSync(G+f)).map(f=>fs.readFileSync(G+f,'utf8'));
// Thử số khác mà không sửa tệp: SO='quai.mau=.3;tran.trum=130' node lac-hong-mini/kiem/chay.cjs ...
if(process.env.SO)T[0]+='\n'+process.env.SO.split(';').filter(Boolean).map(q=>'SL.'+q.replace(/\.(\d+)(?=[.=])/g,'[$1]')).join(';')+';';
module.exports=new Function(...Object.keys(env),[...T,fs.readFileSync(__dirname+'/bot.js','utf8')].join('\n'))(...Object.values(env));
