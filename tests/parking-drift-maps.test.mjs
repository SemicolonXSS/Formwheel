import test from "node:test";
import assert from "node:assert/strict";
import {DRIFT_MAPS} from "../assets/parking-drift-maps.mjs";
import {initialState,step} from "../shared/parking-core.mjs";
import {buildParkingMap,parkingMapLink,parseParkingMapLink} from "../shared/parking-editor-core.mjs";
const routes=[
 [[264,0,true,false,1],[14,1,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[234,0,true,false,1],[25,1,true,false,1],[24,0,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[240,0,true,false,1],[30,-1,true,false,1],[30,0,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[240,0,true,false,1],[41,1,true,false,1],[36,0,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[246,0,true,false,1],[24,1,true,false,1],[36,-1,true,false,1],[30,0,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[252,0,true,false,1],[32,1,true,false,1],[30,0,true,false,1],[31,-1,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[180,0,true,false,1],[46,1,true,false,1],[60,0,true,false,1],[41,-1,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[264,0,true,false,1],[52,1,true,false,1],[54,0,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[240,0,true,false,1],[32,1,true,false,1],[52,-1,true,false,1],[30,1,true,false,1],[150,0,false,true,1],[120,0,false,true,1]],
 [[252,0,true,false,1],[43,1,true,false,1],[19,0,true,false,1],[19,-1,true,false,1],[150,0,false,true,1],[70,1,true,false,-1],[66,0,false,true,-1],[120,0,false,true,1]],
];
test("10 unique, linkable X300 maps with increasing obstacle counts",()=>{
 assert.equal(DRIFT_MAPS.length,10);
 assert.equal(new Set(DRIFT_MAPS.map(m=>m.map.name)).size,10);
 for(let i=0;i<10;i++){
  const {map}=DRIFT_MAPS[i];
  assert.equal(map.vehicle,22);
  assert.equal(map.walls.length,5+i*2);
  assert.ok(parkingMapLink(map).length<=2048);
  assert.deepEqual(parseParkingMapLink(parkingMapLink(map)),map);
 }
});
for(let i=0;i<DRIFT_MAPS.length;i++)test("zero-hit 120 Hz drift route: "+DRIFT_MAPS[i].map.name,()=>{
 const entry=DRIFT_MAPS[i],{stage,vehicle}=buildParkingMap(entry.map);
 let s=initialState(stage),max=0,driftTicks=0;
 for(const [ticks,steer,gas,brake,gear] of routes[i])for(let j=0;j<ticks;j++){
  s=step(s,stage,vehicle,{steer,gas,brake,gear},1/120);
  max=Math.max(max,Math.abs(s.speed));
  if(s.drifting)driftTicks++;
 }
 assert.equal(s.hits,0);assert.equal(s.clear,true);
 assert.ok(max>180);assert.ok(driftTicks>0);
 assert.equal(Math.round(max),entry.maxSpeed);assert.equal(driftTicks,entry.driftTicks);
 assert.equal(+s.elapsed.toFixed(2),entry.seconds);
});
