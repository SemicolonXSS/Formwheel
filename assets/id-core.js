import {BADGES} from "./badge-catalog.js?v=20261108-healthcheck1";
/* Formwheel ID/Core bridge for Hub. Firebase SDK v10 modules. */
import {initializeApp,getApps,getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signOut,setPersistence,browserLocalPersistence} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,get,set,onValue,runTransaction} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(x=>x.name==="[DEFAULT]")||initializeApp(config);
const auth=getAuth(app), db=getDatabase(app);
// Explicitly retain Firebase authentication across reloads and browser restarts.
// A rejected persistence setup must be reported, not silently treated as logout.
const authPersistenceReady=setPersistence(auth,browserLocalPersistence);
// Wait for Firebase to restore persisted credentials before exposing login controls.
const authInitializationReady=auth.authStateReady();
const home=window.FormwheelHubHome, status=document.getElementById("fw-id-status"), login=document.getElementById("fw-id-login"), logout=document.getElementById("fw-id-logout");
let persistenceFailure=false;
const persistenceMessage="브라우저에서 로그인 저장소를 사용할 수 없어요. 사이트 데이터/쿠키 저장 설정을 확인한 뒤 페이지를 새로 고침해 주세요.";
const show=t=>{if(status)status.textContent=persistenceFailure&&["게스트 모드 · 기기에만 저장","로그인하면 다른 기기와 홈 설정이 동기화돼요."].includes(t)?persistenceMessage:t};
let uid=null,unsubscribe=null,applying=false,ready=false,accountGeneration=0,writeQueue=Promise.resolve();
const guestKey="fw:hub:guest:v1", ownerKey="fw:hub:home-owner:v1";
let guestSnapshot=null, homeOwner=null, activeAccount=false, guestReady=false;
function readGuest(){
 try{const raw=JSON.parse(localStorage.getItem(guestKey));if(raw&&typeof raw==="object"&&!Array.isArray(raw))guestSnapshot=clean(raw)}catch{}
 return guestSnapshot;
}
function keepGuest(){
 guestSnapshot=clean(home.read());
 try{localStorage.setItem(guestKey,JSON.stringify(guestSnapshot))}catch{}
}
function readOwner(){try{return localStorage.getItem(ownerKey)||homeOwner}catch{return homeOwner}}
function markOwner(owner){homeOwner=owner;try{localStorage.setItem(ownerKey,owner)}catch{}}
function applyHome(state){applying=true;try{home.apply(clean(state))}finally{applying=false}}
function preserveUnassigned(){
 // Legacy releases used one render key for both guests and members. Keep
 // unknown local history for manual recovery without attaching it to anyone.
 try{const unknown=clean(home.read()),key="fw:hub:home-unassigned:v1";
  if(!localStorage.getItem(key)&&(unknown.pinned.length||unknown.excluded.length||Object.keys(unknown.visits).length))localStorage.setItem(key,JSON.stringify(unknown));
 }catch{}
}
function enterGuest(){
 const saved=readGuest(),owner=readOwner();
 // A reload or sign-out from another page may leave a member's cached home
 // in the shared rendering key. Restore the guest snapshot, not that cache.
 if(!activeAccount&&!owner&&!saved)preserveUnassigned();
 if(activeAccount||owner!=="guest")applyHome(saved||{});
 activeAccount=false;guestReady=true;markOwner("guest");keepGuest();
}
// Do not flash a signed-out state while Firebase restores the previous session.
if(login){login.hidden=true;login.disabled=true}
if(logout)logout.hidden=true;
const clean=raw=>{
 const valid=new Set(homeIds());
 const ids=(list,max)=>[...new Set((Array.isArray(list)?list:[]).filter(x=>typeof x==="string"&&valid.has(x)))].slice(0,max);
 const visits={};Object.entries(raw?.visits||{}).forEach(([id,v])=>{if(!valid.has(id)||!v||typeof v!=="object")return;visits[id]={count:Math.max(0,Math.min(100000,Math.floor(Number(v.count)||0))),last:Math.max(0,Math.min(Date.now()+60000,Number(v.last)||0))}});
 return {version:1,pinned:ids(raw?.pinned,3),excluded:ids(raw?.excluded,100),visits};
};
function homeIds(){return (typeof projects==="undefined"?[]:projects).map(p=>p.name.toLowerCase())}
const path=userId=>ref(db,"formwheelV2/hubHomes/"+userId);
function merge(remote,local){
 const a=clean(remote),b=clean(local);
 const visits={...a.visits};
 for(const [id,v] of Object.entries(b.visits)){const old=visits[id];if(!old||v.last>old.last)visits[id]=v}
 return {version:1,pinned:a.pinned.length?a.pinned:b.pinned,excluded:[...new Set([...a.excluded,...b.excluded])],visits};
}
async function connect(user,ticket){
 if(!activeAccount){
  const saved=readGuest();
  // During persisted-auth restoration, the shared cache may belong to a
  // previous member. Never overwrite a known guest snapshot with that cache.
  const owner=readOwner();
  if(guestReady||(!saved&&owner==="guest"))keepGuest();
  if(!guestReady&&!owner&&!saved)preserveUnassigned();
  if(!guestReady&&owner!=="member:"+user.uid)applyHome(readGuest()||{});
 }
 activeAccount=true;guestReady=false;markOwner("member:"+user.uid);
 uid=user.uid;ready=false;
 login.hidden=true;logout.hidden=false;show("Formwheel ID 연결 중…");
 const thisUid=uid;
 try{
  const remote=(await get(path(thisUid))).val();
  if(ticket!==accountGeneration||thisUid!==uid||auth.currentUser?.uid!==thisUid)return;
  // Existing account settings take precedence. Retain the established guest
  // initialization only for a new cloud home, never seed it with member A.
  let resolved=remote?clean(remote):clean(readGuest()||{});
  if(!remote){
   // Another tab/device may create this member's home after our read.
   // A conditional initialization cannot overwrite an existing cloud home.
   const initial=resolved,result=await runTransaction(path(thisUid),current=>current===null?initial:undefined,{applyLocally:false});
   if(ticket!==accountGeneration||thisUid!==uid||auth.currentUser?.uid!==thisUid)return;
   resolved=clean(result.snapshot.val());
  }
  applyHome(resolved);
  if(ticket!==accountGeneration||thisUid!==uid||auth.currentUser?.uid!==thisUid)return;
  unsubscribe=onValue(path(uid),snapshot=>{
   if(ticket!==accountGeneration||thisUid!==uid||auth.currentUser?.uid!==thisUid)return;
   const next=snapshot.val();if(!next||applying)return;
   const remoteState=clean(next);
   if(JSON.stringify(home.read())!==JSON.stringify(remoteState)){applying=true;home.apply(remoteState);applying=false}
  },err=>{if(ticket===accountGeneration)show("동기화 읽기 오류: "+err.code)});
  ready=true;show("Formwheel ID 로그인됨 · 홈 설정 동기화 활성");
 }catch(error){if(ticket!==accountGeneration)return;applying=false;show("로그인은 되었지만 설정 동기화 실패: "+(error.code||"네트워크 또는 Rules 오류"))}
}
window.addEventListener("fw:hub:changed",event=>{
 if(applying)return;
 // Storage updates may originate in another tab during an account switch;
 // only actual local interactions should trigger an account write.
 if(event.detail?.source==="storage"){
  if(guestReady&&readOwner()==="guest")keepGuest();
  return;
 }
 if(guestReady&&!activeAccount){if(readOwner()==="guest")keepGuest();return}
 if(!ready||!uid)return;
 const id=uid,ticket=accountGeneration,next=clean(event.detail?.state);
 writeQueue=writeQueue.then(async()=>{if(ticket!==accountGeneration||id!==uid||auth.currentUser?.uid!==id)return;await set(path(id),next)}).catch(err=>{if(ticket===accountGeneration)show("저장 실패 · 로컬 설정은 유지됨: "+(err.code||"연결 오류"))});
});

