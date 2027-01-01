/* Listener nominations. Only the listener can publish a card, on another site. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {episodes,byId,site,label}=PIE;
const maxRows=6, maxChars=260, latest=episodes[episodes.length-1];
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(i=>String(i).padStart(2,'0')).join(':');
const second=r=>Math.floor(r[0]/1000);
const plain=s=>s.replace(/[\p{P}\s]/gu,'');
const compact=s=>s.replace(/\s+/gu,' ').trim();
const link=(ep,t)=>'listen.html?ep='+encodeURIComponent(ep.n)+'&t='+t;
const quotes=PIE.lines||[];
let mode='pick',attached=null;
let ep, first=0, last=0, original=null, generation=0;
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
  const ok=byId.has(n)&&t!==null&&t>=0&&t<=target.d;
  let notice='';
  if(!byId.has(n))notice='找不到这个期号，已打开最新一期。';
  else if(!ok)notice='链接中的时间超出范围，已回到本期开头。';
  else if(get('quote')&&!entry)notice='摘句与链接不匹配，请核对本期原文。';
  const kind=query.get('mode')??hash.get('mode');
  return {target,t:ok?t:0,entry:ok?entry:null,notice,kind:['write','fix'].includes(kind)?kind:'pick',explicit:ok&&!!(get('ep')||entry)};
}
// Recordings sometimes have multiple cues in one second. The museum points
// to the first cue at its integer timestamp, even when the quote starts mid-cue.
function locate(rows,time){
  const equal=rows.findIndex(r=>second(r)===time);
  if(equal>=0)return equal;
  const after=rows.findIndex(r=>second(r)>time);
  return after<0?rows.length-1:Math.max(0,after-1);
}
function source(i=first,j=last){
  return ep.v.slice(i,j+1).map(r=>r[2]).join('');
}
function endpoint(i,entry){
  const words=plain(entry[4]);
  for(let j=i;j<ep.v.length&&j<i+maxRows;j++){
    const start=plain(source(i,j)).indexOf(words);
    if(start>=0&&start<plain(ep.v[i][2]).length)return j;
  }
  return -1;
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
  $('sheetName').textContent=fix?'写下勘误建议':'写下推荐理由';
  $('github').textContent=fix?'预览字幕勘误 →':'预览金句提名 →';
  $('clipGuide').textContent=fix?'建议附上公开依据，便于节目组回听核对。':'同一句话已有提名？可以在原帖补充理由，或点一个 👍。';
  $('reason').value=drafts[mode];
  $('reasonLabel').textContent=fix?'哪里有误？应该怎样改？':'为什么选这句？';
  $('reason').placeholder=fix?'请把原文留在上方，在这里写建议改法和依据。':'它让你想起了什么？';
}
async function openEpisode(target,t,entry,notice=''){
  const mine=++generation;
  if(ep!==target){drafts={pick:'',fix:''};$('reason').value=''}
  ep=target;
  $('year').value=ep.date.slice(0,4);
  episodeOptions($('year').value);
  $('episode').value=ep.n;
  $('time').value=clock(t);
  $('timeHint').textContent='本期 '+clock(ep.d)+'　·　可输入时:分:秒、分:秒或总秒数';
  $('listen').href=link(ep,t);
  $('load').textContent='正在翻开本期文字稿…';
  $('editor').disabled=true;
  $('picker').hidden=true;
  $('retry').hidden=true;
  $('error').textContent='';
  $('excerpt').value=$('where').textContent='';
  $('original').hidden=true;
  $('heard').checked=false;
  try{
    await PIE.load([target]);
    if(mine!==generation)return;
    if(!ep.v?.length)throw new Error('empty');
  }catch{
    if(mine!==generation)return;
    $('load').textContent='本期字幕暂未载入。可以稍后重试，或点「读稿回听」打开本期。';
    $('retry').hidden=false;
    $('retry').onclick=()=>openEpisode(target,t,entry,notice);
    return;
  }
  const start=locate(ep.v,t);
  const end=entry?endpoint(start,entry):start;
  if(end<0)notice='暂时无法核对这张卡的原文，已定位到对应字幕，请重新选句。';
  $('editor').disabled=false;
  $('picker').hidden=false;
  select(start,Math.max(start,end),end<0?null:entry,notice);
}
function select(i,j=i,entry=null,notice=''){
  if(i<0||j>=ep.v.length||j<i||j-i>=maxRows)return;
  first=i;last=j;original=entry;
  $('load').textContent=notice;
  $('time').value=clock(second(ep.v[first]));
  $('excerpt').value=entry?entry[4]:source();
  $('heard').checked=false;
  $('prev').disabled=first===0;
  $('next').disabled=first===ep.v.length-1;
  $('less').disabled=last===first;
  $('more').disabled=last-first+1>=maxRows||last===ep.v.length-1;
  $('count').textContent='已选 '+(last-first+1)+' / '+maxRows+' 条';
  $('cues').textContent='';
  for(let k=Math.max(0,first-1);k<=Math.min(ep.v.length-1,last+2);k++){
    const r=ep.v[k],btn=document.createElement('button');
    btn.type='button';
    btn.setAttribute('aria-pressed',String(k>=first&&k<=last));
    const mark=document.createElement('span'),words=document.createElement('span');
    mark.textContent=clock(second(r));
    words.textContent=r[2];
    btn.append(mark,words);
    btn.onclick=()=>{select(k);$('cues').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
    $('cues').append(btn);
  }
  const active=$('cues').children[last-Math.max(0,first-1)];
  // Reveal the newly selected row inside the cue list without moving the page.
  if(active&&$('cues').scrollHeight>$('cues').clientHeight){
    const bottom=active.offsetTop+active.offsetHeight-$('cues').clientHeight;
    $('cues').scrollTop=Math.min(active.offsetTop,Math.max(0,bottom));
  }
  refresh();
}
// Trimming may drop a whole leading row. Keep the first *remaining* cue in
// the card link. Edits are limited to punctuation and one continuous passage.
function draft(){
  const raw=compact($('excerpt').value),reason=compact($('reason').value);
  const needle=plain(raw);
  if(!needle)return {error:'请在原文中保留一句话。'};
  if(raw.length>maxChars)return {error:'这段有点长，请截取其中连续的 '+maxChars+' 字以内。'};
  let offset=plain(source()).indexOf(needle),start=first;
  if(offset<0)return {error:'请只删去首尾或调整标点。勘误时，请在下方填写建议，保留上方原文。'};
  while(start<last&&offset>=plain(ep.v[start][2]).length)offset-=plain(ep.v[start++][2]).length;
  const t=second(ep.v[start]),stamp=clock(t),fix=mode==='fix';
  const entry=original&&plain(original[4])===needle?original:null;
  const kind=fix?'勘误':entry?'听友精选提名':'摘句提名';
  const tag=fix?'建议':'理由';
  const status=$('heard').checked?'我已核对原音':'据字幕，待核音';
  const title=(fix?'[乱弹勘误] ':'[乱弹金句] ')+label(ep)+' · '+stamp+' · '+kind;
  const back=site+link(ep,t);
  return {raw,reason,t,stamp,entry,title,status,back,tag,fix};
}
function refresh(){
  const data=draft();
  const t=data.t??second(ep.v[first]);
  $('original').hidden=!data.entry;
  if(data.entry){
    $('original').href='quotes.html#'+encodeURIComponent(data.entry[0]);
    $('original').target='_blank';
    $('original').rel='noopener noreferrer';
  }
  $('similar').href='https://github.com/X-lab2017/Tech-Human-Future/issues?'+new URLSearchParams({q:'is:issue in:title "'+label(ep)+'" sort:updated-desc'});
  $('where').textContent=label(ep)+'　/　'+clock(t);
  $('listen').href=link(ep,t);
  $('length').textContent=$('reason').value.length+' / 100';
  $('error').textContent=data.error||'';
  $('excerpt').setAttribute('aria-invalid',String(!!data.error));
  return data;
}
function validate(){
  const data=refresh();
  if(data.error){$('excerpt').focus();return null}
  if(!data.reason){
    $('error').textContent=data.fix?'请写明建议改法或需要核实的地方。':'请写一句推荐理由。';
    $('reason').focus();return null;
  }
  return data;
}
function previewClip(){
  const d=validate();
  if(!d)return;
  if(!window.THFPost){$('error').textContent='预览未载入，请刷新后重试。';return}
  const body=[ep.full+'　'+d.stamp,'[读稿回听]('+d.back+')',d.entry?'[原卡]('+site+'quotes.html#'+encodeURIComponent(d.entry[0])+')':'',
    '**字幕摘句**',THFPost.literal(d.raw),'**'+d.tag+'**',THFPost.literal(d.reason),d.status].filter(Boolean).join('\n\n');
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
  if(write&&mode!=='write'&&ep&&!$('editor').disabled)attached={ep,t:draft().t??second(ep.v[first])};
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
  choose(kind);
  if(kind!=='write'){
    if(!ep){
      const r=readRoute();openEpisode(r.target,r.t,r.entry,r.notice);
    }else if(!$('editor').disabled)refresh();
  }
  const query=new URLSearchParams(location.search);
  if(kind==='pick')query.delete('mode');else query.set('mode',kind);
  if(ep&&!$('editor').disabled){
    query.set('ep',ep.n);query.set('t',String(second(ep.v[first])));
    if(original)query.set('quote',original[0]);else query.delete('quote');
  }
  try{history.replaceState(null,'','community.html'+(query.toString()?'?'+query:''))}catch{/* file:// preview */}
}
function start(){
  const r=readRoute();
  attached=r.explicit?{ep:r.target,t:r.t}:null;
  choose(r.kind);
  if(r.kind!=='write')return openEpisode(r.target,r.t,r.entry,r.notice).then(()=>{
    // Expanded captions can move the requested board or voting section.
    if(['#board','#vote'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
  });
}
$('prev').onclick=()=>select(first-1);
$('next').onclick=()=>select(first+1);
$('less').onclick=()=>select(first,last-1);
$('more').onclick=()=>select(first,last+1);
$('reset').onclick=()=>select(first,last,original);
$('year').onchange=()=>{
  const target=episodes.slice().reverse().find(e=>e.date.startsWith($('year').value));
  if(target)openEpisode(target,0);
};
$('episode').onchange=()=>openEpisode(byId.get($('episode').value),0);
$('jump').onsubmit=e=>{
  e.preventDefault();
  const t=parseTime($('time').value);
  if(t===null||t>ep.d){
    $('load').textContent='请输入 00:00:00 到 '+clock(ep.d)+' 之间的时间，可直接填秒数。';
    $('time').focus();return;
  }
  openEpisode(ep,t);
};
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
