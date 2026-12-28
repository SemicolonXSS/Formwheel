import {operation,apply,WalletError} from './wallet.mjs';
export const QUEUE_PATH='formwheelV2/rapidTradeQueueV1';
export const STATUS_PATH='formwheelV2/rapidTradeStatusV1';
export function parseQueued(req){
 if(!req||req.status!=='pending'||typeof req.value!=='string')throw new WalletError('거래 요청 형식이 올바르지 않아요.');
 const fields=req.action==='exchange'?{amount:req.value}:req.action==='buy'?{productId:req.value}:req.action==='refund'?{purchaseId:req.value}:{};
 return operation({action:req.action,id:req.id,...fields});
}
export async function processRapidRequest(db,auth,uid,req,now=Date.now()){
 const ref=db.ref(QUEUE_PATH).child(uid);
 const settle=async(status,message)=>{
  await ref.get();
  const result=await ref.transaction(cur=>cur===null?null:cur.status==='pending'&&cur.id===req.id&&cur.action===req.action&&cur.value===req.value?{...cur,status,message,completedAt:Math.max(now,req.createdAt)}:undefined,undefined,false);
  return result.committed&&result.snapshot.val()?.id===req.id&&result.snapshot.val()?.status===status;
 };
 try{
  const op=parseQueued(req);
  if(!Number.isSafeInteger(req.createdAt)||req.createdAt>now+60000||req.createdAt<1)throw new WalletError('거래 신청 시각이 올바르지 않아요.');
  const user=await auth.getUser(uid).catch(err=>{if(err.code==='auth/user-not-found')return null;throw err;});
  if(!user||user.disabled||user.emailVerified!==true||!user.email)throw new WalletError('인증된 Formwheel 계정이 필요해요.');
  if((await db.ref('formwheelV2/bans').child(uid).get()).exists())throw new WalletError('제한된 계정입니다.');
  const wallet=db.ref('formwheelV2/rapidWallets').child(uid);
  const initial=(await wallet.get()).val();let first=true,failure;
  const result=await wallet.transaction(cur=>{if(first&&cur===null&&initial!==null){first=false;return null;}first=false;try{failure=null;return apply(cur,op,Math.max(now,req.createdAt),{refundRequestedAt:req.createdAt})}catch(e){failure=e;return undefined;}},undefined,false);
  if(!result.committed||!result.snapshot.exists()){if(failure instanceof WalletError)throw failure;throw Error('Wallet transaction was not committed');}
  return {settled:await settle('done','서버 거래가 완료됐어요.'),status:'done'};
 }catch(e){
  if(e instanceof WalletError)return {settled:await settle('error',e.message),status:'error'};
  throw e;
 }
}
export async function syncRapidQueue(db,auth,now=Date.now()){
 const snap=await db.ref(QUEUE_PATH).orderByChild('status').equalTo('pending').limitToFirst(50).get();
 const entries=Object.entries(snap.val()||{}).sort((a,b)=>(a[1].createdAt||0)-(b[1].createdAt||0));let processed=0,errors=0;
 for(let i=0;i<entries.length;i+=5){await Promise.all(entries.slice(i,i+5).map(async([uid,req])=>{try{const r=await processRapidRequest(db,auth,uid,req,Date.now());if(r.settled)processed++;}catch(e){errors++;console.error('Rapid request retry needed',e.code||e.name)}}));}
 await db.ref(STATUS_PATH).set({updatedAt:Date.now(),enabled:errors===0});
 console.log(JSON.stringify({rapidQueueSync:true,processed,errors}));
 if(errors)throw Error('Rapid request processing had retryable errors');
 return {processed,errors};
}
