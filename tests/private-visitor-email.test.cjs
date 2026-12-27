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
test('registered directory includes members before any visit, skips anonymous/disabled accounts, and avoids duplicating emails',async()=>{
 const {buildPrivateAccountEmailIndex,REGISTERED_PAGE_SIZE}=await mod,at=Date.parse('2026-12-27T08:00:00Z'),calls=[];
 const record=(i,extras={})=>({uid:'registered-'+i,email:'account-'+i+'@example.test',emailVerified:i%2===0,providerData:[{providerId:'google.com'}],metadata:{creationTime:new Date(at-i*1000).toUTCString()},displayName:'not stored',phoneNumber:'not stored',...extras});
 const auth={async listUsers(size,token){calls.push([size,token]);return token?{users:[record(19),record(20),record(21,{disabled:true})]}:{users:[...Array.from({length:19},(_,i)=>record(i)),{uid:'anon',providerData:[]},record(22,{providerData:[]}),record(23,{email:null})],pageToken:'next'};}};
 const value=JSON.parse(JSON.stringify(await buildPrivateAccountEmailIndex(auth,at)));
 assert.deepEqual(calls,[[1000,undefined],[1000,'next']]);
 assert.deepEqual(value.registeredSummary,{count:21,updatedAt:at,pageSize:REGISTERED_PAGE_SIZE});
 assert.equal(Object.keys(value.entries).length,21);
 assert.equal(value.entries['registered-20'].email,'account-20@example.test');
 assert.equal(value.entries['registered-1'].verified,false);
 assert.equal(value.entries['registered-0'].createdAt,at);
 assert.equal(value.entries.anon,undefined);assert.equal(value.entries['registered-21'],undefined);
 assert.deepEqual(value.registeredPages.p0.uids,Array.from({length:15},(_,i)=>'registered-'+i));
 assert.deepEqual(value.registeredPages.p1.uids,Array.from({length:6},(_,i)=>'registered-'+(i+15)));
 assert.doesNotMatch(JSON.stringify(value.registeredPages),/@example|email|displayName|phoneNumber/);
 assert.doesNotMatch(JSON.stringify(value.entries),/displayName|phoneNumber|providerData/);
 const cleared=await buildPrivateAccountEmailIndex({listUsers:async()=>({users:[]})},at+1);assert.equal(cleared.registeredSummary.count,0);assert.deepEqual(Object.keys(cleared.entries),[]);
});
test('registration snapshot rejects incomplete pagination, duplicate accounts and lookup failure without publishing partial data',async()=>{
 const {buildPrivateAccountEmailIndex}=await mod;const member={uid:'known',email:'fixture@example.test',providerData:[{}]};
 await assert.rejects(()=>buildPrivateAccountEmailIndex({listUsers:async(_size,t)=>({users:t?[]:[member],pageToken:'repeat'})},1),/pagination/);
 await assert.rejects(()=>buildPrivateAccountEmailIndex({listUsers:async()=>({users:[member,member]})},1),/duplicate/);
 await assert.rejects(()=>buildPrivateAccountEmailIndex({listUsers:async(_size,t)=>{if(t)throw Error('fixture failure');return {users:[member],pageToken:'page2'};}},1),/fixture failure/);
});
test('signup disclosure and private membership UI never perform bulk private parent reads, record PII in browser storage, or export email data',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/live-presence.js'),'utf8');
 const signup=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const ui=source.slice(source.indexOf('async function loadRegisteredPage('),source.indexOf('function visitorTypeControl('));
 assert.match(signup,/Google 로그인 \/ 회원가입/);assert.match(signup,/aria-describedby="fw-account-privacy"/);assert.match(signup,/인증 이메일은 계정 확인 및 관리용으로만 사용/);
 assert.match(ui,/canShowVisitorEmails\(\)&&registeredView.visible/);
 assert.match(ui,/registeredSummary/);assert.match(ui,/registeredPages\/p/);assert.match(ui,/entries\//);
 assert.doesNotMatch(ui,/get\(ref\(db,rootPath\)\)/);assert.doesNotMatch(ui,/localStorage|sessionStorage|downloadCsv|console\.log/);
 assert.match(ui,/row\?\.checkedAt!==summary.updatedAt/);
});
