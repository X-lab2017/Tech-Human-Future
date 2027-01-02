/* No audio, text archive, external QR service or persistent drafts. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const clock=s=>[s/3600,s/60%60,s%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':');
 const covers=new Map();
 function artwork(key){
  const art=$('posterArt').content.querySelector('[data-art="'+key+'"]');
  if(!art||location.protocol==='file:')return null;
  if(!covers.has(key)){
   const img=new Image();
   img.src=art.getAttribute('src');
   covers.set(key,img.decode().then(()=>img).catch(()=>null));
  }
  return covers.get(key);
 }
 // Original record sleeve for the whole archive, and an offline fallback.
 function record(c,e,t,accent){
  c.save();
  c.translate(600,863);
  c.fillStyle='#091f22';c.beginPath();c.arc(0,0,368,0,2*Math.PI);c.fill();
  for(let i=146;i<368;i+=4){
   c.lineWidth=i%20===6?2:1;c.strokeStyle='#90cec077';
   c.beginPath();c.arc(0,0,i,0,2*Math.PI);c.stroke();
  }
  c.fillStyle=accent;c.beginPath();c.arc(0,0,136,0,2*Math.PI);c.fill();
  c.fillStyle='#ffedce';c.beginPath();c.arc(0,0,12,0,2*Math.PI);c.fill();
  c.font='bold 47px sans-serif';c.textAlign='center';c.fillText(e.n,0,-40);
  c.font='bold 23px sans-serif';c.fillText('T H F',0,69);
  for(const [s] of e.ch){
   c.save();c.rotate(s/e.d*2*Math.PI);c.fillStyle=accent;c.fillRect(-3,-392,6,18);c.restore();
  }
  c.rotate(t/e.d*2*Math.PI);c.fillStyle='#ffebc7';c.beginPath();c.moveTo(-14,-398);c.lineTo(14,-398);c.lineTo(0,-365);c.fill();
  c.restore();
 }
 function draw(e,mode,t,words,url,img){
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1600;
  const c=canvas.getContext('2d'),museum=mode==='museum',pin=mode==='moment';
  const paper=museum?'#ffedcc':'#033535',ink=museum?'#063d3b':'#ffebc7',accent=museum?'#b94217':'#ffa25b';
  const style=getComputedStyle(document.body);
  function label(txt,x,y,size,width,color=ink,align='left',serif=false){
   const family=style.getPropertyValue(serif?'--serif':'--sans');
   c.font='700 '+size+'px '+family;
   c.font='700 '+Math.min(size,Math.floor(size*width/Math.max(c.measureText(txt).width,1)))+'px '+family;
   c.textAlign=align;c.fillStyle=color;c.fillText(txt,x,y,width);
  }
  c.fillStyle=paper;c.fillRect(0,0,1200,1600);
  [20,42,62,38,20].forEach((h,i)=>{c.fillStyle=i===2?accent:ink;c.fillRect(64+i*14,78-h/2,8,h)});
  label('后互联网时代的乱弹',148,95,44,660);
  label(museum?'欢迎入馆':PIE.label(e),1136,95,41,300,accent,'right');
  c.fillStyle=ink;c.fillRect(64,135,1072,2);
  label(museum?'一座持续生长的':e.date.replaceAll('-','.')+'    /    '+clock(e.d),600,228,41,1040,accent,'center');
  label(museum?'思想博物馆':e.title,600,405,158,1080,ink,'center',true);
  if(img)c.drawImage(img,0,470,1200,800);
  else record(c,museum?{n:'THF',d:1,ch:[]}:e,t,museum?'#be421e':'#ec5b2c');
  const topic=e.ch.filter(([s])=>s<=t).at(-1)?.[1];
  const caption=museum?'三个老朋友，'+PIE.episodes.length+' 期谈话。':
   pin?'从 '+clock(t)+' 听起':(e.n==='246'?'打砖块的诀窍，AI 能自己试出来吗？':'这期，想和你一起听。');
  const sub=museum?'逛乱弹星图，翻乱弹书房，回到声音里。':
   pin&&topic&&topic!==e.title?topic:e.n==='246'?'再听我们仨回看 2026，预测 2027。':'聊科技、人与未来。';
  if(words){
   const chars=Array.from(words),middle=Math.ceil(chars.length/2);
   label('听友推荐'+(pin?'   /   '+clock(t):''),64,1334,32,760,accent);
   const lines=chars.length>16?[chars.slice(0,middle).join(''),chars.slice(middle).join('')]:[words];
   lines.forEach((line,i)=>label(line,64,lines.length===1?1446:1404+i*65,50,768,ink,'left',true));
  }else{
   label(caption,64,1380,50,770);label(sub,64,1456,37,770);
  }
  label('长按识别二维码　'+(museum?'走进博物馆':pin?'从这里听':'收听完整节目'),64,1544,34,770,accent);
  const qr=PIE.art.qr(url);
  c.fillStyle='#fff';c.fillRect(874,1310,246,246);c.fillStyle='#061e1c';
  qr.forEach((row,y)=>row.forEach((on,x)=>{if(on)c.fillRect(898+x*6,1334+y*6,6,6)}));
  return canvas;
 }
 let generation=0;
 PIE.poster=(e,second)=>{
  const dialog=$('posterDialog'),preview=$('posterPreview'),save=$('posterSave'),input=$('posterWords');
  const send=$('posterSend'),notice=$('posterNotice'),modes=dialog.querySelectorAll('[data-mode]');
  let mode=second?'moment':'episode',url,file,delay,blobURL;
  const draft={episode:'',moment:'',museum:''};
  function clear(keepPreview=false){
   generation++;clearTimeout(delay);
   file=null;save.removeAttribute('href');send.hidden=true;
   if(keepPreview)return;
   if(blobURL)URL.revokeObjectURL(blobURL);
   blobURL=null;
   preview.removeAttribute('src');
  }
  async function render(){
   const run=++generation;
   try{
    const museum=mode==='museum',t=mode==='moment'?second:0;
    const img=await artwork(museum?'museum':e.n);
    if(run!==generation)return;
    const canvas=draw(e,mode,t,input.value.trim(),url,img);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(run!==generation)return;
    if(!blob)throw Error('PNG');
    if(blobURL)URL.revokeObjectURL(blobURL);
    blobURL=URL.createObjectURL(blob);
    preview.alt=museum?'思想博物馆海报':e.full+' · '+clock(t);
    preview.src=save.href=blobURL;
    const name=museum?'乱弹思想博物馆.png':'乱弹-'+e.n+'-'+clock(t).replaceAll(':','')+'.png';
    save.download=name;
    notice.textContent='可长按图片保存到相册，再发朋友圈';
    if(navigator.share&&navigator.canShare&&window.File){
     file=new File([blob],name,{type:blob.type});
     send.hidden=!navigator.canShare({files:[file]});
    }
   }catch{
    if(run===generation)notice.textContent='暂时无法生成图片，请复制链接分享。';
   }
  }
  function choose(next,typing=false){
   clear(typing);mode=next;if(!typing)input.value=draft[mode];
   url=mode==='museum'?PIE.site:PIE.art.url({e,t:mode==='moment'?second:0});
   modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
   notice.textContent='正在生成海报…';
   delay=setTimeout(render,typing?230:0);
  }
  for(const b of modes){
   if(b.dataset.mode==='moment'){b.hidden=!second;b.textContent=clock(second)}
   b.onclick=()=>choose(b.dataset.mode);
  }
  input.oninput=event=>{draft[mode]=input.value;if(!event.isComposing)choose(mode,true)};
  input.oncompositionend=()=>{draft[mode]=input.value;choose(mode,true)};
  $('posterCopy').onclick=async()=>{
   const link=url;
   try{await navigator.clipboard.writeText(link);notice.textContent='链接已复制'}
   catch{window.prompt('复制分享链接',link)}
  };
  send.onclick=async()=>{
   if(!file)return;
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError')notice.textContent='请长按图片保存后分享。'}
  };
  $('posterClose').onclick=()=>dialog.close();
  dialog.onclose=()=>{clear();input.value='';for(const k in draft)draft[k]=''};
  choose(mode);dialog.showModal();
 };
})();
