import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {MAX_DAILY,dayKey,closingAt,placeForecast,settleForecasts,readForecasts,writeForecasts,summary,readVisits,writeVisits,visitCredit} from "../shared/rank-market-core.mjs";
const now=Date.UTC(2026,11,27,8),day=dayKey(now);
const rows=Array.from({length:7},(_,i)=>({id:"project-"+i,name:"Project "+i,serverKnown:true,score:100+i,rank:i+1}));
const today={day,at:now-10000,model:4,rows};
const place=(f,id=rows[0].id,metric="score",direction="up")=>placeForecast(f,today,id,metric,direction,now);
const tomorrow=(values,extra={})=>({day:day+1,at:now+86400000,model:4,rows,prior:{day,at:closingAt(day)-1000,model:4,rows:values},...extra});
test("one per project and five per KST day; reject fallback, stale, and near-midnight placement",()=>{
 let f=[];for(let i=0;i<MAX_DAILY;i++)f=place(f,rows[i].id);
 assert.throws(()=>place(f,rows[0].id),/이미/);assert.throws(()=>place(f,rows[6].id),/5개/);
 assert.throws(()=>placeForecast([],null,rows[0].id,"score","up",now),/최신/);
 assert.throws(()=>placeForecast([],{...today,at:now-3600001},rows[0].id,"score","up",now),/최신/);
 const late=closingAt(day)-10*60000;
 assert.throws(()=>placeForecast([],{...today,at:late},rows[0].id,"score","up",late),/마감/);
 assert.throws(()=>placeForecast([],{...today,rows:[{...rows[0],serverKnown:false}]},rows[0].id,"score","up",now),/프로젝트/);
});
test("settle score and rank directions with real day's final snapshot, once; no stake, no losses",()=>{
 let f=place([],rows[0].id,"score","up");f=place(f,rows[1].id,"rank","up");f=place(f,rows[2].id,"rank","down");f=place(f,rows[3].id,"score","down");
 const final=[{...rows[0],score:104},{...rows[1],rank:1},{...rows[2],rank:2},{...rows[3]}];
 assert.equal(settleForecasts(f,today,now),f);
 const result=settleForecasts(f,tomorrow(final),now+86400000);
 assert.deepEqual(result.map(r=>r.status),["correct","correct","wrong","tie"]);
 assert.equal(summary(result).points,300);assert.equal(summary(result).accuracy,67);
 assert.equal(settleForecasts(result,tomorrow(final),now+86400000),result);
});
test("no fabricated historical outcome on missing history, incompatible model or stale same quote",()=>{
 const f=place([]);
 for(const prior of [undefined,{day,at:today.at,model:4,rows},{day,at:closingAt(day)-1,model:3,rows},{day,at:closingAt(day)-1,model:4,rows:[]}]){
  const result=settleForecasts(f,tomorrow(rows,{prior}),now+86400000);
  assert.equal(result[0].status,"void");assert.equal(summary(result).points,100);
 }
 assert.equal(settleForecasts(f,{...today,day:day+2,at:now+172800000},now+172800000)[0].status,"void");
});
test("local storage reload, invalid records isolated",()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
 assert.deepEqual(readForecasts(storage),[]);
 const f=place([]);writeForecasts(storage,f);assert.deepEqual(readForecasts(storage),f);
 writeForecasts(storage,[f[0],f[0]]);assert.throws(()=>readForecasts(storage));
 raw="{broken";assert.throws(()=>readForecasts(storage));
});
// Use the exact Hub ranking source, not a duplicate market score formula.
test("market quotes agree with Hub score, rank and prior snapshot; stale data never becomes a quote",()=>{
 const hub=readFileSync(new URL("../assets/app.js",import.meta.url),"utf8");
 const catalog=hub.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0],warning=hub.match(/const constructionWarnings = \{[\s\S]*?\n\};/)[0];
 const maturity=hub.slice(hub.indexOf("const projectMaturity ="),hub.indexOf("const maturityLabel"));
 const ranking=hub.slice(hub.indexOf("const formRankRoutes="),hub.indexOf("const autoOption"));
 const daily=hub.slice(hub.indexOf("function dailyPick("),hub.indexOf("(()=>{",hub.indexOf("function kstDay(")));
 const context=vm.createContext({URL,Date,now,day,escapeHTML:s=>String(s)});
 vm.runInContext(catalog+"\n"+warning+"\n"+maturity+"\n"+ranking+"\n"+daily,context);
 const run=s=>vm.runInContext(s,context);
 run(`formRankSnapshot={schema:2,updatedAt:now,league:{model:4,day,snapshotAt:now,
  projects:{parking:{activityQualified:true,points:{growth:6,weekUsers:18}},escape:{updatedAt:now-1000}},
  previous:{day:day-1,model:4,snapshotAt:now-86400000,projects:{parking:{activityQualified:true,points:{growth:2,weekUsers:6}},escape:{updatedAt:now-1000-86400000}}}},
  picks:{day,ids:["parking","escape","atom","ai"],previous:{day:day-1,ids:["eokgga","pulse","grid","code"]},totals:{parking:3,escape:2,atom:2,ai:1,eokgga:3,pulse:2,grid:2,code:1}}};`);
 assert.equal(run("formRankMarketSnapshot(now).rows.filter(r=>r.serverKnown).length"),2);
 assert.equal(run("formRankMarketSnapshot(now).rows.length"),run("projects.filter(p=>!p.mergedInto).length"));
 assert.equal(run(`formRankMarketSnapshot(now).rows.every(q=>{const r=[...formRankBuildView(now).values()].find(r=>formRankKey(r.project)===q.id);return q.score===r.score&&q.rank===r.rank&&q.delta===r.delta&&q.description===r.project.description&&q.url===r.project.url})`),true);
 assert.equal(run("formRankMarketSnapshot(now).prior.rows.length"),2);
 assert.equal(run("formRankMarketSnapshot(now+3600001)"),null);
 assert.equal(run("formRankSnapshot=null;formRankMarketSnapshot(now)"),null);
});

