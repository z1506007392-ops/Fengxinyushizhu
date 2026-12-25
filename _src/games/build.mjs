// 把 shell.html + kit.js + 各游戏的 js 拼成仓库里的单文件页面。
//   node _src/games/build.mjs           写到 snack/ juice/ sew/ tiles/
//   node _src/games/build.mjs --check   不写，只看成品和源码是不是一致
//   node _src/games/build.mjs 别的目录    写到别处，先看看
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const d=path.dirname(fileURLToPath(import.meta.url)),arg=process.argv[2],check=arg==='--check',out=arg&&!check?path.resolve(arg):path.join(d,'../..');
const rd=f=>fs.readFileSync(path.join(d,f),'utf8');
const svg=(bg,s)=>encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' rx='6' fill='${bg}'/>${s}</svg>`);
const games={
 snack:{TITLE:'点心滚滚',DESC:'把点心放进蒸笼，两个一样的碰到就变成大一号的。',BG:'#ffcb5c',ICON:svg('#ffcb5c',"<circle cx='12' cy='12' r='8' fill='#f58fae'/><circle cx='9.500' cy='12' r='1' fill='#4a2b22'/><circle cx='14.500' cy='12' r='1' fill='#4a2b22'/>")},
 juice:{TITLE:'果汁分分瓶',DESC:'把一样颜色的果汁倒进同一个瓶子。',BG:'#4d5796',ICON:svg('#4d5796',"<rect x='8' y='5' width='8' height='15' rx='3' fill='#fff'/><path d='M9 10h6v4H9z' fill='#f7c531'/><path d='M9 14h6v3a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z' fill='#e8473f'/>")},
 sew:{TITLE:'叠叠针线盒',DESC:'点没被压住的东西，凑齐三个一样的就收走。',BG:'#2f7f6d',ICON:svg('#2f7f6d',"<circle cx='12' cy='12' r='8' fill='#3d86dd'/><g fill='#fff'><circle cx='10' cy='10' r='1.300'/><circle cx='14' cy='10' r='1.300'/><circle cx='10' cy='14' r='1.300'/><circle cx='14' cy='14' r='1.300'/></g>")},
 tiles:{TITLE:'麻将对对收',DESC:'点没被压住、没被夹住的牌，凑成一样的两张就收走。',BG:'#7a3040',ICON:svg('#7a3040',"<rect x='6' y='4' width='12' height='16' rx='2.500' fill='#d99a2b'/><rect x='6' y='3.500' width='12' height='14.500' rx='2.500' fill='#fffaf0'/><circle cx='12' cy='10.700' r='3.800' fill='#c8362c'/><circle cx='12' cy='10.700' r='1.600' fill='#fffaf0'/>")}};
let bad=0;
for(const[k,v]of Object.entries(games)){
  let h=rd('shell.html');v.JS=rd('kit.js')+rd(k+'.js');for(const[a,b]of Object.entries(v))h=h.split('{{'+a+'}}').join(b);
  const f=path.join(out,k,'index.html');
  if(check){const same=fs.existsSync(f)&&fs.readFileSync(f,'utf8')===h;if(!same)bad++;console.log(same?'一致  ':'不一致',k+'/index.html');continue}
  fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,h);console.log('写好',path.relative(process.cwd(),f)||f,Buffer.byteLength(h));
}
if(bad){console.log('成品和源码对不上：多半是有人直接改了成品。先把那些改动补进 _src，再打包。');process.exit(1)}
