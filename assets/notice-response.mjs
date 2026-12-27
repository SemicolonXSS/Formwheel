import {getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onIdTokenChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,get,onValue,query,orderByChild,limitToLast,set,remove,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {REACTIONS,keyFor,operator,eligibleNotice,cleanMessage,threadRows,unreadAnswers} from "./notice-response-model.mjs";
const root=document.getElementById("fw-notice-response");
let requestNotice=null, pendingRequest=null;
if(root?.dataset.enabled==="true"){
 const activate=()=>{if(root.open&&!root.dataset.started){root.dataset.started="true";start()}};
 function openRequested(request){
  if(!request||typeof request.id!=="string"||!request.id||!["reaction","comment"].includes(request.mode))return;
  pendingRequest=request;
  if(!["home","events"].includes(document.body.dataset.horizonView))document.querySelector('#fw-horizon-nav [data-horizon-view="home"]')?.click();
  root.open=true;activate();requestNotice?.();root.scrollIntoView({block:"nearest"});
 }
 window.addEventListener("fw-notice-open",event=>{delete window.FormwheelNoticeRequest;openRequested(event.detail)});
 root.addEventListener("toggle",activate);activate();
 if(window.FormwheelNoticeRequest){const request=window.FormwheelNoticeRequest;delete window.FormwheelNoticeRequest;openRequested(request);}
}
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function button(text,fn){const b=el("button",text);b.type="button";b.onclick=fn;return b}
function start(){
 const app=getApps().find(a=>a.name==="[DEFAULT]");
 const content=root.querySelector("[data-content]");
 if(!app){content.textContent="로그인 모듈을 불러오지 못했습니다. 새로고침해 주세요.";return}
 const db=getDatabase(app), auth=getAuth(app), path="formwheelV2/noticeResponseV1";
 const R=(p)=>ref(db,path+"/"+p);
 const status=el("p");status.setAttribute("role","status");
 const hint=el("p"), list=el("div"), detail=el("div"), adminBox=el("div");
 list.className="fw-nr-list";list.setAttribute("aria-label","지난 공지 목록");detail.className="fw-nr-detail";const cards=new Map();let focusMode="";
 const retry=button("다시 불러오기",()=>{ if(signed()) {say("공지를 불러오는 중…");subscribeNotices(generation)} });retry.hidden=true;
 content.replaceChildren(hint,status,retry,adminBox,list);
 let user=null, admin=false, notices={}, active="", posts={}, answers={}, reactions={}, reports={}, drafts=new Map(), parent="root", officialTarget="", generation=0, stops=[], listStop, offset=0, clockReady=false,busy=false,threadGeneration=0, pendingRender=false,noticesReady=false,threadPending=0,threadFailed=false;
 onValue(ref(db,".info/serverTimeOffset"),s=>{offset=Number(s.val())||0;clockReady=true});
 const say=t=>{status.textContent=t};
 const error=e=>say(/permission[_-]denied/i.test(e?.code||e?.message||"")?"권한이 없거나 아직 운영 규칙이 활성화되지 않았습니다.":(e?.message||"요청 실패"));
 function stop(){threadPending=0;threadFailed=false;stops.forEach(f=>f());stops=[];threadGeneration++;posts={};answers={};reactions={};reports={};}
 function signed(){return !!user&&!user.isAnonymous&&auth.currentUser?.uid===user.uid}
 function draftKey(){return active+":"+parent+":"+officialTarget}
 function saved(){try{return JSON.parse(localStorage.getItem("fw-notice-seen:"+user.uid+":"+active)||"{}")}catch{return {}}}
 async function act(fn,done){
  if(!signed()||busy)return;
  const g=generation,t=threadGeneration;busy=true;render();
  try{await fn();if(g===generation&&t===threadGeneration){done?.();say("완료");}}catch(e){if(g===generation)error(e)}
  finally{busy=false;render()}
 }
 function choose(id,mode="",force=false){
  if(!notices[id]||!cards.has(id))return;
  focusMode=mode; if(active===id&&!force){focusRequested();return;}
  stop();active=id;parent="root";officialTarget="";pendingRender=false;detail.replaceChildren();cards.get(id).box.append(detail);updateExpanded();
  if(!signed())return;
  const t=threadGeneration;
  const sources=[["posts",v=>posts=v],["official",v=>answers=v],["reactions",v=>reactions=v],...(admin?[["reports",v=>reports=v]]:[])]; threadPending=sources.length; render();
  for(const [name,assign] of sources){
   let first=true;
   const base=R("threads/"+id+"/"+name);
   stops.push(onValue(base,s=>{if(t!==threadGeneration)return;assign(s.val()||{});if(first){first=false;threadPending--; }render()},e=>{if(t===threadGeneration){threadFailed=true;error(e);render()}}));
  }
 }
 function updateExpanded(){
  for(const [id,card] of cards)for(const b of card.buttons)b.setAttribute("aria-expanded",String(active===id));
 }
 function listNotices(){
  const ordered=Object.entries(notices).sort((a,b)=>b[1].createdAt-a[1].createdAt);
  for(const [id,card] of cards)if(!notices[id]){card.box.remove();cards.delete(id);}
  if(active&&!notices[active]){stop();active="";detail.remove();}
  if(!ordered.length){list.textContent="공개된 공지가 없습니다.";return;}
  if(!list.children.length)list.textContent="";
  ordered.forEach(([id,n],index)=>{
   let card=cards.get(id);
   if(!card){
    const box=el("article");box.className="fw-nr-notice";box.dataset.noticeId=id;
    const title=el("h3",n.message),time=el("time"),actions=el("div");actions.className="fw-nr-actions";
    const react=button("👍 반응",()=>choose(id,"reaction")),comment=button("💬 댓글",()=>choose(id,"comment"));
    actions.append(react,comment);box.append(title,time,actions);card={box,title,time,buttons:[react,comment]};cards.set(id,card);
   }
   card.title.textContent=n.message;card.time.textContent=n.type+" · "+new Date(n.createdAt).toLocaleString("ko-KR")+(n.open?" · 댓글 허용":" · 댓글 닫힘");
   if(list.children[index]!==card.box)list.insertBefore(card.box,list.children[index]||null);
  });
  updateExpanded();
 }
 requestNotice=()=>{
  if(!pendingRequest||!signed()||!noticesReady)return;
  const {id,mode}=pendingRequest;
  if(!notices[id]){say("이 공지는 아직 댓글에 공개되지 않았습니다. 공개되면 참여할 수 있습니다.");return;}
  pendingRequest=null;say("");choose(id,mode);cards.get(id)?.box.scrollIntoView({block:"nearest"});
 };
 function adminTools(){
  adminBox.replaceChildren();
  if(!admin)return;
  const title=el("strong","관리자 · 기존 방송에서 답변 공지 공개");
  const selector=el("select");selector.setAttribute("aria-label","기존 방송");const publish=button("선택 공지 공개",()=>act(async()=>{
   const id=selector.value;if(!id)throw Error("공지 선택 필요");
   const snap=await get(ref(db,"formwheelV2/liveBroadcast/history/"+id));const n=snap.val();
   if(!eligibleNotice(n))throw Error("허브 또는 전체 대상 방송만 공개할 수 있습니다.");
   if(!confirm("이 방송을 답변 공지로 공개할까요?"))throw Error("공개 취소");
   await set(R("notices/"+id),{message:n.message,type:n.type,createdAt:n.createdAt,open:true});
  }));
  const load=button("최근 방송 불러오기",async()=>{load.disabled=true;try{
   const s=await get(query(ref(db,"formwheelV2/liveBroadcast/history"),orderByChild("createdAt"),limitToLast(30)));
   selector.replaceChildren();Object.entries(s.val()||{}).filter(([,n])=>eligibleNotice(n)).sort((a,b)=>b[1].createdAt-a[1].createdAt).forEach(([id,n])=>{if(notices[id])return;const o=el("option",n.message.slice(0,80));o.value=id;selector.append(o)});if(!selector.options.length)say("공개할 방송이 없습니다.");
  }catch(e){error(e)}finally{load.disabled=false}});
  adminBox.append(title,load,selector,publish);
 }
 function render(){
  // Do not destroy the currently focused composer while realtime snapshots arrive.
  if(detail.contains(document.activeElement)&&document.activeElement.tagName==="TEXTAREA"&&!busy){pendingRender=true;return}
  pendingRender=false;detail.replaceChildren();
  if(!signed()||!active||!notices[active]||!noticesReady)return;
  const n=notices[active], id=active, open=n.open===true;
  
  if(threadFailed){detail.append(el("p","댓글을 불러오지 못했습니다."),button("댓글 다시 불러오기",()=>choose(id,"",true)));return;}
  if(threadPending){detail.append(el("p","댓글을 불러오는 중…"));return;}
  const reacts=el("div");reacts.className="fw-nr-actions";
  for(const [key,label] of Object.entries(REACTIONS)){
   const b=button(label+" "+Object.values(reactions).filter(v=>v===key).length,()=>act(()=>reactions[user.uid]===key?remove(R("threads/"+id+"/reactions/"+user.uid)):set(R("threads/"+id+"/reactions/"+user.uid),key)));
   b.setAttribute("aria-pressed",String(reactions[user.uid]===key));b.disabled=busy||!open;reacts.append(b);
  }
  detail.append(reacts);
  const unread=unreadAnswers(posts,answers,user.uid,saved());
  if(unread.length){const alert=el("p","🔔 내 댓글에 새 공식 답변 "+unread.length+"개");alert.setAttribute("role","status");detail.append(alert,button("읽음 처리",()=>{try{const s=saved();unread.forEach(([k,a])=>s[k]=a.at);localStorage.setItem("fw-notice-seen:"+user.uid+":"+id,JSON.stringify(s));render()}catch{say("읽음 상태를 저장하지 못했습니다.")}}))}
  if(admin)detail.append(button(open?"댓글 닫기":"댓글 열기",()=>act(()=>set(R("notices/"+id+"/open"),!open))));
  function row(k,p){
   const box=el("article");box.className="fw-nr-comment";box.append(el("strong",p.uid===user.uid?"내 댓글":"참여자"),el("p",p.text),el("small",new Date(p.at).toLocaleString("ko-KR")));
   if(open&&p.parent==="root")box.append(button("답글",()=>{parent=k;officialTarget="";render();detail.querySelector("textarea")?.focus()}));
   if(p.uid!==user.uid)box.append(button("신고",()=>{if(confirm("부적절한 댓글로 신고할까요?"))act(()=>set(R("threads/"+id+"/reports/"+k+"/"+user.uid),true))}));
   if(admin){box.append(el("small"," 신고 "+Object.keys(reports[k]||{}).length+"건"),button("삭제",()=>{if(confirm("이 댓글을 삭제할까요?"))act(()=>set(R("threads/"+id+"/posts/"+k),{...p,text:"[삭제됨]",deleted:true}))}))}
   return box;
  }
  const rows=threadRows(posts,answers); if(!rows.length)detail.append(el("p","아직 댓글이 없습니다. 첫 댓글을 남겨 보세요."));
  for(const item of rows){
   const box=row(item.id,item.p);box.append(el("p",item.answer?"✅ 답변 완료":"⏳ 답변 대기"));
   if(item.answer){const answer=el("article");answer.className="fw-nr-official";answer.append(el("strong","📌 Formwheel 공식 답변"),el("p",item.answer.text));box.append(answer)}
   if(admin)box.append(button(item.answer?"공식 답변 수정":"공식 답변",()=>{officialTarget=item.id;parent="root";render();detail.querySelector("textarea")?.focus()}));
   for(const [k,p] of item.replies)box.append(row(k,p));
   detail.append(box);
  }
  if(!open&&!officialTarget){focusRequested();return;}
  const form=el("form"), label=el("label",officialTarget?"관리자 공식 답변":parent==="root"?"공지 댓글":"대댓글");
  const area=el("textarea");area.rows=3;area.maxLength=500;area.required=true;area.value=drafts.get(draftKey())||"";label.append(area);form.append(label);
  area.oninput=()=>drafts.set(draftKey(),area.value);area.onblur=()=>{if(pendingRender)setTimeout(()=>{if(pendingRender&&!detail.contains(document.activeElement))render()},0)};
  const send=el("button","등록");send.type="submit";send.disabled=busy;form.append(send,button("취소",()=>{drafts.delete(draftKey());parent="root";officialTarget="";render()}));
  form.onsubmit=e=>{e.preventDefault();const key=draftKey(),p=parent,target=officialTarget;act(async()=>{
   const text=cleanMessage(area.value);
   if(target){if(!admin)throw Error("관리자 전용");await set(R("threads/"+id+"/official/"+target),{text,at:serverTimestamp()});}
   else{if(!clockReady)throw Error("서버 시간 확인 중입니다.");const k=keyFor(user.uid,Date.now()+offset);await set(R("threads/"+id+"/posts/"+k),{uid:user.uid,text,parent:p,at:serverTimestamp()});}
  },()=>{drafts.delete(key);parent="root";officialTarget=""})};
  detail.append(form);
  focusRequested();
 }
 function focusRequested(){if(!focusMode||threadPending||threadFailed)return;const mode=focusMode;focusMode="";const target=mode==="reaction"?detail.querySelector(".fw-nr-actions button:not(:disabled)"):detail.querySelector("textarea");target?.focus({preventScroll:true});}
 function subscribeNotices(g){listStop?.();noticesReady=false;retry.hidden=true;adminBox.replaceChildren();
  listStop=onValue(query(R("notices"),orderByChild("createdAt"),limitToLast(30)),s=>{if(g!==generation)return;const wasReady=noticesReady;noticesReady=true;retry.hidden=true;notices=s.val()||{};if(!wasReady){say("");adminTools();}listNotices();requestNotice();render()},e=>{if(g===generation){noticesReady=false;retry.hidden=false;adminBox.replaceChildren();detail.replaceChildren();list.replaceChildren();cards.clear();stop();active="";error(e)}});}
 onIdTokenChanged(auth,async u=>{
  const g=++generation;listStop?.();stop();drafts.clear();active="";notices={};noticesReady=false;retry.hidden=true;user=u;admin=false;adminBox.replaceChildren();list.replaceChildren();cards.clear();detail.replaceChildren();detail.remove();focusMode="";say("");
  hint.textContent=signed()?"댓글은 로그인 사용자에게 공개됩니다. 이름, 연락처 등 개인정보를 쓰지 마세요. 공지당 30초 구간마다 한 번 작성할 수 있습니다.":"허브에서 Google 로그인 후 댓글을 읽고 작성할 수 있습니다.";
  if(!signed())return;
  try{const claims=(await u.getIdTokenResult()).claims;if(g!==generation)return;admin=operator(claims);say("공지를 불러오는 중…");subscribeNotices(g);
  }catch(e){if(g===generation)error(e)}
 });
}
