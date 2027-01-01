/* Optional front-end integrity checks, run with Node, no npm dependencies. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const load=p=>require(path.join(__dirname,'..','site',p));
global.window=global;
global.document={createElement:()=>({}),head:{append:el=>{load(el.src);el.onload();}}};
for(const mod of ['catalog','core','stars/index','star-index','sound-facts','sound-stats','sound-art'])load('assets/'+mod+'.js');
async function verify(){
  await PIE.sky.initialize();
  const P=PIE.prints.portrait();
  const {sum,days}=PIE.prints;
  assert.equal(P.totals.cues,PIE.total);
  assert.deepEqual(days(86460),[1,0,1]);
  for(const s of P.shows){
    assert.equal(s.pars,s.e.lines.length);
    assert.ok(s.dow>=0 && s.dow<=6);
    assert.ok(s.han>0 && s.cues>0);
    const qr=PIE.art.qr(PIE.art.url(s));
    assert.equal(qr.length,33);
    assert.ok(qr.every(a=>a.length===33&&a.every(x=>typeof x==='boolean')));
  }
  for(const w of P.active){
    const data=P.term(w);
    assert.equal(data.episodes.size,w.eps.size);
    assert.equal(sum(data.annual,a=>a.count),w.hits.length);
    const r=P.hidden(w,180);
    assert.equal(r.missed.length+r.visible.length,r.repeated.length);
    assert.ok(P.hidden(w,60).repeated.length<=r.repeated.length);
    assert.ok(P.hidden(w,300).repeated.length>=r.repeated.length);
  }
  for(const relative of [false,true]){
    const {columns}=P.fabric(relative);
    assert.equal(sum(columns,c=>sum(c,b=>b?.total||0)),P.totals.hits);
    for(const [i,arr] of columns.entries())for(const bin of arr)if(bin){
      assert.ok(P.cellInfo(bin).t<P.shows[i].duration);
      assert.equal(sum(Array.from(bin.counts)),bin.total);
    }
  }
  const a=P.byName.get('开源'),b=P.byName.get('教育');
  const pair=P.together(a,b);
  assert.ok(pair.actual>=pair.shared && pair.same>=pair.shared);
  assert.equal(pair.same,[...a.eps].filter(e=>b.eps.has(e)).length);
  assert.equal(pair.actual,P.together(b,a).actual);
  assert.equal(P.closest('2022-12-25').e.n,'44');
  for(const s of P.shows){
    const initial=PIE.art.url(s);
    for(const offset of [0,Math.floor(s.e.d/2),s.e.d-1]){
      const card=PIE.art.atTime(s,String(offset));
      assert.equal(PIE.art.url(card),PIE.site+'listen.html?ep='+s.e.n+'&t='+offset);
      assert.equal(PIE.art.qr(PIE.art.url(card)).length,33);
      assert.ok(card.q.includes(PIE.prints.clock(offset)));
    }
    assert.equal(PIE.art.url(s),initial);
    for(const invalid of [null,'',String(s.e.d),'-1','1.2','NaN'])assert.equal(PIE.art.atTime(s,invalid),s);
  }
  console.log('声纹已核对',P.shows.length,'期 /',P.active.length,'词 /',P.totals.hits,'次词与段落匹配');
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
