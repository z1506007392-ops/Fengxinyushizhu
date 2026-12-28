// ---- 女声、独立音效包和喝彩：五个游戏共用。VOICE 是 build.mjs 填的：每句话在 voice.mp3 的第几秒、多长，g 是分类（a 平常夸、b 连着做对、w 过关） ----
// voice.mp3 和共享的 ../games/sfx.mp3 进了游戏再悄悄下载，不拖慢打开；没下完、下不来就用本地原声乐器合成兜底，照样能玩
const Foley=(()=>{
  let raw=null,buf=null,off=0,wait=0,gap=2000,busy=false,a=null,tried=null;
  function load(){if(raw||busy||performance.now()<wait||typeof fetch!=='function'||typeof SFX==='undefined')return;busy=true;fetch('../games/sfx.mp3?v='+SFX.v).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raw=b;busy=false;open(a)}).catch(()=>{busy=false;wait=performance.now()+gap;gap=Math.min(gap*2,15000)})}
  function open(c){
    a=c;if(buf||!raw||!a||tried===a)return;tried=a;
    const ok=b=>{if(buf||!b)return;const s=b.getChannelData(0);let i=0;while(i<s.length&&Math.abs(s[i])<.04)i++;off=i/b.sampleRate-SFX.first;if(!(Math.abs(off)<.2))off=0;buf=b};
    try{const p=a.decodeAudioData(raw.slice(0),ok,()=>{});if(p&&p.catch)p.catch(()=>{})}catch(e){}
  }
  return{load,open,get on(){return!!buf},
    play(c,out,name,o){load();open(c);if(!buf||typeof SFX==='undefined'||!SFX.clips[name])return false;o=o||{};
      try{const[st,d]=SFX.clips[name],t=c.currentTime+(o.at||0),s=c.createBufferSource(),v=c.createGain(),r=o.rate||1;
        s.buffer=buf;s.playbackRate.setValueAtTime(r,t);v.gain.setValueAtTime(o.vol==null?.8:o.vol,t);s.connect(v);v.connect(out);s.start(t,Math.max(0,st+off-.008),d+.03);return true}catch(e){return false}}
  };
})();
const Voice=(()=>{
  let raw=null,buf=null,off=0,tries=0,wait=0,busy=false,a=null,tried=null,line=[];const bag={};
  function load(){Foley.load();if(raw||busy||tries>=5&&performance.now()<wait||typeof fetch!=='function')return;busy=true;tries++;fetch('voice.mp3?v='+VOICE.v).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raw=b;busy=false;open(a)}).catch(()=>{busy=false;if(tries>=5)wait=performance.now()+15000})} // 没下来的，下回要说话时再试；连败多次后隔 15 秒再试
  function open(c){ // 要等声音环境有了才能解开；中途换了新的声音环境就重来
    Foley.open(c);a=c;if(buf||!raw||!a||tried===a)return;tried=a;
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
        s.buffer=buf;s.playbackRate.setValueAtTime(r,t);v.gain.setValueAtTime(VOICE.g?.72:1,t);s.connect(v);v.connect(out);s.start(t,Math.max(0,VOICE.at[k]+off-.01),d+.05);Band.dip(end-n,.45);const x={c,s,v,end};line.push(x);return x}catch(e){return 0}}, // 夸人的话比报牌名轻一点
    pick(g){const[x,y]=VOICE.g[g];let b=bag[g];if(!b||!b.length){const old=b&&b.last;b=bag[g]=[];for(let i=x;i<y;i++)b.splice(Math.floor(Math.random()*(b.length+1)),0,i);if(b[b.length-1]===old)b.unshift(b.pop())}return b.last=b.pop()} // 一轮里每句只说一次，换轮也不连着重复
  };
})();
// 做对一次夸一次：女声夸一句，跟一小段温润的原声乐器/音效素材喝彩；刚说过没几秒就只来喝彩，不唠叨。14 种喝彩全在和弦调上，告别刺耳电音
const Cheer=(tone,hiss,play,speak,foley)=>{
  const T=(k,lo)=>Band.tune(k,lo||72),S=(f,d,at,vol,to)=>tone(f,d,{at,vol,to,type:'sine'}),F=(n,o,alt)=>foley?foley(n,o,alt):alt&&alt();
  const ALL=[
    (t,v)=>[0,1,2,3,4].forEach(i=>play('glass',T(i+1,74),{at:t+i*.048,vol:.75*v})),                                                      // 0 水晶风铃
    (t,v)=>F('clap',{at:t+.08,vol:.62*v},()=>[0,.13,.26].forEach((b,i)=>{hiss(.035,{at:t+b,f:1100+i*140,q:1.6,vol:.22*v});play('wood',1,{at:t+b,vol:1.6*v})})), // 1 暖心鼓掌（音效包优先）
    (t,v)=>{S(T(2,74),.09,t,.09*v,T(4,74));S(T(3,74),.15,t+.11,.1*v,T(5,74))},                                                           // 2 轻快小鸟啾啾
    (t,v)=>{play('box',T(3,76),{at:t,vol:1.25*v});play('celesta',T(1,76),{at:t+.14,vol:1.15*v})},                                        // 3 八音盒叮咚
    (t,v)=>[[0,0],[.09,0],[.18,2],[.29,3]].forEach(([q,k],i)=>{play('kalimba',T(k,64),{at:t+q,vol:(i>2?1.2:.85)*v});if(i>2)play('celesta',T(k+2,72),{at:t+q,vol:.8*v})}), // 4 欢乐小号角（温润卡林巴）
    (t,v)=>{S(185,.1,t,.24*v,105);play('wood',1,{at:t+.12,vol:2.4*v});hiss(.18,{at:t+.23,f:4200,q:1.1,vol:.08*v,up:.01})},               // 5 轻快小鼓点
    (t,v)=>[0,1,2,3,4,5,6].forEach(i=>play('kalimba',T(i,64),{at:t+i*.038,vol:(.55+i*.08)*v})),                                          // 6 拇指琴滑音
    (t,v)=>{play('marimba',T(0,62),{at:t,vol:.9*v});play('marimba',T(2,62),{at:t+.09,vol:1*v});S(T(3,64),.12,t+.18,.11*v,T(4,64))},      // 7 Q弹果冻跳
    (t,v)=>[0,1,2,3].forEach(i=>{const f=T(i,67);S(f*.7,.07,t+i*.07,.13*v,f*1.15)}),                                                     // 8 晶莹小泡泡
    (t,v)=>[0,1,2,3].forEach(i=>play('harp',T(i,64),{at:t+i*.055,d:.65,vol:(.85+i*.08)*v})),                                             // 9 竖琴琶音
    (t,v)=>[0,2,4].forEach((k,i)=>play('celesta',T(k,74),{at:t+i*.06,vol:(1.05-i*.1)*v})),                                                // 10 星光钢片琴
    (t,v)=>[0,.09,.18,.31].forEach((q,i)=>{play('wood',1,{at:t+q,vol:(i>2?3.2:2)*v});if(i>2)play('marimba',T(3,62),{at:t+q,vol:.95*v})}), // 11 嗒嗒嗒咚
    (t,v)=>{F('pop',{at:t,vol:.7*v});[0,.11].forEach((q,i)=>{const f=T(i*2,64);S(f*.65,.06,t+q,.16*v,f*1.25);play('thumb',f,{at:t+q+.01,vol:.5*v})})}, // 12 清脆啵啵
    (t,v)=>[0,2,3].forEach((k,i)=>{play('pizz',T(k,64),{at:t+i*.085,vol:1.1*v});if(i===2)play('celesta',T(4,72),{at:t+i*.085,vol:.75*v})}) // 13 拨弦蹦蹦跳
  ];
  let q=[],last=-1,chain=0,lastT=-1e9;
  const next=()=>{if(!q.length){for(let i=0;i<ALL.length;i++)q.splice(Math.floor(Math.random()*(q.length+1)),0,i);if(q[q.length-1]===last)q.unshift(q.pop())}return last=q.pop()};
  // at 晚几秒；n 连着第几次（不给就自己数，七秒内算连着）；gap 两句话之间至少歇几秒；mum 这回不说话，只喝彩；vol 喝彩多响；win 过关那句，一定说
  return o=>{const t=performance.now();chain=t-lastT<7000?chain+1:1;lastT=t;const at=o.at||0,v=o.vol||1,n=o.n||chain;
    // 还没下到就让 speak 去催一次
    if(o.win)return speak(Voice.on?Voice.pick('w'):0,at);
    const d=!Voice.on?speak(0,at):!o.mum&&Voice.free(o.gap==null?3.2:o.gap)?speak(Voice.pick(n%3?'a':'b'),at):0;ALL[next()](d?Math.max(at,Voice.left-.12):at+.12,d?.6*v:v);return d};
};
