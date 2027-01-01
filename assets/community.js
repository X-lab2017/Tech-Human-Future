/* Listener nominations. Only the listener can publish a card, on another site. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {episodes,byId,site,label}=PIE;
const maxChars=100, latest=episodes[episodes.length-1];
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(i=>String(i).padStart(2,'0')).join(':');
const audio=$('audio');
const plain=s=>s.replace(/[\p{P}\s]/gu,'');
const compact=s=>s.replace(/\s+/gu,' ').trim();
const link=(ep,t)=>'listen.html?ep='+encodeURIComponent(ep.n)+'&t='+t;
const quotes=PIE.lines||[];
let mode='pick',attached=null;
let ep, anchor=0, original=null, pending=null, failed=false;
let drafts={pick:'',fix:''};

function parseTime(s){
  const parts=s.trim().replace(/：/g,':').split(':');
  if(parts.length>3||!/^\d{1,6}$/.test(parts[0])||parts.slice(1).some(p=>!/^\d{1,2}$/.test(p)||+p>59))return null;
  return parts.reduce((a,p)=>60*a+Number(p),0);
}
function readRoute(){
  const query=new URLSearchParams(location.search), hash=new URLSearchParams(location.hash.slice(1));
  const params=['ep','t','quote'].some(k=>query.has(k))?query:hash;
  const get=k=>params.get(k);
  let entry=quotes.find(q=>q[0]===get('quote'));
  const n=(get('ep')||entry?.[1]||latest.n).trim().toUpperCase();
  const target=byId.get(n)||latest;
  const t=parseTime(get('t')??String(entry?.[2]??0));
  if(entry&&(entry[1]!==target.n||entry[2]!==t))entry=null;
  const ok=byId.has(n)&&t!==null&&t>=0&&t<target.d;
  let notice='';
  if(!byId.has(n))notice='找不到这个期号，已打开最新一期。';
  else if(!ok)notice='链接中的时间超出范围，已回到本期开头。';
  else if(get('quote')&&!entry)notice='摘句与链接不匹配，请回听本期原音。';
  const kind=query.get('mode')??hash.get('mode');
  return {target,t:ok?t:0,entry:ok?entry:null,notice,kind:['write','fix'].includes(kind)?kind:'pick',explicit:ok&&!!(get('ep')||entry)};
}
function yearOptions(){
  for(const y of new Set(episodes.slice().reverse().map(e=>e.date.slice(0,4)))){
    $('year').add(new Option(y+' 年',y));
  }
}
function episodeOptions(y){
  $('episode').textContent='';
  for(const e of episodes.slice().reverse()){
    if(e.date.startsWith(y))$('episode').add(new Option(e.full,e.n));
  }
}
function captions(){
  const fix=mode==='fix';
  $('sheetName').textContent=fix?'写下勘误建议':'推荐一句话';
  $('github').textContent=fix?'预览听友勘误 →':'预览金句提名 →';
  $('clipGuide').textContent=fix?'可以只标记时间，写明需要核实的地方。':'同一句话已有提名？可以在原帖补充理由，或点一个 👍。';
  $('reason').value=drafts[mode];
  $('reasonLabel').textContent=fix?'哪里需要再听一遍？':'为什么选这句？';
  $('reason').placeholder=fix?'请写建议改法或核对线索。':'它让你想起了什么？';
  $('excerpt').placeholder=fix?'需要核对的片段（可不填）':'写下你听到的那句话…';
  $('excerptHint').textContent=original?'原卡只可调整标点，勘误请写在下方。':'按原音记录，限 100 字。';
  $('reset').hidden=!original;
}
// The selected time stays fixed during playback. Only explicit user action
// moves the reference that will be attached to the public contribution.
function transport(){
  const seconds=pending??Math.floor(audio.currentTime||0);
  $('elapsed').textContent=clock(seconds);
  $('seek').value=seconds;
  $('seek').setAttribute('aria-valuetext',clock(seconds));
  $('play').textContent=failed?'重试播放':!audio.paused?'Ⅱ 暂停':audio.ended?'▶ 再听':seconds?'▶ 从这听':'▶ 从头听';
  $('mark').disabled=pending!==null||seconds===anchor||seconds>=ep.d;
}
function seek(t){
  pending=t;
  if(audio.readyState>=1&&!failed){
    audio.currentTime=t;
    pending=null;
  }
  transport();
}
function audioFailure(){
  failed=true;
  pending=anchor;
  $('audioError').textContent='原音暂时无法播放。可打开收听页，在其他平台收听。';
  transport();
}
audio.onloadedmetadata=()=>{if(pending!==null)seek(pending)};
audio.onplaying=audio.onpause=audio.onended=audio.ontimeupdate=transport;
audio.onerror=audioFailure;
$('play').onclick=()=>{
  if(!audio.paused&&!failed){audio.pause();return}
  if(!applyTime())return;
  const target=ep;
  if(!audio.getAttribute('src')||failed){
    failed=false;
    $('audioError').textContent='';
    audio.src=ep.audio;
  }
  if(audio.ended)seek(anchor);
  audio.play().catch(err=>{if(err.name!=='AbortError'&&target===ep)audioFailure()});
  transport();
};
// Coordinate playback across pages without overwriting an episode bookmark
// for a short fact-check.
PIE.progress?.watch(audio,()=>ep,()=>false);
function updateURL(){
  const query=new URLSearchParams();
  if(mode!=='pick')query.set('mode',mode);
  if(mode!=='write'||$('attach').checked){
    query.set('ep',ep.n);query.set('t',String(anchor));
    if(original)query.set('quote',original[0]);
  }
  try{history.replaceState(null,'','community.html?'+query)}catch{/* file:// */}
}
function select(t,entry=null,notice=''){
  if(original!==entry||entry){
    $('excerpt').value=entry?entry[4]:'';
    original=entry;
  }
  anchor=t;
  $('load').textContent=notice;
  $('time').value=clock(t);
  $('time').setAttribute('aria-invalid','false');
  $('heard').checked=false;
  captions();
  refresh();
}
function move(t,keepPlaying=false){
  select(t,original&&original[2]===t?original:null);
  if(keepPlaying)transport();else seek(t);
  updateURL();
}
$('seek').oninput=()=>move(+$('seek').value);
$('mark').onclick=()=>{if(!$('mark').disabled)move(Math.floor(audio.currentTime),true)};
function openEpisode(target,t,entry=null,notice=''){
  if(ep!==target){
    if(ep){
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    $('audioError').textContent='';
    failed=false;
    drafts={pick:'',fix:''};
    $('excerpt').value='';
    ep=target;
  }
  $('year').value=ep.date.slice(0,4);
  episodeOptions($('year').value);
  $('episode').value=ep.n;
  $('timeHint').textContent='本期 '+clock(ep.d)+' · 可填时:分:秒、分:秒或秒数';
  $('seek').max=ep.d-1;
  $('editor').disabled=false;
  select(t,entry,notice);
  seek(t);
}
function draft(){
  const raw=compact($('excerpt').value),reason=compact($('reason').value);
  const needle=plain(raw),fix=mode==='fix';
  if(raw.length>maxChars)return {error:'请截取 '+maxChars+' 字以内的一句话。'};
  if(!needle&&(!fix||raw))return {error:'请写下你听到的那句话。'};
  if(original&&plain(original[4])!==needle)return {error:'请保留金句原文，勘误建议写在下方。'};
  const t=anchor,stamp=clock(t),entry=original;
  const kind=fix?'勘误':entry?'听友精选提名':'摘句提名';
  const tag=fix?'建议':'理由';
  const status=$('heard').checked?'我已核对原音':'请节目组回听核对';
  const title=(fix?'[乱弹勘误] ':'[乱弹金句] ')+label(ep)+' · '+stamp+' · '+kind;
  const back=site+link(ep,t);
  return {raw,reason,t,stamp,entry,title,status,back,tag,fix};
}
function refresh(){
  $('original').hidden=!original;
  if(original){
    $('original').href='quotes.html#'+encodeURIComponent(original[0]);
    $('original').target='_blank';
    $('original').rel='noopener noreferrer';
  }
  $('similar').href='https://github.com/X-lab2017/Tech-Human-Future/issues?'+new URLSearchParams({q:'is:issue in:title "'+label(ep)+'" sort:updated-desc'});
  $('where').textContent=label(ep)+'　/　'+clock(anchor);
  $('listen').href=link(ep,anchor);
  $('length').textContent=$('reason').value.length+' / 100';
  $('error').textContent='';
  $('excerpt').setAttribute('aria-invalid','false');
}
function applyTime(){
  const t=parseTime($('time').value);
  if(t===null||t>=ep.d){
    $('time').setAttribute('aria-invalid','true');
    $('load').textContent='请输入 00:00:00 至 '+clock(ep.d-1)+' 之间的时间，也可直接填秒数。';
    $('time').focus();return false;
  }
  if(t!==anchor)move(t);
  else{
    $('time').value=clock(t);
    $('time').setAttribute('aria-invalid','false');
    $('load').textContent='';
  }
  return true;
}
function previewClip(){
  if(!applyTime())return;
  const d=draft();
  if(d.error){$('error').textContent=d.error;$('excerpt').setAttribute('aria-invalid','true');$('excerpt').focus();return}
  if(!d.reason){
    $('error').textContent=d.fix?'请写明建议改法或需要核实的地方。':'请写一句推荐理由。';
    $('reason').focus();return;
  }
  if(!window.THFPost){$('error').textContent='预览未载入，请刷新后重试。';return}
  const body=[ep.full+'　'+d.stamp,'[回听原音]('+d.back+')',d.entry?'[原卡]('+site+'quotes.html#'+encodeURIComponent(d.entry[0])+')':'',
    d.raw?(d.entry?'**金句原卡**':d.fix?'**听友标记的片段**':'**听友记录的原话**'):'',
    d.raw?THFPost.literal(d.raw):'','**'+d.tag+'**',THFPost.literal(d.reason),d.status].filter(Boolean).join('\n\n');
  THFPost.preview({title:d.title,body,template:d.fix?'correction.md':'quote.md'});
}
function previewMessage(){
  const subject=compact($('subject').value),message=$('message').value.trim();
  if(!subject||!message){
    $('messageError').textContent=!subject?'请先写一个标题。':'请写下想讨论的内容。';
    $(!subject?'subject':'message').focus();return;
  }
  if(!window.THFPost){$('messageError').textContent='预览未载入，请刷新后重试。';return}
  $('messageError').textContent='';
  const topic=$('topic').value;
  const clip=attached&&$('attach').checked?'\n\n[回听 '+label(attached.ep)+' '+clock(attached.t)+']('+site+link(attached.ep,attached.t)+')':'';
  THFPost.preview({title:'[听友来信] '+topic+' · '+subject,body:'**'+topic+'**\n\n'+THFPost.literal(message)+clip,template:'feedback.md'});
}
function choose(kind){
  const write=kind==='write';
  if(write&&mode!=='write'&&ep){audio.pause();attached={ep,t:anchor}}
  mode=kind;
  $('clips').hidden=write;$('letters').hidden=!write;
  $('rules').hidden=kind!=='pick'&&location.hash!=='#vote';
  for(const key of ['pick','fix','write'])$(key+'Mode').setAttribute('aria-pressed',String(key===kind));
  if(write){
    $('attachRow').hidden=!attached;
    $('attachment').textContent=attached?'附上 '+label(attached.ep)+' '+clock(attached.t)+' 的回听链接':'';
    $('attach').checked=false;
  }else captions();
}
function switchKind(kind){
  if(kind===mode)return;
  if(mode!=='write'&&!applyTime())return;
  choose(kind);
  if(kind!=='write')refresh();
  updateURL();
}
function start(){
  const r=readRoute();
  choose(r.kind==='write'?'pick':r.kind);
  openEpisode(r.target,r.t,r.entry,r.notice);
  if(r.kind==='write'){
    choose('write');
    if(r.explicit){$('attach').checked=true;$('topic').value='聊节目'}
    else{attached=null;$('attachRow').hidden=true}
    $('messageError').textContent=r.notice;
  }
}
$('reset').onclick=()=>{if(original){$('excerpt').value=original[4];$('heard').checked=false;refresh()}};
$('year').onchange=()=>{
  const target=episodes.slice().reverse().find(e=>e.date.startsWith($('year').value));
  if(target){openEpisode(target,0);updateURL()}
};
$('episode').onchange=()=>{openEpisode(byId.get($('episode').value),0);updateURL()};
$('jump').onsubmit=e=>{e.preventDefault();const t=anchor;if(applyTime()&&t===anchor)seek(anchor)};
$('listen').onclick=e=>{if(!applyTime())e.preventDefault()};
$('attach').onchange=updateURL;
for(const kind of ['pick','fix','write'])$(kind+'Mode').onclick=()=>switchKind(kind);
$('subject').oninput=()=>{$('messageError').textContent=''};
$('message').oninput=()=>{$('messageCount').textContent=$('message').value.length+' / 2000';$('messageError').textContent=''};
$('writePreview').onclick=previewMessage;
$('excerpt').oninput=()=>{$('heard').checked=false;refresh()};
$('reason').oninput=()=>{drafts[mode]=$('reason').value;refresh()};
$('heard').onchange=refresh;
$('github').onclick=previewClip;
window.addEventListener('hashchange',()=>{if(/(^#|&)(ep|quote|t|mode)=/.test(location.hash))start()});
yearOptions();
start();
})();
