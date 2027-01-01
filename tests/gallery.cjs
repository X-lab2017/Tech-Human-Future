/* Exercise the real sky graph, URL routing and detail panels without a browser. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const load=p=>require(path.join(__dirname,'..','site',p));
const nodes=new Map(),events={};
function el(id){
  if(nodes.has(id))return nodes.get(id);
  const box={dataset:{},append(card){
    if(id==='results'){
      assert.match(card.innerHTML,/class="hitlink" href="listen\.html\?ep=[^"]+&amp;t=\d+"/);
      assert.doesNotMatch(card.innerHTML,/undefined|NaN|正在读取|文字稿/);
    }
  },close(){},showModal(){},querySelector:()=>el('p')};
  if(id)nodes.set(id,box);
  return box;
}
global.window=global;
global.location={hash:''};
global.addEventListener=(k,v)=>events[k]=v;
global.document={getElementById:el,createElement:()=>el(),head:{append:el=>{
    assert.match(el.src,/^assets\/stars\/\d{4}\.js$/);
    load(el.src);el.onload();
  }},
  addEventListener,querySelectorAll:()=>[]};
let view;
global.Cosmos={set(v){view=v},palette:[],warm:'orange',aqua:'aqua'};
for(const file of ['catalog','core','stars/index','star-index','exhibits','lines','book-notes','places','stars'])load('assets/'+file+'.js');
const go=hash=>{
  location.hash='#'+hash;
  events.hashchange();
  assert.doesNotMatch(el('detail').innerHTML,/undefined|NaN/g,hash);
  return el('detail').innerHTML;
};
setImmediate(()=>{
  assert.ok(el('loading').hidden);
  const sky=PIE.sky;
  for(const w of sky.active){
    const html=go('term='+encodeURIComponent(w.name));
    assert.ok(html.includes('lab.html#04&amp;word='+encodeURIComponent(w.name)),w.name);
    assert.ok(html.includes('soundprint.html?word='+encodeURIComponent(w.name)),w.name);
    assert.deepEqual([...html.matchAll(/<b>(\d+) 期<\/b>/g)].map(m=>+m[1]),sky.years.map(y=>new Set(w.hits.filter(h=>h.year===y).map(h=>h.e)).size));
    if(w.group===11)assert.ok(html.includes('map.html?place='));
    if(w.group===9)assert.ok(html.includes('library.html#book='));
  }
  for(const e of PIE.episodes){
    const html=go('ep='+e.n);
    assert.ok(html.includes('soundprint.html?ep='+e.n+'#ticket'));
    assert.ok(html.includes('listen.html?ep='+encodeURIComponent(e.n)+'&amp;t=0"'));
    assert.ok(html.includes('lab.html#05&amp;ep='+e.n));
  }
  const berlin=go('term=柏林');
  for(const room of ['library','map','quotes','lab','soundprint'])assert.ok(berlin.includes(room+'.html'));
  const pair=go('term=教育&from=开源');
  assert.ok(pair.includes('soundprint.html?a='));
  assert.equal([...pair.matchAll(/<b>(\d+) 期<\/b>/g)].reduce((n,m)=>n+Number(m[1]),0),sky.byName.get('教育').edges.get(sky.byName.get('开源')).eps.size);
  for(const r of PIE.exhibits)for(const [i,[n,t,label,note,dest]] of r.stops.entries()){
    const html=go('tour='+r.id+'&step='+(i+1));
    assert.equal(view.current,i);assert.equal(view.items[i].label,label);
    assert.ok(html.includes('href="'+dest.replaceAll('&','&amp;')+'"'));
    assert.ok(html.includes('listen.html?ep='+n+'&amp;t='+t));
  }
  assert.match(go('trail=1&step=1'),/跨期追问/);
  assert.match(go('a=怎样解题&b=开源之夏'),/星际寻路|两颗星|同段提及|第一步|路径|连接|步/);
  assert.ok(go('view=all').length);
  console.log('星图已遍历 '+sky.active.length+' 个词条和 '+PIE.episodes.length+' 期，核对逐年期数、词对共现、各馆入口与星图路线。');
});
