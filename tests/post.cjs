/* Exercise public contribution preview and handoff without sending anything. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
let modal,opened=[],copies=[];
function element(){
 const nodes=new Map();
 return {setAttribute(k,v){this[k]=v},append(x){this.child=x},
   querySelector(s){if(!nodes.has(s))nodes.set(s,element());return nodes.get(s)},
   showModal(){this.open=true},close(){this.open=false;this.onclose()},remove(){this.removed=true},
   focus(){this.focused=true},select(){this.selected=true}};
}
global.document={createElement:element,body:{append:x=>modal=x}};
global.open=(...x)=>opened.push(x);
Object.defineProperty(global,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>copies.push(text)}}});
require('../site/assets/post.js');
const {literal,compose,preview}=THFPost;
const el=id=>modal.querySelector('#post'+id);
const approve=()=>{el('OK').checked=true;el('OK').onchange()};
const short={title:'[十年之约] 一行代码 · 致 2032 年的自己',template:'letter.md',body:'**致 2032 年的我**\n\n'+literal('五年后的编程课会是什么样？\n\n希望有趣。')};
const old=compose(short);
assert.equal(old.paste,false);
assert.equal(new URL(old.url).searchParams.get('body'),old.body);
assert.match(old.body,/五年后的编程课/);
assert.match(old.body,/community\.html#board/);
assert.throws(()=>compose({...short,template:'unknown.md'}));
for(const [file,prefix] of [['quote','乱弹金句'],['correction','乱弹勘误'],['letter','十年之约'],['feedback','听友来信']]){
 const template=file+'.md';
 const source=fs.readFileSync(path.join(__dirname,'..','.github','ISSUE_TEMPLATE',template),'utf8');
 assert.ok(source.includes('title: "['+prefix+'] "'));
 const title='['+prefix+'] 问一问';
 const draft=compose({title,template,body:literal('有 & # ? +\n![](<x>)\n@somebody')});
 const link=new URL(draft.url);
 assert.equal(link.origin+link.pathname,'https://github.com/X-lab2017/Tech-Human-Future/issues/new');
 assert.equal(link.searchParams.get('template'),template);
 assert.equal(link.searchParams.get('title'),title);
 assert.equal(link.searchParams.get('body'),draft.body);
 assert.ok(!draft.body.includes('![]('));
 assert.ok(draft.body.includes('\\@somebody'));
}
for(const text of ['test@invalid.example','138-0000-0000','１３８００００００００','微信号：x_sample','家庭住址：某区某路','00000019990101000X']){
 const data={...short,body:literal(text)};
 assert.deepEqual(compose(data),{blocked:true});
 preview(data);assert.ok(el('Form').hidden);assert.ok(!modal.innerHTML.includes(text));
 el('Edit').onclick();assert.ok(modal.removed);
}
assert.ok(compose({...short,title:short.title+' test@invalid.example'}).blocked);
(async()=>{
 preview(short);assert.ok(modal.open);assert.equal(el('OK').checked,false);
 assert.equal(el('Body').value,old.body);assert.match(el('Text').textContent,/五年后的编程课/);
 el('Send').onclick();await el('Copy').onclick();
 assert.equal(opened.length+copies.length,0);
 approve();assert.equal(opened.length,0);
 el('Send').onclick();assert.deepEqual(opened,[[old.url,'_blank','noopener,noreferrer']]);
 el('Close').onclick();
 const long={...short,body:literal('测'.repeat(6998)+'末尾')};
 const result=compose(long);
 assert.ok(result.paste);assert.equal(new URL(result.url).searchParams.has('body'),false);
 preview(long);assert.equal(el('OK').checked,false);approve();
 el('Send').onclick();assert.equal(opened.length,1);
 await el('Copy').onclick();assert.equal(copies[0],result.body);assert.match(copies[0],/末尾/);
 assert.ok(!el('Send').disabled);el('Send').onclick();assert.equal(opened[1][0],result.url);
 el('OK').checked=false;el('OK').onchange();assert.ok(el('Send').disabled);
 navigator.clipboard=undefined;
 preview(long);approve();await el('Copy').onclick();
 assert.ok(el('Body').selected&&el('Source').open&&el('Send').disabled);
 el('Body').oncopy();assert.ok(!el('Send').disabled);
 assert.equal(opened.length,2);
 console.log('公开稿测试通过（四个模板、预览、显式确认、常见私人信息、7000 字全文、剪贴板不可用与回访链接）。');
})().catch(e=>{console.error(e);process.exitCode=1});
