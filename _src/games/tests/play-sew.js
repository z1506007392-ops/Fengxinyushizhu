const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 1. 针线盒：真的一下下点完第 1、2 关
function playSew(s,seq){for(const i of seq){const p=JSON.parse(s.ev(`JSON.stringify(tilePos(T[${i}]))`));
  // 找露出来能点的点
  const pt=JSON.parse(s.ev(`(()=>{const p=tilePos(T[${i}]);return JSON.stringify([p.x+p.s/2,p.y+p.s/2])})()`));s.tap(pt[0],pt[1],60)}s.run(1500)}
{const ls={};let s=load('sew',{w:375,h:603,ls});s.run(800);const seq=JSON.parse(s.ev('JSON.stringify(make(1).seq)'));playSew(s,seq);assert(s.ev('done'));assert(s.ev('!!dlg'));s.shot('sew_win');s.btn('dlg0',1200);assert.equal(s.ev('lv'),2);
 const q2=JSON.parse(s.ev('JSON.stringify(make(2).seq)'));playSew(s,q2.slice(0,30));const st=s.ev('JSON.stringify([on,tray,side,T.map(t=>t.k)])');
 let r=load('sew',{w:375,h:603,ls});assert.equal(r.ev('JSON.stringify([on,tray,side,T.map(t=>t.k)])'),st);r.run(800);playSew(r,q2.slice(30));assert(r.ev('done'),'lv2 done after reload');r.btn('dlg0',900);assert.equal(r.ev('lv'),3);assert.equal(JSON.parse(ls['mini.sew.top']),3);log('sew 通关+续玩 ok');
 // 乱点到输
 let z=load('sew',{w:390,h:763});z.ev('begin1(2)');z.run(900);for(let k=0;k<200&&!z.ev('over');k++){const f=JSON.parse(z.ev(`(()=>{const c={};tray.forEach(i=>c[T[i].k]=1);const f=T.map((t,i)=>i).filter(isFree);const g2=f.filter(i=>!c[T[i].k]);const i=(g2.length?g2:f)[0];const p=tilePos(T[i]);return JSON.stringify([p.x+p.s/2,p.y+p.s/2])})()`));z.tap(f[0],f[1],60)}
 assert(z.ev('over'));z.run(900);assert(z.ev('!!dlg'));z.shot('sew_lose');const ls2=z.ls;let y=load('sew',{w:390,h:763,ls:ls2});y.run(300);assert(y.ev('over&&!!dlg'),'reload lost shows dialog');y.btn('dlg0',400);assert(!y.ev('over'));assert.equal(y.ev('side.length'),3);y.shot('sew_side');
 y.btn('mix',900);const okc=y.ev(`(()=>{const c={};T.forEach((t,i)=>{if(on[i]||tray.includes(i)||side.includes(i))c[t.k]=(c[t.k]||0)+1});return Object.values(c).every(n=>n%3===0)})()`);assert(okc);log('sew 输/移出/洗牌 ok, mixes',y.ev('mixes'));
 const sp=JSON.parse(y.ev('JSON.stringify(sidePos(0))'));const n0=y.ev('side.length');y.tap(sp.x+10,sp.y+10,300);assert.equal(y.ev('side.length'),n0-1);y.btn('undo',200);assert.equal(y.ev('side.length'),n0);y.btn('home',50);assert.equal(y.ctx.location.href,'../games/')}
// 洗牌后仍能过：直接验证发出来的顺序
{const s=load('sew');let bad=0,cnt=0;for(let q=0;q<60;q++){s.ev(`begin1(${2+q%20})`);const seq=JSON.parse(s.ev('JSON.stringify(make(lv).seq)'));const cut=Math.floor(Math.random()*seq.length*.9);seq.slice(0,cut).forEach(i=>s.ev(`choose(${i})`));if(q%3===0&&s.ev('tray.length'))s.ev('moveOut()');if(!s.ev('shuffleOk()'))continue;
  s.ev('__q=null;const _d'+q+'=deal;');cnt++;
  const o=s.ev(`(()=>{const c={};tray.forEach(i=>c[T[i].k]=(c[T[i].k]||0)+1);const rest=T.filter((t,i)=>on[i]).map(t=>({id:t.id,x:t.x,y:t.y,z:t.z,up:t.up.filter(u=>on[u])}));const r=rng(${q}+5);for(let t=0;t<200;t++){const seq=order(rest,r).map(s=>s.id);side.forEach(i=>seq.splice(Math.floor(r()*(seq.length+1)),0,i));const ks=deal(seq,plan(lv).kinds,plan(lv).L,r,c);if(!ks)continue;const tr=Object.assign({},c);let h=tray.length;for(let i=0;i<ks.length;i++){tr[ks[i]]=(tr[ks[i]]||0)+1;h++;if(tr[ks[i]]===3){tr[ks[i]]=0;h-=3}else if(h>=7)return 'full'}return h===0?'ok':'left'}return 'none'})()`);if(o!=='ok'){bad++;log('shuffle',o)}}
 log('洗牌可解',cnt,'坏',bad)}
