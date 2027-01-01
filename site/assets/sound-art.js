/* Private-by-design: the listen link and the souvenir are drawn in the browser. */
(() => {
  'use strict';
  const colors=['#ed7948','#dda127','#c4574a','#926ab2','#008579','#6d9952','#517bb5','#c15c87','#336369','#a67852','#6e65a7','#24a6b1'];
  const years=['#e45737','#f0a133','#64a084','#087a7b','#35578a','#984879','#917041'];
  const ink='#103536',orange='#db502e',paper='#fff9e9';
  // Version 4-L, byte mode, one block, mask 0. Only short ASCII portal links.
  function qr(text){
    const bytes=new TextEncoder().encode(text);
    if(bytes.length>78)throw new Error('回听链接超长');
    const bits=[],put=(v,n)=>{for(let k=n-1;k>=0;k--)bits.push((v>>k)&1);};
    put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,4);
    for(let i=0;bits.length<640;i++)put(i%2?17:236,8);
    const data=Array.from({length:80},(_,i)=>bits.slice(i*8,i*8+8).reduce((v,b)=>v*2+b,0));
    const mul=(a,b)=>{
      let x=0;for(;b;b>>=1){if(b&1)x^=a;a=(a<<1)^((a&128)?285:0);}
      return x;
    };
    let poly=[1],root=1;
    for(let j=0;j<20;j++){
      const next=[...poly,0];
      poly.forEach((v,i)=>next[i+1]^=mul(v,root));
      poly=next;root=mul(root,2);
    }
    const buffer=data.concat(Array(20).fill(0));
    for(let i=0;i<80;i++){
      const m=buffer[i];poly.forEach((v,j)=>buffer[i+j]^=mul(m,v));
    }
    buffer.slice(80).forEach(b=>put(b,8));
    const n=33,mat=Array.from({length:n},()=>Array(n).fill(null));
    for(let j=0;j<n;j++)mat[j][6]=mat[6][j]=!(j%2);
    for(const [x,y] of [[3,3],[29,3],[3,29],[26,26]]){
      const small=x===26,k=small?2:4;
      for(let a=-k;a<=k;a++)for(let b=-k;b<=k;b++){
        const d=Math.max(Math.abs(a),Math.abs(b));
        if(x+a>=0&&y+b>=0&&x+a<n&&y+b<n)mat[y+b][x+a]=small?d!==1:d!==2&&d!==4;
      }
    }
    for(let i=0;i<15;i++){
      const bit=Boolean((0x77c4>>i)&1);
      mat[i<6?i:i<8?i+1:n-15+i][8]=bit;
      mat[8][i<8?n-i-1:i===8?7:14-i]=bit;
    }
    mat[n-8][8]=true;
    let idx=0,up=true;
    for(let r=n-1;r>0;r-=2){
      if(r===6)r--;
      for(let i=0;i<n;i++)for(const x of [r,r-1]){
        const y=up?n-1-i:i;
        if(mat[y][x]===null)mat[y][x]=!!((bits[idx++]||0)^((x+y)%2===0?1:0));
      }
      up=!up;
    }
    return mat;
  }
  const url=s=>PIE.site+'listen.html?ep='+s.e.n+'&t='+(s.t||0);
  // Keep a visitor's time on the ticket without changing the episode's default bookmark.
  function atTime(s,sec){
    if(!/^\d+$/.test(sec)||Number(sec)>=s.e.d)return s;
    const t=Number(sec),topic=s.e.ch.findLast(c=>c[0]<=t)||s.e.ch[0];
    return {...s,t,q:'我的片段　/　'+PIE.prints.clock(t)+'　'+topic[1],pinned:true};
  }
  function ticket(cvs,s,words){
    const ctx=cvs.getContext('2d'), w=1040,h=488;
    cvs.width=w*2;cvs.height=h*2;ctx.scale(2,2);
    const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif',serif='"Songti SC","Noto Serif CJK SC",serif';
    function rect(x,y,width,height,color){ctx.fillStyle=color;ctx.fillRect(x,y,width,height);}
    function text(val,x,y,size,color=ink,font=sans,weight=500,max=690){
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font;ctx.fillText(val,x,y,max);
    }
    function dot(x,y,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    rect(0,0,w,h,paper);rect(764,0,276,h,ink);
    const year=s.year;const code=s.e.n.padStart(3,'0');
    rect(44,43,22,22,orange);dot(55,54,6,paper);
    text('后互联网时代的乱弹',80,63,21);
    ctx.textAlign='right';
    text('THF   /   SOUNDPRINT   ·   '+year,718,62,18,'#43625c','monospace',500,355);
    ctx.textAlign='left';
    rect(44,89,674,1,'#aab3a3');
    text(s.e.title,42,161,46,ink,serif,700,670);
    text(s.q||s.e.ch[0][1],45,205,23,'#3b5650',sans,500,670);
    // One mark per minute. Length counts term/paragraph matches.
    const mins=Array.from({length:Math.ceil(s.duration/60)},()=>({groups:new Uint16Array(colors.length),n:0}));
    for(const row of s.hits)for(const id of row.ids){
      const m=mins[Math.floor(row.t/60)];m.groups[words[id].group]++;m.n++;
    }
    const dx=674/mins.length,max=Math.max(1,...mins.map(m=>m.n));
    mins.forEach((m,i)=>{
      const x=44+(i+.5)*dx,l=m.n?7+134*m.n/max:3;
      const col=m.n?colors[m.groups.indexOf(Math.max(...m.groups))]:'#a3ae9e';
      rect(x-dx*.35,307-l/2,dx*.7,l,col);
    });
    if(s.pinned){
      const x=44+(Math.floor(s.t/60)+.5)*dx;
      rect(x-1,228,2,163,ink);dot(x,228,5,orange);dot(x,390,4,ink);
    }
    rect(44,400,674,1,'#aab3a3');
    text(s.e.date.replaceAll('-','.'),44,448,24,ink,'monospace');
    text(PIE.prints.clock(s.duration),242,448,24,ink,'monospace');
    text(s.han.toLocaleString('zh-CN')+' 汉字   /   '+s.pars+' 段',418,448,21,ink,sans,500,300);
    for(let y=18;y<h-10;y+=12)rect(763,y,2,6,'#7c9e8f');
    text('乱弹声纹  /  收听票根',801,62,20,'#acd8bc');
    text('№ '+code,800,144,68,paper,'monospace',600,205);
    text(PIE.label(s.e),803,186,22,'#f5b37c');
    const matrix=qr(url(s));rect(820,224,164,164,'white');
    matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)rect(836+4*x,240+4*y,4,4,'#082021');}));
    ctx.textAlign='center';text('扫码回听  '+PIE.prints.clock(s.t||0),902,432,18,paper);ctx.textAlign='left';
    ctx.globalCompositeOperation='destination-out';
    dot(764,0,14,'#000');dot(764,h,14,'#000');ctx.globalCompositeOperation='source-over';
    cvs.setAttribute('aria-label',PIE.label(s.e)+' '+s.e.title+'，'+(s.q||'')+' '+s.e.date+'，时长 '+PIE.prints.clock(s.duration));
  }
  PIE.art={colors,years,ticket,qr,url,atTime};
})();
