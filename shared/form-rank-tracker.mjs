import {projectId,dayKey,advanceVisit} from "./form-rank-core.mjs";
import {claimVisibleTime} from "./visitor-time.js";
import {createStayWriter,classifyEntryChannel} from "./project-stay.mjs?v=20261229-a21";
const id=projectId(location.pathname,location.hash);
const excluded=/^(chatgpt|chatgptcom|chatgpt\.com)$/i.test((new URLSearchParams(location.search).get("utm_source")||"").trim());
const guard=Symbol.for("fw.project-stay.v1");
if(id&&location.hostname==="semicolonxss.github.io"&&!excluded&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=="1"&&!window[guard]){
 window[guard]=true;
 const [{initializeApp,getApps},{getAuth,onAuthStateChanged,signInAnonymously},{getDatabase,ref,runTransaction,get}]=await Promise.all([
 import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js")]);
 const config={"apiKey":"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE","authDomain":"formwheel.firebaseapp.com","databaseURL":"https://formwheel-default-rtdb.firebaseio.com","projectId":"formwheel","appId":"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
 const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config),auth=getAuth(app),db=getDatabase(app);

 let owner=null,writer=null,signing=false,active=0,rankTarget=null,rankDay=null,rankBusy=false,rankDone=false,rankRetryAt=0;
 let suspended=false,registration=null;
 const visible=()=>!suspended&&document.visibilityState==="visible"&&!document.prerendering&&projectId(location.pathname,location.hash)===id;
 const reload=performance.getEntriesByType("navigation")[0]?.type==="reload";
 const rankError=error=>{console.debug("FORM RANK tracking unavailable",error.code||error.message);return /permission[_ -]?denied/i.test(String(error.code||error.message))};
 async function registerRank(user){
  const job=registration,at=Date.now();
  if(!job||job.uid!==user?.uid||job.busy||job.done||!visible()||at<job.retryAt)return;
  // Retries belong to the original navigation, not a new visit. Staying within
  // the same day and well inside the 30-minute cooldown avoids double counts.
  if(dayKey(at)!==job.day||at-job.startedAt>300000){job.done=true;return;}
  const target=ref(db,"formwheelV2/formRankActivity/"+user.uid+"/"+id+"/"+job.day);
  job.busy=true;
  try{
   const snapshot=reload?await get(target):(await runTransaction(target,old=>advanceVisit(old,job.startedAt)?advanceVisit(old,at):undefined,{applyLocally:false})).snapshot;
   if(registration!==job||owner!==user.uid)return;
   job.done=true;
   if(snapshot.exists()){rankTarget=target;rankDay=job.day;rankDone=snapshot.val()?.engaged===true;void markEngaged();}
  }catch(error){
   if(registration===job){job.done=rankError(error);job.retryAt=Date.now()+15000;}
  }finally{job.busy=false;}
 }
 async function markEngaged(){
  if(rankDone||rankBusy||!rankTarget||active<60000||dayKey(Date.now())!==rankDay||Date.now()<rankRetryAt)return;
  const uid=owner,target=rankTarget;rankBusy=true;
  try{
   const result=await runTransaction(target,old=>old&&!old.engaged?{...old,engaged:true}:undefined,{applyLocally:false});
   if(owner===uid){rankDone=result.snapshot.val()?.engaged===true;if(!rankDone)rankRetryAt=Date.now()+15000;}
  }catch(error){if(owner===uid){rankDone=rankError(error);rankRetryAt=Date.now()+15000;}}
  finally{if(owner===uid)rankBusy=false;}
 }
 function start(user){
  if(!user||!visible()||owner===user.uid)return;
  writer?.stop();owner=user.uid;active=0;rankTarget=null;rankDay=null;rankBusy=false;rankDone=false;rankRetryAt=0;
  const uid=user.uid,target=ref(db,"formwheelV2/visitorStats/uniqueVisitors/"+uid);
  const startedAt=Date.now(),startedDay=dayKey(startedAt);
  registration={uid,day:startedDay,startedAt,retryAt:0,busy:false,done:false};
  writer=createStayWriter({user,id,now:Date.now,visible,attribution:classifyEntryChannel(location.search,document.referrer),
   claim:(...args)=>claimVisibleTime(...args,true),
   write:updater=>auth.currentUser?.uid===uid?runTransaction(target,updater,{applyLocally:false}):Promise.reject(Error("auth changed")),
   onSaved:ms=>{if(owner===uid&&dayKey(Date.now())===startedDay){active+=ms;void markEngaged();}},
   onError:error=>console.warn("Formwheel project duration unavailable",error.code||error.message)});
  void writer.sample();void registerRank(user);
 }
 function authChanged(user){
  if(owner&&owner!==user?.uid){writer?.stop();writer=null;owner=null;rankTarget=null;registration=null;}
  if(user)start(user);
  else if(!signing&&visible()){signing=true;signInAnonymously(auth).catch(error=>console.debug("FORM RANK auth unavailable",error.code)).finally(()=>{signing=false;});}
 }
 onAuthStateChanged(auth,authChanged);
 setInterval(()=>{void writer?.sample();if(visible())void registerRank(auth.currentUser);},15000);
 document.addEventListener("visibilitychange",()=>{void writer?.sample(visible());if(visible())authChanged(auth.currentUser);});
 window.addEventListener("hashchange",()=>{void writer?.sample(visible());if(visible())authChanged(auth.currentUser);});
 window.addEventListener("pagehide",()=>{suspended=true;void writer?.sample(false);});
 window.addEventListener("pageshow",()=>{suspended=false;void writer?.sample(visible());if(visible())authChanged(auth.currentUser);});
}

