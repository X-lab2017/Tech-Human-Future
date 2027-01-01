/* Statistics for the listening portrait. Use the same timed passages as the atlas.
 * All durations are in seconds, all dates are publication dates in Beijing time. */
(() => {
  'use strict';
  const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
  const median=values=>{
    const v=values.slice().sort((a,b)=>a-b), i=v.length>>1;
    return v.length%2?v[i]:(v[i-1]+v[i])/2;
  };
  const pad=n=>String(n).padStart(2,'0');
  const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t%60)].map(pad).join(':');
  const days=t=>[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60];
  function portrait(){
    const {byName,words,active,years,shows,groups,byEp}=PIE.sky;
    const topics=new Map(), totals={};
    for(const [i,s] of shows.entries()){
      const {e}=s;
      const [han,cues,estimate,ids]=PIE.facts[e.n];
      const dow=(new Date(e.date+'T00:00:00Z').getUTCDay()+6)%7;
      Object.assign(s,{i,han,cues,estimate,dow,titles:new Set(ids),regular:/^\d+$/.test(e.n),
        duration:e.d,pars:e.lines.length});
    }
    const yearsData=years.map(year=>{
      const list=shows.filter(s=>s.year===year);
      return {year,list,regular:list.filter(s=>s.regular),paragraphs:sum(list,s=>s.pars)};
    });
    for(const key of ['duration','han','cues','pars'])totals[key]=sum(shows,s=>s[key]);
    totals.episodes=shows.length;
    totals.pairs=sum(active,w=>w.edges.size)/2;
    totals.matched=sum(shows,s=>s.hits.length);
    totals.hits=sum(active,w=>w.hits.length);
    totals.estimate=shows.filter(s=>s.estimate).length;
    const singles=active.filter(w=>w.eps.size===1);
    function term(w){
      if(topics.has(w))return topics.get(w);
      const episodes=new Map();
      for(const {e,t} of w.hits){
        let m=episodes.get(e);
        if(!m){
          m={s:byEp.get(e.n),first:t,previous:t,repeat:t,gap:Infinity,frequency:0,inTitle:byEp.get(e.n).titles.has(w.id)};
          episodes.set(e,m);
        }
        const gap=t-m.previous;
        if(gap>0&&gap<m.gap){m.gap=gap;m.repeat=m.previous;}
        m.previous=t;m.frequency++;
      }
      const values=[...episodes.values()];
      const annual=yearsData.map(y=>{
        const all=values.filter(v=>v.s.year===y.year);
        const repeated=all.filter(v=>v.gap<=180);
        const count=sum(all,v=>v.frequency);
        return {all,repeated,count,series:[repeated.length,all.length,count*1000/y.paragraphs]};
      });
      const result={w,episodes,values,annual};
      topics.set(w,result);return result;
    }
    function hidden(w,windowSize){
      const data=term(w),repeated=data.values.filter(v=>v.gap<=windowSize);
      return {data,repeated,visible:repeated.filter(v=>v.inTitle),missed:repeated.filter(v=>!v.inTitle)};
    }
    function together(a,b){
      const first=term(a),second=term(b);
      const same=first.values.filter(r=>second.episodes.has(r.s.e));
      const edge=a.edges.get(b);
      const actual=edge?.rows.length||0, shared=edge?.eps.size||0;
      const expected=sum(same,r=>r.frequency*second.episodes.get(r.s.e).frequency/r.s.pars);
      return {a,b,actual,shared,expected,same:same.length,rows:edge?.rows||[]};
    }
    // A cell records term/paragraph matches, never sound level or speaking time.
    function fabric(relative){
      const size=relative?50:Math.ceil(Math.max(...shows.map(s=>s.duration))/180);
      const columns=shows.map(s=>{
        const bins=Array.from({length:size},(_,i)=>{
          const start=relative?Math.ceil(s.duration*i/size):180*i;
          return start<s.duration?{start,counts:new Uint16Array(groups.length),rows:[],total:0,dominant:-1}:null;
        });
        for(const row of s.hits){
          const block=bins[Math.floor(relative?row.t*size/s.duration:row.t/180)];
          block.rows.push(row);
          for(const id of row.ids){
            const g=words[id].group;
            block.counts[g]++;block.total++;
          }
        }
        for(const b of bins)if(b?.total)b.dominant=b.counts.indexOf(Math.max(...b.counts));
        return bins;
      });
      return {size,columns};
    }
    function cellInfo(bin,group=-1){
      const seen=new Map();let first;
      for(const row of bin.rows)for(const id of row.ids){
        const w=words[id];
        if(group>=0&&w.group!==group)continue;
        seen.set(w,(seen.get(w)||0)+1);first??=row.t;
      }
      const ordered=[...seen].sort((a,b)=>b[1]-a[1]);
      return {t:first??bin.start,ordered};
    }
    function closest(date){
      const t=Date.parse(date+'T00:00:00Z');
      if(!Number.isFinite(t))return null;
      const distance=s=>Math.abs(Date.parse(s.e.date+'T00:00:00Z')-t);
      return shows.reduce((best,s)=>distance(s)<distance(best)?s:best);
    }
    return {shows,years,yearsData,groups,words,byName,byEp,totals,active,singles,term,hidden,together,fabric,cellInfo,closest};
  }
  PIE.prints={portrait,clock,pad,median,sum,days};
})();
