/* Exercise nomination forms with the public audio player and curated cards. No network, browser or GitHub writes. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'site','community.html'),'utf8');
const issue=fs.readFileSync(path.join(root,'.github/ISSUE_TEMPLATE/quote.md'),'utf8');
const url=id=>new URL(html.match(new RegExp('id="'+id+'"[^>]* href="([^"]+)"'))[1]);
assert.match(issue,/title: "\[乱弹金句\] "/);
assert.match(html,/assets\/lines\.js/);
assert.match(html,/button data-museum/);
assert.match(html,/不会自动收集/);
assert.match(html,/id="board"/);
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
const load=name=>require(path.join(root,'site',name));
global.window=global;
global.document={getElementById:$,head:{appendChild(){assert.fail('No text bundles should load')}}};
const audio=Object.assign($('audio'),{
  currentTime:0,paused:true,readyState:0,
  play(){this.paused=false;this.readyState=1;this.onloadedmetadata();this.onplaying();return Promise.resolve()},
  pause(){this.paused=true;this.onpause()},
  getAttribute(k){return this[k]},removeAttribute(k){delete this[k]},
  load(){this.readyState=0;this.currentTime=0;this.ontimeupdate()}
});
global.location={search:'',hash:''};
global.history={replaceState:(_,__,target)=>{location.search=new URL(target,'https://example.org').search;location.hash=''}};
global.Option=class{constructor(text,value){this.text=text;this.value=value}};
global.open=(...args)=>opened.push(args);
global.addEventListener=(name,fn)=>events[name]=fn;
Object.defineProperty(global,'navigator',{configurable:true,value:{clipboard:{writeText:async s=>sent.push(s)}}});
require('../site/assets/post.js');
const previews=[];
global.THFPost={...THFPost,preview:p=>previews.push(THFPost.compose(p))};
for(const file of ['catalog','core','lines','community'])load('assets/'+file+'.js');
const ready=()=>new Promise(resolve=>setImmediate(resolve));
function event(id,kind='onclick'){return $(id)[kind]({preventDefault(){}})}
function text(id,value){$(id).value=value;event(id,'oninput')}
function route(hash,search=''){
  location.search=search;location.hash='#'+hash;events.hashchange();
}
const jump=s=>{$('time').value=s;event('jump','onsubmit')};
(async()=>{
  await ready();
  assert.equal($('episode').value,PIE.episodes.at(-1).n);
  assert.equal(audio.src,undefined);
  assert.equal($('excerpt').value,'');
  assert.doesNotMatch(html,/id="(?:cues|prev|next|less|more)"/);
  for(const [id,n,t,,line] of PIE.lines){
    route('quote='+id);await ready();
    assert.equal($('episode').value,n,id);
    assert.equal($('excerpt').value,line,id);
    assert.equal($('error').textContent,'',id);
    assert.equal($('listen').href,'listen.html?ep='+n+'&t='+t,id);
    assert.equal(audio.src,undefined);
    assert.equal($('original').href,'quotes.html#'+id,id);
  }
  const q=PIE.lines.find(row=>row[0]==='l-curiosity')||PIE.lines[0];
  const [id,n,t,,words]=q;
  route('ep=1&t=0&quote=wrong','?ep='+n+'&t='+t+'&quote='+id);
  await ready();
  assert.equal($('excerpt').value,words);
  assert.equal($('pickMode').attr['aria-pressed'],'true');
  assert.equal($('original').hidden,false);
  assert.equal($('heard').checked,false);
  event('github');
  assert.equal(opened.length+sent.length,0);
  assert.match($('error').textContent,/理由/);
  const reason='好奇心 & ? # + <b> 不要漏字';
  text('reason',reason);
  $('heard').checked=true;event('heard','onchange');
  event('github');
  const draft=new URL(previews[0].url);
  assert.equal(draft.origin+draft.pathname,'https://github.com/X-lab2017/Tech-Human-Future/issues/new');
  assert.equal(draft.searchParams.get('template'),'quote.md');
  assert.match(draft.searchParams.get('title'),/^\[乱弹金句\]/);
  for(const token of [PIE.label(PIE.byId.get(n)),$('time').value,words,'好奇心','不要漏字','我已核对原音',PIE.site+$('listen').href,'quotes.html#'+id]){
    assert.ok((previews[0].title+'\n'+previews[0].body).includes(token),token);
  }
  assert.ok(!location.search.includes(reason));
  route('quote='+id+'&mode=fix');await ready();
  assert.equal($('fixMode').attr['aria-pressed'],'true');
  assert.equal($('reason').value,'');
  text('reason','此处需核对专名');
  event('pickMode');assert.equal($('reason').value,reason);
  event('fixMode');assert.equal($('reason').value,'此处需核对专名');
  event('github');
  assert.match(previews[1].title,/^\[乱弹勘误\]/);
  assert.equal(new URL(previews[1].url).searchParams.get('template'),'correction.md');
  assert.match(previews[1].body,/此处需核对专名/);
  text('excerpt','非连续的伪造原话');
  event('github');
  assert.equal(previews.length,2);
  assert.match($('error').textContent,/原文/);
  event('reset');assert.equal($('excerpt').value,words);
  route('ep=1&t=0','?quote='+id);await ready();
  assert.equal($('original').hidden,false);
  assert.equal($('excerpt').value,words);
  route('ep=245&t=5655');await ready();
  const ep=PIE.byId.get('245');
  assert.equal($('time').value,'01:34:15');
  assert.equal($('excerpt').value,'');
  event('github');
  assert.match($('error').textContent,/写下/);
  text('excerpt','我'.repeat(101));
  event('github');assert.match($('error').textContent,/100/);
  text('excerpt','边听边记。');
  text('reason','想分享给朋友。');
  event('play');
  assert.equal(audio.src,ep.audio);assert.equal(audio.currentTime,5655);
  audio.currentTime=5672.37;audio.ontimeupdate();
  assert.equal($('time').value,'01:34:15');
  assert.equal($('elapsed').textContent,'01:34:32');
  assert.equal($('mark').disabled,false);
  event('mark');
  assert.equal($('time').value,'01:34:32');
  assert.equal(audio.currentTime,5672.37);
  assert.equal($('mark').disabled,true);
  event('github');
  assert.match(previews.at(-1).body,/边听边记/);
  assert.match(previews.at(-1).body,/listen\.html\?ep=245&t=5672/);
  assert.match(previews.at(-1).body,/请节目组回听核对/);
  text('seek','5621');
  assert.equal(audio.currentTime,5621);
  assert.match($('listen').href,/t=5621$/);
  for(const val of ['5655','94:15','01：34：15']){jump(val);await ready();assert.equal($('time').value,'01:34:15')}
  for(const val of ['-1','99:80','12:2:1:1',String(ep.d),String(ep.d+1),'nan']){jump(val);assert.match($('load').textContent,/请输入/)}
  event('github');assert.equal(previews.length,3);
  route('ep=245&t=1&quote='+id);
  assert.equal($('original').hidden,true);
  assert.match($('load').textContent,/不匹配/);
  route('ep=245&t=999999');
  assert.equal($('time').value,'00:00:00');
  assert.match($('load').textContent,/超出范围/);
  route('ep=X06&t=1241');await ready();assert.equal($('year').value,'2022');
  assert.equal($('reason').value,'');assert.equal($('heard').checked,false);
  $('year').value='2023';event('year','onchange');await ready();
  assert.equal($('episode').value,PIE.episodes.filter(e=>e.date.startsWith('2023')).at(-1).n);
  $('episode').value='SP1';event('episode','onchange');await ready();
  assert.equal($('episode').value,'SP1');
  assert.equal(audio.paused,true);
  assert.equal(audio.src,undefined);
  route('ep=2&t=606&mode=fix');await ready();
  event('play');audio.onerror();
  assert.match($('audioError').textContent,/无法播放/);
  assert.equal($('editor').disabled,false);
  event('play');assert.equal($('audioError').textContent,'');
  text('reason','请核对专名');
  event('github');
  assert.match(previews.at(-1).title,/乱弹勘误/);
  assert.match(previews.at(-1).body,/ep=2&t=606/);
  assert.doesNotMatch(previews.at(-1).body,/原话/);
  previews.length=0;
  route('ep=5&t=3029');await ready();
  assert.equal($('listen').href,'listen.html?ep=5&t=3029');
  event('writeMode');
  assert.equal($('clips').hidden,true);assert.equal($('letters').hidden,false);
  event('writePreview');assert.match($('messageError').textContent,/标题/);
  text('subject','从第五期出发');event('writePreview');assert.match($('messageError').textContent,/内容/);
  text('message','希望回到这一期。\n\n五年后您怎么看？');
  $('topic').value='聊节目';event('writePreview');
  assert.match(previews[0].title,/^\[听友来信\] 聊节目 · 从第五期出发/);
  assert.doesNotMatch(previews[0].body,/listen.html/);
  assert.equal(new URL(previews[0].url).searchParams.get('template'),'feedback.md');
  $('attach').checked=true;event('writePreview');
  assert.match(previews[1].body,/listen\.html\?ep=5&t=3029/);
  event('pickMode');assert.equal($('listen').href,'listen.html?ep=5&t=3029');
  event('writeMode');assert.match($('message').value,/希望回到/);
  assert.doesNotMatch(location.search,/希望|第五期/);
  assert.equal(opened.length,0);assert.equal(sent.length,0);
  route('mode=write&ep=244&t=4351');
  assert.equal($('attach').checked,true);
  event('writePreview');assert.match(previews.at(-1).body,/ep=244&t=4351/);
  event('pickMode');
  assert.equal($('listen').href,'listen.html?ep=244&t=4351');
  route('mode=write');assert.equal($('attachRow').hidden,true);
  assert.equal(audio.src,undefined);
  console.log('听友提名通过 '+PIE.lines.length+' 张原卡、手写摘句、时间定位与回听、公开来信、勘误、预览和播放异常校验。');
})().catch(error=>{console.error(error);process.exitCode=1});
