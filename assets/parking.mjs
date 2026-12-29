import {DRIFT_MAPS,DRIFT_ROUTES} from './parking-drift-maps.mjs?v=2';
import {buildParkingMap} from '../shared/parking-editor-core.mjs?v=20261229-main-modes';
import {createRun,advanceFreeRun,LOOP_GATES,readTrackSettings,saveTrackSettings} from './parking-free.mjs?v=4';
import {buildStageLink,readStageLink,shareStageLink} from './stage-challenge.mjs?v=2';
import "../shared/form-playback.js?v=20261222";
import {WIDTH,HEIGHT,VEHICLES,STAGES,chooseParkingRound,makeStage,initialState,step,score,parked,dailyKey,corners,validRecord,readParkingRecords,mergeParkingRecords,persistParkingRecords,movingWallStates,trafficCrossingState,hasParkingSpecial,activateParkingSpecial,readParkingKeyboard,saveParkingKeyboard,parkingKeyboardAction,parkingKeyboardHelp,customHazardStates} from "../shared/parking-core.mjs?v=20261229-main-modes";
import {demoInputs,verifyPath} from "../shared/parking-solver.mjs?v=20261229-x300";
import {createStore,mountPanel} from "../shared/form-checkpoint.mjs";
import {SHIFT_STAGES,SHIFT_RECORD_KEY,LEGACY_SHIFT_RECORD_KEY,createShift,currentCar,activeStage,parkedCount,switchShift,tickShift,saveShiftRecord,targetLocked,shiftGateHint} from "../shared/parking-shift.mjs?v=20261228-parking-access";
const genesisParking=window.FormGenesis?.current("parking");
let freeRun=null,driftIndex=-1;
let shift=null,shiftNote="",shiftCollisionText="";
const $=id=>document.getElementById(id),canvas=$("map"),ctx=canvas.getContext("2d");
const input=new Map();const keyboardStore=()=>{try{return localStorage}catch{return null}};let keyboardMode=readParkingKeyboard(keyboardStore()),trackSettings=readTrackSettings(keyboardStore());const keyboardAction=code=>parkingKeyboardAction(keyboardMode,code);
let vehicle,stage,state,gear=1,runKey="",daily="",round=null,vehiclePreference="0",last=0,acc=0,previousStatus="",recordData={},nextAt=0,collisionUntil=0,collisionRetries=0;
let demo=null,demoWorker=null,demoNotice="";
let pendingRecords={},saveQueue=Promise.resolve();
const playback=globalThis.FormPlayback, recorder=playback.recorder();
const replay=playback.panel($("result").parentElement,{
 width:WIDTH,height:HEIGHT,
 draw(c,car,meta,frames){
  c.fillStyle="#293e40";c.fillRect(0,0,WIDTH,HEIGHT);
  const rect=(r,fill,stroke)=>{c.save();c.translate(r.x,r.y);c.rotate(r.a);c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=2;c.fillRect(-r.length/2,-r.width/2,r.length,r.width);c.strokeRect(-r.length/2,-r.width/2,r.length,r.width);c.restore()};
  rect(meta.stage.target,"#2d5e55","#58f2c5");
  meta.stage.obstacles.forEach((o,i)=>{if(!car.removedWalls?.includes(i))rect(o,"#81949b","#bac9ca")});
  movingWallStates(meta.stage,car.elapsed).forEach(o=>rect(o,o.traffic?"#f0ae62":o.status==="open"?"#357e65":"#b26940","#ffdf9e"));
  if(meta.stage.elevator){const l=meta.stage.elevator,f=Number.isFinite(car.liftAt)?Math.min(1,car.liftAt/l.duration):0;rect({...l.source,x:l.source.x+(l.destination.x-l.source.x)*f,y:l.source.y+(l.destination.y-l.source.y)*f},"#6656a1","#ede5ff")}
  c.strokeStyle="#58f2c5";c.lineWidth=3;c.beginPath();frames.forEach(({state:p},i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
  rect(car,car.hits?"#ff997b":meta.color,"#fff");
 },
 describe:car=>`기어 ${car.gear===1?"D":"R"} · 속도 ${Math.round(Math.abs(car.speed))}${car.hits?" · 충돌":car.clear?" · 주차 성공":""}`
});
function capture(force=false){recorder.add(state.elapsed*1000,{...state,gear},force)}
function finishReplay(result){capture(true);replay.show(recorder.snapshot(result))}

try{recordData=readParkingRecords(localStorage)}catch{$("storageInfo").textContent="기존 기록을 읽을 수 없습니다. 이번 실행의 기록은 임시로 유지됩니다."}
function options(el,names){names.forEach((name,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=name;el.append(opt)})}
options($("shiftStage"),SHIFT_STAGES);
options($("driftStage"),DRIFT_MAPS.map((e,i)=>`${i+1}. ${e.map.name}`));
options($("stage"),STAGES.map((name,i)=>`${i+1}. ${name}`));options($("vehicle"),VEHICLES.map(v=>v.name));
const randomOption=document.createElement("option");randomOption.value="random";randomOption.textContent="랜덤";$("vehicle").append(randomOption);
let practice=false,waiting=false,trail=[],panelBox=null;
const store=createStore({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},"parking");
const snapshot=()=>{if(shift||freeRun||driftIndex>=0)throw new Error("이 모드는 별도 체크포인트를 지원하지 않습니다.");return structuredClone({mode:$("mode").value,round,daily,vehiclePreference,gear,state,retries:collisionRetries})};
function restoreSnapshot(d){
 const r=d?.round,s=d?.state;
 if(!["stage","random","daily"].includes(d?.mode)||!STAGES[r?.index]||!VEHICLES[r?.vehicleIndex]||!["x","y","a","speed","steer","elapsed","hold"].every(k=>Number.isFinite(s?.[k]))||![1,-1].includes(d.gear))throw new Error("손상된 체크포인트예요.");
 stopDemo();shift=null;freeRun=null;driftIndex=-1;$("mode").value=d.mode;syncShiftUI();$("resultTitle").textContent="주차 성공!";clearInput();round=structuredClone(r);daily=d.daily;vehiclePreference=d.vehiclePreference;
 vehicle=VEHICLES[r.vehicleIndex];stage=makeStage(r.index,vehicle,r.seed);state=structuredClone(s);gearTo(d.gear);state.speed=s.speed;
 runKey="";practice=waiting=true;trail=[];nextAt=collisionUntil=0;collisionRetries=d.retries||0;acc=last=0;previousStatus="";
 $("stage").value=String(r.index);$("stage").disabled=$("vehicle").disabled=d.mode!=="stage";$("vehicle").value=d.mode==="random"?"random":d.mode==="daily"?String(r.vehicleIndex):vehiclePreference;
 recorder.start({stage,color:vehicle.color});capture(true);$("result").hidden=true;$("stageTitle").textContent=stage.name;$("stageSub").textContent="연습 · "+vehicle.name;
 syncVehicleControls();updateHud();draw();setStatus("연습: 조작하면 이어서 시작해요");
}
function saveResult(key,result){
 if(!key)return;
 pendingRecords=mergeParkingRecords(pendingRecords,{[key]:result}).data;
 recordData=mergeParkingRecords(recordData,pendingRecords).data;
 $("storageInfo").textContent="기록 저장 중…";
 // Serialize this tab; supported browsers also serialize cooperating tabs with Web Locks.
 saveQueue=saveQueue.then(async()=>{
  const batch=pendingRecords;
  if(!Object.keys(batch).length)return;
  try{
   const latest=await persistParkingRecords(localStorage,batch,navigator.locks);
   // Keep results that arrived while the lock was pending; only clear the saved batch.
   for(const [id,value] of Object.entries(batch))if(pendingRecords[id]===value) {
    const next={...pendingRecords};delete next[id];pendingRecords=next;
   }
   recordData=mergeParkingRecords(latest,pendingRecords).data;
   $("storageInfo").textContent=Object.keys(pendingRecords).length?"기록 저장 중…":"기록은 이 브라우저에 저장됩니다.";
  }catch{
   // Keep pending results in memory for the next successful round; do not overwrite an unreadable original.
   $("storageInfo").textContent="기록을 저장하지 못했습니다. 이번 실행에 임시 유지되며 다음 기록에서 다시 시도합니다.";
  }
  renderRecords();
 });
}
function renderRecords(){
 const out=$("records");out.replaceChildren();
 $("dailyInfo").hidden=!!shift||!!freeRun||driftIndex>=0;
 if(freeRun){out.textContent="자유 연습 · 공식 기록 미반영";return;}
 if(driftIndex>=0){DRIFT_MAPS.forEach((e,i)=>{const r=recordData["drift:"+i],chip=document.createElement("span");chip.className="record";chip.textContent=e.map.name+" ";const b=document.createElement("b");b.textContent=validRecord(r)?"★".repeat(r.stars)+"☆".repeat(3-r.stars):"☆☆☆";chip.append(b);out.append(chip)});return;}
 if(shift){
  let records={};try{records=JSON.parse(localStorage.getItem(SHIFT_RECORD_KEY)||"{}")||{}}catch{}
  SHIFT_STAGES.forEach((name,i)=>{const r=records[i],count=r&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3?r.stars:0;const chip=document.createElement("span");chip.className="record";chip.textContent=name+" ";const b=document.createElement("b");b.textContent="★".repeat(count)+"☆".repeat(3-count);chip.append(b);if(Number.isFinite(r?.time))chip.title=r.time+"초 · 교대 "+r.switches+"회";out.append(chip)});
  return;
 }

 for(let i=0;i<STAGES.length;i++){
  const records=VEHICLES.map((_,j)=>recordData["stage:"+i+":"+j]).filter(validRecord),best=records.sort((a,b)=>b.stars-a.stars||a.time-b.time)[0];
  const chip=document.createElement("span");chip.className="record";chip.textContent=STAGES[i]+" ";const b=document.createElement("b");b.textContent=best?"★".repeat(best.stars)+"☆".repeat(3-best.stars):"☆☆☆";chip.append(b);out.append(chip)
 }
 const d=recordData["daily:"+dailyKey()];$("dailyInfo").textContent="오늘의 챌린지 (한국 시간): "+(validRecord(d)?"★".repeat(d.stars)+" · "+d.time+"초":"미완료");
}
function gearTo(g){
 if(demo)return;
 // Arcade gear changes must respond immediately instead of coasting in the old direction.
 if(state&&gear!==g&&state.speed*g<0)state.speed=0;
 gear=g;const gearName=g===1?"D":"R";$("gearValue").textContent=gearName;
 $("gearToggle").dataset.gear=gearName;
 $("gearToggle").setAttribute("aria-label",g===1?"현재 전진 D, 누르면 후진 R":"현재 후진 R, 누르면 전진 D");$("drive").setAttribute("aria-pressed",String(g===1));$("reverse").setAttribute("aria-pressed",String(g===-1))}
function clearInput(){input.clear();document.querySelectorAll(".drive").forEach(b=>b.classList.remove("down"))}
function rememberResume(mode,index){
 if(genesisParking)return;
 if(mode!=="stage"&&mode!=="shift")return;
 try{localStorage.setItem("fw:hub:resume:parking:v1",JSON.stringify({mode,stage:index+1,at:Date.now()}))}catch{}
}
function reset(newRandom=false,fromCollision=false){
 stopDemo();demoNotice="";nextAt=0;practice=waiting=false;trail=[];if(genesisParking){$("mode").value="stage";$("stage").value=genesisParking.bonus?"0":"1";vehiclePreference="0";practice=true}
 shiftCollisionText=fromCollision&&shift?.oneWayHit?"역방향 일방통행 충돌! 퍼즐 처음부터 다시 시작합니다.":"";
 if(fromCollision){collisionRetries++;collisionUntil=performance.now()+1100}
 else{collisionRetries=0;collisionUntil=0}
 clearInput();gearTo(1);
 if(!fromCollision||!daily)daily=dailyKey();
 const mode=$("mode").value;
 freeRun=null;driftIndex=-1;
 if(mode==="free"||mode==="track"||mode==="drift"){
  shift=null;practice=true;runKey="";round=null;
  if(mode==="drift"){
   driftIndex=Number($("driftStage").value);
   ({stage,vehicle}=buildParkingMap(DRIFT_MAPS[driftIndex].map));state=initialState(stage);
   runKey="drift:"+driftIndex;waiting=true;
  }else{
   const index=vehiclePreference==="random"?Math.floor(Math.random()*VEHICLES.length):Number(vehiclePreference)||0;
   vehicle=VEHICLES[index];freeRun=createRun(mode,vehicle,trackSettings);stage=freeRun.stage;state=freeRun.state;
  }
  $("vehicle").value=String(mode==="drift"?DRIFT_MAPS[driftIndex].map.vehicle:VEHICLES.indexOf(vehicle));$("vehicle").disabled=mode==="drift";
  $("result").hidden=true;$("next").hidden=true;$("resultTitle").textContent="주차 성공!";
  $("stageTitle").textContent=stage.name;$("stageSub").textContent=(mode==="drift"?`DRIFT ${driftIndex+1}/10 · `:"무한 연습 · ")+vehicle.name;
  recorder.start({stage,color:vehicle.color});capture(true);acc=last=0;previousStatus="";
  syncShiftUI();syncVehicleControls();renderRecords();updateHud();draw();return;
 }
 if(mode==="shift"){
  shift=createShift(+$("shiftStage").value);shiftNote="";rememberResume(mode,shift.index);
  $("stage").disabled=$("vehicle").disabled=true;runKey="";
  syncShiftCar();syncShiftUI();renderRecords();acc=last=0;previousStatus="";
  $("result").hidden=true;$("next").hidden=true;$("stageTitle").textContent=`SHIFT ${shift.index+1}/${SHIFT_STAGES.length} · ${shift.name.split(" · ").slice(1).join(" · ")}`;$("restart").textContent="다시 시작";$("resultTitle").textContent="모든 차량 주차 성공!";
  updateHud();draw();return;
 }
 shift=null;syncShiftUI();$("resultTitle").textContent="주차 성공!";
 const seedForRound=mode==="random"&&(newRandom||round?.mode!=="random")?(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0||1:0;
 round=chooseParkingRound({mode,index:+$("stage").value,vehicleChoice:vehiclePreference,day:daily,previous:round,newRound:newRandom,seed:seedForRound});
 const {index,vehicleIndex:v,seed}=round;
 rememberResume(mode,index);runKey=genesisParking?"":round.runKey;
 $("mode").disabled=!!genesisParking;$("stage").disabled=!!genesisParking||mode!=="stage";$("vehicle").disabled=!!genesisParking||mode!=="stage";
 $("stage").value=String(index);$("vehicle").value=mode==="random"?"random":mode==="daily"?String(v):vehiclePreference;
 vehicle=VEHICLES[v];stage=makeStage(index,vehicle,seed);state=initialState(stage);recorder.start({stage,color:vehicle.color});capture(true);acc=0;last=0;previousStatus="";
 $("result").hidden=true;$("next").hidden=mode==="daily"||(mode==="stage"&&index===STAGES.length-1);$("next").textContent=mode==="random"?"새 랜덤 주차":"다음 스테이지";
 $("stageTitle").textContent=stage.name;$("stageSub").textContent=(mode==="stage"?`${index+1} / ${STAGES.length}`:mode==="daily"?"일일 챌린지":"무한 랜덤")+" · "+vehicle.name;
 syncVehicleControls();$("restart").textContent="다시 시작";if(!fromCollision)renderRecords();updateHud();draw();
}
function updateKeyboardHelp(){$("keyboardLayout").value=keyboardMode;$("modeHelp").textContent="PC: "+parkingKeyboardHelp(keyboardMode)+(freeRun?(freeRun.mode==="track"?" · X 처음부터 · "+(trackSettings.restartOnCollision?"충돌하면 즉시 재시작.":"충돌 후에도 계속 주행.")+(trackSettings.noStop?" 출발 후 정지하면 탈락!":""):" · X 처음부터 · 충돌 후에도 계속 주행. 차량만 재배치하면 주차 횟수 유지."):shift?" · V 차량 교대 · X 재시작. 충돌하면 처음부터, 모든 차량 주차 성공 시 다음 코스로 이동합니다.":" · F 특수 능력 · X 재시작. 충돌하면 즉시 재시작하고, 주차에 성공하면 다음 코스로 자동 이동합니다.")}
$("keyboardLayout").value=keyboardMode;
$("keyboardLayout").onchange=()=>{keyboardMode=saveParkingKeyboard(keyboardStore(),$("keyboardLayout").value);clearInput();updateKeyboardHelp();$("keyboardLayout").blur()};
function syncTrackSettings(){
 const isTrack=freeRun?.mode==="track";
 $("trackCollisionSetting").hidden=$("trackStopSetting").hidden=!isTrack;
 $("trackCollision").value=trackSettings.restartOnCollision?"on":"off";
 $("trackStop").value=trackSettings.noStop?"on":"off";
}
for(const id of ["trackCollision","trackStop"]){$(id).onchange=()=>{
 trackSettings=saveTrackSettings(keyboardStore(),{restartOnCollision:$("trackCollision").value==="on",noStop:$("trackStop").value==="on"});
 if(freeRun?.mode==="track")reset();
 $(id).blur();
}}
function syncShiftUI(){
 syncTrackSettings();
 document.body.dataset.parkingMode=shift?"shift":$("mode").value;$("stageSetting").hidden=!!shift||!!freeRun||driftIndex>=0;$("driftSetting").hidden=driftIndex<0;$("parkingRespawn").hidden=!freeRun;$("hitsLabel").textContent=freeRun?(freeRun.mode==="track"?"완주 랩":"주차 성공"):"재시도";$("parking-stage-share").hidden=!!freeRun||!!genesisParking;document.querySelectorAll('button[aria-label="체크포인트"]').forEach(b=>b.hidden=!!freeRun||driftIndex>=0);$("shiftSetting").hidden=!shift;$("shiftSwitch").hidden=!shift;$("aiDemo").hidden=!!shift||!!genesisParking||!!freeRun;
 $("shiftRecord").hidden=!shift;updateKeyboardHelp();
 if(shift){let time="",old="";try{const r=JSON.parse(localStorage.getItem(SHIFT_RECORD_KEY)||"{}")[shift.index];if(Number.isFinite(r?.time))time=" · 최고 "+r.time+"초";const classic=JSON.parse(localStorage.getItem(LEGACY_SHIFT_RECORD_KEY)||"{}")[shift.index];if(Number.isFinite(classic?.time))old=" · 이전 버전 최고 "+classic.time+"초 (별도 보존)"}catch{}$("shiftRecord").textContent="SHIFT V2 별도 기록"+time+old}
}
function syncShiftCar(){
 const c=currentCar(shift);vehicle=c.vehicle;state=c.state;stage=activeStage(shift);$("vehicle").value=String(c.vehicleIndex);
 gearTo(c.gear);syncVehicleControls();
}
function swapShift(){
 if(!shift)return;
 if(!switchShift(shift,(shift.active+1)%shift.cars.length)){shiftNote="완전히 정차한 후 교대하세요.";return}
 clearInput();shiftNote="";syncShiftCar();updateHud();draw();
}
$("shiftSwitch").onclick=swapShift;
$("shiftStage").onchange=()=>reset();$("driftStage").onchange=()=>reset();
$("parkingRespawn").onclick=()=>{if(!freeRun)return;if(freeRun.mode==="track"&&trackSettings.noStop){reset();return}const old=freeRun;freeRun=createRun(old.mode,vehicle,trackSettings);freeRun.progress.laps=old.progress.laps;freeRun.parks=old.parks;stage=freeRun.stage;state=freeRun.state;clearInput();gearTo(1);acc=last=0;updateHud();draw()};
function setStatus(t){if(t!==previousStatus){$("status").textContent=t;previousStatus=t}}
function syncVehicleControls(){
 const locked=vehicle?.trait==="brake-lock",b=$("brakeButton");
 b.disabled=Boolean(locked||demo);b.dataset.label=locked?"🔒 잠금":"브레이크";
 $("brakeLabel").textContent=locked?"🔒 잠금":"브레이크";
 b.setAttribute("aria-label",locked?"픽시: 브레이크 잠금":"브레이크");
 syncSpecialButton();
}
function syncSpecialButton(){const b=$("parkingSpecial");if(!b)return;b.hidden=!!shift||freeRun?.mode==="track"||!hasParkingSpecial(vehicle);b.disabled=!!demo||!!state?.clear||!!state?.specialUsed;b.textContent=state?.specialUsed?"사용 완료":vehicle?.trait==="wall-break"?"💥 미사일 (F)":"⚡ 펄스 (F)"}
function useParkingSpecial(){if(shift||demo||menuPaused()||freeRun?.mode==="track"||state.specialUsed||!hasParkingSpecial(vehicle))return;const next=activateParkingSpecial(freeRun?{...state,hits:0}:state,stage,vehicle);if(freeRun&&!next.specialUsed)return;if(next===state){setStatus("앞에 제거할 수 있는 벽이 없어요.");return}state=freeRun?{...next,hits:state.hits}:next;if(freeRun)freeRun.state=state;else capture(true);syncSpecialButton();draw();setStatus("특수 능력 사용 · 벽 1개 제거!")}
$("parkingSpecial").onclick=useParkingSpecial;
function setDemoControls(on){
 const button=$("aiDemo");button.textContent=on?"AI 종료":"AI 모범답안";
 button.setAttribute("aria-pressed",String(on));button.setAttribute("aria-label",on?"AI 모범답안 종료":"AI 모범답안 보기");
 document.querySelectorAll(".controls button").forEach(b=>b.disabled=on);syncVehicleControls();
}
function stopDemo(){
 if(demoWorker){demoWorker.terminate();demoWorker=null}
 if(demo){demo=null;setDemoControls(false);clearInput();last=0;acc=0;$("gearValue").textContent=gear===1?"D":"R"}
}
function startDemo(){
 if(genesisParking)return;
 if(demo){stopDemo();demoNotice="";return}
 if(shift||state.clear)return;
 demoNotice="";clearInput();acc=0;last=0;
 demo={state:initialState(stage),gear:1,status:"AI가 정답을 탐색 중…",inputs:null,done:false};
 setDemoControls(true);
 if(driftIndex>=0){const route=DRIFT_ROUTES[driftIndex];demo.inputs=(function*(){for(const [ticks,steer,gas,brake,gear] of route)for(let i=0;i<ticks;i++)yield {steer,gas,brake,gear}})();demo.status="검증된 모범답안 재생 · 기록 미반영";return}
 try{
  const worker=new Worker("./assets/parking-solver-worker.mjs?v=20261229-x300",{type:"module"});
  demoWorker=worker;
  const fail=message=>{if(demoWorker!==worker)return;stopDemo();demoNotice=message};
  worker.onmessage=({data})=>{
   if(demoWorker!==worker||!demo)return;
   if(data.progress){demo.status="AI 정답 탐색 중 · "+data.visited.toLocaleString()+"개 상태";return}
   if(!data.path||!verifyPath(stage,vehicle,data.path)){fail(data.error?"AI 탐색 오류 · 다시 시도해 주세요.":"제한 시간 안에 검증된 답을 찾지 못했어요. 불가능 판정은 아닙니다.");return}
   worker.terminate();demoWorker=null;
   demo.inputs=demoInputs(data.path,vehicle);demo.status="AI 모범답안 재생 중 · 기록 미반영";last=0;acc=0;
  };
  worker.onerror=()=>fail("AI 탐색 오류 · 다시 시도해 주세요.");
  worker.postMessage({stage,vehicle});
 }catch{stopDemo();demoNotice="이 브라우저에서는 AI 탐색을 실행할 수 없어요."}
}
$("aiDemo").addEventListener("click",startDemo);
function tickDemo(){
 if(!demo?.inputs||demo.done)return;
 const next=demo.inputs.next();
 if(next.done){demo.done=true;demo.status="AI 시범 종료 · AI 종료를 눌러 돌아가기";return}
 demo.gear=next.value.gear;
 const i=next.value;
 demo.status="AI 시범 · "+(i.gear===1?"D":"R")+" · "+(i.steer<0?"좌회전":i.steer>0?"우회전":"직진")+" · "+(i.gas?"가속":i.brake?"브레이크":"정차")+" · 기록 미반영";
 demo.state=step(demo.state,stage,vehicle,next.value,1/120);
 if(demo.state.clear){demo.done=true;const r=score(demo.state,stage);demo.status="AI 성공 "+"★".repeat(r.stars)+" · "+r.time+"초 · 기록 미반영"}
 else if(demo.state.hits){demo.done=true;demo.status="AI 시범 검증 오류 · AI 종료를 눌러 돌아가기"}
}
function updateHud(){
 if(freeRun){syncSpecialButton();$("time").textContent=state.elapsed.toFixed(1)+"초";$("speed").textContent=Math.round(Math.abs(state.speed));$("hits").textContent=String(freeRun.mode==="track"?freeRun.progress.laps:freeRun.parks);
  if(freeRun.failed)setStatus("정지로 질주 실패! X 또는 다시 도전으로 재시작");
  else if(freeRun.mode==="track"&&performance.now()<collisionUntil)setStatus("충돌! 처음부터 자동 재시작 · 랩 초기화");
  else setStatus((freeRun.mode==="track"?"시계 방향 · "+LOOP_GATES[freeRun.progress.nextGate].name+" 체크포인트 · "+(trackSettings.noStop?(freeRun.moving?"무한 질주 · 정지 금지":"무한 질주 · 출발하면 정지 금지"):"무한 반복"):"민트 주차 칸에 0.65초 정차 · 계속 연습 가능")+(state.contact?" · 충돌! 후진하거나 차량 재배치":""));return}
 if(shift){
  $("time").textContent=shift.elapsed.toFixed(1)+"초";$("hits").textContent=collisionRetries+"회";$("speed").textContent=Math.round(Math.abs(state.speed));
  $("stageSub").textContent=vehicle.name+" · "+parkedCount(shift)+"/"+shift.cars.length+" 주차";$("shiftSwitch").textContent="교대 "+(shift.active+1)+"/"+shift.cars.length;
  $("shiftSwitch").disabled=shift.clear||Math.abs(state.speed)>.01;
  setStatus(shift.clear?"모든 차량 주차 완료!":performance.now()<collisionUntil?(shiftCollisionText||"충돌! 퍼즐 처음부터 다시 시작합니다."):shiftNote||shiftGateHint(shift)||"색상별 주차칸 · 정차 후 차량 교대(V)");
  return;
 }
 if(demo){
  $("time").textContent=demo.state.elapsed.toFixed(1)+"초";$("hits").textContent=demo.state.hits+"회";$("speed").textContent=Math.round(Math.abs(demo.state.speed));$("gearValue").textContent=demo.gear===1?"D":"R";setStatus(demo.status);return;
 }
 syncSpecialButton();$("time").textContent=state.elapsed.toFixed(1)+"초";$("hits").textContent=collisionRetries+"회";$("speed").textContent=Math.round(Math.abs(state.speed));
 if(state.clear)setStatus(nextAt?"주차 성공! 자동으로 다음 코스로 이동합니다.":"주차 완료!");
 else if(performance.now()<collisionUntil)setStatus("충돌! 같은 코스에서 즉시 다시 시작합니다.");
 else if(state.specialAt!=null&&state.elapsed-state.specialAt<1.1)setStatus(hasParkingSpecial(vehicle)?"특수 능력 · 벽 제거 완료":vehicle.trait==="wall-bounce"?"고카트 · 벽 반사!": "트랙터 · 벽 충돌 방어 사용");
 else if(driftIndex>=0&&waiting)setStatus("가속 또는 조향하면 시작 · DRIFT X300");
 else if(stage.customMode==="wave")setStatus(state.elapsed<stage.waveDelay?"파도 시작까지 "+Math.max(0,stage.waveDelay-state.elapsed).toFixed(1)+"초":"파도 이동 중 · "+stage.waveSpeed+"px/초");
 else if(stage.customMode==="time")setStatus("남은 시간 "+Math.max(0,30-state.elapsed).toFixed(1)+"초"+(state.drifting?" · DRIFT!":""));
 else if(state.drifting)setStatus("DRIFT X300 · DRIFT! · 속도 "+Math.round(Math.abs(state.speed)));
 else if(demoNotice)setStatus(demoNotice);
 else if(stage.elevator&&!state.liftDone){
  setStatus(Number.isFinite(state.liftAt)?"엘리베이터 이동 중 · "+Math.max(0,stage.elevator.duration-state.liftAt).toFixed(1)+"초":"엘리베이터 1층 · 보라색 승강기 안에 화살표 방향으로 완전히 정차하세요.");
 }
 else if(stage.elevator&&state.liftDone&&!parked(state,stage,state.speed))setStatus("엘리베이터 2층 도착! 민트색 주차 칸에 정차하세요.");
 else if(stage.traffic&&!parked(state,stage,state.speed)){
  const traffic=trafficCrossingState(stage,state.elapsed,state.y);
  setStatus("TRAFFIC FLOW · "+(traffic.danger?"차량 우선 · 양보 ":"안전 구간 · 통과 ") + traffic.remaining.toFixed(1)+"초 · 주행 차량과 충돌 금지");
 }
 else if(stage.timing&&!parked(state,stage,state.speed)){
  const walls=movingWallStates(stage,state.elapsed),states={closed:"닫힘",opening:"열리는 중",open:"열림",closing:"닫히는 중"};
  const ahead=stage.hardTiming?walls.map((w,i)=>({...w,distance:Math.hypot(state.x-stage.movingWalls[i].closed.x,state.y-stage.movingWalls[i].closed.y)})).sort((a,b)=>a.distance-b.distance).slice(0,3):walls.filter(w=>state.y+vehicle.length/2>=w.y-9);
  if(stage.hardTiming){
   const first=ahead[0],pair=first?.paired?walls.filter(w=>w.group===first.group):[];
   const overlap=pair.length===2&&pair.every(w=>w.status==="open")?Math.min(...pair.map(w=>w.remaining)):0;
   const detail=stage.rotating?"회전 벽 · 완전히 열린 순간에 통과":pair.length===2?(overlap>0?"동시 개방 "+overlap.toFixed(1)+"초!":"두 문이 동시에 열릴 때 통과 · 2초"):"가까운 셔터";
   setStatus(detail+" · "+ahead.map(w=>"문 "+w.label+" "+states[w.status]+" "+w.remaining.toFixed(1)+"초").join(" / "));
   return;
  }
  setStatus(ahead.length?"타이밍 · "+ahead.map(w=>"문 "+w.label+" "+states[w.status]+" "+Math.ceil(w.remaining)+"초").join(" / ")+" · 안전한 순간에 통과":"문 통과 완료 · 주차칸에 정차");
 }
 else if(parked(state,stage,state.speed))setStatus("좋아요! 정차 상태를 잠깐 유지하세요.");
 else setStatus((vehicle.traitLabel?vehicle.name+" · "+vehicle.traitLabel+(vehicle.trait==="wall-shield"?(state.wallShieldUsed?" (사용 완료)":" (1회 남음)"):"")+" · ":"")+stage.name+" · 민트색 구역에 화살표 방향으로 정차");
}
function finish(){
 finishReplay("주차 성공");
 const r=score(state,stage);
 if(!practice&&!genesisParking){window.FormWorldMission?.record('parking.clear');window.FormWorldMission?.record('parking.stars',r.stars)}
 saveResult(runKey,r);
 $("stars").textContent="★".repeat(r.stars)+"☆".repeat(3-r.stars);
 $("summary").textContent=r.time+"초 · 정확도 "+r.accuracy+"% · 재시도 "+collisionRetries+"회";
 const mode=$("mode").value;
 const hasNext=!genesisParking&&(mode==="random"||(mode==="stage"&&stage.index<STAGES.length-1)||(mode==="drift"&&driftIndex<DRIFT_MAPS.length-1));
 nextAt=hasNext?performance.now()+1200:0;
 $("next").hidden=!hasNext;
 $("advanceInfo").textContent=hasNext?"잠시 후 자동으로 다음 코스로 이동합니다.":mode==="daily"?"오늘의 챌린지 완료!":"마지막 스테이지 완료!";
 $("result").hidden=false;clearInput();renderRecords();
 if(genesisParking){$("advanceInfo").textContent="GENESIS 완료 · 일반 기록 미반영";window.FormGenesis?.complete('parking',{metric:r.time,clean:r.stars===3})}
 const recordCard={game:'FORM PARKING',detail:stage.name,stats:[['시간',r.time+'초'],['정확도',r.accuracy+'%'],['별','★'.repeat(r.stars)]],url:mode==="drift"?buildStageLink("parking",{mode:"drift",stage:driftIndex+1}):!genesisParking&&mode==='stage'?buildStageLink('parking',{mode,stage:stage.index+1,vehicle:round?.vehicleIndex}):'https://semicolonxss.github.io/Formwheel/parking.html',practice:!!genesisParking||practice};
 import('./form-result-card.mjs?v=2').then(m=>m.mountResultCard($('parking-result-card'),recordCard)).catch(()=>{});

}
function advance(){
 if(genesisParking)return;
 if(shift){if(shift.index<SHIFT_STAGES.length-1){$("shiftStage").value=String(shift.index+1);reset()}return}
 const mode=$("mode").value;
 if(mode==="daily"||(mode==="stage"&&stage.index===STAGES.length-1))return;
 if(mode==="stage")$("stage").value=String(stage.index+1);
 if(mode==="drift"){if(driftIndex>=DRIFT_MAPS.length-1)return;$("driftStage").value=String(driftIndex+1)}
 reset(true);
}
const active=name=>[...input.values()].includes(name);
const mobileLayout=window.matchMedia("(pointer: coarse) and (max-width: 1440px)");
function setMobilePlay(play){
 clearInput();last=0;acc=0;
 document.body.classList.toggle("mobile-play",mobileLayout.matches&&play);
 document.documentElement.classList.toggle("parking-touch-play",mobileLayout.matches&&play);
 window.scrollTo(0,0);
}
function syncMobileLayout(){
 document.body.classList.toggle("mobile-device",mobileLayout.matches);
 setMobilePlay(mobileLayout.matches);
}
function menuPaused(){return mobileLayout.matches&&!document.body.classList.contains("mobile-play")}
$("mobileOpen").addEventListener("click",()=>setMobilePlay(true));
$("mobileMenu").addEventListener("click",()=>setMobilePlay(false));
if(mobileLayout.addEventListener)mobileLayout.addEventListener("change",syncMobileLayout);
else mobileLayout.addListener(syncMobileLayout);
if(!genesisParking)panelBox=mountPanel(store,{capture:snapshot,restore:restoreSnapshot,anchors:[$("restart"),$("mobileMenu")]});
function frame(now){
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
 if(freeRun){
  if(!document.hidden&&!menuPaused()&&!panelBox?.open&&!freeRun.failed){acc+=dt;while(acc>=1/120){
   acc-=1/120;const event=advanceFreeRun(freeRun,{gear,gas:active("gas"),brake:active("brake"),steer:Number(active("right"))-Number(active("left"))},1/120);state=freeRun.state;
   if(event==="collision"){clearInput();gearTo(1);collisionUntil=performance.now()+1100;acc=0;break}
   if(event==="stopped"){clearInput();acc=0;$("resultTitle").textContent="무한 질주 실패!";$("stars").textContent="";$("summary").textContent=freeRun.progress.laps+"랩 · "+state.elapsed.toFixed(1)+"초";$("advanceInfo").textContent="출발한 후 정지했습니다. 다시 도전하세요."; $("next").hidden=true;$("result").hidden=false;break}
  }}
  updateHud();draw();requestAnimationFrame(frame);return;
 }
 if(shift){
  if(!document.hidden&&!menuPaused()&&nextAt&&now>=nextAt){advance();requestAnimationFrame(frame);return}
  if(!document.hidden&&!menuPaused()&&!panelBox?.open&&!shift.clear){
   acc+=dt;
   while(acc>=1/120){
    acc-=1/120;currentCar(shift).gear=gear;tickShift(shift,{gear,gas:active("gas"),brake:active("brake"),steer:Number(active("right"))-Number(active("left"))},1/120);
    state=currentCar(shift).state;stage=activeStage(shift);
    if(shift.hit){reset(false,true);break}
    if(shift.clear){
     clearInput();
     const accuracy=Math.round(shift.cars.reduce((total,c)=>total+score(c.state,{target:c.target,parTime:Infinity}).accuracy,0)/shift.cars.length);
     const stars=collisionRetries===0&&accuracy>=85&&shift.elapsed<=shift.cars.length*24?3:collisionRetries<=2&&accuracy>=65?2:1;
     let saved=false;try{saved=saveShiftRecord(localStorage,shift,{stars,accuracy})}catch{}renderRecords();
     $("stars").textContent="★".repeat(stars)+"☆".repeat(3-stars);$("summary").textContent=shift.elapsed.toFixed(1)+"초 · 정확도 "+accuracy+"% · 교대 "+shift.switches+"회 · 재시도 "+collisionRetries+"회";
     const hasNext=shift.index<SHIFT_STAGES.length-1;nextAt=hasNext?performance.now()+1600:0;
     $("advanceInfo").textContent=(saved?"별도 기기 기록 저장 완료":"기록 저장 실패")+(hasNext?" · 잠시 후 다음 코스로 이동합니다.":" · 마지막 스테이지 완료!");
     $("next").hidden=!hasNext;$("next").textContent="다음 스테이지";$("result").hidden=false;syncShiftUI();break;
    }
   }
  }
  updateHud();draw();requestAnimationFrame(frame);return;
 }
 if(demo){
  if(!document.hidden&&!menuPaused()){acc+=dt;while(acc>=1/120){acc-=1/120;tickDemo()}}
  updateHud();draw(demo.state);requestAnimationFrame(frame);return;
 }
 if(!document.hidden&&!menuPaused()&&nextAt&&now>=nextAt){advance();requestAnimationFrame(frame);return}
 if(waiting&&["gas","brake","left","right"].some(active))waiting=false;
  if(!document.hidden&&!menuPaused()&&!panelBox?.open&&!waiting&&!state.clear){
   if(!genesisParking&&driftIndex<0&&(!trail.length||state.elapsed-trail.at(-1).state.elapsed>=.5)){trail.push(snapshot());if(trail.length>4)trail.shift()}
  if(active("gas")||active("brake")||active("left")||active("right"))demoNotice="";
  acc+=dt;
  while(acc>=1/120){acc-=1/120;state=step(state,stage,vehicle,{gear,gas:active("gas"),brake:active("brake"),steer:Number(active("right"))-Number(active("left"))},1/120);capture();if(state.hits>0){try{if(trail[0])store.setAuto(trail[0])}catch{}finishReplay("충돌로 재시작");reset(false,true);break}if(state.clear){finish();break}}
 }
 updateHud();draw();requestAnimationFrame(frame)
}
function shape(r,fill,stroke="#ffffff55"){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-r.length/2,-r.width/2,r.length,r.width,6);else ctx.rect(-r.length/2,-r.width/2,r.length,r.width);ctx.fill();ctx.stroke();ctx.restore()}
function drawCar(r,color,player=false,styleVehicle=vehicle,number=null){
 const cycling=styleVehicle.body==="fixie"||styleVehicle.body==="bicycle";
 const body=player||cycling||number!==null?styleVehicle.body:undefined;
 shape(r,cycling?"#152f3240":color,cycling?"#c9e6df55":"#152f32");ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);
 const L=r.length,W=r.width;
 const part=(x,y,l,w,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x*L,y*W,l*L,w*W)};
 // Distinct top-down body details; every silhouette retains its collision footprint.
 if(body==="fixie"||body==="bicycle"){
  // Top-down bicycle silhouette, within the arcade collision footprint.
  part(-.48,-.12,.26,.24,"#152f32");part(.22,-.12,.26,.24,"#152f32");
  part(-.23,-.05,.46,.10,color);part(-.20,-.18,.22,.36,color);
  part(-.20,-.15,.13,.30,"#243e42"); // saddle
  part(.16,-.45,.05,.90,color); // handlebars
  part(-.02,-.24,.06,.48,"#c9d8d5"); // pedals
  if(body==="bicycle"){
   part(.01,-.26,.15,.52,"#c9b287"); // front basket
   part(-.42,-.21,.18,.42,color); // rear rack
  }else{
   part(.18,-.44,.10,.12,"#152f32");part(.18,.32,.10,.12,"#152f32");
  }
 }else if(body==="bike"){
  part(-.46,-.32,.23,.64,"#152f32");part(.23,-.32,.23,.64,"#152f32");
  part(-.19,-.27,.23,.54,"#263e42");part(.08,-.5,.05,1,"#16383c");
 }else if(body==="kart"){
  for(const x of [-.39,.23])for(const y of [-.49,.26])part(x,y,.16,.23,"#152f32");
  part(-.16,-.25,.26,.5,"#243b41");part(.11,-.28,.055,.56,"#bde0dd");
 }else if(body==="cultivator"){
  // Rigid arcade trailer: visible bed, drawbar, engine and wheels.
  part(-.46,-.38,.46,.76,"#bfa279");
  for(let x=-.42;x<-.04;x+=.09)part(x,-.32,.02,.64,"#92754e");
  part(-.03,-.07,.21,.14,"#65706b");
  part(.18,-.26,.25,.52,"#d36436");
  for(const y of [-.49,.26]){part(-.33,y,.14,.23,"#152f32");part(.22,y,.18,.23,"#152f32")}
  part(.06,-.17,.07,.34,"#243b41");
 }else if(body==="tank"){
  for(const y of [-.49,.30])part(-.47,y,.94,.19,"#172f31");
  part(-.30,-.25,.60,.5,"#607647");part(.11,-.09,.28,.18,"#293e31");
 }else if(body==="pulse"){
  part(-.36,-.33,.68,.66,"#432c6c");part(-.15,-.18,.30,.36,"#e5c7ff");part(.28,-.25,.07,.5,"#d5bbff");
 }else if(body==="tractor"){
  for(const y of [-.49,.22])part(-.39,y,.30,.27,"#152f32");
  for(const y of [-.39,.20])part(.26,y,.17,.19,"#152f32");
  part(-.22,-.24,.30,.48,"#214449");
  part(.10,-.21,.30,.42,"#a8cf69");part(.38,-.17,.05,.34,"#46554a");
 }else if(body==="pickup"||body==="truck"){
  part(-.44,-.37,.48,.74,body==="pickup"?"#4e555a":"#f2e5ce");
  for(let x=-.38;x<.02;x+=.10)part(x,-.29,.022,.58,"#768086");
  part(.12,-.34,.20,.68,"#214449");part(.28,-.32,.08,.64,"#bde0dd");
 }else if(body==="van"||body==="minibus"||body==="wagon"||((player||number!==null)&&styleVehicle.name==="버스")){
  part(-.35,-.32,.62,.64,"#214449");part(.26,-.32,.09,.64,"#bde0dd");
  for(let x=-.28;x<.18;x+=.15){part(x,-.42,.09,.13,"#bde0dd");part(x,.29,.09,.13,"#bde0dd")}
 }else if(body==="drift"){
  part(-.43,-.43,.80,.86,"#171f38");part(-.27,-.29,.50,.58,color);part(-.11,-.31,.30,.62,"#282947");
  part(.22,-.28,.15,.56,"#a9ecff");part(-.46,-.43,.07,.86,"#f7d6ff");
  part(-.40,-.49,.18,.14,"#121725");part(-.40,.35,.18,.14,"#121725");part(.20,-.49,.18,.14,"#121725");part(.20,.35,.18,.14,"#121725");
 }else if(body==="sport"||body==="super"){
  part(-.13,-.31,.35,.62,"#214449");part(.17,-.30,.08,.60,"#bde0dd");
  part(-.41,-.30,.15,.60,"#214449");
  if(body==="super")part(-.46,-.47,.06,.94,"#152f32");
 }else{
  part(body==="hatch"?-.32:-.21,-.35,body==="hatch"?.53:.42,.7,"#214449");
  part(.10,-.33,.10,.66,"#bde0dd");
 }
 if(cycling){part(.40,-.08,.04,.16,"#f4ffff");part(-.46,-.08,.04,.16,"#d87979")}
 else{
  part(.42,-.38,.055,.21,"#f4ffff");part(.42,.17,.055,.21,"#f4ffff");
  part(-.47,-.38,.055,.21,"#d87979");part(-.47,.17,.055,.21,"#d87979");
 }
 if(player||number!==null){ctx.fillStyle="#fff";ctx.font="bold "+Math.min(12,W*.43)+"px system-ui";ctx.textAlign="center";ctx.fillText(number!==null?String(number):demo?"AI":"나",0,Math.min(4,W*.16))}
 ctx.restore();
}
function draw(stateToDraw=state){
 const state=stateToDraw;
 ctx.fillStyle=stage.index===5?"#3f4a52":"#293e40";ctx.fillRect(0,0,WIDTH,HEIGHT);
 ctx.strokeStyle="#ffffff13";ctx.lineWidth=1;for(let x=20;x<WIDTH;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,HEIGHT);ctx.stroke()}for(let y=20;y<HEIGHT;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(WIDTH,y);ctx.stroke()}
 ctx.strokeStyle="#acc8c2";ctx.lineWidth=3;ctx.strokeRect(8,8,WIDTH-16,HEIGHT-16);
 ctx.setLineDash([20,18]);ctx.strokeStyle="#e7dfbd88";ctx.beginPath();ctx.moveTo(18,470);ctx.lineTo(WIDTH-18,470);ctx.stroke();ctx.setLineDash([]);
 if(freeRun){
  if(freeRun.mode==="track"){
   shape(stage.obstacles[0],"#182f2b","#82a09a");ctx.strokeStyle="#bdc4ac";ctx.lineWidth=2;ctx.setLineDash([14,16]);ctx.beginPath();ctx.roundRect(97,80,606,400,100);ctx.stroke();ctx.setLineDash([]);
   LOOP_GATES.forEach((g,i)=>{ctx.strokeStyle=freeRun.progress.nextGate===i?"#59f3b4":"#718d82";ctx.lineWidth=i===3?7:3;ctx.beginPath();if(g.axis==="y"){ctx.moveTo(g.min,g.at);ctx.lineTo(g.max,g.at)}else{ctx.moveTo(g.at,g.min);ctx.lineTo(g.at,g.max)}ctx.stroke()});
   ctx.save();ctx.fillStyle="#cef6dc";ctx.font="bold 30px system-ui";ctx.textAlign="center";[[520,95,"→"],[712,220,"↓"],[300,496,"←"],[95,345,"↑"],[400,280,"ENDLESS LOOP ∞"]].forEach(([x,y,a])=>ctx.fillText(a,x,y));ctx.restore();
  }else{
   stage.boxes.forEach((o,i)=>shape(o,i===freeRun.parkedBox?"#326e55":"#304b43",i===freeRun.parkedBox?"#8cff9f":"#84baa2"));
   stage.obstacles.forEach((o,i)=>{if(!state.removedWalls?.includes(i)){if(i<2)drawCar(o,"#89664d");else shape(o,"#566e68","#9aafa8")}});
  }
  drawCar(state,vehicle.color,true);return;
 }
 if(shift){
  shift.walls.forEach(w=>shape(w,"#697c7e","#b8c5c0"));
  shift.cars.forEach((c,i)=>{
   const locked=targetLocked(shift,i),done=!locked&&parked(c.state,{target:c.target},c.state.speed),active=i===shift.active;
   shape(c.target,locked?"#57413b":done?"#357e65":active?"#2d5e55":"#293e40",locked?"#ff9b82":c.vehicle.color);
   ctx.save();ctx.translate(c.target.x,c.target.y);ctx.rotate(c.target.a);ctx.strokeStyle=c.vehicle.color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.lineTo(5,-9);ctx.moveTo(14,0);ctx.lineTo(5,9);ctx.stroke();ctx.restore();
   ctx.fillStyle=c.vehicle.color;ctx.font="bold 15px system-ui";ctx.fillText(locked?"LOCK "+(i+1):done?"✓ "+(i+1):String(i+1),c.target.x-6,c.target.y-Math.max(c.target.length,c.target.width)/2-5);
  });
  for(const lock of shift.locks||[]){
   shape(lock.pad,lock.open?"#39ad79":"#ffc55d",lock.open?"#c8ffe4":"#fff0bc");
   ctx.save();ctx.font="bold 15px system-ui";ctx.fillStyle=lock.open?"#b9ffe0":"#ffe09b";ctx.textAlign="center";
   ctx.fillText((lock.open?"✓ ":"")+lock.label+" · "+VEHICLES[lock.vehicleIndex].name,lock.pad.x,lock.pad.y-20);ctx.restore();
   if(lock.open){
    ctx.save();ctx.setLineDash([5,5]);shape(lock.gate,"#293e40","#60dfaa");ctx.restore();
   }else{
    shape(lock.gate,"#a64b3f","#ffad85");
    ctx.save();ctx.translate(lock.gate.x,lock.gate.y);ctx.rotate(lock.gate.a);ctx.strokeStyle="#ffda98";ctx.lineWidth=3;
    for(let x=-lock.gate.length/2+6;x<lock.gate.length/2-4;x+=13){ctx.beginPath();ctx.moveTo(x-4,lock.gate.width/2-2);ctx.lineTo(x+4,-lock.gate.width/2+2);ctx.stroke()}ctx.restore();
   }
   ctx.save();ctx.fillStyle=lock.open?"#7ef0bb":"#ffc0a3";ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillText(lock.label+(lock.open?" OPEN":" LOCK"),lock.gate.x,lock.gate.y-14);ctx.restore();
  }
  for(const {gate,nx,ny} of shift.oneWays||[]){
   // A contrasting band and repeated white arrows show permitted travel
   // across this wall, regardless of vehicle heading or gear.
   shape(gate,"#28658b","#8be4ff");
   ctx.save();ctx.translate(gate.x,gate.y);ctx.rotate(Math.atan2(ny,nx));
   ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.lineCap="round";ctx.lineJoin="round";
   const count=Math.max(1,Math.floor(gate.length/28));
   for(let n=0;n<count;n++){
    const y=(n-(count-1)/2)*gate.length/count;
    ctx.beginPath();ctx.moveTo(-8,y);ctx.lineTo(8,y);ctx.lineTo(1,y-6);ctx.moveTo(8,y);ctx.lineTo(1,y+6);ctx.stroke();
   }
   ctx.restore();
  }
  for(const gate of shift.accessWays||[]){
   const allowed=gate.vehicleIndex===currentCar(shift).vehicleIndex;
   ctx.save();if(allowed)ctx.setLineDash([6,5]);
   shape(gate.gate,allowed?"#293e40":"#73488f",VEHICLES[gate.vehicleIndex].color);
   ctx.restore();ctx.save();ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillStyle=VEHICLES[gate.vehicleIndex].color;
   ctx.fillText(VEHICLES[gate.vehicleIndex].name+" 전용 "+(allowed?"OPEN":"LOCK"),gate.gate.x,gate.gate.y-14);ctx.restore();
  }
  shift.cars.forEach((c,i)=>{
   drawCar(c.state,c.vehicle.color,i===shift.active,c.vehicle,i+1);
   if(i===shift.active){ctx.strokeStyle="#fff";ctx.lineWidth=3;const points=corners(c.state);ctx.beginPath();points.forEach((p,k)=>k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke()}
  });
  ctx.fillStyle="#e4f7f1";ctx.font="bold 17px system-ui";ctx.fillText(shift.name+" / "+vehicle.name,22,34);
  return;
 }
 shape(stage.target,state.hold>0?"#357e65":"#2d5e55","#58f2c5");
 ctx.save();ctx.translate(stage.target.x,stage.target.y);ctx.rotate(stage.target.a);ctx.strokeStyle="#6affd6";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.lineTo(5,-9);ctx.moveTo(14,0);ctx.lineTo(5,9);ctx.stroke();ctx.restore();
 stage.obstacles.forEach((o,i)=>{if(stateToDraw.removedWalls?.includes(i)){if(stateToDraw.elapsed-(stateToDraw.specialAt??-10)<.4){ctx.save();ctx.globalAlpha=.55;shape(o,"#ffda79","#fff4be");ctx.restore()}return;}if(o.customParked||(!stage.maze&&i<2))drawCar(o,i===0?"#8d9da8":"#d4b296");else shape(o,"#697c7e","#b8c5c0")});
 if(stage.elevator){
  const lift=stage.elevator,ride=Number.isFinite(state.liftAt)?Math.min(1,state.liftAt/lift.duration):0;
  const platform={...lift.source,x:lift.source.x+(lift.destination.x-lift.source.x)*ride,y:lift.source.y+(lift.destination.y-lift.source.y)*ride};
  shape(lift.source,"#30414f","#b5a7ff");shape(lift.destination,"#30414f","#b5a7ff");
  shape(platform,"#6656a1","#ede5ff");
  ctx.save();ctx.fillStyle="#eee2ff";ctx.font="bold 15px system-ui";ctx.textAlign="center";
  ctx.fillText("1F · 탑승",lift.source.x+100,lift.source.y);
  ctx.fillText("2F · 출구",lift.destination.x+100,lift.destination.y);
  ctx.fillText(state.liftDone?"도착":Number.isFinite(state.liftAt)?"운반 중":"완전히 정차",platform.x-115,platform.y);ctx.restore();
 }
 if(stage.traffic){
  for(const w of stage.movingWalls){
   const y=w.closed.y;ctx.save();ctx.fillStyle="#39494d";ctx.fillRect(8,y-15,WIDTH-16,30);ctx.strokeStyle="#c8b890";ctx.setLineDash([18,16]);ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(WIDTH-8,y);ctx.stroke();
   ctx.setLineDash([]);ctx.fillStyle="#ffe7b7";ctx.font="bold 16px system-ui";ctx.fillText(w.direction===1?"→":"←",w.direction===1?215:570,y-5);ctx.restore();
  }
  movingWallStates(stage,state.elapsed).forEach((car,i)=>drawCar(car,i%2?"#63b7ff":"#f0ae62",false,{body:"sedan"},i+1));
  const light=trafficCrossingState(stage,state.elapsed,state.y);ctx.save();ctx.fillStyle=light.danger?"#ffbc73":"#7bffbf";ctx.font="bold 15px system-ui";ctx.textAlign="center";ctx.fillText((light.danger?"양보 ":"통과 ")+light.remaining.toFixed(1)+"초",400,52);ctx.restore();
 }else if(stage.timing){
  movingWallStates(stage,state.elapsed).forEach((w,i)=>{
   const gate=stage.movingWalls[i].closed,isOpen=w.status==="open",moving=w.status==="opening"||w.status==="closing";
   ctx.save();ctx.setLineDash([8,6]);ctx.lineWidth=3;ctx.strokeStyle=isOpen?"#72f3bd":"#ffbd79";
   ctx.translate(gate.x,gate.y);ctx.rotate(gate.a);ctx.strokeRect(-gate.length/2,-gate.width/2-3,gate.length,gate.width+6);ctx.restore();
   shape(w,isOpen?"#357e65":moving?"#c58b36":"#9d513c",isOpen?"#9dffd6":"#ffe0a3");
   if(w.rotating){const pivot=stage.movingWalls[i].pivot;ctx.save();ctx.fillStyle="#c5caff";ctx.beginPath();ctx.arc(pivot.x,pivot.y,8,0,Math.PI*2);ctx.fill();ctx.restore()}
   ctx.save();ctx.translate(w.x,w.y);ctx.rotate(w.a);ctx.strokeStyle="#ffdd9d";ctx.lineWidth=3;
   for(let x=-w.length/2+7;x<w.length/2-4;x+=17){ctx.beginPath();ctx.moveTo(x-4,w.width/2-2);ctx.lineTo(x+4,-w.width/2+2);ctx.stroke()}
   ctx.restore();
   ctx.save();ctx.font="bold 16px system-ui";ctx.textAlign="center";ctx.fillStyle=isOpen?"#b1ffdc":"#ffe7b7";
   const text="문 "+w.label+" · "+(isOpen?"열림":w.status==="closed"?"닫힘":w.status==="opening"?"열리는 중":"닫히는 중")+" "+(stage.hardTiming?w.remaining.toFixed(1):Math.ceil(w.remaining))+"초";
   if(stage.hardTiming){
    ctx.font="bold 12px system-ui";
    const side=w.paired&&w.panel===1?1:-1;
    const gx=gate.x+side*22*Math.sin(gate.a),gy=gate.y+side*22*Math.cos(gate.a);
    ctx.fillText(text,gx,gy);
   }else ctx.fillText(text,gate.x,gate.y-17);
   ctx.restore();
  });
 }
 if(stage.custom)for(const h of customHazardStates(stage,state.elapsed,state))shape(h,"#1d9eec99","#88dfff");
 drawCar(state,vehicle.color,true);
 if(state.contact){ctx.strokeStyle="#ffaf76";ctx.lineWidth=3;const c=corners(state);ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke()}
 ctx.fillStyle="#d6ece6";ctx.font="bold 17px system-ui";ctx.fillText(stage.name+"  /  "+vehicle.name,22,34);
}
// Pointer controls must not keep focus and steal driving shortcuts.
let pointerSelect=null;
document.addEventListener("pointerdown",e=>{
 if(e.button!==0)return;
 const select=e.target.closest("select");
 pointerSelect=select;
 if(select)return; // Native menu needs focus while choosing an option.
 const focused=document.activeElement;
 if(focused instanceof HTMLElement&&focused!==document.body)focused.blur();
 // Do not cancel ordinary button clicks here; driving/gear controls handle their own pointers.
},true);
document.addEventListener("click",e=>{
 const button=e.target.closest("button");
 if(e.detail>0&&button&&document.activeElement===button)button.blur();
});
document.addEventListener("change",e=>{
 if(e.target===pointerSelect){pointerSelect=null;e.target.blur()}
});
document.addEventListener("focusout",e=>{if(e.target===pointerSelect)pointerSelect=null});
function releasePointerSelect(e){
 if(e.target!==pointerSelect)return false;
 // A native menu can close without a change when the same option is selected.
 // On browsers with :open, resume gameplay on the next driving key.
 if((keyboardAction(e.code)||e.code==="KeyX"||e.code==="KeyF")&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  try{if(!pointerSelect.matches(":open")){
   pointerSelect=null;e.target.blur();return true;
  }}catch{} // Older browsers retain native selection behavior.
 }
 pointerSelect=null;
 return false;
}
function acceptKey(e){if(demo||menuPaused())return false;const released=releasePointerSelect(e);return (released||!e.target.closest("select,input,textarea"))&&!(e.code==="Space"&&e.target.closest("button,a"))&&!e.ctrlKey&&!e.metaKey&&!e.altKey}
window.addEventListener("keydown",e=>{if(!acceptKey(e))return;const action=keyboardAction(e.code);if(e.code==="KeyV"&&shift){e.preventDefault();if(!e.repeat)swapShift()}else if(action==="gearForward"||action==="gearReverse"||action==="gearToggle"){e.preventDefault();if(!e.repeat)gearTo(action==="gearToggle"?-gear:action==="gearForward"?1:-1)}else if(e.code==="KeyX"){e.preventDefault();if(!e.repeat)reset()}else if(e.code==="KeyF"){e.preventDefault();if(!e.repeat)useParkingSpecial()}else if(action){e.preventDefault();const key="k"+e.code;if(!e.repeat||input.has(key))input.set(key,action)}});
window.addEventListener("keyup",e=>input.delete("k"+e.code));
// iOS Safari can treat rapid taps or two-finger driving as browser zoom.
 // Handle real touches explicitly on the driving controls, before Safari's default gesture.
