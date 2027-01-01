/* The reading room is a view over the shared, time-coded atlas. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const escape=value=>String(value).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
  const clean=v=>v.normalize('NFKC').replace(/[\s·、，。！？《》“”]/g,'').toLowerCase();
  const time=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(s=>String(s).padStart(2,'0')).join(':');
  const match=(e,t)=>({e,t,year:e.date.slice(0,4)});
  const listen=(e,t)=>'listen.html?ep='+encodeURIComponent(e.n)+'&amp;t='+t;
  const star=n=>'stars.html#term='+encodeURIComponent(n);
  const encoded=n=>encodeURIComponent(n);
  const all=new Map(), keys=new Map();
  const {notes,paths,desk,early,titles}=PIE.reading;
  const labels=['待辨线索','文稿提及','节目荐读'];
  const swatches=[
    ['#cfa547','#372a1a'],['#27534f','#ffe3a4'],['#903a29','#ffe7b9'],['#243947','#f5d19a'],
    ['#ede2c4','#6f391e'],['#a85735','#fff1c9'],['#526243','#f7dfab'],['#7b3032','#f9dfae'],
    ['#c1c0a0','#233e36'],['#204338','#f8d394'],['#a06f3a','#ffecc3'],['#39495b','#ecdbb8'],['#c5aa7e','#3f2b17']
  ];
  const marks=['❦','✶','✧','◉','❧','✳','◇'];
  const storageKey='thf.reading.shelf.1', modal=$('reader');
  let saved=new Set(),local=true;
  try{
    const ids=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(Array.isArray(ids))saved=new Set(ids.filter(v=>typeof v==='string'));
  }catch{local=false;}
  let shelf=0,section='all',limit=18,selected=null,version=0,returnTo='',ping;
  const summarize=book=>book.status===0?book.word.name:book.printName||book.name;
  const refs=book=>new Set(book.hits.map(h=>h.e.n)).size;
  const link=n=>'#book='+encoded(n);
  const tone=b=>'--cloth:'+swatches[b.color][0]+';--foil:'+swatches[b.color][1];
  const play=(e,t)=>'<a class="play" href="'+listen(e,t)+'"><span aria-hidden="true">▷</span> '+PIE.label(e)+'　'+time(t)+'</a>';
  const order=(a,b)=>a.e.date.localeCompare(b.e.date)||a.e.n.localeCompare(b.e.n,'en',{numeric:true})||a.t-b.t;
  function index(){
    for(const [i,[name,n,t,note,r,author]] of notes.entries()){
      const e=PIE.byId.get(String(n));
      if(!e||t<0||t>=e.d)continue;
      const source=match(e,t);
      const b={name,note,author,status:r?2:1,source,hits:[source],color:i%swatches.length,rank:i};
      all.set(name,b);
    }
    const group=PIE.sky.groups.indexOf('书籍线索');
    for(const word of PIE.sky.active.filter(w=>w.group===group)){
      const name=word.label;
      const existing=all.get(name);
      const b=existing||{name,status:0,rank:all.size,hits:[],color:word.id%swatches.length};
      b.word=word;
      for(const hit of word.hits){
        if(!b.source||b.source.e!==hit.e||b.source.t!==hit.t)b.hits.push(hit);
      }
      keys.set(word.name,b);
      all.set(name,b);
    }
    desk.flat().forEach((name,i)=>{if(all.has(name))all.get(name).color=i%swatches.length;});
    for(const [n,printName,source] of titles){
      const b=all.get(n);if(!b)continue;
      b.printName=printName;b.biblio=source;
      keys.set(printName,b);
    }
    for(const [n,id,full=n] of early){
      const b=all.get(n);if(!b)continue;
      b.archive='books/'+id+'.txt';b.full=full;
      keys.set(full,b);
    }
    $('early').innerHTML=early.map(([n,id,full=n])=>'<a href="books/'+id+'.txt">'+id.slice(3,5)+' 月 · '+escape(full)+' ↗</a>').join('');
    for(const b of all.values()){
      b.hits.sort(order);
      b.search=clean([b.name,b.printName,b.full,b.word?.name,b.author,b.note,...(b.word?.forms||[]),...new Set(b.hits.flatMap(r=>[r.e.title,PIE.label(r.e),r.e.n]))].join(' '));
      keys.set(b.name,b);
    }
    for(const k of saved)if(!all.has(k))saved.delete(k);
    $('savedCount').textContent=saved.size;
  }
  // A mural of cloth-bound spines, set in movable type.
  function shelve(){
    const names=desk[shelf].filter(n=>all.has(n));
    $('spines').innerHTML=names.map((n,i)=>{
      const b=all.get(n),displayName=summarize(b),h=[83,94,87,96,78,72,91,100,90,86,95,82,88][i],w=[9,8,7,9,7,6,8,9,9,8,8,9,7][i];
      return '<a class="spine s'+i%5+'" href="'+link(n)+'" style="'+tone(b)+';height:'+h+'%;--weight:'+w+';--sz:'+Math.min(2.05,17/Array.from(displayName).length).toFixed(2)+'" aria-label="翻开《'+escape(displayName)+'》"><i aria-hidden="true">'+marks[i%marks.length]+'</i><span>'+escape(displayName)+'</span><small>'+b.source.e.n.padStart(3,'0')+'</small></a>';
    }).join('');
    $('spines').scrollLeft=0;
    $('shelfLabel').textContent=['第一排 · 书房初见','第二排 · 技术与人','第三排 · 想象与现实'][shelf];
    $('shelfCount').textContent='0'+(shelf+1)+' / 0'+desk.length;
  }
  function lucky(){
    const pool=Array.from(all.values()).filter(b=>b.status!==0&&b!==selected);
    if(pool.length)location.hash=link(pool[Math.floor(Math.random()*pool.length)].name);
  }
  function showPath(path){
    const [slug,name,title,sub,...steps]=path;
    $('routeTabs').innerHTML=paths.map(([id,label])=>'<a href="#route='+id+'" '+(id===slug?'aria-current="true"':'')+'>'+escape(label)+'</a>').join('');
    const research=slug==='network'?'<div class="further"><a href="lab.html#02">去实验室看网络中心 ↗</a></div>':'';
    $('routeBody').innerHTML='<div class="story"><h3>'+escape(title)+'</h3><p>'+escape(sub)+'</p>'+
      (slug==='berlin'?'<div class="further"><a href="map.html?place=柏林&amp;ep=20&amp;t=5726">地图上的柏林 ↗</a><a href="quotes.html#berlin">看摘句 ↗</a><a href="lab.html#04&amp;word=柏林">看词频 ↗</a></div>':'')+
      research+'</div><div class="journey">'+steps.map(([n,ep,t,txt],i)=>{
        const e=PIE.byId.get(String(ep)),b=all.get(n);
        if(!b||!e)return '';
        return '<div class="step" style="'+tone(b)+'"><div class="num">0'+(i+1)+'</div><div><h3><a href="'+link(n)+'">'+escape(summarize(b))+' ↗</a></h3><p>'+escape(txt)+'</p>'+play(e,t)+'</div></div>';
      }).join('')+'</div>';
  }
  function markButton(b){
    const yes=saved.has(b.name);
    return '<button data-save="'+escape(b.name)+'" aria-label="'+(yes?'从书架移除':'收藏到我的书架')+'《'+escape(b.name)+'》" aria-pressed="'+yes+'"><svg width="15" height="19" aria-hidden="true" viewBox="0 0 17 20" stroke="currentColor" stroke-width="1.5" fill="'+(yes?'currentColor':'none')+'"><path d="M2 2H15V18L8.5 14L2 18Z"/></svg><span>'+(yes?'已在书架':'加入书架')+'</span></button>';
  }
  function catalog(){
    const q=clean($('q').value),year=$('year').value,sort=$('order').value||'desk';
    const matches=b=>(!q||b.search.includes(q))&&(!year||b.hits.some(r=>r.year===year));
    const choices=[...all.values()].filter(matches);
    const ids=['all','2','1','0','saved'];
    const group=(b,v)=>v==='all'||(v==='saved'?saved.has(b.name):b.status===Number(v));
    const list=choices.filter(b=>group(b,section));
    $('filters').innerHTML=ids.map((key,i)=>'<button data-category="'+key+'" aria-pressed="'+(section===key)+'">'+['全部','节目荐读','文稿提及','待辨线索','我的书架'][i]+' <small>'+choices.filter(b=>group(b,key)).length+'</small></button>').join('');
    $('listHeading').textContent=section==='saved'?'我的书架':'翻查书目与线索';
    $('count').textContent='共 '+list.length+' 条'+(year?' · '+year+' 年的节目':'')+(section==='saved'?(local?' · 仅存于当前浏览器':' · 本次浏览有效'):'');
    const view=b=>year?b.hits.filter(h=>h.year===year):b.hits;
    const count=b=>new Set(view(b).map(h=>h.e.n)).size;
    list.sort((a,b)=>({old:()=>order(view(a)[0],view(b)[0]),new:()=>order(view(b).at(-1),view(a).at(-1)),count:()=>count(b)-count(a),desk:()=>b.status-a.status||a.rank-b.rank})[sort]());
    $('items').innerHTML=list.slice(0,limit).map(b=>{
      const h=sort==='new'?view(b).at(-1):sort==='desk'&&b.source&&(!year||year===b.source.year)?b.source:view(b)[0];
      return '<article class="entry" style="'+tone(b)+'"><a href="'+link(b.name)+'"><i aria-hidden="true">'+marks[b.rank%marks.length]+'</i><div><small>'+labels[b.status]+'　/　'+count(b)+' 期</small><h3>'+escape(summarize(b))+'</h3><span>'+h.e.date+' · '+PIE.label(h.e)+'</span></div></a>'+markButton(b)+'</article>';
    }).join('')||'<p class="empty">'+(section==='saved'&&!saved.size?'打开一本书，点「加入书架」留给下次阅读。':'没有找到，试试书名中的几个字，或换个年份。')+'</p>';
    $('more').hidden=limit>=list.length;
  }
  function clear(filter='all'){
    limit=18;section=filter;$('year').value='';$('q').value='';$('order').value='desk';catalog();
  }
  function toast(txt){
    clearTimeout(ping);$('notice').textContent=txt;$('notice').hidden=false;
    ping=setTimeout(()=>$('notice').hidden=true,2600);
  }
  function save(n){
    if(!all.has(n))return;
    if(saved.has(n))saved.delete(n);else saved.add(n);
    try{localStorage.setItem(storageKey,JSON.stringify([...saved]));local=true;}catch{local=false;}
    $('savedCount').textContent=saved.size;
    const focused=modal.open?null:n;
    catalog();
    if(modal.open){
      $('detail').querySelector('[data-save]').outerHTML=markButton(selected);
      $('detail').querySelector('[data-save]').focus({preventScroll:true});
      toast((saved.has(n)?'已加入我的书架':'已从书架移除')+(local?'':' · 本次浏览有效'));
    }else if(focused){
      const btn=Array.from($('items').querySelectorAll('[data-save]')).find(b=>b.dataset.save===focused);
      btn?.focus({preventScroll:true});
      if(!local)$('count').textContent+=' · 当前浏览器仅支持临时收藏';
    }
  }
  async function paragraph(i){
    const stamp=++version,b=selected,h=b.hits[i],e=h.e;
    $('passage').value=i;
    $('excerpt').textContent='正在取出这一段文字…';
    $('here').innerHTML=play(e,h.t)+'<span>'+escape(e.title)+'</span>';
    $('kind').textContent=(h===b.source?'导读出处':'词条匹配')+' · 字幕原段';
    try{
      await PIE.load([e]);
      if(stamp!==version||!modal.open)return;
      const index=e.par.findIndex(j=>e.v[j]&&Math.floor(e.v[j][0]/1000)===h.t);
      if(index<0)throw Error('no matching passage');
      $('excerpt').textContent=e.v.slice(e.par[index],e.par[index+1]).map(r=>r[2]).join('');
    }catch{
      if(stamp===version)$('excerpt').textContent='暂时未能载入文字，可通过上方的时间链接读稿回听。';
    }
  }
  function display(b,ep,t){
    selected=b;
    const id=b.hits.findIndex(h=>h.e.n===ep&&h.t===Number(t));
    const picked=id>=0?id:b.source?b.hits.indexOf(b.source):0;
    const path=paths.find(p=>p.slice(4).some(row=>row[0]===b.name));
    const trails=b.word||b.name==='柏林'?' <a href="'+star(b.word?.name||b.name)+'">去星图 ↗</a>':'';
    $('detail').innerHTML='<div class="lead"><div class="cover" aria-hidden="true" style="'+tone(b)+'"><i>'+marks[b.rank%marks.length]+'</i><strong>'+escape(b.printName||b.name)+'</strong><small>THF　/　03</small></div><div class="guide"><div class="small">'+labels[b.status]+(b.status?'　/　编辑导读':'　/　请结合原段辨认')+'</div><h2 id="detailName">'+escape(summarize(b))+'</h2><p>'+escape(b.note||'词表在节目中匹配到这条线索，暂未确认是书、改编作品还是同名用语。')+'</p>'+
      (b.biblio?'<small>字幕题名「'+escape(b.name)+'」已按<a class="source" href="'+escape(b.biblio)+'" target="_blank" rel="noopener noreferrer">书目信息 ↗</a>整理。</small>':'')+
      (b.author?'<small>相关人物　'+escape(b.author)+'</small>':'')+
      '<div class="actions">'+markButton(b)+'<button data-copy>复制书签 ↗</button></div></div></div>'+
      '<div class="pick"><label for="passage">'+refs(b)+' 期 · '+b.hits.length+' 段</label><select id="passage" aria-label="选择节目片段">'+b.hits.map((h,i)=>'<option value="'+i+'">'+h.e.date+'　'+PIE.label(h.e)+'　'+time(h.t)+(h===b.source?'　导读出处':'')+'</option>').join('')+'</select></div>'+
      '<div id="here"></div><small id="kind"></small><blockquote id="excerpt"></blockquote><small>口述文字含机器转写，书名可能有误，请以原音为准。</small><div class="actions related">'+(path?'<a href="#route='+path[0]+'">沿「'+escape(path[1])+'」读下去 →</a>':'')+(b.archive?'<a href="'+b.archive+'">荐书单篇 ↗</a>':'')+trails+'<button data-random>再抽一本 ↻</button></div>';
    $('notice').hidden=$('copyBox').hidden=true;
    $('passage').onchange=()=>paragraph(+$('passage').value);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    paragraph(picked);
  }
  async function copy(){
    const hit=selected.hits[+$('passage').value];
    const href=PIE.site+'library.html'+link(selected.name)+'&ep='+encoded(hit.e.n)+'&t='+hit.t;
    try{await navigator.clipboard.writeText(href);toast('已复制这本书和所选片段的链接');}
    catch{$('copyBox').hidden=false;$('address').value=href;$('address').focus();$('address').select();}
  }
  function route(){
    const key=location.hash.slice(1),args=new URLSearchParams(key);
    const b=keys.get(args.get('book'));
    if(b){display(b,args.get('ep'),args.get('t'));return;}
    if(modal.open)modal.close();
    selected=null;returnTo=location.hash;
    const path=paths.find(r=>r[0]===args.get('route'));
    if(path)showPath(path);
    if(path||key==='routes')$('routes').scrollIntoView();
    if(key==='saved'||key==='catalog'){
      clear(key==='saved'?'saved':'all');$('catalog').scrollIntoView();
    }else if(key==='top')window.scrollTo(0,0);
  }
  function close(){
    if(modal.open)modal.close();
    selected=null;
    try{history.replaceState(null,'',location.pathname+location.search+returnTo);}
    catch{location.hash=returnTo;}
  }
  async function boot(){
    await PIE.sky.initialize();index();shelve();showPath(paths[0]);
    const list=[...all.values()];
    $('year').innerHTML='<option value="">所有年份</option>'+PIE.sky.years.slice().reverse().map(y=>'<option value="'+y+'">'+y+' 年</option>').join('');
    $('census').textContent='已沿节目文稿整理 '+list.filter(b=>b.status).length+' 条书目，其中 '+list.filter(b=>b.status===2).length+' 条有明确荐读。另有 '+list.filter(b=>b.status===0).length+' 条星图线索待辨。';
    $('status').hidden=true;$('routes').hidden=$('catalog').hidden=false;
    $('other').onclick=()=>{shelf=(shelf+1)%desk.length;shelve();};
    $('lucky').onclick=lucky;
    $('more').onclick=()=>{limit+=18;catalog();};
    $('reset').onclick=()=>clear();
    $('q').oninput=$('year').onchange=$('order').onchange=()=>{limit=18;catalog();};
    $('close').onclick=close;
    modal.oncancel=e=>{e.preventDefault();close();};
    modal.onclick=e=>{if(e.target===modal)close();};
    document.addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(btn){
        if(btn.dataset.category!==undefined){section=btn.dataset.category;limit=18;catalog();}
        if(btn.dataset.save!==undefined)save(btn.dataset.save);
        if(btn.hasAttribute('data-copy'))copy();
        if(btn.hasAttribute('data-random'))lucky();
      }
      const a=e.target.closest('a[href^="#"]');
      if(a&&a.hash===location.hash){e.preventDefault();route();}
    });
    window.addEventListener('hashchange',route);
    catalog();route();
  }
  boot().catch(err=>{
    console.error(err);$('status').hidden=false;$('status').innerHTML='书架未完整载入。<a href="library.html">重新打开</a>，或<a href="listen.html">直接读稿回听</a>。';
  });
})();
