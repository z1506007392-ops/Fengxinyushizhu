// ---- 公共部分：画布、触摸、按钮、弹窗、声音、存档 ----
const cv=document.getElementById('c'),pad=document.getElementById('pad'),g=cv.getContext('2d'),live=document.getElementById('live'),probe=document.getElementById('safe');
const INK='#3c3230',SOFT='#6d5b55',CARD='#fffaf0',EDGE='#dfcfb8',RED='#d63f35',SUN='#f9cc45',GREEN='#3f8f62';
const FONT='ui-rounded,"PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif';
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-clamp(t,0,1),3),inout=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
let W=0,H=0,DPR=1,CW=0,X0=0,TH=54,ST=0,SB=0,now=0,wakeUntil=0,due=0;

function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function mix(arr,r){for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=arr[i];arr[i]=arr[j];arr[j]=t}return arr}

// 存档：存不了也照样能玩
const mem={};
const store={
  get(k){try{const v=localStorage.getItem('mini.'+k);if(v!=null)return JSON.parse(v)}catch(e){}return k in mem?JSON.parse(mem[k]):null},
  set(k,v){const s=JSON.stringify(v);mem[k]=s;try{localStorage.setItem('mini.'+k,s)}catch(e){}}
};

// 声音：第一次点屏幕之后才会响。音效和音乐各管各的开关；以前关过声音的人，音乐也先不响
let ac=null,soundOn=store.get('sound')!==false,musicOn=(m=>m==null?soundOn:m!==false)(store.get('music'));
Horn.on(c=>{if(ac!==c){ac=c;bus=null}music()});
function unlock(lift){if(soundOn||musicOn)Horn.wake(lift===true)} // lift：手指刚抬起来，声音坏了可以换新的
function comeBack(){if(!ac)return;for(const d of[0,500,1500])setTimeout(()=>{if(ac)unlock()},d)} // 锁屏、切后台回来：接着放，没醒就多叫两次
function music(){Band.sync(ac,musicOn);Voice.open(ac);if(held.length&&ac&&ac.state==='running'){const t=performance.now(),h=held;held=[];h.forEach(x=>{if(t-x[0]<700)x[1]()})}}
// 音效都从 bus 这个总口子出去，关音效、开设置、切后台时一刀切断（fxCut），排好还没响的也不会再响
// 第一下点屏幕时声音还没醒，这时候该响的先记在 held 里，醒了马上补上；等太久的就算了
let bus=null,busOf=null,held=[],touchT=-1e9;
function ready(again){if(!soundOn||document.hidden)return false;const fresh=performance.now()-touchT<700;if(ac&&ac.state==='running'&&!(fresh&&Horn.stale))return true;if(fresh&&held.length<90)held.push([performance.now(),again]);return false}
function fxOut(){if(!bus||busOf!==ac){busOf=ac;bus=ac.createGain();bus.connect(ac.destination)}return bus}
function fxCut(){held=[];Voice.stop();if(!bus)return;const b=bus,t=busOf.currentTime;bus=null;try{b.gain.setValueAtTime(1,t);b.gain.linearRampToValueAtTime(0,t+.03)}catch(e){}setTimeout(()=>{try{b.disconnect()}catch(e){}},120)}
function tone(f,d,o){
  if(!ready(()=>tone(f,d,o)))return;o=o||{};
  try{const t=ac.currentTime+(o.at||0),a=ac.createOscillator(),v=ac.createGain();
    a.type=o.type||'triangle';a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+d);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(o.vol||.16,t+(o.up||.012));v.gain.exponentialRampToValueAtTime(.0001,t+d);
    a.connect(v);v.connect(fxOut());a.start(t);a.stop(t+d+.03)}catch(e){}
}
// 沙沙声：水声、纸声、风声都是它。q 越大越像一个音，to 是滑到哪
let nzB=null;
function hiss(d,o){
  if(!ready(()=>hiss(d,o)))return;o=o||{};
  try{if(!nzB){nzB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=nzB.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
    const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain(),up=Math.min(o.up||.006,d*.6),keep=o.keep||0;
    s.buffer=nzB;s.loop=true;q.type=o.type||'bandpass';q.Q.value=o.q||.8;q.frequency.setValueAtTime(o.f||2000,t);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,t+d);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(o.vol||.1,t+up);if(keep)v.gain.setValueAtTime(o.vol||.1,t+Math.max(up,d*keep));v.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(q);q.connect(v);v.connect(fxOut());s.start(t,Math.random()*.9);s.stop(t+d+.03);
    return{bus,cut(){try{const n=ac.currentTime;v.gain.cancelScheduledValues(n);v.gain.setTargetAtTime(0,n,.015);s.stop(n+.1)}catch(e){}}}}catch(e){}
}
// 借乐队的乐器弹一下（乐器名见 band.js 的 INST）；reply 是等到下一个半拍，轻轻应一声
function play(i,f,o){if(!ready(()=>play(i,f,o)))return;o=o||{};try{Band.voice(ac,fxOut(),i,ac.currentTime+(o.at||0),f,o.d||.3,o.vol||1,o.slide)}catch(e){}}
// 女声说第 k 句（见 cheer.js），返回这一句（好收回），说不了是 0；praise 是做对一次夸一次
// p 是替谁说的：说的那句记在 p.say；声音没醒、先记着的时候，它要是作废了（p.off），醒了也不说
function speak(k,at,p){if(p&&p.off)return 0;const x=ready(()=>speak(k,0,p))?Voice.say(ac,fxOut(),k,at||0):0;if(p)p.say=x;return x}
function foley(name,o,alt){if(!ready(()=>foley(name,o,alt)))return;if(Array.isArray(name)){if(name.every(([n,p])=>Foley.play(ac,fxOut(),n,p)))return;if(o)o()}else if(!Foley.play(ac,fxOut(),name,o)&&alt)alt()}
const owed=()=>held.length>0&&performance.now()-held[held.length-1][0]<700; // 有声音在等设备醒过来补响
const praise=Cheer(tone,hiss,play,speak,foley);
function reply(i,f,vol){play(i,f,{at:Band.beat(),vol:vol||.35})}
// 温润小嗓子（仅作无音效包时的兜底，三角波过柔和共振峰，告别刺耳锯齿电音）
const MOUTH={a:[820,1280],o:[460,840],u:[320,700],i:[340,2100],e:[520,1750],m:[390,1350]};
function yell(f,d,o){
  if(!ready(()=>yell(f,d,o)))return;o=o||{};
  try{const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),v=ac.createGain(),w=o.w||'ua',big=f>380?1.15:1,vol=(o.vol||.28)*.8;
    s.type='triangle';s.frequency.setValueAtTime(f*(o.from||.84),t);s.frequency.exponentialRampToValueAtTime(f,t+d*.35);s.frequency.exponentialRampToValueAtTime(f*(o.to||.95),t+d);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+Math.min(.028,d*.3));v.gain.setValueAtTime(vol,t+d*.5);v.gain.exponentialRampToValueAtTime(.0001,t+d);
    [0,1].forEach(i=>{const q=ac.createBiquadFilter();q.type='bandpass';q.Q.value=i?4.5:3;q.frequency.setValueAtTime(MOUTH[w[0]][i]*big,t);q.frequency.exponentialRampToValueAtTime(MOUTH[w[1]][i]*big,t+d*.6);s.connect(q);q.connect(v)});
    v.connect(fxOut());s.start(t);s.stop(t+d+.03)}catch(e){}
}
function patter(n,d,f){for(let i=0;i<n;i++)f((i+Math.random()*.8)/n*d,i)} // 噼里啪啦：n 下撒在 d 秒里
const NOTE=[523,587,659,784,880,1047,1175,1319,1568,1760];
let tapN=0,clackN=0;
const sfx={
  tap(){play(SONG.lead,Band.tune([0,2,1,3][tapN++%4],72),{vol:SONG.lead==='zheng'?.42:.68});hiss(.016,{f:2600,q:1.2,vol:.035})}, // 按钮：温润和弦主奏音+轻触声
  no(){play('marimba',Band.tune(1,55),{vol:.75});play('marimba',Band.tune(0,52),{at:.1,vol:.7});tone(190,.09,{at:.1,type:'sine',to:145,vol:.12})}, // 柔和两下摇头，不刺耳
  win(){Band.dip(1.4);[0,2,3,5,7].forEach((n,i)=>{play('harp',NOTE[n],{at:i*.08,d:.9,vol:.8});play('celesta',NOTE[Math.min(n+2,9)],{at:.04+i*.08,vol:.75})})}, // 温润竖琴+钢片琴大九和弦庆祝
  lose(){Band.dip(1.1);[440,392,330].forEach((f,i)=>{play('kalimba',f,{at:i*.16,vol:.85});play('soft',f/2,{at:i*.16,vol:.6})})}, // 轻柔安慰下行卡林巴
  undo(){hiss(.11,{f:1800,to:750,q:1.3,vol:.09});play('kalimba',Band.tune(2,64),{vol:.65});play('kalimba',Band.tune(0,62),{at:.07,vol:.7})}, // 丝滑撤回
  hint(){play('celesta',784,{vol:.85});play('glass',1175,{at:.085,vol:.95})}, // 灵动提示铃
  mix(){if(!calm)foley('shuffle',{vol:.65},()=>{for(let i=0;i<5;i++)play('wood',1,{at:i*.06,vol:1.8+i*.2})});[0,1,2,3].forEach(i=>play('harp',Band.tune(i,64),{at:(calm?0:.22)+i*.045,d:.55,vol:.7}))}, // 音效包洗牌+竖琴轻扫
  out(){hiss(.14,{f:650,to:2100,q:1.5,vol:.09,up:.03});play('kalimba',Band.tune(1,64),{vol:.75});play('celesta',Band.tune(3,72),{at:.1,vol:.85})}, // 轻快移出
  near(){play('marimba',294,{vol:.85});play('marimba',294,{at:.17,vol:.75})}, // 柔和双击心跳提醒
  oink(at=0){Band.dip(at+.75);foley([['oink1',{at,vol:.88}],['oink2',{at:at+.25,vol:.85}]],()=>{snort(at,.16,135,205);snort(at+.23,.26,185,115)})}, // 音效包可爱小猪双哼
  gift(){Band.dip(.9);[0,1,2,3,4].forEach(i=>play('celesta',Band.tune(i,72),{at:i*.065,vol:.85}));play('harp',Band.tune(4,60),{at:.26,d:.9,vol:.85});foley('oink1',{at:.34,vol:.82},()=>snort(.34,.15,150,230))}, // 补满星光+小猪开心哼
  jeer(){Band.dip(1.5);[392,330,440,392,330].forEach((f,i)=>{const at=[0,.21,.42,.76,.98][i];play('pizz',f,{at,vol:1.15});play('marimba',f,{at,vol:.72})})}, // 调皮拨弦木琴「略略略」，告别方波
  slide(){hiss(.18,{f:420,to:1350,q:.9,vol:.11,up:.07})}, // 丝滑弹窗风声
  cheer(){foley('pop',{vol:.75});hiss(.08,{f:1250,vol:.13,q:.7});patter(8,.62,(t,i)=>play('celesta',Band.tune(i%5,76),{at:.05+t,vol:.52}))}, // 彩纸清脆啵+钢片琴星光雨
  clack(at,v,k){k=k||1;v=v==null?1:v;const clip=clackN++%2?'clack2':'clack1';foley(clip,{at,vol:.78*v,rate:clamp(k,.78,1.28)},()=>{hiss(.028,{at,f:2400*k,q:1.5,vol:.22*v});tone(1320*k,.04,{at,type:'sine',vol:.11*v});tone(560*k,.055,{at,type:'sine',vol:.085*v})})}}; // 音效包陶瓷麻将清脆碰击（兜底温润）
