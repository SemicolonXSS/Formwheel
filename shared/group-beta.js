import{initializeApp,getApps}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth,onAuthStateChanged,signInAnonymously}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getDatabase,ref,get,set,update,remove,onValue,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(config),auth=getAuth(app),db=getDatabase(app);
const base="formwheelV2/groupBeta",codeBase="formwheelV2/groupCodeBeta",social="formwheelV2/socialFree";
const games={Board:"/Formwheel/board/",Piano:"/Formwheel_Piano/",GCrown:"/Formwheel_GCrown/",Balance:"/Formwheel_Balance/",Territory:"/Formwheel_Territory/"};
const $=id=>document.getElementById(id),r=p=>ref(db,p),read=async p=>(await get(r(p))).val();
const keyOk=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const pair=(guest,host)=>r(base+"/"+guest+"/"+host);
const p=new URLSearchParams(location.search);
const codePattern=/^[A-HJ-NP-Z2-9]{16}$/;
const cleanCode=value=>String(value||"").toUpperCase().replace(/[\s-]/g,"");
const codeRef=code=>r(codeBase+"/"+code);
function generateCode(){const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>alphabet[n&31]).join("");}
const displayCode=code=>code.match(/.{1,4}/g).join("-");
const launchKey="fw:group-code-launch:v1";
function codeGameUrl(game,code,side){sessionStorage.setItem(launchKey,JSON.stringify({game,code,side}));const u=new URL(games[game],location.origin);u.searchParams.set("fwGroupGuest","code");u.searchParams.set("fwGroupSide",side);return u.href;}
function codeLobby(){
 let user=null,off=null,active="",generation=0,busy=false,record=null;
 const show=t=>$("code-status").textContent=t;
 const savedKey=uid=>"fw:group-code:v1:"+uid;
 const remember=(uid,code)=>{try{if(code)localStorage.setItem(savedKey(uid),code);else localStorage.removeItem(savedKey(uid));}catch{}};
 const restore=uid=>{try{const c=localStorage.getItem(savedKey(uid));return codePattern.test(c||"")?c:""}catch{return ""}};
 function render(){
  const box=$("code-group");clear(box);if(!record||!active||!user)return;
  const host=record.hostUid===user.uid,guest=record.guestUid===user.uid;if(!host&&!guest)return;
  const code=active;box.append(elem("h3","그룹 코드 · "+displayCode(code)));
  box.append(btn("코드 복사",async()=>{await navigator.clipboard.writeText(displayCode(code));show("그룹 코드를 복사했어요.")},show));
  box.append(elem("p",record.guestUid?"2명 참가 · 그룹 유지 중":"1명 참가 · 친구가 코드로 들어오길 기다리고 있어요."));
  if(record.guestUid){
   if(host){const select=elem("select","");select.setAttribute("aria-label","코드 그룹 게임 선택");for(const game of Object.keys(games)){const o=elem("option",game);o.value=game;select.append(o)}if(Object.hasOwn(games,record.game))select.value=record.game;box.append(select,btn("게임 열기",()=>{location.href=codeGameUrl(select.value,code,"host")},show));if(Object.hasOwn(games,record.game))box.append(elem("p","공유된 게임: "+record.game));}
   else if(Object.hasOwn(games,record.game)&&record.room!=="-")box.append(btn(record.game+" 참가",()=>{location.href=codeGameUrl(record.game,code,"guest")},show));
   else box.append(elem("p","방장이 게임을 열고 방을 공유할 때까지 기다려 주세요."));
  }
  box.append(btn("그룹 나가기",async()=>{await remove(codeRef(code));remember(user.uid,"");watch("");show("그룹을 종료했어요.")},show));
 }
 function watch(code){const ticket=++generation;off?.();off=null;active=code;record=null;render();if(!code||!user)return;
  off=onValue(codeRef(code),snap=>{if(ticket!==generation)return;record=snap.val();if(!record){remember(user.uid,"");watch("");show("그룹이 종료됐어요.");return}show("코드 그룹에 연결됐어요.");render()},e=>{if(ticket===generation){remember(user.uid,"");watch("");show("그룹을 열 수 없어요: "+(e.code||e.message));}});
 }
 async function identity(){await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);return auth.currentUser;}
 async function action(fn){if(busy)return;busy=true;$("code-create").disabled=$("code-join").disabled=true;try{const u=await identity();if(active&&record)throw Error("기존 그룹에서 나간 뒤 새 그룹을 이용해 주세요.");await fn(u);}catch(e){show("실패: "+(e.code||e.message)+" · 코드와 그룹 상태를 확인해 주세요.")}finally{busy=false;$("code-create").disabled=$("code-join").disabled=false}}
 $("code-create").onclick=()=>action(async u=>{let code;for(let i=0;i<3;i++){const c=generateCode();try{await set(codeRef(c),{hostUid:u.uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});code=c;break}catch(e){if(i===2)throw e}}remember(u.uid,code);user=u;watch(code);});
 $("code-join").onclick=()=>action(async u=>{const code=cleanCode($("code-input").value);if(!codePattern.test(code))throw Error("16자리 코드를 입력해 주세요.");try{const current=await read(codeBase+"/"+code);if(current?.hostUid===u.uid||current?.guestUid===u.uid){remember(u.uid,code);user=u;watch(code);return}}catch{}await set(r(codeBase+"/"+code+"/guestUid"),u.uid);remember(u.uid,code);user=u;watch(code);});
 onAuthStateChanged(auth,u=>{user=u;watch(u?restore(u.uid):"");if(!active)show(u?(u.isAnonymous?"게스트 준비 완료":"로그인 계정 준비 완료"):"로그인 없이 그룹을 만들거나 참가할 수 있어요.");});
}

