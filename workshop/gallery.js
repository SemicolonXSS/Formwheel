import {decodeParkingMap,parkingMapLink,parseParkingMapLink} from "../shared/parking-editor-core.mjs?v=20261229-wave-settings";
import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithRedirect,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getDatabase,ref,push,set,get,query,orderByChild,limitToLast,runTransaction,onValue} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
const app=getApps()[0]||initializeApp(config),auth=getAuth(app),db=getDatabase(app),$=id=>document.getElementById(id);
const officialOnly=new URLSearchParams(location.search).get("official")==="1";
let published=[],loadEpoch=0;const allowed=new Set(["Parking","Maze","Music","Form","Check","기타"]);
const validUrl=s=>{try{const u=new URL(s);return u.protocol==="https:"&&u.username===""&&u.password===""?u.href:null}catch{return null}};
const validWorkUrl=(type,url)=>{const safe=validUrl(url);if(!safe)return null;if(type==="Parking"){try{return parkingMapLink(parseParkingMapLink(safe))}catch{return null}}return safe.length<=2048?safe:null};
function render(){const q=$("search").value.trim().toLocaleLowerCase(),type=$("category").value;const filtered=published.filter(x=>(!officialOnly||(x.type==="Parking"&&x.official===true))&&(!type||x.type===type)&&(!q||(x.title+" "+x.description+" "+x.author).toLocaleLowerCase().includes(q)));filtered.sort((a,b)=>$("sort").value==="title"?a.title.localeCompare(b.title,"ko"):(officialOnly?(b.officialAt||0)-(a.officialAt||0):(b.createdAt||0)-(a.createdAt||0)));const container=$("works");container.replaceChildren();$("status").textContent=filtered.length+(officialOnly?"개 공식 커뮤니티 스테이지":"개 공개 작품");if(!filtered.length){$("status").textContent=officialOnly?"선정된 공식 맵이 아직 없어요.":published.length?"조건에 맞는 작품이 없어요.":"공개된 작품이 아직 없어요.";return}(officialOnly?filtered:filtered.slice(0,100)).forEach(x=>{const card=document.createElement("article");card.className="work";const category=document.createElement("span");category.className="tag";category.textContent=x.type==="Parking"&&x.official===true?"🏆 공식 Parking 맵":x.type;const h=document.createElement("h3");h.textContent=x.title;const desc=document.createElement("p");desc.textContent=x.description;const meta=document.createElement("div");meta.className="meta";meta.textContent="by "+x.author;const a=document.createElement("a");a.textContent=x.type==="Parking"?"이 맵 플레이 ↗":"작품 열기 ↗";a.href=x.url;a.target="_blank";a.rel="noopener noreferrer nofollow";card.append(category,h,desc,meta,a);
 if(x.type==="Parking"&&moderator&&activeModerator(moderator,moderationEpoch)){
  const u=moderator,epoch=moderationEpoch,button=document.createElement("button");
  button.type="button";button.className="btn";button.textContent=x.official===true?"공식 선정 해제":"🏆 최고의 맵으로 선정";
  button.onclick=()=>selectOfficial(x,u,epoch,button);card.append(button);
 }
 container.append(card)})}
let stopPublished=null,watchEpoch=0;
const publishedRef=()=>officialOnly||moderator?ref(db,"workshopGallery/published"):query(ref(db,"workshopGallery/published"),orderByChild("createdAt"),limitToLast(100));
function applyPublished(snap){
 const values=snap.val()||{};
 published=Object.entries(values).filter(([key,x])=>x&&x.approved===true&&typeof x.title==="string"&&typeof x.description==="string"&&typeof x.author==="string"&&allowed.has(x.type)&&validWorkUrl(x.type,x.url)).map(([key,x])=>({...x,key,url:validWorkUrl(x.type,x.url),title:x.title.slice(0,60),description:x.description.slice(0,280),author:x.author.slice(0,32)}));
 render();
}
function showLoadError(e){$("status").textContent="작품 갱신 실패 · 목록 새로고침을 눌러 다시 시도하세요.";console.error(e)}
async function load(){const epoch=++loadEpoch;try{const snap=await get(publishedRef());if(epoch!==loadEpoch)return;applyPublished(snap)}catch(e){if(epoch===loadEpoch)showLoadError(e)}}
function watchPublished(){
 const epoch=++watchEpoch;++loadEpoch;
 stopPublished?.();
 // Subscribe only to the already public, existing authorized collection.
 stopPublished=onValue(publishedRef(),snap=>{if(epoch!==watchEpoch)return;++loadEpoch;applyPublished(snap)},e=>{if(epoch===watchEpoch)showLoadError(e)});
}
// Match the existing server-side Rules. UI gating is not an authorization boundary.
const isModerator=claims=>claims?.producer===true||claims?.admin===true||
 (claims?.email==="not404spam@gmail.com"&&claims?.email_verified===true);
