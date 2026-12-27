(()=>{"use strict";
const key="fw-genesis-v1",bonus=(attempts,help)=>help?0:attempts<=1?2:attempts<=3?1:0;
function read(){try{const x=JSON.parse(sessionStorage.getItem(key));return x&&["optical","rhythm","done"].includes(x.stage)&&[0,1,2].includes(x.bonus)&&Number.isInteger(x.target)&&x.target>=5&&x.target<=30?x:null}catch{return null}}
function write(x){try{sessionStorage.setItem(key,JSON.stringify(x));return true}catch{return false}}
const active=()=>new URLSearchParams(location.search).get("genesis")==="1";
function link(anchor,label,url){let a=document.createElement("a");a.textContent=label;a.href=url;a.style.cssText="display:block;padding:12px;color:inherit;font-weight:bold";anchor.after(a);return a}
window.FormGenesis={bonus,read,active, optical(attempts,help){const x=read();if(!active()||x?.stage!=="optical")return;const b=bonus(attempts,help);if(write({...x,stage:"rhythm",bonus:b}))link(document.querySelector("main"),"GENESIS · 추가 목숨 "+b+"개 · 다음 게임 →","./polyrhythm.html?genesis=1")},rhythm(){const x=read();return active()&&x?.stage==="rhythm"?x:null},finish(success){const x=this.rhythm();if(!x)return;if(write({...x,stage:"done",success}))link(document.querySelector("main"),"GENESIS · "+(success>=x.target?"CLEAR":"RETRY")+" · 결과 확인","./genesis.html?genesis=1")}};
function mountChallenge(){
 const form=document.getElementById("genesis-form");if(!form)return;
 const status=document.getElementById("genesis-status"),result=document.getElementById("genesis-result"),x=read();
 if(x?.stage==="done"){result.hidden=false;result.textContent="지난 결과: "+x.success+"/"+x.target+" · "+(x.success>=x.target?"CLEAR":"RETRY");}
 form.addEventListener("submit",event=>{
  event.preventDefault();const target=Number(new FormData(form).get("target"));
  if(![5,10,20,30].includes(target))return;
  if(write({stage:"optical",bonus:0,target}))location.href="./optical-chaos.html?genesis=1";
  else status.textContent="세션 저장을 사용할 수 없습니다.";
 });
}
if(document.currentScript?.dataset.genesisPage==="1")mountChallenge();
})();
