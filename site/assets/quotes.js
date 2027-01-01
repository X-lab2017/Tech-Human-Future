(()=>{
'use strict';
const $=id=>document.getElementById(id), rows=PIE.lines, site=PIE.site;
const tone=[['活字','#fff6dd','#29271f','#ac3420'],['朱砂','#ad341e','#ffefd5','#ffbd70'],['午夜','#0b2934','#f4f7da','#8ce1d1'],['墨印','#f5f4ef','#171816','#444440']];
const codes=new Map(rows.map((q,i)=>[q[0],i]));
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':');
const no=i=>String(i+1).padStart(2,'0');
let idx=0,style=0,filter='全部',timer,keep=new Set(),last;
const key='thf.cards.v1',pickKey='thf.cards.picks';
let limit=18,picked=[],inbox=[];
try{const saved=JSON.parse(localStorage.getItem(pickKey));if(Array.isArray(saved))picked=[...new Set(saved)].filter(s=>codes.has(s)).slice(0,3)}catch{}
const years=[...new Set(rows.map(q=>PIE.byId.get(q[1]).date.slice(0,4)))].sort().reverse();
for(const y of years)$('when').add(new Option(y+' 年',y));
$('size').textContent=years.at(-1)+' — '+years[0]+'　/　'+new Set(rows.map(q=>q[1])).size+' 期节目里的 '+rows.length+' 句话';
const byDate=rows.map((q,i)=>i).sort((a,b)=>PIE.byId.get(rows[b][1]).date.localeCompare(PIE.byId.get(rows[a][1]).date));
try{keep=new Set(JSON.parse(localStorage.getItem(key))||[])}catch{}
function msg(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,2500)}
const canvas=document.createElement('canvas');
canvas.width=1200;canvas.height=1440;
function paint(q,ep,link){
 const c=canvas.getContext('2d'),[,paper,ink,accent]=tone[style];
 const serif='"Songti SC","Noto Serif CJK SC",STSong,serif';
 function box(x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h)}
 function txt(s,x,y,size,col=ink,font='sans-serif',weight=500,width=994,align='left'){
  c.textAlign=align;c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.fillText(s,x,y,width);
 }
 box(0,0,1200,1440,paper);
 if(style===2){
   c.strokeStyle='#38626a';c.lineWidth=1;
   for(let i=0;i<9;i++){c.beginPath();c.ellipse(1170,180,150+i*44,90+i*27,-.73,0,Math.PI*2);c.stroke()}
   for(let i=0;i<160;i++)box((i*2389+17)%1199,(i*769)%1420,2,2,'#689597');
 }
 if(style===0||style===3){c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(32,32,1136,1376);if(style===0)c.strokeRect(42,42,1116,1356)}
 const [,n,t,group,words]=q;
 txt('后互联网时代的乱弹',101,138,38,ink,serif,700);
 txt('乱弹金句馆    /    '+group+'    № '+no(idx),1098,138,29,ink,'sans-serif',500,560,'right');
 box(100,188,1000,2,ink);
 txt('“',77,456,234,accent,'Georgia,serif',700);
 const size=words.length<18?98:words.length<36?82:70;
 const lines=[];let current='';
 c.font='700 '+size+'px '+serif;
 for(const ch of words){
   if(c.measureText(current+ch).width>948&&!/[，。！？、]/.test(ch)){lines.push(current);current=''}
   current+=ch;
 }
 lines.push(current);
 const dy=size*1.58;
 lines.forEach((s,i)=>txt(s,99,693+dy*(i-(lines.length-1)/2),size,ink,serif,700,1004));
 box(100,1031,1000,2,ink);
 txt(PIE.label(ep)+'　/　'+ep.date+'　/　'+clock(t),100,1122,32,accent,'monospace');
 txt(ep.title,100,1217,47,ink,serif,700,690);
 txt('节目摘句  ·  未经听校  ·  扫码听原音',100,1305,28,ink);
 const qr=PIE.art.qr(site+link);box(845,1084,246,246,'#fff');
 qr.forEach((row,j)=>row.forEach((v,i)=>{if(v)box(869+i*6,1108+j*6,6,6,'#111')}));
 if(last)URL.revokeObjectURL(last);
 const version=q[0]+'-'+style;
 $('download').removeAttribute('href');
 canvas.toBlob(b=>{
   if(!b||version!==rows[idx][0]+'-'+style)return;
   last=URL.createObjectURL(b);$('print').src=$('download').href=last;
   $('download').download='乱弹金句馆-'+n+'-'+clock(t).replaceAll(':','')+'.png';
 },'image/png');
 $('print').alt=words+'　'+ep.full+'　'+clock(t)+'，节目摘句，未经听校';
}
function display(){
 const [id,n,t,,words,context,term,target,name]=rows[idx],e=PIE.byId.get(n);
 const link='listen.html?ep='+n+'&t='+t;
 $('recommend').href='community.html?ep='+n+'&t='+t+'&quote='+id;
 $('fix').href=$('recommend').href+'&mode=fix';
 $('contextTitle').textContent=PIE.label(e)+'　/　'+e.title;
 $('context').textContent=context;
 $('near').innerHTML='<a href="'+link+'">▶ 听这段 '+clock(t)+'</a><a href="stars.html#term='+encodeURIComponent(term)+'">星图 · '+term+' ↗</a>'+(target?'<a href="'+target+'">'+name+' ↗</a>':'');
 $('num').textContent=no(idx)+' / '+rows.length;
 $('pin').textContent=keep.has(id)?'已收藏 ✓':'收藏 ＋';$('pin').setAttribute('aria-pressed',keep.has(id));
 $('formats').innerHTML=tone.map(([label],i)=>'<button data-style="'+i+'" aria-pressed="'+(i===style)+'">'+label+'</button>').join('');
 paint(rows[idx],e,link);
 document.title=words.slice(0,18)+' · 乱弹金句馆';
}
function read(){
 if(location.hash.startsWith('#pick=')){
  inbox=[...new Set(location.hash.slice(6).split(','))].filter(id=>codes.has(id)).slice(0,3);
  if(!inbox.length){wall(true);display();return}
  if(inbox.length){filter='全部';$('when').value='';$('search').value='';idx=codes.get(inbox[0]);display();wall();$('wall').scrollIntoView();return}
 }
 if(location.hash==='#wall'){inbox=[];wall(true);display();$('wall').scrollIntoView();return}
 const [id,v]=location.hash.slice(1).split('&style=');
 idx=codes.get(id)??0;style=tone[+v]?+v:0;display();
}
function choose(i,go=false){
 idx=(i+rows.length)%rows.length;
 history.replaceState(null,'','#'+rows[idx][0]+'&style='+style);display();
 if(go)window.scrollTo(0,0);
}
function ballots(){
 $('selected').hidden=!picked.length;
 $('pickedCount').textContent='已选 '+picked.length+' / 3';
 $('picks').innerHTML=picked.map(id=>'<button data-id="'+id+'" aria-label="移除 '+no(codes.get(id))+'">№ '+no(codes.get(id))+' ×</button>').join('');
}
function togglePick(id){
 if(picked.includes(id))picked=picked.filter(x=>x!==id);
 else if(picked.length===3){msg('已经选了三句，取消一条就可以换选。');return}
 else picked.push(id);
 try{localStorage.setItem(pickKey,JSON.stringify(picked))}catch{msg('选句仅在当前页有效')}
 wall();
}
function wall(reset=false){
 if(reset)limit=18;
 ballots();
 const input=$('search').value.trim().toLowerCase(),year=$('when').value;
 $('incoming').hidden=!inbox.length;
 $('filters').innerHTML=['全部',...new Set(rows.map(q=>q[3])),'已收藏'].map(s=>'<button aria-pressed="'+(s===filter)+'">'+s+'</button>').join('');
 const list=(inbox.length?inbox.map(id=>codes.get(id)):byDate).filter(i=>{
  const [id,n,t,g,words,context,term]=rows[i],e=PIE.byId.get(n);
  if(year&&!e.date.startsWith(year))return false;
  if(filter!=='全部'&&(filter==='已收藏'?!keep.has(id):filter!==g))return false;
  return /^(?:x|sp)?\d+$/i.test(input)?n.toLowerCase()===input:(words+context+e.full+term).toLowerCase().includes(input);
 });
 $('cards').innerHTML=list.slice(0,limit).map(i=>{
   const [id,n,t,g,words]=rows[i],e=PIE.byId.get(n),on=picked.includes(id);
   return '<article><button data-quote="'+i+'"><small>'+no(i)+'　/　'+g+(keep.has(id)?'　★':'')+'</small><strong>'+words+'</strong></button><div class="cardActions"><a href="listen.html?ep='+n+'&t='+t+'">▶ '+PIE.label(e)+' · '+clock(t)+'</a><button class="pick" data-id="'+id+'" aria-pressed="'+on+'">'+(on?'已选 ✓':'＋ 选这句')+'</button></div></article>';
 }).join('')||'<p>没有找到摘句。可以换个词，或看看全部。</p>';
 $('resultCount').textContent='共 '+list.length+' 条　·　显示 '+Math.min(limit,list.length)+' 条';
 $('more').hidden=list.length<=limit;
}
$('more').onclick=()=>{limit+=18;wall()};
$('when').onchange=()=>wall(true);
$('resetWall').onclick=()=>{inbox=[];filter='全部';$('when').value='';$('search').value='';history.replaceState(null,'','#wall');wall(true)};
$('picks').onclick=e=>{const b=e.target.closest('button');if(b)togglePick(b.dataset.id)};
$('copyPicks').onclick=async()=>{
 const url=site+'quotes.html#pick='+picked.join(',');
 const txt=['#乱弹金句 · 我的片单',...picked.map((id,i)=>{const [,n,t,,words]=rows[codes.get(id)];return (i+1)+'．'+words+' 〔'+PIE.label(PIE.byId.get(n))+' '+clock(t)+'〕'}),url].join('\n');
 try{await navigator.clipboard.writeText(txt);msg('已复制，可以粘贴给朋友。')}catch{window.prompt('复制片单',txt)}
};
$('formats').onclick=e=>{if(e.target.dataset.style!==undefined){style=+e.target.dataset.style;choose(idx)}};
$('cards').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.id)togglePick(b.dataset.id);else choose(+b.dataset.quote,true)};
$('filters').onclick=e=>{if(e.target.tagName==='BUTTON'){filter=e.target.textContent;wall(true)}};
$('search').oninput=()=>wall(true);
$('prev').onclick=()=>choose(idx-1);$('next').onclick=()=>choose(idx+1);$('random').onclick=()=>choose(idx+1+Math.floor(Math.random()*(rows.length-1)));
$('pin').onclick=()=>{const id=rows[idx][0];if(keep.has(id))keep.delete(id);else keep.add(id);try{localStorage.setItem(key,JSON.stringify([...keep]))}catch{msg('仅限本次访问保存')}wall();display()};
$('copy').onclick=async()=>{const url=site+'quotes.html#'+rows[idx][0]+'&style='+style;try{await navigator.clipboard.writeText(url);msg('已复制这张字卡的链接')}catch{window.prompt('复制字卡链接',url)}};
read();
wall();window.addEventListener('hashchange',read);
})();