let moderator=null,moderationEpoch=0,reviewEpoch=0,approving=false,selectingOfficial=false;
const activeModerator=(u,epoch)=>moderator===u&&auth.currentUser===u&&moderationEpoch===epoch;
function reviewRecord(x){
 if(!x||typeof x!=="object"||!allowed.has(x.type)||
  !Number.isSafeInteger(x.createdAt)||x.createdAt<0)return null;
 for(const [k,n] of [["title",60],["description",280],["author",32]])
  if(typeof x[k]!=="string"||!x[k].trim()||x[k].length>n)return null;
 const url=typeof x.url==="string"&&validWorkUrl(x.type,x.url);
 if(!url||url.length>2048)return null;
 return {title:x.title,description:x.description,author:x.author,type:x.type,url,createdAt:x.createdAt};
}
const sameReview=(a,b)=>Object.keys(a).every(k=>a[k]===b[k]);
async function publicationKey(uid,id){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([uid,id])));
 return "review_"+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
async function resetModeration(u){
 const epoch=++moderationEpoch;moderator=null;approving=false;selectingOfficial=false;
 $("moderation").hidden=true;$("moderationJump").hidden=true;$("moderationLogin").hidden=true;$("moderationAccess").textContent="관리자 권한 확인 중…";$("pendingWorks").replaceChildren();$("moderationStatus").textContent="";$("officialAdminStatus").hidden=true;$("officialAdminStatus").textContent="";render();watchPublished();
 if(!u){$("moderationLogin").hidden=false;$("moderationAccess").textContent="작품 승인 목록은 관리자 Google 로그인 후 표시됩니다.";return;}
 if(u.isAnonymous){$("moderationLogin").hidden=false;$("moderationAccess").textContent="게스트 접속 중 · 작품을 승인하려면 관리자 Google 계정으로 전환하세요.";return;}
 try{
  const token=await u.getIdTokenResult();
  if(auth.currentUser!==u||epoch!==moderationEpoch)return;
  if(!isModerator(token.claims)){$("moderationLogin").hidden=false;$("moderationAccess").textContent="일반 회원 접속 중 · 작품을 승인하려면 관리자 계정으로 전환하세요.";return;}
  moderator=u;watchPublished();$("moderationJump").hidden=false;$("moderationAccess").textContent="관리자 계정 확인 완료 · 작품 승인 버튼에서 검토 목록을 열 수 있어요.";$("authStatus").textContent="관리자 로그인됨 · 작품 제출 및 승인 가능";$("moderation").hidden=false;$("officialAdminStatus").hidden=false;$("officialAdminStatus").textContent="관리자: 공개된 Parking 맵에서 최고의 맵을 선정하거나 해제할 수 있습니다.";await Promise.all([loadModeration(),load()]);if(activeModerator(u,epoch)&&location.hash==="#moderation")$("moderation").scrollIntoView({block:"start"});
 }catch(e){if(auth.currentUser===u&&epoch===moderationEpoch&&!moderator){$("moderationLogin").hidden=false;$("moderationAccess").textContent="관리자 권한을 확인하지 못했어요. 다시 Google 로그인해 주세요.";}console.warn("Gallery moderation unavailable",e.code||e.message)}
}
async function loadModeration(){
 const u=moderator,epoch=moderationEpoch,request=++reviewEpoch;
 if(!u||!activeModerator(u,epoch))return;
 const current=()=>activeModerator(u,epoch)&&request===reviewEpoch;
 $("refreshModeration").disabled=true;$("pendingWorks").replaceChildren();
 $("moderationStatus").textContent="검토 목록을 불러오는 중…";$("moderationJump").textContent="🛡️ 작품 승인";
 try{
  const [sub,pub]=await Promise.all([get(ref(db,"workshopGallery/submissions")),get(ref(db,"workshopGallery/published"))]);
  if(!current())return;
  const entries=[],existing=pub.val()||{};
  for(const [uid,items] of Object.entries(sub.val()||{})){
   if(!items||typeof items!=="object")continue;
   for(const [id,raw] of Object.entries(items)){
    const data=reviewRecord(raw);
    if(!data)continue;
    const key=await publicationKey(uid,id);
    if(!current())return;
    if(existing[key]||Object.values(existing).some(x=>x?.approved===true&&sameReview(data,x)))continue;
    entries.push({uid,id,key,data});
   }
  }
  entries.sort((a,b)=>b.data.createdAt-a.data.createdAt);
  if(!current())return;
  $("moderationStatus").textContent=entries.length?entries.length+"개 승인 대기 중":"승인할 작품이 없어요.";$("moderationJump").textContent="🛡️ 작품 승인 ("+entries.length+")";
  for(const entry of entries){
   const x=entry.data,card=document.createElement("article");card.className="work";
   const tag=document.createElement("span");tag.className="tag";tag.textContent=x.type;
   const h=document.createElement("h3");h.textContent=x.title;
   const desc=document.createElement("p");desc.textContent=x.description;
   const meta=document.createElement("div");meta.className="meta";meta.textContent="by "+x.author;
   const link=document.createElement("a");link.href=x.url;link.textContent="검토용 작품 열기 ↗";link.target="_blank";link.rel="noopener noreferrer nofollow";
   const button=document.createElement("button");button.type="button";button.className="btn";button.textContent="승인하여 공개";
   button.onclick=()=>approveEntry(entry,u,epoch,button);
   card.append(tag,h,desc,meta,link,button);$("pendingWorks").append(card);
  }
 }catch(e){if(current())$("moderationStatus").textContent="검토 목록을 불러올 수 없어요. 관리자 권한과 연결을 확인하세요.";console.error(e)}
 finally{if(current())$("refreshModeration").disabled=false}
}
// Official status is an explicit moderator decision on a currently public,
 // immutable-by-visitors Parking entry. Preserve all original fields.