function snort(at,d,f,to){ // 离线兜底猪哼：柔和三角波共振，不再滋滋响
  if(!ready(()=>snort(at,d,f,to)))return;
  try{
  const o=ac.createOscillator(),m=ac.createOscillator(),md=ac.createGain(),am=ac.createGain(),v=ac.createGain(),t=ac.currentTime+at;
  o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);m.type='sine';m.frequency.value=26;md.gain.value=.18;am.gain.value=.82;m.connect(md);md.connect(am.gain);o.connect(am);
  [[320,2.2,1],[to>f?950:740,3.5,.5]].forEach(([h,k,l])=>{const q=ac.createBiquadFilter(),e=ac.createGain();q.type='bandpass';q.frequency.setValueAtTime(h,t);q.Q.value=k;e.gain.value=l;am.connect(q);q.connect(e);e.connect(v)});
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.42,t+.03);v.gain.setValueAtTime(.42,t+Math.max(.032,d*.45));v.gain.exponentialRampToValueAtTime(.0001,t+d);
  v.connect(fxOut());o.start(t);m.start(t);o.stop(t+d+.03);m.stop(t+d+.03)}catch(e){}
}
// 震动：安卓用 vibrate；苹果没有这个接口，只有手指真的点到开关控件才会轻轻一下，
// 所以画面上盖了一层透明的开关（pad），不该震的那次在 touchend 里拦掉
let buzzOn=store.get('buzz')!==false,tick=false;
function buzz(ms){if(!buzzOn)return;tick=true;try{if(navigator.vibrate)navigator.vibrate(ms||8)}catch(e){}}
const SET_ROWS=[{t:'音效',get:()=>soundOn,set:v=>setSound(v)},{t:'音乐',get:()=>musicOn,set:v=>setMusic(v)},{t:'震动',get:()=>buzzOn,set:v=>{buzzOn=v;store.set('buzz',v);if(v)buzz(15)}}];
function setMusic(v){musicOn=v;store.set('music',v);if(v)unlock();music()}
function setSound(v){soundOn=v;if(!v)fxCut();store.set('sound',v);store.set('music',musicOn);if(v){unlock();Voice.load();setTimeout(sfx.tap,60)}}