test("PREDICT opens with 100 P and grants 10 P for each subsequent KST first visit, never for refresh or skipped days",()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
 let profile=visitCredit(readVisits(storage),now);writeVisits(storage,profile);
 assert.equal(summary([],profile).points,100);assert.equal(visitCredit(readVisits(storage),now+1000).days,0);
 profile=visitCredit(readVisits(storage),closingAt(day)+1000);writeVisits(storage,profile);assert.equal(summary([],profile).points,110);
 profile=visitCredit(readVisits(storage),closingAt(day)+1000);assert.equal(summary([],profile).points,110);
 profile=visitCredit(profile,now+4*86400000);assert.equal(summary([],profile).points,120);
 assert.equal(summary([],visitCredit(profile,now)).points,120);
});

import {chipCents,rankReturn,buyPosition,sellPosition,portfolioBalance,portfolioSummary,investmentQuote,readPortfolio,writePortfolio} from "../shared/rank-market-core.mjs";
test("rank-based chip return: one position is ±5%, two are ±10%, losses cannot exceed investment",()=>{
 assert.deepEqual(rankReturn(10000,10,9),{percent:5,value:10500,profit:500});
 assert.deepEqual(rankReturn(10000,10,8),{percent:10,value:11000,profit:1000});
 assert.deepEqual(rankReturn(10000,10,12),{percent:-10,value:9000,profit:-1000});
 assert.deepEqual(rankReturn(10000,40,1),{percent:195,value:29500,profit:19500});
 assert.deepEqual(rankReturn(10000,1,80),{percent:-100,value:0,profit:-10000});
 assert.deepEqual(rankReturn(123,10,10),{percent:0,value:123,profit:0});
 assert.equal(chipCents("0.01"),1);assert.equal(chipCents("12.34"),1234);
 for(const v of ["0","-2","1.001","1e5","Infinity","", "NaN"])assert.throws(()=>chipCents(v));
});
const portfolioFixture=(r,at=now,model=4)=>({...today,at,day:dayKey(at),model,rows:[{...rows[0],rank:r},{...rows[1],rank:20}]});
test("deposit debits available chips; sell at current official rank returns appreciated/depreciated chips once",()=>{
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"100",100,now);
 assert.equal(portfolioBalance(p,100),0);assert.equal(portfolioSummary(p,100,portfolioFixture(8),now).total,11000);
 assert.throws(()=>buyPosition(p,portfolioFixture(10),rows[1].id,"3",100,now),/부족/);
 assert.throws(()=>buyPosition(p,portfolioFixture(10),rows[0].id,"3",100,now),/부족/);
 const gained=sellPosition(p,portfolioFixture(8,now+1),rows[0].id,now+1);
 assert.equal(portfolioBalance(gained,100),11000);
 assert.equal(gained[0].proceeds,11000);
 assert.throws(()=>sellPosition(gained,portfolioFixture(8),rows[0].id,now),/아니에요/);
 const lost=sellPosition(p,portfolioFixture(12,now+1),rows[0].id,now+1);
 assert.equal(portfolioBalance(lost,100),9000);
 const zero=sellPosition(p,portfolioFixture(36,now+1),rows[0].id,now+1);
 assert.equal(portfolioBalance(zero,100),0);
});
test("stale/absent quotes cannot trade and scoring-model changes refund only principal",()=>{
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"30",100,now);
 assert.equal(investmentQuote(p[0],null,now),null);
 assert.equal(portfolioSummary(p,100,null,now).total,null);
 assert.throws(()=>sellPosition(p,portfolioFixture(10,now-1),rows[0].id,now),/최신/);
 assert.throws(()=>sellPosition(p,{...portfolioFixture(10),rows:[]},rows[0].id,now),/최신/);
 assert.throws(()=>buyPosition([],portfolioFixture(10,now-3600001),rows[0].id,"3",100,now),/최신/);
 const refunded=sellPosition(p,portfolioFixture(2,now+10,3),rows[0].id,now+10);
 assert.equal(refunded[0].status,"refunded");assert.equal(portfolioBalance(refunded,100),10000);
});
test("investments persist, retain previous predictions and daily visit credits without resetting or duplicating",()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"23.45",100,now);
 writePortfolio(storage,p);assert.deepEqual(readPortfolio(storage),p);
 const v=visitCredit(visitCredit(null,now),now+86400000);
 assert.equal(portfolioBalance(readPortfolio(storage),summary([],v).points),8655);
 const settled=settleForecasts(place([]),tomorrow([{...rows[0],score:110}]),now+86400000);
 assert.equal(portfolioBalance(readPortfolio(storage),summary(settled,v).points),18655);
 const sold=sellPosition(p,portfolioFixture(8,now+1),rows[0].id,now+1);
 writePortfolio(storage,sold);assert.deepEqual(readPortfolio(storage),sold);
 writePortfolio(storage,[{...sold[0],proceeds:999999}]);assert.throws(()=>readPortfolio(storage));
 writePortfolio(storage,[p[0],p[0]]);assert.throws(()=>readPortfolio(storage));
});

