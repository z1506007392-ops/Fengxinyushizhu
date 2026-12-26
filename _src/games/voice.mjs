// 女声：把每个游戏要说的话念出来，拼成那个游戏文件夹里的 voice.mp3，每句从第几秒起、多长记在 voice.json。改了嗓子或词才要跑，平时打包用不着。
// 嗓子是开源的 Qwen3-TTS 0.6B CustomVoice 自带的 Serena（Apache 2.0，出处见 licenses/女声出处.md），在自己电脑上念，不连外面。先在仓库外面的空文件夹里备好：
//   npm i @ffmpeg-installer/ffmpeg
//   到 https://github.com/CrispStrobe/CrispASR/releases 下载 crispasr，到 https://huggingface.co/cstr 下载 qwen3-tts-0.6b-customvoice-GGUF 和 qwen3-tts-tokenizer-12hz-GGUF（一共 1.3 GB）
//   开着它：crispasr --server --port 8791 --backend qwen3-tts-customvoice -m 嗓子.gguf --codec-model tokenizer.gguf --voice serena -l zh --speaker-identity synthetic
// 再在那个文件夹里跑：node 仓库/_src/games/voice.mjs takes [只做哪个游戏]      然后照常打包
// 每句先存成 takes/游戏-第几句.wav，有了就不重念。它每次念得不一样，偶尔会拖长、念歪：听着不对就删掉那一句的 wav 再跑，直到满意。改了词也要删掉对应的 wav
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';import {execFileSync} from 'child_process';
const need=createRequire(path.join(process.cwd(),'x.js')),ffmpeg=need('@ffmpeg-installer/ffmpeg').path,here=path.dirname(fileURLToPath(import.meta.url));
const D=path.resolve(process.argv[2]),only=process.argv[3],SR=24000,N=[...'一二三四五六七八九'],ws=s=>s.split(' ');
// 麻将报牌名，顺序和 tiles.js 的 NAMES 一样
const TILES=N.map(c=>c+'万').concat(N.map(c=>c+'条'),N.map(c=>c+'筒'),ws('东风 南风 西风 北风 红中 发财 白板 梅花 兰花 竹子 菊花 小猫'));
// 其余四个是夸人：a 平常夸，b 连着做对，w 过关。who 是谁念
const TALK={
  tiles:{who:'serena',say:TILES},
  snack:{who:'serena',a:ws('真棒！ 漂亮！ 圆滚滚的！ 真不错！ 看着就好吃！ 厉害！ 软软的！ 太棒了！ 好可爱！ 就是这样！ 真会放！ 好样的！ 运气真好！ 真聪明！ 干得漂亮！'),b:ws('连起来啦！ 太厉害了！ 停不下来啦！ 哇，太厉害了！ 一个接一个！'),w:ws('过关啦，真香！ 过关啦，真棒！ 大功告成！')},
  juice:{who:'serena',a:ws('装满啦！ 真好喝！ 漂亮！ 颜色真好看！ 真棒！ 酸酸甜甜！ 干得漂亮！ 不错哦！ 满满一瓶！ 真聪明！ 就是这样！ 真厉害！ 太棒了！'),b:ws('太厉害了！ 越来越顺了！ 哇，好厉害！ 脑子真灵！'),w:ws('全分好啦，真棒！ 过关啦，真厉害！ 你最聪明了！')},
  sew:{who:'serena',a:ws('收好啦！ 真棒！ 凑齐啦！ 漂亮！ 三个一样！ 真细心！ 干得漂亮！ 不错哦！ 就是这样！ 真有眼光！ 干净利落！ 太棒了！ 真聪明！'),b:ws('太厉害了！ 越收越快啦！ 哇，好厉害！ 停不下来啦！ 太顺手了！'),w:ws('收拾干净啦！ 过关啦，真棒！ 全收好啦，真棒！')},
  yarn:{who:'serena',a:ws('对啦！ 真顺！ 漂亮！ 抽得好！ 真棒！ 就是这根！ 不错哦！ 真快！ 厉害！ 干得漂亮！ 真聪明！ 好样的！ 完美！ 真厉害！ 太棒了！'),b:ws('太顺啦！ 越抽越快啦！ 哇，好厉害！ 停不下来啦！ 太厉害了！'),w:ws('全抽完啦，真棒！ 过关啦！ 过关啦，真厉害！')}
};
const run=(...a)=>execFileSync(ffmpeg,['-v','error',...a].map(String),{maxBuffer:1e8});
async function read(game,i,text,who,fit){ // 念一句，存着；再读回来，拖得太长就加快一点（不变调）
  const f=path.join(D,game+'-'+String(i).padStart(2,'0')+'.wav');
  if(!fs.existsSync(f)){const r=await fetch('http://127.0.0.1:8791/v1/audio/speech',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({input:text,voice:who,response_format:'wav',seed:1+Math.floor(Math.random()*1e6)})});if(!r.ok)throw Error(await r.text());fs.mkdirSync(D,{recursive:true});fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()))}
  const get=k=>{const b=run('-i',f,'-af','atempo='+k,'-f','s16le','-ar',SR,'-ac',1,'-');return tidy(Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),x=>x/32768))};
  const s=get(1),k=Math.min(1.4,s.length/SR/([...text.replace(/[，！。]/g,'')].length*fit+.15));return k>1.03?get(k.toFixed(3)):s}
