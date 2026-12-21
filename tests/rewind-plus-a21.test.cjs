const test=require("node:test"),assert=require("node:assert/strict");
const api=require("../shared/form-rewind.js");
test("A21 uses only verified nonnegative integers, never invents missing counts",()=>{
 for(const n of [null,undefined,-1,1.5,"1180",NaN])assert.equal(api.adventure(n),null);
 assert.deepEqual(api.adventure(1180),{count:1180,percent:11.8,remaining:8820,next:2000,reached:[1000]});
 assert.equal(api.adventure(2000).next,3000);
 assert.equal(api.adventure(10000).next,null);
 assert.equal(api.adventure(12000).percent,100);
 assert.equal(api.adventure(12000).remaining,0);
 assert.equal(api.adventure(0).reached.length,0);
});
test("usage type is based on counts, ties and missing records are handled",()=>{
 assert.equal(api.usageType([]),null);
 assert.equal(api.usageType([{group:"학습",count:3},{group:"창작",count:3}]).label,"다채로운 탐험가");
 assert.equal(api.usageType([{group:"학습",count:6},{group:"창작",count:4}]).label,"지식 탐험가");
 assert.equal(api.usageType([{group:"학습",count:-2}]),null);
});
test("Rewind public share URL contains only year and fixed campaign labels",()=>{
 const u=new URL(api.shareUrl(2026));
 assert.equal(u.origin,"https://semicolonxss.github.io");
 assert.equal(u.pathname,"/Formwheel/rewind.html");
 assert.deepEqual([...u.searchParams],[["year","2026"],["utm_source","rewind"],["utm_medium","share"]]);
});
test("existing annual release and privacy threshold still apply",()=>{
 const before=Date.parse("2026-12-21T14:59:59Z"),after=before+1000;
 assert.equal(api.schedule(before).open,false);
 assert.equal(api.schedule(after).open,true);
 assert.deepEqual(api.yearlyRows({schema:1,daily:{"2026-12-20":4,"2026-12-21":5,"2026-12-23":9}},2026,after),[["2026-12-21",5]]);
 const names={edu:["EDU","학습"]};
 assert.deepEqual(api.browserHistory({visits:{edu:{count:30,last:before}}},null,names,after).rows,[{name:"EDU",group:"학습",count:30,last:before}]);
});

test("integration: existing quiz, local history, campaign anchors and new controls stay wired",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
 const html=read("rewind.html"),page=read("assets/rewind-page.js"),hub=read("index.html");
 for(const id of ["rewind-jump","share","share-image","story","next","prev"])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(page,/quizCard\(0\),quizCard\(1\),quizCard\(2\),quizCard\(3\),quizSummary/);
 assert.match(page,/api\.browserHistory\(read\("fw:hub:home:v1"\),read\("fw:hub:guest:v1"\),names\)/);
 assert.match(page,/plusStart=15\+browserSlides\.length/);
 assert.match(page,/goalStep=plusStart\+2/);
 assert.match(page,/localStorage\.setItem\(key,select\.value\)/);
 assert.match(page,/const key="fw:rewind:goal:"\+year/);
 assert.match(page,/const url=api\.shareUrl\(year\)/);
 for(const id of ["fw-a21","fw-a21-progress","fw-a21-milestones","fw-a21-share"])assert.equal((hub.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 const script=hub.match(/document\.addEventListener\("DOMContentLoaded",\(\)=>\{\n const source=document\.getElementById\('fw-total-visitor-count'\)[\s\S]*?\n\}\);/)[0];
 assert.doesNotThrow(()=>new Function(script));
 assert.match(script,/api\.adventure/);
 assert.match(script,/new MutationObserver\(render\)/);
});
