/* Offline. From the repository root run node tests/player.cjs.
 * Use the real index, catalog, monthly subtitles, player and bookmark code.
 * The audio double separates play(), metadata and actual playback on purpose. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const html=read('index.html'),key='thf.listening.v1';
const tag=html.match(/<audio\b[^>]+\bid="air"[^>]*>/)[0];
assert.match(tag,/preload="none"/);
assert.doesNotMatch(tag,/\s(?:autoplay|src)\b/);
const scripts=Array.from(html.matchAll(/<script\b[^>]*src="assets\/(\w+)\.js/g),m=>m[1]);
assert.deepEqual(scripts.filter(s=>['catalog','core','lines','progress','onair'].includes(s)),
  ['catalog','core','lines','progress','onair']);

function element(){
  const events={},classes=new Set();
  return {
    dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{
      add:s=>classes.add(s),contains:s=>classes.has(s),
      toggle:(s,on)=>on?classes.add(s):classes.delete(s)
    },
    setAttribute(k,v){this[k]=String(v)},getAttribute(k){return this[k]??null},
    addEventListener(k,f){(events[k]??=[]).push(f)},
    fire(k,event={}){this['on'+k]?.(event);for(const f of events[k]||[])f(event)},
    click(dataset={}){this.fire('click',{target:{dataset,closest:()=>({dataset})}})}
  };
}
function audio(){
  return Object.assign(element(),{
    currentTime:0,paused:true,seeking:false,ended:false,readyState:0,plays:0,
    play(){
      this.plays++;
      if(this.reject)return Promise.reject({name:this.reject});
      this.paused=this.ended=false;
      return Promise.resolve();
    },
    pause(){this.paused=true;this.fire('pause')},
    metadata(){this.readyState=1;this.fire('loadedmetadata')},
    tick(t){this.currentTime=t;this.fire('timeupdate')},
    finish(){this.ended=true;this.pause();this.fire('ended')}
  });
}
async function open({store=new Map(),next,permalink}={}){
  const ui=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>[m[1],element()]));
  const A=ui.air=audio(),win=element();
  assert(!ui.speed&&!ui.skip15&&!ui.readNow);
  if(permalink)ui.single=element();
  const document={querySelector:()=>element(),getElementById:id=>ui[id],createElement:element,head:{
    appendChild(s){assert.match(s.src,/^assets\/text\/\d{4}-\d{2}\.js$/);run(s.src);s.onload()}
  }};
  const ctx=vm.createContext(Object.assign(win,{window:win,document,URLSearchParams,location:{search:permalink},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}}));
  const run=file=>vm.runInContext(read(file),ctx,{filename:file});
  run('assets/catalog.js');
  const pie=ctx.PIE;
  // Replay the December snapshot even when the actual catalog has grown.
  const i=pie.episodes.findIndex(e=>e.n==='245');
  assert.ok(i>=0);
  pie.episodes.length=i+1;
  if(next)pie.episodes.push(next);
  for(const name of ['core','lines','progress','latest-wave'])run('assets/'+name+'.js');
  const historical=!next&&pie.wave.n!=='245';
  if(!historical){
    run('assets/onair.js');
    assert.equal(pie.episodes.at(-1).v,next?.v,'打开首页无需下载整月字幕');
  }
  if(!next){
    assert.equal(pie.load,undefined);
    run('tests/archive.js');
    await pie.load([pie.episodes.at(-1)]);
    if(pie.wave.n!=='245'){
      // When the real home page has moved on, derive the historical fixture from the archived cues.
      const e=pie.episodes.at(-1),minutes=Array(Math.ceil(e.d/60)).fill(0);
      for(const [ms] of e.v)minutes[Math.min(minutes.length-1,Math.floor(ms/60000))]++;
      pie.wave={n:e.n,minutes};run('assets/onair.js');
    }
  }
  await new Promise(resolve=>setImmediate(resolve));
  const e=permalink?pie.byId.get(new URLSearchParams(permalink).get('ep')):pie.episodes.at(-1);
  const seconds=()=>Array.from(ui.cuts.innerHTML.matchAll(/data-second="(\d+)"/g),m=>+m[1]);
  const seek=t=>{ui.seek.value=String(t);ui.seek.fire('input')};
  const saved=()=>Array.from(pie.progress.read(),x=>[x.n,x.t]);
  function position(t){
    const at=Math.min(t,e.d-1),ep='?ep='+e.n;
    assert.equal(+ui.seek.value,t);
    assert.equal(ui.seek.getAttribute('aria-valuetext'),ui.elapsed.textContent);
    assert.equal(ui.restart.hidden,t===0||t>=e.d);
    assert.equal(ui.episodeTicket.href,'soundprint.html'+ep+'&at='+at+'#ticket');
    assert.equal(ui.episodeQuote.href,'community.html'+ep+'&t='+at);
  }
  assert.equal(A.plays,0);
  assert.equal(A.getAttribute('src'),null);
  assert.equal(ui.epTitle.textContent,e.title);
  assert.equal(ui.original.href,e.homepage);
  assert.equal(ui.episodeSky.href,'stars.html#ep='+e.n);
  assert.equal(+ui.seek.max,e.d);
  return {A,ui,win,pie,e,seconds,seek,position,saved};
}

async function test(){
  {
    const store=new Map([[key,JSON.stringify([{n:'244',t:320}])]]);
    const page=await open({store,permalink:'?ep=244&t=98'});
    page.position(98);assert.match(page.ui.start.innerHTML,/从这里听/);
    assert.deepEqual(page.saved(),[['244',320]]);
    const resume=await open({store,permalink:'?ep=244'});
    resume.position(320);assert.match(resume.ui.start.innerHTML,/继续收听/);
    const fromStart=await open({store,permalink:'?ep=244&t=0'});
    fromStart.position(0);assert.match(fromStart.ui.start.innerHTML,/从头听/);
    page.ui.start.click();page.A.metadata();page.A.fire('playing');
    assert.equal(page.A.currentTime,98);
    page.A.tick(322);assert(!page.A.paused);
    page.ui.restart.click();page.position(0);
  }
  {
    const {A,ui,e,seconds,seek,position,saved}=await open();
    position(0);
    assert.equal(ui.length.textContent,'01:40:40');
    assert.match(ui.echo.innerHTML,/quotes\.html#/);
    assert.match(ui.selectorName.textContent,/本期三问/);
    assert.deepEqual(seconds(),[3005,3511,5642]);
    for(const [t,words] of [[3005,'软件跑之前'],[3511,'非歧视'],[5642,'出于兴趣']]){
      const paragraph=e.v.filter(([ms])=>ms>=1000*(t-1)&&ms<1000*(t+80)).map(r=>r[2]).join('');
      assert.ok(paragraph.includes(words),'片段与文字稿不符 '+t);
    }
    assert.equal(ui.ticks.innerHTML.match(/<i /g).length,Math.ceil(e.d/60));
    assert.match(ui.ticks.innerHTML,/height:100%/);
    ui.back15.click();position(0);
    seek(30);ui.back15.click();position(15);
    seek(e.d+10);position(e.d);
    assert.equal(A.plays,0);assert.equal(A.getAttribute('src'),null);
    assert.deepEqual(saved(),[]);
    ui.start.click();A.metadata();A.fire('playing');
    assert.equal(A.src,e.audio);assert.equal(A.currentTime,0);
    A.tick(11.8);position(11);
    assert.deepEqual(saved(),[['245',11]]);
    assert.equal(A.playbackRate,undefined);
    ui.allChapters.click();
    assert.equal(ui.allChapters.getAttribute('aria-expanded'),'true');
    assert.deepEqual(seconds(),Array.from(e.ch,r=>r[0]));
    ui.cuts.click({second:String(seconds()[5])});
    assert.equal(A.currentTime,2641);position(2641);
    ui.allChapters.click();
    assert.equal(ui.allChapters.getAttribute('aria-expanded'),'false');
    assert.deepEqual(seconds(),[3005,3511,5642]);
    ui.start.click();assert.ok(A.paused);
    seek(800);A.tick(800);position(800);
    assert.deepEqual(saved(),[['245',2641]],'暂停拖动不应写入续听点');
  }
  {
    const store=new Map(),{ui,A,position,saved,win}=await open({store});
    ui.cuts.click({second:'3005'});
    assert.equal(A.plays,1);position(3005);
    ui.seek.value=3020;ui.seek.fire('input');A.tick(0);position(3020);
    A.metadata();assert.equal(A.currentTime,3020);
    A.tick(3020);assert.deepEqual(saved(),[],'发起播放不等于已播放');
    A.fire('playing');A.tick(3021.7);A.tick(3023);
    assert.deepEqual(saved(),[['245',3021]]);
    win.fire('pagehide');assert.deepEqual(saved(),[['245',3023]]);
    const page=await open({store});
    page.position(3023);assert.match(page.ui.start.innerHTML,/继续/);
    page.ui.start.click();page.A.metadata();page.A.fire('playing');
    assert.equal(page.A.currentTime,3023);
    page.A.tick(page.e.d);page.A.finish();
    assert.deepEqual(page.saved(),[]);page.position(page.e.d);
    page.ui.start.click();assert.equal(page.A.currentTime,0);
  }
  {
    const {ui,A,saved,position}=await open();
    A.reject='NotAllowedError';ui.cuts.click({second:'3511'});
    await Promise.resolve();
    assert.match(ui.start.innerHTML,/重试/);assert.match(ui.hint.textContent,/原节目/);
    assert.deepEqual(saved(),[]);position(3511);
    A.reject=null;ui.start.click();A.metadata();A.fire('playing');
    assert.equal(A.currentTime,3511);assert.ok(ui.latest.classList.contains('playing'));
    A.fire('error');assert.match(ui.start.innerHTML,/重试/);
    assert.ok(!ui.latest.classList.contains('playing'));
  }
  {
    const {pie,saved}=await open();
    let e,allow=true;
    const a=audio();
    pie.progress.watch(a,()=>e,()=>allow);
    for(let n=1;n<=6;n++){
      e=pie.byId.get(String(n));a.play();a.fire('playing');a.tick(n);a.pause();
    }
    assert.deepEqual(saved().map(x=>x[0]),['6','5','4','3','2']);
    const before=saved();
    allow=false;a.play();a.fire('playing');a.tick(500);a.finish();
    assert.deepEqual(saved(),before,'本地音频不改节目收听记录');
    allow=true;a.play();a.fire('playing');e=pie.byId.get('2');a.tick(42);a.pause();
    assert.deepEqual(saved(),before,'切换节目不应串写收听点');
  }
  {
    const next={n:'SP99',title:'特别篇的长标题与动态更新',date:'2027-01-01',d:600,
      audio:'special.m4a',homepage:'episode',v:[[0,1200,'开场']],
      ch:[[0,'<开场>'],[90,'二'],[180,'三'],[270,'四'],[360,'五'],[450,'六']]};
    const {A,ui,position,seconds}=await open({next});
    assert.equal(ui.epNo.textContent,'特别篇 99');
    assert.deepEqual(seconds(),[0,180,360]);
    assert.doesNotMatch(ui.selectorName.textContent,/三问/);
    assert.match(ui.cuts.innerHTML,/&lt;开场&gt;/);
    assert.match(ui.echo.innerHTML,/community\.html\?ep=SP99/);
    ui.cuts.click({second:'180'});A.metadata();position(180);
    assert.equal(A.src,next.audio);assert.equal(A.currentTime,180);
    const short=await open({next:{...next,n:'246',ch:[[0,'开场']]}});
    assert.ok(short.ui.allChapters.hidden);assert.deepEqual(short.seconds(),[0]);
    short.position(0);
  }
  {
    const store=new Map([[key,'{bad']]);
    const {A,win,ui,saved,position,seek}=await open({store});
    assert.deepEqual(saved(),[]);
    store.set(key,JSON.stringify([{n:'missing',t:1},{n:'245',t:6050},{n:'245',t:72},{n:'244',t:95}]));
    win.fire('pageshow',{persisted:true});position(72);
    assert.match(ui.resume.innerHTML,/listen\.html\?ep=244&t=95/);
    seek(210);ui.resume.click({remove:'244'});
    assert.deepEqual(saved(),[['245',72]]);assert.ok(ui.resume.hidden);
    position(210);
    ui.start.click();A.metadata();A.fire('playing');A.tick(211);A.pause();
    seek(240);win.fire('pageshow',{persisted:true});position(240);
    assert.equal(A.plays,1);
  }
  {
    const blocked=()=>{throw new Error('storage disabled')};
    const {A,ui,position,saved}=await open({store:{get:blocked,set:blocked}});
    ui.start.click();A.metadata();A.fire('playing');A.tick(99);A.pause();
    position(99);assert.deepEqual(saved(),[]);
  }
  {
    const {ui,A,position}=await open();
    ui.cuts.click({second:'3511'});A.metadata();A.fire('playing');A.tick(3720);
    assert(!A.paused,'no clip-end pause');position(3720);
    ui.restart.click();position(0);assert.equal(A.currentTime,0);
  }
  console.log('Verified home player, bookmarks, sound links and new-episode fallback.');
}
test().catch(err=>{console.error(err);process.exitCode=1});
