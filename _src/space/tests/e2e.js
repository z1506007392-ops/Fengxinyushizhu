// 页面 + 真后端（本机）一起跑
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),{spawn,execFileSync}=require('child_process'),assert=require('assert'),{Path2D}=require('@napi-rs/canvas');
const R=require('path').join(__dirname,'../../../'),T=fs.mkdtempSync(require('path').join(require('os').tmpdir(),'e2e-')),P=18999,API='http://127.0.0.1:'+P,env={...process.env,DIANCAI_CONFIG:T+'/c.json'};
fs.writeFileSync(T+'/c.json',JSON.stringify({db:T+'/o.db',backups:T+'/b',port:P,site:'https://site.test',origins:['https://site.test'],rate_per_minute:500}));
const links=execFileSync('python3',['-I',R+'server/diancai.py','init'],{env}).toString(),W=/menu\/(#k=\S+)/.exec(links)[1],V=/orders\/(#k=\S+)/.exec(links)[1];
let srv;const up=()=>new Promise(r=>{srv=spawn('python3',['-I',R+'server/diancai.py','serve'],{env});srv.stdout.once('data',r);srv.stderr.pipe(process.stderr)}),down=()=>new Promise(r=>{srv.once('exit',r);srv.kill()});
const nap=t=>new Promise(r=>setTimeout(r,t));let flying=0,pageErr=0;
// 至少等 t 毫秒，再等到发出去的请求都有了回音；机器慢的时候就多等一会儿，最多 20 秒
const wait=async t=>{await nap(t);const t0=Date.now();for(let quiet=0;quiet<3;){quiet=flying?0:quiet+1;if(Date.now()-t0>2e4)throw Error('请求 20 秒没回音');await nap(10)}};let hits=0,drop=0,oldsrv=false;const DOOR=fs.readFileSync(R+'door.js','utf8');
function open(page,hash,store,sec=true){const vc=new VirtualConsole();vc.on('jsdomError',e=>pageErr++||console.log('PAGE ERR',e.message.slice(0,200)));
 const h=fs.readFileSync(R+page+'/index.html','utf8').replace(/<script src="(\.\.\/)?config.js"><\/script>/,`<script>window.SPACE_API="${API}"</script>`).replace(/<script src="(\.\.\/)?door.js"><\/script>/,()=>'<script>'+DOOR+'</script>');
 const d=new JSDOM(h,{url:'https://site.test/x/'+page+'/'+hash,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.Path2D=Path2D;for(const k in store||{})w.localStorage.setItem(k,store[k]);
  w.fetch=async(u,o)=>{hits++;if(oldsrv&&/door/.test(u))u+='-none';flying++;let r;try{r=await fetch(u,{method:o.method,headers:{...o.headers,Origin:'https://site.test'},body:o.body});const b=await r.arrayBuffer();r=new Response(r.status===204?null:b,{status:r.status,headers:r.headers})}finally{setTimeout(()=>flying--)}if(drop){drop--;throw new TypeError('lost reply')}return r};w.scrollTo=()=>{};w.document.execCommand=()=>true}});
 const w=d.window;return{w,$:s=>w.document.querySelector(s),dump:()=>({...w.localStorage}),store:()=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k)}return o}}}
