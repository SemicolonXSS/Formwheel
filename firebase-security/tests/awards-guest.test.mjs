import {readFile} from 'node:fs/promises';
import {after, test} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,signInAnonymously,signInWithCredential,linkWithCredential,GoogleAuthProvider} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,get,ref,set,remove,update,serverTimestamp,goOffline} from 'firebase/database';
import {candidates,START,END,tally} from '../../assets/awards-2026-model.mjs';
const projectId='demo-formwheel';
const base='formwheelV2/awards/2026';
const readJSON=async url=>JSON.parse(await readFile(url,'utf8'));
const fragment=await readJSON(new URL('../awards-2026.rules.proposal.json',import.meta.url));
const original=await readJSON(process.env.AWARDS_FULL_RULES || new URL('../database.rules.json',import.meta.url));
if(process.env.AWARDS_FULL_RULES)assert.deepEqual(original.rules.formwheelV2.awards,fragment);
original.rules.formwheelV2.awards=fragment;
const write=fragment['2026'].ballots.$uid['.write'];
assert(write.includes('now >= '+START+' && now < '+END));
assert.equal(candidates.length,84);
assert.equal(new Set(candidates.map(p=>p.id)).size,84);
assert.deepEqual(Object.keys(fragment['2026'].results.counts).filter(x=>!x.startsWith('.')&&!x.startsWith('$')).sort(),candidates.map(p=>p.id).sort());
let env;const apps=[],databases=[];
after(async()=>{for(const d of databases)goOffline(d);await Promise.all(apps.map(deleteApp));await env?.cleanup()});
async function loadWindow(start,end){
 // Shift only the two literal campaign timestamps, in the AWARDS branch, for
 // deterministic before/open/closed server-clock checks in CI after the event.
 const full=structuredClone(original);
 full.rules.formwheelV2.awards=JSON.parse(JSON.stringify(fragment).replaceAll(String(START),String(start)).replaceAll(String(END),String(end)));
 await env?.cleanup();
 env=await initializeTestEnvironment({projectId,database:{host:'127.0.0.1',port:9000,rules:JSON.stringify(full)}});
}
function db(uid,provider='google.com',claims={}){
 return env.authenticatedContext(uid,{firebase:{sign_in_provider:provider},...claims}).database();
}
function client(name){
 const app=initializeApp({apiKey:'demo-key',projectId,authDomain:projectId+'.firebaseapp.com',databaseURL:'https://'+projectId+'.firebaseio.com'},name);
 apps.push(app);
 const auth=getAuth(app);connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 const database=getDatabase(app);connectDatabaseEmulator(database,'127.0.0.1',9000);databases.push(database);
 return {auth,database};
}
const at=(d,p)=>ref(d,base+'/'+p);
const ballot=(d,uid)=>at(d,'ballots/'+uid);
const google=sub=>GoogleAuthProvider.credential(JSON.stringify({sub,email:sub+'@example.test',email_verified:true}));
test('real Auth emulator: member, anonymous vote, same UID link, existing credential conflict; full RTDB ownership and deadlines',async(t)=>{
 const now=Date.now();
 await loadWindow(now>=START&&now<END?START:now-3600000,now>=START&&now<END?END:now+3600000);
 await env.clearDatabase();
 const member=client('member'),guest=client('guest'),guestConflict=client('guest-conflict');
 const mid=(await signInWithCredential(member.auth,google('existing'))).user.uid;
 const gid=(await signInAnonymously(guest.auth)).user.uid;
 const cid=(await signInAnonymously(guestConflict.auth)).user.uid;
 assert.notEqual(mid,gid);
 await t.test('member and guest write own ballot; no anonymous unauthenticated read/write',async()=>{
  await assertSucceeds(set(ballot(member.database,mid),'parking'));
  await assertSucceeds(set(ballot(guest.database,gid),'piano'));
  await assertSucceeds(set(ballot(guestConflict.database,cid),'nexus'));
  const anonymous=env.unauthenticatedContext().database();
  await assertFails(set(ballot(anonymous,'fake'),'parking'));
  await assertFails(get(ballot(anonymous,mid)));
 });
 await t.test('reconnect, change, one record per UID, forbidden candidates, deletion and multi-path injection',async()=>{
  assert.equal((await assertSucceeds(get(ballot(db(gid,'anonymous'),gid)))).val(),'piano');
  await assertSucceeds(set(ballot(guest.database,gid),'loop'));
  await assertSucceeds(set(ballot(guest.database,gid),'loop'));
  assert.equal((await get(ballot(guest.database,gid))).val(),'loop');
  await assertFails(set(ballot(guest.database,gid),'not-a-candidate'));
  await assertFails(set(ballot(guest.database,gid),{candidate:'loop'}));
  await assertFails(remove(ballot(member.database,mid)));
  await assertFails(set(ballot(guest.database,mid),'loop'));
  await assertFails(update(at(guest.database,'ballots'),{[mid]:'loop',[gid]:'piano'}));
  assert.equal((await get(ballot(member.database,mid))).val(),'parking');
 });
 await t.test('unexpected users, totals pre-close, admin pre-close and banned users denied',async()=>{
  const admin=db('admin','google.com',{admin:true}), anonAdmin=db('anon-admin','anonymous',{producer:true});
  for(const d of [guest.database,member.database,admin,anonAdmin,env.unauthenticatedContext().database()]){
   await assertFails(get(at(d,'ballots')));
   await assertFails(get(at(d,'results')));
   await assertFails(set(at(d,'results'),{publishedAt:serverTimestamp(),counts:tally({})}));
  }
  await assertFails(get(ballot(member.database,gid)));
  await env.withSecurityRulesDisabled(async ctx=>set(ref(ctx.database(),'formwheelV2/bans/banned'),true));
  await assertFails(set(ballot(db('banned'),'banned'),'parking'));
 });
 await t.test('new Google provider keeps original UID and ballot; existing-account credential conflict leaves both ballots intact',async()=>{
  const linked=await linkWithCredential(guest.auth.currentUser,google('new-guest'));
  assert.equal(linked.user.uid,gid);assert.equal(linked.user.isAnonymous,false);
  await linked.user.getIdToken(true);
  assert.equal((await get(ballot(guest.database,gid))).val(),'loop');
  await assertSucceeds(set(ballot(guest.database,gid),'paint'));
  await assert.rejects(linkWithCredential(guestConflict.auth.currentUser,google('existing')),e=>e.code==='auth/credential-already-in-use'||e.code==='auth/email-already-in-use');
  assert.equal(guestConflict.auth.currentUser.uid,cid);
  assert.equal((await get(ballot(guestConflict.database,cid))).val(),'nexus');
  assert.equal((await get(ballot(member.database,mid))).val(),'parking');
  await env.withSecurityRulesDisabled(async ctx=>{
   const records=(await get(at(ctx.database(),'ballots'))).val();
   assert.deepEqual(records,{[mid]:'parking',[gid]:'paint',[cid]:'nexus'});
  });
 });
 await t.test('before start and after close server denies writes independently of client clock',async()=>{
  await loadWindow(now+3600000,now+7200000);
  await assertFails(set(ballot(db(mid),mid),'piano'));
  await assertFails(set(ballot(db('new','anonymous'),'new'),'piano'));
  await loadWindow(now-7200000,now-3600000);
  await assertFails(set(ballot(db(mid),mid),'piano'));
  await assertFails(set(ballot(db('new','anonymous'),'new'),'piano'));
  await assertFails(remove(ballot(db(mid),mid)));
  assert.equal((await get(ballot(db(mid),mid))).val(),'parking');
 });
 await t.test('closed: only verified admin reads ballots and publishes valid immutable public counts',async()=>{
  const admin=db('admin','google.com',{admin:true}),normal=db('someone'),anonAdmin=db('anon-admin','anonymous',{admin:true});
  const ballots=await assertSucceeds(get(at(admin,'ballots')));
  assert.equal(ballots.val()[mid],'parking');
  await assertFails(get(at(normal,'ballots')));
  await assertFails(get(at(anonAdmin,'ballots')));
  await assertFails(get(ballot(normal,mid)));
  await assertFails(set(ballot(admin,mid),'loop'));
  const counts=tally(ballots.val());
  await assertFails(set(at(normal,'results'),{publishedAt:serverTimestamp(),counts}));
  await assertFails(set(at(anonAdmin,'results'),{publishedAt:serverTimestamp(),counts}));
  await assertFails(set(at(admin,'results'),{publishedAt:serverTimestamp(),counts:{...counts,parking:-1}}));
  await assertFails(set(at(admin,'results'),{publishedAt:serverTimestamp(),counts:{...counts,parking:1.5}}));
  await assertFails(set(at(admin,'results'),{publishedAt:serverTimestamp(),counts:{...counts,fake:1}}));
  await assertFails(set(at(admin,'results'),{publishedAt:1,counts}));
  await assertSucceeds(set(at(admin,'results'),{publishedAt:serverTimestamp(),counts}));
  assert.deepEqual((await get(at(env.unauthenticatedContext().database(),'results/counts'))).val(),counts);
  await assertFails(update(at(admin,'results/counts'),{parking:20}));
  await assertFails(remove(at(admin,'results')));
 });
});
