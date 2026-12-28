// ---- 点心滚滚 ----
const BW=360,BH=470,TOP=70;                       // 蒸笼里面的大小（自己的单位），TOP 是上面留的空
const KIND=[
  {n:'红豆',r:15},{n:'汤圆',r:21},{n:'蛋黄酥',r:28},{n:'草莓大福',r:36},{n:'抹茶团',r:45},
  {n:'蓝莓甜甜圈',r:54},{n:'铜锣烧',r:64},{n:'月饼',r:76},{n:'菠萝包',r:88},{n:'大蛋糕',r:101},{n:'焦饼',r:23}];
const LAST=9,BURNT=10,BAG=[0,0,0,1,1,1,2,2,3];
// 每关：做到哪一种、几个焦饼、能放几个。第 1 关教学，第 2 关直接要月饼
const LIMIT=[0,0,62,79,59,109,65,57,80,54,108,82,45,51,69,107,75,56,75,55,113,74,67,70,90,100,59,87,66,72];                          // 试玩程序真的按这个数过了的关
const DONE=LIMIT.length-1;
function same(lv){return DONE<20||lv<=DONE?lv:lv-Math.ceil((lv-DONE)/(DONE-10))*(DONE-10)} // 后面循环用查过的关
function plan(l){
  const lv=same(l);if(lv===1)return{goal:3,burnt:0,limit:0,seed:1};
  const goal=lv%5===0?8:7,burnt=Math.min(10,2+Math.floor(lv/2)),r=rng(lv*9973+7);let sum=0,n=0;while(sum<1<<goal){sum+=1<<BAG[Math.floor(r()*BAG.length)];n++}
  return{goal,burnt,limit:LIMIT[lv]||Math.ceil(n*1.5),min:n,seed:lv*9973+7};
}
function bagOf(p,l){const out=[];if(l===1)return[0,0,1,1,0,0,1,2,2,1,0,1,0,2,1,1,2,0,0,1,2,1,0,2];const r=rng(p.seed);for(let i=0;i<p.limit+40;i++)out.push(BAG[Math.floor(r()*BAG.length)]);return out}
let S=null,P=null,Q=[],topLv=store.get('snack.lv')||1,topMade=store.get('snack.top')||0;
let aim=BW/2,aiming=false,cool=0,combo=0,comboT=0,picking=false,quake=0,acc=0,saveT=0,uid=1,sc=1,ox=0,oy=0,sprites={},calmT=0,merged=0;
const curK=()=>Q[S.drops%Q.length],nextK=()=>Q[(S.drops+1)%Q.length],leftN=()=>P.limit?P.limit+S.more-S.drops:99;

function start(lv){
  Voice.stop();  P=plan(lv);Q=bagOf(P,lv);S={lv,b:[],shake:1,pick:1,more:0,over:0,drops:0};
  const r=rng(P.seed+5);for(let i=0;i<P.burnt;i++)S.b.push(ball(BURNT,30+r()*(BW-60),BH-30-i*22,r()*6,true));
  aim=BW/2;picking=false;cool=0;combo=0;danger=false;calmT=0;merged=0;save();poke(2500);
}
function save(){if(!S)return;store.set('snack.now',{v:2,lv:S.lv,shake:S.shake,pick:S.pick,more:S.more,over:S.over,drops:S.drops,b:S.b.map(b=>[b.k,Math.round(b.x*10)/10,Math.round(b.y*10)/10,Math.round(b.a*100)/100])})}
function load(){
  const d=store.get('snack.now');
  try{if(d&&d.v===2&&d.lv>0&&Array.isArray(d.b)){
    P=plan(d.lv|0);Q=bagOf(P,d.lv|0);S={lv:d.lv|0,b:[],shake:d.shake|0,pick:d.pick|0,more:d.more|0,over:d.over|0,drops:d.drops|0};
    for(const[k,x,y,a]of d.b)if(KIND[k]&&isFinite(x)&&isFinite(y))S.b.push(ball(k,x,y,a,true));return true}}catch(e){}
  return false;
}
function ball(k,x,y,a,grown){const R=KIND[k].r;return{id:uid++,k,x,y,px:x,py:y,vx:0,vy:0,a:a||0,va:0,R,r:grown?R:R*.72,age:grown?2:0,high:0,pop:grown?1:0}}

