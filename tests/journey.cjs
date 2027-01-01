/* Run node tests/journey.cjs from a checkout. No dependencies or network. */
'use strict';
const assert=require('node:assert/strict');
const load=file=>require('../site/'+file);
const script=el=>{load(el.src);el.onload();};
global.window=global;
global.document={createElement:()=>({}),head:{append:script}};
for(const name of ['catalog','core','stars/index','star-index','places','coasts','sound-art'])load('assets/'+name+'.js');

const archive=require('./archive.js');

// Decode the same hundredth-degree deltas as the globe and catch incomplete rings.
function checkCoasts(){
  assert.ok(PIE.land.length>0);
  for(const poly of PIE.land){
    assert.ok(poly.length>0);
    for(const ring of poly){
      assert.ok(ring.length>=8 && ring.length%2===0 && ring.every(Number.isInteger));
      let x=0,y=0;
      for(let i=0;i<ring.length;i+=2){
        x+=ring[i];y+=ring[i+1];
        assert.ok(Math.abs(x)<=18000 && Math.abs(y)<=9000,'海岸线坐标越界');
      }
      assert.deepEqual([x,y],ring.slice(0,2),'海岸线未闭合');
    }
  }
}

async function check(){
  checkCoasts();
  await PIE.sky.initialize();
  const cities=PIE.sky.active.filter(w=>PIE.sky.groups[w.group]==='城市与区域');
  const episodes=new Set(cities.flatMap(w=>w.hits.map(h=>h.e)));
  const data=new Map([...episodes].map(e=>[e,archive(e)]));
  const {anchors,stories}=PIE.journey;
  const matches=new Set(),places=new Set(),names=new Set();
  for(const [name,[roman,lat,lon]] of Object.entries(anchors)){
    assert.ok(roman.trim() && !names.has(roman.toLowerCase()),'英文地名缺失或重复 '+name);
    names.add(roman.toLowerCase());
    assert.ok(Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180,'坐标越界 '+name);
  }
  for(const w of cities){
    assert.ok(anchors[w.label] && !places.has(w.label),'地名缺少坐标或重名 '+w.name);
    places.add(w.label);
    assert.equal(w.eps.size,new Set(w.hits.map(h=>h.e)).size,w.name+' 期数不符');
    for(const {e,t} of w.hits){
      const key=[w.label,e.n,t].join(':');
      assert.ok(!matches.has(key),'地名段落重复 '+key);
      matches.add(key);
      assert.ok(Number.isInteger(t) && t>=0 && t<e.d,'时间越界 '+key);
      const {cues,offsets}=data.get(e);
      const pos=offsets.findIndex(i=>Math.floor(cues[i][0]/1000)===t);
      assert.ok(pos>=0,'未找到字幕段首 '+key);
      const body=cues.slice(offsets[pos],offsets[pos+1]).map(v=>v[2]).join('').normalize('NFKC').toLowerCase();
      assert.ok(w.forms.some(form=>body.includes(form)),'段落中没有对应地名 '+key);
      const qr=PIE.art.qr(PIE.site+'listen.html?ep='+encodeURIComponent(e.n)+'&t='+t);
      assert.ok(qr.length===33 && qr.every(row=>row.length===33 && row.every(b=>typeof b==='boolean')),key);
    }
  }

  const seen=new Map(),kinds=new Set();
  for(const [name,ep,stamp,kind,text] of stories){
    assert.match(stamp,/^\d{2}:[0-5]\d:[0-5]\d$/);
    const t=stamp.split(':').reduce((n,d)=>n*60+Number(d),0);
    const key=[name,ep,t].join(':');
    assert.ok(matches.has(key),'导读未匹配到对应地名与节目段落 '+key);
    assert.ok(!seen.has(key) && text.trim(),'重复或缺失导读 '+key);
    seen.set(key,kind);kinds.add(kind);
  }
  assert.deepEqual(kinds,new Set(['足迹','记忆','阅读','观察','想象']));
  // Stable exhibition links. A mention while reading must not become a recorded trip.
  assert.equal(seen.get('柏林:20:5726'),'阅读');
  assert.equal(seen.get('柏林:20:5757'),'阅读');
  assert.equal(seen.get('柏林:32:2802'),'足迹');
  assert.equal(seen.get('武汉:59:3038'),'记忆');
  console.log('人生地图已核对',places.size,'个地点 /',episodes.size,'期 /',matches.size,'条地名线索与二维码 /',seen.size,'则导读');
}
check().catch(err=>{console.error(err);process.exitCode=1;});
