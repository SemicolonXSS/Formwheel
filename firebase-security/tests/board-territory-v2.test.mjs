import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test,before,after,beforeEach} from "node:test";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,set,update,get} from "firebase/database";
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../live-database.rules.json',import.meta.url),'utf8')}})});
beforeEach(()=>env.clearDatabase());after(()=>env?.cleanup());
const db=uid=>env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous'}}).database(),path="boardRooms/ABCD2345",r=(uid,suffix="")=>ref(db(uid),path+suffix);
const room=(game,version,size)=>({game,version,size,hostUid:'h',guestUid:'',status:'waiting',createdAt:Date.now(),updatedAt:Date.now()});
test('v2 only for Territory, immutable version at join and afterward, action shape unchanged',async()=>{
 for(const [g,size] of [['chess',8],['go',9],['omok',15],['othello',8],['checkers',8],['ttt',3],['connect4',7]])await assertFails(set(r('h'),room(g,2,size)));
 await assertFails(set(r('h'),room('territory',3,5)));const legacy=room('territory',1,5);await assertSucceeds(set(r('h'),legacy));await assertFails(update(r('g'),{version:2,guestUid:'g',status:'playing',updatedAt:legacy.updatedAt}));await assertSucceeds(update(r('g'),{guestUid:'g',status:'playing',updatedAt:legacy.updatedAt}));assert.equal((await get(r('g'))).val().version,1);await assertFails(set(r("h","/actions/0"),{kind:"territory",index:1,uid:"h",sequence:0,ruleVersion:2}));await assertSucceeds(set(r("h","/actions/0"),{kind:"territory",index:1,uid:"h",sequence:0}));
 await env.clearDatabase();const fresh=room('territory',2,5);await assertSucceeds(set(r('h'),fresh));await assertFails(update(r('g'),{version:1,guestUid:'g',status:'playing',updatedAt:fresh.updatedAt}));await assertSucceeds(update(r('g'),{guestUid:'g',status:'playing',updatedAt:fresh.updatedAt}));await assertFails(update(r('h'),{version:1}));await assertFails(set(r('h','/actions/0'),{kind:'territory',index:25,uid:'h',sequence:0}));await assertFails(set(r("h","/actions/0"),{kind:"territory",index:1,uid:"h",sequence:0}));await assertSucceeds(set(r("h","/actions/0"),{kind:"territory",index:1,uid:"h",sequence:0,ruleVersion:2}));assert.equal((await get(r('g'))).val().version,2);
});
