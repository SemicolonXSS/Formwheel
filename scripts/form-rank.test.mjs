import assert from "node:assert/strict";
import {aggregateRank,advanceVisit,dayKey,projectId,WEIGHTS,visitorCurveBonus} from "../shared/form-rank-core.mjs";
const now=Date.UTC(2026,11,19,10),day=dayKey(now),rec=(count,lastAt=now,engaged=false)=>({count,lastAt,engaged});
assert.equal(Object.values(WEIGHTS).reduce((a,b)=>a+b),100);
assert.equal(projectId("/Blitz/"),null);assert.equal(projectId("/IWannaGetTheFlag/"),null);assert.equal(projectId("/Formwheel_Casino/"),null);assert.equal(projectId("/Formwheel/holdem.html"),null);
assert.equal(projectId("/Formwheel_Reflex/index.html"),"reflex");
assert.equal(projectId("/Formwheel/group.html"),"group");
assert.equal(advanceVisit(rec(1),now+1799999),undefined);assert.equal(advanceVisit(rec(1),now+1800000).count,2);
const raw={};for(let i=0;i<10;i++)raw["u"+i]={reflex:{[day]:rec(i<8?2:1,now,i<6),[day-1]:rec(1,now-86400000)},escape:i<5?{[day]:rec(2)}:undefined};
const a=aggregateRank(raw,now);assert.equal(a.projects.reflex.unique,10);assert.equal(a.projects.reflex.visits,28);assert.equal(a.projects.reflex.parts.returning,20);assert.equal(a.projects.escape.parts.returning,14.14);
assert.equal(a.projects.reflex.parts.today,10);assert.equal(a.projects.escape.parts.today,5);assert.equal(a.projects.escape.parts.week,5);assert.equal(a.projects.escape.parts.month,5);
assert.equal(a.projects.reflex.parts.engagement,6);assert.equal(aggregateRank({u:{reflex:{[day]:rec(99)}}},now,1).projects.reflex,undefined);
assert.equal(aggregateRank({u:{reflex:{[day]:rec(1)}}},now).projects.reflex,undefined);
assert.ok(Object.values(a.projects).every(p=>p.score>=0&&p.score<=100));
console.log("FORM RANK core aggregation passed");

// Additive league: legacy schema remains compatible and unqualified data stays neutral.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { projectUpdates, externalUpdates, liveBonuses, mergeLeague } from "./form-rank-metadata.mjs";
assert.equal(a.schema,2);
assert.equal(a.league.projects.reflex.activityQualified,true);
assert.equal(a.league.model,4);
assert.equal(a.league.projects.reflex.points.weekUsers,10);
assert.equal(a.league.projects.reflex.points.todayUsers,6);
assert.equal(a.league.projects.reflex.points.returning,18);
assert.equal(a.league.projects.reflex.points.sessions,2);
assert.equal(a.league.projects.reflex.points.engagement,3);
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
assert.equal(growth.league.projects.escape.points.streak,3);
assert.equal(growth.league.projects.escape.points.growth,4);
assert.equal(growth.league.projects.escape.points.consistency,2);
const live={};for(let i=0;i<6;i++)live["u"+i]={a:{project:"Formwheel_Reflex",lastSeen:now},b:{project:"Formwheel_Reflex",lastSeen:now},c:{project:"Formwheel",lastSeen:now}};
assert.deepEqual(liveBonuses(live,now),{reflex:12});
delete live.u5;assert.deepEqual(liveBonuses(live,now),{reflex:8});
delete live.u4;assert.deepEqual(liveBonuses(live,now),{});
assert.deepEqual(projectUpdates(now,()=> "true"),{});
const updates=projectUpdates(now,args=>args[0]==="rev-parse"?"false":args[0]==="ls-tree"?"Escape.html\nworkshop/index.html":String((now-1000)/1000));
assert.deepEqual(updates,{escape:now-1000,workshop:now-1000});
const external=await externalUpdates(now,{league:{externalCheckedAt:now-1000,projects:{reflex:{updatedAt:now-2000}}}},"token",()=>{throw Error("cached")});
assert.deepEqual(external,{updates:{reflex:now-2000},checkedAt:now-1000});
const merged=mergeLeague(structuredClone(a),{escape:now-1000},{reflex:12},{league:{model:2,day:day-1,snapshotAt:now-86400000,projects:{escape:{updatedAt:now-86400000}}}});
assert.equal(merged.league.projects.escape.updatedAt,now-1000);
assert.equal(merged.league.projects.reflex.bonuses.live,5);
assert.equal(merged.league.projects.reflex.points.live,12);
assert.equal(merged.league.previous.model,2);
assert.equal(merged.league.previous.day,day-1);
assert.equal(mergeLeague(structuredClone(a),{}, {},merged).league.previous.day,day-1);

