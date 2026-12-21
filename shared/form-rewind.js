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
 function legacyData(home,visitor,names,now=Date.now()){
  // Historical counters overlap with FormRank and each other. Never add sources.
  const resolve=projectAliases(names);
  const rows=(raw,limit,extract=v=>v)=>{
   const result=new Map();
   for(const [id,v] of Object.entries(raw||{})){
    const name=resolve(id),n=extract(v);
    if(name&&Number.isSafeInteger(n)&&n>0&&n<=limit)result.set(name,Math.max(result.get(name)||0,n));
   }
   return [...result].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  };
  const validDate=n=>Number.isSafeInteger(n)&&n>0&&n<=now?n:null;
  const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:null;
  return {opens:rows(home?.visits,100000,v=>v&&validDate(v.last)?v.count:null),
   visits:rows(visitor?.projectVisits,1000000),duration:rows(visitor?.projectMs,315360000000),
   firstSeen:validDate(visitor?.firstSeen),totalMs:bounded(visitor?.totalMs,315360000000),
   visitCount:bounded(visitor?.visitCount,Number.MAX_SAFE_INTEGER)};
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
 return Object.freeze({browserHistory,legacyData,firstYear,schedule,availableYears,selectYear,countdown,count,yearlyRows,monthlyRows});
});
