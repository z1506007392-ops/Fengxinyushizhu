// ---- 叠叠针线盒 ----
const SLOT=7,NAMES=['纽扣','线轴','剪刀','毛线球','别针','蝴蝶结','针插','软尺','顶针','爱心布贴','小花','铃铛','拉链','小鱼布偶'];
// --- 关卡：先随便拆一遍，记下顺序，再照这个顺序发图案，所以每关都一定能过 ---
const HARD=[0,0,2,3,12,2,0,4,1,5,1,3,0,0,0,0,1,1,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,1,0,1,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0];                            // 每关挑过的种子：机器人乱点几乎过不了，但一定有解
function plan(lv){
  if(lv===1)return{n:12,kinds:3,L:3,z:2,w:4,h:4};
  const k=Math.min(lv-2,40);                       // 第 2 关直接上强度
  return{n:Math.min(132,66+Math.floor(k*1.5)*3),kinds:Math.min(14,11+Math.floor(k/3)),L:6,z:Math.min(12,6+Math.floor(k/4)),w:7,h:6};
}
const hits2=(a,b)=>Math.abs(a.x-b.x)<.99&&Math.abs(a.y-b.y)<.99;
function shapeOf(id,x,y,w,h){const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1,d=Math.abs(u)+Math.abs(v),r=Math.hypot(u,v);
  switch(id){case 0:return true;case 1:return d<=1.15;case 2:return r<=1.05;case 3:return Math.abs(u)<.4||Math.abs(v)<.4;case 4:return r>=.45;case 5:return Math.abs(u)>.25||Math.abs(v)<.35;case 6:return(Math.round(x)+Math.round(y))%2===0;default:return Math.abs(v)>.25||Math.abs(u)<.4}}