async function selectOfficial(entry,u,epoch,button){
 if(selectingOfficial||!activeModerator(u,epoch)||entry.type!=="Parking")return;
 const selecting=entry.official!==true;
 if(!confirm("‘"+entry.title+"’ "+(selecting?"맵을 공식 커뮤니티 스테이지로 선정할까요?":"맵의 공식 선정을 해제할까요?")))return;
 const expected=reviewRecord(entry);
 if(!expected)return;
 selectingOfficial=true;button.disabled=true;
 $("officialAdminStatus").textContent="공식 맵 상태 반영 중…";
 try{
  const token=await u.getIdTokenResult(true);
  if(!activeModerator(u,epoch)||!isModerator(token.claims))throw Error("permission");
  const target=ref(db,"workshopGallery/published/"+entry.key);
  await runTransaction(target,old=>{
   // Firebase can initially supply null from an empty local cache. Returning
   // null causes a compare-and-swap retry if the server has the record.
   // It cannot delete an existing record because the expected state is null.
   if(old===null)return null;
   const record=reviewRecord(old);
   if(!record||old.approved!==true||record.type!=="Parking"||!sameReview(expected,record)||(old.official===true)===selecting)return undefined;
   return {...old,official:selecting,officialAt:selecting?Date.now():null};
  },{applyLocally:false});
  if(!activeModerator(u,epoch))return;
  const saved=(await get(target)).val();
  if(!saved||saved.approved!==true||(saved.official===true)!==selecting||!sameReview(expected,reviewRecord(saved)||{}))throw Error("selection verification");
  await load();
  if(activeModerator(u,epoch))$("officialAdminStatus").textContent=selecting?"🏆 공식 맵 선정 완료! "+entry.title:"공식 선정 해제 완료. 공개 갤러리에는 그대로 남아 있어요.";
 }catch(e){if(activeModerator(u,epoch))$("officialAdminStatus").textContent="선정 실패: 관리자 권한·연결·기존 작품 상태를 확인하세요.";console.error(e)}
 finally{if(activeModerator(u,epoch)){selectingOfficial=false;button.disabled=false}}
}
async function approveEntry(entry,u,epoch,button){
 if(approving||!activeModerator(u,epoch))return;
 if(!confirm("‘"+entry.data.title+"’ 작품을 공개 갤러리에 게시할까요?"))return;
 approving=true;button.disabled=true;$("refreshModeration").disabled=true;
 $("moderationStatus").textContent="승인 중…";
 try{
  const token=await u.getIdTokenResult(true);
  if(!activeModerator(u,epoch)||!isModerator(token.claims))throw new Error("permission");
  const original=await get(ref(db,"workshopGallery/submissions/"+entry.uid+"/"+entry.id));
  const data=reviewRecord(original.val());
  if(!data||!sameReview(entry.data,data))throw new Error("submission changed");
  if(!activeModerator(u,epoch))return;
  const target=ref(db,"workshopGallery/published/"+entry.key);
  const result=await runTransaction(target,old=>old===null?{...data,approved:true}:undefined,{applyLocally:false});
  if(!activeModerator(u,epoch))return;
  const saved=(await get(target)).val();
  if(saved?.approved!==true||!sameReview(data,saved))throw new Error("publication verification");
  await load();await loadModeration();
  if(activeModerator(u,epoch))$("moderationStatus").textContent=result.committed?"공개 승인 완료! "+data.title+(officialOnly?" · 전체 Parking 목록에서 확인하세요. 공식 맵 선정은 별도입니다.":""):"이미 승인된 작품입니다.";
 }catch(e){if(activeModerator(u,epoch))$("moderationStatus").textContent="승인 실패: 권한 또는 연결을 확인하고 다시 시도하세요.";console.error(e)}
 finally{if(activeModerator(u,epoch)){approving=false;button.disabled=false;$("refreshModeration").disabled=false}}
}
$("refreshPublished").onclick=()=>{watchPublished();load()};
$("refreshModeration").onclick=()=>{if(!approving)loadModeration()};
["search","category","sort"].forEach(id=>$(id).addEventListener(id==="search"?"input":"change",render));
onAuthStateChanged(auth,u=>{$("send").disabled=!u;$("login").hidden=!!u&&!u.isAnonymous;$("logout").hidden=!u;$("authStatus").textContent=u?.isAnonymous?"게스트 로그인됨 · Google 계정으로 전환 가능":u?"회원 로그인됨 · 작품 제출 가능":"작품을 제출하려면 Google 로그인이 필요해.";resetModeration(u);});
async function googleLogin(selectAccount=false){const provider=new GoogleAuthProvider();if(selectAccount)provider.setCustomParameters({prompt:"select_account"});try{await signInWithPopup(auth,provider)}catch(e){if(e.code==="auth/popup-blocked")await signInWithRedirect(auth,provider);else{const message="로그인 실패: "+e.code;$("submitStatus").textContent=message;if(selectAccount)$("moderationAccess").textContent=message;}}}
$("login").onclick=()=>googleLogin();$("moderationLogin").onclick=()=>googleLogin(true);
$("logout").onclick=()=>signOut(auth);
$("submission").addEventListener("submit",async e=>{e.preventDefault();const u=auth.currentUser;if(!u){$("submitStatus").textContent="먼저 로그인해 줘.";return}const f=new FormData(e.currentTarget);const title=String(f.get("title")||"").trim(),description=String(f.get("description")||"").trim(),author=String(f.get("author")||"").trim(),type=String(f.get("type")||""),url=validWorkUrl(type,String(f.get("url")||"").trim());if(!title||title.length>60||!description||description.length>280||!author||author.length>32||!allowed.has(type)||!url){$("submitStatus").textContent="입력값을 확인해 줘. HTTPS 링크만 등록할 수 있어.";return}const data={title,description,author,type,url,createdAt:Date.now()};$("send").disabled=true;$("submitStatus").textContent="제출하는 중…";try{const item=push(ref(db,"workshopGallery/submissions/"+u.uid));await set(item,data);$("submitStatus").textContent="검토 요청 완료! 승인되면 공개 갤러리에 나타나.";e.target.reset();if(moderator&&activeModerator(u,moderationEpoch))await loadModeration()}catch(err){console.error(err);$("submitStatus").textContent="제출 실패: Firebase 규칙 또는 인증을 확인해 줘. ("+err.code+")"}finally{$("send").disabled=!auth.currentUser}});
const selected=new URLSearchParams(location.search).get("category");if(allowed.has(selected))$("category").value=selected;
if(officialOnly){$("galleryHeading").textContent="🏆 FORM PARKING · 공식 커뮤니티 스테이지";$("category").value="Parking";$("category").disabled=true;$("officialGalleryLink").hidden=true;$("allGalleryLink").hidden=false;}
if(location.hash.startsWith("#parking=")){
 try{const map=decodeParkingMap(location.hash.slice(9)),form=$("submission");form.elements.title.value=map.name.slice(0,60);form.elements.type.value="Parking";form.elements.url.value=parkingMapLink(map);form.elements.description.value="커스텀 주차 맵 · 벽 "+map.walls.length+"개";$("category").value="Parking";$("submitStatus").textContent="맵 연결 완료 · 닉네임을 입력해 검토 요청하세요."}
 catch{$("submitStatus").textContent="커스텀 맵 링크를 읽을 수 없어요."}
}

if(!stopPublished)watchPublished();
