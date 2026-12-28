import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES,STAGES,TIMING_START,HARD_TIMING_START,TRAFFIC_START,MECHANISM_START,trafficCrossingState,makeStage,initialState,step,movingWallStates,blocked,rect} from '../shared/parking-core.mjs';
import {solveParking,verifyPath} from '../shared/parking-solver.mjs';
const dt=1/120;
test('timing stages append without changing legacy course IDs and genuinely move on the physics clock',()=>{
 assert.equal(TIMING_START,36);assert.equal(STAGES.length,55);
 const v=VEHICLES[2],st=makeStage(TIMING_START,v);
 let s=initialState(st);
 const start=movingWallStates(st,0)[0];
 assert.equal(start.status,'closed');
 for(let i=0;i<336;i++)s=step(s,st,v,{gas:false,steer:0},dt);
 assert.ok(s.elapsed>2.7);assert.equal(s.speed,0);assert.equal(s.hits,0);
 const moving=movingWallStates(st,s.elapsed)[0];assert.equal(moving.status,'opening');assert.notEqual(moving.x,start.x);
 const open=movingWallStates(st,4)[0];assert.equal(open.status,'open');assert.equal(open.progress,1);
 assert.equal(movingWallStates(st,0)[0].x,start.x);
});
test('the closed shutter blocks every vehicle; stationary vehicle hit by the closing shutter collides',()=>{
 const stage=makeStage(TIMING_START,VEHICLES[2]),closed=movingWallStates(stage,0)[0];
 for(const vehicle of VEHICLES){
  const st=makeStage(TIMING_START,vehicle),vehicleState=initialState(st);
  Object.assign(vehicleState,{x:400,y:300,a:-Math.PI/2,speed:0,elapsed:0,started:true});
  const result=step(vehicleState,st,vehicle,{gas:false},dt);assert.equal(result.hits,1,vehicle.name);assert.equal(result.bounces,0);assert.equal(result.wallShieldUsed,false);
 }
 let s=initialState(stage);
 Object.assign(s,{x:400,y:300,a:-Math.PI/2,speed:0,elapsed:7.2,started:true});
 assert.equal(blocked(s,{obstacles:[...stage.obstacles,...movingWallStates(stage,s.elapsed)]}),false);
 for(let i=0;i<280&&!s.hits;i++)s=step(s,stage,VEHICLES[2],{gas:false},dt);
 assert.equal(s.hits,1);assert.equal(s.speed,0);assert.equal(s.clear,false);
});
test('all three timing layouts have a verified real-physics AI path for every one of the 20 vehicles',()=>{
 for(let index=TIMING_START;index<HARD_TIMING_START;index++){
  let waitingSolutions=0;
  for(const vehicle of VEHICLES){
  const stage=makeStage(index,vehicle,20261227),solution=solveParking(stage,vehicle);
  assert.ok(solution.path,stage.name+' '+vehicle.name);
  assert.ok(verifyPath(stage,vehicle,solution.path)?.clear);
  if(solution.path.some(p=>p[2]===0&&p[3]>0))waitingSolutions++;
  }
  assert.ok(waitingSolutions>0,'timing gate must require deliberate waits for at least some vehicles');
 }
});
test('paired shutters have exactly two seconds of full simultaneous opening each twelve-second cycle',()=>{
 const v=VEHICLES[0],stage=makeStage(HARD_TIMING_START,v);
 assert.equal(stage.movingWalls.length,2);
 const simultaneous=Array.from({length:1440},(_,i)=>movingWallStates(stage,(i+.5)*dt).every(w=>w.status==='open')).filter(Boolean);
 assert.equal(simultaneous.length,240);
 for(const t of [0,3,4,9,11]){
  const walls=movingWallStates(stage,t);
  assert.ok(walls.some(w=>w.status!=='open'));
 }
});
test('nine harder timing stages require real gated crossings, every vehicle can clear without contact',()=>{
 assert.equal(HARD_TIMING_START,39);assert.equal(STAGES.length,55);
 for(let index=HARD_TIMING_START;index<TRAFFIC_START;index++){
  let waiters=0;
  for(const v of VEHICLES){
   const stage=makeStage(index,v),sol=solveParking(stage,v);
   assert.ok(sol.path,stage.name+' '+v.name);
   assert.ok(verifyPath(stage,v,sol.path)?.clear,stage.name+' '+v.name);
   if(sol.path.some(p=>p[2]===0&&p[3]>0))waiters++;
  }
  assert.ok(waiters>=15,'most vehicles must time a deliberate wait');
  if(index>HARD_TIMING_START)assert.ok(makeStage(index,VEHICLES[0]).movingWalls.length>=4);
 }
});

test('traffic NPCs move in opposing lanes with a two-second shared crossing gap',()=>{
 const v=VEHICLES[0],stage=makeStage(TRAFFIC_START+1,v);
 assert.equal(TRAFFIC_START,48);assert.equal(stage.traffic,true);assert.equal(stage.movingWalls.length,2);
 const a=movingWallStates(stage,2.5),b=movingWallStates(stage,3);
 assert.equal(a[0].x,400);assert.ok(b[0].x>a[0].x);assert.ok(b[1].x<a[1].x);
 assert.equal(trafficCrossingState(stage,3.5,355).danger,false);
 assert.ok(Math.abs(trafficCrossingState(stage,3.5,355).remaining-2)<1e-7);
 assert.equal(trafficCrossingState(stage,5.6,355).danger,true);
 // Waiting directly in a traffic lane is not protected by vehicle traits.
 for(const vehicle of VEHICLES){
  const st=makeStage(TRAFFIC_START,vehicle);
  const s={...initialState(st),x:400,y:355,elapsed:2.49,started:true};
  const hit=step(s,st,vehicle,{gas:false},dt);
  assert.equal(hit.hits,1);assert.equal(hit.bounces,0);assert.equal(hit.wallShieldUsed,false);
 }
});
test('all five traffic stages have collision-free control solutions for all twenty vehicles',()=>{
 for(const i of [TRAFFIC_START,TRAFFIC_START+1,TRAFFIC_START+2,TRAFFIC_START+3,MECHANISM_START+2]){
  let waiting=0;
  for(const vehicle of VEHICLES){
   const st=makeStage(i,vehicle),sol=solveParking(st,vehicle);
   assert.ok(sol.path,st.name+' '+vehicle.name);assert.ok(verifyPath(st,vehicle,sol.path)?.clear);
   if(sol.path.some(p=>p[2]===0&&p[3]>0))waiting++;
  }
  assert.ok(waiting>0,'at least some vehicles must wait for traffic');
 }
});
