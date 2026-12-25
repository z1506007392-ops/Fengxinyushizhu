const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 2. 果汁：按解法点完
{const ls={};let s=load('juice',{w:375,h:554,ls});for(const n of[1,2]){let sol=JSON.parse(s.ev('JSON.stringify(solve(B,1e5))'));sol.forEach(([i,j],k)=>{s.btn('b'+i,30);s.btn('b'+j,30);s.run(k%3?1100:1100);if(k===3&&n===2){const b=s.ev('JSON.stringify(B)');s=load('juice',{w:375,h:554,ls});assert.equal(s.ev('JSON.stringify(B)'),b)}});s.run(1500);assert(s.ev('done'),'juice '+n);if(n===2)s.shot('juice_win');s.btn('dlg0',300);assert.equal(s.ev('lv'),n+1)}
 log('juice 通关+续玩 ok');
 // 连点（动画没完就点）
 s.ev('begin1(2)');let sol=JSON.parse(s.ev('JSON.stringify(solve(B,1e5))'));s.btn('b'+sol[0][0],20);s.btn('b'+sol[0][1],20);s.btn('b'+sol[1][0],20);s.btn('b'+sol[1][1],20);s.run(2500);assert.equal(s.ev('past.length'),2);s.btn('undo',50);s.btn('undo',50);assert.equal(s.ev('past.length'),0);assert.equal(s.ev('JSON.stringify(B)'),s.ev('JSON.stringify(make(2))'));
 s.btn('hint',100);assert(s.ev('!!glow'));s.shot('juice_hint');s.btn('add',100);assert.equal(s.ev('B.length'),11);s.shot('juice_add');
 for(let q=0;q<40&&!(s.ev('!!dlg')&&!s.ev('done'));q++){s.run(900);if(s.ev('!!dlg'))s.ev('shut()');s.ev('begin1(5)');s.run(60);
 for(let k=0;k<300&&!s.ev('!!dlg');k++){const m=JSON.parse(s.ev('(()=>{const m=moves(B);return JSON.stringify(m[Math.floor(Math.random()*m.length)]||null)})()'));if(!m)break;s.btn('b'+m[0],30);s.btn('b'+m[1],1000)}s.run(900)}assert(s.ev('!!dlg'));s.shot('juice_stuck');log('juice 卡住弹窗:',s.ev('dlg.title'));
 s.ev('shut();begin1(4)');s.ev('marks=true');s.run(200);sol=JSON.parse(s.ev('JSON.stringify(solve(B,1e5))'));for(const[i,j]of sol.slice(0,6)){s.btn('b'+i,30);s.btn('b'+j,1200)}s.shot('juice_cover')}

// 过关后弹窗还没出来的那 650 毫秒：关掉再开、撤回、重来都不能乱
{const win=ls=>{const s=load('juice',{w:375,h:554,ls});s.ev('begin1(2)');s.run(60);const sol=JSON.parse(s.ev('JSON.stringify(solve(B,1e5))'));sol.forEach(([i,j],k)=>{s.btn('b'+i,30);s.btn('b'+j,30);for(let q=0;q<200&&s.ev('!!anim');q++)s.run(17);if(k<sol.length-1)s.run(300)});assert(s.ev('done&&!dlg'));return s};
 const ls={};let s=win(ls);s.ctx.document.hidden=true;s.fire('visibilitychange',{});let r=load('juice',{w:375,h:554,ls});r.run(1500);assert.equal(r.ev('lv'),3);assert(!r.ev('won(B)'));
 const n=s.ev('past.length'),b=s.ev('JSON.stringify(B)');s.btn('undo',20);s.btn('add',20);assert.equal(s.ev('past.length'),n);assert.equal(s.ev('JSON.stringify(B)'),b);s.run(1200);assert(s.ev('!!dlg'));s.btn('dlg0',300);assert.equal(s.ev('lv'),3);
 s=win({});s.ev('begin1(2)');s.run(1500);assert(!s.ev('!!dlg'),'重来以后不该再弹过关');
 // 旧版留下的、已经分好的存档，也接着去下一关
 const old={'mini.juice.top':'2','mini.juice.now':JSON.stringify({v:1,lv:2,B:[[0,0,0,0],[1,1,1,1],[]],known:[[true,true,true,true],[true,true,true,true],[]],past:[],hints:3,extra:1})};r=load('juice',{ls:old});r.run(300);assert.equal(r.ev('lv'),3);assert.equal(JSON.parse(old['mini.juice.top']),3);log('juice 过关瞬间关掉、撤回、重来 ok')}
