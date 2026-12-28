(()=>{"use strict";
const key="fw-genesis-v1",stages=["optical","rhythm","grid","orbit","parking"],names={optical:"Optical Chaos",rhythm:"Polyrhythm",grid:"GRID",orbit:"DUAL ORBIT",parking:"FORM PARKING"},urls={optical:"./optical-chaos.html?genesis=1",rhythm:"./polyrhythm.html?genesis=1",grid:"./grid.html?genesis=1",orbit:"./dual-orbit.html?genesis=1",parking:"./parking.html?genesis=1"},bonus=(attempts,help)=>help?0:attempts<=1?2:attempts<=3?1:0;
const extended=x=>Number.isInteger(x?.length)&&x.length>=3&&x.length<=5;
function read(){try{const x=JSON.parse(sessionStorage.getItem(key));if(!x||![...stages,"done"].includes(x.stage)||![0,1,2].includes(x.bonus)||![5,10,20,30].includes(x.target))return null;
 if(!extended(x))return ["optical","rhythm","done"].includes(x.stage)?x:null;
 if(!Array.isArray(x.steps)||x.steps.length>x.length||x.steps.some((s,i)=>s?.stage!==stages[i]||!Number.isFinite(s.metric)||typeof s.clean!=="boolean"))return null;
 if(x.stage==="done")return typeof x.clear==="boolean"?x:null;
 return stages[x.steps.length]===x.stage&&x.steps.length<x.length?x:null;
}catch{return null}}
function write(x){try{sessionStorage.setItem(key,JSON.stringify(x));return true}catch{return false}}
const active=()=>new URLSearchParams(location.search).get("genesis")==="1";
const current=stage=>{const x=read();return active()&&x?.stage===stage?x:null};
function link(anchor,label,url){if(!anchor)return null;document.querySelector("[data-genesis-next]")?.remove();let a=document.createElement("a");a.dataset.genesisNext="1";a.textContent=label;a.href=url;a.style.cssText="display:block;padding:12px;margin:10px 0;color:inherit;font-weight:bold;border:1px solid currentColor;border-radius:12px";const target=document.querySelector("#result, #orbit-result-card");if(target)target.append(a);else anchor.after(a);return a}
function nextExtended(x,metric,clean,earned,passed=true){
 if(!extended(x)||!Number.isFinite(metric)||typeof clean!=="boolean")return;
 const steps=[...x.steps,{stage:x.stage,metric,clean}],done=!passed||steps.length===x.length;
 const next=done?{...x,steps,stage:"done",clear:passed,bonus:earned}:{...x,steps,stage:stages[steps.length],bonus:earned};
 if(!write(next))return;
 const label=done?"GENESIS · "+(passed?"CLEAR":"RETRY")+" · 결과 확인":"GENESIS · "+names[next.stage]+" · "+(earned?"쉬운 코스 보너스":"기본 코스")+" · 다음 게임 →";
 link(document.querySelector("main"),label,done?"./genesis.html?genesis=1":urls[next.stage]);
}
window.FormGenesis={bonus,read,active,current, optical(attempts,help){const x=current("optical");if(!x)return;const b=bonus(attempts,help);if(extended(x)){const steps=[{stage:"optical",metric:Number(attempts)||1,clean:!help}];if(write({...x,steps,stage:"rhythm",bonus:b}))link(document.querySelector("main"),"GENESIS · 추가 목숨 "+b+"개 · 다음 게임 →",urls.rhythm);return}if(write({...x,stage:"rhythm",bonus:b}))link(document.querySelector("main"),"GENESIS · 추가 목숨 "+b+"개 · 다음 게임 →",urls.rhythm)},rhythm(){return current("rhythm")},finish(success,quality){const x=this.rhythm();if(!x||!Number.isFinite(success))return;if(extended(x)){const passed=success>=x.target,clean=quality===true||success>=x.target*1.5;nextExtended(x,success,clean,passed?(clean?2:1):0,passed);return}if(write({...x,stage:"done",success}))link(document.querySelector("main"),"GENESIS · "+(success>=x.target?"CLEAR":"RETRY")+" · 결과 확인","./genesis.html?genesis=1")},
 complete(stage,result){const x=current(stage);if(!x||!extended(x)||!["grid","orbit","parking"].includes(stage))return;const metric=Number(result?.metric),clean=result?.clean===true;if(!Number.isFinite(metric)||metric<0)return;nextExtended(x,metric,clean,clean?2:0,true)}
};
function mountChallenge(){
 const form=document.getElementById("genesis-form");if(!form)return;
 const status=document.getElementById("genesis-status"),result=document.getElementById("genesis-result"),x=read(),route=document.getElementById("genesis-route");
 function drawRoute(){if(!route)return;const length=Number(new FormData(form).get("length"));route.replaceChildren();stages.slice(0,[2,3,4,5].includes(length)?length:2).forEach((s,i)=>{if(i)route.append(document.createTextNode(" → "));const label=document.createElement("span");label.textContent=names[s];route.append(label)})}
 if(x?.stage==="done"){result.hidden=false;result.textContent=extended(x)?"지난 결과: "+x.steps.map(s=>names[s.stage]+" "+s.metric+(s.clean?" ★":"")).join(" · ")+" · "+(x.clear?"CLEAR":"RETRY"):"지난 결과: "+x.success+"/"+x.target+" · "+(x.success>=x.target?"CLEAR":"RETRY");}
 else if(x?.stage&&extended(x)){const resume=document.createElement("a");resume.href=urls[x.stage];resume.textContent="진행 중인 "+x.length+"게임 연계 도전 계속 → "+names[x.stage];status.after(resume)}
 form.addEventListener("change",drawRoute);drawRoute();
 form.addEventListener("submit",event=>{
  event.preventDefault();const data=new FormData(form),target=Number(data.get("target")),length=Number(data.get("length")||2);
  if(![5,10,20,30].includes(target)||![2,3,4,5].includes(length))return;
  const state={stage:"optical",bonus:0,target,...(length>2?{length,steps:[]}: {})};
  if(write(state))location.href=urls.optical;
  else status.textContent="세션 저장을 사용할 수 없습니다.";
 });
}
if(document.currentScript?.dataset.genesisPage==="1")mountChallenge();
else if(active()){const x=read(),page=location.pathname?.split("/").at(-1),gamePages=Object.values(urls).map(u=>u.slice(2).split("?")[0]);if(extended(x)&&gamePages.includes(page)){
 const expected=x.stage==="done"?"./genesis.html?genesis=1":urls[x.stage];if(page!==expected.slice(2).split("?")[0])location.replace(expected)
}}
})();