// Execute the exact Hub scoring and daily-pick functions, without a browser or Firebase.
const hub=readFileSync(new URL("../assets/app.js",import.meta.url),"utf8");
const catalog=hub.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const warning=hub.match(/const constructionWarnings = \{[\s\S]*?\n\};/)[0];
const maturity=hub.slice(hub.indexOf("const projectMaturity ="),hub.indexOf("const maturityLabel"));
const ranking=hub.slice(hub.indexOf("const formRankRoutes="),hub.indexOf("const autoOption"));
const daily=hub.slice(hub.indexOf("function dailyPick("),hub.indexOf("(()=>{",hub.indexOf("function kstDay(")));
const ctx=vm.createContext({URL,Date,escapeHTML:s=>String(s)});
vm.runInContext(catalog+"\n"+warning+"\n"+maturity+"\n"+ranking+"\n"+daily,ctx);
const evalIn=s=>vm.runInContext(s,ctx);
ctx.now=now;
assert.equal(evalIn("formRankBuildView(now).size"),evalIn("projects.filter(p=>!p.mergedInto&&!p.rankExcluded).length"));
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{}).score"),100);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map([['https://semicolonxss.github.io/Formwheel/escape.html',{today:3}]]),{escape:{updatedAt:now-1000,points:{growth:4,live:12}}}).score"),123);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{escape:{updatedAt:now-61*86400000}}).score"),94);
assert.ok(evalIn("[...formRankBuildView(now).values()].every((r,i,rows)=>rows.every(other=>(formRankCompare(r,other)===0)===(r.rank===other.rank)))"));
assert.ok(evalIn("[...pickScores(kstDay(now)).values()].every(x=>x.today===0&&x.past===0)"));
assert.ok(evalIn("[...formRankBuildView(now).values()].every(row=>!row.parts.some(x=>x.label==='오늘의 4 PICK'))"));
assert.ok(evalIn("formRankView=formRankBuildView(now);formRankPopupContent(formRankView.get(projects[0].url)).includes('기본 점수')"));
assert.ok(evalIn("formRankCard(projects[0]).startsWith('<button')"));
assert.ok(evalIn("formRankCard(projects[0]).includes('aria-haspopup=\"dialog\"')"));
assert.ok(evalIn("!formRankCard(projects[0]).includes('<summary')"));
assert.equal(evalIn("formRankEvaluate({name:'TWO',url:'https://semicolonxss.github.io/Formwheel/two.html'},now,new Set(),{}).score"),104);
assert.equal(evalIn("formRankEvaluate({name:'TWO',url:'https://semicolonxss.github.io/Formwheel/two.html'},now,new Set(),{two:{points:{weekUsers:18,returning:18,live:18,weekly:8,sessions:3,growth:-2}}}).score"),167);
// All standalone projects join the rank catalog; legacy recommendation pool stays unchanged.
assert.equal(evalIn("projects.filter(p=>p.rankExcluded&&!p.mergedInto).length"),0);
assert.ok(evalIn("projects.filter(p=>!p.mergedInto).every(p=>formRankBuildView(now).has(p.url)&&formRankKey(p))"));
assert.ok(evalIn("dailyPick(projects,constructionWarnings,kstDay(now)).every(p=>!p.pickExcluded&&Object.hasOwn(formRankRoutes,formRankCatalogRoute(p)))"));
// Button was retired from the Hub; historical visit data may still exist.
assert.ok(evalIn("!projects.some(p=>p.name==='Button'||formRankKey(p)==='button')"),"Retired Button must not appear in the active catalog");
assert.equal(evalIn("Object.hasOwn(constructionWarnings,'Button')"),false,"Retired Button must not carry an active review notice");
assert.ok(evalIn("!Array.from(formRankBuildView(now).keys()).some(url=>/\\/button(?:\\.html|\\/|$)/i.test(url))"),"Retired Button must not appear in the ranking");
for(const [name,stage,points] of [["TWO","clear",0],
 ["Pulse","clear",0],
 ["PVP","clear",0],
 ["Scribble","clear",0],
 ["Music","clear",0],
 ["Check","clear",0],
 ["Whiteboard","clear",0],
 ["Paint","clear",0],
 ["Reflex","clear",0],
 ["Quiz","clear",0],
 ["Piano","clear",0],
 ["Balance","clear",0],["Marble","clear",0],["Battle","clear",0],["Risk","clear",0],["GCrown","clear",0],["Time","clear",0],["Chat","clear",0],["Dice Duel","clear",0],["Fate","clear",0],["Spy","clear",0],["Wheel Battle","clear",0],["Vault","clear",0],
 ["Form","clear",0],["Vote","clear",0],["Escape","clear",0]]){
 const penalty=evalIn(`formRankEvaluate({name:'${name}',url:'https://semicolonxss.github.io/Formwheel/two.html'},now,new Set(),{}).parts.filter(p=>p.label.startsWith('Firebase 점검 공지'))`);
 assert.equal(penalty.length,points?1:0,`${name}: Firebase notice penalty count`);
 assert.equal(penalty[0]?.points??0,points,`${name}: Firebase notice penalty points`);
 for(const filter of ["all","review","test","yellow","red","clear"])
  assert.equal(evalIn(`matchesReview('${name}','${filter}')`),filter==="all"||filter===stage||(filter==="review"&&stage!=="clear"),`${name}: review filter ${filter}`);
}
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{escape:{bonuses:{live:5}}},1).score"),112);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Set(),{escape:{points:{live:999,weekUsers:-20}}}).score"),100);
for(const [value,want] of [[null,-1],[undefined,-1],[0,-5],[9,-5],[10,-4],[39,-2],[40,-1],[49,-1],[50,1],[59,1],[60,2],[70,3],[80,4],[90,5],[100,5],[101,-1],[-1,-1]])
 assert.equal(evalIn("formRankMaturityPoints("+String(value)+")"),want);
