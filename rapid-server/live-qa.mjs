// Deliberate one-shot, isolated QA: generates and deletes a new auth account and only that account's test data.
import {randomUUID,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {initializeApp,cert,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getDatabase} from 'firebase-admin/database';
import {processRapidRequest,QUEUE_PATH,STATUS_PATH} from './queue.mjs';
const service=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'{}');if(service.project_id!=='formwheel')throw Error('Incorrect Firebase project');
const app=initializeApp({credential:cert(service),databaseURL:'https://formwheel-default-rtdb.firebaseio.com'}),auth=getAuth(app),db=getDatabase(app);
const uid='rapid-qa-'+randomUUID(),email=uid+'@example.invalid',password=randomBytes(32).toString('base64url')+'!Aa1';
const q=db.ref(QUEUE_PATH).child(uid),w=db.ref('formwheelV2/rapidWallets').child(uid);let created=false,token=null,passed=0;
const base='https://formwheel-default-rtdb.firebaseio.com/';
const key='AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE';
const ts={'.sv':'timestamp'};
function check(label,expr){assert.ok(expr,label);console.log('PASS '+label);passed++;}
async function http(method,path,body,status=200){const response=await fetch(base+path+'.json?auth='+encodeURIComponent(token),{method,headers:{'Content-Type':'application/json'},...(method==='GET'?{}:{body:JSON.stringify(body)})});check(method+' '+path.replace(uid,'[QA]')+' '+status,response.status===status);return response.json()}
async function run(action,value,id){const req={action,value,id,status:'pending',createdAt:ts};await http('PUT',QUEUE_PATH+'/'+uid,req);const stored=(await q.get()).val();if(stored.status==='pending')await processRapidRequest(db,auth,uid,stored,Date.now());const result=await http('GET',QUEUE_PATH+'/'+uid);if(result.status!=='done')console.log('QA result status: '+String(result.status)+'; '+String(result.message||'').slice(0,180));check(action+' complete',result.status==='done');return await http('GET','formwheelV2/rapidWallets/'+uid);}
try{
 check('QA namespace empty',!(await q.get()).exists()&&!(await w.get()).exists());
 await auth.createUser({uid,email,password,emailVerified:true});created=true;
 const login=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 if(!login.ok)throw Error('QA password sign-in rejected: '+login.status);
 const user=await login.json();check('QA authenticated',user.localId===uid&&typeof user.idToken==='string');token=user.idToken;
 check('worker health exists',(await db.ref(STATUS_PATH).get()).val()?.enabled===true);
 await w.set({balance:'3200',verifiedScoreUnits:'2000',updatedAt:Date.now(),qaFixture:true});
 await http('PUT','formwheelV2/rapidWallets/'+uid,{balance:'999999',updatedAt:ts},401);
 await http('PUT',QUEUE_PATH+'/'+uid,{action:'credit-verified',value:'9999',id:'rapid-qa-credit-deny',status:'pending',createdAt:ts},401);
 let state=await run('exchange','2','rapid-qa-'+randomUUID());check('exchange exact balances',state.balance==='3202'&&state.verifiedScoreUnits==='0'&&state.qaFixture===true);
 const purchase='rapid-qa-'+randomUUID();state=await run('buy','mint-breeze',purchase);check('purchase exact balances',state.balance==='2'&&state.purchases[purchase].productId==='mint-breeze');
 const refund='rapid-qa-'+randomUUID();state=await run('refund',purchase,refund);check('refund exact balances',state.balance==='3202'&&!!state.purchases[purchase].refundedAt);
 state=await run('refund',purchase,refund);check('same receipt replay did not credit twice',state.balance==='3202');
 console.log('Rapid production QA '+passed+' PASS');
}finally{
 try{if(created){try{await Promise.all([q.remove(),w.remove()]);check('QA database paths removed',!(await q.get()).exists()&&!(await w.get()).exists());}finally{await auth.deleteUser(uid);check('QA auth account removed',await auth.getUser(uid).then(()=>false,e=>e.code==='auth/user-not-found'));}}}finally{await deleteApp(app);}
}
