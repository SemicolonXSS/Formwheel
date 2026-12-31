import {WIDTH,HEIGHT,VEHICLES,rect,inside,initialState,step,score,customHazardStates,WAVE_DELAY_DEFAULT,WAVE_SPEED_DEFAULT,hasParkingSpecial,activateParkingSpecial,readParkingKeyboard,saveParkingKeyboard,parkingKeyboardAction,parkingKeyboardHelp,parkingVehicleForState,parkingTargetForVehicle} from "../shared/parking-core.mjs?v=20261229-swap";
import {createPlayerProof,recordPlayerGear,recordPlayerSpecial,recordPlayerTick,applyPlayerGear,playerProofInputs,verifyPlayerProof} from "../shared/parking-player-proof.mjs?v=20261229-swap";
import {verifyPath,demoInputs} from "../shared/parking-solver.mjs?v=20261229-swap";
import {defaultParkingMap,sanitizeParkingMap,buildParkingMap,importParkingMap,exportParkingMap,parkingMapLink,parseParkingMapLink,decodeParkingMap,encodeParkingMap} from "../shared/parking-editor-core.mjs?v=20261231-overlap";
const $=id=>document.getElementById(id),canvas=$("preview"),ctx=canvas.getContext("2d");
let map=defaultParkingMap(),undo=[],generation=0,worker=null,timeout=0,verified=null,run=null,mode="edit",input=new Set(),gear=1,last=0,acc=0;
let validationRunning=false,validationAttempt=0,validationVisited=0,validationBase=0,validationStrategy=0,validationTerminal=false;
const status=text=>{$("status").textContent=text};
const currentVehicle=()=>run?parkingVehicleForState(run.stage,run.vehicle,run.state):VEHICLES[map.vehicle];
const safeError=error=>error instanceof Error?error.message:"지도 작업을 완료하지 못했어요.";
function updateValidationButton(){const b=$("validate");b.disabled=mode!=="edit"||validationRunning||validationTerminal;b.textContent=validationRunning?"AI 탐색 중…":validationTerminal?"탐색 종료":worker?"AI 탐색 이어서":validationAttempt?"다른 방법으로 재시도":"AI 클리어 검증"}
function cancelValidation(){generation++;if(worker)worker.terminate();worker=null;clearTimeout(timeout);validationRunning=false;validationAttempt=validationVisited=validationBase=validationStrategy=0;validationTerminal=false;updateValidationButton()}
function proofStatus(){ $("publishClear").hidden=mode==="edit"||!verified||!run?.state.clear; const label=verified?.source==="player"?"직접 플레이 검증 완료 · 실제 120Hz 재생 확인":verified?.source==="ai"?"AI 경로 검증 완료":map.kinds?.includes("swap")?"변신 기계 맵은 AI가 탐색하지 못할 수 있어요. 직접 플레이로 검증 가능해요.":"AI 또는 직접 플레이로 클리어를 검증할 수 있어요."; $("proofInfo").textContent=label;$("demo").textContent=verified?.source==="player"?"직접 주행 답안 재생":"검증 답안 재생"}
const expanded=m=>m.version===2?structuredClone(m):{...structuredClone(m),version:2,kinds:m.walls.map(()=>"wall"),mode:"normal",direction:"left",route:[]};
let retryTimer=0;
function cancelRetry(){clearTimeout(retryTimer);retryTimer=0;}
function sync(){ proofStatus();$("challenge").value=map.mode||"normal";$("waveDirection").value=map.direction||"left";$("waveDirectionLabel").hidden=$("waveDelayLabel").hidden=$("waveSpeedLabel").hidden=map.mode!=="wave";$("waveDelay").value=map.waveDelay??WAVE_DELAY_DEFAULT;$("waveSpeed").value=map.waveSpeed??WAVE_SPEED_DEFAULT;$("challengeHelp").textContent=map.mode==="chase"?((run?.stage.chaseHeadStart??Math.min(45,6+2*map.walls.length))+"초 후 추격 시작 · 플레이어와 같은 최고 속도(1배) · 닿으면 실패"):map.mode==="wave"?((map.waveDelay??WAVE_DELAY_DEFAULT)+"초 후 · "+(map.waveSpeed??WAVE_SPEED_DEFAULT)+"px/초 속도로 파도가 밀려옵니다. 닿기 전에 주차하세요."):map.mode==="time"?"30초 안에 주차하세요.":"일반 모드 · 타이밍 셔터는 8초마다 3초 개방, 이동·회전 벽은 왕복합니다.";$("shareUrl").value="";$("shareStatus").textContent="";$("name").value=map.name;$("car").value=String(map.vehicle);$("undo").disabled=!undo.length;$("demo").disabled=!verified||mode!=="edit";updateMapInfo();draw()}
function updateMapInfo(){const machines=map.kinds?.filter(k=>k==="swap").length||0;const text=currentVehicle().name+" · 벽 "+(map.walls.length-machines)+"개"+(machines?" · 변신 기계 "+machines+"개":"")+" · 초록색 목표에 정차";if($("mapInfo").textContent!==text)$("mapInfo").textContent=text}
function commit(next){next=sanitizeParkingMap(next);undo.push(map);if(undo.length>40)undo.shift();map=next;cancelValidation();verified=null;status("지도 변경됨 · AI 또는 직접 플레이로 다시 검증하세요.");sync()}
function replace(next){try{if(next.version===2)next={...next,route:[]};commit(next)}catch(e){status(safeError(e))}}
function shape(r,fill,stroke){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.fillRect(-r.length/2,-r.width/2,r.length,r.width);ctx.strokeRect(-r.length/2,-r.width/2,r.length,r.width);ctx.restore()}
function arrow(r,color){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.lineTo(5,-7);ctx.moveTo(14,0);ctx.lineTo(5,7);ctx.stroke();ctx.restore()}
// Same vehicle silhouettes as the normal Parking game.
function carShape(r,fill,stroke="#ffffff55"){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-r.length/2,-r.width/2,r.length,r.width,6);else ctx.rect(-r.length/2,-r.width/2,r.length,r.width);ctx.fill();ctx.stroke();ctx.restore()}
function drawCar(r,color,styleVehicle,label){
 const cycling=styleVehicle.body==="fixie"||styleVehicle.body==="bicycle";
 const body=styleVehicle.body;
 carShape(r,cycling?"#152f3240":color,cycling?"#c9e6df55":"#152f32");ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);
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
 }else if(body==="van"||body==="minibus"||body==="wagon"||styleVehicle.name==="버스"){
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
 if(label){ctx.fillStyle="#fff";ctx.font="bold "+Math.min(12,W*.43)+"px system-ui";ctx.textAlign="center";ctx.fillText(label,0,Math.min(4,W*.16))}
 ctx.restore();
}
function draw(){
 ctx.fillStyle="#294441";ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.strokeStyle="#ffffff21";ctx.lineWidth=1;for(let x=20;x<WIDTH;x+=20){ctx.beginPath();ctx.moveTo(x,8);ctx.lineTo(x,HEIGHT-8);ctx.stroke()}for(let y=20;y<HEIGHT;y+=20){ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(WIDTH-8,y);ctx.stroke()}ctx.strokeStyle="#c8e4db";ctx.lineWidth=2;ctx.strokeRect(8,8,WIDTH-16,HEIGHT-16);
 const v=currentVehicle(),[x,y,a]=map.start,[tx,ty,ta]=map.target;
 const goal=run?parkingTargetForVehicle(run.stage,v):rect(tx,ty,v.length+28,v.width+22,ta*Math.PI/180);
 shape(goal,"#245f51","#62ffd1");arrow(goal,"#9effdf");
 const colors={wall:["#748989","#b5d1ca"],pillar:["#b3a58a","#ffe6b0"],parked:["#8994b0","#e6eafa"],barrier:["#d5ac56","#fff0b0"],gate:["#f39b52","#ffe1b5"],slider:["#b283ef","#edd6ff"],rotor:["#4eb6dc","#b8faff"]};
 for(let i=0;i<map.walls.length;i++){const [wx,wy,l,w,wa]=map.walls[i],kind=map.kinds?.[i]||"wall";if(kind==="swap"){const used=run?.state.usedSwaps?.includes(i),target=VEHICLES[wa];shape(rect(wx,wy,l,w,0),used?"#384a4d":"#433478",used?"#849499":"#e8d4ff");ctx.save();ctx.textAlign="center";ctx.fillStyle=used?"#a5b7b9":"#fff";ctx.font="bold 15px system-ui";ctx.fillText(used?"✓":"⇄",wx,wy+3,l-4);ctx.font="bold 10px system-ui";ctx.fillText(target.name,wx,wy+Math.min(15,w/2-4),Math.max(8,l-4));ctx.restore();continue}if(run&&["gate","slider","rotor"].includes(kind))continue;if(run?.state.removedWalls?.some(j=>run.stage.obstacles[j]?.customMapIndex===i)){if(run.state.elapsed-(run.state.specialAt??-10)<.4){ctx.save();ctx.globalAlpha=.55;shape(rect(wx,wy,l,w,wa*Math.PI/180),"#ffda79","#fff4be");ctx.restore()}continue;}shape(rect(wx,wy,l,w,wa*Math.PI/180),...colors[kind]);}
 if(run)for(const h of customHazardStates(run.stage,run.state.elapsed,run.state)){const c=h.kind==="wave"?["#1d9eec99","#88dfff"]:h.kind==="chaser"?["#e05263","#ffc5bd"]:colors[h.kind];if(h.kind==="chaser")drawCar(h,"#e05263",v,"추격");else shape(h,...c)}

 const car=run?.state||rect(x,y,v.length,v.width,a*Math.PI/180);
 drawCar(car,car.hits?"#f07772":v.color,v,mode==="demo"?"AI":"나");ctx.fillStyle="#fff";ctx.font="bold 15px system-ui";ctx.fillText(run?(mode==="demo"?"AI":"직접 주행"):"편집 · "+map.name,20,34);
}
function place(x,y){
 if(mode!=="edit")return;
 const tool=$("tool").value,a=Number($("angle").value),next=(!["start","target","erase","wall"].includes(tool)?expanded(map):structuredClone(map));
 if(tool==="start"||tool==="target")next[tool]=[x,y,a];
 else if(tool==="erase"){const i=next.walls.findLastIndex(([wx,wy,l,w,wa],i)=>inside({x,y},rect(wx,wy,l,w,next.kinds?.[i]==="swap"?0:wa*Math.PI/180)));if(i<0){status("이 위치에 벽이 없어요.");return}next.walls.splice(i,1);next.kinds?.splice(i,1)}
 else {const dims=tool==="pillar"?[30,30]:tool==="parked"?[70,34]:tool==="barrier"?[Number($("length").value),12]:[Number($("length").value),Number($("width").value)];next.walls.push([x,y,...dims,tool==="swap"?Number($("swapCar").value):a]);next.kinds?.push(tool);}
 replace(next)
}
canvas.addEventListener("click",e=>{if(mode!=="edit")return;const r=canvas.getBoundingClientRect();const x=Math.round((e.clientX-r.left)*WIDTH/r.width/10)*10,y=Math.round((e.clientY-r.top)*HEIGHT/r.height/10)*10;$("x").value=x;$("y").value=y;place(x,y)});
$("place").onclick=()=>place(Number($("x").value),Number($("y").value));
$("tool").onchange=()=>{const swap=$("tool").value==="swap";$("swapCarLabel").hidden=!swap;$("angle").disabled=swap;if(swap){$("length").value="64";$("width").value="64"}};
$("name").onchange=() => {replace({...map,name:$("name").value});sync()};
$("car").onchange=()=>replace({...map,vehicle:Number($("car").value)});
$("challenge").onchange=()=>{const next={...expanded(map),mode:$("challenge").value};if(next.mode!=="wave"){delete next.waveDelay;delete next.waveSpeed}replace(next)};
for(const id of ["waveDelay","waveSpeed"]){$(id).onchange=()=>{const control=$(id);if(!control.value||!control.validity.valid){status("파도 설정 범위 안의 정수를 입력하세요.");sync();return}replace({...expanded(map),[id]:Number(control.value)})}}
$("waveDirection").onchange=()=>replace({...expanded(map),direction:$("waveDirection").value});
$("reset").onclick=()=>replace(defaultParkingMap());$("empty").onclick=()=>replace({...map,walls:[],...(map.version===2?{kinds:[]}:{} )});$("undo").onclick=()=>{if(!undo.length)return;map=undo.pop();cancelValidation();verified=null;status("되돌림 · 다시 클리어 검증을 실행하세요.");sync()};
for(let i=0;i<VEHICLES.length;i++){const opt=document.createElement("option");opt.value=i;opt.textContent=VEHICLES[i].name;$("car").append(opt);const copy=opt.cloneNode(true);$("swapCar").append(copy)}
$("swapCar").value="22";
function validation(){
 if(mode!=="edit"||validationRunning||validationTerminal)return;
 sync();let result;
 try{result=buildParkingMap(map)}catch(e){status(safeError(e));return}
 const {vehicle,stage}=result,token=generation,continuing=!!worker;
 validationRunning=true;validationAttempt++;updateValidationButton();
 const progress=()=>status("실제 물리 경로 탐색 중 · "+validationAttempt+"차 · 누적 "+validationVisited+"개 상태");
 progress();
 function reject(message){if(token!==generation)return;cancelValidation();status(message);sync()}
 try{
  if(!worker){
   worker=new Worker("./assets/parking-solver-worker.mjs?v=20261229-swap",{type:"module"});
   const activeWorker=worker;
   worker.onmessage=({data})=>{
    if(worker!==activeWorker||token!==generation||!validationRunning)return;
    validationVisited=validationBase+Number(data.visited||0);
    if(data.progress){progress();return}
    validationRunning=false;clearTimeout(timeout);
    if(data.path&&verifyPath(stage,vehicle,data.path)){
     const visited=validationVisited,attempt=validationAttempt;if(map.mode==="chase"&&!map.route.length&&!stage.customSwaps?.length){map={...map,route:structuredClone(data.path)}}verified={source:"ai",path:data.path};cancelValidation();status("✅ 실제 주행 검증 통과! "+attempt+"차 · 누적 "+visited+"개 상태 · AI 답안 재생 가능");sync();return
    }
    if(data.error){reject("AI 검증 오류 · 다시 검증하거나 직접 플레이해 보세요.");return}
    if(data.canContinue){updateValidationButton();status("아직 답을 못 찾았어요 · "+validationAttempt+"차 · 누적 "+validationVisited+"개 상태. AI 탐색 이어서 버튼을 누르면 다음 상태부터 계속 탐색해요.");sync();return}
    worker.terminate();worker=null;
    if(validationStrategy===0){
     validationBase=validationVisited;validationStrategy=1;updateValidationButton();
     status("첫 탐색 방식 종료 · 누적 "+validationVisited+"개 상태. 다른 방법으로 재시도하면 더 세밀한 탐색을 시작해요. 불가능 판정은 아니에요.");
    }else{
     validationTerminal=true;updateValidationButton();
     status("안전한 탐색 한도에 도달했어요 · 누적 "+validationVisited+"개 상태. 불가능 판정은 아니며 직접 플레이는 가능해요.");
    }
    sync();
   };
   worker.onerror=()=>{if(worker===activeWorker)reject("AI 검증 오류 · 다시 검증하거나 직접 플레이해 보세요.")};
  }
  timeout=setTimeout(()=>reject("AI 탐색 응답 시간 초과 · 탐색을 새로 시작하거나 직접 플레이해 보세요."),18500);
  worker.postMessage(continuing?{mode:"editor",action:"continue"}:{mode:"editor",action:"start",stage,vehicle,strategy:validationStrategy});
 }catch{reject("이 브라우저에서는 AI 검증을 실행할 수 없어요.")}
}
$("validate").onclick=validation;
function setMode(next){
 cancelRetry();mode=next;release();gear=1;last=acc=0;
 $("editorControls").hidden=$("transfer").hidden=$("community").hidden=next!=="edit";
 updateValidationButton();$("demo").hidden=$("play").hidden=next!=="edit";
 $("edit").hidden=$("retry").hidden=next==="edit";$("playControls").hidden=$("autoRetryLabel").hidden=next!=="play";
 $("gear").textContent="전진 D";$("playStats").textContent="";syncSpecial();sync();
}
function start(next){
 cancelRetry();
 try{
  const {stage,vehicle}=buildParkingMap(map);if(next==="demo"&&!verified)return;
  cancelValidation();run={stage,vehicle,state:initialState(stage),proof:next==="play"?createPlayerProof():null,inputs:next==="demo"?(verified.source==="player"?playerProofInputs(verified.events):demoInputs(verified.path,vehicle)):null};setMode(next);status(next==="demo"?"검증된 답안 · 실제 시뮬레이션 재생":"직접 주행 · 방향키 / D·R · 이 지도에서는 공식 기록을 남기지 않아요.");
  document.querySelector('[data-input="brake"]').disabled=currentVehicle().trait==="brake-lock";
 }catch(e){status(safeError(e))}
}
$("autoRetry").onchange=()=>{if(!$("autoRetry").checked){cancelRetry();if(mode==="play"&&run?.state.hits)status("충돌 · 주행 재시작을 눌러 다시 도전하세요.")}};
$("play").onclick=()=>start("play");$("demo").onclick=()=>start("demo");$("retry").onclick=()=>start(mode);$("edit").onclick=()=>{run=null;setMode("edit");status(verified?.source==="player"?"✅ 직접 플레이 검증 통과 · 재생 또는 갤러리 제출 가능":verified?"✅ 실제 주행 검증 통과":"편집 모드 · AI 또는 직접 플레이 검증 가능")};
const keyboardStore=()=>{try{return localStorage}catch{return null}};let keyboardMode=readParkingKeyboard(keyboardStore());
function updateKeyboardHelp(){$("keyboardLayout").value=keyboardMode;$("keyboardHelp").textContent="PC: "+parkingKeyboardHelp(keyboardMode)+" · F 특수 능력"}
updateKeyboardHelp();
$("keyboardLayout").onchange=()=>{keyboardMode=saveParkingKeyboard(keyboardStore(),$("keyboardLayout").value);release();updateKeyboardHelp();$("keyboardLayout").blur()};
const directional=action=>["left","right","gas","brake"].includes(action);
function syncSpecial(){const v=currentVehicle(),b=$("special");b.hidden=mode!=="play"||!hasParkingSpecial(v);b.disabled=!!run?.state.specialUsed||!!run?.state.clear||!!run?.state.hits;b.textContent=run?.state.specialUsed?"사용 완료":v.trait==="wall-break"?"💥 미사일 (F)":"⚡ 펄스 (F)"}
function useSpecial(){if(mode!=="play"||!run)return;const next=activateParkingSpecial(run.state,run.stage,run.vehicle);if(next===run.state){status("제거할 수 있는 벽이 없어요.");return}run.state=next;recordPlayerSpecial(run.proof);syncSpecial();draw();status("특수 능력 사용 · 벽 1개 제거!")}
$("special").onclick=useSpecial;
function setGear(g){if(run&&mode==="play"&&run.proof){recordPlayerGear(run.proof,g);run.state=applyPlayerGear(run.state,g)}gear=g;$("gear").textContent=g===1?"전진 D":"후진 R"}
window.addEventListener("keydown",e=>{if(mode!=="play"||e.ctrlKey||e.metaKey||e.altKey||e.target.closest("input,select,textarea"))return;
 const action=parkingKeyboardAction(keyboardMode,e.code);if(directional(action)){e.preventDefault();if(!e.repeat||input.has(action))input.add(action)}else if(action==="gearForward"||action==="gearReverse"||action==="gearToggle"){e.preventDefault();if(!e.repeat)setGear(action==="gearToggle"?-gear:action==="gearForward"?1:-1)}else if(e.code==="KeyF"&&!e.repeat){e.preventDefault();useSpecial()}});
