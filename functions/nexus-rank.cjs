'use strict';
// Participation league, separate from unverified local game records.
// No client-submitted score, no game achievement claims.
const {createHash}=require('node:crypto');
const groups=[['polyrhythm','afterbeat'],['reflex'],['sudoku','optical-chaos-v4'],['pvp'],['escape'],['ruletory'],['code'],['edu']];
const dayAt=t=>Math.floor((t+9*3600000)/86400000);
function scoreActivity(activity,day){
 let score=0;
 for(let d=day-6;d<=day;d++)for(const group of groups){
  if(group.some(p=>{const row=activity?.[p]?.[String(d)];return row?.engaged===true&&Number.isInteger(row.count)&&row.count>=1&&row.count<=48&&Number.isSafeInteger(row.lastAt)&&dayAt(row.lastAt)===d}))score++;
 }
 return score;
}
function buildRank(db){
 const {onCall,HttpsError}=require('firebase-functions/v2/https');
 return onCall({region:'us-central1',maxInstances:3},async req=>{
  if(!req.auth||req.auth.token.firebase?.sign_in_provider==='anonymous')throw new HttpsError('unauthenticated','정식 계정이 필요합니다.');
  const uid=req.auth.uid,day=dayAt(Date.now()),action=req.data?.action;
  const base=db.ref('formwheelV2/nexusParticipation/v1/'+day);
  const id=createHash('sha256').update(day+':'+uid).digest('hex').slice(0,24);
  if(action==='leave'){await base.child(id).remove();return {day,rows:[]}}
  if(action==='join'){
   const activity=(await db.ref('formwheelV2/formRankActivity/'+uid).get()).val();
   const score=scoreActivity(activity,day);
   await base.child(id).set({score,alias:'Nexus-'+id.slice(0,8)});
  }else if(action!=='list')throw new HttpsError('invalid-argument','지원하지 않는 작업입니다.');
  const snap=await base.orderByChild('score').limitToLast(30).get(),rows=[];
  snap.forEach(child=>{const v=child.val();if(Number.isInteger(v?.score)&&v.score>=0&&v.score<=56&&/^Nexus-[a-f0-9]{8}$/.test(v.alias))rows.push({alias:v.alias,score:v.score,me:child.key===id})});
  rows.sort((a,b)=>b.score-a.score||a.alias.localeCompare(b.alias));
  return {day,rows};
 });
}
module.exports={buildRank,scoreActivity,dayAt};
