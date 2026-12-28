// ---- 麻将对对收 ----
const SLOT=4,RATIO=1.24,KINDS=39; // 0-8 万，9-17 条，18-26 筒，27-33 东南西北中發白，34-37 梅兰竹菊，38 猫
const NUM='一二三四五六七八九',NAMES=[...NUM].map(c=>c+'万').concat([...NUM].map(c=>c+'条'),[...NUM].map(c=>c+'筒'),['东','南','西','北','中','发','白板','梅','兰','竹','菊','小猫']);
// 牌面上的字，轮廓取自 LXGW Marker Gothic。Copyright 2024 The LXGW Marker Gothic Project Authors (https://github.com/lxgw/LxgwMarkerGothic)，SIL Open Font License 1.1，全文见 https://openfontlicense.org 。加字用 glyphs.py
const GLYPH={"一":"M-86 0V10H86V0Z","二":"M-82 59V68H82V59ZM-70 -50V-41H73V-50Z","三":"M-82 71V81H82V71ZM-67 0V9H67V0ZM-77 -75V-65H77V-75Z","四":"M29 15V-59H64V15ZM-64 -59H-25Q-25 -35 -35 -15Q-45 5 -64 20ZM-64 65V36Q-35 16 -20 -7Q-6 -30 -5 -59H10V25H64V65ZM-83 82H-64V74H64V82H84V-69H-83Z","五":"M38 1 25 71H-24L-9 1ZM58 -9H-7L6 -65H77V-74H-78V-65H-13L-26 -9H-71V1H-28L-43 71H-86V81H86V71H44Z","六":"M59 80 78 77 47 -22 28 -19ZM-60 81 -29 -19 -47 -22 -78 78ZM9 -86H-10V-54H-86V-44H86V-54H9Z","七":"M86 -27 82 -37 -28 -16V-79H-47V-12L-86 -5L-82 5L-47 -2V81H81V71H-28V-6Z","八":"M-30 -60 -49 -63 -86 68 -68 70ZM27 -83 9 -80 68 84 86 80Z","九":"M66 70H35V-33H-18L-1 -89L-20 -92L-37 -33H-85V-23H-40L-72 87L-53 90L-21 -23H15V80H85V36H66Z","萬":"M10 -5H49V9H10ZM-49 -5H-9V9H-49ZM10 -15V-29H49V-15ZM-9 -15H-49V-29H-9ZM49 19V21H68V-39H-49V-42H-68V23H-49V19H-9V30H-60V27H-79V87H-60V39H-9V56L-50 58L-49 68L29 63L31 70L49 68L43 43L24 46L26 54L10 55V39H59V73L39 71L37 80L79 85V30H10V19ZM51 -86H31V-69H-29V-86H-48V-69H-88V-59H-48V-47H-29V-59H31V-47H51V-59H88V-69H51Z","东":"M65 76 80 69 43 27 29 34ZM-82 73 -69 80 -27 40 -40 34ZM-70 16H-7V73L-38 70L-40 79L12 85V16H72V6H12V-26H-7V6H-46L-17 -52H86V-62H-12L-1 -84L-19 -86L-31 -62H-86V-52H-36Z","南":"M51 48H12V28H56V19H36L40 -13L22 -14L17 19H-10L-14 -14L-33 -13L-30 19H-52V28H-8V48H-47V58H-8V84H12V58H51ZM86 -60H10V-87H-10V-60H-86V-50H-10V-29H-59V-33H-78V86H-59V-19H62V74L38 71L36 81L81 86V-29H10V-50H86Z","西":"M60 37H31V-17H60ZM-60 71V53Q-40 36 -28 19Q-15 2 -9 -17H12V47H60V71ZM-60 -17H-29Q-38 12 -60 34ZM12 -27H-7Q-4 -42 -3 -60H12ZM86 -60V-70H-86V-60H-22Q-23 -41 -26 -27H-60V-31H-79V85H-60V81H60V85H79V-27H31V-60Z","北":"M30 69V-5L92 -40L83 -48L30 -19V-82H11V78H78V34H59V69ZM-37 20 -85 36 -79 45 -37 31V82H-18V-79H-37V-33H-84V-23H-37Z","中":"M11 -40H59V33H11ZM-59 -40H-9V33H-59ZM11 -91H-9V-50H-59V-55H-78V48H-59V42H-9V90H11V42H59V48H79V-50H11Z","發":"M-10 38H42L24 52L6 44L-3 52L13 60L-7 76L4 84L27 66L64 84L73 76L37 59L76 29H-10ZM61 9H54V-17L71 1H61ZM-37 17V20H-17V-27H-44L4 -81H-75V-71H-24L-50 -43L-68 -64L-83 -57L-60 -31L-89 1L-74 8L-52 -17H-37V8H-51V6L-70 6L-72 42H-37L-40 71L-72 68L-74 77L-22 82L-17 32H-53L-52 17ZM89 -54 76 -61 53 -39 41 -51 69 -76 56 -83 31 -61 17 -75 4 -68 41 -31H21V-32H2Q2 -18 1 -10Q0 -1 -2 4Q-4 10 -9 16L7 21Q12 14 15 10Q17 6 19 -2Q21 -9 21 -21H35V19H71V1L75 4L88 -3L63 -29Z","梅":"M10 -84 -8 -88 -30 -32V-37H-44V-89H-63V-37H-90V-27H-64L-94 51L-76 54L-63 20V90H-44V0L-24 5L-19 -4L-44 -10V-27H-32L-35 -19L-17 -15L-5 -46H90V-56H-1ZM40 44 30 26 15 29 25 48ZM3 54 9 21H53L48 54ZM22 -14 33 5 48 1 37 -18ZM60 -24 55 11H11L17 -24ZM19 -34 20 -38 2 -40 -8 11H-38V21H-10L-18 64H47L45 74L22 71L18 80L62 87L66 64H83V54H67L72 21H91V11H73L80 -34Z","兰":"M65 21V12H-62V21ZM84 81V71H-84V81ZM58 -87 40 -91 21 -48H-15L-28 -89L-46 -86L-33 -48H-74V-38H75V-48H40Z","竹":"M-8 -40H-57L-43 -82L-61 -85L-89 -6L-71 -2L-61 -30H-46V88H-27V-30H-8ZM21 -42 34 -82 16 -85 -9 -10 9 -7 18 -33H46V73L14 69L11 79L65 85V-33H89V-42Z","菊":"M-53 -10 -36 24 -19 19 -36 -14ZM13 19 29 24 50 -10 34 -15ZM54 61 19 34H54V24H7V-18H-12V24H-57V34H-23L-65 67L-53 75L-12 43V75H7V42L42 69ZM51 -55H88V-65H51V-90H31V-65H-29V-90H-48V-65H-88V-55H-48V-42L-62 -45L-87 32L-68 35L-50 -22H65L57 71L31 70L29 79L75 83L85 -32H-47L-44 -40H-29V-55H31V-40H51Z"};
// --- 关卡：先照规则拆一遍，记下顺序，再照这个顺序发牌面，所以每关都一定能过 ---
const HARD=[0,0,3,25,2,6,4,15,16,24,20,11,4,15,0,9,10,0,21,15,5,3,1,5,1,0,0,0,2,8,1,19,0,0,0,0,3,3,0,6,3,1,4,2,1,0,0,6,6,3,14,12,2,4,1,6,3,1,0,0,6,0,5,17,3,16,2,2,0,1,1,4,2,9,4,2,5,1,6,4,4,3,4,0,0,7,0,0,3,8,2,1,7,4,3,3,49,1,3,1,19]; // 每关挑过的种子（tests/tilesbot.js）：乱点几乎过不了，会看一步的有一成多到四成半能过，但一定有解
function plan(lv){
  if(lv===1)return{n:8,kinds:4,w:4,h:2.3};
  const k=Math.min(lv-2,40);                       // 第 2 关直接上强度
  return{n:Math.min(124,96+Math.floor(k/2)*2),kinds:Math.min(KINDS,30+Math.floor(k/2)),w:7,h:7};
}
const over2=(a,b)=>Math.abs(a.x-b.x)<.99&&Math.abs(a.y-b.y)<.99;
function shapeOf(id,x,y,w,h){const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1,a=Math.abs(u),b=Math.abs(v);
  switch(id){case 0:return true;case 1:return a+b<=1.2;case 2:return a<.5||b<.5;case 3:return a>.3||b>.6;case 4:return b<.35||b>.7;case 5:return a+b>=.55;case 6:return a<.35||a>.65;default:return Math.hypot(u,v)<=1.02}}
