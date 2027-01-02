/* FORM GROUP spatial puzzles: same native stage, independent play, casual race. */
import{initializeApp,getApps}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getDatabase,ref,get,set,remove,onValue,runTransaction,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import{compareLawDuel}from "./law-duel-result.mjs?v=20270102-archive2";
const q=new URLSearchParams(location.search),side=q.get("fwGroupSide");
const routes={"/Formwheel/grid.html":"Grid","/Formwheel_Maze/":"Maze","/Formwheel_Maze/index.html":"Maze","/Formwheel/optical-chaos.html":"OpticalChaos","/Formwheel/echo.html":"ECHO","/Formwheel/law.html":"LAW"};
const game=routes[location.pathname],lawDuel=game==="LAW";
if(game&&q.get("fwGroupAuto")==="1"&&q.get("fwGroupGuest")&&["host","guest"].includes(side))init();
function init(){
 const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
 const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
 const root="formwheelV2/",rooms=root+"puzzleRaceRoomsV1/",launchKey="fw:group-code-launch:v1",roomKey="fw:puzzle-race-room:v1:"+game;
 const pattern=/^[A-HJ-NP-Z2-9]{6}$/,key=/^[A-Za-z0-9_-]{1,128}$/,groupPattern=/^(?:[0-9]{4}|[A-HJ-NP-Z2-9]{16})$/;
 const r=path=>ref(db,path),read=async path=>(await get(r(path))).val(),api=()=>window.FormwheelPuzzleRace;
 const ready=()=>!!api()?.ready?.()&&Number.isSafeInteger(api()?.stageCount)&&api().stageCount>0&&api().stageCount<=100;
 const stageOrder=()=>{const n=api().stageCount,order=api().stageOrder;return Array.isArray(order)&&order.length===n&&new Set(order).size===n&&order.every(i=>Number.isInteger(i)&&i>=0&&i<n)?order:Array.from({length:n},(_,i)=>i);};
 const stageDisplay=i=>Array.isArray(api()?.stageOrder)?String(api().stageLabels?.[i]||('스테이지 '+(i+1))).slice(0,100):'스테이지 '+(i+1);
 const saved=k=>{try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch{return null}};
 const save=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}};
 const elem=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 const box=elem("section","");box.id="fw-puzzle-race";box.style.cssText="display:none;box-sizing:border-box;margin:12px auto;max-width:960px;padding:14px;border:2px solid #648eaa;border-radius:12px;background:#edf6fc;color:#223b58;font:15px system-ui;gap:8px;overflow-wrap:anywhere";
 const title=elem("h2","그룹 · 퍼즐 레이스"),status=elem("p","그룹 연결 준비 중…"),scores=elem("div",""),tools=elem("div",""),choice=elem("select",""),prepare=elem("button","새 라운드 준비"),start=elem("button","두 명 준비 후 시작");
 status.id="fw-puzzle-race-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");choice.setAttribute("aria-label","그룹 스테이지");prepare.type=start.type="button";
 tools.style.cssText="display:flex;gap:8px;flex-wrap:wrap";[choice,prepare,start].forEach(el=>el.style.cssText="font:inherit;padding:8px;min-height:44px;max-width:100%;border:1px solid #648eaa;border-radius:8px;background:white;color:#223b58");
 tools.append(choice,prepare,start);box.append(title,elem("p",lawDuel?"같은 스테이지를 각자 풉니다. 두 명 모두 클리어하면 개정이 적은 사람, 동점이면 이동이 적은 사람이 이깁니다. 개정·이동 수가 같으면 서버에 먼저 클리어가 기록된 사람이 승리합니다. 동일 기록 시각만 무승부입니다. 되돌리기·재시작은 허용하며 최종 클리어 경로의 수치를 비교합니다. 공식 개인 기록·순위에는 반영되지 않아요.":"같은 스테이지를 각자 풀고 먼저 클리어하는 사람이 승리합니다. 그룹 친선 결과이며 공식 개인 기록·순위에는 반영되지 않아요."),status,scores,tools);document.body.prepend(box);
 let active="",meta=null,identity=null,off=null,clockOff=null,roundSeen="",generation=0,timer=0,countdown=0,writing=false,queued=false,applying=false,lastSent="",offset=0,locked=null;
 const lock=value=>{if(!ready()||locked===value)return;locked=value;api().setLocked(value);};
 const generateCode=()=>{const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",bytes=crypto.getRandomValues(new Uint8Array(6));return Array.from(bytes,b=>chars[b%chars.length]).join("")};
 async function context(){
  const u=auth.currentUser;if(!u)throw Error("그룹 계정 준비 중");
  let groupCode="-",hostUid,guestUid,record;
  if(q.get("fwGroupGuest")==="code"){
   const launch=saved(launchKey);groupCode=launch?.code;
   if(!groupPattern.test(groupCode||"")||launch.game!==game||launch.side!==side)throw Error("그룹 링크를 다시 열어 주세요.");
   record=await read(root+"groupCodeBeta/"+groupCode);hostUid=record?.hostUid;guestUid=record?.guestUid;
  }else{
   hostUid=q.get("fwGroupHost");guestUid=q.get("fwGroupGuest");
   if(!key.test(hostUid||"")||!key.test(guestUid||""))throw Error("친구 그룹 링크가 올바르지 않아요.");
   record=await read(root+"groupBeta/"+guestUid+"/"+hostUid);
   if(record?.status!=="accepted")throw Error("친구 그룹이 종료되었습니다.");
  }
  if(!key.test(hostUid||"")||!key.test(guestUid||"")||hostUid===guestUid||u.uid!==(side==="host"?hostUid:guestUid)||!Number.isFinite(record?.createdAt))throw Error("그룹 멤버를 확인하지 못했습니다.");
  return{uid:u.uid,hostUid,guestUid,groupCode,groupCreatedAt:record.createdAt,recordGame:record.game,recordRoom:record.room};
 }
 const matches=(v,c)=>v&&c&&v.game===game&&["hostUid","guestUid","groupCode","groupCreatedAt"].every(k=>v[k]===c[k]);
 const roundOK=v=>v&&Number.isSafeInteger(v.serial)&&Number.isSafeInteger(v.stage)&&v.stage>=0&&v.stage<api().stageCount&&["waiting","playing"].includes(v.phase)&&Number.isFinite(v.startedAt);
 const currentPlayer=uid=>{const p=meta?.players?.[uid],round=meta?.round;return p&&p.serial===round?.serial&&p.stage===round?.stage?p:null};
 const canPlay=()=>!!(active&&meta?.round?.phase==="playing"&&Date.now()+offset>=meta.round.startedAt+3000&&!currentPlayer(identity.uid)?.won);
 function updateClock(){
  clearTimeout(countdown);countdown=0;if(!meta)return;
  const round=meta.round,remaining=round.startedAt+3000-(Date.now()+offset);
  status.textContent=stageDisplay(round.stage)+" · 라운드 "+(round.serial+1)+(round.phase==="waiting"?" · 두 명 준비 후 방장이 시작":remaining>0?" · "+Math.ceil(remaining/1000)+"초 후 시작":" · 진행 중");
  lock(!canPlay());
  if(round.phase==="playing"&&remaining>0)countdown=setTimeout(updateClock,Math.min(remaining,250));else queueProgress();
 }
 function render(){
  if(!meta||!identity)return;const round=meta.round;box.style.display="grid";title.textContent=(lawDuel?"FORM LAW 대결":"그룹 · "+game+" 레이스")+" · "+(q.get("fwLawDirect")==="1"?identity.groupCode:active);
  const results=[meta.hostUid,meta.guestUid].map((uid,i)=>({uid,current:currentPlayer(uid),label:(i?"조원":"방장")+(uid===identity.uid?" (나)":"")}));
  scores.replaceChildren(...results.map(({label,current})=>elem("p",label+" · "+(current?(current.won?"클리어!":round.phase==="waiting"?"준비 완료":"도전 중")+" · 이동 "+current.moves+" · 개정 "+current.revisions:"참가 대기"))));
  const finished=results.filter(x=>x.current?.won&&Number.isFinite(x.current.finishedAt)).sort((a,b)=>a.current.finishedAt-b.current.finishedAt);
  if(lawDuel){
   if(finished.length===2){const [a,b]=finished;const cmp=compareLawDuel(a.current,b.current);scores.append(elem("strong",cmp===0?"무승부! 새 라운드로 재대결하세요.":(cmp<0?a:b).label+" 승리!"));}
   else if(finished.length===1)scores.append(elem("strong","상대방 클리어를 기다리는 중…"));
  }else if(finished.length)scores.append(elem("strong",finished.length===2&&finished[0].current.finishedAt===finished[1].current.finishedAt?"동시 클리어!":finished[0].label+" 승리!"));
  tools.style.display=side==="host"?"flex":"none";
  start.disabled=side!=="host"||round.phase!=="waiting"||!currentPlayer(meta.hostUid)||!currentPlayer(meta.guestUid);
  if(choice.options.length!==api().stageCount){choice.replaceChildren(...stageOrder().map(i=>{const o=elem("option",String(api().stageLabels?.[i]||("스테이지 "+(i+1))).slice(0,100));o.value=String(i);return o}));choice.value=String(round.stage);}
  if(lawDuel)prepare.disabled=round.phase==="playing"&&finished.length<2;
  if(currentPlayer(identity.uid)?.won)lock(true);
 }
 function disconnect(message="그룹 방에서 나갔어요."){
  generation++;off?.();clockOff?.();off=clockOff=null;clearTimeout(timer);clearTimeout(countdown);timer=countdown=0;queued=writing=false;active="";meta=null;identity=null;roundSeen=lastSent="";box.style.display="none";status.textContent=message;lock(true);
 }
 function queueProgress(){
  if(!active||!meta||!identity||applying||meta.round.phase==="playing"&&(!canPlay()||currentPlayer(identity.uid)?.won))return;
  const snapshot=api().getProgress(),round=meta.round;
  if(snapshot.stage!==round.stage){applying=true;try{api().setStage(round.stage)}finally{applying=false}}
  queued=true;const won=api().getProgress().won&&round.phase==="playing";
  if(won)lock(true);
  if(won&&!writing){clearTimeout(timer);timer=0;void flushProgress();}
  else if(!timer&&!writing)timer=setTimeout(()=>{timer=0;void flushProgress()},180);
 }
 async function flushProgress(){
  if(!active||!meta||!identity||writing||!queued)return;queued=false;writing=true;
  const token=generation,room=active,round=meta.round,uid=identity.uid,p=api().getProgress();
  if(p.stage!==round.stage||round.phase==="playing"&&!canPlay()){writing=false;return;}
  const bounded=n=>Number.isFinite(n)?Math.min(100000,Math.max(0,Math.trunc(n))):0;
  const payload={serial:round.serial,stage:round.stage,moves:round.phase==="waiting"?0:bounded(p.moves),revisions:round.phase==="waiting"?0:bounded(p.revisions),won:round.phase==="playing"&&!!p.won};
  const stamp=JSON.stringify(payload);
  try{
   if(stamp!==lastSent){
    await runTransaction(r(rooms+room+"/players/"+uid),old=>{
     if(token!==generation||meta?.round?.serial!==round.serial||meta?.round?.phase!==round.phase||old?.serial===round.serial&&old.won)return;
     return {...payload,finishedAt:payload.won?serverTimestamp():0};
    },{applyLocally:false});
    if(token===generation)lastSent=stamp;
   }
  }catch(e){if(token===generation)status.textContent="그룹 진행 공유 실패: "+(e.code||e.message);}
  finally{if(token===generation){writing=false;if(queued&&!timer){if(meta?.round?.phase==="playing"&&api().getProgress().won)void flushProgress();else timer=setTimeout(()=>{timer=0;void flushProgress()},180);}}}
 }
 async function connect(code,c){
  if(!pattern.test(code||""))throw Error("퍼즐 방 코드 오류");
  if(side==="guest"&&(c.recordGame!==game||c.recordRoom!==code))throw Error("방장이 공유한 퍼즐 방이 아닙니다.");
  const room=await read(rooms+code);if(!matches(room,c)||!roundOK(room.round))throw Error("이 그룹의 퍼즐 방이 아닙니다.");
  disconnect();identity=c;active=code;box.style.display="grid";const token=generation;
  function accept(v){
   if(token!==generation)return;
   if(!matches(v,c)||!roundOK(v.round)){disconnect("그룹이 종료됐어요.");return;}
   const id=v.round.serial+"|"+v.round.stage,newRound=id!==roundSeen,phaseChanged=meta?.round?.phase!==v.round.phase;
   meta=v;
   if(newRound){roundSeen=id;lastSent="";clearTimeout(timer);timer=0;applying=true;try{lock(true);api().setStage(v.round.stage);locked=true;}finally{applying=false;}choice.value=String(v.round.stage);}
   render();if(phaseChanged||newRound)updateClock();
  }
  accept(room);
  clockOff=onValue(r(".info/serverTimeOffset"),snap=>{if(token!==generation)return;const n=snap.val();if(Number.isFinite(n))offset=n;updateClock();});
  off=onValue(r(rooms+code),snap=>accept(snap.val()),e=>{if(token===generation){disconnect("그룹 연결 종료");status.textContent="그룹 연결 종료: "+e.code;}});
  save(roomKey,{code,game,hostUid:c.hostUid,guestUid:c.guestUid,groupCode:c.groupCode,groupCreatedAt:c.groupCreatedAt});
  return code;
 }
 async function transactRound(transform){
  const token=generation,expected=meta.round,room=active;let first=true;
  const result=await runTransaction(r(rooms+room+"/round"),old=>{
   // RTDB initially calls a transaction with null if the local cache is cold.
   // Use our observed room snapshot once; the server hash/Rules reject a stale transition.
   const initial=first;first=false;
   if(token!==generation)return;
   if(old==null&&initial)old=expected;
   if(!old||old.serial!==expected.serial||old.stage!==expected.stage||old.phase!==expected.phase)return;
   return transform(old);
  },{applyLocally:false});
  if(!result.committed)throw Error("라운드 상태가 바뀌었어요. 다시 시도해 주세요.");
 }
 prepare.onclick=async()=>{if(!active||!meta||side!=="host"||lawDuel&&meta.round.phase==="playing"&&!(currentPlayer(meta.hostUid)?.won&&currentPlayer(meta.guestUid)?.won))return;const stage=Number(choice.value);if(!Number.isSafeInteger(stage)||stage<0||stage>=api().stageCount)return;
  prepare.disabled=true;try{await transactRound(old=>old.serial<10000?{stage,serial:old.serial+1,phase:"waiting",startedAt:0}:undefined);}catch(e){status.textContent="다음 라운드 실패: "+(e.code||e.message);}finally{prepare.disabled=false;}};
 start.onclick=async()=>{if(!active||!meta||side!=="host"||meta.round.phase!=="waiting"||!currentPlayer(meta.hostUid)||!currentPlayer(meta.guestUid))return;
  start.disabled=true;try{await transactRound(old=>old.phase==="waiting"?{...old,phase:"playing",startedAt:serverTimestamp()}:undefined);}catch(e){status.textContent="라운드 시작 실패: "+(e.code||e.message);render();}};
 window.addEventListener("formwheel-puzzle-progress",queueProgress);
 window.FormwheelPuzzleRaceGroup={
  ready,activeCode:()=>active,
  async createRoom(){
   if(side!=="host")throw Error("방장만 방을 만들 수 있어요.");
   const c=await context(),prior=saved(roomKey);
   // Remove a previous room belonging to this group before starting another.
   if(c.recordGame===game&&pattern.test(c.recordRoom||"")){try{await remove(r(rooms+c.recordRoom))}catch{}}
   if(prior?.code&&prior.code!==c.recordRoom&&pattern.test(prior.code)&&matches(prior,c)){try{await remove(r(rooms+prior.code));}catch{}}
   for(let i=0;i<6;i++){const code=generateCode();
    try{await set(r(rooms+code),{game,hostUid:c.hostUid,guestUid:c.guestUid,groupCode:c.groupCode,groupCreatedAt:c.groupCreatedAt,createdAt:serverTimestamp(),round:{stage:0,serial:0,phase:"waiting",startedAt:0}});return await connect(code,c);}
    catch(e){if(i===5)throw e;}
   }
  },
  async joinRoom(code){return connect(code,await context());},
  async leaveRoom(){const code=active,host=identity?.hostUid===identity?.uid;disconnect();if(host&&code)await remove(r(rooms+code));save(roomKey,null);}
 };
}
