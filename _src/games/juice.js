// ---- 果汁分分瓶 ----
const CAP=4;
const COL=[['#e8473f','草莓'],['#f7c531','柠檬'],['#3fa35b','青瓜'],['#4a86dc','蓝莓'],['#f58a2c','橙子'],['#f29bc0','桃子'],['#7a4fb5','葡萄'],['#f3ead8','椰奶'],['#66d0c4','薄荷'],['#8b5634','可乐']];
// --- 规则 ---
const topOf=b=>b[b.length-1];
function run(b){let n=0;const c=topOf(b);for(let i=b.length-1;i>=0&&b[i]===c;i--)n++;return n}
function can(a,b){return a.length>0&&b.length<CAP&&(!b.length||topOf(a)===topOf(b))}
const full=b=>b.length===CAP&&run(b)===CAP;
const won=B=>B.every(b=>!b.length||full(b));
function pour(B,i,j){const n=Math.min(run(B[i]),CAP-B[j].length);for(let k=0;k<n;k++)B[j].push(B[i].pop());return n}
function moves(B){ // 有用的走法：整瓶同色不往空瓶倒，几个空瓶只试一个
  const out=[];
  for(let i=0;i<B.length;i++){const a=B[i];if(!a.length||full(a))continue;const r=run(a),pure=r===a.length;let e=false;
    for(let j=0;j<B.length;j++){if(i===j||!can(a,B[j]))continue;if(!B[j].length){if(pure||e)continue;e=true}
      out.push([i,j,B[j].length?(r<=CAP-B[j].length?3:1):0,r])}}
  return out.sort((x,y)=>y[2]-x[2]||y[3]-x[3]);
}
function solve(B,limit){ // 深度优先找一条能走通的路，找不到返回 null，步数用完返回 undefined
  const seen=new Set();let n=0,out=false;
  const go=(B,path)=>{if(won(B))return path;const k=B.map(b=>b.join('')).sort().join('|');if(seen.has(k))return null;seen.add(k);if(++n>limit){out=true;return null}
    for(const[i,j]of moves(B)){const C=B.map(b=>b.slice());pour(C,i,j);const r=go(C,path.concat([[i,j]]));if(r)return r;if(out)return null}return null};
  const r=go(B.map(b=>b.slice()),[]);solve.n=n;return r||(out?undefined:null);
}
// 只剩来回倒、再也走不出去，也算倒不动了
const dead=B=>!moves(B).length||solve(B,12)===null;
const HARD=[0,0,2,1,3,1,0,0,1,4,0,0,1,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,0,0,0,0,1,0,0,0,0,2,0,0,0,0,0,0,2,2,1,0,1,0,1,0,0,1,0,0,2,0];                             // 每关挑过的种子：随手倒几乎必卡，但一定有解
function plan(lv){return lv===1?2:lv<=3?8:lv<=6?9:lv%4===0?9:10} // 第 1 关教学，第 2 关直接 8 种
const cover=lv=>lv>=4&&lv%3===1;                 // 盖布关：只看得见最上面一层
function make(lv){
  const n=plan(lv);
  for(let t=HARD[lv]||0;;t++){
    const r=rng(lv*7919+t*104729+13),cs=mix(COL.map((_,i)=>i),r).slice(0,n),all=[];cs.forEach(c=>{for(let i=0;i<CAP;i++)all.push(c)});mix(all,r);
    const B=[];for(let i=0;i<n;i++)B.push(all.slice(i*CAP,i*CAP+CAP));
    if(B.some(full))continue;
    if(lv===1){B.length=0;const[a,b]=cs;B.push([a,a,b,b],[b,b,a,a],[]);return B}
    B.push([],[]);if(solve(B,20000))return B;
  }
}
// --- 状态 ---
let lv=1,B=[],known=[],past=[],hints=3,extra=1,sel=-1,anim=null,queue=[],done=false,lifts=[],marks=store.get('juice.mark')===true,maxLv=store.get('juice.top')||1,glow=null,shown=-1,steps=0;
function begin1(n){Voice.stop();lv=n;B=make(n);known=B.map(b=>b.map((_,i)=>!cover(n)||i===b.length-1));past=[];hints=3;extra=1;reset();save()}
function reset(){sel=-1;anim=null;queue=[];done=false;glow=null;lifts=B.map(()=>0);steps=past.length;if(W)layout();poke(600)}
function save(){if(done){store.set('juice.now',null);return}store.set('juice.now',{v:1,lv,B,known,past:past.slice(-60),hints,extra})}
function load(){
  const d=store.get('juice.now');
  try{if(d&&d.v===1&&d.lv>0&&Array.isArray(d.B)&&d.B.every(b=>Array.isArray(b)&&b.length<=CAP&&b.every(c=>COL[c]))&&d.known.length===d.B.length){
    const cnt={};d.B.forEach(b=>b.forEach(c=>cnt[c]=(cnt[c]||0)+1));if(Object.keys(cnt).length<2||Object.values(cnt).some(n=>n!==CAP))return false;
    if(won(d.B)){maxLv=Math.max(maxLv,(d.lv|0)+1);store.set('juice.top',maxLv);store.set('juice.now',null);return false} // 已经分好的，直接去下一关
    lv=d.lv|0;B=d.B;known=d.known;past=Array.isArray(d.past)?d.past:[];hints=d.hints|0;extra=d.extra|0;reset();return true}}catch(e){}
  return false;
}
const chink=(at,v,k)=>{tone(2093*(k||1),.16,{at,type:'sine',vol:.055*v});tone(3322*(k||1),.09,{at,type:'sine',vol:.03*v})}; // 玻璃「叮」
// 每个瓶子都是一件玻璃乐器：果汁越多音越低；分好的那几瓶按颜色各占一个音，没事可以敲着玩；空瓶子是对着瓶口吹
const note=i=>full(B[i])?Band.tune(topOf(B[i])%7,72):Band.tune(6-B[i].length,67);
function ring(i,at,v){const f=note(i);play('glass',f,{at,d:.5,vol:(f>900?.95:1.15)*v});chink(at,.25*v)}
function blow(){const f=Band.tune(0,60);hiss(.5,{f,q:12,vol:.8,up:.08,keep:.45});tone(f,.48,{type:'sine',vol:.26,up:.09});tone(f*2,.4,{type:'sine',vol:.05,up:.09})}
function seeTop(i){const b=B[i];if(b.length){const c=topOf(b);known[i].length=b.length;known[i][b.length-1]=true}}
function tap(i){
  if(done)return;if(anim){if(queue.length<2)queue.push(i);return}
  glow=null;
  if(sel<0){if(B[i].length&&!full(B[i])){sel=i;ring(i,0,1);reply('glass',note(i)*2);say('拿起第'+(i+1)+'瓶，最上面是'+COL[topOf(B[i])][1])}else if(B[i].length){ring(i,0,1);shakeB=i;shakeT=now}else blow();return}
  if(sel===i){sel=-1;ring(i,0,.55);tone(150,.06,{at:.05,type:'sine',vol:.14});return}
  if(can(B[sel],B[i])){start(sel,i);return}
  if(B[i].length&&!full(B[i])){sel=i;ring(i,0,1);reply('glass',note(i)*2)}else{const f=note(i);play('glass',f,{vol:1});play('glass',f*1.06,{at:.03,vol:1});tone(130,.12,{type:'sine',vol:.2,to:90});chink(.1,.6,.8);shakeB=i;shakeT=now} // 倒不进：两个瓶子磕一下，磕出个别扭的音
}
let shakeB=-1,shakeT=0;
function start(i,j){
  past.push({B:B.map(b=>b.slice()),known:known.map(k=>k.slice())});
  const from=B[i].slice(),to=B[j].slice(),kf=known[i].slice(),kt=known[j].slice(),n=pour(B,i,j);
  known[i].length=B[i].length;known[j].length=B[j].length;for(let k=to.length;k<B[j].length;k++)known[j][k]=true;
  anim={i,j,from,to,kf,kt,n,c:topOf(from),t:0,go:.2,flow:.14+.13*n,back:.18,w:null,k:0,rang:false,f0:520+to.length*170,f1:760+B[j].length*260};sel=-1;steps++;save();
}
// 声音跟着动画的进度走，画面停它也停。水声正好从瓶口歪过去响到倒完；瓶子越满，声音越往上走
function sing(a,go){
  if(!go){if(a.w){a.w.cut();a.w=null}return}
  const d=a.flow+.06,p=(a.t-.18)/d;
  if(p>=0&&(1-p)*d>.06&&(!a.w||a.w.bus!==bus)&&soundOn&&ac&&ac.state==='running')a.w=hiss(d*(1-p),{f:lerp(a.f0,a.f1,p),to:a.f1,q:1.4,vol:.15,up:.05,keep:.75});
  for(;a.k<a.n+1&&a.t>=.2+a.k*.12;a.k++){const f=Band.tune(a.to.length+a.k,57);tone(f,.13,{type:'sine',vol:.13,to:f*1.3})} // 咕咚咕咚，一格一个音
  if(!a.rang&&a.t>=a.go+a.flow+a.back-.03){a.rang=true;chink(0,.7,.9)}
}
function after(){
  const j=anim.j,i=anim.i,hid=B[i].length&&!known[i][B[i].length-1];anim=null;seeTop(i);save();
  if(hid){hiss(.16,{f:900,to:3600,vol:.07,up:.04});tone(1319,.12,{at:.08,type:'sine',vol:.06})} // 下面那层露出来了
  if(full(B[j])){buzz(25);const p=pos[j];[0,1,2,3].forEach(k=>play('glass',Band.tune(k,72),{at:k*.06,vol:1.1}));B.map((b,q)=>q).filter(q=>q!==j&&full(B[q])).slice(0,6).forEach((q,k)=>ring(q,.42+k*.1,.5));tone(260,.08,{at:.24,type:'sine',to:560,vol:.2});hiss(.03,{at:.24,f:1100,vol:.16}); // 塞子「啵」，前面分好的几瓶挨个应一声
    floater(COL[topOf(B[j])][1]+'装好了',p.x+BWD/2,p.y-16,15,INK);capT[j]=now;if(!won(B))praise({at:.34,mum:B.filter(b=>b.length&&!full(b)).length<3})} // 分好一瓶夸一次
  if(won(B)){done=true;if(lv+1>maxLv){maxLv=lv+1;store.set('juice.top',maxLv)}store.set('juice.now',null);confetti(70);sfx.win();praise({win:true,at:.6});setTimeout(winDlg,650);return}
  while(queue.length&&!anim&&!done)tap(queue.shift());if(anim)return;
  if(dead(B))stuck();
}
let capT={};
function winDlg(){if(!done)return;const n=lv;open({title:'第 '+n+' 关，分好了',body:['用了 '+steps+' 步。'+(cover(n+1)?'下一关盖了布，只看得见最上面一层。':'')],picH:120,pic:()=>{const cs=[...new Set(B.flat())].slice(0,5);cs.forEach((c,i)=>{g.save();g.translate((i-(cs.length-1)/2)*42-14,-52);bottle(28,104,[c,c,c,c],null,0,true);g.restore()})},btns:[{t:'下一关',fn:()=>begin1(n+1)}]})}
function stuck(){
  const b=[];if(past.length)b.push({t:'撤回一步',fn:undo});b.push({t:'加一个空瓶',alt:b.length>0,fn:addB});b.push({t:'这关重来',alt:true,fn:again});
  sfx.lose();open({title:'倒不动了',body:['剩下的怎么倒都凑不齐了。'],btns:b});
}
const back=()=>{if(!done&&!anim&&dead(B))stuck()};
function undo(){if(anim||done)return;const p=past.pop();if(!p){sfx.no();return}while(p.B.length<B.length){p.B.push([]);p.known.push([])}B=p.B;
  // 看见过的颜色不再盖回去
  known=p.known;sel=-1;queue=[];glow=null;steps=Math.max(0,steps-1);sfx.undo();save()}