function board(p,r){ // 一层一层往上摞，左右对称；上面的牌底下一定垫着牌
  const T=[],off=[[0,0],[.5,.5],[0,.5],[.5,0]];let below=null,last=0;
  for(let z=0;z<9&&T.length<p.n;z++){
    let o=0;if(z){do o=Math.floor(r()*4);while(o===last)}last=o;
    const[ox,oy]=off[o],w=p.w-(ox?1:0),h=p.h-(oy?1:0),id=z?Math.floor(r()*8):[0,0,3,5,6][Math.floor(r()*5)],want=Math.min(p.n-T.length,z?Math.round(26-z*2+r()*6):49);let cells=[];
    for(let y=0;y<h;y++)for(let x=0;x<Math.ceil(w/2);x++)if(shapeOf(id,x,y,w,h))cells.push([x,y]);
    if(z)mix(cells,r);const now=[];
    for(const[x,y]of cells){const m=w-1-x,two=m!==x;if(now.length+(two?2:1)>want)continue;const a={x:x+ox,y:y+oy,z},b={x:m+ox,y:y+oy,z};if(below&&!(below.some(t=>over2(t,a))&&below.some(t=>over2(t,b))))continue;now.push(a);if(two)now.push(b)}
    if(!now.length)break;T.push(...now);below=now;
  }
  T.forEach((t,i)=>t.id=i);return T;
}
function link(T){ // up：被谁压着；lf、rt：左右贴着谁
  T.forEach(t=>{t.up=[];t.lf=t.rt=-1;for(const s of T){if(s.z>t.z&&over2(s,t))t.up.push(s.id);if(s.z===t.z&&Math.abs(s.y-t.y)<.01){if(Math.abs(t.x-1-s.x)<.01)t.lf=s.id;if(Math.abs(t.x+1-s.x)<.01)t.rt=s.id}}});return T;
}
const pressed=(T,on,i)=>T[i].up.some(u=>on[u]),wedged=(T,on,i)=>T[i].lf>=0&&T[i].rt>=0&&on[T[i].lf]&&on[T[i].rt];
const loose=(T,on,i)=>!!on[i]&&!pressed(T,on,i)&&!wedged(T,on,i);
function order(T,on0,r){ // 一种能拆完的顺序，有时会顺着一处往下挖
  const on=on0.slice(),out=[];let prev=null,left=on.filter(Boolean).length;
  while(left--){const free=T.filter(t=>loose(T,on,t.id));let c=null;
    if(prev&&r()<.4){const near=free.filter(t=>over2(t,prev)||t.id===prev.lf||t.id===prev.rt);if(near.length)c=near[Math.floor(r()*near.length)]}
    c=c||free[Math.floor(r()*free.length)];on[c.id]=false;out.push(c.id);prev=c}
  return out;
}
function deal(n,kinds,r,held){ // 照拆的顺序发牌面：槽里任何时候最多留 3 张不成对的。held 是洗牌前就在槽里的，最先给它们配对
  const open=(held||[]).slice(),out=[],h=open.length;let pool=[];
  for(let q=0;q<n;q++){const rem=n-q;
    if(q>=h&&open.length<rem&&open.length<SLOT-1&&(!open.length||r()<.64)){
      if(pool.length<=SLOT)pool=pool.concat(mix(Array.from({length:kinds},(_,i)=>i),r));
      const k=pool.splice(pool.findIndex(k=>!open.includes(k)),1)[0];open.push(k);out.push(k)}
    else out.push(open.splice(Math.floor(r()*open.length),1)[0]);
  }
  return out;
}
function faces(kinds,r){const all=mix(Array.from({length:KINDS-1},(_,i)=>i),r).slice(0,kinds-1);return[38].concat(all)} // 这一关用哪些牌面，小猫每关都来
function make(lv){
  if(lv===1){const T=link([[0,0,0,9],[1,0,0,32],[2,0,0,9],[3,0,0,32],[.5,1.3,0,31],[1.5,1.3,0,38],[2.5,1.3,0,31],[1,1.3,1,38]].map(([x,y,z,k],id)=>({id,x,y,z,k})));return{T,seq:[0,3,1,2,7,6,4,5]}}
  const p=plan(lv);
  for(let t=HARD[lv]||0;;t++){const r=rng(lv*5077+t*9371+41),T=board(p,r);if(T.length!==p.n)continue;link(T);
    const seq=order(T,T.map(()=>true),r),f=faces(p.kinds,r),ks=deal(p.n,p.kinds,r);seq.forEach((i,q)=>T[i].k=f[ks[q]]);return{T,seq}}
}
// 找一条能走完的路：返回要点的牌；走不通返回 null，想太久返回 undefined
function solve(T,on0,tray0,limit){
  const on=on0.slice(),tray=tray0.map(i=>T[i].k),seen=new Set(),path=[];let n=0,out=false;
  const deep=i=>{let c=0;const s=[i],v=new Set(s);while(s.length)for(const u of T[s.pop()].up)if(on[u]&&!v.has(u)){v.add(u);s.push(u);c++}return c+(wedged(T,on,i)?1:0)};
  const go=()=>{
    const by={},all={};let left=0;for(let i=0;i<T.length;i++)if(on[i]){left++;(all[T[i].k]=all[T[i].k]||[]).push(i);if(loose(T,on,i))(by[T[i].k]=by[T[i].k]||[]).push(i)}
    if(!left&&!tray.length)return true;
    const key=on.map(b=>b?1:0).join('')+tray.slice().sort();if(seen.has(key))return false;seen.add(key);if(++n>limit){out=true;return false}
    const act=(ids)=>{const keep=tray.slice();for(const i of ids){on[i]=false;path.push(i);const a=tray.indexOf(T[i].k);if(a>=0)tray.splice(a,1);else tray.push(T[i].k)}
      if(go())return true;for(const i of ids){on[i]=true;path.pop()}tray.length=0;tray.push(...keep);return false};
    for(const k of tray)if(by[k]){for(const i of by[k])if(act([i])||out)return!out;return false}   // 能配上槽里的，先配
    if(tray.length>=SLOT-1)return false;                                                          // 槽里只剩一格，拿不配的就输
    for(const k in by)if(by[k].length===all[k].length&&by[k].length%2===0)return act(by[k].slice(0,2)); // 剩下的全露着，拿了不吃亏
    for(const k in by)if(by[k].length>1)for(let a=0;a<by[k].length;a++)for(let b=a+1;b<by[k].length;b++)if(act([by[k][a],by[k][b]])||out)return!out;
    const one=[];for(const k in by)for(const i of by[k])one.push([Math.min(99,...all[k].filter(j=>j!==i).map(deep)),i]);
    one.sort((a,b)=>a[0]-b[0]);for(const[,i]of one)if(act([i])||out)return!out;
    return false};
  if(tray.length>=SLOT)return null;
  const ok=go();solve.n=n;return ok?path.slice():out?undefined:null;
}
// --- 状态：on 在桌上，tray 在槽里，其余已经收走。past 记每一步 [牌,和谁配成对(-1 没配),它原来在槽里第几个] ---
let lv=1,T=[],on=[],tray=[],past=[],undos=5,hints=3,mixes=1,over=false,done=false,glow=[],fly=[],puffs=[],names=[],bump=null,backs=[],streak=0,maxLv=store.get('tiles.top')||1,enter=-9999,spin=-9999;
const isFree=i=>loose(T,on,i),leftN=()=>on.filter(Boolean).length+tray.length;
function settle(){fly=[];backs=[];glow=[];bump=null}
function fresh(){settle();puffs=[];names.forEach(p=>p.off=true);names=[];Voice.stop()}
function begin1(n){lv=n;T=make(n).T;on=T.map(()=>true);tray=[];past=[];undos=5;hints=3;mixes=1;streak=0;over=done=false;fresh();if(W)layout();enter=now;if(!calm)patter(15,.6,t=>sfx.clack(t,.2+Math.random()*.12,.8+Math.random()*.5));poke(1200);save()}
function save(){if(done){store.set('tiles.now',null);return}store.set('tiles.now',{v:1,lv,ks:T.map(t=>t.k),on:on.map(Number),tray,past,undos,hints,mixes,over})}
function load(){
  const d=store.get('tiles.now');
  try{if(d&&d.v===1&&d.lv>0){const m=make(d.lv|0).T,n=m.length,id=i=>Number.isInteger(i)&&i>=0&&i<n;
    if(d.ks.length!==n||d.on.length!==n||!d.ks.every(k=>Number.isInteger(k)&&k>=0&&k<KINDS)||!d.tray.every(i=>id(i)&&!d.on[i])||d.tray.length>SLOT||new Set(d.tray.map(i=>d.ks[i])).size!==d.tray.length)return false;
    const c={};let left=0;d.ks.forEach((k,i)=>{if(d.on[i]||d.tray.includes(i)){left++;c[k]=(c[k]||0)+1}});if(!left||Object.values(c).some(x=>x%2))return false;
    lv=d.lv|0;T=m;T.forEach((t,i)=>t.k=d.ks[i]);on=d.on.map(Boolean);tray=d.tray;past=Array.isArray(d.past)&&d.past.every(p=>Array.isArray(p)&&id(p[0])&&(p[1]===-1||id(p[1])))?d.past:[];
    undos=d.undos|0;hints=d.hints|0;mixes=d.mixes|0;over=tray.length>=SLOT;return true}}catch(e){}
  return false;
}
// 每张牌有自己的声音，点数越大音越高，都在这首曲子的五声音阶里：万是筝，条是竹琴，筒是小鼓；风是哨，中是锣，发是铜钱，花是八音盒，小猫就喵
const FIVE=[62,64,67,69,71,74,76,79,81,83,86,88,91];
function call(k,at,v,up){
  const n=k%9,f=Band.hz(FIVE[Math.min(n+(up||0),12)]);
  if(k<9)play('zheng',f,{at,d:.6,vol:.8*v});
  else if(k<18){play('marimba',f,{at,vol:1.3*v});hiss(.02,{at,f:2400,q:2,vol:.2*v})}
  else if(k<27){tone(f*.75,.2,{at,type:'sine',to:f*.5,vol:.34*v});hiss(.03,{at,f:900,vol:.2*v})}
  else if(k<31){const w=Band.hz(FIVE[[0,4,7,10][k-27]]+(up?5:0));tone(w,.3,{at,type:'sine',to:w*1.05,vol:.26*v,up:.05});hiss(.32,{at,f:w,to:w*1.05,q:7,vol:.55*v,up:.06,keep:.4})}
  else if(k===31)[[1,.3],[1.52,.16],[2.37,.1],[3.1,.05]].forEach(([m,g])=>tone((up?196:147)*m,.6,{at,type:'sine',vol:g*v,to:(up?196:147)*m*.985}));
  else if(k===32)[0,.05,.11].forEach((q,i)=>{tone(2960+i*420,.12,{at:at+q,type:'sine',vol:.08*v});tone(4700+i*300,.06,{at:at+q,type:'sine',vol:.04*v})});
  else if(k===33){play('wood',1,{at,vol:5*v});tone(up?520:440,.07,{at,type:'sine',vol:.2*v})}
  else if(k<38)[0,2].forEach((q,i)=>play('box',Band.hz(FIVE[k-34+q+(up||0)]+12),{at:at+i*.07,vol:1.2*v}));
  else foley('meow',{at,vol:.78*v,rate:up?1.12:1},()=>{tone(up?760:640,.11,{at,type:'sine',to:up?980:840,vol:.11*v,up:.02});tone(up?980:840,.16,{at:at+.1,type:'sine',to:up?680:560,vol:.095*v,up:.015})})
}
function choose(i){
  if(over||done)return;const p=tilePos(T[i]),k=T[i].k;on[i]=false;glow=glow.includes(i)?glow.filter(g=>g!==i):[];
  const at=tray.findIndex(q=>T[q].k===k);buzz(at<0?8:25);
  if(at<0){past.push([i,-1,tray.length]);tray.push(i);fly.push({i,slot:tray.length-1,x:p.x,y:p.y,s:p.s,t:0,d:.2});streak=0;call(k,0,1);if(tray.length===SLOT-1)sfx.near();say(NAMES[k]+'，槽里 '+tray.length+' 张')}
  else{const j=tray[at];past.push([i,j,at]);tray.splice(at,1);fly=fly.filter(f=>f.i!==j);puffs.push({i,j,slot:at,x:p.x,y:p.y,s:p.s,t:0,n:Math.min(streak++,6)});call(k,0,Voice.on?.4:.7);say('一对'+NAMES[k]+'，收走了')}
  if(!leftN()){done=true;if(lv+1>maxLv){maxLv=lv+1;store.set('tiles.top',maxLv)}setTimeout(()=>party(),420)}
  else if(tray.length>=SLOT){over=true;setTimeout(()=>{if(over&&!dlg){sfx.lose();loseDlg()}},450)}
  save();poke(900);
}
// 两张碰上：女声报牌名（VOICE 的顺序和 NAMES 一样），收得快就排队一个个报；后面的筝越连越高
function ring(p){
  p.rang=true;const k=T[p.i].k,h=speak(k,.04,p);sfx.clack(0,.95,1.08);if(!Voice.on)call(k,.05,.8,2);names=names.filter(x=>!x.say||x.say.end>ac.currentTime).slice(-60).concat(p); // names：还没报完、还收得回来的
  [0,1,2].forEach(q=>play('zheng',Band.hz(FIVE[Math.min(p.n+q*2+2,12)]),{at:.1+q*.06,d:.5,vol:h?.2:.55}))}
