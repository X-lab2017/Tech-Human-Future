/* One original recording, shared controls on the home page and every permalink. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),A=$('air'),bar=$('seek');
 const single=$('single'),params=single?new URLSearchParams(location.search):null;
 const e=single?PIE.byId.get(params.get('ep')?.toUpperCase()):PIE.episodes.at(-1);
 const themes=PIE.questions={'246':[[3183,'打砖块的诀窍，AI 能自己试出来吗？'],[3956,'AI 写完的代码，用一次就扔？'],[5777,'去年的预测，谁还敢认领？']],'245':[[3005,'代码还没跑，能先发现错误吗？'],[3511,'点名限制一家公司使用，还算开源吗？'],[5642,'眼下用不上的东西，值得学吗？']]};
 if(!e)return;
 const atLink=params?.get('t');
 const explicit=/^\d+(?:\.\d+)?$/.test(atLink);
 const initial=explicit?Math.min(e.d-1,Math.floor(Number(atLink))):0;
 if(single){
  single.hidden=false;
  document.title=e.full+' · 后互联网时代的乱弹';
  const i=PIE.episodes.indexOf(e);
  const neighbour=(row,label)=>row?'<a href="listen.html?ep='+encodeURIComponent(row.n)+'">'+label+' · '+PIE.label(row)+'</a>':'<span></span>';
  document.querySelector('.neighbours').innerHTML=neighbour(PIE.episodes[i-1],'上一期')+'<a href="index.html#archive">全部节目</a>'+neighbour(PIE.episodes[i+1],'下一期');
 }
 const time=s=>[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':');
 const path='?ep='+encodeURIComponent(e.n);
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 const hook=PIE.sky?.questions.find(([n])=>n===e.n);
 const items=themes[e.n]||e.ch.filter((_,i)=>[0,Math.floor(e.ch.length/3),Math.floor(2*e.ch.length/3)].includes(i));
 let question=null,lastMinute=-1,expanded=false,point=0,pending=null,failed=false,playing=false,restored=false;
 $('epNo').textContent=PIE.label(e);$('epDate').textContent=e.date.replaceAll('-','.');$('epTitle').textContent=e.title;
 if(e.title.length>9)$('epTitle').classList.add('long');
 $('original').href=e.homepage;$('episodeSky').href='stars.html#ep='+e.n;
 const edition=PIE.guide?.edition(e);
 const guide=PIE.guide?.mount($('edition'),e,{home:true,open:'quick',play:t=>move(t,true)});
 if(guide){
  const intro=initial?'':(themes[e.n]?.at(-1)?.[1]||hook?.[2]||'');
  $('epIntro').textContent=intro;$('epIntro').hidden=!intro;
  $('platforms').innerHTML=edition.links.replaceAll(' ↗</a>','</a>');
  $('original').hidden=true;
  function reveal(view){
   $('notes').open=true;guide.select(view);
   requestAnimationFrame(()=>$('notes').scrollIntoView({block:'nearest'}));
  }
  if(params?.has('guide'))reveal(params.get('guide'));
  else if(location.hash==='#edition')reveal('chapters');
  window.addEventListener('hashchange',()=>{if(location.hash==='#edition')reveal('chapters')});
 }
 $('length').textContent=time(e.d);bar.max=e.d;
 const quote=PIE.lines.find(q=>q[1]===e.n);
 $('echo').innerHTML=quote?'<a href="quotes.html#'+quote[0]+'">本期摘句卡 ↗</a>':'<a href="community.html'+path+'">提名本期第一条金句 ↗</a>';
 function showTopics(){
  $('selectorName').textContent=themes[e.n]?'本期三问':'本期话题';
  $('allChapters').textContent=expanded?'返回目录':'话题索引';
  $('allChapters').setAttribute('aria-expanded',String(expanded));
  $('allChapters').hidden=e.ch.length<=1||(!themes[e.n]&&items.length===e.ch.length);
  $('cuts').innerHTML=(expanded?e.ch:items).map(([t,label])=>'<button data-second="'+t+'"><span>'+time(t)+'</span><strong>'+escape(label)+'</strong></button>').join('');
  guide?.indices(expanded);
  $('cuts').classList.toggle('expanded',expanded);$('cuts').scrollTop=0;
 }
 function display(t){
  point=Math.min(Math.max(0,t||0),e.d);
  const sec=Math.floor(point),at=Math.min(sec,e.d-1),pct=point/e.d*100;
  guide?.position(at);
  $('elapsed').textContent=time(sec);bar.value=sec;bar.setAttribute('aria-valuetext',time(sec));
  $('needle').style.left=pct+'%';
  const minute=Math.floor(sec/60);
  if(minute!==lastMinute){
   lastMinute=minute;
   const marks=$('ticks').children||[];
   for(let i=0;i<marks.length;i++)marks[i].style.backgroundColor=i<minute?'#ffc38a':'';
  }
  $('miniTime').textContent=time(sec);
  if(question&&(at<Number(question.dataset.second)||at>=Number(question.dataset.second)+120)){
   question.removeAttribute('aria-current');question=null;
  }
  if(guide){
   const chapter=edition.sections.slice().reverse().find(item=>item.t<=at);
   const title=chapter?PIE.label(e)+' · '+chapter.name:e.full;
   if(initial){
    const cue=at>0&&chapter?.name!==e.title?chapter?.name||'':'';
    if($('epIntro').textContent!==cue)$('epIntro').textContent=cue;
    $('epIntro').hidden=!cue;
   }
   if($('miniTitle').textContent!==title)$('miniTitle').textContent=title;

  }
  $('restart').hidden=sec===0||point>=e.d;
  $('talk').href='community.html?mode=write&ep='+encodeURIComponent(e.n)+'&t='+at;
  if($('talk').textContent!==(at?'聊这段':'聊本期'))$('talk').textContent=at?'聊这段':'聊本期';
  $('episodeTicket').href='soundprint.html'+path+'&at='+at+'#ticket';
  $('episodeQuote').href='community.html'+path+'&t='+at;
 }
 function state(isOn,msg=''){
  playing=isOn;
  $('start').innerHTML='<span aria-hidden="true">'+(isOn?'Ⅱ':'▶')+'</span> <b>'+(isOn?'暂停':failed?'重试播放':point>0&&point<e.d?(restored?'继续收听':'从这里听'):'从头听')+'</b>';
  $('latest').classList.toggle('playing',isOn);
  $('hint').textContent=msg;
  guide?.status(isOn,msg);
  if(guide)miniState(isOn);
 }
 function error(){
  failed=true;pending=null;state(false,'原音暂时无法加载。可到声湃原节目或其他平台收听。');
 }
 function move(t,play){
  restored=false;display(t);pending=point;
  if(play&&(!A.getAttribute('src')||failed)){failed=false;A.src=e.audio}
  if(A.readyState>=1&&pending!==null){A.currentTime=point;pending=null}
  if(!play){if(!playing)state(false);return}
  state(true,'正在载入节目原音…');
  A.play().catch(err=>{if(err.name!=='AbortError')error()});
 }
 A.onloadedmetadata=()=>{if(pending!==null){A.currentTime=pending;pending=null}};
 A.ontimeupdate=()=>{if(A.readyState&&pending===null&&!A.seeking)display(A.currentTime)};
 A.onplaying=()=>{restored=true;state(true)};A.onpause=()=>{if(!failed)state(false)};
 A.onended=()=>{display(e.d);state(false,'本期已听完。')};
 A.onerror=error;
 $('start').onclick=()=>{if(playing){A.pause();state(false)}else move(point>=e.d?0:point,true)};
 $('back15').onclick=()=>move(point-15,false);
 $('restart').onclick=()=>move(0,true);
 bar.oninput=()=>move(+bar.value,false);
 if(PIE.poster){
  $('makePoster').hidden=false;
  $('makePoster').onclick=()=>PIE.poster(e,point>=e.d?0:Math.floor(point));
 }
 let copyTimer;
 $('share').onclick=async()=>{
  const url=PIE.site+'listen.html'+path+'&t='+Math.min(e.d-1,Math.floor(point));
  try{
   await navigator.clipboard.writeText(url);
   clearTimeout(copyTimer);$('share').textContent='已复制';
   copyTimer=setTimeout(()=>{copyTimer=null;$('share').textContent='复制链接'},2000);
  }catch{window.prompt('复制回听链接',url)}
 };
 $('allChapters').onclick=()=>{expanded=!expanded;showTopics()};
 $('cuts').onclick=ev=>{
  const b=ev.target.closest('[data-second]');if(!b)return;
  if(guide){
   question?.removeAttribute('aria-current');question=b;b.setAttribute('aria-current','time');
  }
  move(+b.dataset.second,true);
 };
 PIE.progress.watch(A,()=>e);
 function resume(restore=true){
  const saved=PIE.progress.read(),here=saved.find(x=>x.n===e.n),other=saved.find(x=>x.n!==e.n);
  if(!explicit&&restore&&!playing&&here){display(here.t);restored=true;state(false)}
  const a=$('resume');a.hidden=!!single||!other;
  if(other)a.innerHTML='<a href="listen.html?ep='+other.n+'&t='+other.t+'">上次听到　'+escape(PIE.byId.get(other.n).full)+' · '+time(other.t)+' ↗</a><button aria-label="移除这条收听记录" data-remove="'+other.n+'">×</button>';
 }
 // Keep one audio element. The compact controls only appear once the main controls scroll away.
 let away=false,engaged=false;
 function miniState(on){
  if(on)engaged=true;
  if(failed||A.ended)engaged=false;
  $('mini').hidden=!(engaged&&away);
  document.body.classList.toggle('mini-visible',!$('mini').hidden);
  $('miniPlay').textContent=on?'Ⅱ':'▶';
  $('miniPlay').setAttribute('aria-label',on?'暂停':'继续收听');
 }
 if(guide){
  $('miniTitle').textContent=e.full;
  $('miniPlay').onclick=()=>$('start').click();
  $('dismiss').onclick=()=>{A.pause();engaged=false;state(false)};
  if('IntersectionObserver' in window){
   new IntersectionObserver(entries=>{away=entries[0].boundingClientRect.bottom<0;miniState(playing)}).observe($('start'));
  }
 }
 $('resume').onclick=ev=>{if(ev.target.dataset.remove){PIE.progress.forget(ev.target.dataset.remove);resume(false)}};
 window.addEventListener('pageshow',ev=>{if(ev.persisted)resume(!A.getAttribute('src'))});
 showTopics();display(initial);state(false);resume();
 // Show minute density when available. Earlier episodes use a plain minute scale.
 const counts=PIE.wave?.n===e.n?PIE.wave.minutes:null;
 const mins=counts||Array(Math.ceil(e.d/60)).fill(0);
 const peak=Math.max(1,...mins);
 $('ticks').innerHTML=mins.map(n=>'<i style="height:'+(12+88*n/peak)+'%"></i>').join('');
 lastMinute=-1;display(point);
})();
