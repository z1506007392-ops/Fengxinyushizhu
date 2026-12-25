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

// 声音：第一次点屏幕之后才会响
let ac=null,soundOn=store.get('sound')!==false;
function unlock(){if(!soundOn)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=ac||new A();if(ac.state!=='running'){const p=ac.resume();if(p&&p.catch)p.catch(()=>{})}}catch(e){ac=null}}
function tone(f,d,o){
  if(!soundOn||!ac||ac.state!=='running')return;o=o||{};
  try{const t=ac.currentTime+(o.at||0),a=ac.createOscillator(),v=ac.createGain();
    a.type=o.type||'triangle';a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+d);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(o.vol||.16,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);
    a.connect(v);v.connect(ac.destination);a.start(t);a.stop(t+d+.03)}catch(e){}
}
const NOTE=[523,587,659,784,880,1047,1175,1319,1568,1760];
const sfx={tap(){tone(620,.07,{vol:.08})},no(){tone(190,.16,{to:130,vol:.14})},win(){[0,2,3,5].forEach((n,i)=>tone(NOTE[n],.28,{at:i*.1,vol:.15}))},lose(){[392,330,262].forEach((f,i)=>tone(f,.3,{at:i*.15,vol:.13}))}};
// 震动：安卓用 vibrate；苹果没有这个接口，只有手指真的点到开关控件才会轻轻一下，
// 所以画面上盖了一层透明的开关（pad），不该震的那次在 touchend 里拦掉
let buzzOn=store.get('buzz')!==false,tick=false;
function buzz(ms){if(!buzzOn)return;tick=true;try{if(navigator.vibrate)navigator.vibrate(ms||8)}catch(e){}}
const SET_ROWS=[{t:'声音',get:()=>soundOn,set:v=>setSound(v)},{t:'震动',get:()=>buzzOn,set:v=>{buzzOn=v;store.set('buzz',v);if(v)buzz(15)}}];
function setSound(v){soundOn=v;store.set('sound',v);if(v){unlock();setTimeout(sfx.tap,60)}}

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

