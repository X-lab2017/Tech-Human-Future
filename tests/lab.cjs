/* Run with node tests/lab.cjs. Same static script loader as test_soundprint.cjs. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const load=src=>require(path.join(__dirname,'..','site',src));
global.window=global;
global.document={createElement:()=>({}),head:{append(el){load(el.src);el.onload();}}};
for(const file of ['catalog','core','stars/index','star-index','sound-facts','sound-stats'])load('assets/'+file+'.js');
const {measure}=load('assets/lab.js');
async function check(){
  await PIE.sky.initialize();
  delete global.document;
  const P=PIE.prints.portrait(),{sum}=PIE.prints;
  const {growth,eras,fresh,quarters,halfNodes,halfEdges}=measure(P);
  assert.equal(growth.at(-1).nodes,P.active.length);
  assert.equal(growth.at(-1).edges,P.totals.pairs);
  assert.equal(sum(growth,b=>b.known),sum(P.active,w=>w.eps.size));
  assert.ok(growth.every(b=>b.reused>=0&&b.reused+b.newTerms.length===b.known));
  assert.equal(sum(quarters,q=>q.pars),P.totals.pars);
  assert.equal(sum(quarters,q=>sum([...q.hits.values()],rows=>rows.length)),P.totals.hits);
  for(const era of eras){
    const check=PIE.sky.overview(era.y);
    assert.equal(sum(era.list,r=>r.deg),check.pairs*2);
    assert.equal(sum(era.unique),check.terms);
    assert.equal(sum(era.hits),sum(era.list,r=>r.rows.length));
    for(const r of era.list){
      assert.equal(r.deg,sum(r.dist));
      assert.ok(r.spread>=0&&r.spread<=1-1/P.groups.length+1e-9);
    }
  }
  for(const b of fresh){
    const episode=row=>P.byEp.get(row.e.n).i;
    assert.notEqual(b.a.group,b.b.group);
    assert.ok([b.a,b.b].every(w=>episode(w.hits[0])<episode(b.first)));
    assert.equal(b.later,new Set(b.edge.rows.map(r=>r.e.n)).size-1);
  }
  for(const [key,half] of [['nodes',halfNodes],['edges',halfEdges]]){
    const goal=growth.at(-1)[key]/2;
    assert.ok(half[key]>=goal&&growth.slice(0,half.s.i).every(b=>b[key]<goal));
  }
  // The first release of a future year may have no matches in the current lexicon.
  const year=String(Number(P.years.at(-1))+1);
  const sparse={e:{date:year+'-01-01',n:'test'},year,i:P.shows.length,pars:1,edges:new Map()};
  const extra=measure({...P,years:[...P.years,year],shows:[...P.shows,sparse]});
  assert.equal(extra.eras.at(-1).list.length,0);
  assert.equal(extra.quarters.at(-1).pars,1);
  assert.equal(extra.growth.at(-1).edges,P.totals.pairs);
  assert.equal(extra.growth.at(-1).nodes,P.active.length);
  console.log('实验室已核对',growth.length,'期，',fresh.length,'对跨类旧词首次同段，以及新年度稀疏样本');
}
check().catch(err=>{console.error(err);process.exitCode=1;});
