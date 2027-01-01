/* Only actual playback writes a bookmark. Looking up a timestamp never changes it. */
(()=>{
 'use strict';
 const name='thf.listening.v1';
 function read(){
  try{
   const data=JSON.parse(localStorage.getItem(name));
   if(Array.isArray(data))return data.filter(x=>x&&typeof x.n==='string'&&Number.isInteger(x.t)&&x.t>0&&x.t<PIE.byId.get(x.n)?.d);
  }catch{}
  return [];
 }
 function forget(n){
  try{localStorage.setItem(name,JSON.stringify(read().filter(x=>x.n!==n)))}catch{}
 }
 function watch(audio,episode,allow=()=>true){
  let started=null,prev=-1;
  // One listener may switch between the cover and a transcript in another tab.
  // Send a pause signal only. No audio data, history or episode identifier crosses tabs.
  let channel;
  try{
   channel=new BroadcastChannel('thf.playback');
   channel.onmessage=event=>{if(event.data==='pause'&&!audio.paused)audio.pause()};
   audio.addEventListener('playing',()=>{if(!audio.paused)channel.postMessage('pause')});
  }catch{}
  function save(force){
   const e=episode(),t=Math.floor(audio.currentTime);
   if(!e||started!==e.n||!allow()||!Number.isFinite(t)||t<1||t>=e.d||audio.ended||(!force&&Math.abs(prev-t)<5))return;
   prev=t;
   try{localStorage.setItem(name,JSON.stringify([{n:e.n,t},...read().filter(x=>x.n!==e.n)].slice(0,5)))}catch{}
  }
  audio.addEventListener('playing',()=>{started=episode()?.n;prev=-10});
  audio.addEventListener('timeupdate',()=>{if(!audio.paused&&!audio.seeking)save(false)});
  audio.addEventListener('pause',()=>{save(true);started=null});
  audio.addEventListener('ended',()=>{if(allow()&&episode())forget(episode().n);started=null});
  audio.addEventListener('emptied',()=>{started=null});
  window.addEventListener('pagehide',()=>save(true));
 }
 PIE.progress={read,forget,watch};
})();
