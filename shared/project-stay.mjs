/* Visible foreground accounting; no hidden or prerendered time. */
export function createVisibleClock(now,visible,maxGap=45000){
 let last=now,wasVisible=visible;
 return (at,nextVisible)=>{
  const delta=wasVisible?Math.min(maxGap,Math.max(0,at-last)):0;
  last=at;wasVisible=nextVisible;
  return delta;
 };
}
export function addProjectTime(old,user,id,ms,at){
 if(old!==null&&(!old||typeof old!=="object"||Array.isArray(old)))return;
 const value=old||{firstSeen:at,accountType:user.isAnonymous?"guest":"account",totalMs:0,visitCount:1,lastCountedAt:at,lastVisitAt:at};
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
export function createStayWriter({user,id,now,visible,claim,write,onSaved=()=>{},onError=()=>{}}){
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
   const result=await write(old=>addProjectTime(old,user,id,batch,now()));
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