function board(p,r){
  const T=[];let guard=0;
  while(T.length<p.n&&guard++<60){
    for(let z=0;z<p.z&&T.length<p.n;z++){
      const half=(z+guard)%2===1,w=half?p.w-1:p.w,h=half?p.h-1:p.h,o=half?.5:0,id=Math.floor(r()*8),left=p.n-T.length;
      const want=Math.min(left,Math.ceil(p.n/p.z*(1.25-.5*z/p.z)));let cells=[];
      for(let y=0;y<h;y++)for(let x=0;x<Math.ceil(w/2);x++)if(shapeOf(id,x,y,w,h))cells.push([x,y]);
      mix(cells,r);let c=0;const zz=(guard-1)*p.z+z;
      for(const[x,y]of cells){if(c>=want)break;const m=w-1-x;T.push({x:x+o,y:y+o,z:zz});c++;if(m!==x&&c<want){T.push({x:m+o,y:y+o,z:zz});c++}}
    }}
  T.forEach((t,i)=>t.id=i);return T;
}
function covers(T){ // 每张被哪些盖着
  T.forEach(t=>{t.up=[];for(const s of T)if(s.z>t.z&&hits2(s,t))t.up.push(s.id)});
}
function order(T,r){ // 一种能拆完的顺序；偏向先拆上面的，也会顺着一处往下挖
  const gone=new Set(),left=T.slice(),out=[];let lastT=null;
  while(left.length){const free=left.filter(t=>t.up.every(u=>gone.has(u)));let c=null;
    if(lastT&&r()<.35){const under=free.filter(t=>hits2(t,lastT));if(under.length)c=under[Math.floor(r()*under.length)]}
    if(!c)c=free[Math.floor(r()*free.length)];gone.add(c.id);left.splice(left.indexOf(c),1);out.push(c);lastT=c}
  return out;
}
function deal(seq,kinds,L,r,tray){ // 按顺序发图案；tray 是槽里已经有的 {图案:张数}
  const openK={};let held=0;for(const k in tray){openK[k]=tray[k];held+=tray[k]}
  let rem=seq.length,need=Object.keys(openK).reduce((s,k)=>s+3-openK[k],0),pool=[];const kn=[];for(let i=0;i<kinds;i++)kn.push(i);
  const fresh=()=>{if(!pool.length)pool=mix(kn.slice(),r);const i=pool.findIndex(k=>!(k in openK));return i<0?null:pool.splice(i,1)[0]};
  if(rem<need||(rem-need)%3)return null;const out=[];
  // 走完这一步以后，最多的那种还来得及凑齐，才算安全
  const safe=(k,n)=>{if(n===3)return true;let mx=n;for(const q in openK)if(q!==String(k))mx=Math.max(mx,openK[q]);return held+1+3-mx<=SLOT};
  for(let q=0;q<seq.length;q++){
    const ks=Object.keys(openK).filter(k=>safe(k,openK[k]+1)),canNew=rem-need>=3&&held+1<=L&&safe(-1,1);let k=null;
    if(canNew&&(!ks.length||r()<.66)){k=fresh();if(k!==null){openK[k]=0;need+=3}}
    if(k===null){if(!ks.length)return null;const two=ks.filter(k=>openK[k]===2),one=ks.filter(k=>openK[k]<2);
      k=held>=L&&two.length?two[Math.floor(r()*two.length)]:one.length&&r()<.6?one[Math.floor(r()*one.length)]:ks[Math.floor(r()*ks.length)]}
    k=+k;out.push(k);openK[k]++;need--;rem--;held++;if(openK[k]===3){delete openK[k];held-=3}
  }
  return out;
}
function make(lv){
  const p=plan(lv);
  for(let t=HARD[lv]||0;;t++){const r=rng(lv*6151+t*7477+97),T=board(p,r);if(T.length!==p.n)continue;covers(T);const seq=order(T,r),ks=deal(seq,p.kinds,p.L,r,{});if(!ks)continue;
    seq.forEach((s,i)=>s.k=ks[i]);return{T,seq:seq.map(s=>s.id)}}
}
// --- 状态：on 在桌上，side 在旁边，其余已经拿走 ---
let lv=1,T=[],on=[],tray=[],side=[],past=[],undos=3,outs=1,mixes=1,over=false,done=false,fly=[],puffs=[],maxLv=store.get('sew.top')||1,bump=null;
function begin1(n){Voice.stop();lv=n;const m=make(n);T=m.T;on=T.map(()=>true);tray=[];side=[];past=[];undos=3;outs=1;mixes=1;over=done=false;fly=[];puffs=[];layout();enter=now;if(!calm)patter(16,.6,t=>hiss(.03,{at:t,f:1500+Math.random()*1400,q:1.4,vol:.24}));poke(1200);save()}
let enter=-9999;
const isFree=i=>on[i]&&T[i].up.every(u=>!on[u]);
const leftN=()=>on.filter(Boolean).length+side.length;
function save(){if(done){store.set('sew.now',null);return}store.set('sew.now',{v:1,lv,ks:T.map(t=>t.k),on:on.map(Number),tray,side,undos,outs,mixes,over})}
function load(){
  const d=store.get('sew.now');
  try{if(d&&d.v===1&&d.lv>0){const m=make(d.lv|0);if(!Array.isArray(d.ks)||d.ks.length!==m.T.length||d.on.length!==m.T.length||d.ks.some(k=>!NAMES[k])||!d.tray.concat(d.side).every(i=>m.T[i]))return false;
    lv=d.lv|0;T=m.T;T.forEach((t,i)=>t.k=d.ks[i]);on=d.on.map(Boolean);tray=d.tray;side=d.side;undos=d.undos|0;outs=d.outs|0;mixes=d.mixes|0;over=!!d.over;
    const c={};T.forEach((t,i)=>{if(on[i]||tray.includes(i)||side.includes(i))c[t.k]=(c[t.k]||0)+1});if(Object.values(c).some(n=>n%3)||!leftN())return false;return true}}catch(e){}
  return false;
}
// 每样东西有自己的声音：纽扣蹦两下，剪刀咔嚓，铃铛叮铃铃……
const FEEL=[
  ()=>{sfx.clack(0,.7,1.5);sfx.clack(.08,.4,1.75)},                                                                                      // 纽扣
  ()=>patter(6,.2,(t,i)=>{tone(520+i%2*130,.035,{at:t,type:'sine',vol:.13});hiss(.015,{at:t,f:1500,vol:.1})}),                           // 线轴骨碌碌
  ()=>{hiss(.05,{f:5200,q:3,vol:.3});hiss(.08,{at:.09,f:3600,to:6800,q:4,vol:.34});tone(2900,.07,{at:.13,type:'sine',vol:.05})},        // 剪刀咔嚓
  ()=>{hiss(.18,{f:560,to:260,q:.7,vol:.55});tone(340,.14,{type:'sine',to:170,vol:.32});tone(270,.1,{at:.15,type:'sine',to:150,vol:.18})}, // 毛线球「噗」，弹一下
  ()=>{tone(3136,.3,{type:'sine',vol:.07});tone(4699,.16,{type:'sine',vol:.035});tone(3136,.12,{at:.09,type:'sine',vol:.03})},           // 别针「叮」
  ()=>{hiss(.17,{f:2400,to:7000,q:1.3,vol:.34,up:.11});hiss(.13,{at:.18,f:6800,to:3000,q:1.3,vol:.3,up:.03})}, // 蝴蝶结，丝带轻轻一抽
  ()=>{[0,.055,.11].forEach((at,i)=>{tone(1250+i*220,.028,{at,type:'sine',to:760,vol:.2,up:.003});hiss(.012,{at,f:4600,q:.7,vol:.34})})}, // 针插，扎三下
  ()=>{hiss(.18,{f:700,to:3000,q:6,vol:.34});sfx.clack(.18,.6,1.2)},                                                                     // 软尺「嗖——嗒」
  ()=>{tone(1865,.16,{type:'sine',vol:.11});tone(2810,.1,{type:'sine',vol:.07});tone(4120,.05,{type:'sine',vol:.05})},                   // 顶针「当」
  ()=>{for(const at of[0,.17]){tone(at?165:205,.13,{at,type:'sine',to:85,vol:.38});tone(at?330:410,.08,{at,to:180,vol:.2});hiss(.03,{at,f:420,vol:.2})}}, // 爱心，扑通扑通
  ()=>[0,1,2,3].forEach(i=>play('glass',Band.tune(i,74),{at:i*.065,vol:.7})),                                                            // 小花，开了
  ()=>[0,.07,.14].forEach((at,i)=>{tone(2637,.14,{at,type:'sine',vol:.075-i*.015});tone(3520+i*60,.1,{at,type:'sine',vol:.05-i*.01})}), // 铃铛
  ()=>patter(10,.2,(t,i)=>hiss(.018,{at:t,f:1500+i*380,q:3,vol:.3})),                                                                    // 拉链
  ()=>[0,.08,.17].forEach((at,i)=>tone(330+i*110,.075,{at,type:'sine',to:820+i*240,vol:.17}))];                                          // 小鱼吐泡泡
