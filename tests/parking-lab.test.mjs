import test from "node:test";
import assert from "node:assert/strict";
import {VEHICLES,STAGES,MECHANISM_START,makeStage,movingWallStates,initialState,step,rect,blocked,overlaps} from "../shared/parking-core.mjs";
import {solveParking,verifyPath,demoInputs,createParkingSearch} from "../shared/parking-solver.mjs";
import {SHIFT_STAGES,createShift,currentCar,activeStage,tickShift,switchShift,parkedCount,lockedAccessWays} from "../shared/parking-shift.mjs";
import {defaultParkingMap,buildParkingMap,exportParkingMap,importParkingMap,sanitizeParkingMap,encodeParkingMap,decodeParkingMap,parkingMapLink,parseParkingMapLink,MAP_LINK_LIMIT} from "../shared/parking-editor-core.mjs";
test("append-only stage numbering; rotating wall genuinely swings around a fixed hinge",()=>{
 assert.equal(MECHANISM_START,52);assert.equal(STAGES[47],"타이밍 12 · FINAL 스네이크 4코너");assert.equal(STAGES[51],"교통 4 · FINAL 교통 러시");
 const st=makeStage(52,VEHICLES[0]),a=movingWallStates(st,0)[0],b=movingWallStates(st,4)[0],hinge=st.movingWalls[0].pivot;
 assert.notEqual(a.a,b.a);assert.notEqual(a.y,b.y);
 for(const w of [a,b]){assert.ok(Math.abs(w.x-Math.cos(w.a)*w.length/2-hinge.x)<1e-6);assert.ok(Math.abs(w.y-Math.sin(w.a)*w.length/2-hinge.y)<1e-6)}
 assert.equal(overlaps(rect(400,280,56,29,-Math.PI/2),a),true);assert.equal(overlaps(rect(400,280,56,29,-Math.PI/2),b),false);
});
for(const index of [52,53,54])test("full 120Hz clear for all 20 vehicles: "+STAGES[index],()=>{
 for(const v of VEHICLES){const s=makeStage(index,v),answer=solveParking(s,v);assert.ok(answer.path,s.name+" "+v.name);const result=verifyPath(s,v,answer.path);assert.ok(result?.clear,s.name+" "+v.name);}
});
test("lift requires full stopped boarding, carries at a bounded speed and cannot clear until delivered",()=>{
 const v=VEHICLES[0],st=makeStage(53,v),l=st.elevator,dt=1/120;
 let s={...initialState(st),x:l.source.x,y:l.source.y};
 for(let i=0;i<100&&!Number.isFinite(s.liftAt);i++)s=step(s,st,v,{gas:false},dt);
 assert.equal(s.liftAt,0);assert.equal(s.clear,false);
 const ride=step(s,st,v,{gas:true,steer:1},dt);assert.ok(ride.y<s.y&&ride.y>s.y-2);assert.equal(ride.speed,0);
 for(let i=0;i<300;i++)s=step(s,st,v,{gas:false},dt);
 assert.equal(s.liftDone,true);assert.ok(Math.abs(s.y-l.destination.y)<1e-6);assert.equal(s.clear,false);
 let fake={...initialState(st),x:st.target.x,y:st.target.y};for(let i=0;i<100;i++)fake=step(fake,st,v,{},dt);assert.equal(fake.clear,false);
 let wrong={...initialState(st),x:l.source.x+40,y:l.source.y};for(let i=0;i<100;i++)wrong=step(wrong,st,v,{},dt);assert.equal(wrong.liftAt,undefined);
});
test("narrow crossing is substantially tighter than prior traffic and still reacts to actual cars",()=>{
 const v=VEHICLES[2],a=makeStage(51,v),b=makeStage(54,v);
 const gap=s=>s.obstacles[1].x-s.obstacles[1].length/2-(s.obstacles[0].x+s.obstacles[0].length/2);
 assert.ok(gap(b)<gap(a));assert.equal(b.traffic,true);assert.notEqual(b.movingWalls[0].centerTime,a.movingWalls[0].centerTime);
 let s={...initialState(b),x:400,y:365,elapsed:b.movingWalls[0].centerTime};s=step(s,b,v,{},1/120);assert.equal(s.hits,1);
});
test("SHIFT access locks are per real vehicle, resettable, and all three vehicles actually clear",()=>{
 assert.equal(SHIFT_STAGES.length,38);const s=createShift(37);
 assert.equal(lockedAccessWays(s).length,2);assert.equal(s.locks.length,2);
 for(let j=0;j<3;j++){
  const car=currentCar(s);const gate=s.accessWays.find(g=>g.vehicleIndex===car.vehicleIndex).gate;
  assert.ok(!activeStage(s).obstacles.includes(gate));const path=solveParking(activeStage(s),car.vehicle).path;assert.ok(path);
  for(const input of demoInputs(path,car.vehicle)){tickShift(s,input,1/120);if(s.hit||car.state.clear)break}
  assert.equal(s.hit,false);assert.equal(car.state.clear,true);assert.equal(parkedCount(s),j+1);
  if(j<2)assert.equal(switchShift(s,j+1),true);
 }
 assert.equal(s.clear,true);assert.ok(s.locks.every(l=>l.open));
 const reset=createShift(37);assert.ok(reset.locks.every(l=>!l.open));assert.equal(reset.clear,false);
 // Put the wrong active vehicle near the lane to isolate physical access check.
 const wrong=createShift(37);switchShift(wrong,2);const c=currentCar(wrong);Object.assign(c.state,{x:160,y:340,a:-Math.PI/2});for(let n=0;n<300&&!wrong.hit;n++)tickShift(wrong,{gas:true,gear:1,steer:0},1/120);assert.equal(wrong.hit,true);
});
test("custom map roundtrip, genuine solver path and separate safe stage ID",()=>{
 const map=defaultParkingMap(),copy=importParkingMap(exportParkingMap(map));assert.deepEqual(copy,map);
 const {stage,vehicle}=buildParkingMap(copy);assert.equal(stage.index,-2);assert.equal(stage.custom,true);
 const answer=solveParking(stage,vehicle);assert.ok(answer.path);assert.ok(verifyPath(stage,vehicle,answer.path)?.clear);
});
test("custom map import rejects unsupported fields, oversized input, invalid vehicle and coordinates",()=>{
 const map=defaultParkingMap();for(const bad of [{...map,record:true},{...map,vehicle:23},{...map,target:[NaN,1,2]},{...map,walls:[[10,10,100,100,45]]},{...map,walls:Array(3000).fill(map.walls[0])}]){
  assert.throws(()=>sanitizeParkingMap(bad));
 }
 assert.throws(()=>importParkingMap("x".repeat(24001)));assert.throws(()=>importParkingMap("alert(1)"));assert.throws(()=>buildParkingMap({...map,start:[0,280,0]}));
});

