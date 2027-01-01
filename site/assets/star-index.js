/* Each row is one paragraph. Edges keep the source passage, never an inferred opinion. */
(() => {
  const sky = PIE.sky;
  const excluded = new Set(['互联网','老师','听友','听众','提问','回顾','预言','新闻','历史','网站','作者','记忆','美元','复盘','责任','标准','竞争']);
  const pick = ['人工智能','基金会','GitHub','大模型','许可证','教育','Linux','华为','开源社区','微软','商业化','程序员','开源社','数学','DeepSeek','协作','算法','谷歌','游戏','开源软件','软件工程','开源之夏','中国'];
  const words = sky.terms.map(([name,group,forms], id) => ({
    id, name, label: name.replace(/（[^）]*）$/, ''), group, forms, hits: [],
    edges: new Map(), eps: new Set(), kind: 'term'
  }));
  const byName = new Map(words.map(w=>[w.name,w]));
  const shows = PIE.episodes.map(e=>({e,year:e.date.slice(0,4),kind:'episode',name:e.title,
    label:PIE.label(e), hits:[], edges:new Map()}));
  const byEp = new Map(shows.map(s=>[s.e.n,s]));
  for(const [n,t,q] of sky.questions) Object.assign(byEp.get(n),{q,t});
  function add(a,b,row) {
    let edge=a.edges.get(b);
    if(!edge) {
      edge={rows:[],eps:new Set()};
      a.edges.set(b,edge);
      if(a.kind==='term') b.edges.set(a,edge);
    }
    edge.rows.push(row);
    edge.eps.add(row.e);
  }
  // Static scripts allow direct opening of the downloaded archive without a server.
  function load(year) {
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src='assets/stars/'+year+'.js';
      s.onload=resolve; s.onerror=reject; document.head.append(s);
    });
  }
  async function initialize(){
    await Promise.all(sky.years.map(load));
    for (const show of shows) {
      const {e,year}=show;
      for (const [t,...ids] of sky.parts[year][e.n]) {
        const omit=Array.isArray(ids.at(-1)) ? ids.pop() : null;
        const row={e, t, year, ids};
        show.hits.push(row);
        ids.forEach((id,i)=>{
          const word=words[id];
          word.hits.push(row); word.eps.add(e); add(show,word,row);
          for(let j=i+1;j<ids.length;j++){
            if(omit?.some(([a,b])=>a===id && b===ids[j])) continue;
            add(word,words[ids[j]],row);
          }
        });
      }
    }
    sky.parts=null;
    sky.active=words.filter(w=>w.hits.length).sort((a,b)=>b.eps.size-a.eps.size||b.hits.length-a.hits.length);
  }
  function neighbors(node,year,from){
    const order=[];
    for(const [w,edge] of node.edges){
      const rows = year ? edge.rows.filter(r=>r.year===year) : edge.rows;
      if(!rows.length) continue;
      const count=year ? new Set(rows.map(r=>r.e)).size : edge.eps.size;
      const idf=Math.log((shows.length+8)/(w.eps.size+5));
      let score=node.kind==='episode' ? Math.log(1+rows.length)*(idf+.12)
        : (Math.sqrt(count)+Math.log(1+rows.length)*.52)*(idf*.34+1);
      if(excluded.has(w.name))score*=.08;
      if(node.name==='开源' && pick.includes(w.name))score+=48-pick.indexOf(w.name);
      if(from===w)score+=90;
      order.push({w,count,score,rows});
    }
    return order.sort((a,b)=>b.score-a.score);
  }
  // Breadth-first search. At equal distance prefer stronger, more specific links.
  // General greetings and boilerplate have little explanatory value as bridges.
  function bridge(start,end,avoid){
    let front=[start];
    const seen=new Map([[start,{cost:0,prev:null,depth:0}]]);
    for(let d=1;front.length;d++){
      const next=[];
      for(const w of front){
        for(const [v,edge]of w.edges){
          if(v!==end && (excluded.has(v.name)||avoid?.has(v)))continue;
          const old=seen.get(v);
          if(old && old.depth<d)continue;
          const cost=seen.get(w).cost + Math.log(2+v.eps.size)/Math.sqrt(edge.eps.size);
          if(old && cost>=old.cost)continue;
          if(!old)next.push(v);
          seen.set(v,{cost,prev:w,depth:d});
        }
      }
      if(seen.has(end)){
        const path=[];
        for(let p=end;p;p=seen.get(p).prev)path.unshift(p);
        return path;
      }
      front=next;
    }
    return [];
  }
  // One point per term and one group per catalog class. Count distinct word pairs,
  // independently of how often a pair reappeared in the same program.
  const horizons=new Map();
  function overview(year=''){
    if(horizons.has(year))return horizons.get(year);
    const groups=sky.groups.map((name,id)=>({name,id,members:[],links:new Map()}));
    let pairs=0,terms=0;
    function unite(i,j,a,b,eps){
      let link=groups[i].links.get(j);
      if(!link){
        link={group:j,n:0,score:-1};
        groups[i].links.set(j,link);
      }
      link.n++;
      const score=eps*((excluded.has(a.name)||excluded.has(b.name)) ? .01 : 1);
      if(score>link.score)Object.assign(link,{a,b,eps,score});
    }
    for(const w of sky.active){
      const eps=year?new Set(w.hits.filter(h=>h.year===year).map(h=>h.e)).size:w.eps.size;
      if(!eps)continue;
      groups[w.group].members.push({w,eps});
      terms++;
      for(const [b,edge] of w.edges){
        if(b.id<=w.id)continue;
        const count=year?new Set(edge.rows.filter(h=>h.year===year).map(h=>h.e)).size:edge.eps.size;
        if(!count)continue;
        pairs++;
        if(w.group===b.group)continue;
        unite(w.group,b.group,w,b,count);
        unite(b.group,w.group,b,w,count);
      }
    }
    for(const g of groups)g.members.sort((a,b)=>b.eps-a.eps);
    const result={groups,terms,pairs,shows:shows.filter(s=>!year||s.year===year).length};
    horizons.set(year,result);
    return result;
  }
  Object.assign(sky,{overview,words,byName,shows,byEp,initialize,neighbors,bridge,excluded});
})();
