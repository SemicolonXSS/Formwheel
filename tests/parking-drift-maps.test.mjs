import test from "node:test";
import assert from "node:assert/strict";
import {DRIFT_MAPS,DRIFT_ROUTES} from "../assets/parking-drift-maps.mjs";
import {initialState,step} from "../shared/parking-core.mjs";
import {buildParkingMap,parkingMapLink,parseParkingMapLink} from "../shared/parking-editor-core.mjs";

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
 for(const [ticks,steer,gas,brake,gear] of DRIFT_ROUTES[i])for(let j=0;j<ticks;j++){
  s=step(s,stage,vehicle,{steer,gas,brake,gear},1/120);
  max=Math.max(max,Math.abs(s.speed));
  if(s.drifting)driftTicks++;
 }
 assert.equal(s.hits,0);assert.equal(s.clear,true);
 assert.ok(max>180);assert.ok(driftTicks>0);
 assert.equal(Math.round(max),entry.maxSpeed);assert.equal(driftTicks,entry.driftTicks);
 assert.equal(+s.elapsed.toFixed(2),entry.seconds);
});
