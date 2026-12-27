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
 assert.equal(run("formRankMarketSnapshot(now).rows.length"),2);
 assert.equal(run(`formRankMarketSnapshot(now).rows.every(q=>{const r=[...formRankBuildView(now).values()].find(r=>formRankKey(r.project)===q.id);return q.score===r.score&&q.rank===r.rank&&q.delta===r.delta})`),true);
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