const loud=(s,a,n)=>{let e=0;for(let i=a;i<a+n;i++)e+=(s[i]||0)**2;return Math.sqrt(e/n)};
function tidy(s){ // 掐头去尾，调成一样响，头尾抹平
  const w=SR/100,e=[];for(let i=0;i+w<=s.length;i+=w)e.push(loud(s,i,w));const th=Math.max(...e)*.03;let a=e.findIndex(x=>x>th),b=e.length-1;while(e[b]<th)b--;
  s=s.slice(Math.max(0,a-1)*w,Math.min(s.length,(b+3)*w));const k=.17/loud(s,0,s.length),up=SR*.004,dn=SR*.03;
  return s.map((x,i)=>Math.tanh(x*k*1.1)*Math.min(1,i/up,(s.length-1-i)/dn));
}
for(const[game,t]of Object.entries(TALK)){
  if(only&&only!==game)continue;
  const GAP=.12,at=[],len=[],all=[],quiet=x=>{for(let i=0;i<SR*x;i++)all.push(0)},g={},say=t.say?t.say.slice():[];
  if(!t.say)for(const k of['a','b','w']){g[k]=[say.length,say.length+t[k].length];say.push(...t[k])}
  quiet(GAP);
  for(const w of say){const s=await read(game,at.length,t.say?w+'。':w,t.who,t.say?.33:.27);at.push(+(all.length/SR).toFixed(3));len.push(+(s.length/SR).toFixed(3));for(const x of s)all.push(x);quiet(GAP)}
  const first=+(all.findIndex(x=>Math.abs(x)>.05)/SR).toFixed(4); // 各家手机解出来的开头空白长短不一，用第一声来对齐
  const pcm=Buffer.from(Int16Array.from(all,x=>Math.round(x*32000)).buffer),mp3=execFileSync(ffmpeg,['-v','error','-f','s16le','-ar',SR,'-ac',1,'-i','-','-map_metadata',-1,'-c:a','libmp3lame','-b:a','32k','-f','mp3','-id3v2_version',0,'-'].map(String),{input:pcm,maxBuffer:1e8});
  fs.writeFileSync(path.join(here,'../..',game,'voice.mp3'),mp3);
  const f=path.join(here,'voice.json'),J=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{},K={};J[game]=t.say?{first,at,len}:{first,at,len,g};
  for(const k of Object.keys(TALK))if(J[k])K[k]=J[k];fs.writeFileSync(f,'{\n'+Object.entries(K).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
  console.log(game,say.length+' 句，',(all.length/SR).toFixed(1)+' 秒，',mp3.length,'字节');
}
