/* Shared direct-entry visitor counter. Preserves existing UID records. */
import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,runTransaction} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config);
const auth=getAuth(app),db=getDatabase(app);
// Only explicitly reviewed, non-restricted Hub games use the additional country lookup.
import {classifyEntryChannel} from "./project-stay.mjs?v=20261229-a21";
import {projectId} from "./form-rank-core.mjs";
const countryGames=new Map([["polyrhythm.html","Polyrhythm"],["optical-chaos.html","Optical-Chaos"],["afterbeat.html","Afterbeat"],["sudoku.html","Sudoku"],["escape.html","Escape"]]);
const route=location.pathname.split("/").filter(Boolean);
const countryGame=route[0]==="Formwheel"&&route.length===2?countryGames.get(route[1].toLowerCase()):null;
const project=countryGame||(route[0]||"Formwheel").replace(/^Formwheel_?/i,"")||"Hub";
const tracked=location.hostname==="semicolonxss.github.io"&&Boolean(projectId(location.pathname,location.hash));
const excluded=Boolean(countryGame||tracked)&&/^(chatgpt|chatgptcom|chatgpt\.com)$/i.test((new URLSearchParams(location.search).get("utm_source")||"").trim());
const optedOut=()=>{try{return localStorage.getItem("fw-country-optout")==="1"||navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"}catch{return true}};
function offerCountry(user,record){
 if(!countryGame||excluded||record?.firstCountryCode||optedOut())return;
 const notice=document.createElement("aside");notice.id="fw-direct-country-notice";
 notice.style.cssText="position:fixed;bottom:8px;left:8px;max-width:min(360px,calc(100vw - 16px));box-sizing:border-box;z-index:1000;padding:8px 10px;background:#182235;color:white;border:1px solid #64748b;border-radius:8px;font:12px/1.4 system-ui;text-align:left";
 notice.append(document.createTextNode("국가 통계 · 5초 뒤 ipapi.co에서 IP 기반 국가만 확인합니다. "));
 const link=document.createElement("a");link.href="./privacy.html";link.textContent="개인정보 안내";link.style.color="#bfdbfe";
 const stop=document.createElement("button");stop.type="button";stop.textContent="자동 집계 끄기";stop.style.cssText="display:block;font:inherit;margin-top:5px;padding:4px 7px;cursor:pointer";
 let stopped=false;
 stop.onclick=()=>{stopped=true;try{localStorage.setItem("fw-country-optout","1")}catch{}notice.remove()};
 notice.append(link,stop);document.body.append(notice);
 const allowed=()=>!stopped&&!optedOut()&&auth.currentUser?.uid===user.uid;
 const lookup=async(attempt=0)=>{
  if(!allowed()){notice.remove();return}
  const cacheKey="fw-country-cache:"+user.uid;
  let cache;try{cache=JSON.parse(sessionStorage.getItem(cacheKey)||"null")}catch{}
  if(cache?.retryAfter>Date.now()){if(attempt<2)setTimeout(()=>lookup(attempt+1),Math.max(1000,cache.retryAfter-Date.now()));else notice.remove();return}
  try{
   let code=cache?.expires>Date.now()?cache.code:null;
   if(!code){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
    try{const response=await fetch("https://ipapi.co/country/",{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:controller.signal});if(!response.ok)throw Error("country lookup failed");code=(await response.text()).trim().toUpperCase()}finally{clearTimeout(timer)}
   }
   if(!/^[A-Z]{2}$/.test(code)||["ZZ","XX","EU","UN","QO"].includes(code)||!new Intl.DisplayNames(["ko"],{type:"region",fallback:"none"}).of(code))throw Error("invalid country");
   if(!allowed()){notice.remove();return}
   try{sessionStorage.setItem(cacheKey,JSON.stringify({code,expires:Date.now()+3600000}))}catch{}
   const result=await runTransaction(ref(db,key+user.uid),current=>current&&!current.firstCountryCode?{...current,firstCountryCode:code}:undefined,{applyLocally:false});
   if(!result.committed&&!result.snapshot.val()?.firstCountryCode)throw Error("country not saved");
   notice.remove();
  }catch(error){
   const reason=String(error.code||error.message||"");
   if(attempt<2&&allowed()&&!/permission[_ -]?denied|invalid country/i.test(reason)){
    try{sessionStorage.setItem(cacheKey,JSON.stringify({retryAfter:Date.now()+300000}))}catch{}
    setTimeout(()=>lookup(attempt+1),300000);
   }else notice.remove();
   console.warn("Country statistics unavailable",reason);
  }
 };
 setTimeout(()=>lookup(),5000);
}
const key="formwheelV2/visitorStats/uniqueVisitors/";
const sessionKey="fw:visitor:last-counted:"+project;
let processing=false,recordedUid="";
onAuthStateChanged(auth,async user=>{
 if(excluded)return;
 if(!user){try{await signInAnonymously(auth)}catch(e){console.warn("Visitor authentication unavailable",e.code||e)}return}
 if(processing||recordedUid===user.uid)return;
 processing=true;
 try{
  const now=Date.now();
  const result=await runTransaction(ref(db,key+user.uid),old=>{
   if(old!==null&&(!old||typeof old!=="object"))return;
   const previous=old||{};
   const last=Number(previous.lastVisitAt)||0;
   const nextVisit=!last||now-last>30*60*1000;
   const projectVisits={...(previous.projectVisits||{})};
   projectVisits[project]=(Number(projectVisits[project])||0)+(!projectVisits[project]||nextVisit?1:0);
   return {...previous,...(!old&&tracked&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=="1"?{firstAttribution:classifyEntryChannel(location.search,document.referrer)}:{}),firstSeen:previous.firstSeen||now,accountType:previous.accountType||(user.isAnonymous?"guest":"account"),totalMs:Number(previous.totalMs)||0,projectMs:previous.projectMs||{},visitCount:(Number(previous.visitCount)||0)+(nextVisit?1:0),lastCountedAt:now,lastVisitAt:now,projectVisits};
  },{applyLocally:false});
  if(result.committed){recordedUid=user.uid;offerCountry(user,result.snapshot.val())}
 }catch(e){console.warn("Direct project visit count unavailable; check Firebase Rules",e.code||e)}
 finally{processing=false}
});


/* FORM RANK: exact public project routes only; no protected or account pages. */
if(location.hostname==="semicolonxss.github.io"&&["/formwheel/predict.html","/formwheel/genesis.html","/formwheel/nexus.html","/formwheel/time-capsule.html","/formwheel/passport.html","/formwheel/hall-of-fame.html","/formwheel/sns.html","/formwheel/rapid-2.html","/formwheel_form","/formwheel_note","/formwheel_chat","/formwheel_wheelb","/formwheel_diceduel","/formwheel_fate","/formwheel_risk","/formwheel/ctf.html","/formwheel/eokgga.html","/formwheel/escape.html","/formwheel/prompt.html","/formwheel/two.html","/formwheel/dual-orbit.html","/formwheel/loop.html","/formwheel/polyrhythm.html","/formwheel/pulse.html","/formwheel/fork-lab.html","/formwheel/impact-map.html","/formwheel/project-rush.html","/formwheel/unite.html","/formwheel/secol-lab.html","/formwheel/afterbeat.html","/formwheel/workshop","/formwheel/typing.html","/formwheel/tycoon","/formwheel_ruletory","/formwheel/grid.html","/formwheel/pixel-war.html","/formwheel/atom.html","/formwheel/optical-chaos-v4.html","/formwheel/alarm.html","/formwheel/random-lab.html","/formwheel/code.html","/formwheel/daily-challenge.html","/formwheel/beta-lab.html","/formwheel/festival.html","/formwheel/party.html","/formwheel/sudoku.html","/formwheel/calendar.html","/formwheel/edu.html","/formwheel/sports","/formwheel/board","/formwheel_sync","/formwheel_scribble","/formwheel_whiteboard","/formwheel_paint","/formwheel_animation","/formwheel_mix","/formwheel_glitch","/formwheel_maze","/formwheel_wheel","/formwheel_quiz","/formwheel_decode","/formwheel_edit","/formwheel_tool","/formwheel_vote","/formwheel_check","/formwheel_ai","/formwheel_wiki","/formwheel_aqs","/formwheel_spotlight","/formwheel_story","/formwheel_pvp","/formwheel_territory","/formwheel_cook","/formwheel_button","/formwheel_battle","/formwheel_bomb","/formwheel_reflex","/formwheel_spy","/formwheel_clicker","/formwheel_marble","/formwheel_gcrown","/formwheel_time","/formwheel_music","/formwheel_piano","/formwheel_balance","/formwheel_vault","/formwheel/optical-chaos.html","/formwheel/optical-chaos-v2.html","/formwheel/optical-chaos-v3.html"].includes(location.pathname.toLowerCase().replace(/\/index\.html$/,"").replace(/\/$/,""))){import("https://semicolonxss.github.io/Formwheel/shared/form-rank-tracker.mjs").catch(()=>{});}
