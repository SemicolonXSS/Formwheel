import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test,before,beforeEach,after} from "node:test";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,set,update,get,remove,serverTimestamp} from "firebase/database";
let env;
const base="formwheelV2/groupBeta/b/a";
const social="formwheelV2/socialFree";
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-formwheel",database:{host:"127.0.0.1",port:9000,rules:await readFile(new URL("../live-database.rules.json",import.meta.url),"utf8")}})});
beforeEach(async()=>{await env.clearDatabase();await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),social+"/requests/b/a"),{status:"accepted",from:"a",to:"b",at:1}))});
after(async()=>env?.cleanup());
const db=(uid,anon=false)=>uid?env.authenticatedContext(uid,{firebase:{sign_in_provider:anon?"anonymous":"password"}}).database():env.unauthenticatedContext().database();
const r=(uid,path=base,anon=false)=>ref(db(uid,anon),path);
const pending=()=>({status:"pending",createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});
const setup=async()=>{await assertSucceeds(set(r("a"),pending()));await assertSucceeds(update(r("b"),{status:"accepted",updatedAt:serverTimestamp()}))};
test("friend-only request, recipient acceptance, participant-only read; outsiders and anonymous denied",async()=>{
 await assertFails(set(r("b"),pending()));await assertFails(set(r("a",base,true),pending()));await assertFails(set(r("a","formwheelV2/groupBeta/c/a"),pending()));
 await assertSucceeds(set(r("a"),pending()));await assertFails(get(r("c")));await assertFails(get(r(null)));await assertFails(get(r("a","formwheelV2/groupBeta/b")));
 await assertSucceeds(get(r("b","formwheelV2/groupBeta/b")));await assertFails(update(r("a"),{status:"accepted",updatedAt:serverTimestamp()}));
 await assertSucceeds(update(r("b"),{status:"accepted",updatedAt:serverTimestamp()}));assert.equal((await get(r("a"))).val().status,"accepted");
 await assertFails(remove(r("c")));await assertSucceeds(remove(r("b")));
});
test("owner alone publishes real waiting rooms of all five games; repeated play does not reset group",async()=>{
 await setup();
 const fixtures=[
 ["Board","ABCDEFGH","boardRooms/ABCDEFGH",{hostUid:"a",status:"waiting"}],
 ["Piano","1234","pianoRooms/1234",{hostId:"a",phase:"lobby"}],
 ["GCrown","1234","gcrown/v2/rooms/1234",{host:"a",started:false}],
 ["Balance","1234","balance/1234",{meta:{started:false},players:{s0:{uid:"a"}}}],
 ["Territory","ABCDEF","territoryRooms/ABCDEF",{host:"a",started:false}]
 ];
 for(const [game,room,path,value] of fixtures){
  const change={game,room,updatedAt:serverTimestamp()};
  await assertFails(update(r("a"),change));
  await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),path),value));
  await assertFails(update(r("b"),change));
  await assertSucceeds(update(r("a"),change));
  const actual=(await get(r("b"))).val();assert.equal(actual.game,game);assert.equal(actual.room,room);assert.equal(actual.status,"accepted");
 }
 await assertFails(update(r("a"),{game:"Bad",room:"1234",updatedAt:serverTimestamp()}));
 await assertFails(update(r("a"),{extra:true}));
});
test("block or friendship removal prevents future group writes; deletion remains possible",async()=>{
 await setup();await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),social+"/blocks/b/a"),true));
 await assertFails(update(r("a"),{game:"Board",room:"ABCDEFGH",updatedAt:serverTimestamp()}));await assertSucceeds(remove(r("a")));await assertFails(set(r("a"),pending()));
});

// Group 07 binds native host to the authenticated group host; never exposes private game data.
test("party bundle: only real native host and joinable room may be shared",async()=>{
 await setup();
 const fixtures=[
 ["Spy","spyCasualV3/ABCDEF",{owner:"a",expiresAt:Date.now()+600000,state:{hostId:"a",phase:"lobby"}},{owner:"c",expiresAt:Date.now()+600000,state:{hostId:"c",phase:"lobby"}},{owner:"a",expiresAt:Date.now()+600000,state:{hostId:"a",phase:"question"}}],
 ["SYNC","syncRoomsV2/ABCDEF",{public:{hostUid:"a",state:{phase:"lobby"}}},{public:{hostUid:"c",state:{phase:"lobby"}}},{public:{hostUid:"a",state:{phase:"answer"}}}],
 ["Bomb","bombRooms/v2/ABCDEF",{hostId:"a",status:"waiting"},{hostId:"c",status:"waiting"},{hostId:"a",status:"playing"}],
 ["Party","formwheelParty/v1/rooms/ABCDEF",{host:"a",members:{a:{uid:"a"}}},{host:"c",members:{c:{uid:"c"}}},{host:"a",members:{b:{uid:"b"}}}]
 ];
 for(const [game,path,good,wrong,unjoinable] of fixtures){
  const change={game,room:"ABCDEF",updatedAt:serverTimestamp()};
  const seed=value=>env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),path),value));
  await assertFails(update(r("a"),change));
  await seed(wrong);await assertFails(update(r("a"),change));
  await seed(unjoinable);await assertFails(update(r("a"),change));
  await seed(good);await assertFails(update(r("b"),change));await assertFails(update(r("c"),change));
  await assertFails(update(r("a"),{...change,room:"1234"}));
  await assertSucceeds(update(r("a"),change));assert.equal((await get(r("b"))).val().game,game);
  await env.withSecurityRulesDisabled(async ctx=>assert.deepEqual((await get(ref(ctx.database(),path))).val(),good));
 }
});
