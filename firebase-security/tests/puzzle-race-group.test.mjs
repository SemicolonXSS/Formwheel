import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test,before,beforeEach,after} from "node:test";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,set,update,get,remove,runTransaction,serverTimestamp} from "firebase/database";
const G="formwheelV2/groupCodeBeta/0042",F="formwheelV2/groupBeta/b/a",R="formwheelV2/puzzleRaceRoomsV1/ABCDEF";
let env;const limits={Grid:30,Maze:16,OpticalChaos:12,ECHO:12,LAW:16};
before(async()=>env=await initializeTestEnvironment({projectId:"demo-formwheel",database:{host:"127.0.0.1",port:9000,rules:await readFile(new URL("../live-database.rules.json",import.meta.url),"utf8")}}));
beforeEach(async()=>env.clearDatabase());after(async()=>env?.cleanup());
const db=(uid,anon=true)=>uid?env.authenticatedContext(uid,{firebase:{sign_in_provider:anon?"anonymous":"password"}}).database():env.unauthenticatedContext().database();
const r=(uid,path,anon=true)=>ref(db(uid,anon),path);
async function setup(friend=false){
 const path=friend?F:G,anon=!friend;
 if(friend)await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),"formwheelV2/socialFree/requests/b/a"),{status:"accepted",from:"a",to:"b",at:1}));
 await assertSucceeds(set(r("a",path,anon),{...(friend?{status:"pending"}:{hostUid:"a"}),createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"}));
 if(friend)await assertSucceeds(update(r("b",path,false),{status:"accepted",updatedAt:serverTimestamp()}));else await assertSucceeds(set(r("b",path+"/guestUid"),"b"));
 const group=(await get(r("a",path,anon))).val();return{path,anon,room:{game:"LAW",hostUid:"a",guestUid:"b",groupCode:friend?"-":"0042",groupCreatedAt:group.createdAt,createdAt:serverTimestamp(),round:{stage:0,serial:0,phase:"waiting",startedAt:0}}};
}
const publish=(uid,game="LAW",path=G,anon=true,room="ABCDEF")=>update(r(uid,path,anon),{game,room,updatedAt:serverTimestamp()});
const ready=(serial=0,stage=0)=>({serial,stage,moves:0,revisions:0,won:false,finishedAt:0});
const progress=(won=false)=>({...ready(),moves:4,revisions:1,won,finishedAt:won?serverTimestamp():0});
const begin=()=>({stage:0,serial:0,phase:"playing",startedAt:serverTimestamp()});
test("all five actual native race IDs: group-bound room, valid stage ranges, guest read only after share",async()=>{
 const {room}=await setup();
 await assertFails(set(r("b",R),{...room,hostUid:"b",guestUid:"a"}));
 await assertFails(set(r("a",R),{...room,guestUid:"c"}));
 await assertFails(set(r("a",R),{...room,groupCreatedAt:room.groupCreatedAt-1}));
 await assertFails(set(r("a",R),{...room,game:"Board"}));
 await assertFails(set(r("a",R),{...room,players:{a:ready()}}));
 await assertFails(publish("a"));
 for(const [game,max] of Object.entries(limits)){
  const data={...room,game};
  await assertFails(set(r("a",R),{...data,round:{...data.round,stage:max}}));
  await assertSucceeds(set(r("a",R),data));
  // Prior group's share must not authorize read of a different new game.
  await assertFails(get(r("b",R)));await assertFails(get(r("c",R)));await assertFails(get(r(null,R)));
  await assertFails(publish("b",game));await assertFails(publish("a",game==="LAW"?"Grid":"LAW"));await assertFails(publish("a",game,G,true,"ABCXYZ"));
  await assertSucceeds(publish("a",game));await assertSucceeds(get(r("b",R)));
  assert.equal((await get(r("b",G))).val().game,game);
  await assertFails(set(r("a",R+"/round"),{stage:max,serial:1,phase:"waiting",startedAt:0}));
  await assertSucceeds(set(r("a",R+"/round"),{stage:max-1,serial:1,phase:"waiting",startedAt:0}));
  await assertFails(set(r("a",R),data));await assertFails(get(r("a","formwheelV2/puzzleRaceRoomsV1")));
  await assertSucceeds(remove(r("a",R)));
 }
});
test("both-ready server countdown enforced, no pre-start win, current stage/serial and own progress only, first finish immutable",async()=>{
 const {room}=await setup();await assertSucceeds(set(r("a",R),room));await assertSucceeds(publish("a"));
 await assertFails(set(r("a",R+"/round"),begin()));await assertFails(set(r("a",R+"/players/a"),progress(true)));
 await assertSucceeds(set(r("a",R+"/players/a"),ready()));
 await assertFails(set(r("a",R+"/round"),begin()));await assertFails(set(r("b",R+"/players/a"),ready()));
 await assertFails(set(r("c",R+"/players/c"),ready()));await assertFails(set(r("b",R+"/players/b"),ready(1)));
 await assertSucceeds(set(r("b",R+"/players/b"),ready()));await assertFails(set(r("b",R+"/round"),begin()));
 let first=true;const started=await assertSucceeds(runTransaction(r("a",R+"/round"),old=>{const initial=first;first=false;const current=old??(initial?room.round:null);return current?.phase==="waiting"?{...current,phase:"playing",startedAt:serverTimestamp()}:undefined;},{applyLocally:false}));assert.equal(started.committed,true);await assertFails(set(r("b",R+"/players/b"),progress(true)));
 await new Promise(resolve=>setTimeout(resolve,3100));
 await assertFails(set(r("b",R+"/players/b"),{...progress(),moves:-1}));
 await assertFails(set(r("b",R+"/players/b"),{...progress(),moves:1.5}));
 await assertFails(set(r("b",R+"/players/b"),{...progress(),extra:true}));
 await assertFails(set(r("b",R+"/players/b"),{...progress(),won:true,finishedAt:1}));
 await assertSucceeds(set(r("b",R+"/players/b"),progress()));
 await assertSucceeds(set(r("b",R+"/players/b"),ready())); // native retry may reset counters
 const ended=await assertSucceeds(runTransaction(r("b",R+"/players/b"),old=>old?.won?undefined:progress(true),{applyLocally:false}));assert.equal(ended.committed,true);await assertFails(set(r("b",R+"/players/b"),ready()));
 await assertFails(set(r("a",R+"/round"),{stage:0,serial:2,phase:"waiting",startedAt:0}));
 await assertSucceeds(set(r("a",R+"/round"),{stage:1,serial:1,phase:"waiting",startedAt:0}));
 await assertFails(set(r("b",R+"/players/b"),progress(true)));
 await assertSucceeds(set(r("b",R+"/players/b"),ready(1,1)));
 await assertSucceeds(remove(r("b",R)));assert.equal((await get(r("a",G))).val().game,"LAW");
});
test("friend invitations only: signed-in members, exact bound host and guest, block/ban removes access",async()=>{
 const {room}=await setup(true);await assertFails(set(r("a",R),room));await assertSucceeds(set(r("a",R,false),room));
 await assertFails(publish("b","LAW",F,false));await assertSucceeds(publish("a","LAW",F,false));await assertSucceeds(get(r("b",R,false)));await assertFails(get(r("b",R,true)));
 await assertSucceeds(set(r("b",R+"/players/b",false),ready()));
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),"formwheelV2/socialFree/blocks/b/a"),true));
 await assertFails(get(r("b",R,false)));await assertFails(set(r("b",R+"/players/b",false),ready()));await assertSucceeds(remove(r("a",R,false)));
});
test("group deletion or recycling, expiration and bans deny old room; host may clean up",async()=>{
 const {room}=await setup();await assertSucceeds(set(r("a",R),room));await assertSucceeds(publish("a"));await assertSucceeds(remove(r("a",G)));
 await assertFails(get(r("b",R)));await assertFails(set(r("a",R+"/players/a"),ready()));
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),G),{hostUid:"a",guestUid:"b",createdAt:room.groupCreatedAt+1,updatedAt:room.groupCreatedAt+1,game:"LAW",room:"ABCDEF"}));
 await assertFails(get(r("b",R)));await assertSucceeds(remove(r("a",R)));
 const next=(await get(r("a",G))).val();await assertSucceeds(set(r("a",R),{...room,groupCreatedAt:next.createdAt}));
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),"formwheelV2/bans/b"),true));
 await assertFails(get(r("b",R)));await assertFails(set(r("a",R+"/players/a"),ready()));
 await env.withSecurityRulesDisabled(async ctx=>{await remove(ref(ctx.database(),"formwheelV2/bans/b"));await set(ref(ctx.database(),R+"/createdAt"),Date.now()-7200001)});
 await assertFails(get(r("a",R)));await assertFails(publish("a"));await assertSucceeds(remove(r("a",R)));
});
