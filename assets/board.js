// The read-only public index is fetched on request. No listener text is sent or persisted.
(()=>{
'use strict';
// Hand-edited alongside weekly updates. Keep only public outcomes and on-site links.
const replies=[];
const $=id=>document.getElementById(id);
const repo='X-lab2017/Tech-Human-Future';
const base='https://github.com/'+repo+'/issues/';
const api='https://api.github.com/repos/'+repo+'/issues?state=all&sort=updated&direction=desc&per_page=30';
const issueNumber=$('boardNumber'),error=$('boardError'),feed=$('boardFeed'),status=$('boardStatus'),load=$('boardLoad');
function issueLink(n){
  const a=document.createElement('a');
  a.href=base+n;
  a.rel='noopener noreferrer';
  a.target='_blank';
  return a;
}
const outcomes=$('boardReplies');
for(const reply of replies){
  if(!reply)continue;
  const {number,text,href}=reply;
  if(!Number.isSafeInteger(number)||number<1||typeof text!=='string'||!text.trim()||
     typeof href!=='string'||!/^(?:listen|quotes|five|index|stars|soundprint|lab|map|library)\.html(?:[?#][a-zA-Z0-9%._=&#~-]+)?$/.test(href))continue;
  const li=document.createElement('li'),page=document.createElement('a'),issue=issueLink(number);
  page.href=href;
  page.textContent=text.trim()+' →';
  issue.textContent='#'+number+' ↗';
  issue.setAttribute('aria-label','在 GitHub 回看第 '+number+' 号讨论');
  li.append(page,issue);
  outcomes.append(li);
}
outcomes.hidden=!outcomes.children.length;
$('boardProcess').hidden=!outcomes.hidden;
issueNumber.oninput=()=>{
  error.textContent='';
  issueNumber.setAttribute('aria-invalid','false');
};
$('boardFind').onsubmit=event=>{
  event.preventDefault();
  const n=issueNumber.value.trim();
  if(!/^[1-9][0-9]*$/.test(n)||!Number.isSafeInteger(Number(n))){
    error.textContent='请输入正整数编号，省略开头的 #。';
    issueNumber.setAttribute('aria-invalid','true');
    issueNumber.focus();
    return;
  }
  issueNumber.oninput();
  issueLink(n).click();
};
function item(issue){
  if(!issue||typeof issue!=='object'||'pull_request' in issue||typeof issue.title!=='string')return;
  const category=/^\[(乱弹金句|乱弹勘误|字幕纠错|十年之约|听友来信)\]/.exec(issue.title);
  if(!category||!Number.isSafeInteger(issue.number)||issue.number<1||
    !Number.isSafeInteger(issue.comments)||issue.comments<0||
    !['open','closed'].includes(issue.state)||typeof issue.updated_at!=='string'||!Number.isFinite(Date.parse(issue.updated_at)))return;
  const li=document.createElement('li'),a=issueLink(issue.number);
  const head=document.createElement('b'),state=document.createElement('span'),
    date=document.createElement('time'),count=document.createElement('span');
  head.textContent=(category[1]==='字幕纠错'?'乱弹勘误':category[1])+'　#'+issue.number;
  state.textContent=issue.state==='open'?'进行中':'已关闭';
  if(issue.state==='closed')state.className='board-closed';
  date.dateTime=issue.updated_at;
  date.textContent=new Date(issue.updated_at).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'})+' 更新';
  count.textContent=issue.comments+' 条评论 ↗';
  a.append(head,state,date,count);
  li.append(a);
  return li;
}
// Served with the site. Never replace these records with an empty array on fetch failure.
const asOf=globalThis.THFThreads?.asOf;
let current='';
if(/^\d{4}-\d{2}-\d{2}$/.test(asOf)&&Array.isArray(globalThis.THFThreads?.items)){
  const snapshot=globalThis.THFThreads.items.slice(0,30).filter(Boolean).map(row=>item({
    number:row.number,state:row.state,comments:row.comments,title:'['+row.category+']',
    updated_at:row.day+'T00:00:00+08:00'
  })).filter(Boolean);
  if(snapshot.length)feed.append(...snapshot);
  feed.hidden=!snapshot.length;
  current='官网摘要 · '+asOf+' 核对，'+(snapshot.length?'收录 '+snapshot.length+' 条近期讨论。':'当时的近期记录里还没有这四类来信。');
  status.textContent=current;
}
load.onclick=async()=>{
  if(load.disabled)return;
  load.disabled=true;
  status.textContent='正在读取公开讨论…';
  let timer,timedOut=false;
  try{
    const controller=new AbortController();
    timer=setTimeout(()=>{timedOut=true;controller.abort()},8000);
    const response=await fetch(api,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',
      cache:'no-store',redirect:'error',signal:controller.signal});
    if(!response.ok)throw new Error('unavailable');
    const records=await response.json();
    if(!Array.isArray(records))throw new Error('invalid');
    const items=records.slice(0,30).map(item).filter(Boolean);
    feed.replaceChildren();
    feed.hidden=!items.length;
    if(items.length){
      feed.append(...items);
      current='刚从 GitHub 读取到 '+items.length+' 条来信。点开原帖，查看回复或接着聊。';
    }else current='刚从 GitHub 读取的记录里暂时没有这四类来信。欢迎寄出你的第一封。';
    status.textContent=current;
  }catch{
    status.textContent=(current?current+'　':'')+(timedOut?'读取 GitHub 超时。':'暂时读不到 GitHub 的更新。')+
      '可点「全部公开讨论」查看，或记下编号，稍后再来。';
  }finally{
    clearTimeout(timer);
    load.disabled=false;
    load.textContent='查看实时更新';
  }
};
})();
