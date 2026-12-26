
const sim=require('./sim'),load=(g,o)=>sim.load(g,{dpr:1,...o});const assert=require('assert');const log=(...a)=>console.log(...a);
// 6. 次数用完了：问「冯芯宇是猪吗」。答「是」补满，答「不是」挨一句、不给
// 分成几段，可以同时跑：node play-ask.js juice（juice sew tiles snack lost size side），不写就全跑
const part=process.argv[2],P=n=>!part||part===n;
const Q='冯芯宇是猪吗？',sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
const J=(s,js)=>JSON.parse(s.ev('JSON.stringify('+js+')')),title=s=>s.ev('dlg&&dlg.title');
// 一件道具：用到 0 → 问 → 不是（第一句是「那你自己慢慢玩」，每次换一句，次数还是 0）→ 改口 → 是 → 立刻用上，剩 full-1
function tool(s,id,v,full,prep){
  for(let round=0;round<3;round++){prep&&prep();let k=0;while(s.ev(v)>0&&k++<20){s.btn(id,350);if(s.ev('!!dlg')){s.ev('shut()');s.run(40)}prep&&prep()}
    assert.equal(s.ev(v),0,id+' 用到 0');const before=s.ev('nay');s.btn(id,300);assert.equal(title(s),Q,id);assert.equal(s.ev('dlg.btns.map(b=>b.t).join()'),'是,不是');
    s.btn('dlg1',60);assert.equal(title(s),s.ev('JEER['+before+'%JEER.length]'));if(!before)assert.equal(title(s),'那你自己慢慢玩');assert.equal(s.ev(v),0,'答不是不能给');
    s.btn('dlg0',60);assert(!s.ev('!!dlg'));assert.equal(s.ev(v),0);s.btn(id,300);s.btn('dlg1',60);s.btn('dlg1',60);assert.equal(title(s),Q,'改口');s.btn('dlg0',350);assert.equal(s.ev(v),full-1,id+' 补满并用掉一次')}}
const pickSew=s=>s.ev(`(()=>{const c={};tray.forEach(i=>c[T[i].k]=1);const f=T.map((t,i)=>i).filter(isFree),g=f.filter(i=>!c[T[i].k]);choose((g.length?g:f)[0])})()`);
const pickTiles=s=>s.ev(`(()=>{const c=tray.map(i=>T[i].k),f=T.map((t,i)=>i).filter(isFree),g=f.filter(i=>!c.includes(T[i].k));choose((g.length?g:f)[0])})()`);
if(P('juice')){const s=load('juice',{w:375,h:554});s.ev('begin1(5)');s.run(500);
 tool(s,'hint','hints',3);const n0=s.ev('B.length');let made=0;
 for(let k=0;k<18;k++){s.btn('add',120);if(title(s)===Q)s.btn('dlg0',350);const e=s.ev('B.filter(b=>!b.length).length');assert(e<=6);if(s.ev('B.length')>n0+made){made++;s.ev('B[B.length-1].push(1)')}else break}
 assert(made>=16,'空瓶能一直加 '+made);log('juice 提示、空瓶 ok，加到',s.ev('B.length'),'瓶');
 s.ev('begin1(5)');s.run(600);s.ev('extra=0');for(let k=0;k<4;k++){s.btn('add',300);if(title(s)===Q)s.btn('dlg0',600)}const m=s.ev('B.length');s.btn('add',400);assert(!s.ev('!!dlg'),'空瓶多到 6 个就先不给');assert.equal(s.ev('B.length'),m);assert.equal(s.ev('B.filter(b=>!b.length).length'),6)}
if(P('sew')){const s=load('sew',{w:375,h:554});s.ev('begin1(12)');s.run(500);const p=n=>{s.ev('over=false;tray=[];past=[]');for(let k=0;k<n;k++)pickSew(s)};
 s.ev('begin1(12)');s.run(500);tool(s,'undo','undos',3,()=>p(1));tool(s,'out','outs',1,()=>p(1));
 s.ev('begin1(12)');s.run(500);tool(s,'mix','mixes',1);log('sew 撤回、移出、洗牌 ok')}
