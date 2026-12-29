/* Visible foreground accounting; no hidden or prerendered time. */
export function createVisibleClock(now,visible,maxGap=45000){
 let last=now,wasVisible=visible;
 return (at,nextVisible)=>{
  const delta=wasVisible?Math.min(maxGap,Math.max(0,at-last)):0;
  last=at;wasVisible=nextVisible;
  return delta;
 };
}
const CAMPAIGNS=new Set(["threads","youtube","instagram","naver","google","bing","search","blogger","blog","namu","namuwiki","game_share","share","a21","rewind","formwheel_daily","formwheel_recommendation","chatgpt","chatgptcom"]);
export function classifyEntryChannel(search="",referrer=""){
 const raw=(new URLSearchParams(search).get("utm_source")||"").trim().toLowerCase(),source=raw.replace(/[^a-z0-9_-]/g,"").slice(0,32);
 if(source)return {channel:CAMPAIGNS.has(source)?source:"other_campaign",method:"utm"};
 let host="";try{host=new URL(referrer).hostname.toLowerCase()}catch{}
 const at=(domain)=>host===domain||host.endsWith("."+domain);
 if(!host||at("semicolonxss.github.io"))return {channel:"direct_or_unknown",method:"referrer"};
 if(/(^|\.)google\.[a-z.]+$/.test(host)||at("naver.com")||at("bing.com")||at("daum.net"))return {channel:"search",method:"referrer"};
 if(at("youtube.com")||at("youtu.be"))return {channel:"youtube",method:"referrer"};
 if(at("threads.net")||at("threads.com"))return {channel:"threads",method:"referrer"};
 if(at("instagram.com"))return {channel:"instagram",method:"referrer"};
 if(at("namu.wiki"))return {channel:"namuwiki",method:"referrer"};
 if(/(^|\.)blogspot\.[a-z.]+$/.test(host))return {channel:"blogger",method:"referrer"};
 return {channel:"other_external",method:"referrer"};
}
export function addProjectTime(old,user,id,ms,at,attribution){
 if(old!==null&&(!old||typeof old!=="object"||Array.isArray(old)))return;
 const value=old||{firstSeen:at,accountType:user.isAnonymous?"guest":"account",totalMs:0,visitCount:1,lastCountedAt:at,lastVisitAt:at,...(attribution?{firstAttribution:attribution}:{})};
 const projectMs={...(value.projectMs||{})};
 const last=Math.max(Number(value.lastVisitAt)||0,at);
 projectMs[id]=(Number(projectMs[id])||0)+ms;
 return {...value,projectMs,totalMs:(Number(value.totalMs)||0)+ms,
  visitCount:(Number(value.visitCount)||1)+(at-(Number(value.lastVisitAt)||0)>1800000?1:0),
  lastCountedAt:Math.max(Number(value.lastCountedAt)||0,at),lastVisitAt:last};
}
/* The worker is per UID and per document. Acknowledged batches are never requeued.
 * Failed transactions are retried on the next tick, except permission denials.
 * In-flight writes are not duplicated on visibilitychange + pagehide. */
export function createStayWriter({user,id,now,visible,claim,write,attribution,onSaved=()=>{},onError=()=>{}}){
 const tick=createVisibleClock(now(),visible());
 let pending=0,busy=false,blocked=false,stopped=false,registered=false;
 async function sample(nextVisible=visible()){
  if(stopped||blocked)return;
  const at=now(),elapsed=tick(at,nextVisible);
  if(elapsed>0){
   let delta=0;
   try{delta=await claim(user.uid,elapsed,at)}catch(error){onError(error)}
   if(stopped||blocked)return;
   pending=Math.min(300000,pending+delta);
  }
  if(busy||(registered&&pending<1000)||(!registered&&!nextVisible&&pending<1000))return;
  const batch=Math.floor(pending/1000)*1000;
  pending-=batch;busy=true;
  try{
   const result=await write(old=>addProjectTime(old,user,id,batch,now(),attribution));
   if(!result.committed)throw Error("duration_transaction_not_committed");
   registered=true;
   if(!stopped&&batch)onSaved(batch);
  }catch(error){
   if(!stopped){
    blocked=/permission[_ -]?denied/i.test(String(error.code||error.message));
    if(!blocked)pending=Math.min(300000,pending+batch);
    onError(error);
   }
  }finally{busy=false;}
 }
 return {sample,stop(){stopped=true},get pending(){return pending}};
}
