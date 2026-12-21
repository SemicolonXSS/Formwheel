const assert=require("node:assert/strict");
const r=require("../shared/form-rewind.js");
const time=s=>Date.parse(s);
for(const year of [2026,2027,2028,2030]){
 const start=time(year+"-12-21T15:00:00Z"),end=time((year+1)+"-01-01T00:00:00+09:00");
 assert.equal(r.schedule(start-1).open,false);
 assert.equal(r.schedule(start).open,true);
 assert.equal(r.schedule(end-1).open,true);
 assert.equal(r.schedule(end).open,false);
 assert.equal(r.schedule(start).start,start);
 assert.equal(r.selectYear(String(year),start-1),null);
 assert.equal(r.selectYear(String(year),start),year);
 assert.equal(r.selectYear(String(year),end),year);
 assert.equal(r.selectYear(String(year+1),end),null);
}
assert.deepEqual(r.availableYears(time("2026-12-21T14:59:59Z")),[]);
assert.deepEqual(r.availableYears(time("2028-06-01T00:00:00Z")),[2027,2026]);
const sample={schema:1,daily:{"2026-01-02":10,"2026-01-03":4,"2026-02-04":6,"2026-02-30":20,"2027-01-01":90,"2026-12-31":9,"2026-04-03":"12"}};
const rows=r.yearlyRows(sample,2026,time("2026-12-22T00:00:00Z"));
assert.deepEqual(rows,[["2026-01-02",10],["2026-02-04",6]]);
assert.deepEqual(r.monthlyRows(rows),[["2026-01",10],["2026-02",6]]);
assert.deepEqual(r.yearlyRows(null,2026),[]);
assert.equal(r.count(null),null);assert.equal(r.count(0),0);
console.log("FORM REWIND: annual KST boundaries, archive gating, invalid dates and suppressed counts passed.");

const release=time("2026-12-21T15:00:00Z");
assert.deepEqual(r.countdown(release,release-90061000),{days:1,hours:1,minutes:1,seconds:1});
assert.deepEqual(r.countdown(release,release-1),{days:0,hours:0,minutes:0,seconds:1});
assert.deepEqual(r.countdown(release,release),{days:0,hours:0,minutes:0,seconds:0});
assert.deepEqual(r.countdown(release,release+5000),{days:0,hours:0,minutes:0,seconds:0});
console.log("Countdown boundaries passed.");

const names={escape:["Escape","퍼즐"],"optical-chaos-v4":["Optical Chaos","퍼즐"],paint:["Paint","창작"]};
const now=time("2026-12-21T10:00:00Z"),before=time("2026-10-20T10:00:00Z");
const legacy=r.legacyData({visits:{escape:{count:14,last:before},paint:{count:3,last:before},bad:{count:99,last:before}}},{firstSeen:before,visitCount:12,totalMs:72000,projectVisits:{Escape:5,escape:7,"Optical-Chaos":2},projectMs:{paint:60000,escape:12000}},names,now);
assert.deepEqual(legacy.opens,[["Escape",14],["Paint",3]]);
assert.deepEqual(legacy.visits,[["Escape",7],["Optical Chaos",2]]);
assert.deepEqual(legacy.duration,[["Paint",60000],["Escape",12000]]);
assert.equal(legacy.firstSeen,before);assert.equal(legacy.totalMs,72000);assert.equal(legacy.visitCount,12);
assert.deepEqual(r.legacyData(null,null,names,now),{opens:[],visits:[],duration:[],firstSeen:null,totalMs:null,visitCount:null});
assert.deepEqual(r.legacyData({visits:{escape:{count:99,last:now+1},paint:{count:"4",last:before}}},{projectVisits:{escape:-2,paint:1000001},projectMs:{paint:Infinity},firstSeen:now+1},names,now),{opens:[],visits:[],duration:[],firstSeen:null,totalMs:null,visitCount:null});
console.log("Legacy counters: prior dates, aliases, missing/invalid sources and independent totals passed.");

const fs=require("node:fs"),vm=require("node:vm");
const page=fs.readFileSync(require("node:path").join(__dirname,"../assets/rewind-page.js"),"utf8");
const quizCode=page.slice(page.indexOf("function shuffle("),page.indexOf("function getQuiz("));
const ctx={names,legacy,live:true,personal:null,personalMode:"내 계정",year:2026,fmt:String,
 rank:rows=>[...rows].sort((a,b)=>b[1]-a[1]),sum:rows=>rows.reduce((n,v)=>n+v[1],0),localRows:()=>[],Date,Math};
vm.createContext(ctx);vm.runInContext(quizCode,ctx);
const quiz=vm.runInContext("buildQuiz()",ctx);
assert.equal(quiz.questions.length,4);
assert.equal(quiz.questions[0].correct[0],"Escape");
assert.equal(quiz.questions[1].correct[0],"17회");
assert.equal(quiz.questions[3].correct[0],"2개");
assert.match(quiz.source,/연간 수치 아님/);
ctx.personal={visits:2,months:[["2026-12",2]]};
assert.equal(vm.runInContext("buildQuiz()",ctx).questions[3].correct[0],"12월");
ctx.live=false;ctx.personal=null;
assert.match(vm.runInContext("buildQuiz()",ctx).source,/상식 퀴즈/);
console.log("Quiz uses legacy totals, preserves actual dated month and excludes cumulative data from archives.");

const active={visits:{escape:{count:24,last:before},paint:{count:2,last:before}}};
const guest={visits:{escape:{count:3,last:before}}};
assert.equal(r.browserHistory(active,guest,names,now).rows[0].count,24);
assert.equal(r.browserHistory(null,guest,names,now).rows[0].count,3);
assert.equal(r.browserHistory({visits:{}},guest,names,now).rows[0].count,3);
assert.deepEqual(r.legacyData(null,{projectVisits:{"Formwheel_Escape":7}},names,now).visits,[["Escape",7]]);
assert.deepEqual(r.legacyData(null,{projectVisits:{"억까 맞추기.io":7}},{"eokgga":["억까 맞추기.io","퍼즐"]},now).visits,[["억까 맞추기.io",7]]);
ctx.live=true;ctx.legacy=null;ctx.personal={visits:2,months:[["2026-12",2]]};ctx.localRows=()=>[{name:"Escape",group:"퍼즐",count:24,last:before}];
const recovered=vm.runInContext("buildQuiz()",ctx);
assert.equal(recovered.questions[1].correct[0],"24회");assert.match(recovered.source,/이 브라우저/);
console.log("Active browser history priority, aliases, and browser history quiz recovery passed.");