assert.equal(evalIn("formRankEvaluate({name:'Reflex',url:'https://semicolonxss.github.io/Formwheel_Reflex/'},now,new Set(),{}).parts.find(p=>p.label.startsWith('FWES 잠정 품질')).points"),4);
assert.equal(evalIn("formRankEvaluate({name:'FORMWHEEL CTF',url:'https://semicolonxss.github.io/Formwheel/CTF.html'},now,new Set(),{}).parts.find(p=>p.label==='FWES 잠정 품질 · 8.29/10').points"),4);
for(const [value,want] of [[null,0],[undefined,0],[-1,0],[1001,0],[0,-5],[399,-2],[500,1],[793,3],[850,4],[893,4],[900,5],[1000,5]])assert.equal(evalIn("formRankFwesPoints("+String(value)+")"),want);
assert.equal(evalIn("formRankEvaluate({name:'TWO',url:'https://semicolonxss.github.io/Formwheel/two.html'},now,new Set(),{}).parts.find(p=>p.label==='FWES 잠정 품질 · 8.34/10').points"),4);
assert.equal(evalIn("formRankEvaluate({name:'Not yet evaluated',url:'https://semicolonxss.github.io/Formwheel/two.html'},now,new Set(),{}).parts.find(p=>p.label==='FWES 품질 · 평가 대기').points"),0);
assert.equal(evalIn("formRankEvaluate({name:'FORMWHEEL CTF',url:'https://semicolonxss.github.io/Formwheel/CTF.html'},now,new Set(),{},4,'legacy-maturity').parts.find(p=>p.label==='개발 진행률 평가 대기').points"),-1);
assert.ok(evalIn("formRankEvaluate({name:'FORM PARKING',url:'https://semicolonxss.github.io/Formwheel/parking.html'},now,new Set(),{}).parts.some(p=>p.label==='FWES 잠정 품질 · 8.50/10'&&p.points===4)"));
console.log("FORM RANK score league, metadata, daily picks and shared ranks passed");