// 小步长的圆球物理：先走一步，再把重叠推开，最后用位移反推速度
const SUB=8;
function phys(dt){
  const h=dt/SUB,B=S.b,g0=1500;
  for(let s=0;s<SUB;s++){
    for(const b of B){if(b.r<b.R)b.r=Math.min(b.R,b.r+b.R*h*3);b.vy+=g0*h;b.px=b.x;b.py=b.y;b.pa=b.a;b.x+=b.vx*h;b.y+=b.vy*h;b.a+=b.va*h}
    for(let it=0;it<2;it++){
      for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){
        const a=B[i],b=B[j],dx=b.x-a.x,dy=b.y-a.y,m=a.r+b.r,d2=dx*dx+dy*dy;if(d2>=m*m)continue;
        const d=Math.sqrt(d2)||.01,nx=d2?dx/d:0,ny=d2?dy/d:1,wa=1/(a.r*a.r),wb=1/(b.r*b.r),w=wa+wb;
        const pen=Math.min(m-d,2.2);a.x-=nx*pen*wa/w;a.y-=ny*pen*wa/w;b.x+=nx*pen*wb/w;b.y+=ny*pen*wb/w;
        rub(a,b,nx,ny,pen,wa,wb);
      }
      for(const b of B){
        if(b.x<b.r){const p=b.r-b.x;b.x=b.r;rub(b,null,-1,0,p,1,0)}
        if(b.x>BW-b.r){const p=b.x-BW+b.r;b.x=BW-b.r;rub(b,null,1,0,p,1,0)}
        if(b.y>BH-b.r){const p=b.y-BH+b.r;b.y=BH-b.r;rub(b,null,0,1,p,1,0)}
      }
    }
    for(const b of B){b.vx=clamp((b.x-b.px)/h,-1100,1100)*.9995;b.vy=clamp((b.y-b.py)/h,-1100,1100)*.9995;b.va=clamp((b.a-b.pa)/h,-14,14)*.998;
      if(Math.abs(b.vx)<2.5&&Math.abs(b.vy)<2.5){b.vx*=.9;b.va*=.95}}
  }
}
function rub(a,b,nx,ny,pen,wa,wb){ // 接触面摩擦，带着转起来
  const tx=-ny,ty=nx;let sl=(a.x-a.px)*tx+(a.y-a.py)*ty+a.r*(a.a-a.pa);
  if(b)sl-=(b.x-b.px)*tx+(b.y-b.py)*ty-b.r*(b.a-b.pa);
  const w=(wa+wb)*3,f=clamp(sl/w,-pen*.35/(wa+wb),pen*.35/(wa+wb));
  a.x-=tx*f*wa;a.y-=ty*f*wa;a.a-=f*wa*2/a.r;if(b){b.x+=tx*f*wb;b.y+=ty*f*wb;b.a-=f*wb*2/b.r}
}
function merge(){
  const B=S.b;
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){
    const a=B[i],b=B[j];if(a.k!==b.k||a.k===BURNT||a.r<a.R*.98||b.r<b.R*.98)continue;
    const dx=b.x-a.x,dy=b.y-a.y,m=a.r+b.r+.8;if(dx*dx+dy*dy>m*m)continue;
    B.splice(j,1);B.splice(i,1);const x=(a.x+b.x)/2,y=(a.y+b.y)/2,k=a.k+1;
    merged++;combo=comboT>0?combo+1:1;comboT=1;
    if(k<=LAST){const n=ball(k,x,y,(a.a+b.a)/2);n.vx=(a.vx+b.vx)/2;n.vy=(a.vy+b.vy)/2;n.r=a.R*1.08;B.push(n);made(k)}
    else confetti(50);
    crack(x,y,k<=LAST?KIND[k].r:a.R);
    if(combo>1)floater('连'+combo,ox+x*sc,oy+(y-KIND[a.k].r)*sc,20,RED);
    const up=Math.min(k+combo-2,8);[0,1,2].forEach(i=>play('marimba',Band.tune(up+i,60),{at:i*.06,vol:1-i*.15}));squeak(Math.min(k,LAST),.05,1,true); // 木琴一串往上，新点心「哇」一声
    if(!S.over)praise({at:.16,n:combo>2?3:1,gap:3.5,vol:.8,mum:k<3&&combo<3}); // 合成一个夸一次；小的只喝彩，中个往上、连着合才开口
    if(combo===3)[...S.b].sort((p,q)=>q.k-p.k).slice(0,3).forEach((b,i)=>squeak(b.k,.24+i*.07,.7,true));                                     // 连三：大家一起起哄
    tone(260-k*14,.13,{type:'sine',to:620-k*40,vol:.13});if(k>5)tone(190,.3,{at:.03,type:'sine',to:85,vol:.2}); // 「啵」，大个的再沉一下
    buzz(combo>1?25:14);
    return merge();
  }
}
function crack(x,y,r){ // 旁边有点心变大，焦饼就碎掉
  const near=S.b.filter(b=>b.k===BURNT&&Math.hypot(b.x-x,b.y-y)<b.r+r+9);if(!near.length)return;
  S.b=S.b.filter(b=>!near.includes(b));near.forEach(b=>{for(let i=0;i<7&&!calm;i++)bits.push({x:ox+b.x*sc,y:oy+b.y*sc,vx:(Math.random()-.5)*220,vy:-60-Math.random()*160,a:Math.random()*6,w:5+Math.random()*5,c:i%2?'#5b4238':'#7a5a49',t:0,life:.7})});
  patter(5,.16,t=>hiss(.032,{at:t,f:1600+Math.random()*2000,q:1.6,vol:.16}));play('kick',1,{vol:.75}); // 嘎嘣脆，去方波
}
// 落地「噗」一声：只看这一步前后的速度，不碰物理。越大的越低沉，摔得越快越响
let beep=0,thudT=0;
// 每个点心一副小嗓子：红豆尖，蛋糕粗，音都落在这会儿的和弦上。焦饼没嗓子，只会「叩」
const SAY=['ia','ua','ea','oa','ua','oo','uo','ao','uo','oa'];
function squeak(k,at,vol,happy){if(k===BURNT){play('wood',1,{at,vol:2.6});return}const f=Band.tune(Math.max(0,8-k),60,at);play('kalimba',f,{at,vol:.68*vol});tone(f*(happy?.82:1.05),.09+k*.008,{at,type:'sine',to:f*(happy?1.18:.86),vol:.14*vol})}
function land(b){
  const d=b.v0-b.vy;if(d<190||b.vy>b.v0*.55)return;if(now>(b.sqT||0)+200){b.sqT=now;b.sq=clamp(d/900,.25,1);poke(400)}if(now<thudT||now<(b.quiet||0))return;thudT=now+45;b.quiet=now+170;
  const v=clamp(d/900,.2,1),f=400-2.7*b.R;tone(f,.1,{type:'sine',to:f*.55,vol:.3*v});if(b.k===BURNT){hiss(.04,{f:2400,vol:.12*v});squeak(BURNT,0,1)}else hiss(.07,{f:1100,to:380,q:2.2,vol:.2*v}); // 软的「噗叽」，焦的「叩」
}
function made(k){
  if(k>topMade){topMade=k;store.set('snack.top',k)}
  if(k===P.goal&&!S.over){S.over=3;danger=false;const lv=S.lv;if(lv+1>topLv){topLv=lv+1;store.set('snack.lv',topLv)}store.set('snack.now',null);confetti(70);sfx.win();praise({win:true,at:.6});setTimeout(()=>{if(S.over===3)winDlg(lv)},1100)}
}
function winDlg(lv){
  const p=plan(lv+1);open({title:'第 '+lv+' 关，'+KIND[P.goal].n+'出笼了',body:[lv===1?'教学结束，下一关开始难很多。要做出'+KIND[p.goal].n+'，放的个数有限。黑乎乎的焦饼不能合，在它旁边合出点心就会碎。':P.limit?'还剩 '+leftN()+' 个没用上。':''].filter(Boolean),picH:128,pic:()=>art(P.goal,54),btns:[{t:'下一关',fn:()=>start(lv+1)}]});
}
function endCheck(dt){
  let hot=false;
  for(const b of S.b){b.age+=dt;if(b.age>1&&b.y-b.r<0){b.high+=dt;if(b.high>.35)hot=true;if(b.high>2.2){lose(1);return}}else b.high=0}
  danger=hot;
  if(P.limit&&leftN()<=0){ // 放完以后等它们停下来再算
    calmT=S.b.some(b=>Math.abs(b.vx)+Math.abs(b.vy)>12||b.r<b.R)?0:calmT+dt;if(calmT>1.1)lose(2)}else calmT=0;
}
let danger=false;
function lose(why){S.over=why;danger=false;picking=false;aiming=false;save();sfx.lose();beg(.7)}
function beg(late){ // 装满了、放完了：答对就拿走上面一层，或者再给一批
  const full=S.over===1;ask(full?'蒸笼装满了':'点心放完了',full?'帮你拿走上面一层':'再给 '+P.limit+' 个点心',()=>{S.over=0;calmT=0;if(full){S.b=S.b.filter(b=>b.y-b.r>BH*.34);S.b.forEach(b=>b.high=0)}else S.more+=P.limit;cool=.5;save();poke(2000)},late);
}
function showOver(){
  const full=S.over===1,top=S.b.reduce((m,b)=>b.k<=LAST?Math.max(m,b.k):m,0);
  const btns=[{t:full?'拿走上面一层，接着玩':'再要一批，接着玩',fn:()=>beg()},{t:'这关重来',alt:true,fn:()=>start(S.lv)}];
  open({title:full?'蒸笼装满了':'点心放完了',body:['要做出'+KIND[P.goal].n+'，这次做到了'+KIND[top].n+'。'],picH:112,pic:()=>{g.save();g.translate(-52,0);art(top,38);g.restore();g.strokeStyle=SOFT;g.lineWidth=3;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(-6,0);g.lineTo(8,0);g.moveTo(3,-5);g.lineTo(8,0);g.lineTo(3,5);g.stroke();g.save();g.translate(58,0);art(P.goal,42);g.restore()},btns});
}

