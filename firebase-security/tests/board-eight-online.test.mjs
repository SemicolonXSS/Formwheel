import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test,before,beforeEach,after} from "node:test";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,set,update,get,remove,serverTimestamp} from "firebase/database";
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-formwheel",database:{host:"127.0.0.1",port:9000,rules:await readFile(new URL("../live-database.rules.json",import.meta.url),"utf8")}})});
beforeEach(async()=>env.clearDatabase());after(()=>env?.cleanup());
const db=(uid)=>env.authenticatedContext(uid,{firebase:{sign_in_provider:"anonymous"}}).database();
const code="ABCDEFGH",root="boardRooms/"+code,rt=(uid,suffix="")=>ref(db(uid),root+suffix);
const initial=(game,size)=>({version:1,game,size,hostUid:"host",guestUid:"",status:"waiting",createdAt:Date.now(),updatedAt:Date.now()});
const newm=[["ultra",27,{kind:"ultra",index:728}],["ultra-free",27,{kind:"ultra-free",index:728}],["checkers",8,{kind:"checkers",from:40,to:33}],["ttt",3,{kind:"ttt",index:4}],["connect4",7,{kind:"connect4",index:3}],["territory",5,{kind:"territory",index:1}],["dots16",4,{kind:"dots16",from:0,to:3}]];
async function setup(game,size){
 const d=initial(game,size);
 await assertSucceeds(set(rt("host"),d));
 await assertSucceeds(update(rt("guest"),{guestUid:"guest",status:"playing",updatedAt:d.updatedAt}));
 return d;
}
for(const [game,size,action] of newm)test(game+" valid online room / anonymous seat / sequenced native payload",async()=>{
 await assertFails(set(rt("host"),initial(game,size===8?7:8)));
 const d=await setup(game,size);
 await assertFails(update(rt("third"),{guestUid:"third"}));
 await assertFails(set(rt("third","/actions/0"),{...action,uid:"third",sequence:0}));
 await assertFails(set(rt("guest","/actions/1"),{...action,uid:"guest",sequence:1}));
 await assertFails(set(rt("host","/actions/0"),{...action,uid:"guest",sequence:0}));
 const other=newm.find(m=>m[0]!==game)[2];
 await assertFails(set(rt("host","/actions/0"),{...other,uid:"host",sequence:0}));
 await assertFails(set(rt("host","/actions/0"),{kind:"pass",uid:"host",sequence:0}));
 await assertSucceeds(set(rt("host","/actions/0"),{...action,uid:"host",sequence:0}));
 await assertFails(set(rt("guest","/actions/0"),{...action,uid:"guest",sequence:0}));
 const restored=(await get(rt("guest"))).val();assert.equal(restored.game,game);assert.equal(restored.size,size);assert.deepEqual(restored.actions[0]||restored.actions["0"],{...action,uid:"host",sequence:0});
});
test("checker integer diagonal shape rejects non-diagonal, off-board, light square, fractional, extra fields",async()=>{
 await setup("checkers",8);
 for(const a of [{from:40,to:32},{from:40,to:31},{from:-1,to:6},{from:40,to:64},{from:41,to:34},{from:40.5,to:33.5},{from:40,to:33,index:0},{from:40,to:33,promotion:"q"}]){
  await assertFails(set(rt("host","/actions/0"),{kind:"checkers",...a,uid:"host",sequence:0}));
 }
 // A double diagonal is a legal capture shape; client replay additionally checks enemy piece and forced captures.
 await assertSucceeds(set(rt("host","/actions/0"),{kind:"checkers",from:40,to:26,uid:"host",sequence:0}));
});
test("new indexed actions enforce integer bounds, no unused fields",async()=>{
 for(const [game,size,bound] of [["ultra",27,729],["ultra-free",27,729],["ttt",3,9],["connect4",7,7],["territory",5,25]]){
  await env.clearDatabase();await setup(game,size);
  for(const index of [-1,bound,1.5])await assertFails(set(rt("host","/actions/0"),{kind:game,index,uid:"host",sequence:0}));
  await assertFails(set(rt("host","/actions/0"),{kind:game,index:0,from:1,uid:"host",sequence:0}));
 }
});
test("old games still accept their native action but cannot write new-mode kinds",async()=>{
 for(const [game,size,action] of [["chess",8,{kind:"chess",from:100,to:68,promotion:""}],["go",9,{kind:"place",index:40}],["omok",15,{kind:"place",index:112}],["othello",8,{kind:"place",index:19}]]){
  await env.clearDatabase();await setup(game,size);
  await assertFails(set(rt("host","/actions/0"),{kind:"ttt",index:4,uid:"host",sequence:0}));
  await assertSucceeds(set(rt("host","/actions/0"),{...action,uid:"host",sequence:0}));
 }
});

test("dots16 enforces segment shape, actual first/second seat order and bounded action count",async()=>{
 await setup("dots16",4);
 const put=(uid,seq,a)=>set(rt(uid,"/actions/"+seq),{kind:"dots16",...a,uid,sequence:seq});
 for(const a of [{from:0,to:5},{from:2,to:4},{from:-1,to:3},{from:0,to:16},{from:1.5,to:1.5},{from:0,to:3,index:0},{from:0,to:3,promotion:"q"}])await assertFails(put("host",0,a));
 await assertFails(put("guest",0,{from:0,to:3}));
 await assertSucceeds(put("host",0,{from:0,to:3}));
 await assertFails(put("host",1,{from:4,to:4}));
 await assertSucceeds(put("guest",1,{from:4,to:4}));
 for(let i=2;i<16;i++)await assertSucceeds(put(i%2?"guest":"host",i,{from:i,to:i}));
 await assertFails(put("host",16,{from:2,to:2}));
});

test("ultra strict seat order and no mixed kind",async()=>{await setup("ultra",27);const p=(uid,seq,index)=>set(rt(uid,"/actions/"+seq),{kind:"ultra",uid,sequence:seq,index});await assertFails(p("guest",0,0));await assertSucceeds(p("host",0,728));await assertFails(p("host",1,0));await assertSucceeds(p("guest",1,0));await assertFails(p("host",2,729));});

test("ultra free isolates kind, strict seat order and immutable room mode",async()=>{await setup("ultra-free",27);const p=(uid,seq,index,kind="ultra-free")=>set(rt(uid,"/actions/"+seq),{kind,uid,sequence:seq,index});await assertFails(p("guest",0,0));await assertFails(p("host",0,0,"ultra"));await assertSucceeds(p("host",0,728));await assertFails(p("host",1,0));await assertSucceeds(p("guest",1,0));await assertFails(p("host",2,729));await assertFails(update(rt("host"),{game:"ultra"}));});