import {updatePicks,rankCatalogEntries} from "./pick-book.mjs";
// Recommendations are deterministic, independent of catalog order and earned points.
const select=(old,at=now,signals={})=>updatePicks(old,at,signals).ids;
const oldBook={day:day-1,ids:["parking","escape","code","workshop"],counts:{parking:2,escape:2,code:2,workshop:2},totals:{parking:9,escape:8,code:7,workshop:6}};
assert.deepEqual(select(oldBook),select({...oldBook,totals:{parking:999999,escape:99999}}));
ctx.oldBook=oldBook;
assert.equal(evalIn("JSON.stringify(dailyPick(projects,constructionWarnings,kstDay(now),oldBook,{},now).map(formRankKey))"),evalIn("JSON.stringify(dailyPick([...projects].reverse(),constructionWarnings,kstDay(now),oldBook,{},now).map(formRankKey))"));
assert.ok(select(oldBook).every(id=>!oldBook.ids.includes(id)));
const migrated=updatePicks(oldBook,now,{});
assert.equal(migrated.lastPicked.parking,day-1);
assert.ok(migrated.ids.every(id=>migrated.lastPicked[id]===day));
assert.equal(Object.values(migrated.totals).reduce((a,b)=>a+b,0),38);
let book=null;
const recent=[];
for(let d=0;d<60;d++){
 const at=now+d*86400000;
 book=updatePicks(book,at,{});
 assert.equal(new Set(book.ids).size,4);
 assert.ok(!book.ids.includes("button"),"Retired Button must not be selected");
 assert.ok(book.ids.every(id=>book.lastPicked[id]===day+d));
 assert.ok(book.ids.every(id=>!recent.flat().includes(id)));
 recent.push(book.ids);if(recent.length>3)recent.shift();
 assert.deepEqual(updatePicks(book,at+300000,{parking:{points:{live:18}}}),book);
 assert.equal(Object.values(book.totals).reduce((a,b)=>a+b,0),8*(d+1));
 ctx.book=book;
 ctx.at=at;
 assert.equal(evalIn("formRankSnapshot={picks:book};[...pickScores(kstDay(at)).values()].reduce((s,b)=>s+b.past+b.today,0)"),8*(d+1));
 assert.ok(evalIn("dailyPick(projects,constructionWarnings,kstDay(at)).every((p,i)=>pickScores(kstDay(at)).get(p.url).today===[3,2,2,1][i])"));
 assert.equal(evalIn("[...pickScores(kstDay(at)-1).values()].reduce((s,b)=>s+b.past+b.today,0)"),8*d);
}
console.log("60 KST days of picks, retries and previous totals passed");

// Exact production comparator and Rank Lab, including weighted/zeroed parts.
vm.runInContext(hub.slice(hub.indexOf("function formRankLabGroup("),hub.indexOf("window.FormwheelOpenRankLab=")),ctx);
const make=(name,points)=>({project:{name,url:name},parts:points.map(points=>({label:"other",points})),score:100+points.reduce((a,b)=>a+b,0)});
ctx.fixture=[make("D",[-30,15]),make("C",[-25,5,5]),make("B",[-20,2,3]),make("A",[-20,5]),make("A2",[-10,-10,5,0]),make("High",[-40,30]),make("Low",[-16])];
// Fix the test keys to avoid random expectations; A2 appears before A but shares rank 2.
evalIn("formRankDisplayKeys.set('A',0.9);formRankDisplayKeys.set('A2',0.1)");
const ranked=JSON.parse(evalIn("JSON.stringify(formRankAssignRanks(fixture).map(r=>[r.project.name,r.rank,r.tied,r.penalty,r.positiveCount]))"));
assert.deepEqual(ranked,[["High",1,false,40,1],["A2",2,true,20,1],["A",2,true,20,1],["B",4,false,20,2],["C",5,false,25,2],["D",6,false,30,1],["Low",7,false,16,0]]);
assert.equal(evalIn("JSON.stringify(formRankLabSimulate(formRankAssignRanks(fixture),{}).map(r=>[r.name,r.rank,r.tied,r.penalty,r.positiveCount]))"),JSON.stringify(ranked));
assert.ok(evalIn("formRankLabSimulate(formRankAssignRanks(fixture),{other:0}).every(r=>r.score===100&&r.rank===1&&r.tied&&r.penalty===0&&r.positiveCount===0)"));
assert.equal(evalIn("JSON.stringify(formRankLabSimulate(formRankAssignRanks(fixture),{other:50}).map(r=>r.rank))"),JSON.stringify(ranked.map(r=>r[1])));
assert.ok(evalIn("(()=>{const rows=[...formRankBuildView(now).values()];return formRankLabSimulate(rows,{}).every((r,i)=>r.score===rows[i].score&&r.rank===rows[i].rank&&r.tied===rows[i].tied)})()"));