window.addEventListener("keyup",e=>{const action=parkingKeyboardAction(keyboardMode,e.code);if(directional(action))input.delete(action)});
function release(){input.clear();document.querySelectorAll("[data-input]").forEach(b=>delete b.dataset.down);last=acc=0}
window.addEventListener("blur",release);document.addEventListener("visibilitychange",release);
for(const b of document.querySelectorAll("[data-input]")){
 const press=e=>{if(b.disabled||mode!=="play")return;e.preventDefault();input.add(b.dataset.input);b.dataset.down="true";if(e.pointerId!==undefined)b.setPointerCapture?.(e.pointerId)};
 const up=()=>{input.delete(b.dataset.input);delete b.dataset.down};
 b.addEventListener("pointerdown",press);for(const type of ["pointerup","pointercancel","lostpointercapture","blur"])b.addEventListener(type,up);
 b.addEventListener("keydown",e=>{if(e.code==="Enter"||e.code==="Space"){e.stopPropagation();press(e)}});b.addEventListener("keyup",up);
}
$("gear").onclick=()=>setGear(-gear);
function frame(now){
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
 if(run&&!run.state.clear&&!run.state.hits&&!document.hidden){acc+=dt;while(acc>=1/120){
  acc-=1/120;let command;
  if(mode==="demo"){let n=run.inputs.next();while(!n.done&&(n.value.gearChange||n.value.specialAction)){if(n.value.specialAction)run.state=activateParkingSpecial(run.state,run.stage,run.vehicle);else{run.state=applyPlayerGear(run.state,n.value.gearChange);gear=n.value.gearChange;$("gear").textContent=gear===1?"전진 D":"후진 R"}n=run.inputs.next()}if(n.done)break;command=n.value}
  else {command={gear,gas:input.has("gas"),brake:input.has("brake"),steer:Number(input.has("right"))-Number(input.has("left"))};recordPlayerTick(run.proof,command)}
  const previousVehicle=run.state.vehicleIndex,previousUsed=run.state.usedSwaps?.length||0;
  run.state=step(run.state,run.stage,run.vehicle,command,1/120);
  if(run.state.vehicleIndex!==previousVehicle||(run.state.usedSwaps?.length||0)!==previousUsed){syncSpecial();document.querySelector('[data-input="brake"]').disabled=currentVehicle().trait==="brake-lock";updateMapInfo();status("⇄ 변신 완료 · "+currentVehicle().name);}
  else if(run.state.swapBlocked!=null&&mode==="play"&&!run.state.hits){status("변신 공간 부족 · 기계 안쪽의 안전한 곳으로 이동하세요.");}
  if(run.state.clear||run.state.hits){
   syncSpecial();release();
   if(run.state.clear&&mode==="play"){
    const replay=run.proof&&!run.proof.overflow?verifyPlayerProof(run.stage,run.vehicle,run.proof.events):null;
    if(replay){verified={source:"player",events:structuredClone(run.proof.events)};proofStatus();status("✅ 주차 성공 · 직접 플레이 검증 통과! 실제 조작 경로 재생 확인 · 바로 공개 갤러리에 제출할 수 있어요. 공식 랭킹 미반영")}
    else status("✅ 주차 성공 · 검증용 경로를 저장하지 못했어요. 더 짧은 직접 주행으로 재검증해 주세요. 공식 기록 미반영");
   }else {proofStatus();
    if(run.state.hits&&mode==="play"&&$("autoRetry").checked){
     const failedRun=run;status("충돌 · 1초 후 자동 재시작");
     retryTimer=setTimeout(()=>{if(run===failedRun&&mode==="play"&&$("autoRetry").checked){start("play");status("자동 재시작 · 다시 도전하세요!")}},1000);
    }else status(run.state.clear?"✅ 주차 성공 · 공식 기록 미반영":"충돌 · 주행 재시작을 눌러 다시 도전하세요.")
   }
   break
  }
 }
 const info=score(run.state,run.stage),label=info.time.toFixed(1)+"초 · 속도 "+Math.round(Math.abs(run.state.speed))+" · "+info.hits+"회 충돌"+(run.state.drifting?" · DRIFT!":"")+(map.mode==="time"?" · 남은 "+Math.max(0,Math.ceil(30-run.state.elapsed))+"초":map.mode==="chase"?(run.state.elapsed<run.stage.chaseHeadStart?" · 추격 시작까지 "+Math.ceil(run.stage.chaseHeadStart-run.state.elapsed)+"초":" · 추격 중!"):map.mode==="wave"?(run.state.elapsed<run.stage.waveDelay?" · 파도 시작까지 "+Math.ceil(run.stage.waveDelay-run.state.elapsed)+"초":" · 파도 이동 중 "+run.stage.waveSpeed+"px/초"):"");
 if($("playStats").textContent!==label)$("playStats").textContent=label;draw();
 }
 requestAnimationFrame(frame);
}
$("export").onclick=()=>{try{$("json").value=exportParkingMap(map);status("지도 JSON 준비 완료.")}catch(e){status(safeError(e))}};
$("import").onclick=()=>{try{commit(importParkingMap($("json").value));status("지도 가져오기 완료 · 새로 검증해 주세요.")}catch(e){status(safeError(e))}};
$("mapFile").onchange=async()=>{
 const file=$("mapFile").files?.[0];if(!file)return;
 try{if(file.size>72000)throw Error("지도 파일이 너무 커요.");const text=await file.text();commit(importParkingMap(text));$("json").value=text;status("지도 파일 가져오기 완료 · 새로 검증해 주세요.")}
 catch(e){status(safeError(e))}finally{$("mapFile").value=""}
};
$("download").onclick=()=>{try{const blob=new Blob([exportParkingMap(map)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="form-parking-map.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);status("지도 파일 다운로드 요청 완료.")}catch(e){status(safeError(e))}};
$("shareMap").onclick=async()=>{
 try{const url=parkingMapLink(map);$("shareUrl").value=url;$("shareUrl").select();
  try{await navigator.clipboard.writeText(url);$("shareStatus").textContent="공유 링크를 복사했어요!"}catch{$("shareStatus").textContent="링크가 준비됐어요. 위 주소를 복사해서 친구에게 보내세요."}
 }catch(e){$("shareStatus").textContent=safeError(e)}
};
$("publishMap").onclick=$("publishClear").onclick=e=>{
 e.preventDefault();
 try{if(!verified)throw Error("공개 갤러리 제출 전 AI 또는 직접 플레이 클리어 검증을 통과해 주세요.");const token=encodeParkingMap(map);parkingMapLink(map);const url=new URL("./workshop/gallery.html",location.href);url.searchParams.set("category","Parking");url.hash="parking="+token;location.assign(url.href)}
 catch(err){if(mode==="edit")$("shareStatus").textContent=safeError(err);else status(safeError(err))}
};
$("openMap").onclick=()=>{
 try{commit(parseParkingMapLink($("openMapUrl").value.trim()));start("play")}
 catch(e){$("shareStatus").textContent=safeError(e)}
};
function loadSharedMap(){
 if(!location.hash.startsWith("#map="))return;
 try{const incoming=decodeParkingMap(location.hash.slice(5));run=null;commit(incoming);start("play")}
 catch(e){run=null;cancelValidation();verified=null;setMode("edit");status("공유 맵을 열 수 없어요. "+safeError(e))}
}
sync();loadSharedMap();window.addEventListener("hashchange",loadSharedMap);
requestAnimationFrame(frame);