function addB(){if(anim||done)return;if(B.filter(b=>!b.length).length>5){sfx.no();if(!bits.some(b=>b.s))floater('空瓶够多了，先用掉',X0+CW*.7,toolsY-10,16,INK);return}
  if(!extra){ask('空瓶加完了','再给一个空瓶',()=>{extra=1;addB()});return}extra=0;B.push([]);known.push([]);lifts.push(0);layout();sfx.out();chink(.16,1);save()}
function again(){begin1(lv)}
function hint(){
  if(anim||done)return;if(!hints){ask('提示用完了','再给 3 次提示',()=>{hints=3;hint()});return}
  const r=solve(B,30000);if(r&&r.length){hints--;glow=r[0];sel=-1;sfx.hint();say('从第'+(r[0][0]+1)+'瓶倒进第'+(r[0][1]+1)+'瓶');save();return}
  const b=[];if(past.length)b.push({t:'撤回一步',fn:undo});b.push({t:'加一个空瓶',alt:b.length>0,fn:addB});b.push({t:'这关重来',alt:true,fn:again});
  open({title:'这样倒下去走不通',body:['前面有一步倒错了，撤回几步再试。这次不扣提示。'],btns:b});
}
function openMenu(){
  fxCut();sfx.tap();open({title:'果汁分分瓶',body:['先点一瓶，再点另一瓶，把最上面的果汁倒过去。颜色一样，或者那瓶是空的，才能倒。每瓶只剩一种颜色就过关。'],
    rows:SET_ROWS.concat([{t:'颜色加上图案',sub:'有些颜色看着像的话打开',get:()=>marks,set:v=>{marks=v;store.set('juice.mark',v)}}]),
    btns:[{t:'接着玩'},{t:'这关重来',alt:true,fn:again}].concat(maxLv>1&&lv!==1?[{t:'回到第 1 关',alt:true,fn:()=>begin1(1)}]:lv===1&&maxLv>1?[{t:'去第 '+maxLv+' 关',alt:true,fn:()=>begin1(maxLv)}]:[])});
}
const game={
  touch:'drop',
  busy:()=>!dlg&&(!!anim||!!glow),save,back,
  step(dt){
    for(let i=0;i<lifts.length;i++){const t=sel===i?1:0;if(Math.abs(lifts[i]-t)>.01){lifts[i]=lerp(lifts[i],t,Math.min(1,dt*18));if(dt)poke(100)}else lifts[i]=t}
    if(anim&&!dt)sing(anim,false);if(anim&&dt){anim.t+=dt;sing(anim,true);if(anim.t>=anim.go+anim.flow+anim.back)after()}
  },draw
};

