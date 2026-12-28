import assert from 'node:assert/strict';
import {before, after, test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {get, ref, set, update, push, runTransaction, query, orderByChild, limitToLast} from 'firebase/database';
let env;
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST,projectId=process.env.GCLOUD_PROJECT||'demo-blitz';
if(!/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(host||'')||!projectId.startsWith('demo-'))throw Error('Only isolated emulator tests are allowed');
const fake=(email,provider='google')=>({email,email_verified:provider==='google',firebase:{sign_in_provider:provider}});
const path=(section,uid)=>'blitzCasino/'+section+'/'+uid;
const db=(uid,provider='google')=>env.authenticatedContext(uid,fake(uid+'@example.test',provider)).database();
const wallet={balance:200,streak:1,lastLoginDate:'2026-12-28',createdAt:1798416000000,updatedAt:1798416000000};
const profile={nickname:'',xp:0,level:1,totalGames:0,wins:0,losses:0,totalWon:0,totalLost:0,bestBalance:0,maxStreak:0,vault:0,tickets:0,updatedAt:1798416000000};
const history={game:'slot',result:'test',delta:0,bet:100,balanceAfter:200,createdAt:1798416000000};
before(async()=>{const [hostname,port]=host.split(':');env=await initializeTestEnvironment({projectId,database:{host:hostname,port:Number(port),rules:await readFile('database.rules.json','utf8')}});});
after(()=>env?.cleanup());
test('own existing Google and legacy email accounts can load/write private wallet using same UID; existing fields persist',async()=>{
 const google=db('blitz-google'),legacy=db('blitz-legacy','password');
 for (const [d,id] of [[google,'blitz-google'],[legacy,'blitz-legacy']]){
  const a=ref(d,path('accounts',id));
  await assertSucceeds(get(a));
  await assertSucceeds(runTransaction(a,current=>current||wallet,{applyLocally:false}));
  assert.deepEqual((await get(a)).val(),wallet);
  const before=(await get(a)).val();
  await assertSucceeds(runTransaction(a,current=>current?({...current,updatedAt:current.updatedAt+1}):wallet,{applyLocally:false}));
  assert.equal((await get(a)).val().balance,before.balance);
  await assertSucceeds(set(ref(d,path('profiles',id)),profile));
 }
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path('accounts','blitz-old')),{...wallet,email:'old@example.test',balance:1234,legacyFlag:true}));
 const old=db('blitz-old','password'),a=ref(old,path('accounts','blitz-old'));
 await assertSucceeds(runTransaction(a,current=>current?({...current,updatedAt:current.updatedAt+1}):wallet,{applyLocally:false}));
 const restored=(await get(a)).val();assert.equal(restored.email,'old@example.test');assert.equal(restored.balance,1234);assert.equal(restored.legacyFlag,true);
 await assertFails(update(a,{email:'other@example.test'}));
});
test('public or anonymous guests, banned users and other UIDs cannot read or write private Blitz records',async()=>{
 const owner=db('blitz-google'),other=db('blitz-other'),anon=db('blitz-google','anonymous'),guest=env.unauthenticatedContext().database();
 const noEmail=env.authenticatedContext('blitz-google',{firebase:{sign_in_provider:'google'}}).database();
 for(const d of [other,anon,guest,noEmail]){
  for(const section of ['accounts','profiles','history']){
   const r=ref(d,path(section,'blitz-google'));
   await assertFails(get(r));await assertFails(set(r,section==='accounts'?wallet:profile));
  }
 }
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),'formwheelV2/bans/blitz-banned'),true));
 const banned=db('blitz-banned');
 await assertFails(get(ref(banned,path('accounts','blitz-banned'))));await assertFails(set(ref(banned,path('accounts','blitz-banned')),wallet));
 for(const p of ['blitzCasino','blitzCasino/accounts','blitzCasino/profiles','blitzCasino/history','blitzCasino/leaderboard','blitzCasino/leaderboard/blitz-google','formwheelI/blitzAccounts/blitz-google']){
  await assertFails(get(ref(owner,p)));await assertFails(set(ref(owner,p),wallet));
 }
 await assertFails(set(ref(owner,'formwheelI/blitzLeaderboard/blitz-google'),{balance:1000}));
});
test('wallet/profile inputs are bounded, deletions denied, history append-only and owner query works',async()=>{
 const owner=db('blitz-google'),a=ref(owner,path('accounts','blitz-google')),p=ref(owner,path('profiles','blitz-google'));
 for(const patch of [{balance:-1},{balance:1.25},{balance:9007199254740992},{email:'new@example.test'},{unknown:'new'},{createdAt:0}])await assertFails(update(a,patch));
 await assertFails(set(a,null));await assertFails(set(p,null));
 await assertFails(update(p,{nickname:'X'.repeat(13)}));
 await assertFails(update(p,{xp:-5}));
 await assertSucceeds(update(p,{nickname:'LegacyPlayer',xp:10,achievements:{firstGame:1798416000000}}));
 const items=ref(owner,path('history','blitz-google'));
 const child=push(items);
 await assertSucceeds(set(child,history));
 await assertSucceeds(get(query(items,orderByChild('createdAt'),limitToLast(50))));
 await assertFails(set(child,{...history,result:'changed'}));await assertFails(set(child,null));
 await assertFails(set(push(items),{...history,game:'wrong'}));
 await assertFails(set(push(items),{...history,privateContact:'no'}));
});
