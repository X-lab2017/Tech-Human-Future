/* Exercise the shipped event handlers and monthly cue files. No network, browser or GitHub writes. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'community.html'),'utf8');
const issue=fs.readFileSync(path.join(root,'.github/ISSUE_TEMPLATE/quote.md'),'utf8');
const url=id=>new URL(html.match(new RegExp('id="'+id+'"[^>]* href="([^"]+)"'))[1]);
assert.match(issue,/title: "\[乱弹金句\] "/);
assert.match(html,/assets\/lines\.js\?v=3/);
assert.match(html,/button data-museum/);
assert.match(html,/不会自动收集/);
assert.equal(url('xiaoyuzhou').pathname,'/podcast/6252b281d32de5100e54352d');
assert.equal(url('vote').pathname,'/X-lab2017/Tech-Human-Future/issues');
assert.equal(url('vote').searchParams.get('q'),'is:issue in:title "[乱弹金句]" sort:reactions-+1-desc');

function node(){
  return {value:'',checked:false,children:[],attr:{},hidden:false,
    set textContent(v){this.text=v;this.children=[]},get textContent(){return this.text||''},
    add(opt){this.children.push(opt)},append(...xs){this.children.push(...xs)},
    setAttribute(k,v){this.attr[k]=v},select(){this.selected=true},focus(){},
    querySelector(){return this.children.find(n=>n.attr['aria-pressed']==='true')}
  };
}
const nodes=new Map();
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
  assert.ok(!nodes.has(id),id);nodes.set(id,node());
}
const $=id=>{assert.ok(nodes.has(id),'Missing #'+id);return nodes.get(id)};
const events={},sent=[],opened=[];
const load=name=>require(path.join(root,name));
global.window=global;
global.document={getElementById:$,createElement:node,head:{appendChild(s){
  assert.match(s.src,/^assets\/text\/\d{4}-\d\d\.js$/);
  load(s.src);s.onload();
}}};
global.location={search:'',hash:''};
global.Option=class{constructor(text,value){this.text=text;this.value=value}};
global.open=(...args)=>opened.push(args);
global.addEventListener=(name,fn)=>events[name]=fn;
Object.defineProperty(global,'navigator',{configurable:true,value:{clipboard:{writeText:async s=>sent.push(s)}}});
for(const file of ['catalog','core','lines','community'])load('assets/'+file+'.js');
const ready=()=>new Promise(resolve=>setImmediate(resolve));
function event(id,kind='onclick'){return $(id)[kind]({preventDefault(){}})}
function text(id,value){$(id).value=value;event(id,'oninput')}
function route(hash,search=''){
  location.search=search;location.hash='#'+hash;events.hashchange();
}
const active=()=>$('cues').children.filter(b=>b.attr['aria-pressed']==='true');
const jump=s=>{$('time').value=s;event('jump','onsubmit')};
(async()=>{
  await ready();
  assert.equal($('episode').value,PIE.episodes.at(-1).n);
  assert.equal(active().length,1);
  assert.equal($('prev').disabled,true);
  for(const [id,n,t,,line] of PIE.lines){
    route('quote='+id);await ready();
    assert.equal($('episode').value,n,id);
    assert.equal($('excerpt').value,line,id);
    assert.equal($('error').textContent,'',id);
    assert.equal($('listen').href,'listen.html?ep='+n+'&t='+t,id);
    assert.ok(active().length&&active().length<=6,id);
    assert.equal($('original').href,'quotes.html#'+id,id);
  }
  const q=PIE.lines.find(row=>row[0]==='l-curiosity')||PIE.lines[0];
  const [id,n,t,,words]=q;
  route('ep=1&t=0&quote=wrong','?ep='+n+'&t='+t+'&quote='+id);
  await ready();
  assert.equal($('excerpt').value,words);
  assert.equal($('mode').value,'pick');
  assert.equal($('original').hidden,false);
  assert.equal($('heard').checked,false);
  await event('copy');event('github');
  assert.equal(opened.length+sent.length,0);
  assert.match($('error').textContent,/理由/);
  const reason='好奇心 & ? # + <b> 不要漏字';
  text('reason',reason);
  $('heard').checked=true;event('heard','onchange');
  await event('copy');
  assert.equal(sent.length,1);
  assert.equal(sent[0],$('preview').value);
  assert.ok(sent[0].startsWith('#乱弹金句'));
  for(const token of [PIE.label(PIE.byId.get(n)),$('time').value,words,reason,'我已核对原音',PIE.site+$('listen').href])assert.ok(sent[0].includes(token),token);
  assert.equal(opened.length,0);
  event('github');
  const draft=new URL(opened[0][0]);
  assert.equal(draft.origin+draft.pathname,'https://github.com/X-lab2017/Tech-Human-Future/issues/new');
  assert.equal(draft.searchParams.get('template'),'quote.md');
  assert.match(draft.searchParams.get('title'),/^\[乱弹金句\]/);
  assert.ok(draft.searchParams.get('body').includes(reason));
  assert.ok(draft.searchParams.get('body').includes('quotes.html#'+id));
  assert.ok(!location.search.includes(reason));
  route('quote='+id+'&mode=fix');await ready();
  assert.equal($('mode').value,'fix');
  assert.equal($('reason').value,'');
  text('reason','此处需核对专名');
  $('mode').value='pick';event('mode','onchange');assert.equal($('reason').value,reason);
  $('mode').value='fix';event('mode','onchange');assert.equal($('reason').value,'此处需核对专名');
  event('github');
  assert.match(new URL(opened[1][0]).searchParams.get('title'),/^\[乱弹勘误\]/);
  navigator.clipboard=undefined;
  await event('copy');
  assert.equal($('manual').open,true);assert.ok($('preview').selected);
  assert.match($('preview').value,/此处需核对专名/);
  text('excerpt','非连续的伪造原话');
  await event('copy');event('github');
  assert.equal($('preview').value,'');
  assert.equal(opened.length,2);
  assert.match($('error').textContent,/原文/);
  event('reset');assert.equal($('excerpt').value,words);
  route('ep=1&t=0','?quote='+id);await ready();
  assert.equal($('original').hidden,false);
  assert.equal($('excerpt').value,words);
  route('ep=245&t=5655');await ready();
  const ep=PIE.byId.get('245'),i=ep.v.findIndex(r=>Math.floor(r[0]/1000)===5655);
  assert.equal($('time').value,'01:34:15');
  event('prev');assert.equal($('excerpt').value,ep.v[i-1][2]);
  event('next');assert.equal($('excerpt').value,ep.v[i][2]);
  event('more');assert.equal($('excerpt').value,ep.v[i][2]+ep.v[i+1][2]);
  text('excerpt',ep.v[i+1][2]);assert.match($('listen').href,/t=5657$/);
  event('less');assert.equal($('less').disabled,true);
  for(let k=0;k<7;k++)event('more');
  assert.equal(active().length,6);assert.ok($('more').disabled);
  $('cues').children.at(-1).onclick();
  assert.equal(active().length,1);
  assert.equal($('excerpt').value,ep.v[i+7][2]);
  for(const val of ['5655','94:15','01：34：15']){jump(val);await ready();assert.equal($('time').value,'01:34:15')}
  for(const val of ['-1','99:80','12:2:1:1',String(ep.d+1),'nan']){jump(val);assert.match($('load').textContent,/请输入/)}
  jump(String(ep.d));await ready();assert.ok($('next').disabled&&$('more').disabled);
  route('ep=X06&t=1241');await ready();assert.equal($('year').value,'2022');
  assert.equal($('reason').value,'');assert.equal($('heard').checked,false);
  $('year').value='2023';event('year','onchange');await ready();
  assert.equal($('episode').value,PIE.episodes.filter(e=>e.date.startsWith('2023')).at(-1).n);
  $('episode').value='SP1';event('episode','onchange');await ready();
  assert.equal($('episode').value,'SP1');
  const actualLoad=PIE.load;
  PIE.load=async()=>{throw new Error('mock offline')};
  route('ep=2&t=606');await ready();assert.ok($('editor').disabled&&!$('retry').hidden);
  PIE.load=actualLoad;event('retry');await ready();assert.ok(!$('editor').disabled);
  let release;
  PIE.load=()=>new Promise(resolve=>{release=resolve});
  route('ep=2&t=606');
  PIE.load=actualLoad;
  route('ep=5&t=3029');await ready();release();await ready();
  assert.equal($('listen').href,'listen.html?ep=5&t=3029');
  assert.equal(opened.length,2);assert.equal(sent.length,1);
  console.log('听友提名通过 '+PIE.lines.length+' 张原卡、连续摘句与回听、手动复制、勘误、公开草稿和加载异常校验。');
})().catch(error=>{console.error(error);process.exitCode=1});