function say(t){if(live&&live.textContent!==t)live.textContent=t}
function poke(ms){due=Math.max(due,ms||400)} // 从下一帧起算：手机卡住、帧来晚了，也至少画一次

// 画图小工具
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function box(x,y,w,h,r,c){rr(x,y,w,h,r);g.fillStyle=c;g.fill()}
function dot(x,y,r,c,q){q=q||g;q.beginPath();q.arc(x,y,r,0,TAU);q.fillStyle=c;q.fill()}
function font(s,b){return(b===false?'400 ':'600 ')+s+'px '+FONT}
function text(s,x,y,size,color,o){
  o=o||{};g.font=font(size,o.bold);
  if(o.max){const w=g.measureText(s).width;if(w>o.max){size=Math.max(10,size*o.max/w);g.font=font(size,o.bold)}}
  g.textAlign=o.align||'center';g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y+size*.04);
}
function wrap(s,size,max,bold){
  g.font=font(size,bold);const out=[];let l='';const bad='，。！？、；：）」';
  for(const ch of s){if(l&&g.measureText(l+ch).width>max&&!bad.includes(ch)){out.push(l);l=ch}else l+=ch}
  if(l)out.push(l);
  // 最后一行别只剩一两个字
  if(out.length>1&&out[out.length-1].length<3){const a=out[out.length-2]+out[out.length-1],n=Math.ceil(a.length/2)+1;if(!bad.includes(a[n]||'x')){out[out.length-2]=a.slice(0,n);out[out.length-1]=a.slice(n)}}
  return out;
}