// Yesterday's per-slot positive count is preserved in the roll-over book.
const dayOne=updatePicks(null,now,{});
const dayTwo=updatePicks(dayOne,now+86400000,{});
assert.deepEqual(dayTwo.previous,{day:dayOne.day,ids:dayOne.ids});
ctx.dayOne=dayOne;ctx.dayTwo=dayTwo;
assert.equal(evalIn("formRankSnapshot={picks:dayOne};var yesterday=JSON.stringify([...pickScores(kstDay(now))]);formRankSnapshot={picks:dayTwo};JSON.stringify([...pickScores(kstDay(now))])"),evalIn("yesterday"));
// Rank history uses the same comparator and reconstructs yesterday's pick parts.
ctx.signals={escape:{points:{growth:4}},parking:{points:{live:8}}};
ctx.historyAt=Math.max(now,Date.UTC(2026,11,31,6));
ctx.nextAt=ctx.historyAt+86400000;
ctx.dayOne=updatePicks(null,ctx.historyAt,{});
ctx.dayTwo=updatePicks(ctx.dayOne,ctx.nextAt,{});
assert.equal(evalIn(`(()=>{
 formRankSnapshot={updatedAt:historyAt,picks:dayOne,league:{day:kstDay(historyAt),model:2,projects:signals}};
 const prior=formRankBuildView(historyAt);
 formRankSnapshot={updatedAt:nextAt,picks:dayTwo,league:{day:kstDay(nextAt),model:2,projects:signals,previous:{day:kstDay(historyAt),model:2,snapshotAt:historyAt,projects:signals}}};
 return [...formRankBuildView(nextAt)].every(([url,r])=>Date.parse(r.project.addedAt)>=kstDay(nextAt)*86400000-9*3600000 ? r.rankDelta===null : r.rankDelta===prior.get(url).rank-r.rank);
})()`),true);
console.log("FormRank tie criteria, competition ranks, Rank Lab and prior-day reconstruction passed");

// Older published books cannot reconstruct yesterday's bonus item count precisely.
assert.equal(evalIn("delete dayTwo.previous;formRankSnapshot.picks=dayTwo;[...formRankBuildView(nextAt).values()].every(r=>r.rankDelta===null)"),true);
// Exercise the Hub's actual sort statement with a reversed input and compare rank tiers.
const hubSort=hub.match(/if \(sortElement.value === "formrank"\) \{\s*list\.sort\(.*?\);\s*\}/s)[0];
assert.equal(evalIn("formRankView=formRankBuildView(nextAt);var sortElement={value:'formrank'},list=projects.filter(p=>!p.mergedInto).reverse();"+hubSort+";list.filter(p=>!p.rankExcluded).every((p,i,ranked)=>i===0||formRankView.get(ranked[i-1].url).displayOrder<formRankView.get(p.url).displayOrder)"),true);

// Swapping display keys moves only the fully tied projects, without changing rank numbers.
assert.equal(evalIn("formRankDisplayKeys.set('A',0.1);formRankDisplayKeys.set('A2',0.9);JSON.stringify(formRankAssignRanks(fixture).slice(1,3).map(r=>[r.project.name,r.rank]))"),JSON.stringify([["A",2],["A2",2]]));
assert.equal(evalIn("formRankDisplayKey('new-url')===formRankDisplayKey('new-url')"),true);
assert.equal(evalIn("JSON.stringify(formRankAssignRanks(fixture).map(r=>[r.project.name,r.rank]))"),evalIn("JSON.stringify(formRankAssignRanks([...fixture].reverse()).map(r=>[r.project.name,r.rank]))"));
console.log("Fully tied display randomization is stable during a page load and independent of rank");

// Public counts are available only for a fresh, qualified aggregate.
// Feed the real aggregate into the actual Hub rendering and score logic.
ctx.aggregate=a;
ctx.partial=aggregateRank({u:{escape:{[day]:rec(1)}}},now);
assert.equal(evalIn(`(()=>{formRankSnapshot=aggregate;const row=[...formRankBuildView(now).values()].find(r=>formRankKey(r.project)==='escape');
 return row.visitorCounts.unique===5&&row.visitorCounts.visits===10&&row.activityKnown&&formRankPopupContent(row).includes('누적 고유 방문자 5명 · 누적 방문 10회')})()`),true);