function snap(){past.push({on:on.slice(),tray:tray.slice(),side:side.slice()});if(past.length>150)past.shift()}
function choose(i,fromSide){
  if(over||done||tray.length>=SLOT)return;const a=fromSide?sidePos(side.indexOf(i)):tilePos(T[i]);
  buzz(8);snap();if(fromSide){side.splice(side.indexOf(i),1);layout()}else on[i]=false;
  // 一样的排在一起
  let at=tray.length;for(let q=tray.length-1;q>=0;q--)if(T[tray[q]].k===T[i].k){at=q+1;break}
  tray.splice(at,0,i);const same=tray.filter(q=>T[q].k===T[i].k);fly.push({i,x:a.x,y:a.y,s:a.s,t:0,d:.2,n:same.length});FEEL[T[i].k](); // 飞过去，落进槽里的声音在 step
  say(NAMES[T[i].k]+'，槽里第'+same.length+'个');
  if(same.length===3){tray=tray.filter(q=>!same.includes(q));puffs.push({ids:same,at,t:0,kept:tray.slice()});buzz(25);}
  if(!leftN()&&!tray.length){done=true;if(lv+1>maxLv){maxLv=lv+1;store.set('sew.top',maxLv)}setTimeout(()=>{if(done){confetti(80);sfx.win();praise({win:true,at:.6})}},420);setTimeout(winDlg,1100)}
  else if(tray.length>=SLOT){over=true;setTimeout(()=>{if(over&&!dlg){sfx.lose();loseDlg()}},420)}
  else if(tray.length===SLOT-1&&same.length<3)sfx.near();
  save();poke(900);
}
function undo(){
  if(!past.length||done){sfx.no();return}if(!undos){ask('撤回用完了','再给 3 次撤回',()=>{undos=3;undo()});return}const p=past.pop();on=p.on;tray=p.tray;side=p.side;layout();undos--;over=false;fly=[];puffs=[];sfx.undo();save()}
function moveOut(){
  if(!tray.length||done){sfx.no();return}if(!outs){ask('移出用完了','再给 1 次移出',()=>{outs=1;moveOut()});return}outs--;over=false;const n=Math.min(3,tray.length),m=tray.splice(0,n);side.push(...m);pg=99;layout();past=[];fly=[];puffs=[];sfx.out();save();poke(500)}