const ICON={
  home(c){g.beginPath();g.moveTo(-9,0);g.lineTo(0,-8);g.lineTo(9,0);g.moveTo(-6,-1);g.lineTo(-6,8);g.lineTo(6,8);g.lineTo(6,-1);g.stroke()},
  menu(c){for(const y of[-6,0,6]){g.beginPath();g.moveTo(-8,y);g.lineTo(8,y);g.stroke()}},
  undo(c){g.beginPath();g.moveTo(-3,-9);g.lineTo(-8,-4);g.lineTo(-3,1);g.moveTo(-8,-4);g.lineTo(3,-4);g.arc(3,2,6,-Math.PI/2,Math.PI/2);g.lineTo(-4,8);g.stroke()},
  hint(c){g.beginPath();g.arc(0,-3,6.5,Math.PI*.8,Math.PI*2.2);g.lineTo(3,6);g.lineTo(-3,6);g.closePath();g.stroke();g.beginPath();g.moveTo(-2.5,9.5);g.lineTo(2.5,9.5);g.stroke()},
  bottle(c){g.beginPath();g.moveTo(-7,-9);g.lineTo(3,-9);g.moveTo(-5,-9);g.lineTo(-5,5);g.arc(-2,5,3,Math.PI,0,true);g.lineTo(1,-9);g.moveTo(5,1);g.lineTo(11,1);g.moveTo(8,-2);g.lineTo(8,4);g.stroke()},
  out(c){rr(-9,1,18,8,2);g.stroke();g.beginPath();g.moveTo(0,-2);g.lineTo(0,-10);g.moveTo(-4,-6.500);g.lineTo(0,-10);g.lineTo(4,-6.500);g.stroke()},
  mix(c){g.beginPath();g.moveTo(-9,-5);g.lineTo(-4,-5);g.lineTo(4,5);g.lineTo(8,5);g.moveTo(-9,5);g.lineTo(-4,5);g.lineTo(4,-5);g.lineTo(8,-5);g.moveTo(6,-8);g.lineTo(9,-5);g.lineTo(6,-2);g.moveTo(6,2);g.lineTo(9,5);g.lineTo(6,8);g.stroke()},
  shake(c){rr(-6,-6,12,12,3);g.stroke();for(const s of[-1,1]){g.beginPath();g.moveTo(s*10,-6);g.lineTo(s*10,6);g.stroke()}},
  pick(c){g.beginPath();g.moveTo(9,-10);g.lineTo(-4,1);g.moveTo(10,-3);g.lineTo(1,7);g.stroke();g.beginPath();g.arc(-4.5,6,4,0,TAU);g.stroke()},
};
function icon(n,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle=c;g.lineWidth=2.6;g.lineCap=g.lineJoin='round';ICON[n](c);g.restore()}

