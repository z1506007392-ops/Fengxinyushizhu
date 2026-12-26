// 声音：音乐几时响几时停、开关、弹窗里放轻、动画和音效对不对得上。node play-sound.js [snack|juice|sew|tiles]
// 只能查「该响的时候有没有响」，好不好听还得人来听
const{load}=require('./sim');const assert=require('assert');
const names=process.argv[2]?[process.argv[2]]:['snack','juice','sew','tiles'];
const go=(n,ls={},o={})=>{const s=load(n,{ls,audio:true,...o});s.run(700);if(s.ev('!!dlg'))s.ev('shut()');s.run(100);return s};
const since=(s,f)=>{const k=s.heard.length;f();return s.heard.slice(k)},on=s=>s.ev('Band.on'),poke=s=>{s.tap(3,s.ev('H')-3,100)};
const near=(l,t,w=.04)=>l.some(x=>Math.abs(x.at-t)<w);
for(const n of names){
  const ls={},s=go(n,ls);assert(!s.ac&&!s.heard.length,n+' 没碰屏幕就响了');
  poke(s);assert(on(s),n+' 碰一下，音乐该响');
  // 放一圈多：不断、不重、不提前堆太多
  const loop=s.ev('Band.compile(SONG).loop'),want=s.ev('Band.compile(SONG).ev.length');let L=s.heard.slice();L=L.concat(since(s,()=>s.run(loop*1000+9000)));const at=L.map(x=>x.at).sort((a,b)=>a-b);
  for(let i=1;i<at.length;i++)assert(at[i]-at[i-1]<2.2,n+' 音乐中间断了 '+(at[i]-at[i-1]).toFixed(1)+' 秒');
  assert(L.every(x=>x.at>=x.now-.001&&x.at<x.now+1.3),n+' 音符排得不对');
  const key=L.filter(x=>x.kind==='音').map(x=>x.at.toFixed(3)+'/'+x.f+'/'+x.cents);const dup=key.length-new Set(key).size;assert(dup<want*.12&&s.every.filter(e=>e.f).length===1,n+' 像是两份音乐叠着放 '+dup);
  // 弹窗里放轻，关掉恢复
  s.btn('menu',300);assert(s.aim<.5,n+' 开着弹窗要放轻');s.btn('dlg0',300);assert.equal(s.aim,1,n+' 关掉弹窗要恢复');
  // 切后台
  s.hide(true);assert(!on(s)&&s.ac.state==='suspended');assert.equal(since(s,()=>s.run(5000)).length,0,n+' 切到后台还在响');s.hide(false);s.run(100);assert(on(s)&&s.ac.state==='running'&&s.every.filter(e=>e.f).length===1,n+' 回来要接着放，只放一份');
  // 两个开关各管各的，刷新还记得
  s.btn('menu',300);const rows=JSON.parse(s.ev('JSON.stringify(dlg.rows.map(r=>r.t))'));assert.deepEqual(rows.slice(0,3),['音效','音乐','震动']);
  s.btn('row1',200);assert(!on(s)&&ls['mini.music']==='false');assert(since(s,()=>s.ev('sfx.win()')).length>3,n+' 关了音乐，音效还要有');
  s.btn('row1',200);assert(on(s));s.btn('row0',200);assert(on(s)&&ls['mini.sound']==='false');s.run(1500);const k=since(s,()=>s.ev('sfx.win();sfx.clack(0,1);hiss(.1);snort(0,.1,100,200)'));assert.equal(k.length,0,n+' 关了音效还有音效');
  s.btn('row1',200);assert.equal(since(s,()=>s.run(4000)).length,0,n+' 全关了还在响');
  let q=go(n,{...ls});poke(q);q.run(3000);assert.equal(q.heard.length,0,n+' 全关了，刷新以后还要是关的');
  q=go(n,{'mini.sound':'false'});poke(q);q.run(2000);assert.equal(q.heard.length,0,n+' 以前关过声音的人，不能突然放音乐');
  q=go(n,{'mini.sound':'false','mini.music':'true'});poke(q);q.run(1000);assert(on(q),n+' 只开音乐也要能响');
  // 矮屏：设置里每一行、每个按钮都够大，不出屏幕
  for(const[w,h]of[[320,454],[375,554],[375,603],[430,839]]){const d=load(n,{w,h});d.run(300);if(d.ev('!!dlg'))d.ev('shut()');d.ev(n==='snack'?'start(3)':'begin1(3)');d.run(100);d.btn('menu',500);const bad=d.ev('JSON.stringify(hits.filter(b=>b.h<40||b.y<0||b.y+b.h>H).map(b=>[b.id,Math.round(b.y),Math.round(b.h)]))');assert.equal(bad,'[]',n+' 设置 '+w+'x'+h+' '+bad);if(h<560)d.shot('sound_'+n+'_'+w)}
  // 动画和音效：关掉音乐单听音效
  const m={'mini.music':'false'},c=go(n,m);poke(c);const T=()=>c.ac.currentTime,mid=i=>mid2(c,i),mid2=(c,i)=>JSON.parse(c.ev(`(()=>{const p=tilePos(T[${i}]);return JSON.stringify([p.x+p.s/2,p.y+p.s*.5])})()`));
  if(n==='snack'){c.ev('start(1)');c.run(600);let l=since(c,()=>{c.tap(c.ev('W/2'),c.ev('oy+60'),1500)});assert(l.some(x=>x.kind==='沙'),'落地没声音');const thud=l.filter(x=>x.kind==='沙').length;assert(thud<=6,'落一个响了 '+thud+' 下');
    assert.equal(since(c,()=>c.run(4000)).length,0,'停稳了还在响');
    l=since(c,()=>{c.tap(c.ev('W/2'),c.ev('oy+60'),1600)});assert(c.ev('merged')>0&&l.length>5,'合并没声音');
    c.ev('start(3)');c.run(4000);l=since(c,()=>{c.ev('doShake()');c.run(60)});assert(l.filter(x=>x.at<T()+.45).length>9,'摇一摇没声音');c.run(4000);assert.equal(since(c,()=>c.run(3000)).length,0,'摇完停稳了还在响');
    l=since(c,()=>c.ev('danger=true;for(let i=0;i<60;i++){danger=true;now+=1000/60;P.limit=0;game.step(1/60)}'));assert(l.length>=1&&l.length<=3,'快满了的提示音 '+l.length)}
  if(n==='juice'){c.ev('begin1(2)');c.run(500);const[a,b]=JSON.parse(c.ev('JSON.stringify(solve(B,1e5)[0])'));c.btn('b'+a,300);let t=0,l=since(c,()=>{const b0=JSON.parse(c.ev(`JSON.stringify(hits.find(h=>h.id==='b${b}'))`));c.down(b0.x+b0.w/2,b0.y+b0.h/2);c.run(50);t=T();c.up(b0.x+b0.w/2,b0.y+b0.h/2);c.run(30)});const A=JSON.parse(c.ev('JSON.stringify(Object.assign({},anim,{w:null}))'));l=l.concat(since(c,()=>c.run(1500)));
    assert(l.some(x=>x.kind==='沙'&&Math.abs(x.at-t-A.go)<.05),'水声要和开始倒对上');assert(near(l,t+A.go+A.flow+A.back-.03),'放回去要叮一声');
    // 倒到一半开设置：画面停，水声也停；关掉接着倒，接着响
    c.ev('begin1(2)');c.run(300);c.btn('b'+a,300);c.btn('b'+b,250);assert(c.ev('!!anim'));c.btn('menu',500);assert.equal(c.left(),0,'画面停了水还在响');assert.equal(since(c,()=>c.run(2000)).length,0,'画面停着又冒出声音');l=since(c,()=>c.btn('dlg0',1500));assert(l.some(x=>x.kind==='沙')&&!c.ev('!!anim'),'接着倒要有水声')}
  if(n==='sew'||n==='tiles'){assert(since(c,()=>c.ev('begin1(2)')).length>=14,n+' 发牌没声音');c.run(1500);const calm=go(n,{...m},{calm:true});poke(calm);assert.equal(since(calm,()=>calm.ev('begin1(2)')).length,0,n+' 减少动态效果时没有发牌动画，也不该有声音');
    let t=0,l=since(c,()=>{const p=mid(c.ev('T.findIndex((t,i)=>isFree(i))'));c.down(...p);c.run(50);t=T();c.up(...p);c.run(300)});assert(l.some(x=>x.at-t>.12&&x.at-t<.25),n+' 落进槽里要有声音');
    assert(since(c,()=>c.ev('spin=-9999;'+(n==='sew'?'reshuffle()':'reshuffle()'))).length>12,n+' 洗牌没声音');const w=since(calm,()=>{calm.ev('reshuffle()');calm.run(900)}).length;assert(w>0&&w<5,n+' 减少动态效果时洗牌只响一下 '+w);
    // 手机上第一下就点牌：抬手才能出声，按下时的那声也要补上
    const d=go(n,{'mini.music':'false'},{phone:true}),q=mid2(d,d.ev('T.findIndex((t,i)=>isFree(i))'));d.down(...q);d.run(80);assert.equal(d.heard.length,0);d.up(...q);d.run(500);assert(d.ev('tray.length')===1&&d.heard.length>=3,n+' 第一张牌没声音 '+d.heard.length)}
  // 正在响的时候关音效、切后台：排好的也要断
  c.ev('sfx.win();sfx.jeer()');assert(c.left()>5);c.ev('setSound(false)');c.run(250);assert.equal(c.left(),0,n+' 关了音效，排好的还在响');c.ev('setSound(true)');c.run(200);c.ev('sfx.win()');assert(c.left()>3);c.hide(true);c.run(300);assert.equal(c.left(),0,n+' 切后台没断');c.hide(false);c.run(100);assert(since(c,()=>c.ev('sfx.tap()')).length&&c.left()>0,n+' 回来以后没音效了');
  // 第一下点的是按钮也要有声音
  {const d=go(n,{'mini.music':'false'},{phone:true});d.btn('menu',400);assert(d.heard.length>1,n+' 第一下点设置没声音')}
  console.log(n,'声音 ok：一圈',loop.toFixed(0)+' 秒');
}
