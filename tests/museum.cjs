'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),archive=require('./archive.js');
global.window=global;
for(const f of ['catalog','lines','stars/index','sound-art'])require('../site/assets/'+f+'.js');
const data=new Map(PIE.episodes.map(e=>[e.n,archive(e)]));
assert.equal([...data.values()].reduce((sum,a)=>sum+a.cues.length,0),PIE.total);
const strip=s=>s.replace(/[\p{P}\s]/gu,'');
assert.equal(PIE.lines.length,new Set(PIE.lines.map(a=>a[0])).size);
for(const [key,n,t,category,quote,context,term] of PIE.lines){
 const {cues:rows}=data.get(n),i=rows.findIndex(r=>Math.floor(r[0]/1000)===t);
 const test=strip(rows.slice(i,i+18).map(r=>r[2]).join('')).indexOf(strip(quote));
 assert(i>=0 && test>=0 && test<strip(rows[i][2]).length,key+' 缺失或起点错误');
 assert(PIE.sky.terms.find(w=>w[0]===term&&w[2].length),key+' 关联词无效');
 assert(PIE.art.qr(PIE.site+'listen.html?ep='+n+'&t='+t).length===33);
}
console.log('Verified all '+PIE.lines.length+' excerpts in original time order within each clip');

// Independently verify the anniversary itinerary against the archived subtitles
// and the destination galleries. A cue need not be the first cue of a paragraph.
{
 for(const file of ['exhibits','places','book-notes',...PIE.sky.years.map(y=>'stars/'+y)])require('../site/assets/'+file+'.js');
 const episodes=new Map(PIE.episodes.map(e=>[e.n,e]));
 const words=new Map(PIE.sky.terms.map(([name],i)=>[name,i]));
 const seenTerms=new Set(),seenStops=new Set(),galleries=new Set();
 for(const part of Object.values(PIE.sky.parts))for(const rows of Object.values(part)){
   for(const [, ...ids] of rows)for(const id of ids)if(Number.isInteger(id))seenTerms.add(id);
 }
 const keywords={
   berlin:['黄色封面','柏林','博物馆','作家','维也纳'],
   code:['需求','解决这个问题','编程机器人','生成代码'],
   learn:['怎样解题','提问','学到东西','课堂'],
   memory:['图书馆','书评','别人的人生','朋友'],
   network:['自然语言','实体节点','知识网络','知识与知识','知识图谱']
 };
 const active=name=>seenTerms.has(words.get(name));
 const anchor=(n,t)=>{
   const {cues:rows,offsets:starts}=data.get(n);
   const cue=rows.findIndex(r=>Math.floor(r[0]/1000)===t);
   assert.ok(cue>=0,n+' '+t+' 未定位到字幕');
   const par=starts.findLastIndex(i=>i<=cue);
   assert.ok(par>=0,n+' '+t+' 缺少所属段落');
   return {par,body:rows.slice(starts[par],starts[par+1]).map(r=>r[2]).join('')};
 };
 assert.deepEqual(PIE.exhibits.map(r=>r.id).sort(),Object.keys(keywords).sort());
 for(const tour of PIE.exhibits){
   assert.equal(tour.stops.length,keywords[tour.id].length);
   assert.ok(tour.title&&tour.prompt&&tour.lead&&active(tour.tag),tour.id);
   let prev=-Infinity;
   for(const [i,[n,t,title,caption,dest,label]] of tour.stops.entries()){
     const at=tour.id+' / '+title+' / '+n+' @ '+t;
     const e=episodes.get(n);
     assert.ok(e&&title&&caption&&dest&&label&&Number.isInteger(t)&&t>=0&&t<e.d,at);
     assert.ok(!seenStops.has(n+'@'+t),at+' 重复片段');
     seenStops.add(n+'@'+t);
     const time=Date.parse(e.date)/1000+t;
     assert.ok(time>prev,at+' 时间顺序异常');
     prev=time;
     const {body,par}=anchor(n,t);
     assert.ok(strip(body).includes(keywords[tour.id][i]),at+' 片段主题可能已变化');
     const target=new URL(dest,PIE.site),page=dest.split(/[?#]/)[0],key=decodeURIComponent(target.hash.slice(1));
     const hash=new URLSearchParams(target.hash.slice(1)),q=target.searchParams;
     assert.ok(fs.existsSync(path.join(__dirname,'..','site',page)),at+' 未找到目标页面 '+dest);
     galleries.add(page);
     switch(page){
       case 'quotes.html':
         assert.ok(PIE.lines.some(([id,ep,start])=>id===key&&ep===n&&start===t),at);
         break;
       case 'library.html':
         if(hash.has('book')){
           assert.ok(PIE.reading.notes.some(([id,ep])=>id===hash.get('book')&&String(ep)===n),at);
         }else{
           const route=PIE.reading.paths.find(r=>r[0]===hash.get('route'));
           assert.ok(route?.slice(4).some(([,ep,start])=>String(ep)===n&&anchor(n,start).par===par),at);
         }
         break;
       case 'map.html': {
         const place=q.get('place');
         const id=PIE.sky.terms.findIndex(([name,g])=>PIE.sky.groups[g]==='城市与区域'&&name.replace(/（[^）]*）$/,'')===place);
         assert.ok(PIE.journey.anchors[place]&&id>=0&&q.get('ep')===n&&q.get('t')===String(t),at);
         assert.ok(PIE.sky.parts[e.date.slice(0,4)][n].some(([start,...ids])=>start===t&&ids.includes(id)),at);
         break;
       }
       case 'soundprint.html':
         assert.ok((key==='ticket'&&q.get('ep')===n&&q.get('at')===String(t))||(key==='tides'&&active(q.get('left'))&&active(q.get('right'))),at);
         break;
       case 'lab.html':
         assert.match(key,/^0[1-8](&|$)/,at);
         if(/^0[46]/.test(key)||hash.has('word'))assert.ok(active(hash.get('word')),at);
         if(hash.has('ep'))assert.equal(hash.get('ep'),n,at);
         break;
       case 'stars.html':
         if(hash.has('term')){
           assert.ok(active(hash.get('term')),at);
         }else{
           const route=hash.has('tour')?PIE.exhibits.find(r=>r.id===hash.get('tour')):PIE.sky.trails[Number(hash.get('trail'))-1];
           const stop=route?.stops[Number(hash.get('step')||1)-1];
           assert.ok(stop&&stop[0]===n&&anchor(n,stop[1]).par===par,at);
         }
         break;
       default: assert.fail(at+' 未知目标 '+dest);
     }
   }
 }
 assert.equal(seenStops.size,22);
 assert.equal(galleries.size,6);
 console.log('Verified '+PIE.exhibits.length+' anniversary routes, '+seenStops.size+' timed stops and all '+galleries.size+' galleries');
}