// 按钮：每一帧边画边登记，点的时候从最上面找。tool 的 n：剩几次；0 画成「+」，点了会问一句再补；-1 是现在用不了；null 不画数字
// stale：弹窗刚开或刚关、画面还没重画，屏幕上的按钮已经作废，这时候的点一律不算（不然手快连点「是」会给两次）
let hits=[],press=null,stale=false;
function hot(id,x,y,w,h,fn){hits.push({id,x,y,w,h,fn});return!!press&&press.id===id&&press.on}
function round(id,ic,x,y,label,fn){const d=hot(id,x-23,y-23,46,46,fn)?2:0;if(!d)dot(x,y+3,20,EDGE);dot(x,y+d,20,CARD);icon(ic,x,y+d,.95,INK)}
function tool(id,ic,x,y,w,label,n,fn,on){
  const h=TH,lo=TH<50?5:0,d=hot(id,x,y,w,h,fn)?3:0,off=n===-1;
  g.save();if(off)g.globalAlpha=.6;
  if(!d)box(x,y+4,w,h,18,on?'#256044':EDGE);box(x,y+d,w,h,18,on?GREEN:CARD);
  const c=on?'#fff':INK;icon(ic,x+w/2,y+d+19-lo*.6,lo?.8:.95,c);text(label,x+w/2,y+d+42-lo*1.4,13,c,{max:w-8});g.restore();
  if(n!=null&&!off){const bx=x+w-6,by=y+d+3;dot(bx,by,11,n?RED:GREEN);text(n?String(n):'+',bx,by,n?13:17,'#fff')}
}
function bigBtn(id,x,y,w,label,alt,fn){const d=hot(id,x,y,w,50,fn)?3:0;if(!alt&&!d)box(x,y+4,w,48,16,'#9c2a23');box(x,y+d,w,48,16,alt?'#e9dcc6':RED);text(label,x+w/2,y+d+24,18,alt?INK:'#fff',{max:w-16})}
function head(title,sub,badge){
  const y=ST+30;round('home','home',X0+32,y,'回游戏列表',()=>{sfx.tap();location.href='../games/'});
  round('menu','menu',X0+CW-32,y,'设置',openMenu);
  const w=Math.min(CW-140,badge?224:190),x=X0+CW/2-w/2,m=badge?22:0;box(x,y-21,w,46,18,EDGE);box(x,y-24,w,46,18,CARD);
  if(badge){g.save();g.translate(x+27,y-1);badge();g.restore()}
  text(title,X0+CW/2+m,y-10,17,INK,{max:w-16-m*2});text(sub,X0+CW/2+m,y+10,13,SOFT,{max:w-16-m*2})
}

// 弹窗
let dlg=null,dlgAt=0;
function open(d){dlg=d;dlgAt=now;press=null;hits=[];stale=true;poke(500);Band.low(true);sfx.slide();say([d.title].concat(d.body||[]).join('。'))}
function shut(){Band.low(false);dlg=null;press=null;hits=[];stale=true;poke(500)}
function drawDlg(){
  const d=dlg,w=Math.min(W-32,360),iw=w-40,k=calm?1:ease((now-dlgAt)/240);
  const rows=d.rows||[],btns=d.btns||[],bh=btns.length*58,room=H-ST-SB-24;
  // 特别矮的屏幕：设置里的说明先缩小，还放不下就不写了，按钮不能跑到屏幕外面
  let lines,lh,fs=16,lg=25;const lay=()=>{lines=[];lh=0;if(fs)(d.body||[]).forEach((p,i)=>{wrap(p,fs,iw,false).forEach(l=>lines.push(l));if(i<d.body.length-1)lines.push(null)});lines.forEach(l=>lh+=l===null?8:lg);return 24+38+(lh?8+lh:0)+10+bh+14};
  let rest=lay();if(rows.length)for(const[a,b]of[[13,20],[0,0]]){if(rest+8+rows.length*40<=room)break;fs=a;lg=b;rest=lay()}
  let ph=d.pic?(d.picH||120):0;const RH=rows.length?clamp((room-rest-8-ph)/rows.length,40,56):0,rh=rows.length*RH,base=rest+(rh?8+rh:0); // 开关多了，矮屏上每行压扁一点，最矮 40
  let ps=1;if(base+ph>room){ps=Math.max(0,(room-base)/ph);if(ps<.35)ps=0;ph*=ps}
  const h=base+ph,x=(W-w)/2,y=ST+(H-ST-SB-h)/2+(1-k)*30;
  hits=[];g.globalAlpha=k*.55;g.fillStyle='#1d2f33';g.fillRect(0,0,W,H);g.globalAlpha=k;
  box(x,y+6,w,h,26,EDGE);box(x,y,w,h,26,CARD);
  let yy=y+24;
  if(ph){g.save();g.translate(W/2,yy+ph/2);g.scale(ps,ps);d.pic();g.restore();yy+=ph}
  text(d.title,W/2,yy+19,25,INK,{max:iw});yy+=38;
  if(lh){yy+=8;lines.forEach(l=>{if(l===null){yy+=8;return}text(l,W/2,yy+lg/2,fs,SOFT,{bold:false});yy+=lg})}
  if(rh){yy+=8;rows.forEach((r,i)=>{const on=r.get();hot('row'+i,x+12,yy,w-24,RH,()=>{r.set(!on);sfx.tap();poke()});
    text(r.t,x+20,yy+RH/2-(r.sub?9:0),17,INK,{align:'left',max:iw-70});if(r.sub)text(r.sub,x+20,yy+RH/2+11,13,SOFT,{align:'left',bold:false,max:iw-70});
    box(x+w-20-52,yy+RH/2-15,52,30,15,on?GREEN:'#cbbda8');dot(x+w-20-52+(on?37:15),yy+RH/2,11.5,'#fff');yy+=RH})}
  yy+=10;btns.forEach((b,i)=>{bigBtn('dlg'+i,x+20,yy,iw,b.t,b.alt,()=>{(b.snd||sfx.tap)();if(!b.stay)shut();b.fn&&b.fn()});yy+=58});
  g.globalAlpha=1;
}