if(P('tiles')){const s=load('tiles',{w:375,h:554});s.ev('begin1(9)');s.run(500);const p=()=>{if(s.ev('tray.length')>2)s.ev('past=[];tray.length=0');while(!s.ev('past.length'))pickTiles(s)};
 tool(s,'undo','undos',5,p);s.ev('begin1(9)');s.run(500);tool(s,'hint','hints',3);tool(s,'mix','mixes',1);log('tiles 撤回、提示、洗牌 ok')}
if(P('snack')){const s=load('snack',{w:375,h:554});s.ev('start(4)');for(let k=0;k<6;k++)s.tap(60+k*45,300,800);tool(s,'shake','S.shake',1);
 for(let k=0;k<3;k++){s.ev('S.pick=0;picking=false');s.btn('pick',300);assert.equal(title(s),Q);s.btn('dlg0',400);assert(s.ev('picking&&S.pick===1'));const n=s.ev('S.b.length'),b=J(s,'[ox+S.b[0].x*sc,oy+S.b[0].y*sc]');s.tap(b[0],b[1],300);assert.equal(s.ev('S.pick'),0);assert.equal(s.ev('S.b.length'),n-1)}
 // 输了：不是 → 关掉回到输了的弹窗 → 还能再要；要多少次都行
 for(let k=0;k<4;k++)for(const w of[1,2]){if(w===2)s.ev('S.more=S.drops-P.limit');s.ev(`lose(${w})`);s.run(300);assert.equal(title(s),Q);s.btn('dlg1',60);s.btn('dlg0',60);assert(/装满|放完/.test(title(s)));assert(s.ev('S.over'));s.btn('dlg0',60);assert.equal(title(s),Q);s.btn('dlg0',400);assert(!s.ev('S.over')&&!s.ev('!!dlg'));if(w===2)assert.equal(s.ev('leftN()'),s.ev('P.limit'))}log('snack 摇、夹、装满、放完 ok')}
// 手快：画面还没重画就把「是」连点几下，只算一次，也不会点穿到底下去
if(P('juice'))for(const[g,id,v,full,go]of[['juice','add','extra',1,'begin1(5)'],['juice','hint','hints',3,'begin1(5)'],['sew','mix','mixes',1,'begin1(12)'],['tiles','mix','mixes',1,'begin1(9)'],['tiles','hint','hints',3,'begin1(9)'],['snack','shake','S.shake',1,'start(4)']]){
 const s=load(g,{w:375,h:554});s.ev(go);s.run(800);if(g==='snack')for(let k=0;k<3;k++)s.tap(80+k*70,300,800);s.ev(v+'=0');s.run(40);const st=()=>s.ev(g==='juice'?'B.length+"/"+sel':g==='snack'?'S.drops':'tray.length'),n=st();
 s.btn(id,300);assert.equal(title(s),Q);const b=J(s,"hits.find(b=>b.id==='dlg0')"),x=b.x+b.w/2,y=b.y+b.h/2;for(let k=0;k<4;k++){s.down(x,y);s.up(x,y)}s.run(300);
 assert(!s.ev('!!dlg'),g);assert.equal(s.ev(v),full-1,g+' '+id+' 连点「是」');if(id==='add')assert.equal(s.ev('B.length'),+n.split('/')[0]+1,'只多一个空瓶');else assert.equal(st(),n,g+' 点穿了');
 s.btn(id==='mix'||id==='add'||id==='shake'?id:'menu',300);assert(s.ev('!!dlg'),g+' 后面还能照常点')}
