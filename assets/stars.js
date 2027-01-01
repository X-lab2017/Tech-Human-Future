(() => {
  'use strict';
  const sky=PIE.sky,$=id=>document.getElementById(id),html=(id,text)=>{$(id).innerHTML=text;};
  const escape=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    search:'M20.5 20.5 16 16 M10.5 18A7.5 7.5 0 1 1 10.5 3a7.5 7.5 0 0 1 0 15',
    home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
    help:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9.5 9a2.55 2.55 0 1 1 4.4 1.75c-1.3 1.3-1.9 1.1-1.9 2.68M12 17h.01',
    share:'M8 8H4v13h16V8h-4 M12 15V2m-4 4 4-4 4 4',
    plus:'M5 12H19M12 5V19',minus:'M5 12H19',x:'M5 5 19 19M5 19 19 5',
    left:'M14.5 5 7.5 12 14.5 19',right:'M9 5 16 12 9 19',next:'M4 12h16m-6-6 6 6-6 6',
    center:'M12 19a7 7 0 1 0 0-14 7 7 0 1 0 0 14m0-10v6m-3-3h6M12 2v3m0 14v3M2 12h3m14 0h3',
    map:'M4 8l8-4 8 8-11 8-5-12m8-4-3 16m-5-12 16 4 M2 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M10 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    route:'M4 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5m0 0v9a4 4 0 0 0 4 4h8m4-3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M19 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5m0 0v2a3 3 0 0 1-3 3H8a4 4 0 0 0-4 4',
    path:'M2 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0m14-10a3 3 0 1 1 6 0 3 3 0 1 1-6 0M5 14V8c0-4 7-4 7 0v8c0 4 7 4 7 0v-6',
    dice:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M8 8h.3m7.7 0h.3m-8.3 8h.3m7.7 0h.3M12 12h.3',
    spark:'M11 3Q11 12 2 13Q11 13 11 22Q12 13 20 13Q12 12 11 3M19 2v6m-3-3h6',
    play:'M8 5 19 12 8 19Z',bars:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    grid:'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
    playCircle:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M10 8l6 4-6 4Z',
    switch:'M3 8h17l-4-4M21 16H4l4 4',back:'M20 12H4l7-7m-7 7 7 7',up:'M6 18 18 6M7 6h11v11'
  };
  const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
  const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':');
  const pad=i=>String(i).padStart(2,'0'), num=n=>n.toLocaleString('zh-CN');
  const book=sky.trails, data=sky.byName, color=w=>Cosmos.palette[w.group]||Cosmos.warm;
  const lookup=s=>data.get(s)||sky.active?.find(v=>v.label===s);
  const sound=(n,t)=>'listen.html?ep='+encodeURIComponent(n)+'&amp;t='+t;
  const listen=(n,t,msg='读稿回听')=>'<a class="listen" href="'+sound(n,t)+'">'+icon('playCircle')+msg+'<span>'+clock(t)+'</span></a>';
  const dot=w=>'<i class="dot" style="--color:'+color(w)+'"></i>';
  const title=w=>escape(w.label);
  const termKey=w=>w.kind==='episode'?{ep:w.e.n}:{term:w.name};
  const defaultTerm='开源';
  const puzzles=[['任天堂','知识网络'],['围棋','OpenDigger'],['怎样解题','开源之夏'],['罕见病','量子计算'],['OpenDigger','怎样解题'],['波利亚','智能体'],['基带','游戏机'],['开源之夏','任天堂']];
  let state={},mode='',focus,from,neighbors=[],visible=[],matches=[],shown=0,focusYear='',trail,step,chain=[];
  let ready=false, timer, searchKind='',group='',epoch=0;
  const pop=$('popup');
  function notify(text){
    clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=text;
    timer=setTimeout(()=>$('toast').hidden=true,2600);
  }
  function openDialog(label,body){
    $('popTitle').textContent=label;html('popBody',body);$('popBody').scrollTop=0;
    if(!pop.open)pop.showModal();
  }
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const query=next=>new URLSearchParams(Object.entries(next).filter(([,v])=>v!==''&&v!=null)).toString();
  function go(next){
    pop.close();
    const hash=query(next);
    if(location.hash.slice(1)!==hash)location.hash=hash;
    else render();
  }
  function walk(w,prior,year=''){
    const q=termKey(w);
    if(prior && prior!==w && prior.kind==='term' && w.kind==='term')q.from=prior.name;
    if(year && w.kind==='term')q.year=year;
    go(q);
  }
  function openTrail(id,index=0){go({trail:id,step:index+1});}
  function openPath(a,b,index=0){
    if(a===b){if(pop.open)$('count').textContent='请选择两个不同的词条';else notify('请选择两个不同的词条');return;}
    go({a,b,step:index+1});
  }
  function breadcrumb(){
    return from?'<button class="crumb" data-term="'+from.id+'">'+icon('back')+'从「'+title(from)+'」来</button>':'';
  }
  const pathControls=(a,b)=>'<button class="endpoint" data-find="a" aria-label="选择起点">起点 <strong>'+title(a)+'</strong></button>'+
    '<button class="swap" data-swap title="交换起点和终点" aria-label="交换起点和终点">'+icon('switch')+'</button>'+
    '<button class="endpoint" data-find="b" aria-label="选择终点">终点 <strong>'+title(b)+'</strong></button>';
  function yearBar(){
    return [''].concat(sky.years).map(y=>'<button data-year="'+y+'" aria-pressed="'+(focusYear===y)+'">'+(y||'全部年份')+'</button>').join('');
  }
  function showWide(){
    const {groups,terms,pairs,shows}=sky.overview(focusYear);
    const selected=groups.find(g=>String(g.id)===state.group);
    const items=groups.map(g=>({
      label:g.name,title:g.name+'，'+g.members.length+' 个词条',hint:g.name+' · '+g.members.length+' 个词条',
      color:Cosmos.palette[g.id]||Cosmos.aqua,click:()=>go({view:'all',group:g.id,year:focusYear}),
      stars:g.members.map(({w,eps})=>({eps,label:w.name+' · '+eps+' 期',click:()=>walk(w,null,focusYear)})),
      lines:[...g.links].map(([j,l])=>[j,l.n])
    }));
    Cosmos.set({kind:'wide',items,current:selected?.id??-1});
    html('clock',yearBar());
    html('context','<span class="lineKey"></span>'+(selected?'连线表示跨类共现':'点星群选分类，点星星读原文'));
    html('subbar','<button data-mode="map">'+icon('back')+'词条漫游</button>'+
      (selected?'<button data-wide>'+icon('map')+'星图全景</button>':'<button data-find="all">'+icon('grid')+'全部词条</button>'));
    const top='<div class="eyebrow">'+icon('map')+'星图全景　/　'+(focusYear||'历年节目')+'</div>';
    if(!selected){
      html('detail',top+'<h2>'+num(terms)+' 颗星</h2>'+
        '<p class="counts"><b>'+shows+'</b> 期节目 <span>·</span><b>'+num(pairs)+'</b> 对词同段出现</p>'+
        '<p class="desc">每颗星代表一个词条。选一片星群，看看两类话题在哪些节目里相遇。放大后，也可以直接点星星。</p>'+
        '<div class="subsection"><h3>探索 '+groups.length+' 个分类</h3>'+
        groups.map(g=>'<button class="trackItem" data-scope="'+g.id+'">'+dot({group:g.id})+'<b>'+escape(g.name)+'</b><span>'+g.members.length+' 词</span>'+icon('right')+'</button>').join('')+'</div>'+disclaimer());
      return;
    }
    const {members,name,id,links}=selected;
    const relations=[...links.values()].sort((a,b)=>b.n-a.n);
    html('detail',top+'<h2 class="question">'+dot({group:id})+'　'+escape(name)+'</h2>'+
      '<p class="counts"><b>'+members.length+'</b> 个词条 <span>·</span> 与 <b>'+links.size+'</b> 类有同段共现</p>'+
      '<div id="classWords"></div><button class="secondary" data-members>展开全部词条 '+icon('right')+'</button>'+
      '<div class="subsection"><h3>跨类相遇</h3><p class="desc">按共现的词对数排列。选一组例子，回到两者同段出现的地方。</p>'+
      relations.map(({group,n,a,b,eps})=>'<button class="cross" data-cross="'+a.id+','+b.id+'"><small>'+dot({group})+escape(groups[group].name)+' · '+num(n)+' 对</small><b>'+title(a)+' × '+title(b)+'<em>'+eps+' 期 '+icon('right')+'</em></b></button>').join('')+'</div>'+disclaimer());
    let expanded=false;
    const toggle=document.querySelector('[data-members]');
    function fill(){
      html('classWords',chips(members.slice(0,expanded?members.length:8).map(v=>v.w)));
      toggle.hidden=members.length<=8;
      toggle.innerHTML=(expanded?'收起':'展开 '+members.length+' 个词条')+icon('right');
    }
    toggle.onclick=()=>{expanded=!expanded;fill();};
    fill();
  }
  // Editorial routes are drawn separately. They never modify the co-occurrence graph.
  const exhibits=PIE.exhibits;
  let tour;
  function hallLinks(){
    const ep=focus.e?.n,term=focus.name,tag=focus.label,key=encodeURIComponent(term),links=[];
    const push=(url,label)=>links.push('<a href="'+escape(url)+'">'+escape(label)+icon('up')+'</a>');
    let bars='';
    if(!ep){
      const rows=from?focus.edges.get(from).rows:focus.hits;
      const values=sky.years.map(y=>new Set(rows.filter(h=>h.year===y).map(h=>h.e)).size);
      const max=Math.max(...values,1);
      bars='<div class="annual" aria-label="按年筛选">'+sky.years.map((y,i)=>
        '<button data-year="'+(focusYear===y?'':y)+'" aria-pressed="'+(focusYear===y)+'" '+(!values[i]?'disabled':'')+
        ' title="'+y+' 年'+(from?'同段':'')+'提及 '+values[i]+' 期"><b>'+values[i]+' 期</b><i style="height:'+(values[i]?Math.round(4+18*values[i]/max):2)+'px"></i>'+y+'</button>').join('')+'</div>';
    }
    const works=PIE.reading.notes.find(([name,n])=>ep?String(n)===ep:name===tag);
    const place=ep&&PIE.journey.stories.find(([,n])=>n===ep);
    const quote=PIE.lines.find(q=>ep?q[1]===ep:q[6]===term);
    if(works||(!ep&&focus.group===9))push('library.html#book='+encodeURIComponent(works?.[0]||term),'书房 · '+(ep?works[0]:'翻开这本书'));
    if(place){
      const sec=place[2].split(':').reduce((s,v)=>60*s+(+v),0);
      push('map.html?'+query({place:place[0],ep,t:sec}),'地图 · '+place[0]);
    }else if(!ep&&focus.group===11)push('map.html?place='+encodeURIComponent(tag),'地图 · 听这座城');
    if(quote)push('quotes.html#'+quote[0],'金句馆 · '+PIE.label(PIE.byId.get(quote[1])));
    if(ep){
      push('soundprint.html?ep='+ep+'#ticket','声纹 · 取票根');
      push('lab.html#05&ep='+ep,'实验室 · 本期新词');
    }else{
      push('soundprint.html?'+(from?query({a:term,b:from.name})+'#pairs':'word='+key+'#titles'),from?'声纹 · 两词相遇':'声纹 · 标题之外');
      push('lab.html#04&word='+key,'实验室 · 按季追踪');
    }
    const route=exhibits.find(r=>ep?r.stops.some(([n])=>n===ep):r.tag===term||(term==='开源'&&r.id==='network'));
    if(route){
      const at=ep?route.stops.findIndex(([n])=>n===ep)+1:1;
      links.push('<button data-tour="'+route.id+'" data-stop="'+at+'">'+icon('spark')+'五周年 · '+escape(route.name)+'</button>');
    }
    return bars+'<div class="gates">'+links.join('')+'</div>';
  }
  function listTours(){
    openDialog('馆际导览','<p class="about">五周年特展 · 从一段话出发，穿行于六馆。每条线都是编辑选出的回听顺序。</p><div class="allTrails">'+
      exhibits.map((r,i)=>'<button data-tour="'+r.id+'"><small>'+pad(i+1)+'　'+escape(r.name)+'　·　'+r.stops.length+' 站</small><strong>'+escape(r.title)+'</strong></button>').join('')+'</div>');
  }
  function showTour(){
    const r=tour,[id,t,label,note,dest,txt]=r.stops[step],ep=PIE.byId.get(id);
    const rooms={'library':'书房','map':'人生地图','lab':'实验室','quotes':'金句馆','soundprint':'声纹','stars':'星图'};
    const room=url=>rooms[url.split('.')[0]];
    const items=r.stops.map(([n,s,caption,,url],i)=>({
      label:caption,sub:room(url)+' · '+PIE.label(PIE.byId.get(n)),hint:PIE.byId.get(n).title+' · '+clock(s),
      color:i===step?Cosmos.warm:Cosmos.aqua,click:()=>go({tour:r.id,step:i+1})}));
    Cosmos.set({kind:'trail',items,current:step});
    html('subbar','<button data-tours>'+icon('grid')+'五条路线</button><button data-tours class="track">'+escape(r.name)+icon('right')+'</button>');
    html('context','<span class="lineKey gold"></span>编辑选编的参观顺序');
    progression(items.length,step,'展品');
    html('detail','<div class="headbox"><div class="eyebrow">'+icon('spark')+'五周年特展　/　馆际导览</div><h2 class="question">'+escape(r.title)+'</h2><p class="desc">'+escape(r.lead)+'</p></div>'+
      '<div class="activeStory"><div class="eyebrow">'+pad(step+1)+'　'+escape(label)+'<span>'+ep.date+'</span></div>'+
      '<h3>'+PIE.label(ep)+' · '+escape(ep.title)+'</h3><p>'+escape(note)+'</p>'+
      '<a class="gate" href="'+escape(dest)+'">'+escape(room(dest))+'　/　'+escape(txt)+icon('up')+'</a>'+listen(id,t)+'</div>'+
      '<div class="subsection"><h3>沿途展品</h3>'+r.stops.map(([n,s,caption,,url],i)=>
        '<button class="trackItem" data-step="'+i+'" aria-pressed="'+(i===step)+'">'+pad(i+1)+'<b>'+escape(caption)+'</b><span>'+room(url)+'</span>'+icon('right')+'</button>').join('')+'</div>'+
      '<div class="fruit"><div class="eyebrow">留给你的一问</div><h3>'+escape(r.prompt)+'</h3><a class="gate" href="five.html#'+r.id+'&amp;step='+(step+1)+'">回到特展，写给未来'+icon('up')+'</a></div>'+
      '<div class="subsection"><h3>继续探索</h3><div class="gates"><button data-episode="'+id+'">本期星图</button><button data-tours>切换路线</button></div></div>'+disclaimer());
  }
  function showMap(){
    const ep=focus.kind==='episode';
    const hits=focus.hits.filter(h=>!focusYear||h.year===focusYear);
    const total=new Set(hits.map(h=>h.e)).size;
    neighbors=sky.neighbors(focus,focusYear,from);
    const shared=neighbors.find(s=>s.w===from);
    if(!shared)from=null;
    visible=shared?shared.rows:hits;
    const nodes=[{label:focus.label,title:focus.label+'，查看详情',hint:ep?focus.e.title:total+' 期节目 · '+num(hits.length)+' 段',click:()=>reveal()}];
    for(const link of neighbors.slice(0,125)){
      const {w,count,rows}=link;
      nodes.push({w,label:w.label,title:w.label+'，'+sky.groups[w.group],color:color(w),
        hint:sky.groups[w.group]+' · '+(ep?'本期 '+rows.length+' 段':'同段提及 '+count+' 期'),
        click:()=>walk(w,focus,focusYear)});
    }
    Cosmos.set({kind:'map',items:nodes,year:focusYear,episode:focus.e});
    html('subbar',(from?breadcrumb():'<button data-wide>'+icon('map')+'星图全景</button>')+'<button data-find="all">' +icon('grid')+'全部词条'+(from?'':' · '+num(sky.active.length))+'</button>');
    const no=neighbors.length===0;
    html('context','<span class="lineKey"></span>'+(no?'没有找到符合条件的连线':ep?'本期提及的词条':('同一段落提及'))+
      (no?'':'<button data-near>'+neighbors.length+' 个关联词 '+icon('right')+'</button>'));
    html('clock',ep?'<button class="homeBtn" data-mode="map">'+icon('back')+'回到词条星图</button>':
      yearBar());
    const groups=ep?'单期星图':sky.groups[focus.group];
    const episodeTop=ep?'<div class="eyebrow">'+icon('bars')+PIE.label(focus.e)+' · '+focus.e.date+'</div><h2>'+escape(focus.e.title)+'</h2>'+
      '<p class="desc">'+escape(focus.q||focus.e.ch[0][1])+'</p>'+listen(focus.e.n,focus.t||0,'听这一段'):'';
    const stat=ep?'':'<div class="eyebrow">'+dot(focus)+escape(groups)+'<span class="sep">/</span>'+escape(focusYear||'历年节目')+'</div>'+
      '<div class="trow"><h2>'+escape(focus.name)+'</h2><button class="connect" data-connect>'+icon('path')+'从这里寻路</button></div>'+
      '<p class="counts"><b>'+total+'</b> 期节目 <span>·</span> <b>'+num(hits.length)+'</b> 段提及</p>';
    const suggested=!ep?book.map((v,i)=>({v,i:i+1})).filter(o=>o.v.terms.includes(focus.name)):[];
    const feature=suggested[0];
    const promo=feature&&!from&&!focusYear?'<button class="feature" data-trail="'+feature.i+'"><small>'+icon('spark')+'跨期追问　'+pad(feature.i)+'</small><strong>'+escape(feature.v.title)+'</strong>'+icon('next')+'</button>':'';
    const pair=from?'<div class="pairNote">'+title(from)+' '+icon('path')+' '+title(focus)+'<small>'+shared.count+' 期同段提及</small></div>':'';
    const clear=from||focusYear?'<button data-clear>查看全部</button>':'';
    const tags=ep?chips(neighbors.slice(0,7).map(s=>s.w)):'';
    html('detail','<div class="headbox">'+episodeTop+stat+tags+promo+pair+hallLinks()+'</div>'+
      '<div class="listTitle"><h3>'+(ep?'本期相关线索':from?'共同出现的段落':'回到节目')+'</h3>'+clear+
      '<button id="sort" data-sort>最新在前 '+icon('switch')+'</button></div>'+
      '<div id="results"></div><button id="more" data-more>展开更多段落</button>'+disclaimer());
    resetResults(ep);
  }
  function disclaimer(){
    return '<p class="fine">词条按字幕匹配，原文含机器转写。导读是编辑整理，引用前请核对原音。<button data-help>读图指南</button></p>';
  }
  function chips(words){
    return '<div class="chips">'+words.map(w=>'<button data-term="'+w.id+'">'+dot(w)+title(w)+'</button>').join('')+'</div>';
  }
  // Load the original text only for the passages actually shown. Preserve the
  // source wording. Cropping and highlighting never substitute for a transcript.
  function snippet(el,row,terms,token){
    const {e,t}=row;
    PIE.load([e]).then(()=>{
      if(token!==epoch||!el.isConnected)return;
      const i=e.par.findIndex(p=>Math.floor(e.v[p][0]/1000)===t);
      if(i<0){el.textContent='点击时间回到这一段';return;}
      const txt=e.v.slice(e.par[i],e.par[i+1]).map(v=>v[2]).join('');
      const raw=txt.normalize('NFKC').toLowerCase();
      const marks=[];
      for(const w of terms){
        const first=w.forms.map(v=>[raw.indexOf(v),v.length]).filter(a=>a[0]>=0).sort((a,b)=>a[0]-b[0])[0];
        if(first)marks.push(first);
      }
      marks.sort((a,b)=>a[0]-b[0]);
      const first=marks[0]?.[0]||0;
      const lo=Math.max(0,first-20),hi=Math.min(txt.length,Math.max(lo+68,(marks.at(-1)?.[0]||0)+23));
      let pos=lo,body=lo?'…':'';
      for(const [a,len]of marks){
        if(a<pos||a>=hi)continue;
        body+=escape(txt.slice(pos,a))+'<mark>'+escape(txt.slice(a,a+len))+'</mark>';
        pos=a+len;
      }
      el.innerHTML=body+escape(txt.slice(pos,hi))+(hi<txt.length?'…':'');
    }).catch(()=>{el.textContent='此段文字暂未加载，可打开原节目核对。';});
  }
  function card(row,terms,showEpisode=true){
    const {e,t}=row;
    const block=document.createElement('div');block.className='hit';
    block.innerHTML='<div class="hitmeta"><span>'+PIE.label(e)+'　'+e.date+'</span>'+
      (showEpisode?'<button data-episode="'+e.n+'">本期星图 '+icon('up')+'</button>':'')+'</div>'+
      '<a class="hitlink" href="'+sound(e.n,t)+'"><div class="hittitle"><b>'+escape(e.title)+'</b><span>'+icon('playCircle')+clock(t)+'</span></div><p>正在读取这一段…</p></a>';
    snippet(block.querySelector('p'),row,terms,epoch);
    return block;
  }
  function resetResults(asc){
    const sort=$('sort');
    sort.dataset.ascending=String(asc);
    const single=focus.kind==='episode';
    sort.innerHTML=(single?(asc?'按时间正序':'按时间倒序'):(asc?'早期在前':'近期在前'))+icon('switch');
    // One representative hit per episode first, then the remaining timestamps.
    const group=new Map();
    for(const h of visible){
      if(!group.has(h.e))group.set(h.e,[]);
      group.get(h.e).push(h);
    }
    const groups=[...group.values()];
    if(!asc){groups.reverse();if(single)groups[0]?.reverse();}
    matches=groups.map(g=>g[0]).concat(groups.flatMap(g=>g.slice(1)));
    html('results','');shown=0;
    if(!matches.length)html('results','<p class="empty">该年没有匹配的段落。请切换到其他年份，或查看全部。</p>');
    more();
  }
  function more(){
    const terms=focus.kind==='term'?[focus,from].filter(Boolean):[];
    for(const h of matches.slice(shown,shown+4)){
      $('results').append(card(h,terms,focus.kind==='term'));shown++;
    }
    $('more').hidden=shown>=matches.length;
    $('more').textContent='更多段落　'+shown+' / '+num(matches.length);
  }
  function progression(len,active,what){
    html('clock','<button data-delta="-1" aria-label="上一步" '+(active<=0?'disabled':'')+'>'+icon('left')+'</button>'+
       '<span>'+what+' '+pad(active+1)+' / '+pad(len)+'</span><button data-delta="1" aria-label="下一步" '+(active>=len-1?'disabled':'')+'>'+icon('right')+'</button>');
  }
  function showTrail(){
    const r=book[trail-1],n=r.stops.length;
    const items=r.stops.map(([id,t,label],i)=>({label:label,sub:PIE.label(sky.byEp.get(id).e),
      hint:sky.byEp.get(id).e.title+' · '+clock(t),color:i===step?Cosmos.warm:Cosmos.aqua,click:()=>openTrail(trail,i)}));
    Cosmos.set({kind:'trail',items,current:step});
    html('subbar','<button data-trails>'+icon('grid')+'全部 '+book.length+' 条</button>'+
      '<button class="track" data-trails>'+pad(trail)+'　'+escape(r.name)+icon('right')+'</button>');
    html('context','<span class="lineKey gold"></span>按时间串联的编辑导读');
    progression(n,step,'片段');
    const [id,t,label,note]=r.stops[step],e=sky.byEp.get(id).e,fruit=r.fruit;
    html('detail','<div class="headbox"><div class="eyebrow">'+icon('spark')+'跨期追问 '+pad(trail)+'　/　'+escape(r.type)+'</div>'+
      '<h2 class="question">'+escape(r.title)+'</h2><p class="desc">'+escape(r.intro)+'</p></div>'+
      '<div class="activeStory"><div class="eyebrow">'+pad(step+1)+'　'+escape(label)+'<span>'+e.date+'</span></div>'+
      '<h3>'+PIE.label(e)+' · '+escape(e.title)+'</h3><p>'+escape(note)+'</p>'+listen(id,t)+'</div>'+
      '<div class="subsection"><h3>沿线收听</h3>'+r.stops.map(([k,s,tag],i)=>
        '<button class="trackItem" data-step="'+i+'" aria-pressed="'+(i===step)+'">'+pad(i+1)+'<b>'+escape(tag)+'</b><span>'+PIE.label(sky.byEp.get(k).e)+'</span>'+icon('right')+'</button>').join('')+'</div>'+
      '<div class="subsection"><h3>对读所得</h3><p class="desc">'+escape(r.note)+'</p></div>'+
      (fruit?'<div class="fruit"><div class="eyebrow">'+icon('spark')+'知识万灵果 · 一问</div><h3>'+escape(fruit[0])+'</h3><p class="desc">'+escape(fruit[1])+'</p>'+listen(fruit[2],fruit[3],'回到提问')+'</div>':'')+
      '<div class="subsection"><h3>从相关词继续</h3>'+chips(r.terms.map(s=>data.get(s)).filter(w=>w?.hits.length))+'</div>'+
      '<button class="secondary" data-trails>查看全部 '+book.length+' 条追问 '+icon('right')+'</button>'+disclaimer());
  }
  function showPath(a,b){
    chain=sky.bridge(a,b);
    step=clampStep(state.step,Math.max(1,chain.length-1));
    html('subbar',pathControls(a,b));
    const ok=chain.length>=2;
    const shown=ok?chain:[a,b];
    const items=shown.map((w,i)=>({w,label:w.label,sub:i===0?'起点':i===shown.length-1?'终点':pad(i),
      color:i===step+1?Cosmos.warm:color(w),hint:sky.groups[w.group]+' · '+w.eps.size+' 期',
      click:()=>ok?openPath(a.name,b.name,Math.max(i-1,0)):walk(w)}));
    Cosmos.set({kind:'path',items,current:ok?step+1:-1,broken:!ok});
    if(!ok){
      html('context','暂无可核对的路径');html('clock','<button data-random>换一组</button>');
      html('detail','<div class="eyebrow">'+icon('path')+'星际寻路</div><h2 class="question">暂时还没有连起来</h2><p class="desc">在已收录的段落里，未找到从「'+title(a)+'」到「'+title(b)+'」的可用路径。试试其他词，或从其中一端开始漫游。</p>'+chips([a,b])+'<button data-random class="secondary">换一组试试</button>');return;
    }
    html('context','<span class="lineKey gold"></span>同段共现的最短路径');
    progression(chain.length-1,step,'步数');
    const left=chain[step],right=chain[step+1],evidence=left.edges.get(right);
    const ordered=[...evidence.rows].reverse();
    html('detail','<div class="headbox"><div class="eyebrow">'+icon('path')+'星际寻路　/　'+(chain.length-1)+' 步抵达</div>'+
       '<h2 class="question">'+title(a)+' 和 '+title(b)+'，隔了几步？</h2>'+
       '<div class="chain">'+chain.map((w,i)=>(i?icon('next'):'')+'<button data-term="'+w.id+'">'+title(w)+'</button>').join('')+'</div>'+
       '<p class="desc">每一步都在同一段字幕里出现过。沿线回听，看看两者的相遇意味着什么。</p></div>'+
       '<div class="subsection"><h3>途经 '+(chain.length-1)+' 段连接</h3>'+chain.slice(1).map((w,i)=>'<button class="trackItem" data-step="'+i+'" aria-pressed="'+(i===step)+'">'+pad(i+1)+'<b>'+title(chain[i])+'　→　'+title(w)+'</b>'+icon('right')+'</button>').join('')+'</div>'+
       '<div class="listTitle"><h3>这一步的原文</h3><span>'+evidence.eps.size+' 期 · '+ordered.length+' 段</span></div><div id="results"></div>'+
       '<button class="secondary" data-pair>更多同段提及 '+icon('right')+'</button><button class="secondary" data-random>'+icon('dice')+'换一组试试</button>'+disclaimer());
    ordered.slice(0,2).forEach(h=>$('results').append(card(h,[left,right])));
  }
  function clampStep(v,n){return Math.min(n-1,Math.max(0,(parseInt(v,10)||1)-1));}
  function reveal(){
    if(matchMedia('(max-width: 840px)').matches)$('detail').scrollIntoView({block:'start',behavior:'instant'});
    else $('detail').focus({preventScroll:true});
  }
  function render(){
    if(!ready)return;
    pop.close();epoch++;
    state=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
    const a=lookup(state.a),b=lookup(state.b);
    focus=sky.byEp.get(state.ep)||lookup(state.term);
    if(!focus?.hits.length && focus?.kind!=='episode')focus=data.get(defaultTerm);
    from=lookup(state.from);
    focusYear=focus.kind==='term' && sky.years.includes(state.year)?state.year:'';
    trail=clampStep(state.trail,book.length)+1;
    tour=exhibits.find(r=>r.id===state.tour);
    step=clampStep(state.step,(tour||book[trail-1]).stops.length);
    mode=tour?'tour':state.trail?'trail':a?.hits.length && b?.hits.length && a!==b?'path':state.view==='all'?'wide':'map';
    const space=$('space');space.dataset.mode=mode;
    document.querySelectorAll('#modes button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===(mode==='wide'?'map':mode))));
    if(mode==='map')showMap();else if(mode==='wide')showWide();else if(mode==='trail')showTrail();else if(tour)showTour();else showPath(a,b);
    const name=tour?tour.title:mode==='wide'?(sky.groups.find((_,i)=>String(i)===state.group)||'星图全景'):mode==='map'?focus.label:mode==='trail'?book[trail-1].title:a.label+' → '+b.label;
    document.title=name+' · 乱弹星图 · 后互联网时代的乱弹';
    $('announce').textContent=name+'。'+(mode==='map'||mode==='wide'?'已切换星图。':'第 '+(step+1)+' 步。');
    $('detail').scrollTop=0;
    if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
  }
  function listTrails(){
    openDialog('跨期追问','<p class="about">顺着一个问题，回听它如何被提出、解释和修正。</p><div class="allTrails">'+
      book.map((r,i)=>'<button data-trail="'+(i+1)+'"><small>'+pad(i+1)+'　'+escape(r.name)+'　·　'+r.stops.length+' 段</small><strong>'+escape(r.title)+'</strong></button>').join('')+'</div>');
  }
  const normalize=t=>t.toLowerCase().normalize('NFKC').replace(/\s+/g,'');
  function showList(kind='all'){
    group='';searchKind=kind;
    const path=kind==='a'||kind==='b',near=kind==='near';
    const heading=near?focus.label+' · 关联词':path?(kind==='a'?'选择起点':'选择终点'):'探索星图';
    openDialog(heading,'<label class="query">'+icon('search')+'<input id="query" aria-label="查找" type="search" autocomplete="off" placeholder="'+
      (path||near?'输入一个词条':'搜索词条、节目标题、期号或问题')+'"></label>'+
      '<div class="categories">'+['全部',...sky.groups,...(path||near?[]:['节目','跨期追问'])].map((s,i)=>
        '<button data-cat="'+(i?i-1:'')+'">'+s+'</button>').join('')+'</div>'+
      '<p id="count" role="status"></p><div id="options"></div><div class="searchTail"></div>');
    let cur=-1;
    $('query').focus();$('query').oninput=()=>{cur=-1;filterList();};
    $('query').onkeydown=e=>{
      if(e.isComposing)return;
      const opts=$('options').querySelectorAll('button');
      if(!opts.length)return;
      if(e.key==='Enter'){e.preventDefault();(opts[cur]||opts[0]).click();}
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();cur=(cur+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length;
        for(const btn of opts)btn.classList.toggle('kbdHover',btn===opts[cur]);
        opts[cur].scrollIntoView({block:'nearest'});
      }
    };
    filterList();
  }
  function filterList(){
    const txt=normalize($('query').value),all=group==='',regular=searchKind==='all',near=searchKind==='near';
    const found=[];
    document.querySelectorAll('[data-cat]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.cat===group)));
    const idx=sky.groups.length;
    if(all||Number(group)<idx){
      const terms=near?neighbors.map(o=>o.w):sky.active;
      for(const w of terms){
        if(!all&&w.group!==Number(group))continue;
        const alias=[w.name,w.label,...w.forms].map(normalize);
        if(!alias.some(t=>t.includes(txt)))continue;
        const rel=near?neighbors.find(o=>o.w===w):null;
        const n=rel?(focus.kind==='episode'?rel.rows.length+' 段':rel.count+' 期同段'):w.eps.size+' 期';
        const score=alias.includes(txt)?0:alias.some(t=>t.startsWith(txt))?2:5;
        found.push([score,'<button data-pick="'+w.id+'">'+dot(w)+'<span>'+escape(w.name)+'<small>'+sky.groups[w.group]+'</small></span><em>'+n+'</em></button>']);
      }
    }
    if(regular&&(all||Number(group)===idx)){
      for(const {e,q}of [...sky.shows].reverse()){
        const exact=[e.n,PIE.label(e)].some(a=>normalize(a)===txt);
        if(exact||normalize(e.full+(q||'')+e.ch.map(c=>c[1]).join(' ')).includes(txt)){
          found.push([exact?-1:4,'<button data-episode="'+e.n+'">'+icon('bars')+'<span>'+escape(e.full)+'<small>'+escape(q||e.date)+'</small></span></button>']);
        }
      }
    }
    if(regular&&(all||Number(group)===idx+1)){
      book.forEach((r,i)=>{
        if(normalize(r.name+r.title+r.terms.join('')+r.intro).includes(txt))
          found.push([3,'<button data-trail="'+(i+1)+'">'+icon('spark')+'<span>'+escape(r.title)+'<small>跨期追问 '+pad(i+1)+'</small></span></button>']);
      });
    }
    found.sort((a,b)=>a[0]-b[0]);
    let count=0;
    const list=$('options');list.replaceChildren();list.scrollTop=0;
    const next=()=>{
      list.querySelector('[data-page]')?.remove();
      list.insertAdjacentHTML('beforeend',found.slice(count,count+60).map(o=>o[1]).join(''));count+=60;
      if(count<found.length){
        list.insertAdjacentHTML('beforeend','<button data-page class="pageMore">更多结果</button>');
        list.lastElementChild.onclick=next;
      }
    };
    next();
    $('count').textContent=found.length?(!txt && regular && all?sky.active.length+' 个词条　·　'+sky.shows.length+' 期节目　·　'+book.length+' 条追问':'找到 '+num(found.length)+' 项'):'没有匹配项，请换个词或放宽分类。';
    if(txt&&regular)list.insertAdjacentHTML('beforeend','<a class="fulltext" href="listen.html?q='+encodeURIComponent($('query').value.trim())+'">到全部文字稿中搜索「'+escape($('query').value.trim())+'」'+icon('up')+'</a>');
  }
  function help(){
    openDialog('怎样逛这片星空？','<div class="guide">'+
      '<h3>'+icon('map')+'星图漫游</h3><p>点亮一颗星，查看它在哪些节目出现。亮线连向同一段里提到的其他词条，细线补充邻近词条的共现。选择年份只看当年的段落。单期星图中，亮线表示本期提到的词，细线表示本期同段提到的词。想找更多，点「关联词」。</p>'+
      '<p>拖动平移，滚轮或双指缩放，准星按钮复位。用 Tab 选择星点，方向键移动，按 / 搜索。点击中央星点可转到详情。</p><h3>'+icon('spark')+'星图全景</h3><p>每片星群是一类词条，提及期数越多，星点越亮。星群间的连线来自跨类词对的同段共现。星点的位置、星云和底色仅用于排布和装饰。</p>'+
      '<h3>'+icon('route')+'跨期追问</h3><p>编辑导读按时间串起多期节目，有明确回顾，也有整理者提出的联系。选择片段即可跳回当时的文稿和原音。</p>'+
      '<h3>'+icon('path')+'星际寻路</h3><p>点起点和终点，沿节目里同段提过的词找一条最短路径。步数相同时优先选较具体、共同提到的期数较多的连接。部分泛词不作中转。词语相遇并不说明两者存在因果关系。</p>'+
      '<h3>'+icon('spark')+'馆际导览</h3><p>五条特展路线按编辑选出的顺序连接展品。点击展品，可在对应展馆继续。参观手册能带你回到刚才的星图。词条下的柱子按年统计提及期数，选中一对词时只统计同段提及。</p>'+
      '<h3>资料与校订</h3><p>涵盖 '+sky.shows.length+' 期节目。词条由词表匹配，可能有同名、漏识和转写误差。书籍可能涉及改编作品，计数按文字稿段落去重。请在引用前核对原音。</p>'+
      '<a href="'+PIE.repo+'/issues/new?template=correction.md" target="_blank" rel="noopener">向节目组反馈字幕问题 '+icon('up')+'</a></div>');
  }
  function surprise(){
    if(tour){go({tour:pick(exhibits.filter(v=>v!==tour)).id});return;}
    if(mode==='trail'){openTrail(pick(book.map((r,i)=>i+1).filter(i=>i!==trail)));return;}
    if(mode==='path'){openPath(...pick(puzzles.filter(([s,t])=>s!==state.a||t!==state.b)));return;}
    const options=sky.active.filter(w=>w!==focus && w.edges.size>=4 && w.eps.size>=2 && !sky.excluded.has(w.name)
      &&(!focusYear||w.hits.some(r=>r.year===focusYear)));
    walk(pick(options.length?options:sky.active),null,focusYear);
  }
  async function share(){
    const url=location.href;
    try{await navigator.clipboard.writeText(url);notify('已复制当前星图链接');}
    catch{
      openDialog('分享当前星图','<p class="about">复制下方链接，可直接回到这个位置。</p><input aria-label="星图链接" id="url" readonly>');
      $('url').value=url;$('url').select();
    }
  }
  function chooseStep(i){
    if(tour){go({tour:tour.id,step:i+1});return;}
    if(mode==='trail')openTrail(trail,clampStep(i+1,book[trail-1].stops.length));
    else openPath(state.a,state.b,clampStep(i+1,chain.length-1));
  }
  function events(e){
    const b=e.target.closest('button');if(!b||!ready)return;
    const d=b.dataset;
    if('mode'in d){
      if(d.mode==='tour')listTours();
      else if(d.mode==='trail')listTrails();
      else if(d.mode==='path')openPath(...puzzles[0]);
      else walk(data.get(defaultTerm));
    }else if('view'in d)Cosmos.view(d.view);
    else if('wide'in d || 'scope'in d)go({view:'all',group:d.scope,year:focusYear});
    else if('cross'in d){
      const [a,b]=d.cross.split(',').map(i=>sky.words[+i]);walk(a,b,focusYear);
    }
    else if('term'in d)walk(sky.words[+d.term],null,mode==='wide'?focusYear:'');
    else if('cat'in d){group=d.cat;filterList();}
    else if('pick'in d){
      const w=sky.words[+d.pick];
      if(searchKind==='a')openPath(w.name,state.b);
      else if(searchKind==='b')openPath(state.a,w.name);
      else if(searchKind==='near')walk(w,focus,focusYear);
      else walk(w);
    }else if('year'in d){if(mode==='wide')go({view:'all',group:state.group,year:d.year});else walk(focus,from,d.year);}
    else if('episode'in d)walk(sky.byEp.get(d.episode));
    else if('trail'in d)openTrail(+d.trail);
    else if('step'in d)chooseStep(+d.step);
    else if('delta'in d)chooseStep(step+Number(d.delta));
    else if('swap'in d)openPath(state.b,state.a);
    else if('connect'in d)openPath(focus.name,focus.name==='开源'?'围棋':'开源');
    else if('pair'in d)walk(chain[step+1],chain[step]);
    else if('clear'in d)walk(focus);
    else if('more'in d)more();
    else if('sort'in d)resetResults(d.ascending!=='true');
    else if('random'in d||b.id==='random')surprise();
    else if('help'in d||b.id==='help')help();
    else if('tours'in d)listTours();
    else if('tour'in d)go({tour:d.tour,step:d.stop||1});
    else if('trails'in d)listTrails();
    else if('near'in d)showList('near');
    else if('find'in d||b.id==='finder')showList(d.find);
    else if(b.id==='share')share();
  }
  $('close').onclick=()=>pop.close();
  pop.onclick=e=>{if(e.target===pop)pop.close();};
  document.addEventListener('click',events);
  document.addEventListener('keydown',e=>{
    if(!pop.open && e.key==='/' && ready && !e.metaKey && !e.ctrlKey){e.preventDefault();showList();}
  });
  window.addEventListener('hashchange',render);
  sky.initialize().then(()=>{ready=true;render();$('loading').hidden=true;}).catch(err=>{
    console.error(err);
    html('loading','星图资料加载未完成。<a href="stars.html">重新打开</a> 或 <a href="index.html">返回首页</a>');
  });
})();
