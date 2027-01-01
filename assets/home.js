'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=sec=>[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':');
const D=PIE.episodes;
const link=(e,t=0)=>'listen.html?ep='+encodeURIComponent(e.n)+'&amp;t='+t;
const last=D.at(-1);
$('range').textContent=D[0].date+' 至 '+last.date+'　·　共 '+D.length+' 期';
const wave=Array.from({length:85},(_,j)=>{
 const i=j/84, a=.30+.40*Math.sin(5*Math.PI*i)**2+.27*Math.sin(13*i)**2;
 const h=Math.round(9+82*a*(.21+.79*Math.cos(j*7.8+j*j*.37)**2));
 return '<i class="'+(j<23?'hot':'')+'" style="height:'+h+'%"></i>'
}).join('');
$('latest').innerHTML='<div class="stamp"><b>最新一期　'+PIE.label(last)+'</b><span>'+last.date+'</span></div>'+
 '<h2><a href="'+link(last)+'">'+esc(last.title)+'</a></h2><p>'+last.ch.slice(0,4).map(c=>'<a href="'+link(last,c[0])+'">'+esc(c[1])+'</a>').join('　/　')+'</p>'+
 '<div class="wave" aria-hidden="true">'+wave+'</div><div class="tools"><a class="primary" href="'+link(last)+'">读稿与回听 <span>'+time(last.d)+'</span></a><a href="'+esc(last.homepage)+'" target="_blank" rel="noopener">原节目页</a></div>';
function search(q) {
 const t=q.trim();
 if(!t) return;
 const direct=PIE.byId.get(t.toUpperCase().replace(/^第\s*(\d+)\s*期$/,'$1'));
 location.href=direct?'listen.html?ep='+direct.n:'listen.html?q='+encodeURIComponent(t);
}
$('lookup').onsubmit=ev=>{ev.preventDefault();search($('query').value)};
document.querySelectorAll('.try button').forEach(b=>b.onclick=()=>search(b.textContent));
$('routes').innerHTML=PIE.guides.map((g,i)=>'<button class="mix" data-i="'+i+'"><span class="stamp">'+esc(g.section)+'<em>'+g.items.length+' 段</em></span><strong>'+esc(g.title)+'</strong></button>').join('');
function showGuide(g){
 $('inside').innerHTML='<div class="caption">'+esc(g.section)+'</div><h2 id="which">'+esc(g.title)+'</h2><p>'+esc(g.desc)+'</p>'+g.items.map(([id,t,note])=>{
   const e=PIE.byId.get(id);
   return '<a class="listen" href="'+link(e,t)+'"><span>'+e.date+' · '+esc(e.full)+' · '+time(t)+'</span>'+esc(note)+'</a>'
 }).join('')+'<small>点选任一段，读上下文或回听这段讨论。</small>';
 $('playlist').showModal();
}
$('routes').onclick=ev=>{const b=ev.target.closest('[data-i]');if(b)showGuide(PIE.guides[+b.dataset.i])};
document.querySelector('.close').onclick=()=>$('playlist').close();
$('playlist').onclick=e=>{if(e.target===$('playlist'))$('playlist').close()};
let group='',limit=12,desc=true;
for(const y of [...new Set(D.map(e=>e.date.slice(0,4)))].reverse())$('year').add(new Option(y+' 年',y));
$('filters').innerHTML=Object.entries({'':'全部主题',...PIE.groups}).map(([k,v])=>'<button data-g="'+esc(k)+'">'+esc(v)+'</button>').join('');
function render(reset=true){
 const y=$('year').value;
 if(reset)limit=12;
 document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===group)));
 const sel=D.filter(e=>(!y||e.date.startsWith(y))&&(!group||e.ch.some(c=>c[2]===group)));
 if(desc)sel.reverse();
 $('matches').textContent=sel.length?'共 '+sel.length+' 期　·　显示 '+Math.min(sel.length,limit)+' 期':'这一年暂无匹配的节目，可更换年份或主题。';
 $('list').innerHTML=sel.slice(0,limit).map(e=>{
  const cs=group?e.ch.filter(c=>c[2]===group):e.ch;
  const note=e.ch.length===1?'<a href="'+link(e)+'">'+esc(PIE.groups[cs[0][2]])+' · 读整期</a>':cs.slice(0,4).map(c=>'<a href="'+link(e,c[0])+'">'+esc(c[1])+'</a>').join('');
  return '<div class="item"><div class="date"><b>'+PIE.label(e)+'</b><span>'+e.date+'</span></div><section><h3><a href="'+link(e,group?cs[0][0]:0)+'">'+esc(e.title)+'</a></h3><p>'+note+'</p></section><div class="dur">'+time(e.d)+'<a target="_blank" rel="noopener" href="'+esc(e.homepage)+'">节目页</a></div></div>'
 }).join('');
 $('more').hidden=sel.length<=limit;
}
$('filters').onclick=ev=>{let b=ev.target.closest('[data-g]');if(b){group=b.dataset.g;render()}};
$('year').onchange=()=>render();
$('order').onclick=()=>{desc=!desc;$('order').textContent=desc?'最新在前':'最早在前';render()};
$('more').onclick=()=>{limit+=24;render(false)};
render();

// Miniature of the listening portrait. Each line is one episode.
if($('printCover')){
 const years=[...new Set(D.map(e=>e.date.slice(0,4)))],max=Math.max(...D.map(e=>e.d));
 const tones=['#e45737','#f0a133','#64a084','#087a7b','#35578a','#984879','#917041'];
 $('printCover').innerHTML=D.map((e,i)=>{
   const c=tones[years.indexOf(e.date.slice(0,4))%tones.length];
   return '<path transform="rotate('+(i*360/D.length)+' 130 130)" d="M130 78V'+(78-67*e.d/max)+'" style="stroke:'+c+';stroke-width:1.2"/>';
 }).join('')+'<circle cx="130" cy="130" r="48" style="fill:#143637;stroke:none"/><circle cx="130" cy="130" r="31" style="stroke:#5e8a79;stroke-width:1"/><circle cx="130" cy="130" r="7" style="fill:#ed653e;stroke:none"/>';
}
$('labline').innerHTML=Array.from({length:26},(_,i)=>'<ellipse cx="115" cy="115" rx="106" ry="43" transform="rotate('+(i*7)+' 115 115)"/>').join('');