function party(by){ // 收完了：等名字都报完再庆祝（by：最晚等到什么时候，15 秒）。隔一会儿看一眼：声音还没醒就等它补报，中途静音了就不等。开了设置，动画停着，也要先把名字报了
  if(!done)return;puffs.forEach(p=>p.rang||ring(p));const t=performance.now();by=by||t+15000;if(t<by&&(owed()||Voice.left>0)){setTimeout(()=>party(by),80);return}
  confetti(80);sfx.win();setTimeout(winDlg,680)}
function undo(){
  if(done||!past.length){sfx.no();return}if(!undos){ask('撤回用完了','再给 5 次撤回',()=>{undos=5;undo()});return}const[i,j,at]=past.pop();on[i]=true;if(j>=0)tray.splice(Math.min(at,tray.length),0,j);else tray=tray.filter(q=>q!==i);
  undos--;over=false;streak=0;settle();puffs=puffs.filter(p=>p.i!==i);names=names.filter(p=>p.i!==i||(p.off=true,p.say&&Voice.stop(p.say),false));sfx.undo();save();poke()}
function hint(){
  if(done||over)return;if(!hints){ask('提示用完了','再给 3 次提示',()=>{hints=3;hint()});return}
  const s=solve(T,on,tray,8000);
  if(s){hints--;const a=s[0],b=s[1];glow=b!=null&&T[a].k===T[b].k&&isFree(b)?[a,b]:[a];sfx.hint();say('试试'+NAMES[T[a].k]);save();poke();return}
  const b=[];if(past.length)b.push({t:'撤回一步',fn:undo});b.push({t:'洗牌',alt:b.length>0,fn:reshuffle});b.push({t:'接着想想',alt:true});
  open({title:s===null?'这样走不通了':'这一步不好说',body:[s===null?'剩下的牌怎么拿都会把槽放满。退几步或者洗牌再来，这次不扣提示。':'没找到稳妥的走法。退几步或者洗牌会容易些，这次不扣提示。'],btns:b});
}
// 平时只洗桌上的，槽里的牌不动；槽满了才把槽里的放回原处一起洗。洗完都一定还能过
function reshuffle(){
  if(done){sfx.no();return}if(!mixes){ask('洗牌用完了','再给 1 次洗牌',()=>{mixes=1;reshuffle()});return}settle();
  if(tray.length>=SLOT){if(!calm)backs=tray.map((i,q)=>({i,k:T[i].k,q,t:-.07*q,d:.45}));tray.forEach(i=>on[i]=true);tray=[];floater('槽里的牌放回桌上了',W/2,trayY+SS*RATIO/2+6,18,INK);say('槽里的牌放回桌上，一起洗了')}
  else say(tray.length?'桌上的牌重新洗了，槽里的没动':'桌上的牌重新洗了');
  const n=plan(lv).kinds,r=rng(Math.floor(Math.random()*1e9)),seq=order(T,on,r),f=[...new Set(tray.map(i=>T[i].k).concat(faces(n,r)))].slice(0,n),ks=deal(seq.length,n,r,tray.map((_,q)=>q));
  seq.forEach((i,q)=>T[i].k=f[ks[q]]);mixes--;over=false;past=[];streak=0;spin=now;sfx.mix();if(!calm)patter(22,.58,t=>sfx.clack(t,.16+Math.random()*.16,.7+Math.random()*.6));save();poke(700)}