import {emptyLoan,borrowChips,repayChips,loanDebt,readLoan,writeLoan,LOAN_KEY} from "../shared/rank-market-core.mjs";
test("loan increases cash and debt, not net worth; fixed fee and one outstanding loan",()=>{
 const l=borrowChips(emptyLoan(),"100");
 assert.equal(loanDebt(l),10500);
 assert.deepEqual([portfolioSummary([],100,null,now,l).cash,portfolioSummary([],100,null,now,l).net],[20000,9500]);
 assert.throws(()=>borrowChips(l,"1"),/기존 빚/);
 assert.throws(()=>borrowChips(emptyLoan(),"100.01"),/최대/);
 assert.throws(()=>borrowChips(emptyLoan(),"-1"));
 assert.equal(loanDebt(borrowChips(emptyLoan(),"0.01")),2);
});
test("borrowed chips can be invested, lost, partially repaid, and fully repaid from future visit credits",()=>{
 const l=borrowChips(emptyLoan(),"100");
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"200",100,now,l);
 assert.equal(portfolioBalance(p,100,l),0);
 const sold=sellPosition(p,portfolioFixture(12,now+1),rows[0].id,now+1);
 assert.equal(portfolioBalance(sold,100,l),18000);
 const partial=repayChips(l,"50",18000);
 assert.equal(loanDebt(partial),5500);assert.equal(portfolioBalance(sold,100,partial),13000);
 assert.throws(()=>repayChips(partial,"55.01",13000),/남은 빚/);
 assert.throws(()=>repayChips(partial,"55",0),/부족/);
 const paid=repayChips(partial,"55",13000);
 assert.equal(loanDebt(paid),0);assert.equal(portfolioBalance(sold,100,paid),7500);
 assert.equal(loanDebt(borrowChips(paid,"10")),1050);
 const zero=sellPosition(p,portfolioFixture(40,now+2),rows[0].id,now+2);
 assert.equal(portfolioSummary(zero,100,null,now,l).net,-10500);
 assert.equal(portfolioBalance(zero,110,l),1000);
});
test("loan persistence survives refresh and rejects invalid debt fields",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.deepEqual(readLoan(storage),emptyLoan());const l=borrowChips(emptyLoan(),"50");
 writeLoan(storage,l);assert.deepEqual(readLoan(storage),l);assert.equal(loanDebt(readLoan(storage)),5250);
 map.set(LOAN_KEY,JSON.stringify({...l,repaid:99999}));assert.throws(()=>readLoan(storage));
});