// 次数用完了：问一句。答「是」就补满接着玩，答「不是」就挨一句，什么都不给。关掉以后 game.back 负责把输了的弹窗接回来
const JEER=['那你自己慢慢玩','嘴硬是吧，那没有了','行，那你干瞪眼吧','不说实话，不给','那你可真厉害，自己来'];let nay=0;
function ask(why,prize,give,late){
  sfx.oink(late);open({title:'冯芯宇是猪吗？',body:[why+'。答对了，'+prize+'。'],picH:104,pic:()=>pig(false),btns:[
    {t:'是',snd:sfx.gift,fn(){give();floater('答对了，补上',W/2,H*.4,22,RED)}},
    {t:'不是',alt:true,snd:sfx.jeer,fn(){open({title:JEER[nay++%JEER.length],body:['答错了，次数不给。'],picH:104,pic:()=>pig(true),btns:[{t:'哼，自己玩就自己玩',fn(){if(game.back)game.back()}},{t:'我改口',alt:true,fn:()=>ask(why,prize,give)}]})}}]});
}
function pig(rude){
  const E=(x,y,a,b,t,c)=>{g.save();g.translate(x,y);g.rotate(t);g.scale(a,b);g.beginPath();g.arc(0,0,1,0,TAU);g.restore();g.fillStyle=c;g.fill()},L=(c,w,f)=>{g.beginPath();f();g.strokeStyle=c;g.lineWidth=w;g.stroke()};
  g.save();g.translate(0,3);g.lineCap=g.lineJoin='round';if(rude)g.rotate(-.1);
  for(const s of[-1,1]){E(s*30,-33,11,18,s*.75,'#ee8ba6');E(s*30,-31,6,12,s*.75,'#d96a8a')}
  E(0,2,47,43,0,'#d9718f');E(0,0,47,42,0,'#f9aec1');for(const s of[-1,1])E(s*33,13,8,5.5,0,'rgba(226,82,112,.45)');
  if(rude){E(4,34,8,11,.1,'#d63f35');L('#a92c26',1.8,()=>{g.moveTo(4,28);g.lineTo(5,38)})}
  E(0,14,20,14.5,0,'#d9718f');E(0,12.5,20,14,0,'#ff8fab');for(const s of[-1,1])E(s*7,12.5,3.2,5,0,'#a3405c');
  if(rude)for(const s of[-1,1])L('#4a2b30',3.6,()=>{g.moveTo(s*24,-14);g.lineTo(s*14,-9);g.lineTo(s*24,-4)});else for(const s of[-1,1]){dot(s*18,-9,5,'#4a2b30');dot(s*18-1.6,-10.8,1.7,'#fff')}
  g.restore();
}

