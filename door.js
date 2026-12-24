/* 标题的手写体：LXGW Marker Gothic 的子集，改名 Door Hand。Copyright 2024 The LXGW Marker Gothic Project Authors，SIL Open Font License 1.1，见 licenses/ */
/* 进门密码：没进过门的浏览器先看到一扇门，输对一次就记住。
   密码由服务器核对，不在这个文件里，也不在仓库里。服务器没设密码、或者还是旧版，就跟没有这个文件一样。
   只挡没拿到密码的人随手打开；页面和菜谱本来就在公开仓库里，这里不是保险箱。 */
(function(){
'use strict';
var API=(typeof window.SPACE_API==='string'&&/^https?:\/\//.test(window.SPACE_API))?window.SPACE_API.replace(/\/+$/,''):'';
var CODE='space.menu.code',SEEN='space.door',root=document.documentElement,box=null,slow=0;
function rd(k){try{return localStorage.getItem(k)}catch(e){return null}}
function wr(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
function ask(m,p,o,ms){return new Promise(function(ok,no){var c=window.AbortController?new AbortController():null,t=setTimeout(function(){no(new Error('timeout'));c&&c.abort()},ms);
 o.method=m;o.cache='no-store';o.credentials='omit';o.referrerPolicy='no-referrer';if(c)o.signal=c.signal;
 fetch(API+p,o).then(function(r){clearTimeout(t);ok(r)},function(e){clearTimeout(t);no(e)})})}
/* 有没有设密码：true / false；连不上就报错 */
function locked(){return ask('GET','/v1/door',{},6000).then(function(r){
 if(r.status===404)return false;if(!r.ok)throw new Error('busy');return r.json().then(function(j){return!!j.on})})}
function hide(on){root.classList.toggle('door-shut',on)}
function open(){hide(false);if(box){box.remove();box=null}}

var css='.door-shut{background:#2b2452!important}.door-shut body{visibility:hidden!important}'+
'@font-face{font-family:"Door Hand";src:url(data:font/woff2;base64,d09GMgABAAAAAARIAAoAAAAACZAAAAP+AAEAQgAAAAAAAAAAAAAAAAAAAAAAAAAABmAATAqLIIkUATYCJAMoCxYABCAFgzoHIBu7B0geBW5zg6HR1iX1E58edzzP2vD980A5jILVKN3SlC4YjdnURl9rC21VH3ove5OkmklBp/YJyWbrOUj4qnLnP8AH17xlah7+94pmGWkb28AHNqGcOGa6aJBNI3HIE6q26MIKkAEOfBhVoAOJQvl7en0xfPyldickL6+FZyuo4jqyEBZAmS2YAexZ19SAM4mAAgsU6Fjju3GcZToewOeF2PQ/E9SZJAAgAPkn/AALESAQQQAjJOQDI6whQELAdX0kWfBw2Yv//2Hks/9fbi2YiYFrb18IwFENIyZgA7kOKDVQoCp0PSQPFIGWWFRJ8rNZuzpKXbtkF2wBSCVltJMkl5xjXGNUoP1rYJdzTaYt9S3PHCCT6OwGFUpvw2BzGnHbe7fZ1r0+Hn0WfxGMkjlYDlBSMMZIhcqs1EtmZsvMpRitklYqKUVVGJhIdRWRwczFJEFXigwrubZsUkd18eOd20tUymBqUe1iGMEMjDBCayMFNTT1RB8K1qDy1+padKGGjtlwDGgkk7mT1UgJlfCL8UEAgYDWwfZghKIyb6z2VzVdg45QyMaVMZxQQeVr9PACHZbIm6rACOqFEj8UaJp2W9U0rdchXsHpHJ8Uenzj/eiJQ0uL+4hDLVyWZg0cP7Jbf71dSP8uwbv2R3mzrGhMCfo7tfgRj98vzw9Thp0Xlf2/z/mbjQx6VSuG+dnbxQSoswJzvqcl3hzVemSv8z2UR5/DpQHlxo6crduUjcqm9Zs7OPaJWj+8VC8FlaD7qZpz79f5vwL+HdsXRlxID1sa3qG69fBRAlWWdqlrOXTwlDGFgUV+1UOO1vG6CcqEpmHKsHpev4G0v/Ptcmc7FyYotaai9/bSA/JNn/cr2oumbCQ3s/ftrPSs3+/71Ce2KDqprI7XHdlebZ92k/8CjN3C5j18z7MV/MZsmT/5iojoSjlwbCVbGJ1xqdKW/wFo+9YlqiX3Nm+K3Tu5LZ+M1n9ubzJy+Wl72mPOV/CfF70WV9uE3Z0yg8/44sMv8+FXiwCEb1f4eW0ZW2uf/dVaFF8A+HXk89qdE9/TouNiKwADhI3sn5OxoQ4nZ3ccBIWwgYxcEm5DfWVzSOZNwt+QTXZ45mLcgO5EIJIN4AvoEwlcPIgC7NBQKkKlEidawMuLaIkg/+uwQ2r84Le2cbUzNTZxgJzsnNxQwcQQSqgIK0NJXTtzQzsobO1gYqoPZeyszQz1HSCv4wLBWnj2EIGhOtiMqDz4UjM2XeQ66uE2qtaWgGrhAgrOUpLopSKnG1pS3kZXX4UiwrUykBvxjB0tNoJLqr2pfX0FOXDs7BzbuaYCyzNTZn6XZ2hldJzmYEGEOerZG+IeaxkToaD3+nMCAA==) format("woff2")}'+
'#door{position:fixed;inset:0;z-index:2147483647;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:manipulation;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top) + 20px) 24px calc(env(safe-area-inset-bottom) + 20px);background:linear-gradient(#2b2452,#4b437d);color:#fff;font:16px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;text-align:center;-webkit-text-size-adjust:100%;transition:opacity .3s}'+
'#door *{box-sizing:border-box}#door svg{display:block;flex:none;width:auto;height:clamp(170px,40vh,330px);margin-top:auto;overflow:visible}'+
'#door form{width:100%;max-width:300px;margin:18px 0 auto}'+
'#door label{display:block;margin:0 0 12px;font:400 30px/1.2 "Door Hand","PingFang SC",sans-serif;letter-spacing:.04em}'+
'#door input{display:block;width:100%;height:52px;margin:0;padding:0 14px;border:0;border-radius:6px;background:#fff;color:#35264a;font:18px/52px -apple-system,"PingFang SC",sans-serif;text-align:center;-webkit-appearance:none;appearance:none;-webkit-user-select:text;user-select:text;outline:0}'+
'#door button{display:block;width:100%;height:52px;margin:12px 0 0;padding:0;border:0;border-radius:26px;background:#ffc53d;color:#35264a;font:600 18px/1 -apple-system,"PingFang SC",sans-serif;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}'+
'#door button:active{background:#f0b21f}#door button:disabled{opacity:.65}'+
'#door input:focus-visible,#door button:focus-visible{outline:3px solid #ffc53d;outline-offset:3px}'+
'#door p{min-height:48px;margin:12px 0 0;color:#ffd9cf}'+
'#door .leaf{transform-box:fill-box;transform-origin:0 50%;transition:transform .45s ease-in}#door.in .leaf{transform:perspective(600px) rotateY(-78deg)}#door.gone{opacity:0}'+
'@media(prefers-reduced-motion:reduce){#door,#door .leaf{transition:none}}';
var scallop='';for(var i=0;i<7;i++)scallop+='<path d="M'+(i*30+5)+' 34h30v8a15 15 0 0 1-30 0z" fill="'+(i%2?'#fff':'#d93a2e')+'"/>';
var art='<svg viewBox="0 0 220 270" aria-hidden="true"><path d="M26 34h168v222H26z" fill="#cfe7de"/><path d="M46 60h128v196H46z" fill="#fff"/><path d="M54 68h112v188H54z" fill="#ffdf8a"/>'+
'<g class="leaf"><path d="M54 68h112v188H54z" fill="#2f7f4f"/><path d="M70 164h80v76H70z" fill="#3b9160"/><path d="M76 148v-28a34 34 0 0 1 68 0v28z" fill="#ffc53d"/><path d="M110 86v62M76 122h68" stroke="#2f7f4f" stroke-width="6"/><circle cx="152" cy="168" r="6" fill="#ffc53d"/><path d="M150 176h4l2 11h-8z" fill="#35264a"/></g>'+
'<path d="M20 8h180l15 28H5z" fill="#d93a2e"/>'+scallop+'<path d="M34 256h152l12 14H22z" fill="#b5713f"/></svg>';

function gate(msg){
 hide(true);if(box){if(msg)say(msg);return}
 box=document.createElement('div');box.id='door';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','进门密码');
 /* 不用 type=password：iPhone 在那种框里打不了中文 */
 box.innerHTML=art+'<form><label for="door-w">进门密码</label><input id="door-w" type="text" name="door" maxlength="80" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="submit">进门</button><p role="status"></p></form>';
 ['touchstart','touchmove','touchend','pointerdown','pointerup','mousedown','click','keydown','keyup','keypress'].forEach(function(n){box.addEventListener(n,function(e){e.stopPropagation()})});
 box.querySelector('form').addEventListener('submit',function(e){e.preventDefault();knock()});
 root.appendChild(box);if(msg)say(msg)}
function say(t){box.querySelector('p').textContent=t}
function knock(){var w=box.querySelector('input'),b=box.querySelector('button'),v=w.value.trim();if(b.disabled)return;
 if(!v){say('先输密码');w.focus();return}
 b.disabled=true;b.textContent='正在开门…';say('');
 function back(t){b.disabled=false;b.textContent='进门';say(t)}
 ask('POST','/v1/door',{headers:{'Content-Type':'application/json'},body:JSON.stringify({password:v})},12000).then(function(r){
  if(r.status===403){back('密码不对，再试一次。');w.focus();w.select();return}
  if(r.status===429){back('试的次数太多了，过十分钟再来。');return}
  if(r.status===409||r.status===404){wr(SEEN,'off');open();return}
  if(!r.ok){back('服务器出了点问题，过一会儿再试。');return}
  return r.json().then(function(j){if(!/^[A-Za-z0-9_-]{20,100}$/.test(j.code))throw new Error('bad');
   wr(CODE,j.code);wr(SEEN,'on');w.blur();var still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,d=box;d.classList.add('in');
   setTimeout(function(){hide(false);d.classList.add('gone');try{window.dispatchEvent(new Event('space-in'))}catch(e){}setTimeout(open,still?0:300)},still?0:430)})
 }).catch(function(){back('连不上服务器，检查一下网络再试。')})}

/* 没有口令：看服务器设没设密码。以前见过没设的先照常打开，边开边问；见过设了的先关着门 */
function visit(){var seen=rd(SEEN);
 if(seen==='on')gate();else if(seen!=='off'){hide(true);slow=setTimeout(function(){hide(false)},5000)}
 locked().then(function(on){clearTimeout(slow);wr(SEEN,on?'on':'off');on?gate():open()},
  function(){clearTimeout(slow);if(seen!=='on')open()})}
/* 有口令就是进过门：先打开，再悄悄看口令还算不算数。连不上就当算数 */
function known(){ask('GET','/v1/check',{headers:{Authorization:'Bearer '+rd(CODE)}},9000).then(function(r){if(r.status===401)recheck()},function(){})}
function recheck(){return locked().then(function(on){wr(SEEN,on?'on':'off');if(on){wr(CODE,null);gate('密码换过了，要再输一次。')}},function(){})}

if(!API||!window.fetch||!window.Promise)return;
var st=document.createElement('style');st.textContent=css;(document.head||root).appendChild(st);
window.SpaceDoor={recheck:recheck};
if(rd(CODE))known();
else if(!(/\/menu\//.test(location.pathname)&&/^#k=[A-Za-z0-9_-]{20,100}$/.test(location.hash)))visit();   /* 用点菜链接打开的，不问密码 */
})();
