(function(){
'use strict';
var KEY='space.menu.v1',CODE='space.menu.code',DEV='space.menu.device';
var API=(typeof window.SPACE_API==='string'&&/^https?:\/\//.test(window.SPACE_API))?window.SPACE_API.replace(/\/+$/,''):'';
var $=function(s,r){return(r||document).querySelector(s)},by={};
DISHES.forEach(function(d){by[d.i]=d});

/* ---------- 存取：浏览器不给存的时候，只在这一页里记着 ---------- */
var mem={},canSave=true;
function rd(k){try{var v=localStorage.getItem(k);if(v!==null)return v}catch(e){canSave=false}return k in mem?mem[k]:null}
function wr(k,v){mem[k]=v;try{localStorage.setItem(k,v);canSave=true}catch(e){canSave=false}}
function rm(k){delete mem[k];try{localStorage.removeItem(k)}catch(e){}}
function str(v,n){return typeof v==='string'?v.slice(0,n):''}
function clean(r){r=r&&typeof r==='object'?r:{};var seen={};
 return{items:(Array.isArray(r.items)?r.items:[]).filter(function(x){return x&&typeof x.i==='string'&&!seen[x.i]&&(seen[x.i]=1)}).map(function(x){return{i:x.i.slice(0,40),n:str(x.n,20)||(by[x.i]||{}).n||x.i,c:(Array.isArray(x.c)?x.c:[]).map(function(c){return str(c,10)}).filter(Boolean).slice(0,10),x:str(x.x,40)}}).slice(0,40),
 more:str(r.more,80),memo:str(r.memo,120),meal:str(r.meal,4),rev:+r.rev||0,copied:+r.copied||0,sent:+r.sent||0,at:+r.at||0,out:r.out&&typeof r.out==='object'&&typeof r.out.day==='string'?r.out:null}}
var db;
function load(){var o=null;try{o=JSON.parse(rd(KEY))}catch(e){}db={v:1,days:{}};var ds=o&&o.days&&typeof o.days==='object'?o.days:{};
 Object.keys(ds).filter(function(k){return/^\d{4}-\d\d-\d\d$/.test(k)}).sort().slice(-400).forEach(function(k){db.days[k]=clean(ds[k])})}
function save(){wr(KEY,JSON.stringify(db))}

/* ---------- 日期 ---------- */
function two(n){return('0'+n).slice(-2)}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())}
function nice(k){var p=k.split('-'),d=new Date(+p[0],p[1]-1,+p[2]);return(+p[0]!==new Date().getFullYear()?p[0]+'年':'')+(+p[1])+'月'+(+p[2])+'日 周'+'日一二三四五六'.charAt(d.getDay())}
function clock(t){var d=new Date(t);return two(d.getHours())+':'+two(d.getMinutes())}
var today=dayKey();
function rec(){return db.days[today]||(db.days[today]=clean({}))}
function has(r){return!!(r.items.length||r.more.trim()||r.memo.trim())}
function find(id){return rec().items.filter(function(x){return x.i===id})[0]}
function touch(){var r=rec();r.rev=Math.max(Date.now(),r.rev+1);save()}
function noteOf(x){return x.c.concat(x.x.trim()?[x.x.trim()]:[]).join('，')}

/* ---------- 小工具 ---------- */
function el(t,a,kids){var e=document.createElement(t);for(var k in a||{}){if(k==='text')e.textContent=a[k];else if(k==='html')e.innerHTML=a[k];else if(k==='on')for(var v in a.on)e.addEventListener(v,a.on[v]);else if(a[k]!==null&&a[k]!==false)e.setAttribute(k,a[k]===true?'':a[k])}
 (kids||[]).forEach(function(c){if(c)e.appendChild(typeof c==='string'?document.createTextNode(c):c)});return e}
var pics={};
function pic(id){return pics[id]||(pics[id]='data:image/svg+xml,'+encodeURIComponent(Art.draw(id).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" ')))}
function img(id){return el('img',{src:pic(id),alt:'',width:120,height:120})}
var ICO={back:'<path d="M12.500 4L6.500 10L12.500 16"/>',x:'<path d="M5.500 5.500L14.500 14.500M14.500 5.500L5.500 14.500"/>',plus:'<path d="M10 4V16M4 10H16"/>',ok:'<path d="M4 10.500L8.500 15L16.500 6"/>'};
function ico(n,c){return'<svg class="ico '+(c||'')+'" viewBox="0 0 20 20" aria-hidden="true">'+ICO[n]+'</svg>'}
var tt;
function toast(t){var b=$('#toast');b.textContent='';b.appendChild(el('div',{'class':'toast',text:t}));clearTimeout(tt);tt=setTimeout(function(){b.textContent=''},2600)}
var HOT=['','微辣','辣','很辣'];
function mins(t){return t<60?t+' 分钟':(t%60?(Math.floor(t/60)+' 小时 '+t%60+' 分'):t/60+' 小时')}

/* ---------- 点、拿掉、口味 ---------- */
function toggle(id){var r=rec(),h=find(id);if(h)r.items=r.items.filter(function(x){return x!==h});else r.items.push({i:id,n:by[id].n,c:[],x:''});touch();paint()}
function tastes(d){
 if(d.i==='mifan')return['少煮点','多煮点','软一点','硬一点'];
 var g=d.g.map(function(x){return x[0]}).join(),o=[];
 if(d.h)o.push('少辣','不放辣','多放辣');
 if(d.c==='tian')o.push('少糖','多糖');else{o.push('清淡点','少油');if(/白糖|冰糖|可乐/.test(g)&&d.c!=='cai')o.push('少糖')}
 if(d.c==='rou'||d.c==='dan'||d.c==='xia')o.push('多点汤汁');
 if(/葱/.test(g))o.push('不放葱');if(/蒜/.test(g))o.push('不放蒜');if(/姜/.test(g))o.push('不放姜');
 o.push('多做点');return o}
var FIGHT=[['少辣','不放辣','多放辣'],['少糖','多糖'],['少煮点','多煮点'],['软一点','硬一点']];
function editor(id,after){var d=by[id],x=find(id);if(!x)return el('div');
 var opts=d?tastes(d):[];x.c.forEach(function(c){if(opts.indexOf(c)<0)opts.push(c)});
 var chips=el('div',{'class':'chips'},opts.map(function(c){return el('button',{type:'button','aria-pressed':String(x.c.indexOf(c)>=0),text:c,on:{click:function(){var y=find(id);if(!y)return;var on=y.c.indexOf(c)>=0;
   if(on)y.c=y.c.filter(function(q){return q!==c});else{var f=FIGHT.filter(function(z){return z.indexOf(c)>=0})[0]||[];y.c=y.c.filter(function(q){return f.indexOf(q)<0}).concat(c)}
   touch();[].forEach.call(chips.children,function(b){b.setAttribute('aria-pressed',String(y.c.indexOf(b.textContent)>=0))});after&&after()}}})}));
 return el('div',{},[chips,el('input',{'class':'write',type:'text',maxlength:40,placeholder:'别的要求，写在这儿',value:x.x,'aria-label':(d?d.n:x.n)+'的其他要求',enterkeyhint:'done',on:{input:function(e){var y=find(id);if(y){y.x=e.target.value.slice(0,40);touch();after&&after()}},keydown:function(e){if(e.key==='Enter'&&!e.isComposing)e.target.blur()}}})])}

/* ---------- 列表 ---------- */
var list=$('#list'),rail=$('#rail'),heads={};
CATS.forEach(function(c){
 rail.appendChild(el('button',{type:'button','data-c':c[0],text:c[1],on:{click:function(){mute=Date.now()+500;list.scrollTop=heads[c[0]].offsetTop;mark(c[0])}}}));
 list.appendChild(heads[c[0]]=el('h2',{text:c[1]}));
 DISHES.filter(function(d){return d.c===c[0]}).forEach(function(d){
  list.appendChild(el('div',{'class':'row'},[
   el('a',{href:'#dish/'+d.i},[img(d.i),el('div',{},[el('b',{text:d.n}),el('span',{text:d.d}),el('span',{},[mins(d.t),d.h?'，':null,d.h?el('i',{'class':'hot',style:'font-style:normal',text:HOT[d.h]}):null])])]),
   el('button',{'class':'add',type:'button','data-id':d.i,html:'<i>'+ico('plus','p')+ico('ok','y')+'</i>',on:{click:function(){toggle(d.i)}}})]))})});
var mute=0,cur='';
function mark(c){if(c===cur)return;cur=c;[].forEach.call(rail.children,function(b){b.setAttribute('aria-current',String(b.getAttribute('data-c')===c))})}
function spy(){if(Date.now()<mute)return;var y=list.scrollTop+40,c=CATS[0][0];CATS.forEach(function(k){if(heads[k[0]].offsetTop<=y)c=k[0]});if(list.scrollTop+list.clientHeight>=list.scrollHeight-4)c=CATS[CATS.length-1][0];mark(c)}
list.addEventListener('scroll',spy,{passive:true});
$('#stub').addEventListener('click',function(){location.hash='slip'});
function paint(){
 var r=rec(),n=r.items.length;
 [].forEach.call(list.querySelectorAll('.add'),function(b){var id=b.getAttribute('data-id'),on=!!find(id);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'拿掉':'点')+by[id].n)});
 $('#stub-n').textContent=n?'点了 '+n+' 道':(has(r)?'写了要求':'今天还没点菜');
 $('#stub-t').textContent=n?r.items.map(function(x){return x.n}).join('、'):'菜单上没有的，也可以写下来';
 [].forEach.call(document.querySelectorAll('[data-date]'),function(e){e.textContent=nice(today)})}

/* ---------- 菜的详情 ---------- */
function head(txt,extra){return el('div',{'class':'bar'},[el('button',{'class':'link',type:'button',html:ico('back')+txt,on:{click:goBack}}),extra])}
function showDish(id){var d=by[id],v=$('#v-dish');v.textContent='';
 var al=allergens(d),taste=el('div',{'class':'taste'}),foot=el('div',{'class':'foot'});
 function part(){var on=!!find(id);taste.textContent='';taste.hidden=!on;if(on){taste.appendChild(el('p',{text:'点好了。口味有要求吗？'}));taste.appendChild(editor(id))}
  foot.textContent='';
  if(on){foot.appendChild(el('button',{'class':'pill ghost',type:'button',text:'拿掉',on:{click:function(){toggle(id);part()}}}));foot.appendChild(el('button',{'class':'pill',type:'button',text:'看菜单',on:{click:function(){location.hash='slip'}}}))}
  else foot.appendChild(el('button',{'class':'pill',type:'button',text:'点这道',on:{click:function(){toggle(id);part();sc.scrollTop=0}}}))}
 var sc=el('div',{'class':'scroll'},[
  el('div',{'class':'hero'},[head('返回'),img(id)]),
  el('div',{'class':'body'},[el('h1',{tabindex:-1,text:d.n}),el('p',{'class':'lead',text:d.d}),
   el('p',{'class':'facts',text:'大约 '+mins(d.t)+'，2 人份，'+(d.h?HOT[d.h]:'不辣')}),
   el('p',{'class':'facts',text:al.length?'过敏留意：含'+al.join('、'):'没有用到常见的过敏食材'}),
   taste,
   el('h2',{text:'配料'}),el('ul',{'class':'ing'},d.g.map(function(g){return el('li',{},[el('span',{text:g[0]}),el('span',{text:g[1]})])})),
   el('h2',{text:'做法'}),el('ol',{'class':'steps'},d.s.map(function(s){return el('li',{text:s})})),
   d.p?el('div',{'class':'tip'},[el('b',{text:'留意'}),d.p]):null,
   el('p',{'class':'fine',text:'1 勺约 15 毫升，1 小勺约 5 毫升。切过生肉的刀和菜板要洗干净再切别的。调料的过敏提示以包装为准。'})])]);
 part();v.appendChild(sc);v.appendChild(foot)}

/* ---------- 点菜单 ---------- */
var open='';
function showSlip(){var v=$('#v-slip'),r=rec(),old=$('.scroll',v),y=old?old.scrollTop:0;v.textContent='';
 if(!r.items.some(function(x){return x.i===open}))open='';
 var lines=el('ul',{'class':'lines'},r.items.map(function(x,i){
  var small=el('small');function s(){var n=noteOf(x);small.textContent=n||'点这里写口味';small.className=n?'':'hint'}s();
  return el('li',{},[el('div',{'class':'ln'},[el('span',{'class':'no',text:String(i+1)}),
   el('button',{'class':'tx',type:'button','aria-expanded':String(open===x.i),on:{click:function(){open=open===x.i?'':x.i;showSlip()}}},[el('b',{text:x.n}),small]),
   el('button',{'class':'rm',type:'button','aria-label':'拿掉'+x.n,html:ico('x'),on:{click:function(){r.items=r.items.filter(function(q){return q!==x});touch();paint();showSlip()}}})]),
   open===x.i?el('div',{'class':'ed'},[editor(x.i,function(){s();foot()})]):null])}));
 if(!r.items.length)lines=el('div',{'class':'lines none'},[el('p',{text:'还没点菜'}),el('a',{href:'#',text:'去挑几道',on:{click:function(e){e.preventDefault();goBack(true)}}})]);
 function area(k,label,ph,max){return el('label',{'class':'fld'},[label,el('textarea',{'class':'write',rows:k==='memo'?2:1,maxlength:max,placeholder:ph,on:{input:function(e){r[k]=e.target.value.slice(0,max);touch();paint();foot();fit(e.target)}}},[r[k]])])}
 function fit(t){t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,150)+'px'}
 var paper=el('div',{'class':'paper'},[el('h1',{tabindex:-1,text:'点菜单'}),el('p',{'class':'when',text:nice(today)}),
  el('div',{'class':'meal',role:'group','aria-label':'哪一顿'},['早饭','午饭','晚饭'].map(function(m){return el('button',{type:'button','aria-pressed':String(r.meal===m),text:m,on:{click:function(){r.meal=r.meal===m?'':m;touch();showSlip()}}})})),
  lines,area('more','还想吃','菜单上没有的，写在这儿',80),area('memo','备注','几点吃、忌口什么的',120)]);
 var sc=el('div',{'class':'scroll'},[paper]),ft=el('div',{'class':'slipfoot'});
 function foot(){ft.textContent='';var on=has(r),code=getCode(),st='',bad=false,drop=!on&&r.sent&&r.sent<r.rev;
  if(!canSave){st='这个浏览器不让存东西，关掉页面菜单就没了，点完先复制。';bad=true}
  else if(code&&r.out&&!busy){st=codeBad?'点菜链接失效了，要换个新的。这份先复制了用微信发。':'没连上，菜都记着，连上会自动补发。急的话先复制用微信发。';bad=true}
  else if(code&&r.sent&&r.sent>=r.rev)st=clock(r.at||r.sent)+' 发出去了';
  else if(code&&r.sent)st=drop?'菜都拿掉了，不点了也说一声':'改过了，记得再发一次';
  else if(!code&&r.copied&&r.copied>=r.rev)st=clock(r.copied)+' 复制过';
  else if(!code&&r.copied)st='改过了，记得再复制一次';
  if(st)ft.appendChild(el('p',{'class':'state'+(bad?' bad':''),text:st}));
  var copyB=function(c,t){return el('button',{'class':c,type:'button',disabled:!on,text:t,on:{click:copyOrder}})};
  if(code){ft.appendChild(el('button',{'class':'pill',type:'button',disabled:!(on||drop)||busy,text:busy?'正在发…':drop?'发「今天不点了」':'发出去',on:{click:sendOrder}}));ft.appendChild(copyB('link','复制成文字'))}
  else ft.appendChild(copyB('pill','复制菜单'))}
 slipFoot=foot;foot();
 v.appendChild(el('div',{style:'padding:calc(var(--st) + 4px) 16px 8px'},[head('接着点')]));v.appendChild(sc);v.appendChild(ft);sc.scrollTop=y;
 [].forEach.call(v.querySelectorAll('textarea'),fit)}
var slipFoot=function(){};

/* ---------- 变成文字，复制 ---------- */
function text(r,k){var a=['今天点的菜（'+nice(k)+(r.meal?' '+r.meal:'')+'）'];
 r.items.forEach(function(x,i){var n=noteOf(x);a.push((i+1)+'. '+x.n+(n?'（'+n+'）':''))});
 if(r.more.trim())a.push('还想吃：'+r.more.trim());if(r.memo.trim())a.push('备注：'+r.memo.trim());return a.join('\n')}
function oldCopy(t){var a=el('textarea',{'class':'off',readonly:true,'aria-hidden':'true'}),ok=false,f=document.activeElement;a.value=t;document.body.appendChild(a);
 try{a.focus({preventScroll:true});a.select();a.setSelectionRange(0,t.length);ok=document.execCommand('copy')}catch(e){}
 a.remove();try{f&&f.focus({preventScroll:true})}catch(e){}return ok}
function copyOrder(){var r=rec(),t=text(r,today),rev=r.rev;
 function done(ok){if(ok){r.copied=Math.max(rev,Date.now());if(r.rev>rev)r.copied=rev;save()}slipFoot();sheet(ok,t)}
 var c=navigator.clipboard;
 if(c&&c.writeText&&window.isSecureContext)c.writeText(t).then(function(){done(true)},function(){done(oldCopy(t))});else done(oldCopy(t))}
function sheet(ok,t,why){var p=$('#pop'),last=document.activeElement;p.textContent='';
 function close(){p.textContent='';document.removeEventListener('keydown',k);try{last.focus()}catch(e){}}
 function k(e){if(e.key==='Escape')close()}
 var ta=el('textarea',{readonly:true,'aria-label':'菜单文字'},[t]);
 var b=el('button',{'class':'pill',type:'button',text:'好了',on:{click:close}});
 p.appendChild(el('div',{'class':'mask',on:{click:function(e){if(e.target===e.currentTarget)close()}}},[el('div',{'class':'sheet',role:'dialog','aria-modal':'true','aria-label':ok?'复制好了':'复制文字'},[
  el('h2',{text:ok?'复制好了':'手动复制一下'}),el('p',{text:ok?'去微信里粘贴发出去。粘贴不出来的话，长按下面的字全选复制。':'这里不让自动复制。长按下面的字，选「全选」再点「拷贝」，去微信粘贴。'}),ta,b])]));
 document.addEventListener('keydown',k);
 if(ok)b.focus();else{ta.addEventListener('focus',function(){ta.setSelectionRange(0,t.length)});ta.focus()}}

/* ---------- 发到自己的服务器：没有口令或连不上，就只用复制 ---------- */
var busy=false,codeBad=false;
function getCode(){return API?rd(CODE):null}
function device(){var d=rd(DEV);if(!d||!/^[a-z0-9]{12,32}$/.test(d)){d='';var a=new Uint8Array(12);(window.crypto||window.msCrypto).getRandomValues(a);for(var i=0;i<12;i++)d+=(a[i]%36).toString(36);wr(DEV,d)}return d}
function call(m,path,body){return new Promise(function(ok,no){var c=window.AbortController?new AbortController():null,t=setTimeout(function(){no(new Error('timeout'));c&&c.abort()},9000);
 var h={Authorization:'Bearer '+getCode()};if(body)h['Content-Type']='application/json';
 fetch(API+path,{method:m,headers:h,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:c?c.signal:undefined}).then(function(r){clearTimeout(t);ok(r)},function(e){clearTimeout(t);no(e)})})}
/* 每次发的都是当天的整张单子，服务器按「日期+这台手机」只留一份，重发不会变成两单 */
function pack(k,r){return{day:k,device:device(),rev:r.rev,meal:r.meal,items:r.items.map(function(x){return{id:x.i,name:x.n,note:noteOf(x)}}),more:r.more.trim(),memo:r.memo.trim()}}
function push(k){var r=db.days[k],o=r&&r.out;if(!o)return Promise.resolve(true);
 return call('PUT','/v1/orders',o).then(function(q){
  if(q.ok){r=db.days[k];codeBad=false;if(r){r.sent=Math.max(r.sent,o.rev);r.at=Date.now();if(r.out&&r.out.rev<=o.rev)r.out=null;save()}return true}
  codeBad=q.status===401||q.status===403;if(codeBad&&window.SpaceDoor)SpaceDoor.recheck();return false},function(){return false})}
function sendOrder(){var r=rec(),k=today;if(busy||!(has(r)||r.sent&&r.sent<r.rev))return;r.out=pack(k,r);save();busy=true;slipFoot();
 push(k).then(function(ok){busy=false;if(current()==='slip')slipFoot();if(ok)toast('发出去了');else if(current()==='slip')toast(codeBad?'链接失效了，先复制用微信发':'没连上，菜都记着')})}
var flushing=false;
function flush(){if(flushing||busy||!getCode())return;var ks=Object.keys(db.days).filter(function(k){return db.days[k].out});if(!ks.length)return;flushing=true;
 ks.reduce(function(p,k){return p.then(function(go){return go&&push(k)})},Promise.resolve(true)).then(function(ok){flushing=false;if(ok)toast('刚才没发出去的，补发好了');if(current()==='slip')slipFoot()})}
function takeCode(){var m=/^#k=([A-Za-z0-9_-]{20,100})$/.exec(location.hash);if(!m)return;
 var was=getCode();wr(CODE,m[1]);history.replaceState(null,'',location.pathname+location.search);codeBad=false;
 if(!API)return;toast('记住了，点完按「发出去」就行');
 call('GET','/v1/check').then(function(r){if(r.status===401||r.status===403){if(was&&was!==m[1])wr(CODE,was);else{rm(CODE);if(window.SpaceDoor)SpaceDoor.recheck()}toast('这个链接不对或者失效了，要换个新的');if(current()==='slip')slipFoot()}},function(){})}

/* ---------- 以前点的 ---------- */
function showPast(){var v=$('#v-past');v.textContent='';
 var ks=Object.keys(db.days).filter(function(k){return k<today&&has(db.days[k])}).sort().reverse();
 var box=el('div',{'class':'past'},ks.map(function(k){var r=db.days[k];return el('article',{'class':'day'},[el('h2',{text:nice(k)+(r.meal?' '+r.meal:'')})].concat(
  r.items.map(function(x){var n=noteOf(x);return el('p',{text:x.n+(n?'（'+n+'）':'')})}),
  [r.more.trim()?el('p',{text:'还想吃：'+r.more.trim()}):null,r.memo.trim()?el('p',{text:'备注：'+r.memo.trim()}):null,
  r.items.some(function(x){return by[x.i]})?el('button',{type:'button',text:'今天再点一遍',on:{click:function(){var t=rec();r.items.forEach(function(x){if(by[x.i]&&!find(x.i)&&t.items.length<40)t.items.push({i:x.i,n:by[x.i].n,c:x.c.slice(),x:x.x})});touch();paint();location.hash='slip'}}}):null]))}));
 if(!ks.length)box=el('div',{'class':'empty'},[el('p',{text:'还没有以前的菜单。今天点的，明天就能在这里看到。'})]);
 v.appendChild(el('div',{style:'padding:calc(var(--st) + 4px) 16px 0'},[head('返回'),el('h1',{tabindex:-1,style:'font:400 32px/1.2 var(--hand)',text:'以前点的'})]));
 v.appendChild(el('div',{'class':'scroll'},[box]))}

/* ---------- 换页 ---------- */
var depth=0,keep=0,was='';
function current(){var h=location.hash.replace(/^#/,'');if(h==='slip'||h==='past')return h;var m=/^dish\/([a-z-]+)$/.exec(h);return m&&by[m[1]]?'dish':'list'}
function goBack(toList){if(toList===true||depth<=0){history.replaceState(null,'',location.pathname+location.search);depth=0;route()}else history.back()}
function route(){var w=current();if(was==='list')keep=list.scrollTop;
 $('#pop').textContent='';
 if(w==='dish')showDish(location.hash.slice(6));else if(w==='slip'){if(was!=='slip')open='';showSlip()}else if(w==='past')showPast();
 ['list','dish','slip','past'].forEach(function(n){$('#v-'+n).hidden=n!==w});
 if(w==='slip')[].forEach.call(document.querySelectorAll('#v-slip textarea'),function(t){t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,150)+'px'});
 if(w==='list'){list.scrollTop=keep;paint();spy()}
 document.title={list:'菜谱',slip:'点菜单',past:'以前点的'}[w]||by[location.hash.slice(6)].n;
 if(was&&was!==w){var h=$('#v-'+w+' h1');h&&h.focus({preventScroll:true})}
 was=w}
var lastLen=history.length;
addEventListener('hashchange',function(){if(/^#k=/.test(location.hash)){takeCode();route();return}
 var n=history.state&&history.state.d;if(typeof n==='number')depth=n;else{depth++;try{history.replaceState({d:depth},'')}catch(e){}}route()});

/* 过了零点换新的一天；别的标签页改了也跟上 */
function wake(){var k=dayKey();if(k!==today){var old=db.days[today],had=old&&has(old);today=k;load();paint();if(current()!=='list'&&current()!=='dish')route();if(had)toast('新的一天了，昨天的在「以前点的」里')}flush()}
addEventListener('storage',function(e){if(e.key===KEY){load();var a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName))return;paint();if(current()==='slip')showSlip()}});
addEventListener('pageshow',function(e){if(e.persisted){load();route()}wake()});
addEventListener('online',flush);
addEventListener('space-in',function(){codeBad=false;if(current()==='slip')slipFoot();flush()});
document.addEventListener('visibilitychange',function(){if(!document.hidden)wake()});
setInterval(wake,30000);

load();takeCode();try{if(!history.state)history.replaceState({d:0},'');else depth=history.state.d||0}catch(e){}
paint();route();flush();
})();
