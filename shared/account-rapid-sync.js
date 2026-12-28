import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,onValue,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(x=>x.name==="[DEFAULT]")||initializeApp(config);
const auth=getAuth(app),db=getDatabase(app);

const settings=fetch(new URL("./rapid-server-config.json",import.meta.url),{cache:"no-cache"})
 .then(async response=>{
  if(!response.ok)return null;
  const {endpoint,queue}=await response.json();
  if(!endpoint)return queue===true?{queue:true}:null;
  const url=new URL(endpoint);
  return url.protocol==="https:"&&!url.username&&!url.password&&!url.search&&!url.hash?{url:url.href.replace(/\/$/,""),queue:false}:null;
 }).catch(()=>null);

let session=0,stopWallet,stopQueue,stopHealth,mode="guest",wallet=null,catalog=[],endpoint=null,busy=false,queueMode=false,queueLoaded=false,health=null,currentJob=null;
let stateTimer=null;
function queueState(){if(!queueMode)return;const ready=queueLoaded&&wallet&&catalog.length>0&&health?.enabled===true&&Date.now()-health.updatedAt<=30*60000&&health.updatedAt<=Date.now()+60000;notify(ready?"queued":"unavailable");}
function notify(state=mode){
 mode=state;
 window.dispatchEvent(new CustomEvent("formwheel-rapid-account-sync",{detail:{state}}));
}
function applyWallet(value){
 if(!value){wallet={balance:"0",exchangeable:"0",purchases:[]};return;}
 if(!/^\d{1,500}$/.test(value.balance??"")||!/^\d{1,500}$/.test(value.verifiedScoreUnits??"0")){
  wallet=null;return;
 }
 wallet={balance:value.balance,exchangeable:String(BigInt(value.verifiedScoreUnits??"0")/1000n),
  purchases:Object.values(value.purchases||{})};
}
async function request(user,url,body){
 const token=await user.getIdToken();
 const response=await fetch(url,{method:body?"POST":"GET",cache:"no-store",credentials:"omit",
  headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||"Rapid 서버에 연결하지 못했어요."),{status:response.status});
 return data;
}
onAuthStateChanged(auth,async user=>{
 const ticket=++session;
 stopWallet?.();stopQueue?.();stopHealth?.();clearInterval(stateTimer);stopWallet=stopQueue=stopHealth=null;wallet=null;catalog=[];endpoint=null;queueMode=false;queueLoaded=false;health=null;currentJob=null;
 if(!user||user.isAnonymous){notify("guest");return;}
 if(!user.emailVerified){notify("unverified");return;}
 notify("connecting");
 stopWallet=onValue(ref(db,"formwheelV2/rapidWallets/"+user.uid),snapshot=>{
  if(ticket!==session)return;
  applyWallet(snapshot.val());
  if(queueMode)queueState();else notify();
 },()=>{if(ticket===session){wallet=null;if(queueMode)queueState();else notify();}});
 const url=await settings;
 if(ticket!==session)return;
 if(!url){notify("server-required");return;}
 if(url.queue){
  queueMode=true;
  try{
   const response=await fetch(new URL("../rapid-server/catalog.json",import.meta.url),{cache:"no-cache"});
   if(!response.ok)throw Error("catalog unavailable");
   const items=await response.json();if(!Array.isArray(items)||!items.every(i=>typeof i.id==="string"&&typeof i.name==="string"&&/^\d{1,500}$/.test(i.price)))throw Error("invalid catalog");
   if(ticket!==session)return;catalog=items;
   stopQueue=onValue(ref(db,"formwheelV2/rapidTradeQueueV1/"+user.uid),snapshot=>{if(ticket!==session)return;currentJob=snapshot.val();queueLoaded=true;queueState();},()=>{if(ticket!==session)return;queueLoaded=false;queueState();});
   stopHealth=onValue(ref(db,"formwheelV2/rapidTradeStatusV1"),snapshot=>{if(ticket!==session)return;health=snapshot.val();queueState();},()=>{if(ticket!==session)return;health=null;queueState();});
   stateTimer=setInterval(()=>{if(ticket===session)queueState()},60000);queueState();
  }catch{if(ticket===session)notify("unavailable");}
  return;
 }
 try{
  const data=await request(user,url.url+"/wallet");
  if(ticket!==session)return;
  wallet??=data.wallet;
  catalog=data.catalog;
  endpoint=url.url;notify("connected");
 }catch{if(ticket===session)notify("unavailable");}
});
async function trade(action,key,fields){
 const user=auth.currentUser,ticket=session,url=endpoint;
 if(!user||user.isAnonymous||!user.emailVerified)throw new Error("인증된 계정에 로그인해 주세요.");
 if(queueMode){
  if(mode!=="queued")throw new Error("Rapid 서버 상태를 확인해 주세요.");
  if(busy||currentJob?.status==="pending")throw new Error("진행 중인 거래를 기다려 주세요.");
  busy=true;
  const id="rapid_"+crypto.randomUUID();
  const value=String(fields.amount??fields.productId??fields.purchaseId??"");
  try{
   const target=ref(db,"formwheelV2/rapidTradeQueueV1/"+user.uid);
   const result=await runTransaction(target,old=>old?.status==="pending"?undefined:{id,action,value,status:"pending",createdAt:serverTimestamp()},{applyLocally:false});
   if(!result.committed)throw new Error("다른 거래가 진행 중이에요.");
   if(ticket!==session)throw new Error("계정이 바뀌었어요. 거래 결과는 원래 계정에서 확인해 주세요.");
   currentJob=result.snapshot.val();queueState();return {queued:true,id};
  }finally{busy=false;}
 }
 if(!url)throw new Error("계정에 로그인하고 Rapid 서버 연결을 확인해 주세요.");
 if(busy)throw new Error("진행 중인 거래를 기다려 주세요.");
 const storageKey="fw_rapid_pending_v3_"+user.uid+"_"+action+"_"+key;
 let id=localStorage.getItem(storageKey);
 if(!id){id="rapid_"+crypto.randomUUID();localStorage.setItem(storageKey,id);}
 busy=true;
 try{
  const data=await request(user,url+"/transactions",{action,id,...fields});
  localStorage.removeItem(storageKey);
  if(ticket!==session)throw new Error("계정이 바뀌었어요. 거래 결과는 원래 계정에서 확인해 주세요.");
  return data.wallet;
 }catch(e){
  if(e.status===409)localStorage.removeItem(storageKey);
  throw e;
 }finally{busy=false;}
}
window.FormwheelRapidAccountV3={
 signIn:()=>signInWithPopup(auth,new GoogleAuthProvider()),
 creditExchange:amount=>trade("exchange",String(amount),{amount:String(amount)}),
 buy:productId=>trade("buy",productId,{productId}),
 refund:purchaseId=>trade("refund",purchaseId,{purchaseId}),
 getStatus:()=>({signedIn:!!auth.currentUser&&!auth.currentUser.isAnonymous,connected:!!endpoint||mode==="queued",mode,pending:currentJob?.status==="pending",job:currentJob}),
 getWallet:()=>wallet,
 getCatalog:()=>catalog,
 getDiagnostics:()=>{try{return JSON.parse(localStorage.getItem("formwheel_rapid_sync_audit_v1")||"[]")}catch{return []}}
};
// Older Clicker screens debit local scores after a successful call.
window.FormwheelRapidAccount={
 getStatus:()=>({...window.FormwheelRapidAccountV3.getStatus(),connected:false}),
 getDiagnostics:window.FormwheelRapidAccountV3.getDiagnostics,
 async creditExchange(){throw new Error("계정 환전은 Rapid 상점에서 이용해 주세요.");}
};
