// 女声和喝彩：说的是不是那句、下不来怎么办、关声音和锁屏会不会漏、有没有抢话。node play-voice.js [snack|juice|sew|tiles]
// 不画画面，跑得快些（juice 要按画面上的按钮，照画）。只能查「该说的时候有没有说对的那句」，念得好不好听还得人来听
const{load}=require('./sim');const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const M={'mini.music':'false'},go=(n,o={},ls={...M})=>{const s=load(n,{audio:true,voice:'ok',...o,ls});if(n!=='juice')s.ev('game.draw=()=>{}');s.run(1600);if(s.ev('!!dlg'))s.ev('shut()');s.run(100);s.tap(3,s.ev('H')-3,1500);return s};
const since=(s,f)=>{const k=s.heard.length;f();return s.heard.slice(k)},J=(s,c)=>JSON.parse(s.ev('JSON.stringify('+c+')'));
const talk=(s,l)=>{const at=J(s,'VOICE.at');return l.filter(x=>x.talk).map(x=>{const k=at.findIndex(a=>Math.abs(a-.01-x.off)<.002);assert(k>=0,'从半句中间说起 '+x.off);return{k,t:x.at,h:x}})};
const clips=(s,l)=>{const C=J(s,'SFX.clips');return l.filter(x=>x.sfx).map(x=>{const k=Object.keys(C).find(n=>Math.abs(C[n][0]-.008-x.off)<.002);assert(k,'音效包从半段中间放起 '+x.off);return{k,t:x.at,h:x}})};
const kind=(s,k)=>{const g=J(s,'VOICE.g');return Object.keys(g).find(q=>k>=g[q][0]&&k<g[q][1])};
// 各游戏「做对一次」
const mid=(s,i)=>J(s,`(p=>[p.x+p.s/2,p.y+p.s*.5])(tilePos(T[${i}]))`);
const right={
  juice(s,w){s.ev('B=[[0,0,0],[0,1],[1,1,1],[2,2,2,2],[3,3,3],[3]];if('+!!w+')B=[[0,0,0],[0]];known=B.map(b=>b.map(()=>true));reset()');s.run(50);const[a,b]=w?[1,0]:[1,0];if(!w)s.ev('B[1]=[1,0];known[1]=[true,true]');s.btn('b'+a,60);s.btn('b'+b,1200)},
  sew(s,w){s.ev('begin1(1)');s.run(1600);if(w)s.ev('on=on.map(()=>false);on[0]=on[1]=on[2]=true;T[0].k=T[1].k=T[2].k');else s.ev('T.forEach((t,i)=>{if(i<3)t.k=0})');for(let i=0;i<3;i++){s.ev(`choose(${i})`);s.run(260)}s.run(700)},
  snack(s,w){s.ev(w?'start(1)':'start(3)');s.run(300);s.ev(`S.b=[];const k${s.q=(s.q||0)+1}=${w?'P.goal-1':'3'};{const m=[0,1].map(()=>{const b=ball(k${s.q},BW/2-20,BH-60,0,true);S.b.push(b);return b});m[1].x=m[1].px=m[0].x+2*m[0].R+.4}`);s.run(1500)}
};
for(const n of process.argv[2]?[process.argv[2]]:['snack','juice','sew','tiles']){
  // 文件在不在、位置对不对
  const mp3=fs.statSync(path.join(__dirname,'../../..',n,'voice.mp3')).size,sfxSize=fs.statSync(path.join(__dirname,'../../..','games/sfx.mp3')).size,s=go(n),V=J(s,'VOICE'),FX=J(s,'SFX'),end=V.at.at(-1)+V.len.at(-1);
  assert(mp3<130000&&Math.abs(mp3/4000-end-.12)<.4,n+' 声音文件和位置对不上 '+mp3/4000+' '+end);assert(V.at.every((a,i)=>!i||a>=V.at[i-1]+V.len[i-1]+.1),n+' 两句之间要留空');
  assert(sfxSize<40000&&Math.abs(sfxSize/6000-(FX.clips.pop[0]+FX.clips.pop[1]+.14))<.4,n+' 音效包文件和位置对不上');
  assert.deepEqual(s.got,['voice.mp3?v='+V.v],n+' 只下载一次');assert.deepEqual(s.gotSfx,['../games/sfx.mp3?v='+FX.v],n+' 音效包只下载一次');assert(s.ev('Voice.on&&Foley.on'));
  // 没碰屏幕、关着音效都不解开、不下载
  const off=go(n,{},{...M,'mini.sound':'false'});assert.equal(off.got.length,0,n+' 关着音效别下载');assert.equal(off.gotSfx.length,0,n+' 关着音效别下音效包');off.ev('setSound(true)');off.run(700);assert(off.got.length===1&&off.gotSfx.length===1&&off.ev('Voice.on&&Foley.on'),n+' 一打开音效就该下载');
  // 解出来开头多一截空白的手机，也要从头说起、音效包也对齐
  {const q=go(n,{shift:.05}),l=since(q,()=>q.ev('speak(3,0)')).filter(x=>x.talk);assert(Math.abs(l[0].off-(V.at[3]+.05-.01))<.002,n+' 没对齐');
    const fl=since(q,()=>q.ev('sfx.oink()')).filter(x=>x.sfx);assert.equal(fl.length,2,n+' 音效包偏移测试少声');assert(Math.abs(fl[0].off-(FX.clips.oink1[0]+.05-.008))<.002,n+' 音效包没对齐')}
  // 独立音效包：放对片段、无兜底叠响、静音和切后台立刻断
  {const lo=since(s,()=>s.ev('sfx.oink()'));assert.deepEqual(clips(s,lo).map(x=>x.k),['oink1','oink2'],n+' 猪哼片段不对');assert.equal(lo.filter(x=>x.kind==='音').length,0,n+' 猪哼叠了旧兜底');
    const lh=since(s,()=>s.ev('hum()'));assert.deepEqual(clips(s,lh).map(x=>x.k),['oink1','oink2'],n+' 探头猪哼片段不对');assert.equal(lh.filter(x=>x.kind==='音').length,0,n+' 探头猪哼叠了旧兜底');
    const lc=since(s,()=>s.ev('sfx.clack(0,1);sfx.clack(0,1)'));assert.deepEqual(clips(s,lc).map(x=>x.k).sort(),['clack1','clack2'],n+' 碰牌片段不对');assert.equal(lc.filter(x=>!x.sfx).length,0,n+' 碰牌叠了旧兜底');
    const lm=since(s,()=>s.ev('sfx.mix()'));assert.deepEqual(clips(s,lm).map(x=>x.k),['shuffle'],n+' 洗牌片段不对');assert.equal(lm.filter(x=>x.kind==='沙'&&!x.sfx).length,4,n+' 洗牌叠了旧兜底');
    const lp=since(s,()=>s.ev('sfx.cheer()'));assert.deepEqual(clips(s,lp).map(x=>x.k),['pop'],n+' 彩纸没放 pop');
    const lg=since(s,()=>s.ev('sfx.gift()'));assert.deepEqual(clips(s,lg).map(x=>x.k),['oink1'],n+' 礼物没放 oink1');
    if(n==='tiles'){const lk=since(s,()=>s.ev('call(38,0,1)'));assert.deepEqual(clips(s,lk).map(x=>x.k),['meow'],n+' 小猫没放 meow');assert.equal(lk.filter(x=>!x.sfx).length,0,n+' 小猫叠了旧兜底')}
    s.ev('sfx.oink()');assert(s.left('沙')>0);s.ev('setSound(false)');s.run(200);assert.equal(s.left(),0,n+' 关音效没断新音效');assert.equal(since(s,()=>s.ev('sfx.oink();sfx.clack(0,1)')).length,0);
    s.ev('setSound(true)');s.run(200);s.ev('sfx.oink()');s.hide(true);s.run(200);assert.equal(s.left(),0,n+' 切后台没断新音效');assert.equal(since(s,()=>s.ev('sfx.oink()')).length,0);s.hide(false);s.run(300)}
  // 声音刚醒时（未 running 先排队再醒）：新旧音效不能叠响，猪哼两声不能丢
  {const wake=(q,code)=>{q.ac.dead='hang';q.ac.suspend();q.ev('touchT=performance.now()');const pre=since(q,()=>{q.ev(code);q.run(80)});assert.equal(pre.length,0,n+' 没醒就响了 '+code);return since(q,()=>{q.ac.dead='';q.ac.resume();q.ev('music()');q.run(120)})};
    const q=go(n);
    const lo=wake(q,'sfx.oink()');assert.deepEqual(clips(q,lo).map(x=>x.k),['oink1','oink2'],n+' 刚醒时猪哼丢声');assert.equal(lo.filter(x=>x.kind==='音').length,0,n+' 刚醒时猪哼新旧叠响');
    const lh=wake(q,'hum()');assert.deepEqual(clips(q,lh).map(x=>x.k),['oink1','oink2'],n+' 刚醒时探头猪哼丢声');assert.equal(lh.filter(x=>x.kind==='音').length,0,n+' 刚醒时探头猪哼叠响');
    const lc=wake(q,'sfx.clack(0,1)');assert.equal(clips(q,lc).length,1,n+' 刚醒时碰牌没响');assert.equal(lc.filter(x=>!x.sfx).length,0,n+' 刚醒时碰牌叠响');
    const lm=wake(q,'sfx.mix()');assert.deepEqual(clips(q,lm).map(x=>x.k),['shuffle'],n+' 刚醒时洗牌没响');assert.equal(lm.filter(x=>x.kind==='沙'&&!x.sfx).length,4,n+' 刚醒时洗牌叠响');
    const lgRef=since(q,()=>q.ev('sfx.gift()')).length,lg=wake(q,'sfx.gift()');assert.deepEqual(clips(q,lg).map(x=>x.k),['oink1'],n+' 刚醒时礼物没响');assert.equal(lg.length,lgRef,n+' 刚醒时礼物叠了旧兜底');
    if(n==='tiles'){const lk=wake(q,'call(38,0,1)');assert.deepEqual(clips(q,lk).map(x=>x.k),['meow'],n+' 刚醒时小猫没响');assert.equal(lk.filter(x=>!x.sfx).length,0,n+' 刚醒时小猫叠响')}
    // 断网刚醒：只响一次兜底
    const qf=go(n,{voice:'fail'}),ld=wake(qf,'sfx.oink()');assert.equal(clips(qf,ld).length,0);assert(ld.filter(x=>x.kind==='音').length>0,n+' 断网刚醒没响兜底')}
  // 正说着就关音效、切后台，立刻断；藏起来以后不说
  s.ev('speak(1,0)');assert(s.left()>0);s.ev('setSound(false)');s.run(200);assert.equal(s.left(),0,n+' 关了音效还在说');assert.equal(since(s,()=>s.ev('speak(1,0)')).length,0);s.ev('setSound(true)');s.run(200);s.ev('speak(1,0)');s.hide(true);s.run(200);assert.equal(s.left(),0,n+' 切后台还在说');assert.equal(since(s,()=>s.ev('speak(1,0)')).length,0);s.hide(false);s.run(300);
  // 锁屏把声音环境弄坏，换了新的以后女声和音效包照样响、都不重新下载
  {const q=go(n,{apple:true,phone:true}),a=q.ac;a.state='interrupted';a.dead='hang';q.hide(true);q.run(9000);q.hide(false);q.run(2500);q.tap(3,q.ev('H')-3,800);assert(q.ac!==a);const l=since(q,()=>q.ev('speak(2,0)')).filter(x=>x.talk);assert(l.length===1&&l[0].c===q.ac,n+' 锁屏回来不说了');assert.equal(q.got.length,1,n+' 锁屏回来别重新下载');
    const fl=since(q,()=>q.ev('sfx.oink()')).filter(x=>x.sfx);assert(fl.length===2&&fl.every(x=>x.c===q.ac),n+' 锁屏回来新音效不响了');assert.equal(q.gotSfx.length,1,n+' 锁屏回来别重下音效包')}
  // 断网用替补；连碰很多次也不刷屏、网恢复隔几秒能自动重下恢复
  {const f=go(n,{voice:'fail'});assert(!f.ev('Foley.on'));const lo=since(f,()=>f.ev('sfx.oink()'));assert(lo.filter(x=>x.kind==='音').length>0&&!lo.some(x=>x.sfx),n+' 断网猪哼没走替补');
    const before=f.gotSfx.length;for(let i=0;i<10;i++){f.ev('sfx.clack(0,1)');f.run(80)}assert(f.gotSfx.length<=before+1,n+' 断网冷却期疯狂重试 '+f.gotSfx.length);
    for(let i=0;i<6;i++){f.run(16000);f.ev('sfx.clack(0,1)');f.run(400)}assert(f.gotSfx.length>=6,n+' 退避后应持续可重试');
    f.net='ok';f.run(16000);f.ev('sfx.clack(0,1)');f.run(500);assert(f.ev('Foley.on'),n+' 断网多轮后网恢复没能自动下回音效包');
    assert.deepEqual(clips(f,since(f,()=>f.ev('sfx.oink()'))).map(x=>x.k),['oink1','oink2'],n+' 网恢复后没切回音效包')}
  if(n==='tiles'){
    assert.equal(V.at.length,39);assert.equal(J(s,'NAMES').length,39);
    const two=q=>J(q,'T.map((t,i)=>i).filter(i=>isFree(i)).slice(0,2)');let k=0;
    for(let lv=1;k<39;lv++){if(s.ev("!!dlg"))s.ev("shut()");s.ev(`begin1(${lv})`);s.run(1500);assert(lv<20);
      while(k<39){const p=two(s);if(p.length<2)break;s.ev(`T[${p[0]}].k=T[${p[1]}].k=${k}`);const last=s.ev('leftN()')<=2; // 把露出来的两张改成第 k 种，三十九种都收一遍
        const l=talk(s,since(s,()=>{for(const i of p){s.tap(...mid(s,i),60);s.run(120)}s.run(400)}));
        assert.equal(l.length,1,'第 '+lv+' 关收一对说了 '+l.length+' 句');assert.equal(l[0].k,k,'报错牌了');k++;
        if(last){const w=since(s,()=>s.run(1800)).filter(x=>x.kind==='音'&&x.at>0);process.env.DBG&&console.log(k-1,w[0].at-l[0].h.end,s.ev('done'));assert(s.ev('done')&&w.length&&w[0].at>=l[0].h.end-.25,'最后一张名字没说完就庆祝')}}}
    if(s.ev('!!dlg'))s.ev('shut()');
    // 收得快：四对一口气点完，排着队一个个报完，不叠不漏
    const pairs=(q,m)=>{q.ev('begin1(6)');q.run(1700);const f=J(q,'T.map((t,i)=>i).filter(i=>isFree(i))').slice(0,m*2);assert(f.length===m*2,'露着的牌不够');f.forEach((i,x)=>q.ev(`T[${i}].k=${3+(x>>1)}`));return f},whole=(l,q)=>l.forEach((x,i)=>{assert(x.h.end-x.t>=V.len[x.k]/x.h.rate-.01&&x.h.rate<=1.25,'第 '+i+' 个名字被掐断');assert(!i||x.t>=l[i-1].h.end-.06,'两个名字叠着报')});
    {const f=pairs(s,4),l=talk(s,since(s,()=>{for(const i of f){s.tap(...mid(s,i),40);s.run(80)}s.run(5000)}));assert.deepEqual(l.map(x=>x.k),[3,4,5,6]);whole(l)}
    // 手快得离谱，八对一秒点完：说快一点，一个不丢
    {const f=pairs(s,8),l=talk(s,since(s,()=>{for(const i of f){s.ev(`choose(${i})`);s.run(60)}s.run(200);assert(s.ev('Voice.left')<5.5,'落后太多 '+s.ev('Voice.left'));s.run(7000)}));assert.deepEqual(l.map(x=>x.k),[3,4,5,6,7,8,9,10]);whole(l);assert(l.at(-1).h.rate>1.1,'攒多了要说快点')}
    // 第 2 关从头快点到尾，四十八对全报，次序也对
    {s.ev('begin1(2)');s.run(1700);const f=J(s,'make(2).seq'),in1={},want=[],l=talk(s,since(s,()=>{for(const i of f){const c=s.ev(`T[${i}].k`);if(in1[c]){want.push(c);in1[c]=0}else in1[c]=1;s.tap(...mid(s,i),50);s.run(250)}s.run(9000)}));assert(want.length===f.length/2&&s.ev('done'));assert.deepEqual(l.map(x=>x.k),want);whole(l);if(s.ev('!!dlg'))s.ev('shut()')}
    // 声音还没醒时收了一对又撤回（或者换了关），等醒过来也不能再报；没撤回的照报
    for(const how of['undo','next','keep']){const q=go(n),f=pairs(q,1);q.ev(`choose(${f[0]})`);q.run(400);q.ac.dead='hang';q.ac.state='suspended';const l=since(q,()=>{q.tap(...mid(q,f[1]),50);q.run(170);if(how==='undo')q.ev('undo()');if(how==='next')q.ev('begin1(1)');q.run(100);q.ac.dead='';q.ac.resume();q.run(2500)});assert.deepEqual(talk(q,l).map(x=>x.k),how==='keep'?[3]:[],'声音醒来报错了 '+how)}

    // 刚收一对就撤回（还没碰上、排着队、正在报）：只收回这一对的，别的照报
    for(const wait of[60,130,200,400]){const f=pairs(s,2),h=since(s,()=>{f.forEach((i,x)=>{s.ev(`choose(${i})`);s.run(x<3?120:wait)});s.ev('undo()');s.run(3000)}),l=talk(s,h),A=l.filter(x=>x.k===3),B=l.filter(x=>x.k===4);
      assert(A.length===1,'撤回后一对，前一对不报了 '+wait);whole(A);assert(B.every(x=>x.h.end-x.t<V.len[4]-.2||x.h.end<=x.t),'撤回了还报完 '+wait)}
    // 收了一对，再拿一张别的又放回去：那一对照报
    {const f=pairs(s,2),l=talk(s,since(s,()=>{s.ev(`choose(${f[0]})`);s.run(200);s.ev(`choose(${f[1]})`);s.run(40);s.ev(`choose(${f[2]})`);s.run(40);s.ev('undo()');s.run(2000)}));assert.deepEqual(l.map(x=>x.k),[3]);whole(l)}
    // 正报着就换关：别带到下一关
    {const f=pairs(s,2);f.forEach(i=>{s.ev(`choose(${i})`);s.run(130)});s.run(120);s.ev('begin1(1)');s.run(200);assert.equal(s.heard.filter(x=>x.talk&&x.end>s.ac.currentTime+.01).length,0,'名字串到下一关了')}
    // 最后一对：刚收完就开设置、画面卡得一秒两三帧，也要先报完名字再庆祝
    s.ev('var winAt=0;sfx.win=(f=>()=>{winAt=ac.currentTime;f()})(sfx.win)');
    for(const how of['menu50','menu150','menu200','menu350','menu500','menu800','slow','plain']){const f=pairs(s,1);s.ev(`on=on.map((_,i)=>${JSON.stringify(f)}.includes(i));tray=[]`);s.ev(`choose(${f[0]})`);s.run(300);
      const l=since(s,()=>{s.ev(`choose(${f[1]})`);if(how.startsWith('menu')){s.run(+how.slice(4));s.ev('openMenu()')}if(how==='slow')s.ev('puffs[0].t=-9');s.run(4000)}),v=talk(s,l);assert.deepEqual(v.map(x=>x.k),[3],how+' 最后一对没报');whole(v);
      assert(s.ev('winAt')>=v[0].h.end-.06,how+' 名字没报完就庆祝');assert(s.ev('!!dlg&&done'),how+' 没弹过关');s.ev('shut()')}
    // 但是主动关音效，还是立刻停
    {const f=pairs(s,1);s.ev(`on=on.map((_,i)=>${JSON.stringify(f)}.includes(i));tray=[]`);f.forEach(i=>{s.ev(`choose(${i})`);s.run(230)});s.ev('openMenu()');assert(s.ev('Voice.left')>0);s.ev('setSound(false)');s.run(200);assert.equal(s.left(),0,'关了音效还在报');s.run(2500);assert(s.ev('!!dlg&&done'));s.ev('setSound(true)');s.ev('shut()')}
    // 收最后一对时声音设备睡着了：晚点醒来，先补报再庆祝；一直不醒也照样过关
    for(const wake of[300,550,0]){const q=go(n);q.ev('var winAt=0;sfx.win=(f=>()=>{winAt=ac.currentTime;f()})(sfx.win)');const f=pairs(q,1);q.ev(`on=on.map((_,i)=>${JSON.stringify(f)}.includes(i));tray=[]`);q.ev(`choose(${f[0]})`);q.run(1500);q.ac.dead='hang';q.ac.suspend();
      const v=talk(q,since(q,()=>{q.tap(...mid(q,f[1]),wake||50);if(wake){q.ac.dead='';q.ac.resume()}q.run(4000)}));assert(q.ev('!!dlg&&done'),'设备睡着就不过关了 '+wake);if(wake){assert.deepEqual(v.map(x=>x.k),[3],'醒来没补报 '+wake);assert(q.ev('winAt')>=v[0].h.end-.06,'补报和庆祝撞上了 '+wake)}}
    // 攒了一长串时关音效、切后台：不用再空等
    for(const how of['mute','hide']){const f=pairs(s,8);s.ev(`on=on.map((_,i)=>${JSON.stringify(f)}.includes(i));tray=[]`);f.forEach(i=>{s.ev(`choose(${i})`);s.run(60)});s.run(700);assert(s.ev('done&&!dlg&&Voice.left>2.5'),'没攒起来');if(how==='mute')s.ev('setSound(false)');else s.hide(true);s.run(1000);if(how==='hide'){s.hide(false);s.run(300)}assert(s.ev('!!dlg'),'静音了还在空等 '+how);assert.equal(s.left(),0);s.ev('setSound(true)');s.run(200);s.ev('shut()')}
    // 只拿一张不说；两张还没碰上就撤回，也不说
    s.ev('begin1(1)');s.run(1500);const p=two(s);s.ev(`T[${p[0]}].k=T[${p[1]}].k`);assert.equal(since(s,()=>{s.ev(`choose(${p[0]})`);s.run(500)}).filter(x=>x.talk).length,0);assert.equal(since(s,()=>{s.ev(`choose(${p[1]})`);s.run(60);s.ev('undo()');s.run(800)}).filter(x=>x.talk).length,0,'撤回了还在报');
    // 下不来：照旧是乐器声
    const f=go(n,{voice:'fail'}),q=two(f);f.ev(`T[${q[0]}].k=T[${q[1]}].k`);f.ev(`choose(${q[0]})`);f.run(500);const l=since(f,()=>{f.ev(`choose(${q[1]})`);f.run(600)});assert(!f.ev('Voice.on')&&l.length>4,'下不来就没声音了');assert(f.got.length>1&&f.got.length<=5,'要再试几次，但别没完没了 '+f.got.length);f.net='ok';f.ev('speak(0,0)');f.run(500);assert(f.ev('Voice.on'),'网好了要能下来');
  }else{
    // 做对一次夸一次，过关说过关的
    for(let i=0;i<3;i++){s.run(5000);const l=since(s,()=>right[n](s)),v=talk(s,l);assert.equal(v.length,1,n+' 做对一次说了 '+v.length+' 句');assert('ab'.includes(kind(s,v[0].k)));assert(l.some(x=>!x.talk&&x.at>v[0].t+V.len[v[0].k]*.8),n+' 说完要跟一段喝彩')}
    s.run(3000);const w=talk(s,since(s,()=>{right[n](s,true);s.run(1200)}));assert(s.ev(n==='snack'?'S.over===3':'done'),n+' 没过关');assert.deepEqual(w.map(x=>kind(s,x.k)),['w'],n+' 过关只说一句过关的');
    // 连着做对：不抢话，说不上话就用喝彩顶上，每次都有声；不连着重复；每三次来句大的（先走一次 1→2→3 确定性验证 b 组，再用非 3 倍周期步长快点避免锁相）
    s.ev('shut()');s.run(9000);const all=[];let big=0;
    all.push(...talk(s,since(s,()=>{s.ev('praise({})');s.run(300);s.ev('praise({})');s.run(5500);s.ev('praise({})');s.run(300)})));
    const step=[250,400,550,300,450,700,350];
    for(let i=0;i<105;i++){const l=since(s,()=>{s.ev('praise({})');s.run(step[i%7])});assert(l.length,n+' 第'+i+'次没声音');all.push(...talk(s,l))}
    all.forEach((x,i)=>{if(kind(s,x.k)==='b')big++;if(!i)return;const p=all[i-1];assert(x.t>=p.t+V.len[p.k]+3,n+' 抢话');assert(x.k!==p.k,n+' 同一句连着说')});assert(all.length>6&&big>0&&new Set(all.map(x=>x.k)).size>6,n+' 花样太少 '+all.length+' big='+big);
    const f=go(n,{voice:'fail'}),kinds=new Set();for(let i=0;i<14;i++){const l=since(f,()=>f.ev('praise({})'));assert(l.length&&!l.some(x=>x.talk),n+' 下不来就没喝彩了');kinds.add(l.map(x=>[x.kind,(x.at-l[0].at).toFixed(2),(x.end-x.at).toFixed(2)]).join('|'));f.run(1200)}assert.equal(kinds.size,14,n+' 十四种喝彩有重样的');assert(f.got.length<=5);
    // 连抽 28 次（必含完整一轮 14 种喝彩），确保包含音效包的 clap 和 pop，且 clap 不叠响兜底
    const gotCheer=[];for(let i=0;i<28;i++){const l=since(s,()=>s.ev('praise({mum:true})'));const cs=clips(s,l);if(cs.some(x=>x.k==='clap')){assert.equal(l.filter(x=>!x.sfx).length,0,n+' 喝彩鼓掌叠了兜底');gotCheer.push('clap')}if(cs.some(x=>x.k==='pop'))gotCheer.push('pop');s.run(1200)}assert(gotCheer.includes('clap')&&gotCheer.includes('pop'),n+' 喝彩里缺少音效包 clap/pop '+gotCheer);
  }
  console.log(n,'女声+音效包 ok：'+V.at.length+' 句，',Math.round(mp3/1024)+' KB');
}
// 线头快跑（yarn/index.html）实跑检查：真正运行页面音频段，验片段播放、断网替补、关音效/切后台静音与无刺耳波形
{const yh=fs.readFileSync(path.join(__dirname,'../../../yarn/index.html'),'utf8');
  const start=yh.indexOf('// ↓↓ 音乐：'),end=yh.indexOf('/* ---------- 震动 ----------');
  assert(start>0&&end>start,'yarn 找不到音频代码段');
  const audioJs=yh.slice(start,end);
  const loadYarn=voice=>{
    let t=1000,timers=[],every=[];const heard=[],got=[],gotSfx=[];
    const soon=(ms,v,bad)=>{let l=[],done=false;const p={then(f,g){const n=soon(-1);const go=()=>{try{const r=bad?(g?g(v):n.fail(v)):f?f(v):v;if(!bad||g)r&&r.then?r.then(n.ok,n.fail):n.ok(r)}catch(e){n.fail(e)}};done?go():l.push(go);return n},catch(g){return p.then(null,g)},ok(x){v=x;done=true;l.forEach(f=>f())},fail(x){v=x;bad=true;done=true;l.forEach(f=>f())}};if(ms>=0)timers.push([t+ms,()=>bad?p.fail(v):p.ok(v)]);return p};
    const P=()=>({value:0,setValueAtTime(v){this.v0=this.v0??v;return this},exponentialRampToValueAtTime(){return this},linearRampToValueAtTime(){return this},setTargetAtTime(){return this},cancelScheduledValues(){return this}});
    const N=x=>Object.assign({to:[],connect(d){this.to.push(d);return d},disconnect(){this.to=[]}},x);
    const Y={heard,got,gotSfx,ac:null};
    const src=(kind,c)=>N({type:'sine',start(at,off,dur){const rate=this.playbackRate&&this.playbackRate.v0||1;this.h={at,off,rate,type:this.type,talk:!!(this.buffer&&this.buffer.talk),sfx:!!(this.buffer&&this.buffer.sfx),c,now:c.currentTime,f:this.frequency?this.frequency.v0||this.frequency.value:0,kind,end:dur?at+dur/rate:1e9,node:this};heard.push(this.h)},stop(at){this.h.end=at}});
    const reach=n=>n===Y.ac.destination||n.to.some(reach);
    Y.left=k=>heard.filter(h=>(!k||h.kind===k)&&h.end>Y.ac.currentTime+.001&&reach(h.node)).length;
    const ctx={console,Math,Date,JSON,Set,Object,Array,Number,String,isFinite,parseFloat,Promise,
      S:{opt:{sound:true,music:false}},calm:false,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
      document:{hidden:false},addEventListener(){},performance:{now:()=>t},
      setTimeout:(f,d)=>timers.push([t+(d||0),f]),setInterval:(f,d)=>every.push({f,d,n:t+d}),clearInterval:i=>{if(every[i-1])every[i-1].f=null},
      fetch:u=>{const isSfx=u.includes('sfx.mp3');(isSfx?gotSfx:got).push(u);return voice==='fail'?soon(150,Error('断网'),true):soon(150,{ok:true,arrayBuffer:()=>soon(60,new ArrayBuffer(isSfx?16:8))})},
      AudioContext:function(){const c=Y.ac={state:'suspended',sampleRate:8000,destination:N({}),base:0,t0:t,
        get currentTime(){return c.base+(c.state==='running'?(t-c.t0)/1000:0)},
        resume(){if(c.state!=='running'){c.t0=t;c.state='running';c.onstatechange&&c.onstatechange()}return{then(f){f&&f();return{catch(){}}},catch(){}}},
        suspend(){c.base=c.currentTime;c.state='suspended';c.onstatechange&&c.onstatechange();return{catch(){}}},
        close(){c.state='closed';return{catch(){}}},
        createOscillator:()=>Object.assign(src('音',c),{frequency:P(),detune:P(),setPeriodicWave(w){this.wave=w}}),
        createBufferSource:()=>Object.assign(src('沙',c),{playbackRate:P()}),
        createGain:()=>N({gain:P()}),createBiquadFilter:()=>N({frequency:P(),Q:P()}),
        decodeAudioData(raw,ok){const isSfx=raw&&raw.byteLength===16,f=isSfx?vm.runInContext('SFX.first',ctx):vm.runInContext('VOICE.first',ctx);const b={talk:!isSfx,sfx:isSfx,sampleRate:8000,getChannelData:()=>{const d=new Float32Array(8000);d[Math.round(f*8000)]=.5;return d}};timers.push([t+30,()=>ok(b)])},
        createDelay:()=>N({delayTime:P()}),createPeriodicWave:()=>({}),createBuffer:(_,n)=>({sampleRate:8000,getChannelData:()=>new Float32Array(n)})};return c}};
    ctx.window=ctx;vm.createContext(ctx);vm.runInContext(audioJs,ctx,{filename:'yarn-audio'});
    Y.ev=s=>vm.runInContext(s,ctx);Y.ctx=ctx;
    Y.run=ms=>{const to=t+ms;while(t<to){t+=1000/60;timers.filter(x=>x[0]<=t).forEach(x=>{timers.splice(timers.indexOf(x),1);x[1]()});every.forEach(e=>{while(e.f&&e.n<=t){e.n+=e.d;e.f()}})}};
    Y.ev('audio(true)');Y.run(1500);return Y;
  };
  const y=loadYarn('ok'),yMp3=fs.statSync(path.join(__dirname,'../../../yarn/voice.mp3')).size,yV=J(y,'VOICE');
  assert(yMp3<130000&&Math.abs(yMp3/4000-(yV.at.at(-1)+yV.len.at(-1))-.12)<.4,'yarn 声音文件和位置对不上');
  assert(y.ev('Voice.on&&Foley.on')&&y.got.length===1&&y.gotSfx.length===1,'yarn 未正常加载 voice/sfx');
  // 1) meow、oink、hum、gift 放对片段且不叠兜底
  const ym=since(y,()=>y.ev('snd.meow()'));assert.deepEqual(clips(y,ym).map(x=>x.k),['meow'],'yarn meow 片段不对');assert.equal(ym.filter(x=>x.kind==='音').length,0,'yarn meow 叠了兜底');
  const yo=since(y,()=>y.ev('snd.oink()'));assert.deepEqual(clips(y,yo).map(x=>x.k),['oink1','oink2'],'yarn oink 片段不对');assert.equal(yo.filter(x=>x.kind==='音').length,0,'yarn oink 叠了兜底');
  const yh2=since(y,()=>y.ev('snd.hum()'));assert.deepEqual(clips(y,yh2).map(x=>x.k),['oink1','oink2'],'yarn hum 片段不对');assert.equal(yh2.filter(x=>x.kind==='音').length,0,'yarn hum 叠了兜底');
  const yg=since(y,()=>y.ev('snd.gift()'));assert.deepEqual(clips(y,yg).map(x=>x.k),['oink1'],'yarn gift 片段不对');assert(!yg.some(x=>x.kind==='音'&&x.f===26),'yarn gift 叠了 snort 兜底');
  const ygOsc=yg.filter(x=>x.kind==='音').length;
  // 2) 喝彩 28 次覆盖 clap/pop 且无方波/锯齿波
  const yCheer=[];for(let i=0;i<28;i++){const l=since(y,()=>y.ev('praise({mum:true})'));const cs=clips(y,l);if(cs.some(x=>x.k==='clap')){assert.equal(l.filter(x=>!x.sfx).length,0,'yarn 喝彩鼓掌叠了兜底');yCheer.push('clap')}if(cs.some(x=>x.k==='pop'))yCheer.push('pop');y.run(1200)}
  assert(yCheer.includes('clap')&&yCheer.includes('pop'),'yarn 喝彩缺少音效包 clap/pop');
  const yOther=since(y,()=>y.ev('snd.win();snd.lose();snd.jeer();snd.tick();snd.heart();snd.hint()'));
  assert(yOther.length>10&&!y.heard.some(x=>x.type==='square'||x.type==='sawtooth'),'yarn 实跑出现方波或锯齿波');
  // 3) 下不来时放替补
  const yf=loadYarn('fail');assert(!yf.ev('Foley.on'));
  const fm=since(yf,()=>yf.ev('snd.meow()'));assert(!fm.some(x=>x.sfx)&&fm.filter(x=>x.kind==='音').length>=2,'yarn 断网 meow 未放替补');
  const fo=since(yf,()=>yf.ev('snd.oink()'));assert(!fo.some(x=>x.sfx)&&fo.filter(x=>x.kind==='音').length>=4,'yarn 断网 oink 未放替补');
  const fh=since(yf,()=>yf.ev('snd.hum()'));assert(!fh.some(x=>x.sfx)&&fh.filter(x=>x.kind==='音').length>=4,'yarn 断网 hum 未放替补');
  const fg=since(yf,()=>yf.ev('snd.gift()'));assert(!fg.some(x=>x.sfx)&&fg.some(x=>x.kind==='音'&&x.f===26)&&fg.filter(x=>x.kind==='音').length>ygOsc,'yarn 断网 gift 未放 snort 替补');
  for(let i=0;i<28;i++){const l=since(yf,()=>yf.ev('praise({mum:true})'));assert(l.length>0&&!l.some(x=>x.sfx||x.talk),'yarn 断网喝彩没放替补');yf.run(1200)}
  // 4) 关音效、切后台时立刻切断且不再出声
  y.ev('snd.oink()');assert(y.left('沙')>0);y.ev('S.opt.sound=false;fxCut()');y.run(200);assert.equal(y.left(),0,'yarn 关音效未切断');
  assert.equal(since(y,()=>y.ev('snd.meow();snd.oink();snd.hum();snd.gift();praise({mum:true})')).length,0,'yarn 关音效仍出声');
  y.ev('S.opt.sound=true');y.run(100);assert.deepEqual(clips(y,since(y,()=>y.ev('snd.meow()'))).map(x=>x.k),['meow'],'yarn 重开音效未恢复');
  y.ev('snd.oink()');assert(y.left('沙')>0);y.ctx.document.hidden=true;y.ev('fxCut();Band.sync(ac,false);Horn.sleep()');y.run(200);assert.equal(y.left(),0,'yarn 切后台未切断');
  assert.equal(since(y,()=>y.ev('snd.meow();snd.oink();snd.hum();snd.gift();praise({mum:true})')).length,0,'yarn 切后台仍出声');
  console.log('yarn 女声+音效包实跑 ok');}
