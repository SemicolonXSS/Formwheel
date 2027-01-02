import {test} from 'node:test';import assert from 'node:assert/strict';
import {createMockUserToken} from '@firebase/util';
import {dayKey,ROUTES} from '../../shared/form-rank-core.mjs';
const ns='demo-formwheel-default-rtdb',project='demo-formwheel',base='formwheelV2/formRankActivity';
const auth=uid=>createMockUserToken({sub:uid,firebase:{sign_in_provider:'anonymous'}},project);
const owner=auth('rank-alpha'),other=auth('rank-beta');
async function req(path,method,token,value){
 const u=new URL('http://'+(process.env.FIREBASE_DATABASE_EMULATOR_HOST||'127.0.0.1:9000')+'/'+path+'.json');u.searchParams.set('ns',ns);
 if(token)u.searchParams.set('auth',token);
 const r=await fetch(u,{method,headers:{'Content-Type':'application/json'},...(value===undefined?{}:{body:JSON.stringify(value)})});
 return {status:r.status,data:await r.json()};
}
test('existing and expanded exact activity allowlist with unchanged ownership, cooldown, schema and privacy rules',async()=>{
 const ids=['reflex','law','group','echo','slide','stack',...new Set(Object.values(ROUTES).filter(x=>x.startsWith('auto-')))];
 assert.equal(ids.length,21);
 for(const id of ids){
  // Bind the entire record lifecycle to its initial timestamp's KST day.
  // A run crossing midnight checks each ID independently, never reuses a stale day.
  const value={count:1,lastAt:Date.now()-59000,engaged:false};
  const path=base+'/rank-alpha/'+id+'/'+dayKey(value.lastAt);
  assert.equal((await req(path,'PUT',owner,value)).status,200,id);
  assert.equal((await req(path,'GET',owner)).data.count,1,id);
  for(const token of [null,other]){
   assert.notEqual((await req(path,'GET',token)).status,200,id);
   assert.notEqual((await req(path,'PUT',token,{...value,engaged:true})).status,200,id);
  }
  assert.notEqual((await req(path,'PUT',owner,{...value,count:2})).status,200,id);
  assert.notEqual((await req(path,'PUT',owner,{...value,unexpected:true})).status,200,id);
  assert.notEqual((await req(path,'DELETE',owner)).status,200,id);
  await new Promise(r=>setTimeout(r,Math.max(0,value.lastAt+60500-Date.now())));
  assert.equal((await req(path,'PUT',owner,{...value,engaged:true})).status,200,id);
 }
 for(const id of ['blitz','iwannagettheflag','auto-formwheel-holdem-html-1rodwo6','auto-formwheel-predict-html-wrong','arbitrary']){
  const value={count:1,lastAt:Date.now(),engaged:false};
  assert.notEqual((await req(base+'/rank-alpha/'+id+'/'+dayKey(value.lastAt),'PUT',owner,value)).status,200,id);
 }
 assert.notEqual((await req(base,'GET',owner)).status,200);
});
