// Synthetic fixture operations use the ACTUAL local Firebase RTDB emulator rules.
// REST transport avoids running SDK authentication or contacting any production host.
import test from 'node:test';
import assert from 'node:assert/strict';
const endpoint=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if(!endpoint||!/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(endpoint))throw Error('Only a local RTDB emulator is allowed');
const project=process.env.GCLOUD_PROJECT||'demo-formwheel';
if(!/^demo-[a-z0-9-]+$/.test(project))throw Error('Only a demo project allowed');
const ns=project+'-default-rtdb';
function jwt(uid){const t=Math.floor(Date.now()/1000),base=v=>Buffer.from(JSON.stringify(v)).toString('base64url');return base({alg:'none',typ:'JWT'})+'.'+base({sub:uid,user_id:uid,iat:t,exp:t+3600,aud:project,iss:'https://securetoken.google.com/'+project,firebase:{sign_in_provider:'anonymous',identities:{}}})+'.'}
const e={authenticatedContext:uid=>({database:()=>({uid})}),unauthenticatedContext:()=>({database:()=>({uid:null})})};
const ref=(db,path)=>({db,path}),child=(p,s)=>ref(p.db,p.path+'/'+s),serverTimestamp=()=>({'.sv':'timestamp'});
async function request(p,method='GET',value,extra={}){
 const u=new URL('http://'+endpoint+'/'+p.path+'.json');u.searchParams.set('ns',ns);
 if(p.db.uid)u.searchParams.set('auth',jwt(p.db.uid));
 const r=await fetch(u,{method,headers:{'Content-Type':'application/json',...extra},...(value===undefined?{}:{body:JSON.stringify(value)}),signal:AbortSignal.timeout(10000)});
 const raw=await r.text(),data=raw?JSON.parse(raw):null;
 if(!r.ok)throw Object.assign(Error(method+' '+p.path+' HTTP '+r.status+' '+raw.slice(0,200)),{status:r.status});
 return {val:()=>data,etag:r.headers.get('etag')};
}
const get=p=>request(p),set=(p,v)=>request(p,'PUT',v),update=(p,v)=>request(p,'PATCH',v),remove=p=>request(p,'DELETE');
async function runTransaction(p,fn){const old=await request(p,'GET',undefined,{'X-Firebase-ETag':'true'});const next=fn(old.val());if(next===undefined)return old;return request(p,'PUT',next,{'if-match':old.etag})}
const assertSucceeds=async p=>await p;
const assertFails=async p=>assert.rejects(p,e=>e.status===401||e.status===403);

test("Time V2 create, join, start, attack, leave and leaderboard ownership",async()=>{

 const h=e.authenticatedContext('host').database(),g=e.authenticatedContext('guest').database(),o=e.authenticatedContext('other').database(),u=e.unauthenticatedContext().database();
 const room='timeRooms/v2/123456',player={name:'Tester',lane:1,time:10,alive:true,ready:true,joinedAt:serverTimestamp()};
 await assertFails(set(ref(u,room),{}));
 await assertSucceeds(set(ref(h,room),{authVersion:2,meta:{status:'waiting',hostId:'host',createdAt:serverTimestamp()},players:{host:player},game:{status:'waiting'}}));
 await assertSucceeds(get(ref(g,room)));
 await assertFails(set(ref(g,room+'/players/fake'),player));
 await assertSucceeds(set(ref(g,room+'/players/guest'),player));
 await assertFails(update(ref(g,room+'/meta'),{hostId:'guest'}));
 await assertFails(update(ref(g,room+'/players/host'),{time:0}));
 await assertFails(set(ref(o,'timeRooms/123456'),{}));
 const startedAt=Date.now();
 await assertSucceeds(runTransaction(ref(h,room),d=>{if(!d)return null;d.meta={status:'playing',hostId:'host',startedAt};d.game={status:'playing',startedAt,roundSeed:1};return d;}));
 await assertFails(get(ref(o,room)));
 await assertFails(update(ref(h,room),{'players/guest/time':999}));
 await assertFails(update(ref(h,room+'/players/guest'),{time:999}));
 await assertFails(set(ref(o,room+'/players/other'),player));
 await assertSucceeds(update(ref(g,room+'/players/guest'),{lane:2,time:8}));
 await assertFails(set(ref(o,room+'/attacks/1'),{from:'guest',to:'host',at:serverTimestamp(),round:startedAt}));
 await assertSucceeds(set(ref(g,room+'/attacks/2'),{from:'guest',to:'host',at:serverTimestamp(),round:startedAt}));
 await assertFails(set(ref(g,room+'/attacks/2'),{from:'guest',to:'host',at:serverTimestamp(),round:startedAt}));
 await assertSucceeds(remove(ref(g,room+'/players/guest')));
 await assertSucceeds(update(ref(h,room),{meta:{status:'finished',hostId:'host',winnerName:'Tester',finishedAt:serverTimestamp()}}));
 const rank='timeLeaderboard/v2/host', record={name:'Tester',seconds:12,score:120,updatedAt:serverTimestamp()};
 await assertSucceeds(set(ref(h,rank),record)); await assertFails(set(ref(g,rank),{...record,seconds:15}));
 await assertFails(set(ref(h,rank),{...record,seconds:11})); await assertSucceeds(set(ref(h,rank),{...record,seconds:13}));await assertSucceeds(get(ref(g,'timeLeaderboard/v2')));
 console.log('PASS Time v2 two UID create/join/start/own update/attack/leave/end; deny outsider, impersonation, legacy mutation, leaderboard overwrite and lower score');

});

