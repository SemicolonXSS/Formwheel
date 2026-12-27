/* Hub-only live broadcast. Firebase Rules enforce operator authorization. */
import {getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onIdTokenChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,onValue,update,remove,push,serverTimestamp,get,set} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const app=getApps().find(a=>a.name==="[DEFAULT]");
if(app) start(app);
function start(app){
 const auth=getAuth(app),db=getDatabase(app),base="formwheelV2/liveBroadcast";
 let offset=0,ready=false,latest=null,timer,gen=0;
 const joined=Date.now(),seen=new Set();
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const clear=()=>{clearTimeout(timer);document.getElementById("fw-broadcast-toast")?.remove()};
 function render(){
  if(!ready)return;
  const m=latest,now=Date.now()+offset;
  if(m?.target&&m.target!=="*"&&m.target!=="/Formwheel"){clear();return}
  if(!m||!m.active||typeof m.id!=="string"||typeof m.message!=="string"||!["notice","urgent","event"].includes(m.type)||![5000,10000,30000].includes(m.duration)||!Number.isFinite(m.createdAt)||m.createdAt<joined+offset||m.createdAt+m.duration<=now){clear();return}
  if(document.hidden||seen.has(m.id))return;
  try{if(sessionStorage.getItem("fw-broadcast:"+m.id))return;sessionStorage.setItem("fw-broadcast:"+m.id,"1")}catch{}
  seen.add(m.id);clear();
  const box=el("aside");box.id="fw-broadcast-toast";box.setAttribute("role","status");
  box.style.cssText="position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10030;width:min(480px,92vw);box-sizing:border-box;background:#292153;color:white;padding:14px;border-radius:14px;box-shadow:0 6px 24px #0004;overflow-wrap:anywhere";
  const close=el("button","닫기");close.type="button";close.style.cssText="float:right";close.onclick=clear;
  box.append(close,el("strong",({notice:"📢 공지",urgent:"⚠ 긴급 공지",event:"🎉 이벤트"})[m.type]),el("p",m.message));for(const node of box.children)node.style.setProperty("color","#fff","important");close.style.setProperty("background-color","#403369","important");
// These controls belong to the actual broadcast, not a detached notice selector.
// Open its stable-ID thread; the existing authenticated archive remains authoritative.
const actions=el("div");actions.className="fw-broadcast-actions";actions.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px";
for(const [mode,label] of [["reaction","👍 반응"],["comment","💬 댓글"]]){
 const b=el("button",label);b.type="button";b.style.cssText="min-height:44px;border:1px solid #b9a9f4;border-radius:9px;padding:8px 12px;color:#fff!important;background:#403369!important;cursor:pointer";
 b.onclick=()=>{const request={id:m.id,mode};window.FormwheelNoticeRequest=request;window.dispatchEvent(new CustomEvent("fw-notice-open",{detail:request}));clear();};actions.append(b);
}
box.append(actions);document.body.append(box);
  timer=setTimeout(clear,Math.max(0,m.createdAt+m.duration-now));
 }
 onValue(ref(db,".info/serverTimeOffset"),s=>{offset=Number(s.val())||0;ready=true;render()});
 onValue(ref(db,base+"/current"),s=>{const next=s.val();if(next?.id!==latest?.id||!next?.active)clear();latest=next;render()},e=>console.debug("Broadcast unavailable",e.code));
 document.addEventListener("visibilitychange",render);
 onIdTokenChanged(auth,async user=>{
  const id=++gen;document.getElementById("fw-broadcast-admin")?.remove();if(!user||user.isAnonymous)return;
  try{
   const c=(await user.getIdTokenResult()).claims;
   if(id!==gen||!(c.admin===true||c.producer===true||(c.email==="not404spam@gmail.com"&&c.email_verified===true)))return;
   const panel=el("details");panel.id="fw-broadcast-admin";panel.style.cssText="box-sizing:border-box;width:calc(100% - 24px);max-width:940px;margin:8px auto;padding:12px;background:#292153;color:#fff;border:1px solid #b9a9f4;border-radius:12px";
   const input=el("textarea");input.maxLength=500;input.rows=3;input.placeholder="전체 허브 공지";input.setAttribute("aria-label","방송 메시지");input.style.cssText="display:block;width:100%;box-sizing:border-box;margin:10px 0";
   const target=el("select");target.setAttribute("aria-label","방송 대상 프로젝트");
   function refreshTargets(){const previous=target.value;target.replaceChildren();const add=(v,t)=>{const o=el("option",t);o.value=v;target.append(o)};add("*","🌐 전체 프로젝트");add("/Formwheel","Hub");const seenPaths=new Set(["/Formwheel"]);for(const p of [...(window.FormwheelHubProjects||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name)))){try{const u=new URL(p.url,location.href);const k=u.pathname.replace(/index\.html$/i,"").replace(/\/$/,"")||"/";if(u.hostname!==location.hostname||/^\/(Blitz|IWannaGetTheFlag)(\/|$)/i.test(k)||seenPaths.has(k))continue;seenPaths.add(k);add(k,p.name)}catch{}}if([...target.options].some(o=>o.value===previous))target.value=previous;}
   refreshTargets();
   const comments=el("input");comments.type="checkbox";comments.checked=true;
   const commentsLabel=el("label"," 댓글 공지에도 공개 (전체/Hub 방송만)");commentsLabel.prepend(comments);
   function syncComments(){comments.disabled=!["*","/Formwheel"].includes(target.value)}
   target.addEventListener("change",syncComments);target.addEventListener("focus",()=>{refreshTargets();syncComments()});syncComments();
   const type=el("select"),duration=el("select");type.setAttribute("aria-label","공지 유형");duration.setAttribute("aria-label","표시 시간");
   for(const [v,t] of [["notice","일반"],["urgent","긴급"],["event","이벤트"]]){const o=el("option",t);o.value=v;type.append(o)}
   for(const n of [5000,10000,30000]){const o=el("option",n/1000+"초");o.value=n;duration.append(o)}duration.value="10000";
   const send=el("button","방송 보내기"),cancel=el("button","방송 취소"),status=el("p");send.type=cancel.type="button";status.setAttribute("role","status");
   async function action(fn){send.disabled=cancel.disabled=true;try{status.textContent=(await fn())||"완료"}catch(e){status.textContent="실패: "+(e.code||"오류")}finally{send.disabled=cancel.disabled=false}}
   send.onclick=()=>{const message=input.value.trim();const destination=target.value;const publishComments=comments.checked&&["*","/Formwheel"].includes(destination);if(!message||!confirm(target.selectedOptions[0].textContent+"에 방송할까요?"))return;action(async()=>{const key=push(ref(db,base+"/history")).key;const record={message,type:type.value,duration:Number(duration.value),createdAt:serverTimestamp(),...(destination==="*"?{}:{target:destination})};await update(ref(db,base),{current:{...record,id:key,active:true},["history/"+key]:record});input.value="";
    if(publishComments){try{const saved=(await get(ref(db,base+"/history/"+key))).val();await set(ref(db,"formwheelV2/noticeResponseV1/notices/"+key),{message:saved.message,type:saved.type,createdAt:saved.createdAt,open:true});return "방송 및 댓글 공지 공개 완료";}catch(e){return "방송 완료 · 댓글 공지 공개 실패. 지난 공지에서 기존 방송을 다시 공개할 수 있습니다.";}}})};
   cancel.onclick=()=>action(()=>remove(ref(db,base+"/current")));
   const summary=el("summary","📢 LIVE BROADCAST · 전체 공지 보내기");summary.style.cssText="cursor:pointer;font-weight:700";for(const node of [panel,summary,status])node.style.setProperty("color","#fff","important");for(const node of [input,target,type,duration,send,cancel]){node.style.setProperty("color","#fff","important");node.style.setProperty("background-color","#403369","important");}panel.append(summary,target,input,type,duration,commentsLabel,send,cancel,status);const header=document.querySelector("body > header");if(header)header.after(panel);else document.body.prepend(panel);
  }catch(e){console.debug("Broadcast admin unavailable",e.code)}
 });
}
