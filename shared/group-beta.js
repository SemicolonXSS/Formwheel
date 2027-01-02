import{initializeApp,getApps}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth,onAuthStateChanged,signInAnonymously}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getDatabase,ref,get,set,update,remove,onValue,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
const base="formwheelV2/groupBeta",codeBase="formwheelV2/groupCodeBeta",social="formwheelV2/socialFree";
const games={Board:"/Formwheel/board/",Piano:"/Formwheel_Piano/",GCrown:"/Formwheel_GCrown/",Balance:"/Formwheel_Balance/",Territory:"/Formwheel_Territory/",Spy:"/Formwheel_Spy/",SYNC:"/Formwheel_Sync/privacy-v2.html",Bomb:"/Formwheel_Bomb/",Party:"/Formwheel/party.html",Parking:"/Formwheel/parking-multiplayer.html",Grid:"/Formwheel/grid.html",Maze:"/Formwheel_Maze/",OpticalChaos:"/Formwheel/optical-chaos.html",ECHO:"/Formwheel/echo.html",LAW:"/Formwheel/law.html"};
const puzzleRaces=new Set(["Grid","Maze","OpticalChaos","ECHO","LAW"]),nativeGames=new Set(["Spy","SYNC","Bomb","Party","Parking",...puzzleRaces]);
const gameNames={Parking:"FORM PARKING",OpticalChaos:"Optical Chaos",ECHO:"FORM ECHO",LAW:"FORM LAW"};
const $=id=>document.getElementById(id),r=p=>ref(db,p),read=async p=>(await get(r(p))).val();
const keyOk=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const pair=(guest,host)=>r(base+"/"+guest+"/"+host);
const p=new URLSearchParams(location.search);
const codePattern=/^(?:[0-9]{4}|[A-HJ-NP-Z2-9]{16})$/;
const shortCodePattern=/^[0-9]{4}$/;
const cleanCode=value=>String(value||"").toUpperCase().replace(/[\s-]/g,"");
const codeRef=code=>r(codeBase+"/"+code);
function generateCode(){const value=new Uint32Array(1);do{crypto.getRandomValues(value)}while(value[0]>=4294960000);return String(value[0]%10000).padStart(4,"0");}
const displayCode=code=>code.match(/.{1,4}/g).join("-");
const launchKey="fw:group-code-launch:v1",followKey="fw:group-auto-follow:v1",friendActiveKey="fw:group-auto-friend:v1",hostAttemptKey="fw:group-auto-host:v1",currentRoomKey="fw:group-auto-current:v1";
const readSession=(key,fallback=null)=>{try{return JSON.parse(sessionStorage.getItem(key)||"null")??fallback}catch{return fallback}};
const writeSession=(key,value)=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}};
const ticket=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
const gameChoices=new Map();
let boardModes=null,boardModesPromise=null;
function loadBoardModes(){
 if(boardModes)return Promise.resolve(boardModes);
 if(!boardModesPromise)boardModesPromise=fetch("/Formwheel/board/online-modes.json?v=20261230-group4",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Board 목록 오류");return r.json()}).then(rows=>{
  if(!Array.isArray(rows)||!rows.length||rows.some(r=>!r||!keyOk(r.id)||typeof r.label!=="string"))throw Error("Board 목록 오류");
  return boardModes=rows;
 }).catch(()=>null).finally(()=>boardModesPromise=null);
 return boardModesPromise;
}
function launchParams(u,side,mode,room){
 u.searchParams.set("fwGroupAuto","1");
 if(side==="host"){u.searchParams.set("fwGroupStart",ticket());if(mode)u.searchParams.set("fwBoardMode",mode);}
 else if(room)u.searchParams.set("fwGroupRoom",room);
 return u.href;
}
function codeGameUrl(game,code,side,mode="",room=""){writeSession(launchKey,{game,code,side});const u=new URL(games[game],location.origin);u.searchParams.set("fwGroupGuest","code");u.searchParams.set("fwGroupSide",side);if(game==="LAW"&&(($("law-direct-lobby")&&p.get("fwGroupAuto")!=="1")||p.get("fwLawDirect")==="1"))u.searchParams.set("fwLawDirect","1");return launchParams(u,side,mode,room);}
function roomOK(game,room){return !!adapters[game]?.pattern.test(room||"");}
function followRecord(key,record,url){
 if(!record||!Object.hasOwn(games,record.game)||!roomOK(record.game,record.room)||!Number.isFinite(record.updatedAt)||Date.now()-record.updatedAt>600000||record.updatedAt>Date.now()+60000)return false;
 const stamp=record.game+"|"+record.room+"|"+record.updatedAt,seen=readSession(followKey,{});
 if(seen[key]===stamp)return false;
 writeSession(followKey,{...seen,[key]:stamp});location.href=url;return true;
}
async function cleanupRace(record){if(puzzleRaces.has(record?.game)&&/^[A-HJ-NP-Z2-9]{6}$/.test(record.room||""))try{await remove(r("formwheelV2/puzzleRaceRoomsV1/"+record.room));}catch{}}
function markFollowed(key,record){
 if(!record)return;const seen=readSession(followKey,{});writeSession(followKey,{...seen,[key]:record.game+"|"+record.room+"|"+record.updatedAt});
}
function gamePicker(key,initial,onMove,say){
 const wrapper=elem("div",""),select=elem("select",""),sub=elem("select",""),go=btn("게임으로 이동",()=>{if(select.value==="Board"&&!sub.value)throw Error("Board 종목 목록을 다시 불러와 주세요.");onMove(select.value,select.value==="Board"?sub.value:"")},say);
 select.setAttribute("aria-label","그룹 게임 선택");sub.setAttribute("aria-label","Board 종목 선택");
 for(const [label,entries] of [["보드·턴 전략",["Board","Piano","GCrown","Balance","Territory"]],["친구·파티",["Spy","SYNC","Bomb","Party"]],["공간·경로 퍼즐",["Parking","Grid","Maze","OpticalChaos","ECHO","LAW"]]]){const group=elem("optgroup","");group.label=label;for(const game of entries){const o=elem("option",gameNames[game]||game);o.value=game;group.append(o);}select.append(group);}
const playerHint=elem("small","");playerHint.className="muted";
 const choice=gameChoices.get(key)||{game:Object.hasOwn(games,initial)?initial:"Board",mode:"chess"};select.value=choice.game;
 const fill=async()=>{playerHint.textContent=select.value==="Spy"?"Spy는 원래 최소 3명입니다. 그룹 2명 참가 후 게임방 코드로 한 명 이상 더 참가해야 시작할 수 있어요.":select.value==="Party"?"기존 온라인 파티 방을 열어 함께 플레이 순서를 정합니다.":select.value==="Parking"?"기존 온라인 주차 대결을 함께 엽니다.":select.value==="LAW"?"같은 단계에서 개정·이동 횟수를 비교합니다.":puzzleRaces.has(select.value)?"같은 원본 스테이지를 각자 풀면서 첫 클리어를 겨룹니다.":"";sub.hidden=select.value!=="Board";go.disabled=false;if(sub.hidden)return;
  go.disabled=true;sub.replaceChildren(elem("option","종목 불러오는 중…"));sub.options[0].value="";
  const modes=await loadBoardModes();if(!wrapper.isConnected||select.value!=="Board")return;
  sub.replaceChildren();if(!modes){const o=elem("option","목록 다시 불러오기 필요");o.value="";sub.append(o);go.disabled=false;return;}
  for(const mode of modes){const o=elem("option",mode.label);o.value=mode.id;sub.append(o);}
  if(modes.some(m=>m.id===choice.mode))sub.value=choice.mode;go.disabled=false;
 };
 select.onchange=()=>{choice.game=select.value;gameChoices.set(key,choice);void fill();};
 sub.onchange=()=>{choice.mode=sub.value;gameChoices.set(key,choice);};
 wrapper.append(select,sub,go,playerHint);queueMicrotask(fill);return wrapper;
}
function codeLobby(directGame=""){
 let user=null,off=null,active="",generation=0,busy=false,record=null;
 const show=t=>$("code-status").textContent=t;
 const savedKey=uid=>(directGame?"fw:law-direct-code:v1:":"fw:group-code:v1:")+uid;
 const remember=(uid,code)=>{try{if(code)localStorage.setItem(savedKey(uid),code);else localStorage.removeItem(savedKey(uid));}catch{}};
 const restore=uid=>{try{const c=localStorage.getItem(savedKey(uid));return codePattern.test(c||"")?c:""}catch{return ""}};
 function render(){
  const box=$("code-group");clear(box);if(!record||!active||!user)return;
  const host=record.hostUid===user.uid,guest=record.guestUid===user.uid;if(!host&&!guest)return;
  const code=active;box.append(elem("h3","그룹 코드 · "+displayCode(code)));
  box.append(btn("코드 복사",async()=>{await navigator.clipboard.writeText(displayCode(code));show("그룹 코드를 복사했어요.")},show));
  box.append(elem("p",record.guestUid?"2명 참가 · 그룹 유지 중":"1명 참가 · 친구가 코드로 들어오길 기다리고 있어요."));
  if(shortCodePattern.test(code)&&!record.guestUid)box.append(elem("p","새 코드는 5분 동안 참가할 수 있어요. 시간이 지나면 그룹을 나가 새 코드를 만드세요."));
  if(record.guestUid){
   if(host){if(directGame)box.append(btn("LAW 대결 열기",()=>{location.href=codeGameUrl(directGame,code,"host")},show));else box.append(gamePicker("code:"+code,record.game,(game,mode)=>{location.href=codeGameUrl(game,code,"host",mode)},show));if(Object.hasOwn(games,record.game))box.append(elem("p","공유된 게임: "+record.game));}
   else if(Object.hasOwn(games,record.game)&&record.room!=="-"&&(!directGame||record.game===directGame)){box.append(btn(record.game+" 참가",()=>{markFollowed("code:"+code,record);location.href=codeGameUrl(record.game,code,"guest","",record.room)},show));followRecord("code:"+code,record,codeGameUrl(record.game,code,"guest","",record.room));}
   else box.append(elem("p",directGame?"방장이 LAW 대결을 열면 자동 참가합니다.":"방장이 게임을 열고 방을 공유할 때까지 기다려 주세요."));
  }
  box.append(btn("그룹 나가기",async()=>{await cleanupRace(record);await remove(codeRef(code));remember(user.uid,"");watch("");show("그룹을 종료했어요.")},show));
 }
 function watch(code){const ticket=++generation;off?.();off=null;active=code;record=null;render();if(!code||!user)return;
  off=onValue(codeRef(code),snap=>{if(ticket!==generation)return;record=snap.val();if(!record||(record.hostUid!==user.uid&&record.guestUid!==user.uid)){remember(user.uid,"");watch("");show("그룹이 종료됐어요.");return}show("코드 그룹에 연결됐어요.");render()},e=>{if(ticket===generation){remember(user.uid,"");watch("");$("code-input").value=displayCode(code);show("그룹을 열 수 없어요: "+(e.code||e.message)+" · 연결을 확인한 뒤 코드로 다시 참가하거나 새 그룹을 만들어 주세요.");}});
 }
 async function identity(){await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);return auth.currentUser;}
 async function action(fn){if(busy)return;busy=true;$("code-create").disabled=$("code-join").disabled=true;try{const u=await identity();if(active&&record)throw Error("기존 그룹에서 나간 뒤 새 그룹을 이용해 주세요.");await fn(u);}catch(e){show("실패: "+(e.code||e.message)+" · 코드와 그룹 상태를 확인해 주세요.")}finally{busy=false;$("code-create").disabled=$("code-join").disabled=false}}
 $("code-create").onclick=()=>action(async u=>{let code;for(let i=0;i<10;i++){const c=generateCode();try{await set(codeRef(c),{hostUid:u.uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});code=c;break}catch(e){if(i===9)throw e}}remember(u.uid,code);user=u;watch(code);});
 $("code-join").onclick=()=>action(async u=>{const code=cleanCode($("code-input").value);if(!(directGame?shortCodePattern:codePattern).test(code))throw Error(directGame?"숫자 4자리 코드를 입력해 주세요.":"숫자 4자리 또는 기존 16자리 코드를 입력해 주세요.");try{const current=await read(codeBase+"/"+code);if(current?.hostUid===u.uid||current?.guestUid===u.uid){remember(u.uid,code);user=u;watch(code);return}}catch{}await set(r(codeBase+"/"+code+"/guestUid"),u.uid);remember(u.uid,code);user=u;watch(code);});
 onAuthStateChanged(auth,u=>{user=u;watch(u?restore(u.uid):"");if(!active)show(u?(u.isAnonymous?"게스트 준비 완료":"로그인 계정 준비 완료"):"로그인 없이 그룹을 만들거나 참가할 수 있어요.");});
}

