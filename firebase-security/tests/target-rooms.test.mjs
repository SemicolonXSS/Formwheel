import {readFile} from 'node:fs/promises';
import {after,before,test} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {get,ref,set,update,remove,onDisconnect,runTransaction,serverTimestamp} from 'firebase/database';
import assert from 'node:assert/strict';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../database.rules.json',import.meta.url),'utf8')}});});
after(()=>env?.cleanup());
const db=uid=>env.authenticatedContext(uid).database();

test('Territory seat ownership, turn orders, host resolve and reconnect',async()=>{
 const h=db('host'),g=db('guest'),o=db('other'),p='territoryRooms/ABC234';
 const at=(x,s='')=>ref(x,p+s);
 const player=(uid,clientId)=>({uid,clientId});
 const data={host:'host',hostClient:'host-device',created:Date.now(),started:false,players:{0:player('host','host-device')},config:{players:2,rounds:20,difficulty:'normal',maptype:'classic'}};
 await assertFails(set(at(g),data));
 for(const [kind,key] of [['quick','territory012345'],['friend','123987']]){
  const path='formwheelV2/matchmaking/'+kind+'/'+key;
  const now=Date.now();
  await assertSucceeds(set(ref(h,path),{owner:'host-tab',ownerUid:'host',status:'waiting',createdAt:now,updatedAt:now}));
  await assertSucceeds(update(ref(g,path),{guest:'guest-tab',guestUid:'guest',status:'matched',game:'territory'}));
 }
 await assertSucceeds(set(at(h),data));
 for(const [kind,key] of [['quick','territory012345'],['friend','123987']]){
  const path='formwheelV2/matchmaking/'+kind+'/'+key;
  await assertSucceeds(update(ref(h,path),{gameRoom:'ABC234',gameReadyAt:Date.now()}));
  assert.equal((await get(ref(g,path+'/gameRoom'))).val(),'ABC234');
 }
 await assertFails(set(at(g,'/players/2'),player('guest','guest-device')));
 await assertSucceeds(set(at(g,'/players/1'),player('guest','guest-device')));
 await assertFails(set(at(o,'/players/1'),player('other','other-device')));
 const state={turn:1,phase:'choosing',cells:[{owner:-1,wall:false}],bases:[0,1],n:2};
 await assertFails(update(at(g),{started:true,state}));
 await assertSucceeds(update(at(h),{started:true,state}));
 await assertFails(set(at(g,'/orders/0'),{p:0,a:'expand',i:1,turn:1}));
 await assertFails(set(at(g,'/orders/1'),{p:1,a:'defend',i:1,turn:2}));
 await assertSucceeds(set(at(g,'/orders/1'),{p:1,a:'defend',i:1,turn:1}));
 await assertFails(set(at(g,'/orders/1'),{p:1,a:'attack',i:2,turn:1}));
 await assertSucceeds(update(at(h),{state:{...state,turn:2},orders:null}));
 assert.equal((await get(at(db('guest'),'/state/turn'))).val(),2);
 await assertFails(remove(at(o)));
 await assertSucceeds(set(at(h,'/state/phase'),'finished'));
 await assertSucceeds(remove(at(h)));
});