const mobilePlaying=()=>document.body.classList.contains("mobile-play");
const cancelTouch=e=>{if(e.cancelable)e.preventDefault()};
const isMobileTouchPointer=e=>mobilePlaying()&&e.pointerType==="touch";
const gamePanel=$("gamePanel");
gamePanel.addEventListener("touchstart",e=>{
 if(!mobilePlaying())return;
 // Ordinary menu and result buttons keep native click semantics.
 if(e.touches.length>1||!e.target.closest("button, .result"))cancelTouch(e);
},{passive:false});
gamePanel.addEventListener("touchmove",e=>{
 if(mobilePlaying()&&(e.touches.length>1||!e.target.closest(".result")))cancelTouch(e);
},{passive:false});
// Capture both ends of touch interactions before WebKit recognizes a double tap.
 // Leave menu and result buttons alone so their native click semantics remain intact.
const inPlayfield=e=>mobilePlaying()&&!!e.target?.closest?.("#gamePanel");
function blockPlayfieldTap(e){
 if(inPlayfield(e)&&(e.target.closest(".controls")||!e.target.closest("button, .result")))cancelTouch(e);
}
for(const type of ["touchstart","touchend"]){
 document.addEventListener(type,blockPlayfieldTap,{capture:true,passive:false});
}
for(const type of ["dblclick","selectstart","contextmenu","dragstart"]){
 document.addEventListener(type,e=>{if(inPlayfield(e))cancelTouch(e)},{capture:true,passive:false});
}
document.addEventListener("selectionchange",()=>{
 if(mobilePlaying()){
  const selection=window.getSelection?.();
  if(selection&&!selection.isCollapsed)selection.removeAllRanges();
 }
});
// WebKit dispatches separate pinch gesture events; suppress them only in the playfield.
for(const type of ["gesturestart","gesturechange","gestureend"]){
 document.addEventListener(type,e=>{if(mobilePlaying())cancelTouch(e)},{passive:false});
}
document.querySelectorAll("[data-input]").forEach(b=>{
 const release=e=>{input.delete("p"+e.pointerId);if(!active(b.dataset.input))b.classList.remove("down")};
 b.addEventListener("pointerdown",e=>{if(b.disabled||isMobileTouchPointer(e))return;e.preventDefault();b.setPointerCapture(e.pointerId);input.set("p"+e.pointerId,b.dataset.input);b.classList.add("down")});
 b.addEventListener("touchstart",e=>{
  if(!mobilePlaying()||b.disabled)return;
  cancelTouch(e);
  for(const t of e.changedTouches)input.set("t"+t.identifier,b.dataset.input);
  b.classList.add("down");
 },{passive:false});
 const releaseTouch=e=>{
  for(const t of e.changedTouches)input.delete("t"+t.identifier);
  if(!active(b.dataset.input))b.classList.remove("down");
  if(mobilePlaying())cancelTouch(e);
 };
 for(const type of ["touchend","touchcancel"])b.addEventListener(type,releaseTouch,{passive:false});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(type,release);
 b.addEventListener("keydown",e=>{if(!b.disabled&&(e.code==="Space"||e.code==="Enter")){e.preventDefault();const key="button-"+b.dataset.input;if(!e.repeat||input.has(key)){input.set(key,b.dataset.input);b.classList.add("down")}}});
 b.addEventListener("keyup",e=>{if(e.code==="Space"||e.code==="Enter"){input.delete("button-"+b.dataset.input);b.classList.remove("down")}});
 b.addEventListener("blur",()=>{input.delete("button-"+b.dataset.input);b.classList.remove("down")});
});
window.addEventListener("blur",clearInput);document.addEventListener("visibilitychange",()=>{clearInput();last=0;acc=0});
// Apply the gear immediately on each pointer press, including a second touch
// while another finger holds acceleration. Keep native click for keyboard/AT.
for(const [id,g] of [["drive",1],["reverse",-1]]){
 const b=$(id);
 b.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  e.preventDefault();
  gearTo(g);
 });
 b.addEventListener("click",()=>gearTo(g));
}
// Use touchstart for mobile Safari, pointerdown for mouse/pen, and click for keyboard.
const gearToggle=$("gearToggle");
gearToggle.addEventListener("pointerdown",e=>{
 if(e.button!==0||isMobileTouchPointer(e))return;
 e.preventDefault();gearTo(-gear);
});
gearToggle.addEventListener("touchstart",e=>{
 if(!mobilePlaying())return;
 cancelTouch(e);gearTo(-gear);
},{passive:false});
for(const type of ["touchend","touchcancel"])gearToggle.addEventListener(type,e=>{if(mobilePlaying())cancelTouch(e)},{passive:false});
gearToggle.addEventListener("click",e=>{if(e.detail===0)gearTo(-gear)});
$("mode").onchange=()=>reset(true);$("stage").onchange=()=>reset(true);$("vehicle").onchange=()=>{vehiclePreference=$("vehicle").value;reset(true)};$("restart").onclick=$("retry").onclick=()=>reset();
$("next").onclick=advance;
// Optional deep link for a specific SHIFT stage; existing default stays unchanged.
const initialQuery=new URLSearchParams(location.search);
const challenge=readStageLink('parking',location.search,{stageCount:STAGES.length,shiftCount:SHIFT_STAGES.length,vehicleCount:VEHICLES.length});
if(challenge?.mode==='stage'&&challenge.vehicle!==null){vehiclePreference=String(challenge.vehicle);$('vehicle').value=vehiclePreference}
$('parking-stage-share').onclick=()=>{const mode=$('mode').value;const link=mode==='drift'?buildStageLink('parking',{mode:'drift',stage:driftIndex+1}):mode==='shift'?buildStageLink('parking',{mode,stage:Number($('shiftStage').value)+1}):mode==='stage'?buildStageLink('parking',{mode,stage:Number($('stage').value)+1,vehicle:round?.vehicleIndex}):null;shareStageLink(link,t=>{ $('storageInfo').textContent=t})};
if(genesisParking)$('parking-stage-share').hidden=true;
if(initialQuery.get("mode")==="stage"){
 const selected=Number(initialQuery.get("stage"));
 if(Number.isInteger(selected)&&selected>=1&&selected<=STAGES.length)$("stage").value=String(selected-1);
}else if(["free","track","drift"].includes(initialQuery.get("mode"))){
 $("mode").value=initialQuery.get("mode");
 const selected=Number(initialQuery.get("stage"));if(selected>=1&&selected<=DRIFT_MAPS.length&&Number.isInteger(selected))$("driftStage").value=String(selected-1);
}else if(initialQuery.get("mode")==="shift"){
 $("mode").value="shift";
 const selected=Number(initialQuery.get("stage"));
 if(Number.isInteger(selected)&&selected>=1&&selected<=SHIFT_STAGES.length)$("shiftStage").value=String(selected-1);
}
syncMobileLayout();reset();if(genesisParking){$("stageSub").textContent="GENESIS · "+(genesisParking.bonus?"쉬운 코스":"기본 코스")+" · 일반 기록 미반영";$("storageInfo").textContent="GENESIS 연계 도전 · 일반 기록 미반영"}requestAnimationFrame(frame);
