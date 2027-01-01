/* Shared, local-only museum guide. The archive and every hall also work independently. */
(()=>{
'use strict';
const halls=[
  ['stars','星图','沿着一个词出发','#345989'],['soundprint','声纹','听见时间的纹理','#bb4a2b'],
  ['library','书房','循着书去读书','#835325'],['quotes','金句馆','带走一句话','#a33626'],
  ['map','人生地图','到一座城听故事','#126858'],['lab','实验室','动手做个实验','#266782']
];
const path=location.pathname.split('/').pop().split('.')[0],here=halls.findIndex(h=>h[0]===path);
const key='thf.museum.v1';
let seen=new Set();
try{
 const arr=JSON.parse(localStorage.getItem(key));
 if(Array.isArray(arr))seen=new Set(arr.filter(i=>Number.isInteger(i)&&halls[i]));
}catch{}
if(here>=0)seen.add(here);
let kept=true;
function save(){try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{kept=false}}
if(here>=0)save();
const passport=document.getElementById('passport');
if(passport&&seen.size)passport.textContent=seen.size===6?'六馆已集齐　·　查看参观手册 ↗':'已走过 '+seen.size+' / 6 馆　·　参观手册 ↗';
if(passport&&seen.size){passport.tabIndex=0;passport.setAttribute('role','button');passport.style.cursor='pointer';passport.dataset.museum='';passport.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();passport.click()}}}
const host=document.createElement('div');host.style.display='contents';document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box}dialog{color-scheme:light;width:min(94vw,604px);max-height:89dvh;overflow:auto;overscroll-behavior:contain;position:fixed;inset:0;margin:auto;padding:clamp(18px,4vw,32px);color:#153935;background:#fcf6e9;border:1px solid #f9eacc;border-radius:10px;font:15px/1.55 "PingFang SC","Microsoft Yahei",sans-serif;text-align:left;box-shadow:0 18px 85px #0004}dialog::backdrop{background:#07171f99;backdrop-filter:blur(6px)}
a,button{color:inherit;cursor:pointer;text-decoration:none}button{border:0;background:none;font:inherit;padding:0}button:hover,a:hover{color:#b73918}button:focus-visible,a:focus-visible{outline:3px solid #dd6c36}h2{font:700 26px "Songti SC","Noto Serif CJK SC",serif;margin:7px 0}small{font:12px/1.6 system-ui;color:#58635d}.hd,.ft,.status{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}.hd{font-size:13px;color:#a83620}.hd button{font-size:24px;border-radius:50%;width:34px;border:1px solid #c8c2b6;line-height:32px}
section{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:19px 0}
section a{display:flex;align-items:center;gap:12px;padding:13px 10px;border:1px solid #c9c1ae;border-radius:4px;line-height:1.55}section a:hover,section a[aria-current]{background:#efe7d5}
section b{display:grid;place-items:center;height:43px;width:43px;border-radius:50%;font:italic 21px Georgia;color:#918978;border:1px dashed;flex:none}
section .ok b{background:var(--c);color:#fff7d6;transform:rotate(-10deg);border:3px double #fcf7e9}
section strong{font-size:16px;display:block}.ft{border-top:1px solid #d0c2a6;padding-top:15px;font-size:14px}.ft a:first-child{font-weight:bold;color:#a63521}
.community{display:flex;gap:14px;justify-content:space-between;flex-wrap:wrap;font-size:14px;padding-top:12px;color:#14534d}#return{display:block;margin-top:12px;color:#146451}#return:empty{display:none}
.status{margin-top:21px;font-size:12px}.status button{text-decoration:underline}#trophy{font:normal 16px/1.75 serif;border-left:3px solid #b34829;padding-left:12px}
@media(max-width:515px){section a{display:grid;gap:8px}section strong{font-size:15px}section b{height:35px;width:35px;font-size:17px}}
</style><dialog aria-labelledby="museumHead"><div class="hd"><a href="index.html">后互联网时代的乱弹　/　总馆</a><button aria-label="合上参观手册">×</button></div>
<h2 id="museumHead">我的参观手册</h2><small id="count"></small><section></section><div class="ft"><a href="five.html">五周年特展 ↗</a><a href="index.html#archive">历年节目</a><a href="index.html#guides">主题听单</a><a href="listen.html">全文搜索</a></div><div class="community"><a href="community.html">听友共建 ↗</a><a href="stats.html">来访足迹与统计设置 ↗</a></div><a id="return"></a>
<div class="status"><small id="privacy"></small><button id="clear">清空印章</button></div><p id="trophy" hidden>六枚印章已集齐。2022 年，节目里有人提过要用开源的方式构造一个知识网络。<a href="listen.html?ep=44&t=2830"><u>听听当时的设想 ↗</u></a></p></dialog>`;
const $=s=>root.querySelector(s),dlg=$('dialog');
function stamp(){
 $('#count').textContent='已到访 '+seen.size+' / 6 馆　·　每进一馆，自动盖一枚印章';
 $('#privacy').textContent=kept?'印章只保存在当前浏览器，清空不会影响收藏。':'此浏览器暂不支持保存印章。';
 $('#trophy').hidden=seen.size!==6;
 $('section').innerHTML=halls.map(([id,title,detail,c],i)=>'<a href="'+id+'.html" style="--c:'+c+'" class="'+(seen.has(i)?'ok':'')+'" '+(here===i?'aria-current="page"':'')+'><b>0'+(i+1)+'</b><div><strong>乱弹'+title+'</strong><small>'+(here===i?'当前展馆':detail)+'</small></div></a>').join('');
}
const trailKey='thf.lastStar';
function remember(){try{sessionStorage.setItem(trailKey,location.hash||'#term=开源')}catch{}}
if(path==='stars'){remember();window.addEventListener('hashchange',remember)}
function open(){
 stamp();$('#clear').textContent='清空印章';$('#clear').disabled=!seen.size;
 if(path!=='stars')try{
   const h=sessionStorage.getItem(trailKey);
   if(h&&h.startsWith('#')){$('#return').href='stars.html'+h;$('#return').textContent='↶ 回到刚才那张星图'}
 }catch{}
 if(!dlg.open)dlg.showModal();
}
$('.hd button').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg&&!inside(e,dlg.getBoundingClientRect()))dlg.close()};
function inside(e,r){return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
$('#clear').onclick=()=>{if($('#clear').textContent==='清空印章'){$('#clear').textContent='确认清空';return}seen.clear();save();stamp();$('#clear').textContent='已清空';$('#clear').disabled=true;if(passport)passport.textContent='打开参观手册 ↗'};
document.querySelectorAll('[data-museum]').forEach(b=>b.addEventListener('click',open));
})();
