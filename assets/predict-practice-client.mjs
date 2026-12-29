import {PRACTICE_PATH,nextPracticeRecord,validatePracticeRecord} from '../shared/predict-practice-sync.mjs?v=2';
const cfg={apiKey:'AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE',authDomain:'formwheel.firebaseapp.com',databaseURL:'https://formwheel-default-rtdb.firebaseio.com',projectId:'formwheel',appId:'1:431583088241:web:74e0e34ea1e3e1170c55d0'};
export async function createPracticeClient({onIdentity,onRecord,onError}){
 const [{getApps,initializeApp},{getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup},{getDatabase,ref,onValue,get,runTransaction,serverTimestamp}]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')]);
 const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp(cfg),auth=getAuth(app),db=getDatabase(app);
 let uid=null,unsubscribe=null;
 const authStop=onAuthStateChanged(auth,u=>{
  unsubscribe?.();unsubscribe=null;uid=u&&!u.isAnonymous&&u.emailVerified?u.uid:null;
  onIdentity(uid);
  if(uid){const captured=uid;unsubscribe=onValue(ref(db,PRACTICE_PATH+'/'+uid),s=>{if(uid!==captured)return;try{onRecord(captured,validatePracticeRecord(s.val()))}catch{onError(captured,'계정 저장 기록이 손상되어 거래를 잠갔어요.')}},()=>{if(uid===captured)onError(captured,'계정 기록 읽기가 차단되었습니다.')})}
 },()=>onError(uid,'로그인 상태를 확인할 수 없습니다.'));
 return {
  async signIn(){await signInWithPopup(auth,new GoogleAuthProvider())},
  async save(expectedUid,expected,payload){
   if(uid!==expectedUid||auth.currentUser?.uid!==expectedUid)throw Error('계정이 변경되었어요.');
   const target=ref(db,PRACTICE_PATH+'/'+expectedUid);
   // Populate local cached revision before transaction; conflict never overwrites.
   const initial=validatePracticeRecord((await get(target)).val());
   if(uid!==expectedUid||auth.currentUser?.uid!==expectedUid)throw Error('계정이 변경되었어요.');
   if((initial?.rev??0)!==expected)throw Error('다른 기기에서 기록이 바뀌었어요. 다시 시도해 주세요.');
   const result=await runTransaction(target,current=>{
    if(uid!==expectedUid||auth.currentUser?.uid!==expectedUid)return;
    return nextPracticeRecord(current,expected,payload,serverTimestamp());
   },{applyLocally:false});
   if(!result.committed)throw Error('다른 기기에서 기록이 바뀌었어요. 다시 시도해 주세요.');
   return validatePracticeRecord(result.snapshot.val());
  },disconnect(){unsubscribe?.();authStop()}
 };
}
