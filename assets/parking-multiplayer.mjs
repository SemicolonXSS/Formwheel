import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase,ref,get,onValue,set,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {WIDTH,HEIGHT,VEHICLES,initialState,step,readParkingKeyboard,saveParkingKeyboard,parkingKeyboardAction,parkingKeyboardHelp} from '../shared/parking-core.mjs?v=20261229-keyboard';
import {ROOM_ROOT,CODE_RE,RACE_MAPS,DUEL_VEHICLES,COUNTDOWN_MS,codeOf,makeCode,course,restoreCar,poseOf,racePhase,winner,isFinish} from '../shared/parking-multiplayer-core.mjs?v=2';
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
const $=id=>document.getElementById(id),ctx=$('map').getContext('2d');
const sessionKey='fw:parking:duel:v1',controls=[...document.querySelectorAll('.controls button')];
// GROUP owns navigation and room selection; never restore an unrelated stand-alone room
// while launched from GROUP, and retain its URL identity across native room changes.
const launchParams=new URL(location.href).searchParams;
const groupLaunch=!!launchParams.get('fwGroupGuest')&&['host','guest'].includes(launchParams.get('fwGroupSide'));
const groupReady=()=>!!(uid&&connected&&!busy);
const groupActiveCode=()=>initialized&&room&&room.meta&&[room.meta.hostUid,room.guestUid].includes(uid)?code:'';
let uid='',connected=false,offset=0,code='',room=null,unsub=null,busy=false,stage=null,vehicle=null,state=null,gear=1,hits=0,last=0,acc=0,lastSent=0,sending=false,sendError='',initialized=false,epoch=0,finishConfirmed=false,remotePose=null,lastPoseSent=null;
const inputs=new Map(); const now=()=>Date.now()+offset;
const roomRef=(c=code,part='')=>ref(db,ROOM_ROOT+'/'+c+(part?'/'+part:''));
const say=t=>{if($('status').textContent!==t)$('status').textContent=t};
const keyboardStore=()=>{try{return localStorage}catch{return null}};let keyboardMode=readParkingKeyboard(keyboardStore());
function updateKeyboardHelp(){$('keyboardLayout').value=keyboardMode;$('keyboardHelp').textContent='PC: '+parkingKeyboardHelp(keyboardMode)+' · X 재시작. 벽 충돌 시 시작점으로 돌아가며 대결 시간은 계속 흐릅니다.'}
updateKeyboardHelp();
$('keyboardLayout').onchange=()=>{keyboardMode=saveParkingKeyboard(keyboardStore(),$('keyboardLayout').value);clearInput();updateKeyboardHelp();$('keyboardLayout').blur()};
function fill(id,values){values.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=v;$(id).append(o)})}
fill('stage',RACE_MAPS.map((n,i)=>(i+1)+'. '+n));fill('vehicle',DUEL_VEHICLES.map(v=>v.name));
function setBusy(v){busy=v;refreshButtons()}
function refreshButtons(){$('create').disabled=$('join').disabled=busy||!uid||!connected;$('start').disabled=busy||!connected||!room?.guestUid||!!room?.startAt||!!room?.closedAt;$('leave').disabled=busy;controls.forEach(b=>b.disabled=!canDrive())}
function canDrive(){return !!(connected&&room&&state&&racePhase(room,now())==='race'&&!state.clear)}
function active(k){return [...inputs.values()].includes(k)}
function clearInput(){inputs.clear();for(const b of controls)b.setAttribute('aria-pressed','false')}
function gearTo(g){if(!canDrive())return;if(gear!==g&&state.speed*g<0)state.speed=0;gear=g;$('gear').textContent=g===1?'D':'R'}
function resetCar(count=true){if(!state||!stage)return;state=initialState(stage);if(count)hits++;gear=1;$('gear').textContent='D'}
function shareUrl(){const u=new URL(location.href);u.search='';u.searchParams.set('room',code);return u.href}
function roomUrl(value=''){if(!groupLaunch)return value?shareUrl():location.pathname;const u=new URL(location.href);if(value)u.searchParams.set('room',value);else u.searchParams.delete('room');return u.href}
function persist(){if(groupLaunch)return;try{if(code)sessionStorage.setItem(sessionKey,JSON.stringify({code,uid}));else sessionStorage.removeItem(sessionKey)}catch{}}
function leaveLocal(){epoch++;unsub?.();unsub=null;code='';room=null;stage=vehicle=state=null;initialized=false;finishConfirmed=false;remotePose=null;lastPoseSent=null;sendError='';sending=false;clearInput();persist();$('room').hidden=true;$('lobby').hidden=false;history.replaceState(null,'',roomUrl());refreshButtons()}
function watch(c){epoch++;unsub?.();code=c;room=null;initialized=false;finishConfirmed=false;remotePose=null;lastPoseSent=null;sendError='';sending=false;persist();$('lobby').hidden=true;$('room').hidden=false;$('code').textContent=c;history.replaceState(null,'',roomUrl(c));const id=epoch;unsub=onValue(roomRef(c),snap=>{if(epoch!==id)return;const r=snap.val();if(!r?.meta||![r.meta.hostUid,r.guestUid].includes(uid)){leaveLocal();say('이 방에 참가할 수 없어요.');return}room=r;
 if(!initialized){try{({stage,vehicle}=course(r.meta));const p=r.players?.[uid];state=restoreCar(stage,p);hits=p?.hits||0;finishConfirmed=!!p?.finishedAt;gear=1;$('gear').textContent='D';initialized=true}catch{leaveLocal();say('지원하지 않는 맵이에요.');return}}
 render();},()=>{if(epoch===id){leaveLocal();say('방이 없거나 권한이 없어요.')}})}
