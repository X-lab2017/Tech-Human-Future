/* One count per page load. Only switch on after the domestic service is live and reviewed.
 * No user IDs, IP lookup, full links, selections or referrers in the payload. */
(()=>{
'use strict';
const enabled=false;
const base='/Tech-Human-Future/', origin='https://www.x-lab.info';
const halls=['home','listen','stars','soundprint','library','quotes','map','lab','five','stats','community'];
const channels={wechat:['微信',['weixin.qq.com','wechat.com']],xiaoyuzhou:['小宇宙',['xiaoyuzhoufm.com']],bilibili:['哔哩哔哩',['bilibili.com','b23.tv']],github:['GitHub',['github.com']],podcast:['播客平台',['wav.pub','wavpub.com','ximalaya.com','podcasts.apple.com','spotify.com','lizhi.fm']],social:['其他社交平台',['weibo.com','douban.com','zhihu.com','xiaohongshu.com','jike.com']],search:['搜索引擎',['baidu.com','bing.com','sogou.com','google.com','google.com.hk','so.com','duckduckgo.com']]};
const getHall=p=>p===base||p===base+'index.html'?'home':halls.slice(1).find(h=>p===base+h+'.html');
function channel(search,ref){
 const via=new URLSearchParams(search).get('via');
 if(Object.hasOwn(channels,via))return via;
 if(!ref)return 'direct';
 try{
  const url=new URL(ref);
  if(url.origin===origin)return 'internal';
  for(const [key,[,domains]] of Object.entries(channels)){
   if(domains.some(d=>url.hostname===d||url.hostname.endsWith('.'+d)))return key;
  }
  return 'other';
 }catch{return 'direct'}
}
const hall=getHall(location.pathname),active=enabled&&location.origin===origin&&Boolean(hall);
const key='thf.visit.choice.v1',endpoint=base+'_stats/';
const protectedMode=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
const options={credentials:'omit',cache:'no-store',referrerPolicy:'origin',redirect:'error',mode:'same-origin'};
let session=null,sent=false,notice;
function choice(){
 if(protectedMode())return 'blocked';
 try{return session||localStorage.getItem(key)||'ask'}catch{return session||'ask'}
}
function choose(value){
 if(!active||!['yes','no'].includes(value))return;
 if(protectedMode()&&value==='yes')return;
 session=value;
 try{localStorage.setItem(key,value)}catch{}
 notice?.remove();
 count();
}
function count(){
 if(!active||sent||choice()!=='yes'||document.visibilityState!=='visible'||document.prerendering)return;
 sent=true;
 fetch(endpoint+'view',{...options,method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,hall,source:channel(location.search,document.referrer)})}).catch(()=>{});
}
function prompt(){
 notice=document.createElement('div');
 const root=notice.attachShadow({mode:'open'});
 root.innerHTML='<style>aside{font:14px/1.7 system-ui;color:#193e36;background:#fffbef;position:fixed;right:14px;bottom:16px;z-index:999;width:min(375px,calc(100vw - 28px));box-sizing:border-box;padding:18px 20px;border:1px solid #baa888;border-radius:12px;box-shadow:0 10px 48px #00161d22}a{color:inherit}button{margin:12px 10px 0 0;cursor:pointer;border:1px solid #135042;padding:7px 14px;font:inherit;color:#163c32;background:none;border-radius:8px}</style><aside aria-label="访问统计选择">愿意帮助我们了解访客从哪里来吗？同意后，本站按北京时间汇总页面、来源类别和由网络出口估计的大致区域。统计库不存 IP。可随时在<a href="stats.html#privacy">来访足迹</a>撤回。<br><button id="no">不参与</button><button id="yes">同意参与</button></aside>';
 for(const k of ['yes','no'])root.getElementById(k).onclick=()=>choose(k);
 document.body.appendChild(notice);
}
window.THFVisits={active,choice,choose,channel,channels,getHall,summary:async signal=>{
 if(!active)throw Error('unconfigured');
 const response=await fetch(endpoint+'summary',{...options,signal});
 if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('unavailable');
 return response.json();
}};
if(!active)return;
if(choice()==='ask'&&hall!=='stats')prompt();
window.addEventListener('storage',ev=>{if(ev.key===key||ev.key===null){session=null;if(choice()!=='ask')notice?.remove()}});
document.addEventListener('visibilitychange',count);
document.addEventListener('prerenderingchange',count);
count();
})();