test('Clicker Battle has two seats, isolated scores, rejoin and guest exit',async()=>{
 const h=db('host'),g=db('guest'),o=db('other'),p='formwheelBattles/clicker/ABC234';
 const at=(x,s='')=>ref(x,p+s);
 const player=(uid,name)=>({uid,name,score:0});
 const start={host:'host-tab',hostUid:'host',phase:'waiting',createdAt:Date.now(),players:{'host-tab':player('host','Host')}};
 await assertFails(set(at(g),start));
 await assertSucceeds(set(at(h),start));
 await assertFails(get(ref(o,'formwheelBattles/clicker')));
 await assertFails(update(at(g),{guest:'guest-tab','players/guest-tab':player('other','Guest')}));
 await assertSucceeds(update(at(g),{guest:'guest-tab','players/guest-tab':player('guest','Guest')}));
 await assertFails(update(at(o),{guest:'other-tab','players/other-tab':player('other','Other')}));
 await assertFails(update(at(g),{phase:'playing',startedAt:serverTimestamp()}));
 await assertSucceeds(update(at(h),{phase:'playing',startedAt:serverTimestamp()}));
 await assertFails(set(at(g,'/players/host-tab/score'),8));
 await assertFails(set(at(h,'/players/guest-tab/score'),100));
 await assertSucceeds(set(at(g,'/players/guest-tab/score'),8));
 await assertFails(set(at(g,'/players/guest-tab/score'),4));
 assert.equal((await get(at(db('guest'),'/players/guest-tab/score'))).val(),8);
 await assertSucceeds(update(at(g),{guest:null,'players/guest-tab':null,phase:'finished'}));
 await assertFails(remove(at(o)));
 await assertSucceeds(remove(at(h)));
});

for(const path of ['battle/1234','rooms/ABC234','gcrown/rooms/1234','timeRooms/ABC234','bombRooms/ABC234','formwheelBattles/marble/ABC234']){
 test('Legacy writes remain denied at '+path,async()=>{
  const target=ref(db('host'),path);
  await assertFails(get(target));
  await assertFails(set(target,{host:'host',status:'waiting'}));
 });
}

test('Casino Battle has two seats, isolated scores, rejoin and guest exit',async()=>{
 const h=db('host'),g=db('guest'),o=db('other'),p='formwheelBattles/casino/ABC234';
 const at=(x,s='')=>ref(x,p+s);
 const player=(uid,name)=>({uid,name,score:0});
 const start={host:'host-tab',hostUid:'host',phase:'waiting',createdAt:Date.now(),players:{'host-tab':player('host','Host')}};
 await assertFails(set(at(g),start));
 await assertSucceeds(set(at(h),start));
 await assertFails(get(ref(o,'formwheelBattles/casino')));
 await assertFails(update(at(g),{guest:'guest-tab','players/guest-tab':player('other','Guest')}));
 await assertSucceeds(update(at(g),{guest:'guest-tab','players/guest-tab':player('guest','Guest')}));
 await assertFails(update(at(o),{guest:'other-tab','players/other-tab':player('other','Other')}));
 await assertFails(update(at(g),{phase:'playing',startedAt:serverTimestamp()}));
 await assertSucceeds(update(at(h),{phase:'playing',startedAt:serverTimestamp()}));
 await assertFails(set(at(g,'/players/host-tab/score'),8));
 await assertFails(set(at(h,'/players/guest-tab/score'),100));
 await assertSucceeds(set(at(g,'/players/guest-tab/score'),8));
 await assertFails(set(at(g,'/players/guest-tab/score'),4));
 assert.equal((await get(at(db('guest'),'/players/guest-tab/score'))).val(),8);
 await assertSucceeds(update(at(g),{guest:null,'players/guest-tab':null,phase:'finished'}));
 await assertFails(remove(at(o)));
 await assertSucceeds(remove(at(h)));
});

