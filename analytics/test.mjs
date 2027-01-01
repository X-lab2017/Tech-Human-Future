// Offline tests with the actual migration, Worker request handler and SQL.
// Only Cloudflare bindings and the server clock are simulated.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {request} from 'node:http';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {handler,openDB,serve} from './local.mjs';
import {province} from './geography.mjs';
import {DatabaseSync} from 'node:sqlite';
import worker from './worker.mjs';

const origin='https://www.x-lab.info', root=origin+'/Tech-Human-Future/_stats/';
const payload={consent:true,hall:'lab',source:'search'};
const defaults={'Origin':origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin','Sec-Fetch-Dest':'empty'};
function setup(t){
  const DB=openDB(':memory:'), {sql}=DB;
  t.after(()=>sql.close());
  let now=Date.parse('2026-12-31T16:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const env={
    ENABLED:'true',
    BUDGET:{limit:async({key})=>({success:['summary','view'].includes(key)})},
    DB
  };
  const send=(path='summary',init={},country)=>{
    const req=new Request(new URL(path,root),init);
    Object.defineProperty(req,'cf',{value:{...(country && typeof country==='object'?country:{country}),get city(){throw Error('unexpected lookup');}}});
    return worker.fetch(req,env);
  };
  const view=(event=payload,country='CN',headers={})=>send('view',{
    method:'POST',headers:{...defaults,...headers},body:typeof event==='string'?event:JSON.stringify(event)
  },country);
  const summary=async()=>{
    const res=await send();assert.equal(res.status,200);
    assert.equal(res.headers.get('Cache-Control'),'no-store');
    for(const name of ['Set-Cookie','Access-Control-Allow-Origin'])assert.equal(res.headers.has(name),false);
    return res.json();
  };
  return {env,sql,send,view,summary,at:stamp=>{now=Date.parse(stamp);}};
}

test('Empty database has no start date. Times and weekday indices are Beijing local',async t=>{
  const {summary,view,at}=setup(t);
  const empty=await summary();
  assert.equal(empty.since,null);
  assert.equal(empty.days.length,30);
  assert.deepEqual(empty.days[0],{date:'2026-12-03',pv:0});
  assert.deepEqual(empty.days.at(-1),{date:'2027-01-01',pv:0});
  assert.deepEqual(empty.heat,Array.from({length:7},()=>Array(24).fill(0)));
  for(const k of ['halls','countries','sources','provinces'])assert.deepEqual(empty[k],[]);
  for(const k of ['totalPV','todayPV','last30PV'])assert.equal(empty[k],0);
  at('2026-12-31T15:59:59Z');assert.equal((await view()).status,204);
  at('2026-12-31T16:00:00Z');assert.equal((await view()).status,204);
  const read=await summary();
  assert.equal(read.totalPV,2);assert.equal(read.last30PV,2);assert.equal(read.todayPV,1);
  assert.equal(read.heat[3][23],1);assert.equal(read.heat[4][0],1);
  assert.equal(read.since,'2026-12-31');
  assert.equal(read.asOf,'2026-12-31T16:00:00.000Z');
});

test('Coarse dimensions only. Threshold is across the whole window, not per day',async t=>{
  const {view,sql,summary,at}=setup(t);
  for(let i=0;i<4;i++)assert.equal((await view()).status,204);
  const day1=await summary();
  assert.deepEqual(day1.sources,[{key:'merged',pv:4}]);
  assert.deepEqual(day1.countries,[{key:'merged',pv:4}]);
  at('2027-01-02T15:00:00Z');
  await view();
  for(const country of ['JP','JP','GB'])await view({...payload,hall:'stars',source:'github'},country);
  // Country is taken only from the platform's trusted field, never other headers.
  for(const country of [null,'T1','private-text','cn','123']){
    assert.equal((await view({...payload,hall:'map',source:'direct'},country,{'CF-IPCountry':'BR','User-Agent':'example-agent'})).status,204);
  }
  const r=await summary();
  assert.equal(r.totalPV,13);
  assert.deepEqual(r.countries,[{key:'CN',pv:5},{key:'XX',pv:5},{key:'merged',pv:3}]);
  assert.deepEqual(r.sources,[{key:'direct',pv:5},{key:'search',pv:5},{key:'merged',pv:3}]);
  assert.deepEqual(r.halls,[{key:'lab',pv:5},{key:'map',pv:5},{key:'stars',pv:3}]);
  for(const k of ['countries','sources','halls','days'])assert.equal(r[k].reduce((n,a)=>n+a.pv,0),r.last30PV);
  assert.equal(r.heat.flat().reduce((a,b)=>a+b,0),r.last30PV);
  const fields=name=>sql.prepare('PRAGMA table_info('+name+')').all().map(f=>f.name);
  assert.deepEqual(fields('counts'),['day','dim','bucket','pv']);
  assert.deepEqual(fields('daily'),['day','pv']);
  const rows=sql.prepare('SELECT * FROM counts').all();
  assert.equal(rows.filter(row=>row.day==='2027-01-01').length,5);
  assert.doesNotMatch(JSON.stringify([rows,r]),/example-agent|private-text|BR/);
});

test('Reject foreign origins, tracking signals, bots, invalid labels and oversized bodies',async t=>{
  const {view,send,summary}=setup(t);
  for(const h of [{Origin:'null'},{Origin:'https://other.invalid'},{'Sec-Fetch-Site':'cross-site'},
    {'Sec-Fetch-Dest':'iframe'},{DNT:'1'},{'Sec-GPC':'1'},{'User-Agent':'ExampleBot'},{'Sec-Purpose':'prefetch'}]){
    assert.equal((await view(payload,'CN',h)).status,403);
  }
  assert.equal((await send('view',{method:'POST'})).status,403);
  for(const event of [null,{},[],{...payload,consent:false},{...payload,consent:1},{...payload,extra:'value'},
    {...payload,hall:'unknown'},{...payload,source:'invalid'},'not JSON',' '.repeat(500)+JSON.stringify(payload)]){
    assert.ok([400,403,413].includes((await view(event)).status));
  }
  assert.equal((await view(payload,'CN',{'Content-Type':'text/plain'})).status,415);
  assert.equal((await send('view')).status,405);
  assert.equal((await send('summary',{method:'POST'})).status,405);
  assert.equal((await send('summary?from=2024')).status,404);
  assert.equal((await send('https://other.invalid/Tech-Human-Future/_stats/summary')).status,404);
  assert.equal((await send('unknown')).status,404);
  assert.equal((await summary()).totalPV,0);
});

test('Rolling window expiry does not erase cumulative PV',async t=>{
  const {view,summary,at,sql}=setup(t);
  await view();
  at('2027-01-30T15:59:59Z');await view();
  assert.equal((await summary()).last30PV,2);
  at('2027-01-30T16:00:00Z');await view();
  const r=await summary();
  assert.equal(r.today,'2027-01-31');assert.equal(r.since,'2027-01-01');
  assert.equal(r.last30PV,2);assert.equal(r.totalPV,3);
  assert.equal(r.heat[6][0],1);
  assert.equal(sql.prepare('SELECT MIN(day) AS first FROM counts').get().first,'2027-01-30');
});

test('Disabled, exhausted and failed writes do not change the counters',async t=>{
  const {view,send,env,sql}=setup(t);
  env.ENABLED='false';
  assert.equal((await view()).status,503);assert.equal((await send()).status,503);
  env.ENABLED='true';env.BUDGET.limit=async()=>({success:false});
  assert.equal((await view()).status,429);assert.equal((await send()).status,429);
  env.BUDGET.limit=async()=>({success:true});sql.exec('DROP TABLE counts');
  const res=await view();
  assert.equal(res.status,503);assert.equal(await res.text(),'');
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM daily').get().n,0);
  assert.equal((await send()).status,503);
});

test('CN only, exact province mapping, withheld small samples and new channels',async t=>{
  const {view,summary}=setup(t);
  const hall='community';
  for(const source of ['bilibili','wechat','xiaoyuzhou']){
    for(const regionCode of ['11','CN-11','BJ','CN-BJ',null]){
      const cn = source!=='bilibili';
      const geo={country:cn?'CN':'JP',regionCode,region:cn?'北京市':'Beijing'};
      const r=await view({...payload,hall,source},geo,{'X-THF-Province':'SH'});
      assert.equal(r.status,204);
    }
    if(source==='bilibili')assert.deepEqual((await summary()).provinces,[]);
  }
  const before=await summary();
  assert.deepEqual(before.provinces,[{key:'CN-11',pv:10}]);
  assert.deepEqual(before.halls,[{key:hall,pv:15}]);
  assert.deepEqual(before.sources,['bilibili','wechat','xiaoyuzhou'].map(key=>({key,pv:5})));
  for(const regionCode of ['GD','CN-SH','GD','44'])await view(payload,{country:'CN',regionCode});
  assert.deepEqual((await summary()).provinces,[{key:'CN-11',pv:10},{key:'merged',pv:4}]);
  for(const regionCode of ['SZ','VN','TW','110101','bad'])await view(payload,{country:'CN',regionCode});
  assert.deepEqual((await summary()).provinces,[{key:'CN-11',pv:10},{key:'XX',pv:5},{key:'merged',pv:4}]);
  assert.equal(province({regionCode:'BJ',region:'Shanghai'}),'XX');
  assert.equal(province({region:'Shaanxi'}),'CN-61');
  assert.equal(province({region:'Shanxi'}),'CN-14');
  assert.equal(province({region:'广西壮族自治区'}),'CN-45');
  const codes='BJ TJ HE SX NM LN JL HL SH JS ZJ AH FJ JX SD HA HB HN GD GX HI CQ SC GZ YN XZ SN GS QH NX XJ'.split(' ');
  for(const regionCode of codes)assert.equal((await view(payload,{country:'CN',regionCode})).status,204);
  assert.equal(new Set(codes.map(regionCode=>province({regionCode}))).size,31);
});

function tmp(t){
  const dir=mkdtempSync(fileURLToPath(new URL('./.test-',import.meta.url)));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('Database upgrade keeps historical CN totals explicitly unknown and is idempotent',t=>{
  const file=tmp(t)+'/test.sqlite';
  const old=new DatabaseSync(file);
  old.exec(readFileSync(new URL('migrations/0001_pv.sql',import.meta.url),'utf8'));
  old.exec("PRAGMA user_version=1; INSERT INTO counts VALUES('2027-01-01','country','CN',6)");
  old.close();
  for(let i=0;i<2;i++){
    const {sql}=openDB(file);
    assert.equal(sql.prepare("SELECT pv FROM counts WHERE dim='province' AND bucket='XX'").get().pv,6);
    assert.equal(sql.prepare("SELECT count(*) n FROM counts").get().n,2);
    sql.close();
  }
});

function sendLocal(socketPath,method='GET',headers={},payloadText=JSON.stringify(payload)){
  const path='/Tech-Human-Future/_stats/'+(method==='GET'?'summary':'view');
  const fields={Host:'www.x-lab.info',...defaults,...headers};
  if(typeof socketPath==='function'){
    const req=Readable.from(method==='POST'?[Buffer.from(payloadText)]:[]);
    Object.assign(req,{method,url:path,headers:Object.fromEntries(new Headers(fields))});
    const result={};
    return socketPath(req,{
      writeHead:status=>{result.status=status;},
      end:body=>{result.data=body?.length?JSON.parse(body):null;}
    }).then(()=>result);
  }
  return new Promise((resolve,reject)=>{
    const req=request({socketPath,path,method,headers:fields},res=>{
      let data='';
      res.on('data',chunk=>data+=chunk);
      res.on('end',()=>resolve({status:res.statusCode,data:data&&JSON.parse(data)}));
    });
    req.on('error',reject);
    req.end(method==='POST'?payloadText:undefined);
  });
}
test('Local HTTP adapter, trusted proxy mode, client header rejection and disk persistence',async t=>{
  const dir=tmp(t), file=dir+'/t.sqlite';
  const nginx=readFileSync(new URL('nginx.conf.example',import.meta.url),'utf8');
  assert.match(nginx,/^    proxy_pass_request_headers off;/m);
  assert.doesNotMatch(nginx,/\$http_(x_thf|cf|x_forwarded)/);
  for(const mode of [undefined,'geoip2']){
    const db=openDB(file), config={ENABLED:'true',THF_GEO:mode};
    const socket=process.env.THF_TEST_SOCKET==='1'?dir+'/s.sock':handler(db,config);
    let server;
    if(typeof socket==='string'){
      server=serve(socket,db,config);
      await once(server,'listening');
    }
    try {
      assert.equal((await sendLocal(socket,'POST',{Origin:'null'})).status,403);
      assert.equal((await sendLocal(socket,'POST',{},' '.repeat(257))).status,413);
      for(let i=0;i<5;i++){
        const headers={'X-THF-Country':'CN','X-THF-Province':'ZJ','CF-IPCountry':'US','CF-Region-Code':'SH'};
        assert.equal((await sendLocal(socket,'POST',headers)).status,204);
      }
      const {data}=await sendLocal(socket);
      assert.equal(data.totalPV,mode?11:5);
      assert.deepEqual(data.provinces,mode?[{key:'CN-33',pv:5}]:[]);
      assert.equal(data.countries.find(r=>r.key==='XX').pv,mode?6:5);
      assert.equal((await sendLocal(socket,'POST',{'CF-IPCountry':'US','CF-Region-Code':'SH'})).status,204);
      assert.deepEqual((await sendLocal(socket)).data.provinces,data.provinces);
    } finally {
      if(server)await new Promise(resolve=>server.close(resolve));
      else db.sql.close();
    }
  }
});
