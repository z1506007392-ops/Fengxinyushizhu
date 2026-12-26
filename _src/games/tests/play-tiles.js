const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
// 5. 麻将对对收：真的一下下点
const at=(s,i)=>JSON.parse(s.ev(`(()=>{const p=tilePos(T[${i}]);return JSON.stringify([p.x+p.s/2,p.y+p.s*RATIO/2])})()`));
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
 const lose=s=>{for(let k=0;k<200&&!s.ev('over');k++){const i=s.ev('(()=>{const c=tray.map(i=>T[i].k),f=T.map((t,i)=>i).filter(isFree),g=f.filter(i=>!c.includes(T[i].k));return(g.length?g:f)[0]})()');play(s,[i])}s.run(900);assert(s.ev('over&&!!dlg&&tray.length===4'))};
 let z=load('tiles',{w:390,h:763});z.ev('begin1(2)');z.run(900);lose(z);z.shot('tiles_lose');let y=load('tiles',{w:390,h:763,ls:z.ls});y.run(500);assert(y.ev('over&&!!dlg'));y.btn('dlg0',400);assert(y.ev('!over&&tray.length===3&&undos===4'));
 lose(y);y.btn('dlg1',900);assert.equal(y.ev('mixes'),0);assert.equal(y.ev('tray.length'),0);y.shot('tiles_mix');const m=JSON.parse(y.ev('(()=>{const r=solve(T,on,tray,1e5);return JSON.stringify(r)})()'));assert(m&&m.length===y.ev('leftN()'));
 for(let k=0;k<3;k++){lose(y);y.btn('dlg1',400);assert.equal(y.ev('dlg.title'),'冯芯宇是猪吗？');y.btn('dlg0',900);assert(y.ev('!over&&!tray.length&&mixes===0'),'答对就能一直洗牌')}lose(y);assert.equal(y.ev('dlg.btns[2].t'),'这关重来');y.btn('dlg2',900);assert(y.ev('!over&&leftN()===T.length&&mixes===1'));
 y.btn('home',50);assert.equal(y.ctx.location.href,'../games/');log('tiles 输、撤回、洗牌、重来 ok')}
{ // 玩到一半洗牌：发出来的一定还能过
 const s=load('tiles');let bad=0;for(let q=0;q<60;q++){const n=2+q%30;s.ev(`begin1(${n})`);seqOf(s,n).slice(0,Math.floor(Math.random()*90)).forEach(i=>s.ev(`choose(${i})`));s.ev('mixes=1;reshuffle()');if(!s.ev('(()=>{const c={};T.forEach((t,i)=>{if(on[i])c[t.k]=(c[t.k]||0)+1});return!tray.length&&Object.values(c).every(n=>n%2===0)&&!!solve(T,on,tray,1e5)})()'))bad++}
 assert.equal(bad,0);log('tiles 洗牌可解 60 次 ok')}