let slat=-1;
const game={
  touch:'puff',
  back(){if(S.over===1||S.over===2)showOver()},
  busy:()=>!dlg&&!!S&&(cool>0||quake>0||P.limit&&leftN()<=0&&!S.over||combo&&comboT>0||danger||S.b.some(b=>b.r<b.R||b.age<1.2||Math.abs(b.vx)+Math.abs(b.vy)>4)),
  save(){if(S.over<3)save()},
  down(x,y){if(S.over)return;if(picking){const p=near(x,y);if(p){take(p)}else{picking=false;sfx.tap()}return}
    if(y>oy-TOP*sc-20&&y<oy+BH*sc+20){aiming=true;setAim(x);slat=Math.floor(aim/(BW/9))}else return false},
  move(x){if(!aiming)return;setAim(x);const q=Math.floor(aim/(BW/9));if(q!==slat){slat=q;play('thumb',Band.tune(q,60),{vol:.45})}}, // 手指在笼屉上划，竹条一根一个音
 
  up(x,y,cancel){if(!aiming)return;aiming=false;if(cancel||cool>0||S.over||leftN()<=0)return;setAim(x);drop()},
  step(dt){
    if(!dt)return;cool=Math.max(0,cool-dt);comboT-=dt;if(comboT<=0)combo=0;quake=Math.max(0,quake-dt);
    acc+=dt;let n=0;while(acc>=1/60&&n<3){for(const b of S.b)b.v0=b.vy;phys(1/60);for(const b of S.b)land(b);merge();acc-=1/60;n++}if(n===3)acc=0;
    if(danger){const p=Math.floor((now/90-Math.PI/2)/TAU);if(p!==beep){beep=p;tone(660,.08,{type:'sine',to:520,vol:.075})}} // 虚线闪一下，柔和响一下
    if(!S.over){endCheck(dt);saveT-=dt;if(saveT<=0){saveT=1;if(!S.over)save()}}
  },
  draw
};
function setAim(x){const r=KIND[curK()].r;aim=clamp((x-ox)/sc,r+1,BW-r-1)}
function drop(){
  const k=curK(),r=KIND[k].r;aim=clamp(aim,r+1,BW-r-1);const b=ball(k,aim+(S.drops%2?.2:-.2),-r-6,0);b.r=b.R;b.vy=60;b.pop=1;S.b.push(b);
  S.drops++;buzz(8);cool=.5;squeak(k,0,.8);save();
  setAim(ox+aim*sc);say(KIND[k].n+'放下，下一个'+KIND[curK()].n);
}
function near(x,y){x=(x-ox)/sc;y=(y-oy)/sc;let m=null,md=14;for(const b of S.b){const d=Math.hypot(b.x-x,b.y-y)-b.r;if(d<md){md=d;m=b}}return m}
function take(p){buzz(12);S.b.splice(S.b.indexOf(p),1);S.pick--;picking=false;floater('夹走',ox+p.x*sc,oy+p.y*sc,18,INK);sfx.clack(0,.5,1.3);squeak(p.k,.05,1,true);S.b.forEach(b=>b.age=Math.min(b.age,.4));save();poke(900)}
function doShake(){if(!S.b.length||S.over){sfx.no();return}if(!S.shake){ask('摇一摇用完了','再给 1 次',()=>{S.shake=1;doShake()});return}S.shake--;quake=.45;for(const b of S.b){b.vx+=(Math.random()-.5)*620;b.vy-=230+Math.random()*330;b.age=Math.min(b.age,.3);b.high=0}tone(135,.28,{type:'sine',vol:.14,to:72});patter(9,.42,t=>sfx.clack(t,.4*(1-t),.6));S.b.slice(-3).forEach((b,i)=>squeak(b.k,.06+i*.1,.8,i%2===0));save()}
function doPick(){if(picking){picking=false;sfx.tap();return}if(!S.b.length||S.over){sfx.no();return}if(!S.pick){ask('夹子用完了','再给夹 1 次',()=>{S.pick=1;doPick()});return}picking=true;sfx.clack(0,.5,1.2);sfx.clack(.11,.6,1.35)}
function openMenu(){
  fxCut();sfx.tap();open({title:'点心滚滚',body:['左右滑动对准，松手放下。两个一样的碰到一起，就变成大一号的。做出这关要的点心就过关，堆过虚线太久，或者放完了，就停下来问你一句话。'],
    picH:112,pic(){for(let i=0;i<=LAST;i++){const x=-120+(i%5)*60,y=i<5?-28:30;g.save();g.translate(x,y);art(i,i===P.goal?25:20);g.restore()}},
    rows:SET_ROWS,btns:S.over?[{t:'这关重来',fn:()=>start(S.lv)}]:[{t:'接着玩'},{t:'这关重来',alt:true,fn:()=>start(S.lv)}].concat(S.lv!==1?[{t:'回到第 1 关',alt:true,fn:()=>start(1)}]:topLv>1?[{t:'去第 '+topLv+' 关',alt:true,fn:()=>start(topLv)}]:[])});
}

