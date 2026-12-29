// Local custom-map proof: record only legal controller commands, not car positions
// or a caller-supplied clear flag. Re-simulate from the original stage at 120Hz.
import {initialState,step,activateParkingSpecial} from "./parking-core.mjs?v=20261229-special-cars";
export const PLAYER_PROOF_TICK=1/120, MAX_PLAYER_TICKS=120*60*15, MAX_PLAYER_EVENTS=24000;
const validGear=g=>g===1||g===-1;
const validSteer=s=>s===-1||s===0||s===1;
export function createPlayerProof(){return {events:[],ticks:0,gear:1,overflow:false}}
function canAppend(proof){if(proof.overflow)return false;if(proof.events.length>=MAX_PLAYER_EVENTS){proof.overflow=true;return false}return true}
export function recordPlayerGear(proof,g){
 if(!validGear(g)||proof.overflow)return;
 if(g!==proof.gear){if(!canAppend(proof))return;proof.events.push([g]);proof.gear=g}
}
export function recordPlayerSpecial(proof){if(!canAppend(proof))return;proof.events.push(["special"])}
export function recordPlayerTick(proof,input){
 if(proof.overflow)return;
 if(proof.ticks>=MAX_PLAYER_TICKS||input.gear!==proof.gear||!validSteer(input.steer)){proof.overflow=true;return}
 const event=[input.gear,input.steer,Number(!!input.gas),Number(!!input.brake),1];
 const prev=proof.events.at(-1);
 if(prev?.length===5&&prev.slice(0,4).every((x,i)=>x===event[i]))prev[4]++;
 else {if(!canAppend(proof))return;proof.events.push(event)}
 proof.ticks++;
}
// This also mirrors the editor's explicit D/R controller action between ticks.
export function applyPlayerGear(state,g){return state.speed*g<0?{...state,speed:0}:state}
export function validPlayerEvents(events){
 if(!Array.isArray(events)||!events.length||events.length>MAX_PLAYER_EVENTS)return false;
 let gear=1,ticks=0,special=false;
 for(const event of events){
  if(!Array.isArray(event))return false;
  if(event.length===1){if(event[0]==="special"){if(special)return false;special=true;continue}if(!validGear(event[0])||event[0]===gear)return false;gear=event[0];continue;}
  if(event.length!==5)return false;
  const [g,s,gas,brake,n]=event;
  if(g!==gear||!validSteer(s)||![0,1].includes(gas)||![0,1].includes(brake)||!Number.isInteger(n)||n<1||(ticks+=n)>MAX_PLAYER_TICKS)return false;
 }
 return ticks>0;
}
export function* playerProofInputs(events){
 if(!validPlayerEvents(events))return;
 for(const event of events){
  if(event.length===1){yield event[0]==="special"?{specialAction:true}:{gearChange:event[0]};continue}
  const [gear,steer,gas,brake,n]=event;
  for(let i=0;i<n;i++)yield {gear,steer,gas:!!gas,brake:!!brake};
 }
}
export function verifyPlayerProof(stage,vehicle,events){
 if(!validPlayerEvents(events))return null;
 let s=initialState(stage);
 for(const input of playerProofInputs(events)){
  if(s.clear)return null; // evidence must end at the actual clear
  if(input.gearChange){s=applyPlayerGear(s,input.gearChange);continue}
  if(input.specialAction){const next=activateParkingSpecial(s,stage,vehicle);if(next===s)return null;s=next;continue}
  s=step(s,stage,vehicle,input,PLAYER_PROOF_TICK);
  if(s.hits)return null; // any normal collision terminates direct play
 }
 return s.clear?s:null;
}