function winDlg(){if(!done)return;const n=lv;open({title:'第 '+n+' 关，收干净了',body:[],picH:96,pic:()=>{[9,38,32].forEach((k,i)=>{g.save();g.translate((i-1)*68,0);g.rotate((i-1)*.12);box(-30.5,-37.5,61,60*RATIO,10,EDGE);tile(k,-29,-36,58,true);g.restore()})},btns:[{t:'下一关',fn:()=>begin1(n+1)}]})}
function loseDlg(){
  const b=[];if(past.length)b.push({t:'撤回一步',fn:undo});b.push({t:'放回去，重新洗牌',alt:b.length>0,fn:reshuffle});
  b.push({t:'这关重来',alt:b.length>0,fn:()=>begin1(lv)});open({title:'槽放满了',body:['还剩 '+leftN()+' 张没收。这关一定能过，换个顺序试试。'],btns:b});
}
function openMenu(){
  if(!done)fxCut();sfx.tap();open({title:'麻将对对收',body:['点一张牌放进上面的槽，凑成一样的两张就收走，全部收完过关。上面压着牌，或者左右都贴着牌，就点不动。槽里放满 4 张就输了。'],
    rows:SET_ROWS,btns:[{t:'接着玩',fn:()=>game.back()},{t:'这关重来',alt:true,fn:()=>begin1(lv)}].concat(lv!==1?[{t:'回到第 1 关',alt:true,fn:()=>begin1(1)}]:maxLv>1?[{t:'去第 '+maxLv+' 关',alt:true,fn:()=>begin1(maxLv)}]:[])});
}
const game={
  touch:'ink',
  busy:()=>!dlg&&glow.length>0&&!calm,save,back(){if(over)loseDlg()},
  down(x,y){
    if(over||done||backs.length||now-spin<350||!calm&&now-enter<600)return; // 牌还在往下落、没显出来，先不让点
    let m=-1;for(let i=0;i<T.length;i++)if(on[i]){const p=tilePos(T[i]);if(x>=p.x&&x<=p.x+p.s&&y>=p.y&&y<=p.y+p.s*RATIO&&(m<0||T[i].z>T[m].z))m=i}
    if(m<0)return false;if(isFree(m)){choose(m);return}
    const up=pressed(T,on,m),p=tilePos(T[m]);buzz(20);bump={i:m,t:now};[0,.1].forEach((at,q)=>{play('wood',1,{at,vol:4-q});tone(170,.07,{at,type:'sine',to:120,vol:.2})});poke(300);if(!bits.some(b=>b.s))floater(up?'上面压着牌':'左右都贴住了',p.x+p.s/2,p.y,15,INK);
  },
  step(dt){fly=fly.filter(f=>(f.t+=dt)<f.d||(sfx.clack(0,.7),false)); // 落进槽里
    puffs=puffs.filter(p=>{p.t+=dt;if(!p.rang&&p.t>=.17)ring(p);return p.t<.5}); // 两张碰上
    backs=backs.filter(b=>(b.t+=dt)<b.d||(sfx.clack(0,.8,.85+b.q*.07),false)); // 槽满洗牌：一张张飞回桌上
    if(dt&&(fly.length||puffs.length||backs.length))poke(100)},
  draw
};