test('Music Battle has two seats, isolated scores, rejoin and guest exit',async()=>{
 const h=db('host'),g=db('guest'),o=db('other'),p='formwheelBattles/music/ABC234';
 const at=(x,s='')=>ref(x,p+s);
 const player=(uid,name)=>({uid,name,score:0});
 const start={host:'host-tab',hostUid:'host',phase:'waiting',createdAt:Date.now(),players:{'host-tab':player('host','Host')}};
 await assertFails(set(at(g),start));
 await assertSucceeds(set(at(h),start));
 await assertFails(get(ref(o,'formwheelBattles/music')));
 await assertFails(update(at(g),{guest:'guest-tab','players/guest-tab':player('other','Guest')}));
 await assertSucceeds(update(at(g),{guest:'guest-tab','players/guest-tab':player('guest','Guest')}));
 await assertFails(update(at(o),{guest:'other-tab','players/other-tab':player('other','Other')}));
 await assertFails(update(at(g),{phase:'playing',startedAt:serverTimestamp()}));
 await assertSucceeds(update(at(h),{phase:'playing',startedAt:serverTimestamp()}));
 await assertFails(set(at(g,'/players/host-tab/score'),8));
 await assertFails(set(at(h,'/players/guest-tab/score'),100));
 await assertSucceeds(set(at(g,'/players/guest-tab/score'),8));
 await assertFails(set(at(g,'/players/guest-tab/score'),4));
 assert.equal((await get(at(db('guest'),'/players/guest-tab/score'))).val(),8);
 await assertSucceeds(update(at(g),{guest:null,'players/guest-tab':null,phase:'finished'}));
 await assertFails(remove(at(o)));
 await assertSucceeds(remove(at(h)));
});

test('Quiz Battle has two seats, isolated scores, rejoin and guest exit',async()=>{
 const h=db('host'),g=db('guest'),o=db('other'),p='formwheelBattles/quiz/ABC234';
 const at=(x,s='')=>ref(x,p+s);
 const player=(uid,name)=>({uid,name,score:0});
 const start={host:'host-tab',hostUid:'host',phase:'waiting',createdAt:Date.now(),players:{'host-tab':player('host','Host')}};
 await assertFails(set(at(g),start));
 await assertSucceeds(set(at(h),start));
 await assertFails(get(ref(o,'formwheelBattles/quiz')));
 await assertFails(update(at(g),{guest:'guest-tab','players/guest-tab':player('other','Guest')}));
 await assertSucceeds(update(at(g),{guest:'guest-tab','players/guest-tab':player('guest','Guest')}));
 await assertFails(update(at(o),{guest:'other-tab','players/other-tab':player('other','Other')}));
 await assertFails(update(at(g),{phase:'playing',startedAt:serverTimestamp()}));
 await assertSucceeds(update(at(h),{phase:'playing',startedAt:serverTimestamp()}));
 await assertFails(set(at(g,'/players/host-tab/score'),8));
 await assertFails(set(at(h,'/players/guest-tab/score'),100));
 await assertSucceeds(set(at(g,'/players/guest-tab/score'),8));
 await assertFails(set(at(g,'/players/guest-tab/score'),4));
 assert.equal((await get(at(db('guest'),'/players/guest-tab/score'))).val(),8);
 await assertSucceeds(update(at(g),{guest:null,'players/guest-tab':null,phase:'finished'}));
 await assertFails(remove(at(o)));
 await assertSucceeds(remove(at(h)));
});

