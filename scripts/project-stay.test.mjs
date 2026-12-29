import assert from "node:assert/strict";
import {createVisibleClock,addProjectTime,createStayWriter,classifyEntryChannel} from "../shared/project-stay.mjs";
import {ROUTES,projectId,stayProjectKey} from "../shared/form-rank-core.mjs";
import {readFileSync} from "node:fs";
const clock=createVisibleClock(0,true);
assert.equal(clock(15000,true),15000);
assert.equal(clock(19000,false),4000);
assert.equal(clock(19001,false),0);
assert.equal(clock(90000,true),0);
assert.equal(clock(105000,true),15000);
assert.equal(clock(300000,false),45000);
assert.equal(projectId("/Formwheel/edu.html"),"edu");
assert.equal(projectId("/Formwheel/optical-chaos.html"),"optical-chaos-v4");
assert.equal(stayProjectKey("Formwheel_Reflex"),"reflex");
assert.equal(stayProjectKey("Escape"),"escape");
assert.equal(stayProjectKey("Formwheel"),"Formwheel");
assert.equal(stayProjectKey("Hub"),"Hub");
assert.equal(projectId("/Blitz/"),null);
assert.equal(projectId("/IWannaGetTheFlag/"),null);
const user={uid:"test",isAnonymous:true};
let old={firstSeen:1,accountType:"guest",totalMs:4000,visitCount:3,lastCountedAt:100,lastVisitAt:100,projectMs:{Hub:4000},firstCountryCode:"KR"};
const next=addProjectTime(old,user,"edu",15000,1000);
assert.equal(next.totalMs,19000);assert.deepEqual(next.projectMs,{Hub:4000,edu:15000});
assert.equal(next.firstSeen,1);assert.equal(next.firstCountryCode,"KR");assert.equal(next.visitCount,3);
let at=1000,visible=true,record=null,saved=0,attempts=0,fail=false;
const writer=createStayWriter({user,id:"edu",now:()=>at,visible:()=>visible,claim:async(_,ms)=>ms,
 write:async updater=>{attempts++;if(fail)throw Error("network");record=updater(record);return {committed:true};},onSaved:ms=>saved+=ms});
await writer.sample();assert.equal(record.totalMs,0);
at+=15000;await writer.sample();assert.equal(record.totalMs,15000);
at+=4000;visible=false;await writer.sample(false);await writer.sample(false);assert.equal(record.totalMs,19000);
at+=60000;await writer.sample(false);visible=true;await writer.sample(true);assert.equal(record.totalMs,19000);
at+=15000;fail=true;await writer.sample();assert.equal(writer.pending,15000);
fail=false;at+=15000;await writer.sample();assert.equal(record.totalMs,49000);assert.equal(saved,49000);
writer.stop();at+=15000;await writer.sample();assert.equal(record.totalMs,49000);
let pendingResolve,concurrentWrites=0,now=0;
const serial=createStayWriter({user,id:"edu",now:()=>now,visible:()=>true,claim:async(_,ms)=>ms,
 write:()=>{concurrentWrites++;return new Promise(resolve=>pendingResolve=resolve)}});
const first=serial.sample();now=15000;await serial.sample(false);assert.equal(concurrentWrites,1);pendingResolve({committed:true});await first;
assert.equal(serial.pending,15000);
let denies=0;
const denied=createStayWriter({user,id:"edu",now:()=>now,visible:()=>true,claim:async(_,ms)=>ms,write:async()=>{denies++;throw Error("PERMISSION_DENIED")}});
await denied.sample();now+=15000;await denied.sample();assert.equal(denies,1);
const rules=JSON.parse(readFileSync(new URL("../firebase-security/database.rules.json",import.meta.url))).rules.formwheelV2;
assert.ok(rules.visitorStats.uniqueVisitors.$uid.projectMs.$project[".validate"]);
assert.ok(rules.formRankActivity.$uid.$project.$day.engaged[".validate"]);
const writeRule=rules.formRankActivity.$uid.$project.$day[".write"];
const allowed=new RegExp(writeRule.split("$project.matches(/")[1].split("/)")[0]);
for(const id of new Set(Object.values(ROUTES)))assert.ok(allowed.test(id),id);
assert.ok(!allowed.test("unregistered-project"));
const tracker=readFileSync(new URL("../shared/form-rank-tracker.mjs",import.meta.url),"utf8");
for(const marker of ["15000","pagehide","pageshow","visibilitychange","active<60000","visitorStats/uniqueVisitors/","formRankActivity/","Symbol.for"])assert.ok(tracker.includes(marker),marker);
console.log("FORM STAY regression tests passed");


