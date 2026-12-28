// ---- 背景音乐：现场合成的小乐队，不用下载声音文件。五个游戏共用，曲子在 songs.js；build.mjs 会把这份也填进 yarn/index.html ----
// 用法：Band.load(曲子)；声音能响了、开关动了、切后台回来都叫一次 Band.sync(声音环境,要不要放)，它自己决定放还是停
// ---- 喇叭：管浏览器的声音环境。锁屏、来电话、切后台之后，苹果的声音环境可能再也叫不醒，也可能嘴上说在放、其实没声，所以光催它不够，还得会换新的 ----
// on(f)：声音环境换了、状态变了都会叫 f(声音环境)；wake(抬手)：叫醒，只有手指刚抬起来时才能换新的（苹果的规矩）；sleep()：切后台
const Horn=(()=>{
  let a=null,back=false,sick=false,asked=0,seenC=-1,seenT=0,tell=()=>{};
  const apple='ongesturestart'in window,run=()=>!!a&&a.state==='running',hushed=p=>{if(p&&p.catch)p.catch(()=>{})};
  function stuck(){if(!run()){seenC=-1;return false}const t=performance.now(),c=a.currentTime;if(c!==seenC){seenC=c;seenT=t;sick=false;return false}return t-seenT>300} // 说在放，钟却不走
  function make(){const A=window.AudioContext||window.webkitAudioContext,old=a;if(!A)return;if(old){old.onstatechange=null;setTimeout(()=>{try{hushed(old.close())}catch(e){}},200)}a=new A();back=sick=false;asked=0;seenC=-1;a.onstatechange=moved}
  function ask(){const t=performance.now();if(!asked)asked=t;const p=a.resume();if(p&&p.then)p.then(()=>tell(a),()=>{})}
  function moved(){if(run()){asked=0;stuck()}else{if(a.state==='interrupted')back=true;if(!document.hidden&&!asked)try{ask()}catch(e){}}tell(a)} // 锁屏时那句「暂停」有时回来以后才生效，再叫一次
  return{
    on(f){tell=f},get stale(){return back&&apple},
    wake(lift){
      if(document.hidden)return a;
      try{const bad=stuck();if(!a||lift&&(back&&apple||bad||sick||!run()&&asked&&performance.now()-asked>1000))make();
        else if(bad&&!sick){sick=true;hushed(a.suspend())}                          // 先停再开，有时就好了；不好就等下次抬手换新的
        if(a&&!run())ask()}catch(e){a=null}
      tell(a);return a},
    sleep(){if(!a)return;back=true;asked=0;try{if(run())hushed(a.suspend())}catch(e){}}
  };
})();
const Band=(()=>{
  let a=null,song=null,mus=null,duck=null,echo=null,timer=0,ev=[],loop=1,at=0,base=0,rate=1,low=false,dipTo=0,nz=null,waves={},waveOf=null,strs={},chs=[];
  const PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11},pc=s=>(PC[s[0].toLowerCase()]+(s[1]==='#'?1:s[1]==='b'?-1:0)+12)%12;
  const hz=m=>440*Math.pow(2,(m-69)/12),wrapTo=(p,lo)=>lo+((p-lo)%12+12)%12;
  const CH={'':[0,4,7,12],m:[0,3,7,12],7:[0,4,7,10],M7:[0,4,7,11],m7:[0,3,7,10],5:[0,7,12,19]};
  function chord(s){const m=/^([A-G][#b]?)(.*)$/.exec(s);return{r:pc(m[1]),iv:CH[m[2]]}}
  // 曲子写成字：旋律一格半拍，「.」是接着响；和弦一小节一个，「F+G」是前后各半小节；伴奏里的数字是和弦的第几个音
  function compile(s){
    const out=[],ch=[],u=30/s.bpm,n=s.unit;let bar=0;
    const when=(b,q)=>(b*n+q+(q%2?s.swing||0:0))*u,add=(t,i,m,d,v,o)=>out.push({t,i,m,d,v,o});
    [...s.form].forEach((name,part)=>{
      const p=s[name]||{ch:s.outro},solo=!p.mel,again=s.form.slice(0,part).includes(name),mel=(p.mel||'').split('|');
      p.ch.trim().split(/\s+/).forEach((c,k)=>{
        const cs=c.split('+').map(chord),of=q=>cs[Math.floor(q*cs.length/n)],b=bar+k;cs.forEach((h,i)=>ch.push({t:when(b,i*n/cs.length),r:h.r,iv:h.iv}));
        for(let q=0;q<n;q++){const h=of(q),hit=(x,y)=>x[y%x.length];
          const bs=hit(s.bass,q);if(bs!=='.')add(when(b,q),s.low||'bass',wrapTo((h.r+h.iv[0])%12,43)+h.iv[+bs]%12,u*2,.95);
          for(const row of s.comp){const x=hit(row,q);if(x!=='.')add(when(b,q),s.mid,wrapTo((h.r+h.iv[+x])%12,s.at||57),u*2,q?.62:.8)}
          for(const k in s.drum){const x=hit(s.drum[k],q);if(x!=='.')add(when(b,q),k,0,0,x==='x'?1:.55)}}
        if(s.pad)cs.forEach((h,i)=>h.iv.slice(1).forEach(x=>add(when(b,i*n/2),'pad',wrapTo((h.r+x)%12,55),u*n/cs.length,1)));
        if(!solo){const row=mel[k].trim().split(/\s+/);row.forEach((x,q)=>{if(x==='.')return;const slide=x.endsWith('^');let len=1;while(q+len<n&&row[q+len]==='.')len++;
          const m=(name==='O'?0:-(s.down||0))+12*(+x.replace('^','').slice(-1)+1)+pc(x),v=q===0?1:q%2?.72:.86;add(when(b,q),name==='B'&&s.lead2||s.lead,m,len*u,v,slide);
          if(again&&s.twin)add(when(b,q)+.012,s.twin,m-(s.down?0:12),len*u,.42)})}
      });bar+=p.ch.trim().split(/\s+/).length});
    out.sort((x,y)=>x.t-y.t);return{ev:out,ch,loop:bar*n*u};
  }
  // 音乐这会儿走到哪了（秒）；音乐关着就按钟点往前走，和弦照样换
  const spot=late=>{const p=mus?(a.currentTime+late-base)*rate:performance.now()/1000+late;return(p%loop+loop)%loop};
  function wave(k,h){if(waveOf!==a){waveOf=a;waves={}}if(!waves[k]){const im=new Float32Array(h.length+1);h.forEach((v,i)=>im[i+1]=v);waves[k]=a.createPeriodicWave(new Float32Array(h.length+1),im)}return waves[k]}
  function osc(out,w,f,t,d,vol,o={}){
    const s=a.createOscillator(),v=a.createGain();if(typeof w==='string')s.type=w;else s.setPeriodicWave(w);
    s.frequency.setValueAtTime(o.from||f,t);if(o.from)s.frequency.exponentialRampToValueAtTime(f,t+(o.in||d));if(o.cents)s.detune.value=o.cents;
    const up=o.up||.006;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+up);if(o.hold)v.gain.setValueAtTime(vol,t+o.hold);v.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(v);let last=v;if(o.lp){last=a.createBiquadFilter();last.type='lowpass';last.frequency.setValueAtTime(o.lp,t);last.frequency.exponentialRampToValueAtTime(o.lp*.28,t+d*.7);v.connect(last)}
    last.connect(out);if(o.wet&&echo)last.connect(echo);s.start(t);s.stop(t+d+.02);
  }
  function hush(out,t,d,f,vol,type){
    if(!nz){nz=a.createBuffer(1,Math.floor(a.sampleRate/4),a.sampleRate);const b=nz.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
    const s=a.createBufferSource(),q=a.createBiquadFilter(),v=a.createGain();s.buffer=nz;q.type=type||'bandpass';q.frequency.value=f;v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q);q.connect(v);v.connect(out);s.start(t);s.stop(t+d);
  }
  // 真的「拨」一根弦：把弦拉成三角形再放开，让它自己来回弹、越弹越闷。一个音高只算一次，存着反复用
  function string(out,t,f,d,vol,slide){
    const sr=22050,L=Math.round(sr/f-.5);let b=strs[L];
    if(!b){const n=Math.floor(sr*2);b=strs[L]=a.createBuffer(1,n,sr);const y=b.getChannelData(0),pk=Math.max(1,L*.16),keep=Math.exp(-(L+.5)/sr/.85);let m=0;
      for(let i=0;i<L;i++){y[i]=(i<pk?i/pk:(L-i)/(L-pk))+(Math.random()-.5)*.35;m+=y[i]/L}for(let i=0;i<L;i++)y[i]-=m;
      for(let i=L;i<n;i++)y[i]=keep*.5*(y[i-L]+(i>L?y[i-L-1]:y[0]))}
    const s=a.createBufferSource(),v=a.createGain(),q=a.createBiquadFilter(),r=f*(L+.5)/sr;s.buffer=b;q.type='lowpass';q.frequency.value=3000;
    if(slide){s.playbackRate.setValueAtTime(r/1.1225,t);s.playbackRate.setValueAtTime(r/1.1225,t+.05);s.playbackRate.linearRampToValueAtTime(r,t+.14)}else s.playbackRate.value=r;
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.004);v.gain.setValueAtTime(vol,t+d*.6);v.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(q);q.connect(v);v.connect(out);if(echo)v.connect(echo);s.start(t);s.stop(t+d+.02);
  }
  const INST={ // (放到哪, 几时, 频率, 多长, 多响, 滑音)
    marimba(o,t,f,d,v){osc(o,wave('mar',[1,.14,0,.18,0,0,0,0,0,.04]),f,t,.46,.15*v,{up:.003,lp:4200,wet:true})},
    celesta(o,t,f,d,v){osc(o,'sine',f,t,Math.max(.7,d*1.4),.11*v,{up:.004,wet:true});osc(o,'sine',f*2,t,.32,.032*v,{up:.003});osc(o,'sine',f*3,t,.14,.012*v,{up:.002})},
    kalimba(o,t,f,d,v){osc(o,wave('kal',[1,.22,.07,.04]),f,t,.55,.14*v,{up:.003,lp:3800,wet:true});osc(o,'sine',f*2.92,t,.09,.02*v,{up:.002})},
    harp(o,t,f,d,v,sl){string(o,t,f,Math.max(.85,Math.min(1.8,d*1.8)),.24*v,sl)},
    glass(o,t,f,d,v){osc(o,'sine',f,t,Math.max(.9,d*1.3),.1*v,{wet:true});osc(o,'sine',f*2.76,t,.28,.02*v)},
    box(o,t,f,d,v){osc(o,'sine',f,t,1.3,.1*v,{up:.003,wet:true});osc(o,'sine',f*3,t,.38,.02*v,{up:.002});osc(o,'sine',f*5.4,t,.06,.01*v,{up:.002})},
    zheng(o,t,f,d,v,sl){string(o,t,f,Math.max(1,Math.min(2,d*2)),.3*v,sl)},strum(o,t,f,d,v){string(o,t,f,.9,.1*v)},
    thumb(o,t,f,d,v){osc(o,wave('th',[1,.12,0,.03]),f,t,.52,.13*v,{up:.005,wet:true})},
    pizz(o,t,f,d,v){osc(o,wave('pz',[1,.5,.26,.16,.08,.04]),f,t,.22,.13*v,{up:.003,lp:3400,wet:true})},
    pluck(o,t,f,d,v){osc(o,wave('pz',[1,.5,.26,.16,.08,.04]),f,t,.3,.055*v,{up:.004,lp:3200})},
    soft(o,t,f,d,v){osc(o,wave('sf',[1,.26,.07]),f,t,.52,.05*v,{up:.01})},
    bass(o,t,f,d,v){osc(o,wave('bs',[1,.62,.34,.14,.06]),f,t,Math.max(.3,Math.min(.7,d*1.2)),.12*v,{up:.006})},
    pad(o,t,f,d,v){for(const c of[-5,5])osc(o,'triangle',f,t,d*1.12,.0085*v,{up:d*.3,hold:d*.7,cents:c})},
    kick(o,t,f,d,v){osc(o,'sine',62,t,.12,.13*v,{from:170,in:.06,up:.002})},hat(o,t,f,d,v){hush(o,t,.035,7000,.028*v,'highpass')},
    shake(o,t,f,d,v){hush(o,t,.06,5200,.045*v)},wood(o,t,f,d,v){osc(o,'sine',920,t,.055,.048*v,{up:.001});osc(o,'sine',1420,t,.032,.02*v,{up:.001})},
    drop(o,t,f,d,v){osc(o,'sine',1150,t,.07,.035*v,{from:560,in:.05,up:.004})},tick(o,t,f,d,v){osc(o,'sine',1950,t,.024,.018*v,{up:.001});hush(o,t,.014,3800,.018*v)}
  };
  function level(to,t,k){duck.gain.setTargetAtTime(to,t,k||.12)}
  function settle(){if(!mus)return;const t=a.currentTime;duck.gain.cancelScheduledValues(t);if(t<dipTo)level(low?.4:1,dipTo,.35);else level(low?.4:1,t,.2)}
  function start(c){
    a=c;nz=nz&&nz.sampleRate===a.sampleRate?nz:null;const c1=compile(song);ev=c1.ev;loop=c1.loop;if(at>=ev.length)at=0;
    mus=a.createGain();duck=a.createGain();mus.connect(a.destination);duck.connect(mus);dipTo=0;
    const d=a.createDelay(1),fb=a.createGain(),wet=a.createGain();d.delayTime.value=Math.min(.9,90/song.bpm);fb.gain.value=.26;wet.gain.value=.2;d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(duck);echo=d;
    const t=a.currentTime;mus.gain.setValueAtTime(.0001,t);mus.gain.exponentialRampToValueAtTime(.6*(song.vol||1),t+.7);duck.gain.setValueAtTime(low?.4:1,t);
    if(at)while(at>0&&ev[at].t>ev[at-1].t-.001&&ev[at].t%(60/song.bpm)>.01)at--; // 接着放的时候从整拍开始
    base=t+.08-ev[at].t/rate;pump();timer=setInterval(pump,220);
  }
  function stop(){if(!mus)return;clearInterval(timer);timer=0;const m=mus,t=a.currentTime;mus=duck=echo=null;try{m.gain.cancelScheduledValues(t);m.gain.setTargetAtTime(0,t,.05)}catch(e){}setTimeout(()=>{try{m.disconnect()}catch(e){}},500)}
  function pump(ahead){ // 提前一秒把音符排好，手机卡一下也不断
    if(!mus)return;const t=a.currentTime,to=t+(ahead>0?ahead:1);let when=base+ev[at].t/rate;
    if(when<t-.25){base+=t+.05-when;when=t+.05}                                   // 停得太久，不补放，从这里接上
    try{while(when<to){const e=ev[at];if(INST[e.i])INST[e.i](duck,Math.max(when,t),hz(e.m),e.d/rate,e.v*(.94+Math.random()*.1),e.o);if(++at>=ev.length){at=0;base+=loop/rate}when=base+ev[at].t/rate}}catch(e){stop()}
  }
  return{
    load(s){stop();song=s;at=0;const c=compile(s);chs=c.ch;loop=c.loop},
    sync(c,want){const go=!!(want&&c&&c.state==='running'&&song&&!document.hidden);try{if(go&&(!mus||a!==c)){stop();start(c)}else if(!go)stop()}catch(e){mus=null}},
    low(v){low=!!v;settle()},                                                     // 弹窗开着，音乐放轻
    dip(sec,to){if(!mus)return;const t=a.currentTime;dipTo=Math.max(dipTo,t+sec);duck.gain.cancelScheduledValues(t);level(to==null?.15:to,t,.04);level(low?.4:1,dipTo,.35)}, // 过关、输了、猪哼的时候让一让
    pace(k){if(k===rate)return;if(mus){const w=base+ev[at].t/rate;base=w-ev[at].t/k}rate=k},                                                                              // 着急的时候放快
    // 音效也跟着乐队走：tune(k,lo,晚多久) 是这一刻的和弦里、从 lo 往上数第 k 个音，怎么点都在调上；beat() 是离下一个半拍还有几秒；voice 借乐队的乐器弹一下，从音效自己的口子出去
    hz,tune(k,lo,late){const t=spot(late||.02);let h=chs[0];for(const c of chs)if(c.t<=t)h=c;else break;const n=[...new Set(h.iv.map(x=>wrapTo((h.r+x)%12,lo)))].sort((x,y)=>x-y),o=Math.floor(k/n.length);return hz(n[k-o*n.length]+12*o)},
    beat(){const u=30/song.bpm,g=(u-spot(0)%u)/rate;return g<.09?g+u/rate:g},
    voice(c,out,i,t,f,d,v,slide){const A=a,E=echo;a=c;echo=null;try{INST[i](out,t,f,d,v,slide)}finally{a=A;echo=E}},
    pump,compile,get on(){return!!mus}
  };
})();
