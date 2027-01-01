(()=>{
'use strict';
const $=id=>document.getElementById(id),ex=PIE.exhibits;
const pad=i=>String(i).padStart(2,'0');
const time=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(':');
const link=(n,t)=>'listen.html?ep='+n+'&t='+t;
let current=0,token=0;
const steps=ex.map(()=>0);
const eps=PIE.episodes.filter(e=>e.date<'2027-01-01');
$('halo').innerHTML=eps.map((e,i)=>'<path transform="rotate('+360*i/eps.length+' 200 200)" stroke="'+['#b96c48','#edb972','#b1cbac','#6da899','#fae5ae'][Number(e.date.slice(0,4))-2022]+'" stroke-width="1.8" d="M200 67V'+(67-59*e.d/9000)+'"/>').join('')+'<circle cx="200" cy="200" r="122" fill="none" stroke="#ffe8b0" stroke-width="1" stroke-dasharray="1 4"/>';
for(const [i,tour] of ex.entries())$('prompt').add(new Option(pad(i+1)+'　'+tour.name,i));
async function open(at){
 const mine=++token;
 steps[current]=at;
 const tour=ex[current],[n,t,label,note,dest,txt]=tour.stops[at],ep=PIE.byId.get(n);
 for(const [i,b] of [...$('rail').children].entries())b.setAttribute('aria-pressed',String(i===at));
 selectPrompt(current);
 $('fragment').innerHTML='<div class="eyeline">'+ep.date+'　/　'+PIE.label(ep)+'　/　'+time(t)+'</div><h3></h3><p>'+note+'</p><blockquote>正在打开当年的文字稿…</blockquote><small>字幕原段　·　含机器转写，请核对原音</small><div class="routes"><a class="go" href="'+link(n,t)+'">▷ 读稿回听　'+time(t)+'</a><a href="'+dest+'">'+txt+' ↗</a></div><div class="routes bottom"><a href="stars.html#tour='+tour.id+'&step='+(at+1)+'">在星图中走这条路线</a><button id="next">'+(at+1===tour.stops.length?'下一问':'下一段')+'　→</button></div>';
 $('fragment').querySelector('h3').textContent=label+'　·　'+ep.title;
 $('next').onclick=()=>at+1===tour.stops.length?go((current+1)%ex.length,0,true):go(current,at+1);
 try{
  await PIE.load([ep]);if(mine!==token)return;
  const k=ep.v.findLastIndex(r=>Math.floor(r[0]/1000)<=t),i=ep.par.findLastIndex(j=>j<=k);
  const passage=ep.v.slice(ep.par[i],ep.par[i+1]).map(r=>r[2]).join('');
  $('fragment').querySelector('blockquote').textContent=passage;
 }catch{if(mine===token)$('fragment').querySelector('blockquote').textContent='本段暂未载入，请打开下方读稿链接。'}
}
function go(i,at,top=false){
 history.replaceState(null,'','#'+ex[i].id+(at?'&step='+(at+1):''));
 if(i!==current)render(i,at);else open(at);
 if(top)$('walk').scrollIntoView();
 else if(matchMedia('(max-width:770px)').matches)$('fragment').scrollIntoView({block:'start'});
}
function render(i,at){
 current=i;
 const tour=ex[i];
 $('tours').innerHTML=ex.map((r,j)=>'<button data-i="'+j+'" aria-pressed="'+(j===i)+'"><span>'+pad(j+1)+'</span> '+r.name+'</button>').join('');
 $('show').innerHTML='<div><h2>'+tour.title+'</h2><p>'+tour.lead+'</p><div id="rail">'+tour.stops.map(([n,t,title],j)=>'<button data-at="'+j+'"><b>'+pad(j+1)+'</b>'+title+'<small>'+PIE.label(PIE.byId.get(n))+'</small></button>').join('')+'</div></div><article id="fragment"></article><a class="question" href="#letter"><small>留给你的一问</small>'+tour.prompt+'　↘</a>';
 $('rail').onclick=e=>{const b=e.target.closest('button');if(b)go(current,+b.dataset.at)};open(at);
}
$('tours').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i,0,true)};
function read(){
 const [name,v]=location.hash.slice(1).split('&step='),i=ex.findIndex(t=>t.id===name);
 if(i>=0){render(i,Math.max(0,Math.min(ex[i].stops.length-1,parseInt(v,10)-1||0)));$('walk').scrollIntoView()}
 else if(!$('fragment'))render(0,0);
 if(name==='letter')$('letter').scrollIntoView();
}
// Keep each answer in this page only. The public draft is built on preview.
const drafts=ex.map(()=>''),field=$('response');
function updateLetter(){
 $('status').textContent='';
 $('letterCount').textContent=field.value.length+' / '+field.maxLength;
 field.removeAttribute('aria-invalid');
}
function selectPrompt(i){
 const tour=ex[i],[n,t]=tour.stops[steps[i]];
 $('prompt').value=i;
 $('letterQuestion').textContent=tour.prompt;
 $('letterClip').href=link(n,t);
 $('letterClip').textContent=PIE.label(PIE.byId.get(n))+'　'+time(t)+' ↗';
 field.value=drafts[i];
 updateLetter();
}
field.oninput=()=>{drafts[+$('prompt').value]=field.value;updateLetter()};
$('prompt').onchange=()=>selectPrompt(+$('prompt').value);
$('previewLetter').onclick=()=>{
 const i=+$('prompt').value,tour=ex[i],at=steps[i],answer=field.value.trim();
 if(!answer){
  $('status').textContent='请先写下一段愿意与大家分享的回答。';
  field.setAttribute('aria-invalid','true');
  field.focus();
  return;
 }
 if(!window.THFPost){
  $('status').textContent='预览暂时不可用。请先复制正文留存，再刷新页面重试。';
  return;
 }
 const [n,t]=tour.stops[at];
 const date=new Date().toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'long',day:'numeric'});
 const route=PIE.site+'five.html#'+tour.id+'&step='+(at+1);
 const body=[
  '**'+date+'（北京时间） · '+tour.name+'**',
  tour.prompt,'**致 2032 年的我**',window.THFPost.literal(answer),
  '[重走展览路线]('+route+')　[回听 '+PIE.label(PIE.byId.get(n))+' '+time(t)+']('+PIE.site+link(n,t)+')'
 ].join('\n\n');
 window.THFPost.preview({title:'[十年之约] '+tour.name+' · 致 2032 年的自己',body,template:'letter.md'});
};
window.addEventListener('hashchange',read);read();
})();