import {accrueLoan,loanStatus,DAY_MS} from "../shared/rank-market-core.mjs";
test("new terms accrue simple daily interest only after completed 24h, cap at day seven",()=>{
 const l=borrowChips(emptyLoan(),"100",now);
 assert.equal(loanDebt(l,now+DAY_MS-1),10500);
 assert.equal(loanDebt(l,now+DAY_MS),10600);
 assert.equal(loanDebt(l,now+3*DAY_MS),10800);
 assert.equal(loanDebt(l,now+7*DAY_MS),11200);
 assert.equal(loanDebt(l,now+99*DAY_MS),11200);
 assert.equal(loanStatus(l,now+7*DAY_MS-1).overdue,false);
 assert.equal(loanStatus(l,now+7*DAY_MS).overdue,true);
 const accrued=accrueLoan(l,now+7*DAY_MS);
 assert.equal(accrueLoan(accrued,now),accrued);
 assert.equal(loanDebt(accrued,now),11200);
 assert.equal(loanStatus(accrued,now).overdue,true);
});
test("initial overdue loan decreases daily reward and permits new purchases and repayment",()=>{
 const l=borrowChips(emptyLoan(),"100",now);
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"50",100,now,l);
 const due=now+7*DAY_MS,market=portfolioFixture(9,due);
 assert.doesNotThrow(()=>buyPosition(p,market,rows[1].id,"3",100,due,l));
 assert.equal(loanStatus(l,due).dailyBonus,9);
 const sold=sellPosition(p,market,rows[0].id,due);
 const partial=repayChips(l,"12",portfolioBalance(sold,100,l),due);
 assert.equal(loanDebt(partial,due),10000);
 assert.equal(loanStatus(partial,due).overdue,true);
 const paid=repayChips(partial,"100",portfolioBalance(sold,100,partial),due);
 assert.equal(loanDebt(paid,due),0);
 assert.equal(paid.active,undefined);
 assert.equal(loanStatus(paid,due).dailyBonus,9);
 assert.doesNotThrow(()=>buyPosition(sold,market,rows[1].id,"3",100,due,paid));
});
test("grandfather outstanding previous loans; partial repayment doesn't erase later interest or compound it",()=>{
 const old={borrowed:10000,fees:500,repaid:2000};
 assert.equal(loanDebt(old,now+100*DAY_MS),8500);
 assert.equal(loanStatus(old,now+100*DAY_MS).legacy,true);
 const l=borrowChips(emptyLoan(),"100",now);
 const partial=repayChips(l,"50",20000,now+DAY_MS);
 assert.equal(loanDebt(partial,now+7*DAY_MS),6200);
 const paid=repayChips(partial,"62",15000,now+7*DAY_MS);
 assert.equal(loanDebt(paid,now+365*DAY_MS),0);
});

test("each late loan reduces future daily bonus once, never past one; further defaults use exact escalating hour/day pause",()=>{
 let l=emptyLoan(),t=now;
 for(let count=1;count<=18;count++){
  l=borrowChips(l,"1",t);
  const due=t+7*DAY_MS;
  assert.equal(loanStatus(l,due-1).penalties,count-1);
  l=accrueLoan(l,due);
  const s=loanStatus(l,due);
  assert.equal(s.penalties,count);
  assert.equal(s.dailyBonus,Math.max(1,10-count));
  assert.equal(accrueLoan(l,due+DAY_MS),l);
  const hours=count<10?0:[1,3,12,24,48,72,120,168][Math.min(count-10,7)];
  const duration=hours*3600000;
  assert.equal(s.blocked,duration>0);
  if(duration){
   const market=portfolioFixture(10,due);
   assert.throws(()=>buyPosition([],market,rows[0].id,"3",100,due,l),/제한 기간/);
   assert.equal(s.blockedUntil,due+duration);
   assert.equal(loanStatus(l,s.blockedUntil-1).blocked,true);
  }
  l=repayChips(l,String(s.debt/100),10000,due);
  assert.equal(loanStatus(l,due).dailyBonus,Math.max(1,10-count));
  if(duration)assert.throws(()=>borrowChips(l,"1",due),/제한 기간/);
  t=due+duration+1;
  assert.equal(loanStatus(l,t).blocked,false);
 }
});
test("previously credited visits remain unchanged, new days earn exactly the permanent reduced bonus",()=>{
 let v=visitCredit(null,now);v=visitCredit(v,now+DAY_MS);
 assert.equal(summary([],v).points,110);
 v=visitCredit(v,now+2*DAY_MS,9);
 assert.equal(summary([],v).points,119);
 assert.equal(visitCredit(v,now+2*DAY_MS+1,1),v);
 v=visitCredit(v,now+4*DAY_MS,1);
 assert.equal(summary([],v).points,120);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,val)=>map.set(k,val)};
 writeVisits(storage,v);assert.equal(summary([],readVisits(storage)).points,120);
});