// 输了以后答「不是」：回到输了的弹窗，不会卡住；刷新也还在
if(P('lost'))for(const[game,pick,id]of[['sew',pickSew,'outs'],['tiles',pickTiles,'mixes']]){const s=load(game,{w:375,h:603});s.ev('begin1(8)');s.run(500);s.ev(`${id}=0;undos=0`);for(let k=0;k<300&&!s.ev('over');k++)pick(s);s.run(500);assert(s.ev('over&&!!dlg'));
 const b=s.ev(`dlg.btns.findIndex(b=>/${game==='sew'?'移出':'洗牌'}/.test(b.t))`);s.btn('dlg'+b,300);assert.equal(title(s),Q);s.btn('dlg1',60);s.btn('dlg0',60);assert.equal(title(s),'槽放满了');s.ev('save()');
 const r=load(game,{w:375,h:603,ls:s.ls});r.run(500);assert.equal(title(r),'槽放满了');r.btn('dlg'+b,300);assert.equal(title(r),Q);r.btn('dlg0',350);assert(!r.ev('over')&&!r.ev('!!dlg'));assert.equal(r.ev(id),0);r.run(1500);assert(!r.ev('!!dlg'))}
if(P('lost')){ // 果汁倒不动了：加空瓶也先问；答「不是」回到倒不动的弹窗
 const s=load('juice',{w:375,h:554});s.ev('begin1(3)');s.run(500);s.ev('extra=0');for(let k=0;k<400&&!s.ev('dead(B)');k++){s.ev(`(()=>{const m=[];B.forEach((a,i)=>B.forEach((b,j)=>{if(i!==j&&a.length&&b.length<4&&(!b.length||b[b.length-1]===a[a.length-1]))m.push([i,j])}));if(!m.length)return;const[i,j]=m[${k}%m.length];B[j].push(B[i].pop())})()`)}
 if(s.ev('dead(B)')){s.ev('stuck()');s.run(200);const b=s.ev("dlg.btns.findIndex(b=>/空瓶/.test(b.t))");s.btn('dlg'+b,300);assert.equal(title(s),Q);s.btn('dlg1',60);s.btn('dlg0',60);assert.equal(title(s),'倒不动了');s.btn('dlg'+b,300);s.btn('dlg0',600);assert(!s.ev('!!dlg')&&!s.ev('dead(B)'));log('juice 倒不动 ok')}else log('juice 没碰上倒不动')}
// 老存档：以前用到 0 的、带 revived / saved 字段的，照样打得开
if(P('lost')){const mk=(g,f)=>{const s=load(g,{w:375,h:603});s.run(500);f(s);s.ev('save()');return s.ls};
 for(const[g,f,key,add]of[['sew',s=>s.ev('begin1(5);undos=outs=mixes=0'),'sew.now',{revived:true}],['tiles',s=>s.ev('begin1(5);undos=hints=mixes=0'),'tiles.now',{revived:true}],['snack',s=>s.ev('start(5);S.shake=S.pick=0;S.over=2'),'snack.now',{saved:true}]]){
  const ls=mk(g,f),o=JSON.parse(ls['mini.'+key]);ls['mini.'+key]=JSON.stringify({...o,...add});const r=load(g,{w:375,h:603,ls});r.run(500);assert.equal(r.ev(g==='snack'?'S.lv':'lv'),5,g+' 老存档');if(g==='snack'){assert(r.ev('!!dlg'));r.btn('dlg0',300);r.btn('dlg0',500);assert(!r.ev('S.over'))}else{r.btn('mix',300);assert.equal(title(r),Q)}}log('老存档 ok')}
// 各种屏幕：弹窗放得下、按钮够大；空瓶、移出来的东西很多时也放得下、点得到；弹窗开着不重画
if(P('size'))for(const[w,h]of sizes)for(const g of['juice','sew','tiles','snack']){const s=load(g,{w,h,dpr:w<=375?2:1});s.run(300);s.ev("ask('提示用完了','再给 3 次提示',()=>{})");s.run(400);
 const chk=t=>{const hs=J(s,"hits.filter(h=>/^dlg/.test(h.id)).map(h=>[h.x,h.y,h.w,h.h])");assert(hs.length>=2,g+t);for(const[x,y,a,b]of hs)assert(x>=0&&y>=0&&x+a<=w&&y+b<=h&&a>=40&&b>=40,[g,w,h,t,x,y,a,b].join())};
 chk('问');if(w===375&&h===554||w===320)s.shot('ask_'+g+'_'+w);s.btn('dlg1',400);chk('嘲讽');if(w===375&&h===554)s.shot('jeer_'+g);}
