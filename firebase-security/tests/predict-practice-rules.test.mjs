import {test} from 'node:test';import assert from 'node:assert/strict';
import {createMockUserToken} from '@firebase/util';
const ns='demo-formwheel-default-rtdb',project='demo-formwheel',base='formwheelV2/predictPracticeV1';
const auth=(uid,provider='google',verified=true)=>createMockUserToken({sub:uid,email_verified:verified,firebase:{sign_in_provider:provider}},project);
const a=auth('alpha'),b=auth('beta'),guest=auth('guest','anonymous'),unverified=auth('alpha','google',false);
async function req(path,method='GET',token=null,value){
 const u=new URL('http://'+(process.env.FIREBASE_DATABASE_EMULATOR_HOST||'127.0.0.1:9000')+'/'+path+'.json');u.searchParams.set('ns',ns);
 if(token)u.searchParams.set('auth',token);
 const r=await fetch(u,{method,headers:{'Content-Type':'application/json'},...(value===undefined?{}:{body:JSON.stringify(value)})});
 return {status:r.status,data:await r.json()};
}
const record=rev=>({rev,payload:'{}',updatedAt:{'.sv':'timestamp'}});
test('owner-only private practice, monotonic revision, no ranked writes, verified account required',async()=>{
 assert.equal((await req(base+'/alpha','PUT',a,record(1))).status,200);
 assert.equal((await req(base+'/alpha','GET',a)).data.rev,1);
 for(const token of [null,b,guest,unverified]){
  assert.notEqual((await req(base+'/alpha','GET',token)).status,200);
  assert.notEqual((await req(base+'/alpha','PUT',token,record(2))).status,200);
 }
 assert.notEqual((await req(base,'GET',a)).status,200);
 assert.notEqual((await req(base+'/alpha','PUT',a,record(1))).status,200);
 assert.notEqual((await req(base+'/alpha','PUT',a,record(3))).status,200);
 assert.notEqual((await req(base+'/alpha','PUT',a,{...record(2),extra:true})).status,200);
 assert.notEqual((await req(base+'/alpha','PUT',a,{...record(2),payload:'x'.repeat(600001)})).status,200);
 assert.notEqual((await req(base+'/alpha','DELETE',a)).status,200);
 assert.equal((await req(base+'/alpha','PUT',a,{...record(2),payload:'{"updated":"private"}'})).status,200);
 assert.equal((await req(base+'/alpha','GET',a)).data.rev,2);
 assert.notEqual((await req('formwheelV2/predictRankedV1/accounts/alpha/ledger','PUT',a,{cash:999999})).status,200);
 assert.notEqual((await req(base+'/alpha','PUT',guest,record(3))).status,200);
});
