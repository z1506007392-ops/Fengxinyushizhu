const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 4. 没有存储、存档坏了、设置
for(const n of['snack','juice','sew','tiles']){let s=load(n,{noStore:true});s.run(300);s.btn('menu',300);s.btn('row1',100);assert.equal(s.ev('buzzOn'),false);s.btn('row0',100);assert.equal(s.ev('soundOn'),false);s.btn('dlg0',300);assert(!s.ev('!!dlg'));
 for(const bad of['{','null','{"v":1,"lv":3}','{"v":2,"lv":3,"b":[[99,1,1]]}','{"v":1,"lv":2,"B":[[1,2]],"known":[[1]]}','[]']){const ls={};ls['mini.'+n+'.now']=bad;const q=load(n,{ls});q.run(300);assert(!q.ev('!!dlg'),n+bad)}
 for(const[w,h]of sizes){const q=load(n,{w,h,st:h>800?47:0,sb:h>800?34:0});q.run(200);if(n==='snack')q.ev('start(2)');else q.ev('begin1(9)');q.run(1300);q.shot(`${n}_${w}x${h}`);const o=q.ev('JSON.stringify(hits.filter(b=>b.x<-1||b.y<-1||b.x+b.w>W+1||b.y+b.h>H+1).map(b=>b.id))');if(o!=='[]')log(n,w,h,'出界',o);const sm=q.ev('JSON.stringify(hits.filter(b=>b.w<40||b.h<40).map(b=>[b.id,b.w,b.h]))');if(sm!=='[]')log(n,w,h,'太小',sm.slice(0,120));if(n==='sew'||n==='tiles')log(n,w,h,'牌',+q.ev('TS').toFixed(1))}
 assert(load(n,{late:2000}).ev('hits.length')>=3,n+' 第一帧来晚了也要画出来');
 log(n,'存储/坏档/尺寸 ok')}
// 5. 不该一直重画（费电），发牌动画没放完不该能点
const draws=(s,ms)=>{s.ev('var nDraw=0;if(!game.draw0){game.draw0=game.draw;game.draw=function(d){nDraw++;return game.draw0(d)}}');s.run(ms);return s.ev('nDraw')};
const mid=(s,i)=>JSON.parse(s.ev(`(()=>{const p=tilePos(T[${i}]);return JSON.stringify([p.x+p.s/2,p.y+p.s*.5])})()`));
for(const n of['juice','sew','tiles']){
 for(const l of[1,2]){const s=load(n);s.ev(`begin1(${l})`);s.run(4000);assert.equal(draws(s,1000),0,n+' 第 '+l+' 关放着不动还在重画')}
 // 动画放到一半开设置：停住不画；关掉以后接着放完
 const s=load(n);s.ev('begin1(2)');s.run(1500);const mv=n==='juice'?'!!anim':'fly.length+puffs.length>0';
 if(n==='juice'){const[a,b]=JSON.parse(s.ev('JSON.stringify(solve(B,1e5)[0])'));s.btn('b'+a,30);s.btn('b'+b,60)}else s.tap(...mid(s,s.ev('T.findIndex((t,i)=>isFree(i))')),20);
 assert(s.ev(mv),n+' 动画该在放');s.btn('menu',2000);assert(s.ev('!!dlg'));assert(s.ev(mv));assert.equal(draws(s,1000),0,n+' 开着设置还在重画');s.btn('dlg0',3000);assert(!s.ev(mv),n+' 关掉设置，动画要接着放完');
 if(n!=='juice'){const q=load(n);q.ev('begin1(2)');q.run(100);const i=q.ev('(()=>{let m=-1;T.forEach((t,i)=>{if(isFree(i))m=i});return m})()');q.tap(...mid(q,i),20);assert(q.ev('on.every(Boolean)'),n+' 还没落定就被点走');q.run(700);q.tap(...mid(q,i),20);assert(!q.ev('on.every(Boolean)'),n+' 落定了要能点');
  const c=load(n,{calm:true});c.ev('begin1(2)');c.run(50);c.tap(...mid(c,i),20);assert(!c.ev('on.every(Boolean)'),n+' 减少动态效果时不用等')}
 log(n,'省电/发牌 ok')}
