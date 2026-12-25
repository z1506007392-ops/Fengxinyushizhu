// 点心：乱玩的机器人，看难不难。node naive.js 关:个数 …，比如 2:60
const fs=require('fs');const src=fs.readFileSync(__dirname+'/snackbot.js','utf8');const i=src.indexOf('for(let l=from');
const pre=src.slice(0,i);eval(pre.replace("const[from,to,tries]=process.argv.slice(2).map(Number);","").replace(/const a=/,'var a='));
a.ev(`function naive(lv,cap,mode){start(lv);P.limit=cap;Q=bagOf(P,lv);sim(90);while(S.drops<cap){const k=curK(),r=KIND[k].r;let x=mode===0?60:mode===1?r+1+Math.random()*(BW-2*r-2):0;
 if(mode===2){let c=null;for(const b of S.b)if(b.k===k&&(!c||b.y<c.y))c=b;if(!c)for(const b of S.b)if(b.k===k+1&&(!c||b.y<c.y))c=b;x=c?c.x:(KIND.length*37*S.drops)%BW}
 x=clamp(x,r+1,BW-r-1);const n=ball(k,x,-r-6,0);n.r=n.R;n.vy=60;S.b.push(n);S.drops++;sim(42);if(S.over===3)return S.drops;for(const b of S.b){if(b.age>1&&b.y-b.r<0){b.h2=(b.h2||0)+.7;if(b.h2>2.2)return -S.drops}else b.h2=0}}for(let i=0;i<10;i++){sim(20);if(S.over===3)return S.drops}return 0}`);
for(const arg of process.argv.slice(2)){const[l,cap]=arg.split(':').map(Number);for(const m of[0,1,2]){const r=[];for(let q=0;q<(m?12:3);q++)r.push(a.ev(`naive(${l},${cap},${m})`));console.log(l,cap,['一边堆','乱放','找同类'][m],r.join(' '))}}
