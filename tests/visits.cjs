/* No browser, network, disk writes or changes to the production opt-in switch. */
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const read=file=>readFileSync(join(__dirname,'..','site',file),'utf8');
const original=read('assets/visits.js');
const enabled=original.replace(/const enabled\s*=\s*false\s*;/,'const enabled=true;');
const origin='https://www.x-lab.info',base='/Tech-Human-Future/',key='thf.visit.choice.v1';
const halls='home listen stars soundprint library quotes map lab five stats community'.split(' ');

function page({live=true,url=origin+base,saved,ref='',navigator={},hidden=false,prerender=false,storage=true,fail=false}={}){
  const requests=[],writes=[],buttons={yes:{},no:{}},events={};
  let prompt=null;
  function addEventListener(name,fn){events[name]=fn;}
  const fire=(name,event={})=>events[name]?.(event);
  const document={
    referrer:ref,visibilityState:hidden?'hidden':'visible',prerendering:prerender,addEventListener,
    createElement:()=>({attachShadow:()=>({getElementById:id=>buttons[id]}),remove(){prompt=null;}}),
    body:{appendChild(node){prompt=node;}}
  };
  const localStorage={
    getItem(k){assert.equal(k,key);if(!storage)throw Error('denied');return saved??null;},
    setItem(k,v){if(!storage)throw Error('denied');writes.push([k,v]);saved=v;}
  };
  const fetch=async(path,options)=>{
    requests.push({path,...options});
    if(fail)throw Error('offline');
    return {ok:true,headers:new Headers({'Content-Type':'application/json'}),json:async()=>({totalPV:2})};
  };
  const window={addEventListener};
  runInNewContext(live?enabled:original,{window,document,navigator,localStorage,location:new URL(url),
    URL,URLSearchParams,fetch},{filename:'assets/visits.js'});
  return {api:window.THFVisits,requests,writes,document,fire,click:id=>buttons[id].onclick(),
    prompted:()=>Boolean(prompt),otherTab:v=>{saved=v;fire('storage',{key});}};
}
function checkView(request,hall,source){
  assert.equal(request.path,base+'_stats/view');
  assert.equal(request.method,'POST');
  assert.equal(request.credentials,'omit');
  assert.equal(request.cache,'no-store');
  assert.equal(request.referrerPolicy,'origin');
  assert.equal(request.redirect,'error');
  assert.equal(request.mode,'same-origin');
  assert.deepEqual({...request.headers},{'Content-Type':'application/json'});
  assert.deepEqual(JSON.parse(request.body),{consent:true,hall,source});
}

test('Shipped switch, other origins and unknown pages stay silent even with saved consent',async()=>{
  assert.notEqual(original,enabled);
  for(const options of [{live:false},{url:'https://example.org'+base},{url:origin+'/index.html'},
    {url:origin+base+'draft.html'},{url:origin+base+'index.html/extra'}]){
    const p=page({...options,saved:'yes'});
    assert.equal(p.api.active,false);
    p.api.choose('yes');p.fire('visibilitychange');
    await assert.rejects(p.api.summary(),/unconfigured/);
    assert.equal(p.prompted(),false);
    assert.deepEqual(p.requests,[]);assert.deepEqual(p.writes,[]);
  }
});

test('Each of the eleven pages loads the module once and maps to its own hall',()=>{
  for(const hall of halls){
    const name=(hall==='home'?'index':hall)+'.html',html=read(name);
    const tags=html.match(/<script\b[^>]*\bsrc=["']assets\/visits\.js(?:\?[^"']*)?["'][^>]*>/gi)||[];
    assert.equal(tags.length,1,name);
    assert.match(tags[0],/\bdefer\b/);
    const url=origin+base+name+'?episode=123&via=wechat#private';
    const first=page({url});
    assert.equal(first.api.choice(),'ask');
    assert.equal(first.prompted(),hall!=='stats');
    assert.deepEqual(first.requests,[]);
    const opted=page({url,saved:'yes',ref:'https://example.org/private'});
    assert.equal(opted.requests.length,1);
    checkView(opted.requests[0],hall,'wechat');
  }
});

