// Historical public FormRank quotes only. Never reconstruct old rankings.
import {compactQuote,readCompact} from './rank-movers-core.mjs';
import {dayKey} from './rank-market-core.mjs';
const KST=9*3600000;
export function kstDate(at){return new Date(at+KST).toISOString().slice(0,10)}
export function kstMinute(at){return new Date(at+KST).toISOString().slice(0,16)}
export function parseKstMinute(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return null;
 const at=Date.parse(value+':00+09:00');return Number.isFinite(at)&&kstMinute(at)===value?at:null;
}
const safeName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=120;
function decorate(quote,market){
 const names=Object.fromEntries((market?.rows||[]).filter(r=>safeName(r.name)).map(r=>[r.id,r.name]));
 return {...quote,rows:quote.rows.map(([id,rank,score])=>[id,rank,score,names[id]||id])};
}
export function timelineQuotes(publication){
 const current=compactQuote(publication?.market);if(!current)return [];
 const names=publication.market,history=publication?.movementHistory?.schema===1?publication.movementHistory:null;
 const quotes=new Map();
 for(const key of ['yesterday','start','recent']){
  const s=readCompact(history?.[key]);if(s&&s.at<=current.at)quotes.set(s.at,decorate(s,names));
 }
 quotes.set(current.at,decorate(current,names));
 return [...quotes.values()].sort((a,b)=>a.at-b.at);
}
export function readTimelineQuote(s){
 if(!s||!Array.isArray(s.rows)||!s.rows.every(r=>Array.isArray(r)&&r.length===4&&safeName(r[3])))return null;
 const core={...s,rows:s.rows.map(r=>r.slice(0,3))};
 if(!readCompact(core))return null;
 return {...s,rows:s.rows.map(([id,rank,score,name])=>({id,rank,score,name})).sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id))};
}
export function selectTimelineQuote(records,at,allowPreviousDay=false){
 if(!Number.isSafeInteger(at)||at<1)return null;
 return Object.entries(records||{}).map(([key,s])=>String(s?.at)===key?readTimelineQuote(s):null)
 .filter(s=>s&&s.at<=at&&(s.day===dayKey(at)||(allowPreviousDay&&s.day===dayKey(at)-1))).sort((a,b)=>b.at-a.at)[0]||null;
}
