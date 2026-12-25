// 用 Node 跑仓库里真正的游戏页面脚本：假的浏览器外壳 + 真的画布。改完源码先 build 再测。
// 截图存到系统临时目录的 game-shots/，想换地方就设 SHOTS。
const fs=require('fs'),vm=require('vm'),path=require('path');const{createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas');
const zh=['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'].find(f=>fs.existsSync(f));if(zh)GlobalFonts.registerFromPath(zh,'PingFang SC');
const SHOTS=process.env.SHOTS||path.join(require('os').tmpdir(),'game-shots');fs.mkdirSync(SHOTS,{recursive:true});
exports.load=function(name,o){
  o=Object.assign({w:375,h:667,dpr:2,st:0,sb:0,ls:{}},o);
  const html=fs.readFileSync(path.join(__dirname,'../../..',name,'index.html'),'utf8'),js=html.match(/<script>([\s\S]*)<\/script>/)[1];
  const L={};const add=(t,f)=>(L[t]=L[t]||[]).push(f);const wrap=c=>{c.addEventListener=add;c.getBoundingClientRect=()=>({left:0,top:0,width:o.w,height:o.h});return c};
  const cv=wrap(createCanvas(10,10)),pad=wrap({}),els={c:cv,pad,live:{textContent:''},safe:{}};let t=1000,raf=[],timers=[];
  const S0={};const ls=o.ls,ctx={console,Math,Date,JSON,Set,Object,Array,Number,String,isFinite,parseFloat,Promise,encodeURIComponent,Path2D,
    document:{getElementById:i=>els[i],createElement:()=>createCanvas(10,10),addEventListener:add,hidden:false},
    localStorage:o.noStore?{getItem(){throw 1},setItem(){throw 1}}:{getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)}},
    addEventListener:add,devicePixelRatio:o.dpr,getComputedStyle:()=>({paddingTop:o.st+'px',paddingBottom:o.sb+'px'}),performance:{now:()=>t},requestAnimationFrame:f=>raf.push(f),
    setTimeout:(f,d)=>timers.push([t+(d||0),f]),location:{href:''},navigator:{vibrate(m){S0.vib=(S0.vib||0)+1}},matchMedia:()=>({matches:!!o.calm})};
  for(const k of['window','top','document','location']){const v=k==='window'||k==='top'?ctx:ctx[k];delete ctx[k];Object.defineProperty(ctx,k,{value:v,configurable:false,writable:false,enumerable:true})}vm.createContext(ctx);vm.runInContext(js,ctx,{filename:name});
  const S=Object.assign(S0,{ctx,ls,cv,ev:s=>vm.runInContext(s,ctx),fire(t,e){(L[t]||[]).forEach(f=>f(Object.assign({pointerId:1,preventDefault(){},cancelable:true},e)))},
    run(ms){const end=t+ms;while(t<end){t+=1000/60;timers.filter(x=>x[0]<=t).forEach(x=>{timers.splice(timers.indexOf(x),1);x[1]()});const q=raf;raf=[];q.forEach(f=>f(t))}},
    down(x,y){S.fire('pointerdown',{clientX:x,clientY:y})},move(x,y){S.fire('pointermove',{clientX:x,clientY:y})},up(x,y){S.fire('pointerup',{clientX:x,clientY:y})},
    tap(x,y,w){S.down(x,y);S.run(50);S.up(x,y);S.run(w==null?50:w)},
    btn(id,w){const b=S.ev(`JSON.stringify(hits.filter(b=>b.id===${JSON.stringify(id)}).pop()||null)`);const h=JSON.parse(b);if(!h)throw Error('no button '+id);S.tap(h.x+h.w/2,h.y+h.h/2,w)},
    shot(f){S.ev('poke(200)');S.run(20);fs.writeFileSync(path.join(SHOTS,f+'.png'),cv.toBuffer('image/png'))},resize(w,h){o.w=w;o.h=h;S.fire('resize',{});S.run(50)}});
  if(o.late)t+=o.late;S.run(100);return S}; // late：第一帧晚来多少毫秒