// 飘字和纸屑
let bits=[];
function confetti(n){if(calm)return;sfx.cheer();const cs=['#e2483d','#f9cc45','#3f9465','#5b8fd6','#f08bb0'];for(let i=0;i<n;i++)bits.push({x:W/2+(Math.random()-.5)*CW*.7,y:H*.32,vx:(Math.random()-.5)*340,vy:-160-Math.random()*320,a:Math.random()*6,w:6+Math.random()*6,c:cs[i%5],t:0,life:1.7});poke(1900)}
function floater(s,x,y,size,c){g.font=font(size);const w=g.measureText(s).width/2+8;x=clamp(x,X0+w,X0+CW-w);bits.push({s,x,y,size,c,t:0,life:.9});poke(1000)}
function drawBits(dt){
  bits=bits.filter(b=>(b.t+=dt)<b.life);
  for(const b of bits){const p=b.t/b.life;g.globalAlpha=clamp((1-p)*2.5,0,1);
    if(b.s){g.font=font(b.size);g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.lineJoin='round';g.strokeStyle=CARD;const y=b.y-34*ease(p);g.strokeText(b.s,b.x,y);g.fillStyle=b.c;g.fillText(b.s,b.x,y)}
    else{b.vy+=760*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=dt*7;g.save();g.translate(b.x,b.y);g.rotate(b.a);g.scale(1,Math.abs(Math.cos(b.a*1.7))+.15);g.fillStyle=b.c;g.fillRect(-b.w/2,-b.w/3,b.w,b.w*.66);g.restore()}}
  g.globalAlpha=1;if(bits.length)poke(100);
}

// 手指点到哪，哪儿冒一下：蒸汽、水纹、一圈针脚、墨圈，各游戏用 game.touch 挑一种
let dabs=[];const THREAD=['#ff8a7a','#ffd76a','#9ee0c8','#ffb3d1'];
function dab(x,y){dabs.push({x,y,t:0,s:Math.random()*TAU,c:THREAD[Math.floor(Math.random()*4)]});if(dabs.length>8)dabs.shift();poke(600)}
const DAB={
  puff(k,d){for(const o of[2.2,0])for(let i=0;i<7;i++){const a=d.s+i*TAU/7,r=9+24*ease(k);dot(Math.cos(a)*r,Math.sin(a)*r*.7-k*22,(10-i%3*2)*(1-k*.6)+o,o?'#e3a04e':'#fffdf6')}},
  drop(k,d){g.strokeStyle='#cfe4ff';for(let i=0;i<2;i++){const q=clamp(k*1.3-i*.25,0,1);if(!q)continue;g.lineWidth=3*(1-q)+.5;g.beginPath();g.ellipse(0,0,34*ease(q),15*ease(q),0,0,TAU);g.stroke()}
    for(let i=0;i<5;i++){const a=(i-2)*13+Math.sin(d.s+i)*5;dot(a*k*2,-70*k*(1-k)*(1+.25*Math.cos(d.s*3+i)),3.4*(1-k*.5),'#e6f1ff')}},
  stitch(k,d){const q=clamp(k*1.7,0,1),r=26,a=d.s+q*TAU;g.strokeStyle=d.c;g.lineWidth=4.5;g.lineCap='round';g.setLineDash([7,8]);g.beginPath();g.arc(0,0,r,d.s,a);g.stroke();g.setLineDash([]);
    if(q<1){g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(a+Math.PI/2);g.strokeStyle='#eef3f7';g.lineWidth=3.2;g.beginPath();g.moveTo(-2,0);g.lineTo(20,0);g.stroke()}},
  ink(k,d){g.strokeStyle='#17111d';g.lineCap='round';const r=8+24*ease(k);for(let i=0;i<14;i++){const a=d.s+i*.4;g.globalAlpha=Math.min(.85,(1-k)*1.5);g.lineWidth=(1.5+4.5*Math.sin((i+1)/15*Math.PI))*(1-k*.4);g.beginPath();g.arc(0,0,r,a,a+.42);g.stroke()}
    for(let i=0;i<4;i++){const a=d.s*2+i*1.7;dot(Math.cos(a)*(r+7),Math.sin(a)*(r+7),2.4-i*.4,'#241c2b')}}
};
function drawDabs(dt){
  dabs=dabs.filter(d=>(d.t+=dt)<.5);
  for(const d of dabs){const k=d.t/.5;g.save();g.translate(d.x,d.y);g.globalAlpha=Math.min(1,(1-k)*1.8);if(calm){g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(0,0,22,0,TAU);g.stroke()}else DAB[game.touch](k,d);g.restore()}
  g.globalAlpha=1;
}
// 点在空地方也不白点：连着点就一个音一个音往上爬；连点九下，小猪从边上探头，跟着曲子哼两声（二十秒里只来一次）
let idle=0,idleT=-1e9,pigT=-1e9,guest=null;
function blank(x,y){
  const t=performance.now();idle=t-idleT<900?idle+1:0;idleT=t;play(SONG.lead,Band.tune(idle%9,67),{vol:SONG.lead==='zheng'?.35:.6});
  if(idle>7&&!calm&&!guest&&t-pigT>20000){pigT=t;idle=0;guest={t:0,side:x<W/2?-1:1,y:clamp(y,ST+130,H-SB-150)};hum();floater('哼哼～',x<W/2?70:W-70,guest.y-62,18,INK);poke(2200)}
}
function hum(){const b=Band.beat();Band.dip(b+.8,.5);foley([['oink1',{at:b,vol:.82}],['oink2',{at:b+.28,vol:.78}]],()=>[[0,.2,1,1.18],[.3,.3,1,.8]].forEach(([q,d,k,z])=>{const f=Band.tune(k,45,b+q);snort(b+q,d,f,f*z)}))}
function drawGuest(dt){
  if(!guest)return;const k=(guest.t+=dt)/1.9;if(k>=1){guest=null;return}
  const o=inout(k*6)*inout((1-k)*6),s=guest.side;g.save();g.translate(s<0?-52+o*66:W+52-o*66,guest.y);g.rotate(-s*.35+Math.sin(guest.t*11)*.07);pig(false);g.restore();
}

