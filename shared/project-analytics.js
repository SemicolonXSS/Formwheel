/* Visible-time analytics. A shared sampler avoids counting overlapping tabs twice. */
import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,runTransaction} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {claimVisibleTime} from "./visitor-time.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config);
const auth=getAuth(app),db=getDatabase(app);
const root="formwheelV2/visitorStats/uniqueVisitors";
const raw=new URL(import.meta.url).searchParams.get("project")||location.pathname.split("/").filter(Boolean)[0]||"Hub";
const project=String(raw).replace(/^Formwheel_/i,"").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,50)||"Hub";
let uid=null,lastTick=Date.now(),busy=false,pendingMs=0,generation=0;
const visible=()=>document.visibilityState==="visible"&&!document.prerendering;
async function flush(force=false){
 const owner=uid;if(!owner||auth.currentUser?.uid!==owner)return;
 const now=Date.now(),elapsed=Math.min(45000,Math.max(0,now-lastTick));lastTick=now;
 if(force||visible()){
  const delta=await claimVisibleTime(owner,elapsed,now);
  if(owner!==uid)return;
  pendingMs=Math.min(300000,pendingMs+delta);
 }
 if(busy||pendingMs<1000)return;
 const batch=Math.floor(pendingMs/1000)*1000;pendingMs-=batch;busy=true;
 try{
  const result=await runTransaction(ref(db,root+"/"+owner),current=>{
   const value=current&&typeof current==="object"?current:{firstSeen:now,accountType:auth.currentUser?.isAnonymous?"guest":"account",totalMs:0,visitCount:1};
   const projectMs={...(value.projectMs||{})};projectMs[project]=(Number(projectMs[project])||0)+batch;
   return {...value,totalMs:(Number(value.totalMs)||0)+batch,projectMs,lastVisitAt:now,lastCountedAt:now};
  },{applyLocally:false});
  if(!result.committed)throw Error("duration_transaction_not_committed");
 }catch(e){if(uid===owner)pendingMs=Math.min(300000,pendingMs+batch);console.warn("Formwheel project analytics:",e.code||e.message);}
 finally{busy=false;}
}
async function register(user,ticket){
 const owner=user.uid,now=Date.now();
 try{
  const result=await runTransaction(ref(db,root+"/"+owner),current=>{
   if(current===null)return {firstSeen:now,accountType:user.isAnonymous?"guest":"account",totalMs:0,projectMs:{},visitCount:1,lastVisitAt:now,lastCountedAt:now};
   if(!current||typeof current!=="object")return;
   return {...current,visitCount:(Number(current.visitCount)||1)+(now-(Number(current.lastVisitAt)||0)>1800000?1:0),lastVisitAt:now,lastCountedAt:now};
  },{applyLocally:false});
  if(ticket!==generation||auth.currentUser?.uid!==owner)return;
  if(!result.committed)throw Error("visitor_transaction_not_committed");
  uid=owner;lastTick=Date.now();
 }catch(e){console.warn("Formwheel visitor registration:",e.code||e.message);}
}
onAuthStateChanged(auth,user=>{
 const ticket=++generation;uid=null;pendingMs=0;lastTick=Date.now();
 if(user)void register(user,ticket);
 else signInAnonymously(auth).catch(e=>console.warn("Formwheel guest analytics disabled",e.code||e.message));
});
setInterval(()=>flush(),15000);
document.addEventListener("visibilitychange",()=>{if(!visible())void flush(true);else lastTick=Date.now();});
window.addEventListener("pagehide",()=>flush(visible()));

/* FORM RANK: exact public project routes only; no protected or account pages. */
if(location.hostname==="semicolonxss.github.io"&&["/formwheel/ctf.html","/formwheel/eokgga.html","/formwheel/escape.html","/formwheel/prompt.html","/formwheel/two.html","/formwheel/dual-orbit.html","/formwheel/loop.html","/formwheel/polyrhythm.html","/formwheel/pulse.html","/formwheel/fork-lab.html","/formwheel/impact-map.html","/formwheel/project-rush.html","/formwheel/unite.html","/formwheel/secol-lab.html","/formwheel/afterbeat.html","/formwheel/workshop","/formwheel/typing.html","/formwheel/tycoon","/formwheel_ruletory","/formwheel/grid.html","/formwheel/pixel-war.html","/formwheel/atom.html","/formwheel/optical-chaos-v4.html","/formwheel/alarm.html","/formwheel/random-lab.html","/formwheel/code.html","/formwheel/daily-challenge.html","/formwheel/beta-lab.html","/formwheel/festival.html","/formwheel/party.html","/formwheel/sudoku.html","/formwheel/calendar.html","/formwheel/edu.html","/formwheel/sports","/formwheel/board","/formwheel_sync","/formwheel_scribble","/formwheel_whiteboard","/formwheel_paint","/formwheel_animation","/formwheel_mix","/formwheel_glitch","/formwheel_maze","/formwheel_wheel","/formwheel_quiz","/formwheel_decode","/formwheel_edit","/formwheel_tool","/formwheel_vote","/formwheel_check","/formwheel_ai","/formwheel_wiki","/formwheel_aqs","/formwheel_spotlight","/formwheel_story","/formwheel_pvp","/formwheel_territory","/formwheel_cook","/formwheel_button","/formwheel_battle","/formwheel_bomb","/formwheel_reflex","/formwheel_spy","/formwheel_clicker","/formwheel_marble","/formwheel_gcrown","/formwheel_time","/formwheel_music","/formwheel_piano","/formwheel_balance","/formwheel_vault","/formwheel/optical-chaos.html","/formwheel/optical-chaos-v2.html","/formwheel/optical-chaos-v3.html"].includes(location.pathname.toLowerCase().replace(/\/index\.html$/,"").replace(/\/$/,""))){import("https://semicolonxss.github.io/Formwheel/shared/form-rank-tracker.mjs").catch(()=>{});}
