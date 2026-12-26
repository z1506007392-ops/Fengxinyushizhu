// 女声和喝彩：说的是不是那句、下不来怎么办、关声音和锁屏会不会漏、有没有抢话。node play-voice.js [snack|juice|sew|tiles]
// 不画画面，跑得快些（juice 要按画面上的按钮，照画）。只能查「该说的时候有没有说对的那句」，念得好不好听还得人来听
const{load}=require('./sim');const assert=require('assert'),fs=require('fs'),path=require('path');
const M={'mini.music':'false'},go=(n,o={},ls={...M})=>{const s=load(n,{audio:true,voice:'ok',...o,ls});if(n!=='juice')s.ev('game.draw=()=>{}');s.run(1600);if(s.ev('!!dlg'))s.ev('shut()');s.run(100);s.tap(3,s.ev('H')-3,1500);return s};
const since=(s,f)=>{const k=s.heard.length;f();return s.heard.slice(k)},J=(s,c)=>JSON.parse(s.ev('JSON.stringify('+c+')'));
const talk=(s,l)=>{const at=J(s,'VOICE.at');return l.filter(x=>x.talk).map(x=>{const k=at.findIndex(a=>Math.abs(a-.01-x.off)<.002);assert(k>=0,'从半句中间说起 '+x.off);return{k,t:x.at,h:x}})};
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
  const mp3=fs.statSync(path.join(__dirname,'../../..',n,'voice.mp3')).size,s=go(n),V=J(s,'VOICE'),end=V.at.at(-1)+V.len.at(-1);
  assert(mp3<130000&&Math.abs(mp3/4000-end-.12)<.4,n+' 声音文件和位置对不上 '+mp3/4000+' '+end);assert(V.at.every((a,i)=>!i||a>=V.at[i-1]+V.len[i-1]+.1),n+' 两句之间要留空');
  assert.deepEqual(s.got,['voice.mp3?v='+V.v],n+' 只下载一次');assert(s.ev('Voice.on'));
  // 没碰屏幕、关着音效都不解开、不下载
  const off=go(n,{},{...M,'mini.sound':'false'});assert.equal(off.got.length,0,n+' 关着音效别下载');off.ev('setSound(true)');off.run(700);assert(off.got.length===1&&off.ev('Voice.on'),n+' 一打开音效就该下载');
  // 解出来开头多一截空白的手机，也要从头说起
  {const q=go(n,{shift:.05}),l=since(q,()=>q.ev('speak(3,0)')).filter(x=>x.talk);assert(Math.abs(l[0].off-(V.at[3]+.05-.01))<.002,n+' 没对齐')}
  // 正说着就关音效、切后台，立刻断；藏起来以后不说
  s.ev('speak(1,0)');assert(s.left()>0);s.ev('setSound(false)');s.run(200);assert.equal(s.left(),0,n+' 关了音效还在说');assert.equal(since(s,()=>s.ev('speak(1,0)')).length,0);s.ev('setSound(true)');s.run(200);s.ev('speak(1,0)');s.hide(true);s.run(200);assert.equal(s.left(),0,n+' 切后台还在说');assert.equal(since(s,()=>s.ev('speak(1,0)')).length,0);s.hide(false);s.run(300);
  // 锁屏把声音环境弄坏，换了新的以后照样说
  {const q=go(n,{apple:true,phone:true}),a=q.ac;a.state='interrupted';a.dead='hang';q.hide(true);q.run(9000);q.hide(false);q.run(2500);q.tap(3,q.ev('H')-3,800);assert(q.ac!==a);const l=since(q,()=>q.ev('speak(2,0)')).filter(x=>x.talk);assert(l.length===1&&l[0].c===q.ac,n+' 锁屏回来不说了');assert.equal(q.got.length,1,n+' 锁屏回来别重新下载')}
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
    // 连着做对：不抢话，说不上话就用喝彩顶上，每次都有声；不连着重复；每三次来句大的
    s.ev('shut()');s.run(9000);const all=[];let big=0;for(let i=0;i<110;i++){const l=since(s,()=>{s.ev('praise({})');s.run(300)});assert(l.length,n+' 第'+i+'次没声音');all.push(...talk(s,l))}
    all.forEach((x,i)=>{if(!i)return;const p=all[i-1];assert(x.t>=p.t+V.len[p.k]+3,n+' 抢话');assert(x.k!==p.k,n+' 同一句连着说');if(kind(s,x.k)==='b')big++});assert(all.length>6&&big>0&&new Set(all.map(x=>x.k)).size>6,n+' 花样太少 '+all.length);
    const f=go(n,{voice:'fail'}),kinds=new Set();for(let i=0;i<14;i++){const l=since(f,()=>f.ev('praise({})'));assert(l.length&&!l.some(x=>x.talk),n+' 下不来就没喝彩了');kinds.add(l.map(x=>[x.kind,(x.at-l[0].at).toFixed(2),(x.end-x.at).toFixed(2)]).join('|'));f.run(1200)}assert.equal(kinds.size,14,n+' 十四种喝彩有重样的');assert(f.got.length<=5);
  }
  console.log(n,'女声 ok：'+V.at.length+' 句，',Math.round(mp3/1024)+' KB');
}