// Exercise the actual tracker with isolated Firebase/browser mocks.
// No production data or credentials are used.
const {advanceVisit,dayKey}=await import("../shared/form-rank-core.mjs");
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const source=tracker.replace(/^import .*;\n/gm,"").replace(/import\("https:[^"]+firebase-(app|auth|database)\.js"\)/g,(_,name)=>"sdk."+name);
const execute=new AsyncFunction("projectId","dayKey","advanceVisit","claimVisibleTime","createStayWriter","classifyEntryChannel","location","navigator","window","document","performance","Date","setInterval","sdk","console",source);
async function rankFixture({mode="network",reload=false,previous=null,pathname="/Formwheel/edu.html",hash="",search="",expected="edu",navigator={}}={}){
 let time=Date.UTC(2026,11,22,1),value=previous,calls=0,tick,authObserver;
 const auth={currentUser:{uid:"mock"}};
 const document={visibilityState:"visible",addEventListener(){}};
 const window={addEventListener(){}};
 const snapshot=()=>({exists:()=>value!==null,val:()=>value});
 const runTransaction=async(path,update)=>{
  assert.equal(path,"formwheelV2/formRankActivity/mock/"+expected+"/"+dayKey(time));
  calls++;
  if(calls===1&&mode==="permission")throw Error("PERMISSION_DENIED");
  if(calls===1&&mode==="network")throw Error("network");
  const next=update(value);
  if(next!==undefined)value=next;
  if(calls===1&&mode==="uncertain")throw Error("network");
  return {snapshot:snapshot()};
 };
 const sdk={app:{getApps:()=>[],initializeApp:()=>({})},
  auth:{getAuth:()=>auth,onAuthStateChanged:(_,cb)=>{authObserver=cb;cb(auth.currentUser)},signInAnonymously:async()=>{}},
  database:{getDatabase:()=>({}),ref:(_,path)=>path,runTransaction,get:async()=>{calls++;return snapshot()}}};
 await execute(projectId,dayKey,advanceVisit,()=>0,()=>({sample:async()=>{},stop(){}}),classifyEntryChannel,
 {pathname,hostname:"semicolonxss.github.io",search,hash}, navigator,window,document,
 {getEntriesByType:()=>[{type:reload?"reload":"navigate"}]}, {now:()=>time},cb=>{tick=cb},sdk,{debug(){},warn(){}});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 await flush();
 return {get value(){return value},get calls(){return calls},async tick(ms=15000){time+=ms;tick();await flush()},
  signOut(){auth.currentUser=null;authObserver(null)},document};
}
const retry=await rankFixture();assert.equal(retry.value,null);await retry.tick();assert.equal(retry.value.count,1);await retry.tick();assert.equal(retry.calls,2);
const uncertain=await rankFixture({mode:"uncertain"});await uncertain.tick();assert.equal(uncertain.value.count,1);
const noPermission=await rankFixture({mode:"permission"});await noPermission.tick();assert.equal(noPermission.calls,1);
const reloaded=await rankFixture({reload:true});await reloaded.tick();assert.equal(reloaded.value,null);assert.equal(reloaded.calls,1);
const cooldown=await rankFixture({previous:{count:2,lastAt:Date.UTC(2026,11,22,1)-1795000,engaged:true}});await cooldown.tick();assert.equal(cooldown.value.count,2);assert.equal(cooldown.value.engaged,true);
const hidden=await rankFixture();hidden.document.visibilityState="hidden";await hidden.tick();assert.equal(hidden.calls,1);hidden.document.visibilityState="visible";await hidden.tick();assert.equal(hidden.value.count,1);
const expired=await rankFixture();await expired.tick(300001);assert.equal(expired.calls,1);
const signedOut=await rankFixture();signedOut.signOut();await signedOut.tick();assert.equal(signedOut.calls,1);
console.log("FORM RANK tracker retry, cooldown, privacy and owner regression passed");

const predict=await rankFixture({pathname:"/Formwheel/predict.html",expected:"auto-formwheel-predict-html-nlqyok"});
await predict.tick();assert.equal(predict.value.count,1);
const capsule=await rankFixture({pathname:"/Formwheel/about.html",hash:"#time-capsule",expected:"auto-formwheel-time-capsule-html-8q7p3u"});
await capsule.tick();assert.equal(capsule.value.count,1);
for(const options of [
 {pathname:"/Formwheel/predict.html",search:"?utm_source=chatgpt"},
 {pathname:"/Formwheel/predict.html",navigator:{globalPrivacyControl:true}},
 {pathname:"/Formwheel/predict.html",navigator:{doNotTrack:"1"}},
 {pathname:"/Formwheel/about.html"},
 {pathname:"/Formwheel/holdem.html"},
 {pathname:"/Blitz/"},
 {pathname:"/IWannaGetTheFlag/"},
]){const fixture=await rankFixture(options);assert.equal(fixture.calls,0);assert.equal(fixture.value,null)}
console.log("PREDICT, dedicated landing activity and opt-out tracking mocks passed");

// First visits record a coarse channel, existing records cannot be retroactively attributed.
assert.deepEqual(classifyEntryChannel("?utm_source=game_share&utm_medium=friend","https://example.com/private?email=never"),{channel:"game_share",method:"utm"});
assert.deepEqual(classifyEntryChannel("","https://www.google.co.kr/search?q=private"),{channel:"search",method:"referrer"});
assert.deepEqual(classifyEntryChannel("?utm_source=some-private-string",""),{channel:"other_campaign",method:"utm"});
assert.deepEqual(classifyEntryChannel("","https://threads.com/example"),{channel:"threads",method:"referrer"});
const firstCampaign=addProjectTime(null,user,"grid",1000,1000,classifyEntryChannel("?utm_source=game_share"));
assert.deepEqual(firstCampaign.firstAttribution,{channel:"game_share",method:"utm"});
assert.deepEqual(addProjectTime(firstCampaign,user,"grid",1000,2000,classifyEntryChannel("?utm_source=threads")).firstAttribution,firstCampaign.firstAttribution);
assert.equal(addProjectTime(old,user,"grid",1000,2000,classifyEntryChannel("?utm_source=threads")).firstAttribution,undefined);
console.log("A21 direct project attribution: first-only, coarse, no raw referrer/unknown UTM");