test("portable Parking shared link preserves Unicode, fractional positions and legacy 48-wall maps",()=>{
 const raw={...defaultParkingMap(),name:"친구의 미로 🚗",walls:Array.from({length:48},(_,i)=>[100+i*.1,200,10,10,0])};
 const map=sanitizeParkingMap(raw),link=parkingMapLink(map);assert.ok(link.length<=MAP_LINK_LIMIT);
 assert.deepEqual(parseParkingMapLink(link),map);
 assert.deepEqual(decodeParkingMap(encodeParkingMap(map)),map);
 assert.equal(buildParkingMap(parseParkingMapLink(link)).stage.index,-2);
 const sample=defaultParkingMap(),{stage,vehicle}=buildParkingMap(parseParkingMapLink(parkingMapLink(sample)));
 assert.ok(verifyPath(stage,vehicle,solveParking(stage,vehicle).path)?.clear);
});
test("shared maps reject hostile URLs, malformed codes, injection and invalid geometry",()=>{
 const raw=defaultParkingMap(),link=parkingMapLink(raw),token=encodeParkingMap(raw);
 for(const s of ["javascript:alert(1)","https://attacker.invalid/Formwheel/parking-editor.html#map="+token,link.replace("#map=","?x=1#map="),link+"!",link+"A",link+"#x","https://semicolonxss.github.io/Formwheel/parking-editor.html#map=v1."+"a".repeat(2050)])assert.throws(()=>parseParkingMapLink(s));
 assert.throws(()=>encodeParkingMap({...raw,start:[0,280,0]}));
 assert.throws(()=>encodeParkingMap({...raw,score:1000}));
 const test=decodeParkingMap(encodeParkingMap({...raw,name:"<img src=x onerror=alert(1)>"}));assert.equal(test.name,"<img src=x onerror=alert(1)>");
});