// ---- 画面 ----
let TS=48,bx=0,by=0,toolsY=0,trayY=0,SS=48;
function layout(){
  const small=H-ST-SB<590;toolsY=H-SB-(small?7:14)-TH-4;SS=small?Math.min(42,H*.078):50;trayY=ST+60;
  const p=plan(lv),y0=trayY+SS*RATIO+(small?20:28),room=toolsY-(small?8:14)-y0,s=Math.min((CW-14)/p.w,room/(p.h*RATIO+.35),lv===1?68:62);
  if(s!==TS){TS=s;art={}}bx=X0+CW/2-p.w*TS/2;by=y0+(room-p.h*RATIO*TS)/2+TS*.12;
}
const tilePos=t=>({x:bx+t.x*TS,y:by+t.y*TS*RATIO-t.z*TS*.07,s:TS});
const slotPos=q=>({x:X0+CW/2+(q-SLOT/2)*(SS+6)+3,y:trayY+6,s:SS});
let art={},artD=0;
function tile(k,x,y,s,free){ // 牌面先画好存起来，画面动的时候直接贴
  if(artD!==DPR){artD=DPR;art={}}const id=k+(free?'a':'b');let c=art[id];
  if(!c){const px=Math.ceil(Math.max(TS,SS)*DPR);c=art[id]=document.createElement('canvas');c.width=px;c.height=Math.ceil(px*RATIO);const q=c.getContext('2d');q.scale(px/100,px/100);face(q,k,free)}
  g.drawImage(c,x,y,s,s*RATIO);
}
function draw(){
  g.fillStyle='#7a3040';g.fillRect(0,0,W,H);g.fillStyle='#863a4a';
  for(let y=-20,k=0;y<H+40;y+=30,k++)for(let x=X0+CW/2%52-52*12+(k%2?26:0);x<W+30;x+=52){if(x<-30)continue;g.beginPath();g.moveTo(x,y-7);g.lineTo(x+12,y);g.lineTo(x,y+7);g.lineTo(x-12,y);g.closePath();g.fill()}
  // 槽
  const tw=(SS+6)*SLOT+12,tx=X0+CW/2-tw/2,th=SS*RATIO+12,full=tray.length===SLOT-1&&!done;box(tx,trayY+5,tw,th,14,'#4c1b27');box(tx,trayY,tw,th,14,over?'#d63f35':full?'#e08a2e':'#3f5f6b');
  for(let q=0;q<SLOT;q++){const p=slotPos(q);box(p.x,p.y,p.s,p.s*RATIO,8,'rgba(20,25,35,.34)')}
  // 桌上的牌
  const sp=clamp((now-spin)/600,0,1),en=clamp((now-enter)/700,0,1),idx=T.map((t,i)=>i).filter(i=>on[i]).sort((a,b)=>T[a].z-T[b].z||T[a].y-T[b].y||T[a].x-T[b].x);
  const away=new Set(backs.map(b=>b.i));
  idx.forEach((i,q)=>{if(away.has(i))return;const p=tilePos(T[i]),h=TS*RATIO;let x=p.x,y=p.y;
    if(en<1&&!calm){const k=ease(en*1.6-q/idx.length*.6);y-=(1-k)*60;g.globalAlpha=clamp(k*1.5,0,1)}
    if(bump&&bump.i===i&&now-bump.t<240&&!calm)x+=Math.sin((now-bump.t)/20)*3;
    const lit=glow.includes(i);if(lit&&!calm)y-=3+Math.sin(now/170)*3;
    g.save();if(sp<1&&!calm){g.translate(x+TS/2,0);g.scale(Math.max(.06,Math.abs(Math.cos(sp*Math.PI))),1);g.translate(-x-TS/2,0)}
    if(T[i].z)box(x-1,y+TS*.09,TS+3,h,TS*.16,'rgba(40,14,20,.34)');
    if(lit)box(x-4,y-4,TS+8,h+8,TS*.2,SUN);tile(T[i].k,x,y,TS,isFree(i));g.restore();g.globalAlpha=1});
  // 槽里的牌；刚配成对的先碰一下再收走
  const flying=new Set(fly.map(f=>f.i));tray.forEach((i,q)=>{if(!flying.has(i)){const p=slotPos(q);tile(T[i].k,p.x,p.y,p.s,true)}});
  puffs.forEach(p=>{const a=slotPos(p.slot),k=inout(p.t/.2),e=clamp((p.t-.2)/.3,0,1),s=lerp(p.s,a.s,k),x=lerp(p.x,a.x,k),y=lerp(p.y,a.y,k)-Math.sin(k*Math.PI)*12;
    g.globalAlpha=1-e;const z=1+e*.25,w=a.s*z,d=e*10;tile(T[p.j].k,a.x-(w-a.s)/2-d,a.y-(w-a.s)/2-e*22,w,true);tile(T[p.i].k,x-(z-1)*s/2+d,y-(z-1)*s/2-e*22,s*z,true);g.globalAlpha=1});
  fly.forEach(f=>{const q=tray.indexOf(f.i);if(q<0)return;const p=slotPos(q),k=inout(f.t/f.d);tile(T[f.i].k,lerp(f.x,p.x,k),lerp(f.y,p.y,k)-Math.sin(k*Math.PI)*12,lerp(f.s,p.s,k),true)});
  backs.forEach(b=>{const a=slotPos(b.q),p=tilePos(T[b.i]),k=inout(clamp(b.t/b.d,0,1)),s=lerp(a.s,p.s,k),x=lerp(a.x,p.x,k),y=lerp(a.y,p.y,k)-Math.sin(k*Math.PI)*14; // 飞到一半翻个面，换成新牌
    g.save();g.translate(x+s/2,0);g.scale(Math.max(.06,Math.abs(Math.cos(k*Math.PI))),1);g.translate(-x-s/2,0);tile(k<.5?b.k:T[b.i].k,x,y,s,true);g.restore()});
  head('第 '+lv+' 关','还剩 '+leftN()+' 张');
  if(lv===1&&!done&&!over){const n=leftN(),m=!past.length?'点两头的牌，放进上面的槽':on[7]&&on[1]&&on[2]?'左右都贴住的牌，点不动':on[7]?'下面那张被压住了，先拿上面的':'凑齐两张就收走，槽满 4 张就输';
    g.font=font(16);const w=g.measureText(m).width+32,y=toolsY-34;box(X0+CW/2-w/2,y-18,w,36,18,CARD);text(m,X0+CW/2,y,16,INK)}
  const bw=(CW-24-20)/3;tool('undo','undo',X0+12,toolsY,bw,'撤回',undos,undo);tool('hint','hint',X0+22+bw,toolsY,bw,'提示',hints,hint);tool('mix','mix',X0+32+bw*2,toolsY,bw,'洗牌',mixes,reshuffle);
}

