/* 菜的小画：俯视的盘和碗，全部用代码画出来 */
var Art=(function(){
var seed=1;
function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
function R(a,b){return a+(b-a)*rnd()}
function f(n){return Math.round(n*10)/10}
function g(x,y,rot,s,inner){return'<g transform="translate('+f(x)+' '+f(y)+') rotate('+f(rot)+') scale('+f(s*10)/10+')">'+inner+'</g>'}
function C(x,y,r,c,o){return'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r)+'" fill="'+c+'"'+(o?' '+o:'')+'/>'}
function P(d,c,o){return'<path d="'+d+'" fill="'+(c||'none')+'"'+(o?' '+o:'')+'/>'}
function L(d,c,w){return'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}
/* 在圆里均匀撒点 */
function spread(n,r,min){var a=[],t=0;while(a.length<n&&t++<900){var q=Math.sqrt(rnd())*r,w=rnd()*6.283,x=60+Math.cos(w)*q,y=60+Math.sin(w)*q;
 if(a.every(function(p){return(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y)>min*min}))a.push([x,y])}return a.sort(function(p,q){return p[1]-q[1]})}
function put(n,r,min,fn,sc){return spread(n,r,min).map(function(p){return g(p[0],p[1],R(0,360),(sc||1)*R(.92,1.1),fn())}).join('')}
/* 盘和碗 */
function plate(rim,sauce){return C(60,63,52,'#35264a','opacity=".16"')+C(60,60,52,'#fff')+C(60,60,49.5,'none','stroke="'+rim+'" stroke-width="2.6"')+C(60,60,39,'#e9eff2')+C(60,61,38,'#f8fbfb')+(sauce?blob(33,sauce):'')}
function blob(r,c){var d='',n=9,p=[];for(var i=0;i<n;i++){var a=i/n*6.283,q=r*R(.9,1.08);p.push([60+Math.cos(a)*q,60+Math.sin(a)*q])}
 for(i=0;i<n;i++){var u=p[i],v=p[(i+1)%n],mx=(u[0]+v[0])/2,my=(u[1]+v[1])/2;d+=(i?'':'M'+f((p[n-1][0]+u[0])/2)+' '+f((p[n-1][1]+u[1])/2))+'Q'+f(u[0])+' '+f(u[1])+' '+f(mx)+' '+f(my)}return P(d+'Z',c)}
function bowl(out,soup,hi){return C(60,64,50,'#35264a','opacity=".16"')+C(60,60,50,out)+C(60,60,45.5,'#fff')+C(60,60,42,soup)+(hi?L('M27 48A35 35 0 0 1 44 29',hi,3):'')}
function pot(soup){return C(60,64,50,'#35264a','opacity=".16"')+'<rect x="3" y="51" width="16" height="18" rx="6" fill="#4a3440"/><rect x="101" y="51" width="16" height="18" rx="6" fill="#4a3440"/>'+C(60,60,49,'#5e4350')+C(60,60,43,'#4a3440')+C(60,60,40.5,soup)}
/* 食材 */
var I={
egg:function(){var c=['#ffc93c','#ffd65c','#ffbe2e'][Math.floor(rnd()*3)];return P('M-10-3C-9-10-1-9 3-8C10-8 11-2 9 2C10 8 3 9-2 8C-9 10-12 3-10-3Z',c)+L('M-5-3C-2-6 2-5 4-3M-3 3C0 5 3 4 5 2','#fff0b5',1.6)},
tomato:function(){return P('M-10 0A10 10 0 0 1 10 0C6 5-6 5-10 0Z','#e5483b')+P('M-6-1C-5-6 5-6 6-1C3 2-3 2-6-1Z','#f8836f')+C(-2.5,-2.3,1,'#ffe3a0')+C(2.5,-2.3,1,'#ffe3a0')},
scal:function(){return C(0,0,2.3,'none','stroke="#3f9a55" stroke-width="1.7"')},
scalw:function(){return C(0,0,2.1,'#eaf6dd','stroke="#7cbf63" stroke-width="1.4"')},
sesame:function(){return'<ellipse rx="1.5" ry=".9" fill="#fff3d6"/>'},
garlic:function(){return'<ellipse rx="1.9" ry="1.4" fill="#fbf0cf"/>'},
strip:function(c,h,l,w){return'<rect x="'+(-l/2)+'" y="'+(-w/2)+'" width="'+l+'" height="'+w+'" rx="'+w/2.4+'" fill="'+c+'"/>'+L('M'+(-l/2+3)+' '+(-w/6)+'H'+(l/2-4),h,1.1)},
cube:function(a,b,s){var h=s/2;return'<rect x="'+-h+'" y="'+-h+'" width="'+s+'" height="'+s+'" rx="2.6" fill="'+a+'"/><rect x="'+(-h+1)+'" y="'+(-h+.6)+'" width="'+(s-2)+'" height="'+(s-3.6)+'" rx="2" fill="'+b+'"/>'},
chili:function(){return L('M-6 2C-2-3 3-3 6 1','#c62f2a',3.2)+L('M-7 3L-8.500 4.500','#5a7a35',1.6)},
chilir:function(){return C(0,0,2.8,'none','stroke="#d2362c" stroke-width="1.9"')},
wing:function(){return P('M-15 3C-16-5-8-10 0-7C6-9 14-9 15-3C17 4 9 8 2 6C-4 10-13 10-15 3Z','#7d3417')+P('M-11 0C-10-6-4-7 1-4C6-6 11-6 12-3C10-1 5-2 1 0C-4-1-8 0-11 0Z','#b9602b')+L('M-8-3C-5-5-3-4-1-3','#eaa765',1.6)},
pork:function(){return'<rect x="-9" y="-8" width="18" height="16" rx="4" fill="#6e2416"/><rect x="-9" y="-8" width="18" height="5.5" rx="2.7" fill="#a8401f"/><rect x="-8" y="-2" width="16" height="2.8" rx="1.4" fill="#e9b48a"/><rect x="-8" y="3.500" width="16" height="2" rx="1" fill="#d99a70"/>'+L('M-5-6H1','#f0a26a',1.4)},
rib:function(){return'<rect x="-15" y="-3" width="30" height="6" rx="3" fill="#f3e3cd"/><rect x="-10" y="-7" width="20" height="14" rx="5" fill="#8f2d18"/>'+L('M-6-3C-2-5 3-4 6-3','#e0764a',1.8)},
ribl:function(){return'<rect x="-13" y="-3" width="26" height="6" rx="3" fill="#f7eee0"/><rect x="-9" y="-7" width="18" height="14" rx="5" fill="#c08c6c"/>'+L('M-5-3C-1-5 2-4 5-3','#e6c1a4',1.8)},
beef:function(){return P('M-10-4C-8-9 6-9 9-5C12 1 8 8 1 8C-7 9-12 4-10-4Z','#7a3a24')+L('M-6-3C-2-5 3-4 6-2M-5 2C-1 1 3 2 5 3','#a9674a',1.4)},
chick:function(){return'<rect x="-7" y="-6" width="14" height="12" rx="4.500" fill="#a8551f"/><rect x="-6" y="-5.500" width="12" height="8" rx="3.500" fill="#cf7a33"/>'+L('M-3-3H1','#f3b670',1.4)},
pea:function(){return'<ellipse rx="4" ry="2.700" fill="#e8b878"/>'+L('M-2.500 0H2.500','#c18a48',1)},
shrimp:function(){return L('M8 6C11-4 2-11-6-7C-11-4-11 4-6 7','#f0643f',7.5)+L('M8 5C10-3 2-9-5-6','#ff9d78',2.4)+L('M-1-10.500L0-5M-8-7.500L-5.500-3M-11 0L-6.500 1M7-6L4-2','#fff0e6',1.3)+P('M-6 7L-12 11L-6 12L-3 8Z','#d9452a')},
broc:function(){return'<path d="M-3 2L-2 11H3L4 2Z" fill="#a5cf72"/>'+C(-5,0,5,'#2f7d4f')+C(5,0,5,'#2f7d4f')+C(0,-5,6,'#388c5a')+C(-3,-3,2,'#5cb072')+C(4,-4,1.700,'#5cb072')+C(0,1,3,'#2f7d4f')},
bean:function(){return L('M-17 3C-8-4 6-4 17 2','#4f7d32',4.8)+L('M-13 1C-6-3 5-3 12 0','#86ab54',1.3)},
leaf:function(){return P('M0-15C9-14 15-4 11 5C9 13 3 15 0 15C-3 15-9 13-11 5C-15-4-9-14 0-15Z','#58a83f')+P('M0-11C6-10 10-3 8 3C6 9 2 11 0 11C-2 11-6 9-8 3C-10-3-6-10 0-11Z','#8bcc5a')+L('M0 13V-7M0 3L5-2M0 3L-5-2','#e6f6d0',1.7)},
cab:function(){return P('M-11-4C-9-11 2-12 8-8C13-4 12 5 6 9C0 12-8 9-11 4Z','#bfdc7f')+P('M-7-3C-5-8 2-8 6-5C9-1 7 4 3 6C-2 8-6 5-7 2Z','#e4f1b9')+L('M-9 4C-3 2 2-2 6-7','#fbfff0',1.700)},
cuc:function(){return'<rect x="-11" y="-6" width="22" height="12" rx="4" fill="#2f7d4f"/><rect x="-10" y="-3.500" width="20" height="8.500" rx="3" fill="#cfe9a6"/>'+L('M-5 1H-3M0 0H2M5 1.500H7','#f7fbe4',1.700)},
eggp:function(){return'<rect x="-11" y="-6" width="22" height="12" rx="5" fill="#4b2a5c"/><rect x="-9" y="-2" width="18" height="6.500" rx="3" fill="#c9a06b"/>'+L('M-6-4H3','#8a62a0',1.500)},
pot:function(){return P('M-9-6L6-8C10-6 11 3 8 7L-6 8C-11 5-11-2-9-6Z','#e0a63c')+P('M-7-5L5-6C8-4 8 1 6 3L-5 4C-8 2-8-2-7-5Z','#f6cf72')},
pep:function(c,h){return P('M-9-3C-5-8 5-8 9-3C10 1 7 5 4 4C0 2-3 3-5 5C-10 4-10 0-9-3Z',c)+L('M-6-3C-2-5.500 2-5.500 5-4',h,1.500)},
mush:function(){return'<ellipse rx="10" ry="9" fill="#7a4a2e"/><ellipse cy="-1" rx="8" ry="6.500" fill="#96603c"/>'+L('M-4-1H4M0-4.500V2.500','#e8caa2',2)},
shim:function(){return'<rect x="-2" y="0" width="4" height="13" rx="2" fill="#f2e6cf"/><ellipse rx="6" ry="4.500" fill="#a87a52"/>'+L('M-3-1.500C-1-3 1-3 3-1.500','#cfa57b',1.200)},
corn:function(){var s=C(0,0,11,'#f3b321')+C(0,0,6,'#fbe3a1')+C(0,0,3,'#f6cf72');for(var i=0;i<11;i++){var a=i/11*6.283;s+=C(Math.cos(a)*8.600,Math.sin(a)*8.600,2,'#ffd559')}return s},
car:function(){return C(0,0,7,'#ee7a2c')+C(0,0,4.200,'#f9a35c')},
carst:function(){return I.strip('#ee7a2c','#ffb780',17,3.6)},
melon:function(){return P('M-12-3C-7-10 7-10 12-3L9 5C4 0-4 0-9 5Z','#d5ecc8')+L('M-12-3C-7-10 7-10 12-3','#8fc48a',2)+L('M-6-2C-2-4 2-4 6-2','#fafff5',1.500)},
ball:function(){return C(0,0,9,'#b98a6d')+C(-1,-1.500,7,'#cfa389')+C(-3,-4,2,'#e8c9b4')},
tofu:function(){return I.cube('#e7dcc0','#fffaf0',14)},
tofuf:function(){return'<path d="M-10 7L0-10L10 7Z" fill="#c98431" stroke="#c98431" stroke-width="4" stroke-linejoin="round"/><path d="M-7 5L0-7L7 5Z" fill="#f0bd62" stroke="#f0bd62" stroke-width="2.500" stroke-linejoin="round"/>'},
mince:function(){return P('M-4-2C-2-5 4-4 4 0C5 3-2 5-4 2Z','#7a3a24')},
fung:function(){return P('M-9 0C-10-7-2-8 0-4C3-9 11-5 9 1C10 6 3 8 0 4C-3 8-9 6-9 0Z','#3a2d35')+L('M-5-1C-3-3-2-2 0 0C2-3 4-3 6-1','#6f5a66',1.500)},
fish:function(){return P('M-10-5C-7-9 7-9 11-4C13 1 8 7 0 7C-8 8-13 2-10-5Z','#fff5ec')+L('M-6-3C-2-5 3-4 7-2M-6 2C-2 0 3 1 6 3','#f5cdb8',1.500)},
saus:function(){return'<ellipse rx="8.500" ry="6" fill="#8c1f22"/><ellipse rx="6.800" ry="4.500" fill="#c4423a"/>'+C(-2,-1,1.100,'#f7cfc0')+C(2.500,1,1.200,'#f7cfc0')+C(1,-2,.8,'#f7cfc0')},
cent:function(){return P('M-9 5C-9-6-4-10 0-10C4-10 9-6 9 5Z','#3b3a2c')+P('M-5 4C-5-3-2-6 0-6C2-6 5-3 5 4Z','#6b7a5a')+C(0,1,2.500,'#2a2b24')},
mango:function(){return I.cube('#f39a1d','#ffc23f',12)},
grape:function(){return P('M-5 0C-4-4 3-4 6 0C3 3-4 3-5 0Z','#f0596a')+L('M-2-1H2','#ffb3b8',1.200)},
sago:function(){return C(0,0,2.100,'#fff','opacity=".9"')+C(0,0,.7,'#d9e6ea')},
date:function(){return'<ellipse rx="7.500" ry="5.500" fill="#8e1f1f"/>'+L('M-4-1C-1-3 2-2 4-1M-3 2H3','#c4504a',1.400)},
goji:function(){return'<ellipse rx="3" ry="1.700" fill="#e5482f"/>'},
lotus:function(){return C(0,0,5,'#f3e7c4')+C(-1,-1,3.400,'#fff9e6')+C(0,0,1,'#cdb988')},
trem:function(){return P('M-13 1C-15-7-6-12-3-7C0-13 9-11 8-5C15-5 15 4 9 5C9 12-1 13-3 7C-9 11-15 7-13 1Z','#fdf6dc')+L('M-8 1C-6-4-3-3-2 0C0-5 4-5 5-1M-4 5C-1 2 3 3 5 5','#e6d3a0',1.500)},
rbean:function(){return'<ellipse rx="3.800" ry="2.700" fill="#7c1f2b"/>'+L('M-1.500-.8H1.500','#d99aa0',1)},
tang:function(){return C(0,0,5,'#e9e2ea')+C(-.4,-.6,4.300,'#fff')},
};
function M(k){var a=[].slice.call(arguments,1);return function(){return I[k].apply(null,a)}}
function rice(){var s=C(60,58,37,'#fff')+C(60,56,30,'#fdfefe');spread(95,34,5).forEach(function(p){s+=g(p[0],p[1],R(0,180),1,'<ellipse rx="2.700" ry="1.200" fill="#dfe8ec"/>')});return s}
function grains(n,r,c){var s='';spread(n,r,3.6).forEach(function(p){s+=g(p[0],p[1],R(0,180),1,'<ellipse rx="3" ry="1.500" fill="'+c[Math.floor(rnd()*c.length)]+'"/>')});return s}
function noodles(a,b){var s='';for(var i=0;i<15;i++){var r=R(9,32),x=60+R(-7,7),y=60+R(-7,7),w=R(0,360);s+='<g transform="rotate('+f(w)+' 60 60)">'+L('M'+f(x-r)+' '+f(y)+'A'+f(r)+' '+f(r*.8)+' 0 1 1 '+f(x+r*.6)+' '+f(y+r*.6),i%2?a:b,3.6)+'</g>'}return s}
var D={
'kele-jichi':function(){return plate('#e5483b','#5a2411')+[[45,43,-20],[73,42,15],[39,63,10],[64,61,-12],[84,64,60],[52,81,5],[76,82,-25]].map(function(p){return g(p[0],p[1],p[2],1.05,I.wing())}).join('')+put(9,30,9,I.sesame)+put(4,26,14,I.scal)},
'hongshao-rou':function(){return bowl('#2f7d4f','#4d180e')+put(13,31,15.5,I.pork,1.02)+put(5,26,14,I.scal)},
'tangcu-paigu':function(){return plate('#ffb52e','#7a2413')+put(9,28,17,I.rib,1.05)+put(18,32,7,I.sesame)},
'qingjiao-rousi':function(){return plate('#2f7d4f')+put(17,29,8,M('strip','#4f9b3f','#a7d58a',25,5))+put(16,27,8,M('strip','#b26a48','#dfa384',22,5))+put(8,30,9,M('strip','#6fb455','#c4e6a8',23,4.6))},
'yuxiang-rousi':function(){return plate('#e5483b','#d9552d')+put(13,28,9,M('strip','#b4583a','#e79a78',24,5))+put(8,28,12,I.fung)+put(11,30,8,I.carst)+put(8,29,9,M('strip','#5aa345','#b3dc97',22,4.4))+put(6,28,10,I.scal)},
'gongbao-jiding':function(){return plate('#ffb52e','#a4421a')+put(15,29,13.5,I.chick)+put(12,30,9,I.pea)+put(7,28,14,I.chili,.95)+put(8,30,10,M('cube','#8bbf66','#e6f4d2',6))},
'fanqie-niunan':function(){return pot('#c93a22')+put(9,28,17,I.beef,1.05)+put(6,28,18,I.tomato,1.05)+put(8,31,10,I.scal)},
'heijiao-niuliu':function(){return plate('#35264a','#4b2519')+put(14,28,10,M('strip','#5f2c1c','#a8694c',24,7.500))+put(6,28,15,M('pep','#e5483b','#ffa08c'))+put(5,28,15,M('pep','#4f9b3f','#b3dc97'))+put(6,28,13,M('strip','#e7d3e6','#fff',20,4))+put(22,31,5,function(){return C(0,0,.9,'#1f1418')})},
'qingzheng-luyu':function(){var s=plate('#3c7fb5','#d9c08a');
 s+=P('M14 62C22 44 48 38 74 46C84 49 90 54 95 58L108 47C106 57 106 67 109 77L95 66C86 76 66 84 46 81C30 79 19 72 14 62Z','#8fa6ae')+P('M18 62C27 50 50 45 74 51C82 53 87 57 90 61C80 68 60 73 44 71C31 70 23 67 18 62Z','#cfdce0')+C(26,60,3.2,'#fff')+C(26,60,1.700,'#2b2233')+L('M37 51C41 58 41 66 37 72','#6f8790',1.800)+L('M50 49L56 71M61 49L67 70M72 51L77 67','#f7fbfb',2.600);
 for(var i=0;i<16;i++)s+=g(R(45,82),R(48,72),R(-50,50),1,L('M-9 1C-3-2 3-2 9 0',i%3?'#4f9b3f':'#f3dd94',1.900));return s+put(4,8,6,I.chilir)},
'fensi-xia':function(){var s=plate('#ffb52e','#efe7d2');for(var i=0;i<12;i++)s+='<g transform="rotate('+f(R(0,360))+' 60 60)">'+L('M34 60C40 '+f(R(36,48))+' 74 '+f(R(38,56))+' 84 62','#fffdf6',2)+'</g>';
 for(i=0;i<8;i++){var a=i/8*6.283;s+=g(60+Math.cos(a)*26,60+Math.sin(a)*26,a*57.3+90,.98,I.shrimp())}return s+put(20,14,4,I.garlic)+put(5,12,7,I.scal)+put(16,30,7,I.garlic)},
'youmen-daxia':function(){return plate('#e5483b','#b5321a')+put(8,25,18,I.shrimp,1.28)+put(9,31,10,I.scal)},
'fanqie-yupian':function(){return bowl('#e5483b','#e2512f','#f59270')+put(9,28,17,I.fish,1.08)+put(5,30,18,I.tomato,.9)+put(9,32,10,I.scal)},
'fanqie-chaodan':function(){return plate('#e5483b','#ee7a4e')+put(14,28,12,I.egg,1.08)+put(8,28,16,I.tomato,1.05)+put(9,30,9,I.scal)},
'shui-zhengdan':function(){return bowl('#3c7fb5','#ffd866','#fff0b5')+P('M44 60C48 50 72 48 78 58C80 68 62 74 52 70C46 68 42 66 44 60Z','#9a5a2a','opacity=".75"')+put(10,15,7,I.scal)},
'mapo-doufu':function(){return bowl('#35264a','#c23a1c')+put(14,31,14.5,I.tofu)+put(16,32,8,I.mince)+put(10,32,9,I.scal)},
'jiachang-doufu':function(){return plate('#2f7d4f','#8a3d1b')+put(10,28,17,I.tofuf,.98)+put(6,29,16,M('pep','#4f9b3f','#b3dc97'))+put(5,28,15,I.mince,1.7)+put(4,28,16,M('pep','#e5483b','#ffa08c'),.8)},
'xiaren-huadan':function(){return plate('#ffb52e')+put(18,30,11.5,I.egg,1.15)+put(6,24,18,I.shrimp,.95)+put(8,30,9,I.scal)},
'suanla-tudousi':function(){return plate('#ffb52e')+put(40,29,5,M('strip','#eec25a','#fff0bd',28,3.400))+put(5,26,14,I.chili,.9)+put(7,29,9,M('strip','#5aa345','#b3dc97',18,3))},
'suanrong-xilanhua':function(){return plate('#3c7fb5')+put(14,28,14,I.broc,1.15)+put(18,31,6,I.garlic)},
'ganbian-sijidou':function(){return plate('#e5483b')+put(20,26,6,I.bean)+put(12,28,8,I.mince)+put(6,27,14,I.chili,.9)+put(8,28,8,I.garlic)},
'disanxian':function(){return plate('#35264a','#8c4a1f')+put(9,28,16,I.eggp)+put(8,28,16,I.pot)+put(7,29,16,M('pep','#4f9b3f','#b3dc97'))+put(8,30,8,I.garlic)},
'shousi-baocai':function(){return plate('#2f7d4f')+put(19,30,11,I.cab,1.05)+put(6,28,14,I.chili,.9)},
'haoyou-shengcai':function(){var s=plate('#ffb52e','#a8682f');for(var i=0;i<8;i++){var a=i/8*6.283;s+=g(60+Math.cos(a)*19,60+Math.sin(a)*19,a*57.3+90,1,I.leaf())}return s+g(60,60,20,.8,I.leaf())+put(16,26,6,I.garlic)+P('M46 58C52 50 70 52 74 60C70 64 66 60 62 66C56 70 46 66 46 58Z','#8c4a1f','opacity=".55"')},
'pai-huanggua':function(){return plate('#3c7fb5','#c98d52')+put(14,28,14,I.cuc,.98)+put(11,30,8,I.garlic)+put(5,28,13,I.chilir)+put(12,31,7,I.sesame)},
'fanqie-danhua':function(){return bowl('#e5483b','#f0824a','#ffc39a')+put(12,31,12,I.egg,.9)+put(6,29,17,I.tomato,.95)+put(9,33,9,I.scal)},
'yumi-paigu':function(){return pot('#ecc684')+put(5,27,22,I.corn,1.05)+put(5,28,20,I.ribl,1.05)+put(5,30,16,I.car,.9)+put(6,31,10,I.scal)},
'donggua-wanzi':function(){return bowl('#2f7d4f','#e6ebc9','#fff')+put(7,30,19,I.melon,1.05)+put(8,28,18,I.ball)+put(9,32,9,I.scal)},
'junggu-doufu':function(){return bowl('#3c7fb5','#ecdcb4','#fff')+put(8,31,16,I.tofu)+put(5,28,20,I.mush,.9)+put(6,30,15,I.shim,.95)+put(7,32,10,I.scal)},
'mifan':function(){return bowl('#3c7fb5','#eef3f5')+rice()},
'dan-chaofan':function(){return plate('#e5483b')+blob(33,'#fbe6a6')+grains(150,32,['#fff6d8','#ffe9a3','#fffdf2'])+put(9,28,13,I.egg,.7)+put(16,30,7,I.scal)+put(9,29,10,M('cube','#d86a5c','#f4988a',5.500))},
'congyou-mian':function(){return bowl('#35264a','#6d3a1c')+noodles('#e0a54f','#f1c274')+put(11,24,7,M('strip','#4a5a22','#87994c',18,3.200))},
'fanqie-jidan-mian':function(){return bowl('#ffb52e','#ee7340','#ffb58a')+noodles('#f6dfa4','#fff0c8')+put(5,27,17,I.tomato)+put(6,27,15,I.egg,.95)+put(8,32,9,I.scal)},
'lachang-fan':function(){return pot('#f7ecd3')+grains(130,37,['#fffaf0','#efdcb4','#f8e9c8'])+put(9,29,16,I.saus,1.05)+put(3,28,22,I.mush,.8)+put(7,30,13,M('cube','#e2701f','#f9a35c',6))+put(3,27,22,I.leaf,.62)},
'pidan-zhou':function(){return bowl('#2f7d4f','#f4f0e4','#fff')+grains(60,37,['#fff','#e6e0cf'])+put(5,26,20,I.cent,.95)+put(8,29,12,M('strip','#cf9f86','#eccab8',15,4.600))+put(9,32,8,I.scal)},
'shuangpinai':function(){return bowl('#ffb52e','#fffdf5')+L('M34 47C44 40 54 45 62 42C70 39 80 42 86 48M36 74C46 79 58 74 68 78C76 80 82 76 86 72','#efe6cf',2)+put(7,11,7,I.rbean)},
'yiner-lianzi':function(){return bowl('#e5483b','#f6e7b8','#fff')+put(6,28,20,I.trem)+put(4,28,20,I.date)+put(5,28,16,I.lotus)+put(11,33,9,I.goji)},
'yangzhi-ganlu':function(){return bowl('#2f7d4f','#ffd873','#fff0b8')+put(28,36,6,I.sago,1.200)+put(11,28,15,I.mango)+put(12,31,9,I.grape,1.050)},
'hongdou-yuanzi':function(){return bowl('#35264a','#6b2430','#a2505a')+put(38,37,6,I.rbean)+put(16,30,11,I.tang,1.100)}
};
return{draw:function(id){var h=7;for(var i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))%2147483000;seed=h||7;for(i=0;i<5;i++)rnd();
 return'<svg viewBox="0 0 120 120" aria-hidden="true">'+(D[id]?D[id]():plate('#3c7fb5'))+'</svg>'},ids:Object.keys(D)};
})();