// ---- 画面 ----
let toolsY=0;
function layout(){
  sprites={};const y0=ST+62,bottom=H-SB-(TH<50?7:14)-TH-4;toolsY=bottom;
  const strip=34,room=bottom-14-y0-strip;                       // strip：下面那排「谁变成谁」
  sc=Math.min((CW-44)/BW,(room-14)/(BH+TOP));ox=X0+(CW-BW*sc)/2;oy=y0+TOP*sc+Math.max(0,(room-14-(BH+TOP)*sc)/2);
}
function draw(){
  g.fillStyle='#ffcb5c';g.fillRect(0,0,W,H);
  // 厨房瓷砖
  g.strokeStyle='#f7bb42';g.lineWidth=2;const t=44;g.beginPath();for(let x=(W/2)%t-t;x<W+t;x+=t){g.moveTo(x,0);g.lineTo(x,H)}for(let y=0;y<H;y+=t){g.moveTo(0,y);g.lineTo(W,y)}g.stroke();
  const q=quake>0&&!calm?Math.sin(now/18)*5*quake/.45:0;g.save();g.translate(q,0);
  // 蒸笼
  const wl=11,x=ox-wl,w=BW*sc+wl*2,h=BH*sc;
  box(x,oy+4,w,h+wl+4,14,'#9a6330');box(x,oy,w,h+wl,14,'#c98a4b');
  g.fillStyle='#fff1d9';g.fillRect(ox,oy-2,BW*sc,h+2);
  g.strokeStyle='#f3deba';g.lineWidth=1.5;g.beginPath();for(let i=1;i<9;i++){const xx=ox+BW*sc*i/9;g.moveTo(xx,oy);g.lineTo(xx,oy+h)}g.stroke();
  g.fillStyle='#e0a765';g.fillRect(x+3,oy+12,3,h-16);g.fillRect(x+w-6,oy+12,3,h-16);
  for(const yy of[.2,.8]){g.fillStyle='#8b5628';g.fillRect(x,oy+h*yy,wl,5);g.fillRect(x+w-wl,oy+h*yy,wl,5)}
  // 虚线
  const warn=danger&&Math.sin(now/90)>-.2;g.strokeStyle=warn?RED:'#d3a873';g.lineWidth=warn?3:2;g.setLineDash([7,6]);g.beginPath();g.moveTo(ox,oy);g.lineTo(ox+BW*sc,oy);g.stroke();g.setLineDash([]);
  // 手上的点心
  if(!S.over&&leftN()>0){const r=KIND[curK()].r,a=clamp(aim,r+1,BW-r-1),k=clamp(1-cool/.5,0,1);
    if(cool<=0&&!picking){let hit=BH-r;for(const b of S.b){const dx=Math.abs(b.x-a),m=b.r+r;if(dx<m)hit=Math.min(hit,b.y-Math.sqrt(m*m-dx*dx))}
      g.strokeStyle='rgba(140,86,40,.42)';g.lineWidth=2;g.setLineDash([3,7]);g.beginPath();g.moveTo(ox+a*sc,oy+2);g.lineTo(ox+a*sc,oy+Math.max(2,hit*sc));g.stroke();g.setLineDash([])}
    put(curK(),ox+a*sc,oy-(r+6)*sc,0,lerp(.3,1,ease(k)))}
  for(const b of S.b){b.pop=Math.min(1,b.pop+.06);const wob=b.pop<1&&!calm?1+Math.sin(b.pop*Math.PI)*.1:1;
    const bl=b.high>.35&&Math.sin(now/90)>0;const sk=b.sq&&!calm?clamp((now-b.sqT)/300,0,1):1;put(b.k,ox+b.x*sc,oy+b.y*sc,b.a,b.r/b.R*wob,sk<1?b.sq*.17*(1-sk)*Math.cos(sk*8):0);if(bl||picking){g.strokeStyle=picking?RED:'#ff5a4a';g.lineWidth=2.5;g.beginPath();g.arc(ox+b.x*sc,oy+b.y*sc,b.r*sc,0,TAU);g.stroke()}}
  g.restore();
  // 谁变成谁
  const sy=oy+h+wl+24,gap=Math.min((CW-24)/10,40);for(let i=0;i<=LAST;i++){const xx=X0+CW/2+(i-4.5)*gap,rr2=8+i*.55;g.save();g.translate(xx,sy);if(i===P.goal){g.strokeStyle=RED;g.lineWidth=3;g.beginPath();g.arc(0,0,rr2+4,0,TAU);g.stroke()}art(i,rr2,true);g.restore()}
  const ln=leftN();head('第 '+S.lv+' 关',P.limit?(ln>0?'还能放 '+ln+' 个':'放完了'):'做出'+KIND[P.goal].n,()=>art(P.goal,17,true));
  // 下一个
  const nx=ox+BW*sc-4,ny=oy-TOP*sc+4;
  if(ln>1){const left=aim>BW*.6,cx=left?ox+34:ox+BW*sc-34;box(cx-34,ny-2,68,30,15,'#fff1d9');text('下个',cx-13,ny+13,12,'#7d5310');g.save();g.translate(cx+17,ny+13);art(nextK(),Math.min(11,KIND[nextK()].r*.45),true);g.restore()}
  const s=picking?'点一个想拿走的':S.over?'':S.lv===1?(!S.drops?'左右滑动对准，松手放下':!merged?'往一样的上面放，碰到就会变大':merged<3?'变大啦，接着合':''):S.drops===0?'做出'+KIND[P.goal].n+'就过关':'';
  if(s){g.font=font(15);const tw=g.measureText(s).width+28,ty=oy+h*.16;box(X0+CW/2-tw/2,ty-17,tw,34,17,INK);text(s,X0+CW/2,ty,15,'#fff')}
  const tw=(CW-24-12)/2;
  tool('shake','shake',X0+12,toolsY,tw,'摇一摇',S.shake,doShake);
  tool('pick','pick',X0+24+tw,toolsY,tw,picking?'不夹了':'夹走一个',S.pick,doPick,picking);
}
// 点心先画好存起来，后面直接贴
function put(k,x,y,a,s,q){ // q：落地压扁一下，再弹回来
  const R=KIND[k].r*sc;let c=sprites[k];
  if(!c){c=document.createElement('canvas');const n=Math.ceil((R+3)*2*DPR);c.width=c.height=n;const o=c.getContext('2d');o.setTransform(DPR,0,0,DPR,n/2,n/2);art(k,R,false,o);sprites[k]=c;c.half=n/2/DPR}
  g.save();g.translate(x,y);if(q){g.translate(0,R*q);g.scale(1+q,1-q)}g.rotate(a);g.scale(s,s);g.drawImage(c,-c.half,-c.half,c.half*2,c.half*2);g.restore();
}
function art(k,R,plain,q){
  q=q||g;q.save();q.scale(R/50,R/50);q.lineCap=q.lineJoin='round';
  const C=(x,y,r,c)=>{q.beginPath();q.arc(x,y,r,0,TAU);q.fillStyle=c;q.fill()},E=(x,y,a,b,t,c)=>{q.save();q.translate(x,y);q.rotate(t);q.scale(a,b);q.beginPath();q.arc(0,0,1,0,TAU);q.restore();q.fillStyle=c;q.fill()};
  const L=(c,w,f)=>{q.beginPath();f();q.strokeStyle=c;q.lineWidth=w;q.stroke()},rim=(c,d)=>{C(0,0,50,d);C(0,-2,47,c)};
  const clip=(r)=>{q.save();q.beginPath();q.arc(0,-2,r,0,TAU);q.clip()};
  let fy=4,fc='#4a2b22',cheek='rgba(226,92,92,.45)';
  switch(k){
    case 0:rim('#a8322f','#7c201f');E(-16,-22,12,6,-.6,'#d0605a');L('#7c201f',4,()=>{q.moveTo(10,-38);q.quadraticCurveTo(24,-34,30,-22)});fc='#fff1e4';cheek='rgba(255,170,150,.5)';break;
    case 1:rim('#fffdf7','#dccfbd');E(-18,-24,12,6,-.6,'#ffffff');E(20,24,14,8,-.7,'#f3e9da');break;
    case 2:rim('#f0a63a','#c0741d');E(0,-14,36,24,0,'#f9c35f');for(const[x,y,t]of[[-10,-30,.4],[2,-34,-.3],[13,-28,.8],[-2,-23,.1],[-19,-22,-.6]])E(x,y,4.6,2.4,t,'#3a2a24');break;
    case 3:rim('#f58fae','#cf5f83');E(-18,-24,13,7,-.6,'#ffc3d3');q.save();q.translate(8,-32);q.rotate(.2);for(const s of[-1,0,1])E(s*8,Math.abs(s)*2,8,4,s*.6,'#5aa35c');q.restore();for(const[x,y]of[[-32,12],[30,16],[-20,32],[18,34],[34,-8]])E(x,y,1.8,2.8,.2,'#ffd9e2');break;
    case 4:rim('#8dbb55','#5f8b34');clip(47);for(let i=0;i<8;i++){q.save();q.rotate(i*TAU/8);L('#a9d072',5,()=>{q.moveTo(0,-26);q.quadraticCurveTo(9,-36,0,-50)});q.restore()}q.restore();for(const[x,y]of[[-28,-16],[24,-24],[33,10],[-34,14],[6,36],[-14,34],[0,-30]])C(x,y,1.9,'#cfe8a6');break;
    case 5:rim('#e7b06a','#b87b38');q.beginPath();for(let i=0;i<=40;i++){const a=i*TAU/40,r=42+Math.sin(a*7)*2.6;q.lineTo(Math.cos(a)*r,Math.sin(a)*r-2)}q.closePath();q.fillStyle='#7f7bd8';q.fill();
      {const cs=['#fff','#f9cc45','#f58fae','#9be0cf'];for(let i=0;i<14;i++){const a=i*TAU/14+.2,r=i%2?32:24;q.save();q.translate(Math.cos(a)*r,Math.sin(a)*r-2);q.rotate(a*3);L(cs[i%4],3.4,()=>{q.moveTo(-3,0);q.lineTo(3,0)});q.restore()}}
      C(0,-2,13,'#b87b38');C(0,0,11,'#ffe3b4');fy=99;break;
    case 6:rim('#e9b873','#b67b3c');C(0,-2,39,'#a85f2c');E(-14,-22,14,7,-.5,'#c27a42');fc='#3a1d12';cheek='rgba(255,150,110,.5)';break;
    case 7:for(let i=0;i<14;i++){const a=i*TAU/14;C(Math.cos(a)*42,Math.sin(a)*42,8.6,'#b9722a')}for(let i=0;i<14;i++){const a=i*TAU/14;C(Math.cos(a)*41,Math.sin(a)*41-2,8,'#e39c43')}C(0,-2,40,'#e39c43');L('#b9722a',3,()=>q.arc(0,-2,33,0,TAU));for(let i=0;i<8;i++){q.save();q.translate(0,-2);q.rotate(i*TAU/8);L('#c47d31',2.6,()=>{q.moveTo(0,-20);q.quadraticCurveTo(8,-26,0,-31);q.quadraticCurveTo(-8,-26,0,-20)});q.restore()}break;
    case 8:rim('#f7c83e','#c98f1c');clip(47);q.strokeStyle='#dca526';q.lineWidth=3.4;q.beginPath();for(let i=-3;i<=3;i++){q.moveTo(i*17-46,-50);q.quadraticCurveTo(i*17+4,0,i*17+46,50);q.moveTo(i*17+46,-50);q.quadraticCurveTo(i*17-4,0,i*17-46,50)}q.stroke();q.restore();E(-20,-26,13,6,-.6,'#ffe38a');E(0,8,25,14,0,'#f7c83e');break;
    case 9:rim('#fff4ea','#d9b9a4');for(let i=0;i<12;i++){const a=i*TAU/12;C(Math.cos(a)*39,Math.sin(a)*39-2,7.4,'#fff');C(Math.cos(a)*39-1,Math.sin(a)*39-4,4,'#ffe9ef')}
      C(0,-2,29,'#ffd4de');for(let i=0;i<6;i++){const a=i*TAU/6-Math.PI/2,x=Math.cos(a)*39,y=Math.sin(a)*39-4;q.save();q.translate(x,y);q.beginPath();q.moveTo(0,8);q.quadraticCurveTo(-9,0,-6,-5);q.quadraticCurveTo(0,-8,6,-5);q.quadraticCurveTo(9,0,0,8);q.fillStyle='#dc3b40';q.fill();E(0,-6,5,2.2,0,'#5aa35c');C(-2,0,.9,'#ffd9b0');C(2.4,1,.9,'#ffd9b0');q.restore()}fy=-1;break;
    case 10:rim('#5b4238','#3a2821');for(const[x,y,z]of[[-22,-18,7],[16,-26,5],[26,10,6],[-8,26,8],[-32,12,4],[8,-4,5]])C(x,y,z,'#46312a');L('#8a6a58',3,()=>{q.moveTo(-30,-6);q.lineTo(-14,2);q.lineTo(-20,14);q.moveTo(12,20);q.lineTo(20,30)});fy=99;break;
  }
  if(fy<90&&!plain||fy<90&&R>9){
    C(-13,fy,3.6,fc);C(13,fy,3.6,fc);L(fc,2.8,()=>q.arc(0,fy+1,5.500,.35,Math.PI-.35));E(-22,fy+7,5,3.2,0,cheek);E(22,fy+7,5,3.2,0,cheek);
  }
  q.restore();
}
if(!load())start(topLv);
begin();
if(S.over)showOver();
