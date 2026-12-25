// 给 tiles.js 挑 HARD：每关一个个种子试，让两个机器人各玩 200 遍，挑出乱点几乎过不了、会看一步的有一成多到四成半能过的。
// 用法：node tests/tilesbot.js 起始关 结束关。最后一行打印的数按顺序填进 HARD
const{load}=require('./sim');const[a,b]=process.argv.slice(2).map(Number),N=200,s=load('tiles'),pick=[];
s.ev(`function botPlay(T,q,smart){const on=T.map(()=>true),tr=[],r=rng(q*7+3);let left=T.length;
 while(left){const f=T.map((t,i)=>i).filter(i=>loose(T,on,i)),by={};f.forEach(i=>(by[T[i].k]=by[T[i].k]||[]).push(i));
  let c=f.filter(i=>tr.includes(T[i].k));if(!c.length&&tr.length<SLOT-1)c=f.filter(i=>by[T[i].k].length>1);   // 能配就配，看得见一对就拿一对
  if(!c.length&&smart){let best=-1;for(const i of f){on[i]=false;let v=0;for(let j=0;j<T.length;j++)if(on[j]&&loose(T,on,j)&&!f.includes(j))v+=tr.includes(T[j].k)||by[T[j].k]?3:T[j].k===T[i].k?4:1;on[i]=true;v+=r()*.5;if(v>best){best=v;c=[i]}}} // 会看一步：挑掀开以后最有用的
  if(!c.length)c=f;const i=c[Math.floor(r()*c.length)],at=tr.indexOf(T[i].k);on[i]=false;left--;if(at>=0)tr.splice(at,1);else tr.push(T[i].k);if(tr.length>=SLOT)return left}
 return 0}`);
for(let n=a;n<=b;n++){let t=0,best=null;for(let k=0;k<60;k++){t=s.ev(`HARD[${n}]=${t};(()=>{const p=plan(${n});for(let t=${t};;t++)if(board(p,rng(${n}*5077+t*9371+41)).length===p.n)return t})()`);
  const[x,y]=JSON.parse(s.ev(`(()=>{const T=make(${n}).T;let a=0,b=0;for(let q=0;q<${N};q++){if(!botPlay(T,q,false))a++;if(q>=60&&(a>q*.06||q%60===0&&!b))return JSON.stringify([a/q,b/q]);if(!botPlay(T,q,true))b++}return JSON.stringify([a/${N},b/${N}])})()`));
  const off=Math.max(0,x-.02)*4+Math.max(0,.14-y,y-.45);if(!best||off<best[0])best=[off,t,x,y];if(!off)break;t++}
 pick.push(best[1]);console.log(n,'种子',best[1],'乱点',(best[2]*100).toFixed(1)+'%','看一步',(best[3]*100).toFixed(1)+'%',best[0]?'没挑到合适的':'')}
console.log(pick.join())
