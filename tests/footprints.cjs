'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/assets/footprints.js');
const F=Footprints,d=F.demo();
assert(F.check(d));assert.match(F.csv(d,true),/模拟数据/);
for(const breakIt of [s=>s.halls[0].pv++,s=>s.todayPV--,s=>s.heat[2][3]++,s=>s.sources[0].key='ip',s=>s.countries[1].key='123',s=>s.provinces[0].key='CN-82',s=>s.since='2027-30-80',s=>s.last30PV++,s=>s.days.reverse(),s=>s.countries.push({pv:4,key:'AA'})]){
 const data=structuredClone(d);breakIt(data);assert.equal(F.check(data),false);
}
(async()=>{
 const {openDB}=await import('../analytics/local.mjs');
 const {default:worker,ROOT,ORIGIN}=await import('../analytics/worker.mjs');
 const db=openDB(':memory:');
 const env={DB:db,ENABLED:'true',BUDGET:{limit:async()=>({success:true})}};
 async function summary(){
  const r=await worker.fetch(new Request(ORIGIN+ROOT+'summary'),env);
  assert.equal(r.status,200);const data=await r.json();assert(F.check(data));return data;
 }
 const empty=await summary();assert.equal(empty.totalPV,0);
 for(let i=0;i<8;i++){
  const view=new Request(ORIGIN+ROOT+'view',{method:'POST',headers:{'Content-Type':'application/json',Origin:ORIGIN},body:JSON.stringify({consent:true,hall:'listen',source:'wechat'})});
  view.cf={country:'CN',regionCode:i===0?'BJ':'SH'};
  assert.equal((await worker.fetch(view,env)).status,204);
  assert.equal((await summary()).todayPV,i+1);
 }
 const report=await summary(),csv=F.csv(report,false);
 assert(csv.includes('上海')&&csv.includes('低频合并')&&csv.includes('微信')&&!csv.includes('北京"')&&!csv.includes('模拟数据'));
 db.sql.close();console.log('汇总页与国内 SQLite 返回结构一致，验证了空数据、非零统计、模拟标记、低频合并和 CSV。');
})().catch(err=>{console.error(err);process.exitCode=1});
