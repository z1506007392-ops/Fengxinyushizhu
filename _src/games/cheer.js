// ---- 女声和喝彩：五个游戏共用。VOICE 是 build.mjs 填的：每句话在 voice.mp3 的第几秒、多长，g 是分类（a 平常夸、b 连着做对、w 过关） ----
// voice.mp3 进了游戏再悄悄下载，不拖慢打开；没下完、下不来就只有乐器和音效，照样能玩
const Voice=(()=>{
  let raw=null,buf=null,off=0,tries=0,busy=false,a=null,tried=null,line=[];const bag={};
  function load(){if(raw||busy||tries>=5||typeof fetch!=='function')return;busy=true;tries++;fetch('voice.mp3?v='+VOICE.v).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raw=b;busy=false;open(a)}).catch(()=>{busy=false})} // 没下来的，下回要说话时再试
  function open(c){ // 要等声音环境有了才能解开；中途换了新的声音环境就重来
    a=c;if(buf||!raw||!a||tried===a)return;tried=a;
    const ok=b=>{if(buf||!b)return;const s=b.getChannelData(0);let i=0;while(i<s.length&&Math.abs(s[i])<.04)i++;off=i/b.sampleRate-VOICE.first;if(!(Math.abs(off)<.2))off=0;buf=b}; // 各家手机解出来的开头空白不一样长，拿第一声对齐
    try{const p=a.decodeAudioData(raw.slice(0),ok,()=>{});if(p&&p.catch)p.catch(()=>{})}catch(e){}
  }
  const cut=x=>{try{const t=x.c.currentTime;x.v.gain.setTargetAtTime(0,t,.015);x.s.stop(t+.1)}catch(e){}}; // 还没轮到的，这么一停就不会再响
  return{load,open,get on(){return!!buf},
    get left(){return line.reduce((m,x)=>x.c===a?Math.max(m,x.end-a.currentTime):m,0)},   // 还要几秒才都说完
    free:gap=>!line.some(x=>x.c===a&&a.currentTime<=x.end+(gap||0)),                      // 都说完、又歇了 gap 秒没有
    stop(x){const l=x?line.filter(y=>y===x):line;line=x?line.filter(y=>y!==x):[];l.forEach(cut)}, // 收回一句（正说着就断在这儿）；不给就全收回
    say(c,out,k,at){load();open(c);if(!buf)return 0;                                      // 说第 k 句。前面的没说完就排队，不抢话；攒多了就说快点（最多快四分之一），一个不丢。返回这一句，说不了返回 0
      try{const n=c.currentTime,d=VOICE.len[k],s=c.createBufferSource(),v=c.createGain();line=line.filter(x=>x.c===c&&x.end>n-9);const t=line.reduce((m,x)=>Math.max(m,x.end+.06),n+at),r=1+Math.min(.25,Math.max(0,t-n-1)*.15),end=t+d/r;
        s.buffer=buf;s.playbackRate.setValueAtTime(r,t);v.gain.setValueAtTime(VOICE.g?.75:1,t);s.connect(v);v.connect(out);s.start(t,Math.max(0,VOICE.at[k]+off-.01),d+.05);Band.dip(end-n,.45);const x={c,s,v,end};line.push(x);return x}catch(e){return 0}}, // 夸人的话比报牌名轻一点
    pick(g){const[x,y]=VOICE.g[g];let b=bag[g];if(!b||!b.length){const old=b&&b.last;b=bag[g]=[];for(let i=x;i<y;i++)b.splice(Math.floor(Math.random()*(b.length+1)),0,i);if(b[b.length-1]===old)b.unshift(b.pop())}return b.last=b.pop()} // 一轮里每句只说一次，换轮也不连着重复
  };
})();
// 做对一次夸一次：女声夸一句，跟一小段喝彩；刚说过没几秒就只来喝彩，不唠叨。喝彩轮着来，音高从 Band.tune 取，都在调上
const Cheer=(tone,hiss,play,speak)=>{
  const T=(k,lo)=>Band.tune(k,lo||72),S=(f,d,at,vol,to,type)=>tone(f,d,{at,vol,to,type:type||'sine'});
  const ALL=[
    (t,v)=>[0,1,2,3,4].forEach(i=>play('glass',T(i+1,74),{at:t+i*.045,vol:.75*v})),                                                 // 亮晶晶
    (t,v)=>[0,.15,.3].forEach((b,i)=>[0,.011,.024].forEach(q=>hiss(.05,{at:t+b+q,f:1500+i*150,q:.9,vol:.3*v}))),                   // 啪啪啪，拍手
    (t,v)=>{S(880,.12,t,.1*v,1400);S(1100,.2,t+.15,.1*v,1960)},                                                                    // 吹口哨
    (t,v)=>{play('box',T(3,76),{at:t,vol:1.4*v});play('box',T(1,76),{at:t+.15,vol:1.4*v})},                                          // 叮咚
    (t,v)=>[[0,0],[.1,0],[.2,2],[.32,3]].forEach(([q,k],i)=>{const f=T(k,60);tone(f,i>2?.26:.08,{at:t+q,vol:.075*v});tone(f*2,i>2?.22:.07,{at:t+q,type:'square',vol:.018*v})}), // 小喇叭
    (t,v)=>{S(210,.1,t,.32*v,110);S(160,.12,t+.13,.34*v,80);hiss(.32,{at:t+.28,f:7000,q:.6,vol:.12*v})},                              // 咚咚——嚓
    (t,v)=>[0,1,2,3,4,5,6].forEach(i=>play('thumb',T(i,62),{at:t+i*.035,vol:(.4+i*.07)*v})),                                       // 哗啦一串
    (t,v)=>{S(190,.1,t,.24*v,560);S(560,.11,t+.1,.2*v,300);S(300,.14,t+.21,.15*v,620)},                                              // 弹簧 boing
    (t,v)=>[0,1,2,3].forEach(i=>S(380+i*130,.06,t+i*.075,.17*v,760+i*240)),                                                       // 咕噜咕噜冒泡
    (t,v)=>{tone(T(0,64),.15,{at:t,vol:.13*v,to:T(3,64)});tone(T(3,64),.24,{at:t+.17,vol:.12*v,to:T(2,64)})},                      // 呜——呼
    (t,v)=>[0,1,2,3,4,5].forEach(i=>S(2637,.12,t+i*.05,(.055-i*.006)*v)),                                                          // 三角铁滚一串
    (t,v)=>[0,.1,.2,.35].forEach((q,i)=>{play('wood',1,{at:t+q,vol:(i>2?4:2.6)*v});if(i>2)play('marimba',T(3,60),{at:t+q,vol:.9*v})}), // 嗒嗒嗒——咚
    (t,v)=>[0,.11].forEach((q,i)=>{S(280+i*80,.05,t+q,.24*v,900+i*200);hiss(.02,{at:t+q,f:1300,vol:.12*v})}),                       // 啵、啵
    (t,v)=>[0,2,3].forEach((k,i)=>play('pizz',T(k,64),{at:t+i*.09,vol:1.2*v}))                                                     // 蹦蹦跳跳
  ];
  let q=[],last=-1,chain=0,lastT=-1e9;
  const next=()=>{if(!q.length){for(let i=0;i<ALL.length;i++)q.splice(Math.floor(Math.random()*(q.length+1)),0,i);if(q[q.length-1]===last)q.unshift(q.pop())}return last=q.pop()};
  // at 晚几秒；n 连着第几次（不给就自己数，七秒内算连着）；gap 两句话之间至少歇几秒；mum 这回不说话，只喝彩；vol 喝彩多响；win 过关那句，一定说
  return o=>{const t=performance.now();chain=t-lastT<7000?chain+1:1;lastT=t;const at=o.at||0,v=o.vol||1,n=o.n||chain;
    // 还没下到就让 speak 去催一次
    if(o.win)return speak(Voice.on?Voice.pick('w'):0,at);
    const d=!Voice.on?speak(0,at):!o.mum&&Voice.free(o.gap==null?3.2:o.gap)?speak(Voice.pick(n%3?'a':'b'),at):0;ALL[next()](d?Math.max(at,Voice.left-.12):at+.12,d?.6*v:v);return d};
};