const headerAvatar=document.getElementById("fw-header-avatar");
const FRAME_STYLES={기본:"none",브론즈:"3px solid #b77b49",실버:"3px solid #a8b2c6",골드:"3px solid #e5b845",다이아:"3px solid #63c9e7"};
function syncAvatarFrame(user=auth.currentUser){
 if(!headerAvatar)return;
 const key="fw:badge:frame:"+(user&&!user.isAnonymous?user.uid:"guest");
 let chosen="기본";
 try{chosen=localStorage.getItem(key)||"기본"}catch{}
 headerAvatar.style.setProperty("border",FRAME_STYLES[chosen]||"none","important");
 headerAvatar.style.setProperty("outline",chosen==="기본"?"none":"2px solid transparent","important");
 headerAvatar.style.setProperty("background-clip","padding-box","important");
 headerAvatar.style.boxSizing="border-box";
 headerAvatar.dataset.badgeFrame=chosen in FRAME_STYLES?chosen:"기본";
}
window.addEventListener("pageshow",()=>syncAvatarFrame());
window.addEventListener("focus",()=>syncAvatarFrame());
window.addEventListener("fw:badge:frame-changed",()=>syncAvatarFrame());
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncAvatarFrame()});
window.addEventListener("storage",event=>{if(event.key?.startsWith("fw:badge:frame:"))syncAvatarFrame()});

