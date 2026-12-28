// FormRank analysis uses actual archived quotes. Sampling selects at most one stored
// record per cutoff; it neither reconstructs records nor interpolates values.
import {kstDate,selectTimelineQuote} from './rank-timeline-core.mjs';
export const HOUR=3600000, DAY=24*HOUR, KST=9*HOUR;
export const RANGE_HOURS=Object.freeze({1:24,7:168,30:720});
export function timelineSamplePlan(end,days,firstAt=null){
 if(!Number.isSafeInteger(end)||end<1||!Object.hasOwn(RANGE_HOURS,days))return null;
 const start=end-RANGE_HOURS[days]*HOUR,step=Number(days)===1?HOUR:DAY;
 const from=Number.isSafeInteger(firstAt)&&firstAt>0?Math.max(start,firstAt):start;
 if(from>end)return {start,end,step,from,cutoffs:[]};
 // Hourly or KST-day-end cutoffs, plus the real archive start and selected endpoint.
 const cutoffs=new Set([from,end]);
 const next=Math.floor((from+KST)/step+1)*step-KST-1;
 for(let at=next;at<end;at+=step)if(at>from)cutoffs.add(at);
 return {start,end,step,from,cutoffs:[...cutoffs].sort((a,b)=>a-b)};
}
export function archivedQuoteURL(base,at,date=kstDate(at)){
 const query=new URLSearchParams({orderBy:'"$key"',endAt:JSON.stringify(String(at)),limitToLast:'1'});
 return base+'days/'+date+'.json?'+query;
}
export function uniqueSampleQuotes(quotes,plan){
 if(!plan)return [];
 const byTime=new Map();
 for(const q of quotes||[])if(q&&Number.isSafeInteger(q.at)&&q.at>=plan.from&&q.at<=plan.end&&Array.isArray(q.rows))byTime.set(q.at,q);
 return [...byTime.values()].sort((a,b)=>a.at-b.at);
}
export function projectHistory(quotes,id){
 return (quotes||[]).map(q=>({at:q.at,row:q.rows.find(r=>r.id===id)||null}));
}
export function compareTimelineRows(a,b){
 const first=new Map((a?.rows||[]).map(r=>[r.id,r])),second=new Map((b?.rows||[]).map(r=>[r.id,r]));
 const ids=new Set([...first.keys(),...second.keys()]);
 return [...ids].map(id=>{
  const before=first.get(id)||null,after=second.get(id)||null;
  return {id,name:after?.name||before?.name||id,before,after,
   rankGain:before&&after?before.rank-after.rank:null,
   scoreDelta:before&&after?Math.round((after.score-before.score)*100)/100:null};
 }).sort((a,b)=>(a.after?.rank??Infinity)-(b.after?.rank??Infinity)||(a.before?.rank??Infinity)-(b.before?.rank??Infinity)||a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id));
}
export function createArchiveReader(base,fetchJson,clock=Date.now){
 const cache=new Map(),TTL=2*60000,LIMIT=192;
 async function read(at,signal,date=kstDate(at)){
  if(signal?.aborted)throw Error('aborted');
  const url=archivedQuoteURL(base,at,date),hit=cache.get(url);
  if(hit&&clock()-hit.saved<TTL)return hit.value;
  const result=await fetchJson(url,signal);
  if(signal?.aborted)throw Error('aborted');
  const value=selectTimelineQuote(result,at,date!==kstDate(at));
  // Enforce the exact requested date even when the previous-day option is used.
  const selected=value&&kstDate(value.at)===date?value:null;
  cache.set(url,{value:selected,saved:clock()});
  while(cache.size>LIMIT)cache.delete(cache.keys().next().value);
  return selected;
 }
 async function lookup(at,signal,firstAt=null){
  if(Number.isSafeInteger(firstAt)&&at<firstAt)return null;
  const value=await read(at,signal);if(value)return value;
  return read(at,signal,kstDate(at-DAY));
 }
 async function sample(plan,signal,progress=()=>{}){
  if(!plan)return {quotes:[],failed:0,requested:0};
  const cutoffs=plan.cutoffs,quotes=[],failures=[];
  let next=0,complete=0;
  // Keep Firebase read burst bounded while every response requests one snapshot only.
  const worker=async()=>{
   while(next<cutoffs.length&&!signal?.aborted){
    const at=cutoffs[next++];
    try{quotes.push(await read(at,signal));}catch(e){if(signal?.aborted)throw e;failures.push(at)}
    progress(++complete,cutoffs.length);
   }
  };
  await Promise.all(Array.from({length:Math.min(4,cutoffs.length)},worker));
  if(signal?.aborted)throw Error('aborted');
  return {quotes:uniqueSampleQuotes(quotes,plan),failed:failures.length,requested:cutoffs.length};
 }
 return {lookup,sample,clear:()=>cache.clear()};
}
