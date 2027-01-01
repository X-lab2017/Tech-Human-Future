/* Run with node tests/picks.cjs. Offline DOM, storage and clipboard doubles.
 * Each visitor gets a fresh JS realm so shared lists cannot read local picks. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..','site',p),'utf8');
const html=read('quotes.html'),community=read('community.html');
assert.match(read('index.html'),/href="quotes\.html#wall"/);
assert.match(html,/href="community\.html#vote"/);
assert.match(community,/id="vote"[^>]*href="https:\/\/github\.com\/X-lab2017\/Tech-Human-Future\/issues\?/);
assert.match(community,/href="quotes\.html#wall"/);
const scripts=Array.from(html.matchAll(/src="(assets\/[\w-]+\.js)/g),m=>m[1]);
const pickKey='thf.cards.picks',keepKey='thf.cards.v1';
const stamp=t=>new Date(t*1000).toISOString().slice(11,19);

function element(){
  return {
    value:'',options:[],add(o){this.options.push(o.value)},scrollIntoView(){this.scrolled=true},
    setAttribute(k,v){this[k]=String(v)},removeAttribute(k){delete this[k]},
    click(dataset={},textContent=''){
      const target={dataset,tagName:'BUTTON',textContent,closest:()=>target};
      return this.onclick({target});
    }
  };
}
function visit(hash='#wall',store=new Map()){
  const ui=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>[m[1],element()]));
  const events={},location={hash},clipboard=[],manual=[],qr=[],blobs=[];
  const pen={beginPath(){},ellipse(){},stroke(){},strokeRect(){},fillRect(){},fillText(){},measureText:s=>({width:s.length*80})};
  const canvas={getContext:()=>pen,toBlob(cb,type){
    assert.equal(this.width,1200);assert.equal(this.height,1440);
    assert.equal(type,'image/png');blobs.push(cb);
  }};
  const win={
    location,TextEncoder,history:{replaceState(a,b,value){location.hash=value}},
    URL:{createObjectURL:b=>'blob:'+b,revokeObjectURL(){}},
    document:{getElementById:id=>ui[id],createElement:type=>{assert.equal(type,'canvas');return canvas}},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    navigator:{clipboard:{writeText:async s=>clipboard.push(s)}},
    Option:class{constructor(text,value){this.value=value}},
    prompt:(label,text)=>manual.push(text),setTimeout(){},clearTimeout(){},scrollTo(){},
    addEventListener:(type,fn)=>events[type]=fn
  };
  const ctx=vm.createContext(Object.assign(win,{window:win}));
  for(const file of scripts){
    if(file==='assets/museum.js')continue;
    vm.runInContext(read(file),ctx,{filename:file});
    if(file==='assets/sound-art.js'){
      const encode=win.PIE.art.qr;
      win.PIE.art.qr=text=>{qr.push(text);return encode(text)};
    }
  }
  const pie=win.PIE,rows=Array.from(pie.lines);
  const ids=el=>Array.from(el.innerHTML.matchAll(/data-id="([^"]+)"/g),m=>m[1]);
  const cards=()=>ids(ui.cards),picks=()=>ids(ui.picks);
  const search=s=>{ui.search.value=s;ui.search.oninput()};
  const year=s=>{ui.when.value=s;ui.when.onchange()};
  const route=s=>{location.hash=s;events.hashchange()};
  const filter=name=>ui.filters.click({},name);
  return {ui,win,rows,pie,clipboard,manual,qr,blobs,cards,picks,search,year,route,filter};
}

async function run(){
  const store=new Map();
  const p=visit('#wall',store),{ui,rows,pie,year,filter,search,cards,picks,route}=p;
  const date=q=>pie.byId.get(q[1]).date;
  const sorted=rows.slice().sort((a,b)=>date(b).localeCompare(date(a)));
  const all=sorted.map(q=>q[0]);
  const latest=rows.find(q=>q[1]==='245');
  assert.ok(latest);assert.equal(latest[2],5655);
  assert.ok(ui.wall.scrolled);
  assert.ok(ui.size.textContent.includes(rows.length+' 句话'));
  assert.deepEqual(ui.when.options,[...new Set(sorted.map(q=>date(q).slice(0,4)))]);
  assert.deepEqual(cards(),all.slice(0,18));
  for(let count=36;count<rows.length+18;count+=18){
    assert.equal(ui.more.hidden,false);
    ui.more.click();assert.deepEqual(cards(),all.slice(0,count));
  }
  assert.equal(ui.more.hidden,true);
  assert.deepEqual(cards(),all);
  assert.deepEqual(Array.from(ui.cards.innerHTML.matchAll(/href="(listen\.html[^"]+)"/g),m=>m[1]),
    sorted.map(([,n,t])=>'listen.html?ep='+n+'&t='+t));
  assert.deepEqual(Array.from(ui.cards.innerHTML.matchAll(/data-quote="(\d+)"/g),m=>rows[+m[1]][0]),all);
  year('2026');filter('教育');search('  兴趣 ');
  assert.deepEqual(cards(),sorted.filter(q=>date(q).startsWith('2026')&&q[3]==='教育'&&
    (q[4]+q[5]+pie.byId.get(q[1]).full+q[6]).includes('兴趣')).map(q=>q[0]));
  assert.ok(cards().includes(latest[0]));
  year('2024');search('245');
  assert.deepEqual(cards(),[]);assert.match(ui.cards.innerHTML,/没有找到/);
  year('');filter('全部');assert.deepEqual(cards(),[latest[0]]);
  ui.cards.click({quote:String(rows.indexOf(latest))});
  assert.equal(p.win.location.hash,'#'+latest[0]+'&style=0');
  assert.match(ui.contextTitle.textContent,/245/);
  assert.match(ui.print.alt,/01:34:15/);
  search('deepSEEK');assert.ok(cards().includes('l-dishes'));
  for(const query of ['x06','X06','sp1','20']){
    search(query);
    const expected=sorted.filter(q=>q[1]===query.toUpperCase()).map(q=>q[0]);
    assert.ok(expected.length>0);assert.deepEqual(cards(),expected,query);
  }
  search('');assert.deepEqual(cards(),all.slice(0,18));

  // Check both nomination routes and the actual QR destination for every card.
  for(const [id,n,t,,line,context,term,target] of rows){
    route('#'+id);
    const play='listen.html?ep='+n+'&t='+t;
    const propose='community.html?ep='+n+'&t='+t+'&quote='+id;
    assert.equal(ui.recommend.href,propose);
    assert.equal(ui.fix.href,propose+'&mode=fix');
    assert.equal(ui.context.textContent,context);
    assert.ok(ui.print.alt.includes(line));
    assert.ok(ui.near.innerHTML.includes('href="'+play+'"'));
    assert.ok(ui.near.innerHTML.includes('stars.html#term='+encodeURIComponent(term)));
    if(target)assert.ok(ui.near.innerHTML.includes('href="'+target+'"'));
    assert.equal(p.qr.at(-1),pie.site+play);
  }
  route('#'+latest[0]);
  ui.formats.click({style:'2'});
  // Delayed encoding from the previous style must not overwrite the new card.
  p.blobs.at(-1)('current');p.blobs.at(-2)('stale');
  assert.equal(ui.download.href,'blob:current');
  assert.equal(ui.download.download,'乱弹金句馆-245-013415.png');
  await ui.copy.click();
  assert.equal(p.clipboard.at(-1),pie.site+'quotes.html#'+latest[0]+'&style=2');

  ui.pin.click();filter('已收藏');assert.deepEqual(cards(),[latest[0]]);
  assert.equal(ui.pin['aria-pressed'],'true');
  const again=visit('#'+latest[0],store);
  again.filter('已收藏');assert.deepEqual(again.cards(),[latest[0]]);
  again.ui.pin.click();assert.deepEqual(again.cards(),[]);
  assert.deepEqual(JSON.parse(store.get(keepKey)),[]);
  filter('全部');
  const [one,two,three,four]=all;
  for(const id of [two,one,three])ui.cards.click({id});
  assert.deepEqual(picks(),[two,one,three]);
  assert.equal(ui.selected.hidden,false);assert.match(ui.pickedCount.textContent,/3 \/ 3/);
  ui.cards.click({id:four});
  assert.match(ui.msg.textContent,/三句/);
  assert.deepEqual(JSON.parse(store.get(pickKey)),[two,one,three]);
  ui.picks.click({id:one});ui.cards.click({id:four});
  const chosen=[two,three,four];
  assert.deepEqual(visit('#wall',store).picks(),chosen);
  const overflow=new Map([[pickKey,JSON.stringify([...chosen,one])]]);
  assert.deepEqual(visit('#wall',overflow).picks(),chosen);
  year('2022');assert.deepEqual(picks(),chosen);
  await ui.copyPicks.click();
  const shared=p.clipboard.at(-1),parts=shared.split('\n');
  assert.equal(parts.length,5);
  chosen.forEach((id,i)=>{
    const [,n,t,,line]=rows.find(q=>q[0]===id);
    assert.ok(parts[i+1].includes(line));
    assert.ok(parts[i+1].includes(pie.label(pie.byId.get(n))+' '+stamp(t)));
  });
  const url=parts.at(-1);
  assert.equal(url,pie.site+'quotes.html#pick='+chosen.join(','));
  p.win.navigator.clipboard=undefined;await ui.copyPicks.click();
  assert.deepEqual(p.manual,[shared]);

  const local=new Map([[pickKey,JSON.stringify(['missing',one,one])],[keepKey,JSON.stringify([two])]]);
  const guest=visit(new URL(url).hash,local);
  assert.deepEqual(guest.cards(),chosen);
  assert.deepEqual(guest.picks(),[one]);
  assert.equal(guest.ui.incoming.hidden,false);
  assert.ok(guest.ui.wall.scrolled);
  assert.equal(guest.clipboard.length,0);
  guest.filter('已收藏');assert.deepEqual(guest.cards(),[two]);
  guest.ui.resetWall.click();
  assert.deepEqual(guest.cards(),all.slice(0,18));
  assert.equal(guest.win.location.hash,'#wall');
  assert.equal(guest.ui.incoming.hidden,true);
  const messy='#pick='+['missing',three,three,two,four,one].join(',');
  guest.route(messy);assert.deepEqual(guest.cards(),[three,two,four]);
  for(const hash of ['#wall','#pick=unknown']){
    guest.route(messy);guest.route(hash);
    assert.equal(guest.ui.incoming.hidden,true,'旧片单不应残留在 '+hash);
    assert.deepEqual(guest.cards(),all.slice(0,18));
    assert.deepEqual(guest.picks(),[one]);
  }
  guest.ui.picks.click({id:one});assert.ok(guest.ui.selected.hidden);
  const deny=()=>{throw new Error('Storage disabled')};
  const privatePage=visit('#wall',{get:deny,set:deny});
  privatePage.ui.cards.click({id:one});assert.deepEqual(privatePage.picks(),[one]);
  privatePage.ui.pin.click();assert.equal(privatePage.ui.pin['aria-pressed'],'true');
  console.log('Verified '+rows.length+' quote routes, filters, bookmarks, picks and shared lists.');
}
run().catch(err=>{console.error(err);process.exitCode=1});