function shuffleOk(){const c={};tray.forEach(i=>c[T[i].k]=(c[T[i].k]||0)+1);const mx=Math.max(0,...Object.values(c));return!tray.length||tray.length+(3-mx)<=SLOT}
function reshuffle(){
  if(done||!leftN()){sfx.no();return}
  if(!shuffleOk()){sfx.no();hintMsg='槽里太满了，先移出 3 个再洗牌';hintT=now;poke(2400);return}
  if(!mixes){ask('洗牌用完了','再给 1 次洗牌',()=>{mixes=1;reshuffle()});return}
  const c={};tray.forEach(i=>c[T[i].k]=(c[T[i].k]||0)+1);const rest=T.filter((t,i)=>on[i]).map(t=>({id:t.id,x:t.x,y:t.y,z:t.z,up:t.up.filter(u=>on[u])}));
  const kinds=new Set(T.filter((t,i)=>on[i]||tray.includes(i)||side.includes(i)).map(t=>t.k)),r=rng(Math.floor(Math.random()*1e9));
  for(let t=0;t<200;t++){const seq=order(rest,r).map(s=>s.id);side.forEach(i=>seq.splice(Math.floor(r()*(seq.length+1)),0,i));
    const ks=deal(seq,Math.max(plan(lv).kinds,3),Math.max(plan(lv).L,3),r,c);if(!ks)continue;
    seq.forEach((i,q)=>T[i].k=ks[q]);mixes--;over=false;past=[];spin=now;poke(700);sfx.mix();if(!calm)patter(12,.5,t=>hiss(.035,{at:t,f:1300+Math.random()*1500,q:1.4,vol:.22}));save();return}
  sfx.no();
}
let spin=-9999,hintMsg='',hintT=-9999;
function winDlg(){if(!done)return;const n=lv;open({title:'第 '+n+' 关，收拾干净了',body:[],picH:84,pic:()=>{[0,5,9].forEach((k,i)=>{g.save();g.translate((i-1)*70,0);g.rotate((i-1)*.12);tile(k,-30,-30,60,true);g.restore()})},btns:[{t:'下一关',fn:()=>begin1(n+1)}]})}
function loseDlg(){
  const b=[];b.push({t:'移出 3 个，接着玩',fn:moveOut});if(past.length)b.push({t:'撤回一步',alt:b.length>0,fn:undo});
  b.push({t:'这关重来',alt:b.length>0,fn:()=>begin1(lv)});open({title:'槽放满了',body:['还剩 '+leftN()+' 个没收。这关一定能过，换个顺序试试。'],btns:b});
}
function openMenu(){
  fxCut();sfx.tap();open({title:'叠叠针线盒',body:['点没被压住的东西，放进下面的槽。凑齐三个一样的就收走，全部收完过关。槽里放满 7 个就输了。'],
    rows:SET_ROWS,btns:[{t:'接着玩',fn:()=>game.back()},{t:'这关重来',alt:true,fn:()=>begin1(lv)}].concat(lv!==1?[{t:'回到第 1 关',alt:true,fn:()=>begin1(1)}]:maxLv>1?[{t:'去第 '+maxLv+' 关',alt:true,fn:()=>begin1(maxLv)}]:[])});
}
const game={
  touch:'stitch',
  save,back(){if(over)loseDlg()},
  down(x,y){
    if(over||done||now-spin<350||!calm&&now-enter<600)return; // 东西还在往下落、没显出来，先不让点
    for(const q of sideOn()){const p=sidePos(q);if(x>=p.x&&x<=p.x+p.s&&y>=p.y&&y<=p.y+p.s){choose(side[q],true);return}}
    let m=-1;for(let i=0;i<T.length;i++)if(on[i]){const p=tilePos(T[i]);if(x>=p.x&&x<=p.x+p.s&&y>=p.y&&y<=p.y+p.s&&(m<0||T[i].z>T[m].z))m=i}
    if(m<0)return false;if(isFree(m))choose(m);else{buzz(20);bump={i:m,t:now};tone(150,.1,{type:'sine',to:85,vol:.3});hiss(.06,{f:480,vol:.24});hiss(.05,{at:.1,f:420,vol:.16});poke(300)} // 压着的：布底下闷闷两下
  },
  step(dt){fly=fly.filter(f=>(f.t+=dt)<f.d||(tone(300,.06,{type:'sine',to:190,vol:.13}),f.n<3&&play('box',Band.tune(f.n-1,72),{vol:1.3}),false)); // 落进槽里「嗒」，八音盒跟一个音，三个凑成一个和弦
    puffs=puffs.filter(p=>{p.t+=dt;if(!p.rang&&p.t>=.2){p.rang=true;[0,1,2,3,4].forEach(q=>play('box',Band.tune(q,72),{at:q*.055,vol:1.3}));hiss(.24,{at:.04,f:900,to:4200,q:2.2,vol:.11,up:.04});if(!done)praise({at:.2,mum:leftN()+tray.length<4})}return p.t<.5}); // 三个收走，拉链声，再夸一句
    if(dt&&(fly.length||puffs.length))poke(100)},
  draw
};