function gameUrl(game,guest,host,side,mode="",room=""){const u=new URL(games[game],location.origin);u.searchParams.set("fwGroupGuest",guest);u.searchParams.set("fwGroupHost",host);u.searchParams.set("fwGroupSide",side);return launchParams(u,side,mode,room);}
const elem=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
function btn(t,fn,say){const b=elem("button",t);b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){say("작업 실패: "+(e.code||e.message))}finally{b.disabled=false}};return b}
const named=async uid=>{try{const v=await read(social+"/handleByUid/"+uid);return v?"@"+v:"친구"}catch{return "친구"}};
function clear(node){node.replaceChildren()}
function link(t,url){const a=elem("a",t);a.href=url;a.className="btn";return a;}
function groupPage(){
 let stop=[],generation=0,incomingSequence=0,incomingLoaded=false,me=null,friends={},rows=new Map();
 const say=t=>{$("status").textContent=t};
 function render(){
  clear($("groups"));if(incomingLoaded&&!readSession(friendActiveKey)){const accepted=[...rows.values()].filter(v=>v.guest===me?.uid&&v.record?.status==="accepted");if(accepted.length===1)writeSession(friendActiveKey,accepted[0].guest+":"+accepted[0].host);}
  if(!rows.size){$("groups").append(elem("p","아직 그룹이 없어요."));return}
  for(const [id,x] of rows){
   const {guest,host,record,name}=x,isHost=me?.uid===host;
   if(!record)continue;
   const box=elem("div","");box.className="entry";box.append(elem("strong",name+" · "+(isHost?"내가 방장":"친구가 방장")+" · "+(record.status==="accepted"?"그룹 참여 중":"초대 대기")));
   if(record.status==="pending"&&!isHost)box.append(btn("수락",async()=>{writeSession(friendActiveKey,guest+":"+host);await update(pair(guest,host),{status:"accepted",updatedAt:serverTimestamp()});},say));
   if(record.status==="accepted"){
    if(!isHost&&readSession(friendActiveKey)!==guest+":"+host)box.append(btn("이 그룹 따라가기",()=>{writeSession(friendActiveKey,guest+":"+host);render();},say));
    if(isHost)box.append(gamePicker("friend:"+guest+":"+host,record.game,(game,mode)=>{location.href=gameUrl(game,guest,host,"host",mode)},say));
    if(record.game&&roomOK(record.game,record.room)&&Object.hasOwn(games,record.game)){
     if(isHost)box.append(elem("p","현재 공유된 게임: "+record.game));
     else{const key=guest+":"+host;
      box.append(btn(record.game+" 참가",()=>{writeSession(friendActiveKey,key);markFollowed("friend:"+key,record);location.href=gameUrl(record.game,guest,host,"guest","",record.room)},say));
      const active=readSession(friendActiveKey);
      if(active===key)followRecord("friend:"+key,record,gameUrl(record.game,guest,host,"guest","",record.room));
     }
    }
   }
   box.append(btn(record.status==="pending"?"초대 취소/거절":"그룹 나가기",async()=>{await cleanupRace(record);await remove(pair(guest,host));},say));$("groups").append(box);
  }
 }
 async function connect(u){
  const ticket=++generation;stop.forEach(f=>f());stop=[];rows.clear();incomingLoaded=false;friends={};me=u&&!u.isAnonymous?u:null;
  $("friend").replaceChildren();$("friend").append(elem("option","친구 선택"));$("friend").options[0].value="";$("friend").disabled=true;$("invite").disabled=true;render();
  if(!me){say("Hub에서 Google/이메일 로그인 후 돌아와 주세요.");return}
  const self=me.uid;say("친구 그룹을 연결했어요.");
  const inbound=await read(social+"/requests/"+self)||{},sent=await read(social+"/sent/"+self)||{},blocks=await read(social+"/blocks/"+self)||{};
  if(ticket!==generation)return;
  const ids=new Set(Object.keys(inbound).filter(id=>inbound[id]?.status==="accepted"));
  await Promise.all(Object.keys(sent).filter(keyOk).map(async id=>{try{if((await read(social+"/requests/"+id+"/"+self))?.status==="accepted")ids.add(id)}catch{}}));
  if(ticket!==generation)return;
  for(const id of ids){
   if(!keyOk(id)||blocks[id])continue;
   const name=await named(id);if(ticket!==generation)return;friends[id]=name;const o=elem("option",name);o.value=id;$("friend").append(o);
   stop.push(onValue(pair(id,self),snap=>{if(ticket!==generation)return;const record=snap.val();if(record)rows.set("out:"+id,{guest:id,host:self,record,name});else rows.delete("out:"+id);render()},e=>say("그룹 연결 오류: "+e.code)));
  }
  $("friend").disabled=!Object.keys(friends).length;$("invite").disabled=$("friend").disabled;
  if($("friend").disabled)say("ID CENTER에서 원하는 친구를 등록해 주세요.");
  stop.push(onValue(r(base+"/"+self),async snap=>{if(ticket!==generation)return;const seq=++incomingSequence;
   const incoming=Object.entries(snap.val()||{});const result=await Promise.all(incoming.filter(([id])=>keyOk(id)&&!blocks[id]).map(async([host,record])=>({guest:self,host,record,name:friends[host]||await named(host)})));if(ticket!==generation||seq!==incomingSequence)return;for(const key of rows.keys())if(key.startsWith("in:"))rows.delete(key);for(const item of result)rows.set("in:"+item.host,item);incomingLoaded=true;render()},e=>say("그룹 연결 오류: "+e.code)));
 }
 $("invite").onclick=async()=>{const id=$("friend").value;if(!me||!friends[id])return;try{await set(pair(id,me.uid),{status:"pending",createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});say("그룹 초대를 보냈어요. 친구가 수락하면 시작할 수 있어요.")}catch(e){say("초대 실패: "+(e.code||e.message))}};
 onAuthStateChanged(auth,u=>connect(u).catch(e=>say("연결 실패: "+(e.code||e.message))));
}
const visible=id=>{const n=$(id);return !!n&&!n.hidden&&getComputedStyle(n).display!=="none"&&n.getClientRects().length>0};
const enabled=id=>!!$(id)&&!$(id).disabled;
const nick=id=>{const n=$(id);if(n&&!n.value){n.value="그룹 플레이어";n.dispatchEvent(new Event("input",{bubbles:true}));}};
const waitFor=async(fn,limit=20000)=>{const until=Date.now()+limit;while(Date.now()<until){const value=fn();if(value)return value;await new Promise(r=>setTimeout(r,150));}throw Error("게임방 연결 시간이 초과됐어요.");};
const boardApi=()=>window.FormwheelBoardOnline;
const groupNative=(api,pattern=/^[A-HJ-NP-Z2-9]{6}$/)=>({pattern,code:()=>api()?.activeCode?.()||api()?.getRoomCode?.(),activeCode:()=>api()?.activeCode?.()||api()?.getRoomCode?.(),ready:()=>!!(api()?.isReady?.()||api()?.ready?.()),create:()=>api().createRoom(),autoJoin:room=>api().joinRoom(room),leave:()=>api().leaveRoom()});
const adapters={
 Spy:groupNative(()=>window.FormwheelSpyGroup),
 SYNC:groupNative(()=>window.FormwheelSyncGroup),
 Bomb:groupNative(()=>window.FormwheelBombGroup),
 Party:groupNative(()=>window.FormwheelPartyGroup),
 Parking:groupNative(()=>window.FormwheelParkingGroup,/^[A-HJ-NP-Z2-9]{12}$/),
 ...Object.fromEntries([...puzzleRaces].map(game=>[game,groupNative(()=>window.FormwheelPuzzleRaceGroup)])),
 Board:{code:()=>boardApi()?.getShareRoom?.()?.code||($("online-room")?.textContent||"").match(/[A-HJ-NP-Z2-9]{8}/)?.[0],input:"online-code",join:"online-join",pattern:/^[A-HJ-NP-Z2-9]{8}$/,
  activeCode:()=>boardApi()?.getRoomInfo?.()?.code,ready:()=>!!boardApi()?.createRoom,create:()=>boardApi().createRoom(),autoJoin:code=>boardApi().joinRoom(code)},
 Piano:{code:()=> $("lobbyCode")?.textContent.trim(),input:"joinCode",join:"joinBtn",pattern:/^\d{4}$/,activeCode:()=>visible("lobby")?$("lobbyCode")?.textContent.trim():null,
  ready:()=>typeof window.createRoom==="function"&&typeof window.joinRoom==="function"&&enabled("createBtn"),prep:()=>nick("myName"),create:()=>$("createBtn").click()},
 GCrown:{code:()=> $("roomCodeDisplay")?.textContent.trim(),input:"joinCode",pattern:/^\d{4}$/,activeCode:()=>{if(!$("lobbyScreen")?.classList.contains("active"))return null;const displayed=$("roomCodeDisplay")?.textContent.trim();if(/^\d{4}$/.test(displayed||""))return displayed;return $("connectionStatus")?.textContent.includes("방 동기화 정상")?readSession("gcrownSessionV2")?.code:null;},
  ready:()=>typeof window.showBattleSetup==="function"&&typeof window.createRoom==="function"&&typeof window.joinRoom==="function"&&/Firebase 연결됨|방 동기화 정상/.test($("connectionStatus")?.textContent||""),
  leave:async()=>{await window.leaveRoom();await waitFor(()=>$("menuScreen")?.classList.contains("active"));},prep:()=>{window.showBattleSetup?.();nick("battleName");},create:()=>window.createRoom(),go:()=>window.joinRoom?.()},
 Balance:{code:()=> $("roomCode")?.textContent.trim(),input:"roomInput",join:"joinConfirm",pattern:/^\d{4}$/,activeCode:()=>visible("roomInfo")?$("roomCode")?.textContent.trim():null,
  ready:()=>typeof $("createBtn")?.onclick==="function"&&typeof $("joinConfirm")?.onclick==="function",prep:()=>{nick("nickname")},joinPrep:()=>{$("joinBtn")?.click();if($("joinArea"))$("joinArea").style.display="block";},create:()=>$("createBtn").click()},
 Territory:{code:()=>new URLSearchParams(location.hash.slice(1)).get("room"),input:"roomCode",join:"joinRoom",pattern:/^[A-HJ-NP-Z2-9]{6}$/,activeCode:()=>($("roomDetail")?.textContent||"").match(/방 코드:\s*([A-HJ-NP-Z2-9]{6})/)?.[1],
  ready:()=>typeof $("createRoom")?.onclick==="function"&&typeof $("joinRoom")?.onclick==="function",prep:()=>document.querySelector('[data-mode="online2"]')?.click(),create:()=>$("createRoom").click()}
};
async function leavePrevious(a,groupKey,game,keep=""){
 const code=a.activeCode?.();if(!code||!a.pattern.test(code)||code===keep)return;
 const saved=readSession(currentRoomKey),prior=readSession(hostAttemptKey),ours=[saved,prior].some(v=>v?.key===groupKey&&v.game===game&&v.room===code);
 if(!ours||!a.leave)throw Error("기존 게임방에 참가 중이에요. 방을 나간 뒤 다시 시도하세요.");
 await a.leave();
}
async function autoCreate(a,groupKey,game){
 await waitFor(a.ready);await leavePrevious(a,groupKey,game);a.prep?.();
 await Promise.resolve(a.create());
 return waitFor(()=>{const c=a.activeCode?.();return c&&a.pattern.test(c)?c:null;});
}
async function autoJoin(a,room,groupKey,game){
 await waitFor(a.ready);
 if(a.activeCode?.()===room)return;
 await leavePrevious(a,groupKey,game,room);a.prep?.();a.joinPrep?.();
 if(a.autoJoin)await a.autoJoin(room);
 else{const field=await waitFor(()=>$(a.input));field.value=room;field.dispatchEvent(new Event("input",{bubbles:true}));if(a.go)await a.go();else{const b=await waitFor(()=>enabled(a.join)&&$(a.join));b.click();}}
 await waitFor(()=>a.activeCode?.()===room);
}

