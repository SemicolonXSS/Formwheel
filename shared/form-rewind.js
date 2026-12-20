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
 return Object.freeze({firstYear,schedule,availableYears,selectYear,countdown,count,yearlyRows,monthlyRows});
});