const guestProfile=()=>{try{return JSON.parse(localStorage.getItem("fw:profile:guest:v1"))||{}}catch{return {}}};
let profileUnsubscribe=null,featuredUnsubscribe=null;
const headerFeatured=document.getElementById("fw-header-featured");
const aqsBadges={welcome:{icon:"👋",title:"첫 발걸음"},daily:{icon:"📅",title:"꾸준한 탐험가"},explorer:{icon:"🧭",title:"프로젝트 여행자"},secret:{icon:"🔮",title:"메아리의 발견"}};
let aqsFeaturedUnsubscribe=null,legacyFeaturedId="",aqsFeaturedId="";
function paintFeatured(){
 if(!headerFeatured)return;
 const legacy=BADGES.find(b=>b.id===legacyFeaturedId);
 const aqs=aqsBadges[aqsFeaturedId];
 const selected=aqs||legacy;
 headerFeatured.hidden=!selected;
 headerFeatured.textContent=selected?.icon||"";
 headerFeatured.title=selected?"대표 업적 · "+selected.title:"";
}
let featuredGeneration=0,profileGeneration=0;
function syncFeatured(user){
 const ticket=++featuredGeneration;
 if(featuredUnsubscribe){featuredUnsubscribe();featuredUnsubscribe=null}
 if(aqsFeaturedUnsubscribe){aqsFeaturedUnsubscribe();aqsFeaturedUnsubscribe=null}
 legacyFeaturedId="";aqsFeaturedId="";
 if(!headerFeatured)return;
 const local=(()=>{try{return JSON.parse(localStorage.getItem("formwheel.aqs.v1"))}catch{return null}})();
 if(!user||user.isAnonymous){aqsFeaturedId=local?.unlocked?.[local?.featuredId]?local.featuredId:"";paintFeatured();return}
 paintFeatured();
 featuredUnsubscribe=onValue(ref(db,"formwheelV2/featuredBadges/"+user.uid),snap=>{if(ticket!==featuredGeneration)return;legacyFeaturedId=snap.val()||"";paintFeatured()},()=>{if(ticket!==featuredGeneration)return;legacyFeaturedId="";paintFeatured()});
 aqsFeaturedUnsubscribe=onValue(ref(db,"aqs/v1/users/"+user.uid),snap=>{
  if(ticket!==featuredGeneration)return;
  const data=snap.val();
  aqsFeaturedId=data?.unlocked?.[data.featuredId]?data.featuredId:"";
  paintFeatured();
 },()=>{if(ticket!==featuredGeneration)return;aqsFeaturedId=local?.unlocked?.[local?.featuredId]?local.featuredId:"";paintFeatured()});
}
window.addEventListener("storage",event=>{if(event.key!=="formwheel.aqs.v1")return;if(auth.currentUser&&!auth.currentUser.isAnonymous)return;syncFeatured(auth.currentUser)});

