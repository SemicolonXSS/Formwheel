import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {PARKING_RECORD_KEY,readParkingRecords,mergeParkingRecords,persistParkingRecords} from '../shared/parking-core.mjs';

const a='stage:0:0',b='stage:1:0',c='stage:2:0';
const result=(stars,time)=>({stars,time,accuracy:90,hits:0});
function memory(raw=null){
 return {raw,writes:0,fail:false,getItem(key){assert.equal(key,PARKING_RECORD_KEY);return this.raw},
  setItem(key,value){assert.equal(key,PARKING_RECORD_KEY);if(this.fail)throw Error('quota');this.raw=value;this.writes++}};
}
test('malformed or unreadable record root never gets overwritten by a successful round',async()=>{
 for(const raw of ['{broken','null','[]','42','""','']){
  const storage=memory(raw);
  await assert.rejects(persistParkingRecords(storage,{[a]:result(3,8)}));
  assert.equal(storage.raw,raw);assert.equal(storage.writes,0);
 }
 const storage=memory('{"keep":true}');storage.getItem=()=>{throw Error('blocked')};
 await assert.rejects(persistParkingRecords(storage,{[a]:result(3,8)}));
 assert.equal(storage.writes,0);
});
test('later tabs merge against latest storage instead of replacing other records or better scores',async()=>{
 const storage=memory(JSON.stringify({[a]:result(3,8),future:{version:2}}));
 // Both tabs read the same earlier snapshot, then finish different rounds.
 const tab1=readParkingRecords(storage),tab2=readParkingRecords(storage);
 assert.deepEqual(tab1,tab2);
 await persistParkingRecords(storage,{[b]:result(2,11)});
 await persistParkingRecords(storage,{[c]:result(3,15),[a]:result(2,1)});
 assert.deepEqual(readParkingRecords(storage),{[a]:result(3,8),future:{version:2},[b]:result(2,11),[c]:result(3,15)});
 const writes=storage.writes;
 await persistParkingRecords(storage,{[a]:result(3,10)});
 assert.equal(storage.writes,writes);
 await persistParkingRecords(storage,{[a]:result(3,7)});
 assert.equal(readParkingRecords(storage)[a].time,7);
});
test('existing sixty-day retention does not delete unrelated record fields',async()=>{
 const old={future:{anything:true},[a]:result(1,20)};
 for(let i=0;i<60;i++){
  const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
  old['daily:'+day]=result(2,9);
 }
 const storage=memory(JSON.stringify(old));
 const next=await persistParkingRecords(storage,{'daily:2026-03-10':result(3,8)});
 assert.equal(Object.keys(next).filter(k=>k.startsWith('daily:')).length,60);
 assert.equal(next['daily:2026-01-01'],undefined);
 assert.deepEqual(next.future,old.future);assert.deepEqual(next[a],old[a]);
});
test('Web Locks serializes cooperating tabs; a rejected lock never falls back to unsafe writes',async()=>{
 const storage=memory();let tail=Promise.resolve(),calls=0;
 const locks={request(name,options,fn){
  assert.equal(name,PARKING_RECORD_KEY);assert.equal(options.mode,'exclusive');calls++;
  const current=tail.then(fn);tail=current.catch(()=>{});return current;
 }};
 await Promise.all([persistParkingRecords(storage,{[a]:result(3,5)},locks),persistParkingRecords(storage,{[b]:result(2,7)},locks)]);
 assert.equal(calls,2);assert.deepEqual(readParkingRecords(storage),{[a]:result(3,5),[b]:result(2,7)});
 const raw=storage.raw;
 await assert.rejects(persistParkingRecords(storage,{[c]:result(3,3)},{request:()=>Promise.reject(Error('lock unavailable'))}));
 assert.equal(storage.raw,raw);
});
test('production save queue keeps failed results, retries without losing latest unrelated data, and updates its status',async()=>{
 const src=readFileSync(new URL('../assets/parking.mjs',import.meta.url),'utf8');
 const save=src.slice(src.indexOf('function saveResult('),src.indexOf('function renderRecords()'));
 assert.ok(save.startsWith('function saveResult('));
 const storage=memory('{broken'),status={textContent:''};let renders=0;
 const h=vm.createContext({localStorage:storage,navigator:{},readParkingRecords,mergeParkingRecords,persistParkingRecords,$:()=>status,renderRecords:()=>renders++});
 vm.runInContext("let recordData={},pendingRecords={},saveQueue=Promise.resolve();"+save,h);
 await vm.runInContext("saveResult('stage:0:0',{stars:3,time:8});saveQueue",h);
 assert.equal(storage.raw,'{broken');assert.match(status.textContent,/저장하지 못/);
 storage.raw=JSON.stringify({[c]:result(2,14)});storage.fail=true;
 await vm.runInContext("saveResult('stage:1:0',{stars:2,time:10});saveQueue",h);
 assert.match(status.textContent,/저장하지 못/);
 storage.fail=false;
 await vm.runInContext("saveResult('stage:1:0',{stars:3,time:7});saveQueue",h);
 assert.equal(readParkingRecords(storage)[a].stars,3);assert.equal(readParkingRecords(storage)[b].stars,3);
 assert.deepEqual(readParkingRecords(storage)[c],result(2,14));assert.match(status.textContent,/브라우저에 저장됩니다/);
 assert.equal(vm.runInContext('Object.keys(pendingRecords).length',h),0);assert.equal(renders,3);
});
test('results arriving while a save lock is queued are retained and persisted in order',async()=>{
 const src=readFileSync(new URL('../assets/parking.mjs',import.meta.url),'utf8');
 const save=src.slice(src.indexOf('function saveResult('),src.indexOf('function renderRecords()'));
 const storage=memory(),status={textContent:''},requests=[];
 const locks={request(_name,_options,fn){return new Promise((resolve,reject)=>requests.push(()=>{try{resolve(fn())}catch(e){reject(e)}}))}};
 const h=vm.createContext({localStorage:storage,navigator:{locks},mergeParkingRecords,persistParkingRecords,$:()=>status,renderRecords:()=>{}});
 vm.runInContext("let recordData={},pendingRecords={},saveQueue=Promise.resolve();"+save,h);
 vm.runInContext("saveResult('stage:0:0',{stars:2,time:9})",h);
 await new Promise(r=>setImmediate(r));assert.equal(requests.length,1);
 vm.runInContext("saveResult('stage:0:0',{stars:3,time:8});saveResult('stage:1:0',{stars:2,time:7})",h);
 requests.shift()();await new Promise(r=>setImmediate(r));assert.equal(requests.length,1);
 requests.shift()();await vm.runInContext('saveQueue',h);
 assert.equal(readParkingRecords(storage)[a].stars,3);assert.equal(readParkingRecords(storage)[b].stars,2);
 assert.equal(vm.runInContext('Object.keys(pendingRecords).length',h),0);
});
