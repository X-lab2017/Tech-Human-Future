/* Run with node tests/library.cjs. Source checks run only here, never in the reading room. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
global.window = global;
for (const file of ['catalog', 'core', 'book-notes', 'stars/index']) require('../assets/'+file+'.js');
const {notes, early, desk, paths, titles} = PIE.reading;
const unique = rows => assert.equal(new Set(rows.map(r=>r[0])).size, rows.length, '重复条目');
[notes,early,paths,titles].forEach(unique);
const names = new Set(notes.map(r=>r[0]));
const aliases = new Map([
  ['技术大全','技术大权'],['造局者','造举者'],['大棋局','大旗局'],['岩田先生','盐田先生']
]);
const normalize = v=>v.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'');
for (const file of ['library.html','assets/library.js','assets/book-notes.js']){
  assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),/PIE\.load\(|assets\/text\/|books\/|文字稿|读稿/);
}
const sourceRows = {};
PIE.register = data => Object.assign(sourceRows,data);
const byEp = new Map();
function passage(n,t){
  const ep = PIE.byId.get(String(n));
  assert.ok(ep && Number.isInteger(t) && t>=0 && t<ep.d, n+' @ '+t+' 超出节目时长');
  if(!byEp.has(ep)){
    if(!sourceRows[ep.n])require('../assets/text/'+ep.date.slice(0,7)+'.js');
    const [v,par]=sourceRows[ep.n];
    const paragraphs = new Map();
    par.forEach((i,j)=>{
      const second = Math.floor(v[i][0]/1000);
      const value = v.slice(i,par[j+1]).map(row=>row[2]).join('');
      if(!paragraphs.has(second))paragraphs.set(second, value);
    });
    byEp.set(ep,paragraphs);
  }
  const text = byEp.get(ep).get(t);
  assert.ok(text,n+' @ '+t+' 无法定位到段首');
  return normalize(text);
}
for(const [name,n,t,note,recommended=0] of notes){
  assert.ok(name.trim() && note.trim() && [0,1].includes(recommended), name);
  const text=passage(n,t);
  assert.ok([name,aliases.get(name)].some(v=>v&&text.includes(normalize(v))), name+' 的题名与原段不符');
}
for(const name of desk.flat())assert.ok(names.has(name),name+' 缺书架导读');
for(const [name,id,full=name] of early){
  assert.ok(names.has(name),name);
  assert.match(id,/^B\d+$/);
  const caption=fs.readFileSync(path.join(root,'books',id+'.txt'),'utf8').split('\n')[0];
  assert.ok(caption.includes('《'+full+'》'),name+' 单篇书目不符');
}
for(const [name,display,url] of titles){
  assert.ok(names.has(name)&&display&&new URL(url).protocol==='https:',name);
}
let steps=0;
for(const [slug,label,headline,sub,...trail] of paths){
  assert.ok(/^[a-z-]+$/.test(slug)&&label&&headline&&sub&&trail.length>=2);
  for(const [name,n,t,note] of trail){
    assert.ok(names.has(name)&&note,name);
    passage(n,t);
    steps++;
  }
}
const group=PIE.sky.groups.indexOf('书籍线索');
assert.ok(group>=0);
let matches=0;
for(const y of PIE.sky.years){
  require('../assets/stars/'+y+'.js');
  for(const [n,rows] of Object.entries(PIE.sky.parts[y])){
    for(const [t,...ids] of rows){
      if(!ids.some(id=>Number.isInteger(id)&&PIE.sky.terms[id][1]===group))continue;
      passage(n,t);
      matches++;
    }
  }
}
console.log('书房已核对',notes.length,'条导读，',early.length,'篇早期荐书，',paths.length,'条路线，',steps,'处落点，',matches,'个书籍线索段落');
