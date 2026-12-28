// Read only the current Formwheel session and its explicitly configured nickname.
// Never sign in, sign out, request tokens, inspect email/displayName, or write database data.
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
export function sanitizeNickname(raw){
 if(typeof raw!=='string')return '';
 const value=raw.trim();
 // A user's Google account name/email must never be used as a fallback.
 if(value.length<2||value.length>16||value.includes('@')||/[\u0000-\u001f\u007f]/.test(value))return '';
 return value;
}
const unknown=()=>({state:'unavailable',nickname:'',nicknameState:'unavailable'});
const guest=()=>({state:'guest',nickname:'게스트',nicknameState:'guest'});
const identity=user=>user&&!user.isAnonymous&&typeof user.uid==='string'&&user.uid.length?user.uid:null;
export function bounded(promise,signal,ms=4500){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(Error('STOP'));return;}
  let finished=false;
  const finish=(fn,v)=>{if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(v)};
  const abort=()=>finish(reject,Error('STOP'));const timer=setTimeout(()=>finish(reject,Error('확인 시간 초과')),ms);
  signal?.addEventListener('abort',abort,{once:true});Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));
 });
}
// Dependency-injected reader for testable session race and privacy boundaries.
export function createAccountReader({ready,current,readNickname,onIdentityChange=()=>{},observe}){
 let observed=false,previous=null,unsubscribe=null;
 const attach=()=>{if(unsubscribe||!observe)return;previous=identity(current());observed=true;unsubscribe=observe(user=>{const next=identity(user);if(observed&&next!==previous)onIdentityChange();previous=next;observed=true;});};
 async function read({nickname=false,signal}={}){
  try{await bounded(ready(),signal);attach();}catch(e){if(signal?.aborted)throw Error('STOP');return unknown();}
  const user=current();const uid=identity(user);if(!uid)return guest();
  if(!nickname)return {state:'member',nickname:'',nicknameState:'not-requested'};
  try{
   const value=await bounded(readNickname(uid),signal);
   // Logout/account switch during an asynchronous read invalidates old data.
   if(identity(current())!==uid)return unknown();
   const safe=sanitizeNickname(value);
   return {state:'member',nickname:safe||'회원',nicknameState:safe?'set':'unset'};
  }catch(e){if(signal?.aborted)throw Error('STOP');if(identity(current())!==uid)return unknown();return {state:'member',nickname:'',nicknameState:'unavailable'};}
 }
 return{read,dispose:()=>{unsubscribe?.();unsubscribe=null;observed=false;previous=null;}};
}
let readerPromise=null;
const listeners=new Set();
export function onAccountIdentityChange(fn){listeners.add(fn);return()=>listeners.delete(fn);}
async function load(){
 const [{initializeApp,getApps},{getAuth,onAuthStateChanged},{getDatabase,ref,get}]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js")
 ]);
 const apps=getApps();const app=apps.find(a=>a.name==="[DEFAULT]"&&a.options.projectId==="formwheel")||apps.find(a=>a.options.projectId==="formwheel")||(apps.some(a=>a.name==="[DEFAULT]")?initializeApp(config,"formwheel-block-account"):initializeApp(config));
 const auth=getAuth(app),db=getDatabase(app);
 return createAccountReader({
  ready:()=>auth.authStateReady(),current:()=>auth.currentUser,
  observe:fn=>onAuthStateChanged(auth,fn),
  readNickname:async uid=>(await get(ref(db,"formwheelV2/hubProfiles/"+uid+"/nickname"))).val(),
  onIdentityChange:()=>{for(const fn of listeners)fn();}
 });
}
export async function readCurrentAccount(options={}){
 try{
  if(!readerPromise)readerPromise=load().catch(e=>{readerPromise=null;throw e;});
  const reader=await bounded(readerPromise,options.signal);return await reader.read(options);
 }catch(e){if(options.signal?.aborted)throw Error('STOP');return unknown();}
}
