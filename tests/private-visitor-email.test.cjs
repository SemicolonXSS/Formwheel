'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const mod=import('../scripts/private-visitor-email-index.mjs');
test('trusted index only resolves account visitor UID and stores minimal email fields',async()=>{
 const {buildPrivateVisitorEmailIndex}=await mod,at=12345,calls=[];
 const auth={async getUsers(batch){calls.push(batch);return {users:[{uid:'a',email:'fixture@example.test',emailVerified:true,providerData:[{}],displayName:'NOT STORED',phoneNumber:'NOT STORED'},{uid:'b',disabled:true,email:'disabled@example.test',providerData:[{}]}],notFound:[{uid:'c'}]}}};
 const result=await buildPrivateVisitorEmailIndex([['a',{accountType:'account'}],['b',{accountType:'account'}],['c',{accountType:'account'}],['guest',{accountType:'guest'}],['legacy',{}],['a',{accountType:'account'}]],auth,at);
 assert.deepEqual(calls,[[{uid:'a'},{uid:'b'},{uid:'c'}]]);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{updatedAt:at,entries:{a:{email:'fixture@example.test',verified:true}}});
});
test('incomplete or failed lookup aborts instead of writing partial user data',async()=>{
 const {buildPrivateVisitorEmailIndex}=await mod;const records=[['a',{accountType:'account'}]];
 await assert.rejects(()=>buildPrivateVisitorEmailIndex(records,{getUsers:async()=>({users:[],notFound:[]})},1),/Incomplete/);
 await assert.rejects(()=>buildPrivateVisitorEmailIndex(records,{getUsers:async()=>{throw Error('denied')}},1),/denied/);
});
test('100-user Auth API batch boundary and deletion cleanup',async()=>{
 const {buildPrivateVisitorEmailIndex}=await mod,records=Array.from({length:201},(_,i)=>['uid'+i,{accountType:'account'}]),batches=[];
 const auth={getUsers:async batch=>{batches.push(batch.length);return {users:[],notFound:batch}}};
 const result=await buildPrivateVisitorEmailIndex(records,auth,2);assert.deepEqual(batches,[100,100,1]);assert.deepEqual(Object.keys(result.entries),[]);
});
test('private email lookup is not included in public analytics, CSV, or browser transfer of secrets',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/live-presence.js'),'utf8');const csv=source.slice(source.indexOf('exportButton("⬇ 방문 기록 CSV"'),source.indexOf('root.appendChild(exportBar)'));
 assert.doesNotMatch(csv,/email|privateVisitorEmailsV1/);assert.match(source,/canShowVisitorEmails\(\).*visitorEmailsVisible/);assert.match(source,/ticket!==profileLoad\|\|session!==authGeneration/);
});
