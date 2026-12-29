import {readFile} from 'node:fs/promises';
import {test,after,before} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {ref,set,get,runTransaction} from 'firebase/database';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../database.rules.json',import.meta.url),'utf8')}})});
after(()=>env?.cleanup());
const db=(uid,claims)=>uid?env.authenticatedContext(uid,claims).database():env.unauthenticatedContext().database();
test('Gallery review only privileged accounts; public approval preserves submission',async()=>{
 const data={title:'Map',description:'Test',author:'Alias',type:'Parking',url:'https://example.com/map',createdAt:1};
 const path='workshopGallery/submissions/alice/id',pub='workshopGallery/published/review_test';
 const at=(d,p)=>ref(d,p);
 const alice=db('alice'),other=db('bob'),guest=db(),owner=db('owner',{email:'not404spam@gmail.com',email_verified:true}),unverified=db('fake',{email:'not404spam@gmail.com',email_verified:false}),admin=db('admin',{admin:true}),producer=db('producer',{producer:true});
 await assertSucceeds(set(at(alice,path),data));
 for(const d of [guest,alice,other,unverified]){
  await assertFails(get(at(d,'workshopGallery/submissions')));
  await assertFails(set(at(d,pub),{...data,approved:true}));
 }
 await assertFails(get(at(other,path)));await assertSucceeds(get(at(alice,path)));
 for(const d of [owner,admin,producer])await assertSucceeds(get(at(d,'workshopGallery/submissions')));
 await assertSucceeds(runTransaction(at(owner,pub),old=>old===null?{...data,approved:true}:undefined,{applyLocally:false}));
 await assertSucceeds(get(at(guest,pub)));await assertSucceeds(get(at(alice,path)));
 await assertFails(set(at(alice,pub),{...data,approved:false}));
});
