// 点菜页单独走一遍：点菜、写要求、复制，每道菜的做法都打开。看打印出来的有没有 ERR、BAD
const {JSDOM}=require('jsdom'),fs=require('fs');const h=fs.readFileSync(__dirname+'/../../../menu/index.html','utf8').replace('<script src="../config.js"></script>','<script>window.SPACE_API="https://x.test"</script>');
const {VirtualConsole}=require('jsdom');const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message.slice(0,300)));
const d=new JSDOM(h,{url:'https://site.test/a/menu/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc});const w=d.window,$=s=>w.document.querySelector(s);
const wait=t=>new Promise(r=>setTimeout(r,t));
(async()=>{w.document.execCommand=()=>true;
$('.add[data-id=mapo-doufu]').click();$('.add[data-id=mifan]').click();console.log($('#stub').textContent);
w.location.hash='slip';await wait(50);console.log($('#v-slip').textContent);
$('.ln .tx').click();[...w.document.querySelectorAll('.ed .chips button')].find(b=>b.textContent=='少辣').click();
const i=$('.ed input');i.value='<b>豆腐多点</b>';i.dispatchEvent(new w.Event('input'));
[...w.document.querySelectorAll('.meal button')][2].click();
$('.slipfoot .pill').click();await wait(20);console.log($('#pop textarea').value);
for(const x of w.eval('DISHES')){w.location.hash='dish/'+x.i;await wait(5);if($('#v-dish h1').textContent!==x.n||w.document.querySelectorAll('.steps li').length!==x.s.length)console.log('BAD',x.i)}
console.log($('.taste').textContent);console.log(w.localStorage.getItem('space.menu.v1'));process.exit()})();
