import assert from "node:assert/strict";
import {aggregateRank,advanceVisit,dayKey,projectId,WEIGHTS} from "../shared/form-rank-core.mjs";
const now=Date.UTC(2026,11,19,10),day=dayKey(now),rec=(count,lastAt=now,engaged=false)=>({count,lastAt,engaged});
assert.equal(Object.values(WEIGHTS).reduce((a,b)=>a+b),100);
assert.equal(projectId("/Blitz/"),null);assert.equal(projectId("/IWannaGetTheFlag/"),null);assert.equal(projectId("/Formwheel_Casino/"),null);assert.equal(projectId("/Formwheel/holdem.html"),null);
assert.equal(projectId("/Formwheel_Reflex/index.html"),"reflex");
assert.equal(advanceVisit(rec(1),now+1799999),undefined);assert.equal(advanceVisit(rec(1),now+1800000).count,2);
const raw={};for(let i=0;i<10;i++)raw["u"+i]={reflex:{[day]:rec(i<8?2:1,now,i<6),[day-1]:rec(1,now-86400000)},escape:i<5?{[day]:rec(2)}:undefined};
const a=aggregateRank(raw,now);assert.equal(a.projects.reflex.unique,10);assert.equal(a.projects.reflex.visits,28);assert.equal(a.projects.reflex.parts.returning,20);assert.equal(a.projects.escape.parts.returning,14.14);
assert.equal(a.projects.reflex.parts.today,10);assert.equal(a.projects.escape.parts.today,5);assert.equal(a.projects.escape.parts.week,5);assert.equal(a.projects.escape.parts.month,5);
assert.equal(a.projects.reflex.parts.engagement,6);assert.equal(aggregateRank({u:{reflex:{[day]:rec(99)}}},now,1).projects.reflex,undefined);
assert.equal(aggregateRank({u:{reflex:{[day]:rec(1)}}},now).projects.reflex,undefined);
assert.ok(Object.values(a.projects).every(p=>p.score>=0&&p.score<=100));
console.log("FORM RANK tests passed");

// Additive league: legacy schema remains compatible and unqualified data stays neutral.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { projectUpdates, externalUpdates, liveBonuses, mergeLeague } from "./form-rank-metadata.mjs";
assert.equal(a.schema,2);
assert.equal(a.league.projects.reflex.activityQualified,true);
assert.equal(aggregateRank({u:{reflex:{[day]:rec(1)}}},now).league.projects.reflex,undefined);
const growthRaw={};
for(let i=0;i<15;i++){
 const days={};
 for(const [age,count] of [[4,5],[3,6],[2,7],[1,8],[8,5]])if(i<count)days[day-age]=rec(1,now-age*86400000);
 growthRaw["g"+i]={escape:days};
}
const growth=aggregateRank(growthRaw,now);
assert.equal(growth.league.projects.escape.bonuses.growth,4);
assert.equal(growth.league.projects.escape.bonuses.streak,3);
const live={};for(let i=0;i<6;i++)live["u"+i]={a:{project:"Formwheel_Reflex",lastSeen:now},b:{project:"Formwheel_Reflex",lastSeen:now},c:{project:"Formwheel",lastSeen:now}};
assert.deepEqual(liveBonuses(live,now),{reflex:5});
delete live.u5;assert.deepEqual(liveBonuses(live,now),{reflex:3});
delete live.u4;assert.deepEqual(liveBonuses(live,now),{});
assert.deepEqual(projectUpdates(now,()=> "true"),{});
const updates=projectUpdates(now,args=>args[0]==="rev-parse"?"false":args[0]==="ls-tree"?"Escape.html\nworkshop/index.html":String((now-1000)/1000));
assert.deepEqual(updates,{escape:now-1000,workshop:now-1000});
const external=await externalUpdates(now,{league:{externalCheckedAt:now-1000,projects:{reflex:{updatedAt:now-2000}}}},"token",()=>{throw Error("cached")});
assert.deepEqual(external,{updates:{reflex:now-2000},checkedAt:now-1000});
const merged=mergeLeague(structuredClone(a),{escape:now-1000},{reflex:5},{league:{day:day-1,snapshotAt:now-86400000,projects:{escape:{updatedAt:now-86400000}}}});
assert.equal(merged.league.projects.escape.updatedAt,now-1000);
assert.equal(merged.league.projects.reflex.bonuses.live,5);
assert.equal(merged.league.previous.day,day-1);
assert.equal(mergeLeague(structuredClone(a),{}, {},merged).league.previous.day,day-1);

// Execute the exact Hub scoring and daily-pick functions, without a browser or Firebase.
const hub=readFileSync(new URL("../assets/app.js",import.meta.url),"utf8");
const catalog=hub.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const warning=hub.match(/const constructionWarnings = \{[\s\S]*?\n\};/)[0];
const ranking=hub.slice(hub.indexOf("const formRankRoutes="),hub.indexOf("const autoOption"));
const daily=hub.slice(hub.indexOf("function dailyPick("),hub.indexOf("(()=>{",hub.indexOf("function kstDay(")));
const ctx=vm.createContext({URL,Date,escapeHTML:s=>String(s)});
vm.runInContext(catalog+"\n"+warning+"\n"+ranking+"\n"+daily,ctx);
const evalIn=s=>vm.runInContext(s,ctx);
ctx.now=now;
assert.equal(evalIn("formRankBuildView(now).size"),evalIn("projects.length"));
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{}).score"),100);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(['https://semicolonxss.github.io/Formwheel/escape.html']),{escape:{updatedAt:now-1000,bonuses:{growth:4,live:5}}}).score"),116);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{escape:{updatedAt:now-61*86400000}}).score"),94);
assert.equal(evalIn("new Set([...formRankBuildView(now).values()].filter(r=>r.score===100).map(r=>r.rank)).size"),1);
assert.ok(evalIn("dailyPick(projects,constructionWarnings,kstDay(now)).every(p=>formRankBuildView(now).get(p.url).parts.some(x=>x.label==='오늘의 4 PICK'&&x.points===3))"));
assert.ok(evalIn("formRankView=formRankBuildView(now);formRankCard(projects[0]).includes('기본 100점')"));
console.log("FORM RANK score league, metadata, daily picks and shared ranks passed");
