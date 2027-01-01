(()=>{
'use strict';
const $=id=>document.getElementById(id),V=window.THFVisits,F=window.Footprints;
const fmt=n=>n.toLocaleString('zh-CN'),pad=h=>String(h).padStart(2,'0');
let snapshot=null,example=false,range=30,domestic=true,run=0;
function press(id,x){$(id).setAttribute('aria-pressed',String(x))}
function geo(){
 const key=domestic?'provinces':'countries';press('local',domestic);press('world',!domestic);
 ranking('geo',key);
 $('scope').textContent=domestic?'只看中国大陆网络出口，占比分母为本期大陆浏览量，含未识别省份。':'按网络出口估计，分母为近 30 日本站浏览量。';
}
function ranking(id,dim){
 const list=snapshot[dim],sum=list.reduce((s,r)=>s+r.pv,0),max=Math.max(1,...list.map(r=>r.pv));
 $(id).innerHTML=list.map(r=>'<div><strong>'+F.name(dim,r.key)+'</strong><i><b style="width:'+100*r.pv/max+'%"></b></i><span>'+fmt(r.pv)+' <small>'+(100*r.pv/sum).toFixed(1)+'%</small></span></div>').join('')||'<p>暂时没有可展示的分布。</p>';
}
function daily(){
 const a=snapshot.days.slice(-range),peak=Math.max(1,...a.map(r=>r.pv));
 document.querySelectorAll('[data-range]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.range===range)));
 $('daily').innerHTML=a.map(r=>{
  const missing=!snapshot.since||r.date<snapshot.since;
  const label=r.date+'　'+F.week[F.weekday(r.date)]+'　'+(missing?'暂无记录':fmt(r.pv)+' 次');
  return '<button '+(missing?'class="missing"':'')+' aria-label="'+label+'" title="'+label+'"><i style="height:'+Math.max(1,100*r.pv/peak)+'%"></i></button>';
 }).join('');
 $('first').textContent=a[0].date.slice(5);$('last').textContent=a.at(-1).date.slice(5);
 activate('daily','dayInfo',$('daily').lastElementChild);
}
function activate(id,output,b){
 if(!b)return;
 $(id).querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
 b.setAttribute('aria-pressed','true');$(output).textContent=b.title;
}
function heat(){
 const max=Math.max(1,...snapshot.heat.flat());
 const head='<b></b>'+snapshot.heat[0].map((_,i)=>'<span>'+(i%3?'':pad(i))+'</span>').join('');
 $('heat').innerHTML=head+snapshot.heat.map((row,w)=>'<b>'+F.week[w]+'</b>'+row.map((n,h)=>{
  const text=F.week[w]+' '+pad(h)+':00 – '+pad(h+1)+':00　'+fmt(n)+' 次';
  return '<button aria-label="'+text+'" title="'+text+'" style="background:rgba(0,103,99,'+(0.045+0.94*n/max)+')"></button>';
 }).join('')).join('');
 const buttons=Array.from($('heat').querySelectorAll('button'));
 activate('heat','slotInfo',buttons[Math.max(0,snapshot.heat.flat().indexOf(max))]);
}
for(const [id,output] of [['daily','dayInfo'],['heat','slotInfo']]){
 for(const type of ['click','focusin','mouseover'])$(id).addEventListener(type,e=>activate(id,output,e.target.closest('button')));
}
function render(data,message){
 snapshot=data;
 $('flag').textContent=message;$('flag').classList.toggle('warn',example);
 $('blank').hidden=Boolean(data);$('charts').hidden=$('download').hidden=!data;
 if(!data)$('blank').querySelector('h2').textContent=V.active?'暂时无法读取官网统计':'统计服务尚未接入';
 const missing='—';
 $('counts').innerHTML=[['今日浏览量',data?.todayPV],['近 30 日浏览量',data?.last30PV],['累计浏览量',data?.totalPV]].map(([title,n])=>'<div><span>'+(example?'模拟 · ':'')+title+'（PV）</span><b>'+(n==null?missing:fmt(n))+'</b></div>').join('');
 if(!data)return;
 $('sourceTag').textContent=example?'模拟数据 · 非真实访问':'官网统计 · 已同意的浏览量';
 $('dates').textContent=data.days[0].date+' — '+data.today;
 daily();heat();geo();ranking('sources','sources');ranking('rooms','halls');
}
async function show(sample){
 const token=++run;example=sample;
 press('live',!sample);press('sample',sample);
 if(sample){render(F.demo(),'演示模式　·　以下所有数字及地区均为模拟，用来体验图表，与真实访问无关。');return}
 if(!V.active){render(null,'尚未开始采集。横线表示无可用数据。');return}
 render(null,'正在读取…');$('blank').hidden=true;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
 try{
  const data=await V.summary(controller.signal);
  if(token!==run)return;
  if(!F.check(data))throw Error();
  const stamp=new Date(data.asOf).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
  render(data,(data.since?'累计自 '+data.since+' 起':'等待第一条统计记录')+'　·　更新于 '+stamp);
 }catch{if(token===run)render(null,'读取失败或汇总不完整，暂不展示数值。')}finally{clearTimeout(timer)}
}
$('sample').onclick=$('try').onclick=()=>{show(true);$('counts').scrollIntoView({block:'center'})};
$('live').onclick=()=>show(false);
$('world').onclick=()=>{domestic=false;geo()};$('local').onclick=()=>{domestic=true;geo()};
document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{range=+b.dataset.range;daily()});
$('download').onclick=()=>{
 if(!snapshot)return;
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([F.csv(snapshot,example)],{type:'text/csv;charset=utf-8'}));
 a.download=(example?'模拟数据-':'')+'乱弹来访足迹-'+snapshot.today+'.csv';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
function share(){
 $('link').value='https://www.x-lab.info/Tech-Human-Future/'+$('destination').value+'.html?via='+$('via').value;
 $('msg').textContent='';
}
$('destination').onchange=$('via').onchange=share;share();
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('msg').textContent='已复制，可粘贴到所选渠道。'}catch{$('link').focus();$('link').select();$('msg').textContent='请复制选中的链接。'}};
function settings(){
 const choice=V.choice();
 $('settings').hidden=!V.active;
 $('accept').disabled=choice==='yes'||choice==='blocked';
 $('state').textContent=V.active?({ask:'尚未同意，暂不计数。',blocked:'浏览器已请求谢绝跟踪，本站不计数。',yes:'当前浏览器已参与。',no:'当前浏览器不参与。'})[choice]:'官网尚未开启访问统计。当前没有统计上报，模拟图表在本机生成。';
}
$('accept').onclick=()=>{V.choose('yes');settings()};$('deny').onclick=()=>{V.choose('no');settings()};
window.addEventListener('storage',settings);settings();show(location.hash==='#demo');
})();
