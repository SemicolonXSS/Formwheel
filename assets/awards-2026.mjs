import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onIdTokenChanged,GoogleAuthProvider,signInWithPopup,signOut,signInAnonymously,setPersistence,browserLocalPersistence,linkWithPopup} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase,ref,onValue,get,set,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {candidates,labels,phase,searchCandidates,tally,ranking} from './awards-2026-model.mjs';
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
const R=path=>ref(db,'formwheelV2/awards/2026/'+path), $=id=>document.getElementById(id);
let user=null,admin=false,offset=0,clock=false,online=false,selected='',saved='',voteReady=false,busy=false,stopVote=()=>{},stopResults=null,results=null,generation=0,lastPhase='',authChecked=false,guestAttempted=false,guestPending=false;
const say=t=>$('message').textContent=t;
const error=e=>/permission[_-]denied/i.test(e?.code||e?.message||'')?'권한이 없거나 Firebase Rules가 아직 적용되지 않았습니다.':'연결 또는 요청 실패. 다시 시도해 주세요.';
const current=()=>clock?phase(Date.now()+offset):'loading';
const signed=()=>!!user&&auth.currentUser?.uid===user.uid;
async function connectGuest(){
 if(!authChecked||auth.currentUser||guestPending||guestAttempted||!online||current()!=='open')return;
 guestAttempted=true;guestPending=true;$('account').textContent='게스트 연결 중…';
 try{await setPersistence(auth,browserLocalPersistence);if(!auth.currentUser)await signInAnonymously(auth)}catch(e){$('account').textContent='게스트 연결 실패 · Google 로그인 또는 새로고침';say(e?.code==='auth/operation-not-allowed'?'Firebase Console에서 익명 인증을 활성화해야 합니다.':'게스트 인증 실패. 다시 시도해 주세요.')}finally{guestPending=false;sync()}
}
function draw(){
 const list=$('candidates'),items=searchCandidates($('search').value,$('category').value);
 list.replaceChildren();$('count').textContent=items.length+' / '+candidates.length+'개 프로젝트';
 if(!items.length){const p=document.createElement('p');p.textContent='검색 결과가 없습니다.';list.append(p)}
 for(const p of items){
  const label=document.createElement('label');label.className='candidate';
  const radio=document.createElement('input');radio.type='radio';radio.name='project';radio.value=p.id;radio.checked=selected===p.id;
  radio.addEventListener('change',()=>{selected=p.id;sync()});
  const span=document.createElement('span');span.textContent=p.icon+' '+p.name;
  const small=document.createElement('small');small.textContent=(labels[p.category]||'')+(p.mergedInto?' · '+p.mergedInto+' 통합':'')+(saved===p.id?' · 내 투표':'');
  span.append(small);label.append(radio,span);list.append(label);
 }
 sync();
}
function sync(){
 const state=current(),p=candidates.find(p=>p.id===selected);
 $('phase').textContent=state==='open'?'🟢 투표 진행 중 · 12월 31일까지':state==='closed'?'투표 마감 · 2026년 기록':state==='before'?'12월 26일 투표 시작':'서버 시간 확인 중…';
 $('selection').textContent=p?'선택: '+p.name:'선택된 프로젝트 없음';
 $('submit').textContent=saved?(saved===selected?'투표 완료':'투표 변경'):'투표하기';
 $('submit').disabled=state!=='open'||!signed()||!voteReady||!online||busy||!p||selected===saved;
 $('publish').hidden=!(state==='closed'&&admin&&!results);
 $('publish').disabled=busy||!online;
}
function renderResults(){
 const winners=$('winners'),ranks=$('ranks');winners.replaceChildren();ranks.replaceChildren();
 $('allResults').hidden=!results;
 if(!results){$('resultStatus').textContent='마감 후 관리자 최종 집계 및 공개를 기다리고 있습니다.';sync();return}
 const rows=ranking(results.counts),total=rows.reduce((n,p)=>n+p.votes,0);
 $('resultStatus').textContent=total?'최종 유효 투표 '+total.toLocaleString()+'표 · 동점은 공동 순위':'유효 투표가 없습니다.';
 for(const p of rows){
  const li=document.createElement('li');li.textContent=p.rank+'위 '+p.name+' · '+p.votes.toLocaleString()+'표';li.style.listStyle='none';ranks.append(li);
  if(p.rank<=3){const card=document.createElement('div');card.className='winner';const a=document.createElement('a');a.href=p.url;a.textContent=['','🥇','🥈','🥉'][p.rank]+' '+p.rank+'위 '+p.name;card.append(a,document.createTextNode(' · '+p.votes.toLocaleString()+'표'));winners.append(card)}
 }
 sync();
}
function refresh(){
 const state=current();
 if(state!==lastPhase){lastPhase=state;if(state==='closed'&&!stopResults){stopResults=onValue(R('results'),s=>{results=s.val();renderResults()},e=>{$('resultStatus').textContent=error(e)})}}
 sync();void connectGuest();
}
onValue(ref(db,'.info/serverTimeOffset'),s=>{offset=Number(s.val())||0;clock=true;refresh()},()=>say('서버 시간을 확인하지 못했습니다.'));
onValue(ref(db,'.info/connected'),s=>{online=s.val()===true;refresh()});
setInterval(refresh,1000);
onIdTokenChanged(auth,async u=>{
 const sameUid=!!u&&user?.uid===u.uid,fromGuestInit=!user&&u?.isAnonymous,previousSelection=selected;
 const g=++generation;stopVote();stopVote=()=>{};user=u;authChecked=true;admin=false;voteReady=false;saved='';selected=sameUid||fromGuestInit||!u?previousSelection:'';
 $('login').hidden=!!u&&!u.isAnonymous;$('logout').hidden=!u||u.isAnonymous;
 $('account').textContent=u?(u.isAnonymous?'게스트 참여 중 · 로그인 없이 투표 가능':'로그인됨 · '+(u.displayName||'Formwheel ID')):'게스트 연결 대기 중…';
 $('login').textContent=u?.isAnonymous?'Google 계정 연결':'Google 로그인';
 draw();
 if(!signed()){void connectGuest();return}
 stopVote=onValue(R('ballots/'+u.uid),s=>{if(g!==generation)return;const previous=saved;saved=s.val()||'';if((!voteReady&&!selected)||selected===previous)selected=saved;voteReady=true;draw()},e=>{if(g===generation){voteReady=false;say(error(e));sync()}});
 try{const token=(await u.getIdTokenResult()).claims;if(g!==generation)return;admin=!u.isAnonymous&&(token.admin===true||token.producer===true||(token.email==='not404spam@gmail.com'&&token.email_verified===true));sync()}catch{}
});
$('login').onclick=async()=>{if(guestPending)return;guestPending=true;try{const provider=new GoogleAuthProvider();if(auth.currentUser?.isAnonymous){await linkWithPopup(auth.currentUser,provider)}else{await signInWithPopup(auth,provider)}}catch(e){say(e?.code==='auth/credential-already-in-use'?'이미 등록된 Google 계정입니다. 기존 계정으로 참여하려면 HUB에서 로그인해 주세요.':'로그인 실패. 팝업 허용 여부를 확인해 주세요.')}finally{guestPending=false;void connectGuest()}};
$('logout').onclick=()=>{guestAttempted=false;signOut(auth).catch(e=>say(error(e)))};
$('retry').onclick=()=>location.reload();
$('search').oninput=draw;$('category').onchange=draw;
$('submit').onclick=async()=>{
 if($('submit').disabled||!signed())return;
 const g=generation,id=selected,uid=user.uid;busy=true;sync();say('투표 저장 중…');
 try{await set(R('ballots/'+uid),id);if(g===generation){saved=id;say('투표가 저장되었습니다. 마감 전 변경할 수 있습니다.');draw()}}catch(e){if(g===generation)say(error(e))}finally{busy=false;sync()}
};
$('publish').onclick=async()=>{
 if(!admin||!signed()||current()!=='closed'||busy||!online||results)return;
 if(!confirm('마감된 투표를 집계해 최종 결과를 공개할까요? 공개 후 변경할 수 없습니다.'))return;
 const g=generation;busy=true;sync();say('최종 집계 중…');
 try{const snapshot=await get(R('ballots'));if(g!==generation||!admin)throw Error('account changed');const counts=tally(snapshot.val());await set(R('results'),{publishedAt:serverTimestamp(),counts});say('최종 결과가 공개되었습니다.')}catch(e){say(error(e))}finally{busy=false;sync()}
};
draw();refresh();
