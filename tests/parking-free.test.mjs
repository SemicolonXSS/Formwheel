import test from "node:test";
import assert from "node:assert/strict";
import {VEHICLES,blocked} from "../shared/parking-core.mjs";
import {createRun,advanceFreeRun,advanceLoop} from "../assets/parking-free.mjs";
for(const vehicle of VEHICLES){
 test(vehicle.name+" can drive two unlimited track laps without collisions",()=>{
  const run=createRun("track",vehicle),points=[[655,80],[700,115],[700,445],[655,480],[145,480],[100,445],[100,115],[145,80],[455,80]];
  let i=0;
  assert.equal(blocked(run.state,run.stage),false);
  for(let n=0;n<120*240&&run.progress.laps<2;n++){
   const s=run.state;let p=points[i];if(Math.hypot(p[0]-s.x,p[1]-s.y)<35){i=(i+1)%points.length;p=points[i]}
   const a=Math.atan2(p[1]-s.y,p[0]-s.x),err=Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a));
   advanceFreeRun(run,{gear:1,gas:s.speed<(Math.abs(err)>.5?32:62),brake:false,steer:Math.max(-1,Math.min(1,err*3))},1/120);
  }
  assert.equal(run.state.hits,0);assert.equal(run.progress.laps,2);assert.equal(run.state.clear,false);
 });
 test(vehicle.name+" can park and continue practicing",()=>{
  const run=createRun("free",vehicle);
  assert.equal(blocked(run.state,run.stage),false);
  for(let n=0;n<120*60&&!run.parks;n++){
   const s=run.state,d=s.y-100;
   advanceFreeRun(run,{gear:1,gas:d>3&&s.speed<Math.min(42,d*2),brake:d<=3,steer:0},1/120);
  }
  assert.equal(run.parks,1);assert.equal(run.state.hits,0);assert.equal(run.state.clear,false);
  for(let n=0;n<120;n++)advanceFreeRun(run,{gear:1,gas:false,brake:true,steer:0},1/120);
  assert.equal(run.parks,1);
  for(let n=0;n<120*2;n++)advanceFreeRun(run,{gear:-1,gas:true,brake:false,steer:0},1/120);
  assert.ok(run.state.y>130);assert.equal(run.state.clear,false);
 });
}
test("loop does not award out-of-order, wrong-direction or off-track crossings",()=>{
 const p={nextGate:0,laps:0};
 assert.deepEqual(advanceLoop(p,{x:400,y:281},{x:400,y:279}),p);
 assert.deepEqual(advanceLoop(p,{x:700,y:281},{x:700,y:279}),p);
 assert.deepEqual(advanceLoop(p,{x:500,y:279},{x:500,y:281}),p);
 let s=advanceLoop(p,{x:700,y:279},{x:700,y:281});assert.equal(s.nextGate,1);
 s=advanceLoop(s,{x:401,y:480},{x:399,y:480});
 s=advanceLoop(s,{x:100,y:281},{x:100,y:279});
 s=advanceLoop(s,{x:399,y:80},{x:401,y:80});
 assert.deepEqual(s,{nextGate:0,laps:1});
});

test("track collision restarts the same vehicle and resets lap progress by default",()=>{
 const car=VEHICLES[0],run=createRun("track",car);
 run.progress={nextGate:2,laps:7};
 let event;
 for(let i=0;i<120*12&&!event;i++)event=advanceFreeRun(run,{gear:1,gas:true,brake:false,steer:0},1/120);
 assert.equal(event,"collision");assert.equal(run.vehicle,car);assert.deepEqual(run.progress,{nextGate:0,laps:0});assert.equal(run.state.x,run.stage.start.x);assert.equal(run.state.elapsed,0);assert.equal(run.state.hits,0);
});
test("track collision setting can preserve free drive, no-stop fails only after movement",()=>{
 const car=VEHICLES[0],free=createRun("track",car,{restartOnCollision:false,noStop:false});
 free.progress.laps=5;
 for(let i=0;i<120*12&&!free.state.hits;i++)advanceFreeRun(free,{gear:1,gas:true,brake:false,steer:0},1/120);
 assert.equal(free.state.hits,1);assert.equal(free.progress.laps,5);assert.equal(free.failed,false);
 const run=createRun("track",car,{noStop:true});
 const tick=(input)=>advanceFreeRun(run,{gear:1,gas:false,brake:false,steer:0,...input},1/120);
 for(let i=0;i<120;i++)assert.equal(tick({}),undefined);
 assert.equal(run.failed,false);assert.equal(run.moving,false);
 for(let i=0;i<60;i++)tick({gas:true});
 assert.ok(run.moving&&run.state.speed>0);
 let event;for(let i=0;i<120&&!event;i++)event=tick({brake:true});
 assert.equal(event,"stopped");assert.equal(run.failed,true);const elapsed=run.state.elapsed;
 tick({gas:true});assert.equal(run.state.elapsed,elapsed);
});
test("track options survive reload, blocked and malformed storage falls back safely",async()=>{
 const {readTrackSettings,saveTrackSettings,TRACK_SETTINGS_KEY}=await import("../assets/parking-free.mjs");
 const m=new Map(),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.deepEqual(readTrackSettings(store),{restartOnCollision:true,noStop:false});
 saveTrackSettings(store,{restartOnCollision:false,noStop:true});
 assert.deepEqual(readTrackSettings(store),{restartOnCollision:false,noStop:true});
 m.set(TRACK_SETTINGS_KEY,"not json");assert.deepEqual(readTrackSettings(store),{restartOnCollision:true,noStop:false});
 const blocked={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 assert.deepEqual(readTrackSettings(blocked),{restartOnCollision:true,noStop:false});
 assert.deepEqual(saveTrackSettings(blocked,{noStop:true}),{restartOnCollision:true,noStop:true});
});
