/* The newest dated archive entry is the front page, including special editions. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),e=PIE.episodes.at(-1),A=$('air'),bar=$('seek');
 const time=s=>[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':');
 const path='?ep='+encodeURIComponent(e.n);
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const themes={'245':[[3005,'代码还没跑，能先发现错误吗？'],[3511,'点名限制一家公司使用，还算开源吗？'],[5642,'眼下用不上的东西，值得学吗？']]};
 const items=themes[e.n]||e.ch.filter((_,i)=>[0,Math.floor(e.ch.length/3),Math.floor(2*e.ch.length/3)].includes(i));
 let expanded=false,point=0,pending=null,failed=false,playing=false,restored=false;
 $('epNo').textContent=PIE.label(e);$('epDate').textContent=e.date.replaceAll('-','.');$('epTitle').textContent=e.title;
 if(e.title.length>9)$('epTitle').classList.add('long');
 $('original').href=e.homepage;$('episodeSky').href='stars.html#ep='+e.n;
 const edition=PIE.guide?.edition(e);
 const guide=PIE.guide?.mount($('edition'),e,{home:true,play:t=>move(t,true),toggle:()=>$('start').click()});
 if(guide){
  const intro=edition.intro;
  $('epIntro').textContent=intro.length>90?intro.slice(0,87)+'…':intro;$('epIntro').hidden=!intro;
  $('platforms').innerHTML=edition.links.replaceAll(' ↗</a>','</a>');
  if(!edition.sections.length)$('seeEdition').textContent='节目资料 ↓';
  $('seeEdition').onclick=()=>guide.select('chapters');
 }else{$('seeEdition').hidden=true;$('original').hidden=false}
 $('length').textContent=time(e.d);bar.max=e.d;
 const quote=PIE.lines.find(q=>q[1]===e.n);
 $('echo').innerHTML=quote?'<a href="quotes.html#'+quote[0]+'"><small>本期摘句</small><strong>“'+escape(quote[4])+'”</strong> ↗</a>':'<a href="community.html'+path+'">从文字稿里选出本期第一条金句 ↗</a>';
 function showTopics(){
  $('selectorName').textContent=expanded?'快速定位':themes[e.n]?'本期三问':'从这里听';
  $('allChapters').textContent=expanded?'收起 ↑':e.ch.length+' 个定位点 ↓';
  $('allChapters').setAttribute('aria-expanded',String(expanded));
  $('allChapters').hidden=!themes[e.n]&&items.length===e.ch.length;
  $('cuts').innerHTML=(expanded?e.ch:items).map(([t,label])=>'<button data-second="'+t+'"><span>▷ '+time(t)+'</span><strong>'+escape(label)+'</strong></button>').join('');
  $('cuts').classList.toggle('expanded',expanded);$('cuts').scrollTop=0;
 }
 function display(t){
  point=Math.min(Math.max(0,t||0),e.d);
  const sec=Math.floor(point),at=Math.min(sec,e.d-1),pct=point/e.d*100;
  guide?.position(at);
  $('elapsed').textContent=time(sec);bar.value=sec;bar.setAttribute('aria-valuetext',time(sec));
  $('needle').style.left=pct+'%';$('ticks').style.setProperty('--p',pct+'%');
  $('readNow').href='listen.html'+path+'&t='+at;
  $('episodeTicket').href='soundprint.html'+path+'&at='+at+'#ticket';
  $('episodeQuote').href='community.html'+path+'&t='+at;
 }
 function state(isOn,msg=''){
  playing=isOn;
  $('start').innerHTML='<span aria-hidden="true">'+(isOn?'Ⅱ':'▶')+'</span> <b>'+(isOn?'暂停':failed?'重试播放':restored?'继续收听':point>0&&point<e.d?'从这里听':'播放本期')+'</b>';
  $('latest').classList.toggle('playing',isOn);
  $('hint').textContent=msg;guide?.status(isOn,msg);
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
 A.onended=()=>{display(e.d);state(false,'本期已听完。可以去看本期星图或提名一句话。')};
 A.onerror=error;
 $('start').onclick=()=>{if(playing){A.pause();state(false)}else move(point>=e.d?0:point,true)};
 $('back15').onclick=()=>move(point-15,false);$('skip15').onclick=()=>move(point+15,false);
 bar.oninput=()=>move(+bar.value,false);$('speed').onchange=()=>A.playbackRate=Number($('speed').value);
 $('allChapters').onclick=()=>{expanded=!expanded;showTopics()};
 $('cuts').onclick=ev=>{const b=ev.target.closest('[data-second]');if(b)move(+b.dataset.second,true)};
 PIE.progress.watch(A,()=>e);
 function resume(restore=true){
  const saved=PIE.progress.read(),here=saved.find(x=>x.n===e.n),other=saved.find(x=>x.n!==e.n);
  if(restore&&!playing&&here){display(here.t);restored=true;state(false,'已记住本机收听位置，可拖至开头重听。')}
  const a=$('resume');a.hidden=!other;
  if(other)a.innerHTML='<a href="listen.html?ep='+other.n+'&t='+other.t+'">上次听到　'+escape(PIE.byId.get(other.n).full)+' · '+time(other.t)+' ↗</a><button aria-label="移除这条收听记录" data-remove="'+other.n+'">×</button>';
 }
 $('resume').onclick=ev=>{if(ev.target.dataset.remove){PIE.progress.forget(ev.target.dataset.remove);resume(false)}};
 window.addEventListener('pageshow',ev=>{if(ev.persisted)resume(!A.getAttribute('src'))});
 showTopics();display(0);resume();
 // One mark per minute, sized by the number of subtitle cues. No audio is preloaded.
 const mins=Array(Math.ceil(e.d/60)).fill(0);
 function wave(){const peak=Math.max(1,...mins);$('ticks').innerHTML=mins.map(n=>'<i style="height:'+(12+88*n/peak)+'%"></i>').join('')}
 wave();PIE.load([e]).then(()=>{for(const [ms] of e.v)mins[Math.min(mins.length-1,Math.floor(ms/60000))]++;wave()}).catch(()=>{});
})();
