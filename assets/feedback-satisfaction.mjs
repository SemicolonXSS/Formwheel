import {features,feedbackRecord} from './satisfaction-core.mjs';
const form=document.getElementById('survey'),select=document.getElementById('feature'),submit=document.getElementById('submit'),status=document.getElementById('status');
for(const [id,name] of features)select.add(new Option(name,id));
let client=null;
async function connect(){
 if(client)return client;
 client=(async()=>{
 const [{initializeApp},{getAuth,setPersistence,browserLocalPersistence,signInAnonymously,signOut},{getDatabase,ref,set,get,serverTimestamp}]=await Promise.all([
 import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')]);
 const app=initializeApp({apiKey:'AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE',authDomain:'formwheel.firebaseapp.com',databaseURL:'https://formwheel-default-rtdb.firebaseio.com',projectId:'formwheel',appId:'1:431583088241:web:74e0e34ea1e3e1170c55d0'},'formwheel-satisfaction-v1');
 const auth=getAuth(app);await setPersistence(auth,browserLocalPersistence);await auth.authStateReady();if(auth.currentUser&&!auth.currentUser.isAnonymous)await signOut(auth);const user=auth.currentUser|| (await signInAnonymously(auth)).user;if(!user.isAnonymous)throw Error('게스트 인증 실패');return {user,db:getDatabase(app),ref,set,get,serverTimestamp};
 })().catch(e=>{client=null;throw e});return client;
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submit.disabled)return;const data=new FormData(form),feature=String(data.get('feature')),rating=Number(data.get('rating'));
 submit.disabled=true;status.textContent='의견을 확인하고 있어요…';
 try{
  const c=await connect(),record=feedbackRecord(c.user.uid,feature,rating,c.serverTimestamp()),path=c.ref(c.db,'formwheelFeedback/items/'+record.key);
  try{await c.set(path,record.value);status.textContent='의견을 보내 주셔서 고마워요. 관리자만 응답을 확인할 수 있습니다.';form.querySelectorAll('input[name="rating"]').forEach(el=>el.checked=false)}
  catch{
   // Existing immutable owner-private feedback keys prevent duplicate normal
   // submissions, including concurrent tabs. Never overwrite the first answer.
   try{const snap=await c.get(path);if(snap.exists()&&snap.val()?.uid===c.user.uid){status.textContent='이미 이 기능에 의견을 보냈어요. 최초 응답을 보존합니다.';return}}catch{}
   status.textContent='응답을 저장할 수 없어요. 연결을 확인한 후 다시 시도해 주세요.';
  }
 }catch{status.textContent='익명 인증 또는 연결을 사용할 수 없어요. 제출되지 않았습니다.'}
 finally{submit.disabled=false}
});