test("Dice Duel V2 room lifecycle, queue and own turn",async()=>{

const host=e.authenticatedContext('host').database(),guest=e.authenticatedContext('guest').database(),outsider=e.authenticatedContext('outsider').database(),anon=e.unauthenticatedContext().database();
const r=(db)=>ref(db,'diceDuel/v2/1234');
const d={status:'waiting',roundState:'waiting',roundWinner:0,hostId:'host',player1:{id:'host',nickname:'Host',score:0,connected:true},round:1,lastResult:'',lastRollEvent:'',lastRollPlayer:0};
await assertFails(set(r(anon),d));await assertSucceeds(get(r(host)));await assertSucceeds(set(r(host),d));await assertFails(set(r(outsider),d));
const queue=(db)=>ref(db,'formwheelMatchmaking/diceDuelV2/1234');
await assertSucceeds(set(queue(host),{ownerId:'host',createdAt:Date.now()}));await assertFails(set(queue(outsider),{ownerId:'host',createdAt:Date.now()}));await assertSucceeds(get(queue(guest)));await assertFails(update(queue(outsider),{createdAt:Date.now()}));await assertFails(remove(queue(guest)));
await assertFails(update(r(outsider),{'player2':{id:'guest',nickname:'Fake',score:0,connected:true}}));
await assertSucceeds(runTransaction(r(guest),x=>({...x,player2:{id:'guest',nickname:'Guest',score:0,connected:true}})));await assertFails(update(r(outsider),{'player2/nickname':'intruder'}));
await assertSucceeds(remove(queue(host)));
await assertSucceeds(update(r(host),{'player1/die':'ice'}));await assertSucceeds(update(r(guest),{'player2/die':'wind'}));
await assertFails(update(r(guest),{'player1/die':'flame'}));await assertFails(update(r(host),{'player2/id':'outsider'}));
await assertSucceeds(update(r(host),{status:'playing',roundState:'rolling'}));await assertFails(get(r(outsider)));await assertSucceeds(get(r(guest)));
await assertSucceeds(runTransaction(r(host),x=>({...x,dice1:4,roundResults:{1:4},lastRollEvent:'e1',lastRollPlayer:1,lastResult:'host rolls'})));
await assertFails(update(r(guest),{dice2:7,'roundResults/2':7,'player1/score':5,lastRollPlayer:2}));
await assertSucceeds(runTransaction(r(guest),x=>x===null?null:({...x,dice2:7,roundResults:{...x.roundResults,2:7},lastRollEvent:'e2',lastRollPlayer:2,lastResult:'guest rolls'})));
await assertFails(update(r(guest),{dice2:6,'roundResults/2':6}));
await assertSucceeds(update(r(host),{roundState:'resolving',roundWinner:2,'player2/score':1}));await assertSucceeds(update(r(guest),{'player2/connected':false}));await assertFails(remove(r(host)));
console.log('all auth/room/queue/ownership tests passed');

});

test("Wheel Battle V2 guest lobby, score transaction, disconnect and finish",async()=>{
const root=(uid)=>ref(e.authenticatedContext(uid).database(),'wheelBattleV2/1234');
const h=root('host'),g=root('guest'),x=root('intruder');
const initial={meta:{hostId:'host',timeLimit:10},state:{phase:'lobby',round:-1},players:{host:{name:'Host',role:'host',score:0,online:true}}};

 await assertFails(set(x,initial));await assertSucceeds(set(h,initial));await assertSucceeds(get(g));
 await assertSucceeds(runTransaction(g,d=>{if(d===null)return null;d.meta.guestId='guest';d.players.guest={name:'Guest',role:'player',score:0,online:true};return d}));
 const round={phase:'round',round:0,host:{done:false},guest:{done:false}};
 await assertFails(set(child(g,'state'),round));await assertSucceeds(set(child(h,'state'),round));
 await assertFails(get(x));await assertFails(set(child(x,'players/host/score'),99));
 await assertFails(update(child(g,'state/host'),{result:0}));await assertSucceeds(update(child(g,'state/guest'),{result:2}));
 await assertSucceeds(update(child(h,'state/host'),{result:0}));
 await assertFails(runTransaction(h,d=>{if(d===null)return null;d.players.host.score=100;d.state.host={result:0,event:'+10',answer:-1,quizCorrect:false,done:true};return d}));
 await assertSucceeds(runTransaction(h,d=>{if(d===null)return null;d.players.host.score=10;d.state.host={result:0,event:'+10',answer:-1,quizCorrect:false,done:true};return d}));
 await assertFails(runTransaction(g,d=>{if(d===null)return null;d.players.guest.score=10;d.state.guest={result:2,event:'QUIZ',answer:0,quizCorrect:true,done:true};return d}));
 await assertSucceeds(runTransaction(g,d=>{if(d===null)return null;d.players.guest.score=10;d.state.guest={result:2,event:'QUIZ',answer:1,quizCorrect:true,done:true};return d}));
 await assertFails(set(child(g,'state'),{...round,round:1}));await assertSucceeds(set(child(h,'state'),{...round,round:1}));
 await assertFails(remove(child(g,'players/host')));await assertSucceeds(set(child(g,'players/guest/online'),false));
 await assertSucceeds(update(child(h,'state'),{phase:'final',endReason:'disconnect'}));
 console.log('PASS wheel 20 cases');

});

