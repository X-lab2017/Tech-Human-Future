/* A local stamp book shared by the programme and its six galleries. */
(()=>{
'use strict';
const halls=[
 ['stars','星图','从一个词开始','#345989'],['soundprint','声纹','读懂节目数据','#bb4a2b'],
 ['library','书房','翻阅节目荐书','#835325'],['quotes','金句馆','收藏一句话','#a33626'],
 ['map','人生地图','到一座城听故事','#126858'],['lab','实验室','探索词频与话题','#266782']
];
const path=location.pathname.split('/').pop().split('.')[0];
const here=halls.findIndex(h=>h[0]===path),home=!path||path==='index';
const passport=document.getElementById('passport'),key='thf.museum.v1';
let seen=new Set(),kept=true;
function read(){
 if(!kept)return;
 let raw;
 try{raw=localStorage.getItem(key)}catch{kept=false;return}
 let items;
 try{items=JSON.parse(raw)}catch{}
 seen=new Set(Array.isArray(items)?items.filter(i=>Number.isInteger(i)&&i>=0&&i<halls.length):[]);
}
function save(){
 try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{kept=false}
}
// Only a fresh visit can add a stamp. A stale tab must not undo a clear.
read();
if(here>=0&&!seen.has(here)){seen.add(here);save()}

const host=document.createElement('div');host.style.display='contents';document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box}
dialog{color-scheme:light;width:min(94vw,584px);max-height:89vh;max-height:89dvh;overflow:auto;overscroll-behavior:contain;position:fixed;inset:0;margin:auto;padding:clamp(17px,4vw,30px);color:#153935;background:#fcf6e9;border:1px solid #d8cebc;border-radius:14px;font:15px/1.55 "PingFang SC","Microsoft Yahei",sans-serif;text-align:left;box-shadow:0 18px 85px #0004}
dialog::backdrop{background:#07171f99;backdrop-filter:blur(5px)}
a,button{color:inherit;cursor:pointer;text-decoration:none}button{border:0;background:none;font:inherit;padding:0}button:hover:not(:disabled),a:hover{color:#aa3923}button:disabled{cursor:default;color:#747971}button:focus-visible,a:focus-visible{outline:2px solid #ad3d21;outline-offset:2px}
h2{font:700 25px "Songti SC","Noto Serif CJK SC",serif;margin:0}small{font-size:13px;line-height:1.6;color:#58635d}
.hd,.row,.ft,.status{display:flex;align-items:center;justify-content:space-between;gap:6px 14px;flex-wrap:wrap}
.hd{font-size:13px;color:#a83620;margin-bottom:8px}.hd button{font-size:24px;width:38px;height:38px;line-height:1;border-radius:50%;border:1px solid #d8cebc}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:16px 0}
section a{display:flex;align-items:center;gap:11px;padding:13px 10px;border:1px solid #d8cebc;border-radius:9px}section a:hover,section a[aria-current]{background:#f4ebd8}
section b{display:grid;place-items:center;height:42px;width:42px;border-radius:50%;font:italic 20px Georgia,serif;color:#746b59;border:1px dashed;flex:none}
section .ok b{background:var(--c);color:#fff7d6;transform:rotate(-9deg);border:3px double #fcf7e9}
section strong{font-size:16px;display:block}section small{display:block}
.ft{border-top:1px solid #d8cebc;padding-top:8px;justify-content:flex-start;gap:0 22px;font-size:14px;color:#14534d}
.ft a{padding:7px 0}.ft a:first-child{color:#ab3922}
#return{display:block;margin-top:6px;color:#146451}#return:empty{display:none}
.status{margin-top:10px;font-size:13px}.status button{padding:7px 0;text-decoration:underline;text-underline-offset:3px}
#trophy{border-left:2px solid #b34829;padding-left:12px;margin:0 0 15px;font-size:14px}#trophy a{color:#a83620}
@media(max-width:515px){section a{display:grid;gap:7px;padding:10px}section strong{font-size:15px}section b{height:34px;width:34px;font-size:17px}.ft{gap:0 18px}.status small,section small{font-size:12px}}
</style>
<dialog aria-labelledby="museumHead">
 <div class="hd"><a href="index.html">← 后互联网时代的乱弹</a><button aria-label="合上参观手册" autofocus>×</button></div>
 <div class="row"><h2 id="museumHead">参观手册</h2><small id="count" role="status"></small></div>
 <section aria-label="六座展馆"></section>
 <p id="trophy" hidden>六枚印章已集齐。<a href="listen.html?ep=44&amp;t=2830">回听第 44 期，知识网络的设想</a></p>
 <nav class="ft" aria-label="更多去处">
  <a href="five.html">五周年特展</a><a href="index.html#archive">往期节目</a><a href="index.html#guides">主题听单</a><a href="listen.html">全文搜索</a><a href="community.html">听友共建</a><a href="stats.html">来访与隐私</a>
 </nav>
 <a id="return"></a>
 <div class="status"><small id="privacy"></small><button id="clear">清空印章</button></div>
</dialog>`;
const $=s=>root.querySelector(s),dlg=$('dialog'),clear=$('#clear');
$('section').innerHTML=halls.map(([id,title,detail,c],i)=>
 '<a href="'+id+'.html" style="--c:'+c+'" '+(here===i?'aria-current="page"':'')+'><b aria-hidden="true">0'+(i+1)+'</b><div><strong>乱弹'+title+'</strong><small>'+(here===i?'当前展馆':detail)+'</small></div></a>'
).join('');
const tiles=root.querySelectorAll('section a');
function paint(){
 if(passport)passport.textContent='参观手册'+(seen.size?' · '+seen.size+'/'+halls.length:'');
 $('#count').textContent=seen.size?'已到访 '+seen.size+' / '+halls.length+' 馆':'每到一馆，自动盖章';
 $('#privacy').textContent=kept?'印章仅存于本机，清空不影响收藏。':'浏览器无法保存印章。';
 $('#trophy').hidden=seen.size!==halls.length;
 clear.disabled=!seen.size;
 clear.textContent='清空印章';
 tiles.forEach((a,i)=>{
  a.classList.toggle('ok',seen.has(i));
  const [,name,detail]=halls[i];
  a.setAttribute('aria-label','乱弹'+name+'，'+(here===i?'当前展馆':detail)+(seen.has(i)?'，已到访':''));
 });
}
function refresh(){read();paint()}
paint();
window.addEventListener('storage',event=>{if(event.key===key||event.key===null)refresh()});
window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});

const trailKey='thf.lastStar';
function remember(){try{sessionStorage.setItem(trailKey,location.hash||'#term=开源')}catch{}}
if(path==='stars'){remember();window.addEventListener('hashchange',remember)}
function open(){
 refresh();
 if(path!=='stars')try{
   const h=sessionStorage.getItem(trailKey),link=$('#return');
   if(h&&h.startsWith('#')){link.href='stars.html'+h;link.textContent='↶ 回到刚才那张星图'}
   else{link.removeAttribute('href');link.textContent=''}
 }catch{}
 if(!dlg.open)dlg.showModal();
}
if(home){
 $('.hd a').href='#latest';
 root.querySelectorAll('a[href^="index.html#"]').forEach(a=>a.setAttribute('href',a.hash));
}
$('.hd button').onclick=()=>dlg.close();
dlg.onclick=e=>{
 if(e.target.closest('a[href^="#"]')){dlg.close();return}
 if(e.target!==dlg)return;
 const r=dlg.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
};
clear.onclick=()=>{
 if(clear.textContent==='清空印章'){clear.textContent='确认清空';return}
 seen.clear();save();paint();clear.textContent='已清空';
};
document.querySelectorAll('[data-museum]').forEach(b=>b.addEventListener('click',open));
})();
