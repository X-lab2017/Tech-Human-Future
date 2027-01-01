(() => {
'use strict';
const $=id=>document.getElementById(id), html=(id,s)=>{$(id).innerHTML=s;};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>n.toLocaleString('zh-CN'), one=n=>n.toFixed(1);
const {sum,pad,clock,days,median}=PIE.prints;
const {colors,years:yearInk,ticket}=PIE.art;
const ink='#0c3939',rust='#d64b29',teal='#00796f',gray='#657872',grid='#d6dbce';
const wrap=(i,len)=>(i%len+len)%len;
const between=(n,a,b)=>Math.max(a,Math.min(b,n));
const pick=(a,avoid)=>{const b=a.filter(v=>v!==avoid);return b.length?b[Math.floor(Math.random()*b.length)]:a[0];};
const query=new URLSearchParams(location.search);
const sound=(s,t=0)=>'listen.html?ep='+encodeURIComponent(s.e.n)+'&t='+t;
const play=(s,t=0,msg='读稿回听')=>'<a class="play" href="'+esc(sound(s,t))+'">▷　'+msg+'　'+clock(t)+'</a>';
const atlas=w=>'<a class="inlineLink" href="lab.html#04&amp;word='+encodeURIComponent(w.name)+'">按季度看趋势 ↗</a>'+
  (w.group===11?'<a class="inlineLink" href="map.html?place='+encodeURIComponent(w.label)+'">去人生地图 ↗</a>':'')+
  (w.group===9||w.name==='柏林'?'<a class="inlineLink" href="library.html#book='+encodeURIComponent(w.name)+'">去书房 ↗</a>':'')+
  '<a class="inlineLink" href="stars.html#term='+encodeURIComponent(w.name)+'">在星图中看「'+esc(w.label)+'」↗</a>';
const text=(x,y,val,size=13,fill=gray,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" text-anchor="'+anchor+'">'+esc(val)+'</text>';
const line=(x,y,u,v,stroke,width=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const svg=(w,h,content,alt)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(alt)+'" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
function segment(id,labels,chosen,change){
  const root=$(id);
  root.innerHTML=labels.map((l,i)=>'<button data-idx="'+i+'" aria-pressed="'+(chosen===i)+'">'+l+'</button>').join('');
  root.onclick=ev=>{
    const b=ev.target.closest('button');if(!b)return;
    for(const n of root.children)n.setAttribute('aria-pressed',String(n===b));
    change(+b.dataset.idx);
  };
}
const info=(s,t=0,small='')=>'<div class="epLabel"><small>'+esc(s.e.date)+'　/　'+PIE.label(s.e)+(small?'　/　'+esc(small):'')+'</small><b>'+esc(s.e.title)+'</b></div>'+play(s,t);
function browse(id,list,describe,selected=0){
  const root=$(id);
  if(!list.length){root.textContent='按当前条件，没有找到可回听的段落。';return;}
  let index=selected;
  root.innerHTML='<div class="switch"><button data-shift="-1" aria-label="上一条">‹</button><span></span><button data-shift="1" aria-label="下一条">›</button></div><div class="browseInfo"></div>';
  function draw(){
    root.querySelector('span').textContent=(index+1)+' / '+list.length;
    root.querySelector('.browseInfo').innerHTML=describe(list[index]);
  }
  root.onclick=ev=>{const b=ev.target.closest('[data-shift]');if(b){index=wrap(index+Number(b.dataset.shift),list.length);draw();}};
  draw();
}
let P,D,Y,T,album,regular=true,termA,termB,third,metric=0,win=180,compareYear;
let pairA,pairB,rare,range=0,rareVersion=0,ticketShow,calendarShow,titleShow;
let lineSelection={},pairSelection={},fabricSelection={},speedIndex=between(parseInt(query.get('speed'),10)||0,0,3);
const usable=name=>{const w=P.byName.get(name);return w?.hits.length?w:null;};
const find=(key,other)=>usable(query.get(key))||usable(other)||P.active[0];
const yearColor=i=>yearInk[i%yearInk.length];
let hideToast;
function msg(v){
  clearTimeout(hideToast);$('toast').textContent=v;$('toast').hidden=false;
  hideToast=setTimeout(()=>$('toast').hidden=true,2600);
}
function hero(){
  $('dates').textContent=Y[0]+' — '+Y.at(-1);
  const speed=i=>{
    speedIndex=i;
    const [d,h,m]=days(T.duration/[1,1.25,1.5,2][i]);
    html('timeValue','<b>'+d+'</b> 天 <b>'+pad(h)+'</b> 小时 <b>'+pad(m)+'</b> 分');
  };
  segment('speed',['1×','1.25×','1.5×','2×'],speedIndex,speed);speed(speedIndex);
  $('hrs').textContent='原速约 '+one(T.duration/3600)+' 小时';
  html('summary',[[D.length,'期节目'],[number(T.pars),'个正文段落'],[Number((T.han/10000).toFixed(2)),'万汉字']].map(([n,cap])=>'<div><b>'+n+'</b><small>'+cap+'</small></div>').join(''));
  const tau=2*Math.PI,N=D.length,root=$('vinyl'),max=Math.max(...D.map(s=>s.duration));
  const xy=(i,r)=>[330+r*Math.sin(tau*i/N),330-r*Math.cos(tau*i/N)];
  const ray=(i,r,end,color,w)=>line(...xy(i,r),...xy(i,end),color,w);
  const arc=(i,j,r,color,w)=>{
    const a=xy(i,r),b=xy(j,r);
    return '<path d="M '+a.join(' ')+' A '+r+' '+r+' 0 '+(j-i>N/2?1:0)+' 1 '+b.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+w+'"/>';
  };
  let v='<defs><radialGradient id="disc" cx="38%" cy="21%" r="85%"><stop stop-color="#20474a"/><stop offset=".65" stop-color="#102f32"/><stop offset="1" stop-color="#071e22"/></radialGradient></defs>';
  for(const r of [126,157,195,233,271,288])v+='<circle cx="330" cy="330" r="'+r+'" stroke="#b8c6b8" fill="none" stroke-width=".75" stroke-dasharray="'+(r===288?'1 0':'2 4')+'"/>';
  for(let i=0;i<N;i++){
    const s=D[i],col=yearColor(Y.indexOf(s.year));
    const len=139*s.duration/max;
    v+=ray(i,130,130+len,col,3.0);
    v+=ray(i,131+len,132+len,col,3.2);
    v+=ray(i,281,i%5===0?290:285,i%5===0?ink:'#758d82',i%5===0?1.25:.8);
  }
  let j=0;
  for(const [yi,y] of P.yearsData.entries()){
    const k=j+y.list.length,col=yearColor(yi);
    v+=arc(j-.32,k-.7,119,col,5)+arc(j-.32,k-.7,274,col,1.7);
    v+=ray(j-.5,115,297,ink,1);
    const [x,r]=xy((j+k-1)/2,311);
    v+=text(x,r+6,y.year,17,col);
    j=k;
  }
  v+=circle(330,330,110,'url(#disc)');
  for(let t=70;t<=106;t+=4)v+='<circle cx="330" cy="330" r="'+t+'" stroke="#bdd5bd" opacity=".17" stroke-width=".7" fill="none"/>';
  v+='<g id="hand"></g>';
  root.innerHTML=svg(660,660,v,'每一期的时长，按日期顺时针排列');
  root.setAttribute('aria-valuemin','1');root.setAttribute('aria-valuemax',N);
  function select(i){
    album=D[wrap(i,N)];
    const e=album.e,k=album.i,date=e.date.replaceAll('-','.');
    root.setAttribute('aria-valuenow',k+1);root.setAttribute('aria-valuetext',PIE.label(e)+' '+e.title);
    html('hand',ray(k,110,292,ink,3.8)+circle(...xy(k,290),8,ink)+circle(...xy(k,290),3,'#fcf9ee'));
    html('label','<small>'+date+'</small><b>'+PIE.label(e)+'</b><span>'+clock(e.d)+'</span><i></i>');
    $('album').textContent=e.title+'　↗';$('album').href=sound(album);
  }
  function pointer(ev){
    const box=root.getBoundingClientRect();
    const x=ev.clientX-box.left-box.width/2,y=ev.clientY-box.top-box.height/2,r=Math.hypot(x,y)/box.width;
    if(r>.158&&r<.49)select(Math.round(Math.atan2(x,-y)/tau*N));
  }
  root.onpointerdown=e=>{root.setPointerCapture(e.pointerId);pointer(e);};
  root.onpointermove=e=>{if(root.hasPointerCapture(e.pointerId))pointer(e);};
  root.onkeydown=e=>{
    const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,Home:-album.i,End:N-1-album.i};
    if(e.key in delta){e.preventDefault();select(album.i+delta[e.key]);}
    else if(e.key==='Enter')$('album').click();
  };
  for(const b of document.querySelectorAll('[data-spin]'))b.onclick=()=>select(album.i+Number(b.dataset.spin));
  select((P.byEp.get(query.get('disc'))||P.byEp.get('44')||D.at(-1)).i);
}
function rhythm(){
  const batches=P.yearsData.map(y=>regular?y.regular:y.list), labels=['一','二','三','四','五','六','日'];
  const calendar=batches.map(a=>labels.map((v,i)=>a.filter(s=>s.dow===i)));
  const count=a=>a.filter(s=>s.duration>=7200).length;
  const first=batches[0],last=batches.at(-1), mode=regular?'正片':'节目';
  html('calendarIntro',Y[0]+' 年，'+first.length+' 期'+mode+'里有 <strong>'+calendar[0][0].length+' 期在周一发布</strong>。'+Y.at(-1)+' 年，'+last.length+' 期'+mode+'里有 <strong>'+last.filter(s=>s.dow>=5).length+' 期在周末发布</strong>。两小时以上的长谈，也从 '+count(first)+' 期变成了 '+count(last)+' 期。');
  const max=Math.max(1,...calendar.flat().map(a=>a.length)),titles=['',...labels.map(s=>'周'+s)];
  html('days',titles.map(t=>'<span>'+t+'</span>').join('')+calendar.map((cells,j)=>'<b>'+Y[j]+'</b>'+cells.map((a,i)=>{
    const n=a.length;
    return '<button data-day="'+j+'-'+i+'" aria-label="'+Y[j]+' 年周'+labels[i]+'发布 '+n+' 期" '+(!n?'disabled':'')+' style="background:rgba(0,112,103,'+(.028+.94*n/max)+');color:'+(n/max>.6?'#fff':ink)+'">'+(n||'·')+'</button>';
  }).join('')).join(''));
  const maxD=Math.max(150,Math.ceil(Math.max(...D.map(s=>s.duration))/1800)*30);
  const width=520, step=56, h=step*Y.length+39, x=t=>52+394*t/(maxD*60);
  let v='';
  for(let m=0;m<=maxD;m+=30)v+=text(x(m*60),16,m,12)+line(x(m*60),30,x(m*60),h-7,grid,.8);
  v+=text(517,16,'分钟',12,gray,'end');
  const points=[];
  batches.forEach((a,j)=>{
    const y=57+step*j;
    v+=text(0,y+5,Y[j],13,ink,'start')+line(51,y,448,y,grid,.7);
    if(!a.length)return;
    const mid=median(a.map(s=>s.duration));
    const levels=[];
    for(const s of a.slice().sort((a,b)=>a.duration-b.duration)){
      const xx=x(s.duration);
      let k=0;
      while(levels[k]!==undefined&&xx-levels[k]<7.4)k++;
      levels[k]=xx;
      points.push({s,x:xx,y,k,j});
    }
    const top=Math.max(1,levels.length-1);
    for(const p of points.filter(p=>p.j===j)){
      p.y+=(p.k%2?1:-1)*Math.ceil(p.k/2)*Math.min(6.9,21/Math.ceil(top/2));
      v+='<circle data-show="'+p.s.i+'" cx="'+p.x+'" cy="'+p.y+'" r="3.4" fill="'+yearColor(j)+'" stroke="#f9f7f0" stroke-width=".75"><title>'+esc(p.s.e.title)+' · '+clock(p.s.duration)+'</title></circle>';
    }
    v+=line(x(mid),y-23,x(mid),y+23,ink,1.6)+text(517,y+5,one(mid/60),15,ink,'end');
  });
  html('swarm',svg(width,h,v,'各年度单期时长分布与中位数'));
  function select(s){
    const key=Y.indexOf(s.year)+'-'+s.dow;
    const a=calendar[Y.indexOf(s.year)][s.dow];
    for(const el of $('days').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.dataset.day===key));
    browse('dayEpisode',a,item=>{
      calendarShow=item;
      $('swarm').querySelector('[data-selected]')?.removeAttribute('data-selected');
      $('swarm').querySelector('[data-show="'+item.i+'"]')?.setAttribute('data-selected','');
      return info(item,0,'周'+labels[item.dow]+'　·　'+clock(item.duration));
    },a.indexOf(s));
  }
  $('days').onclick=e=>{
    const b=e.target.closest('[data-day]');if(!b)return;
    const [j,i]=b.dataset.day.split('-');select(calendar[j][i][0]);
  };
  $('swarm').onclick=e=>{
    const b=e.target.closest('[data-show]');if(b)select(D[b.dataset.show]);
  };
  const suggested=calendarShow||P.byEp.get(query.get('dayEp'));
  select(suggested&&(!regular||suggested.regular)?suggested:batches.flat().reduce((a,b)=>a.duration>b.duration?a:b));
}
// The horizontal axis is in release order. Fixed-width columns keep exceptional
// episodes visible on small screens without losing touch precision.
function weave(){
  const canvas=$('tapestry'),loom=$('loom');
  let relative=query.get('scale')==='relative',index=P.groups.indexOf(query.get('category')),layer;
  let col=(P.byEp.get(query.get('column'))||P.byEp.get('44')||D[0]).i;
  let row=query.has('row')?parseInt(query.get('row'),10)||0:15;
  function locate(scroll=false){
    const bins=layer.columns[col];
    row=between(row,0,bins.length-1);
    while(!bins[row]&&row>0)row--;
    const block=bins[row],s=D[col];
    fabricSelection={column:s.e.n,row,scale:relative?'relative':'time'};
    if(index>=0)fabricSelection.category=P.groups[index];
    const x=(col+.5)/D.length*100,y=(row+.5)/layer.size*100;
    $('vx').style.left=$('lens').style.left=x+'%';
    $('vy').style.top=$('lens').style.top=y+'%';
    if(scroll)$('pan').scrollLeft=x*canvas.clientWidth/100-$('pan').clientWidth/2;
    const {t,ordered}=P.cellInfo(block,index);
    const detail=ordered.slice(0,5).map(([w])=>esc(w.label)).join('　·　')||'这一格没有匹配词条';
    html('weaveInfo','<div class="epLabel"><small>'+PIE.label(s.e)+'　/　'+esc(s.e.title)+'　/　'+(relative?row*2+'%–'+(row+1)*2+'%':clock(block.start)+' 起')+'</small><b>'+detail+'</b></div>'+play(s,t,ordered.length?'回到这一段':'从此处听'));
  }
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=w*d;canvas.height=h*d;
    const c=canvas.getContext('2d');c.scale(d,d);
    const dx=w/D.length,dy=h/layer.size;
    layer.columns.forEach((column,i)=>column.forEach((b,j)=>{
      if(!b)return;
      const g=index<0?b.dominant:index,n=g<0?0:b.counts[g];
      c.fillStyle=n?colors[g]:'#365152';
      c.globalAlpha=n?Math.min(1,.63+Math.sqrt(n)*.12):.42;
      c.fillRect(dx*i,dy*j,Math.max(1,dx-.75),dy-1.15);
    }));
    c.globalAlpha=1;
    const ticks=relative?[0,10,20,30,40,50]:Array.from({length:Math.ceil(layer.size/10)},(_,j)=>j*10);
    html('ordinates',ticks.map(t=>'<span style="top:'+t/layer.size*100+'%">'+(relative?t*2+'%':t*3+'′')+'</span>').join(''));
    html('era',P.yearsData.map(y=>'<span style="width:'+y.list.length/D.length*100+'%">'+y.year+'</span>').join(''));
  }
  function redraw(){
    layer=P.fabric(relative);
    $('fabricLead').textContent='从左到右是 '+D.length+' 期节目，从上到下是每一期从开场到结束。'+(relative?'将每一期等分为 50 格。':'每格三分钟。')+'颜色取这一格内匹配最多的类别，越亮表示这一类命中的词条与段落组合越多。';
    paint();locate(true);
  }
  segment('scale',['实际时长','按进度对齐'],Number(relative),i=>{
    const t=layer.columns[col][row].start;relative=!!i;
    row=Math.floor(relative?t*50/D[col].duration:t/180);redraw();
  });
  html('palette',['全部',...P.groups].map((g,j)=>'<button data-filter="'+(j-1)+'" aria-pressed="'+(j-1===index)+'">'+(j?'<i style="background:'+colors[j-1]+'"></i>':'')+esc(g)+'</button>').join(''));
  $('palette').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    index=+b.dataset.filter;
    for(const el of $('palette').children)el.setAttribute('aria-pressed',String(el===b));
    if(index>=0&&!layer.columns[col][row]?.counts[index]){
      const opt=layer.columns.flatMap((a,x)=>a.map((v,y)=>({score:v?.counts[index]||0,x,y}))).sort((a,b)=>b.score-a.score)[0];
      if(opt.score){col=opt.x;row=opt.y;}
    }
    paint();locate(true);
  };
  function point(e){
    const box=canvas.getBoundingClientRect();
    const x=between(Math.floor((e.clientX-box.left)/box.width*D.length),0,D.length-1);
    const y=between(Math.floor((e.clientY-box.top)/box.height*layer.size),0,layer.size-1);
    if(layer.columns[x][y]&&(x!==col||row!==y)){col=x;row=y;locate();}
  }
  // A click keeps a chosen cell steady as the pointer travels to its link.
  let pinned=query.has('column');
  canvas.onclick=e=>{point(e);pinned=true;};
  canvas.onpointermove=e=>{if(!pinned&&e.pointerType==='mouse')point(e);};
  canvas.onpointerleave=()=>{pinned=false;};
  canvas.onkeydown=e=>{
    if(e.key==='Enter'){$('weaveInfo').querySelector('a').click();return;}
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();col=between(col+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0),0,D.length-1);
    row+=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;locate(true);
  };
  redraw();new ResizeObserver(paint).observe(loom);
}
const nameButton=(w,id)=>'<button data-word="'+id+'"><i style="background:'+colors[w.group]+'"></i>'+esc(w.label)+' <span>⌄</span></button>';
function chooser(array,fn,heading='选择词条'){
  let filter=-1;
  const dlg=$('searchModal'),field=$('lookupWord');
  $('modalTitle').textContent=heading;field.value='';
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const options=$('optionList');
  function refresh(){
    const q=normalize(field.value),results=[];
    for(const w of array){
      if(filter>=0&&w.group!==filter)continue;
      const forms=[w.name,w.label,...w.forms].map(normalize);
      if(forms.some(s=>s.includes(q)))results.push([w,forms.includes(q)?0:forms.some(s=>s.startsWith(q))?1:2]);
    }
    results.sort((a,b)=>a[1]-b[1]);
    options.innerHTML=results.map(([w])=>'<button data-id="'+w.id+'"><i style="background:'+colors[w.group]+'"></i><span>'+esc(w.name)+'</span><small>'+w.eps.size+' 期</small></button>').join('')||'<p>没有找到匹配词，换个说法试试。</p>';
    options.scrollTop=0;
  }
  segment('classTabs',['全部',...P.groups],0,i=>{filter=i-1;refresh();});
  options.onclick=e=>{const b=e.target.closest('button');if(b){dlg.close();fn(P.words[+b.dataset.id]);}};
  field.oninput=refresh;field.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();options.querySelector('button')?.click();}};
  refresh();dlg.showModal();field.focus();
}
function pairPick(id,a,b,fn){
  html(id,nameButton(a,0)+'<span>×</span>'+nameButton(b,1));
  $(id).onclick=e=>{
    const button=e.target.closest('button');if(!button)return;
    const which=+button.dataset.word;
    chooser(P.active.filter(w=>w!==(which?a:b)),w=>which?fn(a,w):fn(w,b));
  };
}
function tides(){
  const topics=['人工智能','大模型','智能体','算力','开源模型','软件工程','芯片','数学','开源','教育','游戏','小说','元宇宙','区块链'];
  const intro=(n,year)=>P.term(usable(n)).annual[Y.indexOf(year)].repeated.length;
  // This comparison has a fixed reference period, even when later seasons arrive.
  const chips=['2022','2023','2024','2025','2026'].map(y=>intro('芯片',y));
  $('tidalLead').textContent='2022 到 2026 年，“芯片”每年都在 '+Math.min(...chips)+' 至 '+Math.max(...chips)+' 期里反复出现。“智能体”则从 2024 年的 '+intro('智能体','2024')+' 期，走到 2026 年的 '+intro('智能体','2026')+' 期。换一个统计口径，再看看这两条线。';
  function chart(){
    const label=t=>metric===2?one(t):t;
    const value=a=>a.series[metric];
    const data=topics.map(name=>P.term(usable(name)));
    const highest=Math.max(...data.flatMap(v=>v.annual.map(value)),1);
    const root=$('heat');root.style.setProperty('--ny',Y.length);
    root.innerHTML='<span>词条</span>'+Y.map(y=>'<span>'+y+'</span>').join('')+data.map(({w,annual})=>
      '<b>'+esc(w.name)+'</b>'+annual.map((a,i)=>{
        const r=Math.sqrt(value(a)/highest);
        return '<button data-word="'+w.id+'" data-year="'+i+'" aria-label="'+w.name+' '+Y[i]+' 年 '+label(value(a))+'" style="background:rgba(0,110,99,'+(.035+.93*r)+');color:'+(r>.63?'#fff':ink)+'">'+label(value(a))+'</button>';
      }).join('')).join('');
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const w=P.words[+b.dataset.word];compareYear=+b.dataset.year;
      if(termB===w)termB=termA;
      termA=w;compare();
    };
    $('heatNote').textContent=['复现指一词在一期的两个段落出现，段首相隔 1 至 180 秒。每期最多计一次。','当期正文中至少一个段落命中，每期最多计一次。','当年命中该词的段落数除以当年正文总段数，再乘 1,000。'][metric]+' 点格子将它换到折线图的第一条线。';
    compare();
  }
  function compare(){
    pairPick('compareTerms',termA,termB,(a,b)=>{termA=a;termB=b;compare();});
    const entries=[termA,termB].map(P.term);
    const top=Math.max(1,...entries.flatMap(d=>d.annual.map(a=>a.series[metric])));
    const jump=top<=4?1:top<=20?5:top<=55?10:Math.ceil(top/40)*10,cap=Math.ceil(top/jump)*jump;
    const x=i=>46+i*378/Math.max(1,Y.length-1),y=v=>211-v/cap*167;
    let g='';
    for(let n=0;n<=cap;n+=jump)g+=line(42,y(n),435,y(n),grid,.9)+text(31,y(n)+4,n,12,gray,'end');
    g+=line(x(compareYear),32,x(compareYear),213,'#a1aba1',1.4);
    const key=[teal,rust];let labels='';
    entries.forEach(({annual},j)=>{
      const coords=annual.map((a,i)=>[x(i),y(a.series[metric])]);
      g+='<polyline fill="none" stroke="'+key[j]+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="'+coords.map(p=>p.join(',')).join(' ')+'"/>';
      coords.forEach(([u,v],i)=>{
        const t=entries[1-j].annual[i].series[metric];
        // Put the higher value above both curves, including at a crossing.
        const other=y(t),upper=v<other||(v===other&&j===0);
        const radius=Math.abs(v-other)<7?(j?3:6):4.8;
        g+=circle(u,v,radius+1.5,'#fffdf6')+circle(u,v,radius,key[j]);
        labels+=text(u,v+(upper?-13:21),metric===2?one(annual[i].series[metric]):annual[i].series[metric],13,key[j]);
      });
    });
    g+=labels;
    Y.forEach((year,i)=>{g+=text(x(i),250,year,14,compareYear===i?ink:gray)+'<rect x="'+(x(i)-176/(Y.length-1))+'" y="0" width="'+352/(Y.length-1)+'" height="260" data-tick="'+i+'" fill="transparent"/>';});
    html('lineGraph',svg(466,263,g,entries.map(d=>d.w.name+' '+d.annual.map(a=>a.series[metric].toFixed(metric===2?1:0)).join('、')).join(' ')));
    $('lineGraph').onclick=e=>{if(e.target.dataset.tick!==undefined){compareYear=+e.target.dataset.tick;compare();}};
    html('compareData','<div class="yearPick">'+Y.map((year,i)=>'<button data-y="'+i+'" aria-pressed="'+(compareYear===i)+'">'+year+'</button>').join('')+'</div><div id="lineEpisode"></div>');
    $('compareData').querySelector('.yearPick').onclick=e=>{if(e.target.dataset.y!==undefined){compareYear=+e.target.dataset.y;compare();}};
    const items=entries.flatMap(d=>{
      const yr=d.annual[compareYear];return (metric?yr.all:yr.repeated).map(v=>({w:d.w,v}));
    }).sort((a,b)=>b.v.frequency-a.v.frequency);
    lineSelection={};
    const chosen=items.findIndex(({w,v})=>v.s.e.n===query.get('lineEp')&&w.name===query.get('lineWord'));
    browse('lineEpisode',items,({w,v})=>{
      lineSelection={lineEp:v.s.e.n,lineWord:w.name};
      return info(v.s,metric?v.first:v.repeat,w.label+'　'+v.frequency+' 段');
    },Math.max(0,chosen));
  }
  segment('measure',['3 分钟内复现期数','提及期数','每千段命中段数'],metric,i=>{metric=i;chart();});chart();
}
function titles(){
  function draw(){
    const {data,repeated,visible,missed}=P.hidden(third,win);
    html('hiddenTerm',nameButton(third,0)+atlas(third));
    $('hiddenTerm').querySelector('button').onclick=()=>chooser(P.active,w=>{third=w;titleShow=null;query.delete('titleEp');draw();});
    html('hideText','正文提到“'+esc(third.label)+'”的有 '+data.values.length+' 期。把范围缩到 '+win/60+' 分钟内至少两个段落提到它，剩下 '+repeated.length+' 期。其中 <strong>'+missed.length+' 期的标题没有它</strong>。');
    html('hiddenLegend',[['both','复现且标题命中',visible.length],['lost','复现但标题未命中',missed.length],['light','仅提及，未复现',data.values.length-repeated.length],['none','正文未命中',D.length-data.values.length]].map(([cls,t,n])=>'<span><i class="'+cls+'"></i>'+t+' '+n+'</span>').join(''));
    function tone(s){
      const h=data.episodes.get(s.e);
      return !h?'none':h.gap>win?'light':h.inTitle?'both':'lost';
    }
    const count=Math.max(...P.yearsData.map(y=>y.list.length));
    $('dots').style.setProperty('--cols',count);
    html('dots',P.yearsData.map(({year,list})=>'<div><b>'+year+'</b>'+list.map(s=>'<button class="'+tone(s)+'" data-hit="'+s.i+'" title="'+esc(s.e.full)+'" aria-label="'+esc(s.e.full)+'"></button>').join('')+'</div>').join(''));
    const initial=titleShow||P.byEp.get(query.get('titleEp'))||
      (missed.find(v=>v.s.e.n==='44')||missed[0]||repeated[0]||data.values[0]).s;
    function select(s){
      browse('dotEpisode',D,item=>{
        titleShow=item;
        const v=data.episodes.get(item.e),t=v?v.gap<=win?v.repeat:v.first:0;
        const note=!v?'正文未匹配到这个词':(v.gap<=win?'两段相隔 '+v.gap+' 秒':'未在窗口内复现')+'，标题'+(v.inTitle?'也有':'未见')+'这个词';
        for(const b of $('dots').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.hit===item.i));
        return info(item,t,note);
      },s.i);
    }
    $('dots').onclick=e=>{if(e.target.dataset.hit!==undefined)select(D[+e.target.dataset.hit]);};
    select(initial);
    $('hiddenNote').textContent='每格一期，按发布日期从左到右。复现按两个段首的时间差计算，标题使用相同词表匹配。换一个时间窗，颜色也会跟着变。';
  }
  segment('window',['1 分钟','3 分钟','5 分钟'],[60,180,300].indexOf(win),i=>{win=[60,180,300][i];draw();});
  draw();
}
function pairs(){
  const cases=['开源 教育','开源 人工智能','开源 大模型','开源 基金会','开源 许可证','芯片 算力','华为 芯片','日本 游戏'];
  const rows=cases.map(q=>P.together(...q.split(' ').map(usable)));
  $('pairLead').textContent='有 '+rows[0].same+' 期节目既提到“开源”，也提到“教育”。如果让这两个词出现在同一段话里，就只剩 '+rows[0].shared+' 期。把距离拉近，能听见哪些具体的联系？';
  html('bridges',rows.map(({a,b,shared,same},i)=>'<button data-link="'+i+'"><span>'+esc(a.label)+' × '+esc(b.label)+'</span>'+
    '<span class="range"><b style="left:'+100*shared/D.length+'%;width:'+(100*(same-shared)/D.length)+'%"></b></span><span><b>'+shared+'</b> / '+same+'</span></button>').join(''));
  function refresh(a,b){
    pairA=a;pairB=b;
    pairPick('pairTerms',a,b,refresh);
    const r=P.together(a,b);
    Array.from($('bridges').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(rows[i].a===a&&rows[i].b===b)));
    const m=Math.max(1,r.actual,r.expected);
    const bar=(label,n,c)=>'<div class="barLine"><span>'+label+'</span><i><b style="background:'+c+';width:'+n*100/m+'%"></b></i><strong>'+(c===teal?n:one(n))+'</strong></div>';
    html('pairResult','<p class="bigPair">'+r.same+' <small>期同时提及</small><span>→</span> '+r.shared+' <small>期同段出现</small></p>'+
      bar('实际同段数',r.actual,teal)+bar('打散参照值',r.expected,'#b0bca9')+
      '<p class="note">按段计算，每期可以贡献多个段落。单纯的词形嵌套不算连接。</p>'+
      (r.actual?'<div id="pairEpisode"></div><a class="inlineLink" href="stars.html#term='+encodeURIComponent(a.name)+'&amp;from='+encodeURIComponent(b.name)+'">在星图查看全部 '+r.actual+' 段 ↗</a>':
        '<p>暂未找到两个词独立出现的同段记录。</p><a class="inlineLink" href="stars.html#a='+encodeURIComponent(a.name)+'&amp;b='+encodeURIComponent(b.name)+'">去星图试试间接寻路 ↗</a>'));
    pairSelection={};
    const chosen=r.rows.findIndex(hit=>hit.e.n===query.get('pairEp')&&hit.t===Number(query.get('t')));
    if(r.actual)browse('pairEpisode',r.rows,hit=>{
      pairSelection={pairEp:hit.e.n,t:hit.t};
      return info(P.byEp.get(hit.e.n),hit.t);
    },Math.max(0,chosen));
  }
  $('bridges').onclick=e=>{const btn=e.target.closest('button');if(btn){const r=rows[btn.dataset.link];refresh(r.a,r.b);}};
  refresh(pairA,pairB);
}
function surprise(){
  const bins=[[1,1],[2,5],[6,10],[11,25],[26,50],[51,100],[101,Infinity]];
  const counts=bins.map(([a,b])=>P.active.filter(w=>w.eps.size>=a&&w.eps.size<=b));
  const captions=['仅 1 期','2–5 期','6–10 期','11–25 期','26–50 期','51–100 期','101 期以上'];
  const source=usable('开源').eps.size,n=P.singles.length;
  $('coincidence').textContent=(n===source?'一个巧合。':'')+'“开源”在 '+source+' 期里出现过。换个方向数，'+(n===source?'恰好也':'还')+'有 '+n+' 个词条只在一期里出现过。比如“知识网络”，就能把我们带回第 44 期当时的设想。';
  html('freq',counts.map((words,i)=>'<button data-bin="'+i+'" '+(words.length?'':'disabled')+'><span>'+captions[i]+'</span><span class="specks">'+words.map(w=>'<i style="background:'+colors[w.group]+'"></i>').join('')+'</span><b>'+words.length+'</b></button>').join(''));
  async function flip(w){
    const id=++rareVersion;rare=w;range=counts.findIndex(a=>a.includes(w));
    Array.from($('freq').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===range)));
    $('bucket').textContent=captions[range]+'　·　'+counts[range].length+' 词　⌄';
    const hit=w.hits[0],s=P.byEp.get(hit.e.n);
    html('found','<small>'+esc(P.groups[w.group])+'　/　最早匹配的段落</small><h3>'+esc(w.name)+'</h3><p id="snippet">正在读取原文…</p><div class="epLabel"><small>'+s.e.date+'　/　'+PIE.label(s.e)+'</small><b>'+esc(s.e.title)+'</b></div><div class="row flex">'+play(s,hit.t)+atlas(w)+'</div>');
    try{
      const e=s.e;await PIE.load([e]);
      if(id!==rareVersion)return;
      const pos=e.par.findIndex(i=>Math.floor(e.v[i][0]/1000)===hit.t);
      if(pos<0)throw new Error('找不到段落');
      const body=e.v.slice(e.par[pos],e.par[pos+1]).map(v=>v[2]).join('');
      const lower=body.toLowerCase();
      const form=w.forms.find(f=>lower.includes(f));
      const i=form?lower.indexOf(form):0,end=i+(form?.length||0);
      const lo=Math.max(0,i-38),hi=Math.min(body.length,Math.max(end+38,lo+105));
      html('snippet',(lo?'…':'')+esc(body.slice(lo,i))+(form?'<mark>'+esc(body.slice(i,end))+'</mark>':'')+esc(body.slice(end,hi))+(hi<body.length?'…':''));
    }catch{if(id===rareVersion)$('snippet').textContent='暂时未能加载这一段，请点下方链接读完整文字稿。';}
  }
  $('freq').onclick=e=>{const b=e.target.closest('button');if(b)flip(pick(counts[b.dataset.bin],rare));};
  $('shuffle').onclick=()=>flip(pick(counts[range],rare));
  $('bucket').onclick=()=>chooser(counts[range],flip,'选择一个词 · '+captions[range]);
  flip(rare);
}
function souvenir(){
  const options=$('ticketEpisode'),cvs=document.createElement('canvas'),day=$('day');
  const image=$('ticketImage'),save=$('save');
  let url=null,serial=0;
  options.innerHTML=D.map(s=>'<option value="'+s.e.n+'">'+esc(s.e.full)+'</option>').join('');
  function update(s,ref=''){
    ticketShow=s;options.value=s.e.n;day.value=ref||s.e.date;
    const diff=Math.round(Math.abs(new Date(day.value)-new Date(s.e.date))/86400000);
    $('distance').textContent=diff?'离所选日期最近的一期，相隔 '+diff+' 天。':s.e.date+' 发布　·　'+PIE.label(s.e);
    ticket(cvs,s,P.words);
    image.alt=cvs.getAttribute('aria-label');
    save.download='乱弹声纹-'+s.e.n+(s.pinned?'-'+s.t+'s':'')+'.png';
    if(s.pinned)$('distance').textContent+='　/　片段 '+clock(s.t);
    // A real PNG supports native save and long-press on touch browsers.
    const updateId=++serial;
    save.removeAttribute('href');
    const show=next=>{if(url)URL.revokeObjectURL(url);url=next;image.src=save.href=next;};
    if(cvs.toBlob)cvs.toBlob(blob=>{
      if(updateId===serial)show(blob?URL.createObjectURL(blob):cvs.toDataURL('image/png'));
    },'image/png');
    else show(cvs.toDataURL('image/png'));
    $('ticketPlay').href=$('ticketLink').href=sound(s,s.t||0);
    $('ticketSky').href='stars.html#ep='+encodeURIComponent(s.e.n);
    $('ticketPlay').textContent='读稿回听　'+clock(s.t||0)+' ↗';
  }
  options.onchange=()=>update(P.byEp.get(options.value));
  day.onchange=()=>{if(day.value){const s=P.closest(day.value);if(s)update(s,day.value);}};
  $('lucky').onclick=()=>update(pick(D,P.byEp.get(ticketShow.e.n)));
  save.onclick=()=>msg('若未自动下载，可长按或右击票根保存图片');
  const pin=query.get('ep')===ticketShow.e.n&&location.hash==='#ticket'?query.get('at'):null;
  update(PIE.art.atTime(ticketShow,pin));
}
function notes(){
  const reg=D.filter(s=>s.regular).length,extras=D.filter(s=>s.e.n.startsWith('X')).length;
  html('method','<p><b>节目范围</b>'+D[0].e.date+' 至 '+D.at(-1).e.date+'，共 '+reg+' 期正片、'+extras+' 期番外和 '+(D.length-reg-extras)+' 期特别篇，按北京时间归年。'+T.estimate+' 期时长根据末条字幕估算。收听时间不计停顿，取整到分。</p>'+
    '<p><b>文字来源</b>'+number(T.cues)+' 条整理字幕对应 '+number(T.pars)+' 个分段。仅统计口播正文中的汉字。节目长短和转写方式随年份变化，早期与近期的字幕条数不宜直接比较。原文含机器转写，引用请核对原音。</p>'+
    '<p><b>词条与段落</b>沿用乱弹星图的 '+number(P.words.length)+' 组检索式，匹配到 '+number(P.active.length)+' 个词条。每词每段只计一次，共 '+number(T.hits)+' 次匹配，分布在 '+number(T.matched)+' 段里。同名和别称可能造成误判，未命中也可能只是换了说法。</p>'+
    '<p><b>怎样读图</b>“智能体”包括 agent、agents、agentic 等写法。亮度与色块反映词条的文字分布。复现与共现只提供回听线索，无法说明观点、因果或受欢迎程度。声纹是节目数据的视觉表达，未对主播声音进行识别。</p>');
}
function links(){
  const nav=$('contents'),items=[...nav.querySelectorAll('a')],sections=items.map(a=>$(a.hash.slice(1)));
  let current=0,pending=false;
  function position(){
    pending=false;
    let at=0;
    for(let j=1;j<sections.length;j++)if(sections[j].getBoundingClientRect().top<Math.min(185,innerHeight*.38))at=j;
    nav.querySelector('i').style.width=100*window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%';
    if(at!==current){
      current=at;
      items.forEach((a,i)=>{if(i===at)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
      const el=items[at];nav.firstElementChild.scrollLeft=el.offsetLeft-nav.clientWidth/2+el.offsetWidth/2;
    }
  }
  window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(position);}},{passive:true});
  for(const btn of document.querySelectorAll('[data-share]'))btn.onclick=async()=>{
    const part=btn.dataset.share||sections[current].id;
    const values={top:{disc:album.e.n,speed:speedIndex},rhythm:{all:regular?0:1,dayEp:calendarShow.e.n},
      weave:fabricSelection,tides:{left:termA.name,right:termB.name,metric,year:Y[compareYear],...lineSelection},titles:{word:third.name,win,titleEp:titleShow.e.n},
      pairs:{a:pairA.name,b:pairB.name,...pairSelection},once:{rare:rare.name},ticket:{ep:ticketShow.e.n,...(ticketShow.pinned?{at:ticketShow.t}:{})}}[part]||{};
    const url=new URL('soundprint.html',PIE.site);
    url.search=new URLSearchParams(values);url.hash=part;
    try{await navigator.clipboard.writeText(url.href);msg('已复制'+(part==='ticket'?'票根':'本章')+'链接');}
    catch{$('copyField').value=url.href;$('manual').showModal();$('copyField').select();}
  };
  $('close').onclick=()=>$('searchModal').close();$('closeCopy').onclick=()=>$('manual').close();
  for(const dlg of document.querySelectorAll('dialog'))dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
  const jump=location.hash.slice(1);
  if([...sections.map(s=>s.id),'notes'].includes(jump))requestAnimationFrame(()=>$(jump).scrollIntoView({behavior:'instant'}));
  position();
}
async function init(){
  await PIE.sky.initialize();
  P=PIE.prints.portrait();D=P.shows;Y=P.years;T=P.totals;
  termA=find('left','芯片');termB=find('right','智能体');if(termA===termB)termB=usable(termA.name==='智能体'?'芯片':'智能体');
  compareYear=Y.includes(query.get('year'))?Y.indexOf(query.get('year')):Y.length-1;
  metric=between(parseInt(query.get('metric'),10)||0,0,2);
  third=find('word','开源');win=[60,180,300].includes(+query.get('win'))?+query.get('win'):180;
  pairA=find('a','开源');pairB=find('b','教育');if(pairA===pairB)pairB=usable(pairA.name==='教育'?'开源':'教育');
  rare=find('rare','知识网络');ticketShow=P.byEp.get(query.get('ep'))||P.byEp.get('44')||D.at(-1);
  $('wait').hidden=true;document.querySelector('main').hidden=false;
  regular=query.get('all')!=='1';
  hero();segment('kind',['只看正片','全部节目'],regular?0:1,i=>{regular=!i;rhythm();});
  rhythm();weave();tides();titles();pairs();surprise();souvenir();notes();links();
}
init().catch(err=>{
  console.error(err);$('wait').hidden=false;
  html('wait','数据未完整载入，请<a href="soundprint.html">重新打开</a>或<a href="index.html">回到听众首页</a>。');
});
})();
