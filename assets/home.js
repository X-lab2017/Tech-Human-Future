/* Home navigation and archive. The main episode player lives in onair.js. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=sec=>[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':');
const D=PIE.episodes;
const link=(e,t=0)=>'listen.html?ep='+encodeURIComponent(e.n)+'&amp;t='+t;
const arrow='<svg aria-hidden="true"><use href="#forwardIcon"/></svg>';
const narrow=document.querySelector('.menu'),nav=$('navLinks');
function menu(open){
 narrow.setAttribute('aria-expanded',String(open));
 narrow.setAttribute('aria-label',open?'收起导航':'打开导航');
 nav.classList.toggle('open',open);
}
narrow.onclick=()=>menu(!nav.classList.contains('open'));
function closePopups(except){
 for(const details of document.querySelectorAll('.popup[open]'))if(details!==except)details.open=false;
}
document.addEventListener('click',event=>{
 const target=event.target;
 if(!narrow.contains(target))menu(false);
 closePopups(target.closest('summary')?.parentElement);
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 if(nav.classList.contains('open')){menu(false);narrow.focus()}
 const summary=document.querySelector('.popup[open] summary');
 if(summary){closePopups();summary.focus()}
});
document.addEventListener('focusin',event=>{
 if(!nav.contains(event.target)&&!narrow.contains(event.target))menu(false);
 closePopups(event.target.closest('.popup'));
});
// Opening a second page while listening must not unload the player.
// Keep default link behaviour for anchors, paused sessions, and modified clicks.
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||$('air').paused)return;
 const a=event.composedPath().find(n=>n.tagName==='A'&&n.href);
 if(!a||a.target||a.hasAttribute('download'))return;
 if(a.getAttribute('href').startsWith('#'))return;
 if(a.matches('.logo')&&$('halls')){event.preventDefault();window.scrollTo(0,0);return}
 const rel=a.getAttribute('rel');a.target='_blank';a.rel='noopener';
 setTimeout(()=>{a.removeAttribute('target');if(rel)a.rel=rel;else a.removeAttribute('rel')},0);
},true);

const drawing=document.querySelector('.diorama img');
if(!drawing)return;
function ready(){drawing.parentElement.classList.add('ready')}
if(drawing.naturalWidth)ready();else drawing.addEventListener('load',ready);
for(const item of document.querySelectorAll('[data-room]')){
 const pair=document.querySelectorAll('[data-room="'+item.dataset.room+'"]');
 const mark=active=>pair.forEach(el=>el.classList.toggle('hover',active));
 item.onmouseenter=item.onfocus=()=>mark(true);
 item.onmouseleave=item.onblur=()=>mark(false);
}
function search(value){
 const q=value.trim();if(!q){$('query').focus();return}
 const direct=PIE.byId.get(q.toUpperCase().replace(/^第\s*(\d+)\s*期$/,'$1'));
 const dest=direct?'listen.html?ep='+direct.n:'listen.html?q='+encodeURIComponent(q);
 if($('air').paused)location.href=dest;
 else window.open(dest,'_blank','noopener');
}
$('lookup').onsubmit=ev=>{ev.preventDefault();search($('query').value)};
$('routes').innerHTML=PIE.guides.map((g,i)=>'<button class="mix" data-i="'+i+'"><span>'+esc(g.section)+'</span><strong>'+esc(g.title)+'</strong><em>'+g.items.length+' 个时间点</em>'+arrow+'</button>').join('');
function showGuide(g){
 $('inside').innerHTML='<div class="caption">'+esc(g.section)+'</div><h2 id="which">'+esc(g.title)+'</h2><p>'+esc(g.desc)+'</p>'+g.items.map(([id,t,note])=>{
  const e=PIE.byId.get(id);
  return '<a class="listen" href="'+link(e,t)+'"><span>'+esc(e.full)+' · '+time(t)+'</span>'+esc(note)+'</a>'
 }).join('');
 $('playlist').showModal();$('playlist').scrollTop=0;
}
$('routes').onclick=ev=>{const b=ev.target.closest('[data-i]');if(b)showGuide(PIE.guides[+b.dataset.i])};
document.querySelector('.close').onclick=()=>$('playlist').close();
$('playlist').onclick=event=>{if(event.target===$('playlist'))$('playlist').close()};

const modes=['latestList','guides','allShows'];
let mode='latestList',limit=12,desc=true;
$('range').textContent=D[0].date.slice(0,4)+' 至今　·　'+D.length+' 期';
for(const y of [...new Set(D.map(e=>e.date.slice(0,4)))].reverse())$('year').add(new Option(y+' 年',y));
for(const [k,v] of Object.entries(PIE.groups))$('genre').add(new Option(v,k));
function render(reset=true){
 if(reset)limit=12;
 const all=mode==='allShows',mix=mode==='guides';
 modes.forEach(id=>$(id).setAttribute('aria-pressed',String(id===mode)));
 $('routes').hidden=!mix;$('filters').hidden=!all;$('list').hidden=mix;
 $('more').hidden=mix;
 if(mix)return;
 const y=$('year').value,group=$('genre').value;
 const sel=all?D.filter(e=>(!y||e.date.startsWith(y))&&(!group||e.ch.some(c=>c[2]===group))):D.slice(-5,-1);
 if(!all||desc)sel.reverse();
 $('matches').textContent='共 '+sel.length+' 期';
 $('list').innerHTML=sel.slice(0,limit).map(e=>{
  const cut=all&&group?e.ch.find(c=>c[2]===group):null;
  const url=cut?link(e,cut[0]):'listen.html?ep='+encodeURIComponent(e.n);
  const topic=cut&&e.ch.length>1?'<small> · '+esc(cut[1])+'</small>':'';
  return '<a class="item" href="'+url+'"><span>'+PIE.label(e)+'</span><strong>'+esc(e.title)+topic+'</strong><time>'+e.date+'</time><span class="dur">'+time(e.d)+'</span>'+arrow+'</a>';
 }).join('')||'<p class="empty">没有符合条件的节目，换个年份或主题试试。</p>';
 $('more').hidden=all&&sel.length<=limit;
 $('more').textContent=all?'再看 '+Math.max(0,Math.min(sel.length-limit,12))+' 期 ↓':'浏览全部 '+D.length+' 期 ↓';
}
function browse(id,scroll=false){
 mode=id;render();
 if(scroll)$('archive').scrollIntoView({block:'start'});
}
for(const id of modes)$(id).onclick=()=>browse(id);
$('year').onchange=$('genre').onchange=()=>render();
$('order').onclick=()=>{desc=!desc;$('order').textContent=desc?'最新在前':'最早在前';render()};
$('more').onclick=()=>{
 if(mode!=='allShows'){browse('allShows',true);$('year').focus({preventScroll:true});return}
 const previous=limit;limit+=12;render(false);$('list').children[previous]?.focus({preventScroll:true});
};
function route(){
 switch(location.hash){
 case '#guides':browse('guides',true);break;
 case '#archive':browse('allShows',true);break;
 case '#search':$('archive').scrollIntoView({block:'start'});$('query').focus({preventScroll:true});break;
 case '#rooms':case '#halls':$('halls').scrollIntoView({block:'start'});break;
 }
}
render();window.addEventListener('hashchange',route);
document.addEventListener('click',event=>{
 const href=event.composedPath().find(n=>n.tagName==='A')?.getAttribute('href');
 if(!event.defaultPrevented&&['#archive','#guides','#search','#rooms','#halls'].includes(href)&&href===location.hash){event.preventDefault();route()}
});
if(location.hash)requestAnimationFrame(route);
})();