function gameUrl(game,guest,host,side){const u=new URL(games[game],location.origin);u.searchParams.set("fwGroupGuest",guest);u.searchParams.set("fwGroupHost",host);u.searchParams.set("fwGroupSide",side);return u.href;}
const elem=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
function btn(t,fn,say){const b=elem("button",t);b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){say("작업 실패: "+(e.code||e.message))}finally{b.disabled=false}};return b}
const named=async uid=>{try{const v=await read(social+"/handleByUid/"+uid);return v?"@"+v:"친구"}catch{return "친구"}};
function clear(node){node.replaceChildren()}
function link(t,url){const a=elem("a",t);a.href=url;a.className="btn";return a;}
function groupPage(){
 let stop=[],generation=0,incomingSequence=0,me=null,friends={},rows=new Map();
 const say=t=>{$("status").textContent=t};
 function render(){
  clear($("groups"));if(!rows.size){$("groups").append(elem("p","아직 그룹이 없어요."));return}
  for(const [id,x] of rows){
   const {guest,host,record,name}=x,isHost=me?.uid===host;
   if(!record)continue;
   const box=elem("div","");box.className="entry";box.append(elem("strong",name+" · "+(isHost?"내가 방장":"친구가 방장")+" · "+(record.status==="accepted"?"그룹 참여 중":"초대 대기")));
   if(record.status==="pending"&&!isHost)box.append(btn("수락",()=>update(pair(guest,host),{status:"accepted",updatedAt:serverTimestamp()}),say));
   if(record.status==="accepted"){
    if(isHost){
     const select=elem("select","");select.setAttribute("aria-label","그룹 게임 선택");
     Object.keys(games).forEach(g=>{const o=elem("option",g);o.value=g;select.append(o)});if(record.game)select.value=record.game;
     box.append(select,btn("선택한 게임 열기",()=>{location.href=gameUrl(select.value,guest,host,"host")},say));
    }
    if(record.game&&record.room&&Object.hasOwn(games,record.game)){if(isHost)box.append(elem("p","현재 공유된 게임: "+record.game));else box.append(link(record.game+" 참가",gameUrl(record.game,guest,host,"guest")));}
   }
   box.append(btn(record.status==="pending"?"초대 취소/거절":"그룹 나가기",()=>remove(pair(guest,host)),say));$("groups").append(box);
  }
 }
 async function connect(u){
  const ticket=++generation;stop.forEach(f=>f());stop=[];rows.clear();friends={};me=u&&!u.isAnonymous?u:null;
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
   const incoming=Object.entries(snap.val()||{});const result=await Promise.all(incoming.filter(([id])=>keyOk(id)&&!blocks[id]).map(async([host,record])=>({guest:self,host,record,name:friends[host]||await named(host)})));if(ticket!==generation||seq!==incomingSequence)return;for(const key of rows.keys())if(key.startsWith("in:"))rows.delete(key);for(const item of result)rows.set("in:"+item.host,item);render()},e=>say("그룹 연결 오류: "+e.code)));
 }
 $("invite").onclick=async()=>{const id=$("friend").value;if(!me||!friends[id])return;try{await set(pair(id,me.uid),{status:"pending",createdAt:serverTimestamp(),updatedAt:serverTimestamp(),game:"none",room:"-"});say("그룹 초대를 보냈어요. 친구가 수락하면 시작할 수 있어요.")}catch(e){say("초대 실패: "+(e.code||e.message))}};
 onAuthStateChanged(auth,u=>connect(u).catch(e=>say("연결 실패: "+(e.code||e.message))));
}
const adapters={
 Board:{code:()=>($("online-room")?.textContent||"").match(/[A-HJ-NP-Z2-9]{8}/)?.[0],input:"online-code",join:"online-join",pattern:/^[A-HJ-NP-Z2-9]{8}$/},
 Piano:{code:()=> $("lobbyCode")?.textContent.trim(),input:"joinCode",join:"joinBtn",pattern:/^\d{4}$/},
 GCrown:{code:()=> $("roomCodeDisplay")?.textContent.trim(),input:"joinCode",pattern:/^\d{4}$/,prep:()=>window.showBattleSetup?.(),go:()=>window.joinRoom?.()},
 Balance:{code:()=> $("roomCode")?.textContent.trim(),input:"roomInput",join:"joinConfirm",pattern:/^\d{4}$/,prep:()=>{if($("joinArea"))$("joinArea").style.display="block";if($("nickname")&&!$("nickname").value)$("nickname").value="그룹 플레이어"}},
 Territory:{code:()=>new URLSearchParams(location.hash.slice(1)).get("room"),input:"roomCode",join:"joinRoom",pattern:/^[A-HJ-NP-Z2-9]{6}$/,prep:()=>document.querySelector('[data-mode="online2"]')?.click()}
};
function widget(){
 let launch=null;try{launch=JSON.parse(sessionStorage.getItem(launchKey)||"null")}catch{}
 const isCode=p.get("fwGroupGuest")==="code",groupCode=launch?.code;
 const guest=p.get("fwGroupGuest"),host=p.get("fwGroupHost"),side=p.get("fwGroupSide"),game=Object.keys(games).find(g=>location.pathname.startsWith(games[g]));
 if((isCode?(!codePattern.test(groupCode||"")||launch.game!==game||launch.side!==side):(!keyOk(guest)||!keyOk(host)))||!["host","guest"].includes(side)||!game)return;
 const target=isCode?codeRef(groupCode):pair(guest,host);
 const a=adapters[game],box=elem("aside","");box.style.cssText="position:relative;z-index:99;margin:10px auto;max-width:760px;padding:12px;border:2px solid #648eaa;border-radius:12px;background:#edf6fc;color:#223b58;font:15px system-ui";
 const label=elem("p","그룹 연결 확인 중…"),actions=elem("div","");const say=t=>label.textContent=t;box.append(elem("strong","FORM GROUP · "+game),label,actions,link("그룹으로 돌아가기","/Formwheel/group.html"));document.body.prepend(box);
 let off=null,record=null,user=null;
 onAuthStateChanged(auth,u=>{
  off?.();clear(actions);user=u;record=null;
  if(!u||(!isCode&&(u.isAnonymous||u.uid!==(side==="host"?host:guest)))){say("그룹에서 사용한 정식 계정으로 로그인 후 다시 열어 주세요.");return}
  off=onValue(target,snap=>{
   record=snap.val();clear(actions);if(isCode?(!record?.guestUid||u.uid!==(side==="host"?record.hostUid:record.guestUid)):record?.status!=="accepted"){say("활성 그룹이 없습니다.");return}
   if(side==="host"){
    say("게임에서 새 온라인 방을 만든 뒤 그룹에 공유하세요. 기존 방장·대기실 검증이 적용돼요.");
    actions.append(btn("현재 방을 그룹에 공유",async()=>{const room=a.code();if(!room||!a.pattern.test(room))throw Error("먼저 온라인 방을 만들어 주세요.");await update(target,{game,room,updatedAt:serverTimestamp()});say("친구에게 같은 게임방을 공유했어요.")},say));
   }else{
    if(record.game!==game||!a.pattern.test(record.room||"")){say("방장이 다른 게임을 선택했어요. 그룹으로 돌아가 주세요.");return}
    say("친구의 방이 준비됐어요. 참가 버튼을 눌러 주세요.");
    actions.append(btn("친구 방 참가",()=>{if(!user||record?.game!==game||(isCode?record.guestUid!==user.uid:record?.status!=="accepted"))throw Error("그룹이 변경됐습니다.");a.prep?.();const field=$(a.input);if(!field)throw Error("게임 참가 화면을 준비해 주세요.");field.value=record.room;if(a.go)a.go();else if($(a.join))$(a.join).click();else throw Error("게임 참가 버튼을 찾지 못했습니다.");say("참가를 요청했어요. 게임 대기실에서 실제 참가 여부를 확인해 주세요.")},say));
   }
  },e=>say("그룹 연결 실패: "+e.code));
 });
}
if($("groups")){groupPage();codeLobby()}else widget();
