/* Self-contained sky. Background is decorative. Only labels and their links carry data. */
(() => {
  'use strict';
  const tau=Math.PI*2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function random(seed){
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  }
  const palette=['#ffb38e','#a0beff','#9ec4f4','#ffbc97','#72e4f4','#83ebca','#a69cff','#f6b877','#77e2c5','#e7adf0','#e4b2fa','#a9c6ff'];
  const warm='#ffbb73', aqua='#78ebd6';
  function context(canvas,w,h,scale=Math.min(2,devicePixelRatio||1)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const ctx=canvas.getContext('2d');
    ctx.scale(scale,scale);return ctx;
  }
  function glow(c,x,y,r,color,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.28,color+'79');g.addColorStop(1,color+'00');
    c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
  }
  function seedSky(canvas,w,h,wide=false){
    const c=context(canvas,w,h,Math.min(1.6,devicePixelRatio||1)),rand=random(258991);
    const table=Float32Array.from({length:65536},rand);
    function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y);let i=x-a,j=y-b;
      i*=i*(3-2*i);j*=j*(3-2*j);
      const u=(a&255)+((b&255)<<8),v=(u+256)&65535;
      return (table[u]*(1-i)+table[(u+1)&65535]*i)*(1-j)+(table[v]*(1-i)+table[(v+1)&65535]*i)*j;
    }
    // Layered value noise gives the dust band detail at several scales.
    const dust=document.createElement('canvas'),dh=dust.getContext('2d');
    const dw=dust.width=Math.min(720,Math.round(w*.78)),height=dust.height=Math.min(550,Math.round(h*.78));
    const pixels=dh.createImageData(dw,height);
    for(let j=0,k=0;j<height;j++)for(let i=0;i<dw;i++){
      const x=i/dw,y=j/height,u=4*x+17,v=4*y+5;
      const dist=y-.74+x*.52+.065*Math.sin(u*2.25)+.15*(noise(u*1.3,v*1.3)-.5);
      let a=.48,n=0,p=u+noise(u,v),q=v+.58*noise(v,u);
      for(let o=0;o<7;o++){
        n+=a*noise(p,q);
        const t=p*1.84+q*.88;q=q*1.84-p*.88;p=t;a*=.56;
      }
      const d=Math.exp(-dist*dist*15), cloud=Math.pow(Math.max(0,n-.24),2.24)*d;
      const color=(Math.sin(x*8.5-.5)+1)*.5;
      const haze=(.13+n*n)*Math.exp(-dist*dist*4);
      const vx=1-.54*((x-.5)**2+(y-.5)**2);
      pixels.data[k++]=(5+7*haze+cloud*(17+100*color))*vx;
      pixels.data[k++]=(13+15*haze+cloud*(60+107*(1-color)))*vx;
      pixels.data[k++]=(26+31*haze+cloud*204)*vx;
      pixels.data[k++]=255;
    }
    dh.putImageData(pixels,0,0);c.drawImage(dust,0,0,w,h);
    c.globalCompositeOperation='lighter';
    const amount=Math.round(w*h/196);
    for(let j=0;j<amount;j++){
      const x=rand()*w,y=rand()*h,r=.18+Math.pow(rand(),6)*.86;
      if(r>.9)glow(c,x,y,r*4,'#77bbee',.28);
      c.fillStyle=['#a4d7ff','#a8e4fa','#cfbbee','#ffebcd','#ffffff'][Math.floor(rand()*5)];
      c.globalAlpha=.17+rand()*.54;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    c.globalAlpha=1;
    // Fine grains, concentrated along the denser part of the sky.
    for(let j=0;j<amount*2;j++){
      const x=rand(),y=.72-.49*x+.24*(rand()+rand()+rand()-1.5);
      c.fillStyle=rand()>.65?'#ffdfd055':'#aec5ff50';c.fillRect(x*w,y*h,.28+rand()*.68,.65);
    }
    c.globalCompositeOperation='source-over';
    if(!wide){
      const fade=c.createLinearGradient(0,0,0,h);
      for(const [n,a]of [[0,'ba'],[.2,'00'],[.75,'00'],[1,'e0']])fade.addColorStop(n,'#06101e'+a);
      c.fillStyle=fade;c.fillRect(0,0,w,h);
    }
  }
  const sprites=new Map();
  function sprite(col){
    if(sprites.has(col))return sprites.get(col);
    const s=document.createElement('canvas'),c=context(s,240,240,1.6);
    c.translate(120,120);
    glow(c,0,0,120,col,.21);glow(c,0,0,64,col,.4);glow(c,0,0,28,col,.76);
    c.globalCompositeOperation='lighter';
    for(let j=0;j<8;j++){
      c.rotate(Math.PI/4);
      const l=j%2?85:36,g=c.createLinearGradient(0,0,l,0);
      g.addColorStop(0,'#ffffff');g.addColorStop(1,col+'00');
      c.beginPath();c.moveTo(0,-2.6);c.lineTo(l,0);c.lineTo(0,2.6);c.fillStyle=g;c.fill();
    }
    c.fillStyle=col;c.beginPath();c.arc(0,0,13,0,tau);c.fill();
    c.globalAlpha=.95;c.fillStyle='white';c.beginPath();c.arc(0,0,9.6,0,tau);c.fill();
    sprites.set(col,s);return s;
  }
  function star(c,x,y,col,r){
    c.drawImage(sprite(col),x-r,y-r,r*2,r*2);
  }
  function guides(c,x,y,r,w,h){
    c.save();c.translate(x,y);
    for (const [mult,alpha] of [[.55,.17],[1,.19],[1.32,.1],[1.64,.1]]){
      c.beginPath();c.arc(0,0,r*mult,0,tau);c.strokeStyle='rgba(141,197,221,'+alpha+')';
      c.lineWidth=.75;c.setLineDash(mult===1?[]:[2,5]);c.stroke();
    }
    c.setLineDash([]);
    c.beginPath();
    for(let i=0;i<180;i++){
      const a=tau*i/180,t=r+(i%15===0?10:i%5===0?5:2);
      c.moveTo(r*Math.cos(a),r*Math.sin(a));c.lineTo(t*Math.cos(a),t*Math.sin(a));
    }
    c.strokeStyle='#a0cdee44';c.lineWidth=.78;c.stroke();
    c.beginPath();c.ellipse(0,0,w*.53,h*.24,-.4,0,tau);c.strokeStyle='#9abde422';c.stroke();
    c.restore();
  }
  function cover(canvas){
    const draw=()=>{
      const {width:w,height:h}=canvas.getBoundingClientRect();
      if(!w||!h)return;
      seedSky(canvas,w,h,true);
      const c=canvas.getContext('2d'),x=w*(w<650?.82:.64),r=Math.min(w*.34,269);
      guides(c,x,h*.51,r*.5,w,h);
      const pts=[[0,0],[-.38,-.22],[.33,-.31],[.45,.23],[-.56,.21],[.79,-.18],[-.88,-.27],[-.15,.4],[.89,.35],[.16,-.46],[.6,-.52],[-.9,.47]];
      c.translate(x,.51*h);
      c.strokeStyle='#93e6ea7a';c.lineWidth=.85;
      for(const [a,b]of [[0,1],[0,2],[0,3],[0,4],[2,3],[2,5],[5,3],[6,4],[1,6],[4,7],[7,3],[8,3],[8,5],[9,2],[1,9],[5,10],[4,11]]){
        c.beginPath();c.moveTo(pts[a][0]*r,pts[a][1]*h);c.lineTo(pts[b][0]*r,pts[b][1]*h);c.stroke();
      }
      pts.forEach(([a,b],i)=>star(c,a*r,b*h,i?palette[i%palette.length]:warm,i?(i<5?31:17):72));
    };
    new ResizeObserver(draw).observe(canvas);
  }
  const mini=document.getElementById('starCover');
  if(mini){cover(mini);return;}

  const plane=document.getElementById('plot'),base=document.getElementById('nebula');
  const pins=document.getElementById('pins'),orbits=document.getElementById('orbits'),tip=document.getElementById('tip');
  let W=0,H=0,c,scene,nodes=[],edges=[],tiny=[],field=[],scale=1,ox=0,oy=0,
    hover=-1,frame=0,dirty=true,start=0,last=0,enter=false,fitScale=1;
  const pt=new Map();
  let drag=false,hold,backgroundSize;
  const local=e=>{const b=plane.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}};
  function reset(){scale=1;ox=oy=0;dirty=true;hideTip();}
  function position(p){return {x:W/2+ox+(p.x-W/2)*scale,y:H/2+oy+(p.y-H/2)*scale};}
  function limit(){
    const x=W*.46*scale,y=H*.4*scale;
    ox=clamp(ox,-x,x);oy=clamp(oy,-y,y);
  }
  function zoom(s,x=W/2,y=H/2){
    const k=clamp(s,.7,3.6)/scale;
    ox=(ox+W/2-x)*k+x-W/2;oy=(oy+H/2-y)*k+y-H/2;
    scale*=k;limit();dirty=true;hideTip();invalidate();
  }
  function hideTip(){tip.hidden=true;hover=-1;probe=null;plane.style.cursor='';}
  function highlight(i){
    if(pt.size||i<0)return;
    hideTip();hover=i;invalidate();
    if(!nodes[i]?.hint)return;
    const p=position(nodes[i]);
    tip.textContent=nodes[i].hint;tip.hidden=false;
    const x=clamp(p.x,8+tip.offsetWidth/2,W-8-tip.offsetWidth/2);
    tip.style.left=x+'px';tip.style.top=Math.max(65,p.y-50)+'px';
  }
  function makeNode(a,b,item,i,hero=false){
    const btn=document.createElement('button');btn.type='button';
    const selected=scene.current===i,anchor=hero||selected;
    const color=hero?warm:item.color||aqua;
    const label=document.createElement('span');label.textContent=item.label;btn.append(label);
    if(item.sub){const s=document.createElement('small');s.textContent=item.sub;btn.append(s);}
    btn.className='star'+(hero?' core':'')+(selected?' active':'')+(i<6?' large':'');
    if(item.label.length>7)btn.classList.add('long');
    btn.style.setProperty('--lit',color);
    btn.setAttribute('aria-label',item.title||item.label);
    if(anchor)btn.setAttribute('aria-current','true');
    btn.onclick=()=>{if(!drag)item.click();};
    btn.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i);};
    btn.onpointerleave=()=>{hideTip();invalidate();};
    btn.onfocus=()=>{if(btn.matches(':focus-visible')){highlight(i);}};
    btn.onblur=()=>{hideTip();invalidate();};
    pins.append(btn);
    return {...item,i,btn,x:a,y:b,color,anchor,hero};
  }
  function link(a,b,opacity,bend=0,thick=false){edges.push({a,b,opacity,bend,thick});}
  function mapNodes(cx,cy,rx,ry,small,rand){
    const all=scene.items, max=small?(W<365?9:11):(W<755||H<630?15:20);
    const count=Math.min(max,all.length-1);
    nodes=[makeNode(cx,cy,all[0],0,true)];
    const inner=count<9?0:count<12?4:count<17?5:7;
    for(let j=0;j<count;j++){
      const first=j<inner,n=first?inner:count-inner,idx=first?j:j-inner;
      const a=(idx/n)*tau + (first?-.66:-1.43) + (rand()-.5)*.072;
      const r=first?(small?.52:.535)+rand()*.043: .91+rand()*.098;
      const x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r;
      nodes.push(makeNode(x,y,all[j+1],j+1));
      link(0,j+1,first?.61:.32,(rand()-.5)*.21,first);
    }
    // Resolve label collisions in screen space. Keep each point bound to the visible sky.
    const pad=small?4:6;
    for (const n of nodes){
      n.bw=Math.max(34,n.btn.offsetWidth);
      n.bh=n.btn.offsetHeight;
    }
    for(let step=0;step<26;step++){
      nodes.forEach((n,i)=>{
        if(!i)return;
        for(const b of nodes.slice(0,i)){
          const dx=n.x-b.x,dy=n.y-b.y;
          const sx=(n.bw+b.bw)*.5+pad-Math.abs(dx),sy=(small?43:49)+(b.hero?12:0)-Math.abs(dy);
          if(sx>0 && sy>0){
            if(sx<sy && dx)n.x+=Math.sign(dx)*(sx+.2);
            else n.y+=(dy<0?-1:1)*(sy+.2);
          }
        }
        const reserve=n.y>H-(small?212:252)?(small?43:56):6;
        n.x=clamp(n.x,n.bw/2+9,W-n.bw/2-reserve);
        n.y=clamp(n.y,cy-ry-5,cy+ry+5);
      });
    }
    // Secondary edges require independent evidence in the neighboring terms.
    for(const p of nodes.slice(1)){
      const near=nodes.slice(1).filter(q=>p.i<q.i && p.w.edges.get(q.w)?.rows.some(row=>
          (!scene.year || scene.year===row.year) && (!scene.episode || scene.episode===row.e)))
        .map(q=>[q.i,Math.hypot(q.x-p.x,q.y-p.y)]).sort((a,b)=>a[1]-b[1]);
      for(const [i,d]of near.slice(0,2))if(d<rx*.72)link(p.i,i,.245,(rand()-.5)*.09);
    }
  }
  function story(cx,cy,rx,ry,small){
    const total=scene.items.length;
    const rows=total<4||(!small&&total===4)?1:Math.ceil(total/3);
    const slots=rows===1?[total] : total===4?[2,2]:total===5?[2,3]:total===7?[2,3,2]:total===8?[3,2,3]:Array.from({length:rows},(_,i)=>Math.min(3,total-3*i));
    nodes=[];
    let k=0;
    slots.forEach((count,row)=>{
      for(let i=0;i<count;i++){
        const logical=row%2?count-1-i:i;
        const ratio=count===1?0:(logical/(count-1)-.5)*2;
        const x=cx+ratio*rx*(count===2?.64:small?.80:.89);
        const y=cy+(rows===1?0:(row/(rows-1)-.5)*ry*1.47)+Math.sin(1.6+k*2.22)*ry*(rows===1?.44:.18);
        const pin=makeNode(x,y,scene.items[k],k);
        const half=pin.btn.offsetWidth/2,nearToolbar=y>H-(small?228:255);
        pin.x=clamp(pin.x,half+5,W-half-(nearToolbar?(small?42:64):5));
        nodes.push(pin);
        if(k>0&&!scene.broken)link(k-1,k,.82,k%2?.21:-.16,true);
        k++;
      }
    });
  }
  // Keep each term in its own catalog group. The spiral layout is illustrative:
  // distance inside a cloud is not an extra claim about the relationship.
  let probe=null;
  function clusters(small,rand){
    const cols=W<700?3:4,rows=Math.ceil(scene.items.length/cols);
    const top=small?92:119,bottom=small?93:90;
    const dx=(W-(small?23:38))/cols,dy=(H-top-bottom)/rows;
    nodes=scene.items.map((g,i)=>{
      const row=Math.floor(i/cols),col=i%cols;
      const x=(col+.5+(row%2?.045:-.045)+(rand()-.5)*.12)*dx+6;
      const y=top+(row+.42+(col%2?.065:-.065)+(rand()-.5)*.11)*dy;
      const p=makeNode(x,y,g,i);
      p.x=clamp(p.x,7+p.btn.offsetWidth/2,W-p.btn.offsetWidth/2-(y>H-240?(small?42:64):6));
      p.radius=Math.min(dx*.49,dy*.66)*(.77+.25*Math.sqrt(Math.min(1,g.stars.length/195)));
      const turn=rand()*1.05-.525,ct=Math.cos(turn),st=Math.sin(turn);
      const rad=p.radius;
      // One prerendered layer per group, reused while panning and zooming.
      const halo=rad+22;
      p.cloud=document.createElement('canvas');p.halo=halo;
      const ctx=context(p.cloud,2*halo,2*halo,2);ctx.translate(halo,halo);
      ctx.globalCompositeOperation='lighter';
      ctx.save();ctx.rotate(turn);ctx.scale(1,.56);
      glow(ctx,0,0,rad*1.17,g.color,.21);
      ctx.restore();
      p.points=g.stars.map((v,k)=>{
        const r=Math.sqrt((k+.5)/g.stars.length);
        const a=r*5.3+(k%3)*tau/3+.66*(rand()+rand()+rand()-1.5);
        const u=Math.cos(a)*rad*r,vv=Math.sin(a)*rad*r*.63;
        const x=u*ct-vv*st,y=u*st+vv*ct;
        const size=(6.7+Math.log(1+v.eps)*3.8)*(small?.72:1);
        star(ctx,x,y,g.color,size);
        return {x:p.x+x,y:p.y+y,info:v};
      });
      return p;
    });
    for(const g of nodes){
      for(const [j,pairs] of g.lines){
        if(j<=g.i)continue;
        const active=g.i===scene.current||j===scene.current;
        if(!active && (scene.current>=0 || Math.hypot(g.x-nodes[j].x,g.y-nodes[j].y)>Math.max(dx,dy)*1.62))continue;
        link(g.i,j,active?.24+.058*Math.log(1+pairs):.06+.029*Math.log(1+pairs),.12*(rand()-.5),active);
      }
    }
  }
  function closestPoint(e){
    if(scene?.kind!=='wide'||enter||e.target.closest('button'))return;
    const {x,y}=local(e);let closest,dist=e.pointerType==='mouse'?9:14;
    for(const n of nodes){
      const center=position(n);
      if(Math.hypot(center.x-x,center.y-y)>n.radius*scale+dist)continue;
      for(const point of n.points){
        const p=position(point),d=Math.hypot(p.x-x,p.y-y);
        if(d<dist){dist=d;closest={...p,info:point.info,color:n.color};}
      }
    }
    return closest;
  }
  plane.addEventListener('pointermove',e=>{
    if(scene?.kind!=='wide'||pt.size||e.pointerType!=='mouse'||e.target.closest('button'))return;
    const spot=closestPoint(e);
    if(spot?.info===probe?.info)return;
    hideTip();invalidate();
    if(!spot)return;
    probe=spot;plane.style.cursor='pointer';
    tip.textContent=spot.info.label;tip.hidden=false;
    tip.style.left=clamp(spot.x,9+tip.offsetWidth/2,W-9-tip.offsetWidth/2)+'px';
    tip.style.top=Math.max(38,spot.y-32)+'px';
  });
  plane.addEventListener('pointerleave',()=>{hideTip();invalidate();});
  plane.addEventListener('click',e=>{
    if(!drag && !e.target.closest('button'))closestPoint(e)?.info.click();
  });
  function layout(){
    if(!scene||!W||!H)return;
    const small=W<=620,rand=random(391);
    const top=small?112:139,bottom=small?118:124;
    const cx=(W-(small?9:15))*.5,cy=(H+top-bottom)*.5;
    const rx=Math.max(80,cx-(small?28:54)),ry=Math.max(74,(H-bottom-top)*.5);
    edges=[];tiny=[];pins.replaceChildren();reset();
    fitScale=Math.min(1,Math.max(.64,Math.min(rx/265,ry/210)));
    const dimensions=[W,H,devicePixelRatio].join('/');
    if(backgroundSize!==dimensions){
      seedSky(base,W,H);
      guides(base.getContext('2d'),cx,cy,Math.min(rx,ry)*1.03,W,H);
      backgroundSize=dimensions;
    }
    if(scene.kind==='map')mapNodes(cx,cy,rx,ry,small,rand);
    else if(scene.kind==='wide')clusters(small,rand);
    else story(cx,cy,rx,ry,small);
    // Small satellites are other matched neighbors. They carry no extra edges.
    if(scene.kind==='map'){
      for (const item of scene.items.slice(nodes.length, nodes.length+(small?35:94))){
        const a=rand()*tau,r=.67+rand()*.63;
        const p={x:cx+Math.cos(a)*rx*r,y:cy+Math.sin(a)*ry*r,color:item.color,phase:rand()*tau,r:6+rand()*11};
        if(nodes.every(n=>Math.hypot(n.x-p.x,n.y-p.y)>27))tiny.push(p);
      }
    }
    field=Array.from({length:Math.floor(W*H/9100)},()=>({x:rand()*W,y:rand()*H,r:rand()*9+4,phase:rand()*tau}));
    start=performance.now();enter=!motion.matches;invalidate();
  }
  function render(now){
    frame=0;
    if(!scene||!nodes.length||document.hidden)return;
    if(!dirty && !enter && now-last<40){invalidate();return;}
    last=now;
    const time=motion.matches?0:now/1000;
    const t=enter?clamp((now-start)/540,0,1):1;
    if(t===1)enter=false;
    const m=.83+.17*(1-(1-t)**3),f=fitScale*clamp(Math.sqrt(scale),.9,1.38);
    c.clearRect(0,0,W,H);
    for(const s of field){
      c.globalAlpha=.35+.3*Math.cos(time*.84+s.phase);star(c,s.x,s.y,'#c3dffc',s.r);
    }
    c.globalAlpha=1;
    const points=nodes.map((n)=>{
      const p=position(n);
      p.x=m*p.x+(1-m)*W/2;p.y=m*p.y+(1-m)*H/2;
      if(dirty||enter||n.btn.dataset.moving){
        n.btn.style.left=p.x+'px';n.btn.style.top=p.y+'px';
        n.btn.style.opacity=String(Math.min(1,t*3));
        if(enter)n.btn.dataset.moving='1';else delete n.btn.dataset.moving;
      }
      return p;
    });
    dirty=false;
    c.globalCompositeOperation='lighter';
    for(const s of tiny){
      const p=position(s);c.globalAlpha=.47+.21*Math.sin(time*.72+s.phase);
      star(c,p.x,p.y,s.color,s.r*f);
    }
    edges.forEach(({a,b,opacity,bend,thick},i)=>{
      const A=points[a],B=points[b],aa=nodes[a],bb=nodes[b],lit=hover>=0?(hover===a||hover===b):(scene.kind==='path'&&b===scene.current);
      const x=(A.x+B.x)*.5-(B.y-A.y)*bend,y=(A.y+B.y)*.5+(B.x-A.x)*bend;
      const g=c.createLinearGradient(A.x,A.y,B.x,B.y);
      g.addColorStop(0,aa.color);g.addColorStop(.5,lit?warm:thick?'#83d2e3':'#6797c9');g.addColorStop(1,bb.color);
      c.globalAlpha=t*(lit?.96:hover>=0?.12:scene.kind==='path'?.4:opacity);
      c.beginPath();c.moveTo(A.x,A.y);c.quadraticCurveTo(x,y,B.x,B.y);
      c.lineWidth=lit?1.65:thick?1.15:.84;c.strokeStyle=g;c.stroke();
      if(thick||lit||i%6===2){
        const z=(time*.072+i*.3724)%1,o=1-z;
        star(c,o*o*A.x+2*z*o*x+z*z*B.x,o*o*A.y+2*z*o*y+z*z*B.y,lit?warm:bb.color,(lit?21:13)*f);
      }
    });
    if(scene.kind==='wide'){
      nodes.forEach((n,i)=>{
        const p=points[i],h=n.halo*scale*m;
        c.globalAlpha=t*(hover<0||i===hover?1:.6);
        c.drawImage(n.cloud,p.x-h,p.y-h,2*h,2*h);
      });
      if(probe){c.globalAlpha=1;star(c,probe.x,probe.y,probe.color,43);}
    }
    nodes.forEach((n,i)=>{
      const p=points[i],isLit=i===hover||n.anchor;
      c.globalAlpha=hover>=0&&!isLit?.6:1;
      const size=(scene.kind==='wide'?(!n.stars.length?0:n.anchor?64:29):n.hero?126:n.anchor?88:(i<7?56:41))*f*(1+.067*Math.sin(time*1.8+i))*(hover===i?1.26:1);
      star(c,p.x,p.y,n.color,size);
      if(isLit){
        c.globalAlpha=.6;c.strokeStyle=n.color;c.lineWidth=.9;
        c.beginPath();c.arc(p.x,p.y,(n.hero?22:16)*f,0,tau);c.stroke();
        c.globalAlpha=.36;c.setLineDash([3,6]);c.lineDashOffset=-time*3;
        c.beginPath();c.arc(p.x,p.y,(n.hero?32:22)*f,0,tau);c.stroke();c.setLineDash([]);
      }
    });
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    if(!motion.matches)invalidate();
  }
  function invalidate(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render);}
  new ResizeObserver(()=>{
    const w=plane.clientWidth,h=plane.clientHeight;
    if(w===W&&h===H)return;
    W=w;H=h;c=context(orbits,W,H);layout();
  }).observe(plane);
  function snapshot(){
    const [a,b]=[...pt.values()];
    hold={a,x:ox,y:oy,d:b?Math.hypot(a.x-b.x,a.y-b.y):0,s:scale};
  }
  plane.onpointerdown=e=>{
    if(e.button!==0)return;
    if(!pt.size)drag=false;else drag=true;
    pt.set(e.pointerId,local(e));snapshot();hideTip();
    if(!e.target.closest('button'))plane.setPointerCapture(e.pointerId);
  };
  window.addEventListener('pointermove',e=>{
    if(!pt.has(e.pointerId))return;
    pt.set(e.pointerId,local(e));const [a,b]=[...pt.values()];
    if(b&&hold.d){
      zoom(hold.s*Math.hypot(a.x-b.x,a.y-b.y)/hold.d,(a.x+b.x)/2,(a.y+b.y)/2);
    }else if(drag||Math.hypot(a.x-hold.a.x,a.y-hold.a.y)>5){
      drag=true;ox=hold.x+a.x-hold.a.x;oy=hold.y+a.y-hold.a.y;limit();
      dirty=true;invalidate();
    }
  });
  function release(e){
    if(!pt.delete(e.pointerId))return;
    if(pt.size)snapshot();else setTimeout(()=>{if(!pt.size)drag=false;},0);
  }
  for(const action of ['pointerup','pointercancel'])window.addEventListener(action,release);
  plane.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();const p=local(e);
    zoom(scale*Math.exp(-e.deltaY*.0015),p.x,p.y);
  },{passive:false});
  function view(v){
    if(v==='reset'){reset();invalidate();}else zoom(scale*(v==='in'?1.25:.8));
  }
  plane.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      e.preventDefault();ox+=e.key==='ArrowLeft'?45:e.key==='ArrowRight'?-45:0;
      oy+=e.key==='ArrowUp'?45:e.key==='ArrowDown'?-45:0;limit();dirty=true;invalidate();
    }else if(['=','+','-','0'].includes(e.key))view(e.key==='-'?'out':e.key==='0'?'reset':'in');
  };
  document.addEventListener('visibilitychange',invalidate);
  motion.addEventListener('change',invalidate);
  window.Cosmos={palette,aqua,warm,view,set(s){scene=s;layout();}};
})();
