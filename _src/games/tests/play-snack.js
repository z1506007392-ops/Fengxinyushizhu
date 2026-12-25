const{load}=require('./sim');const assert=require('assert');const log=(...a)=>console.log(...a);
const sizes=[[320,454],[375,554],[375,603],[390,763],[430,839],[768,954]];
// 3. 点心：拖动、教学关、溢出、放完
{const ls={};let s=load('snack',{w:375,h:603,ls});for(let k=0;k<40&&!s.ev('!!dlg');k++){s.down(100,300);s.run(40);s.move(187,310);s.run(40);s.up(187,310);s.run(900)}s.run(1500);assert(s.ev('!!dlg&&S.over===3'));log('snack 第1关用了',s.ev('S.drops'));let r=load('snack',{w:375,h:603,ls});assert.equal(r.ev('S.lv'),2,'reload after win');s.btn('dlg0',500);assert.equal(s.ev('S.lv'),2);
 for(let k=0;k<12;k++){s.tap(60+k*20,300,700)}s.run(1500);s.ev('save()');r=load('snack',{w:375,h:603,ls});r.run(400);assert.equal(r.ev('S.drops'),s.ev('S.drops'));assert.equal(r.ev('S.b.length'),s.ev('S.b.length'));
 r.btn('shake',1500);assert.equal(r.ev('S.shake'),0);const n=r.ev('S.b.length');r.btn('pick',100);r.shot('snack_pick');const b=JSON.parse(r.ev('JSON.stringify([ox+S.b[0].x*sc,oy+S.b[0].y*sc])'));r.tap(b[0],b[1],300);assert(r.ev('S.pick')===0);
 for(let k=0;k<200&&!r.ev('!!dlg');k++)r.tap(60,300,620);r.run(500);log('snack 只往一边堆:',r.ev('dlg.title'),r.ev('S.drops'));r.shot('snack_lose');const l3=load('snack',{w:375,h:603,ls});l3.run(300);assert(l3.ev('!!dlg'));l3.btn('dlg0',800);assert(!l3.ev('S.over'));l3.run(500);assert(!l3.ev('S.over'))}