function errorText(e){return /permission|denied/i.test(String(e?.message||e))?'방 접근이 거부됐어요. 방 코드와 Firebase 운영 규칙을 확인해 주세요.':'연결 오류. 잠시 후 다시 시도해 주세요.'}
async function create(){if(!groupReady())return false;setBusy(true);try{const c=makeCode(),meta={hostUid:uid,stage:Number($('stage').value),vehicle:Number($('vehicle').value),createdAt:serverTimestamp(),version:1};await set(roomRef(c,'meta'),meta);watch(c);return true}catch(e){say(errorText(e));return false}finally{setBusy(false)}}
async function join(raw){if(!groupReady())return false;const c=codeOf(raw);if(!CODE_RE.test(c)){say('12자리 초대 코드를 입력해 주세요.');return false}setBusy(true);try{const r=(await get(roomRef(c))).val();if(!r?.meta||racePhase(r,now())==='closed'){say('종료됐거나 없는 방이에요.');return false}if(r.meta.hostUid===uid||r.guestUid===uid){watch(c);return true}if(r.startAt||r.guestUid){say('이미 참가자가 있는 방이에요.');return false}
 const result=await runTransaction(roomRef(c,'guestUid'),v=>v===null?uid:undefined,{applyLocally:false});if(!result.committed||result.snapshot.val()!==uid){say('이미 참가자가 있는 방이에요.');return false}watch(c);return true
 }catch(e){say(errorText(e));return false}finally{setBusy(false)}}
$('create').onclick=create;$('join').onclick=()=>join($('codeInput').value);
$('start').onclick=async()=>{if(busy||!connected||room?.meta?.hostUid!==uid||!room.guestUid||room.startAt)return;setBusy(true);try{await set(roomRef(code,'startAt'),serverTimestamp())}catch(e){say(errorText(e))}finally{setBusy(false)}};
async function leave(){if(!code)return true;if(busy)return false;setBusy(true);try{if(connected&&room&&racePhase(room,now())!=='closed'&&!winner(room))await set(roomRef(code,'closedAt'),serverTimestamp());leaveLocal();say('방에서 나왔어요. 새로운 대결을 만들 수 있어요.');return true}catch(e){say(errorText(e));return false}finally{setBusy(false)}}
$('leave').onclick=leave;
// Same native functions used by buttons and by automatic GROUP launch. On failure
// reject promptly so GROUP shows the actual connection state, not a false success.
if(groupLaunch){window.FormwheelParkingGroup=Object.freeze({
 ready:groupReady,isReady:groupReady,activeCode:groupActiveCode,getRoomCode:groupActiveCode,
 async createRoom(){if(!await create())throw Error($('status').textContent||'주차 대결방 만들기 실패')},
 async joinRoom(c){if(!await join(c))throw Error($('status').textContent||'주차 대결방 참가 실패')},
 async leaveRoom(){if(!await leave())throw Error($('status').textContent||'주차 대결방 나가기 실패')}
});}

