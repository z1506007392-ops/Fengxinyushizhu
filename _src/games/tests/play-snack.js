const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 3. 点心：拖动、教学关、溢出、放完
{const ls={};let s=load('snack',{w:375,h:603,ls});for(let k=0;k<40&&!s.ev('!!dlg');k++){s.down(100,300);s.run(40);s.move(187,310);s.run(40);s.up(187,310);s.run(900)}s.run(1500);assert(s.ev('!!dlg&&S.over===3'));log('snack 第1关用了',s.ev('S.drops'));let r=load('snack',{w:375,h:603,ls});assert.equal(r.ev('S.lv'),2,'reload after win');s.btn('dlg0',500);assert.equal(s.ev('S.lv'),2);
 for(let k=0;k<12;k++){s.tap(60+k*20,300,700)}s.run(1500);s.ev('save()');r=load('snack',{w:375,h:603,ls});r.run(400);assert.equal(r.ev('S.drops'),s.ev('S.drops'));assert.equal(r.ev('S.b.length'),s.ev('S.b.length'));
 r.btn('shake',1500);assert.equal(r.ev('S.shake'),0);const n=r.ev('S.b.length');r.btn('pick',100);r.shot('snack_pick');const b=JSON.parse(r.ev('JSON.stringify([ox+S.b[0].x*sc,oy+S.b[0].y*sc])'));r.tap(b[0],b[1],300);assert(r.ev('S.pick')===0);
 r.ev('S.more=S.drops+3-P.limit');for(let k=0;k<20&&!r.ev('!!dlg');k++)r.tap(60,300,620);r.run(500);assert.equal(r.ev('S.over'),2);assert(/点心放完了/.test(r.ev('dlg.body[0]')));log('snack 点心放完:',r.ev('dlg.title'),r.ev('S.drops'));r.shot('snack_lose');const l3=load('snack',{w:375,h:603,ls});l3.run(300);assert(l3.ev('!!dlg'));l3.btn('dlg0',300);assert.equal(l3.ev('dlg.title'),'冯芯宇是猪吗？');l3.btn('dlg0',800);assert.equal(l3.ev('leftN()'),l3.ev('P.limit'));assert(!l3.ev('S.over'));l3.run(500);assert(!l3.ev('S.over'));
 // 装满了也一样：拿走上面一层接着玩
 const f=load('snack',{w:375,h:603,ls:{}});f.ev('start(2)');for(let k=0;k<12;k++)f.tap(60+k*20,300,700);f.ev('lose(1)');f.run(300);assert(/装满/.test(f.ev('dlg.body[0]')));f.btn('dlg0',800);assert(!f.ev('S.over'));
 // 不直接叫输：用合不起来的焦饼堆过顶，让游戏自己判装满；堆在线下面就不该判
 const heap=y=>{f.ev(`start(2);S.b=[];for(let y=BH-24;y>${y};y-=40)for(let x=24;x<BW-20;x+=44)S.b.push(ball(BURNT,x+(y/40&1)*8,y,0,true))`);f.run(6000);return f.ev('S.over')};
 assert.equal(heap(200),0,'没堆到顶不该输');assert.equal(heap(-120),1,'堆过顶要判装满');f.run(300);assert(/装满/.test(f.ev('dlg.body[0]')));f.ev('shut()');
 // 过关后弹窗还没出来就重来，不该再弹过关
 f.ev('start(2)');f.run(100);f.ev('made(P.goal)');f.run(100);assert.equal(f.ev('S.over'),3);f.ev('start(2)');f.run(2000);assert(!f.ev('!!dlg'));log('snack 输、接着玩、重来 ok')}
