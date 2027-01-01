/* Summary only. Neither the dashboard nor its demo needs access to individual visits. */
(()=>{
'use strict';
const day=86400000,iso=ms=>new Date(ms).toISOString().slice(0,10);
const weekday=date=>(new Date(date+'T00:00:00Z').getUTCDay()+6)%7;
const provinces=Object.fromEntries('11北京 12天津 13河北 14山西 15内蒙古 21辽宁 22吉林 23黑龙江 31上海 32江苏 33浙江 34安徽 35福建 36江西 37山东 41河南 42湖北 43湖南 44广东 45广西 46海南 50重庆 51四川 52贵州 53云南 54西藏 61陕西 62甘肃 63青海 64宁夏 65新疆'.split(' ').map(v=>['CN-'+v.slice(0,2),v.slice(2)]));
const halls={home:'节目首页',listen:'读稿与回听',stars:'乱弹星图',soundprint:'乱弹声纹',quotes:'乱弹金句馆',map:'乱弹人生地图',lab:'乱弹实验室',library:'乱弹书房',community:'听友共建',five:'五周年特展',stats:'来访足迹'};
const sources={direct:'直接或未知',internal:'站内链接',other:'其他网站',wechat:'微信',xiaoyuzhou:'小宇宙',bilibili:'哔哩哔哩',github:'GitHub',search:'搜索引擎',podcast:'其他播客平台',social:'其他社交平台'};
const labels={countries:'国家和地区',halls:'页面',sources:'来源',provinces:'大陆省级分布'};
const names={CN:'中国大陆',HK:'中国香港',MO:'中国澳门',TW:'中国台湾'};
let regions;
try{regions=new Intl.DisplayNames(['zh-CN'],{type:'region'})}catch{}
function name(dim,k){
 if(k==='merged')return '低频合并';
 if(k==='XX')return '未识别';
 if(dim==='countries')return names[k]||regions?.of(k)||k;
 return ({provinces,halls,sources})[dim][k]||'其他';
}
const sum=a=>a.reduce((s,v)=>s+v,0),valid=n=>Number.isSafeInteger(n)&&n>=0;
const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s;
function check(d){
 if(!d||d.version!==1||d.timezone!=='Asia/Shanghai'||!isDate(d.today)||!Number.isFinite(Date.parse(d.asOf))||
    iso(Date.parse(d.asOf)+28800000)!==d.today||!valid(d.totalPV)||!valid(d.last30PV)||!valid(d.todayPV)||
    d.totalPV<d.last30PV||!(d.totalPV===0?d.since===null:isDate(d.since)&&d.since<=d.today))return false;
 if(!Array.isArray(d.days)||d.days.length!==30||!d.days.every((v,i)=>v&&v.date===iso(Date.parse(d.today)-(29-i)*day)&&valid(v.pv)&&(!v.pv||v.date>=d.since))||
   d.days.at(-1).pv!==d.todayPV||sum(d.days.map(r=>r.pv))!==d.last30PV)return false;
 if(!Array.isArray(d.heat)||d.heat.length!==7||!d.heat.every((r,i)=>Array.isArray(r)&&r.length===24&&r.every(valid)&&sum(r)===sum(d.days.filter(v=>weekday(v.date)===i).map(v=>v.pv))))return false;
 for(const dim of Object.keys(labels)){
  const list=d[dim];
  if(!Array.isArray(list)||list.length>300||list.some(r=>!r||typeof r.key!=='string'||!valid(r.pv)||r.pv<1)||
    new Set(list.map(v=>v.key)).size!==list.length)return false;
  for(const {key,pv} of list){
   if(dim==='halls'){if(!Object.hasOwn(halls,key))return false;continue}
   if(key==='merged')continue;
   if(pv<5)return false;
   if(dim==='countries'&&!/^[A-Z]{2}$/.test(key)||dim==='sources'&&!Object.hasOwn(sources,key)||dim==='provinces'&&key!=='XX'&&!Object.hasOwn(provinces,key))return false;
  }
  const count=sum(list.map(v=>v.pv));
  if(dim==='provinces'){
   const cn=d.countries.find(v=>v.key==='CN');
   if(cn?count!==cn.pv:count>Math.min(4,d.countries.find(v=>v.key==='merged')?.pv||0))return false;
  }else if(count!==d.last30PV)return false;
 }
 return true;
}
// A separate deterministic example. Never replaces an unavailable live response.
function demo(){
 const today='2026-12-30',start=Date.parse(today)-29*day,heat=Array.from({length:7},()=>Array(24).fill(0));
 const days=Array.from({length:30},(_,i)=>{
  const date=iso(start+i*day),w=weekday(date);
  const values=Array.from({length:24},(_,h)=>Math.round(((i*13+h*11)%5+1)*(1+0.21*Math.floor(i/7))*(w>=5?1.5:1)*
    (1+4*Math.exp(-((h-8)**2)/4)+3*Math.exp(-((h-13)**2)/2)+6*Math.exp(-((h-21)**2)/5))));
  values.forEach((n,h)=>heat[w][h]+=n);
  return {date,pv:sum(values)};
 });
 const total=sum(days.map(r=>r.pv));
 function split(n,shares){
  const entries=Object.entries(shares),den=sum(Object.values(shares));let left=n;
  return entries.map(([key,v],i)=>{const pv=i===entries.length-1?left:Math.floor(v*n/den);left-=pv;return {key,pv}}).sort((a,b)=>b.pv-a.pv);
 }
 const countries=split(total,{CN:91,US:4,JP:2,SG:1,XX:2});
 return {version:1,timezone:'Asia/Shanghai',since:days[0].date,today,asOf:today+'T15:59:00Z',days,heat,totalPV:total,last30PV:total,todayPV:days.at(-1).pv,
   countries,provinces:split(countries[0].pv,{'CN-31':20,'CN-44':18,'CN-11':15,'CN-32':12,'CN-33':10,'CN-42':7,'CN-51':6,'CN-61':4,'CN-43':3,XX:5}),
   halls:split(total,{home:32,listen:22,stars:11,quotes:9,community:6,map:5,library:5,soundprint:4,five:3,lab:2,stats:1}),
   sources:split(total,{wechat:30,xiaoyuzhou:25,direct:18,search:8,github:6,bilibili:6,podcast:4,social:3})};
}
const week=['周一','周二','周三','周四','周五','周六','周日'];
function csv(d,simulated){
 if(!check(d))throw Error('invalid report');
 const records=[['数据性质','窗口起始日','窗口结束日','分组','标签','浏览量']];
 const add=(group,label,pv,from=d.days[0].date,to=d.today)=>records.push([simulated?'模拟数据':'本站汇总',from,to,group,label,pv]);
 add('总计','累计',d.totalPV,d.since||'');
 d.days.forEach(r=>add('按日',r.date,r.pv,r.date,r.date));
 d.heat.forEach((row,w)=>row.forEach((n,h)=>add('北京时间',week[w]+' '+h+'时',n)));
 for(const dim of Object.keys(labels))for(const v of d[dim])add(labels[dim],name(dim,v.key),v.pv);
 return '\uFEFF'+records.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n');
}
window.Footprints={check,demo,csv,name,week,weekday};
})();