assert.equal(evalIn(`(()=>{formRankSnapshot=partial;const row=[...formRankBuildView(now).values()].find(r=>formRankKey(r.project)==='escape');
 return row.visitorCounts===null&&!row.activityKnown&&!formRankPopupContent(row).includes('누적 고유 방문자')})()`),true);
assert.equal(evalIn(`(()=>{formRankSnapshot=aggregate;return [...formRankBuildView(now+3600001).values()].every(r=>r.visitorCounts===null)})()`),true);
console.log("FORM RANK public counts, privacy threshold and stale snapshot passed");

// Model 4: real aggregate and consumer share the hundredth-point logarithmic extension.
for(const [n,w,t] of [[4,undefined,undefined],[5,6,3],[9,6,3],[10,10,6],[20,14,9],[39,14,9],[40,18,9],[41,18.14,9.14],[49,19.17,10.17],[50,19.29,10.29],[60,20.34,11.34],[100,23.29,14.29],[200,27.29,18.29],[800,35.29,26.29],[900,35.97,26.97],[1000,36.58,27.58]]){
 const raw=Object.fromEntries(Array.from({length:n},(_,i)=>["v"+i,{escape:{[day]:rec(1)}}]));
 const data=aggregateRank(raw,now),points=data.league.projects.escape?.points;
 assert.equal(points?.weekUsers,w,`week at ${n}`);
 assert.equal(points?.todayUsers,t,`today at ${n}`);
 ctx.curveData=data;
 const observed=JSON.parse(evalIn(`JSON.stringify(formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),curveData.league.projects,curveData.league.model).parts.filter(p=>['최근 7일 이용자','오늘 이용자'].includes(p.label)).map(p=>p.points))`));
 assert.deepEqual(observed,n<5?[]:[w,t]);
}
assert.ok(visitorCurveBonus(Number.MAX_SAFE_INTEGER)>visitorCurveBonus(1000));
assert.equal(visitorCurveBonus(Infinity),0);
assert.equal(visitorCurveBonus(-100),0);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),{escape:{points:{weekUsers:22,todayUsers:13}}},2).score"),100);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),{escape:{points:{weekUsers:999,todayUsers:9.5}}},3).score"),100);
assert.ok(evalIn("formRankSnapshot={updatedAt:nextAt,league:{day:kstDay(nextAt),model:3,projects:signals,previous:{day:kstDay(historyAt),model:2,projects:signals}}};[...formRankBuildView(nextAt).values()].every(r=>r.delta===null&&r.rankDelta===null)"));
// Model 4 accepts real hundredth-point scores and legacy bands, not arbitrary values.
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),{escape:{points:{weekUsers:19.29,todayUsers:10.29}}},4).score"),129.58);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),{escape:{points:{weekUsers:19.291,todayUsers:999}}},4).score"),100);
assert.equal(evalIn("formRankEvaluate({url:'https://semicolonxss.github.io/Formwheel/escape.html'},now,new Map(),{escape:{points:{weekUsers:22,todayUsers:13}}},3).score"),135);
assert.ok(evalIn("formRankSnapshot={updatedAt:nextAt,league:{day:kstDay(nextAt),model:4,projects:signals,previous:{day:kstDay(historyAt),model:3,projects:signals}}};[...formRankBuildView(nextAt).values()].every(r=>r.delta===null&&r.rankDelta===null)"));
assert.ok(evalIn("formRankSnapshot={...curveData,updatedAt:now};[...formRankBuildView(now).values()].every((r,i,rows)=>formRankLabSimulate(rows,{}).find(x=>x.url===r.project.url).score===r.score)"));
assert.equal(visitorCurveBonus(40),0);
assert.equal(visitorCurveBonus(50),1.29);
assert.ok(visitorCurveBonus(900)>visitorCurveBonus(800));
console.log("FormRank logarithmic 40+ visitor curve, rounded scores, legacy snapshots and model transition passed");


