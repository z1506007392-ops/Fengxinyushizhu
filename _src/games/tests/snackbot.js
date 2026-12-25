// 点心：让会算的机器人玩。node snackbot.js 从第几关 到第几关 每关几次
// 数字=用了几个点心过关，负数=溢出，0=放完没过。每关至少要有一次过，而且不超过那关给的个数
const{load}=require('./sim');const[from,to,tries]=process.argv.slice(2).map(Number);
const a=load('snack');
a.ev(`tone=()=>{};buzz=()=>{};confetti=()=>{};floater=()=>{};say=()=>{};sfx.win=()=>{};
function sim(n){for(let i=0;i<n;i++){phys(1/60);merge();comboT-=1/60;if(comboT<=0)combo=0;for(const b of S.b)b.age+=1/60;if(S.over)return}}
function val(){const B=S.b;let v=0,hi=0;for(const b of B){if(b.k===BURNT){v-=14;continue}v+=Math.pow(2,b.k*1.18);const t=b.y-b.r;if(t<0)v-=60*(1-t/20);if(t<120)v-=(120-t)*.12;v-=3.2;v+=(b.y-BH)*-.0;v-=(BH-b.y)*.006*(5-Math.min(5,b.k))}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const p=B[i],q=B[j];if(p.k===BURNT||q.k===BURNT)continue;const d=Math.hypot(p.x-q.x,p.y-q.y)-p.r-q.r;if(p.k===q.k)v-=Math.min(d,200)*.02*(1+p.k*.7);else if(Math.abs(p.k-q.k)===1&&d<6)v+=.5+.35*Math.min(p.k,q.k);else if(d<4)v-=.12*Math.abs(p.k-q.k)}return v}
function clone(){return S.b.map(b=>Object.assign({},b))}
function play(lv,cap,noise){start(lv);P.limit=cap;Q=bagOf(P,lv);sim(90);
 while(S.drops<cap){const base=clone(),k=curK(),r=KIND[k].r,made0=topMade;let bx=0,bv=-1e18;const N=15;
  for(let c=0;c<N;c++){S.b=base.map(b=>Object.assign({},b));S.over=0;const x=clamp(r+1+(BW-2*r-2)*c/(N-1)+(Math.random()-.5)*6,r+1,BW-r-1);const n=ball(k,x,-r-6,0);n.r=n.R;n.vy=60;S.b.push(n);sim(66);let v=S.over===3?1e9:val()+Math.random()*noise;if(v>bv){bv=v;bx=x}}
  S.b=base;S.over=0;const n=ball(k,bx,-r-6,0);n.r=n.R;n.vy=60;S.b.push(n);S.drops++;sim(42);if(S.over===3)return S.drops;
  for(const b of S.b){if(b.age>1&&b.y-b.r<0){b.h2=(b.h2||0)+.7;if(b.h2>2.2)return -S.drops}else b.h2=0}}
 for(let i=0;i<10;i++){sim(20);if(S.over===3)return S.drops}return 0}`);
for(let l=from;l<=to;l++){const p=JSON.parse(a.ev(`JSON.stringify(plan(${l}))`));const r=[];for(let t=0;t<tries;t++)r.push(a.ev(`play(${l},${p.min*2},${t?1.5:.1})`));console.log(l,p.goal,p.burnt,'min',p.min,r.join(' '))}