import {marketHighlights} from "../shared/rank-market-core.mjs";
test("trending uses only verified same-model prior ranks; discovery rotates lower half, not top projects",()=>{
 const ranked=Array.from({length:12},(_,i)=>({id:"p-"+i,name:"Project "+i,rank:i+1,score:120-i,serverKnown:true,rankDelta:0,delta:0}));
 ranked[0]={...ranked[0],rankDelta:4,delta:2};
 ranked[1]={...ranked[1],rankDelta:2,delta:1};
 ranked[2]={...ranked[2],rankDelta:99,delta:99}; // missing prior evidence
 ranked[7]={...ranked[7],rankDelta:1,delta:1};
 ranked[11].serverKnown=false;
 const previous=ranked.filter(r=>r.id!=="p-2").map(r=>({...r,rank:r.rank+r.rankDelta,score:r.score-r.delta}));
 const fixture=t=>({day:dayKey(t),at:t,model:4,rows:ranked,prior:{day:dayKey(t)-1,at:t-DAY_MS,model:4,rows:previous}});
 const h=marketHighlights(fixture(now),now);
 assert.deepEqual(h.trending.map(r=>r.id),["p-0","p-1","p-7"]);
 assert.equal(h.trendMetric,"rank");
 assert.ok(h.discovery.every(r=>r.rank>=6&&r.serverKnown&&!h.trending.some(t=>t.id===r.id)));
 assert.equal(new Set(h.discovery.map(r=>r.id)).size,h.discovery.length);
 assert.deepEqual(marketHighlights(fixture(now),now),h);
 assert.notDeepEqual(marketHighlights(fixture(now+DAY_MS),now+DAY_MS).discovery.map(r=>r.id),h.discovery.map(r=>r.id));
 assert.deepEqual(marketHighlights({...fixture(now),at:now-3600001},now).trending,[]);
 const unknown={...fixture(now),prior:null};
 assert.equal(marketHighlights(unknown,now).trending.length,0);
 assert.ok(marketHighlights(unknown,now).discovery.length>0);
 const tied=ranked.map(r=>({...r,rank:1,rankDelta:0,delta:0}));
 assert.deepEqual(marketHighlights({...fixture(now),rows:tied},now).discovery,[]);
});
test("score-only trending is explicitly identified and not invented",()=>{
 const row={...rows[0],rankDelta:0,delta:5,score:105};
 const m={...today,rows:[row],prior:{day:day-1,at:now-DAY_MS,model:4,rows:[{...row,score:100}]}};
 assert.deepEqual(marketHighlights(m,now),{trendMetric:"score",trending:[row],discovery:[]});
 assert.equal(marketHighlights({...m,prior:{...m.prior,model:3}},now).trending.length,0);
});

