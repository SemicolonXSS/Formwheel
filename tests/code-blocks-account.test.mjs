import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountReader,sanitizeNickname} from '../assets/code-blocks-account.mjs';
import {blank,newBlock,example,createRuntime,validateProject} from '../assets/code-blocks-core.mjs';
const b=newBlock;
const user=(uid,anon=false)=>({uid,isAnonymous:anon,get email(){throw Error('must not access email')},get displayName(){throw Error('must not access Google name')}});
test('guest and Firebase anonymous sessions are not members, never read a profile',async()=>{
 for(const current of [null,user('guest',true)]){let calls=0;const reader=createAccountReader({ready:async()=>{},current:()=>current,readNickname:async()=>{calls++;throw Error('must not read');}});assert.deepEqual(await reader.read({nickname:true}),{state:'guest',nickname:'게스트',nicknameState:'guest'});assert.equal(calls,0);}
});
test('member status only needs auth; nickname accesses own UID and only returns sanitized nickname',async()=>{
 const calls=[];const reader=createAccountReader({ready:async()=>{},current:()=>user('own-test'),readNickname:async id=>{calls.push(id);return ' 세닷친구 ';}});
 assert.deepEqual(await reader.read(),{state:'member',nickname:'',nicknameState:'not-requested'});assert.deepEqual(calls,[]);
 const out=await reader.read({nickname:true});assert.deepEqual(out,{state:'member',nickname:'세닷친구',nicknameState:'set'});assert.deepEqual(calls,['own-test']);assert.equal(Object.hasOwn(out,'uid'),false);
 for(const text of ['a@b.com','실명\n닉네임','',null,'12345678901234567'])assert.equal(sanitizeNickname(text),'');
});
test('missing profile falls back to 회원 but never Google name; actual read error is distinct',async()=>{
 const member=user('own-test');
 const reader=createAccountReader({ready:async()=>{},current:()=>member,readNickname:async()=>null});assert.deepEqual(await reader.read({nickname:true}),{state:'member',nickname:'회원',nicknameState:'unset'});
 const failed=createAccountReader({ready:async()=>{},current:()=>member,readNickname:async()=>{throw Error('permission denied')}});assert.deepEqual(await failed.read({nickname:true}),{state:'member',nickname:'',nicknameState:'unavailable'});
 const unknown=createAccountReader({ready:async()=>{throw Error('network')},current:()=>null,readNickname:async()=>''});assert.equal((await unknown.read()).state,'unavailable');
});
test('switch during nickname read discards old profile and notifies change',async()=>{
 let current=user('first'),observer,release,events=0;let started;
 const waiting=new Promise(resolve=>{started=resolve});const reader=createAccountReader({ready:async()=>{},current:()=>current,observe:fn=>{observer=fn;fn(current);return()=>{}},readNickname:()=>new Promise(resolve=>{release=resolve;started()}),onIdentityChange:()=>events++});
 const result=reader.read({nickname:true});await waiting;current=user('second');observer(current);release('첫 계정');assert.equal((await result).state,'unavailable');assert.equal(events,1);reader.dispose();
});
test('account blocks correctly branch, report login and own nickname; plain blocks do not read auth',async()=>{
 let calls=0,logs=[],statuses=[];const rt=createRuntime({readAccount:async({nickname})=>{calls++;return{state:'member',nickname:nickname?'테스트별':'',nicknameState:nickname?'set':'not-requested'}},onLog:x=>logs.push(x),onStatus:s=>statuses.push(s)});
 await rt.start(example('hello'));assert.equal(calls,0);
 await rt.start(example('account'));assert.equal(logs.at(-1),'안녕하세요, 테스트별');assert.equal(rt.state().variables['닉네임'],'테스트별');
 const p=blank();p.start=[b('loginStatus')];await rt.start(p);assert.equal(rt.state().variables['로그인'],1);
 const guestRt=createRuntime({readAccount:async()=>({state:'guest',nickname:'게스트',nicknameState:'guest'}),onLog:x=>logs.push(x)});await guestRt.start(example('account'));assert.match(logs.at(-1),/아직 로그인/);
});
test('account read failure stops rather than taking guest branch; nickname error stops',async()=>{
 const log=[],stat=[];const rt=createRuntime({readAccount:async()=>({state:'unavailable'}),onLog:x=>log.push(x),onStatus:x=>stat.push(x)});await rt.start(example('account'));assert.equal(log.length,0);assert.match(stat.at(-1),/로그인 상태를 확인할 수/);
 const nick=createRuntime({readAccount:async()=>({state:'member',nicknameState:'unavailable'}),onStatus:x=>stat.push(x)});const p=blank();p.start=[b('myNickname')];await nick.start(p);assert.match(stat.at(-1),/닉네임을 불러오지 못했/);
});
test('account change clears derived runtime state and logs but preserves project JSON',async()=>{
 let logs=[];const p=example('account'),saved=JSON.stringify(p);const rt=createRuntime({readAccount:async()=>({state:'member',nickname:'비밀아님',nicknameState:'set'}),onLog:x=>logs.push(x),onClear:()=>logs=[]});
 await rt.start(p);assert.ok(logs.length);assert.equal(rt.clearAccountData(),true);assert.deepEqual(rt.state().variables,{});assert.deepEqual(rt.state().lists,{});assert.equal(rt.state().stage.speech,'');assert.deepEqual(logs,[]);assert.equal(JSON.stringify(p),saved);assert.deepEqual(validateProject(p),p);assert.equal(rt.clearAccountData(),false);
});
