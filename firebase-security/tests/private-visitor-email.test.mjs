import {readFile} from 'node:fs/promises';
import {after,before,test} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {get,ref,set} from 'firebase/database';
let env;
const path='formwheelV2/privateVisitorEmailsV1',ownerClaims={email:'not404spam@gmail.com',email_verified:true,firebase:{sign_in_provider:'google'}};
before(async()=>{
 let rules;
 if(process.env.FW_FULL_RULES_PATH)rules=await readFile(process.env.FW_FULL_RULES_PATH,'utf8');
 else{
  const original=JSON.parse(await readFile(new URL('../database.rules.json',import.meta.url),'utf8'));
  const fragment=JSON.parse(await readFile(new URL('../private-visitor-email.rules.proposal.json',import.meta.url),'utf8'));
  original.rules.formwheelV2.privateVisitorEmailsV1=fragment.rules.formwheelV2.privateVisitorEmailsV1;
  const registration=JSON.parse(await readFile(new URL('../private-registered-email.rules.proposal.json',import.meta.url),'utf8'));
  Object.assign(original.rules.formwheelV2.privateVisitorEmailsV1,registration.rules.formwheelV2.privateVisitorEmailsV1);rules=JSON.stringify(original);
 }
 env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules}});
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path),{updatedAt:Date.now()-1000,entries:{member:{email:'fixture@example.test',verified:true}}}));
});
after(()=>env?.cleanup());
test('only verified owner may read single email; never parent, public, unverified owner, anonymous or other admin',async()=>{
 const owner=env.authenticatedContext('owner',ownerClaims).database();
 for(const c of [env.unauthenticatedContext(),env.authenticatedContext('member',{email:'fixture@example.test',email_verified:true,firebase:{sign_in_provider:'google'}}),env.authenticatedContext('other-admin',{admin:true,email:'else@example.test',email_verified:true,firebase:{sign_in_provider:'google'}}),env.authenticatedContext('anonymous',{firebase:{sign_in_provider:'anonymous'}}),env.authenticatedContext('unverified',{...ownerClaims,email_verified:false})])await assertFails(get(ref(c.database(),path+'/entries/member')));
 await assertSucceeds(get(ref(owner,path+'/entries/member')));
 await assertFails(get(ref(owner,path)));await assertFails(get(ref(owner,path+'/entries')));await assertFails(get(ref(owner,'formwheelV2')));
 await assertFails(set(ref(owner,path+'/entries/member'),{email:'fake@example.test',verified:true}));
 await assertFails(set(ref(env.authenticatedContext('member').database(),path+'/entries/member'),{email:'fake@example.test'}));
});
test('stale directory cannot disclose cached email and current verified snapshot restores permitted read',async()=>{
 const owner=env.authenticatedContext('owner',ownerClaims).database();
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path+'/updatedAt'),Date.now()-86400001));
 await assertFails(get(ref(owner,path+'/entries/member')));
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path+'/updatedAt'),Date.now()-1000));
 await assertSucceeds(get(ref(owner,path+'/entries/member')));
});

test('registration listing only permits verified owner to read summary and one page; no public or client write grant',async()=>{
 const owner=env.authenticatedContext('owner',ownerClaims).database(),stamp=Date.now()-1000;
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path),{updatedAt:stamp,entries:{member:{email:'fixture@example.test',verified:true,checkedAt:stamp}},registeredSummary:{updatedAt:stamp,count:1,pageSize:15},registeredPages:{p0:{updatedAt:stamp,uids:['member']}}}));
 const branches=['registeredSummary','registeredPages/p0','entries/member'];
 for(const b of branches)await assertSucceeds(get(ref(owner,path+'/'+b)));
 for(const c of [env.unauthenticatedContext(),env.authenticatedContext('member',{email:'fixture@example.test',email_verified:true,firebase:{sign_in_provider:'google'}}),env.authenticatedContext('other-admin',{admin:true,email:'else@example.test',email_verified:true,firebase:{sign_in_provider:'google'}}),env.authenticatedContext('anonymous',{...ownerClaims,firebase:{sign_in_provider:'anonymous'}}),env.authenticatedContext('unverified',{...ownerClaims,email_verified:false})])for(const b of branches)await assertFails(get(ref(c.database(),path+'/'+b)));
 for(const b of [path,path+'/entries',path+'/registeredPages','formwheelV2','/'])await assertFails(get(ref(owner,b)));
 await assertFails(get(ref(owner,path+'/registeredPages/not-a-page')));
 for(const b of branches)await assertFails(set(ref(owner,path+'/'+b),{email:'forged@example.test'}));
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path+'/updatedAt'),Date.now()-86400001));
 for(const b of branches)await assertFails(get(ref(owner,path+'/'+b)));
 await env.withSecurityRulesDisabled(c=>set(ref(c.database(),path+'/updatedAt'),Date.now()+60000));
 for(const b of branches)await assertFails(get(ref(owner,path+'/'+b)));
});
