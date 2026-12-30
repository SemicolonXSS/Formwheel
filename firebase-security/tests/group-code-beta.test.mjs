import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test,before,beforeEach,after} from "node:test";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,set,update,get,remove,serverTimestamp} from "firebase/database";
let env;
const code="ABCDEFGH23456789",base="formwheelV2/groupCodeBeta/"+code;
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-formwheel",database:{host:"127.0.0.1",port:9000,rules:await readFile(new URL("../live-database.rules.json",import.meta.url),"utf8")}})});
beforeEach(async()=>env.clearDatabase());after(async()=>env?.cleanup());
const db=(uid,anon=true)=>uid?env.authenticatedContext(uid,{firebase:{sign_in_provider:anon?"anonymous":"password"}}).database():env.unauthenticatedContext().database();
const r=(uid,path=base,anon=true)=>ref(db(uid,anon),path);
const room=()=>({hostUid:"a",createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});
const claim=(uid)=>set(r(uid,base+"/guestUid"),uid);
const setup=async()=>{await assertSucceeds(set(r("a"),room()));await assertSucceeds(claim("b"))};
test("guest creates high entropy room, nonmembers cannot read, valid recipient claims single seat",async()=>{
 await assertFails(set(r(null),room()));await assertFails(set(r("b"),room()));await assertFails(set(r("a","formwheelV2/groupCodeBeta/SHORT"),room()));
 await assertSucceeds(set(r("a"),room()));await assertFails(get(r("b")));await assertFails(get(r(null)));await assertFails(get(r("a","formwheelV2/groupCodeBeta")));
 await assertFails(claim("a"));await assertFails(set(r("b",base+"/guestUid"),"c"));await assertFails(set(r("b","formwheelV2/groupCodeBeta/ABCDEFGH2345678A/guestUid"),"b"));
 await assertSucceeds(claim("b"));assert.equal((await get(r("b"))).val().hostUid,"a");await assertFails(claim("c"));await assertFails(claim("b"));await assertFails(get(r("c")));await assertFails(remove(r("c")));
 assert.equal((await get(r("b"))).val().guestUid,"b");await assertSucceeds(remove(r("b")));
});
test("simultaneous seat claims yield exactly one winner",async()=>{
 await assertSucceeds(set(r("a",base,false),room()));
 const result=await Promise.allSettled([claim("b"),claim("c")]);assert.equal(result.filter(x=>x.status==="fulfilled").length,1);
 const actual=(await get(r("a"))).val();assert.ok(["b","c"].includes(actual.guestUid));
 await assertFails(update(r("a"),{guestUid:actual.guestUid==="b"?"c":"b",updatedAt:serverTimestamp()}));
});
test("existing native waiting rooms only, host shares all five repeatedly; native data unchanged",async()=>{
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
  const actual=(await get(r("b"))).val();assert.equal(actual.game,game);assert.equal(actual.room,room);assert.equal(actual.guestUid,"b");
  await env.withSecurityRulesDisabled(async ctx=>assert.deepEqual((await get(ref(ctx.database(),path))).val(),value));
 }
 await assertFails(update(r("a"),{extra:true}));
});
test("expired unclaimed codes and banned accounts cannot claim; host can close",async()=>{
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),base),{hostUid:"a",createdAt:Date.now()-90000000,updatedAt:Date.now()-90000000,game:"none",room:"-"}));
 await assertFails(claim("b"));await assertSucceeds(remove(r("a")));
 await assertSucceeds(set(r("a"),room()));await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),"formwheelV2/bans/b"),true));
 await assertFails(claim("b"));await assertSucceeds(remove(r("a")));
});
test("four-digit group: leading zero, member-only read, one seat, no overwrite",async()=>{
 const path="formwheelV2/groupCodeBeta/0042";
 await assertSucceeds(set(r("a",path),room()));
 await assertFails(get(r("b",path)));await assertFails(set(r("c",path),{...room(),hostUid:"c"}));
 const result=await Promise.allSettled(["b","c"].map(uid=>set(r(uid,path+"/guestUid"),uid)));
 assert.equal(result.filter(x=>x.status==="fulfilled").length,1);
 const v=(await get(r("a",path))).val();assert.ok(["b","c"].includes(v.guestUid));
 await assertFails(set(r("d",path),{...room(),hostUid:"d"}));
 await assertSucceeds(remove(r(v.guestUid,path)));
 await assertSucceeds(set(r("d",path),{...room(),hostUid:"d"}));
});
test("expired unclaimed 4-digit code cannot join and can be recycled; paired group remains",async()=>{
 const path="formwheelV2/groupCodeBeta/0010",old={hostUid:"a",createdAt:Date.now()-360000,updatedAt:Date.now()-360000,game:"none",room:"-"};
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),path),old));
 await assertFails(set(r("b",path+"/guestUid"),"b"));
 await assertSucceeds(set(r("c",path),{...room(),hostUid:"c"}));await assertFails(get(r("a",path)));
 await env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),path),{...old,guestUid:"b"}));
 await assertFails(set(r("c",path),{...room(),hostUid:"c"}));assert.equal((await get(r("b",path))).val().hostUid,"a");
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
