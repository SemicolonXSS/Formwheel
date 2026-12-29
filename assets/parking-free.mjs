import {WIDTH,HEIGHT,VEHICLES,rect,initialState,step,parked,readParkingKeyboard,saveParkingKeyboard,parkingKeyboardAction,parkingKeyboardHelp,hasParkingSpecial,activateParkingSpecial} from "../shared/parking-core.mjs?v=20261229-swap";
const rad=Math.PI/180;
// Track island leaves broad 150–200 px lanes, including room for large vehicles.
export const LOOP_GATES=[
 {axis:"y",at:280,min:620,max:792,dir:1,name:"동쪽"},
 {axis:"x",at:400,min:406,max:552,dir:-1,name:"남쪽"},
 {axis:"y",at:280,min:8,max:180,dir:-1,name:"서쪽"},
 {axis:"x",at:400,min:8,max:154,dir:1,name:"결승선"}
];
export function createFreeStage(mode,vehicle){
 const track=mode==="track";
 return {name:track?"무한 트랙":"자유 주차장",maze:track,
  start:rect(track?455:100,track?80:280,vehicle.length,vehicle.width,track?0:-Math.PI/2),
  // This invisible, unreachable target prevents the ordinary stage-clear state.
  target:rect(-300,-300,1,1,0),
  obstacles:track?[rect(400,280,400,230,0)]:[rect(225,100,68,33,90*rad),rect(570,460,75,34,-90*rad),rect(723,280,64,64,0)],
  boxes:track?[]:[...Array.from({length:6},(_,i)=>rect(100+i*120,100,116,72,-90*rad)),...Array.from({length:6},(_,i)=>rect(100+i*120,460,116,72,90*rad))].filter((_,i)=>i!==1&&i!==10)};
}
export function advanceLoop(progress,previous,next){
 const gate=LOOP_GATES[progress.nextGate],axis=gate.axis,other=axis==="x"?"y":"x";
 const before=(previous[axis]-gate.at)*gate.dir,after=(next[axis]-gate.at)*gate.dir;
 if(before>=0||after<0)return progress;
 const t=(gate.at-previous[axis])/(next[axis]-previous[axis]);
 const crossing=previous[other]+(next[other]-previous[other])*t;
 if(crossing<gate.min||crossing>gate.max)return progress;
 return {nextGate:(progress.nextGate+1)%LOOP_GATES.length,laps:progress.laps+(progress.nextGate===LOOP_GATES.length-1?1:0)};
}
export function createRun(mode,vehicle){const stage=createFreeStage(mode,vehicle);return {mode,stage,vehicle,state:initialState(stage),progress:{nextGate:0,laps:0},parks:0,parkingHold:0,parkedBox:-1,activeBox:-1}}
export function advanceFreeRun(run,input,dt){
 const old=run.state,next=step(old,run.stage,run.vehicle,input,dt);
 run.state=next;
 if(run.mode==="track"){run.progress=advanceLoop(run.progress,old,next);return;}
 const i=!input.gas?run.stage.boxes.findIndex(target=>parked(next,{target},next.speed)):-1;
 if(i!==run.activeBox){run.activeBox=i;run.parkingHold=0;}
 if(i===-1){run.parkedBox=-1;return;}
 run.parkingHold+=dt;
 if(run.parkingHold>=0.65&&run.parkedBox!==i){run.parkedBox=i;run.parks++;}
}
if(typeof document!=="undefined"){
 const $=id=>document.getElementById(id),ctx=$("map").getContext("2d"),input=new Map();
 let run,gear=1,last=0,acc=0,keyboard=readParkingKeyboard();
 if(new URLSearchParams(location.search).get("mode")==="track")$("mode").value="track";
 VEHICLES.forEach((car,i)=>{const option=document.createElement("option");option.value=String(i);option.textContent=car.name; $("vehicle").append(option)});
 function clear(){input.clear();document.querySelectorAll("[data-drive]").forEach(b=>b.classList.remove("active"))}
 function reset(full=true){
  clear();gear=1;last=0;acc=0;
  if(full){run=createRun($("mode").value,VEHICLES[Number($("vehicle").value)]); }
  else{run.state=initialState(run.stage);run.progress={nextGate:0,laps:run.progress.laps};run.activeBox=run.parkedBox=-1;run.parkingHold=0;}
  update();draw();
 }
 function setKeys(){ $("keyboard").value=keyboard;$("keyHelp").textContent="PC: "+parkingKeyboardHelp(keyboard)+" · X 처음부터";}
 setKeys();$("keyboard").onchange=()=>{keyboard=saveParkingKeyboard(undefined,$("keyboard").value);clear();setKeys();$("keyboard").blur()};
 $("mode").onchange=$("vehicle").onchange=e=>{reset();e.target.blur();};
 $("reset").onclick=()=>reset();$("respawn").onclick=()=>reset(false);function setGear(g){if(gear!==g&&run.state.speed*g<0)run.state.speed=0;gear=g;update()}
 $("gear").onclick=()=>setGear(-gear);
 function useSpecial(){if(run.mode!=="free"||!hasParkingSpecial(run.vehicle)||run.state.specialUsed)return;const hits=run.state.hits,next=activateParkingSpecial({...run.state,hits:0},run.stage,run.vehicle);if(next.specialUsed){run.state={...next,hits};update();draw()}}
 $("special").onclick=useSpecial;
 const pressed=v=>Array.from(input.values()).includes(v);
 function controls(){return{gear,gas:pressed("gas"),brake:pressed("brake"),steer:Number(pressed("right"))-Number(pressed("left"))}}
 function box(o,fill,stroke,w=2){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);if(fill){ctx.fillStyle=fill;ctx.fillRect(-o.length/2,-o.width/2,o.length,o.width)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.strokeRect(-o.length/2,-o.width/2,o.length,o.width)}ctx.restore()}
 function draw(){
  const track=run.mode==="track";ctx.fillStyle="#263e3c";ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.strokeStyle="#77968d";ctx.lineWidth=4;ctx.strokeRect(8,8,784,544);
  if(track){
   ctx.fillStyle="#182f2b";ctx.fillRect(200,165,400,230);ctx.strokeStyle="#82a09a";ctx.lineWidth=4;ctx.strokeRect(200,165,400,230);
   ctx.strokeStyle="#bdc4ac";ctx.lineWidth=2;ctx.setLineDash([14,16]);ctx.beginPath();ctx.roundRect(97,80,606,400,100);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle="#417365";ctx.font="bold 28px system-ui";ctx.textAlign="center";ctx.fillText("ENDLESS LOOP",400,267);ctx.font="15px system-ui";ctx.fillText("CLOCKWISE  •  ∞",400,295);
   LOOP_GATES.forEach((gate,i)=>{ctx.strokeStyle=run.progress.nextGate===i?"#59f3b4":"#718d82";ctx.lineWidth=i===3?7:3;ctx.beginPath();if(gate.axis==="y"){ctx.moveTo(gate.min,gate.at);ctx.lineTo(gate.max,gate.at)}else{ctx.moveTo(gate.at,gate.min);ctx.lineTo(gate.at,gate.max)}ctx.stroke();});
   ctx.fillStyle="#cef6dc";ctx.font="bold 30px system-ui";[[520,95,"→"],[712,220,"↓"],[300,496,"←"],[95,345,"↑"]].forEach(([x,y,a])=>ctx.fillText(a,x,y));
  }else{
   run.stage.boxes.forEach((o,i)=>box(o,i===run.parkedBox?"#326e55":"#304b43",i===run.parkedBox?"#8cff9f":"#84baa2"));
   ctx.setLineDash([20,18]);ctx.strokeStyle="#8daaa1";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,280);ctx.lineTo(680,280);ctx.stroke();ctx.setLineDash([]);
   run.stage.obstacles.forEach((o,i)=>{if(!run.state.removedWalls?.includes(i))box(o,i<2?"#89664d":"#566e68","#9aafa8")});
   ctx.fillStyle="#639889";ctx.font="bold 26px system-ui";ctx.textAlign="center";ctx.fillText("FREE PARKING",400,240);
  }
  const car=run.state;ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.a);ctx.fillStyle="#121e1c";for(const x of [-car.length*.31,car.length*.31])for(const y of [-car.width*.48,car.width*.48])ctx.fillRect(x-7,y-4,14,8);ctx.fillStyle=run.vehicle.color;ctx.strokeStyle="#e6fff5";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-car.length/2,-car.width/2,car.length,car.width,6);ctx.fill();ctx.stroke();
  ctx.fillStyle="#244148";ctx.fillRect(-car.length*.15,-car.width*.38,car.length*.28,car.width*.76);ctx.fillStyle="#e8fff2";ctx.fillRect(car.length*.38,-car.width*.35,3,car.width*.2);ctx.fillRect(car.length*.38,car.width*.15,3,car.width*.2);ctx.restore();
 }
 function update(){
  const s=run.state,track=run.mode==="track",seconds=Math.floor(s.elapsed);$("special").hidden=track||!hasParkingSpecial(run.vehicle);$("special").disabled=!!s.specialUsed;$("special").textContent=s.specialUsed?"사용 완료":"특수 능력 (F)";
  $("gearVal").value=gear===1?"D":"R";$("gear").setAttribute("aria-pressed",String(gear===-1));$("speed").value=Math.round(Math.abs(s.speed));$("time").value=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");$("countLabel").textContent=track?"완주 랩":"주차 성공";$("count").value=track?run.progress.laps:run.parks;
  const msg=track?"시계 방향으로 주행 · 다음 체크포인트: "+LOOP_GATES[run.progress.nextGate].name+" · 무한 반복 가능":run.parkedBox>=0?"주차 성공! 다시 출발해 다른 칸에도 주차해 보세요.":"초록색 주차 칸에 0.65초 정차하세요. 원하는 만큼 계속 연습할 수 있어요.";
  $("notice").textContent=msg+(s.contact?" · 충돌! 후진하거나 차량 재배치를 이용하세요.":"");
 }
 function frame(now){if(last)acc+=Math.min(.12,(now-last)/1000);last=now;const c=controls();
  while(acc>=1/120){advanceFreeRun(run,c,1/120);acc-=1/120;}
  draw();update();requestAnimationFrame(frame);
 }
 document.querySelectorAll("[data-drive]").forEach(b=>{const release=e=>{input.delete("p"+e.pointerId);b.classList.toggle("active",pressed(b.dataset.drive));};b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input.set("p"+e.pointerId,b.dataset.drive);b.classList.add("active")});["pointerup","pointercancel","lostpointercapture"].forEach(name=>b.addEventListener(name,release));});
 window.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey||["INPUT","SELECT","TEXTAREA"].includes(e.target.tagName))return;const a=parkingKeyboardAction(keyboard,e.code);if(!a&&!["KeyX","KeyF"].includes(e.code))return;if(e.target.tagName==="BUTTON"&&(e.code==="Space"||e.code==="Enter"))return;e.preventDefault();if(e.code==="KeyX"){if(!e.repeat)reset();return}if(e.code==="KeyF"){if(!e.repeat)useSpecial();return}if(a.startsWith("gear")){if(!e.repeat)setGear(a==="gearToggle"?-gear:a==="gearForward"?1:-1)}else input.set("k"+e.code,a);});
 window.addEventListener("keyup",e=>input.delete("k"+e.code));window.addEventListener("blur",clear);document.addEventListener("visibilitychange",()=>{if(document.hidden){clear();last=acc=0}});
 reset();requestAnimationFrame(frame);
}