function syncProfile(user){
 const ticket=++profileGeneration;
 if(profileUnsubscribe){profileUnsubscribe();profileUnsubscribe=null}
 const display=p=>{if(!headerAvatar)return;const icon=["🎡","🎮","🦊","🐱","🚀","🌟","🎲","👑"].includes(p?.icon)?p.icon:"🎡";const color=/^#[0-9a-f]{6}$/i.test(p?.color||"")?p.color:"#6366f1";headerAvatar.textContent=icon;headerAvatar.style.backgroundColor=color;};
 if(!user||user.isAnonymous){display(guestProfile());return}
 profileUnsubscribe=onValue(ref(db,"formwheelV2/hubProfiles/"+user.uid),snap=>{if(ticket===profileGeneration)display(snap.val())},()=>{if(ticket===profileGeneration)display({})});
}
authPersistenceReady.catch(error=>{persistenceFailure=true;console.warn("Formwheel auth persistence unavailable",error);if(!auth.currentUser||auth.currentUser.isAnonymous)show(persistenceMessage);});
authInitializationReady.then(()=>{if(login)login.disabled=false}).catch(error=>{console.warn("Formwheel auth initialization failed",error);window.FormwheelAuthRecovery?.unavailable();});
onAuthStateChanged(auth,user=>{
 window.FormwheelAuthRecovery?.ready();
 const ticket=++accountGeneration;
 const switched=activeAccount&&uid&&user?.uid!==uid;
 if(switched){applying=true;try{home.apply(readGuest()||{pinned:[],excluded:[],visits:{}})}finally{applying=false}}
 syncProfile(user);
 syncFeatured(user);
 syncAvatarFrame(user);
 if(unsubscribe){unsubscribe();unsubscribe=null}ready=false;uid=null;
 if(!user||user.isAnonymous){enterGuest();login.hidden=false;logout.hidden=true;show(user?.isAnonymous?"게스트 모드 · 기기에만 저장":"로그인하면 다른 기기와 홈 설정이 동기화돼요.");return}
 connect(user,ticket);
},error=>{console.warn("Formwheel auth state unavailable",error);window.FormwheelAuthRecovery?.unavailable()});
/* GitHub Pages uses a different origin than Firebase Auth. Redirect login
   loses its result in browsers that partition cross-site storage.
   Keep sign-in in a user-initiated popup so Firebase can complete on this page. */
login?.addEventListener("click",async()=>{
 if(login.disabled)return;
 const ticket=accountGeneration;
 login.disabled=true;
 show("Google 로그인 창을 여는 중…");
 try{
  await authPersistenceReady;
  await authInitializationReady;
  await signInWithPopup(auth,new GoogleAuthProvider());
  // The auth observer may already have painted the final account/sync state.
  if(ticket===accountGeneration)show("로그인 확인 중…");
 }catch(e){
  console.error("Formwheel Google popup sign-in failed",e);
  if(ticket!==accountGeneration)return;
  const code=e?.code||"unknown";
  if(code==="auth/popup-closed-by-user"||code==="auth/cancelled-popup-request"){
   show("로그인을 취소했어요. 원할 때 Google 로그인 / 회원가입을 다시 눌러 주세요.");
  }else if(code==="auth/popup-blocked"){
   show("브라우저가 로그인 팝업을 차단했어요. 주소창 옆 팝업 차단 표시에서 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.");
  }else if(code==="auth/operation-not-supported-in-this-environment"){
   show("현재 브라우저에서는 Google 로그인 창을 열 수 없어요. 팝업을 지원하는 일반 브라우저에서 다시 시도해 주세요.");
  }else if(code==="auth/unauthorized-domain"){
   show("이 사이트의 Google 로그인이 아직 허용되지 않았어요. 운영자에게 문의해 주세요. (auth/unauthorized-domain)");
  }else if(code==="auth/unsupported-persistence"||code==="auth/web-storage-unsupported"){
   show(persistenceMessage);
  }else if(code==="auth/network-request-failed"){
   show("로그인 서버에 연결할 수 없어요. 인터넷 연결 상태를 확인한 뒤 다시 시도해 주세요.");
  }else{
   show("로그인 실패 · 다시 시도해 주세요. ("+code+")");
  }
 }finally{login.disabled=false}
});
logout?.addEventListener("click",async()=>{
 if(logout.disabled)return;
 const ticket=accountGeneration;
 logout.disabled=true;
 show("로그아웃 중…");
 try{await signOut(auth);if(ticket===accountGeneration)show("로그아웃 확인 중…")}catch(e){if(ticket===accountGeneration)show("로그아웃 실패 · 다시 시도해 주세요. ("+(e.code||"연결 오류")+")")}finally{logout.disabled=false}
});

window.FormwheelCore=Object.freeze({
 version:1,
 getUser:()=>auth.currentUser?{uid:auth.currentUser.uid,anonymous:auth.currentUser.isAnonymous}:null,
 readHome:()=>home.read(),
 logout:()=>signOut(auth),
 recordProjectOpen:(projectId)=>window.dispatchEvent(new CustomEvent("fw:project-open",{detail:{projectId}}))
});