import {rankMarketReturn,settleLifecycle,readPublishedMarket,currentPublishedMarket} from "../shared/rank-market-core.mjs";
import {marketQuoteForSnapshot,rankCatalogEntries,updatePicks} from "../scripts/pick-book.mjs";
import {mergeLeague} from "../scripts/form-rank-metadata.mjs";
import {aggregateRank} from "../shared/form-rank-core.mjs";
test("top-three special gains and time-gated maintenance bonus preserve legacy sales",()=>{
 for(const [entry,exit,held,want] of [[1,1,DAY_MS,15],[2,2,DAY_MS,10],[3,3,DAY_MS,5],[1,1,DAY_MS-1,0],[2,2,0,0],[3,3,0,0],[2,1,1000,15],[3,1,1000,15],[3,2,1000,10],[3,5,DAY_MS,-10],[4,3,DAY_MS,5]]){
  const q=rankMarketReturn(10000,entry,exit,held);assert.equal(q.percent,want);assert.equal(q.value,10000+100*want);
 }
 const p=buyPosition([],portfolioFixture(2),rows[0].id,"50",100,now);
 const old={...p[0],status:"sold",soldAt:now+1,exitQuoteAt:now+1,exitRank:1,proceeds:5250};
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 writePortfolio(storage,[old]);assert.deepEqual(readPortfolio(storage),[old]);
 const sold=sellPosition(p,portfolioFixture(1,now+1),rows[0].id,now+1);
 assert.equal(sold[0].proceeds,5750);assert.equal(sold[0].returnRule,2);
 writePortfolio(storage,sold);assert.deepEqual(readPortfolio(storage),sold);
 const first=buyPosition([],portfolioFixture(1),rows[0].id,"100",100,now);
 assert.equal(sellPosition(first,portfolioFixture(1,now+1),rows[0].id,now+1)[0].proceeds,10000);
 assert.equal(sellPosition(first,portfolioFixture(1,now+DAY_MS),rows[0].id,now+DAY_MS)[0].proceeds,11500);
});
test("explicit retirement returns 95% exactly once; unavailable quote is not retirement",()=>{
 const p=buyPosition([],portfolioFixture(10),rows[0].id,"100",100,now);
 const later={...today,at:now+1,rows:[]};
 assert.equal(settleLifecycle(p,later,now+1),p);
 const retired={...later,lifecycle:{[rows[0].id]:{kind:"retired"}}};
 assert.equal(settleLifecycle(p,retired,now+DAY_MS),p);
 const result=settleLifecycle(p,retired,now+1);assert.equal(result[0].status,"retired");assert.equal(result[0].proceeds,9500);
 assert.equal(portfolioBalance(result,100),9500);assert.equal(settleLifecycle(result,retired,now+1),result);
});
test("confirmed merger moves principal to target, combines existing at current value, never duplicates",()=>{
 let p=buyPosition([],portfolioFixture(10),rows[0].id,"50",100,now);
 p=buyPosition(p,portfolioFixture(10),rows[1].id,"50",100,now);
 const m={...today,at:now+1,rows:[{...rows[1],rank:18}],lifecycle:{[rows[0].id]:{kind:"merged",targetId:rows[1].id}}};
 const result=settleLifecycle(p,m,now+1);
 assert.equal(result[0].status,"merged");assert.equal(result[0].proceeds,5000);
 assert.equal(result[1].status,"sold");assert.equal(result[1].proceeds,5500);
 assert.equal(result[2].status,"open");assert.equal(result[2].id,rows[1].id);assert.equal(result[2].stake,10500);assert.equal(result[2].entryRank,18);
 assert.equal(portfolioBalance(result,100),0);assert.equal(settleLifecycle(result,m,now+1),result);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};writePortfolio(storage,result);assert.deepEqual(readPortfolio(storage),result);
 assert.equal(settleLifecycle(p,{...m,rows:[]},now+1),p);
 const only=settleLifecycle([p[0]],m,now+1);
 assert.equal(only[1].stake,5000);assert.equal(only[1].entryRank,18);
});
test("standalone trusted published data matches canonical catalog, descriptions, and lifecycle",()=>{
 const data=mergeLeague(aggregateRank({},now),{}, {},null,null,rankCatalogEntries());
 data.picks=updatePicks(null,now,data.league.projects);data.market=marketQuoteForSnapshot(data);
 assert.equal(data.market.rows.length,rankCatalogEntries().length);
 assert.ok(data.market.rows.every(r=>r.description&&r.url&&r.serverKnown));
 assert.equal(data.market.lifecycle.prompt.targetId,"ai");
 assert.equal(data.market.lifecycle.button.kind,"retired");
 assert.equal(readPublishedMarket(data),data.market);
 assert.equal(currentPublishedMarket(data,now),data.market);
 assert.equal(currentPublishedMarket(data,now+DAY_MS),null);
 assert.equal(readPublishedMarket({...data,market:{...data.market,at:now+1}}),null);
 // Reproduce RTDB's omitted null fields: the quote remains usable.
 const serialized=JSON.parse(JSON.stringify(data,(_,v)=>v===null?undefined:v));
 assert.equal(currentPublishedMarket(serialized,now).rows.length,rankCatalogEntries().length);
});