function widget(){
 const launch=readSession(launchKey),isCode=p.get("fwGroupGuest")==="code",groupCode=launch?.code;
 const guest=p.get("fwGroupGuest"),host=p.get("fwGroupHost"),side=p.get("fwGroupSide"),game=Object.keys(games).find(g=>location.pathname.startsWith(games[g])),automatic=p.get("fwGroupAuto")==="1";
 if((isCode?(!codePattern.test(groupCode||"")||launch.game!==game||launch.side!==side):(!keyOk(guest)||!keyOk(host)))||!["host","guest"].includes(side)||!game)return;
 const target=isCode?codeRef(groupCode):pair(guest,host),groupKey=isCode?"code:"+groupCode:"friend:"+guest+":"+host;
 const a=adapters[game],box=elem("aside","");box.style.cssText="position:relative;z-index:99;margin:10px auto;max-width:760px;padding:12px;border:2px solid #648eaa;border-radius:12px;background:#edf6fc;color:#223b58;font:15px system-ui";
 const label=elem("p","그룹 연결 확인 중…"),actions=elem("div","");const say=t=>label.textContent=t;box.append(elem("strong","FORM GROUP · "+game),label,actions,link(p.get("fwLawDirect")==="1"?"LAW 방으로 돌아가기":"그룹으로 돌아가기",p.get("fwLawDirect")==="1"?"/Formwheel/law.html":"/Formwheel/group.html"));document.body.prepend(box);
 let off=null,record=null,user=null,attempt="",busy=false,generation=0,pendingHost=null;
 const valid=()=>user&&record&&(isCode?record.guestUid&&user.uid===(side==="host"?record.hostUid:record.guestUid):record.status==="accepted"&&user.uid===(side==="host"?host:guest));
 const roomStamp=rec=>JSON.stringify([rec?.game,rec?.room,rec?.updatedAt]);
 const publish=async room=>{if(!valid()||side!=="host"||!a.pattern.test(room))throw Error("그룹 또는 방이 변경되었습니다.");const previous=record,gen=generation;await update(target,{game,room,updatedAt:serverTimestamp()});if(gen===generation&&valid()&&(previous?.game!==game||previous?.room!==room))await cleanupRace(previous);};
 const redirect=next=>{markFollowed(groupKey,next);location.href=isCode?codeGameUrl(next.game,groupCode,"guest","",next.room):gameUrl(next.game,guest,host,"guest","",next.room);};
 async function hostAuto(){
  if(busy||!valid())return;busy=true;const gen=generation,start=p.get("fwGroupStart")||"",who=user.uid,baseline=roomStamp(record);
  try{
   const prior=pendingHost||readSession(hostAttemptKey);
   const sameAttempt=prior?.start===start&&prior.key===groupKey&&prior.game===game&&roomOK(game,prior.room)&&(prior.uid===who||(prior.uid===undefined&&prior.published!==false));
   if(sameAttempt&&record.game===game&&record.room===prior.room){
    say("이미 그룹에 공유한 방입니다. 같은 방을 사용합니다.");
    if((game==="Board"||nativeGames.has(game))&&a.activeCode?.()!==prior.room){await autoJoin(a,prior.room,groupKey,game);if(gen!==generation||!valid())return;say("공유한 방에 다시 연결됐어요.");}
    if(gen!==generation||!valid())return;
    writeSession(hostAttemptKey,{...prior,uid:who,published:true});writeSession(currentRoomKey,{key:groupKey,game,room:prior.room});pendingHost=null;
    return;
   }
   let room;
   if(sameAttempt&&prior.published===false){
    if(prior.baseline!==baseline)throw Error("다른 게임방이 공유되었습니다. 그룹으로 돌아가 주세요.");
    // Creating a game room and publishing it to the group are separate writes.
    // Reuse the already-created room instead of getting stuck in it on retry.
    if(a.activeCode?.()===prior.room)room=prior.room;
    else if(game==="Board"||nativeGames.has(game)){await autoJoin(a,prior.room,groupKey,game);room=prior.room;}
   }
   if(!room){say("온라인 방을 자동으로 만들고 있어요…");room=await autoCreate(a,groupKey,game);}
   if(gen!==generation||!valid())return;
   if(roomStamp(record)!==baseline&&!(record.game===game&&record.room===room))throw Error("다른 게임방이 공유되었습니다. 그룹으로 돌아가 주세요.");
   pendingHost={start,key:groupKey,game,room,uid:who,baseline,published:false};
   writeSession(hostAttemptKey,pendingHost);writeSession(currentRoomKey,{key:groupKey,game,room});
   await publish(room);if(gen!==generation||!valid())return;
   writeSession(hostAttemptKey,{...pendingHost,published:true});pendingHost=null;say("방을 공유했어요. 조원이 자동으로 참가합니다.");
  }catch(e){if(gen===generation)say("자동 방 연결 실패: "+(e.message||e.code)+" · 다시 시도하거나 기존 버튼을 사용해 주세요.");}
  finally{if(gen===generation)busy=false}
 }
 async function guestAuto(room){
  if(busy||!valid()||record.game!==game||record.room!==room)return;busy=true;const gen=generation;
  try{say("친구 방에 자동 참가 중…");await autoJoin(a,room,groupKey,game);if(gen===generation&&valid()&&record.game===game&&record.room===room){writeSession(currentRoomKey,{key:groupKey,game,room});say("친구와 같은 방에 연결됐어요.");}}
  catch(e){if(gen===generation)say("자동 참가 실패: "+(e.message||e.code)+" · 다시 시도해 주세요.");}finally{if(gen===generation)busy=false}
 }
 onAuthStateChanged(auth,u=>{
  generation++;off?.();clear(actions);user=u;record=null;attempt="";busy=false;pendingHost=null;
  if(!u||(!isCode&&(u.isAnonymous||u.uid!==(side==="host"?host:guest)))){say("그룹에서 사용한 계정으로 로그인 후 다시 열어 주세요.");return}
  const gen=generation;
  off=onValue(target,snap=>{
   if(gen!==generation)return;
   record=snap.val();clear(actions);if(!valid()){say("활성 그룹이 없습니다.");return}
   if(side==="host"){
    if(automatic){
     actions.append(btn("자동 연결 다시 시도",hostAuto,say));
     if(!attempt){attempt="host";void hostAuto();}
    }else say("게임에서 새 온라인 방을 만든 뒤 그룹에 공유하세요. 기존 방장·대기실 검증이 적용돼요.");
    actions.append(btn("현재 방을 그룹에 공유",async()=>{const room=a.code();if(!room||!a.pattern.test(room))throw Error("먼저 온라인 방을 만들어 주세요.");await publish(room);say("친구에게 같은 게임방을 공유했어요.")},say));
   }else{
    if(!roomOK(record.game,record.room)){say("방장이 게임방을 준비하고 있어요.");return}
    if(automatic&&(record.game!==game||record.room!==p.get("fwGroupRoom"))){redirect(record);return;}
    if(record.game!==game){say("방장이 다른 게임을 선택했어요. 그룹으로 돌아가 주세요.");return}
    if(automatic){
     const key=record.game+"|"+record.room;
     actions.append(btn("자동 참가 다시 시도",()=>guestAuto(record.room),say));
     if(attempt!==key){attempt=key;void guestAuto(record.room);}
    }else{
     say("친구의 방이 준비됐어요. 참가 버튼을 눌러 주세요.");
     actions.append(btn("친구 방 참가",async()=>{if(!valid()||record?.game!==game)throw Error("그룹이 변경됐습니다.");if(a.autoJoin&&nativeGames.has(game)){await autoJoin(a,record.room,groupKey,game);say("친구와 같은 방에 연결됐어요.");return;}a.prep?.();a.joinPrep?.();const field=$(a.input);if(!field)throw Error("게임 참가 화면을 준비해 주세요.");field.value=record.room;if(a.go)a.go();else if($(a.join))$(a.join).click();else throw Error("게임 참가 버튼을 찾지 못했습니다.");say("참가를 요청했어요. 게임 대기실에서 실제 참가 여부를 확인해 주세요.")},say));
    }
   }
  },e=>{if(gen===generation)say("그룹 연결 실패: "+e.code);});
 });
}
if($("groups")){groupPage();codeLobby()}else if($("law-direct-lobby")&&p.get("fwGroupAuto")!=="1")codeLobby("LAW");else widget();