// Trusted catalog membership is derived directly from the Hub, including
// unmapped new projects. No member/visitor data is fabricated.
const catalogEntries=rankCatalogEntries();
assert.equal(catalogEntries.length,evalIn("projects.filter(p=>!p.mergedInto).length"));
assert.equal(new Set(catalogEntries.map(p=>p.id)).size,catalogEntries.length);
assert.ok(catalogEntries.some(p=>p.route==="/formwheel/holdem.html"));
assert.ok(catalogEntries.some(p=>p.route==="/formwheel/law.html"&&p.id==="law"));
assert.ok(catalogEntries.some(p=>p.route==="/formwheel/echo.html"&&p.id==="echo"));
assert.ok(catalogEntries.some(p=>p.route==="/formwheel/stack.html"&&p.id==="stack"));
assert.ok(catalogEntries.some(p=>p.route==="/formwheel/nexus.html"));
assert.ok(catalogEntries.some(p=>p.route==="/formwheel_form"));
assert.ok(!catalogEntries.some(p=>p.id==="button"||p.id==="prompt"));
const future=JSON.parse(evalIn(`JSON.stringify(formRankCatalogEntries([{name:"Future project",url:"https://semicolonxss.github.io/Formwheel/future-project.html"}]))`));
assert.equal(future.length,1);assert.match(future[0].id,/^auto-/);
assert.equal(evalIn(`formRankKey({url:"https://example.com/Formwheel/future.html"})`),null);
assert.equal(evalIn(`formRankKey({url:"https://semicolonxss.github.io/Blitz/"})`),null);
const registry=[...catalogEntries,...future];
const registered=mergeLeague(aggregateRank({},now),{}, {},null,null,registry);
for(const {id} of registry){assert.deepEqual(registered.league.projects[id],{bonuses:{},catalogRegistered:true});assert.equal(registered.projects[id],undefined)}
ctx.registered=registered;
ctx.registered.picks=updatePicks(null,now,{});
assert.equal(evalIn(`formRankSnapshot=registered;formRankMarketSnapshot(now).rows.filter(r=>r.serverKnown).length`),catalogEntries.length);
assert.equal(evalIn(`formRankMarketSnapshot(now).rows.every(r=>!r.activityKnown)`),true);
assert.equal(evalIn(`formRankSnapshot={...registered,league:{...registered.league,projects:{}}};formRankMarketSnapshot(now).rows.filter(r=>r.serverKnown).length`),0);
assert.equal(evalIn(`formRankMarketSnapshot(now).rows.length`),catalogEntries.length);
console.log("Full automatic rank catalog, future project registration and privacy passed");

// Explicit collection coverage for active catalog entries, with unchanged
// historical auto IDs and no new daily-pick eligibility.
const expandedCatalog=catalogEntries.filter(p=>p.id.startsWith("auto-")&&p.route!=="/formwheel/holdem.html");
assert.equal(expandedCatalog.length,15);
for(const {id,route} of expandedCatalog){
 assert.equal(projectId(route),id);
 assert.equal(aggregateRank({u:{[id]:{[day]:rec(1)}}},now).projects[id],undefined,"suppress small cohorts");
 const cohort=Object.fromEntries(Array.from({length:5},(_,i)=>["test-"+i,{[id]:{[day]:rec(1,now,true)}}]));
 assert.equal(aggregateRank(cohort,now).projects[id].unique,5);
 if(route.startsWith("/formwheel_")){
  for(const loader of ["direct-visitor.js","formwheel-ui.js"])
   assert.ok(readFileSync(new URL("../shared/"+loader,import.meta.url),"utf8").includes(JSON.stringify(route)));
 }else{
  const target=route.endsWith("/time-capsule.html")?"about.html":route.endsWith("/passport.html")?"profile.html":route.split("/").pop();
  assert.match(readFileSync(new URL("../"+target,import.meta.url),"utf8"),/src="\.\/shared\/form-rank-tracker\.mjs"/);
 }
}
assert.equal(projectId("/Formwheel/about.html","#time-capsule"),"auto-formwheel-time-capsule-html-8q7p3u");
assert.equal(projectId("/Formwheel/profile.html","#play-passport"),"auto-formwheel-passport-html-ng0uu9");
assert.equal(projectId("/Formwheel/about.html"),null);
assert.equal(projectId("/Formwheel/profile.html","#skill-atlas"),null);
assert.equal(projectId("/Formwheel/holdem.html"),null);
assert.equal(projectId("/Formwheel_BlitZ/"),null);
assert.equal(projectId("/Formwheel_IWannaGetTheFlag/"),null);
console.log("Expanded exact catalog activity routes, privacy threshold and aliases passed");
