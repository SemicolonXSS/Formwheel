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
const active={visits:{escape:{count:24,last:before},paint:{count:2,last:before+1000}}};
const guest={visits:{escape:{count:3,last:before}}};
assert.equal(r.browserHistory(active,guest,names,now).rows[0].count,24);
assert.equal(r.browserHistory(null,guest,names,now).rows[0].count,3);
assert.equal(r.browserHistory({visits:{}},guest,names,now).rows[0].count,3);
assert.equal(r.browserHistory({visits:{"Formwheel_Escape":{count:7,last:before}}},null,names,now).rows[0].name,"Escape");
assert.deepEqual(r.browserHistory({visits:{escape:{count:9,last:now+1}}},null,names,now).rows,[]);
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const page=fs.readFileSync(path.join(__dirname,"../assets/rewind-page.js"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"../rewind.html"),"utf8");
const quizCode=page.slice(page.indexOf("function shuffle("),page.indexOf("function getQuiz("));
const ctx={names,fmt:String,dateFmt:n=>String(n),rank:rows=>[...rows].sort((a,b)=>b[1]-a[1]),localRows:()=>r.browserHistory(active,guest,names,now).rows,Math};
vm.createContext(ctx);vm.runInContext(quizCode,ctx);
const quiz=vm.runInContext("buildQuiz()",ctx);
assert.equal(quiz.questions.length,4);
assert.equal(quiz.questions[0].correct[0],"Escape");
assert.equal(quiz.questions[1].correct[0],"26회");
assert.equal(quiz.questions[3].correct[0],"Paint");
assert.match(quiz.source,/연간 수치 아님/);
ctx.localRows=()=>[];
assert.match(vm.runInContext("buildQuiz()",ctx).source,/상식 퀴즈/);
assert.doesNotMatch(page,/formRankActivity|hubHomes|visitorStats\/uniqueVisitors|firebase-auth|loadPersonal|mySlide\(/);
assert.match(page,/\[0,1,10,15,plusStart,finalStep\]/);
assert.match(html,/<option value="15">개인 누적 분석<\/option><option value="33">R\+ 분석과 목표<\/option><option value="36">마무리<\/option>/);
assert.doesNotMatch(html,/개인 자동 분석/);
console.log("Browser-only history, quiz, navigation and removal of private data reads passed.");

const sampleRows=[["Clicker",30],["Board",24],["Cook",19],["Sports",11],["EDU",10],["DUAL ORBIT",1]].map(([name,count],i)=>({name,count,group:"게임",last:before+i}));
const calls=[];
const cardCtx={names,fmt:String,localHistory:()=>({rows:sampleRows,source:"현재 브라우저 저장본"}),heading:(...a)=>calls.push(["heading",...a]),bars:(rows,suffix,limit)=>calls.push(["bars",rows.slice(0,limit),suffix]),rank:rows=>[...rows].sort((a,b)=>b[1]-a[1]),sum:rows=>rows.reduce((n,r)=>n+r[1],0),note:()=>{},metric:()=>{},story:{append:()=>{}},el:()=>({setAttribute:()=>{}}),dateFmt:String,kst:9*3600000};
vm.createContext(cardCtx);
vm.runInContext(page.slice(page.indexOf("function browserCard("),page.indexOf("const slides=[")),cardCtx);
assert.equal(vm.runInContext("browserSlides.length",cardCtx),18);
vm.runInContext("browserSlides[1]()",cardCtx);
assert.equal(calls[0][2],"내가 가장 자주 연 프로젝트");
assert.deepEqual(JSON.parse(JSON.stringify(calls[1][1])),[["Clicker",30],["Board",24],["Cook",19],["Sports",11],["EDU",10]]);
assert.equal(calls.length,2);
vm.runInContext("browserSlides.forEach(slide=>slide())",cardCtx);
assert.match(page,/\.\.\.browserSlides,/);
console.log("Eighteen browser-based personal cards, correct top-five order and all card render paths passed.");

sampleRows.splice(0,sampleRows.length,{name:"Escape",count:1,group:"퍼즐",last:before});
vm.runInContext("browserSlides.forEach(slide=>slide())",cardCtx);
sampleRows.splice(0,sampleRows.length);
vm.runInContext("browserSlides.forEach(slide=>slide())",cardCtx);
console.log("All expanded cards render with one or zero recorded projects.");

const durationLine=page.split("\n").find(s=>s.startsWith("const slideDuration="));
const timing={step:0,plusStart:33,adventureStep:34};vm.createContext(timing);vm.runInContext(durationLine,timing);assert.equal(vm.runInContext("slideDuration()",timing),4750);timing.step=2;assert.equal(vm.runInContext("slideDuration()",timing),7000);assert.match(page,/\|\|quizWaiting\)return;/);console.log("Double-speed playback and unanswered quiz pause passed.");
