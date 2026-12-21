/* FORM REWIND: annual release dates and privacy-safe public data. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.FormRewind=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const firstYear=2026, day=86400000, kst=9*3600000;
 function schedule(now=Date.now()){
  const date=new Date(now+kst), year=date.getUTCFullYear();
  const end=Date.UTC(year+1,0,1)-kst, start=end-10*day;
  return {year,start,end,open:year>=firstYear&&now>=start&&now<end,
   next:now<start?start:Date.UTC(year+2,0,1)-kst-10*day};
 }
 function availableYears(now=Date.now()){
  const s=schedule(now), max=s.open?s.year:s.year-1;
  return Array.from({length:Math.max(0,max-firstYear+1)},(_,i)=>max-i);
 }
 function selectYear(value,now=Date.now()){
  const years=availableYears(now);
  if(value===null||value===undefined||value==="")return years[0]??null;
  return /^\d{4}$/.test(String(value))&&years.includes(Number(value))?Number(value):null;
 }
 function countdown(target,now=Date.now()){
  const seconds=Math.max(0,Math.ceil((target-now)/1000));
  return {days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};
 }
 function count(v){return Number.isSafeInteger(v)&&v>=0?v:null}
 function yearlyRows(analytics,year,now=Date.now()){
  if(analytics?.schema!==1||!analytics.daily||typeof analytics.daily!=="object")return [];
  const today=new Date(now+kst).toISOString().slice(0,10);
  return Object.entries(analytics.daily).filter(([date,n])=>{
   if(!new RegExp("^"+year+"-\\d{2}-\\d{2}$").test(date)||date>today||count(n)===null||n<5)return false;
   const t=Date.parse(date);
   return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===date;
  }).sort((a,b)=>a[0].localeCompare(b[0]));
 }
 function monthlyRows(rows){
  const months=new Map();
  for(const [date,n] of rows){const month=date.slice(0,7);months.set(month,(months.get(month)||0)+n)}
  return [...months];
 }
 function projectAliases(names){
  const key=s=>String(s).toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"");
  const aliases=new Map();
  for(const [id,[name]] of Object.entries(names)){aliases.set(key(id),name);aliases.set(key(name),name)}
  if(names["optical-chaos-v4"])aliases.set("opticalchaos",names["optical-chaos-v4"][0]);
  if(names.typing)aliases.set("typinglab",names.typing[0]);
  return id=>aliases.get(key(id))||aliases.get(key(id).replace(/^formwheel(?=.+)/,""));
 }
 function browserHistory(active,guest,names,now=Date.now()){
  const resolve=projectAliases(names),groups=new Map(Object.values(names));
  const parse=raw=>{
   const found=new Map();
   for(const [id,v] of Object.entries(raw?.visits||{})){
    const name=resolve(id);
    if(!name||!Number.isSafeInteger(v?.count)||v.count<1||v.count>100000||!Number.isSafeInteger(v.last)||v.last<1||v.last>now)continue;
    const old=found.get(name);
    if(!old||v.count>old.count||(v.count===old.count&&v.last>old.last))found.set(name,{name,group:groups.get(name),count:v.count,last:v.last});
   }
   return [...found.values()];
  };
  const current=parse(active),saved=parse(guest);
  return current.length?{rows:current,source:"현재 브라우저 저장본"}:{rows:saved,source:"보관된 게스트 저장본"};
 }
 // Derived only from existing browser counts; no new tracking or cross-user ranking.
 function usageType(rows){
  if(!Array.isArray(rows)||!rows.length)return null;
  const groups=new Map();let total=0;
  for(const {group,count:n} of rows){
   if(typeof group!=="string"||count(n)===null||!n)continue;
   groups.set(group,(groups.get(group)||0)+n);total+=n;
  }
  if(!total)return null;
  const sorted=[...groups].sort((a,b)=>b[1]-a[1]),[group,n]=sorted[0];
  const labels={"퍼즐":"퍼즐 탐험가","리듬":"리듬 탐험가","반응":"순발력 탐험가","학습":"지식 탐험가","창작":"창작 탐험가","도구":"도구 탐험가","게임":"게임 탐험가"};
  return {label:n*2>total?(labels[group]||"프로젝트 탐험가"):"다채로운 탐험가",group:n*2>total?group:null,percent:Math.round(n/total*100)};
 }
 const checkpoints=Object.freeze([1000,2000,3000,5000,7500,9000,10000]);
 function adventure(value){
  const n=count(value);if(n===null)return null;
  return {count:n,percent:Math.min(100,n/100),remaining:Math.max(0,10000-n),next:checkpoints.find(x=>x>n)??null,reached:checkpoints.filter(x=>x<=n)};
 }
 function shareUrl(year){return "https://semicolonxss.github.io/Formwheel/rewind.html?year="+year+"&utm_source=rewind&utm_medium=share";}
 return Object.freeze({usageType,adventure,checkpoints,shareUrl,browserHistory,firstYear,schedule,availableYears,selectYear,countdown,count,yearlyRows,monthlyRows});
});
