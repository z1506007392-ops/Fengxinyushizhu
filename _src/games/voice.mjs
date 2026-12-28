// 女声与音效包重做脚本：把单句音频拼成各游戏的 voice.mp3，每句从第几秒起、多长记在 voice.json；也支持把 8 段独立音效拼成 games/sfx.mp3 并更新 sfx.json。改了嗓子、词或音效才要跑，平时打包用不着。
// （注：旧版 Qwen3-TTS 0.6B CustomVoice / Serena 本地念稿方案已停用。）
//
// 当前女声配置（Fish Audio，出处与条款见 licenses/女声出处.md）：
//   模型：Fish Audio Drama 3 Creative（API model header 可设为 s1 / speech-1.6 或网页端选 Drama 3 Creative）
//   音色：思琪老师_女_8_少女甜，音色 ID：512866e29ded4deb81a9431e4e542e14
//   参数：中文，语速 1.0，音量 0，其余保持默认；麻将牌名按句号分隔单句念出，夸奖词保持短促明快
//
// 用法（先在仓库外面的空文件夹装好 npm i @ffmpeg-installer/ffmpeg）：
//   1) 重做女声：
//      - 方式 A（推荐，网页端导出后切段）：在 Fish Audio 网页端按上方音色与参数生成各游戏台词，按句子切好存成
//        takes/游戏-第几句.wav（或 .mp3，编号从 00 开始，如 tiles-00.wav）；听着不对就删掉那一句重出再放回。
//      - 方式 B（API 自动补缺）：设置环境变量 FISH_API_KEY（切勿写进仓库），缺哪句会自动调 Fish Audio TTS 接口补齐。
//      执行打包：node 仓库/_src/games/voice.mjs takes [snack|juice|sew|tiles|yarn]
//      处理规则：单声道 24 kHz、静音裁切、统一响度、过长轻微加速（最多 1.4x，不变调）、句间留 0.12 s 静音、32 kbps MP3（< 130 KB）、记录首声位置 first。
//   2) 重做共享音效包 games/sfx.mp3：
//      把 8 段裁好的单声道音频（.wav 或 .mp3）放进 sfxDir，文件名为：
//        oink1, oink2, clack1, clack2, shuffle, meow, clap, pop
//      执行打包：node 仓库/_src/games/voice.mjs --sfx sfxDir
//      处理规则：单声道 24 kHz、段间留 0.14 s 静音、48 kbps MP3、写入 games/sfx.mp3 与 _src/games/sfx.json。
//   最后在仓库根目录跑 node _src/games/build.mjs 重新注入位置表和文件哈希。
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';import {execFileSync} from 'child_process';
const need=createRequire(path.join(process.cwd(),'x.js')),ffmpeg=need('@ffmpeg-installer/ffmpeg').path,here=path.dirname(fileURLToPath(import.meta.url));
const VOICE_ID=process.env.FISH_VOICE_ID||'512866e29ded4deb81a9431e4e542e14';
const SR=24000,N=[...'一二三四五六七八九'],ws=s=>s.split(' ');
// 麻将报牌名，顺序和 tiles.js 的 NAMES 一样
const TILES=N.map(c=>c+'万').concat(N.map(c=>c+'条'),N.map(c=>c+'筒'),ws('东风 南风 西风 北风 红中 发财 白板 梅花 兰花 竹子 菊花 小猫'));
// 其余四个是夸人：a 平常夸，b 连着做对，w 过关
const TALK={
  tiles:{say:TILES},
  snack:{a:ws('真棒！ 漂亮！ 圆滚滚的！ 真不错！ 看着就好吃！ 厉害！ 软软的！ 太棒了！ 好可爱！ 就是这样！ 真会放！ 好样的！ 运气真好！ 真聪明！ 干得漂亮！'),b:ws('连起来啦！ 太厉害了！ 停不下来啦！ 哇，太厉害了！ 一个接一个！'),w:ws('过关啦，真香！ 过关啦，真棒！ 大功告成！')},
  juice:{a:ws('装满啦！ 真好喝！ 漂亮！ 颜色真好看！ 真棒！ 酸酸甜甜！ 干得漂亮！ 不错哦！ 满满一瓶！ 真聪明！ 就是这样！ 真厉害！ 太棒了！'),b:ws('太厉害了！ 越来越顺了！ 哇，好厉害！ 脑子真灵！'),w:ws('全分好啦，真棒！ 过关啦，真厉害！ 你最聪明了！')},
  sew:{a:ws('收好啦！ 真棒！ 凑齐啦！ 漂亮！ 三个一样！ 真细心！ 干得漂亮！ 不错哦！ 就是这样！ 真有眼光！ 干净利落！ 太棒了！ 真聪明！'),b:ws('太厉害了！ 越收越快啦！ 哇，好厉害！ 停不下来啦！ 太顺手了！'),w:ws('收拾干净啦！ 过关啦，真棒！ 全收好啦，真棒！')},
  yarn:{a:ws('对啦！ 真顺！ 漂亮！ 抽得好！ 真棒！ 就是这根！ 不错哦！ 真快！ 厉害！ 干得漂亮！ 真聪明！ 好样的！ 完美！ 真厉害！ 太棒了！'),b:ws('太顺啦！ 越抽越快啦！ 哇，好厉害！ 停不下来啦！ 太厉害了！'),w:ws('全抽完啦，真棒！ 过关啦！ 过关啦，真厉害！')}
};
const SFX_NAMES=['oink1','oink2','clack1','clack2','shuffle','meow','clap','pop'];
const run=(...a)=>execFileSync(ffmpeg,['-v','error',...a].map(String),{maxBuffer:1e8});
const loud=(s,a,n)=>{let e=0;for(let i=a;i<a+n;i++)e+=(s[i]||0)**2;return Math.sqrt(e/n)};
function tidy(s,target=.17){ // 掐头去尾，调成一样响，头尾抹平
  const w=SR/100,e=[];for(let i=0;i+w<=s.length;i+=w)e.push(loud(s,i,w));const th=Math.max(...e)*.03;let a=e.findIndex(x=>x>th),b=e.length-1;while(b>a&&e[b]<th)b--;
  s=s.slice(Math.max(0,a-1)*w,Math.min(s.length,(b+3)*w));const rms=loud(s,0,s.length)||1,k=target/rms,up=SR*.004,dn=SR*.03;
  return s.map((x,i)=>Math.tanh(x*k*1.1)*Math.min(1,i/up,(s.length-1-i)/dn));
}
function findTake(dir,base){for(const ext of['.wav','.mp3','.flac'])if(fs.existsSync(path.join(dir,base+ext)))return path.join(dir,base+ext);return null}
if(process.argv[2]==='--sfx'){
  const dir=path.resolve(process.argv[3]);const GAP=.14,clips={},all=[],quiet=x=>{for(let i=0;i<SR*x;i++)all.push(0)};
  quiet(GAP);
  for(const name of SFX_NAMES){
    const f=findTake(dir,name);if(!f)throw Error('缺少音效文件：'+name+'.wav 或 .mp3');
    const b=run('-i',f,'-f','s16le','-ar',SR,'-ac',1,'-');
    const s=Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),x=>x/32768);
    clips[name]=[+(all.length/SR).toFixed(3),+(s.length/SR).toFixed(3)];
    for(const x of s)all.push(x);quiet(GAP);
  }
  const first=+(all.findIndex(x=>Math.abs(x)>.05)/SR).toFixed(4);
  const pcm=Buffer.from(Int16Array.from(all,x=>Math.round(Math.max(-1,Math.min(1,x))*32000)).buffer);
  const mp3=execFileSync(ffmpeg,['-v','error','-f','s16le','-ar',SR,'-ac',1,'-i','-','-map_metadata',-1,'-c:a','libmp3lame','-b:a','48k','-f','mp3','-id3v2_version',0,'-'].map(String),{input:pcm,maxBuffer:1e8});
  fs.writeFileSync(path.join(here,'../../games/sfx.mp3'),mp3);
  fs.writeFileSync(path.join(here,'sfx.json'),JSON.stringify({first,clips})+'\n');
  console.log('sfx',SFX_NAMES.length+' 段，',(all.length/SR).toFixed(2)+' 秒，',mp3.length,'字节');
  process.exit(0);
}
const D=path.resolve(process.argv[2]),only=process.argv[3];
async function read(game,i,text,fit){ // 优先读取已放好的 Fish Audio 单句；缺句时若提供了 FISH_API_KEY 则调接口补齐
  const base=game+'-'+String(i).padStart(2,'0');let f=findTake(D,base);
  if(!f){
    const key=process.env.FISH_API_KEY;if(!key)throw Error('缺少单句音频 '+base+'.wav/.mp3（请先从 Fish Audio 导出切段，或提供环境变量 FISH_API_KEY）');
    const r=await fetch('https://api.fish.audio/v1/tts',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json',model:process.env.FISH_MODEL||'s1'},body:JSON.stringify({text,reference_id:VOICE_ID,format:'wav',normalize:true})});
    if(!r.ok)throw Error('Fish Audio TTS 失败 '+r.status+' '+await r.text());
    fs.mkdirSync(D,{recursive:true});f=path.join(D,base+'.wav');fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));
  }
  const get=k=>{const b=run('-i',f,'-af','atempo='+k,'-f','s16le','-ar',SR,'-ac',1,'-');return tidy(Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),x=>x/32768))};
  const s=get(1),k=Math.min(1.4,s.length/SR/([...text.replace(/[，！。]/g,'')].length*fit+.15));return k>1.03?get(k.toFixed(3)):s;
}
for(const[game,t]of Object.entries(TALK)){
  if(only&&only!==game)continue;
  const GAP=.12,at=[],len=[],all=[],quiet=x=>{for(let i=0;i<SR*x;i++)all.push(0)},g={},say=t.say?t.say.slice():[];
  if(!t.say)for(const k of['a','b','w']){g[k]=[say.length,say.length+t[k].length];say.push(...t[k])}
  quiet(GAP);
  for(const w of say){const s=await read(game,at.length,t.say?w+'。':w,t.say?.33:.27);at.push(+(all.length/SR).toFixed(3));len.push(+(s.length/SR).toFixed(3));for(const x of s)all.push(x);quiet(GAP)}
  const first=+(all.findIndex(x=>Math.abs(x)>.05)/SR).toFixed(4); // 各家手机解出来的开头空白长短不一，用第一声来对齐
  const pcm=Buffer.from(Int16Array.from(all,x=>Math.round(x*32000)).buffer),mp3=execFileSync(ffmpeg,['-v','error','-f','s16le','-ar',SR,'-ac',1,'-i','-','-map_metadata',-1,'-c:a','libmp3lame','-b:a','32k','-f','mp3','-id3v2_version',0,'-'].map(String),{input:pcm,maxBuffer:1e8});
  fs.writeFileSync(path.join(here,'../..',game,'voice.mp3'),mp3);
  const f=path.join(here,'voice.json'),J=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{},K={};J[game]=t.say?{first,at,len}:{first,at,len,g};
  for(const k of Object.keys(TALK))if(J[k])K[k]=J[k];fs.writeFileSync(f,'{\n'+Object.entries(K).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
  console.log(game,say.length+' 句，',(all.length/SR).toFixed(1)+' 秒，',mp3.length,'字节');
}
