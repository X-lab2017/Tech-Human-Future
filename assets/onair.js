/* The newest dated archive entry is the front page, including special editions. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),e=PIE.episodes.at(-1),A=$('air'),bar=$('seek');
 const time=s=>[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':');
 const path='?ep='+encodeURIComponent(e.n);
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const themes={'245':[[3005,'代码还没跑，能先发现错误吗？'],[3511,'点名限制一家公司使用，还算开源吗？'],[5642,'眼下用不上的东西，值得学吗？']]};
 const items=themes[e.n]||e.ch.filter((_,i)=>[0,Math.floor(e.ch.length/3),Math.floor(2*e.ch.length/3)].includes(i));
 let question=null,lastMinute=-1,expanded=false,point=0,pending=null,failed=false,playing=false,restored=false;
 $('epNo').textContent=PIE.label(e);$('epDate').textContent=e.date.replaceAll('-','.');$('epTitle').textContent=e.title;
 if(e.title.length>9)$('epTitle').classList.add('long');
 $('original').href=e.homepage;$('episodeSky').href='stars.html#ep='+e.n;
 const edition=PIE.guide?.edition(e);
 const guide=PIE.guide?.mount($('edition'),e,{home:true,open:'quick',play:t=>move(t,true),toggle:()=>$('start').click()});
 if(guide){
  const intro=edition.intro;
  $('epIntro').textContent=intro.length>90?intro.slice(0,87)+'…':intro;$('epIntro').hidden=!intro;
  $('platforms').innerHTML=edition.links.replaceAll(' ↗</a>','</a>');
  $('original').hidden=true;
  if(location.hash==='#edition')guide.select('chapters');
  window.addEventListener('hashchange',()=>{if(location.hash==='#edition')guide.select('chapters')});
 }
 $('length').textContent=time(e.d);bar.max=e.d;
 const quote=PIE.lines.find(q=>q[1]===e.n);
 $('echo').innerHTML=quote?'<a href="quotes.html#'+quote[0]+'">本期摘句卡 ↗</a>':'<a href="community.html'+path+'">从文字稿里选出本期第一条金句 ↗</a>';
 function showTopics(){
  $('selectorName').textContent=themes[e.n]?'本期三问':'选段试听';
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
   if($('miniTitle').textContent!==title)$('miniTitle').textContent=title;
   $('edition').classList.toggle('has-moment',at>0);
  }
  $('readNow').href='listen.html'+path+'&t='+at;
  $('episodeTicket').href='soundprint.html'+path+'&at='+at+'#ticket';
  $('episodeQuote').href='community.html'+path+'&t='+at;
 }
 function state(isOn,msg=''){
  playing=isOn;
  $('start').innerHTML='<span aria-hidden="true">'+(isOn?'Ⅱ':'▶')+'</span> <b>'+(isOn?'暂停':failed?'重试播放':restored?'继续收听':point>0&&point<e.d?'从这里听':'播放本期')+'</b>';
  $('latest').classList.toggle('playing',isOn);
  $('hint').textContent=msg;
  guide?.status(isOn,msg);
  if(guide){
   $('start').title=isOn?'暂停':'播放本期';
   $('readNow').title=isOn?'在新标签页读稿，保留当前播放':'从此刻读稿';
  }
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
  A.playbackRate=Number($('speed').value);state(true,'正在载入节目原音…');
  A.play().catch(err=>{if(err.name!=='AbortError')error()});
 }
 A.onloadedmetadata=()=>{if(pending!==null){A.currentTime=pending;pending=null}A.playbackRate=Number($('speed').value)};
 A.ontimeupdate=()=>{if(A.readyState&&pending===null&&!A.seeking)display(A.currentTime)};
 A.onplaying=()=>state(true);A.onpause=()=>{if(!failed)state(false)};
 A.onended=()=>{display(e.d);state(false,'本期已听完。')};
 A.onerror=error;
 $('start').onclick=()=>{if(playing){A.pause();state(false)}else move(point>=e.d?0:point,true)};
 $('back15').onclick=()=>move(point-15,false);$('skip15').onclick=()=>move(point+15,false);
 bar.oninput=()=>move(+bar.value,false);$('speed').onchange=()=>A.playbackRate=Number($('speed').value);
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
  if(restore&&!playing&&here){display(here.t);restored=true;state(false)}
  const a=$('resume');a.hidden=!other;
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
 showTopics();display(0);resume();
 // The minute counts are built from the same cues as the transcript.
 const counts=PIE.wave?.n===e.n?PIE.wave.minutes:null;
 const mins=counts||Array(Math.ceil(e.d/60)).fill(0);
 const peak=Math.max(1,...mins);
 $('ticks').innerHTML=mins.map(n=>'<i style="height:'+(12+88*n/peak)+'%"></i>').join('');
 lastMinute=-1;display(point);
})();
