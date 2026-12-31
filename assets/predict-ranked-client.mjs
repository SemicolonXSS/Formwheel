// The data adapter submits immutable intents only. Never submit local chip totals.
import {RANKED_PATH,MOD_PATH} from '../shared/predict-ranked-core.mjs?v=5';
const config={apiKey:'AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE',authDomain:'formwheel.firebaseapp.com',databaseURL:'https://formwheel-default-rtdb.firebaseio.com',projectId:'formwheel',appId:'1:431583088241:web:74e0e34ea1e3e1170c55d0'};
export async function createRankedClient({onIdentity,onAccount,onError,onModeration=()=>{}}){
 const [{initializeApp,getApps},{getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup},{getDatabase,ref,set,onValue,serverTimestamp}]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')
 ]);
 const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
 let user=null,current=null,unsubscribe=null,modStop=null,moderation=null,isAdmin=false;
 const authStop=onAuthStateChanged(auth,next=>{
  unsubscribe?.();modStop?.();unsubscribe=modStop=null;user=next&&!next.isAnonymous&&next.emailVerified?next:null;current=moderation=null;isAdmin=user?.email==='not404spam@gmail.com';onIdentity(!!user,isAdmin);onModeration(null);
  if(isAdmin)modStop=onValue(ref(db,RANKED_PATH+'/'+MOD_PATH+'/'+user.uid),snap=>{moderation=snap.val();onModeration(moderation)},()=>onError('관리 요청 읽기 권한을 확인하지 못했습니다.'));
  if(user)unsubscribe=onValue(ref(db,RANKED_PATH+'/accounts/'+user.uid),snap=>{current=snap.val();onAccount(current)},()=>onError('공식 계정 읽기 권한을 확인하지 못했습니다.'));
 },()=>onError('Google 로그인 상태를 확인하지 못했습니다.'));
 return {
  async signIn(){if(!user)await signInWithPopup(auth,new GoogleAuthProvider())},
  async submit(kind,projectId='',stake=0,nickname){
   if(!user||auth.currentUser?.uid!==user.uid)throw Error('Google 로그인 후 이용해 주세요.');
   if(current?.request)throw Error('이전 요청이 아직 처리 중입니다.');
   const seq=(Number.isSafeInteger(current?.seq)?current.seq:0)+1;
   await set(ref(db,RANKED_PATH+'/accounts/'+user.uid+'/request'),{seq,kind,projectId,stake,createdAt:serverTimestamp(),...(kind==='rename'?{nickname}:{})});
  },
  async moderate(kind,alias,projectId='',nickname=''){
   if(!isAdmin||auth.currentUser?.uid!==user?.uid||auth.currentUser?.email!=='not404spam@gmail.com')throw Error('관리자 전용');
   if(moderation?.request)throw Error('이전 관리 요청 처리 중');
   const seq=(Number.isSafeInteger(moderation?.seq)?moderation.seq:0)+1;
   await set(ref(db,RANKED_PATH+'/'+MOD_PATH+'/'+user.uid+'/request'),{seq,kind,alias,projectId,nickname,createdAt:serverTimestamp()});
  },
  disconnect(){unsubscribe?.();modStop?.();authStop()}
 };
}