// ---- 牌面：宽 100、高 124 的格子里画，正面大约 100×110 ----
const cR='#c8362c',cG='#2c7a4b',cB='#2a5fa5',cK='#2d2f42',paths={};
function glyph(q,c,x,y,s,col,fat){const p=paths[c]=paths[c]||new Path2D(GLYPH[c]);q.save();q.translate(x,y);q.scale(s/200,s/200);q.fillStyle=q.strokeStyle=col;q.lineWidth=fat||9;q.lineJoin='round';q.fill(p);q.stroke(p);q.restore()}
function plate(q,x,y,w,h,r,c){q.beginPath();q.moveTo(x+r,y);q.arcTo(x+w,y,x+w,y+h,r);q.arcTo(x+w,y+h,x,y+h,r);q.arcTo(x,y+h,x,y,r);q.arcTo(x,y,x+w,y,r);q.closePath();q.fillStyle=c;q.fill()}
const DOTS=[[],[],[[0,-23,17],[0,23,17]],[[-25,-32,14],[0,0,14],[25,32,14]],[[-20,-25,16],[20,-25,16],[-20,25,16],[20,25,16]],[[-24,-31,13],[24,-31,13],[0,0,13],[-24,31,13],[24,31,13]],[[-19,-31,14],[19,-31,14],[-19,1,14],[19,1,14],[-19,33,14],[19,33,14]],
  [[-26,-38,10.5],[0,-28,10.5],[26,-18,10.5],[-16,9,12],[16,9,12],[-16,36,12],[16,36,12]],[[-17,-38,12],[17,-38,12],[-17,-12.5,12],[17,-12.5,12],[-17,13,12],[17,13,12],[-17,38.5,12],[17,38.5,12]],[[-28,-31,12],[0,-31,12],[28,-31,12],[-28,0,12],[0,0,12],[28,0,12],[-28,31,12],[0,31,12],[28,31,12]]];
