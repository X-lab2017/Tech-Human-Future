/* Exercise the exhibition with a local preview spy. No posts, uploads or external requests. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','site'),html=fs.readFileSync(path.join(root,'five.html'),'utf8');
assert.match(html,/只收公开信/);
assert.match(html,/href="community\.html#board"/);
assert.doesNotMatch(html,/下载我的信|id="export"/);
assert.ok(html.indexOf('assets/post.js')>0 && html.indexOf('assets/post.js')<html.indexOf('assets/five.js'));
const nodes=new Map(),events={},previews=[];
function el(id){
 if(!nodes.has(id))nodes.set(id,{
  children:[],value:'',maxLength:7000,add(opt){this.children.push(opt)},
  setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  focus(){this.focused=true},querySelector:el,scrollIntoView(){}
 });
 return nodes.get(id);
}
global.window=global;
global.location={hash:'#letter'};
global.addEventListener=(k,v)=>events[k]=v;
global.Option=class{constructor(text,value){this.text=text;this.value=value}};
global.document={getElementById:el};
global.Date=class extends Date{constructor(...args){super(...(args.length?args:['2026-12-31T17:20:00Z']))}};
global.THFPost={literal:text=>'    '+text.replaceAll('\n','\n    '),preview:data=>previews.push(data)};
for(const file of ['catalog','core','exhibits','five'])require(path.join(root,'assets',file+'.js'));
const field=el('response');
const input=value=>{field.value=value;field.oninput()};
const prompt=i=>{el('prompt').value=String(i);el('prompt').onchange()};
const route=(tour,j)=>{location.hash='#'+tour.id+'&step='+(j+1);events.hashchange()};
const preview=()=>el('previewLetter').onclick();
assert.equal(el('prompt').children.length,5);
input('  \n');preview();
assert.ok(field.focused && field['aria-invalid']==='true');
assert.equal(previews.length,0);
const answer=i=>'第'+i+'个回答\n@someone <b> # & ?';
for(const [i,tour] of PIE.exhibits.entries()){
 prompt(i);input(answer(i));
 assert.equal(el('letterQuestion').textContent,tour.prompt);
 assert.ok(!field['aria-invalid']);
}
assert.equal(previews.length,0);
for(const [i,tour] of PIE.exhibits.entries()){
 for(const [j,[n,t]] of tour.stops.entries()){
  route(tour,j);
  const card=el('fragment').innerHTML;
  assert.doesNotMatch(card,/blockquote|文字稿|读稿|字幕/);
  const start=card.indexOf('href="listen.html?ep='+n+'&t=0"');
  assert.ok(start>=0 && card.indexOf('href="listen.html?ep='+n+'&t='+t+'"')>start);
  assert.equal(field.value,answer(i));
  assert.equal(el('letterClip').href,'listen.html?ep='+n+'&t='+t);
  preview();
  const {title,template,body}=previews.at(-1);
  assert.equal(title,'[十年之约] '+tour.name+' · 致 2032 年的自己');
  assert.equal(template,'letter.md');
  for(const item of ['2027年1月1日',tour.prompt,THFPost.literal(answer(i)),PIE.site+'five.html'+location.hash,PIE.site+el('letterClip').href])assert.ok(body.includes(item),item);
  assert.equal(location.hash,'#'+tour.id+'&step='+(j+1));
 }
}
assert.equal(previews.length,PIE.exhibits.reduce((n,t)=>n+t.stops.length,0));
prompt(0);
assert.equal(el('letterClip').href,'listen.html?ep=237&t=2076');
global.THFPost=undefined;preview();
assert.match(el('status').textContent,/预览暂时不可用/);
assert.equal(field.value,answer(0));
console.log('十年之约通过五个问题、'+previews.length+' 个回听锚点、北京时间跨年、独立草稿、空信与预览异常校验。');