test("minimum buy 3 chips inclusive, earlier small holdings remain sellable",()=>{const market=portfolioFixture(10);assert.throws(()=>buyPosition([],market,rows[0].id,"2.99",100,now),/최소 매수/);const p=buyPosition([],market,rows[0].id,"3",100,now);assert.equal(p[0].stake,300);const legacy=[{...p[0],stake:1}];assert.equal(sellPosition(legacy,market,rows[0].id,now)[0].status,"sold");assert.equal(chipCents("0.01"),1);});

import {groupPositions,groupQuote} from "../shared/rank-market-core.mjs";
test("additional buy preserves each basis, age, cash, aggregate sale, and legacy record",()=>{
 const id=rows[0].id,old=buyPosition([],portfolioFixture(10),id,"30",100,now)[0];delete old.lot;
 const p=buyPosition([old],portfolioFixture(8,now+1),id,"20",100,now+1);
 assert.deepEqual(p[0],old);assert.equal(p[1].entryRank,8);assert.equal(portfolioBalance(p,100),5000);
 const g=groupPositions(p)[0];assert.equal(g.lots.length,2);assert.equal(g.stake,5000);
 const q=groupQuote(g,portfolioFixture(6,now+2),now+2);assert.equal(q.value,5800);assert.equal(q.profit,800);assert.equal(q.percent,16);
 assert.equal(portfolioSummary(p,100,portfolioFixture(6,now+2),now+2).open,1);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};writePortfolio(storage,p);assert.deepEqual(readPortfolio(storage),p);
 const sold=sellPosition(p,portfolioFixture(6,now+2),id,now+2);assert.deepEqual(sold.map(x=>x.proceeds),[3600,2200]);assert.equal(portfolioBalance(sold,100),10800);
 writePortfolio(storage,sold);assert.deepEqual(readPortfolio(storage),sold);
 assert.throws(()=>sellPosition(p,portfolioFixture(6,now),id,now+2),/최신/);
});
test("additional top-three chips never inherit the first purchase holding bonus",()=>{
 const id=rows[0].id;
 let p=buyPosition([],portfolioFixture(1),id,"20",100,now);
 p=buyPosition(p,portfolioFixture(1,now+DAY_MS),id,"30",100,now+DAY_MS);
 assert.equal(groupQuote(groupPositions(p)[0],portfolioFixture(1,now+DAY_MS),now+DAY_MS).value,5300);
 const again=buyPosition(p,portfolioFixture(1,now+DAY_MS),id,"3",100,now+DAY_MS);
 assert.equal(new Set(again.map(q=>q.lot)).size,3);
 assert.equal(groupQuote(groupPositions(again)[0],portfolioFixture(1,now+DAY_MS),now+DAY_MS).value,5600);
});
test("all lots retire or merge exactly once, destination independently priced",()=>{
 let p=buyPosition([],portfolioFixture(10),rows[0].id,"20",100,now);
 p=buyPosition(p,portfolioFixture(8,now+1),rows[0].id,"10",100,now+1);
 p=buyPosition(p,portfolioFixture(8,now+1),rows[1].id,"20",100,now+1);
 p=buyPosition(p,{...portfolioFixture(8,now+2),rows:[{...rows[0],rank:8},{...rows[1],rank:19}]},rows[1].id,"10",100,now+2);
 const retire={...portfolioFixture(8,now+3),rows:[],lifecycle:{[rows[0].id]:{kind:"retired"},[rows[1].id]:{kind:"retired"}}};
 const closed=settleLifecycle(p,retire,now+3);assert.equal(closed.filter(x=>x.status==="retired").length,4);assert.equal(portfolioBalance(closed,100),9700);assert.equal(settleLifecycle(closed,retire,now+3),closed);
 const m={...portfolioFixture(8,now+3),rows:[{...rows[1],rank:18}],lifecycle:{[rows[0].id]:{kind:"merged",targetId:rows[1].id}}};
 const merged=settleLifecycle(p,m,now+3);assert.equal(groupPositions(merged)[0].stake,6250);assert.equal(portfolioBalance(merged,100),4000);assert.equal(settleLifecycle(merged,m,now+3),merged);
});
