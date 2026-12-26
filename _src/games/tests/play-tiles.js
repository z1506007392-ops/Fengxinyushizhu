const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
// 5. 麻将对对收：真的一下下点
let lose;const at=(s,i)=>JSON.parse(s.ev(`(()=>{const p=tilePos(T[${i}]);return JSON.stringify([p.x+p.s/2,p.y+p.s*RATIO/2])})()`));
const play=(s,seq)=>{for(const i of seq)s.tap(...at(s,i),60)},state=s=>s.ev('JSON.stringify([lv,on,tray,past,undos,hints,mixes,T.map(t=>t.k)])');
const seqOf=(s,n)=>JSON.parse(s.ev(`JSON.stringify(make(${n}).seq)`));
{const ls={};let s=load('tiles',{w:375,h:554,ls});s.run(900);
 // 第 1 关：左右贴住的、被压着的点不动
 for(const[i,d]of[[1,0],[2,0],[4,-20],[5,20]]){const p=at(s,i);s.tap(p[0]+d,p[1],400);assert(s.ev(`on[${i}]`),'第 '+i+' 张不该动')}assert.equal(s.ev('past.length'),0);
 play(s,seqOf(s,1));assert(s.ev('done'));s.run(1500);assert(s.ev('!!dlg'));s.shot('tiles_win');s.btn('dlg0',1200);assert.equal(s.ev('lv'),2);
 // 第 2 关玩一半刷新，再接着过
 const q=seqOf(s,2);play(s,q.slice(0,50));const st=state(s);let r=load('tiles',{w:375,h:554,ls});assert.equal(state(r),st);r.run(900);r.shot('tiles_half');play(r,q.slice(50));assert(r.ev('done'),'第 2 关');
 // 刚过关就关掉页面、再打开：到第 3 关，不会再弹一次
 r.ctx.document.hidden=true;r.fire('visibilitychange',{});assert.equal(ls['mini.tiles.now'],'null');const c=load('tiles',{w:375,h:554,ls});c.run(1500);assert.equal(c.ev('lv'),3);assert(!c.ev('!!dlg'));
 r.btn('undo',30);assert(r.ev('done&&!leftN()'),'过关以后不能撤回');r.ev('begin1(2)');r.run(1500);assert(!r.ev('!!dlg'),'过关瞬间重来，不该再弹过关');log('tiles 通关+续玩 ok')}
{ // 撤回：配成对的也能一步步退回去
 const s=load('tiles',{w:390,h:763});s.ev('begin1(2)');s.run(900);const q=seqOf(s,2),h=[];s.ev('undos=99');for(const i of q.slice(0,40)){h.push(s.ev('JSON.stringify([on,tray])'));play(s,[i])}
 while(h.length){s.btn('undo',40);assert.equal(s.ev('JSON.stringify([on,tray])'),h.pop())}
 // 提示：照着点一定能过
 s.ev('begin1(3)');s.run(900);for(let k=0;k<200&&!s.ev('done');k++){s.ev('hints=9');s.btn('hint',40);assert(!s.ev('!!dlg'),s.ev('dlg&&dlg.title'));const g=JSON.parse(s.ev('JSON.stringify(glow)'));if(k===0){assert.equal(s.ev('hints'),8);s.shot('tiles_hint')}assert(g.length);play(s,g)}assert(s.ev('done'));log('tiles 撤回、跟着提示过关 ok');
 // 乱点到输，刷新还弹着，撤回，洗牌
 lose=s=>{for(let k=0;k<200&&!s.ev('over');k++){const i=s.ev('(()=>{const c=tray.map(i=>T[i].k),f=T.map((t,i)=>i).filter(isFree),g=f.filter(i=>!c.includes(T[i].k));return(g.length?g:f)[0]})()');play(s,[i])}s.run(900);assert(s.ev('over&&!!dlg&&tray.length===4'))};
 let z=load('tiles',{w:390,h:763});z.ev('begin1(2)');z.run(900);lose(z);z.shot('tiles_lose');let y=load('tiles',{w:390,h:763,ls:z.ls});y.run(500);assert(y.ev('over&&!!dlg'));y.btn('dlg0',400);assert(y.ev('!over&&tray.length===3&&undos===4'));
 lose(y);y.btn('dlg1',900);assert.equal(y.ev('mixes'),0);assert.equal(y.ev('tray.length'),0);y.shot('tiles_mix');const m=JSON.parse(y.ev('(()=>{const r=solve(T,on,tray,1e5);return JSON.stringify(r)})()'));assert(m&&m.length===y.ev('leftN()'));
 for(let k=0;k<3;k++){lose(y);y.btn('dlg1',400);assert.equal(y.ev('dlg.title'),'冯芯宇是猪吗？');y.btn('dlg0',900);assert(y.ev('!over&&!tray.length&&mixes===0'),'答对就能一直洗牌')}lose(y);assert.equal(y.ev('dlg.btns[2].t'),'这关重来');y.btn('dlg2',900);assert(y.ev('!over&&leftN()===T.length&&mixes===1'));
 y.btn('home',50);assert.equal(y.ctx.location.href,'../games/');log('tiles 输、撤回、洗牌、重来 ok')}
{ // 玩到一半洗牌：槽里的牌原样不动，发出来的一定还能过，照着提示也走得完
 const s=load('tiles');let bad=0,held=[0,0,0,0];for(let q=0;q<60;q++){const n=2+q%30;s.ev(`begin1(${n})`);seqOf(s,n).slice(0,Math.floor(Math.random()*90)).forEach(i=>s.ev(`choose(${i})`));const t=()=>s.ev('JSON.stringify([tray,tray.map(i=>T[i].k),on])'),a=t();held[s.ev('tray.length')]++;s.ev('mixes=1;reshuffle()');assert.equal(t(),a,'槽没满，洗牌不该动槽里的牌');if(!s.ev('(()=>{const c={};T.forEach((t,i)=>{if(on[i]||tray.includes(i))c[t.k]=(c[t.k]||0)+1});return Object.values(c).every(n=>n%2===0)&&!!solve(T,on,tray,1e5)})()'))bad++}
 assert.equal(bad,0);assert(held.every(n=>n),'槽里 0 到 3 张都要试到 '+held);
 // 第 1 关和快收完的时候也能洗
 for(const n of[1,5])for(let cut=1;cut<seqOf(s,n).length;cut++){s.ev(`begin1(${n})`);const q=seqOf(s,n);q.slice(0,cut).forEach(i=>s.ev(`choose(${i})`));const a=s.ev('JSON.stringify([tray,on])');s.ev('mixes=1;reshuffle()');assert.equal(s.ev('JSON.stringify([tray,on])'),a);assert(s.ev('(()=>{const c={};T.forEach((t,i)=>{if(on[i]||tray.includes(i))c[t.k]=(c[t.k]||0)+1});return Object.values(c).every(n=>n%2===0)&&!!solve(T,on,tray,1e5)})()'),n+' 关收了 '+cut+' 张再洗')}
 // 槽满了：四张都飞回原处，飞的时候点不动，落完就能接着玩；开设置停在半空，关掉接着飞；减少动态效果就不飞
 for(const calm of[false,true]){const z=load('tiles',{w:390,h:763,calm});z.ev('begin1(2)');z.run(900);lose(z);const four=JSON.parse(z.ev('JSON.stringify(tray)')),left=z.ev('leftN()');z.ev('shut();reshuffle()');assert(z.ev('!over&&!tray.length')&&z.ev('leftN()')===left&&four.every(i=>z.ev(`on[${i}]`)));assert.equal(z.ev('backs.length'),calm?0:4);assert(z.ev('(()=>{const c={};T.forEach((t,i)=>{if(on[i]||tray.includes(i))c[t.k]=(c[t.k]||0)+1});return Object.values(c).every(n=>n%2===0)&&!!solve(T,on,tray,1e5)})()'));
  if(!calm){z.run(250);z.shot('tiles_back');const f=z.ev('T.findIndex((t,i)=>isFree(i))');play(z,[f]);assert(z.ev('!past.length&&!tray.length'),'还在飞，点不动');z.btn('menu',900);const m=z.ev('JSON.stringify(backs)');assert(z.ev('backs.length>0'),'开设置要停在半空');z.run(500);assert.equal(z.ev('JSON.stringify(backs)'),m);z.btn('dlg0',900)}
  assert.equal(z.ev('backs.length'),0);z.run(400);const f=z.ev('T.findIndex((t,i)=>isFree(i))');play(z,[f]);assert.equal(z.ev('past.length'),1);if(!calm)z.shot('tiles_back2')}
 { // 留着三张洗牌，照提示走到底；洗完刷新，牌还是那样
  const ls={},z=load('tiles',{w:375,h:603,ls});z.ev('begin1(6)');z.run(900);for(const i of seqOf(z,6)){play(z,[i]);if(z.ev('tray.length')===3)break}assert.equal(z.ev('tray.length'),3);z.run(400);const a=z.ev('JSON.stringify(tray.map(i=>[i,T[i].k]))');z.btn('mix',300);z.shot('tiles_keep');z.run(600);assert.equal(z.ev('JSON.stringify(tray.map(i=>[i,T[i].k]))'),a);const st=state(z),y=load('tiles',{w:375,h:603,ls});assert.equal(state(y),st);y.run(900);
  for(let k=0;k<200&&!y.ev('done');k++){y.ev('hints=9');y.btn('hint',40);assert(!y.ev('!!dlg'),y.ev('dlg&&dlg.title'));play(y,JSON.parse(y.ev('JSON.stringify(glow)')))}assert(y.ev('done'))}
 log('tiles 洗牌可解 60 次 ok')}
