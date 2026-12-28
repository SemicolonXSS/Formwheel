// PREDICT official season — trusted server computation, never localStorage balances.
// Virtual chips only: no currency, purchase, withdrawal, prizes or Rapid.
import {STARTING_BALANCE,DAILY_VISIT_POINTS,MIN_BUY_CENTS,dayKey,portfolioBalance,portfolioSummary,buyPosition,sellPosition,settleLifecycle} from './rank-market-core.mjs?v=8';
export const RANKED_PATH='formwheelV2/predictRankedV1';
export const SEASON='2026-27-v1', TRADE_LIMIT=20, REQUEST_TTL=24*60*60*1000, MAX_STAKE=10000000000, TOP_LIMIT=100;
export const KINDS=['join','claim','buy','sell','leave','rename'];
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const validAlias=a=>typeof a==='string'&&/^P-[A-F0-9]{12}$/.test(a);
const validId=s=>typeof s==='string'&&/^[a-z0-9-]{1,80}$/.test(s);
// Public, user-chosen nickname; the random alias remains the stable identity.
// Empty means restore the default alias. Reject contacts, markup and staff impersonation.
export function validNickname(value){
 if(typeof value!=='string')return false;
 if(value==='')return true;
 if(!/^[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_-][A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_ ;-]{0,18}[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_-]$/.test(value))return false;
 const compact=value.toLowerCase().replace(/[ _;-]/g,'');
 return !/^[0-9]{7,}$/.test(compact)&&!/^p[0-9a-f]{12}$/.test(compact)&&
  !/^(admin|administrator|moderator|staff|official|formwheel|관리자|운영자|공식|스태프)$/.test(compact);
}
export function validRequest(r,seq,now){
 if(!isObject(r)||Object.keys(r).length!==(r.kind==='rename'?6:5)||!KINDS.includes(r.kind)||!integer(r.seq,1,100000000)||r.seq!==seq||!integer(r.createdAt,0,now)||!integer(r.stake,0,MAX_STAKE))return false;
 if(r.kind!=='leave'&&now-r.createdAt>REQUEST_TTL)return false;
 if(r.kind==='rename')return r.projectId===''&&r.stake===0&&validNickname(r.nickname);
 if(Object.hasOwn(r,'nickname'))return false;
 if(r.kind==='buy')return validId(r.projectId)&&r.stake>0;
 if(r.kind==='sell')return validId(r.projectId)&&r.stake===0;
 return r.projectId===''&&r.stake===0;
}
function ledgerFrom(raw){
 if(!isObject(raw)||raw.season!==SEASON||!validAlias(raw.alias)||typeof raw.active!=='boolean'||!integer(raw.cash)||!integer(raw.claimDay)||!integer(raw.tradeDay)||!integer(raw.tradeCount,0,TRADE_LIMIT)||!integer(raw.createdAt)||!integer(raw.updatedAt))return null;
 const positions=raw.positions??[];
 if(!Array.isArray(positions)||positions.length>72||positions.some(p=>!isObject(p)||p.status!=='open'||!validId(p.id)||!integer(p.stake,1,100000000000)||!integer(p.entryRank,1,100000)||!integer(p.boughtAt)||!integer(p.quoteAt)||![2,3,4].includes(p.model)||typeof p.name!=='string'||!p.name||p.name.length>120)||new Set(positions.map(p=>p.id)).size!==positions.length)return null;
 const {nickname,...rest}=raw;
 return {...rest,positions,...(validNickname(nickname)&&nickname?{nickname}:{})};
}
const base=l=>(l.cash+l.positions.reduce((sum,p)=>sum+p.stake,0))/100;
const updatePositions=(ledger,positions,now)=>{
 const cash=portfolioBalance(positions,base(ledger));
 return {...ledger,cash,positions:positions.filter(p=>p.status==='open'),updatedAt:now};
};
const receipt=(seq,status,code,now)=>({seq,status,code,processedAt:now});
export function valuation(ledger,market,now){
 const l=ledgerFrom(ledger);if(!l)return null;
 try{const summary=portfolioSummary(l.positions,base(l),market,now);return summary.net===null?null:summary.net}catch{return null}
}
// Admin transaction callback. Atomic removal + sequence + receipt + ledger
// guarantee a queued command can never pay twice even after retries/crashes.
export function processAccount(raw,{market=null,now,alias,banned=false}){
 if(!isObject(raw))return undefined;
 let ledger=ledgerFrom(raw.ledger),changed=false;
 if(ledger&&market){
  const next=settleLifecycle(ledger.positions,market,now);
  if(next!==ledger.positions){ledger=updatePositions(ledger,next,now);changed=true}
 }
 if(!raw.request)return changed?{...raw,ledger}:undefined;
 const lastSeq=integer(raw.seq,0,99999999)?raw.seq:0,seq=lastSeq+1,r=raw.request;
 if(integer(r?.createdAt)&&r.createdAt>now)return changed?{...raw,ledger}:undefined;
 const finish=(status,code)=>{const result={seq,receipt:receipt(seq,status,code,now)};if(ledger)result.ledger=ledger;return result};
 if(raw.ledger&&!ledger)return { ...raw,request:null,seq,receipt:receipt(seq,'rejected','ledger-invalid',now) };
 if(!validRequest(r,seq,now))return finish('rejected','invalid-or-expired');
 if(banned&&r.kind!=='leave')return finish('rejected','banned');
 if(r.kind==='join'){
  if(!ledger){if(!validAlias(alias))throw Error('invalid generated alias');ledger={season:SEASON,alias,active:true,cash:STARTING_BALANCE*100,positions:[],claimDay:dayKey(r.createdAt),tradeDay:dayKey(now),tradeCount:0,createdAt:now,updatedAt:now};return finish('accepted','joined')}
  ledger={...ledger,active:true,updatedAt:now};return finish('accepted','resumed');
 }
 if(!ledger)return finish('rejected','join-required');
 if(r.kind==='leave'){ledger={...ledger,active:false,updatedAt:now};return finish('accepted','left')}
 if(!ledger.active)return finish('rejected','join-required');
 if(r.kind==='rename'){
  const {nickname,...rest}=ledger;
  ledger={...rest,...(r.nickname?{nickname:r.nickname}:{}),updatedAt:now};
  return finish('accepted','renamed');
 }
 if(r.kind==='claim'){
  const day=dayKey(r.createdAt);
  if(day<=ledger.claimDay)return finish('rejected','already-claimed');
  if(!integer(ledger.cash+DAILY_VISIT_POINTS*100))return finish('rejected','balance-limit');
  ledger={...ledger,cash:ledger.cash+DAILY_VISIT_POINTS*100,claimDay:day,updatedAt:now};return finish('accepted','claimed');
 }
 if(!market)return finish('rejected','market-unavailable');
 const tradeDay=dayKey(now),tradeCount=ledger.tradeDay===tradeDay?ledger.tradeCount:0;
 if(tradeCount>=TRADE_LIMIT)return finish('rejected','daily-trade-limit');
 try{
  let next;
  if(r.kind==='buy'){
   if(r.stake<MIN_BUY_CENTS)return finish('rejected','minimum-buy');
   if(r.stake>ledger.cash)return finish('rejected','insufficient-balance');
   if(ledger.positions.some(p=>p.id===r.projectId))return finish('rejected','already-owned');
   const amount=(r.stake/100).toFixed(2);
   next=buyPosition(ledger.positions,market,r.projectId,amount,base(ledger),now);
  }else{
   if(!ledger.positions.some(p=>p.id===r.projectId))return finish('rejected','not-owned');
   next=sellPosition(ledger.positions,market,r.projectId,now);
  }
  ledger={...updatePositions(ledger,next,now),tradeDay,tradeCount:tradeCount+1};
  return finish('accepted',r.kind==='buy'?'bought':'sold');
 }catch{return finish('rejected','trade-unavailable')}
}
// All ranked users use the same fresh official quote; stale/unpriced rows
// never appear with invented prices. No public UIDs, emails or holdings.
export function buildLeaderboard(accounts,market,now,bannedUids=new Set()){
 const active=Object.entries(isObject(accounts)?accounts:{}).filter(([uid])=>!bannedUids.has(uid)).map(([,a])=>ledgerFrom(a?.ledger)).filter(l=>l?.active);
 const base={schema:1,season:SEASON,updatedAt:now,activeCount:active.length};
 if(!market)return {...base,status:'quote-unavailable',rankedCount:0,excludedCount:active.length,rows:[]};
 const entries=active.map(l=>({alias:l.alias,...(l.nickname?{nickname:l.nickname}:{}),netCents:valuation(l,market,now)})).filter(r=>integer(r.netCents)).sort((a,b)=>b.netCents-a.netCents||a.alias.localeCompare(b.alias));
 let rank=0,prior;
 const rows=entries.slice(0,TOP_LIMIT).map((r,i)=>{if(i===0||prior!==r.netCents)rank=i+1;prior=r.netCents;return {...r,rank}});
 return {...base,status:'ready',quoteAt:market.at,rankedCount:entries.length,excludedCount:active.length-entries.length,rows};
}