(async()=>{await up();
 let m=open('menu',W);await wait(300);assert.equal(m.w.location.hash,'','口令已从地址栏清掉');assert(m.$('#toast').textContent.includes('记住了'));
 m.$('.add[data-id=mapo-doufu]').click();m.$('.add[data-id=mifan]').click();m.w.location.hash='slip';await wait(60);
 m.$('.ln .tx').click();const i=m.$('.ed input');i.value='<img src=x onerror=alert(1)>';i.dispatchEvent(new m.w.Event('input'));
 const send=()=>[...m.w.document.querySelectorAll('.slipfoot button')].find(b=>/发出去|正在发/.test(b.textContent));
 send().click();assert.equal(send().textContent,'正在发…');await wait(250);assert(/发出去了/.test(m.$('.state').textContent),m.$('.state').textContent);console.log('1 发单 OK');
 let o=open('orders',V);await wait(300);assert.equal(o.w.location.hash,'');assert.equal(o.w.document.querySelectorAll('.day').length,1);assert.equal(o.w.document.querySelectorAll('#list img').length,0);assert(o.$('.tx small').textContent.includes('<img'));console.log('2 查看、转义 OK:',o.$('.day').textContent);
 // 收到了但回信丢了 -> 补发不重复
 m.$('.add[data-id=fanqie-chaodan]').click();m.w.location.hash='';await wait(30);m.w.location.hash='slip';await wait(60);assert(/改过了/.test(m.$('.state').textContent));drop=1;send().click();await wait(250);assert(/没连上/.test(m.$('.state').textContent));
 m.w.dispatchEvent(new m.w.Event('online'));await wait(250);assert(/发出去了/.test(m.$('.state').textContent));o.$('#again').click();await wait(250);assert.equal(o.w.document.querySelectorAll('.day').length,1);assert.equal(o.w.document.querySelectorAll('.day li').length,3);console.log('3 重发不重复 OK');
 // 服务器停了
 await down();m.$('.add[data-id=pai-huanggua]').click();m.w.location.hash='';await wait(30);m.w.location.hash='slip';await wait(60);send().click();await wait(300);assert(/没连上/.test(m.$('.state').textContent));assert.equal(m.w.document.querySelectorAll('.lines li').length,4);
 [...m.w.document.querySelectorAll('.slipfoot button')].find(b=>/复制/.test(b.textContent)).click();await wait(20);assert(m.$('#pop textarea').value.includes('拍黄瓜'));o.$('#again').click();await wait(200);assert(/连不上/.test(o.$('#state').textContent));assert.equal(o.w.document.querySelectorAll('.day').length,1);console.log('4 停机：不丢菜、能复制 OK');
 // 关掉页面再开，自动补发
 const st=m.store();m.w.close();await up();m=open('menu','',st);await wait(400);assert(/补发好了/.test(m.$('#toast').textContent),m.$('#toast').textContent);o.$('#again').click();await wait(250);assert.equal(o.w.document.querySelectorAll('.day li').length,4);console.log('5 重开自动补发 OK');
 // 换口令
 execFileSync('python3',['-I',R+'server/diancai.py','new-code','write'],{env});await down();await up();m.w.location.hash='slip';await wait(60);[...m.w.document.querySelectorAll('.meal button')][0].click();send().click();await wait(250);assert(/失效/.test(m.$('.state').textContent));console.log('6 旧口令失效有提示 OK');
 let bad=open('menu','#k='+'z'.repeat(32));await wait(250);assert(/不对/.test(bad.$('#toast').textContent));assert(!bad.store()['space.menu.code']);
 let x=open('orders',W);await wait(250);assert(/口令不对/.test(x.$('#state').textContent));assert(!x.$('#gate').hidden);console.log('7 错口令 OK');
 // 没有口令 = 只有复制
 let n=open('menu','');n.$('.add[data-id=mifan]').click();n.w.location.hash='slip';await wait(60);const a=hits;assert.equal([...n.w.document.querySelectorAll('.slipfoot button')].map(b=>b.textContent).join(),'复制菜单');assert.equal(hits-a,0);console.log('8 没口令只复制、不联网 OK');
 // 新的一天
 const s2=n.store(),j=JSON.parse(s2['space.menu.v1']),k=Object.keys(j.days)[0];j.days['2026-01-02']=j.days[k];delete j.days[k];j.days['2026-01-03']={items:'坏的'};s2['space.menu.v1']=JSON.stringify(j);let q=open('menu','#past',s2);await wait(60);assert.equal(q.w.document.querySelectorAll('.day').length,1);assert(q.$('#stub').textContent.includes('还没点菜'));q.$('.day button').click();await wait(60);assert(q.$('.lines').textContent.includes('白米饭'));console.log('9 隔天清空、旧单还在、再点一遍 OK');
 let br=open('menu','',{'space.menu.v1':'{oops'});assert(br.$('.row'));console.log('10 存坏了也能打开 OK');
 // 全拿掉也能说一声；邮件卡住时查看页有提示
 const nv=execFileSync('python3',['-I',R+'server/diancai.py','new-code','write'],{env}).toString();await down();await up();m.w.close();m=open('menu',/menu\/(#k=\S+)/.exec(nv)[1]);await wait(250);
 m.$('.add[data-id=mifan]').click();m.w.location.hash='slip';await wait(60);send().click();await wait(250);m.$('.rm').click();await wait(60);const db=[...m.w.document.querySelectorAll('.slipfoot button')][0];assert.equal(db.textContent,'发「今天不点了」');assert(!db.disabled);db.click();await wait(250);assert(/发出去了/.test(m.$('.state').textContent));assert([...m.w.document.querySelectorAll('.slipfoot button')][0].disabled);
 execFileSync('python3',['-c',"import sqlite3,sys;d=sqlite3.connect(sys.argv[1]);d.execute(\"INSERT OR REPLACE INTO mail(day,device,due,since,error) VALUES('2026-01-01','x',9e15,9e15,'domain')\");d.commit()",T+'/o.db']);
 o.$('#again').click();await wait(250);assert(o.$('#list').textContent.includes('改成不点了'));assert(/域名还没验证好/.test(o.$('#state').textContent));console.log('11 不点了、邮件卡住提示 OK');
 // 进门密码
 const pw=(w,rot)=>execFileSync('python3',['-c',`import sys,importlib.util as u;s=u.spec_from_file_location('d',sys.argv[1]);d=u.module_from_spec(s);s.loader.exec_module(d);d.save_private(d.DOOR_CONFIG,{'salt':'ab'*16,'hash':d.stretch(sys.argv[2],'ab'*16),'pass':sys.argv[3]})`,R+'server/diancai.py',w,rot],{env});
 const shut=p=>p.w.document.documentElement.classList.contains('door-shut'),gate=p=>p.$('#door'),type=async(p,v)=>{p.$('#door input').value=v;p.$('#door button').click();const t0=Date.now();while(gate(p)&&(p.$('#door button').disabled||!p.$('#door p').textContent)){if(Date.now()-t0>2e4)throw Error('门 20 秒没反应');await nap(20)}};
 const PAGES=['.','games','menu','snack','juice','sew','tiles'];
 for(const g of PAGES){const p=open(g,'');await wait(150);assert(!shut(p)&&!gate(p),g);assert.equal(p.store()['space.door'],'off');p.w.close()}console.log('12 没设密码：七个页面照常开 OK');
 oldsrv=true;{const p=open('.','');await wait(150);assert(!shut(p)&&!gate(p));p.w.close()}oldsrv=false;console.log('13 旧版服务器：照常开 OK');
 pw('五月的西瓜','P'.repeat(32));
 for(const g of PAGES){const p=open(g,'');assert(shut(p),g);await wait(150);assert(shut(p)&&gate(p),g);p.w.close()}
 {const p=open('.','',{'space.door':'off'});assert(!shut(p));await wait(150);assert(gate(p)&&shut(p));p.w.close()}
 {const p=open('orders','#k='+'P'.repeat(32));await wait(250);assert(!gate(p));assert(/点菜用的|看菜单要用/.test(p.$('#state').textContent),p.$('#state').textContent);p.w.close()}
 console.log('14 设了密码：七个页面都先看到门；进门的口令看不了点菜记录 OK');
 let dr=open('menu','');await wait(150);await type(dr,'');assert(/先输/.test(dr.$('#door p').textContent));await type(dr,'不对的密码');assert(/不对/.test(dr.$('#door p').textContent)&&shut(dr));await type(dr,' 五月的 西瓜');assert(!gate(dr)&&!shut(dr));
 dr.$('.add[data-id=mifan]').click();dr.w.location.hash='slip';await wait(60);[...dr.w.document.querySelectorAll('.slipfoot button')].find(b=>b.textContent==='发出去').click();await wait(250);assert(/发出去了/.test(dr.$('.state').textContent));console.log('15 输错有提示；输对直接能发 OK');
 const ds=dr.store();assert(!Object.values(ds).some(v=>v.includes('西瓜')));
 {const p=open('snack','',ds);assert(!shut(p));await wait(150);assert(!gate(p));p.w.close()}
 const nl=/menu\/(#k=\S+)/.exec(execFileSync('python3',['-I',R+'server/diancai.py','new-code','write'],{env}).toString())[1];await down();await up();
 {const p=open('menu',nl);assert(!shut(p));await wait(250);assert(!gate(p));p.w.close();const q=open('.','',p.store());assert(!shut(q));await wait(150);assert(!gate(q));q.w.close()}
 {const p=open('.','',ds);await wait(150);assert(!gate(p));p.w.close()}
 {const p=open('menu','#k='+'z'.repeat(32));await wait(300);assert(gate(p)&&shut(p));p.w.close()}
 {const p=open('menu','#k='+'z'.repeat(32),ds);await wait(300);assert(!gate(p));assert.equal(p.store()['space.menu.code'],ds['space.menu.code']);p.w.close()}
 console.log('16 点菜链接不问密码；错链接要密码；换点菜链接不影响输过密码的 OK');
 await down();{const p=open('games','',ds);await wait(150);assert(!gate(p)&&!shut(p));p.w.close();const q=open('.','',{'space.door':'on'});await wait(150);assert(gate(q));await type(q,'五月的西瓜');assert(/连不上/.test(q.$('#door p').textContent));q.w.close();const z=open('.','');await wait(150);assert(!gate(z)&&!shut(z));z.w.close()}await up();console.log('17 服务器停了：进过门的照样用 OK');
 pw('换成别的了','Q'.repeat(32));{const p=open('menu','#slip',ds);assert(!shut(p));await wait(300);assert(gate(p)&&/换过/.test(p.$('#door p').textContent));await type(p,'换成别的了');assert(!gate(p));assert(p.$('.slipfoot').textContent.includes('发出去'));p.w.close()}console.log('18 换了密码要重输，菜还在 OK');
 await down();fs.rmSync(T,{recursive:true});assert.equal(pageErr,0,'页面脚本报错');process.exit(0)})().catch(e=>{console.error('FAIL',e.message);srv&&srv.kill();process.exit(1)});
