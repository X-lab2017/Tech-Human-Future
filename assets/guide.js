/* 同一份节目手册供首页播放器和单集读稿页使用。所有站外数据由编辑发布。 */
(()=>{
'use strict';
const safe=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=s=>[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':');
const out=(url,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">'+safe(text)+' ↗</a>';
const read=(e,t)=>'listen.html?ep='+encodeURIComponent(e.n)+'&t='+t;
const speak=(e,t)=>'community.html?mode=write&ep='+encodeURIComponent(e.n)+(t==null?'':'&t='+t);
const rss='https://proxy.wavpub.com/pie.xml';
function latestBefore(rows,t,key){
 for(let i=rows.length-1;i>=0;i--)if(Number(rows[i].dataset[key])<=t)return i;
 return -1;
}
function edition(e){
 const n=e.n,p=PIE.programmes?.[n],raw=PIE.shownotes?.[n],sites=PIE.platforms||{};
 const x=PIE.conversations?.[n],bv=sites.videos?.[n],b=sites.videoTalk?.[n];
 const video=bv&&('https://www.bilibili.com/video/'+bv+'/'),xyz=x&&('https://www.xiaoyuzhoufm.com/episode/'+x.id);
 const links=[video?[video,'B 站视频']:[sites.season,'B 站合集'],xyz?[xyz,'小宇宙单集']:[sites.xyz,'小宇宙节目页'],
   [e.homepage,'声湃'],[sites.apple?.[n],'Apple 播客'],[rss,'RSS']].filter(v=>v[0]).map(v=>out(...v)).join('');
 const official=raw?.chapters?.length>0;
 const base=official?raw.chapters:e.ch.length>1?e.ch:[];
 const sections=p?.sections||base.map(([t,name])=>({t,name,items:[]}));
 const source=p?.source||(official?'声湃订阅源时间轴':'文字稿话题索引');
 const intro=p?.intro||raw?.summary.split('\n')[0]||'';
 const talks=[];
 if(video&&b)talks.push({...b,platform:'B 站',url:video});
 if(xyz)talks.push({...x,platform:'小宇宙',url:xyz});
 return {e,links,sections,source,intro,ask:p?.ask,summary:raw?.summary||'',talks};
}
const seek=(s,name,cls='')=>'<button type="button" class="g-seek '+cls+'" data-jump-to="'+s+'" aria-label="从 '+clock(s)+' 播放 '+safe(name)+'"><span>▷ '+clock(s)+'</span><b>'+safe(name)+'</b></button>';
function outline(g){
 const total=g.sections.reduce((n,s)=>n+s.items.length,0);
 return '<div class="g-origin"><span>'+safe(g.source)+'　·　'+g.sections.length+(total?' 章 '+total+' 节':' 个话题')+'</span>'+
  (total?'<button type="button" data-expand aria-expanded="false">展开导读 ＋</button>':'')+'</div>'+
  '<div class="g-chapters'+(g.sections.length===5?' g-five':'')+'">'+g.sections.map((s,i)=>'<div class="g-chapter" data-start="'+s.t+'">'+
   '<div class="g-title"><em>'+String(i+1).padStart(2,'0')+'</em>'+seek(s.t,s.name)+'</div>'+
   s.items.map(([t,name,desc])=>'<div class="g-sub">'+seek(t,name)+'<p hidden>'+safe(desc)+'</p></div>').join('')+
  '</div>').join('')+'</div>';
}
function related(e){
 const clips=[];
 for(const [,n,t,,quote] of PIE.lines||[])if(n===e.n)clips.push([t,'金句馆 · '+quote]);
 for(const [name,n,t,,rec] of PIE.reading?.notes||[])if(String(n)===e.n)clips.push([t,'乱弹书房 · '+(rec?'节目荐读':'节目提及')+'《'+name+'》']);
 for(const group of PIE.guides)for(const [n,t,label] of group.items)if(n===e.n)clips.push([t,'主题听单 · '+label]);
 return clips.length?'<div class="g-more"><strong>展馆选段</strong>'+clips.sort((a,b)=>a[0]-b[0]).map(([s,n])=>seek(s,n)).join('')+'</div>':'';
}
function info(g,home){
 const {e,summary,links}=g,clips=related(e);
 return '<div class="g-info"><div><strong>节目简介</strong>　'+out(e.homepage,'声湃原页')+
  '<p>'+safe(summary||g.intro||e.title)+'</p></div><div>'+ (home&&clips?'':'<strong>在其他平台收听</strong><div class="g-links">'+links+
  '</div><small>「节目页」和「合集」可浏览往期。不同平台剪辑和时间码可能有差异。</small>')+
  (!g.sections.length?'<p>这一期还没有分章。记得某个话题从哪里开始？欢迎附上时间点，帮大家补充目录。</p>'+out(speak(e),'提供时间点'):'')+clips+'</div></div>';
}
function replies(g,here){
 const {e,talks}=g;
 return talks.map(t=>'<div class="g-origin"><span>'+safe(t.platform)+' · '+t.plays.toLocaleString('zh-CN')+' 播放　'+
  (t.danmu!=null?t.danmu+' 弹幕　':'')+t.comments+' 评论</span>'+out(t.url,'去 '+t.platform+' 看原讨论')+'</div>'+
  '<div class="g-cards">'+t.notes.map(([at,note])=>'<div><p>'+safe(note)+'</p><div class="g-links">'+
  (at==null?'':here?seek(at,'回听相关片段','g-short'):out(read(e,at),'回听 '+clock(at)))+
  out(speak(e,at),at==null?'公开来信':'聊这段')+'</div></div>').join('')+'</div>'+
  '<small>公开讨论摘意 · 读数采集于 '+safe(t.date)+'</small>').join('');
}
function community(g,home){
 const {e,ask}=g;
 const archive=home?PIE.episodes.slice().reverse().filter(v=>v!==e&&(PIE.conversations?.[v.n]||PIE.platforms?.videoTalk?.[v.n])):[];
 const others=archive.length?'<div class="g-archive"><label>往期回声 <select aria-label="选择往期听友讨论" data-older>'+
  archive.map(v=>'<option value="'+safe(v.n)+'">'+safe(v.full)+'</option>').join('')+'</select></label>'+
  '<div data-history>'+replies(edition(archive[0]),false)+'</div></div>':'';
 return (ask?'<div class="g-question"><b>节目里的一问</b>'+seek(...ask)+out(speak(e,ask[0]),'说说你的答案')+'</div>':'')+
  replies(g,true)+
  '<div class="g-join">'+(g.talks.length?'还有不同看法？':'你想接着聊哪一句？')+' '+out(speak(e),'给本期写公开信')+
   out('community.html#board','查看来信与回音')+'</div>'+others;
}
function mount(host,e,{play,toggle,home=false,open='chapters'}){
 const g=edition(e);
 const sectionIds=g.sections.length?['chapters','info','talk']:['info','talk'];
 const quick=home&&host.querySelector('#quick'),bonus=home&&host.querySelector('#accessories');
 const indexBtn=home&&host.querySelector('#allChapters'),cuts=home&&host.querySelector('#cuts');
 if(quick)sectionIds.unshift('quick');
 const labels={quick:'本期三问',chapters:'本期目录',info:'节目资料',talk:'听友回声'};
 const panels={quick:()=>'',chapters:()=>outline(g),info:()=>info(g,home),talk:()=>community(g,home)};
 const q=s=>host.querySelector(s);
 host.innerHTML='<div class="g-top"><div role="group" aria-label="节目手册">'+sectionIds.map(k=>'<button type="button" '+(k==='quick'?'id="selectorName" ':'')+'data-view="'+k+'" aria-controls="'+host.id+'-'+k+'">'+labels[k]+'</button>').join('')+
  '</div><div class="g-player"><button type="button" data-toggle>播放</button><span data-clock>00:00:00</span>'+
  '<button type="button" data-share>复制回听链接</button><a data-speak target="_blank" rel="noopener noreferrer">聊这段 ↗</a></div></div>'+
  '<div role="status" class="g-message"></div>'+
  sectionIds.map(k=>'<div hidden data-panel="'+k+'" id="'+host.id+'-'+k+'">'+panels[k]()+'</div>').join('');
 const chapters=[...host.querySelectorAll('[data-start]')],jumps=[...host.querySelectorAll('.g-chapters [data-jump-to]')];
 if(quick){
  q('[data-panel="quick"]').append(quick);
  q('[data-panel="info"]').append(bonus);
  if(g.sections.length){
   const origin=q('.g-origin'),tools=document.createElement('div');
   tools.className='indices';
   const expand=q('[data-expand]');
   if(expand)tools.append(expand);
   tools.append(indexBtn);origin.append(tools);
  }else indexBtn.hidden=true;
  // Only the primary player handles transport. Keep two context actions in the guide.
  q('[data-toggle]').hidden=true;q('[data-clock]').hidden=true;
  const narrow=matchMedia('(max-width:680px)');
  function place(){(narrow.matches?host:q('.g-top')).append(q('.g-player'))}
  place();narrow.addEventListener?.('change',place);
 }
 const display=q('[data-clock]'),toggleBtn=q('[data-toggle]'),share=q('[data-share]'),write=q('[data-speak]'),msg=q('.g-message');
 let point=-1,current=-1,copyTimer;
 function indices(show){
  if(!quick||!g.sections.length)return;
  q('.g-chapters').hidden=show;
  const expand=q('[data-expand]');
  if(expand)expand.hidden=show;
  (show?q('[data-panel="chapters"]'):quick).append(cuts);
 }
 function select(view){
  const which=sectionIds.includes(view)?view:sectionIds[0];
  if(quick&&which!=='chapters'&&indexBtn.getAttribute('aria-expanded')==='true')indexBtn.click();
  for(const id of sectionIds){
   q('[data-view="'+id+'"]').setAttribute('aria-pressed',String(which===id));
   q('[data-panel="'+id+'"]').hidden=which!==id;
  }
 }
 function position(second){
  const t=Math.max(0,Math.min(e.d-1,Math.floor(second)));
  if(point===t)return;
  point=t;display.textContent=clock(t);write.href=speak(e,t);
  const index=latestBefore(jumps,t,'jumpTo');
  if(index===current)return;
  if(current>=0)jumps[current].removeAttribute('aria-current');
  current=index;
  if(index>=0)jumps[index].setAttribute('aria-current','time');
  const selected=latestBefore(chapters,t,'start');
  chapters.forEach((el,i)=>el.classList.toggle('is-current',i===selected));
 }
 function status(on,message=''){
  toggleBtn.textContent=on?'Ⅱ 暂停':'▶ 播放';
  msg.textContent=home&&message.includes('无法加载')?message:'';
 }
 host.onclick=async event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.dataset.jumpTo!=null){play(Number(b.dataset.jumpTo));return}
  if(b.dataset.view){select(b.dataset.view);return}
  if(b===toggleBtn){toggle();return}
  if(b===share){
   const url=PIE.site+read(e,point);
   try{await navigator.clipboard.writeText(url);clearTimeout(copyTimer);share.textContent='已复制';copyTimer=setTimeout(()=>share.textContent='复制回听链接',2000)}
   catch{window.prompt('复制这个回听链接',url)}
   return;
  }
  if(b.hasAttribute('data-expand')){
   const show=b.getAttribute('aria-expanded')!=='true';
   b.setAttribute('aria-expanded',String(show));b.textContent=show?'收起导读 −':'展开导读 ＋';
   host.querySelectorAll('.g-sub p').forEach(p=>p.hidden=!show);
  }
 };
 host.onchange=event=>{
  if(!event.target.hasAttribute('data-older'))return;
  const other=PIE.byId.get(event.target.value);
  if(other)q('[data-history]').innerHTML=replies(edition(other),false);
 };
 select(open);position(0);status(false);
 return {position,status,select,indices};
}
PIE.guide={edition,mount};
})();