if(P('size'))for(const[w,h]of sizes){const s=load('juice',{w,h});s.ev('begin1(30)');s.run(600);for(const n of[14,18,24,30]){s.ev(`while(B.length<${n}){B.push([1]);known.push([1]);lifts.push(0)}layout()`);s.run(200);const hs=J(s,"hits.filter(h=>/^b\\d/.test(h.id)).map(h=>[h.x,h.y,h.w,h.h])");let mn=99;for(const[x,y,a,b]of hs){mn=Math.min(mn,a,b);assert(x>=-8&&x+a<=w+8&&y+b<=h,['juice',w,h,n,x,y,a,b].join())}if(n===24&&(w===375||w===320))s.shot('juice24_'+w+'x'+h);if(n<=18)assert(mn>=32,'瓶子太小 '+[w,h,n,mn])}
}
if(P('side'))for(const[w,h]of sizes){const t=load('sew',{w,h});t.ev('begin1(20)');t.run(600);for(const n of[3,9,16,17,24,25,36,60]){t.ev(`(()=>{side=[];on=T.map(()=>true);T.forEach((q,i)=>{if(side.length<${n}&&isFree(i)){on[i]=false;side.push(i)}});for(let i=0;side.length<${n};i++)if(on[i]){on[i]=false;side.push(i)}layout()})()`);t.run(200);const ps=J(t,`sideOn().map(q=>sidePos(q))`);for(const p of ps)assert(p.x>=0&&p.x+p.s<=w&&p.y>0&&p.y+p.s<=t.ev('trayY')+1,['sew',w,h,n,JSON.stringify(p)].join());assert(t.ev('TS')>=20,'针线太小 '+[w,h,n,t.ev('TS')]);if(n===24&&(w===375||w===320))t.shot('sew24_'+w+'x'+h);
  if(n===36&&(w===375||w===430))t.shot('sew36_'+w+'x'+h);
  // 每一页的每一个都点一下正中间：进槽的必须就是它；翻页能把所有的都看到、再转回第一页
  const pages=t.ev('sideP?Math.ceil(side.length/sideP):1'),seen=new Set();t.ev('pg=0');t.run(40);
  for(let pg=0;pg<pages;pg++){assert.equal(t.ev('pg'),pg);const qs=J(t,'sideOn()'),qp=J(t,'sideOn().map(q=>sidePos(q))');
   qp.forEach((a,i)=>qp.forEach((b,j)=>{if(i<j)assert(Math.abs(a.x-b.x)>=a.s-.01||Math.abs(a.y-b.y)>=a.s-.01,'叠住了 '+[w,h,n,i,j])}));
   if(pages>1){const f=J(t,"hits.find(b=>b.id==='flip')");qp.forEach(a=>assert(a.x+a.s/2<f.x||a.y+a.s/2<f.y,'翻页压住了'))}
   for(const q of qs){const id=t.ev('side['+q+']'),p=qp[qs.indexOf(q)];seen.add(id);t.ev('__b=JSON.stringify([on,side]);tray=[];over=false');t.down(p.x+p.s/2,p.y+p.s/2);t.up(p.x+p.s/2,p.y+p.s/2);assert.equal(t.ev('tray.join()'),String(id),'点错了 '+[w,h,n,q]);t.ev('[on,side]=JSON.parse(__b);tray=[];fly=[];pg='+pg+';layout()')}
   if(pages>1)t.btn('flip',60)}
  assert.equal(seen.size,n);assert.equal(t.ev('pg'),0,'转回第一页')}
 if(w===375&&h===554){t.ev('begin1(20)');t.run(600);for(let k=0;k<12;k++){t.ev('over=false;tray=[]');while(t.ev('tray.length')<3)pickSew(t);t.ev('outs=1');t.btn('out',300)}assert.equal(t.ev('side.length'),36);assert.equal(t.ev('pg'),2,'移出后翻到最后一页');const last=t.ev('side[35]'),p=J(t,'sidePos(35)');t.tap(p.x+p.s/2,p.y+p.s/2,40);assert.equal(t.ev('tray.join()'),String(last));t.shot('sew36_real')}}
if(P('size')||P('side'))log('各种屏幕 ok');