test('Consent, refusal, withdrawal, blocked storage and no duplicate/retried page counts',()=>{
  const p=page({ref:'https://www.bilibili.com/private?token=secret#hash',fail:true});
  p.api.choose('invalid');
  assert.deepEqual(p.requests,[]);assert.deepEqual(p.writes,[]);
  p.click('no');
  assert.equal(p.prompted(),false);assert.equal(p.api.choice(),'no');
  p.fire('visibilitychange');assert.deepEqual(p.requests,[]);
  p.api.choose('yes');
  p.api.choose('no');assert.equal(p.api.choice(),'no');
  assert.deepEqual(p.writes,[[key,'no'],[key,'yes'],[key,'no']]);
  const next=page({saved:p.writes.at(-1)[1]});
  assert.equal(next.prompted(),false);assert.deepEqual(next.requests,[]);
  p.api.choose('yes');p.fire('visibilitychange');p.fire('prerenderingchange');
  assert.equal(p.requests.length,1);
  checkView(p.requests[0],'home','bilibili');
  const denied=page({storage:false});
  assert.equal(denied.api.choice(),'ask');assert.deepEqual(denied.requests,[]);
  denied.click('yes');
  assert.equal(denied.api.choice(),'yes');assert.equal(denied.requests.length,1);
  assert.deepEqual(denied.writes,[]);
});

test('DNT and GPC override opt-in. Hidden or prerendered pages wait and recheck consent',()=>{
  for(const navigator of [{doNotTrack:'1'},{globalPrivacyControl:true}]){
    const p=page({navigator,saved:'yes'});
    assert.equal(p.api.choice(),'blocked');assert.equal(p.prompted(),false);
    p.api.choose('yes');p.fire('visibilitychange');
    assert.deepEqual(p.requests,[]);assert.deepEqual(p.writes,[]);
  }
  const p=page({hidden:true,prerender:true,saved:'yes'});
  assert.deepEqual(p.requests,[]);
  p.document.visibilityState='visible';p.fire('visibilitychange');
  assert.deepEqual(p.requests,[]);
  p.document.prerendering=false;p.fire('prerenderingchange');p.fire('visibilitychange');
  assert.equal(p.requests.length,1);
  const hidden=page({hidden:true});
  hidden.click('yes');hidden.otherTab('no');
  hidden.document.visibilityState='visible';hidden.fire('visibilitychange');
  assert.equal(hidden.api.choice(),'no');assert.deepEqual(hidden.requests,[]);
});

test('Only recognized channels override exact hosts and subdomains',()=>{
  const {channel}=page().api;
  for(const [ref,expected] of [
    ['', 'direct'],['invalid','direct'],[origin+base+'stats.html','internal'],
    ['https://mp.weixin.qq.com/a','wechat'],['https://www.xiaoyuzhoufm.com/episode/1','xiaoyuzhou'],
    ['https://b23.tv/a','bilibili'],['https://github.com/user/repo','github'],
    ['https://podcasts.apple.com/1','podcast'],['https://www.zhihu.com/','social'],
    ['https://www.baidu.com/s?q=private','search'],['https://notgithub.com/','other'],
    ['https://bilibili.com.example.org','other']
  ])assert.equal(channel('',ref),expected,ref);
  for(const via of ['toString','__proto__','unrecognized',''])assert.equal(channel('?via='+via,'https://github.com/'),'github');
  assert.equal(channel('?via=xiaoyuzhou','https://github.com/'),'xiaoyuzhou');
});

test('Summary is fetched only on demand, without a view or a credential',async()=>{
  const p=page({url:origin+base+'stats.html'});
  assert.deepEqual(p.requests,[]);
  assert.deepEqual(await p.api.summary(),{totalPV:2});
  assert.equal(p.requests.length,1);
  const [request]=p.requests;
  assert.equal(request.path,base+'_stats/summary');
  assert.equal(request.method??'GET','GET');
  assert.equal(request.credentials,'omit');
  assert.equal(request.body,undefined);
});