// 按钮：每一帧边画边登记，点的时候从最上面找
let hits=[],press=null;
function hot(id,x,y,w,h,fn){hits.push({id,x,y,w,h,fn});return!!press&&press.id===id&&press.on}
function round(id,ic,x,y,label,fn){const d=hot(id,x-23,y-23,46,46,fn)?2:0;if(!d)dot(x,y+3,20,EDGE);dot(x,y+d,20,CARD);icon(ic,x,y+d,.95,INK)}
function tool(id,ic,x,y,w,label,n,fn,on){
  const h=TH,lo=TH<50?5:0,d=hot(id,x,y,w,h,fn)?3:0,off=n===0;
  g.save();if(off)g.globalAlpha=.6;
  if(!d)box(x,y+4,w,h,18,on?'#256044':EDGE);box(x,y+d,w,h,18,on?GREEN:CARD);
  const c=on?'#fff':INK;icon(ic,x+w/2,y+d+19-lo*.6,lo?.8:.95,c);text(label,x+w/2,y+d+42-lo*1.4,13,c,{max:w-8});g.restore();
  if(n!=null){const bx=x+w-6,by=y+d+3;dot(bx,by,11,off?SOFT:RED);text(String(n),bx,by,13,'#fff')}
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
function open(d){dlg=d;dlgAt=now;press=null;poke(500);say([d.title].concat(d.body||[]).join('。'))}
function shut(){dlg=null;press=null;poke(500)}
function drawDlg(){
  const d=dlg,w=Math.min(W-32,360),iw=w-40,k=calm?1:ease((now-dlgAt)/240);
  const lines=[];(d.body||[]).forEach((p,i)=>{wrap(p,16,iw,false).forEach(l=>lines.push(l));if(i<d.body.length-1)lines.push(null)});
  let lh=0;lines.forEach(l=>lh+=l===null?8:25);
  const rows=d.rows||[],btns=d.btns||[],rh=rows.length*56,bh=btns.length*58;
  let ph=d.pic?(d.picH||120):0;const base=24+38+(lh?8+lh:0)+(rh?8+rh:0)+10+bh+14,room=H-ST-SB-24;
  let ps=1;if(base+ph>room){ps=Math.max(0,(room-base)/ph);if(ps<.35)ps=0;ph*=ps}
  const h=base+ph,x=(W-w)/2,y=ST+(H-ST-SB-h)/2+(1-k)*30;
  hits=[];g.globalAlpha=k*.55;g.fillStyle='#1d2f33';g.fillRect(0,0,W,H);g.globalAlpha=k;
  box(x,y+6,w,h,26,EDGE);box(x,y,w,h,26,CARD);
  let yy=y+24;
  if(ph){g.save();g.translate(W/2,yy+ph/2);g.scale(ps,ps);d.pic();g.restore();yy+=ph}
  text(d.title,W/2,yy+19,25,INK,{max:iw});yy+=38;
  if(lh){yy+=8;lines.forEach(l=>{if(l===null){yy+=8;return}text(l,W/2,yy+12,16,SOFT,{bold:false});yy+=25})}
  if(rh){yy+=8;rows.forEach((r,i)=>{const on=r.get();hot('row'+i,x+12,yy,w-24,56,()=>{r.set(!on);sfx.tap();poke()});
    text(r.t,x+20,yy+(r.sub?19:28),17,INK,{align:'left',max:iw-70});if(r.sub)text(r.sub,x+20,yy+39,13,SOFT,{align:'left',bold:false,max:iw-70});
    box(x+w-20-52,yy+13,52,30,15,on?GREEN:'#cbbda8');dot(x+w-20-52+(on?37:15),yy+28,11.5,'#fff');yy+=56})}
  yy+=10;btns.forEach((b,i)=>{bigBtn('dlg'+i,x+20,yy,iw,b.t,b.alt,()=>{sfx.tap();if(!b.stay)shut();b.fn&&b.fn()});yy+=58});
  g.globalAlpha=1;
}

// 飘字和纸屑
let bits=[];
function confetti(n){if(calm)return;const cs=['#e2483d','#f9cc45','#3f9465','#5b8fd6','#f08bb0'];for(let i=0;i<n;i++)bits.push({x:W/2+(Math.random()-.5)*CW*.7,y:H*.32,vx:(Math.random()-.5)*340,vy:-160-Math.random()*320,a:Math.random()*6,w:6+Math.random()*6,c:cs[i%5],t:0,life:1.7});poke(1900)}
function floater(s,x,y,size,c){g.font=font(size);const w=g.measureText(s).width/2+8;x=clamp(x,X0+w,X0+CW-w);bits.push({s,x,y,size,c,t:0,life:.9});poke(1000)}
function drawBits(dt){
  bits=bits.filter(b=>(b.t+=dt)<b.life);
  for(const b of bits){const p=b.t/b.life;g.globalAlpha=clamp((1-p)*2.5,0,1);
    if(b.s){g.font=font(b.size);g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.lineJoin='round';g.strokeStyle=CARD;const y=b.y-34*ease(p);g.strokeText(b.s,b.x,y);g.fillStyle=b.c;g.fillText(b.s,b.x,y)}
    else{b.vy+=760*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=dt*7;g.save();g.translate(b.x,b.y);g.rotate(b.a);g.scale(1,Math.abs(Math.cos(b.a*1.7))+.15);g.fillStyle=b.c;g.fillRect(-b.w/2,-b.w/3,b.w,b.w*.66);g.restore()}}
  g.globalAlpha=1;if(bits.length)poke(100);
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
  if(pid!==null&&pid!==e.pointerId)return;pid=e.pointerId;tick=false;poke();
  const[x,y]=at(e);press=null;
  for(let i=hits.length-1;i>=0;i--){const b=hits[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){press={id:b.id,on:true};return}}
  if(!dlg&&game.down)game.down(x,y);
});
window.addEventListener('pointermove',e=>{
  if(e.pointerId!==pid)return;const[x,y]=at(e);poke();
  if(press){const b=hits.find(b=>b.id===press.id);press.on=!!b&&x>=b.x-12&&x<=b.x+b.w+12&&y>=b.y-12&&y<=b.y+b.h+12}
  else if(!dlg&&game.move)game.move(x,y);
});
function lift(e,cancel){
  if(e.pointerId!==pid)return;pid=null;unlock();poke();
  if(press){const p=press,b=hits.find(b=>b.id===p.id);press=null;if(b&&p.on&&!cancel){buzz(8);b.fn()}}
  else if(!dlg&&game.up){const[x,y]=at(e);game.up(x,y,cancel)}
}
window.addEventListener('pointerup',e=>lift(e,false));
window.addEventListener('pointercancel',e=>lift(e,true));
window.addEventListener('touchend',unlock);
// 不让页面滚动、双击放大
pad.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
pad.addEventListener('touchend',e=>{if(!(tick&&buzzOn)&&e.cancelable)e.preventDefault();tick=false},{passive:false});
for(const t of['gesturestart','gesturechange','contextmenu'])document.addEventListener(t,e=>e.preventDefault());
window.addEventListener('resize',size);window.addEventListener('orientationchange',()=>setTimeout(size,250));
window.addEventListener('pageshow',()=>{last=0;size()});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)game.save&&game.save();else size()});

let last=0;
function frame(t){
  requestAnimationFrame(frame);now=t;const dt=last?clamp((t-last)/1000,0,.05):.016;last=t;
  if(due){wakeUntil=Math.max(wakeUntil,t+due);due=0}
  if(t>wakeUntil&&!(game.busy&&game.busy()))return;
  g.setTransform(DPR,0,0,DPR,0,0);hits=[];g.globalAlpha=1;
  game.step(dlg?0:dt);game.draw(dt);drawBits(dt);if(dlg)drawDlg();
}
function begin(){now=performance.now();size();requestAnimationFrame(frame)}