// Fixture generated from actual Piano makePlayer()/initialState()/DEFAULT_SETTINGS.
test('Piano V2 host/guest create, join, presence, turn and disconnect permissions',async()=>{
const fixture={"phase":"lobby","hostId":"host1","current":0,"drawn":null,"itemQueue":[],"players":[{"id":"host1","name":"Host","items":{"sharp":0,"flat":0,"reroll":0,"shield":0,"again":0},"lastSemi":-1,"pieces":[{"pos":0,"done":false},{"pos":0,"done":false},{"pos":0,"done":false},{"pos":0,"done":false}]}],"winner":null,"settings":{"pieces":4,"octaves":4,"cardRange":"natural","collisionBack":1,"passReward":1,"itemLimit":0,"shieldMode":"ask","houseRules":"","goal":0,"rules":{"safeDo":false,"semitoneBonus":false,"hitReward":false,"sameNoteAgain":false,"exactFinish":false,"doLandingBonus":false,"collisionSteal":false,"sharpAgain":false,"doublePass":false},"itemsOn":{"sharp":true,"flat":true,"reroll":false,"shield":false,"again":false},"itemsStart":{"sharp":0,"flat":0,"reroll":0,"shield":0,"again":0}},"logs":["Host이 방을 만들었습니다."],"authVersion":2},guest={"id":"guest1","name":"Guest","items":{"sharp":0,"flat":0,"reroll":0,"shield":0,"again":0},"lastSemi":-1,"pieces":[{"pos":0,"done":false},{"pos":0,"done":false},{"pos":0,"done":false},{"pos":0,"done":false}]};
let n=0;const pass=async(p)=>{await assertSucceeds(p);n++};const fail=async(p)=>{await assertFails(p);n++};

 const H=e.authenticatedContext('host1').database(),G=e.authenticatedContext('guest1').database(),O=e.authenticatedContext('outer1').database(),U=e.unauthenticatedContext().database();
 const root='pianoRooms/9821';
 await fail(get(ref(U,root)));await fail(set(ref(U,root),fixture));await fail(set(ref(O,'pianoRooms/9822'),fixture));await fail(get(ref(H,'pianoRooms')));
 await pass(get(ref(H,root)));await pass(runTransaction(ref(H,root),cur=>cur===null?fixture:undefined,{applyLocally:false}));
 await pass(get(ref(G,root)));await fail(set(ref(G,root+'/players/1'),({...guest,id:'outer1',name:'Wrong'})));await pass(runTransaction(ref(G,root+'/players/1'),cur=>cur===null?guest:undefined,{applyLocally:false}));
 await fail(set(ref(O,root+'/players/3'),({...guest,id:'outer1',name:'Gap'})));await fail(set(ref(G,root+'/players/2'),guest));
 await pass(set(ref(H,root+'/presence/host1'),true));await pass(set(ref(G,root+'/presence/guest1'),true));await fail(set(ref(G,root+'/presence/host1'),false));
 await fail(set(ref(G,root+'/phase'),'game'));
 await pass(runTransaction(ref(H,root),cur=>({...cur,phase:'game'})));
 await fail(get(ref(O,root)));await pass(get(ref(G,root)));
 await fail(set(ref(G,root+'/drawn'),{name:'도',semi:0}));await pass(set(ref(H,root+'/drawn'),{name:'도',semi:0}));
 await fail(set(ref(H,root+'/settings/pieces'),5));await fail(set(ref(O,root+'/presence/outer1'),true));
 await pass(set(ref(G,root+'/presence/guest1'),false));await pass(set(ref(G,root+'/presence/guest1'),true));
 await fail(set(ref(H,root),null));
 console.log('PIANO PASS',n,'actual client payload create/join/start/draw + negative security probes');

});
