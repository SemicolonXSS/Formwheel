import {WIDTH,HEIGHT,VEHICLES,rect,initialState,step,parked} from "../shared/parking-core.mjs?v=20261229-swap";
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
export const TRACK_SETTINGS_KEY="fw:parking:track-settings:v1";
export function normalizeTrackSettings(value){return {restartOnCollision:value?.restartOnCollision!==false,noStop:value?.noStop===true}}
export function readTrackSettings(storage){try{return normalizeTrackSettings(JSON.parse(storage?.getItem(TRACK_SETTINGS_KEY)||"null"))}catch{return normalizeTrackSettings(null)}}
export function saveTrackSettings(storage,value){const settings=normalizeTrackSettings(value);try{storage?.setItem(TRACK_SETTINGS_KEY,JSON.stringify(settings))}catch{}return settings}
export function createRun(mode,vehicle,settings){const stage=createFreeStage(mode,vehicle);return {mode,stage,vehicle,state:initialState(stage),progress:{nextGate:0,laps:0},parks:0,parkingHold:0,parkedBox:-1,activeBox:-1,trackSettings:normalizeTrackSettings(settings),moving:false,failed:false}}
export function advanceFreeRun(run,input,dt){
 if(run.mode==="track"&&run.failed)return;
 const old=run.state;
 // An instantaneous direction change also comes to a stop; do not let it bypass the challenge.
 if(run.mode==="track"&&run.trackSettings.noStop&&run.moving&&Math.abs(old.speed)<=.01){run.failed=true;return "stopped"}
 const next=step(old,run.stage,run.vehicle,input,dt);
 run.state=next;
 if(run.mode==="track"){
  if(next.hits>old.hits&&run.trackSettings.restartOnCollision){
   Object.assign(run,createRun("track",run.vehicle,run.trackSettings));return "collision";
  }
  // The initial stationary vehicle is exempt; arm only after real movement.
  if(Math.abs(next.speed)>.01&&Math.hypot(next.x-old.x,next.y-old.y)>.001)run.moving=true;
  if(run.trackSettings.noStop&&run.moving&&Math.abs(next.speed)<=.01){run.failed=true;return "stopped"}
  run.progress=advanceLoop(run.progress,old,next);return;
 }
 const i=!input.gas?run.stage.boxes.findIndex(target=>parked(next,{target},next.speed)):-1;
 if(i!==run.activeBox){run.activeBox=i;run.parkingHold=0;}
 if(i===-1){run.parkedBox=-1;return;}
 run.parkingHold+=dt;
 if(run.parkingHold>=0.65&&run.parkedBox!==i){run.parkedBox=i;run.parks++;}
}
