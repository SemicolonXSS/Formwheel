import {readFile} from 'node:fs/promises';
import {after,before,test} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {get,ref,remove,runTransaction,set,update} from 'firebase/database';
import assert from 'node:assert/strict';

let env;
before(async()=>{
 env=await initializeTestEnvironment({
  projectId:'demo-formwheel',
  database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../database.rules.json',import.meta.url),'utf8')}
 });
});
after(()=>env?.cleanup());

test('Board seats, authenticated rejoin, ordered actions and waiting-room deletion',async()=>{
 const host=env.authenticatedContext('host').database();
 const guest=env.authenticatedContext('guest').database();
 const stranger=env.authenticatedContext('stranger').database();
 const root='boardRooms/ABCD2345';
 const at=(db,sub='')=>ref(db,root+sub);
 const now=Date.now();
 const initial={version:1,game:'omok',size:15,hostUid:'host',guestUid:'',status:'waiting',createdAt:now,updatedAt:now};
 await assertFails(get(at(env.unauthenticatedContext().database())));
 await assertSucceeds(runTransaction(at(host),state=>state===null?initial:undefined,{applyLocally:false}));
 await assertFails(remove(at(guest)));
 await assertSucceeds(remove(at(host)));
 await assertSucceeds(set(at(host),initial));
 await assertSucceeds(get(at(guest)));
 await assertSucceeds(update(at(guest),{guestUid:'guest',status:'playing',updatedAt:now}));
 await assertFails(update(at(stranger),{guestUid:'stranger'}));
 const first={uid:'host',kind:'place',index:110,sequence:0};
 const second={uid:'guest',kind:'place',index:111,sequence:1};
 await assertFails(set(at(guest,'/actions/2'),{...second,sequence:2}));
 await assertSucceeds(runTransaction(at(host,'/actions/0'),old=>old===null?first:undefined,{applyLocally:false}));
 await assertFails(set(at(guest,'/actions/0'),second));
 await assertFails(set(at(stranger,'/actions/1'),{...second,uid:'stranger'}));
 await assertSucceeds(runTransaction(at(guest,'/actions/1'),old=>old===null?second:undefined,{applyLocally:false}));
 const returning=env.authenticatedContext('guest').database();
 const restored=(await assertSucceeds(get(at(returning)))).val();
 assert.equal(restored.guestUid,'guest');
 assert.deepEqual(Object.values(restored.actions),[first,second]);
 await assertFails(remove(at(host)));
});

// Separate cold clients may both read a waiting room; only one atomic claim is permitted.
test('Board concurrent cold-cache joins admit a single guest and preserve initial game state',async()=>{
 const host=env.authenticatedContext('host2').database();
 const a=env.authenticatedContext('guest2a').database(),b=env.authenticatedContext('guest2b').database();
 const root='boardRooms/ABCD2346',at=db=>ref(db,root);
 const now=Date.now(),initial={version:1,game:'omok',size:15,hostUid:'host2',guestUid:'',status:'waiting',createdAt:now,updatedAt:now};
 await assertSucceeds(set(at(host),initial));
 await Promise.all([get(at(a)),get(at(b))]);
 const outcomes=await Promise.allSettled([update(at(a),{guestUid:'guest2a',status:'playing',updatedAt:now}),update(at(b),{guestUid:'guest2b',status:'playing',updatedAt:now})]);
 assert.equal(outcomes.filter(v=>v.status==='fulfilled').length,1);
 const state=(await get(at(host))).val();
 assert.deepEqual(state,{...initial,guestUid:state.guestUid,status:'playing'});
 assert.ok(['guest2a','guest2b'].includes(state.guestUid));
 await assertFails(update(at(a),{guestUid:'guest2a',status:'playing',updatedAt:now}));
 await assertFails(update(at(b),{guestUid:'guest2b',status:'playing',updatedAt:now}));
});