$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(shareUrl());say('초대 링크를 복사했어요!')}catch{say('링크 복사가 안 되면 방 코드를 직접 전달해 주세요.')}};
for(const b of controls){const k=b.dataset.input;if(!k)continue;b.onpointerdown=e=>{if(!canDrive())return;e.preventDefault();b.setPointerCapture(e.pointerId);inputs.set('p'+e.pointerId,k);b.setAttribute('aria-pressed','true')};const stop=e=>{inputs.delete('p'+e.pointerId);b.setAttribute('aria-pressed',String(active(k)))};b.onpointerup=b.onpointercancel=b.onlostpointercapture=stop}
$('gear').onclick=()=>gearTo(-gear);
window.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey||!canDrive())return;const action=parkingKeyboardAction(keyboardMode,e.code);if(['gas','brake','left','right'].includes(action)){e.preventDefault();if(!e.repeat||inputs.has(e.code))inputs.set(e.code,action)}else if(['gearForward','gearReverse','gearToggle'].includes(action)){e.preventDefault();if(!e.repeat)gearTo(action==='gearToggle'?-gear:action==='gearForward'?1:-1)}else if(e.code==='KeyX'&&!e.repeat)resetCar()});
window.addEventListener('keyup',e=>inputs.delete(e.code));window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
function shape(r,fill,stroke){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.fillRect(-r.length/2,-r.width/2,r.length,r.width);ctx.strokeRect(-r.length/2,-r.width/2,r.length,r.width);ctx.restore()}
function drawCar(r,color,label,alpha=1){ctx.save();ctx.globalAlpha=alpha;shape(r,color,'#092d32');ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.fillStyle='#16383e';ctx.fillRect(-r.length*.14,-r.width*.36,r.length*.38,r.width*.72);ctx.fillStyle='#fff2b2';ctx.fillRect(r.length*.4,-r.width*.38,4,6);ctx.fillRect(r.length*.4,r.width*.38-6,4,6);ctx.restore();ctx.fillStyle='#fff';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText(label,r.x,r.y-r.width/2-10);ctx.restore()}
function draw(){if(!stage||!state)return;ctx.fillStyle='#233d3b';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;for(let x=0;x<WIDTH;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,HEIGHT);ctx.stroke()}for(let y=0;y<HEIGHT;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(WIDTH,y);ctx.stroke()}
shape(stage.target,'#2b6451','#66f0bb');for(const o of stage.obstacles)shape(o,'#748888','#bac8ca');
const other=room.meta.hostUid===uid?room.guestUid:room.meta.hostUid,p=room.players?.[other];if(other){const target={...stage.start,...p};if(!remotePose||Math.hypot(remotePose.x-target.x,remotePose.y-target.y)>100)remotePose=target;else {const da=Math.atan2(Math.sin(target.a-remotePose.a),Math.cos(target.a-remotePose.a));remotePose={...target,x:remotePose.x+(target.x-remotePose.x)*.22,y:remotePose.y+(target.y-remotePose.y)*.22,a:remotePose.a+da*.22}}drawCar(remotePose,'#63b7ff','친구',.63);}drawCar(state,'#48e0ba','나');}
function render(){if(!room||!stage||!state)return;const phase=racePhase(room,now()),other=room.meta.hostUid===uid?room.guestUid:room.meta.hostUid,p=room.players?.[other],w=winner(room);$('roomDetails').textContent=stage.name+' · '+vehicle.name+' · '+(room.guestUid?'2/2명':'1/2명');$('start').hidden=room.meta.hostUid!==uid||phase!=='lobby';
$('mine').textContent=state.clear?(finishConfirmed?'주차 성공':'완료 저장 중…'):'재시도 '+hits+'회';$('theirs').textContent=!other?'참가 대기 중':p?.finishedAt?'주차 성공':p&&now()-p.updatedAt>4000?'연결 지연':'재시도 '+(p?.hits||0)+'회';
if(!connected)say('연결이 끊겼어요. 복구되면 이어집니다.');else if(sendError)say(sendError);else if(phase==='closed')say('방이 종료됐어요. 새 방을 만들어 주세요.');else if(phase==='finished')say(w==='tie'?'무승부!':w===uid?'🏆 승리! 주차 대결 완료.':'친구가 먼저 주차했어요.');else if(phase==='lobby')say(room.guestUid?'친구 참가 완료! 방장이 시작해 주세요.':'친구에게 초대 링크를 보내 주세요.');else if(phase==='countdown')say(Math.ceil((room.startAt+COUNTDOWN_MS-now())/1000)+'초 후 시작!');else say(state.clear?'주차 성공 저장 중…':'실시간 대결 중 · '+Math.floor((now()-room.startAt-COUNTDOWN_MS)/1000)+'초');
refreshButtons();draw()}
async function publish(){if(!connected||!state||!room||sending||finishConfirmed||racePhase(room,now())!=='race')return;const id=epoch,done=isFinish(state,stage),t=performance.now(),pose=poseOf(state,hits,serverTimestamp(),done?serverTimestamp():0);if(!done&&lastPoseSent&&pose.x===lastPoseSent.x&&pose.y===lastPoseSent.y&&pose.a===lastPoseSent.a&&pose.hits===lastPoseSent.hits&&t-lastSent<1500)return;sending=true;lastSent=t;try{await set(roomRef(code,'players/'+uid),pose);if(epoch===id){lastPoseSent=pose;sendError='';if(done)finishConfirmed=true}}catch(e){if(epoch===id){sendError='동기화 실패 · 연결 상태를 확인하는 중';if(/permission|denied/i.test(String(e?.message||e)))sendError='방 접근이 거부됐어요. 방을 다시 열어 주세요.'}}finally{if(epoch===id)sending=false}}
function frame(t){const dt=last?Math.min(.1,(t-last)/1000):0;last=t;if(room&&state){if(canDrive()&&!document.hidden){acc+=dt;while(acc>=1/120){acc-=1/120;state=step(state,stage,vehicle,{gear,gas:active('gas'),brake:active('brake'),steer:Number(active('right'))-Number(active('left'))},1/120);if(state.hits){resetCar();break}if(state.clear){clearInput();break}}}else acc=0;if(t-lastSent>=180)void publish();render()}requestAnimationFrame(frame)}
onValue(ref(db,'.info/serverTimeOffset'),s=>{offset=Number(s.val())||0});onValue(ref(db,'.info/connected'),s=>{connected=!!s.val();if(!connected)clearInput();refreshButtons();if(!room&&uid)say(connected?'방을 만들거나 친구 코드로 참가하세요.':'인터넷 연결을 확인하세요.');if(connected&&uid&&!code&&!busy)void autoJoin()});
let attempted=false;async function autoJoin(){if(groupLaunch||attempted||!connected||!uid)return;attempted=true;let c=new URLSearchParams(location.search).get('room');if(!c)try{const prev=JSON.parse(sessionStorage.getItem(sessionKey)||'null');if(prev?.uid===uid)c=prev.code}catch{}if(c){$('codeInput').value=codeOf(c);await join(c)}}
try{await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);uid=auth.currentUser.uid;refreshButtons();say(connected?'방을 만들거나 친구 코드로 참가하세요.':'실시간 서버에 연결 중…');void autoJoin()}catch(e){say('게스트 로그인 실패. Hub에서 Google 로그인 후 다시 열어 주세요.')}
requestAnimationFrame(frame);