// 屏幕大小、刘海和底部横条
function size(){
  const s=getComputedStyle(probe);ST=parseFloat(s.paddingTop)||0;SB=parseFloat(s.paddingBottom)||0;
  const r=cv.getBoundingClientRect();W=Math.max(260,r.width);H=Math.max(300,r.height);DPR=Math.min(window.devicePixelRatio||1,3);
  const pw=Math.round(W*DPR),ph=Math.round(H*DPR);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  CW=Math.min(W,500);X0=(W-CW)/2;TH=H-ST-SB<590?46:54;layout();poke(300);
}

function at(e){const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
let pid=null;
pad.addEventListener('pointerdown',e=>{
  if(stale){poke();return}if(pid!==null&&pid!==e.pointerId)return;pid=e.pointerId;tick=false;touchT=performance.now();unlock();poke(); // 苹果要等抬手才肯出声，抬手时会再试一次
  const[x,y]=at(e);press=null;dab(x,y);
  for(let i=hits.length-1;i>=0;i--){const b=hits[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){press={id:b.id,on:true};return}}
  if(!dlg&&(!game.down||game.down(x,y)===false))blank(x,y);
});
window.addEventListener('pointermove',e=>{
  if(e.pointerId!==pid)return;const[x,y]=at(e);poke();
  if(press){const b=hits.find(b=>b.id===press.id);press.on=!!b&&x>=b.x-12&&x<=b.x+b.w+12&&y>=b.y-12&&y<=b.y+b.h+12}
  else if(!dlg&&game.move)game.move(x,y);
});
function lift(e,cancel){
  if(e.pointerId!==pid)return;pid=null;touchT=performance.now();unlock(!cancel);poke();
  if(press){const p=press,b=hits.find(b=>b.id===p.id);press=null;if(b&&p.on&&!cancel){buzz(8);b.fn()}}
  else if(!dlg&&game.up){const[x,y]=at(e);game.up(x,y,cancel)}
}
// 手指还按着就锁屏：苹果不会再告诉我们它抬起来了。不当场放掉，回来以后就一直等那根旧手指，点什么都没反应
function letGo(){if(pid!==null&&!press&&!dlg&&game.up)game.up(0,0,true);pid=null;press=null}
window.addEventListener('pointerup',e=>lift(e,false));
window.addEventListener('pointercancel',e=>lift(e,true));
window.addEventListener('touchend',()=>unlock(true));
// 不让页面滚动、双击放大
pad.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
pad.addEventListener('touchend',e=>{if(!(tick&&buzzOn)&&e.cancelable)e.preventDefault();tick=false},{passive:false});
for(const t of['gesturestart','gesturechange','contextmenu'])document.addEventListener(t,e=>e.preventDefault());
window.addEventListener('resize',size);window.addEventListener('orientationchange',()=>setTimeout(size,250));
window.addEventListener('pageshow',()=>{last=0;size();comeBack()});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){game.save&&game.save();letGo();fxCut();Band.sync(ac,false);Horn.sleep()}else{size();comeBack()}}); // 切到后台就全静音，回来接着放

let last=0;
function frame(t){
  requestAnimationFrame(frame);now=t;const dt=last?clamp((t-last)/1000,0,.05):.016;last=t;
  if(due){wakeUntil=Math.max(wakeUntil,t+due);due=0}
  if(t>wakeUntil&&!(game.busy&&game.busy()))return;
  g.setTransform(DPR,0,0,DPR,0,0);hits=[];stale=false;g.globalAlpha=1;
  game.step(dlg?0:dt);game.draw(dt);drawGuest(dt);drawBits(dt);if(dlg)drawDlg();drawDabs(dt);
}
function begin(){setTimeout(()=>{if(soundOn)Voice.load()},900);Band.load(SONG);now=performance.now();size();requestAnimationFrame(frame)}