// ---- 画面 ----
let TS=48,bx=0,by=0,toolsY=0,trayY=0,sideY=0,sideN=1,sideP=0,pg=0,SS=40,tx0=0;
function layout(){
  toolsY=H-SB-(TH<50?7:14)-TH-4;SS=Math.min((CW-24-16)/SLOT,52);trayY=toolsY-(TH<50?12:16)-(SS+12);{const mx=H-ST-SB<590?2:3;sideN=Math.min(mx,Math.ceil(side.length/8))||1;sideP=side.length>mx*8?mx*8-1:0;pg=sideP?Math.min(pg,Math.ceil(side.length/sideP)-1):0}sideY=trayY-(SS*.82+5)*sideN-4;const y0=ST+62,room=(side.length?sideY:trayY)-(TH<50?6:12)-y0;
  const p=plan(lv);TS=Math.min((CW-20)/7,room/7,62);if(lv===1)TS=Math.min((CW-40)/p.w,room/p.h,64);
  bx=X0+CW/2-p.w*TS/2;by=y0+(room-p.h*TS)/2;tx0=X0+CW/2-SS*SLOT/2;
}
const tilePos=t=>({x:bx+t.x*TS,y:by+t.y*TS-t.z*.6,s:TS});
// 移出来的：8 个一排，谁也不压着谁。2～3 排放不下就分页：sideP 是一页放几个（0 = 不用分页），最后一格是翻页的按钮，pg 是第几页
const sideOn=()=>side.map((_,q)=>q).filter(q=>!sideP||Math.floor(q/sideP)===pg);
function sideCell(q,per,m){const s=SS*.82,st=SS*.86,r=Math.floor(q/per);return{x:X0+CW/2-((m-1)*st+s)/2+(q-r*per)*st,y:sideY+r*(s+5),s}}
function sidePos(q){if(sideP)return sideCell(q-pg*sideP,8,8);const per=Math.ceil(side.length/sideN);return sideCell(q,per,Math.min(per,side.length-Math.floor(q/per)*per))}
function flip(){pg=(pg+1)%Math.ceil(side.length/sideP);hiss(.13,{f:2600,to:1200,vol:.24,up:.02});hiss(.05,{at:.1,f:1700,vol:.1});say('移出来的，第'+(pg+1)+'页');poke(300)}
const trayPos=q=>({x:tx0+q*SS+1.5,y:trayY+7,s:SS-3});
function tile(k,x,y,s,free,a){
  const r=s*.2,e=s*.08;box(x+1,y+e,s-2,s-1,r,free?'#c9b28d':'#6d8a7c');box(x+1,y,s-2,s-2-e,r,free?'#fffaf0':'#b3bfae');
  g.save();rr(x+s*.09,y+s*.08,s*.82,s*.76,r*.7);g.strokeStyle=free?'#e6d3b2':'#9fae9b';g.lineWidth=Math.max(1,s*.028);g.setLineDash([s*.07,s*.055]);g.stroke();g.restore();
  g.save();g.translate(x+s/2,y+s*.46);g.scale(s/64,s/64);if(!free)g.globalAlpha*=.5;pic(k);g.restore();
}
function draw(){
  // 切割垫
  g.fillStyle='#2f7f6d';g.fillRect(0,0,W,H);const u=26;g.lineWidth=1;g.strokeStyle='#3b8c79';g.beginPath();for(let x=X0+CW/2%u-u*20;x<W;x+=u){if(x<0)continue;g.moveTo(x,0);g.lineTo(x,H)}for(let y=0;y<H;y+=u){g.moveTo(0,y);g.lineTo(W,y)}g.stroke();
  g.strokeStyle='#5aa692';g.lineWidth=1.5;g.beginPath();g.moveTo(0,by-10);g.lineTo(W,by-10);for(let x=X0+CW/2%u,i=0;x<W;x+=u/2,i++){g.moveTo(x,by-10);g.lineTo(x,by-10-(i%2?4:8))}g.stroke();
  const sp=clamp((now-spin)/600,0,1),en=clamp((now-enter)/700,0,1);
  const idx=T.map((t,i)=>i).filter(i=>on[i]).sort((a,b)=>T[a].z-T[b].z||T[a].y-T[b].y);
  idx.forEach((i,q)=>{const p=tilePos(T[i]);let x=p.x,y=p.y;
    if(en<1&&!calm){const k=ease((en*1.6-q/idx.length*.6));y-=(1-k)*60;g.globalAlpha=clamp(k*1.5,0,1)}
    if(bump&&bump.i===i&&now-bump.t<240&&!calm)x+=Math.sin((now-bump.t)/20)*3;
    g.save();if(sp<1&&!calm){const c=Math.abs(Math.cos(sp*Math.PI));g.translate(x+TS/2,0);g.scale(Math.max(.06,c),1);g.translate(-x-TS/2,0)}
    tile(T[i].k,x,y,TS,isFree(i));g.restore();g.globalAlpha=1});
  sideOn().forEach(q=>{const p=sidePos(q);tile(T[side[q]].k,p.x,p.y,p.s,true)});
  if(sideP){const p=sideCell(sideP,8,8),d=hot('flip',p.x-2,p.y-2,p.s+4,p.s+4,flip)?2:0;if(!d)box(p.x+1,p.y+3,p.s-2,p.s-2,9,EDGE);box(p.x+1,p.y+d,p.s-2,p.s-2,9,GREEN);text('翻页',p.x+p.s/2,p.y+d+p.s*.31,12,'#fff');text((pg+1)+'/'+Math.ceil(side.length/sideP),p.x+p.s/2,p.y+d+p.s*.68,12,'#fff')}
  // 槽
  const tw=SS*SLOT+14,x=X0+CW/2-tw/2;box(x,trayY+5,tw,SS+12,16,'#1c5347');box(x,trayY,tw,SS+12,16,tray.length>=6&&!done?'#b5483d':'#7a4b2e');
  for(let q=0;q<SLOT;q++){const p=trayPos(q);box(p.x,p.y,p.s,p.s,9,'rgba(0,0,0,.2)')}
  const flying=new Set(fly.map(f=>f.i)),p0=puffs[puffs.length-1];
  if(p0&&p0.t<.24){ // 三个先并排站一下，再收走
    const list=tray.slice();list.splice(Math.min(p0.at-2,list.length),0,...p0.ids);list.forEach((i,q)=>{if(!flying.has(i)){const p=trayPos(q);tile(T[i].k,p.x,p.y,p.s,true)}});
    fly.forEach(f=>{const q=list.indexOf(f.i);if(q>=0)flyDraw(f,trayPos(q))})
  }else{
    tray.forEach((i,q)=>{if(!flying.has(i)){const p=trayPos(q);tile(T[i].k,p.x,p.y,p.s,true)}});fly.forEach(f=>{const q=tray.indexOf(f.i);if(q>=0)flyDraw(f,trayPos(q))});
    puffs.forEach(p=>{const k=clamp((p.t-.24)/.26,0,1);if(k>0&&k<1)p.ids.forEach((i,q)=>{const a=trayPos(clamp(p.at-2+q,0,SLOT-1)),m=trayPos(clamp(p.at-1,0,SLOT-1)),xx=lerp(a.x,m.x,k),s=a.s*(1-k*.8);g.globalAlpha=1-k;tile(T[i].k,xx+(a.s-s)/2,a.y-k*26+(a.s-s)/2,s,true);g.globalAlpha=1})})}
  head('第 '+lv+' 关','还剩 '+leftN()+' 个');
  let m='';if(now-hintT<2200)m=hintMsg;else if(lv===1&&!done&&!over&&T.length-leftN()<4)m=tray.length?'凑齐三个一样的，就收走了':'点亮着的东西，收进下面的槽';
  if(m){g.font=font(15);const w=g.measureText(m).width+30,y=trayY-24;box(X0+CW/2-w/2,y-17,w,34,17,INK);text(m,X0+CW/2,y,15,'#fff')}
  const bw=(CW-24-20)/3;tool('undo','undo',X0+12,toolsY,bw,'撤回',undos,undo);tool('out','out',X0+22+bw,toolsY,bw,'移出 3 个',outs,moveOut);tool('mix','mix',X0+32+bw*2,toolsY,bw,'洗牌',mixes,reshuffle);
}
function flyDraw(f,p){const k=inout(f.t/f.d),s=lerp(f.s,p.s,k);tile(T[f.i].k,lerp(f.x,p.x,k),lerp(f.y,p.y,k)-Math.sin(k*Math.PI)*14,s,true)}
// 14 种图案，都画在 ±24 的格子里
function pic(k){
  g.lineCap=g.lineJoin='round';const P=(c,f)=>{g.beginPath();f();g.fillStyle=c;g.fill()},L=(c,w,f)=>{g.beginPath();f();g.strokeStyle=c;g.lineWidth=w;g.stroke()},E=(x,y,a,b,t,c)=>{g.save();g.translate(x,y);g.rotate(t);g.scale(a,b);g.beginPath();g.arc(0,0,1,0,TAU);g.restore();g.fillStyle=c;g.fill()};
  switch(k){
    case 0:dot(0,1,21,'#1f5fae');dot(0,-1,20,'#3d86dd');L('#2a6cc0',2.5,()=>g.arc(0,-1,14,0,TAU));for(const[x,y]of[[-5,-6],[5,-6],[-5,4],[5,4]])dot(x,y,3,'#16406f');L('#ffe08a',2.4,()=>{g.moveTo(-5,-6);g.lineTo(5,4);g.moveTo(5,-6);g.lineTo(-5,4)});break;
    case 1:box(-15,-21,30,8,3,'#c08a52');box(-15,13,30,8,3,'#a87342');box(-12,-13,24,26,3,'#e2483d');for(const y of[-8,-2,4,10])L('#b62f27',2,()=>{g.moveTo(-12,y-1);g.lineTo(12,y+2)});L('#e2483d',2.4,()=>{g.moveTo(12,8);g.quadraticCurveTo(22,10,20,20)});break;
    case 2:for(const s of[-1,1]){L('#8a97a6',5.500,()=>{g.moveTo(s*3,3);g.lineTo(-s*11,-20)});L('#f58a2c',5,()=>{g.moveTo(9*s+7,13);g.arc(9*s,13,7,0,TAU)})}dot(0,1,2.6,'#4d5866');break;
    case 3:dot(-1,1,20,'#d9468f');dot(-1,-1,19,'#f06bab');for(const[a,b]of[[-14,-6],[-4,-15],[6,-15]])L('#c23a7c',2.3,()=>{g.moveTo(a-3,b+14);g.quadraticCurveTo(a+8,b-2,a+18,b+18)});L('#ffb3d6',2.3,()=>{g.moveTo(-16,7);g.quadraticCurveTo(0,-4,15,7);g.moveTo(-12,13);g.quadraticCurveTo(0,4,10,13)});L('#f06bab',2.6,()=>{g.moveTo(10,14);g.quadraticCurveTo(16,24,23,16)});break;
    case 4:g.save();g.rotate(-.5);L('#7d8b99',3.6,()=>{g.moveTo(-16,7);g.lineTo(16,7);g.moveTo(-16,7);g.arc(-16,2,5,Math.PI/2,Math.PI*1.5);g.lineTo(14,-7)});box(11,-11,13,22,6,'#37b0a2');box(14,-7,4,14,2,'#7fd8cd');g.restore();break;
    case 5:P('#8c5fd0',()=>{g.moveTo(0,0);g.bezierCurveTo(-10,-17,-24,-14,-22,0);g.bezierCurveTo(-24,14,-10,15,0,0)});P('#8c5fd0',()=>{g.moveTo(0,0);g.bezierCurveTo(10,-17,24,-14,22,0);g.bezierCurveTo(24,14,10,15,0,0)});P('#7447ba',()=>{g.moveTo(-3,3);g.lineTo(-13,21);g.lineTo(-5,19);g.lineTo(0,6);g.lineTo(5,19);g.lineTo(13,21);g.lineTo(3,3)});box(-6,-6,12,12,4,'#b190ea');break;
    case 6:E(0,5,21,16,0,'#c9322c');E(0,3,20,15,0,'#ea4f42');for(const x of[-11,0,11])L('#c9322c',2,()=>{g.moveTo(0,-11);g.quadraticCurveTo(x*1.6,2,x,17)});P('#4f9e4c',()=>{for(let i=0;i<10;i++){const a=i*TAU/10,r=i%2?3.500:10;g.lineTo(Math.cos(a)*r,-10+Math.sin(a)*r*.6)}});for(const[x,y,c]of[[-13,-19,'#f9cc45'],[13,-20,'#4a86dc']]){L('#8a97a6',2,()=>{g.moveTo(x*.7,-3);g.lineTo(x,y)});dot(x,y,3.6,c)}break;
    case 7:dot(-3,-2,19,'#d99a13');dot(-3,-3,18,'#f9cc45');box(-3,8,27,9,2,'#f9cc45');dot(-3,-3,7,'#fff6d6');dot(-3,-3,3,'#d99a13');for(let i=0;i<4;i++)L('#7a5510',2,()=>{g.moveTo(4+i*5,12);g.lineTo(4+i*5,17)});for(let i=0;i<9;i++){const a=.6+i*.6;L('#b07d10',1.8,()=>{g.moveTo(-3+Math.cos(a)*13,-3+Math.sin(a)*13);g.lineTo(-3+Math.cos(a)*16.500,-3+Math.sin(a)*16.500)})}break;
    case 8:P('#6f8aa6',()=>{g.moveTo(-16,19);g.lineTo(-11,-10);g.quadraticCurveTo(0,-28,11,-10);g.lineTo(16,19);g.closePath()});P('#9db5cc',()=>{g.moveTo(-13,14);g.lineTo(-9,-9);g.quadraticCurveTo(0,-23,9,-9);g.lineTo(13,14);g.closePath()});box(-18,13,36,8,4,'#54708d');for(const[x,y]of[[-5,-8],[4,-8],[0,-2],[-7,-1],[7,-1],[-4,5],[5,5]])dot(x,y,1.7,'#54708d');break;
    case 9:P('#e85d9c',()=>{});P('#ff8f5c',()=>{g.moveTo(0,20);g.bezierCurveTo(-32,-2,-18,-26,0,-10);g.bezierCurveTo(18,-26,32,-2,0,20)});g.save();g.scale(.76,.76);g.translate(0,.5);g.setLineDash([4,4]);L('#fff3e4',3,()=>{g.moveTo(0,18);g.bezierCurveTo(-30,-3,-17,-24,0,-9);g.bezierCurveTo(17,-24,30,-3,0,18)});g.restore();break;
    case 10:for(let i=0;i<6;i++){const a=i*TAU/6;E(Math.cos(a)*12.500,Math.sin(a)*12.500,9.500,7.500,a,i%2?'#8fd0f2':'#6bbbe8')}dot(0,0,7,'#fff');dot(0,0,4,'#f9cc45');break;
    case 11:L('#a97413',3,()=>g.arc(0,-17,4,0,TAU));P('#d9961d',()=>{g.moveTo(-19,12);g.quadraticCurveTo(-13,6,-13,-4);g.quadraticCurveTo(-12,-17,0,-17);g.quadraticCurveTo(12,-17,13,-4);g.quadraticCurveTo(13,6,19,12);g.closePath()});L('#ffe39a',3.4,()=>{g.moveTo(-7,-7);g.quadraticCurveTo(-7,1,-9,5)});dot(0,17,5,'#8f5d0c');box(-20,9,40,6,3,'#b97c12');break;
    case 12:box(-14,-22,11,44,2,'#33406e');box(3,-22,11,44,2,'#33406e');for(let i=0;i<8;i++)box(i%2?-3:-4,-20+i*5.300,7,3.2,1,i<3?'#c9d2dd':'#c9d2dd');box(-6,-6,12,10,3,'#e2483d');box(-3,2,6,15,3,'#e2483d');dot(0,13,1.6,'#fff');break;
    case 13:P('#6aa52f',()=>{g.moveTo(8,0);g.lineTo(23,-13);g.quadraticCurveTo(18,0,23,13);g.closePath()});E(-3,0,19,13,0,'#8cc84b');P('#6aa52f',()=>{g.moveTo(-4,-12);g.quadraticCurveTo(4,-22,10,-9)});L('#6aa52f',2.2,()=>{g.moveTo(-8,-10);g.quadraticCurveTo(-2,0,-8,10)});dot(-14,-3,3.4,'#fff');dot(-14,-3,1.8,'#2c3a18');g.setLineDash([3,3]);L('#e8f7d2',1.8,()=>{g.moveTo(0,-6);g.lineTo(9,-4);g.moveTo(0,1);g.lineTo(10,1);g.moveTo(0,7);g.lineTo(8,5)});g.setLineDash([]);break;
  }
}
if(!load())begin1(Math.max(1,maxLv));
begin();
if(over)loseDlg();
