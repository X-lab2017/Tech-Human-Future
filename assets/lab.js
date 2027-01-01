/* A section is an independent view over the timed paragraph index.
   New episodes only need the usual catalog, facts and star-index rebuild. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const {sum,clock,pad}=PIE.prints;
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const fmt=n=>n.toLocaleString('zh-CN'),pct=n=>(n*100).toFixed(1)+'%',dec=n=>n.toFixed(1);
const url=encodeURIComponent,ratio=(a,b)=>b?a/b:0;
const stations=[
 ['生长','知识宇宙的膨胀','新词与新连接，哪一种长得更快？'],
 ['中心','思想的中心','提到得最多，邻居就最多吗？'],
 ['桥梁','知识的桥梁','谁的邻居来自更多不同领域？'],
 ['潮汐','话题的生命周期','一个话题，什么时候浮出水面？'],
 ['更替','知识的新陈代谢','这一期，多少词是初次见面？'],
 ['引力','人工智能的引力','哪些话题与人工智能越走越近？'],
 ['多样性','思想的多样性','话题分布变得更均衡了吗？'],
 ['组合','创新的发生','两个熟悉的词，何时第一次同段相遇？']
];
const blue='#204dc7',dark='#102d58',muted='#536987',grid='#dce4ee',red='#d94b2f';
const colors=['#344cc4','#007a91','#d4582b','#697ba6','#169683','#713d9f','#3c8ac8','#cb4177','#975633','#d69a20','#2a6c3b','#926bc4'];
const text=(x,y,s,color=muted,size=13,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'" font-size="'+size+'">'+esc(s)+'</text>';
const line=(x,y,u,v,color=grid,w=1)=>'<path d="M'+x+','+y+'L'+u+','+v+'" stroke="'+color+'" stroke-width="'+w+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const rect=(x,y,w,h,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>';
const svg=(w,h,v,title,attr='')=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(title)+'" '+attr+'>'+v+'</svg>';
const key=(c,s)=>'<span class="key"><i style="background:'+c+'"></i>'+esc(s)+'</span>';
const legend=(...keys)=>'<div class="legend">'+keys.join('')+'</div>';
const quarter=date=>date.slice(0,4)+' Q'+Math.ceil(+date.slice(5,7)/3);
const labLink=(id,obj={})=>'#'+pad(id)+(Object.keys(obj).length?'&'+new URLSearchParams(obj):'');
const star=(a,b)=>'stars.html#term='+url(a.name)+(b?'&amp;from='+url(b.name):'');
const link=(href,s)=>'<a class="cross" href="'+href+'">'+esc(s)+' ↗</a>';
const source=(r,note='回听这一段')=>'<a class="sample" href="listen.html?ep='+url(r.e.n)+'&amp;t='+r.t+'"><small>'+esc(note)+'　▷ '+clock(r.t)+'</small><span>'+esc(PIE.label(r.e))+'　'+esc(r.e.title)+'</span></a>';
const blank=s=>'<p class="empty">'+esc(s)+'</p>';
const table=(headers,rows)=>[headers,...rows];
const field=(label,k,pairs,chosen)=>'<label><span>'+esc(label)+'</span><select data-key="'+k+'">'+pairs.map(([id,text])=>'<option value="'+esc(id)+'"'+(String(id)===String(chosen)?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
const seg=(k,pairs,chosen)=>'<div class="seg">'+pairs.map(([id,title])=>'<button data-action="'+k+'" data-value="'+esc(id)+'" aria-pressed="'+(String(id)===String(chosen))+'">'+esc(title)+'</button>').join('')+'</div>';
const stat=(n,label,hint='')=>'<div class="stat"><b>'+esc(n)+'</b> '+esc(label)+'</div><p>'+esc(hint)+'</p>';
const tag=(word)=>'<a class="tag" href="'+star(word)+'">'+esc(word.name)+' ↗</a>';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const point=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
const tau=Math.PI*2;
let P,model,Y,G,S,step,params,csvData,timer,toastTimer,toFile;
const get=k=>params.get(k),set=(k,v)=>params.set(k,String(v));
const active=(key,fallback)=>{const w=P.byName.get(get(key));return w?.hits.length?w:P.byName.get(fallback)||P.active[0];};


// Build all cumulative and annual quantities in one pass over nodes and edges.
// If two releases share a date, preserve the deterministic catalog order.
function measure(P){
  const {groups:G,shows:S,years:Y}=P;
  const groupCount=()=>G.map(()=>0);
  const quarters=new Map();
  const growth=S.map(s=>{
    const q=quarter(s.e.date);
    if(!quarters.has(q))quarters.set(q,{q,pars:0,shows:0,hits:new Map()});
    const bin=quarters.get(q);bin.pars+=s.pars;bin.shows++;
    return {s,newTerms:[],newPairs:[],known:s.edges.size,bin};
  });
  const eras=['',...Y].map(y=>({y,list:[],hits:groupCount(),unique:groupCount(),terms:new Map()}));
  const passage=r=>growth[P.byEp.get(r.e.n).i];
  for(const w of P.active){
    const born=passage(w.hits[0]);born.newTerms.push(w);
    for(const h of w.hits){
      const {bin}=passage(h);
      if(!bin.hits.has(w))bin.hits.set(w,[]);
      bin.hits.get(w).push(h);
    }
    for(const era of eras){
      const rows=era.y?w.hits.filter(r=>r.year===era.y):w.hits;
      if(!rows.length)continue;
      const rec={w,rows,deg:0,dist:groupCount(),neighbors:[]};
      era.terms.set(w,rec);era.list.push(rec);era.unique[w.group]++;era.hits[w.group]+=rows.length;
    }
  }
  const fresh=[];
  for(const a of P.active)for(const [b,edge] of a.edges){
    if(a.id>=b.id)continue;
    const first=edge.rows[0],bin=passage(first);
    const pair={a,b,edge,first};
    bin.newPairs.push(pair);
    if(a.group!==b.group&&passage(a.hits[0]).s.i<bin.s.i&&passage(b.hits[0]).s.i<bin.s.i){
      pair.later=edge.eps.size-1;
      fresh.push(pair);
    }
    for(const era of eras){
      const rows=era.y?edge.rows.filter(r=>r.year===era.y):edge.rows;
      if(!rows.length)continue;
      for(const [w,v] of [[a,b],[b,a]]){
        const rec=era.terms.get(w);
        rec.deg++;rec.dist[v.group]++;rec.neighbors.push({v,rows});
      }
    }
  }
  let nodes=0,edges=0;
  for(const d of growth){
    d.nodes=nodes+=d.newTerms.length;d.edges=edges+=d.newPairs.length;
    d.reused=d.known-d.newTerms.length;
  }
  for(const era of eras)for(const r of era.list){
    r.spread=r.deg?1-sum(r.dist,c=>(c/r.deg)**2):0;
    r.neighbors.sort((a,b)=>b.rows.length-a.rows.length||a.v.id-b.v.id);
  }
  fresh.sort((a,b)=>b.later-a.later||b.edge.rows.length-a.edge.rows.length||a.a.id-b.a.id||a.b.id-b.b.id);
  const halfNodes=growth.find(d=>d.nodes>=nodes/2);
  const halfEdges=growth.find(d=>d.edges>=edges/2);
  const freshShow=[...growth].reverse().find(d=>d.newTerms.length>=2)||growth.at(-1);
  return {growth,eras,fresh,halfNodes,halfEdges,freshShow,quarters:[...quarters.values()]};
}

// The cover is a catalog, not a force layout. A point denotes one indexed term.
function cover(){
  const last=S.at(-1),first=S[0];
  $('season').textContent=Y[0]+' — '+Y.at(-1);
  $('totals').innerHTML=[[S.length,'期节目'],[P.active.length,'个匹配词条'],[P.totals.pairs,'对同段词条']].map(([n,k])=>'<div><b>'+fmt(n)+'</b><span>'+k+'</span></div>').join('');
  $('source').textContent=first.e.date+' 至 '+last.e.date+'，共 '+fmt(P.totals.pars)+' 个正文段落，含正片、番外与特别篇。沿用乱弹星图的词表及别名。每个词条每段最多计一次。年份取北京时间的发布日期。';
  let out='';
  for(let i=0;i<4;i++){
    const x=i%2?488:32,y=i<2?33:235;
    out+=line(x-5,y,x+5,y,muted)+line(x,y-5,x,y+5,muted);
  }
  // Draw an oblique projection of concentric rings around the observation axis.
  const groups=G.map((_,i)=>P.active.filter(w=>w.group===i)).sort((a,b)=>a.length-b.length);
  const field=groups.map((group,k)=>{
    const rx=49+14*k,ry=39+k*3.4,angle=23-4.3*k;
    let path='<ellipse rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+blue+'" stroke-opacity=".38" stroke-width=".9"/>';
    group.forEach((w,j)=>{
      const a=j*tau/group.length+k*.93;
      path+=dot((rx*Math.cos(a)).toFixed(2),(ry*Math.sin(a)).toFixed(2),w.eps.size>=100?2.45:w.eps.size>=20?1.65:1,w.eps.size>=100?red:blue);
    });
    return '<g transform="rotate('+angle+')">'+path+'</g>';
  }).join('');
  out+='<g transform="translate(260 133)">'+field+'</g>'+dot(260,133,5,red);
  $('orbit').innerHTML=svg(520,270,out,'每一圈代表一类词条，按词条总量从少到多由内向外排列');
  $('orbitNote').innerHTML=G.length+' 类词条，每点一词　'+key(red,'至少出现在 100 期');
}

function panel(graph,caption,note,method,csv){
  $('graph').innerHTML=graph;$('caption').textContent=caption;
  $('observation').innerHTML=note;$('explain').textContent=method;
  csvData=csv;
  $('csv').setAttribute('download','THF-Lab-'+pad(step)+'-'+S.at(-1).e.date+'.csv');
  $('csv').href='#data';
}
function episodeControl(s){
  return '<div class="row scrub"><button id="animate" aria-label="播放时间演化">▷ 演示</button><input type="range" aria-label="选择节目进度" min="0" max="'+(S.length-1)+'" id="seek" value="'+s.i+'">'+
    field('节目','ep',S.map(v=>[v.e.n,v.e.date+'  '+PIE.label(v.e)+' '+v.e.title]),s.e.n)+'</div>';
}
function currentShow(){
  const init=step===1?model.halfNodes:model.freshShow;
  return P.byEp.get(get('ep'))||init.s;
}
function growth(refresh){
  const s=currentShow(),d=model.growth[s.i],data=model.growth;
  const {halfNodes,halfEdges}=model;
  const finding='累计词条在第 '+(halfNodes.s.i+1)+' 场谈话过半，累计连接在第 '+(halfEdges.s.i+1)+' 场过半。';
  if(refresh)$('controls').innerHTML=episodeControl(s);
  const compact=window.innerWidth<590;
  const width=compact?360:680,h=compact?245:293,x=i=>41+(width-61)*i/(data.length-1),y=p=>h-28-p*(h-53);
  let v='';
  for(let n=0;n<=100;n+=25)v+=line(40,y(n/100),width-20,y(n/100))+text(34,y(n/100)+4,n+'%',muted,11,'end');
  for(const year of P.yearsData){
    const u=x(year.list[0].i);
    v+=line(u,15,u,h-27)+text(u,h-6,year.year,muted,12);
  }
  let graph;
  if(step===1){
    const curves=[['nodes',blue],['edges',red]];
    for(const [k,c] of curves){
      const total=data.at(-1)[k],trace=t=>data.slice(0,t).map((b,i)=>x(i).toFixed(1)+','+y(ratio(b[k],total)).toFixed(1)).join(' ');
      v+='<polyline fill="none" stroke="'+c+'" stroke-width="1.8" stroke-opacity=".32" points="'+trace(data.length)+'"/>'+
        '<polyline fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-width="2.8" points="'+trace(s.i+1)+'"/>';
    }
    v+=line(x(s.i),13,x(s.i),h-27,dark,1.2);
    for(const [k,c] of curves)v+=dot(x(s.i),y(ratio(d[k],data.at(-1)[k])),5,'white')+dot(x(s.i),y(ratio(d[k],data.at(-1)[k])),3.5,c);
    graph=legend(key(blue,'累计词条 '+fmt(d.nodes)),key(red,'累计连接 '+fmt(d.edges)));
  }else{
    const bar=(width-61)/data.length;
    data.forEach((b,i)=>{
      const q=ratio(b.newTerms.length,b.known),u=x(i)-bar/2;
      if(b.known)v+=rect(u,y(1),bar*.95,y(q)-y(1),i===s.i?dark:'#adc5e8')+rect(u,y(q),bar*.95,y(0)-y(q),red);
    });
    v+=line(x(s.i),12,x(s.i),h-28,dark,1.2)+dot(x(s.i),10,4,red);
    graph=legend(key(red,'首次出现的词条占比'),key('#adc5e8','以往出现过的词条占比'));
  }
  graph+=svg(width,h,v,step===1?'逐期累计词条数和连接数占各自总数的比例':'每一期新词和已见词的占比','data-seek="'+(width-61)+'"');
  const a=d.newTerms[0];
  const sample=d.newPairs.filter(p=>p.a.group!==p.b.group&&![p.a,p.b].some(w=>PIE.sky.excluded.has(w.name)));
  const pair=sample.sort((a,b)=>b.edge.eps.size-a.edge.eps.size)[0]||d.newPairs[0];
  const intro='<small>'+esc(s.e.date)+'　'+esc(PIE.label(s.e))+'</small>';
  const r=step===1&&pair?pair.first:a?a.hits[0]:s.hits[0];
  const note=intro+(step===1?stat(pct(d.nodes/P.active.length),'已见词条占比','同一时间，已见连接占 '+pct(d.edges/P.totals.pairs)+'。本期新增 '+d.newTerms.length+' 个词条、'+d.newPairs.length+' 对连接。')+
    (pair?'<p>本期首次同段　'+tag(pair.a)+' × '+tag(pair.b)+'</p>':''):
    stat(d.known?pct(d.newTerms.length/d.known):'—','本期新词占比','本期共匹配 '+d.known+' 个不同词条，初见 '+d.newTerms.length+' 个，复现 '+d.reused+' 个。')+
    '<p>'+(a?'初见　'+d.newTerms.slice(0,4).map(tag).join(' '):'没有首次匹配的词条。')+'</p>')+
    (r?source(r):'')+link(labLink(step===1?5:1,{ep:s.e.n}),step===1?'拆开这一期看新词':'返回累积曲线');
  panel(graph,step===1?finding+'拖动时间轴或点选图中任意一期。按发布时间排列，含番外与特别篇。两条线各自以全档案的总数为 100%。':'每根竖线代表一期节目。第一期的词全部记为初见，之后每个词在档案中只初见一次。',
    note,'按发布日期逐期累计，日期相同沿用节目单顺序。某个词或词对在此前任何一期未出现过，就在这一期各计一次新增。新词比例以本期不同词条数为分母，与提及次数无关。首期天然占优，较长的节目也更有机会命中新词。新连接示例优先选择剔除通用词后重逢期数最多的跨类词对。',
    table(['期号','发布日期','累计词条','累计连接','本期词条','新增词条','已见词条','新增连接'],data.map(b=>[b.s.e.n,b.s.e.date,b.nodes,b.edges,b.known,b.newTerms.length,b.reused,b.newPairs.length])));
}
function rank(){
  const bridge=step===3;
  const order=get('by')==='frequency'?'frequency':'degree';
  const include=get('all')==='1';
  const era=model.eras.find(e=>e.y===get('year'))||model.eras[0];
  const threshold=[5,20,50].includes(Number(get('min')))?Number(get('min')):20;
  const score=r=>bridge?r.spread:order==='degree'?r.deg:r.rows.length;
  const rows=era.list.filter(r=>(include||!PIE.sky.excluded.has(r.w.name))&&(!bridge||r.deg>=threshold))
    .sort((a,b)=>score(b)-score(a)||b.deg-a.deg||a.w.id-b.w.id);
  const r=rows.find(a=>a.w.name===get('word'))||rows[0];
  const cutoff=bridge?field('最少邻居数','min',[5,20,50].map(k=>[k,k+' 个']),threshold):seg('by',[['degree','按邻居数'],['frequency','按段落数']],order);
  $('controls').innerHTML=field('年份','year',model.eras.map(y=>[y.y,y.y||'全部年份']),era.y)+cutoff+
     field('通用词','all',[[0,'榜单中隐藏'],[1,'一并展示']],include?1:0);
  const base='同段独立出现的不同词条互为邻居。按所选年份重建网络。默认只从候选榜单中隐藏星图标记的通用词，如“老师”“互联网”。计算邻居时仍保留这些词。';
  if(!r){
    panel(blank('当前门槛下没有合适词条，请调低门槛。'),'','',base,[['无记录']]);return;
  }
  const sourcePair=r.neighbors[0];
  let graph,note,caption,method;
  if(!bridge){
    const first=rows.slice(0,10);
    const max=score(rows[0])||1;
    graph='<div class="ranks">'+first.map(({w},i)=>{
      const x=first[i],n=score(x);
      return '<button class="rank" data-action="word" data-value="'+esc(w.name)+'" aria-pressed="'+(r===x)+'"><small>'+pad(i+1)+'</small><span>'+esc(w.label)+'</span><i><b style="width:'+n/max*100+'%"></b></i><em>'+fmt(n)+'</em></button>';
    }).join('')+'</div>';
    if(!first.includes(r))graph+='<p class="sub">当前词条位列第 '+(rows.indexOf(r)+1)+' 位。</p>';
    note=stat(fmt(r.deg),'个不同邻居','“'+r.w.name+'”共命中 '+fmt(r.rows.length)+' 段。按'+(order==='degree'?'邻居数':'段落数')+'在 '+fmt(rows.length)+' 个候选词里排第 '+(rows.indexOf(r)+1)+'。')+
      '<p>常在同段出现　'+r.neighbors.slice(0,4).map(o=>tag(o.v)).join(' ')+'</p>';
    caption='点击条形查看词条邻居。显示前十名，可切换度数与段落数，或在下拉框中选任一候选词。';
    method=base+' 度数是邻居的个数，与相同的词反复相遇不会增加度数。段落数是命中该词的段落数。数值相同时先按度数再按词表顺序排列。';
  }else{
    const top=Math.max(...r.dist),spread=r.dist.filter(n=>n>0).length;
    const radial=(k,length)=>point(138,138,length,k*tau/G.length-Math.PI/2);
    let fan='';
    for(const radius of [45,63,81,99])fan+='<circle cx="138" cy="138" r="'+radius+'" stroke="'+grid+'" fill="none" stroke-dasharray="2 3"/>';
    r.dist.forEach((n,k)=>{
      const a=k*tau/G.length-Math.PI/2,ang=.39*tau/G.length;
      const path=(length,theta)=>point(138,138,length,theta).join(' ');
      const radius=36+n/top*65;
      if(n)fan+='<path d="M'+path(36,a-ang)+'L'+path(radius,a-ang)+'A'+radius+' '+radius+' 0 0 1 '+path(radius,a+ang)+'L'+path(36,a+ang)+'Z" fill="'+colors[k]+'"/>';
      const [x,y]=radial(k,117);fan+=text(x,y+5,pad(k+1),n?colors[k]:muted,12);
    });
    fan+=text(138,136,r.deg,dark,18)+text(138,154,'邻居',muted,11);
    graph='<div class="fan">'+svg(276,276,fan,r.w.name+'的邻居分布')+
      '<div class="list">'+G.map((name,i)=>'<div><i style="color:'+colors[i]+'">'+pad(i+1)+'</i> '+esc(name)+'<b>'+r.dist[i]+'</b></div>').join('')+'</div></div>';
    const branches=[];
    for(const a of r.neighbors)if(!branches.some(x=>x.v.group===a.v.group))branches.push(a);
    const sample=branches.slice(0,2);
    note=stat(r.spread.toFixed(3),'邻居分散度','“'+r.w.name+'”的邻居覆盖 '+spread+' 类，在当前 '+rows.length+' 个候选词里，分散度排第 '+(rows.indexOf(r)+1)+'。')+
      sample.map(o=>source(o.rows[0],r.w.label+' × '+o.v.label)).join('')+link(star(r.w),'去星图观察全部邻居');
    caption='每瓣长度按该类邻居数线性伸展，最长花瓣对应本词数量最多的一类。换个词，比较不同的连接形态。';
    method=base+' 分散度为 1 减去各类别邻居占比的平方和。全在一类为 0，均分于 '+G.length+' 类时达到 '+(1-1/G.length).toFixed(3)+'。设置最低度数，减少少量样本的影响。这一指标刻画跨类接触，不能直接判定某个词是两群之间的必经点。';
  }
  $('controls').insertAdjacentHTML('beforeend',field('观察词','word',rows.map((a,i)=>[a.w.name,(i+1)+' · '+a.w.name]),r.w.name));
  if(!bridge)note+=(sourcePair?source(sourcePair.rows[0],r.w.label+' × '+sourcePair.v.label):source(r.rows[0]))+
    link(star(r.w),'去星图看邻居')+' '+link(labLink(4,{word:r.w.name}),'看时间变化');
  panel(graph,caption,note,method,table(['年份','名次','词条','不同邻居','命中段数','邻居分散度',...G.map(g=>g+'邻居')],rows.map((a,i)=>[era.y||'全部',i+1,a.w.name,a.deg,a.rows.length,a.spread.toFixed(6),...a.dist])));
}
function termField(word,exclude){
  return field('选词','word',P.active.filter(w=>w!==exclude).map(w=>[w.name,w.name+' · '+w.eps.size+' 期']),word.name);
}
function life(){
  const w=active('word','大模型');
  const all=model.quarters.map(bin=>{
    const rows=bin.hits.get(w)||[];
    return {...bin,rows,rate:ratio(rows.length*1000,bin.pars)};
  });
  const byRate=get('unit')!=='raw',value=b=>byRate?b.rate:b.rows.length;
  const best=all.reduce((a,b)=>value(a)<value(b)?b:a);
  const sel=all.find(b=>b.q===get('q'))||best;
  const output=b=>byRate?dec(value(b)):value(b);
  const max=value(best)||1;
  const first=all.find(b=>b.rows.length),firstEver=w.hits[0];
  $('controls').innerHTML=termField(w)+seg('unit',[['rate','每千段'],['raw','命中段数']],byRate?'rate':'raw')+
    field('时间','q',all.map(b=>[b.q,b.q]),sel.q);
  const body=all.map(b=>{
    const year=b.q.slice(0,4),q=b.q.slice(-2);
    const showLabel=q==='Q1'||b===all[0];
    return '<button class="quarter" data-action="q" data-value="'+b.q+'" aria-label="'+esc(b.q+' '+output(b))+'" aria-pressed="'+(b===sel)+'" title="'+esc(b.q+' · '+output(b))+'">'+
      '<span class="bar" style="height:'+100*value(b)/max+'%"></span><em>'+q+'</em>'+(showLabel?'<small>'+year+'</small>':'')+'</button>';
  }).join('');
  const units=byRate?'每千段命中段数':'命中段数';
  const note='<small>'+sel.q+'　'+esc(w.name)+'</small>'+stat(output(sel),units,sel.shows+' 期共 '+fmt(sel.pars)+' 段，其中 '+sel.rows.length+' 段提到这个词。首次匹配在 '+first.q+'，最高值在 '+best.q+'（'+output(best)+'）。')+
    (sel.rows.length?source(sel.rows[0],'当季最早记录'):blank('这一季没有匹配记录。'))+
    (sel!==first?source(firstEver,'全档案最早记录'):'')+link(star(w),'在星图追踪这个词')+
    (w.name==='柏林'?link('map.html?place='+url('柏林'),'去人生地图看柏林')+link('library.html#book='+url('柏林'),'看柏林的书')+link('quotes.html#berlin','听柏林原话'):w.group===9?link('library.html','到书房核对作品'):'');
  const graph=legend(key(blue,w.name),key(red,sel.q))+'<div class="quarterWrap"><div class="scale"><span>'+output(best)+'</span><span>0</span></div><div class="bars" style="--cols:'+all.length+'">'+body+'</div></div>';
  panel(graph,'逐季比较，可点选柱子回看该季最早的一个匹配段。季度按节目发布日期划分。',note,
    '按所选词的别名一起检索。每千段命中段数等于该季度命中的段数除以季度正文总段数，再乘 1,000。只展示有节目的季度，首尾季度可能不完整。若多个季度并列最高，标注最早达到该值的季度。',
    table(['词条','季度','节目数','总段数','命中段数','每千段'],all.map(b=>[w.name,b.q,b.shows,b.pars,b.rows.length,b.rate.toFixed(4)])));
}
function gravity(){
  const focus=P.byName.get('人工智能');
  let w=active('word','教育');if(w===focus)w=P.byName.get('教育');
  const edge=w.edges.get(focus);
  const rows=P.yearsData.map(y=>{
    const total=P.term(w).annual[Y.indexOf(y.year)].count;
    const ai=P.term(focus).annual[Y.indexOf(y.year)].count;
    const both=(edge?.rows||[]).filter(r=>r.year===y.year);
    return {year:y.year,pars:y.paragraphs,total,ai,both,p:ratio(both.length,total),base:ratio(ai,y.paragraphs)};
  });
  const best=rows.filter(b=>b.total).reduce((a,b)=>a.both.length<=b.both.length?b:a);
  const sel=rows.find(b=>b.year===get('year'))||best;
  const max=Math.max(.1,Math.ceil(10*Math.max(...rows.flatMap(b=>[b.p,b.base])))/10);
  $('controls').innerHTML=termField(w,focus)+field('年份','year',Y.map(y=>[y,y]),sel.year);
  const chart=legend(key(blue,'在“'+w.label+'”段落中'),key(red,'在全部段落中'))+
    '<div class="dumb">'+rows.map(b=>'<button data-action="year" data-value="'+b.year+'" aria-pressed="'+(sel===b)+'"><span>'+b.year+'</span><span class="track">'+(b.total?'<i style="left:'+100*Math.min(b.p,b.base)/max+'%;width:'+Math.abs(b.p-b.base)/max*100+'%"></i><em style="left:'+100*b.p/max+'%"></em>':'')+'<em class="ref" style="left:'+100*b.base/max+'%"></em></span><b>'+(b.total?pct(b.p):'—')+'</b><b>'+pct(b.base)+'</b></button>').join('')+'</div>';
  const note='<small>'+sel.year+'　人工智能 × '+esc(w.name)+'</small>'+stat(sel.total?pct(sel.p):'—','同段比例',
    sel.total?'提到“'+w.name+'”的 '+fmt(sel.total)+' 段中，'+sel.both.length+' 段也独立提到“人工智能”。当年全体段落中，提及人工智能的比例为 '+pct(sel.base)+'。':'当年没有命中这个词，无法计算比例。')+
    (sel.both.length?source(sel.both[0],'当年首次同段'):blank('当年没有独立的同段记录。'))+
    link('soundprint.html?a='+url(focus.name)+'&amp;b='+url(w.name)+'#pairs','去声纹查看全期共现');
  panel(chart,'两列百分数都指提到人工智能的比例。各年共用 0 至 '+pct(max)+' 的刻度。点击一行查看分母，样本少时比例易波动。',note,
    '蓝点为当年两词独立同段的段数，除以命中选定词的段数。红环为当年命中“人工智能”的段数占全部正文的比例。破折号表示分母为零。两组有重叠，仅作描述性对照。改变选词会重新确定横轴上限。词形有包含关系时请特别注意嵌套排除规则。',
    table(['年份','词条','本词段数','独立同段数','同段比例','所有段数','人工智能段数','全体占比'],rows.map(b=>[b.year,w.name,b.total,b.both.length,b.total?b.p.toFixed(6):'',b.pars,b.ai,b.base.toFixed(6)])));
}
function diversity(){
  const mode=get('unit')==='unique'?'unique':'hits';
  const selected=G.includes(get('class'))?G.indexOf(get('class')):G.indexOf('书籍线索');
  const rows=model.eras.slice(1).map(era=>{
    const counts=era[mode],den=sum(counts);
    const shares=counts.map(n=>ratio(n,den));
    const h=sum(shares,p=>p?-p*Math.log(p):0);
    return {year:era.y,counts,shares,den,h,effective:den?Math.exp(h):0};
  });
  const sel=rows.find(r=>r.year===get('year'))||rows.at(-1);
  const name=G[selected],n=sel.counts[selected];
  const r=model.eras.find(era=>era.y===sel.year).list.filter(a=>a.w.group===selected).sort((a,b)=>b.rows.length-a.rows.length)[0];
  $('controls').innerHTML=seg('unit',[['hits','按匹配次数'],['unique','按词条数']],mode)+field('类别','class',G.map(g=>[g,g]),name)+field('年份','year',Y.map(y=>[y,y]),sel.year);
  const graph='<div class="strips"><div class="row"><small>年份</small><small>类别占比</small><small>有效类别数</small></div>'+
    rows.map(b=>'<div class="strip"><b>'+b.year+'</b><div>'+b.shares.map((p,i)=>p?'<button aria-label="'+esc(b.year+' '+G[i]+' '+pct(p))+'" title="'+esc(G[i]+' '+pct(p))+'" data-action="class" data-yr="'+b.year+'" data-value="'+esc(G[i])+'" style="width:'+p*100+'%;background:'+colors[i]+'" aria-pressed="'+(sel===b&&selected===i)+'"></button>':'').join('')+'</div><b>'+b.effective.toFixed(2)+'</b></div>').join('')+
    '</div><div class="groupKeys">'+G.map((g,i)=>'<button data-action="class" data-value="'+esc(g)+'" aria-pressed="'+(selected===i)+'">'+key(colors[i],g)+'</button>').join('')+'</div>';
  const note='<small>'+sel.year+'　'+esc(name)+'</small>'+stat(pct(sel.shares[selected]),'所选类别占比',
    (mode==='hits'?'当年共 '+fmt(sel.den)+' 次词条与段落匹配，其中这一类有 '+fmt(n)+' 次。':'当年共出现 '+fmt(sel.den)+' 个不同词条，其中这一类有 '+fmt(n)+' 个。')+'当年分布相当于 '+sel.effective.toFixed(2)+' 个等量类别。')+
    (r?source(r.rows[0],'本类高频词 · '+r.w.label):blank('当年这一类没有命中。'))+
    (name==='书籍线索'?link('library.html','走进乱弹书房'):name==='城市与区域'?link('map.html','走进人生地图'):r?link(labLink(4,{word:r.w.name}),'继续看这个词'):'');
  panel(graph,'每行合计 100%。点色块选择某年某类。“有效类别数”越高，各类的分布越均衡。',note,
    '按年计算类别占比 p。用自然对数求香农熵 H，即所有非零类别的 −p × ln(p) 之和。有效类别数为 exp(H)，分布集中在一类时为 1，等量时为 '+G.length+'。按词条数时，同词在同一年只计一次。分类粒度与词表覆盖都会影响结果，这里不衡量观点的多元程度。',
    table(['年份','计算口径','总数','香农熵','有效类别数',...G],rows.map(b=>[b.year,mode,b.den,b.h.toFixed(6),b.effective.toFixed(6),...b.counts])));
}
function combos(){
  const year=Y.includes(get('year'))?get('year'):'';
  const group=G.indexOf(get('class'));
  const repeat=get('again')==='0'?0:1;
  // A first pairing counts only if each term occurred in an earlier episode.
  const rows=model.fresh.filter(r=>(!year||r.first.year===year)&&(group<0||group===r.a.group||group===r.b.group)&&r.later>=repeat);
  const selected=rows.find(r=>[r.a.name,r.b.name].includes(get('a'))&&[r.a.name,r.b.name].includes(get('b'))&&get('a')!==get('b'))||rows[0];
  const index=rows.indexOf(selected),offset=Math.floor(Math.max(index,0)/7)*7;
  $('controls').innerHTML=field('初遇年份','year',[['','全部年份'],...Y.map(y=>[y,y])],year)+field('至少一词来自','class',[['','全部类别'],...G.map(g=>[g,g])],G[group]||'')+seg('again',[[1,'后来重逢'],[0,'全部组合']],repeat);
  const method='保留不同类别的词对，两个词都必须在这次同段之前的节目里单独出现过。按首次独立同段的发布日期归年。“后来重逢”要求至少有另一期在其后再次同段。按后续期数、总共现段数降序排列。早出现的组合有更长的观察期。这里的“新”仅指档案首次匹配，不足以证明出现了新的思想或发明。';
  const csv=table(['词条甲','词条乙','初遇期号','发布日期','段首秒数','后续同段期数','后续首次期号'],rows.map(p=>[p.a.name,p.b.name,p.first.e.n,p.first.e.date,p.first.t,p.later,p.edge.rows.find(h=>h.e!==p.first.e)?.e.n||'']));
  if(!selected){
    panel(blank('没有符合条件的组合，可以试试“全部组合”或“全部年份”。'),'','',method,csv);return;
  }
  const {a,b,first,edge,later}=selected;
  const next=edge.rows.find(h=>h.e!==first.e);
  const note='<small>'+esc(first.e.date)+'　首次同段</small><h3>'+esc(a.name)+' × '+esc(b.name)+'</h3><p>'+esc(G[a.group])+' 与 '+esc(G[b.group])+'，此后又在 '+later+' 期节目中同段出现。</p>'+
    source(first,'第一次相遇')+(next?source(next,'第一次重逢'):'')+link(star(a,b),'去星图核对全部片段');
  const max=rows[0].later||1;
  const graph='<div class="row pages"><strong>'+fmt(rows.length)+' 对组合</strong><div><button data-action="pair" aria-label="上一页" data-value="'+(offset-7)+'" '+(offset===0?'disabled':'')+'>‹</button> '+(Math.floor(offset/7)+1)+' / '+Math.ceil(rows.length/7)+' <button data-action="pair" aria-label="下一页" data-value="'+(offset+7)+'" '+(offset+7>=rows.length?'disabled':'')+'>›</button></div></div>'+
    rows.slice(offset,offset+7).map((p,i)=>'<button class="rel" data-action="pair" data-value="'+(offset+i)+'" aria-pressed="'+(selected===p)+'">'+
       '<span style="--color:'+colors[p.a.group]+'">'+esc(p.a.label)+'</span><i style="--line:'+(1+6*p.later/max)+'px"></i><span style="--color:'+colors[p.b.group]+'">'+esc(p.b.label)+'</span><em>+'+p.later+' 期</em></button>').join('');
  model.pairList=rows;
  panel(graph,'连线越粗，所选范围内该组合在首次相遇后一起出现的期数越多。点击任意一对，回到第一次同段。',note,method,csv);
}
const experiments=[growth,rank,rank,life,growth,gravity,diversity,combos];
function render(controls=true){
  experiments[step-1](controls);
  if(step===4){
    const wrap=$('graph').querySelector('.quarterWrap'),focus=wrap.querySelector('[aria-pressed="true"]');
    if(focus&&wrap.scrollWidth>wrap.clientWidth){
      const shift=focus.getBoundingClientRect().left-wrap.getBoundingClientRect().left;
      if(shift<45||shift>wrap.clientWidth-36)wrap.scrollLeft+=shift-wrap.clientWidth/2;
    }
  }
  if([2,3,4,6].includes(step)&&$('controls').querySelector('[data-key="word"]')){
    $('controls').insertAdjacentHTML('beforeend','<button id="findWord" aria-haspopup="dialog">搜索词条</button>');
  }
}
function findWord(){
  const dlg=$('finder'),input=$('finderText'),list=$('matches');
  const pool=Array.from($('controls').querySelector('[data-key="word"]').options,o=>P.byName.get(o.value));
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const refresh=()=>{
    const q=norm(input.value);
    const found=[];
    for(const w of pool){
      const forms=[w.name,w.label,...w.forms].map(norm);
      if(forms.some(t=>t.includes(q)))found.push({w,priority:forms.includes(q)?0:forms.some(t=>t.startsWith(q))?1:2});
    }
    found.sort((a,b)=>a.priority-b.priority);
    $('found').textContent=found.length?'当前条件下共 '+found.length+' 个结果。'+(found.length>60?'显示前 60 个，输入更多文字可缩小范围。':''):'没有匹配的候选词，可更换关键词或调整筛选。';
    list.innerHTML=found.slice(0,60).map(({w})=>'<button class="row" data-name="'+esc(w.name)+'"><span>'+esc(w.name)+'</span><small>'+esc(G[w.group])+'</small></button>').join('');
    list.scrollTop=0;
  };
  list.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    dlg.close();select('word',b.dataset.name);
    $('findWord').focus({preventScroll:true});
  };
  input.value='';input.oninput=refresh;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();list.querySelector('button')?.click();}};
  refresh();dlg.showModal();input.focus();
}
function stop(){
  if(timer)save();
  clearInterval(timer);timer=null;
  if($('animate'))$('animate').textContent='▷ 演示';
}
function save(){
  const href=labLink(step,Object.fromEntries(params));
  try{history.replaceState(null,'',href);}catch{/* Local files can still copy the fully formed URL. */}
}
function select(key,value){
  stop();
  if(key==='pair'){
    const pair=model.pairList[+value];if(!pair)return;
    set('a',pair.a.name);set('b',pair.b.name);
  }else{
    if(key==='word'&&step===4)params.delete('q');
    if(key==='word'&&step===6)params.delete('year');
    if(['year','class','again'].includes(key)&&step===8){params.delete('a');params.delete('b');}
    if(['year','min','all'].includes(key)&&(step===2||step===3))params.delete('word');
    set(key,value);
  }
  save();render();
}
function scrub(i){
  const n=clamp(i,0,S.length-1);
  const s=S[n];set('ep',s.e.n);
  $('seek').value=n;$('seek').setAttribute('aria-valuetext',PIE.label(s.e));
  $('controls').querySelector('select').value=s.e.n;
  render(false);if(!timer)save();
}
function run(){
  if(timer){stop();return;}
  if(!get('ep')||currentShow().i===S.length-1)scrub(0);
  $('animate').textContent='Ⅱ 暂停';
  timer=setInterval(()=>{
    const i=currentShow().i+1;
    scrub(i);
    if(i>=S.length-1)stop();
  },180);
}
function enter(scroll){
  clearInterval(timer);timer=null;
  const [num,...options]=location.hash.substring(1).split('&');
  const method=num==='method';
  if(method&&step){stop();$('method').scrollIntoView();return;}
  step=/^0?[1-8]$/.test(num)?+num:1;
  params=new URLSearchParams(options.join('&'));
  const [,name,title]=stations[step-1];
  $('tabs').innerHTML=stations.map(([label,,q],i)=>'<a href="'+labLink(i+1)+'" '+(step===i+1?'aria-current="page"':'')+' title="'+q+'"><em>'+pad(i+1)+'</em><span>'+label+'</span></a>').join('');
  $('station').textContent='实验 '+pad(step)+'　/　'+name;
  $('question').textContent=title;
  $('formula').open=false;
  for(const [id,delta,arrow] of [['prev',-1,'← '],['next',1,' →']]){
    const n=(step-1+delta+8)%8;
    $(id).href=labLink(n+1);
    $(id).textContent=(delta<0?arrow:'')+pad(n+1)+'　'+stations[n][0]+(delta>0?arrow:'');
  }
  render();
  if(method)$('method').scrollIntoView();
  else if(scroll)$('bench').scrollIntoView({block:'start'});
}
function notify(s){
  clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;
  toastTimer=setTimeout(()=>{$('toast').hidden=true;},2300);
}
async function share(){
  stop();
  const dest=new URL('lab.html',PIE.site);
  const saved=Object.fromEntries(params);
  for(const field of $('controls').querySelectorAll('select[data-key]'))saved[field.dataset.key]=field.value;
  if(step===8){
    const i=$('graph').querySelector('.rel[aria-pressed="true"]')?.dataset.value;
    if(i!==undefined){saved.a=model.pairList[i].a.name;saved.b=model.pairList[i].b.name;}
  }
  dest.hash=labLink(step,saved).slice(1);
  try{await navigator.clipboard.writeText(dest.href);notify('已复制实验链接');}
  catch{$('copy').value=dest.href;$('manual').showModal();$('copy').select();}
}
function download(){
  const cell=v=>{
    const text=String(v);
    return '"'+(/^[=+@\-]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';
  };
  const data=csvData.map(row=>row.map(cell).join(',')).join('\r\n');
  const file=new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'});
  if(toFile)URL.revokeObjectURL(toFile);
  toFile=URL.createObjectURL(file);
  $('csv').href=toFile;
}
function events(){
  $('cancel').onclick=()=>$('finder').close();
  $('share').onclick=share;$('csv').onclick=download;
  $('controls').onchange=e=>{const k=e.target.dataset.key;if(k)select(k,e.target.value);};
  $('controls').oninput=e=>{if(e.target.id==='seek'){stop();scrub(+e.target.value);}};
  $('bench').onclick=e=>{
    const b=e.target.closest('[data-action]');
    if(b){
      if(b.dataset.yr)set('year',b.dataset.yr);
      const inGraph=$('graph').contains(b);
      select(b.dataset.action,b.dataset.value);
      if(inGraph&&window.innerWidth<820&&$('observation').getBoundingClientRect().top>window.innerHeight*.8){
        $('observation').scrollIntoView({block:'nearest'});
      }
      return;
    }
    if(e.target.id==='animate'){run();return;}
    if(e.target.id==='findWord'){findWord();return;}
    const svg=e.target.closest('[data-seek]');
    if(svg){
      const box=svg.getBoundingClientRect(),span=+svg.dataset.seek;
      const x=(e.clientX-box.left)*(span+61)/box.width;
      stop();scrub(Math.round((x-41)/span*(S.length-1)));
    }
  };
  window.addEventListener('hashchange',()=>enter(true));
  window.addEventListener('resize',()=>{if(step===1||step===5)render(false);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
}
async function init(){
  await PIE.sky.initialize();
  P=PIE.prints.portrait();Y=P.years;G=P.groups;S=P.shows;
  cover();model=measure(P);
  $('bench').hidden=false;
  events();enter(!!location.hash);
}
// Node checks use the same calculation, with no rendering or browser access.
if(typeof module!=='undefined'&&module.exports){module.exports={measure};return;}
init().catch(err=>{
  console.error(err);
  $('totals').innerHTML='部分数据未能载入。<a href="lab.html">重试</a> · <a href="index.html">返回博物馆</a>';
});
})();
