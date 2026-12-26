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
  // 假的声音设备：不出声，只把每个声音的开始时间、音高记在 S.heard 里。o.audio 打开才有，时钟跟着模拟的时间走；o.phone 是像苹果那样，手指抬起来才肯出声。S.pid 是手指的编号，苹果每根新手指都换号。S.left() 数还没响完、又没被切断的音效，S.left('沙') 只数沙沙声。S.ac.dead 装坏：hang 叫不醒，frozen 说在放但钟不走，mute 说在放其实没声；o.apple 是苹果浏览器
  const heard=S0.heard=[];if(o.audio){const P=()=>({value:0,setValueAtTime(v){this.v0=this.v0??v;return this},exponentialRampToValueAtTime(){return this},linearRampToValueAtTime(){return this},setTargetAtTime(v,t){S0.aim=v;return this},cancelScheduledValues(){return this}}),N=x=>Object.assign({to:[],connect(d){this.to.push(d);return d},disconnect(){this.to=[]}},x),src=(kind,c)=>N({start(at){this.h={at,c,now:c.currentTime,f:this.frequency?this.frequency.v0:0,cents:this.detune?this.detune.value:0,kind,end:1e9,node:this};heard.push(this.h)},stop(at){this.h.end=at}});
    const reach=n=>n===S0.ac.destination||n.to.some(reach);S0.left=k=>heard.filter(h=>(!k||h.kind===k)&&h.end>S0.ac.currentTime+.001&&reach(h.node)).length;
    ctx.AudioContext=function(){const c=S0.ac={dead:'',close(){c.shut=true;c.state='closed';return{catch(){}}},state:'suspended',sampleRate:8000,destination:N({}),get currentTime(){return c.base+(c.state==='running'&&c.dead!=='frozen'?(t-c.t0)/1000:0)},base:0,t0:t,
      resume(){if(c.dead==='hang'||o.phone&&!S0.lifting&&!c.ok)return{then(){return{catch(){}}},catch(){}};if(c.state!=='running'){c.t0=t;c.ok=true;c.state='running';c.onstatechange&&c.onstatechange()}return{then(f){f&&f();return{catch(){}}},catch(){}}},suspend(){if(S0.lag){S0.late=()=>{S0.lag=false;c.suspend()};return{catch(){}}}c.base=c.currentTime;c.state='suspended';c.onstatechange&&c.onstatechange();return{catch(){}}},
      createOscillator:()=>Object.assign(src('音',c),{frequency:P(),detune:P(),setPeriodicWave(w){this.wave=w}}),createBufferSource:()=>Object.assign(src('沙',c),{playbackRate:P()}),
      createGain:()=>N({gain:P()}),createBiquadFilter:()=>N({frequency:P(),Q:P()}),createDelay:()=>N({delayTime:P()}),createPeriodicWave:()=>({}),createBuffer:(_,n)=>({sampleRate:8000,getChannelData:()=>new Float32Array(n)})};return c}}
  const every=S0.every=[];ctx.setInterval=(f,d)=>every.push({f,d,n:t+d});ctx.clearInterval=i=>{if(every[i-1])every[i-1].f=null};
  if(o.apple)ctx.ongesturestart=null;
  for(const k of['window','top','document','location']){const v=k==='window'||k==='top'?ctx:ctx[k];delete ctx[k];Object.defineProperty(ctx,k,{value:v,configurable:false,writable:false,enumerable:true})}vm.createContext(ctx);vm.runInContext(js,ctx,{filename:name});
  const S=Object.assign(S0,{ctx,ls,cv,ev:s=>vm.runInContext(s,ctx),fire(t,e){(L[t]||[]).forEach(f=>f(Object.assign({pointerId:S0.pid||1,preventDefault(){},cancelable:true},e)))},
    run(ms){const end=t+ms;while(t<end){t+=1000/60;timers.filter(x=>x[0]<=t).forEach(x=>{timers.splice(timers.indexOf(x),1);x[1]()});every.forEach(e=>{while(e.f&&e.n<=t){e.n+=e.d;e.f()}});const q=raf;raf=[];q.forEach(f=>f(t))}},
    down(x,y){S.fire('pointerdown',{clientX:x,clientY:y})},move(x,y){S.fire('pointermove',{clientX:x,clientY:y})},up(x,y){S0.lifting=true;S.fire('pointerup',{clientX:x,clientY:y});S0.lifting=false},
    tap(x,y,w){S.down(x,y);S.run(50);S.up(x,y);S.run(w==null?50:w)},
    btn(id,w){const b=S.ev(`JSON.stringify(hits.filter(b=>b.id===${JSON.stringify(id)}).pop()||null)`);const h=JSON.parse(b);if(!h)throw Error('no button '+id);S.tap(h.x+h.w/2,h.y+h.h/2,w)},
    shot(f){S.ev('poke(200)');S.run(20);fs.writeFileSync(path.join(SHOTS,f+'.png'),cv.toBuffer('image/png'))},hide(v){ctx.document.hidden=v;S.fire('visibilitychange',{})},resize(w,h){o.w=w;o.h=h;S.fire('resize',{});S.run(50)}});
  if(o.late)t+=o.late;S.run(100);return S}; // late：第一帧晚来多少毫秒
