// 把 shell.html + band.js + cheer.js + kit.js + 各游戏的 js 拼成仓库里的单文件页面；线头快跑是另一套写法，只把小乐队、它的曲子和女声填进 yarn/index.html 的两行记号中间。
//   node _src/games/build.mjs           写到 snack/ juice/ sew/ tiles/，再更新 yarn/ 里的音乐那段
//   node _src/games/build.mjs --check   不写，只看成品和源码是不是一致
//   node _src/games/build.mjs 别的目录    写到别处，先看看
import fs from 'fs';import path from 'path';import {createHash} from 'crypto';import {fileURLToPath} from 'url';
const d=path.dirname(fileURLToPath(import.meta.url)),arg=process.argv[2],check=arg==='--check',out=arg&&!check?path.resolve(arg):path.join(d,'../..');
const rd=f=>fs.readFileSync(path.join(d,f),'utf8');
const svg=(bg,s)=>encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' rx='6' fill='${bg}'/>${s}</svg>`);
const games={
 snack:{TITLE:'点心滚滚',DESC:'把点心放进蒸笼，两个一样的碰到就变成大一号的。',BG:'#ffcb5c',ICON:svg('#ffcb5c',"<circle cx='12' cy='12' r='8' fill='#f58fae'/><circle cx='9.500' cy='12' r='1' fill='#4a2b22'/><circle cx='14.500' cy='12' r='1' fill='#4a2b22'/>")},
 juice:{TITLE:'果汁分分瓶',DESC:'把一样颜色的果汁倒进同一个瓶子。',BG:'#4d5796',ICON:svg('#4d5796',"<rect x='8' y='5' width='8' height='15' rx='3' fill='#fff'/><path d='M9 10h6v4H9z' fill='#f7c531'/><path d='M9 14h6v3a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z' fill='#e8473f'/>")},
 sew:{TITLE:'叠叠针线盒',DESC:'点没被压住的东西，凑齐三个一样的就收走。',BG:'#2f7f6d',ICON:svg('#2f7f6d',"<circle cx='12' cy='12' r='8' fill='#3d86dd'/><g fill='#fff'><circle cx='10' cy='10' r='1.300'/><circle cx='14' cy='10' r='1.300'/><circle cx='10' cy='14' r='1.300'/><circle cx='14' cy='14' r='1.300'/></g>")},
 tiles:{TITLE:'麻将对对收',DESC:'点没被压住、没被夹住的牌，凑成一样的两张就收走。',BG:'#7a3040',ICON:svg('#7a3040',"<rect x='6' y='4' width='12' height='16' rx='2.500' fill='#d99a2b'/><rect x='6' y='3.500' width='12' height='14.500' rx='2.500' fill='#fffaf0'/><circle cx='12' cy='10.700' r='3.800' fill='#c8362c'/><circle cx='12' cy='10.700' r='1.600' fill='#fffaf0'/>")}};
const SONGS=new Function(rd('songs.js')+';return SONGS')(),band=k=>'const SONG='+JSON.stringify(SONGS[k])+';\n'+rd('band.js');
// 女声和独立音效包：每个游戏一个 voice.mp3，共用一个 ../games/sfx.mp3；这里只把每段的位置和版本哈希写进页面，换了声音手机才不会用旧的
const mp3=k=>fs.readFileSync(path.join(d,'../..',k,'voice.mp3')),TALK=JSON.parse(rd('voice.json'));
const sfxMp3=fs.readFileSync(path.join(d,'../../games/sfx.mp3')),SFX=JSON.parse(rd('sfx.json'));
const sfxDef='const SFX='+JSON.stringify({v:createHash('sha256').update(sfxMp3).digest('hex').slice(0,8),...SFX})+';\n';
const voice=k=>sfxDef+'const VOICE='+JSON.stringify({v:createHash('sha256').update(mp3(k)).digest('hex').slice(0,8),...TALK[k]})+';\n'+rd('cheer.js');
const carry=k=>{if(out!==path.join(d,'../..')){fs.writeFileSync(path.join(out,k,'voice.mp3'),mp3(k));fs.mkdirSync(path.join(out,'games'),{recursive:true});fs.writeFileSync(path.join(out,'games/sfx.mp3'),sfxMp3)}}; // 打包到别处时，声音也带过去
let bad=0;
for(const[k,v]of Object.entries(games)){
  let h=rd('shell.html');v.JS=band(k)+voice(k)+rd('kit.js')+rd(k+'.js');for(const[a,b]of Object.entries(v))h=h.split('{{'+a+'}}').join(b);
  const f=path.join(out,k,'index.html');
  if(check){const same=fs.existsSync(f)&&fs.readFileSync(f,'utf8')===h;if(!same)bad++;console.log(same?'一致  ':'不一致',k+'/index.html');continue}
  fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,h);carry(k);console.log('写好',path.relative(process.cwd(),f)||f,Buffer.byteLength(h));
}
{ // 线头快跑：只换两行记号中间那段，别的一个字不动
  const A='// ↓↓ 音乐：由 _src/games/build.mjs 填进来，要改去改 _src/games/band.js 和 songs.js ↓↓\n',Z='// ↑↑ 音乐到这里 ↑↑\n',src=path.join(d,'../../yarn/index.html'),f=path.join(out,'yarn/index.html');
  const h=fs.readFileSync(src,'utf8'),a=h.indexOf(A),z=h.indexOf(Z);if(a<0||z<a)throw Error('yarn/index.html 里找不到放音乐的那两行记号');
  const want=h.slice(0,a+A.length)+band('yarn')+voice('yarn')+h.slice(z);
  if(check){const same=want===h;if(!same)bad++;console.log(same?'一致  ':'不一致','yarn/index.html 的音乐和女声')}
  else{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,want);carry('yarn');console.log('写好',path.relative(process.cwd(),f)||f,Buffer.byteLength(want),'（只换音乐和女声那段）')}
}
if(bad){console.log('成品和源码对不上：多半是有人直接改了成品。先把那些改动补进 _src，再打包。');process.exit(1)}
