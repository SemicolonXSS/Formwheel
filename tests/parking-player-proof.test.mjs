import test from "node:test";
import assert from "node:assert/strict";
import {initialState,step} from "../shared/parking-core.mjs";
import {buildParkingMap,defaultParkingMap,exportParkingMap,importParkingMap} from "../shared/parking-editor-core.mjs";
import {createParkingSearch,solveParking,demoInputs} from "../shared/parking-solver.mjs";
import {createPlayerProof,recordPlayerTick,recordPlayerGear,applyPlayerGear,verifyPlayerProof,playerProofInputs,validPlayerEvents,MAX_PLAYER_TICKS,MAX_PLAYER_EVENTS,PLAYER_PROOF_TICK} from "../shared/parking-player-proof.mjs";

function straightMap(overrides={}){
 return {...defaultParkingMap(),name:"인간 경로 테스트",start:[400,420,-90],target:[400,260,-90],walls:[],...overrides};
}
function play(stage,vehicle,commandList){
 let state=initialState(stage),proof=createPlayerProof();
 for(const input of commandList){
  if(input.gearChange){recordPlayerGear(proof,input.gearChange);state=applyPlayerGear(state,input.gearChange)}
  else {recordPlayerTick(proof,input);state=step(state,stage,vehicle,input,PLAYER_PROOF_TICK)}
  if(state.clear||state.hits)break;
 }
 return {state,proof};
}
const command=(gear,gas=false,brake=false,steer=0)=>({gear,gas,brake,steer});
function repeated(input,n){return Array.from({length:n},()=>input)}
function directRoute(stage,vehicle){
 for(let gas=220;gas>=20;gas--){
  const driving=[...repeated(command(1,true),gas),...repeated(command(1,false,true),160)];
  const run=play(stage,vehicle,driving);
  if(run.state.clear)return run
 }
 throw Error("test map should have human straight solution")
}
test("human driving proof verifies even when AI has exhausted a bounded search slice",()=>{
 const {stage,vehicle}=buildParkingMap(straightMap());
 const search=createParkingSearch(stage,vehicle).advance({maxNodes:1,maxMs:12000});
 assert.equal(search.path,null);
 const {state,proof}=directRoute(stage,vehicle);
 assert.equal(state.clear,true);
 assert.deepEqual(verifyPlayerProof(stage,vehicle,proof.events),state);
 assert.ok(proof.events.length<10);
 assert.equal([...playerProofInputs(proof.events)].length,proof.ticks);
});
test("real gear change events replay reverse motion, including immediate stop on shift",()=>{
 const {stage,vehicle}=buildParkingMap(straightMap({start:[400,260,-90],target:[400,420,-90]}));
 let found=null;
 for(let gas=320;gas>=20;gas--){
  const path=[...repeated(command(1,true),20),{gearChange:-1},...repeated(command(-1,true),gas),...repeated(command(-1,false,true),180)];
  const run=play(stage,vehicle,path);
  if(run.state.clear){found=run;break;}
 }
 assert.ok(found,"reverse human path should clear");
 assert.ok(found.proof.events.some(e=>e.length===1&&e[0]===-1));
 assert.deepEqual(verifyPlayerProof(stage,vehicle,found.proof.events),found.state);
});
test("incomplete, collided and wrong-map traces cannot be accepted",()=>{
 const {stage,vehicle}=buildParkingMap(straightMap()),{proof}=directRoute(stage,vehicle);
 assert.equal(verifyPlayerProof(stage,vehicle,[[1,0,1,0,10]]),null);
 const wallMap=buildParkingMap(straightMap({walls:[[400,340,150,12,0]]}));
 assert.equal(verifyPlayerProof(wallMap.stage,wallMap.vehicle,proof.events),null);
 const farMap=buildParkingMap(straightMap({target:[400,100,-90]}));
 assert.equal(verifyPlayerProof(farMap.stage,farMap.vehicle,proof.events),null);
 assert.equal(verifyPlayerProof(stage,vehicle,[...proof.events,[1,0,0,0,1]]),null);
});
test("proof is bounded and rejects forged values or unsupported actions",()=>{
 for(const events of [null,[],[[1,0,1,0,MAX_PLAYER_TICKS+1]],[[1,0,1,0,-1]],[[1,0,2,0,10]],[[1,0,1,0,1.5]],[[1,2,1,0,10]],[[0]],[[1]],[[1,0,1]],[[1,0,1,0,1],[-1,0,1,0,1]],Array(MAX_PLAYER_EVENTS+1).fill([1,0,1,0,1])])assert.equal(validPlayerEvents(events),false);
 const proof=createPlayerProof();proof.ticks=MAX_PLAYER_TICKS;recordPlayerTick(proof,command(1,true));assert.equal(proof.overflow,true);
});
test("map serialization remains geometry-only and imports cannot claim verification",()=>{
 const map=straightMap();
 assert.deepEqual(importParkingMap(exportParkingMap(map)),map);
 assert.throws(()=>importParkingMap(JSON.stringify({...map,proof:[[1,0,1,0,10]]})));
 assert.throws(()=>importParkingMap(JSON.stringify({...map,verified:true})));
});
test("legacy AI answer stays supported independently",()=>{
 const {stage,vehicle}=buildParkingMap(defaultParkingMap());
 const {path}=solveParking(stage,vehicle);assert.ok(path);
 let state=initialState(stage);
 for(const input of demoInputs(path,vehicle)){state=step(state,stage,vehicle,input,PLAYER_PROOF_TICK);if(state.clear||state.hits)break}
 assert.equal(state.clear,true);
});