test("custom AI resumes the same frontier across bounded attempts and verifies physics",()=>{
 const {stage,vehicle}=buildParkingMap(defaultParkingMap());const solver=createParkingSearch(stage,vehicle);
 const first=solver.advance({maxNodes:1,maxMs:12000});assert.equal(first.path,null);assert.equal(first.visited,1);assert.equal(first.canContinue,true);
 const second=solver.advance({maxNodes:1,maxMs:12000});assert.equal(second.visited,2);assert.equal(second.canContinue,true);
 let result=second;for(let i=0;i<100&&result.canContinue;i++)result=solver.advance({maxNodes:1,maxMs:12000});
 assert.ok(result.path);assert.equal(result.canContinue,false);assert.ok(result.visited>2);assert.ok(verifyPath(stage,vehicle,result.path)?.clear);
 assert.deepEqual(solver.advance({maxNodes:1}),result);
 const reset=createParkingSearch(stage,vehicle).advance({maxNodes:1,maxMs:12000});assert.equal(reset.visited,1);
});
test("custom topology leads around alternating barriers instead of ignoring walls",()=>{
 const map={version:1,name:"Serpentine test",vehicle:0,start:[710,470,180],target:[90,90,180],walls:[[470,365,644,12,0],[330,180,644,12,0]]};
 const {stage,vehicle}=buildParkingMap(map),solver=createParkingSearch(stage,vehicle);
 let result=solver.advance({maxNodes:1,maxMs:12000});
 for(let i=0;i<20&&result.canContinue;i++)result=solver.advance({maxNodes:100,maxMs:12000});
 assert.ok(result.path,"real path around barriers");assert.ok(verifyPath(stage,vehicle,result.path)?.clear);
});

 test("overlapping start and goal footprints are valid custom designs, not automatic clears",()=>{
 const map=defaultParkingMap(),fixtures=[
  {...map,start:[270,280,0]},
  {...map,target:[270,280,0]},
  {...map,start:[10,470,0]},
  {...map,target:[10,100,0]},
  {...map,version:2,vehicle:18,walls:[[390,100,90,24,0],[400,360,64,64,22]],kinds:["wall","swap"],mode:"normal",direction:"left",route:[]}
 ];
 for(const fixture of fixtures){
  const {stage,vehicle}=buildParkingMap(fixture);
  assert.deepEqual(parseParkingMapLink(parkingMapLink(fixture)),fixture);
  assert.equal(initialState(stage).clear,false);
  const goal={...stage.target,length:vehicle.length,width:vehicle.width};
  assert.ok(blocked(stage.start,stage)||blocked(goal,stage),fixture.name);
 }
 const {stage,vehicle}=buildParkingMap(fixtures[0]);
 let state=initialState(stage);for(let i=0;i<120;i++)state=step(state,stage,vehicle,{},1/120);
 assert.ok(state.hits>0);assert.equal(state.clear,false);
 });
