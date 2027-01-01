/* A listener's atlas. Each point leads to a timed paragraph, never to a
 * guessed home address. All rendering happens locally, including export. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=x=>String(x).padStart(2,'0');
const hms=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(':');
const fmt=(x,p,n)=>Math.abs(x).toFixed(2)+'°'+(x<0?n:p);
const coordinates=p=>fmt(p.lat,'N','S')+'  /  '+fmt(p.lon,'E','W');
const listening=h=>'listen.html?ep='+encodeURIComponent(h.e.n)+'&t='+h.t;
const round=(i,n)=>(i%n+n)%n;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const deg=Math.PI/180,pi=Math.PI;
const off=(w,h=w)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el;};
const userMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search);
let places,place,hit,globe,group='',mode='全部线索',page=0,year='',serial=0;
const per=6;
const curated=['足迹','记忆','阅读','观察','想象'];
const guide={
  足迹:'出差的站台、偶遇的书店或独自逛过的博物馆。节目里讲到的亲历行程。',
  记忆:'在这里读书、工作、生活过。跟着讲述者和节目中朋友们的回忆重访旧日。',
  阅读:'沿着一本书、一篇作品或一处藏书之所，进入城市。',
  观察:'节目谈到的新闻、历史、产业与生活。也有地名指向企业或产品的例子。',
  想象:'还未走过的路，待实现的计划，以及作品里虚构的地方。'
};
function indexPlaces(){
  const annotations=new Map(PIE.journey.stories.map(([name,ep,stamp,kind,text])=>{
    const t=stamp.split(':').reduce((sum,d)=>sum*60+Number(d),0);
    return [name+':'+ep+':'+t,{kind,text}];
  }));
  places=PIE.sky.active.filter(w=>PIE.sky.groups[w.group]==='城市与区域').map(w=>{
    const [roman,lat,lon]=PIE.journey.anchors[w.label]||['',null,null];
    const rows=w.hits.map(({e,t})=>({e,t,...annotations.get(w.label+':'+e.n+':'+t)}));
    const notes=rows.filter(r=>r.kind);
    return {w,roman,name:w.label,lat,lon,rows,notes};
  });
}
function world(list){
  // Rasterize coastlines once in a cylindrical texture. Project its visible
  // half back onto the disc, avoiding broken shorelines at the horizon.
  const W=2048,H=W/2,texture=off(W,H),ctx=texture.getContext('2d');
  ctx.fillStyle='#185867';ctx.fillRect(0,0,W,H);
  ctx.lineJoin='round';
  const land=new Path2D();
  for(const poly of PIE.land)for(const ring of poly){
    let x=0,y=0;
    for(let i=0;i<ring.length;i+=2){
      x+=ring[i];y+=ring[i+1];
      const u=(x+18000)*W/36000,v=(9000-y)*H/18000;
      if(i)land.lineTo(u,v);else land.moveTo(u,v);
    }
    land.closePath();
  }
  for(const [w,c] of [[13,'#38848780'],[7,'#68a59555'],[3,'#92c5ad88']]){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(land);
  }
  const grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#a2c4b1');grad.addColorStop(.22,'#82bba5');
  grad.addColorStop(.55,'#69a48a');grad.addColorStop(1,'#9cc5ac');
  ctx.fillStyle=grad;ctx.fill(land,'evenodd');
  ctx.strokeStyle='#d5dcac';ctx.lineWidth=1.25;ctx.stroke(land);
  ctx.save();ctx.clip(land,'evenodd');ctx.strokeStyle='#295f5744';ctx.lineWidth=.8;ctx.beginPath();
  for(let x=-H;x<W;x+=6){ctx.moveTo(x,0);ctx.lineTo(x+H,H);}
  ctx.stroke();ctx.restore();
  for(let a=0;a<=24;a++){
    const v=a*W/24;
    ctx.beginPath();ctx.lineWidth=.9;ctx.strokeStyle='#eddec253';ctx.moveTo(v,0);ctx.lineTo(v,H);
    if(a<=12){ctx.moveTo(0,v);ctx.lineTo(W,v);}
    ctx.stroke();
  }
  ctx.strokeStyle='#e1c38999';ctx.beginPath();ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();
  const pixels=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
  let cache,worldX=0,worldY=0,zoom=1;
  // Cache projected rows while turning east or west. A lower resolution
  // buffer during gestures keeps the full-detail still frame affordable.
  function globeImage(n,lat,lon,z){
    if(!cache||cache.n!==n||cache.lat!==lat||cache.z!==z){
      const src=off(n),g=src.getContext('2d'),image=g.createImageData(n,n);
      const indexes=new Int32Array(n*n).fill(-1),ca=Math.cos(lat*deg),sa=Math.sin(lat*deg);
      for(let y=0;y<n;y++){
        const v=(1-(2*y+1)/n)/z;
        for(let x=0;x<n;x++){
          const u=((2*x+1)/n-1)/z,zz=1-u*u-v*v;
          if(zz<0)continue;
          const r=Math.sqrt(zz);
          const row=clamp(Math.floor((.5-Math.asin(clamp(v*ca+r*sa,-1,1))/pi)*H),0,H-1);
          const col=Math.floor((.5+Math.atan2(u,r*ca-v*sa)/(2*pi))*W);
          indexes[y*n+x]=row*W+(col&(W-1));
        }
      }
      cache={n,z,lat,src,g,image,indexes,out:new Uint32Array(image.data.buffer)};
    }
    const {out,indexes,g,image,src}=cache,offset=Math.round(lon*W/360);
    for(let p=0;p<out.length;p++){
      const i=indexes[p];
      if(i>=0)out[p]=pixels[(i&-W)+((i+offset)&(W-1))];
    }
    g.putImageData(image,0,0);
    return src;
  }
  const canvas=$('earth'),c=canvas.getContext('2d');
  const xy=(p,lat,lon,z)=>{
    const b=p.lat*deg,a=lat*deg,u=(p.lon-lon)*deg;
    const x=Math.cos(b)*Math.sin(u),y=Math.sin(b)*Math.cos(a)-Math.cos(b)*Math.cos(u)*Math.sin(a);
    const t=Math.sin(b)*Math.sin(a)+Math.cos(b)*Math.cos(u)*Math.cos(a);
    return t>0&&z*z*(x*x+y*y)<1?{p,x:x*z,y:-y*z}:null;
  };
  function surface(g,cx,cy,r,lat,lon,z,n){
    g.save();g.translate(cx,cy);g.beginPath();g.arc(0,0,r,0,2*pi);g.clip();
    g.fillStyle='#185867';g.fillRect(-r,-r,2*r,2*r);
    g.drawImage(globeImage(n,lat,lon,z),-r,-r,2*r,2*r);
    const light=g.createRadialGradient(-.32*r,-.46*r,.05*r,-.18*r,-.3*r,1.31*r);
    light.addColorStop(0,'#edffcc21');light.addColorStop(.56,'#12393106');light.addColorStop(1,'#001721a9');
    g.fillStyle=light;g.fillRect(-r,-r,2*r,2*r);
    const edge=g.createRadialGradient(0,0,.68*r,0,0,r);
    edge.addColorStop(0,'#14222b00');edge.addColorStop(.92,'#001c2a3d');edge.addColorStop(1,'#66cdcb4d');
    g.fillStyle=edge;g.fillRect(-r,-r,2*r,2*r);g.restore();
  }
  let visible=[],running=0,drag=null;
  const R=279,unit=660;
  function dot(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();
  }
  function draw(moving=false){
    const size=Math.max(1,Math.round(canvas.clientWidth*Math.min(2,window.devicePixelRatio||1)));
    if(canvas.width!==size)canvas.width=canvas.height=size;
    c.setTransform(size/unit,0,0,size/unit,size/2,size/2);c.clearRect(-330,-330,660,660);
    dot(c,0,0,R+16,'#041e29a1');
    surface(c,0,0,R,worldY,worldX,zoom,moving?360:Math.min(1250,size));
    for(const [r,color,lw] of [[279,'#f0db9e',1.4],[285,'#eddbad82',.8],[297,'#ebce8538',1],[303,'#fff2bb70',.9]]){
      c.beginPath();c.arc(0,0,r,0,2*pi);c.strokeStyle=color;c.lineWidth=lw;c.stroke();
    }
    c.font='15px monospace';c.textAlign='center';c.textBaseline='middle';
    for(let i=0;i<180;i++){
      const a=i*2*deg,x=Math.sin(a),y=-Math.cos(a);
      const k=i%15===0?301:i%5===0?295:290;
      c.beginPath();c.moveTo(286*x,286*y);c.lineTo(k*x,k*y);c.strokeStyle=i%5===0?'#e6c681':'#e9d2a577';c.lineWidth=i%15===0?2:1;c.stroke();
      if(i%45===0){c.fillStyle='#efd39e';c.fillText('NESW'[i/45],318*x,318*y);}
    }
    visible=list.filter(p=>p.lat!==null).map(p=>xy(p,worldY,worldX,zoom)).filter(Boolean);
    for(const a of visible){
      a.x*=R;a.y*=R;
      if(a.p===place)continue;
      const amount=2.5+Math.min(3.3,Math.log2(a.p.w.eps.size)*.55);
      dot(c,a.x,a.y,amount+1.4,'#03373fab');dot(c,a.x,a.y,amount,'#fff6da');
    }
    const active=visible.find(a=>a.p===place);
    if(active){
      const {x,y}=active;
      dot(c,x,y,19,'#e367365c');dot(c,x,y,10,'#fff2c7');dot(c,x,y,7,'#f25c33');
      c.font='bold 19px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
      const w=c.measureText(place.name).width+32,X=clamp(x,-264+w/2,264-w/2);
      const Y=y<-210?y+60:y-60;
      c.beginPath();c.moveTo(x,y+(Y>y?10:-10));c.lineTo(X,Y);c.strokeStyle='#fff1cf';c.stroke();
      c.fillStyle='#07242de8';c.fillRect(X-w/2,Y-18,w,36);c.fillStyle='#fff5d9';c.fillText(place.name,X,Y);
    }
  }
  function move(lon,lat,z){
    cancelAnimationFrame(running);$('tooltip').hidden=true;
    const start=performance.now(),a=worldX,b=worldY,q=zoom,dx=round(lon-a+180,360)-180,dy=lat-b;
    function tick(now){
      const k=userMotion.matches?1:clamp((now-start)/610,0,1),v=k*k*(3-2*k);
      worldX=a+dx*v;worldY=b+dy*v;zoom=q+(z-q)*v;draw(k<1);
      if(k<1)running=requestAnimationFrame(tick);
    }
    running=requestAnimationFrame(tick);
  }
  function focus(first=false){
    if(!place||place.lat===null)return;
    if(first){worldX=place.lon;worldY=place.lat;draw();}
    else move(place.lon,place.lat,1);
  }
  function point(e){
    const box=canvas.getBoundingClientRect();
    return {x:(e.clientX-box.left)/box.width*unit-330,y:(e.clientY-box.top)/box.height*unit-330};
  }
  function nearest(x,y,limit=Infinity){
    let best=null;
    for(const spot of visible){
      const dist=Math.hypot(x-spot.x,y-spot.y);
      if(dist<limit){best=spot;limit=dist;}
    }
    return best;
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    cancelAnimationFrame(running);$('tooltip').hidden=true;
    const {x,y}=point(e);drag={x,y,a:worldX,b:worldY,id:e.pointerId,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    const {x,y}=point(e);
    if(!drag){
      if(e.pointerType!=='mouse')return;
      const a=nearest(x,y,14),tip=$('tooltip');
      tip.hidden=!a;canvas.style.cursor=a?'pointer':'grab';
      if(a){tip.style.left=(50+a.x/unit*100)+'%';tip.style.top=(50+a.y/unit*100)+'%';tip.textContent=a.p.name+' · '+a.p.w.eps.size+' 期';}
    }else if(e.pointerId===drag.id){
      if(!drag.moved&&Math.hypot(drag.x-x,drag.y-y)<6)return;
      drag.moved=true;worldX=drag.a-(x-drag.x)*.29/zoom;worldY=clamp(drag.b+(y-drag.y)*.24/zoom,-89,89);
      cancelAnimationFrame(running);running=requestAnimationFrame(()=>draw(true));
    }
  };
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    const tap=!drag.moved&&e.type==='pointerup';drag=null;cancelAnimationFrame(running);
    const {x,y}=point(e),a=tap&&nearest(x,y,23);
    if(a)selectPlace(a.p);else draw();
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
  canvas.onpointerleave=()=>$('tooltip').hidden=true;
  canvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','+','=','-','Enter','Home'].includes(e.key))return;
    e.preventDefault();cancelAnimationFrame(running);
    const step=15/zoom;
    switch(e.key){
      case 'ArrowRight':worldX+=step;break;
      case 'ArrowLeft':worldX-=step;break;
      case 'ArrowUp':worldY=clamp(worldY+step,-89,89);break;
      case 'ArrowDown':worldY=clamp(worldY-step,-89,89);break;
      case '+':case '=':$('in').click();return;
      case '-':$('out').click();return;
      case 'Home':focus();return;
      case 'Enter':{const a=nearest(0,0);if(a)selectPlace(a.p);return;}
    }
    draw();
  };
  $('in').onclick=()=>move(worldX,worldY,Math.min(8,zoom*2));
  $('out').onclick=()=>move(worldX,worldY,Math.max(1,zoom/2));
  $('center').onclick=()=>focus();
  new ResizeObserver(()=>draw()).observe(canvas);
  return {focus,surface};
}
function dir(){
  const q=$('search').value.trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'');
  const matching=places.map(p=>[p,group?p.notes.filter(h=>h.kind===group):p.rows]).filter(([p,rows])=>rows.length&&(p.w.name+p.roman).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'').includes(q));
  const total=new Set(matching.flatMap(([,a])=>a.map(h=>h.e))).size;
  $('cities').innerHTML=matching.map(([p,rows])=>'<button data-i="'+p.w.id+'"'+(p===place?' aria-current="true"':'')+'>'+esc(p.name)+'<span>'+new Set(rows.map(h=>h.e)).size+' 期</span></button>').join('')||'<p>没有找到对应地点。试试别的地名或切回全部。</p>';
  $('cityNote').textContent=(guide[group]||'全部按节目正文中的地名线索统计，地名可出现在书名、组织名或转写错误中。')+' 此处列出 '+matching.length+' 个地点、'+total+' 期节目。';
}
function updateURL(){
  const q=new URLSearchParams({place:place.name,ep:hit.e.n,t:hit.t});
  try{history.replaceState(null,'','?'+q+location.hash);}catch{/* Locally opened archives may restrict history changes. */}
}
function permalink(){
  const url=new URL('map.html',PIE.site);
  url.search=new URLSearchParams({place:place.name,ep:hit.e.n,t:hit.t});
  return url.href;
}
function notesFor(p){
  const a=group?p.notes.filter(h=>h.kind===group):[];
  return a.length?a:p.notes;
}
function selectPlace(p,h,first=false){
  place=p;
  if(group&&!p.notes.some(v=>v.kind===group))chooseFilter('');
  hit=h||notesFor(p)[0]||p.rows[0];
  year='';$('year').value='';
  mode='全部线索';page=Math.floor(place.rows.indexOf(hit)/per);
  $('place').textContent=p.name;
  $('latin').textContent=p.roman;
  $('coordinates').textContent=p.lat===null?'位置待补':coordinates(p);
  $('stats').textContent=p.w.eps.size+' 期提及　/　'+p.rows.length+' 段线索　/　'+p.notes.length+' 则导读　↓';
  $('heading').textContent=p.name+'的声音';
  $('skyLink').href='stars.html#term='+encodeURIComponent(p.w.name);
  $('post').disabled=p.lat===null;
  globe.focus(first);dir();detail();archive();
}
function detail(){
  const h=hit,e=h.e;
  $('earth').setAttribute('aria-label',place.name+'。方向键转动地球仪，加减键缩放，回车键选择正面最近的地点。下方另有可搜索的地名索引。');
  $('kind').textContent=h.kind?h.kind+'　·　编者导读':'地名线索　·　尚未校核';
  $('when').textContent=e.date;
  $('episode').textContent=PIE.label(e)+'　'+e.title;
  $('play').href=$('episode').href=listening(h);
  $('play').textContent='▷　读稿回听　'+hms(h.t);
  const a=steps();
  $('position').textContent=(a.indexOf(h)+1)+' / '+a.length;
  $('prev').disabled=$('next').disabled=a.length===1;
  $('caption').textContent=h.text||'正在加载字幕…';
  if(!h.text)snippet(place,h).then(v=>{if(hit===h)$('caption').textContent=v;});
  const links=[];
  if(place.name==='柏林')links.push(['library.html#route=berlin','柏林书架'],['quotes.html#berlin','金句馆']);
  if(place.name==='西安'||place.name==='上海'&&h.kind==='阅读')links.push(['library.html#route=library','图书馆书架']);
  links.push(['lab.html#04&word='+encodeURIComponent(place.w.name),'看历年变化']);
  $('related').innerHTML=links.map(([href,label])=>'<a href="'+href+'">'+label+' ↗</a>').join('');
  updateURL();
}
function steps(){
  const a=notesFor(place);
  return a.includes(hit)?a:place.rows;
}
function shift(n){
  const a=steps();
  if(a.length>1)selectPlace(place,a[round(a.indexOf(hit)+n,a.length)]);
}
function chooseFilter(kind){
  group=kind;
  for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.dataset.k===kind));
  dir();
}
async function snippet(p,h){
  const {e,t}=h;
  try{
    await PIE.load([e]);
    const pos=e.par.findIndex(i=>Math.floor(e.v[i][0]/1000)===t);
    if(pos<0)throw Error();
    const line=e.v.slice(e.par[pos],e.par[pos+1]).map(v=>v[2]).join('');
    const i=Math.max(0,...p.w.forms.map(f=>line.indexOf(f)));
    const start=Math.max(0,i-18),end=start+52;
    return (start?'…':'')+line.slice(start,end)+(line.length>end?'…':'');
  }catch{return '此处的字幕暂未载入，点「读稿回听」打开对应段落。';}
}
function archive(){
  const id=++serial;
  const rows=(mode==='全部线索'?place.rows:place.notes).filter(h=>!year||h.e.date.startsWith(year));
  const pages=Math.ceil(rows.length/per);page=clamp(page,0,Math.max(0,pages-1));
  for(const b of $('type').children)b.setAttribute('aria-pressed',String(b.textContent===mode));
  $('tally').textContent='共 '+new Set(rows.map(h=>h.e)).size+' 期、'+rows.length+' 个段落。未标导读的片段为字幕摘录，可能存在同名或转写偏差。';
  const view=rows.slice(page*per,(page+1)*per);
  $('passages').innerHTML=view.map((h,i)=>'<article'+(h===hit?' class="current"':'')+'><div><small>'+h.e.date+'　/　'+PIE.label(h.e)+'</small><b>'+esc(h.e.title)+'</b></div><p>'+(h.text?'<strong>'+h.kind+'　</strong>'+esc(h.text):'<span id="excerpt'+i+'">正在加载字幕…</span>')+'</p><aside><a class="play" href="'+esc(listening(h))+'">▷ '+hms(h.t)+'</a><button data-index="'+place.rows.indexOf(h)+'">选中此段 ↑</button></aside></article>').join('')||'<p>这一年还没有相应的记录。可以切换年份或查看全部线索。</p>';
  for(const [i,h] of view.entries())if(!h.text)snippet(place,h).then(s=>{if(id===serial)$('excerpt'+i).textContent=s;});
  $('page').textContent=(pages?page+1:0)+' / '+pages;
  $('more').disabled=page>=pages-1;$('back').disabled=page===0;
}
function postcard(){
  const p=place,h=hit;
  const cvs=off(1680,1040),c=cvs.getContext('2d');
  const ink='#123d43',sand='#f7edd5',coral='#b54b30',mono='monospace';
  const serif='"Songti SC","Noto Serif CJK SC",serif',sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function rect(x,y,w,k,col){c.fillStyle=col;c.fillRect(x,y,w,k);}
  function print(s,x,y,size,col,font=sans,weight=500,max=880){c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.fillText(s,x,y,max);}
  rect(0,0,1680,1040,sand);
  for(let i=-30;i<1700;i+=88){
    c.fillStyle=round(i+30,176)?ink:coral;
    for(const h of [0,1019]){
      c.beginPath();c.moveTo(i,h);c.lineTo(i+41,h);c.lineTo(i+20,h+21);c.lineTo(i-21,h+21);c.fill();
    }
  }
  rect(34,52,732,936,ink);
  print('THF    /    ATLAS     05',90,137,26,'#ffe7af',mono);
  print('乱弹人生地图',90,224,51,sand,serif,700);
  const cx=400,cy=555,r=285;
  globe.surface(c,cx,cy,r,p.lat,p.lon,1,680);
  for(let j=0;j<180;j++){
    const a=j*2*deg,x=Math.sin(a),y=Math.cos(a);
    c.beginPath();c.moveTo(cx+292*x,cy+292*y);c.lineTo(cx+(j%5?297:307)*x,cy+(j%5?297:307)*y);c.strokeStyle='#f3d497';c.lineWidth=1.6;c.stroke();
  }
  c.beginPath();c.arc(cx,cy,285,0,pi*2);c.strokeStyle=sand;c.lineWidth=2;c.stroke();
  c.beginPath();c.arc(cx,cy,14,0,pi*2);c.fillStyle='#ff5530';c.fill();c.strokeStyle=sand;c.lineWidth=5;c.stroke();
  c.textAlign='center';print(coordinates(p),400,936,28,sand,mono);c.textAlign='left';
  print('后互联网时代的乱弹',832,140,30,ink);
  print('P O S T C A R D',1284,140,26,coral,mono);
  rect(832,179,744,2,'#9fa391');
  print(p.name,827,324,99,ink,serif,700,680);
  print(p.roman.toUpperCase(),832,386,37,coral,mono,500,728);
  print(h.kind?h.kind+'　/　编者导读':'地名线索　/　待核对',832,470,28,ink);
  let s=h.text||('这期节目里也出现了“'+p.name+'”的文字线索。扫码从原段开始听。');
  c.font='500 38px '+serif;
  let line='',row=0;
  for(const ch of s){
    if(c.measureText(line+ch).width>728&&!/^[，。、？；！]$/.test(ch)){
      print(line,832,548+row*58,38,ink,serif);line='';row++;
    }
    line+=ch;
  }
  print(line,832,548+row*58,38,ink,serif);
  rect(832,714,744,2,'#9fa391');
  print(h.e.date+'  /  '+PIE.label(h.e),832,785,28,ink,sans);
  print(h.e.title,832,852,35,ink,serif,700,495);
  print('扫码回听  '+hms(h.t),832,923,28,coral,sans);
  const qr=PIE.art.qr(PIE.site+listening(h));
  rect(1370,748,205,205,'#fff');
  qr.forEach((row,j)=>row.forEach((on,i)=>{if(on)rect(1390+i*5,768+j*5,5,5,'#061d20');}));
  const old=$('paper').src;
  if(old.startsWith('blob:'))URL.revokeObjectURL(old);
  $('paper').alt='乱弹明信片 · '+p.name+' · '+PIE.label(h.e)+' '+s;
  $('save').download='乱弹明信片-'+p.name+'-'+h.e.n+'-'+h.t+'.png';
  const ready=src=>{
    $('paper').src=$('save').href=src;
    if(!$('studio').open)$('studio').showModal();
    $('post').disabled=false;
  };
  $('post').disabled=true;
  if(cvs.toBlob)cvs.toBlob(blob=>ready(blob?URL.createObjectURL(blob):cvs.toDataURL()),'image/png');
  else ready(cvs.toDataURL());
}
function events(){
  const listeners=places.flatMap(p=>p.rows);
  $('counts').textContent='从 '+new Set(listeners.map(h=>h.e)).size+' 期节目中，找到 '+places.length+' 个城市与区域的文字线索。挑一种方式，读一读 '+places.reduce((s,p)=>s+p.notes.length,0)+' 则编者导读。';
  $('filters').innerHTML=['',...curated].map(k=>'<button data-k="'+k+'">'+(k||'全部')+'</button>').join('');
  $('filters').onclick=e=>{if(e.target.dataset.k!==undefined)chooseFilter(e.target.dataset.k);};
  $('search').oninput=dir;
  $('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('cities').querySelector('button')?.click();};
  $('cities').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    selectPlace(places.find(p=>p.w.id===Number(b.dataset.i)));$('atlas').scrollIntoView();
  };
  $('year').innerHTML='<option value="">全部年份</option>'+PIE.sky.years.map(y=>'<option>'+y+'</option>').join('');
  $('year').onchange=e=>{year=e.target.value;page=0;archive();};
  $('type').innerHTML='<button>全部线索</button><button>只读导读</button>';
  $('type').onclick=e=>{if(e.target.tagName==='BUTTON'){mode=e.target.textContent;page=0;archive();}};
  $('passages').onclick=e=>{
    const i=e.target.dataset.index;if(i===undefined)return;
    hit=place.rows[+i];detail();archive();$('atlas').scrollIntoView();
  };
  $('more').onclick=()=>{page++;archive();$('archive').scrollIntoView();};
  $('back').onclick=()=>{page--;archive();$('archive').scrollIntoView();};
  $('lucky').onclick=()=>{
    const options=places.filter(p=>p!==place&&p.lat!==null&&(!group||p.notes.some(h=>h.kind===group)));
    if(options.length)selectPlace(options[Math.floor(Math.random()*options.length)]);
  };
  $('post').onclick=postcard;
  $('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.querySelector('.exit').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  }
  let timer;
  for(const b of document.querySelectorAll('[data-copy]'))b.onclick=async()=>{
    const url=permalink();
    try{
      await navigator.clipboard.writeText(url);
      clearTimeout(timer);
      if(b.closest('dialog')){b.textContent='已复制地图链接';timer=setTimeout(()=>{b.textContent='复制本段地图链接 ↗';},2000);}
      else{$('toast').textContent='已复制当前地图链接';$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2200);}
    }catch{$('copyUrl').value=url;$('copy').showModal();$('copyUrl').select();}
  };
}
async function start(){
  await PIE.sky.initialize();
  indexPlaces();
  const requested=params.get('place')||'柏林';
  const p=places.find(p=>p.name===requested||p.w.name===requested||p.roman.toLowerCase()===requested.toLowerCase())||places.find(p=>p.name==='柏林')||places[0];
  const h=p.rows.find(h=>h.e.n===params.get('ep')&&(!params.has('t')||h.t===Number(params.get('t'))));
  $('journey').hidden=false;$('loading').hidden=true;
  globe=world(places);events();chooseFilter('');selectPlace(p,h,true);
  const section=location.hash.slice(1);
  if(['atlas','archive','register'].includes(section))requestAnimationFrame(()=>$(section).scrollIntoView());
}
start().catch(err=>{
  console.error(err);$('journey').hidden=true;$('loading').hidden=false;
  $('loading').innerHTML='地图暂时没能展开，请<a href="map.html">重新载入</a>或<a href="index.html">返回首页</a>。';
});
})();