const DOTC=[[],[],[cG,cB],[cB,cR,cG],[cB,cG,cG,cB],[cB,cG,cR,cG,cB],[cG,cG,cR,cR,cR,cR],[cG,cG,cG,cR,cR,cR,cR],[cB,cB,cB,cB,cB,cB,cB,cB],[cG,cG,cG,cR,cR,cR,cB,cB,cB]];
const STICK=[[],[],[[0],[0]],[[0],[-19,19]],[[-19,19],[-19,19]],[[-26,26],[0],[-26,26]],[[-26,0,26],[-26,0,26]],[[0],[-26,0,26],[-26,0,26]],[[-26,0,26],[-14,14],[-26,0,26]],[[-26,0,26],[-26,0,26],[-26,0,26]]];
function face(q,k,free){
  // 牌身：黄竹背、白侧边、正面
  plate(q,1,8,98,115,15,'#c07f22');plate(q,1,4,98,112,15,'#d8c8a8');plate(q,1,1,98,108,15,'#fffaf0');
  q.save();q.translate(50,55);q.lineCap=q.lineJoin='round';
  const D=(x,y,r,c)=>dot(x,y,r,c,q),L=(c,w,f)=>{q.beginPath();f();q.strokeStyle=c;q.lineWidth=w;q.stroke()},P=(c,f)=>{q.beginPath();f();q.closePath();q.fillStyle=c;q.fill()},E=(x,y,a,b,t,c)=>{q.save();q.translate(x,y);q.rotate(t);q.scale(a,b);q.beginPath();q.arc(0,0,1,0,TAU);q.restore();q.fillStyle=c;q.fill()};
  const n=k%9+1;
  if(k<9){glyph(q,NUM[k],0,-23,54,cK,14);glyph(q,'萬',0,25,52,cR,8)}
  else if(k===9)sparrow(E,D,L,P);
  else if(k<18){const rows=STICK[n],h=rows.length===3?29:42,w=rows.length===3?11:12;rows.forEach((xs,r)=>xs.forEach(x=>{const y=(r-(rows.length-1)/2)*(h+3),red=n===5&&r===1||n===7&&r===0||n===9&&x===0||n===3&&r===0,c=red?cR:n===6&&r?cB:cG;
    plate(q,x-w/2,y-h/2,w,h,4,c);plate(q,x-w/2-1.5,y-h/2,w+3,5,2.5,c);plate(q,x-w/2-1.5,y+h/2-5,w+3,5,2.5,c);plate(q,x-w/2-1.5,y-2.500,w+3,5,2.5,c);L('rgba(255,255,255,.6)',2,()=>{q.moveTo(x-1.5,y-h/2+8);q.lineTo(x-1.5,y-5);q.moveTo(x-1.5,y+6);q.lineTo(x-1.5,y+h/2-8)})}))}
  else if(k===18){D(0,0,37,cG);D(0,0,31,'#fffaf0');for(let i=0;i<8;i++){const a=i*TAU/8;E(Math.cos(a)*19,Math.sin(a)*19,9.500,5.500,a,i%2?cB:cR)}D(0,0,9,cG);D(0,0,4,'#fffaf0')}
  else if(k<27)DOTS[n].forEach(([x,y,r],i)=>{const c=DOTC[n][i];D(x,y,r,c);D(x,y,r*.68,'#fffaf0');D(x,y,r*.4,c)});
  else if(k<33)glyph(q,'东南西北中發'[k-27],0,0,82,k===31?cR:k===32?cG:cK,8);
  else if(k===33){q.strokeStyle=cB;q.lineWidth=5;q.strokeRect(-29,-39,58,78);q.lineWidth=2.5;q.strokeRect(-21,-31,42,62);for(const[x,y]of[[-21,-31],[21,-31],[-21,31],[21,31]])D(x,y,5,cB)}
  else if(k===34){glyph(q,'梅',0,-20,58,cK,9);L('#7a5236',4,()=>{q.moveTo(-34,40);q.quadraticCurveTo(-5,36,34,18)});for(const[x,y,s]of[[-16,33,1],[17,25,1.1]]){for(let i=0;i<5;i++){const a=i*TAU/5-.3;D(x+Math.cos(a)*7*s,y+Math.sin(a)*7*s,5.6*s,'#e4607f')}D(x,y,3.6,'#ffd95e')}}
  else if(k===35){glyph(q,'兰',0,-20,58,cK,9);for(const[a,b]of[[-34,16],[-20,8],[22,10],[36,20]])L(cG,4.5,()=>{q.moveTo(0,45);q.quadraticCurveTo(a*.35,14,a,b)});for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;E(2+Math.cos(a)*8,20+Math.sin(a)*8,8,4,a,'#8f63c9')}D(2,20,3.4,'#ffd95e')}
  else if(k===36){glyph(q,'竹',0,-20,58,cG,9);L(cG,5,()=>{q.moveTo(-26,45);q.lineTo(-18,12);q.moveTo(24,45);q.lineTo(28,16)});for(const[x,y,a]of[[-6,20,.5],[-2,33,.1],[-34,24,2.5],[14,24,2.7],[12,38,3]])E(x,y,11,4,a,'#4fa567')}
  else if(k===37){glyph(q,'菊',0,-20,58,cK,9);L(cG,4.5,()=>{q.moveTo(0,30);q.quadraticCurveTo(14,44,32,42)});for(let r=0;r<2;r++)for(let i=0;i<10;i++){const a=(i+r*.5)*TAU/10,d=r?7:12;E(Math.cos(a)*d-4,26+Math.sin(a)*d*.9,6.5,3,a,r?'#f9b233':'#e58a1f')}D(-4,26,4,'#a8560f')}
  else{ // 小猫
    for(const s of[-1,1]){P('#e8963a',()=>{q.moveTo(s*34,-8);q.quadraticCurveTo(s*36,-34,s*31,-40);q.quadraticCurveTo(s*16,-36,s*6,-24)});P('#f7c2b0',()=>{q.moveTo(s*28,-16);q.lineTo(s*28,-31);q.lineTo(s*15,-24)})}
    E(0,5,38,33,0,'#f2a74b');for(const x of[-10,0,10])L('#c8702a',4.5,()=>{q.moveTo(x,-25);q.lineTo(x*.8,x?-15:-12)});for(const s of[-1,1])for(const y of[8,17])L('#c8702a',3.5,()=>{q.moveTo(s*37,y);q.lineTo(s*28,y-1)});
    E(-8,18,11,9.500,0,'#fff6e6');E(8,18,11,9.500,0,'#fff6e6');for(const s of[-1,1]){D(s*15,1,6.5,'#34291f');D(s*15-2,-1.500,2.2,'#fff')}P('#d9506b',()=>{q.moveTo(-4.5,10);q.lineTo(4.5,10);q.lineTo(0,15)});L('#6b4330',2.5,()=>{q.moveTo(0,15);q.quadraticCurveTo(-2,22,-8,20);q.moveTo(0,15);q.quadraticCurveTo(2,22,8,20)})}
  q.restore();if(!free){q.globalCompositeOperation='source-atop';q.fillStyle='rgba(98,72,72,.46)';q.fillRect(0,0,100,124)} // 拿不动的蒙一层暗色
}
function sparrow(E,D,L,P){ // 一条是只小麻雀
  E(-2,8,27,24,-.25,'#e9d9bd');
  E(6,-17,18,17,0,'#9a4f2c');E(11,-10,12,9,0,'#fbf3e3');D(9,-9,4.500,'#2d2f42');E(-10,6,20,14,.55,'#8a4a2a');
  E(-31,24,15,5,-.75,'#6e3a20');E(-26,29,13,4.500,-.95,'#8a4a2a');for(const d of[0,7,14])E(-16+d*.6,2+d*.7,11,2.4,.6,'#c98b57');
  D(15,-20,3.6,'#2d2f42');D(16,-21,1.2,'#fff');E(28,-14,8,4,.15,'#e0a02c');E(-1,40,34,3.500,-.05,cG);E(26,34,10,4.500,-.6,cG);E(-28,37,9,4,.5+Math.PI,cG);D(1,33,2.5,'#c8702a');D(9,32,2.5,'#c8702a');
}
if(!load())begin1(Math.max(1,maxLv));
begin();
if(over)loseDlg();