// ---- 画面 ----
let pos=[],BWD=46,BHT=150,toolsY=0,rowsN=1,shelf=[];
function layout(){
  const n=B.length;toolsY=H-SB-(TH<50?7:14)-TH-4;const y0=ST+66,room=toolsY-16-y0;
  const lift0=34;rowsN=n<=4?1:2;
  if(n>12)for(let r=2,best=0;r<6;r++){const v=Math.min((room/r-lift0-18)/3.1,(CW-20)/Math.ceil(n/r)-9);if(v>best){best=v;rowsN=r}} // 空瓶加多了：哪种排法瓶子最大就用哪种
  const per=Math.ceil(n/rowsN);BHT=Math.min(178,(room/rowsN)-lift0-18);BWD=clamp(Math.min(BHT/3.1,(CW-20)/per-9),26,62);BHT=Math.min(BHT,BWD*3.7);
  pos=[];shelf=[];let k=0;const rowH=Math.min(room/rowsN,BHT+lift0+44),y1=y0+(room-rowH*rowsN)/2;
  for(let r=0;r<rowsN;r++){const m=Math.min(per,n-k),gap=Math.min((CW-20-m*BWD)/m,26),w=m*BWD+(m-1)*gap,yy=y1+rowH*r+(rowH-BHT-18)/2+lift0/2;shelf.push(yy+BHT);
    for(let i=0;i<m;i++,k++)pos.push({x:X0+CW/2-w/2+i*(BWD+gap),y:yy})}
}
// 斜着的瓶子里，水面还是平的：按面积算水面高度
function clipArea(poly,y){ // y 以下的面积（屏幕坐标，越大越低）
  let a=0;const q=[];for(let i=0;i<poly.length;i++){const p=poly[i],n=poly[(i+1)%poly.length],pi=p[1]>=y,ni=n[1]>=y;if(pi)q.push(p);if(pi!==ni){const t=(y-p[1])/(n[1]-p[1]);q.push([p[0]+(n[0]-p[0])*t,y])}}
  for(let i=0;i<q.length;i++){const p=q[i],n=q[(i+1)%q.length];a+=p[0]*n[1]-n[0]*p[1]}return Math.abs(a)/2;
}
function tilt(f,w,h){f=clamp(f,.02,1);return Math.min(f>=.5?Math.atan(2*(1-f)*h/w):Math.atan(h/(2*f*w)),1.45)}
function bottle(w,h,layers,see,rot,capped,amounts,plain){ // 原点在瓶口左上角；rot 绕瓶口转
  const wall=3,lip=7,iw=w-wall*2,ih=h-lip-wall-6,x0=wall,y0=lip+6,r=Math.min(iw/2,15);
  const shape=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,y+h-r);g.arcTo(x+w,y+h,x+w-r,y+h,r);g.lineTo(x+r,y+h);g.arcTo(x,y+h,x,y+h-r,r);g.closePath()};
  shape(1,lip-1,w-2,h-lip+1,r+2);g.fillStyle='rgba(255,255,255,.17)';g.fill();
  g.save();shape(x0,lip,iw,h-lip-wall,r);g.clip();
  const unit=ih/CAP;
  if(!rot){let y=h-wall;layers.forEach((c,i)=>{const a=amounts?amounts[i]:1,hh=unit*a;g.fillStyle=see&&!see[i]?'#8d91b8':COL[c][0];g.fillRect(x0,y-hh-.6,iw,hh+1.2);
      if(see&&!see[i])text('?',w/2,y-hh/2,Math.min(18,unit*.6),'#fff');else if(marks&&a>.6)mark(c,w/2,y-hh/2,unit*.26);y-=hh});
    if(layers.length){const c=layers[layers.length-1];g.fillStyle='rgba(255,255,255,.32)';g.fillRect(x0,y-.5,iw,3)}}
  else{const co=Math.cos(rot),si=Math.sin(rot),R=(x,y)=>[x*co-y*si,x*si+y*co],poly=[R(x0,y0-6),R(x0+iw,y0-6),R(x0+iw,h-wall),R(x0,h-wall)];
    const ys=poly.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);g.rotate(-rot);let sum=0,prev=hi+2;
    layers.forEach((c,i)=>{sum+=(amounts?amounts[i]:1)*unit*iw;let a=lo,b=hi;for(let k=0;k<16;k++){const m=(a+b)/2;if(clipArea(poly,m)>sum)a=m;else b=m}
      g.fillStyle=see&&!see[i]?'#8d91b8':COL[c][0];g.fillRect(-h*1.3,a,h*2.600,prev-a+.8);prev=a});}
  g.restore();
  shape(1,lip-1,w-2,h-lip+1,r+2);g.strokeStyle='#dfe6fb';g.lineWidth=2;g.stroke();
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(w*.22,lip+14);g.lineTo(w*.22,h*.62);g.stroke();
  box(-2,0,w+4,lip+1,4,'#eef2ff');
  if(capped){const k=capped===true?1:capped;g.save();g.translate(0,-(1-k)*26);g.globalAlpha*=k;box(1,-11,w-2,15,5,'#d9a566');box(1,-11,w-2,6,4,'#ecc188');g.restore()}
}
function mark(c,x,y,s){ // 每种颜色配一个小图案
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=g.strokeStyle=c===7||c===1||c===8||c===5?'rgba(60,50,48,.62)':'rgba(255,255,255,.85)';g.lineWidth=.34;g.lineCap=g.lineJoin='round';g.beginPath();
  switch(c){
    case 0:g.moveTo(0,1);g.bezierCurveTo(-1.6,-.1,-.8,-1.2,0,-.4);g.bezierCurveTo(.8,-1.2,1.6,-.1,0,1);g.fill();break;
    case 1:for(let i=0;i<10;i++){const a=i*TAU/10-Math.PI/2,r=i%2?.45:1.05;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();break;
    case 2:for(const q of[-.7,0,.7]){g.moveTo(q,-.8);g.lineTo(q,.8)}g.stroke();break;
    case 3:for(const[a,b]of[[-.6,.4],[.6,.4],[0,-.6]]){g.moveTo(a+.45,b);g.arc(a,b,.45,0,TAU)}g.fill();break;
    case 4:g.arc(0,0,.9,0,TAU);for(let i=0;i<3;i++){const a=i*TAU/6;g.moveTo(Math.cos(a)*.9,Math.sin(a)*.9);g.lineTo(-Math.cos(a)*.9,-Math.sin(a)*.9)}g.stroke();break;
    case 5:g.moveTo(0,-1);g.lineTo(1,.8);g.lineTo(-1,.8);g.closePath();g.fill();break;
    case 6:g.moveTo(0,-1);g.lineTo(1,0);g.lineTo(0,1);g.lineTo(-1,0);g.closePath();g.fill();break;
    case 7:g.arc(0,0,.75,0,TAU);g.stroke();break;
    case 8:g.moveTo(-1,.2);g.quadraticCurveTo(-.5,-.9,0,.2);g.quadraticCurveTo(.5,1.2,1,.2);g.stroke();break;
    case 9:g.rect(-.75,-.75,1.5,1.5);g.fill();break;
  }g.restore();
}
function draw(){
  g.fillStyle='#4d5796';g.fillRect(0,0,W,H);
  g.fillStyle='#5a65a8';for(let y=0,k=0;y<H;y+=64,k++)for(let x=(k%2?36:0)-10;x<W;x+=72){g.beginPath();g.arc(x+10,y+30,3,0,TAU);g.fill()}
  // 架子
  shelf.forEach(y=>{box(X0+6,y+4,CW-12,15,6,'#7b4a2b');box(X0+6,y,CW-12,13,6,'#c1814c')});
  const a=anim;let over=null;
  B.forEach((b,i)=>{
    const p=pos[i];if(!p)return;let x=p.x,y=p.y-inout(lifts[i]||0)*22;if(shakeB===i&&now-shakeT<260&&!calm){x+=Math.sin((now-shakeT)/22)*4;poke(100)}
    if(glow&&!a){const s=calm?.5:.5+Math.sin(now/180)*.5;if(glow[0]===i)y-=8+s*8}
    hot('b'+i,p.x-6,p.y-24,BWD+12,BHT+40,()=>tap(i));
    if(a&&a.i===i){over=p;return}
    g.save();g.translate(x,y);
    if(a&&a.j===i){const k=clamp((a.t-a.go)/a.flow,0,1),L=a.to.slice(),see=a.kt.slice(),am=L.map(()=>1);for(let q=0;q<a.n;q++){L.push(a.c);see.push(true);am.push(clamp(k*a.n-q,0,1))}bottle(BWD,BHT,L,see,0,false,am)}
    else{let c=full(b);if(c&&capT[i]&&now-capT[i]<320){c=ease((now-capT[i])/320);poke(100)}bottle(BWD,BHT,b,known[i],0,c)}
    g.restore();
    if(sel>=0&&sel!==i&&can(B[sel],b)&&!a){dot(p.x+BWD/2,p.y-13,5,SUN)}
    if(glow&&!a&&glow[1]===i){const s=calm?0:Math.sin(now/180)*4,cx=p.x+BWD/2,cy=p.y-14+s;g.fillStyle=SUN;g.beginPath();g.moveTo(cx-10,cy-10);g.lineTo(cx+10,cy-10);g.lineTo(cx,cy+3);g.closePath();g.fill()}
  });
  if(a){ // 倒的那一瓶画在最上面
    const p=over,q=pos[a.j],right=q.x>p.x||(q.x===p.x&&p.x<W/2),kf=clamp((a.t-a.go)/a.flow,0,1),kb=clamp((a.t-a.go-a.flow)/a.back,0,1);
    const total=a.from.length,left=total-a.n*kf,ih=BHT-7-3-6,iw=BWD-6,th=tilt(left/CAP,iw,ih),pre=tilt(total/CAP,iw,ih);
    const go=inout(a.t/a.go),ang=(kb>0?th*(1-inout(kb)):kf>0?th:pre*go)*(right?1:-1),m=kb>0?1-inout(kb):go;
    // 瓶口尖角对准目标瓶子中间
    const lipX=right?BWD:0,tx=q.x+BWD/2+(right?-3:3),ty=q.y-20,px=lerp(p.x+lipX,tx,m),py=lerp(p.y-22*(1-kb),ty,m);
    if(kf>0&&kf<1){g.fillStyle=COL[a.c][0];const lvl=q.y+BHT-3-(a.to.length+a.n*kf)*(ih/CAP);g.fillRect(q.x+BWD/2-3,ty-1,6,lvl-ty+3)}
    g.save();g.translate(px,py);g.rotate(ang);g.translate(-lipX,0);
    const L=a.from.slice(),am=L.map((_,z)=>clamp(left-z,0,1));bottle(BWD,BHT,L,a.kf.map((v,z)=>v||L[z]===a.c&&z>=total-a.n),Math.abs(ang)<.01?0:ang,false,am);g.restore();
  }
  head('第 '+lv+' 关',cover(lv)?'盖布关':[...new Set(B.flat())].length+' 种果汁');
  if(lv===1&&!done&&!a){const s=sel<0?'先点一瓶果汁':'再点一瓶，倒过去',y=toolsY-34;g.font=font(16);const w=g.measureText(s).width+32;box(X0+CW/2-w/2,y-18,w,36,18,CARD);text(s,X0+CW/2,y,16,INK)}
  const tw=(CW-24-20)/3;tool('undo','undo',X0+12,toolsY,tw,'撤回',past.length?null:-1,undo);tool('hint','hint',X0+22+tw,toolsY,tw,'提示',hints,hint);tool('add','bottle',X0+32+tw*2,toolsY,tw,'加个空瓶',extra,addB);
}
if(!load())begin1(Math.max(1,maxLv));
begin();
if(!won(B)&&dead(B))stuck();
