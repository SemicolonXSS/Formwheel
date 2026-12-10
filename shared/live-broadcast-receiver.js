/* Read-only cross-project announcements. No authentication or visitor tracking. */
import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",storageBucket:"formwheel.firebasestorage.app",messagingSenderId:"431583088241",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"};
if(location.hostname==="semicolonxss.github.io"&&!/^\/(Blitz|IWannaGetTheFlag)(\/|$)/i.test(location.pathname)&&!/^\/Formwheel\/(index\.html)?$/i.test(location.pathname)&&!window.__fwGlobalBroadcast){
 window.__fwGlobalBroadcast=true;
 const joined=Date.now(),seen=new Set();
 const app=getApps().find(a=>a.name==="fw-broadcast-reader")||initializeApp(config,"fw-broadcast-reader");
 const db=getDatabase(app);
 let offset=0,ready=false,current=null,timer,toast;
 function clear(){clearTimeout(timer);toast?.remove();toast=null}
 function render(){
  if(!ready)return;
  const m=current,now=Date.now()+offset;
  const page=location.pathname.replace(/index\.html$/i,"").replace(/\/$/,"")||"/";
  if(m?.target&&m.target!=="*"&&!(page===m.target||(!m.target.endsWith(".html")&&m.target!=="/Formwheel"&&m.target!=="/"&&page.startsWith(m.target+"/")))){clear();return}

  if(!m||m.active!==true||typeof m.id!=="string"||typeof m.message!=="string"||!["notice","urgent","event"].includes(m.type)||![5000,10000,30000].includes(m.duration)||!Number.isFinite(m.createdAt)||m.createdAt<joined+offset||m.createdAt+m.duration<=now){clear();return}
  if(document.hidden||seen.has(m.id)||!document.body)return;
  try{if(sessionStorage.getItem("fw-broadcast:"+m.id))return;sessionStorage.setItem("fw-broadcast:"+m.id,"1")}catch{}
  seen.add(m.id);clear();
  toast=document.createElement("aside");toast.setAttribute("role","status");toast.style.cssText="position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483000;width:min(480px,92vw);box-sizing:border-box;background:#292153;color:#fff;padding:14px;border-radius:14px;box-shadow:0 6px 24px #0004;overflow-wrap:anywhere;font:16px/1.5 system-ui";
  const title=document.createElement("strong"),body=document.createElement("p"),close=document.createElement("button");
  title.textContent=({notice:"📢 Formwheel 공지",urgent:"⚠ 긴급 공지",event:"🎉 이벤트"})[m.type];body.textContent=m.message;close.textContent="닫기";close.type="button";close.style.cssText="float:right;background:#403369;color:white;border:1px solid #aaa;border-radius:6px;padding:4px 8px";close.onclick=clear;
  for(const n of [title,body,close])n.style.setProperty("color","#fff","important");
  toast.append(close,title,body);document.body.append(toast);
  timer=setTimeout(clear,Math.max(0,m.createdAt+m.duration-now));
 }
 onValue(ref(db,".info/serverTimeOffset"),s=>{offset=Number(s.val())||0;ready=true;render()});
 onValue(ref(db,"formwheelV2/liveBroadcast/current"),s=>{const next=s.val();if(next?.id!==current?.id||!next?.active)clear();current=next;render()},e=>console.debug("Broadcast unavailable",e.code));
 document.addEventListener("visibilitychange",render);
 document.addEventListener("DOMContentLoaded",render,{once:true});
}
