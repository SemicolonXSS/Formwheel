// Read-only comparison of actual published FormRank quotes. No prediction or ranking changes.
import {currentPublishedMarket,dayKey} from './rank-market-core.mjs';
const validId=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const validRank=n=>Number.isSafeInteger(n)&&n>=1&&n<=100000;
const validScore=n=>Number.isFinite(n)&&n>=0&&n<=100000&&Math.round(n*100)/100===n;
const validAt=n=>Number.isSafeInteger(n)&&n>0;
const validHeader=m=>m&&validAt(m.at)&&Number.isSafeInteger(m.day)&&dayKey(m.at)===m.day&&[2,3,4].includes(m.model);
// Compact arrays, not a second score formula; only published server-known rows.
export function compactQuote(m){
 if(!validHeader(m)||!Array.isArray(m.rows)||!m.rows.length||m.rows.length>10000)return null;
 const ids=new Set(),rows=[];
 for(const r of m.rows){
  if(!r||!validId(r.id)||ids.has(r.id)||!validRank(r.rank)||!validScore(r.score)||r.serverKnown!==true)return null;
  ids.add(r.id);rows.push([r.id,r.rank,r.score]);
 }
 return {at:m.at,day:m.day,model:m.model,rows};
}
export function readCompact(s){
 if(!validHeader(s)||!Array.isArray(s.rows)||!s.rows.length||s.rows.length>10000)return null;
 const ids=new Set();
 for(const r of s.rows){if(!Array.isArray(r)||r.length!==3||!validId(r[0])||ids.has(r[0])||!validRank(r[1])||!validScore(r[2]))return null;ids.add(r[0]);}
 return s;
}
// Preserve earliest actually archived quote of today, latest distinct previous publication,
// and last actual quote from yesterday. Compact, bounded three snapshots; no per-user data.
export function advanceMovementHistory(previous,market){
 const now=compactQuote(market);if(!now)return null;
 const old=compactQuote(previous?.market),history=previous?.movementHistory?.schema===1?previous.movementHistory:null;
 const compatible=s=>{const x=readCompact(s);return x&&x.model===now.model&&x.at<now.at?x:null};
 const recent=compatible(old)||compatible(history?.recent);
 const start=compatible(history?.start);
 const dayStart=start?.day===now.day?start:recent?.day===now.day?recent:now;
 const existingYesterday=compatible(history?.yesterday);
 const yesterday=recent?.day===now.day-1?recent:existingYesterday?.day===now.day-1?existingYesterday:null;
 return {schema:1,...(recent?{recent}:{}),start:dayStart,...(yesterday?{yesterday}:{})};
}
export function compareMovers(data,range='recent',now=Date.now()){
 const market=currentPublishedMarket(data,now);if(!market)return {status:'unavailable'};
 const current=compactQuote(market);if(!current)return {status:'unavailable'};
 const history=data.movementHistory?.schema===1?data.movementHistory:null;
 let baseline=readCompact(history?.[range]),source='actual';
 if(baseline&&(baseline.model!==current.model||baseline.at>=current.at||(range==='start'&&baseline.day!==current.day)||(range==='yesterday'&&baseline.day!==current.day-1)))baseline=null;
 // The existing published prior is a reconstruction using the current catalog, not the
 // historical live market. Only use explicitly selected yesterday with honest labeling.
 if(!baseline&&range==='yesterday'&&market.prior&&market.prior.day===current.day-1&&market.prior.model===current.model){baseline=compactQuote(market.prior);source='reconstructed';}
 if(!baseline||baseline.at>=current.at)return {status:'pending',currentAt:current.at,range};
 const old=new Map(baseline.rows.map(([id,rank,score])=>[id,{rank,score}]));
 const rows=[],newEntries=[];
 for(const r of market.rows){const p=old.get(r.id);if(!p){newEntries.push({id:r.id,name:r.name,rank:r.rank,score:r.score});continue;}
  rows.push({id:r.id,name:r.name,icon:r.icon,url:r.url,rank:r.rank,previousRank:p.rank,score:r.score,previousScore:p.score,rankChange:p.rank-r.rank,scoreChange:Math.round((r.score-p.score)*100)/100});old.delete(r.id);
 }
 const stable=(a,b)=>a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id);
 const up=rows.filter(r=>r.rankChange>0).sort((a,b)=>b.rankChange-a.rankChange||b.scoreChange-a.scoreChange||stable(a,b));
 const down=rows.filter(r=>r.rankChange<0).sort((a,b)=>a.rankChange-b.rankChange||a.scoreChange-b.scoreChange||stable(a,b));
 const flat=rows.filter(r=>r.rankChange===0).sort((a,b)=>a.rank-b.rank||stable(a,b));
 const scoreUp=rows.filter(r=>r.scoreChange>0).sort((a,b)=>b.scoreChange-a.scoreChange||b.rankChange-a.rankChange||stable(a,b));
 const scoreDown=rows.filter(r=>r.scoreChange<0).sort((a,b)=>a.scoreChange-b.scoreChange||a.rankChange-b.rankChange||stable(a,b));
 return {status:'ready',range,source,currentAt:current.at,baselineAt:baseline.at,up,down,flat,scoreUp,scoreDown,newEntries,missing:[...old.keys()],compared:rows.length};
}
