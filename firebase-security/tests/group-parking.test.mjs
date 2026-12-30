import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test,before,after,beforeEach} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {ref,set,update,get,serverTimestamp} from 'firebase/database';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../live-database.rules.json',import.meta.url),'utf8')}})});
beforeEach(async()=>env.clearDatabase());after(async()=>{await env?.clearDatabase();await env?.cleanup()});
const nativeCode='EFGH6789JKLM',nativePath='parkingDuelRoomsV1/'+nativeCode;
const db=(uid,anon)=>env.authenticatedContext(uid,{firebase:{sign_in_provider:anon?'anonymous':'password'}}).database();
const at=(uid,path,anon)=>ref(db(uid,anon),path);
const seed=(path,value)=>env.withSecurityRulesDisabled(ctx=>set(ref(ctx.database(),path),value));
const nativeMeta=(host='a',createdAt=Date.now())=>({hostUid:host,stage:0,vehicle:0,createdAt,version:1});
for(const kind of ['groupBeta','groupCodeBeta'])test(kind+': native Parking host-only publication, full code, active waiting room, correct seat; real guest join',async()=>{
 const code=kind==='groupCodeBeta', path=code?'formwheelV2/groupCodeBeta/0042':'formwheelV2/groupBeta/b/a';
 const group=(uid,sub='')=>at(uid,path+(sub?'/'+sub:''),code);
 if(code){await assertSucceeds(set(group('a'),{hostUid:'a',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:'none',room:'-'}));await assertSucceeds(set(group('b','guestUid'),'b'))}
 else{await seed('formwheelV2/socialFree/requests/b/a',{status:'accepted',from:'a',to:'b',at:1});await assertSucceeds(set(group('a'),{status:'pending',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:'none',room:'-'}));await assertSucceeds(update(group('b'),{status:'accepted',updatedAt:serverTimestamp()}))}
 const share=(uid='a',room=nativeCode,game='Parking')=>update(group(uid),{game,room,updatedAt:serverTimestamp()});
 await assertFails(share()); // nonexistent
 for(const bad of [{meta:nativeMeta('c')},{meta:nativeMeta('a',Date.now()-7200001)},{meta:nativeMeta(),closedAt:Date.now()},{meta:nativeMeta(),startAt:Date.now(),guestUid:'b'},{meta:nativeMeta(),guestUid:'c'}]){await seed(nativePath,bad);await assertFails(share())}
 await seed(nativePath,null);
 await assertSucceeds(set(at('a',nativePath+'/meta',code),nativeMeta('a',serverTimestamp())));
 await assertFails(share('b'));await assertFails(share('c'));await assertFails(share('a','ABCD2345'));await assertFails(share('a','ABCD2345WXYO'));await assertFails(share('a',nativeCode,'Board'));
 await assertSucceeds(share());assert.equal((await get(group('b'))).val().room,nativeCode);
 await assertSucceeds(set(at('b',nativePath+'/guestUid',code),'b'));
 await assertFails(get(at('c',nativePath,code)));await assertFails(set(at('c',nativePath+'/guestUid',code),'c'));
 await assertSucceeds(share()); // sharing again with intended guest still waiting is harmless
 await assertSucceeds(set(at('a',nativePath+'/startAt',code),serverTimestamp()));await assertFails(share());
 assert.equal((await get(at('b',nativePath,code))).val().meta.hostUid,'a');
});
