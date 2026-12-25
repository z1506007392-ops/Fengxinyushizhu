const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 4. 没有存储、存档坏了、设置
for(const n of['snack','juice','sew']){let s=load(n,{noStore:true});s.run(300);s.btn('menu',300);s.btn('row1',100);assert.equal(s.ev('buzzOn'),false);s.btn('row0',100);assert.equal(s.ev('soundOn'),false);s.btn('dlg0',300);assert(!s.ev('!!dlg'));
 for(const bad of['{','null','{"v":1,"lv":3}','{"v":2,"lv":3,"b":[[99,1,1]]}','{"v":1,"lv":2,"B":[[1,2]],"known":[[1]]}','[]']){const ls={};ls['mini.'+n+'.now']=bad;const q=load(n,{ls});q.run(300);assert(!q.ev('!!dlg'),n+bad)}
 for(const[w,h]of sizes){const q=load(n,{w,h,st:h>800?47:0,sb:h>800?34:0});q.run(200);if(n==='snack')q.ev('start(2)');else q.ev('begin1(9)');q.run(1300);q.shot(`${n}_${w}x${h}`);const o=q.ev('JSON.stringify(hits.filter(b=>b.x<-1||b.y<-1||b.x+b.w>W+1||b.y+b.h>H+1).map(b=>b.id))');if(o!=='[]')log(n,w,h,'出界',o);const sm=q.ev('JSON.stringify(hits.filter(b=>b.w<40||b.h<40).map(b=>[b.id,b.w,b.h]))');if(sm!=='[]')log(n,w,h,'太小',sm.slice(0,120));if(n==='sew')log('sew',w,h,'牌',+q.ev('TS').toFixed(1))}
 log(n,'存储/坏档/尺寸 ok')}