// Hub online recovery fixtures. Each room uses an isolated path.
{
const stamp=serverTimestamp;

test('TWO creation, membership, Korean alternating turns and validation',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const p='twoRooms/734518/';
 await set(ref(h,p+'meta'),{ownerUid:'alpha',createdAt:stamp()});
 await set(ref(h,p+'members/alpha'),true);
 await assertFails(get(ref(o,p)));
 await set(ref(g,p+'members/beta'),true);
 await get(ref(g,p));
 const send=(db,uid,seq,text)=>update(ref(db,p+'state'),{seq,lastUid:uid,['messages/'+seq]:{uid,text,at:stamp()}});
 await send(h,'alpha',1,'수박');
 await assertFails(send(h,'alpha',2,'사과'));
 await assertFails(send(g,'beta',2,'사 '));
 await assertFails(send(g,'beta',2,'우유병'));
 await assertFails(send(g,'beta',2,'사\t'));
 await assertFails(send(g,'beta',2,'사\n'));
 await send(g,'beta',2,'사과');
 await send(h,'alpha',3,'tr');
 await remove(ref(g,p+'members/beta'));
 await assertFails(get(ref(g,p)));
});
test('Pulse progress, owner isolation and cleanup',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const p='pulseRooms/ABCDEF0123/';
 await set(ref(h,p+'meta'),{host:'alpha',level:'11',createdAt:stamp()});
 await get(ref(g,p+'meta'));
 const a=ref(g,p+'players/beta');
 await onDisconnect(a).remove();
 await set(a,{progress:0,state:'idle',updatedAt:stamp()});
 await get(ref(g,p+'players'));
 await assertFails(get(ref(o,p+'players')));
 await set(a,{progress:52,state:'play',updatedAt:stamp()});
 await assertFails(set(a,{progress:101,state:'play',updatedAt:stamp()}));
 await assertFails(remove(ref(o,p+'players/beta')));
 await remove(a);
});
test('Scribble capacity, host transitions, single submissions and reset',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const p='scribbleRooms/AB12CD',a=ref(h,p),b=ref(g,p);
 const player={name:'one',joined:Date.now()};
 await set(a,{host:'alpha',created:Date.now(),status:'lobby',round:0,size:1,seconds:60,players:{alpha:player}});
 await get(b);
 await assertFails(update(b,{'players/beta':player,size:8}));
 await update(b,{'players/beta':player,size:2});
 await assertFails(update(b,{status:'playing',round:0,deadline:Date.now()+60000}));
 await update(a,{status:'playing',round:0,deadline:Date.now()+60000});
 await assertFails(get(ref(o,p)));
 const t=ref(g,p+'/turns/0/beta'),answer={type:'text',value:'사과',at:Date.now()};
 await runTransaction(t,x=>x||answer);
 await assertFails(set(t,{...answer,value:'changed'}));
 await update(a,{round:1,deadline:Date.now()+60000});
 await set(ref(h,p+'/turns/1/alpha'),{type:'image',value:'data:image/jpeg;base64,AAAA',at:Date.now()});
 await update(a,{round:2,status:'done'});
 await update(a,{status:'lobby',round:0,turns:null,deadline:null});
});
test('Button lobby, role isolation, round and results',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const p='buttonRooms/5729',a=ref(h,p),b=ref(g,p),player={name:'one',joinedAt:Date.now(),score:0};
 await runTransaction(a,x=>x?undefined:{status:'lobby',host:'alpha',createdAt:Date.now(),players:{alpha:player}});
 await assertFails(get(ref(o,p)));
 await set(ref(g,p+'/players/beta'),player);
 await get(b);
 const start={status:'playing',round:1,startedAt:Date.now()};
 await assertFails(update(b,start));await update(a,start);
 await update(ref(h,p+'/roundData'),{round:1,rule:'late',text:'press',startedAt:Date.now(),spawnX:12,spawnY:20,secondX:6,secondY:11});
 const ans={name:'one',pressed:true,correct:true,time:2.5,points:120,at:Date.now()};
 await update(ref(g,p+'/answers/1/beta'),ans);
 await assertFails(update(ref(g,p+'/answers/1/beta'),{points:150}));
 await update(a,{round:2,roundData:null});
 await update(a,{status:'result',results:{beta:{name:'one',score:120}}});
 await remove(ref(g,p+'/players/beta'));
});
test('Check shared stages are admin-only and bounded',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const r=ref(env.authenticatedContext('producer',{producer:true}).database(),'formwheelChecklist');
 await set(r,{__verified:true,'게임::1':true});
 await update(r,{'__stages/게임::1':4});
 await assertFails(update(r,{'__stages/게임::1':5}));
 await assertFails(get(ref(g,'formwheelChecklist')));
});
test('Whiteboard presence starts and ends with same user',async()=>{
 const [h,g,o]=['alpha','beta','outside'].map(db);
 const p='whiteboardRooms/ABC234/';
 await set(ref(h,p+'meta'),{owner:'alpha',createdAt:Date.now()});
 const a=ref(g,p+'presence/beta');
 await onDisconnect(a).remove();await set(a,{name:'two',joinedAt:stamp()});
 await assertFails(remove(ref(h,p+'presence/beta')));
 await remove(a);
});
}
