import {projectId,dayKey,advanceVisit} from "./form-rank-core.mjs";
const id=projectId(location.pathname);
const excluded=/^(chatgpt|chatgptcom|chatgpt\.com)$/i.test(new URLSearchParams(location.search).get("utm_source")||"");
if(id&&location.hostname==="semicolonxss.github.io"&&!excluded&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=="1"&&performance.getEntriesByType("navigation")[0]?.type!=="reload"){
 const [{initializeApp,getApps},{getAuth,onAuthStateChanged,signInAnonymously},{getDatabase,ref,runTransaction}]=await Promise.all([
 import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js")]);
 const config={"apiKey":"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE","authDomain":"formwheel.firebaseapp.com","databaseURL":"https://formwheel-default-rtdb.firebaseio.com","projectId":"formwheel","appId":"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
 const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
 let started=false,signing=false;
 const visible=()=>!document.hidden&&!document.prerendering;
 const record=async user=>{
  if(started||!visible()||!user)return;started=true;
  const at=Date.now(),day=dayKey(at),target=ref(db,"formwheelV2/formRankActivity/"+user.uid+"/"+id+"/"+day);
  try{
   const tx=await runTransaction(target,old=>advanceVisit(old,at),{applyLocally:false});
   if(!tx.snapshot.exists()||auth.currentUser?.uid!==user.uid)return;
   let active=0,last=Date.now(),interacted=0;
   const touch=e=>{if(e.isTrusted)interacted=Date.now()};
   window.addEventListener("pointerdown",touch,{passive:true});window.addEventListener("keydown",touch,{passive:true});
   const timer=setInterval(async()=>{
    const now=Date.now();if(visible()&&interacted&&now-interacted<30000)active+=Math.min(5000,now-last);last=now;
    if(auth.currentUser?.uid!==user.uid||dayKey(now)!==day||active>=60000){
     clearInterval(timer);window.removeEventListener("pointerdown",touch);window.removeEventListener("keydown",touch);
     if(active>=60000&&auth.currentUser?.uid===user.uid&&dayKey(now)===day)try{await runTransaction(target,old=>old&&!old.engaged?{...old,engaged:true}:undefined,{applyLocally:false});}catch(e){console.debug("FORM RANK engagement unavailable",e.code);}
    }
   },5000);
  }catch(e){console.debug("FORM RANK tracking unavailable",e.code);}
 };
 const start=user=>{if(user){void record(user)}else if(!signing&&visible()){signing=true;signInAnonymously(auth).catch(e=>console.debug("FORM RANK auth unavailable",e.code));}};
 onAuthStateChanged(auth,start);document.addEventListener("visibilitychange",()=>{if(visible())start(auth.currentUser)});
}
