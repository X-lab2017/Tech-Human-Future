// No live API calls, posts or example listener information on the site.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..','site',p),'utf8');
const code=read('assets/board.js');
const board=read(process.argv[2]||'community.html').match(/<section id="board"[\s\S]*?<\/section>/)[0];
const base='https://github.com/X-lab2017/Tech-Human-Future/issues';
const kinds=['乱弹金句','乱弹勘误','十年之约','听友来信'];
const links=[...board.matchAll(/<a [^>]*href="([^"]+)" target="_blank" rel="noopener noreferrer">/g)].map(m=>new URL(m[1]));
assert.equal(links.length,6);
for(const url of links)assert.equal(url.origin+url.pathname,base);
assert.deepEqual(links.map(u=>u.searchParams.get('q')),[
  'is:issue sort:updated-desc','is:issue author:@me sort:updated-desc',...kinds.map(k=>'is:issue in:title "['+k+']" sort:updated-desc')
]);
function start(answers,snapshot){
  const visits=[],requests=[];
  function node(){
    return {children:[],textContent:'',append(...items){this.children.push(...items)},
      replaceChildren(){this.children=[]},setAttribute(key,value){this[key]=value},focus(){},click(){visits.push(this)}};
  }
  const nodes=new Map(Array.from(board.matchAll(/\bid="([^"]+)"/g),m=>[m[1],node()]));
  const $=id=>{assert(nodes.has(id),id);return nodes.get(id)};
  let timeout,reply;
  const env={THFThreads:snapshot,document:{getElementById:$,createElement:node},AbortController,
    setTimeout(fn,t){timeout=fn;assert.equal(t,8000)},clearTimeout(){timeout=null},
    fetch(url,options){requests.push({url,options});return reply(options)}};
  // Isolate these tests from the editor's weekly changes.
  vm.runInNewContext(code.replace(/const replies=\[[\s\S]*?\];/,()=> 'const replies='+JSON.stringify(answers)+';'),env);
  assert.equal(requests.length,0);
  return {$,visits,requests,expired(){timeout()},load(fn){reply=fn;return $('boardLoad').onclick()}};
}
(async()=>{
  const cached=start([],{asOf:'2027-01-01',items:[{category:'听友来信',number:7,comments:0,state:'open',day:'2026-12-29'}]});
  assert.equal(cached.$('boardFeed').children.length,1);
  await cached.load(()=>Promise.reject(Error('offline')));
  assert.match(cached.$('boardStatus').textContent,/2027-01-01 核对/);
  assert.equal(cached.$('boardFeed').children.length,1);
  await cached.load(()=>({ok:true,json:async()=>[]}));
  assert.equal(cached.$('boardFeed').children.length,0);
  const {$,visits,requests,load,expired}=start([]);
  assert.equal($('boardReplies').hidden,true);
  assert.equal($('boardProcess').hidden,false);
  function find(value){
    $('boardNumber').value=value;
    let prevented=false;
    $('boardFind').onsubmit({preventDefault(){prevented=true}});
    assert(prevented);
  }
  for(const val of ['0','012','-5','1/2','1.5','7e8','','#11','<tag>','12345678901234567890','//other.invalid']){
    find(val);
    assert.match($('boardError').textContent,/正整数/);
  }
  assert.equal(visits.length,0);
  find(' 17 ');
  assert.equal(visits.length,1);
  assert.equal(visits[0].href,base+'/17');
  assert.equal(visits[0].rel,'noopener noreferrer');
  assert.equal(requests.length,0);
  const row={number:1,comments:2,state:'open',updated_at:'2026-12-31T16:45:11Z',title:'[乱弹金句] <tag>',user:{login:'ignored'},body:'not-shown',html_url:'https://other.invalid'};
  const records=[...kinds,'字幕纠错'].map((k,i)=>({...row,number:i+1,title:'['+k+'] <tag>',state:i===1?'closed':'open'}));
  const rows=data=>load(()=>Promise.resolve({ok:true,json:async()=>data}));
  await rows([...records,{...row,pull_request:{}},{...row,number:-4},{...row,number:'2/3'},{...row,title:'其他'},null,...Array(30).fill(null),row]);
  const {options,url}=requests[0];
  assert.equal(url,'https://api.github.com/repos/X-lab2017/Tech-Human-Future/issues?state=all&sort=updated&direction=desc&per_page=30');
  assert.equal(options.method,'GET');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.redirect,'error');
  assert.equal(options.cache,'no-store');
  assert.equal(options.body,undefined);
  const feed=$('boardFeed');
  assert.equal(feed.hidden,false);
  assert.equal(feed.children.length,5);
  assert.doesNotMatch(JSON.stringify(feed),/tag|other\.invalid|ignored|not-shown/);
  for(const [i,li] of feed.children.entries()){
    const [a]=li.children,[heading,state,date,count]=a.children;
    assert.equal(a.href,base+'/'+(i+1));
    assert.equal(heading.textContent,(kinds[i]||'乱弹勘误')+'　#'+(i+1));
    assert.equal(state.textContent,i===1?'已关闭':'进行中');
    assert.match(date.textContent,/2027/);
    assert.match(count.textContent,/2 条评论/);
  }
  await rows([]);
  assert.equal(feed.hidden,true);
  assert.equal(feed.children.length,0);
  assert.match($('boardStatus').textContent,/暂时没有/);
  await load(()=>({ok:false}));
  assert.match($('boardStatus').textContent,/暂时读不到/);
  const pending=load(({signal})=>new Promise((_,reject)=>signal.onabort=()=>reject(new Error('timeout'))));
  assert.equal($('boardLoad').disabled,true);
  expired();await pending;
  assert.equal($('boardLoad').disabled,false);
  assert.match($('boardStatus').textContent,/稍后/);
  const text='<tag>',href='listen.html?ep=X06&t=12';
  const editor=start([{number:4,text,href},{number:5,text,href:'quotes.html#l-curiosity'},{number:0,text,href},
    ...['https://other.invalid','//other.invalid','data:text/html','javascript:bad','../listen.html','listen.html/bad','listen.html?x=//other'].map(href=>({number:1,text,href}))]);
  const replies=editor.$('boardReplies');
  assert.equal(replies.hidden,false);
  assert.equal(editor.$('boardProcess').hidden,true);
  assert.equal(replies.children.length,2);
  const [page,issue]=replies.children[0].children;
  assert.equal(page.textContent,text+' →');
  assert.equal(page.href,href);
  assert.equal(issue.href,base+'/4');
  console.log('来信与回音测试通过（分类、按编号回访、按需读取、日期、隐私、空结果、超时、编辑回链）。');
})().catch(err=>{console.error(err);process.exitCode=1});
