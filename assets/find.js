/* Find a recording, not a quotation. Load only the numeric topic index on demand. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const params=new URLSearchParams(location.search);
 if(PIE.byId.has(params.get('ep')?.toUpperCase()))return;
 $('finder').hidden=false;
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clock=s=>[s/3600,s/60%60,s%60].map(i=>String(Math.floor(i)).padStart(2,'0')).join(':');
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s，。？！、：；,.:;?!“”《》「」]/gu,'');
 const key=s=>s.toUpperCase().replace(/^第\s*(\d+)\s*期$/,'$1');
 const q=(params.get('q')||'').trim().slice(0,120);
 $('question').value=q;
 $('ask').onsubmit=ev=>{
  const value=$('question').value.trim();
  if(!value){ev.preventDefault();$('question').focus()}
  if(PIE.byId.has(key(value))){ev.preventDefault();location.href='listen.html?ep='+encodeURIComponent(key(value))}
 };
 const prompts=['点名限制一家公司使用，还算开源吗？','读一张新榜单之前，应该先问什么？','武汉过早'];
 $('prompts').innerHTML=prompts.map(s=>'<a href="listen.html?q='+encodeURIComponent(s)+'">'+esc(s)+'</a>').join('');
 if(!q){
  if(params.has('ep'))$('found').textContent='找不到这一期。试试别的期号或话题。';
  return;
 }
 $('prompts').hidden=true;
 const needle=norm(q),sky=PIE.sky,results=new Map();
 const id=key(q);
 if(PIE.byId.has(id))results.set(id,{e:PIE.byId.get(id),t:0,label:'',score:200});
 // Only return a timestamp when the evidence carries one. Do not invent times for whole-show matches.
 function add(n,t,label,score){
  const e=PIE.byId.get(String(n));
  if(!e||!Number.isInteger(t)||t<0||t>=e.d||score<=(results.get(e.n)?.score??0))return;
  results.set(e.n,{e,t,label,score});
 }
 function match(n,t,label,words=label){
  const s=norm(words);
  if(s.includes(needle))add(n,t,label,needle===s?120:100);
  else if(s.length>=3&&needle.includes(s))add(n,t,label,85+Math.min(14,s.length));
 }
 function render(loading=false,partial=false){
  const rows=[...results.values()].sort((a,b)=>b.score-a.score||b.e.date.localeCompare(a.e.date));
  let limit=6;
  $('found').textContent=(rows.length?'找到 '+rows.length+' 期相关节目':loading?'正在找节目…':'没有找到相关节目，试试更短的关键词。')+(partial?' 部分年份的话题索引暂时无法加载。':'');
  $('prompts').hidden=!!rows.length||loading;
  function draw(){
   $('answers').innerHTML=rows.slice(0,limit).map(({e,t,label})=>{
    const url='listen.html?ep='+encodeURIComponent(e.n)+'&amp;t=';
    return '<article><div><small>'+esc(PIE.label(e))+' · '+esc(e.date)+'</small><h2><a href="'+url+'0">'+esc(e.title)+'</a></h2>'+
     (label?'<p>'+esc(label)+'</p>':'')+'</div><div class="paths"><a href="'+url+'0">▶ 从头听</a>'+
     (t?'<a href="'+url+t+'">从 '+clock(t)+' 听</a>':'')+'</div></article>';
   }).join('');
   $('further').hidden=rows.length<=limit;
  }
  draw();
  $('further').onclick=()=>{const count=limit;limit+=6;draw();$('answers').children[count]?.querySelector('a').focus({preventScroll:true})};
 }
 if(!needle||results.has(id)){render();return}
 for(const e of PIE.episodes){
  match(e.n,0,'',e.title);
  for(const [t,name] of e.ch)match(e.n,t,name);
  for(const item of PIE.guide.edition(e).sections){
   match(e.n,item.t,item.name);
   for(const [t,name] of item.items)match(e.n,t,name);
  }
 }
 for(const [n,t,question] of sky.questions)match(n,t,question);
 for(const g of PIE.guides)for(const [n,t,note] of g.items){match(n,t,g.title,note);match(n,t,g.title)}
 for(const [title,n,t] of PIE.reading?.notes||[])match(n,t,'《'+title+'》',title);
 for(const [,n,t,group,quote] of PIE.lines)match(n,t,'金句馆 · '+group,quote);
 for(const [n,items] of Object.entries(PIE.questions))for(const [t,question] of items)match(n,t,question);
 // Longest non-overlapping aliases first. Keep Latin words such as "AI" distinct from "OpenAI".
 // A specific question or named chapter already has an editorial match.
 if([...results.values()].some(row=>row.score===120)&&!sky.terms.some(([name,,forms])=>[name,...forms].some(x=>norm(x)===needle))){
  for(const [n,row] of results)if(row.score!==120)results.delete(n);
  render();return;
 }
 const tokens=[];
 sky.terms.forEach(([name,,forms],i)=>{
  for(const a of [name,...forms]){
   const word=norm(a);
   if(word.length<2)continue;
   const start=needle.indexOf(word);
   if(start<0)continue;
   const end=start+word.length;
   if((/^[a-z]/.test(word)&&/[a-z]/.test(needle[start-1]||''))||(/[a-z]$/.test(word)&&/[a-z]/.test(needle[end]||'')))continue;
   tokens.push({start,end,word,i,name});
  }
 });
 const picks=new Map();
 for(const it of tokens.sort((a,b)=>b.word.length-a.word.length)){
  if(!picks.has(it.i)&&![...picks.values()].some(o=>it.start<o.end&&it.end>o.start))picks.set(it.i,it);
 }
 if(!picks.size){render();return}
 render(true);
 async function terms(){
  const files=await Promise.allSettled(sky.years.map(y=>new Promise((ok,err)=>{
   const s=document.createElement('script');
   s.src='assets/stars/'+y+'.js';s.onload=ok;s.onerror=err;document.head.append(s);
  })));
  for(const part of Object.values(sky.parts))for(const [n,rows] of Object.entries(part)){
   for(const [t,...ids] of rows){
    const omit=Array.isArray(ids.at(-1))?ids.pop():[];
    const chosen=ids.filter(i=>picks.has(i)&&!omit.some(([a,b])=>(i===a||i===b)&&picks.has(a)&&picks.has(b)&&picks.get(i).word.length<picks.get(i===a?b:a).word.length));
    if(!chosen.length||(chosen.length===1&&picks.size>1))continue;
    const score=chosen.length===1?45:Math.min(110,78+chosen.length*10);
    add(n,t,chosen.slice(0,3).map(i=>picks.get(i).name).join(' · '),score);
   }
  }
  render(false,files.some(f=>f.status==='rejected'));
 }
 terms();
})();
