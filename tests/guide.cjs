/* Run from repository root. Data and client logic only, no network. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'..','site',file),'utf8');
const globals={};globals.window=globals;vm.createContext(globals);
for(const src of ['catalog','core','lines','book-notes','programmes','shownotes','platforms','conversations','guide']){
 vm.runInContext(read('assets/'+src+'.js'),globals);
}
const {PIE}=globals,{episodes,guide,byId}=PIE;
for(const page of ['index.html','listen.html']){
 const html=read(page);
 for(const m of html.matchAll(/<script>([\s\S]+?)<\/script>/g))new vm.Script(m[1]);
 for(const path of ['shownotes.js','programmes.js','platforms.js','guide.js','guide.css','conversations.js'])assert.ok(html.includes('assets/'+path));
}
const ids=new Set(),videoIds=new Set(),stats={programmes:0,chapters:0,sub:0,notes:0,summaries:0};
for(const map of [PIE.programmes,PIE.shownotes,PIE.platforms.videos,PIE.platforms.apple,PIE.platforms.videoTalk,PIE.conversations]){
 for(const n of Object.keys(map))assert(byId.has(n),n);
}
for(const e of episodes){
 const {n,d}=e,g=guide.edition(e);
 const valid=t=>assert(Number.isInteger(t)&&t>=0&&t<d,n+' at '+t);
 if(g.summary)stats.summaries++;
 if(e.date<='2026-12-26')assert(g.summary.trim(),n);
 if(PIE.programmes[n])stats.programmes++;
 if(g.ask)valid(g.ask[0]);
 let last=-1;
 for(const s of g.sections){
  assert(s.name);valid(s.t);assert(s.t>last);last=s.t;
  if(PIE.programmes[n])stats.chapters++;
  for(const [t,title,desc] of s.items){
   assert(title.trim()&&desc.trim());valid(t);assert(t>=last,n+' '+t);last=t;stats.sub++;
  }
 }
 for(const t of g.talks){
  assert(Number.isInteger(t.plays)&&t.plays>=0&&Number.isInteger(t.comments)&&t.comments>=0);
  assert.match(t.date,/^\d{4}-\d\d-\d\d$/);assert(t.date>=e.date);assert(g.links.includes(t.url));
  for(const [s,note] of t.notes){
   if(s!==null)valid(s);
   assert(note.trim());assert.doesNotMatch(note,/@|https?:|1[3-9]\d{9}/);stats.notes++;
  }
 }
 const x=PIE.conversations[n],vid=PIE.platforms.videos[n];
 if(x){assert.match(x.id,/^[a-f0-9]{24}$/);assert(!ids.has(x.id));ids.add(x.id)}
 else assert(g.links.includes('小宇宙节目页')&&!g.links.includes('/episode/'));
 if(vid){assert.match(vid,/^BV[A-Za-z0-9]{10}$/);assert(!videoIds.has(vid));videoIds.add(vid)}
 else assert(g.links.includes('B 站合集')&&!g.links.includes('/video/'));
 if(PIE.platforms.videoTalk[n])assert(vid);
}
const current=guide.edition(byId.get('245'));
assert.equal(current.sections.length,4);
assert.equal(current.sections.flatMap(s=>s.items).length,8);
assert.match(current.links,/BV1iPSjzEEYA/);
assert.match(current.links,/1000809469237/);
const future=guide.edition({n:'SP99',title:'测试',ch:[[0,'新节目']],homepage:'https://wav.pub/e/new'});
assert.equal(future.sections.length,0);assert.equal(future.summary,'');assert.equal(future.talks.length,0);
assert.doesNotMatch(future.links,/BV1iPSjzEEYA|1000809469237/);
PIE.shownotes.SP99={summary:'节目简介',chapters:[[0,'原始分章'],[36,'访谈']]};
assert.equal(guide.edition(future.e).sections[1].name,'访谈');
console.log('节目手册',stats,'小宇宙',ids.size,'B 站',videoIds.size);
const newYear=guide.edition(byId.get('246'));
assert.equal(newYear.sections.length,5);
assert.match(newYear.links,/1000810448954/);
assert.match(newYear.links,/6b37da72034c67841fff2d98/);
assert.ok(newYear.summary.includes('启发式学习'));
for(const [url,label] of PIE.programmes['246'].resources){
 const target=new URL(url,PIE.site);
 assert.ok(label && target.protocol==='https:');
 if(target.searchParams.has('ep')){
  const e=byId.get(target.searchParams.get('ep'));
  const t=Number(target.searchParams.get('t'));
  assert.ok(e && t>=0 && t<e.d);
 }
}
